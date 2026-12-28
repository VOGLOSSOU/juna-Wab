'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getBonPlanMeal, quoteBonPlan } from '@/lib/api/bon-plan'
import { readBonPlanIntent, readBonPlanSelection, writeBonPlanQuote, type BonPlanSelection } from '@/lib/utils/bon-plan-session'
import { getApiErrorMessage, isNotFoundError } from '@/lib/utils/api-error'
import { formatPrice } from '@/lib/utils'
import { BonPlanOrderLines } from '@/components/bon-plans/order-lines'
import type { BonPlanCatalogueProvider, BonPlanCompositionInput, BonPlanQuote, DeliveryMethod } from '@/types'

export default function BonPlanReceptionClient() {
  const { hydrated, isAuthenticated } = useAuthGuard()
  const accountId = useAuthStore(state => state.user?.id)
  const router = useRouter()
  const mealId = useSearchParams().get('mealId') ?? ''
  const scope = `${accountId ?? ''}:${mealId}`
  const [loadedScope, setLoadedScope] = useState('')
  const [selection, setSelection] = useState<BonPlanSelection | null>(null)
  const [provider, setProvider] = useState<BonPlanCatalogueProvider | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [method, setMethod] = useState<DeliveryMethod | null>(null)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [pickup, setPickup] = useState('')
  const [quote, setQuote] = useState<BonPlanQuote | null>(null)
  const [quoteFor, setQuoteFor] = useState('')
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [quoteAttempt, setQuoteAttempt] = useState(0)
  const [handoffError, setHandoffError] = useState<string | null>(null)

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !accountId) return
    let current = true
    setLoadedScope(scope); setLoading(true); setLoadError(null); setSelection(null); setProvider(null)
    setMethod(null); setAddress(''); setCity(''); setPickup(''); setHandoffError(null)
    // An unresolved payment takes priority over a new editable selection.
    if (readBonPlanIntent(mealId, accountId)?.submitted) {
      router.replace(`/bons-plans/checkout?mealId=${encodeURIComponent(mealId)}`)
      return
    }
    const saved = readBonPlanSelection(mealId, accountId)
    if (!saved) { setLoading(false); return }
    setSelection(saved)
    getBonPlanMeal(mealId).then(detail => {
      if (!current) return
      if (detail.meal.providerId !== saved.providerId) { setLoadError('Ce repas doit être choisi à nouveau.'); return }
      setProvider(detail.meal.provider)
      setMethod(detail.meal.provider.acceptsPickup ? 'PICKUP' : detail.meal.provider.acceptsDelivery ? 'DELIVERY' : null)
    }).catch(err => {
      if (current) setLoadError(isNotFoundError(err) ? 'Ce repas n’est plus disponible. Modifiez votre sélection.' : 'Impossible de vérifier les modes de réception. Réessayez.')
    }).finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [hydrated, isAuthenticated, accountId, mealId, scope, attempt, router])

  const composition = useMemo<BonPlanCompositionInput | null>(() => {
    if (loadedScope !== scope || !selection || !provider || !method) return null
    if ((method === 'DELIVERY' && (!provider.acceptsDelivery || !address.trim())) || (method === 'PICKUP' && !provider.acceptsPickup)) return null
    return { providerId: selection.providerId, lines: selection.lines, note: selection.note,
      deliveryMethod: method,
      ...(method === 'DELIVERY' ? { deliveryAddress: address.trim(), ...(city.trim() ? { deliveryCity: city.trim() } : {}) } : pickup.trim() ? { pickupLocation: pickup.trim() } : {}),
    }
  }, [selection, provider, method, address, city, pickup, loadedScope, scope])
  const compositionKey = JSON.stringify(composition)
  useEffect(() => {
    let current = true
    setQuote(null); setQuoteFor(''); setQuoteError(null); setHandoffError(null)
    if (!composition || !isAuthenticated) return
    const timeout = setTimeout(() => {
      quoteBonPlan(composition).then(data => { if (current) { setQuote(data); setQuoteFor(compositionKey) } })
        .catch(err => { if (current) setQuoteError(getApiErrorMessage(err, 'Impossible de vérifier le total. Réessayez.')) })
    }, 350)
    return () => { current = false; clearTimeout(timeout) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compositionKey, quoteAttempt, scope, isAuthenticated])

  if (!hydrated || !isAuthenticated || loading || loadedScope !== scope) return <div className="mx-auto max-w-2xl space-y-6 px-5 py-10" role="status">Chargement de votre repas…</div>
  if (loadError) return <div className="mx-auto max-w-md space-y-4 px-5 py-16 text-center"><p role="alert">{loadError}</p><button type="button" onClick={() => setAttempt(n => n + 1)} className="block w-full font-semibold text-primary">Réessayer</button><Link href={`/bons-plans/${mealId}`} className="inline-block text-sm text-primary underline">Modifier mon repas</Link></div>
  if (!selection || !provider) return <div className="mx-auto max-w-md space-y-4 px-5 py-16 text-center"><p>Choisissez un repas pour continuer.</p><Link href="/bons-plans" className="font-semibold text-primary">Voir les Bons plans</Link></div>

  const ready = !!quote && !!composition && quoteFor === compositionKey
  function continueToPayment() {
    if (!ready || !quote || !composition || !accountId) return
    if (!writeBonPlanQuote(mealId, accountId, composition, quote)) { setHandoffError('Impossible d’enregistrer la réception. Autorisez le stockage du navigateur puis réessayez.'); return }
    router.push(`/bons-plans/checkout?mealId=${encodeURIComponent(mealId)}`)
  }
  return <div className="mx-auto max-w-2xl space-y-7 px-5 pb-36 pt-7 sm:px-8 sm:pt-10">
    <Link href={`/bons-plans/${mealId}`} className="inline-flex items-center gap-2 text-sm font-medium text-primary"><span aria-hidden="true">←</span> Modifier mon repas</Link>
    <div><p className="mb-2 text-sm text-text-secondary">{selection.providerName}</p><h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">Comment souhaitez-vous recevoir votre repas ?</h1></div>
    <fieldset className="space-y-3"><legend className="sr-only">Mode de réception</legend>
      {!provider.acceptsPickup && !provider.acceptsDelivery && <p role="alert" className="text-sm text-error">Ce restaurant ne propose actuellement aucun mode de réception.</p>}
      {([{ value: 'PICKUP', label: 'Retrait sur place', subtitle: 'Récupérez votre repas au restaurant.', available: provider.acceptsPickup }, { value: 'DELIVERY', label: 'Livraison', subtitle: 'À organiser directement avec le restaurant.', available: provider.acceptsDelivery }] as const).filter(option => option.available).map(option => <label key={option.value} className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 ${method === option.value ? 'border-primary bg-primary-surface' : 'border-border bg-white'}`}><input type="radio" name="bon-plan-reception" value={option.value} checked={method === option.value} onChange={() => setMethod(option.value)} className="h-4 w-4 accent-primary" /><span><span className="block font-semibold">{option.label}</span><span className="mt-1 block text-sm text-text-secondary">{option.subtitle}</span></span></label>)}
    </fieldset>
    {method === 'DELIVERY' && <div className="space-y-4"><label className="block space-y-2 text-sm font-medium"><span>Adresse de livraison *</span><input value={address} maxLength={300} onChange={e => setAddress(e.target.value)} autoComplete="street-address" placeholder="Quartier, rue et point de repère" className="w-full rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-primary" /></label><label className="block space-y-2 text-sm font-medium"><span>Ville (facultatif)</span><input value={city} maxLength={120} onChange={e => setCity(e.target.value)} autoComplete="address-level2" className="w-full rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-primary" /></label></div>}
    {method === 'PICKUP' && <label className="block space-y-2 text-sm font-medium"><span>Une précision pour le retrait ?</span><input value={pickup} maxLength={300} onChange={e => setPickup(e.target.value)} placeholder="Facultatif" className="w-full rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-primary" /></label>}
    <div className="space-y-4 border-t border-divider pt-6"><h2 className="text-lg font-bold">Votre repas</h2><BonPlanOrderLines lines={quote?.lines ?? selection.preview.lines} />{selection.note && <p className="whitespace-pre-line break-words text-sm text-text-secondary"><span className="font-medium text-text-primary">Votre note : </span>{selection.note}</p>}</div>
    {ready && quote && quote.totalAmount !== selection.preview.totalAmount && <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Le prix a été actualisé depuis votre sélection. Vérifiez le nouveau total avant de continuer.</p>}
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-white/95 px-5 pt-3 backdrop-blur-sm" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}><div className="mx-auto max-w-2xl space-y-2">
      {(handoffError || quoteError) && <p role="alert" className="text-sm text-error">{handoffError || quoteError}{quoteError && <button type="button" onClick={() => setQuoteAttempt(n => n + 1)} className="ml-2 font-semibold underline">Réessayer le devis</button>}</p>}
      {method === 'DELIVERY' && !address.trim() && <p className="text-center text-sm text-text-secondary">Renseignez votre adresse pour continuer.</p>}
      <button type="button" onClick={continueToPayment} disabled={!ready} className="min-h-14 w-full rounded-2xl bg-primary px-5 py-3 text-base font-bold text-white transition hover:bg-primary-light disabled:bg-primary/40">{ready && quote ? `Passer au paiement · ${formatPrice(quote.totalAmount, 'F')}` : composition ? 'Vérification du total…' : 'Passer au paiement'}</button>
    </div></div>
  </div>
}
