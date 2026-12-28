'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getProviderBonPlanOrders, acceptBonPlanOrder } from '@/lib/api/bon-plan'
import { Button } from '@/components/ui/button'
import { formatPrice, formatDate, BON_PLAN_PROVIDER_ORDER_STATUS_LABELS, BON_PLAN_ORDER_STATUS_COLORS } from '@/lib/utils'
import { showApiError } from '@/lib/utils/api-error'
import { createRequestGuard } from '@/lib/utils/request-guard'
import toast from 'react-hot-toast'
import type { BonPlanOrder, BonPlanOrderStatus } from '@/types'

const STATUS_FILTERS: { label: string; value: BonPlanOrderStatus | '' }[] = [
  { label: 'Toutes', value: '' },
  { label: 'Nouvelles demandes', value: 'PAID' },
  { label: 'En préparation', value: 'ACCEPTED' },
  { label: 'Reçues', value: 'COMPLETED' },
  { label: 'Refusées', value: 'REFUSED' },
  { label: 'Remboursement', value: 'REFUND_PENDING' },
]

function mainLineLabel(order: BonPlanOrder): string {
  const main = order.lines?.find(l => l.role === 'MAIN')
  const addons = order.lines?.filter(l => l.role === 'ADDON') ?? []
  if (!main) return 'Commande'
  const addonsLabel = addons.length ? ` + ${addons.length} supplément${addons.length > 1 ? 's' : ''}` : ''
  return `${main.mealNameSnapshot}${main.quantity > 1 ? ` ×${main.quantity}` : ''}${addonsLabel}`
}

export default function DashboardBonPlanOrdersPage() {
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const accountId = useAuthStore(state => state.user?.id)
  const accountRef = useRef(accountId)
  accountRef.current = accountId
  const [scopeAccount, setScopeAccount] = useState(accountId)
  const { isProvider } = useAuthStore()
  const router = useRouter()
  const [orders, setOrders] = useState<BonPlanOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(false)
  const [filter, setFilter] = useState<BonPlanOrderStatus | ''>('')
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const busy = useRef<string | null>(null)
  const loadGuard = useRef(createRequestGuard())

  function load(opts: { silent?: boolean } = {}) {
    const owner = accountId
    setScopeAccount(owner)
    if (!opts.silent) { setLoading(true); setError(false) }
    else setRefreshing(true)
    const version = loadGuard.current.next()
    getProviderBonPlanOrders()
      .then(data => { if (loadGuard.current.isCurrent(version) && accountRef.current === owner) setOrders(data) })
      .catch(() => { if (loadGuard.current.isCurrent(version) && accountRef.current === owner) setError(true) })
      .finally(() => { if (loadGuard.current.isCurrent(version) && accountRef.current === owner) { setLoading(false); setRefreshing(false) } })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    if (!isProvider) {
      router.replace('/profile')
      return
    }
    busy.current = null; setAcceptingId(null)
    load()
    const requestGuard = loadGuard.current
    return () => { requestGuard.next() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, hydrated, isAuthenticated, isProvider, router])

  // Une nouvelle commande client n'arrive jamais toute seule à l'écran : on
  // réactualise au retour sur l'onglet.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible' && hydrated && isAuthenticated && isProvider) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, hydrated, isAuthenticated, isProvider])

  async function handleAccept(id: string) {
    if (busy.current) return
    busy.current = id
    setAcceptingId(id)
    const owner = accountId
    try {
      const updated = await acceptBonPlanOrder(id)
      // Invalide toute lecture déjà en vol : sa réponse, si elle arrive après
      // coup, ne doit jamais écraser le statut qu'on vient d'obtenir.
      if (accountRef.current !== owner) return
      loadGuard.current.next()
      setRefreshing(false)
      setOrders(list => list.map(o => (o.id === id ? { ...o, ...updated } : o)))
      toast.success('Commande acceptée.')
    } catch (err) {
      if (accountRef.current === owner) showApiError(err)
    } finally {
      if (accountRef.current === owner) { busy.current = null; setAcceptingId(null) }
    }
  }

  if (!hydrated || !isAuthenticated || scopeAccount !== accountId || loading) {
    return <div className="p-10 text-center text-text-secondary">Chargement...</div>
  }

  const filtered = filter ? orders.filter(o => o.status === filter) : orders
  const pendingCount = orders.filter(o => o.status === 'PAID').length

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
          <h1 className="text-headline-large font-semibold">Commandes Bons plans</h1>
          <div className="flex items-center gap-3">
            {pendingCount > 0 && (
              <span className="text-accent text-sm font-semibold">{pendingCount} en attente</span>
            )}
            <button
              onClick={() => load({ silent: true })}
              disabled={refreshing}
              title="Actualiser"
              className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-text-secondary hover:bg-surface-grey hover:text-text-primary transition-colors disabled:opacity-50 flex-shrink-0"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={refreshing ? 'animate-spin' : ''}>
                <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
              </svg>
            </button>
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

      {error ? (
        <div className="flex flex-col items-center gap-4 py-16 text-text-secondary text-center">
          <p className="text-sm">Impossible de charger vos commandes Bons plans. Vérifiez votre connexion.</p>
          <button onClick={() => load()} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface-grey flex items-center justify-center text-text-light">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
          </div>
          <p className="font-medium text-text-primary">
            {orders.length === 0 ? 'Aucune commande Bons plans pour le moment' : `Aucune commande avec le statut "${BON_PLAN_PROVIDER_ORDER_STATUS_LABELS[filter as BonPlanOrderStatus]}"`}
          </p>
          {orders.length === 0 && (
            <p className="text-sm text-text-secondary max-w-sm">
              Dès qu&apos;un client commandera un de vos plats classés dans Les Bons plans, la demande apparaîtra ici pour acceptation.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(order => (
            <div key={order.id} className="bg-white rounded-xl border border-border p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="font-semibold text-sm">{order.orderNumber}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: BON_PLAN_ORDER_STATUS_COLORS[order.status] }}>
                    {BON_PLAN_PROVIDER_ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <p className="text-sm text-text-secondary">{mainLineLabel(order)}</p>
                <p className="text-xs text-text-light mt-0.5">
                  {order.deliveryMethod === 'DELIVERY' ? 'Livraison' : 'Retrait sur place'} • {formatDate(order.createdAt, true)}
                  {order.user?.name && <> • {order.user.name}</>}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {order.user?.phone && (
                  <a href={`tel:${order.user.phone}`} title={`Appeler ${order.user.name}`} className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-primary hover:bg-primary-surface transition-colors flex-shrink-0">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                  </a>
                )}
                <div className="text-right"><p className="text-xs text-text-secondary">Votre part</p><span className="font-bold text-primary">{formatPrice(order.netAmount)}</span></div>
                {order.status === 'PAID' ? (
                  <div className="flex items-center gap-2">
                    <Button size="sm" loading={acceptingId === order.id} onClick={() => handleAccept(order.id)}>Accepter</Button>
                    <Link href={`/dashboard/bon-plan-orders/${order.id}`}>
                      <Button size="sm" variant="ghost">Détail</Button>
                    </Link>
                  </div>
                ) : (
                  <Link href={`/dashboard/bon-plan-orders/${order.id}`}>
                    <Button size="sm" variant="ghost">Détail</Button>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
