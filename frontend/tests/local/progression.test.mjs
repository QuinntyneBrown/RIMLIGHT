// Traces to: L2-006, L2-017, L2-019, L2-021, L2-022, L2-023, L2-041, L2-057, L2-067, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {pickup} from '../support/pickup-trace.mjs'
import {games,config,seat} from '../support/match.mjs'

const [original,current]=await games('GameApplication applyAdaptiveResult savePlayerProfile loadPlayerProfile',
  'newCircuit blockRules markBlockWon blockOpen crews opposingLineup')
const path=[
  ['deepend',79],['underline',78],['nineclouds',77],['pier',77],['morro',77],
  ['mirage',78],['icebox',78],['lantern',77],['glasshouse',77],['crown',78],
]

function useStore(t){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const files=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(key,data)=>files.set(key,data),getItem:key=>files.get(key)??null,removeItem:key=>files.delete(key),
  }})
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  })
  return files
}

function roundTrip(g,profile){
  assert.ok(g.savePlayerProfile(profile))
  const loaded=g.loadPlayerProfile()
  assert.deepEqual(loaded,profile)
  return loaded
}

function play(g,files){
  files.clear()
  files.set('rimlight.profile.v1','{corrupt')
  const cfg=config(g,{slots:[seat()]},{target:11})
  const session=g.createLocalSession(cfg,[0])
  const scores=[]
  let sample=0
  const input=()=>({...g.neutralCommand,buttons:sample++%120<28?g.inputButtons.SHOOT:0})
  for(let frame=0;frame<16000&&session.view.winner<0;frame++){
    if(frame===100){
      session.setPaused(true)
      const tick=session.view.tick
      assert.deepEqual(session.advance(2,input),[])
      assert.equal(session.view.tick,tick)
      session.setPaused(false)
    }
    for(const event of session.advance(5/60,input))if(event.type==='score')scores.push({...event})
  }
  const {score,winner,tick}=session.view
  assert.ok(score[winner]>=cfg.rules.target)
  const app={
    profile:g.loadPlayerProfile(),
    updateProfile(patch){this.profile={...this.profile,...patch}},
    match:{setup:{mode:'quick',humans:[{team:0}],rules:cfg.rules}},
  }
  assert.equal(app.profile.records.games,0)
  // The renderer's streak and special counters have independent presentation tests.
  const tally={lightsOut:[0,0],bestRun:[0,0]}
  g.GameApplication.prototype.record.call(app,{mode:'quick',session,view:{tally}})
  const flow={eases:true,rules:cfg.rules,climb:{level:1,run:0},save(){this.saved=structuredClone(this.climb)}}
  const news=g.applyAdaptiveResult(app,flow,score)
  assert.equal(app.profile.records.games,1)
  assert.equal(app.profile.records.wins,Number(winner===0))
  assert.equal(app.profile.records.points,session.view.stats.slice(0,3).reduce((n,s)=>n+s.pts,0))
  const saved=roundTrip(g,app.profile)
  session.dispose()
  return {winner,score,tick,scores,news,climb:flow.saved,records:saved.records}
}

// Use six computer players for complete repeatable games. Each seed exercises a
// home win. The result of the simulation, never a fixture score, unlocks the court.
function city(g,files){
  files.clear()
  const game={crews:g.crews,roster:g.roster,character:id=>g.roster.find(a=>a.id===id)}
  let profile=g.loadPlayerProfile()
  profile.circuit=g.newCircuit(['cannonball','turnstile','antenna'],1)
  const visits=[]
  for(const [court,seed] of path){
    const campaign=profile.circuit
    assert.ok(g.blockOpen(campaign,court),court)
    const athletes=[...campaign.active,...g.opposingLineup(game,campaign,court)].map(game.character)
    const cfg=config(g,{seed,court,athletes},g.blockRules(campaign,court))
    const state=g.createMatchState(cfg),events=[]
    while(state.winner<0&&state.tick<70000)g.advanceTick(state,cfg,[],events)
    assert.equal(state.winner,0,court)
    assert.equal(events.filter(e=>e.type==='win').length,1)
    profile.circuit=g.markBlockWon(campaign,court)
    profile=roundTrip(g,profile)
    const {beaten,finished}=profile.circuit
    assert.equal(beaten.length,visits.length+1)
    assert.equal(finished,court==='crown')
    const scores=events.filter(e=>e.type==='score')
    visits.push({court,seed,tick:state.tick,winner:state.winner,score:state.score,scores,beaten,finished})
  }
  return visits
}

test('123 — replay a paused single-seat match twice and reload its career record and difficulty',t=>{
  const files=useStore(t)
  const expected=play(original,files)
  for(let pass=0;pass<2;pass++)assert.deepEqual(play(current,files),expected)
  t.diagnostic('Seed 876, '+expected.tick+' ticks, '+expected.scores.length+' goals, '+expected.score.join('–')+
    ', adaptive '+JSON.stringify(expected.climb))
})

test('123 — ten seeded court wins twice, saving and reopening Afterhours after every game',t=>{
  const files=useStore(t)
  const expected=city(original,files)
  for(let pass=0;pass<2;pass++)assert.deepEqual(city(current,files),expected)
  t.diagnostic(expected.map(v=>v.court+' '+v.score.join('–')).join(', '))
})

test('123, 126 — the standalone Pick-up trace matches both simulations at every scoring tick',()=>{
  const {seed,roster,venue:court,target}=pickup
  for(const g of [original,current]){
    const athletes=roster.map(id=>g.roster.find(player=>player.id===id))
    const cfg=config(g,{seed,athletes,court,slots:[seat()]},{target,difficulty:0})
    const session=g.createLocalSession(cfg,[0])
    const goals=[]
    try {
      for(let tick=0;tick<80000&&session.view.winner<0;tick++){
        for(const event of session.advance(1/60,()=>g.neutralCommand)){
          if(event.type==='score')goals.push(event.tick)
        }
      }
      assert.deepEqual(goals,pickup.goals)
      assert.equal(session.view.winner,pickup.winner)
      assert.deepEqual(session.view.score,pickup.score)
    } finally {
      session.dispose()
    }
  }
})
