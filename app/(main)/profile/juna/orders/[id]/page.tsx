'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getJunaOrder, confirmJunaOrderReceived } from '@/lib/api/juna'
import { cancelOrder } from '@/lib/api/orders'
import { Button } from '@/components/ui/button'
import { formatPrice, formatDate, JUNA_ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import { showApiError } from '@/lib/utils/api-error'
import type { JunaOrder } from '@/types'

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
  const { isAuthenticated, hydrated } = useAuthGuard()

  const [order, setOrder] = useState<JunaOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [busy, setBusy] = useState<'confirm' | 'cancel' | null>(null)
  const action = useRef<string | null>(null)

  function load() {
    return getJunaOrder(id)
      .then(data => setOrder(data))
      .catch(() => setNotFound(true))
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    let current = true
    setLoading(true)
    load().finally(() => { if (current) setLoading(false) })
    return () => { current = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, hydrated, isAuthenticated])

  async function handleConfirmReceived() {
    if (action.current) return
    action.current = 'confirm'
    setBusy('confirm')
    try {
      const updated = await confirmJunaOrderReceived(id)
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
      await load()
      toast.success('Commande annulée. Votre plat a été recrédité.')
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

  return (
    <div className="max-w-lg mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">

      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/profile/juna')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <h1 className="text-2xl font-semibold">Commande {order.orderNumber}</h1>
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
          En attente de l&apos;acceptation du restaurant. Vous pouvez encore annuler cette commande sans frais — votre plat sera recrédité sur votre pass.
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
