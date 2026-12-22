// Traces to: L2-013, L2-014, L2-015, L2-016, L2-017, L2-023, L2-057
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'

test('099 — snake order, device rotation, occupied picks and seeded CPU choices',async()=>{
  const both=await pair('draftOrder nextDraftTeam nextDrafter pickedBy lineupForTeam pickComputerAthlete fillComputerTeam roster')
  const r=compare(both,g=>{
    const humans=[{device:'kbm',team:0},{device:'pad0',team:0},{device:'kb2',team:1}]
    const draft={first:0,picks:[]}
    const turns=[]
    for(const athlete of g.roster.slice(0,6)){
      const team=g.nextDraftTeam(draft)
      const {device}=g.nextDrafter(draft,humans)
      turns.push([team,device,g.pickedBy(draft,athlete.id)])
      draft.picks.push({team,id:athlete.id,by:device})
    }
    const home=g.lineupForTeam(draft,0,humans)
    const full={first:1,picks:draft.picks.filter(p=>p.team===0)}
    const pool=g.roster.slice(5)
    const seeded=Array.from({length:50},(_,index)=>{
      let value=index*155
      const rng=()=>((value=Math.imul(1664525,value)+1013904223>>>0)/4294967296)
      return g.pickComputerAthlete(pool,g.roster.slice(0,index%3),rng).id
    })
    // A partial team survives the fill even when a teammate is the best automatic choice.
    const original=Math.random
    try{
      Math.random=()=>.37
      return {turns,home,reverse:g.draftOrder(1),taken:g.pickedBy(draft,home[0]),done:g.nextDraftTeam(draft),skip:g.nextDraftTeam(full),
        fill:g.fillComputerTeam(pool,[g.roster[0]]).map(a=>a.id),seeded}
    } finally{Math.random=original}
  })
  assert.deepEqual(r.turns.map(([side])=>side),[0,1,1,0,0,1])
  assert.deepEqual(r.turns.map(([,device])=>device),['kbm','kb2','kb2','pad0','kbm','kb2'])
  assert.ok(r.turns.every(([, ,taken])=>taken===null))
  assert.deepEqual(r.home,['cannonball','turnstile','laststop'])
  assert.deepEqual(r.reverse,[1,0,0,1,1,0])
  assert.deepEqual([r.taken,r.done,r.skip],[0,null,1])
  assert.equal(r.fill[0],'cannonball')
  assert.equal(new Set(r.fill).size,3)
  assert.ok(new Set(r.seeded).size>1)
})

test('100 — valid targets, clocks, rule defaults and court draw',async()=>{
  const both=await pair('restoreStreetRules streetRules resolveCourtChoice courts')
  const r=compare(both,g=>{
    const options=[]
    for(const target of [11,15,21,13])for(const shotClock of [0,12,20,30,19]){
      options.push(g.restoreStreetRules({target,shotClock,winByTwo:false,lightsOut:false,houseRule:false,makeItTakeIt:true,difficulty:3,practice:true}))
    }
    const original=Math.random
    try{
      const selections=[0,.42,.9999].map(draw=>{
        Math.random=()=>draw
        return g.resolveCourtChoice(g,'random')
      })
      return {defaults:g.restoreStreetRules({}),options,selections,fixed:g.resolveCourtChoice(g,'pier')}
    }finally{Math.random=original}
  })
  assert.deepEqual(r.defaults,{target:21,winByTwo:true,shotClock:20,makeItTakeIt:false,lightsOut:true,houseRule:true,difficulty:1,practice:false})
  for(const [i,rule] of r.options.entries()){
    assert.deepEqual(rule,{target:[11,15,21,21][Math.floor(i/5)],shotClock:[0,12,20,30,20][i%5],
      winByTwo:false,lightsOut:false,houseRule:false,makeItTakeIt:true,difficulty:3,practice:false})
  }
  assert.equal(r.fixed,'pier')
  assert.deepEqual(r.selections,[0,4,9].map(i=>both[1].courts[i].id))
})

test('101 — margins, streak changes, caps, persisted settings and eligible matches',async()=>{
  const both=await pair('adjustDifficulty readDifficulty applyAdaptiveResult')
  const r=compare(both,g=>{
    const adjust=(margins,level=0)=>margins.reduce((previous,margin)=>g.adjustDifficulty(previous,margin),{level,run:0})
    const report=(mode,teams,eases)=>{
      let saves=0
      const flow={climb:{level:0,run:0},eases,rules:{difficulty:1},save(){saves++}}
      const setup={mode,humans:teams.map(team=>({team}))}
      const story=g.applyAdaptiveResult({match:{setup}},flow,[15,7])
      return [story?.big,flow.climb,saves,setup.rules?.difficulty]
    }
    return {levels:[adjust([7]),adjust([8]),adjust([-1,-2]),adjust([7,-1,7]),adjust([2,1]),adjust([9],2.9),adjust([-9],-.3),adjust([0])],
      restored:[g.readDifficulty({level:2.34,run:9},0),g.readDifficulty({level:4,run:3.1},1)],
      results:[report('quick',[0,0],true),report('quick',[1],true),report('quick',[0,1],true),report('quick',[0],false),
        report('circuit',[0],true),report('online',[0],true),report('quick',[],true)]}
  })
  assert.deepEqual(r.levels.map(s=>[s.level,s.run]),[[0,1],[.3,0],[-.4,0],[0,1],[.3,0],[3,0],[-.5,0],[0,0]])
  assert.deepEqual(r.restored,[{level:2.3,run:1},{level:1,run:0}])
  assert.deepEqual(r.results.slice(0,2),[['Up',{level:.3,run:0},1,.3],['Easy',{level:-.4,run:0},1,-.4]])
  assert.ok(r.results.slice(2).every(([,climb,saves])=>!saves&&!climb.level))
})

