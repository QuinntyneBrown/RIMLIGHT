// Traces to: L2-013, L2-015, L2-016, L2-017, L2-018, L2-020, L2-048, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {games,config,seat} from '../support/match.mjs'
import {compare,outcome} from '../support/modules.mjs'

const both=await games('createCustomAthlete')
const [,api]=both

test('021 — venue modifiers, roster cloning and colliding seat assignments',()=>{
  for(const court of api.courts) for(const houseRule of [false,true]){
    const serialized=compare(both,g=>{
      const athletes=g.roster.slice(0,5).concat(g.createCustomAthlete('custom-sixth'))
      const slots=[seat(0),seat(0),seat(5,true)]
      const cfg=config(g,{athletes,slots,court:court.id,seed:-1},{houseRule})
      assert.notEqual(cfg.slots,slots)
      assert.notEqual(cfg.athletes,athletes)
      assert.equal(slots[1].athlete,0)
      return JSON.stringify(cfg)
    })
    const result=JSON.parse(serialized)
    assert.equal(result.seed,4294967295)
    assert.deepEqual(result.slots.map(slot=>slot.athlete),[0,1,5])
    assert.deepEqual(result.mods,houseRule?court.mods:api.neutralHouseRule)
  }
})

test('021 — missing court data, disabled clocks and unsupported seat counts',()=>{
  const unknown=compare(both,g=>config(g,{court:'not-listed'},{shotClock:0}))
  assert.deepEqual(unknown.mods,api.neutralHouseRule)
  assert.equal(unknown.rules.shotClock,0)
  assert.equal(unknown.court,'not-listed')
  assert.match(compare(both,g=>outcome(()=>config(g,{athletes:g.roster.slice(0,5)}))).message,/needs 6 athletes, got 5/)
  assert.match(compare(both,g=>outcome(()=>config(g,{slots:Array(7).fill(seat())}))).message,/At most 6.*got 7/)
})

test('022 — seeded draws, deep copies, reset into a reused buffer and changing slot counts',()=>{
  const sequences=[]
  for (const seed of [0,0xa52f317b]) {
    const result=compare(both,g=>{
      const cfg=config(g,{seed,slots:[seat(),seat(5)]})
      const state=g.createMatchState(cfg)
      const copy=g.copyState(state)
      assert.deepEqual(copy,state)
      copy.ball.x=100
      copy.score[0]=18
      copy.run[1]=7
      copy.volt[0]=54
      copy.slots[1].athlete=3
      copy.stats[0].pts=9
      copy.athletes[0].ai[2]=8
      assert.deepEqual(state,g.createMatchState(cfg))
      assert.equal(g.copyState(state,copy),copy)
      assert.deepEqual(copy,state)
      const other=g.createMatchState(config(g))
      assert.equal(g.copyState(state,other),other)
      assert.deepEqual(other,state)
      const wire=g.encodeSnapshot(state)
      assert.deepEqual(g.decodeSnapshot(wire),state)
      return {initial:copy,wire,draws:Array.from({length:10},()=>g.randomUnit(state))}
    })
    assert.equal(result.initial.rng,seed)
    sequences.push(result.draws)
  }
  assert.notDeepEqual(...sequences)
})
