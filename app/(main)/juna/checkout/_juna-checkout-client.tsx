'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getJunaOffer, purchaseJunaOffer, getJunaCheckoutStatus } from '@/lib/api/juna'
import { MOBILE_MONEY_OPERATORS, normalizePaymentPhone } from '@/lib/utils/payment'
import type { MobileMoneyProvider } from '@/lib/utils/payment'
import { generateRequestId } from '@/lib/utils/request-id'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatPrice, MEAL_TYPE_LABELS } from '@/lib/utils'
import { getApiErrorMessage } from '@/lib/utils/api-error'
import type { JunaOffer, JunaCheckoutResult } from '@/types'

type Phase = 'loading' | 'form' | 'submitting' | 'processing' | 'failed' | 'confirmed' | 'error'

interface JunaCheckoutIntent { clientRequestId: string; checkoutId?: string; ownerId: string }

function storageKey(offerId: string) {
  return `juna-checkout:${offerId}`
}
// L'appartenance est vérifiée depuis la donnée persistée elle-même (ownerId),
// jamais depuis une ref en mémoire : un rechargement de page recrée toujours
// une ref à sa valeur initiale, ce qui effacerait l'intention à chaque
// rechargement si on comparait contre une ref plutôt que contre le stockage.
function readIntent(offerId: string, accountId: string): JunaCheckoutIntent | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(storageKey(offerId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as JunaCheckoutIntent
    return parsed.ownerId === accountId ? parsed : null
  } catch { return null }
}
function writeIntent(offerId: string, intent: JunaCheckoutIntent) {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.setItem(storageKey(offerId), JSON.stringify(intent)) } catch { /* ignore */ }
}
function clearIntent(offerId: string) {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.removeItem(storageKey(offerId)) } catch { /* ignore */ }
}

export function JunaCheckoutForm() {
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const accountId = useAuthStore(state => state.user?.id)
  const router = useRouter()
  const search = useSearchParams()
  const offerId = search.get('offerId') ?? ''

  const [phase, setPhase] = useState<Phase>('loading')
  const [offer, setOffer] = useState<JunaOffer | null>(null)
  const [checkoutId, setCheckoutId] = useState<string | null>(null)
  const [provider, setProvider] = useState<MobileMoneyProvider | null>(null)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)

  const clientRequestId = useRef<string>('')
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mounted = useRef(true)

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; if (pollTimer.current) clearTimeout(pollTimer.current) } }, [])

  // (Re)chargement complet si le pass ou le compte change - une reprise doit
  // repartir du même jeton de requête que la tentative précédente. L'intention
  // persistée porte elle-même le compte propriétaire (ownerId) : un
  // rechargement de page garde donc sa reprise, et seule une intention
  // appartenant à un autre compte est ignorée/écrasée.
  useEffect(() => {
    if (!hydrated || !isAuthenticated || !offerId || !accountId) return
    let current = true
    setPhase('loading')
    getJunaOffer(offerId).then(data => {
      if (!current) return
      setOffer(data)
      const intent = readIntent(offerId, accountId)
      if (intent?.checkoutId) {
        clientRequestId.current = intent.clientRequestId
        setCheckoutId(intent.checkoutId)
        setPhase('processing')
        void checkStatus(intent.checkoutId)
      } else {
        clientRequestId.current = intent?.clientRequestId ?? generateRequestId()
        writeIntent(offerId, { clientRequestId: clientRequestId.current, ownerId: accountId })
        setPhase('form')
      }
    }).catch(() => { if (current) setPhase('error') })
    return () => { current = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, accountId, offerId])

  function applyResult(result: JunaCheckoutResult) {
    if (!mounted.current || !accountId) return
    setCheckoutId(result.checkoutId)
    writeIntent(offerId, { clientRequestId: clientRequestId.current, checkoutId: result.checkoutId, ownerId: accountId })
    if (result.status === 'SUCCESS') {
      clearIntent(offerId)
      setPhase('confirmed')
      router.replace(`/juna/checkout/confirmation?purchaseId=${encodeURIComponent(result.purchaseId ?? '')}`)
    } else if (result.status === 'FAILED') {
      setError(result.message)
      setPhase('failed')
    } else {
      setPhase('processing')
      schedulePoll(result.checkoutId)
    }
  }

  function schedulePoll(id: string) {
    if (pollTimer.current) clearTimeout(pollTimer.current)
    pollTimer.current = setTimeout(() => { void checkStatus(id) }, 4000)
  }

  async function checkStatus(id: string, manual = false) {
    if (manual) setChecking(true)
    try {
      const result = await getJunaCheckoutStatus(id)
      if (!mounted.current) return
      applyResult(result)
    } catch {
      if (!mounted.current) return
      schedulePoll(id)
    } finally {
      if (mounted.current && manual) setChecking(false)
    }
  }

  async function handlePay() {
    if (busy || !offer) return
    if (!provider) { setError('Choisissez MTN, Moov ou Celtiis.'); return }
    const phoneNumber = normalizePaymentPhone(phone)
    if (!phoneNumber) { setError('Numéro invalide : utilisez 10 chiffres commençant par 01.'); return }
    setBusy(true)
    setError(null)
    setPhase('submitting')
    try {
      const result = await purchaseJunaOffer(offerId, { clientRequestId: clientRequestId.current, phoneNumber, provider })
      applyResult(result)
    } catch (err) {
      if (!mounted.current) return
      setError(getApiErrorMessage(err, 'Impossible de confirmer l\'achat. Vérifiez votre connexion, puis réessayez — nous ne relancerons jamais un second paiement.'))
      setPhase('form')
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  if (!hydrated || !isAuthenticated || phase === 'loading' || phase === 'confirmed') {
    return <div className="max-w-md mx-auto px-4 py-12 text-center" role="status">Chargement...</div>
  }

  if (!offerId || phase === 'error' || !offer) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-12 text-center">
        <p className="text-text-secondary">{!offerId ? 'Choisissez un pass Le Juna pour continuer.' : 'Impossible de charger ce pass.'}</p>
        <Link href="/juna"><Button variant="primary">Voir les pass Le Juna</Button></Link>
      </div>
    )
  }

  const totalMeals = offer.mealsIncluded + offer.bonusMeals
  const summary = (
    <div className="flex min-w-0 items-center gap-4 rounded-xl border border-border bg-white p-5">
      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-primary flex items-center justify-center">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.6">
          <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z"/>
          <line x1="12" y1="4" x2="12" y2="20" strokeDasharray="2 2"/>
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold break-words">{offer.name}</h2>
        <p className="text-xs text-text-secondary">{totalMeals} plats · {MEAL_TYPE_LABELS[offer.mealType]} · {offer.validityDays} jours</p>
        <p className="mt-1 font-bold text-primary">{formatPrice(offer.price)}</p>
      </div>
    </div>
  )
  const errorBlock = error && <p role="alert" className="rounded-lg border border-error/20 bg-red-50 p-3 text-sm text-error">{error}</p>
  const myJunaLink = <Link href="/profile/juna" className="text-center text-sm text-primary underline underline-offset-2">Voir mon Juna</Link>

  if (phase === 'processing') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-surface text-3xl text-primary" aria-hidden="true">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
        </div>
        <h1 className="text-2xl font-semibold">Vérification du paiement</h1>
        <p className="text-sm leading-relaxed text-text-secondary">
          Si une demande apparaît sur votre téléphone, validez-la avec votre code PIN Mobile Money. Nous attendons la confirmation du paiement — ne fermez pas cette page et ne relancez pas l&apos;achat.
        </p>
        {summary}{errorBlock}
        <Button loading={checking} onClick={() => checkoutId && checkStatus(checkoutId, true)}>Vérifier à nouveau</Button>
        {myJunaLink}
      </div>
    )
  }

  if (phase === 'failed') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold">Paiement refusé</h1>{summary}{errorBlock}
        <Button onClick={() => { setError(null); setPhase('form') }}>Réessayer</Button>
        {myJunaLink}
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
      <Button size="lg" loading={busy} disabled={!provider} onClick={handlePay}>Payer {formatPrice(offer.price)}</Button>
      <p className="text-center text-xs text-text-secondary">L&apos;achat de votre pass Le Juna passe par Juna Eats.</p>
      {myJunaLink}
    </div>
  )
}
