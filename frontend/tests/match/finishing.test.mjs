// Traces to: L2-019, L2-025, L2-026, L2-027, L2-034
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {games,seat,fixture} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games('holdBall releaseBall beginJumper advanceJumper jumpShots scoreBasket',
  'chooseDunkTier chooseShot beginDunk advanceDunkAction dunks beginLayup layups',
  'beginAlleyOop advanceAlleyOop alleyOops resolvePass')

function shot(g,distance,speed,release='ideal',lit=false){
  const {state,context,athletes,ball,events}=fixture(g,{slots:[seat(0,true)]})
  const shooter=athletes[0], player=context.men[0]
  state.poss=0
  if(lit)state.lightsTeam=0
  g.holdBall(context,shooter)
  Object.assign(shooter,{x:g.courtDimensions.hoopX-distance,z:0,vx:speed})
  g.beginJumper(context,shooter,player)
  const move=g.jumpShots[shooter.actVar]
  const times={pump:.05,tap:move.liftoff+.001,early:move.ideal-.11,ideal:move.ideal,auto:move.auto+.02}
  shooter.actT=times[release]/player.pace
  // The release position and landing are closer than the launch spot.
  shooter.x+=.7
  Object.assign(ball,{x:shooter.x,y:2,z:0})
  context.inp[0].buttons=release==='auto'?g.inputButtons.SHOOT:0
  g.advanceJumper(context,shooter,player)
  if (release==='tap') {
    shooter.actT=move.ideal/player.pace
    g.advanceJumper(context,shooter,player)
  }
  const flight={...ball}
  if (ball.mode===g.ballModes.Shot)g.scoreBasket(context,1)
  return {move:move.id,flight,events,score:state.score,stats:state.stats[0]}
}

test('031 — fake, tap, early, ideal and automatic release preserve classification and trajectory',()=>{
  for(const [mode,grade] of [['pump',null],['tap',1],['early',2],['ideal',0],['auto',3]]) {
    const {events}=compare(both,g=>shot(g,6,0,mode),mode)
    const releases=events.filter(e=>e.type==='release')
    if (grade===null) {
      assert.equal(releases.length,0)
      assert.equal(events.at(-1).type,'pump')
    }else{
      assert.equal(releases.length,1)
      assert.equal(releases[0].k,grade)
    }
  }
})

test('031 — fadeaway, floater, hook and Moonshot depend on approach and special state',()=>{
  for(const [d,speed,id] of [[5,-2,'fade'],[3,4,'floater'],[3,0,'hook'],[8,0,'sky']]) {
    assert.equal(compare(both,g=>shot(g,d,speed,'ideal',id==='sky')).move,id)
  }
})

test('031 — identical makes use the launch spot at 6.20 metres and just beyond',()=>{
  for(const [distance,points] of [[6.2,1],[6.20001,2]]) {
    const made=compare(both,g=>shot(g,distance,0))
    assert.equal(made.flight.worth,points)
    assert.equal(made.stats.pts,points)
    assert.deepEqual(made.score,[points,0])
  }
})

function drive(g,rating,x,z,speed) {
  const athletes=g.roster.slice(0,6)
  athletes[0]={...athletes[0],stats:{...athletes[0].stats,dunk:rating},perk:'cold_blooded'}
  const f=fixture(g,{slots:[seat(0,true)],athletes})
  const {context,state,events}=f
  const runner=f.athletes[0],player=context.men[0]
  state.poss=0
  Object.assign(runner,{x,z,vx:speed,yaw:Math.PI/2,turbo:1})
  g.holdBall(context,runner)
  Object.assign(context.inp[0],{buttons:g.inputButtons.SHOOT|g.inputButtons.TURBO,mz:1})
  const tier=g.chooseDunkTier(context,runner,player)
  const action=g.chooseShot(context,runner,player)
  let timeline
  if(tier>0){
    g.beginDunk(context,runner,player)
    for(let i=0;i<80;i++){
      runner.actT+=context.dt
      g.advanceDunkAction(context,runner,player)
      if(events.some(event=>event.type==='dunk'))break
    }
    timeline=g.dunks[runner.actVar]
  }else if(action===g.athleteActions.Layup){
    g.beginLayup(context,runner,player)
    timeline=g.layups[runner.actVar]
  }
  return {tier,action,timeline,events,runner}
}

test('032 — effective dunking 53 vs 54, baseline reverse, board obstruction and held side input',()=>{
  const {athleteActions:actions}=both[1]
  const run=(...args)=>compare(both,g=>drive(g,...args))
  assert.equal(run(53,9.9,0,7).action,actions.Layup)
  assert.equal(run(54,9.9,0,7).action,actions.Dunk)
  assert.equal(run(53,11.2,.6,-5).timeline.id,'reverse')
  assert.equal(run(95,12,0,-5).tier,0)
  const slam=run(94,9.5,.2,7)
  assert.ok(slam.timeline.contact>slam.timeline.liftoff)
  assert.equal(slam.events.filter(event=>event.type==='dunk').length,1)
  assert.equal(slam.events.filter(event=>event.type==='dunkStart').length,1)
})

test('032 — alley-oop catch before and at the window, then a single finish',()=>{
  const result=compare(both,g=>{
    const {context,state,athletes,ball,events}=fixture(g)
    const receiver=athletes[1], player=context.men[1]
    state.poss=0
    Object.assign(receiver,{x:9.8,z:0,vx:4})
    g.releaseBall(context,g.ballModes.Pass,0)
    g.beginAlleyOop(context,receiver,player)
    const timeline=g.alleyOops[receiver.actVar]
    Object.assign(ball,{to:1,hoop:1,dur:1,t:.7,x:receiver.x,y:receiver.y+player.reach,z:receiver.z})
    receiver.actT=timeline.catchAt-.001
    g.resolvePass(context)
    const before=ball.owner
    receiver.actT=timeline.catchAt
    g.resolvePass(context)
    const after=ball.owner
    for(let i=0;i<65;i++){
      receiver.actT+=context.dt
      g.advanceAlleyOop(context,receiver,player)
    }
    return {timeline,before,after,events,ball}
  })
  assert.equal(result.before,-1)
  assert.equal(result.after,1)
  assert.deepEqual(result.events.map(event=>event.type),['catch','oop'])
})
