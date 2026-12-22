// Traces to: L2-005, L2-007, L2-024, L2-026, L2-027, L2-028, L2-029, L2-030, L2-031, L2-050, L2-052
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {athleteScene,animations,keyJoints,runSequence} from '../support/animation.mjs'
import {compare} from '../support/modules.mjs'

const both=await animations('beginAction clearAction passes catchWindow stealWindow blocks shoveWindow knockedDown',
  'tricks emotes advanceTrick palmBallOffset solveTwoBone twoBoneSolution')

function transfer(g,action,hand){
  const scene=athleteScene(g)
  const {player,context,ball,pose,frame}=scene
  const [move,contact]={
    Pass:[g.passes[0],g.passes[0].release],
    Catch:[g.catchWindow,.05],
    Steal:[g.stealWindow,g.stealWindow.active[0]],
    Block:[g.blocks[1],g.blocks[1].apex],
    Shove:[g.shoveWindow,g.shoveWindow.active[0]],
    Knocked:[g.knockedDown,g.knockedDown.downAt],
  }[action]
  if(!['Pass','Catch'].includes(action))g.releaseBall(context,g.ballModes.Loose,0)
  if(action==='Pass')ball.to=1
  player.hand=hand
  g.beginAction(player,g.athleteActions[action],+(action==='Block'),move.dur,hand)
  const frames=[],beats=[]
  let previous=0
  for(const time of [0,contact,move.dur-.001]){
    while(previous<time-.017){
      player.actT=previous+=1/60
      beats.push(...frame())
    }
    if(action==='Pass'&&time===contact)g.releaseBall(context,g.ballModes.Pass,0)
    player.actT=time
    beats.push(...frame(time-previous))
    previous=time
    frames.push(pose(keyJoints))
  }
  return {frames,beats}
}

test('067 — contact, recovery, missed reach and mirrored transfers preserve clip and hands',()=>{
  for(const action of ['Pass','Catch','Steal','Block','Shove','Knocked'])for(const hand of [-1,1]){
    const {frames,beats}=compare(both,g=>transfer(g,action,hand),action)
    assert.ok(frames[0].clip)
    assert.notDeepEqual(frames[0].joints.handL,frames[1].joints.handL)
    if(action==='Knocked')assert.equal(beats.filter(e=>e.type==='down').length,1)
  }
})

test('067, 069 — an interrupted block or emote returns to running',()=>{
  for(const action of ['Block','Emote']){
    const [start,finish]=compare(both,g=>{
      const scene=athleteScene(g)
      const {player,context,frame,pose}=scene
      g.releaseBall(context,g.ballModes.Loose,0)
      g.beginAction(player,g.athleteActions[action],0,action==='Block'?g.blocks[0].dur:g.emotes[0].dur,1)
      player.actT=.15
      frame()
      const start=pose()
      g.clearAction(player)
      const {frames}=runSequence(scene,[[80,6,0,true]])
      return [start,frames.at(-1)]
    })
    assert.ok(start.clip)
    assert.notEqual(start.clip,finish.clip)
    assert.ok(['gait','tape'].includes(finish.gait))
  }
})

test('069 — both crossovers and a signature from each crew track the active side',()=>{
  const seen=new Set()
  const cases=[['cannonball','cross'],['cannonball','double']]
  for(const def of both[1].roster){
    if(seen.has(def.crew))continue
    cases.push([def.id,def.sigTrick])
    seen.add(def.crew)
  }
  assert.equal(seen.size,10)
  for(const [id,trick] of cases){
    const result=compare(both,g=>{
      const scene=athleteScene(g,g.roster.find(d=>d.id===id))
      const {player,context,frame,pose}=scene
      const def=g.tricks.find(move=>move.id===trick)
      g.beginAction(player,g.athleteActions.Trick,g.tricks.indexOf(def),def.dur,1)
      Object.assign(player,{sx:player.x,sz:player.z,tx:player.x+def.fwd,tz:player.z-def.lat})
      frame()
      const frames=[pose(keyJoints)],changes=[]
      for(let i=1;i*g.tickSeconds<def.dur;i++){
        player.actT=i*g.tickSeconds
        const hand=player.hand
        g.advanceTrick(context,player,context.men[0])
        frame(g.tickSeconds)
        if(player.hand!==hand)changes.push(player.actT)
        if(i%5===0||player.hand!==hand)frames.push(pose(keyJoints))
      }
      return {frames,changes,swaps:def.swap,swapAt:def.swapAt}
    },id+' '+trick)
    assert.ok(result.frames[0].clip)
    if(result.swaps)assert.ok(Math.abs(result.changes[0]-result.swapAt)<1/60)
  }
})

test('069 — staged sequences, hand swaps and previews are owned by each identity',()=>{
  const result=compare(both,g=>['cannonball','lanes','cannonball'].map(id=>{
    const scene=athleteScene(g,g.roster.find(d=>d.id===id))
    const {anim,rig,pose,frame}=scene
    assert.equal(anim.show.plans.size,0)
    const frames=[]
    for(const clip of ['picked','idle_ready','dribble_show','win','picked']){
      for(let i=0;i<50;i++){
        anim.showcase(clip,.05)
        rig.root.updateMatrixWorld(true)
        if(i%10===0)frames.push({clip:anim.show.clip,hand:anim.show.hand,ball:anim.showsBall,...pose(keyJoints)})
      }
    }
    assert.equal(anim.show.plans.size,4)
    frame()
    assert.equal(anim.show.active,false)
    return frames
  }))
  assert.deepEqual(result[0],result[2])
  assert.notDeepEqual(result[0],result[1])
})

test('070 — hand, palm, elbow, ankle and finite two-bone solutions at the reach limits',()=>{
  for(const id of ['turnstile','antenna'])for(const hand of ['L','R']){
    const result=compare(both,g=>{
      const def={...g.roster.find(d=>d.id===id),hand}
      const {anim,rig,player,frame,pose}=athleteScene(g,def)
      const side=+(hand==='R')
      player.hand=side?1:-1
      for(let i=0;i<15;i++)frame()
      const {solver}=anim
      const frames=[]
      for(const distance of [1e-9,0,12]){
        const {upperArm,foreArm}=rig.dims
        g.solveTwoBone(0,0,0,distance,distance,distance,upperArm,foreArm,0,0,0,.955)
        const solution={...g.twoBoneSolution}
        assert.ok(Object.values(solution).every(Number.isFinite))
        solver.reach(side,distance,distance,distance,1)
        solver.armSolve(side,anim.fin)
        solver.apply()
        rig.root.updateMatrixWorld(true)
        const palm=g.palmBallOffset(rig.dims,player.hand)
        rig.bones['hand'+hand].localToWorld(palm)
        frames.push({pose:pose(keyJoints),solution,offset:palm.toArray(),gap:palm.distanceTo(anim.ballPos)})
      }
      return frames
    },id+' '+hand)
    assert.ok(result.every(f=>Number.isFinite(f.gap)))
    assert.notDeepEqual(result[0].solution,result[2].solution)
  }
})
