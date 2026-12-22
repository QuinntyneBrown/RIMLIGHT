// Traces to: L2-017, L2-018, L2-025, L2-026, L2-027, L2-028, L2-029, L2-030, L2-033
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {games,fixture,seat} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games('holdBall releaseBall decideCpuCommand memoryIndex cpuPlan assignControls',
  'normalizeCommand difficultyForConfig')

function sample(g,f,id) {
  const command={...g.neutralCommand}
  g.decideCpuCommand(f.state,f.cfg,id,command)
  const memory=Array.from(f.athletes[id].ai)
  return {command,memory,plan:memory[g.memoryIndex.PLAN],wait:memory[g.memoryIndex.WAIT],
    next:g.randomUnit({...f.state})}
}

test('036 — team roles and decision memory follow toss, inbound, cut, miss, loose ball and recovery at each difficulty',()=>{
  for(const difficulty of [0,1,2,3]) {
    const records=compare(both,g=>{
      const f=fixture(g,{seed:123},{difficulty})
      const {context,state,athletes,ball}=f
      const take=()=>athletes.map((_,id)=>sample(g,f,id))
      state.poss=0
      state.phase=g.matchPhases.TipOff
      const toss=take()
      state.phase=g.matchPhases.Inbound
      ball.to=0
      const inbound=take()
      state.phase=g.matchPhases.Live
      g.holdBall(context,athletes[0])
      athletes[1].ai[g.memoryIndex.PLAN]=g.cpuPlan.CUT
      athletes[1].ai[g.memoryIndex.PLAY]=state.play
      const cut=take()
      g.releaseBall(context,g.ballModes.Shot,0)
      Object.assign(ball,{hoop:1,x:10,y:3.4,z:0,vy:-2,t:.7,dur:1,worth:2})
      const miss=take()
      ball.mode=g.ballModes.Loose
      const loose=take()
      state.poss=1
      state.play++
      g.holdBall(context,athletes[4])
      const recovery=take()
      return {toss,inbound,cut,miss,loose,recovery,settings:g.difficultyForConfig(f.cfg)}
    })
    assert.equal(records.recovery.length,6)
    assert.notDeepEqual(records.recovery,records.cut)
    assert.notDeepEqual(records.miss,records.toss)
  }
})

test('036 — a live human seat keeps its normalized command and private memory',()=>{
  const {command,memory}=compare(both,g=>{
    const {state,context,events,athletes}=fixture(g,{slots:[seat(2,true)]})
    const input={mx:.7,mz:.2,ax:0,az:1,buttons:g.inputButtons.TURBO}
    athletes[2].ai.fill(5)
    g.assignControls(context,[input],events)
    assert.deepEqual(context.inp[state.slots[0].athlete],g.normalizeCommand(input))
    return {command:context.inp[2],memory:Array.from(athletes[2].ai)}
  })
  assert.ok(memory.every(value=>value===5))
  assert.equal(command.buttons,1)
})

test('037 — commands, plans, delay and next random draw for six on-ball situations',()=>{
  const scenarios=['open','crowded','lob','clock','full','mixed']
  const results={}
  for(const name of scenarios) {
    const trace=compare(both,g=>{
      const f=fixture(g,{slots:['lob','mixed'].includes(name)?[seat(1,true)]:[]})
      const {state,athletes,context}=f
      state.poss=0
      g.holdBall(context,athletes[0])
      Object.assign(athletes[0],{x:name==='crowded'?8:5,sinceCatch:2})
      state.shotClock=name==='clock'?.3:17
      for(let i=3;i<6;i++)Object.assign(athletes[i],{x:name==='crowded'?9:-6,z:i===3?0:3})
      if(name==='lob')Object.assign(athletes[1],{x:9.2,z:0,vx:5,call:-1.2})
      if(name==='full'||name==='mixed')state.volt[0]=1
      return Array.from({length:24},()=>sample(g,f,0))
    },name)
    results[name]=trace
  }
  const {LIGHTS,LOB}=both[1].inputButtons
  assert.ok(results.lob[0].command.buttons&LOB)
  assert.ok(results.full[0].command.buttons&LIGHTS)
  assert.equal(results.mixed[0].command.buttons&LIGHTS,0)
  assert.notDeepEqual(results.open,results.crowded)
})
