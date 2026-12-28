'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store/auth'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getBonPlanOrder } from '@/lib/api/bon-plan'
import { isNotFoundError } from '@/lib/utils/api-error'
import { BonPlanOrderLines } from '@/components/bon-plans/order-lines'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/utils'
import type { BonPlanOrder } from '@/types'

function ConfirmationContent() {
  const { isAuthenticated, hydrated } = useAuthGuard()
  const accountId = useAuthStore(state => state.user?.id)
  const [scopeAccount, setScopeAccount] = useState(accountId)
  const searchParams = useSearchParams()
  const orderId = searchParams.get('orderId') ?? ''
  const [order, setOrder] = useState<BonPlanOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    setScopeAccount(accountId); setLoading(true); setLoadError(false)
    let current = true
    if (!orderId) { setLoading(false); return }
    getBonPlanOrder(orderId).then(data => { if (current) setOrder(data) })
      .catch(err => { if (current && !isNotFoundError(err)) setLoadError(true) }).finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [accountId, orderId, hydrated, isAuthenticated, attempt])

  if (!hydrated || !isAuthenticated || scopeAccount !== accountId || loading) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-surface-grey animate-pulse mx-auto mb-4" />
        <div className="h-6 w-48 bg-surface-grey rounded animate-pulse mx-auto" />
      </div>
    )
  }

  if (loadError) return <div className="mx-auto max-w-md p-10 text-center">
    <p>Impossible de vérifier cette commande. Vérifiez votre connexion.</p>
    <Button variant="outline" onClick={() => setAttempt(n => n + 1)}>Réessayer</Button>
  </div>

  if (!order) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Commande introuvable.</p>
        <Link href="/profile/bons-plans"><Button variant="primary">Mes Bons plans</Button></Link>
      </div>
    )
  }


  return (
    <div className="max-w-lg mx-auto px-6 py-12 flex flex-col items-center gap-6">
      <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1A5C2A" strokeWidth="2">
          <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      </div>

      <div className="text-center">
        <h1 className="text-headline-large font-bold text-primary">Commande confirmée !</h1>
        <p className="text-text-secondary mt-2">Votre paiement a été reçu. Votre commande a été transmise au restaurant pour acceptation. Consultez son suivi pour connaître son état actuel.</p>
      </div>

      <div className="w-full bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Commande</span>
          <span className="font-semibold text-sm">{order.orderNumber}</span>
        </div>
        <BonPlanOrderLines lines={order.lines} />
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Total payé</span>
          <span className="font-bold text-primary">{formatPrice(order.totalAmount)}</span>
        </div>
      </div>

      <div className="flex flex-col w-full gap-3">
        <Link href={`/profile/bons-plans/${order.id}`} className="w-full">
          <Button variant="primary" className="w-full">Suivre ma commande</Button>
        </Link>
        <Link href="/bons-plans" className="w-full">
          <Button variant="outline" className="w-full">Voir d&apos;autres Bons plans</Button>
        </Link>
      </div>
    </div>
  )
}

export default function BonPlanCheckoutConfirmationPage() {
  return (
    <Suspense>
      <ConfirmationContent />
    </Suspense>
  )
}
