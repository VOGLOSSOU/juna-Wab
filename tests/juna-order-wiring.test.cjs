const {test} = require('node:test')
const assert = require('node:assert/strict')
const compile = require('./helpers/compile.cjs')
const {createFakeReact, createJsxRuntime, findClickable} = require('./helpers/fake-react.cjs')

const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve() }
const defer = () => { let resolve; const promise = new Promise(r => { resolve = r }); return {promise, resolve} }

function withSessionStorage(t) {
  const old = global.window
  const items = new Map()
  global.window = {
    sessionStorage: {
      getItem: key => (items.has(key) ? items.get(key) : null),
      setItem: (key, value) => items.set(key, String(value)),
      removeItem: key => items.delete(key),
    },
  }
  t.after(() => { if (old === undefined) delete global.window; else global.window = old })
  return items
}

// Régression (round 3, cas 1) : handleSubmit et la reprise de load() traitaient
// tout error.code comme un refus définitif, alors qu'un 5xx en porte un aussi.
// Un rechargement perdait alors "submitted" sur une simple panne serveur, puis
// bloquait sur "crédits épuisés" alors que la commande pouvait déjà exister.
// On exécute ici le vrai module de la page (pas une réimplémentation) via un
// moteur React minimal, pour prouver que ses deux points de décision utilisent
// bien la même règle restrictive (5xx et code inconnu jamais définitifs).
test('order creation page: a 5xx keeps the resumable intent, a recognized business rejection releases it', async (t) => {
  const items = withSessionStorage(t)
  const sessionIntent = compile('lib/utils/session-intent.ts')
  const apiError = compile('lib/utils/api-error.ts', {'react-hot-toast': {__esModule: true, default: {error(){}}}})
  const key = 'juna-order:purchase-1:meal-1'
  const storedIntent = {clientRequestId: 'req-1', ownerId: 'A', submitted: true}

  function mount(err) {
    items.clear()
    sessionIntent.writeOwnedIntent(key, storedIntent)
    const fakeReact = createFakeReact()
    const {default: Page} = compile('app/(main)/profile/juna/[purchaseId]/order/[mealId]/page.tsx', {
      react: fakeReact.react,
      'react/jsx-runtime': createJsxRuntime(),
      'next/navigation': {useParams: () => ({purchaseId: 'purchase-1', mealId: 'meal-1'}), useRouter: () => ({replace(){}})},
      'next/link': {__esModule: true, default: 'a'},
      'next/image': {__esModule: true, default: 'img'},
      '@/components/auth/account-sign-in-prompt': {AccountSignInPrompt: 'AccountSignInPrompt'},
    '@/lib/hooks/use-auth-guard': {useAuthGuard: () => ({isAuthenticated: true, hydrated: true})},
      '@/lib/store/auth': {useAuthStore: selector => selector({user: {id: 'A'}})},
      '@/lib/api/juna': {
        getJunaPurchase: async () => ({
          id: 'purchase-1', expiresAt: '2099-01-01T00:00:00Z', mealsRemaining: 3,
          checkout: {itemsSnapshot: [{mealId: 'meal-1', available: true, name: 'Plat', providerName: 'Chez Awa', imageUrl: null}]},
        }),
        createJunaOrder: async () => { throw err },
      },
      '@/lib/api/meals': {getMeal: async () => ({provider: {acceptsDelivery: true, acceptsPickup: true}})},
      '@/lib/utils/request-id': {generateRequestId: () => 'generated-id'},
      '@/lib/utils/session-intent': sessionIntent,
      '@/components/ui/button': {Button: 'Button'},
      '@/components/ui/input': {Input: 'Input'},
      '@/lib/utils': {formatPrice: n => String(n)},
      '@/lib/utils/api-error': apiError,
    })
    fakeReact.render(Page, {})
  }

  // Panne serveur (5xx) : même porteuse d'un code, jamais un refus définitif -
  // la commande a pu être créée malgré une réponse perdue.
  mount({response: {status: 503, data: {code: 'SERVICE_UNAVAILABLE'}}})
  await flush()
  assert.deepEqual(sessionIntent.readOwnedIntent(key, 'A'), storedIntent)

  // Refus métier explicitement reconnu : la transaction a été annulée côté
  // backend, cette tentative n'a jamais abouti - la reprise peut être libérée.
  mount({response: {status: 409, data: {code: 'JUNA_INSUFFICIENT_CREDITS'}}})
  await flush()
  assert.equal(sessionIntent.readOwnedIntent(key, 'A').submitted, false)

  // Code inconnu du backend (ex. nouvelle erreur non encore mappée) : ambigu,
  // jamais définitif non plus.
  mount({response: {status: 422, data: {code: 'SOME_NEW_CODE'}}})
  await flush()
  assert.deepEqual(sessionIntent.readOwnedIntent(key, 'A'), storedIntent)

  // JUNA_ORDER_REQUEST_CONFLICT / JUNA_ORDER_REQUEST_UNVERIFIABLE : le
  // backend les lève précisément quand une commande existe déjà pour ce
  // clientRequestId - l'inverse d'un refus. Ils doivent eux aussi rester
  // ambigus (une vérification, pas une libération qui créerait un doublon).
  for (const code of ['JUNA_ORDER_REQUEST_CONFLICT', 'JUNA_ORDER_REQUEST_UNVERIFIABLE']) {
    mount({response: {status: 409, data: {code}}})
    await flush()
    assert.deepEqual(sessionIntent.readOwnedIntent(key, 'A'), storedIntent, `${code} ne doit pas libérer la reprise`)
  }
})

// Régression (round 3, cas 2) : le garde anti-réponse-périmée ne protégeait
// que load() contre lui-même, jamais contre une action réussie. Un
// rafraîchissement lent pouvait écraser, après coup, le statut qu'une action
// rapide venait d'obtenir. On exécute ici le vrai module de la page, en
// retrouvant son vrai gestionnaire "J'ai reçu mon repas" dans son JSX réel.
test('order detail page: a confirm-received success is never overwritten by a slower, already in-flight refresh', async (t) => {
  const apiError = compile('lib/utils/api-error.ts', {'react-hot-toast': {__esModule: true, default: {error(){}}}})
  const requestGuard = compile('lib/utils/request-guard.ts')
  const junaClaims = compile('lib/utils/juna-claims.ts')
  global.document = {addEventListener(){}, removeEventListener(){}, visibilityState: 'visible'}
  t.after(() => { delete global.document })

  const baseOrder = {
    id: 'order-1', orderNumber: 'JE-1', status: 'ACCEPTED', amount: 5000, currency: 'XOF',
    createdAt: '2026-01-01T00:00:00Z', deliveryMethod: 'PICKUP', deliveryAddress: null, deliveryCity: null,
    mealNameSnapshot: 'Plat', junaProviderNameSnapshot: 'Chez Awa', junaQuantity: 1,
    mealContentSnapshot: null, receivedConfirmedAt: null, receivedConfirmedBy: null,
    autoConfirmAt: null, junaAutoConfirmBlockedAt: null, cancellationReason: null,
  }
  let getJunaOrderCalls = 0
  const staleRead = defer()
  const getJunaOrder = async () => {
    getJunaOrderCalls++
    if (getJunaOrderCalls === 1) return {...baseOrder}
    await staleRead.promise
    return {...baseOrder} // réponse périmée : toujours "Acceptée"
  }
  const confirmJunaOrderReceived = async () => ({
    ...baseOrder, status: 'COMPLETED', receivedConfirmedAt: '2026-01-02T00:00:00Z', receivedConfirmedBy: 'CLIENT',
  })

  const fakeReact = createFakeReact()
  const {default: Page} = compile('app/(main)/profile/juna/orders/[id]/page.tsx', {
    react: fakeReact.react,
    'react/jsx-runtime': createJsxRuntime(),
    'next/navigation': {useParams: () => ({id: 'order-1'}), useRouter: () => ({push(){}})},
    'next/link': {__esModule: true, default: 'a'},
    'react-hot-toast': {__esModule: true, default: {success(){}, error(){}}},
    '@/components/auth/account-sign-in-prompt': {AccountSignInPrompt: 'AccountSignInPrompt'},
    '@/lib/hooks/use-auth-guard': {useAuthGuard: () => ({isAuthenticated: true, hydrated: true})},
    '@/lib/api/juna': {getJunaOrder, confirmJunaOrderReceived},
    '@/lib/api/orders': {cancelOrder: async () => {}},
    '@/lib/api/tickets': {createTicket: async () => ({}), getMyTickets: async () => ({items: [], total: 0})},
    '@/components/ui/button': {Button: 'Button'},
    '@/lib/utils': {
      formatPrice: n => String(n), formatDate: d => String(d),
      JUNA_ORDER_STATUS_LABELS: {PENDING: 'En attente', ACCEPTED: 'Acceptée', COMPLETED: 'Reçue', CANCELLED: 'Annulée'},
      ORDER_STATUS_COLORS: {PENDING: '#000', ACCEPTED: '#000', COMPLETED: '#000', CANCELLED: '#000'},
      TICKET_CATEGORY_LABELS: {}, TICKET_STATUS_LABELS: {},
    },
    '@/lib/utils/api-error': apiError,
    '@/lib/utils/request-guard': requestGuard,
    '@/lib/utils/juna-claims': junaClaims,
  })

  // Rendu initial : déclenche le chargement automatique (rapide, 1er appel).
  fakeReact.render(Page, {})
  await flush()

  // Deuxième rendu : la commande est chargée ("Acceptée"), le bouton
  // d'actualisation et "J'ai reçu mon repas" sont désormais affichés.
  let tree = fakeReact.render(Page, {})
  const refreshButton = findClickable(tree, 'Actualiser')
  assert.ok(refreshButton, 'le bouton d\'actualisation doit être affiché une fois la commande chargée')
  const confirmButton = findClickable(tree, 'reçu mon repas')
  assert.ok(confirmButton, 'le bouton de confirmation de réception doit être affiché')

  // Un rafraîchissement lent démarre (2e appel à getJunaOrder, resté en vol).
  refreshButton.props.onClick()
  await flush()
  assert.equal(getJunaOrderCalls, 2)

  // Pendant qu'il est en vol, le client confirme la réception : plus rapide,
  // elle doit s'appliquer et invalider la lecture lente déjà en cours.
  confirmButton.props.onClick()
  await flush()

  // La réponse périmée arrive enfin : elle ne doit plus jamais s'appliquer.
  staleRead.resolve()
  await flush()

  tree = fakeReact.render(Page, {})
  const html = JSON.stringify(tree)
  assert.match(html, /Reçue/)
  assert.doesNotMatch(html, /Acceptée/)

  // L'invalidation qui protège le statut ne doit pas non plus laisser le
  // bouton "Actualiser" bloqué désactivé : son propre "finally" a été
  // court-circuité par la même invalidation, donc "refreshing" doit être
  // réarmé par l'action elle-même.
  const refreshButtonAfter = findClickable(tree, 'Actualiser')
  assert.equal(refreshButtonAfter.props.disabled, false, 'le bouton Actualiser ne doit pas rester désactivé après une action réussie')
})
