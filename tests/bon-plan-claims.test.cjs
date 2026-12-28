const {test} = require('node:test')
const assert = require('node:assert/strict')
const compile = require('./helpers/compile.cjs')

// Même garantie que juna-claims (voir juna-intent.test.cjs) : une réclamation
// résolue ne bloque jamais un nouveau signalement, et REFUND_PENDING/REFUNDED
// (statuts propres aux Bons plans, absents du contrat Juna) ont leur propre
// suivi - jamais une nouvelle réclamation par-dessus.

test('bon plan claims: a resolved ticket never blocks reporting a new issue', () => {
  const {findActiveBonPlanTicket, canReportNewBonPlanIssue} = compile('lib/utils/bon-plan-claims.ts')
  const resolvedOnly = [{status: 'RESOLVED'}, {status: 'CLOSED'}]
  assert.equal(findActiveBonPlanTicket(resolvedOnly), null)
  assert.equal(canReportNewBonPlanIssue('ACCEPTED', resolvedOnly), true)
})

test('bon plan claims: an open ticket blocks a new one, regardless of order status', () => {
  const {findActiveBonPlanTicket, canReportNewBonPlanIssue} = compile('lib/utils/bon-plan-claims.ts')
  const active = [{status: 'RESOLVED'}, {status: 'IN_PROGRESS'}]
  assert.equal(findActiveBonPlanTicket(active).status, 'IN_PROGRESS')
  assert.equal(canReportNewBonPlanIssue('ACCEPTED', active), false)
})

test('bon plan claims: a refund already open or confirmed never allows a new issue, even with no active ticket', () => {
  const {canReportNewBonPlanIssue} = compile('lib/utils/bon-plan-claims.ts')
  assert.equal(canReportNewBonPlanIssue('REFUND_PENDING', []), false)
  assert.equal(canReportNewBonPlanIssue('REFUNDED', []), false)
  assert.equal(canReportNewBonPlanIssue('COMPLETED', []), true)
})
