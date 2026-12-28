'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { AccountSignInPrompt } from '@/components/auth/account-sign-in-prompt'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getJunaOrder, confirmJunaOrderReceived } from '@/lib/api/juna'
import { cancelOrder } from '@/lib/api/orders'
import { createTicket, getMyTickets, type SupportTicket, type TicketCategory } from '@/lib/api/tickets'
import { Button } from '@/components/ui/button'
import { formatPrice, formatDate, JUNA_ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, TICKET_CATEGORY_LABELS, TICKET_STATUS_LABELS } from '@/lib/utils'
import { getApiErrorMessage, isNotFoundError, showApiError } from '@/lib/utils/api-error'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { findActiveTicket, canReportNewIssue } from '@/lib/utils/juna-claims'
import type { JunaOrder } from '@/types'

const CATEGORY_OPTIONS: TicketCategory[] = ['DELIVERY', 'QUALITY', 'PAYMENT', 'OTHER']

function Skeleton() {
  return (
    <div className="max-w-lg mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-surface-grey rounded-lg" />
      <div className="h-40 bg-surface-grey rounded-2xl" />
      <div className="h-32 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function JunaOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard(undefined, { redirect: false })

  const [order, setOrder] = useState<JunaOrder | null>(null)
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState<'confirm' | 'cancel' | null>(null)
  const action = useRef<string | null>(null)
  // Une actualisation manuelle lente et un retour d'onglet plus rapide
  // peuvent se chevaucher : seule la réponse de la requête la plus récente
  // a le droit d'écrire l'état.
  const loadGuard = useRef(createRequestGuard())

  const [showTicketForm, setShowTicketForm] = useState(false)
  const [ticketCategory, setTicketCategory] = useState<TicketCategory>('DELIVERY')
  const [ticketSubject, setTicketSubject] = useState('')
  const [ticketDescription, setTicketDescription] = useState('')
  const [ticketSubmitting, setTicketSubmitting] = useState(false)
  const [ticketError, setTicketError] = useState<string | null>(null)

  function load(opts: { silent?: boolean } = {}) {
    if (!opts.silent) { setLoading(true); setNotFound(false); setLoadError(false) }
    else setRefreshing(true)
    const version = loadGuard.current.next()
    return Promise.all([
      getJunaOrder(id),
      getMyTickets({ orderId: id }).catch(() => ({ items: [] as SupportTicket[], total: 0 })),
    ]).then(([orderData, ticketsData]) => {
      if (!loadGuard.current.isCurrent(version)) return // une requête plus récente a déjà répondu
      setOrder(orderData)
      setTickets(ticketsData.items)
    }).catch(err => {
      if (!loadGuard.current.isCurrent(version)) return
      if (isNotFoundError(err)) setNotFound(true); else setLoadError(true)
    }).finally(() => {
      if (!loadGuard.current.isCurrent(version)) return
      setLoading(false); setRefreshing(false)
    })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, hydrated, isAuthenticated])

  // Une acceptation ou un changement de statut côté restaurant n'arrive
  // jamais tout seul à l'écran : on réactualise au retour sur l'onglet.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible' && hydrated && isAuthenticated) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, hydrated, isAuthenticated])

  async function handleConfirmReceived() {
    if (action.current) return
    action.current = 'confirm'
    setBusy('confirm')
    try {
      const updated = await confirmJunaOrderReceived(id)
      // Invalide toute lecture déjà en vol : sa réponse, si elle arrive après
      // coup, ne doit jamais écraser le statut qu'on vient d'obtenir. Cette
      // invalidation empêche aussi son propre "finally" de réarmer
      // "refreshing" : on le fait ici à sa place.
      loadGuard.current.next()
      setRefreshing(false)
      setOrder(updated)
      toast.success('Réception confirmée. Bon appétit !')
    } catch (err) {
      showApiError(err)
    } finally {
      action.current = null
      setBusy(null)
    }
  }

  async function handleCancel() {
    if (action.current) return
    action.current = 'cancel'
    setBusy('cancel')
    try {
      await cancelOrder(id)
      // Invalide toute lecture déjà en vol avant même le rechargement : une
      // réponse antérieure ne doit jamais écraser l'annulation qui vient de réussir.
      loadGuard.current.next()
      await load()
      toast.success('Commande annulée. Votre plat a été recrédité.')
    } catch (err) {
      showApiError(err)
    } finally {
      action.current = null
      setBusy(null)
    }
  }

  async function handleCreateTicket() {
    if (ticketSubmitting) return
    if (ticketSubject.trim().length < 3) { setTicketError('Décrivez brièvement le problème (3 caractères minimum).'); return }
    if (ticketDescription.trim().length < 3) { setTicketError('Ajoutez quelques détails sur ce qui s\'est passé.'); return }
    setTicketSubmitting(true)
    setTicketError(null)
    try {
      const created = await createTicket({
        orderId: id,
        category: ticketCategory,
        subject: ticketSubject.trim(),
        description: ticketDescription.trim(),
      })
      // Invalide toute lecture déjà en vol : sa liste de tickets, si elle
      // arrive après coup, ne doit jamais écraser la réclamation qu'on vient
      // de créer. Cette invalidation empêche aussi son propre "finally" de
      // réarmer "refreshing" : on le fait ici à sa place.
      loadGuard.current.next()
      setRefreshing(false)
      setTickets(prev => [created, ...prev])
      setShowTicketForm(false)
      toast.success('Réclamation envoyée. Notre support va vérifier votre commande.')
    } catch (err) {
      setTicketError(getApiErrorMessage(err, 'Impossible d\'envoyer la réclamation. Réessayez.'))
    } finally {
      setTicketSubmitting(false)
    }
  }

  if (hydrated && !isAuthenticated) return <AccountSignInPrompt title="Retrouvez vos commandes Juna" message="Connectez-vous pour consulter et suivre votre commande." returnTo={`/profile/juna/orders/${id}`} />
  if (!hydrated || !isAuthenticated || loading) return <Skeleton />

  if (loadError) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Impossible de charger cette commande. Vérifiez votre connexion.</p>
        <button onClick={() => load()} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Cette commande est introuvable.</p>
        <Link href="/profile/juna" className="text-primary text-sm font-medium hover:underline">Retour à Mon Juna</Link>
      </div>
    )
  }

  const content = order.mealContentSnapshot
  const delivery = order.deliveryMethod === 'DELIVERY'
  const canCancel = order.status === 'PENDING'
  const canConfirmReceived = order.status === 'ACCEPTED' && !order.receivedConfirmedAt
  const autoConfirmHint = order.status === 'ACCEPTED' && order.autoConfirmAt && !order.junaAutoConfirmBlockedAt
    ? new Date(order.autoConfirmAt).getTime() > Date.now()
    : false
  const activeTicket = findActiveTicket(tickets)
  const latestTicket = tickets[0] ?? null
  const canReportIssue = canReportNewIssue(order.status, tickets)

  return (
    <div className="max-w-lg mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">

      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/profile/juna')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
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
          <p className="text-sm font-semibold text-text-primary mt-0.5">{JUNA_ORDER_STATUS_LABELS[order.status]}</p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: ORDER_STATUS_COLORS[order.status] }}>
          {JUNA_ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      {order.status === 'PENDING' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          En attente de l&apos;acceptation du restaurant. Vous pouvez encore annuler cette commande sans frais : votre plat sera recrédité sur votre pass.
        </div>
      )}
      {order.status === 'ACCEPTED' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          Le restaurant prépare votre plat. Confirmez sa réception dès que vous l&apos;avez reçu.
          {autoConfirmHint && order.autoConfirmAt && (
            <span className="block mt-1 text-xs text-text-secondary">
              À défaut, elle sera confirmée automatiquement le {formatDate(order.autoConfirmAt, true)}.
            </span>
          )}
        </div>
      )}
      {order.status === 'COMPLETED' && (
        <div className="bg-green-50 rounded-xl px-4 py-3 text-sm text-text-primary">
          Repas reçu{order.receivedConfirmedAt && ` le ${formatDate(order.receivedConfirmedAt, true)}`}
          {order.receivedConfirmedBy === 'AUTOMATIC' && ' (confirmation automatique).'}
          {order.receivedConfirmedBy === 'CLIENT' && '.'}
          {order.receivedConfirmedBy === 'SUPPORT' && ' (confirmée par le support).'}
        </div>
      )}
      {order.status === 'CANCELLED' && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          Commande annulée{order.cancellationReason === 'PROVIDER_REFUSED' ? ' par le restaurant.' : order.cancellationReason === 'CLIENT_BEFORE_ACCEPTANCE' ? ' par vous.' : '.'}
          {' '}Votre plat a été recrédité sur votre pass.
        </div>
      )}

      {/* Plat */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Plat</span>
          <span className="font-medium text-sm text-right">{order.mealNameSnapshot ?? '-'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Restaurant</span>
          <span className="font-medium text-sm text-right">{order.junaProviderNameSnapshot ?? '-'}</span>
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
            <span className="text-text-secondary text-sm flex-shrink-0">Adresse</span>
            <span className="font-medium text-sm text-right break-words">{[order.deliveryAddress, order.deliveryCity].filter(Boolean).join(', ')}</span>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-divider pt-3">
          <span className="text-text-secondary text-sm">Valeur du plat</span>
          <span className="font-bold text-primary">{formatPrice(order.amount, order.currency)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Date</span>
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

      {/* Réclamation */}
      {activeTicket ? (
        <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-text-light uppercase tracking-widest">Réclamation</p>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-surface-grey text-text-secondary">
              {TICKET_STATUS_LABELS[activeTicket.status]}
            </span>
          </div>
          <p className="text-sm font-medium text-text-primary">{activeTicket.subject}</p>
          <p className="text-sm text-text-secondary">{activeTicket.description}</p>
          {activeTicket.resolutionNote && (
            <p className="text-sm text-primary mt-1">Réponse du support : {activeTicket.resolutionNote}</p>
          )}
        </div>
      ) : showTicketForm ? (
        <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
          <p className="text-sm font-semibold">Signaler un problème</p>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-secondary">Type de problème</label>
            <select
              value={ticketCategory}
              onChange={e => setTicketCategory(e.target.value as TicketCategory)}
              className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat}>{TICKET_CATEGORY_LABELS[cat]}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-secondary">Résumé</label>
            <input
              type="text"
              value={ticketSubject}
              onChange={e => setTicketSubject(e.target.value)}
              maxLength={150}
              placeholder="Ex : plat jamais livré"
              className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-secondary">Détails</label>
            <textarea
              value={ticketDescription}
              onChange={e => setTicketDescription(e.target.value)}
              rows={4}
              maxLength={4000}
              placeholder="Décrivez ce qui s'est passé..."
              className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>
          {ticketError && <p role="alert" className="text-sm text-error">{ticketError}</p>}
          <div className="flex gap-2">
            <Button loading={ticketSubmitting} onClick={handleCreateTicket} className="flex-1">Envoyer la réclamation</Button>
            <Button variant="ghost" disabled={ticketSubmitting} onClick={() => setShowTicketForm(false)}>Annuler</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {latestTicket && (
            <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-2 opacity-80">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-text-light uppercase tracking-widest">Réclamation précédente</p>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-surface-grey text-text-secondary">
                  {TICKET_STATUS_LABELS[latestTicket.status]}
                </span>
              </div>
              <p className="text-sm font-medium text-text-primary">{latestTicket.subject}</p>
              {latestTicket.resolutionNote && (
                <p className="text-sm text-text-secondary mt-1">Réponse du support : {latestTicket.resolutionNote}</p>
              )}
            </div>
          )}
          {canReportIssue && (
            <Button variant="outline" onClick={() => setShowTicketForm(true)}>Signaler un problème</Button>
          )}
        </div>
      )}

      {(canCancel || canConfirmReceived) && (
        <div className="flex flex-col gap-3">
          {canConfirmReceived && (
            <Button size="lg" loading={busy === 'confirm'} onClick={handleConfirmReceived}>J&apos;ai reçu mon repas</Button>
          )}
          {canCancel && (
            <Button variant="outline" loading={busy === 'cancel'} onClick={handleCancel}>Annuler la commande</Button>
          )}
        </div>
      )}
    </div>
  )
}
