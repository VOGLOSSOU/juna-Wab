const { test } = require('node:test')
const assert = require('node:assert/strict')
const compile = require('./helpers/compile.cjs')
const {validServiceDaysInput, serviceDaysLabel} = compile('lib/utils/service-days.ts')

test('un ancien abonnement sans valeur ne reçoit pas de nombre inventé', () => {
  for (const value of [undefined, null, 0, -1, 1.5, 31]) assert.equal(serviceDaysLabel(value), null)
  assert.equal(validServiceDaysInput('', 'WEEK'), true)
})
test('le nombre de jours de repas est distinct de la durée', () => {
  assert.equal(serviceDaysLabel(6), '6 jours de repas inclus')
  assert.equal(serviceDaysLabel(1), '1 jour de repas inclus')
  assert.equal(validServiceDaysInput('6', 'WEEK'), true)
  assert.equal(validServiceDaysInput('8', 'WEEK'), false)
})
test('un changement de durée invalide une valeur devenue trop grande', () => {
  assert.equal(validServiceDaysInput('6', 'THREE_DAYS'), false)
  assert.equal(validServiceDaysInput('3', 'THREE_DAYS'), true)
})
test('refuse les fractions, valeurs négatives et valeurs non numériques', () => {
  for (const value of ['0', '-1', '2.5', 'abc', 'Infinity', '31']) assert.equal(validServiceDaysInput(value, 'MONTH'), false)
})
