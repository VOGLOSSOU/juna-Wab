'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getJunaOrder, acceptJunaOrder, refuseJunaOrder } from '@/lib/api/juna'
import { Button } from '@/components/ui/button'
import { formatPrice, formatDate, JUNA_PROVIDER_ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import { showApiError } from '@/lib/utils/api-error'
import { createRequestGuard } from '@/lib/utils/request-guard'
import type { JunaOrder } from '@/types'

function Skeleton() {
  return (
    <div className="max-w-lg mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-surface-grey rounded-lg" />
      <div className="h-32 bg-surface-grey rounded-2xl" />
      <div className="h-40 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function DashboardJunaOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const { isProvider } = useAuthStore()

  const [order, setOrder] = useState<JunaOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [busy, setBusy] = useState<'accept' | 'refuse' | null>(null)
  const [showRefuseReason, setShowRefuseReason] = useState(false)
  const [reason, setReason] = useState('')
  const action = useRef<string | null>(null)
  const loadGuard = useRef(createRequestGuard())

  function load(opts: { silent?: boolean } = {}) {
    if (!opts.silent) { setLoading(true); setNotFound(false) }
    else setRefreshing(true)
    const version = loadGuard.current.next()
    getJunaOrder(id)
      .then(data => { if (loadGuard.current.isCurrent(version)) setOrder(data) })
      .catch(() => { if (loadGuard.current.isCurrent(version)) setNotFound(true) })
      .finally(() => { if (loadGuard.current.isCurrent(version)) { setLoading(false); setRefreshing(false) } })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    if (!isProvider) {
      router.replace('/profile')
      return
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, hydrated, isAuthenticated, isProvider, router])

  // Une décision du client (annulation) n'arrive jamais toute seule à
  // l'écran : on réactualise au retour sur l'onglet.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible' && hydrated && isAuthenticated && isProvider) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, hydrated, isAuthenticated, isProvider])

  async function handleAccept() {
    if (action.current) return
    action.current = 'accept'
    setBusy('accept')
    try {
      const updated = await acceptJunaOrder(id)
      // Invalide toute lecture déjà en vol : sa réponse, si elle arrive après
      // coup, ne doit jamais écraser le statut qu'on vient d'obtenir. Cette
      // invalidation empêche aussi son propre "finally" de réarmer
      // "refreshing" : on le fait ici à sa place.
      loadGuard.current.next()
      setRefreshing(false)
      setOrder(updated)
      toast.success('Commande acceptée.')
    } catch (err) {
      showApiError(err)
    } finally {
      action.current = null
      setBusy(null)
    }
  }

  async function handleRefuse() {
    if (action.current) return
    action.current = 'refuse'
    setBusy('refuse')
    try {
      const updated = await refuseJunaOrder(id, reason.trim() || undefined)
      // Invalide toute lecture déjà en vol : sa réponse, si elle arrive après
      // coup, ne doit jamais écraser le statut qu'on vient d'obtenir. Cette
      // invalidation empêche aussi son propre "finally" de réarmer
      // "refreshing" : on le fait ici à sa place.
      loadGuard.current.next()
      setRefreshing(false)
      setOrder(updated)
      toast.success('Commande refusée. Le plat a été recrédité au client.')
    } catch (err) {
      showApiError(err)
    } finally {
      action.current = null
      setBusy(null)
    }
  }

  if (!hydrated || !isAuthenticated || loading) return <Skeleton />

  if (notFound || !order) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Cette commande est introuvable.</p>
        <Link href="/dashboard/juna-orders" className="text-primary text-sm font-medium hover:underline">Retour aux commandes Juna</Link>
      </div>
    )
  }

  const content = order.mealContentSnapshot
  const delivery = order.deliveryMethod === 'DELIVERY'
  const canAct = order.status === 'PENDING'
  const autoConfirmPending = order.status === 'ACCEPTED' && !order.receivedConfirmedAt

  return (
    <div className="max-w-lg mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">

      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/dashboard/juna-orders')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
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
          <p className="text-sm font-semibold text-text-primary mt-0.5">{JUNA_PROVIDER_ORDER_STATUS_LABELS[order.status]}</p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: ORDER_STATUS_COLORS[order.status] }}>
          {JUNA_PROVIDER_ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      {order.status === 'PENDING' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          Nouvelle demande. Acceptez-la pour préparer le plat, ou refusez-la si vous ne pouvez pas l&apos;honorer - le crédit sera alors rendu au client.
          {order.autoConfirmAt && (
            <span className="block mt-1 text-xs text-text-secondary">
              Acceptez avant le {formatDate(order.autoConfirmAt, true)} pour que la confirmation automatique de réception fonctionne normalement après la livraison.
            </span>
          )}
        </div>
      )}
      {autoConfirmPending && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          En préparation. Le client confirmera la réception depuis son application.
          {order.junaAutoConfirmBlockedAt && (
            <span className="block mt-1 text-xs text-text-secondary">
              Acceptée après le délai habituel : la confirmation automatique ne s&apos;appliquera pas, le client devra confirmer manuellement.
            </span>
          )}
        </div>
      )}
      {order.status === 'COMPLETED' && (
        <div className="bg-green-50 rounded-xl px-4 py-3 text-sm text-text-primary">
          Repas reçu par le client{order.receivedConfirmedAt && ` le ${formatDate(order.receivedConfirmedAt, true)}`}.
        </div>
      )}
      {order.status === 'CANCELLED' && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          Commande annulée{order.cancellationReason === 'PROVIDER_REFUSED' ? ' - vous l\'avez refusée.' : ' par le client avant acceptation.'}
          {' '}Le crédit a été rendu au client.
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
          {order.user.email && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-text-secondary text-sm flex-shrink-0">Email</span>
              <a href={`mailto:${order.user.email}`} className="font-medium text-sm text-primary hover:underline text-right break-all">{order.user.email}</a>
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

      {/* Détails */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Plat</span>
          <span className="font-medium text-sm text-right">{order.mealNameSnapshot ?? '-'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Quantité</span>
          <span className="font-medium text-sm">{order.junaQuantity ?? 1}</span>
        </div>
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
        <div className="flex items-center justify-between border-t border-divider pt-3">
          <span className="text-text-secondary text-sm">Votre part (commission Juna déduite)</span>
          <span className="font-bold text-primary">{formatPrice(order.providerAmount, order.currency)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Reçue le</span>
          <span className="text-sm">{formatDate(order.createdAt, true)}</span>
        </div>
      </div>

      {content?.includedItems != null && content.includedItems.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="text-xs font-semibold text-text-light uppercase tracking-widest mb-2">Composition</p>
          <ul className="flex flex-col gap-1">
            {content.includedItems.map((item, i) => (
              <li key={i} className="text-sm text-text-secondary flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                {item.label}{item.quantity && item.quantity > 1 ? ` × ${item.quantity}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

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
