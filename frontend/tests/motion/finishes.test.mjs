// Traces to: L2-024, L2-025, L2-026, L2-027, L2-033, L2-050, L2-052
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {animations,athleteScene,keyJoints} from '../support/animation.mjs'
import {compare,snapshot} from '../support/modules.mjs'

const both=await animations('jumpShots layups dunks alleyOops beginJumper advanceJumper beginLayup',
  'advanceLayupAction beginDunk advanceDunkAction beginAlleyOop advanceAlleyOop resolvePass')

function record(g,kind,side){
  const def={...g.roster[0],stats:{...g.roster[0].stats,dunk:94},hand:side===1?'R':'L',perk:'cold_blooded'}
  const scene=athleteScene(g,def)
  const {context,player,ball,events,state}=scene
  const dt=context.dt,man=context.men[0],input=context.inp[0]
  const plan={
    jumper:[g.courtDimensions.hoopX-6,0,0,g.beginJumper,g.advanceJumper,g.jumpShots],
    hook:[g.courtDimensions.hoopX-3,0,0,g.beginJumper,g.advanceJumper,g.jumpShots],
    reverse:[11.2,.6,-5,g.beginLayup,g.advanceLayupAction,g.layups],
    quick:[9.5,.2,7,g.beginDunk,g.advanceDunkAction,g.dunks],
    held:[9.5,.2,7,g.beginDunk,g.advanceDunkAction,g.dunks],
    lob:[9.8,0,4,g.beginAlleyOop,g.advanceAlleyOop,g.alleyOops],
  }
  const [x,z,vx,begin,advance,table]=plan[kind]
  Object.assign(player,{x,z:z*side,vx,yaw:Math.PI/2,turbo:1,hand:side})
  Object.assign(input,{buttons:g.inputButtons.SHOOT|g.inputButtons.TURBO,mz:side})
  if(kind==='lob')g.releaseBall(context,g.ballModes.Pass,1)
  begin(context,player,man)
  let move=table[player.actVar]
  const duration=move.dur
  const frames=[],boundaries=[]
  const save=()=>frames.push(structuredClone(state))
  save()
  for(let tick=1;tick<=Math.ceil((duration+1)*60);tick++){
    const owner=ball.owner
    const time=player.actT=tick*dt
    state.time=time
    if(kind==='quick'||time>=move.ideal/man.pace)input.buttons=0
    if(kind==='lob'&&time<=move.catchAt+dt && owner===-1){
      Object.assign(ball,{to:0,hoop:1,dur:1,t:.7,x:player.x,y:player.y+man.reach,z:player.z})
      g.resolvePass(context)
    }
    advance(context,player,man)
    if(player.act!==g.athleteActions.None)move=table[player.actVar]
    save()
    if(ball.owner!==owner)boundaries.push({tick,time,owner:ball.owner})
    if(player.act===g.athleteActions.None)break
  }
  const release=move.contact??move.release??move.ideal/man.pace
  const lift=(move.liftoff??0)/(move.ideal?man.pace:1)
  const transition=boundaries.at(-1)
  assert.ok(transition,kind+' did not release')
  assert.ok(Math.abs(transition.time-release)<dt+.00001,kind+' '+JSON.stringify({transition,release}))
  assert.equal(transition.owner,-1)
  if(kind==='lob')assert.equal(boundaries[0].owner,0)
  const samples=new Set([0,Math.ceil(lift/dt),transition.tick-1,transition.tick,frames.length-1])
  if(move.catchAt)samples.add(boundaries[0].tick)
  function play(){
    const {frame,pose}=athleteScene(g,def),result=[]
    for(const [i,view] of frames.entries()){
      frame(dt,view)
      if(samples.has(i))result.push({tick:i,ballMode:view.ball.mode,...pose(keyJoints)})
    }
    return result
  }
  const poses=play()
  assert.deepEqual(play(),poses)
  return {move:move.id,events,boundaries,poses}
}

test('068 — liftoff, mirrored release, catch, rim contact, landing and replay follow simulation ticks',()=>{
  const variants=new Map()
  for(const kind of ['jumper','hook','reverse','quick','held','lob'])for(const side of [-1,1]){
    const {move,poses,events}=compare(both,g=>record(g,kind,side),kind+' '+side)
    variants.set(kind,move)
    assert.ok(poses.length>=4)
    assert.ok(poses.some(p=>p.clip))
    if(['jumper','hook','reverse'].includes(kind))assert.equal(kind,move)
    if(['quick','held','lob'].includes(kind)){
      assert.equal(events.filter(e=>['oop','dunk'].includes(e.type)).length,1)
    }
  }
  assert.notEqual(variants.get('quick'),variants.get('held'))
})

function savedPossession(g) {
  const {state,player,step}=athleteScene(g)
  player.sinceCatch=2
  const tape=[structuredClone(state)]
  for(let tick=1;tick<=210;tick++)tape.push(structuredClone(step()))
  return tape
}

test('071 — a possession at 30 and 60 Hz, seek to zero, rewind and replay preserve snapshots and beat counts',()=>{
  for(const stride of [1,2]){
    const report=compare(both,g=>{
      const tape=savedPossession(g)
      const before=snapshot(tape)
      const {frame,pose,reset,live,anim}=athleteScene(g)
      function play(){
        const poses=[],beats=[]
        for(let tick=0;tick<tape.length;tick+=stride){
          const events=frame(stride/60,tape[tick])
          // The exported game rematches the stride on rewind. A new plant can land on
          // another tick. Compare each pass with its reference, and account for each
          // contact exactly once rather than equating two different playback passes.
          const planted=live.beats.list.filter(event=>event.type==='foot')
          assert.equal(new Set(planted.map(event=>[event.a,event.x,event.z].join('/'))).size,planted.length)
          assert.equal(planted.length,[...anim.contacts.down].filter(value=>value>=0).length)
          for(const beat of events)beats.push({tick,...beat})
          if(tick%10===0)poses.push(pose())
        }
        return {poses,beats}
      }
      const first=play()
      reset()
      assert.deepEqual(live.beats.list,[])
      assert.deepEqual(frame(0,tape[0]),[])
      reset()
      const replay=play()
      assert.deepEqual(snapshot(tape),before)
      return {first,replay}
    },60/stride+' Hz')
    assert.ok(report.first.beats.some(b=>b.type==='foot'))
    assert.ok(report.replay.beats.some(b=>b.type==='foot'))
    assert.equal(report.first.poses.length,22)
  }
})
