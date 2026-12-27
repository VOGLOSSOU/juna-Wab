const {test} = require('node:test')
const assert = require('node:assert/strict')
const compile = require('./helpers/compile.cjs')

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

// ── request-guard : la primitive derrière toute protection anti-réponse-périmée ──

test('request guard: a stale version becomes non-current the moment a newer one starts', () => {
  const {createRequestGuard} = compile('lib/utils/request-guard.ts')
  const guard = createRequestGuard()
  const v1 = guard.next()
  assert.equal(guard.isCurrent(v1), true)
  const v2 = guard.next()
  assert.equal(guard.isCurrent(v1), false)
  assert.equal(guard.isCurrent(v2), true)
  assert.equal(guard.version(), v2)
})

test('request guard: reading the version without next() never invalidates an in-flight request', () => {
  const {createRequestGuard} = compile('lib/utils/request-guard.ts')
  const guard = createRequestGuard()
  const v1 = guard.next()
  // Deux lectures successives sans next() partagent volontairement le même scope
  // (ex. deux "charger plus" avant qu'un reset ne survienne).
  assert.equal(guard.version(), v1)
  assert.equal(guard.version(), v1)
  assert.equal(guard.isCurrent(v1), true)
})

// ── session-intent : reprise d'un paiement/commande après rechargement ──
// Régression : un rechargement de page recrée toujours les refs React à leur
// valeur initiale ; seule une donnée persistée (jamais une ref mémoire) peut
// survivre pour décider si une intention appartient au compte courant.

test('owned intent: same account resumes, a foreign account never leaks it', (t) => {
  withSessionStorage(t)
  const {readOwnedIntent, writeOwnedIntent, clearOwnedIntent} = compile('lib/utils/session-intent.ts')
  const key = 'juna-checkout:offer-1'
  writeOwnedIntent(key, {ownerId: 'user-A', clientRequestId: 'req-1', checkoutId: 'checkout-1'})

  // Un rechargement de page (nouvelle instance de composant, aucune ref
  // conservée) doit quand même retrouver l'intention du même compte.
  const resumed = readOwnedIntent(key, 'user-A')
  assert.deepEqual(resumed, {ownerId: 'user-A', clientRequestId: 'req-1', checkoutId: 'checkout-1'})

  // Un autre compte sur le même poste ne doit jamais hériter de cette reprise.
  assert.equal(readOwnedIntent(key, 'user-B'), null)

  clearOwnedIntent(key)
  assert.equal(readOwnedIntent(key, 'user-A'), null)
})

test('owned intent: absent or corrupted storage never throws', (t) => {
  withSessionStorage(t)
  const {readOwnedIntent} = compile('lib/utils/session-intent.ts')
  assert.equal(readOwnedIntent('missing-key', 'user-A'), null)
  global.window.sessionStorage.setItem('bad-key', '{not json')
  assert.equal(readOwnedIntent('bad-key', 'user-A'), null)
})

// ── juna-claims : une réclamation résolue ne bloque jamais une nouvelle ──
// Régression : le rendu privilégiait la réclamation la plus récente même
// résolue/clôturée, empêchant le bouton "Signaler un problème" de revenir.

test('juna claims: a resolved ticket never blocks reporting a new issue', () => {
  const {findActiveTicket, canReportNewIssue} = compile('lib/utils/juna-claims.ts')
  const resolvedOnly = [{status: 'RESOLVED'}, {status: 'CLOSED'}]
  assert.equal(findActiveTicket(resolvedOnly), null)
  assert.equal(canReportNewIssue('ACCEPTED', resolvedOnly), true)
})

test('juna claims: an open ticket blocks a new one, regardless of order status (except cancelled)', () => {
  const {findActiveTicket, canReportNewIssue} = compile('lib/utils/juna-claims.ts')
  const active = [{status: 'RESOLVED'}, {status: 'IN_PROGRESS'}]
  assert.equal(findActiveTicket(active).status, 'IN_PROGRESS')
  assert.equal(canReportNewIssue('ACCEPTED', active), false)
  assert.equal(canReportNewIssue('CANCELLED', []), false)
})

// ── paginated-loader : la pagination "charger plus" ──
// Régression : un useCallback dont les deps n'incluaient pas la page
// redemandait indéfiniment la page 1 au lieu d'avancer à la page 2.

const requestGuard = compile('lib/utils/request-guard.ts')

test('paginated loader: load more requests page 1 then 2, never 1 then 1 again', async () => {
  const {createPaginatedLoader} = compile('lib/utils/paginated-loader.ts', {'./request-guard': requestGuard})
  const loader = createPaginatedLoader()
  const requested = []
  const fetchPage = async (page) => { requested.push(page); return {items: [], hasMore: true, total: 0} }

  let {page, scope} = loader.begin(true)
  await fetchPage(page)
  assert.equal(loader.isCurrent(scope), true)
  loader.advance(page)

  ;({page, scope} = loader.begin(false))
  await fetchPage(page)
  assert.equal(loader.isCurrent(scope), true)
  loader.advance(page)

  ;({page, scope} = loader.begin(false))
  await fetchPage(page)
  loader.advance(page)

  assert.deepEqual(requested, [1, 2, 3])
})

test('paginated loader: a reset while an older page is in flight makes that response stale', () => {
  const {createPaginatedLoader} = compile('lib/utils/paginated-loader.ts', {'./request-guard': requestGuard})
  const loader = createPaginatedLoader()
  const first = loader.begin(true) // page 1, scope 1
  loader.advance(first.page)
  const loadMore = loader.begin(false) // page 2, scope still 1 - in flight
  const reset = loader.begin(true) // nouveau filtre pendant que loadMore est en vol : page repart à 1, nouveau scope

  // La réponse de "charger plus" ne doit jamais s'appliquer après ce reset.
  assert.equal(loader.isCurrent(loadMore.scope), false)
  assert.equal(loader.isCurrent(reset.scope), true)
  assert.equal(reset.page, 1)
})
