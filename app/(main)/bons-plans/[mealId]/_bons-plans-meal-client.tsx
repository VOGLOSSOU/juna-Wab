'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuthStore } from '@/lib/store/auth'
import { getBonPlanMeal, quoteBonPlan } from '@/lib/api/bon-plan'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { writeBonPlanQuote } from '@/lib/utils/bon-plan-session'
import { getApiErrorMessage, isNotFoundError } from '@/lib/utils/api-error'
import { Button } from '@/components/ui/button'
import { formatPrice, MEAL_CATEGORY_LABELS } from '@/lib/utils'
import type { BonPlanMealDetail, BonPlanLineInput, BonPlanCompositionInput, BonPlanQuote, Meal, DeliveryMethod, BonPlanCatalogueProvider } from '@/types'

function deliveryModesOf(provider: BonPlanCatalogueProvider): DeliveryMethod[] {
  return [provider.acceptsDelivery ? 'DELIVERY' as const : null, provider.acceptsPickup ? 'PICKUP' as const : null]
    .filter((m): m is DeliveryMethod => m !== null)
}

// Brouillon de composition, jamais une intention de paiement : pas de
// ownerId, utilisable avant connexion. Conservé pendant la connexion et au
// retour sur cette page (voir docs/les-bons-plans-web.md "Parcours visiteur").
interface BonPlanDraft {
  mainPricingId?: string
  mainFreeAmount?: number
  addons: Record<string, { quantity: number; pricingId?: string; freeAmount?: number }>
  deliveryMethod?: DeliveryMethod
  deliveryAddress?: string
  deliveryCity?: string
  pickupLocation?: string
  note?: string
}

function draftKey(mealId: string) {
  return `bons-plans-draft:${mealId}`
}
function readDraft(mealId: string): BonPlanDraft | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(draftKey(mealId))
    return raw ? (JSON.parse(raw) as BonPlanDraft) : null
  } catch { return null }
}
function writeDraft(mealId: string, draft: BonPlanDraft) {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.setItem(draftKey(mealId), JSON.stringify(draft)) } catch { /* ignore */ }
}
function requiresChoice(meal: Pick<Meal, 'priceType'>): 'pricing' | 'freeAmount' | null {
  if (meal.priceType === 'MULTIPLE') return 'pricing'
  if (meal.priceType === 'RANGE') return 'freeAmount'
  return null
}

function resolveLine(
  meal: Meal,
  role: 'MAIN' | 'ADDON',
  quantity: number,
  pricingId?: string,
  freeAmount?: number
): BonPlanLineInput | null {
  const need = requiresChoice(meal)
  if (need === 'pricing') {
    if (!pricingId) return null
    return { role, mealId: meal.id, pricingId, quantity }
  }
  if (need === 'freeAmount') {
    if (freeAmount == null || !Number.isSafeInteger(freeAmount)) return null
    if (meal.priceMin != null && freeAmount < meal.priceMin) return null
    if (meal.priceMax != null && freeAmount > meal.priceMax) return null
    return { role, mealId: meal.id, freeAmount, quantity }
  }
  return { role, mealId: meal.id, quantity }
}

function Skeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-48 bg-surface-grey rounded-lg" />
      <div className="h-64 bg-surface-grey rounded-2xl" />
      <div className="h-48 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function BonPlanMealClient() {
  const { mealId } = useParams<{ mealId: string }>()
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const accountId = useAuthStore(state => state.user?.id)
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => { setHydrated(true) }, [])

  const [detail, setDetail] = useState<BonPlanMealDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)

  const [mainPricingId, setMainPricingId] = useState<string | undefined>(undefined)
  const [mainFreeAmount, setMainFreeAmount] = useState<number | undefined>(undefined)
  const [addonSelections, setAddonSelections] = useState<Record<string, { quantity: number; pricingId?: string; freeAmount?: number }>>({})
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod | null>(null)
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryCity, setDeliveryCity] = useState('')
  const [pickupLocation, setPickupLocation] = useState('')
  const [note, setNote] = useState('')
  const draftLoaded = useRef(false)

  const [quote, setQuote] = useState<BonPlanQuote | null>(null)
  const [quoteState, setQuoteState] = useState<'idle' | 'loading' | 'fresh' | 'error'>('idle')
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [quoteAttempt, setQuoteAttempt] = useState(0)
  const [handoffError, setHandoffError] = useState<string | null>(null)
  const quoteGuard = useRef(createRequestGuard())
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function load() {
    setLoading(true); setNotFound(false); setLoadError(false)
    let current = true
    getBonPlanMeal(mealId).then(data => { if (current) setDetail(data) })
      .catch(err => { if (!current) return; if (isNotFoundError(err)) setNotFound(true); else setLoadError(true) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }

  useEffect(() => load(), [mealId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Restaure le brouillon (y compris pour un visiteur pas encore connecté,
  // et après un aller-retour par la connexion).
  useEffect(() => {
    if (!detail || draftLoaded.current) return
    draftLoaded.current = true
    const draft = readDraft(mealId)
    if (!draft) {
      const modes = deliveryModesOf(detail.meal.provider)
      setDeliveryMethod(modes[0] ?? null)
      return
    }
    setMainPricingId(draft.mainPricingId)
    setMainFreeAmount(draft.mainFreeAmount)
    setAddonSelections(draft.addons ?? {})
    setDeliveryMethod(draft.deliveryMethod ?? deliveryModesOf(detail.meal.provider)[0] ?? null)
    setDeliveryAddress(draft.deliveryAddress ?? '')
    setDeliveryCity(draft.deliveryCity ?? '')
    setPickupLocation(draft.pickupLocation ?? '')
    setNote(draft.note ?? '')
  }, [detail, mealId])

  // Persiste le brouillon à chaque changement - jamais une intention de
  // paiement, juste une préparation.
  useEffect(() => {
    if (!draftLoaded.current) return
    writeDraft(mealId, {
      mainPricingId, mainFreeAmount, addons: addonSelections,
      deliveryMethod: deliveryMethod ?? undefined, deliveryAddress, deliveryCity, pickupLocation, note,
    })
  }, [mealId, mainPricingId, mainFreeAmount, addonSelections, deliveryMethod, deliveryAddress, deliveryCity, pickupLocation, note])

  const composition = useMemo<BonPlanCompositionInput | null>(() => {
    if (!detail || !deliveryMethod) return null
    const mainLine = resolveLine(detail.meal, 'MAIN', 1, mainPricingId, mainFreeAmount)
    if (!mainLine) return null
    const addonLines: BonPlanLineInput[] = []
    for (const addon of detail.addons) {
      const sel = addonSelections[addon.id]
      if (!sel || sel.quantity <= 0) continue
      const line = resolveLine(addon, 'ADDON', sel.quantity, sel.pricingId, sel.freeAmount)
      if (!line) return null // sélection incomplète (variante/montant manquant)
      addonLines.push(line)
    }
    if (deliveryMethod === 'DELIVERY' && !deliveryAddress.trim()) return null
    return {
      providerId: detail.meal.providerId!,
      lines: [mainLine, ...addonLines],
      deliveryMethod,
      ...(deliveryMethod === 'DELIVERY' ? { deliveryAddress: deliveryAddress.trim(), deliveryCity: deliveryCity.trim() || undefined } : {}),
      ...(deliveryMethod === 'PICKUP' && pickupLocation.trim() ? { pickupLocation: pickupLocation.trim() } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    }
  }, [detail, mainPricingId, mainFreeAmount, addonSelections, deliveryMethod, deliveryAddress, deliveryCity, pickupLocation, note])

  // Devis authentifié uniquement - jamais calculé côté client. Toute
  // modification de la composition invalide immédiatement le devis
  // précédent ; seule la réponse la plus récente peut l'écrire (createRequestGuard).
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!hydrated || !isAuthenticated || !accountId || !composition) {
      quoteGuard.current.next()
      setQuote(null)
      setQuoteState('idle')
      return
    }
    const version = quoteGuard.current.next()
    setQuoteState('loading'); setHandoffError(null)
    debounceRef.current = setTimeout(() => {
      quoteBonPlan(composition).then(res => {
        if (!quoteGuard.current.isCurrent(version)) return
        setQuote(res); setQuoteState('fresh'); setQuoteError(null)
      }).catch(err => {
        if (!quoteGuard.current.isCurrent(version)) return
        setQuote(null); setQuoteState('error')
        setQuoteError(getApiErrorMessage(err, 'Impossible de calculer le devis. Vérifiez votre sélection.'))
      })
    }, 500)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, accountId, JSON.stringify(composition), quoteAttempt])

  if (loading) return <Skeleton />

  if (notFound) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Ce Bon plan n&apos;est plus disponible.</p>
        <Link href="/bons-plans" className="text-primary text-sm font-medium hover:underline">Voir les autres Bons plans</Link>
      </div>
    )
  }
  if (loadError || !detail) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Impossible de charger ce Bon plan. Vérifiez votre connexion.</p>
        <button onClick={load} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
      </div>
    )
  }

  const { meal, addons } = detail
  const modes = deliveryModesOf(meal.provider)
  const addonCategories: string[] = []
  const addonsByCategory: Record<string, Meal[]> = {}
  for (const a of addons) {
    const key = a.category ?? 'OTHER'
    if (!addonsByCategory[key]) { addonsByCategory[key] = []; addonCategories.push(key) }
    addonsByCategory[key].push(a)
  }

  function setAddonQuantity(id: string, quantity: number) {
    setAddonSelections(prev => ({ ...prev, [id]: { ...prev[id], quantity: Math.max(0, Math.min(10, quantity)) } }))
  }
  function setAddonPricing(id: string, pricingId: string) {
    setAddonSelections(prev => ({ ...prev, [id]: { ...prev[id], quantity: prev[id]?.quantity ?? 1, pricingId } }))
  }
  function setAddonFreeAmount(id: string, freeAmount: number | undefined) {
    setAddonSelections(prev => ({ ...prev, [id]: { ...prev[id], quantity: prev[id]?.quantity ?? 1, freeAmount } }))
  }

  const canContinue = isAuthenticated && quoteState === 'fresh' && !!quote && !!composition

  function handleContinue() {
    if (!canContinue || !quote || !composition || !accountId) return
    if (!writeBonPlanQuote(mealId, accountId, composition, quote)) {
      setHandoffError('Impossible d’enregistrer votre sélection. Autorisez le stockage du navigateur puis réessayez.'); return
    }
    router.push(`/bons-plans/checkout?mealId=${encodeURIComponent(mealId)}`)
  }

  const mainNeed = requiresChoice(meal)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary flex-shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <h1 className="text-xl sm:text-2xl font-semibold truncate">{meal.name}</h1>
      </div>

      {/* Plat principal */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex gap-4">
          <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-surface-grey flex-shrink-0">
            {meal.imageUrl ? <Image src={meal.imageUrl} alt={meal.name} fill className="object-cover" /> : (
              <div className="w-full h-full flex items-center justify-center text-text-light">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-text-secondary">{meal.provider?.businessName}</p>
            <p className="font-semibold text-sm">{meal.name}</p>
            {meal.description && <p className="text-xs text-text-secondary mt-1 line-clamp-2">{meal.description}</p>}
            {meal.includedItems && meal.includedItems.length > 0 && (
              <p className="text-xs text-text-light mt-1">
                Inclus : {meal.includedItems.map(i => i.quantity && i.quantity > 1 ? `${i.label} ×${i.quantity}` : i.label).join(', ')}
              </p>
            )}
          </div>
        </div>

        {mainNeed === 'pricing' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-primary">Choisissez une option *</label>
            <div className="flex flex-wrap gap-2">
              {meal.pricings?.map(p => (
                <button key={p.id} type="button" onClick={() => setMainPricingId(p.id)}
                  className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${mainPricingId === p.id ? 'border-primary bg-primary-surface text-primary' : 'border-border'}`}>
                  {p.label} · {formatPrice(p.price)}
                </button>
              ))}
            </div>
          </div>
        )}
        {mainNeed === 'freeAmount' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-primary">
              Montant libre * ({formatPrice(meal.priceMin ?? 0)} - {formatPrice(meal.priceMax ?? 0)})
            </label>
            <input type="number" inputMode="numeric" min={meal.priceMin ?? 0} max={meal.priceMax ?? undefined}
              value={mainFreeAmount ?? ''} onChange={e => setMainFreeAmount(e.target.value ? Number(e.target.value) : undefined)}
              className="w-40 px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        )}
      </div>

      {/* Suppléments */}
      {addons.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-5">
          <p className="font-semibold text-sm">Suppléments <span className="font-normal text-text-secondary">(facultatifs)</span></p>
          {addonCategories.map(category => (
            <div key={category} className="flex flex-col gap-3">
              <p className="text-xs font-semibold text-text-light uppercase tracking-widest">{MEAL_CATEGORY_LABELS[category as keyof typeof MEAL_CATEGORY_LABELS] ?? category}</p>
              {addonsByCategory[category].map(addon => {
                const sel = addonSelections[addon.id]
                const qty = sel?.quantity ?? 0
                const need = requiresChoice(addon)
                return (
                  <div key={addon.id} className="flex flex-col gap-2 border-b border-divider pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{addon.name}</p>
                        {need !== 'freeAmount' && <p className="text-xs text-text-secondary">
                          {need === 'pricing' ? 'À partir de ' : ''}{formatPrice(need === 'pricing' ? Math.min(...(addon.pricings?.map(p => p.price) ?? [0])) : (addon.price ?? 0))}
                        </p>}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button type="button" onClick={() => setAddonQuantity(addon.id, qty - 1)} disabled={qty === 0}
                          className="w-7 h-7 rounded-lg border border-border flex items-center justify-center text-text-secondary disabled:opacity-40">−</button>
                        <span className="w-5 text-center text-sm font-medium">{qty}</span>
                        <button type="button" onClick={() => setAddonQuantity(addon.id, qty + 1)}
                          className="w-7 h-7 rounded-lg border border-border flex items-center justify-center text-text-secondary">+</button>
                      </div>
                    </div>
                    {qty > 0 && need === 'pricing' && (
                      <div className="flex flex-wrap gap-2">
                        {addon.pricings?.map(p => (
                          <button key={p.id} type="button" onClick={() => p.id && setAddonPricing(addon.id, p.id)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${sel?.pricingId === p.id ? 'border-primary bg-primary-surface text-primary' : 'border-border'}`}>
                            {p.label} · {formatPrice(p.price)}
                          </button>
                        ))}
                      </div>
                    )}
                    {qty > 0 && need === 'freeAmount' && (
                      <input type="number" inputMode="numeric" min={addon.priceMin ?? 0} max={addon.priceMax ?? undefined}
                        placeholder={`${formatPrice(addon.priceMin ?? 0)} - ${formatPrice(addon.priceMax ?? 0)}`}
                        value={sel?.freeAmount ?? ''} onChange={e => setAddonFreeAmount(addon.id, e.target.value ? Number(e.target.value) : undefined)}
                        className="w-40 px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* Réception */}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3">
        <p className="font-semibold text-sm">Mode de réception</p>
        {modes.length === 0 ? (
          <p className="text-sm text-text-secondary">Ce restaurant n&apos;a indiqué aucun mode de réception pour le moment.</p>
        ) : (
          <div className="flex gap-2">
            {modes.map(m => (
              <button key={m} type="button" onClick={() => setDeliveryMethod(m)}
                className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${deliveryMethod === m ? 'border-primary bg-primary-surface text-primary' : 'border-border'}`}>
                {m === 'DELIVERY' ? 'Livraison' : 'Retrait sur place'}
              </button>
            ))}
          </div>
        )}
        {deliveryMethod === 'DELIVERY' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} placeholder="Adresse de livraison *"
              className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            <input value={deliveryCity} onChange={e => setDeliveryCity(e.target.value)} placeholder="Ville (optionnel)"
              className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        )}
        {deliveryMethod === 'PICKUP' && (
          <input value={pickupLocation} onChange={e => setPickupLocation(e.target.value)} placeholder="Précision sur le retrait (optionnel)"
            className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        )}
        <textarea value={note} onChange={e => setNote(e.target.value.slice(0, 500))} rows={2} placeholder="Note pour le restaurant (optionnel)"
          className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>

      {/* Devis */}
      {handoffError && <p role="alert" className="text-sm text-error">{handoffError}</p>}
      <div className="bg-white rounded-xl border border-border p-5 flex flex-col gap-3 sticky bottom-4 shadow-lg">
        {!isAuthenticated ? (
          <>
            <p className="text-sm text-text-secondary">Connectez-vous pour obtenir le devis et commander.</p>
            <Link href={`/auth/login?redirect=${encodeURIComponent(`/bons-plans/${mealId}`)}`}>
              <Button size="lg" className="w-full">Se connecter</Button>
            </Link>
          </>
        ) : quoteState === 'error' ? (
          <><p role="alert" className="text-sm text-error">{quoteError}</p><Button variant="outline" onClick={() => setQuoteAttempt(n => n + 1)}>Réessayer le devis</Button></>
        ) : quoteState === 'fresh' && quote ? (
          <>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary text-sm">Total</span>
              <span className="text-xl font-bold text-primary">{formatPrice(quote.totalAmount)}</span>
            </div>
            <Button size="lg" onClick={handleContinue} disabled={!canContinue}>Continuer</Button>
          </>
        ) : composition === null ? (
          <p className="text-sm text-text-secondary">Complétez votre sélection pour voir le prix.</p>
        ) : (
          <p className="text-sm text-text-secondary flex items-center gap-2">
            <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
            Calcul du devis...
          </p>
        )}
      </div>
    </div>
  )
}
