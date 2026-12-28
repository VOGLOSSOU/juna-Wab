'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { createBonPlanCheckout, getBonPlanCheckoutStatus } from '@/lib/api/bon-plan'
import { MOBILE_MONEY_OPERATORS, normalizePaymentPhone } from '@/lib/utils/payment'
import type { MobileMoneyProvider } from '@/lib/utils/payment'
import { generateRequestId } from '@/lib/utils/request-id'
import { readBonPlanIntent, writeBonPlanIntent, clearBonPlanIntent, readBonPlanQuote, clearBonPlanQuote, type BonPlanCheckoutIntent } from '@/lib/utils/bon-plan-session'
import { getApiErrorCode, getApiErrorMessage, isDefinitiveRejection } from '@/lib/utils/api-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatPrice } from '@/lib/utils'
import type { CreateBonPlanCheckoutPayload, BonPlanCheckoutResult } from '@/types'

type Phase = 'loading' | 'no-draft' | 'form' | 'submitting' | 'processing' | 'verifying' | 'failed' | 'revise' | 'confirmed'

const BON_PLAN_CHECKOUT_DEFINITIVE_CODES = new Set([
  'BON_PLAN_QUOTE_PRICE_CHANGED',
  'PROVIDER_NOT_FOUND',
  'BON_PLAN_PROVIDER_UNAVAILABLE',
  'BON_PLAN_DELIVERY_METHOD_UNAVAILABLE',
  'MEAL_NOT_FOUND',
  'BON_PLAN_CROSS_PROVIDER_LINE',
  'BON_PLAN_MEAL_UNAVAILABLE',
  'BON_PLAN_MEAL_NOT_CLASSIFIED',
  'BON_PLAN_ADDON_CATEGORY_INVALID',
  'BON_PLAN_LINE_PRICE_MISMATCH',
  'BON_PLAN_PRICING_REQUIRED',
  'BON_PLAN_PRICING_NOT_FOUND',
  'BON_PLAN_FREE_AMOUNT_REQUIRED',
  'BON_PLAN_MEAL_PRICE_UNDETERMINED',
  'BON_PLAN_FREE_AMOUNT_OUT_OF_RANGE',
])

export function BonPlanCheckoutForm() {
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const accountId = useAuthStore(state => state.user?.id)
  const revision = useAuthStore(state => state.authRevision)
  const router = useRouter()
  const search = useSearchParams()
  const mealId = search.get('mealId') ?? ''
  const scope = `${revision}:${accountId ?? ''}:${mealId}`
  const scopeRef = useRef(scope)
  scopeRef.current = scope
  const [stateScope, setStateScope] = useState(scope)
  const [phase, setPhase] = useState<Phase>('loading')
  const [recap, setRecap] = useState<{ totalAmount: number; mealName?: string; providerName?: string } | null>(null)
  const [checkoutId, setCheckoutId] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [provider, setProvider] = useState<MobileMoneyProvider | null>(null)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)
  const payloadBase = useRef<CreateBonPlanCheckoutPayload | null>(null)
  const activeIntent = useRef<BonPlanCheckoutIntent | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flight = useRef<symbol | null>(null)
  const monitoringStartedAt = useRef(0)
  const mounted = useRef(true)

  function current(run: string) {
    const state = useAuthStore.getState?.()
    return mounted.current && scopeRef.current === run && (!state ||
      (state.user?.id === accountId && state.authRevision === revision && state.isAuthenticated))
  }
  function stopTimer() { if (timer.current) { clearTimeout(timer.current); timer.current = null } }
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; stopTimer(); flight.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    stopTimer(); flight.current = null; activeIntent.current = null; payloadBase.current = null
    setStateScope(scope); setPhase('loading'); setRecap(null); setCheckoutId(null)
    setOrderId(null); setProvider(null); setPhone(''); setError(null); setBusy(false); setChecking(false)
    monitoringStartedAt.current = Date.now()
    if (!hydrated || !isAuthenticated || !mealId || !accountId) return
    const intent = readBonPlanIntent(mealId, accountId)
    if (intent?.submitted) {
      activeIntent.current = intent; payloadBase.current = intent.payload
      setRecap({ totalAmount: intent.payload.expectedTotalAmount, mealName: intent.displayMealName, providerName: intent.displayProviderName })
      setProvider(intent.payload.provider); setPhone(intent.payload.phoneNumber)
      setCheckoutId(intent.checkoutId ?? null)
      setPhase(intent.checkoutId ? 'processing' : 'verifying')
      void verify(intent, scope, false, true)
    } else {
      const handoff = readBonPlanQuote(mealId, accountId)
      if (!handoff) { setPhase('no-draft'); return }
      payloadBase.current = { ...handoff.composition, clientRequestId: generateRequestId(),
        expectedTotalAmount: handoff.quote.totalAmount, phoneNumber: '', provider: 'MTN' }
      setRecap({ totalAmount: handoff.quote.totalAmount, mealName: handoff.quote.lines.find(l => l.role === 'MAIN')?.mealNameSnapshot })
      setPhase('form')
    }
    return () => { stopTimer(); flight.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, accountId, mealId, scope])

  function schedule(intent: BonPlanCheckoutIntent, run: string) {
    stopTimer()
    if (!current(run) || Date.now() - monitoringStartedAt.current >= 180000) return
    timer.current = setTimeout(() => { timer.current = null; void verify(intent, run) }, 4000)
  }
  function applyResult(result: BonPlanCheckoutResult, intent: BonPlanCheckoutIntent, run: string) {
    if (!current(run)) return
    const next = { ...intent, submitted: true, checkoutId: result.checkoutId }
    activeIntent.current = next
    setCheckoutId(result.checkoutId)
    if (!writeBonPlanIntent(mealId, next)) {
      setError('Le suivi ne peut plus être enregistré dans ce navigateur. Gardez cette page ouverte et conservez la référence de paiement.')
    }
    if (result.status === 'SUCCESS' && result.orderId) {
      stopTimer(); setOrderId(result.orderId)
      clearBonPlanIntent(mealId, intent.ownerId); clearBonPlanQuote(mealId, intent.ownerId)
      setPhase('confirmed')
      router.replace(`/bons-plans/checkout/confirmation?orderId=${encodeURIComponent(result.orderId)}`)
    } else if (result.status === 'FAILED') {
      stopTimer(); setError(result.message); setPhase('failed')
    } else {
      setPhase('processing'); schedule(next, run)
    }
  }
  function handleFailure(err: unknown, intent: BonPlanCheckoutIntent, run: string, recovery: boolean) {
    if (!current(run)) return
    const code = getApiErrorCode(err)
    // Un prix incohérent à la reprise peut concerner un checkout existant.
    // Seul un premier envoi refusé avant initiation autorise un nouveau devis.
    if (isDefinitiveRejection(err, BON_PLAN_CHECKOUT_DEFINITIVE_CODES) &&
        !(recovery && code === 'BON_PLAN_QUOTE_PRICE_CHANGED')) {
      stopTimer(); clearBonPlanIntent(mealId, intent.ownerId); clearBonPlanQuote(mealId, intent.ownerId)
      activeIntent.current = null
      setError(getApiErrorMessage(err, 'La sélection doit être revue. Demandez un nouveau devis.'))
      setPhase('revise')
    } else {
      setError(code === 'BON_PLAN_CHECKOUT_REQUEST_CONFLICT' || code === 'BON_PLAN_QUOTE_PRICE_CHANGED'
        ? 'Cette tentative nécessite une vérification. Contactez le support avant tout nouveau paiement.'
        : getApiErrorMessage(err, 'Impossible de vérifier votre paiement. Réessayez la vérification.'))
      setPhase('verifying')
      if (code !== 'BON_PLAN_CHECKOUT_REQUEST_CONFLICT' && code !== 'BON_PLAN_QUOTE_PRICE_CHANGED') schedule(intent, run)
    }
  }
  async function verify(intent: BonPlanCheckoutIntent, run: string, manual = false, recovery = true) {
    if (!current(run) || flight.current) return
    stopTimer()
    const token = Symbol(); flight.current = token
    if (manual) { setChecking(true); monitoringStartedAt.current = Date.now() }
    try {
      const result = intent.checkoutId ? await getBonPlanCheckoutStatus(intent.checkoutId) : await createBonPlanCheckout(intent.payload)
      applyResult(result, intent, run)
    } catch (err) {
      if (intent.checkoutId) {
        if (current(run)) { setError(getApiErrorMessage(err, 'Vérification indisponible. Réessayez.')); schedule(intent, run) }
      } else handleFailure(err, intent, run, recovery)
    } finally {
      if (flight.current === token) flight.current = null
      if (current(run)) setChecking(false)
    }
  }
  async function handlePay() {
    if (phase !== 'form' || flight.current || !payloadBase.current || !accountId || !current(scope)) return
    if (!provider) { setError('Choisissez MTN, Moov ou Celtiis.'); return }
    const phoneNumber = normalizePaymentPhone(phone)
    if (!phoneNumber) { setError('Numéro invalide : utilisez 10 chiffres commençant par 01.'); return }
    const payload = { ...payloadBase.current, phoneNumber, provider }
    const intent: BonPlanCheckoutIntent = { ownerId: accountId, clientRequestId: payload.clientRequestId,
      payload, submitted: true, displayMealName: recap?.mealName, displayProviderName: recap?.providerName }
    if (!writeBonPlanIntent(mealId, intent)) {
      setError('Impossible d’enregistrer la reprise du paiement dans ce navigateur. Autorisez le stockage puis réessayez. Aucun paiement n’a été lancé.')
      return
    }
    payloadBase.current = payload; activeIntent.current = intent
    setBusy(true); setError(null); setPhase('submitting'); monitoringStartedAt.current = Date.now()
    await verify(intent, scope, false, false)
    if (current(scope)) setBusy(false)
  }
  function manualVerify() {
    if (!current(scope) || !activeIntent.current) return
    void verify(activeIntent.current, scope, true)
  }

  if (!hydrated || !isAuthenticated || stateScope !== scope || phase === 'loading' || phase === 'confirmed') {
    return <div className="max-w-md mx-auto px-4 py-12 text-center" role="status">Chargement...</div>
  }

  if (phase === 'no-draft') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-12 text-center">
        <p className="text-text-secondary">Choisissez un Bon plan pour continuer.</p>
        <Link href="/bons-plans"><Button variant="primary">Voir Les Bons plans</Button></Link>
      </div>
    )
  }

  const errorBlock = error && <p role="alert" className="rounded-lg border border-error/20 bg-red-50 p-3 text-sm text-error">{error}</p>
  const summary = recap && (
    <div className="flex min-w-0 items-center gap-4 rounded-xl border border-border bg-white p-5">
      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-primary flex items-center justify-center">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.6"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold break-words">{recap.mealName ?? 'Commande Bon plan'}</h2>
        {recap.providerName && <p className="text-xs text-text-secondary">{recap.providerName}</p>}
        <p className="mt-1 font-bold text-primary">{formatPrice(recap.totalAmount)}</p>
      </div>
    </div>
  )
  const myOrdersLink = orderId
    ? <Link href={`/profile/bons-plans/${orderId}`} className="text-center text-sm text-primary underline underline-offset-2">Suivre ma commande</Link>
    : <Link href="/profile/bons-plans" className="text-center text-sm text-primary underline underline-offset-2">Mes Bons plans</Link>

  if (phase === 'processing') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-surface text-3xl text-primary" aria-hidden="true">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
        </div>
        <h1 className="text-2xl font-semibold">Vérification du paiement</h1>
        <p className="text-sm leading-relaxed text-text-secondary">
          Si une demande apparaît sur votre téléphone, validez-la avec votre code PIN Mobile Money. Nous attendons la confirmation du paiement. Ne lancez pas une nouvelle commande pour ce même paiement.
        </p>
        {summary}{errorBlock}
        {checkoutId && <p className="text-xs break-all text-text-secondary">Référence de suivi : {checkoutId}</p>}
        <Button loading={checking} onClick={manualVerify}>Vérifier à nouveau</Button>
        {myOrdersLink}
      </div>
    )
  }

  if (phase === 'verifying') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-3xl text-amber-700" aria-hidden="true">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-amber-200 border-t-amber-600" />
        </div>
        <h1 className="text-2xl font-semibold">Vérification en cours</h1>
        <p className="text-sm leading-relaxed text-text-secondary">
          Votre paiement est peut-être déjà engagé. Nous vérifions son issue réelle - ne relancez jamais une nouvelle commande tant que cette vérification est en cours.
        </p>
        {summary}{errorBlock}
        {checkoutId && <p className="text-xs break-all text-text-secondary">Référence de suivi : {checkoutId}</p>}
        <Button loading={checking} onClick={manualVerify}>Vérifier à nouveau</Button>
        {myOrdersLink}
      </div>
    )
  }

  if (phase === 'revise') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold">Votre sélection a changé</h1>{summary}{errorBlock}
        <Link href={`/bons-plans/${encodeURIComponent(mealId)}`}><Button>Revoir mon devis</Button></Link>
        {myOrdersLink}
      </div>
    )
  }

  if (phase === 'failed') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold">Paiement refusé</h1>{summary}{errorBlock}
        <Button onClick={() => { setError(null); setPhase('form') }}>Réessayer</Button>
        <button type="button" className="text-sm text-primary underline" onClick={() => { if (!accountId) return; clearBonPlanIntent(mealId, accountId); clearBonPlanQuote(mealId, accountId); router.push(`/bons-plans/${encodeURIComponent(mealId)}`) }}>Modifier mon repas</button>
        {myOrdersLink}
      </div>
    )
  }

  // phase === 'form' | 'submitting'
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold">Payer par Mobile Money</h1>{summary}
      <fieldset disabled={busy} className="flex flex-col gap-5 rounded-xl border border-border bg-white p-5">
        <legend className="px-1 text-sm font-semibold">1. Choisissez votre réseau au Bénin</legend>
        <div className="grid grid-cols-3 gap-2">{MOBILE_MONEY_OPERATORS.map(op => (
          <button type="button" key={op.provider} aria-pressed={provider === op.provider} onClick={() => setProvider(op.provider)}
            className={`rounded-lg border-2 px-2 py-3 text-sm font-semibold ${provider === op.provider ? 'border-primary bg-primary-surface text-primary' : 'border-border'}`}>
            {op.label}
          </button>
        ))}</div>
        {provider && <Input label="2. Votre numéro Mobile Money" type="tel" inputMode="tel" autoComplete="tel"
          value={phone} onChange={event => setPhone(event.target.value)} placeholder="0166000000" />}
        <p className="text-xs text-text-secondary">10 chiffres commençant par 01. Vous pouvez aussi saisir le numéro complet avec +229.</p>
      </fieldset>{errorBlock}
      <Button size="lg" loading={busy} disabled={!provider} onClick={handlePay}>Payer {recap ? formatPrice(recap.totalAmount) : ''}</Button>
      <p className="text-center text-xs text-text-secondary">Le paiement de cette commande passe par Juna Eats.</p>
      {myOrdersLink}
    </div>
  )
}
