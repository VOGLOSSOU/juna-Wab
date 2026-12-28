'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store/auth'
import { getBonPlanMeal, previewBonPlan } from '@/lib/api/bon-plan'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { writeBonPlanSelection } from '@/lib/utils/bon-plan-session'
import { getApiErrorMessage, isNotFoundError } from '@/lib/utils/api-error'
import { formatPrice } from '@/lib/utils'
import { BonPlanPriceChoice, bonPlanLine, bonPlanItemPrice, BonPlanQuantity } from '@/components/bon-plans/meal-choice'
import type { BonPlanMealDetail, BonPlanLineInput, BonPlanPreview, Meal } from '@/types'

type AddonSelection = { quantity: number; pricingId?: string; freeAmount?: number }
interface Draft { quantity: number; pricingId?: string; freeAmount?: number; addons: Record<string, AddonSelection>; note: string }
const emptyDraft = (): Draft => ({ quantity: 1, addons: {}, note: '' })
const categories = [{ key: 'STARTER', label: 'Entrées' }, { key: 'DESSERT', label: 'Desserts' }, { key: 'DRINK', label: 'Boissons / Jus' }] as const

export default function BonPlanMealClient() {
  const { mealId } = useParams<{ mealId: string }>()
  const router = useRouter()
  const accountId = useAuthStore(state => state.user?.id)
  const scope = `${accountId ?? 'guest'}:${mealId}`
  const [detail, setDetail] = useState<BonPlanMealDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [draftScope, setDraftScope] = useState('')
  const [preview, setPreview] = useState<BonPlanPreview | null>(null)
  const [previewFor, setPreviewFor] = useState('')
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [previewAttempt, setPreviewAttempt] = useState(0)
  const [handoffError, setHandoffError] = useState<string | null>(null)
  const loadGuard = useRef(createRequestGuard())

  const load = useCallback(() => {
    const version = loadGuard.current.next()
    setLoading(true); setLoadError(false); setNotFound(false)
    getBonPlanMeal(mealId).then(data => { if (loadGuard.current.isCurrent(version)) setDetail(data) })
      .catch(err => { if (loadGuard.current.isCurrent(version)) { if (isNotFoundError(err)) setNotFound(true); else setLoadError(true) } })
      .finally(() => { if (loadGuard.current.isCurrent(version)) setLoading(false) })
  }, [mealId])
  useEffect(() => { load(); const guard = loadGuard.current; return () => { guard.next() } }, [load])

  useEffect(() => {
    if (!detail || detail.meal.id !== mealId) return
    let restored = emptyDraft()
    try {
      const stored = JSON.parse(sessionStorage.getItem(`bons-plans-draft:${scope}`) ?? 'null')
      if (stored && typeof stored === 'object') restored = {
        quantity: Number.isInteger(stored.quantity) ? Math.min(10, Math.max(1, stored.quantity)) : 1,
        pricingId: typeof stored.pricingId === 'string' ? stored.pricingId : undefined,
        freeAmount: typeof stored.freeAmount === 'number' ? stored.freeAmount : undefined,
        addons: stored.addons && typeof stored.addons === 'object' ? stored.addons : {},
        note: typeof stored.note === 'string' ? stored.note.slice(0, 500) : '',
      }
    } catch { /* An unreadable draft is not a submitted payment. */ }
    setDraft(restored); setDraftScope(scope); setHandoffError(null)
  }, [detail, mealId, scope])
  useEffect(() => {
    if (draftScope !== scope) return
    try { sessionStorage.setItem(`bons-plans-draft:${scope}`, JSON.stringify(draft)) } catch { /* The explicit handoff below must still succeed. */ }
  }, [draft, draftScope, scope])

  const lines = useMemo<BonPlanLineInput[] | null>(() => {
    if (!detail || detail.meal.id !== mealId || draftScope !== scope) return null
    const main = bonPlanLine(detail.meal, 'MAIN', draft.quantity, draft.pricingId, draft.freeAmount)
    if (!main) return null
    const result = [main]
    for (const addon of detail.addons) {
      const selection = draft.addons[addon.id]
      if (!selection || selection.quantity <= 0) continue
      const line = bonPlanLine(addon, 'ADDON', selection.quantity, selection.pricingId, selection.freeAmount)
      if (!line) return null
      result.push(line)
    }
    return result.length <= 20 ? result : null
  }, [detail, draft, draftScope, mealId, scope])
  const previewInput = useMemo(() => lines && detail ? { providerId: detail.meal.providerId!, lines } : null, [lines, detail])
  const selectionKey = JSON.stringify(previewInput)
  useEffect(() => {
    let current = true
    setPreview(null); setPreviewFor(''); setPreviewError(null); setHandoffError(null)
    if (!previewInput) return
    const timeout = setTimeout(() => {
      previewBonPlan(previewInput).then(data => {
        if (current) { setPreview(data); setPreviewFor(selectionKey) }
      }).catch(err => { if (current) setPreviewError(getApiErrorMessage(err, 'Impossible de calculer le total. Réessayez.')) })
    }, 350)
    return () => { current = false; clearTimeout(timeout) }
    // The serialized composition ties each response to the exact choices shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey, previewAttempt, scope])

  if (loading) return <div className="mx-auto max-w-2xl animate-pulse space-y-8 px-5 py-8"><div className="aspect-[16/10] rounded-2xl bg-surface-grey" /><div className="h-8 w-3/4 rounded bg-surface-grey" /><div className="h-40 rounded bg-surface-grey" /></div>
  if (notFound) return <div className="mx-auto max-w-md px-6 py-20 text-center"><p>Ce Bon plan n’est plus disponible.</p><Link href="/bons-plans" className="mt-4 inline-block font-semibold text-primary">Voir les Bons plans</Link></div>
  if (loadError || !detail) return <div className="mx-auto max-w-md space-y-4 px-6 py-20 text-center"><p>Impossible de charger ce Bon plan.</p><button type="button" onClick={load} className="font-semibold text-primary">Réessayer</button></div>

  const { meal, addons } = detail
  const ready = !!lines && !!preview && previewFor === selectionKey && draftScope === scope
  const selectedAddons = Object.values(draft.addons).filter(s => s.quantity > 0).length
  function updateAddon(id: string, patch: Partial<AddonSelection>) {
    setDraft(d => ({ ...d, addons: { ...d.addons, [id]: { ...(d.addons[id] ?? { quantity: 0 }), ...patch } } }))
  }
  function continueToReception() {
    if (!ready || !preview || !lines) return
    if (!writeBonPlanSelection(mealId, accountId ?? 'guest', {
      providerId: meal.providerId!, lines, note: draft.note.trim() || undefined,
      preview, mealName: meal.name, providerName: meal.provider.businessName,
    })) { setHandoffError('Impossible d’enregistrer votre repas. Autorisez le stockage du navigateur puis réessayez.'); return }
    router.push(`/bons-plans/checkout/reception?mealId=${encodeURIComponent(mealId)}`)
  }
  return (
    <div className="mx-auto max-w-2xl bg-white pb-32 sm:my-8 sm:overflow-hidden sm:rounded-3xl sm:border sm:border-border">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f2f3ed] sm:aspect-[16/9]">
        {meal.imageUrl ? <Image src={meal.imageUrl} alt={meal.name} fill priority sizes="(max-width: 672px) 100vw, 672px" className="object-cover" /> : <div className="flex h-full items-center justify-center text-primary/25"><svg aria-hidden="true" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M4 3v6a3 3 0 006 0V3M7 3v18M18 3v18M18 3c-4 3-4 9 0 9" /></svg></div>}
        <Link href="/bons-plans" aria-label="Retour aux Bons plans" className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm transition hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m7-7l-7 7 7 7" /></svg></Link>
      </div>
      <div className="space-y-4 px-5 pb-6 pt-6 sm:px-8">
        <Link href={`/providers/${meal.providerId}`} className="text-sm font-medium text-primary underline decoration-primary/30 underline-offset-4">{meal.provider.businessName}</Link>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-text-primary sm:text-3xl">{meal.name}</h1>
        <p className="text-base leading-relaxed text-text-secondary">{meal.description}</p>
        {!!meal.includedItems?.length && <p className="text-sm leading-relaxed text-text-secondary"><span className="font-semibold text-text-primary">Inclus : </span>{meal.includedItems.map(i => `${i.label}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}</p>}
        <div className="border-t border-divider pt-4"><span className="inline-flex rounded-xl bg-primary-surface px-4 py-3 text-lg font-bold text-primary">{bonPlanItemPrice(meal, draft.pricingId, draft.freeAmount)}</span></div>
        <BonPlanPriceChoice meal={meal} pricingId={draft.pricingId} freeAmount={draft.freeAmount} onPricing={id => setDraft(d => ({ ...d, pricingId: id }))} onAmount={amount => setDraft(d => ({ ...d, freeAmount: amount }))} />
      </div>
      {categories.map(category => {
        const articles = addons.filter(a => a.category === category.key)
        if (!articles.length) return null
        const count = articles.reduce((sum, a) => sum + (draft.addons[a.id]?.quantity ?? 0), 0)
        return <details open key={category.key} className="group border-t border-divider">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 bg-[#f5f6f3] px-5 py-4 marker:hidden sm:px-8 [&::-webkit-details-marker]:hidden">
            <span><span className="block text-lg font-bold text-text-primary">{category.label}</span><span className="mt-1 block text-sm text-text-secondary">Facultatif{count > 0 ? ` · ${count} ajouté${count > 1 ? 's' : ''}` : ''}</span></span>
            <svg aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
          </summary>
          <div className="divide-y divide-divider px-5 sm:px-8">{articles.map(addon => {
            const selected = draft.addons[addon.id] ?? { quantity: 0 }
            return <div key={addon.id} className="py-5">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0"><p className="break-words text-base font-medium">{addon.name}</p><p className="mt-1 text-sm text-text-secondary">{bonPlanItemPrice(addon, selected.pricingId, selected.freeAmount)}</p></div>
                {selected.quantity > 0 ? <BonPlanQuantity value={selected.quantity} min={0} label={addon.name} onChange={quantity => updateAddon(addon.id, { quantity })} /> : <button type="button" aria-label={`Ajouter ${addon.name}`} disabled={selectedAddons >= 19} onClick={() => updateAddon(addon.id, { quantity: 1 })} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/50 text-2xl text-primary transition hover:bg-primary-surface disabled:opacity-40">+</button>}
              </div>
              {selected.quantity > 0 && <div className="mt-4"><BonPlanPriceChoice meal={addon} pricingId={selected.pricingId} freeAmount={selected.freeAmount} onPricing={pricingId => updateAddon(addon.id, { pricingId })} onAmount={freeAmount => updateAddon(addon.id, { freeAmount })} /></div>}
            </div>
          })}</div>
        </details>
      })}
      <div className="space-y-6 border-t border-divider px-5 py-7 sm:px-8">
        <div className="space-y-2"><label htmlFor="bon-plan-note" className="block text-base font-semibold">Une précision pour le restaurant ?</label><textarea id="bon-plan-note" value={draft.note} maxLength={500} onChange={event => setDraft(d => ({ ...d, note: event.target.value }))} placeholder="Ex. : sans piment… (facultatif)" rows={3} className="w-full resize-y rounded-2xl border border-border px-4 py-3 text-base outline-none focus:border-primary focus:ring-1 focus:ring-primary" /></div>
        <div className="flex flex-wrap items-center justify-between gap-4"><span className="font-semibold">Quantité du plat principal</span><BonPlanQuantity value={draft.quantity} min={1} label="plat principal" onChange={quantity => setDraft(d => ({ ...d, quantity }))} /></div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-white/95 px-5 pt-3 backdrop-blur-sm" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto max-w-2xl space-y-2">
          {(handoffError || previewError) && <div role="alert" className="text-sm text-error">{handoffError || previewError}{previewError && <button type="button" onClick={() => setPreviewAttempt(n => n + 1)} className="ml-2 font-semibold underline">Réessayer le total</button>}</div>}
          {!lines && <p className="text-center text-sm text-text-secondary">Choisissez les options de vos articles pour continuer.</p>}
          <button type="button" disabled={!ready} onClick={continueToReception} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-base font-bold text-white transition hover:bg-primary-light disabled:bg-primary/40 sm:text-lg">{ready && preview ? <>Continuer <span aria-hidden="true">·</span> {formatPrice(preview.totalAmount, 'F')}</> : lines ? 'Calcul du total…' : 'Complétez votre choix'}</button>
        </div>
      </div>
    </div>
  )
}
