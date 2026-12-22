// Traces to: L2-012, L2-024, L2-027, L2-028, L2-029, L2-030, L2-031, L2-032
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {games,fixture,seat} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games('holdBall releaseBall catchBall followPossession switchOnPress bufferButtons',
  'commandAim previewReceiver dispatchOffense consumeBuffer releasePass passes interceptPass',
  'selectTrick chainMultiplier tricks rewardTrick')

function play(g,slots=[seat()],seed=876) {
  const f=fixture(g,{slots,seed},{houseRule:false})
  const {context,state,athletes}=f
  state.poss=0
  const actor=athletes[0]
  Object.assign(actor,{x:0,z:0})
  Object.assign(athletes[1],{x:9.2,z:0,vx:5})
  Object.assign(athletes[2],{x:0,z:4})
  g.holdBall(context,actor)
  actor.sinceCatch=4
  return {...f,actor,player:context.men[0]}
}

test('030 — a pass carries control and held Shoot once for a lone unlocked seat',()=>{
  for(const slots of [[seat()],[seat(0,true)],[seat(),seat(1)]]) {
    const result=compare(both,g=>{
      const {context,state,athletes,ball,events}=play(g,slots)
      const ids=()=>state.slots.map(s=>s.athlete)
      const before=ids()
      g.releaseBall(context,g.ballModes.Pass,0)
      ball.to=2
      state.slots[0].buttons=g.inputButtons.SHOOT
      g.followPossession(context)
      const incoming=ids()
      g.catchBall(context,athletes[2])
      g.followPossession(context)
      context.inp[2].buttons=g.inputButtons.SHOOT
      g.bufferButtons(context,athletes[2])
      const first=context.down[2]
      g.bufferButtons(context,athletes[2])
      const repeated=context.down[2]
      return {before,incoming,after:ids(),events,first,repeated}
    })
    const follow=slots.length===1&&!slots[0].lock
    assert.deepEqual(result.before,slots.map(s=>s.athlete))
    assert.deepEqual(result.after,follow?[2]:result.before)
    assert.deepEqual(result.after,result.incoming)
    assert.equal(result.events.filter(e=>e.type==='switch').length,Number(follow))
    if(follow)assert.equal(result.first,0)
    assert.equal(result.repeated,0)
  }
})

test('030 — a defensive switch refuses another human and consumes only the unassigned edge',()=>{
  const result=compare(both,g=>{
    const {state,context,athletes,events}=play(g,[seat(0),seat(1)])
    g.holdBall(context,athletes[3])
    state.poss=1
    const slot=state.slots[0]
    slot.buttons=g.inputButtons.MATE1
    g.switchOnPress(context,0)
    const denied=slot.athlete
    slot.buttons=g.inputButtons.PASS
    g.switchOnPress(context,0)
    slot.prev=slot.buttons
    g.switchOnPress(context,0)
    return {denied,ids:state.slots.map(s=>s.athlete),events}
  })
  assert.equal(result.denied,0)
  assert.deepEqual(result.ids,[2,1])
  assert.equal(result.events.length,1)
})

test('033 — pass aim, teammate shortcuts, Turbo and a lob select the original recipient and launch',()=>{
  for(const [action,pointing,to] of [['PASS',true,2],['PASS',false,1],['MATE1',true,1],['MATE2',false,2],['LOB',true,1]]) {
    const actual=compare(both,g=>{
      const {state,context,actor,player,ball,events,cfg}=play(g)
      const command={mx:1,mz:0,ax:0,az:Number(pointing),buttons:g.inputButtons[action]|g.inputButtons.TURBO}
      const preview=g.previewReceiver(state,cfg,0,command)
      context.ev=events
      const aim=g.commandAim(command)
      Object.assign(actor,{buf:g.inputButtons[action],bufX:aim.x,bufZ:aim.z})
      Object.assign(context.inp[0],command)
      g.dispatchOffense(context,actor,player)
      const move=g.passes[actor.actVar]
      g.releasePass(context,actor,player)
      g.followPossession(context)
      return {preview,move,ball,events,seat:state.slots[0].athlete}
    })
    assert.equal(actual.preview,pointing?2:1)
    assert.equal(actual.ball.to,to)
    assert.equal(actual.ball.mode,both[1].ballModes.Pass)
    assert.equal(actual.ball.hoop,Number(action==='LOB'))
    assert.equal(actual.seat,to)
    assert.ok(actual.events.some(e=>e.type===(action==='LOB'?'lob':'pass')))
  }
})

test('033 — off-ball calls and a clean interception transfer possession and credit once',()=>{
  const result=compare(both,g=>{
    const {context,state,athletes,ball,events}=play(g,[seat(0,true)],7)
    athletes[1].buf=g.inputButtons.LOB
    g.consumeBuffer(context,athletes[1],context.men[1])
    const call=athletes[1].call
    g.releaseBall(context,g.ballModes.Pass,0)
    Object.assign(ball,{to:2,x:athletes[3].x,z:athletes[3].z,t:.35,y:1.4})
    g.interceptPass(context)
    return {call,state,events}
  })
  assert.ok(result.call<0)
  assert.deepEqual(result.events.map(e=>e.type),['callBall','turnover','intercept'])
  assert.equal(result.state.ball.owner,3)
  assert.equal(result.state.stats[0].tov,1)
  assert.equal(result.state.stats[3].stl,1)
})

test('034 — stick direction, powered moves, defender position and signature selection',()=>{
  const chosen=compare(both,g=>{
    const {context,actor,player,athletes}=play(g)
    for(const opponent of athletes.slice(3))opponent.z=6
    function choose(mx,mz,turbo=false){
      const id=g.selectTrick(context,actor,player,turbo,mx,mz)
      actor.lastTrick=id
      return g.tricks[id].id
    }
    const moves=[choose(0,0),choose(1,0),choose(0,-1),choose(-1,0),choose(0,-1,true),
      choose(0,-1,true),choose(1,0,true)]
    Object.assign(athletes[3],{x:.6,z:0})
    moves.push(choose(1,0,true))
    actor.chain=2
    moves.push(choose(0,0,true))
    return moves
  })
  assert.deepEqual(chosen,['hesi','inout','cross','stepback','spin','double','orbit','keyhole','shoulders'])
})

test('034 — linked trick cap, repeated payout and nearest defender modifier',()=>{
  const result=compare(both,g=>{
    const reward=defended=>{
      const {context,actor,player,athletes,state}=play(g)
      for(const defender of athletes.slice(3))defender.z=6
      if(defended)Object.assign(athletes[3],{x:.8,z:0})
      g.rewardTrick(context,actor,player,0,g.tricks[0])
      return state.charge[0]
    }
    const {context,player}=play(g)
    return {
      chain:Array.from({length:8},(_,i)=>g.chainMultiplier(context,player,i+1,false)),
      repeat:g.chainMultiplier(context,player,2,true), nearby:reward(true), alone:reward(false),
    }
  })
  assert.deepEqual(result.chain,[1,1.25,1.5,1.75,2,2.25,2.5,2.5])
  assert.equal(result.repeat,.5)
  assert.ok(result.nearby>0)
  assert.ok(Math.abs(result.alone/result.nearby-.3)<1e-12)
})
