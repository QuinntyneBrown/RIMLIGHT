// Traces to: L2-031, L2-032, L2-033, L2-034
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compare} from '../support/modules.mjs'
import {games,fixture,seat} from '../support/match.mjs'

const both=await games('holdBall releaseBall addEnergy addCharge bankCharge clearCharge',
  'processSpecialInput specialKinds scoringBonus scoreBasket cycleSpecial',
  'advancePower advanceLights rewardStop hasPower')

function attack(api) {
  const f=fixture(api,{slots:[seat(0,true)]},{houseRule:false})
  f.state.poss=0
  api.holdBall(f.context,f.athletes[0])
  return f
}

test('025 — catch-up scaling saturates at eight points and a full tube emits just one event',()=>{
  const values=[0,8,9].map(deficit=>compare(both,g=>{
    const {state,context,events}=attack(g)
    state.score[1]=deficit
    g.addEnergy(context,0,.1)
    const first=state.volt[0]
    g.addEnergy(context,0,1)
    g.addEnergy(context,0,.3)
    return {first,volt:state.volt[0],events}
  }))
  for(const result of values) {
    assert.equal(result.volt,1)
    assert.equal(result.events.filter(event=>event.type==='voltFull').length,1)
  }
  assert.equal(values[0].first,.1)
  assert.equal(values[1].first,.26)
  assert.equal(values[1].first,values[2].first)
})

test('025 — scoring banks charge, a turnover offers 40% and a clean defensive board offers none',()=>{
  for(const action of ['score','turnover','board']) {
    const result=compare(both,g=>{
      const {state,context,events,ball}=attack(g)
      g.addCharge(context,0,1)
      const earned=state.charge[0]
      if(action==='score') {
        g.releaseBall(context,g.ballModes.Shot,0)
        ball.worth=1
        g.scoreBasket(context,1)
      } else g.clearCharge(context,0,action==='turnover')
      return {earned,charge:state.charge,volt:state.volt,events}
    })
    assert.equal(result.earned,.3)
    assert.equal(result.charge[0],0)
    assert.equal(result.volt[0],action==='score'?.3:0)
    assert.equal(result.volt[1],action==='turnover'?.12:0)
  }
})

function activate(g,kind,meter=1) {
  const f=attack(g)
  f.state.pick[0]=kind
  f.state.volt[0]=meter
  f.context.inp[0].buttons=g.inputButtons.LIGHTS
  g.processSpecialInput(f.context,f.athletes[0],f.context.men[0])
  return f
}

test('026 — cycle all five selections and refuse partial tubes, with exact timers and effects',()=>{
  assert.deepEqual(compare(both,g=>{
    const {state,context}=attack(g)
    return Array.from({length:5},()=>{g.cycleSpecial(context,0);return state.pick[0]})
  }),[1,2,3,4,0])
  for(const kind of [0,1,2,3,4])for(const meter of [.5,1]) {
    const {state,events,bonuses}=compare(both,g=>{
      const {state,context,events}=activate(g,kind,meter)
      return {state,events,bonuses:[g.scoringBonus(context,0,false),g.scoringBonus(context,0,true)]}
    })
    if(meter<1){
      assert.equal(state.lightsTeam,-1)
      assert.equal(state.powTeam,-1)
      assert.equal(events.length,0)
    }else if(kind===4) {
      assert.equal(state.volt[0],.58)
      assert.ok(state.athletes.slice(3).every(a=>a.turbo===0&&a.big===1))
    }else{
      assert.equal(kind===0?state.lightsT:state.powT,kind===0?12:15)
      assert.equal(kind===0?state.lightsTeam:state.powTeam,0)
      assert.deepEqual(bonuses,[[2,2],[1,1],[0,2],[0,0]][kind])
    }
  }
})

test('026 — a protected release delays expiry and a qualifying stop pays once',()=>{
  for(const kind of [0,1,2,3]){
    const result=compare(both,g=>{
      const {context,state,events}=activate(g,kind)
      const update=kind===0?g.advanceLights:g.advancePower
      context.dt=16
      update(context,true)
      const protectedTeam=kind===0?state.lightsTeam:state.powTeam
      update(context,false)
      const after=kind===0?state.lightsTeam:state.powTeam
      const stopped=activate(g,kind)
      g.rewardStop(stopped.context,3,true)
      const bonus=stopped.state.volt[1]
      g.rewardStop(stopped.context,3,true)
      return {protectedTeam,after,events,bonus,final:stopped.state.volt[1],effects:stopped.events}
    })
    assert.equal(result.protectedTeam,0)
    assert.equal(result.after,-1)
    assert.equal(result.bonus,.25)
    assert.equal(result.final,result.bonus)
    assert.equal(result.effects.filter(event=>['lightsOn','specialEnd'].includes(event.type)).length,1)
  }
})
