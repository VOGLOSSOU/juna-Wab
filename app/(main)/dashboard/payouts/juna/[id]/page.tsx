'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getMyJunaPayoutLot, type JunaPayoutLotDetail } from '@/lib/api/juna'
import { formatPrice, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

const LOT_BADGE: Record<JunaPayoutLotDetail['status'], { variant: 'success' | 'info' | 'warning' | 'grey'; label: string }> = {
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

export default function JunaPayoutLotDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const [lot, setLot] = useState<JunaPayoutLotDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    let current = true
    getMyJunaPayoutLot(id)
      .then(data => { if (current) setLot(data) })
      .catch(() => { if (current) setNotFound(true) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [id, hydrated, isAuthenticated])

  if (!hydrated || !isAuthenticated || loading) return <Skeleton />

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
        <h1 className="text-2xl font-semibold">Lot de versement Juna</h1>
      </div>

      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Statut</span>
          <Badge variant={badge.variant}>{badge.label}</Badge>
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
            <Link key={po.id} href={`/dashboard/juna-orders/${po.orderId}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-surface-grey transition-colors">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{po.order.mealNameSnapshot ?? 'Plat'}</p>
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
