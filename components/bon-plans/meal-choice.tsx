import type { Meal, BonPlanLineInput } from '@/types'
import { formatPrice } from '@/lib/utils'

export function bonPlanLine(meal: Meal, role: 'MAIN' | 'ADDON', quantity: number, pricingId?: string, freeAmount?: number): BonPlanLineInput | null {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return null
  if (meal.priceType === 'MULTIPLE') return pricingId && meal.pricings?.some(p => p.id === pricingId) ? { role, mealId: meal.id, quantity, pricingId } : null
  if (meal.priceType === 'RANGE') return freeAmount !== undefined && Number.isSafeInteger(freeAmount) && freeAmount > 0 && meal.priceMin != null && meal.priceMax != null && freeAmount >= meal.priceMin && freeAmount <= meal.priceMax ? { role, mealId: meal.id, quantity, freeAmount } : null
  return { role, mealId: meal.id, quantity }
}
export function bonPlanItemPrice(meal: Meal, pricingId?: string, freeAmount?: number): string {
  if (meal.priceType === 'MULTIPLE') {
    const selected = meal.pricings?.find(p => p.id === pricingId)
    const prices = meal.pricings?.map(p => p.price) ?? []
    return selected ? formatPrice(selected.price, 'F') : prices.length ? `À partir de ${formatPrice(Math.min(...prices), 'F')}` : 'Choisissez une option'
  }
  if (meal.priceType === 'RANGE') return freeAmount !== undefined && Number.isSafeInteger(freeAmount) ? formatPrice(freeAmount, 'F') : `${formatPrice(meal.priceMin ?? 0, 'F')} à ${formatPrice(meal.priceMax ?? 0, 'F')}`
  return formatPrice(meal.price ?? 0, 'F')
}
export function BonPlanQuantity({ value, min, label, onChange }: { value: number; min: number; label: string; onChange: (value: number) => void }) {
  return <div className="flex shrink-0 items-center gap-3">
    <button type="button" disabled={value <= min} aria-label={`Diminuer la quantité : ${label}`} onClick={() => onChange(value - 1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/50 text-xl text-primary transition hover:bg-primary-surface disabled:border-border disabled:text-text-light disabled:opacity-40">−</button>
    <output aria-label={`Quantité : ${label}`} className="min-w-5 text-center text-lg font-bold">{value}</output>
    <button type="button" disabled={value >= 10} aria-label={`Augmenter la quantité : ${label}`} onClick={() => onChange(value + 1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-primary text-xl text-primary transition hover:bg-primary-surface disabled:opacity-40">+</button>
  </div>
}
export function BonPlanPriceChoice({ meal, pricingId, freeAmount, onPricing, onAmount }: {
  meal: Meal; pricingId?: string; freeAmount?: number; onPricing: (id: string) => void; onAmount: (amount: number | undefined) => void
}) {
  if (meal.priceType === 'MULTIPLE') return <fieldset className="space-y-3"><legend className="text-sm font-semibold">Choisissez une option</legend><div className="flex flex-wrap gap-2">{meal.pricings?.map(p => <button key={p.id} type="button" aria-pressed={pricingId === p.id} onClick={() => p.id && onPricing(p.id)} className={`rounded-xl border px-4 py-3 text-sm font-medium ${pricingId === p.id ? 'border-primary bg-primary-surface text-primary' : 'border-border text-text-primary'}`}>{p.label} · {formatPrice(p.price, 'F')}</button>)}</div></fieldset>
  if (meal.priceType === 'RANGE') {
    const invalid = freeAmount !== undefined && (!Number.isSafeInteger(freeAmount) || freeAmount < (meal.priceMin ?? 1) || freeAmount > (meal.priceMax ?? Infinity))
    return <label className="block space-y-2 text-sm font-medium"><span>Votre montant : {formatPrice(meal.priceMin ?? 0, 'F')} à {formatPrice(meal.priceMax ?? 0, 'F')}</span><input aria-label={`Montant pour ${meal.name}`} type="number" inputMode="numeric" step={1} min={meal.priceMin ?? 1} max={meal.priceMax ?? undefined} value={freeAmount ?? ''} onChange={e => onAmount(e.target.value === '' ? undefined : Number(e.target.value))} className="block w-full rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-primary focus:ring-1 focus:ring-primary" />{meal.priceGuideline && <span className="block font-normal text-text-secondary">{meal.priceGuideline}</span>}{invalid && <span role="alert" className="block text-error">Saisissez un montant entier dans les limites indiquées.</span>}</label>
  }
  return null
}
