// Traces to: L2-025, L2-027, L2-050, L2-051, L2-060
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

function runEffects(calm){
  const {game:g,app,state,view}=window
  app.updateSettings({shake:calm?0:1,reduceFlashing:calm,colorblind:calm})
  let seed=117
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  const scene=app.world.scene
  const ball=view.ball=g.createBasketball()
  scene.add(ball.root)
  const fx=view.vfx=g.createMatchEffects(scene,view.vfxOptions())
  const {markers,stamps,root,bits}=fx
  const [floor,air]=stamps.pools
  const {athletes,ball:possession}=state
  Object.assign(athletes[0],{x:3,z:1})
  Object.assign(athletes[1],{x:g.courtDimensions.hoopX-2,z:0})
  Object.assign(athletes[2],{x:-7,z:0})
  view.cam.snap(view)
  view.ballPos.set(3.5,1.2,1.3)
  const last=pool=>{
    const offset=((pool.head+pool.capacity-1)%pool.capacity)*pool.stride
    return Array.from(pool.data.slice(offset,offset+pool.stride))
  }
  function emit(type,a=0,b=1,v=.9,k=0){
    fx.onEvent({type,a,b,v,k,tick:state.tick,x:athletes[a].x,y:athletes[a].y,z:athletes[a].z},view)
  }
  const step=(count=1)=>{
    for(let i=0;i<count;i++){
      state.tick++
      state.time+=1/60
      view.act(1/60,[],app.gfx.fx)
    }
    return {kick:{...fx.kick},flash:app.gfx.fx.flash,lights:fx.light.map(c=>c.toArray()),
      markers:Array.from(markers.data.slice(0,markers.n*markers.buffer.stride)),lob:markers.lobMask,
      count:markers.geo.instanceCount,air:last(air),floor:last(floor),particles:last(bits.pool),
      visible:root.children.map(o=>[o.name,o.visible,o.renderOrder,o.material?.depthWrite,o.material?.depthTest])}
  }
  const start=step(3)
  emit('pass')
  const pass=step()
  Object.assign(possession,{mode:g.ballModes.Pass,owner:-1,from:0,to:1,dur:.4,t:.1})
  view.ballPos.set(6,2.4,1)
  emit('lob')
  const lob=step()
  state.slots[0].athlete=1
  view.setLocal([1])
  emit('switch',1,0)
  const switched=step()
  Object.assign(possession,{mode:g.ballModes.Held,owner:1})
  view.ballPos.set(8.6,2.2,0)
  emit('rebound',1,4)
  const rebound=step()
  emit('dunk',1,-1)
  const dunk=step(2)
  emit('special',1,-1,g.specialKinds.Fire)
  const special=step(2)
  step(420)
  const retired=[floor.alive,air.alive,bits.pool.alive,stamps.floor.visible,stamps.face.visible,bits.mesh.visible]
  const storage=air.data
  for(let i=0;i<air.capacity+5;i++)emit('pass',1)
  const reused=storage===air.data&&air.head<air.capacity&&air.data.length===air.capacity*air.stride
  fx.reset()
  const cleared=!floor.alive&&!air.alive&&!bits.pool.alive
  fx.dispose()
  ball.dispose()
  return {start,pass,lob,switched,rebound,dunk,special,retired,reused,cleared,detached:root.parent===null}
}
for(const calm of [false,true])test('090 — floor, pass, lob, change player, rebound, dunk, fire and retirement '+(calm?'with Calm lights':'at full intensity'),async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,liveNames+' createBasketball createMatchEffects specialKinds',async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(runEffects,calm)
  })
  const {start,pass,lob,switched,rebound,dunk,special}=result
  assert.equal(start.lob,2)
  assert.ok(start.count>=2)
  assert.equal(start.markers[0],3)
  assert.ok(start.markers[1]>0&&start.markers[1]<.02)
  assert.equal(start.markers[2],1)
  assert.deepEqual(pass.air.slice(0,3),[3.5,1.2,1.3].map(Math.fround))
  assert.deepEqual(lob.air.slice(0,3),[6,2.4,1].map(Math.fround))
  assert.deepEqual(switched.floor.slice(0,3),[9.1,.012,0].map(Math.fround))
  assert.deepEqual(rebound.air.slice(0,3),[8.6,2.2,0].map(Math.fround))
  assert.notDeepEqual(dunk.lights[0],dunk.lights[1])
  assert.ok(special.particles.every(Number.isFinite))
  assert.notDeepEqual(special.particles,start.particles)
  if(calm){
    for(const {kick,flash} of [rebound,dunk,special]){
      assert.ok(kick.x===0&&kick.y===0&&kick.roll===0)
      assert.equal(flash,0)
    }
  }else assert.ok(Math.abs(special.kick.x)+Math.abs(special.kick.y)>0)
  assert.ok(!result.retired.some(Boolean))
  assert.ok(result.reused&&result.cleared&&result.detached)
})

