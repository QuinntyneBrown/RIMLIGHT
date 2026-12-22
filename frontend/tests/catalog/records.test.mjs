// Traces to: L2-004, L2-005, L2-008, L2-009, L2-010, L2-013, L2-015, L2-031, L2-062
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare,outcome,snapshot} from '../support/modules.mjs'
import {checkCatalog} from '../../tools/recovery/catalog.mjs'

const both=await pair('roster crews courts perks courtDimensions neutralHouseRule ratingKeys',
  'getAthlete getCourt getCrew hasAthlete hasCourt tricks dunks emotes',
  'validateAthlete createCustomAthlete maxValidationErrors ratingBudget ratingBounds')
const [original,current]=both

test('011 — all authored records retain their order, labels, palettes, perks and references',()=>{
  assert.equal(typeof globalThis.document,'undefined')
  assert.deepEqual([current.roster.length,current.crews.length,current.courts.length],[30,10,10])
  assert.deepEqual(snapshot(current),snapshot(original))
  assert.deepEqual(current.ratingKeys,['shoot','deep','handle','dish','dunk','speed','lock','swat','glass','power'])
  for(const catalog of both) {
    checkCatalog(catalog)
    for(const player of catalog.roster) {
      assert.equal(catalog.getAthlete(player.id),player)
      assert.equal(catalog.hasAthlete(player.id),true)
      assert.ok(Object.isFrozen(player.look))
    }
    for(const team of catalog.crews) {
      assert.equal(catalog.getCrew(team.id),team)
      assert.equal(catalog.getCourt(team.court).crew,team.id)
    }
  }
  for (const lookup of ['getCrew','getCourt','getAthlete']) {
    const result=compare(both,api=>outcome(()=>api[lookup]('missing')))
    assert.match(result.message,/Unknown .* "missing"/)
  }
  for (const value of [null,1,'missing']) {
    assert.equal(current.hasAthlete(value),false)
    assert.equal(current.hasCourt(value),false)
  }
})

test('011 — report corrupt authoring data before shipping a build',()=>{
  const first=current.roster[0]
  const broken=patch=>checkCatalog({...current,roster:[{...first,...patch},...current.roster.slice(1)]})
  assert.throws(()=>broken({id:current.roster[1].id}),/duplicate athlete/i)
  assert.throws(()=>broken({sigDunk:'invalid'}),/sigDunk/)
  assert.throws(()=>broken({crew:current.crews[1].id}),/crew/)
  assert.throws(()=>broken({perk:'unlisted'}),/perk/)
})

test('012 — field errors, normalized values and the built-in ID boundary match the export',()=>{
  const template=current.createCustomAthlete('custom-star')
  assert.deepEqual(template,original.createCustomAthlete(template.id))
  function check(value) {
    const input=structuredClone(value)
    const result=compare(both,api=>api.validateAthlete(input))
    assert.deepEqual(input,value,'validation cannot edit the supplied profile')
    return result
  }
  for(const athlete of current.roster) {
    const conflict=check(athlete)
    assert.equal(conflict.ok,false)
    assert.ok(conflict.errors.some(error=>error.startsWith('id:')))
  }
  assert.equal(check(template).ok,true)
  assert.match(check({...template,nick:'  '}).errors.join(' '),/nick:/)
  const partial=structuredClone(template)
  delete partial.look.face.eyes
  assert.match(check(partial).errors.join(' '),/look.face.eyes:/)
  assert.match(check({...template,id:current.roster[0].id}).errors.join(' '),/id:/)
  assert.equal(check(null).errors.length,current.maxValidationErrors)
  assert.equal(current.ratingBudget,640)
  for(const total of [639,640,641]) {
    const stats={...template.stats,shoot:90,deep:total-570}
    const result=check({...template,stats})
    assert.equal(result.ok,total<=640)
    if (!result.ok)assert.match(result.errors.join(' '),/stats:.*641.*640/)
  }
  for(const shoot of [14,15,95,96]) {
    const result=check({...template,stats:{...template.stats,shoot}})
    assert.equal(result.ok,true)
    assert.equal(result.def.stats.shoot,Math.max(15,Math.min(95,shoot)))
  }
})
