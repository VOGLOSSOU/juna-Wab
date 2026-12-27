'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getJunaPurchase, createJunaOrder } from '@/lib/api/juna'
import { getMeal } from '@/lib/api/meals'
import { generateRequestId } from '@/lib/utils/request-id'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatPrice } from '@/lib/utils'
import { getApiErrorCode, getApiErrorMessage, isNotFoundError } from '@/lib/utils/api-error'
import type { JunaPurchase, JunaPurchaseItemSnapshot, DeliveryMethod } from '@/types'

interface JunaOrderIntent { clientRequestId: string; ownerId: string }

function orderStorageKey(purchaseId: string, mealId: string) {
  return `juna-order:${purchaseId}:${mealId}`
}
function readOrderIntent(purchaseId: string, mealId: string, accountId: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(orderStorageKey(purchaseId, mealId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as JunaOrderIntent
    return parsed.ownerId === accountId ? parsed.clientRequestId : null
  } catch { return null }
}
function writeOrderIntent(purchaseId: string, mealId: string, accountId: string, clientRequestId: string) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(
      orderStorageKey(purchaseId, mealId),
      JSON.stringify({ clientRequestId, ownerId: accountId } satisfies JunaOrderIntent),
    )
  } catch { /* ignore */ }
}
function clearOrderIntent(purchaseId: string, mealId: string) {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.removeItem(orderStorageKey(purchaseId, mealId)) } catch { /* ignore */ }
}

const FRIENDLY_ERRORS: Record<string, string> = {
  JUNA_MEAL_UNAVAILABLE: "Ce plat n'est plus disponible chez ce restaurant.",
  JUNA_MEAL_NOT_INCLUDED: "Ce plat ne fait plus partie de votre pass.",
  JUNA_INSUFFICIENT_CREDITS: 'Votre pass ne contient plus assez de crédits pour cette commande.',
  JUNA_PURCHASE_EXPIRED: 'Votre pass a expiré. Achetez un nouveau pass pour continuer.',
  JUNA_DELIVERY_METHOD_UNAVAILABLE: 'Ce restaurant ne propose pas ce mode de réception. Choisissez l\'autre option.',
}

function Skeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-40 bg-surface-grey rounded-lg" />
      <div className="h-20 bg-surface-grey rounded-xl" />
      <div className="h-48 bg-surface-grey rounded-xl" />
    </div>
  )
}

export default function JunaOrderCreatePage() {
  const { purchaseId, mealId } = useParams<{ purchaseId: string; mealId: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard()
  const accountId = useAuthStore(state => state.user?.id)

  const [purchase, setPurchase] = useState<JunaPurchase | null>(null)
  const [item, setItem] = useState<JunaPurchaseItemSnapshot | null>(null)
  const [modes, setModes] = useState<DeliveryMethod[]>([])
  const [modesError, setModesError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod | null>(null)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  const clientRequestId = useRef('')

  function load() {
    setLoading(true)
    setNotFound(false)
    setLoadError(false)
    setModesError(false)
    let current = true
    getJunaPurchase(purchaseId).then(data => {
      if (!current) return
      const found = data.checkout.itemsSnapshot.find(i => i.mealId === mealId)
      if (!found) { setNotFound(true); return }
      setPurchase(data)
      setItem(found)
      if (accountId) {
        clientRequestId.current = readOrderIntent(purchaseId, mealId, accountId) ?? generateRequestId()
        writeOrderIntent(purchaseId, mealId, accountId, clientRequestId.current)
      }
      // Source de vérité : le plat/restaurant actuel, jamais l'offre - une
      // offre dépubliée ou modifiée depuis l'achat ne doit jamais faire
      // apparaître un mode de réception que le restaurant ne propose plus.
      getMeal(mealId).then(meal => {
        if (!current) return
        const available: DeliveryMethod[] = [
          meal.provider?.acceptsDelivery ? 'DELIVERY' as const : null,
          meal.provider?.acceptsPickup ? 'PICKUP' as const : null,
        ].filter((m): m is DeliveryMethod => m !== null)
        setModes(available)
        setDeliveryMethod(available[0] ?? null)
      }).catch(() => { if (current) setModesError(true) })
    }).catch(err => { if (current) { if (isNotFoundError(err)) setNotFound(true); else setLoadError(true) } })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !accountId) return
    return load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchaseId, mealId, hydrated, isAuthenticated, accountId])

  async function handleSubmit() {
    if (submitting.current || !purchase || !item) return
    if (!deliveryMethod) { setError('Choisissez un mode de réception.'); return }
    if (deliveryMethod === 'DELIVERY' && !address.trim()) { setError('Renseignez votre adresse de livraison.'); return }
    submitting.current = true
    setBusy(true)
    setError(null)
    try {
      const order = await createJunaOrder({
        clientRequestId: clientRequestId.current,
        junaPurchaseId: purchase.id,
        mealId: item.mealId,
        deliveryMethod,
        ...(deliveryMethod === 'DELIVERY' ? { deliveryAddress: address.trim(), deliveryCity: city.trim() || undefined } : {}),
      })
      clearOrderIntent(purchaseId, mealId)
      router.replace(`/profile/juna/orders/${order.id}`)
    } catch (err) {
      const code = getApiErrorCode(err)
      setError((code && FRIENDLY_ERRORS[code]) || getApiErrorMessage(err, 'Impossible de passer cette commande. Réessayez.'))
      submitting.current = false
      setBusy(false)
    }
  }

  if (!hydrated || !isAuthenticated || loading) return <Skeleton />

  if (loadError) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Impossible de charger ce pass. Vérifiez votre connexion.</p>
        <button onClick={load} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
      </div>
    )
  }

  if (notFound || !purchase || !item) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Ce plat n&apos;est pas disponible sur ce pass.</p>
        <Link href={`/profile/juna/${purchaseId}`} className="text-primary text-sm font-medium hover:underline">Retour au pass</Link>
      </div>
    )
  }

  const expired = new Date(purchase.expiresAt).getTime() <= Date.now()
  const exhausted = purchase.mealsRemaining <= 0

  if (expired || exhausted || !item.available) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">
          {expired ? 'Ce pass a expiré.' : exhausted ? 'Ce pass n\'a plus de crédits disponibles.' : 'Ce plat n\'est plus disponible.'}
        </p>
        <Link href={`/profile/juna/${purchaseId}`} className="text-primary text-sm font-medium hover:underline">Retour au pass</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold">Commander</h1>

      <div className="flex min-w-0 items-center gap-4 rounded-xl border border-border bg-white p-5">
        {item.imageUrl && <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg"><Image src={item.imageUrl} alt={item.name} fill sizes="80px" className="object-cover" /></div>}
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">{item.name}</h2>
          <p className="text-xs text-text-secondary">{item.providerName}</p>
          <p className="mt-1 text-sm text-primary font-medium">1 plat de votre pass ({purchase.mealsRemaining} restants)</p>
        </div>
      </div>

      <fieldset disabled={busy} className="flex flex-col gap-4 rounded-xl border border-border bg-white p-5">
        <legend className="px-1 font-semibold">Mode de réception</legend>
        {modesError ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-sm text-error">Impossible de vérifier les modes de réception proposés par ce restaurant.</p>
            <button type="button" onClick={load} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
          </div>
        ) : modes.length === 0 ? (
          <p className="text-sm text-text-secondary">Ce restaurant ne propose aucun mode de réception pour le moment. Contactez le support.</p>
        ) : modes.length > 1 ? (
          <div className="grid grid-cols-2 gap-3">
            {modes.map(mode => (
              <button type="button" key={mode} aria-pressed={deliveryMethod === mode}
                onClick={() => setDeliveryMethod(mode)}
                className={`rounded-lg border-2 p-4 text-sm font-semibold ${deliveryMethod === mode ? 'border-primary bg-primary-surface text-primary' : 'border-border'}`}>
                {mode === 'DELIVERY' ? 'Livraison à domicile' : 'Retrait sur place'}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm">{modes[0] === 'DELIVERY' ? 'Ce restaurant propose uniquement la livraison.' : 'Ce restaurant propose uniquement le retrait sur place.'}</p>
        )}
        {deliveryMethod === 'PICKUP' && (
          <p className="text-sm text-text-secondary">Vous retirerez votre plat directement chez {item.providerName}.</p>
        )}
        {deliveryMethod === 'DELIVERY' && (
          <>
            <Input label="Adresse de livraison" value={address} onChange={event => setAddress(event.target.value)} placeholder="Rue, quartier et repère" required />
            <Input label="Ville (optionnel)" value={city} onChange={event => setCity(event.target.value)} placeholder="Cotonou" />
          </>
        )}
      </fieldset>

      {error && <p role="alert" className="rounded-lg border border-error/20 bg-red-50 p-3 text-sm text-error">{error}</p>}

      <Button size="lg" loading={busy} disabled={modes.length === 0} onClick={handleSubmit}>Confirmer la commande</Button>
      <p className="text-center text-xs text-text-secondary">
        Ce plat est réservé sur votre pass dès la commande. Il vous sera recrédité si le restaurant la refuse ou si vous l&apos;annulez avant son acceptation.
      </p>
    </div>
  )
}
