// Traces to: L2-024, L2-026, L2-050, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {withMotion,snapshot} from '../support/modules.mjs'

const names='roster createCustomAthlete AthleteGestureController poseSize sampleKeyframes'
function catalog(g,id,idle) {
  const def=g.roster.find(player=>player.id===id)??g.createCustomAthlete(id)
  const traits=new Map()
  const draws=[.1,.3,.57,.91,.06,.99,.64]
  const persona={def,style:{idle,flair:.85,habit:[.2,.8]},quirk:key=>{
    if(!traits.has(key))traits.set(key,draws[traits.size%draws.length])
    return traits.get(key)
  }}
  return new g.AthleteGestureController(persona)
}

function samples(g,gesture) {
  const motion=gesture.move
  const clip=motion.clip
  const pose=new Float64Array(g.poseSize)
  const frames=[]
  for(const time of [0,clip.dur*.31,clip.dur*.5,clip.dur-.017,clip.dur]){
    g.sampleKeyframes(clip,time,pose)
    assert.ok(pose.every(Number.isFinite),gesture.name+' at '+time)
    frames.push(snapshot(pose))
  }
  return {id:clip.name,duration:clip.dur,markers:[...clip.times],keys:gesture.score.keys.map(k=>k.t),
    beats:snapshot(motion.beats),steps:snapshot(motion.steps),frames}
}

test('064 — compare pose channels, timing and markers for the full authored catalog',async t=>{
  const [legacy,source]=await withMotion(names)
  const [before,after]=[legacy,source].map(g=>catalog(g,'cannonball','bounce').cast.all)
  assert.deepEqual(after.map(item=>item.name),before.map(item=>item.name))
  assert.equal(after.length,181)
  for(const [i,gesture] of after.entries())assert.deepEqual(samples(source,gesture),samples(legacy,before[i]),gesture.name)
  t.diagnostic(after.length+' gestures compared at five sample times each')
})

function choices(g,id,idle){
  const controller=catalog(g,id,idle)
  const result={}
  for(const key of ['joy','awe','grief','shame','great','throwIns','waits','habits']){
    const pool=controller.cast[key]
    const picks=[]
    for(const drawKey of [2,106,800,16,43,52,77,102,5]){
      const choice=controller.pick(pool,drawKey,drawKey%3/2,{tired:.2,ballDist:8,mateDist:3,speed:drawKey%2?3:0},
        {id:1},{teamHasBall:true,buzz:{kind:'score',by:1},phase:1})
      picks.push(choice?.name)
      controller.before=controller.done
      controller.done=choice
    }
    result[key]={pool:pool.map(({bit,w})=>[bit.name,w]),picks}
  }
  return result
}

test('064 — weighted draws for every built-in and a custom without a signature',async()=>{
  const [legacy,source]=await withMotion(names)
  const styles=['bounce','loose','heavy','stoic','cool','proud']
  for(const [i,player] of [...source.roster,{id:'created-athlete'}].entries()){
    const style=styles[i%styles.length]
    const outcome=choices(source,player.id,style)
    assert.deepEqual(outcome,choices(legacy,player.id,style),player.id)
    if(player.id==='created-athlete'){
      assert.ok(outcome.great.picks.some(Boolean))
      assert.ok(outcome.great.pool.every(([,weight])=>weight<11))
    }
  }
})

