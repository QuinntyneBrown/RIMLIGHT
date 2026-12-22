// Traces to: L2-018, L2-019, L2-021, L2-022, L2-028, L2-048, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,config,seat} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'

const both=await games()

function simulate(api) {
  const cfg=config(api)
  const state=api.createMatchState(cfg)
  const events=[], checkpoints=[]
  while(state.winner<0&&state.tick<80000) {
    api.advanceTick(state,cfg,[],events)
    if(state.tick%120===0)checkpoints.push(api.encodeSnapshot(state))
  }
  assert.equal(state.phase,api.matchPhases.GameOver)
  return {events,checkpoints,state}
}

test('038 — regulation replay has identical events, snapshots and final box score twice',t=>{
  const [original,current]=both
  const reference=simulate(original)
  assert.deepEqual(simulate(current),reference)
  assert.deepEqual(simulate(current),reference)
  const {tick,score,winner}=reference.state
  assert.ok(score[winner]>=21)
  assert.equal(reference.events.filter(e=>e.type==='win').length,1)
  t.diagnostic('Underline seed 876, '+tick+' ticks, '+reference.events.length+' ordered events, score '+score.join('–'))
})

test('038 — seeded replays stay identical across irregular displays, stalled frames and a pause during a shot',()=>{
  const result=compare(both,api=>{
    const session=api.createLocalSession(config(api,{}, {target:7}),[])
    const frames=[1/120,1/40,1/30,1/144,1/60,0,1.5]
    const before=session.view
    const events=[],checkpoints=[]
    let paused=false
    for(let frame=0;frame<15000&&before.winner<0;frame++) {
      const previous=before.tick
      events.push(...session.advance(frames[frame%frames.length],()=>api.neutralCommand))
      assert.ok(before.tick-previous<=5)
      if(frame%100===0)checkpoints.push(api.encodeSnapshot(before))
      if(!paused && before.ball.mode===api.ballModes.Shot) {
        assert.equal(session.setPaused(true),true)
        const frozen=structuredClone(before)
        assert.deepEqual(session.advance(4,()=>assert.fail('input while paused')),[])
        assert.deepEqual(before,frozen)
        session.setPaused(false)
        paused=true
      }
    }
    assert.ok(paused)
    assert.equal(session.view,before)
    assert.equal(before.phase,api.matchPhases.GameOver)
    session.dispose()
    return {events,checkpoints,score:before.score,winner:before.winner}
  })
  assert.ok(result.score[result.winner]>=7)
})

test('038 — five input samples cap a stall and edits to the display copy cannot reach simulation',()=>{
  for (const api of both) {
    const create=()=>api.createLocalSession(config(api,{slots:[seat()]}),[0])
    const session=create(), untouched=create()
    const read=(slot,ms)=>{
      assert.equal(slot,0)
      assert.ok(ms>=0)
      return api.neutralCommand
    }
    const calls=[]
    session.advance(5,(slot,ms)=>{calls.push(ms);return read(slot,ms)})
    untouched.advance(5,read)
    assert.deepEqual(calls,[4000,3000,2000,1000,0])
    session.view.athletes[2].x=1234
    session.view.score[1]=20
    session.view.ball.z=-555
    session.advance(api.tickSeconds/2,read)
    untouched.advance(api.tickSeconds/2,read)
    assert.deepEqual(session.view,untouched.view)
    session.dispose()
    untouched.dispose()
  }
})
