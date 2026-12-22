'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getProviderOrders } from '@/lib/api/orders'
import { StatusBadge } from '@/components/ui/status-badge'
import { Button } from '@/components/ui/button'
import { providerAmountFromOrder, formatPrice, formatDate, ORDER_STATUS_LABELS } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { Order, OrderStatus } from '@/types'

const STATUS_FILTERS = [
  { label: 'Toutes', value: '' },
  { label: 'En attente', value: 'PENDING' },
  { label: 'Confirmées', value: 'CONFIRMED' },
  { label: 'Actives', value: 'ACTIVE' },
  { label: 'Terminées', value: 'COMPLETED' },
  { label: 'Annulées', value: 'CANCELLED' },
]

export default function DashboardOrdersPage() {
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('')

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    getProviderOrders().then(setOrders).catch(console.error).finally(() => setLoading(false))
  }, [hydrated, isAuthenticated])



  const filtered = filter ? orders.filter(o => o.status === filter) : orders

  if (loading) return <div className="p-10 text-center text-text-secondary">Chargement...</div>

  return (
    <div className="max-w-content mx-auto px-6 py-10 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-text-secondary hover:bg-surface-grey transition-colors flex-shrink-0"
          aria-label="Retour"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        </button>
        <div className="flex-1 flex items-center justify-between">
          <h1 className="text-headline-large font-semibold">Commandes reçues</h1>
          <div className="flex items-center gap-3">
            <span className="text-text-secondary text-sm">{orders.length} commande{orders.length !== 1 ? 's' : ''}</span>
            <Link href="/dashboard" className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm font-semibold hover:bg-primary/20 transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              filter === f.value ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:border-primary hover:text-primary'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-text-secondary">
          <p>Aucune commande{filter ? ` avec le statut "${ORDER_STATUS_LABELS[filter as OrderStatus]}"` : ''}.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(order => (
            <div key={order.id} className="bg-white rounded-xl border border-border p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm">{order.orderNumber ?? `#${order.id.slice(0, 8).toUpperCase()}`}</p>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-sm text-text-secondary">{order.user?.name ?? '—'}</p>
                <p className="text-xs text-text-light mt-0.5">{order.subscription?.name} • {formatDate(order.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3">
                {order.user?.phone && (
                  <a href={`tel:${order.user.phone}`} title={`Appeler ${order.user.name}`} className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-primary hover:bg-primary-surface transition-colors flex-shrink-0">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                  </a>
                )}
                <div className="text-right"><p className="text-xs text-text-secondary">Votre part hors livraison</p><span className="font-bold text-primary">{formatPrice(providerAmountFromOrder(order), order.currency)}</span></div>
                <Link href={`/dashboard/orders/${order.id}`}>
                  <Button size="sm" variant="ghost">Détail</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
