'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store/auth'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getMyBonPlanPayoutLot } from '@/lib/api/bon-plan'
import { formatPrice, formatDate } from '@/lib/utils'
import { isNotFoundError } from '@/lib/utils/api-error'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { BonPlanPayoutLotDetail } from '@/types'

const LOT_BADGE: Record<BonPlanPayoutLotDetail['status'], { variant: 'success' | 'info' | 'warning' | 'grey'; label: string }> = {
  PENDING:    { variant: 'grey', label: 'En attente' },
  PROCESSING: { variant: 'info', label: 'En cours' },
  SUCCESS:    { variant: 'success', label: 'Versé' },
  FAILED:     { variant: 'warning', label: 'À vérifier' },
}

function Skeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-surface-grey rounded-lg" />
      <div className="h-32 bg-surface-grey rounded-2xl" />
      <div className="h-40 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function BonPlanPayoutLotDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const accountId = useAuthStore(state => state.user?.id)
  const [scopeAccount, setScopeAccount] = useState(accountId)
  const [lot, setLot] = useState<BonPlanPayoutLotDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    setScopeAccount(accountId); setLoading(true); setNotFound(false); setLoadError(false)
    let current = true
    getMyBonPlanPayoutLot(id)
      .then(data => { if (current) setLot(data) })
      .catch(err => { if (current) { if (isNotFoundError(err)) setNotFound(true); else setLoadError(true) } })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [accountId, id, hydrated, isAuthenticated, attempt])

  if (!hydrated || !isAuthenticated || scopeAccount !== accountId || loading) return <Skeleton />

  if (loadError) return <div className="mx-auto max-w-md p-10 text-center">
    <p>Impossible de charger ce lot de versement. Vérifiez votre connexion.</p>
    <Button variant="outline" onClick={() => setAttempt(n => n + 1)}>Réessayer</Button>
  </div>

  if (notFound || !lot) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Ce lot de versement est introuvable.</p>
        <Link href="/dashboard/payouts" className="text-primary text-sm font-medium hover:underline">Retour aux versements</Link>
      </div>
    )
  }

  const badge = LOT_BADGE[lot.status]

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/dashboard/payouts')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <h1 className="text-2xl font-semibold">Lot de versement Bons plans</h1>
      </div>

      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Statut</span>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Mode</span>
          <span className="text-sm">{lot.mode === 'MANUAL' ? 'Manuel' : 'Déclenché'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Montant total</span>
          <span className="font-bold text-primary">{formatPrice(lot.amount)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Commandes couvertes</span>
          <span className="font-medium text-sm">{lot.payoutOrders.length}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Constitué le</span>
          <span className="text-sm">{formatDate(lot.createdAt, true)}</span>
        </div>
        {lot.paidAt && (
          <div className="flex items-center justify-between">
            <span className="text-text-secondary text-sm">Versé le</span>
            <span className="text-sm">{formatDate(lot.paidAt, true)}</span>
          </div>
        )}
        {lot.status === 'FAILED' && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2 mt-1">
            Ce versement nécessite une vérification. Contactez le support Juna Eats si besoin.
          </p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-sm">Commandes de ce lot</h2>
        </div>
        <div className="divide-y divide-border">
          {lot.payoutOrders.map((po) => (
            <Link key={po.id} href={`/dashboard/bon-plan-orders/${po.orderId}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-surface-grey transition-colors">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{po.order.lines?.find(l => l.role === 'MAIN')?.mealNameSnapshot ?? 'Commande'}</p>
                <p className="text-xs text-text-secondary">{po.order.orderNumber}</p>
              </div>
              <span className="font-semibold text-sm text-primary flex-shrink-0">{formatPrice(po.amount)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
