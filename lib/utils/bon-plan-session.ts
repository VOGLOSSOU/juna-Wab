import { clearOwnedIntent, readOwnedIntent, tryWriteOwnedIntent, type OwnedIntent } from './session-intent'
import type { BonPlanCompositionInput, BonPlanQuote, BonPlanPreview, BonPlanLineInput, CreateBonPlanCheckoutPayload } from '@/types'

export interface BonPlanCheckoutIntent extends OwnedIntent {
  clientRequestId: string
  payload: CreateBonPlanCheckoutPayload
  submitted?: boolean
  checkoutId?: string
  displayMealName?: string
  displayProviderName?: string
}
interface QuoteHandoff extends OwnedIntent { composition: BonPlanCompositionInput; quote: BonPlanQuote }
export const bonPlanIntentKey = (mealId: string, accountId: string) => `bons-plans-checkout:${accountId}:${mealId}`
const quoteKey = (mealId: string, accountId: string) => `bons-plans-quote:${accountId}:${mealId}`

function validIntent(value: BonPlanCheckoutIntent | null, mealId: string): value is BonPlanCheckoutIntent {
  return !!value && typeof value.clientRequestId === 'string' && !!value.clientRequestId &&
    value.payload?.clientRequestId === value.clientRequestId &&
    Number.isSafeInteger(value.payload.expectedTotalAmount) && value.payload.expectedTotalAmount > 0 &&
    Array.isArray(value.payload.lines) && value.payload.lines.some(l => l.role === 'MAIN' && l.mealId === mealId) &&
    typeof value.payload.phoneNumber === 'string' && typeof value.payload.provider === 'string'
}
export function readBonPlanIntent(mealId: string, accountId: string): BonPlanCheckoutIntent | null {
  const current = readOwnedIntent<BonPlanCheckoutIntent>(bonPlanIntentKey(mealId, accountId), accountId)
  if (validIntent(current, mealId)) return current
  // Reprise compatible d'une ancienne intention : ne jamais migrer celle d'un autre compte.
  const legacy = readOwnedIntent<BonPlanCheckoutIntent>(`bons-plans-checkout:${mealId}`, accountId)
  if (!validIntent(legacy, mealId)) return null
  if (writeBonPlanIntent(mealId, legacy)) clearOwnedIntent(`bons-plans-checkout:${mealId}`)
  return legacy
}
export function writeBonPlanIntent(mealId: string, intent: BonPlanCheckoutIntent): boolean {
  return tryWriteOwnedIntent(bonPlanIntentKey(mealId, intent.ownerId), intent)
}
export function clearBonPlanIntent(mealId: string, accountId: string) {
  clearOwnedIntent(bonPlanIntentKey(mealId, accountId))
  if (readOwnedIntent(`bons-plans-checkout:${mealId}`, accountId)) clearOwnedIntent(`bons-plans-checkout:${mealId}`)
}
export function writeBonPlanQuote(mealId: string, ownerId: string, composition: BonPlanCompositionInput, quote: BonPlanQuote) {
  return tryWriteOwnedIntent(quoteKey(mealId, ownerId), { ownerId, composition, quote })
}
export function readBonPlanQuote(mealId: string, ownerId: string): QuoteHandoff | null {
  const handoff = readOwnedIntent<QuoteHandoff>(quoteKey(mealId, ownerId), ownerId)
  return handoff && Number.isSafeInteger(handoff.quote?.totalAmount) && handoff.quote.totalAmount > 0 &&
    Array.isArray(handoff.composition?.lines) && handoff.composition.lines.some(l => l.role === 'MAIN' && l.mealId === mealId)
    ? handoff : null
}
export function clearBonPlanQuote(mealId: string, ownerId: string) { clearOwnedIntent(quoteKey(mealId, ownerId)) }

// Editable meal selection, before reception or payment. A guest selection can
// be adopted once after login; submitted payment intents are never guest data.
export interface BonPlanSelection {
  providerId: string
  lines: BonPlanLineInput[]
  note?: string
  preview: BonPlanPreview
  mealName: string
  providerName: string
}
interface StoredSelection extends OwnedIntent { selection: BonPlanSelection }
const selectionKey = (mealId: string, accountId: string) => `bons-plans-selection:${accountId}:${mealId}`
export function writeBonPlanSelection(mealId: string, ownerId: string, selection: BonPlanSelection): boolean {
  return tryWriteOwnedIntent(selectionKey(mealId, ownerId), { ownerId, selection })
}
export function readBonPlanSelection(mealId: string, ownerId: string): BonPlanSelection | null {
  const own = readOwnedIntent<StoredSelection>(selectionKey(mealId, ownerId), ownerId)
  const guest = own ? null : readOwnedIntent<StoredSelection>(selectionKey(mealId, 'guest'), 'guest')
  const value = (own ?? guest)?.selection
  if (!value || !Number.isSafeInteger(value.preview?.totalAmount) || value.preview.totalAmount <= 0 ||
      !Array.isArray(value.lines) || !value.lines.some(l => l.role === 'MAIN' && l.mealId === mealId)) return null
  if (guest) {
    if (!writeBonPlanSelection(mealId, ownerId, value)) return null
    clearOwnedIntent(selectionKey(mealId, 'guest'))
  }
  return value
}
