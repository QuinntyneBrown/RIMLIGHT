// Traces to: L2-018, L2-021, L2-024, L2-025, L2-026, L2-029, L2-030
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {games,fixture,seat} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games('holdBall createContacts clearContacts integrateBall')

function run(g,court) {
  const f=fixture(g,{court,slots:Array.from({length:6},(_,i)=>seat(i,true))},{shotClock:0})
  const {TURBO,STANCE}=g.inputButtons
  const runner=f.athletes[0]
  f.state.poss=0
  g.holdBall(f.context,runner)
  const trace=[]
  for (const [ticks,mx,mz,buttons] of [[20,0,0,0],[398,1,1,TURBO],[35,-1,0,0],[150,0,0,0],[42,0,-1,STANCE]]) {
    Object.assign(f.commands[0],{mx,mz,buttons})
    for(let tick=0;tick<ticks;tick++) {
      f.step()
      const {x,z,vx,vz,yaw,act,actT,turbo,sprinting,stance}=runner
      trace.push({x,z,vx,vz,yaw,act,actT,turbo,sprinting,stance})
    }
  }
  return {trace,events:f.events}
}

test('023 — idle, sprint to exhaustion, wall, turn, recovery and shield agree every tick',()=>{
  const {trace}=compare(both,g=>run(g,'underline'))
  const {trace:ice}=compare(both,g=>run(g,'icebox'))
  for(const path of [trace,ice]) {
    assert.equal(path[0].sprinting,false)
    assert.equal(path[20].sprinting,true)
    assert.ok(path.some(frame=>frame.turbo<0.01))
    assert.ok(path.at(-1).turbo>.3)
    assert.ok(path.at(-1).stance)
    assert.ok(path.every(frame=>Math.abs(frame.x)<13.9&&Math.abs(frame.z)<8.4))
    assert.ok(path.some(frame=>frame.x>13&&frame.z>7))
  }
  assert.notDeepEqual(ice[419],trace[419])
})

const probes={
  rim:[11.32,3.25,0,0,-7,0],
  board:[10.9,3.8,.54,9,1,0],
  floor:[0,.2,0,3,-7,4],
  fence:[13.6,2,8.1,8,1,12],
  net:[11.1,3.3,0,0,-5,0]
}

function flight(g,probe,bounce) {
  const [x,y,z,vx,vy,vz]=probe
  const ball={x,y,z,vx,vy,vz}
  const contacts=g.createContacts(),steps=[]
  for(let tick=0;tick<90;tick++){
    g.clearContacts(contacts)
    g.integrateBall(ball,g.tickSeconds,bounce,contacts)
    steps.push({ball:{...ball},contacts:{...contacts}})
  }
  return steps
}

test('024 — rim, board, net, floor and corner contacts preserve positions, velocities and order',()=>{
  for (const [surface,probe] of Object.entries(probes)) {
    const path=compare(both,g=>flight(g,probe,1),surface)
    assert.ok(path.some(step=>step.contacts[surface]>0),surface)
    assert.ok(path.every(({ball})=>Math.abs(ball.z)<8.4&&Math.abs(ball.x)<13.9))
  }
  const deep=compare(both,g=>flight(g,probes.floor,g.courts.find(court=>court.id==='deepend').mods.bounce))
  const neutral=flight(both[1],probes.floor,1)
  assert.ok(deep[1].ball.vy>neutral[1].ball.vy)
})

test('024 — a loose ball rebounds off the corner without an out-of-bounds turnover',()=>{
  const result=compare(both,g=>{
    const {ball,events,step,state}=fixture(g)
    Object.assign(ball,{mode:g.ballModes.Loose,x:13.6,y:2,z:8.1,vx:8,vy:1,vz:12,last:0})
    state.poss=0
    step(5)
    return {ball,events,poss:state.poss}
  })
  assert.ok(result.ball.vx<0&&result.ball.vz<0)
  assert.equal(result.poss,0)
  assert.ok(!result.events.some(event=>event.type==='turnover'))
})
