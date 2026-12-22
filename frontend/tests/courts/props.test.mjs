// Traces to: L2-015, L2-050, L2-068
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'
import {installCapture,compareFrame} from '../support/court-images.mjs'

const builders='props:addBench city:addAwning cloth:addFlag vehicles:addCar '+
  'steel:addTruss land:addTerrain nature:addPigeons lights:addStreetLamp plants:addTree'
const names=builders+' Scene PerspectiveCamera Graphics CourtLighting defaultCourtLook sharedSceneUniforms base:buildCourtFromSpec'

async function buildProps(quality){
  const {gfx,camera,shot,inspect}=capture
  gfx.setQuality(quality)
  const {Scene,CourtLighting,defaultCourtLook,sharedSceneUniforms,buildCourtFromSpec,
    addBench,addAwning,addFlag,addCar,addTruss,addTerrain,addPigeons,addStreetLamp,addTree}=game
  const scene=new Scene()
  const lights=new CourtLighting(scene,gfx.spec.shadow)
  let flock
  const court=await buildCourtFromSpec({scene,renderer:gfx.renderer,lights,quality:gfx.spec},{
    id:'small',seed:826,look:defaultCourtLook,floor:{surface:'concrete'},hoops:{support:'pole'},probe:false,
    build(world) {
      addBench(world,{at:[1,0,-1],ry:-.15})
      addAwning(world,{at:[-1,2,-3],w:3,d:.75,colors:['#b84632','#eec23a']})
      addFlag(world,{at:[.2,0,0],h:3,size:[1.4,.96]})
      addCar(world,{at:[-3,0,-4],color:'#1f5842'})
      addTruss(world,[-4,3,-2],[4,3,-2],{w:.7,h:.6})
      addTerrain(world,{layers:2,seed:382,color:'#422e2c',haze:{amount:.42,color:'#92b6cd'}})
      flock=addPigeons(world,{zones:[[0,0,1,2,.7]],count:17})
      addStreetLamp(world,{at:[2,0,-2],style:'globe',h:4,color:'#ffc27a',power:9})
      addTree(world,{at:[3.5,0,-3],h:4})
    },
  })
  camera.position.set(1,2.8,8)
  camera.lookAt(0,1.7,0)
  const photos=[]
  for(const t of [1,1.35]){
    sharedSceneUniforms.uTime.value=t
    court.update({camera,dt:.016,time:t,ball:{x:0,y:0,z:0},hype:0,lightsOut:0})
    photos.push(shot(()=>gfx.render(scene,camera)))
    if(t===1)flock.burst()
  }
  const geometry=inspect(court.root)
  const info={lamps:court.lamps,geometry}
  const released=[]
  for(const resource of [flock.mesh.material,flock.mesh.geometry])
    resource.addEventListener('dispose',()=>released.push(resource.type))
  court.dispose()
  lights.dispose()
  if(released.length!==2||scene.children.length)throw Error('prop resources not released')
  return {photos,info}
}

test('047, 048 — seeded street, awning, flag, sedan, lamp, truss, hills, birds and tree at two qualities',{timeout:90000},async t=>{
  const browser=await launch(t)
  const runs=[]
  for(const group of await subjects(t,names)){
    const {page,errors}=await loadSubjects(browser,group)
    try{
      await page.evaluate(installCapture)
      const samples=[]
      for(const quality of ['low','high']){
        const result=await page.evaluate(buildProps,quality)
        assert.ok(result.info.lamps.length>0)
        assert.ok(result.info.geometry.some(([name])=>name==='pigeons'))
        assert.notDeepEqual(result.photos[0],result.photos[1])
        samples.push(result)
      }
      assert.notDeepEqual(samples[0].info.geometry,samples[1].info.geometry)
      assert.deepEqual(errors,[])
      runs.push(samples)
    }finally{await page.close()}
  }
  for(const [i,{photos,info}] of runs[1].entries()){
    assert.deepEqual(info,runs[0][i].info)
    photos.forEach((photo,j)=>compareFrame(photo,runs[0][i].photos[j],'prop frame '+i+'/'+j))
  }
})

