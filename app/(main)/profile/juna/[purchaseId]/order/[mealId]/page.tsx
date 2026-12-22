'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getJunaPurchase, getJunaOffer, createJunaOrder } from '@/lib/api/juna'
import { generateRequestId } from '@/lib/utils/request-id'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatPrice } from '@/lib/utils'
import { getApiErrorCode, getApiErrorMessage } from '@/lib/utils/api-error'
import type { JunaPurchase, JunaPurchaseItemSnapshot, DeliveryMethod } from '@/types'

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

  const [purchase, setPurchase] = useState<JunaPurchase | null>(null)
  const [item, setItem] = useState<JunaPurchaseItemSnapshot | null>(null)
  const [modes, setModes] = useState<DeliveryMethod[]>(['DELIVERY', 'PICKUP'])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod | null>(null)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  const clientRequestId = useRef(generateRequestId())

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    let current = true
    getJunaPurchase(purchaseId).then(data => {
      if (!current) return
      const found = data.checkout.itemsSnapshot.find(i => i.mealId === mealId)
      if (!found) { setNotFound(true); return }
      setPurchase(data)
      setItem(found)
      // Meilleur effort : si le plat est toujours dans l'offre en cours, on
      // affine les modes de réception proposés. Un plat renommé/retiré de
      // l'offre depuis l'achat retombe simplement sur les deux options.
      getJunaOffer(data.offerId).then(offer => {
        if (!current) return
        const offerMeal = offer.items.find(i => i.mealId === mealId)?.meal
        if (offerMeal) {
          const available: DeliveryMethod[] = [
            offerMeal.provider.acceptsDelivery ? 'DELIVERY' as const : null,
            offerMeal.provider.acceptsPickup ? 'PICKUP' as const : null,
          ].filter((m): m is DeliveryMethod => m !== null)
          if (available.length > 0) { setModes(available); setDeliveryMethod(available[0]) }
        }
      }).catch(() => { /* best-effort only */ })
    }).catch(() => { if (current) setNotFound(true) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [purchaseId, mealId, hydrated, isAuthenticated])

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
      router.replace(`/profile/juna/orders/${order.id}`)
    } catch (err) {
      const code = getApiErrorCode(err)
      setError((code && FRIENDLY_ERRORS[code]) || getApiErrorMessage(err, 'Impossible de passer cette commande. Réessayez.'))
      submitting.current = false
      setBusy(false)
    }
  }

  if (!hydrated || !isAuthenticated || loading) return <Skeleton />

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
        {modes.length > 1 ? (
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

      <Button size="lg" loading={busy} onClick={handleSubmit}>Confirmer la commande</Button>
      <p className="text-center text-xs text-text-secondary">
        Ce plat sera prélevé sur votre pass dès que le restaurant acceptera votre commande.
      </p>
    </div>
  )
}
