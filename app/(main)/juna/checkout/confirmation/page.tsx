'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { getJunaPurchase } from '@/lib/api/juna'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import type { JunaPurchase } from '@/types'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'

function ConfirmationContent() {
  const { isAuthenticated, hydrated } = useAuthGuard()
  const searchParams = useSearchParams()
  const purchaseId = searchParams.get('purchaseId') ?? ''
  const [purchase, setPurchase] = useState<JunaPurchase | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    let current = true
    if (!purchaseId) { setLoading(false); return }
    getJunaPurchase(purchaseId).then(data => { if (current) setPurchase(data) })
      .catch(() => {}).finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [purchaseId, hydrated, isAuthenticated])

  if (!hydrated || !isAuthenticated || loading) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-surface-grey animate-pulse mx-auto mb-4" />
        <div className="h-6 w-48 bg-surface-grey rounded animate-pulse mx-auto" />
      </div>
    )
  }

  if (!purchase) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Pass introuvable.</p>
        <Link href="/profile/juna"><Button variant="primary">Mon Juna</Button></Link>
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
        <h1 className="text-headline-large font-bold text-primary">Pass Le Juna activé !</h1>
        <p className="text-text-secondary mt-2">Votre paiement a été reçu. Vous pouvez dès maintenant commander votre premier plat.</p>
      </div>

      <div className="w-full bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Pass</span>
          <span className="font-semibold text-sm">{purchase.checkout.offerNameSnapshot ?? 'Le Juna'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Solde</span>
          <span className="font-bold text-primary">{purchase.mealsRemaining} / {purchase.mealsTotal} plats</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Expire le</span>
          <span className="text-sm">{formatDate(purchase.expiresAt)}</span>
        </div>
      </div>

      <div className="flex flex-col w-full gap-3">
        <Link href={`/profile/juna/${purchase.id}`} className="w-full">
          <Button variant="primary" className="w-full">Commander un plat</Button>
        </Link>
        <Link href="/profile/juna" className="w-full">
          <Button variant="outline" className="w-full">Voir mon Juna</Button>
        </Link>
      </div>
    </div>
  )
}

export default function JunaCheckoutConfirmationPage() {
  return (
    <Suspense>
      <ConfirmationContent />
    </Suspense>
  )
}
