// Traces to: L2-005, L2-007, L2-024, L2-028, L2-031, L2-050, L2-052
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {athleteScene,animations,runSequence,keyJoints} from '../support/animation.mjs'
import {compare} from '../support/modules.mjs'

async function coldSamples(){
  const worker=new Worker(new URL('../support/cold-poses.mjs',import.meta.url))
  const [[reference,source]]=await once(worker,'message')
  assert.deepEqual(source,reference)
  return source
}

test('065 — identity and handedness survive idle, start, dribble and stop with empty caches',async()=>{
  const first=await coldSamples()
  const second=await coldSamples()
  assert.deepEqual(first,second)
  assert.equal(new Set(first.map(d=>d.seed)).size,3)
  assert.ok(new Set(first.map(d=>d.style)).size>=2)
  for(const {frames} of first) {
    assert.ok(frames.some(f=>f.reel!==null))
    assert.ok(frames.some(f=>f.gait==='stand'))
    assert.ok(new Set(frames.map(f=>f.phase)).size>3)
  }
})

test('066 — planted feet, hips, turns, steps and discontinuities in both directions',async()=>{
  const both=await animations()
  for(const direction of [-1,1]){
    const sequence=compare(both,g=>{
      const scene=athleteScene(g,g.roster[1])
      const {player,frame,reset,pose}=scene
      const trace=runSequence(scene,[[18,0,0],[16,2*direction,0],[84,7*direction,0,true],
        [28,0,0],[48,-4*direction,1],[42,0,3,false,true]])
      player.x+=15
      player.z-=11
      player.vz=0
      const seek=frame(0)
      const after=pose(keyJoints)
      reset()
      assert.deepEqual(scene.live.beats.list,[])
      assert.equal(scene.anim.feet.phase,0)
      const still=frame()
      const rest=pose(keyJoints)
      for(const sample of [after,rest])for(const foot of sample.feet){
        assert.ok(Math.hypot(foot.x-player.x,foot.z-player.z)<1)
      }
      return {...trace,seek,after,still,rest}
    })
    assert.ok(sequence.frames.some(f=>f.turned!==0))
    assert.ok(sequence.frames.some(f=>f.feet.some(foot=>foot.down)))
    assert.ok(sequence.events.some(e=>e.type==='foot'))
    assert.ok(sequence.events.some(e=>e.type==='dash'))
    assert.deepEqual(sequence.seek,[])
    assert.deepEqual(sequence.still,[])
  }
})
