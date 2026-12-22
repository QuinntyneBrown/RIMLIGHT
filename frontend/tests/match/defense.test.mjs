// Traces to: L2-024, L2-029, L2-031, L2-033
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {games,fixture} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games('holdBall releaseBall beginSteal advanceSteal stealWindow tryBlock tuningSwat',
  'resolveAthleteCollisions tryBump')

test('035 — misses stun the defender, clean steals and pokes get a single event during cooldown',()=>{
  for(const [seed,owner,type] of [[1,0,'stealMiss'],[7,3,'steal'],[8,-1,'steal']]) {
    const result=compare(both,g=>{
      const {state,context,athletes,ball,events}=fixture(g,{seed})
      const defender=athletes[3],player=context.men[3]
      g.holdBall(context,athletes[0])
      state.poss=0
      Object.assign(defender,{x:0,z:0})
      Object.assign(ball,{x:0,z:0,y:1})
      g.beginSteal(context,defender)
      defender.actT=g.stealWindow.active[0]
      for(let i=0;i<4;i++){
        g.advanceSteal(context,defender,player)
        defender.actT+=context.dt
      }
      return {state,events}
    })
    assert.equal(result.state.ball.owner,owner)
    assert.equal(result.events.filter(e=>e.type===type).length,1)
    assert.equal(result.state.athletes[3].stun>0,type==='stealMiss')
    assert.ok(result.state.athletes[3].cdSteal>0)
  }
})

test('035 — one rising shot block interrupts the rival special, a descending ball is protected',()=>{
  for(const vy of [4,-4]) {
    const result=compare(both,g=>{
      const {state,context,athletes,ball,events}=fixture(g,{seed:7})
      const defender=athletes[3],player=context.men[3]
      g.releaseBall(context,g.ballModes.Shot,0)
      Object.assign(state,{lightsTeam:0,lightsT:9})
      Object.assign(defender,{yaw:0,big:1,act:g.athleteActions.Block})
      Object.assign(ball,{x:defender.x,z:defender.z+g.tuningSwat.front,y:player.reach,vy,hoop:1})
      g.tryBlock(context,defender,player)
      g.tryBlock(context,defender,player)
      return {state,events}
    })
    assert.equal(result.state.stats[3].blk,Number(vy>0))
    assert.equal(result.state.lightsTeam,vy>0?-1:0)
    assert.equal(result.events.filter(e=>e.type==='lightsOn').length,Number(vy>0))
  }
})

test('035 — contact resolution with a lighter and heavier opponent follows the original impulses',()=>{
  const impulses=[0,1].map(attacker=>compare(both,g=>{
    const {state,context,athletes,events}=fixture(g)
    const defender=4
    const runner=athletes[attacker],guard=athletes[defender]
    Object.assign(runner,{x:0,z:0,vx:7})
    Object.assign(guard,{x:.54,z:0,vx:-1})
    g.holdBall(context,runner)
    state.poss=0
    g.resolveAthleteCollisions(context,g.tryBump)
    return {mass:context.men[attacker].mass-context.men[defender].mass,runner,guard,events}
  }))
  assert.ok(impulses[0].mass>0&&impulses[1].mass<0)
  assert.notEqual(impulses[0].runner.vx,impulses[1].runner.vx)
})
