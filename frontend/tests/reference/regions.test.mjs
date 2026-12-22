// Traces to: L2-015, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {regions, resolveBinding, targetOf, checkCoverage} from '../../tools/recovery/regions.mjs'
import {declarations} from '../../tools/recovery/inspect.mjs'

test('every input and every top-level statement has exactly one owner', () => {
  assert.equal(regions.length, 151)
  assert.doesNotThrow(() => checkCoverage(regions))
  assert.throws(() => checkCoverage(regions.filter(r => r.start !== 577060)), /index.*577060/i)
  for (const unit of declarations) assert.ok(targetOf(unit), unit.module + ' ' + unit.slot)
})

test('a court import resolves to a shared constructor without loading the game', () => {
  const vector = resolveBinding('base', 'J')
  assert.deepEqual(vector, {module:'index', symbol:'Ct', library:'three', name:'Vector3'})
  assert.equal(targetOf(declarations.find(d => d.module === 'index' && d.names.includes('uI'))), 'match/session.js')
  assert.equal(targetOf(declarations.find(d => d.module === 'index' && d.names.includes('Ftt'))), 'motion/load.js')
  assert.equal(targetOf(declarations.find(d => d.module === 'index' && d.names.includes('f7'))), 'modes/pickup/seats.js')
})
