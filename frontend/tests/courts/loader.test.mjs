// Traces to: L2-015, L2-050, L2-066, L2-068
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {pair} from '../support/modules.mjs'
import {loadCourt} from '../../src/courts/load.js'

const [,source]=await pair('CourtScene qualityPresets defaultCourtLook')
function fixture(build) {
  const gfx={quality:'low',spec:source.qualityPresets.low,setLook(){}}
  const disposed=[],frames=[],requests=[]
  const world=new source.CourtScene(gfx,async(id,context)=>{
    const entry={id,quality:gfx.quality,root:new Group(),look:source.defaultCourtLook,
      dispose(){disposed.push(id);this.root.removeFromParent()},
      update({time}){frames.push([id,time])},onEvent(){}}
    requests.push([id,gfx.quality])
    context.scene.add(entry.root)
    await build?.(entry,context)
    return entry
  })
  return {world,gfx,disposed,frames,requests}
}

test('049 — loads serialize and share only equal venue and quality keys',async()=>{
  const first=Promise.withResolvers(),pending=Promise.withResolvers()
  const {world,gfx,disposed,requests}=fixture(()=>{first.resolve();return pending.promise})
  const a=world.load('a')
  const again=world.load('a')
  await Promise.race([first.promise,a])
  assert.deepEqual(requests,[['a','low']])
  pending.resolve()
  const built=await a
  assert.equal(await again,built)
  assert.equal(await world.load('a'),built)
  gfx.quality='high'
  gfx.spec=source.qualityPresets.high
  const other=world.load('a')
  const replacement=world.load('b')
  assert.notEqual(await other,built)
  assert.equal((await replacement).id,'b')
  assert.deepEqual(requests,[['a','low'],['a','high'],['b','high']])
  assert.deepEqual(disposed,['a','a'])
  assert.equal(world.scene.children.length,2)
  world.unload()
  assert.deepEqual(disposed,['a','a','b'])
  assert.equal(world.scene.children.length,0)
})

test('046, 049 — cancellation during preparation cannot reinstall an abandoned scene',async()=>{
  const started=Promise.withResolvers(),ready=Promise.withResolvers()
  const {world,frames,disposed}=fixture(async(entry,{signal})=>{
    if(entry.id==='a'){
      started.resolve(signal)
      await ready.promise
    }
  })
  const a=world.load('a')
  const signal=await Promise.race([started.promise,a])
  const abandoned=world.load('queued')
  world.unload()
  assert.ok(signal.aborted)
  ready.resolve()
  await assert.rejects(a,{name:'AbortError'})
  await assert.rejects(abandoned,{name:'AbortError'})
  assert.equal(world.scene.children.length,0)
  assert.equal(world.court,null)
  await world.load('b')
  world.apply()
  world.update(.2,3,world.frame.camera,.5)
  assert.deepEqual(frames,[['b',3]])
  assert.deepEqual(disposed,['a'])
  world.unload()
  world.unload()
  assert.deepEqual(disposed,['a','b'])
})

test('049 — unknown names, mid-build rejection, partial resources and recovery',async()=>{
  for(const id of ['unknown','__proto__','constructor'])await assert.rejects(loadCourt(id,{}),/not part of this build/)
  let attempts=0
  const {world}=fixture((entry,ctx)=>{
    if(!attempts++){
      ctx.scene.background={}
      throw Error('no venue')
    }
  })
  await assert.rejects(world.load('a'),/no venue/)
  assert.equal(world.court,null)
  assert.equal(world.scene.children.length,0)
  assert.equal(world.scene.background,null)
  assert.equal((await world.load('a')).id,'a')
  assert.equal(world.scene.children.length,2)
  world.unload()
})
