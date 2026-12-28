'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getBonPlanOrder, acceptBonPlanOrder, refuseBonPlanOrder } from '@/lib/api/bon-plan'
import { Button } from '@/components/ui/button'
import { BonPlanOrderLines } from '@/components/bon-plans/order-lines'
import { formatPrice, formatDate, BON_PLAN_PROVIDER_ORDER_STATUS_LABELS, BON_PLAN_ORDER_STATUS_COLORS } from '@/lib/utils'
import { showApiError, isNotFoundError } from '@/lib/utils/api-error'
import { createRequestGuard } from '@/lib/utils/request-guard'
import type { BonPlanOrder } from '@/types'

function Skeleton() {
  return (
    <div className="max-w-lg mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-surface-grey rounded-lg" />
      <div className="h-32 bg-surface-grey rounded-2xl" />
      <div className="h-40 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function DashboardBonPlanOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const accountId = useAuthStore(state => state.user?.id)
  const accountRef = useRef(accountId)
  accountRef.current = accountId
  const [scopeAccount, setScopeAccount] = useState(accountId)
  const { isProvider } = useAuthStore()

  const [order, setOrder] = useState<BonPlanOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState<'accept' | 'refuse' | null>(null)
  const [showRefuseReason, setShowRefuseReason] = useState(false)
  const [reason, setReason] = useState('')
  const action = useRef<string | null>(null)
  const loadGuard = useRef(createRequestGuard())

  function load(opts: { silent?: boolean } = {}) {
    const owner = accountId
    setScopeAccount(owner)
    if (!opts.silent) { setLoading(true); setNotFound(false); setLoadError(false) }
    else setRefreshing(true)
    const version = loadGuard.current.next()
    getBonPlanOrder(id)
      .then(data => { if (loadGuard.current.isCurrent(version) && accountRef.current === owner) setOrder(data) })
      .catch(err => { if (loadGuard.current.isCurrent(version) && accountRef.current === owner) { if (isNotFoundError(err)) setNotFound(true); else setLoadError(true) } })
      .finally(() => { if (loadGuard.current.isCurrent(version) && accountRef.current === owner) { setLoading(false); setRefreshing(false) } })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    if (!isProvider) {
      router.replace('/profile')
      return
    }
    action.current = null; setBusy(null)
    load()
    const requestGuard = loadGuard.current
    return () => { requestGuard.next() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, id, hydrated, isAuthenticated, isProvider, router])

  // Une décision ou réclamation côté client n'arrive jamais toute seule à
  // l'écran : on réactualise au retour sur l'onglet.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible' && hydrated && isAuthenticated && isProvider) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, id, hydrated, isAuthenticated, isProvider])

  async function handleAccept() {
    if (action.current) return
    action.current = 'accept'
    setBusy('accept')
    const owner = accountId
    try {
      const updated = await acceptBonPlanOrder(id)
      if (accountRef.current !== owner) return
      loadGuard.current.next()
      setRefreshing(false)
      setOrder(previous => previous ? { ...previous, ...updated } : updated)
      toast.success('Commande acceptée.')
    } catch (err) {
      if (accountRef.current === owner) showApiError(err)
    } finally {
      if (accountRef.current === owner) { action.current = null; setBusy(null) }
    }
  }

  async function handleRefuse() {
    if (action.current) return
    action.current = 'refuse'
    setBusy('refuse')
    const owner = accountId
    try {
      const updated = await refuseBonPlanOrder(id, reason.trim() || undefined)
      if (accountRef.current !== owner) return
      loadGuard.current.next()
      setRefreshing(false)
      setOrder(previous => previous ? { ...previous, ...updated } : updated)
      toast.success('Commande refusée. Un remboursement va être traité par notre support.')
    } catch (err) {
      if (accountRef.current === owner) showApiError(err)
    } finally {
      if (accountRef.current === owner) { action.current = null; setBusy(null) }
    }
  }

  if (!hydrated || !isAuthenticated || scopeAccount !== accountId || loading) return <Skeleton />

  if (loadError) return <div className="mx-auto max-w-md p-10 text-center">
    <p>Impossible de charger cette commande. Vérifiez votre connexion.</p>
    <Button variant="outline" onClick={() => load()}>Réessayer</Button>
  </div>

  if (notFound || !order) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Cette commande est introuvable.</p>
        <Link href="/dashboard/bon-plan-orders" className="text-primary text-sm font-medium hover:underline">Retour aux commandes Bons plans</Link>
      </div>
    )
  }

  const delivery = order.deliveryMethod === 'DELIVERY'
  const canAct = order.status === 'PAID'

  return (
    <div className="max-w-lg mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">

      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/dashboard/bon-plan-orders')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <h1 className="text-2xl font-semibold flex-1">Commande {order.orderNumber}</h1>
        <button
          onClick={() => load({ silent: true })}
          disabled={refreshing}
          title="Actualiser"
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={refreshing ? 'animate-spin' : ''}>
            <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
        </button>
      </div>

      <div className="flex items-center justify-between bg-white rounded-xl border border-border p-4">
        <div>
          <p className="text-xs text-text-light">Statut</p>
          <p className="text-sm font-semibold text-text-primary mt-0.5">{BON_PLAN_PROVIDER_ORDER_STATUS_LABELS[order.status]}</p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: BON_PLAN_ORDER_STATUS_COLORS[order.status] }}>
          {BON_PLAN_PROVIDER_ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      {order.status === 'PAID' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          Nouvelle commande payée. Acceptez-la pour préparer le plat, ou refusez-la si vous ne pouvez pas l&apos;honorer - un remboursement sera alors engagé par notre support.
        </div>
      )}
      {order.status === 'ACCEPTED' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          En préparation. Le client confirmera lui-même la réception depuis son application - aucune confirmation automatique n&apos;est appliquée.
        </div>
      )}
      {order.status === 'COMPLETED' && (
        <div className="bg-green-50 rounded-xl px-4 py-3 text-sm text-text-primary">
          Reçue par le client{order.receivedConfirmedAt && ` le ${formatDate(order.receivedConfirmedAt, true)}`}.
          {order.payoutBlockedAt
            ? ' Une réclamation est en cours : le règlement de cette commande est provisoirement exclu des lots de versement.'
            : ' Éligible à un futur lot de versement, constitué et déclenché par notre équipe.'}
        </div>
      )}
      {order.status === 'REFUSED' && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          Vous avez refusé cette commande{order.refusalReason && ` : « ${order.refusalReason} »`}. Un remboursement est en cours de traitement.
        </div>
      )}
      {(order.status === 'REFUND_PENDING' || order.status === 'REFUNDED') && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          {order.status === 'REFUND_PENDING' ? 'Remboursement en cours de traitement par notre support.' : 'Remboursement confirmé au client.'}
          {' '}Cette commande n&apos;est pas réglée.
        </div>
      )}

      {/* Client */}
      {order.user && (
        <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
          <p className="text-xs font-semibold text-text-light uppercase tracking-widest">Client</p>
          <div className="flex items-center justify-between">
            <span className="text-text-secondary text-sm">Nom</span>
            <span className="font-medium text-sm text-right">{order.user.name}</span>
          </div>
          {order.user.phone && (
            <div className="flex items-center justify-between">
              <span className="text-text-secondary text-sm">Téléphone</span>
              <a href={`tel:${order.user.phone}`} className="font-medium text-sm text-primary hover:underline">{order.user.phone}</a>
            </div>
          )}
          {order.user.phone && (
            <a href={`tel:${order.user.phone}`} className="inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-light transition-colors mt-1">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
              Appeler le client
            </a>
          )}
        </div>
      )}

      {/* Composition */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <p className="text-xs font-semibold text-text-light uppercase tracking-widest">Commande</p>
        <BonPlanOrderLines lines={order.lines} />
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Mode de réception</span>
          <span className="font-medium text-sm">{delivery ? 'Livraison' : 'Retrait sur place'}</span>
        </div>
        {delivery && (order.deliveryAddress || order.deliveryCity) && (
          <div className="flex items-start justify-between gap-4">
            <span className="text-text-secondary text-sm flex-shrink-0">Adresse de livraison</span>
            <span className="font-medium text-sm text-right break-words">{[order.deliveryAddress, order.deliveryCity].filter(Boolean).join(', ')}</span>
          </div>
        )}
        {!delivery && order.pickupLocation && (
          <div className="flex items-start justify-between gap-4">
            <span className="text-text-secondary text-sm flex-shrink-0">Point de retrait</span>
            <span className="font-medium text-sm text-right break-words">{order.pickupLocation}</span>
          </div>
        )}
        {order.note && (
          <div className="flex items-start justify-between gap-4">
            <span className="text-text-secondary text-sm flex-shrink-0">Note du client</span>
            <span className="text-sm text-right break-words">{order.note}</span>
          </div>
        )}
      </div>

      {/* Montants */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <p className="text-xs font-semibold text-text-light uppercase tracking-widest">Montants</p>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Total payé par le client</span>
          <span className="text-sm font-medium">{formatPrice(order.totalAmount)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Commission Juna Eats (5 %)</span>
          <span className="text-sm">- {formatPrice(order.commissionAmount)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-divider pt-3">
          <span className="text-text-secondary text-sm">Net qui vous revient</span>
          <span className="font-bold text-primary">{formatPrice(order.netAmount)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Commandée le</span>
          <span className="text-sm">{formatDate(order.createdAt, true)}</span>
        </div>
      </div>

      {canAct && (
        <div className="flex flex-col gap-3">
          <Button size="lg" loading={busy === 'accept'} disabled={busy === 'refuse'} onClick={handleAccept}>Accepter la commande</Button>
          {!showRefuseReason ? (
            <Button variant="outline" disabled={!!busy} onClick={() => setShowRefuseReason(true)}>Refuser la commande</Button>
          ) : (
            <div className="bg-white rounded-xl border border-border p-4 flex flex-col gap-3">
              <label className="text-sm font-medium text-text-primary">Motif du refus (optionnel)</label>
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ex. plat en rupture de stock aujourd'hui..."
                className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
              <div className="flex gap-2">
                <Button variant="danger" loading={busy === 'refuse'} onClick={handleRefuse} className="flex-1">Confirmer le refus</Button>
                <Button variant="ghost" disabled={!!busy} onClick={() => { setShowRefuseReason(false); setReason('') }}>Annuler</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
