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

test('073–078, 125 — model data, mesh construction and animation have separate owners',()=>{
  const find=slot=>targetOf(declarations.find(d=>d.module==='index'&&d.slot===slot))
  const owners=[
    [4937,4938], // atlas registry and repaint
    [5032,5036], // mirror table and lookup
    [5045,5046], // weight accumulator and reset
    [5068,5069], // mesh builder and assembly
    [5077,5079], // head field and surface
    [5129,5142], // hair mesh and strand textures
    [5204,5208], // fold sampling and displacement
    [5234,5240], // finger weights and skin
    [5587,5602]  // contact simulation
  ]
  for(const [start,end] of owners)assert.equal(find(start),find(end),'split state at slot '+start)
  assert.equal(new Set(owners.map(([start])=>find(start))).size,owners.length)
})
