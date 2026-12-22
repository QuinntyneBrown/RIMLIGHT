// Traces to: L2-018, L2-019, L2-020, L2-021, L2-027, L2-029, L2-032, L2-034, L2-036
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,fixture,seat} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games('releaseBall holdBall catchBall advancePhase beginInbound scoreBasket',
  'nextPossession canDive beginDive advanceDive diveWindow')

function setup(g,rules) {
  const game=fixture(g,{slots:[seat(),seat(3)]},rules)
  game.state.poss=0
  g.holdBall(game.context,game.athletes[0])
  game.state.charge[0]=.2
  return game
}

test('027 — same-side catch, interception and offensive or defensive boards',()=>{
  for(const [receiver,shot,clock,expected] of [[2,false,4,4],[3,false,4,20],[1,true,4,12],[1,true,16,16],[4,true,4,20]]) {
    const {state,events}=compare(both,g=>{
      const {state,context,athletes,ball,events}=setup(g)
      state.shotClock=clock
      g.releaseBall(context,shot?g.ballModes.Shot:g.ballModes.Pass,0)
      ball.worth=shot?1:0
      ball.to=2
      g.catchBall(context,athletes[receiver])
      return {state,events}
    })
    const changed=receiver>=3
    assert.equal(state.ball.owner,receiver)
    assert.equal(state.shotClock,expected)
    assert.equal(state.poss,Number(changed))
    assert.equal(state.stats[receiver].reb,Number(shot))
    assert.equal(state.stats[receiver].stl,Number(changed&&!shot))
    assert.equal(state.stats[0].tov,Number(changed&&!shot))
    assert.equal(state.charge[0],changed?0:.2)
    assert.equal(events.some(e=>e.type==='chargeBank'),changed&&!shot)
    if(shot&&changed)assert.deepEqual(state.volt,[0,0])
    if(!shot&&!changed)assert.equal(state.ball.feed,0)
  }
})

test('027 — a loose-ball dive can recover the ball inside the grab window',()=>{
  const result=compare(both,g=>{
    const {state,context,athletes,ball,events}=setup(g)
    const player=athletes[2]
    g.releaseBall(context,g.ballModes.Loose,0)
    Object.assign(ball,{x:player.x+1.5,y:.13,z:player.z,vx:0,vy:0,vz:0})
    assert.equal(g.canDive(player,ball),true)
    g.beginDive(context,player)
    player.x=player.tx
    player.z=player.tz
    player.actT=g.diveWindow.grabAt
    g.advanceDive(context,player)
    return {state,events}
  })
  assert.equal(result.state.ball.owner,2)
  assert.deepEqual(result.events.map(e=>e.type),['dive','pickup'])
})

test('028 — unanimous intro skip and seven-second forced inbound',()=>{
  const phases=compare(both,g=>{
    const {state,context,ball}=setup(g)
    state.phase=g.matchPhases.Intro
    state.slots[0].ready=1
    g.advancePhase(context)
    const partial=state.phase
    state.slots[1].ready=1
    g.advancePhase(context)
    const unanimous=state.phase
    g.beginInbound(context,1)
    state.phaseT=7.1
    g.advancePhase(context)
    return [partial,unanimous,state.phase,ball.mode,state.shotClock]
  })
  const {matchPhases,ballModes}=both[1]
  assert.deepEqual(phases,[matchPhases.Intro,matchPhases.TipOff,matchPhases.Live,ballModes.Loose,20])
})

test('028 — possession expiry distinguishes a shot, a pass and clock off',()=>{
  for (const type of ['Shot','Pass','off']) {
    const {state,events}=compare(both,g=>{
      const {state,context,events}=setup(g,{shotClock:type==='off'?0:20})
      state.shotClock=type==='off'?0:1/120
      if(type!=='off')g.releaseBall(context,g.ballModes[type],0)
      g.advancePhase(context)
      return {state,events}
    })
    assert.equal(state.poss,Number(type==='Pass'))
    assert.equal(events.some(e=>e.type==='shotClock'),type==='Pass')
    assert.equal(state.phase,type==='Pass'?both[1].matchPhases.Inbound:both[1].matchPhases.Live)
  }
})

test('028 — win by two, hard cap, practice and winner’s ball',()=>{
  for(const [score,opp,won,practice] of [[20,20,false,false],[21,20,true,false],[29,29,true,false],[29,29,false,true]]) {
    for(const makeItTakeIt of [false,true]) {
      const result=compare(both,g=>{
        const {state,context,ball,events}=setup(g,{practice,makeItTakeIt})
        state.score[0]=score
        state.score[1]=opp
        g.releaseBall(context,g.ballModes.Shot,0)
        ball.worth=1
        g.scoreBasket(context,1)
        return {state,events,next:g.nextPossession(context)}
      })
      assert.deepEqual(result.state.score,[score+1,opp])
      assert.equal(result.state.winner,won?0:-1)
      assert.equal(result.events.filter(e=>e.type==='win').length,Number(won))
      if(!won)assert.equal(result.next,makeItTakeIt||practice?0:1)
    }
  }
})
