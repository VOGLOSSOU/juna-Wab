'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/lib/store/auth'
import { AccountSignInPrompt } from '@/components/auth/account-sign-in-prompt'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getBonPlanOrder, confirmBonPlanOrderReceived, createBonPlanTicket, getMyBonPlanTickets } from '@/lib/api/bon-plan'
import { Button } from '@/components/ui/button'
import { BonPlanOrderLines } from '@/components/bon-plans/order-lines'
import { formatPrice, formatDate, BON_PLAN_ORDER_STATUS_LABELS, BON_PLAN_ORDER_STATUS_COLORS, TICKET_CATEGORY_LABELS, TICKET_STATUS_LABELS } from '@/lib/utils'
import { getApiErrorMessage, isNotFoundError, showApiError } from '@/lib/utils/api-error'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { findActiveBonPlanTicket, canReportNewBonPlanIssue } from '@/lib/utils/bon-plan-claims'
import type { BonPlanOrder, BonPlanTicket, BonPlanTicketCategory } from '@/types'

const CATEGORY_OPTIONS: BonPlanTicketCategory[] = ['DELIVERY', 'QUALITY', 'PAYMENT', 'OTHER']

function Skeleton() {
  return (
    <div className="max-w-lg mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-surface-grey rounded-lg" />
      <div className="h-40 bg-surface-grey rounded-2xl" />
      <div className="h-32 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function BonPlanOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard(undefined, { redirect: false })
  const accountId = useAuthStore(state => state.user?.id)
  const accountRef = useRef(accountId)
  accountRef.current = accountId
  const [scopeAccount, setScopeAccount] = useState(accountId)

  const [order, setOrder] = useState<BonPlanOrder | null>(null)
  const [tickets, setTickets] = useState<BonPlanTicket[]>([])
  const [ticketsError, setTicketsError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState<'confirm' | null>(null)
  const action = useRef<string | null>(null)
  const loadGuard = useRef(createRequestGuard())

  const [showTicketForm, setShowTicketForm] = useState(false)
  const [ticketCategory, setTicketCategory] = useState<BonPlanTicketCategory>('DELIVERY')
  const [ticketSubject, setTicketSubject] = useState('')
  const [ticketDescription, setTicketDescription] = useState('')
  const [ticketSubmitting, setTicketSubmitting] = useState(false)
  const [ticketError, setTicketError] = useState<string | null>(null)

  function load(opts: { silent?: boolean } = {}) {
    const owner = accountId
    setScopeAccount(owner)
    if (!opts.silent) { setLoading(true); setNotFound(false); setLoadError(false) }
    else setRefreshing(true)
    const version = loadGuard.current.next()
    return Promise.all([
      getBonPlanOrder(id),
      getMyBonPlanTickets({ orderId: id }).catch(() => null),
    ]).then(([orderData, ticketsData]) => {
      if (!loadGuard.current.isCurrent(version) || accountRef.current !== owner) return
      setOrder(orderData)
      setTicketsError(!ticketsData)
      if (ticketsData) setTickets(ticketsData.items)
    }).catch(err => {
      if (!loadGuard.current.isCurrent(version) || accountRef.current !== owner) return
      if (isNotFoundError(err)) setNotFound(true); else setLoadError(true)
    }).finally(() => {
      if (!loadGuard.current.isCurrent(version) || accountRef.current !== owner) return
      setLoading(false); setRefreshing(false)
    })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    action.current = null; setBusy(null); setShowTicketForm(false); setTickets([]); setTicketsError(false); setTicketSubmitting(false)
    setTicketSubject(''); setTicketDescription(''); setTicketError(null)
    load()
    const requestGuard = loadGuard.current
    return () => { requestGuard.next() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, id, hydrated, isAuthenticated])

  // Une acceptation, un refus ou une évolution du remboursement n'arrive
  // jamais tout seul à l'écran : on réactualise au retour sur l'onglet.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible' && hydrated && isAuthenticated) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, id, hydrated, isAuthenticated])

  async function handleConfirmReceived() {
    if (action.current || order?.status !== 'ACCEPTED' || ticketsError || findActiveBonPlanTicket(tickets)) return
    action.current = 'confirm'
    setBusy('confirm')
    const owner = accountId
    try {
      const updated = await confirmBonPlanOrderReceived(id)
      if (accountRef.current !== owner) return
      loadGuard.current.next()
      setRefreshing(false)
      setOrder(previous => previous ? { ...previous, ...updated } : updated)
      toast.success('Réception confirmée. Bon appétit !')
    } catch (err) {
      if (accountRef.current === owner) showApiError(err)
    } finally {
      if (accountRef.current === owner) { action.current = null; setBusy(null) }
    }
  }

  async function handleCreateTicket() {
    if (ticketSubmitting || !order || ticketsError || !canReportNewBonPlanIssue(order.status, tickets)) return
    if (ticketSubject.trim().length < 3) { setTicketError('Décrivez brièvement le problème (3 caractères minimum).'); return }
    if (ticketDescription.trim().length < 3) { setTicketError('Ajoutez quelques détails sur ce qui s\'est passé.'); return }
    setTicketSubmitting(true)
    setTicketError(null)
    const owner = accountId
    try {
      const created = await createBonPlanTicket(id, {
        category: ticketCategory,
        subject: ticketSubject.trim(),
        description: ticketDescription.trim(),
      })
      if (accountRef.current !== owner) return
      loadGuard.current.next()
      setRefreshing(false)
      setTickets(prev => [created, ...prev])
      setShowTicketForm(false)
      toast.success('Réclamation envoyée. Notre support va vérifier votre commande.')
    } catch (err) {
      if (accountRef.current === owner) setTicketError(getApiErrorMessage(err, 'Impossible d\'envoyer la réclamation. Réessayez.'))
    } finally {
      if (accountRef.current === owner) setTicketSubmitting(false)
    }
  }

  if (hydrated && !isAuthenticated) return <AccountSignInPrompt title="Retrouvez vos Bons plans" message="Connectez-vous pour suivre vos commandes et vos paiements en cours." returnTo={`/profile/bons-plans/${id}`} />
  if (!hydrated || !isAuthenticated || scopeAccount !== accountId || loading) return <Skeleton />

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
        <Link href="/profile/bons-plans" className="text-primary text-sm font-medium hover:underline">Retour à Mes Bons plans</Link>
      </div>
    )
  }

  const delivery = order.deliveryMethod === 'DELIVERY'
  const activeTicket = findActiveBonPlanTicket(tickets)
  const canConfirmReceived = order.status === 'ACCEPTED' && !activeTicket && !ticketsError
  const latestTicket = tickets[0] ?? null
  const canReportIssue = !ticketsError && canReportNewBonPlanIssue(order.status, tickets)

  return (
    <div className="max-w-lg mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">

      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/profile/bons-plans')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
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
          <p className="text-sm font-semibold text-text-primary mt-0.5">{BON_PLAN_ORDER_STATUS_LABELS[order.status]}</p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: BON_PLAN_ORDER_STATUS_COLORS[order.status] }}>
          {BON_PLAN_ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      {order.status === 'PAID' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          En attente de l&apos;acceptation du restaurant.
        </div>
      )}
      {order.status === 'ACCEPTED' && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          Le restaurant prépare votre commande. Confirmez sa réception dès que vous l&apos;avez reçue.
        </div>
      )}
      {order.status === 'COMPLETED' && (
        <div className="bg-green-50 rounded-xl px-4 py-3 text-sm text-text-primary">
          Reçue{order.receivedConfirmedAt && ` le ${formatDate(order.receivedConfirmedAt, true)}`}.
        </div>
      )}
      {order.status === 'REFUSED' && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          Cette commande a été refusée par le restaurant{order.refusalReason && ` : « ${order.refusalReason} »`}. Un remboursement est en cours de traitement.
        </div>
      )}
      {order.status === 'REFUND_PENDING' && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          Remboursement en cours de traitement par notre support.
        </div>
      )}
      {order.status === 'REFUNDED' && (
        <div className="bg-surface-grey rounded-xl px-4 py-3 text-sm text-text-secondary">
          Remboursement confirmé{order.refund?.reference && ` (référence ${order.refund.reference})`}.
        </div>
      )}

      {/* Commande */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Restaurant</span>
          <span className="font-medium text-sm text-right">{order.provider?.businessName ?? '-'}</span>
        </div>
        <BonPlanOrderLines lines={order.lines} />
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
          <span className="text-text-secondary text-sm">Total payé</span>
          <span className="font-bold text-primary">{formatPrice(order.totalAmount)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-text-secondary text-sm">Date</span>
          <span className="text-sm">{formatDate(order.createdAt, true)}</span>
        </div>
      </div>

      {/* Réclamation */}
      {ticketsError && <div role="alert" className="rounded-xl border border-border bg-white p-4 text-sm">
        <p>Impossible de vérifier les réclamations. Les actions sont suspendues jusqu’à vérification.</p>
        <Button variant="outline" onClick={() => load({ silent: true })}>Réessayer les réclamations</Button>
      </div>}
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
              onChange={e => setTicketCategory(e.target.value as BonPlanTicketCategory)}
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

      {canConfirmReceived && (
        <Button size="lg" loading={busy === 'confirm'} onClick={handleConfirmReceived}>J&apos;ai reçu ma commande</Button>
      )}
    </div>
  )
}
