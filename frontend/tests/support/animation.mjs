import assert from 'node:assert/strict'
import { games,fixture } from './match.mjs'
import { withMotion } from './modules.mjs'

export async function animations(...extra) {
  await withMotion('getMotion')
  return games('createAthleteRig createAthleteAnimator LiveScene holdBall releaseBall createCustomAthlete',...extra)
}

export function athleteScene(g,def=g.roster[0]) {
  const fixtureState=fixture(g,{athletes:[def,...g.roster.filter(other=>other.id!==def.id).slice(0,5)]})
  const {cfg,athletes,context,state}=fixtureState
  const rig=g.createAthleteRig(def.body)
  const anim=g.createAthleteAnimator(rig,def)
  const live=new g.LiveScene({aspect:16/9},null,cfg,{}, {})
  const {ctx,beats}=live
  const player=athletes[0]
  let displayed=player
  g.holdBall(context,player)
  state.poss=0
  function frame(dt=1/60,view=state){
    const athlete=displayed=view.athletes[0]
    ctx.time+=dt
    live.around(view,0,dt)
    anim.update(athlete,ctx)
    rig.root.updateMatrixWorld(true)
    beats.clear()
    if(dt>0)beats.note(athlete,anim.contacts,live.v.setFromMatrixPosition(rig.bones.hips.matrixWorld),view.time)
    return beats.list.map(beat=>({...beat}))
  }
  function reset(){
    anim.reset()
    beats.reset()
    ctx.time=0
  }
  function pose(names=rig.list.map(bone=>bone.name)){
    const joints={}
    for(const name of names){
      const elements=rig.bones[name].matrixWorld.toArray()
      assert.ok(elements.every(Number.isFinite),'Non-finite transform for '+name)
      joints[name]=elements
    }
    const ball=anim.ballPos.toArray()
    assert.ok(ball.every(Number.isFinite))
    return {joints,ball,rotation:anim.ballQuat.toArray(),phase:anim.feet.phase,gait:anim.feet.mode,
      reel:anim.tape.on?anim.tape.reel.id:null,clip:anim.last.move?.clip.name??null,
      mirror:anim.last.mir,turned:anim.turned,hand:displayed.hand,grip:anim.ball.palm,
      feet:anim.contacts.at.map(({x,z,down,lift,yaw})=>({x,z,down,lift,yaw})),
      elapsed:anim.last.clipT,gesture:anim.life.move?.clip.name??null}
  }
  return {...fixtureState,player,rig,anim,live,frame,pose,reset}
}

export const keyJoints=['hips','head','handL','handR','foreL','foreR','footL','footR']

export function runSequence(scene,segments){
  const {state,player,frame,pose}=scene
  const dt=1/60,events=[],frames=[]
  for(const [count,vx,vz,sprinting=false,stance=false] of segments){
    for(let tick=0;tick<count;tick++){
      Object.assign(player,{vx,vz,sprinting,stance})
      player.x+=vx*dt
      player.z+=vz*dt
      if(vx||vz){
        if(!stance)player.yaw=Math.atan2(vx,vz)
        player.dribble=(player.dribble+dt*2)%1
      }
      state.time+=dt
      for(const beat of frame(dt))events.push({time:state.time,...beat})
      if(!tick || (tick+1)%12===0 || tick===count-1)frames.push(pose(keyJoints))
    }
  }
  return {frames,events}
}
