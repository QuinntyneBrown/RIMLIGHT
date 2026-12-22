// Traces to: L2-007, L2-008, L2-009, L2-010, L2-062
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compare,pair} from '../support/modules.mjs'

test('103 — six presets and 64 deterministic custom players through every editor section',async()=>{
  const both=await pair('createCustomAthlete rollAthlete rollSection ratingPresets sumRatings creatorSections validateAthlete')
  const presets=compare(both,g=>g.ratingPresets.map(p=>[p.label,g.sumRatings(p.stats),Object.keys(p.stats).length]))
  assert.equal(presets.length,6)
  assert.ok(presets.every(([,total,count])=>total===640&&count===10))
  for(let seed=1;seed<=64;seed++){
    const r=compare(both,g=>{
      const player=g.rollAthlete('custom-test',[],seed)
      const original=structuredClone(player)
      const sections=g.creatorSections.map(({v})=>{
        const next=g.rollSection(player,v,[],seed+413)
        assert.notEqual(player,next)
        assert.equal(next.id,player.id)
        return next
      })
      assert.deepEqual(player,original)
      return {player,sections,valid:g.validateAthlete(player).ok}
    })
    assert.equal(r.sections.length,11)
    assert.ok(r.valid,'seed '+seed)
  }
})

test('104 — use exact rating boundaries, preserve identifiers on edits and remove empty optional fields',async()=>{
  const both=await pair('createCustomAthlete validateAthlete sumRatings setOptionalField makeTwin')
  const r=compare(both,g=>{
    const athlete=g.createCustomAthlete('custom-12')
    const stats={...athlete.stats,shoot:15,deep:95,handle:90,dish:80}
    const total=g.sumRatings(stats)
    const valid=g.validateAthlete({...athlete,stats})
    const over=g.validateAthlete({...athlete,stats:{...stats,dish:81}})
    const blank=g.validateAthlete({...athlete,nick:'  '})
    const garment={flag:true,name:'untouched'}
    g.setOptionalField(garment,'flag',false)
    g.setOptionalField(garment,'trim',undefined)
    g.setOptionalField(garment,'number',0)
    const original=Math.random
    try{
      Math.random=()=>.667
      const twin=g.makeTwin({...athlete,nick:'ACE 8'},[{nick:'ACE 2'}])
      twin.look.hair.color='#ffee88'
      assert.notEqual(twin.look.hair.color,athlete.look.hair.color)
      return {total,valid,over,blank,garment,twin}
    }finally{Math.random=original}
  })
  assert.equal(r.total,640)
  assert.equal(r.valid.def.id,'custom-12')
  assert.deepEqual([r.valid.def.stats.shoot,r.valid.def.stats.deep],[15,95])
  assert.match(r.over.errors.join(' '),/641.*640/)
  assert.match(r.blank.errors.join(' '),/nick:/)
  assert.deepEqual(r.garment,{name:'untouched',number:0})
  assert.equal(r.twin.nick,'ACE 3')
  assert.notEqual(r.twin.id,'custom-12')
})

