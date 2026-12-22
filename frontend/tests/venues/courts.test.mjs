// Traces to: L2-015, L2-050, L2-051, L2-054, L2-066, L2-068, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'
import {installCapture,compareFrame} from '../support/court-images.mjs'

const names='Graphics CourtScene PerspectiveCamera sharedSceneUniforms courts neutralHouseRule'
const venues={
  underline:[{turboRegen:1.3},'block'],
  deepend:[{bounce:1.15,deepAcc:.05},'score scoreLeft win'],
  nineclouds:[{jump:1.18},'lightsOut lightsOn win'],
  pier:[{deepAcc:-.07},'block score lightsOut lightsOn win'],
  morro:[{breakSpeed:1.12},'block ankles win'],
  mirage:[{turboDrain:1.15,voltGain:1.2},'score lightsOut lightsOn win'],
  icebox:[{traction:.65,ankle:1.2},'dive trick win'],
  lantern:[{slipBall:1.2},'dribble block lightsOut lightsOn win'],
  glasshouse:[{chain:.15},'fence lightsOut lightsOn win'],
  crown:[{startVolt:.5,lightsDur:1.2},'ankles score win'],
}
function identify(id){
  const index=Object.keys(venues).indexOf(id)
  return String(index+51).padStart(3,'0')+' '+id
}
async function visit([id,events,quality]){
  const {gfx,camera,shot}=capture
  const {CourtScene,courts,neutralHouseRule,sharedSceneUniforms}=game
  gfx.setQuality(quality)
  await Promise.all([gfx.smaa.inner._searchTexture.image.decode(),gfx.smaa.inner._areaTexture.image.decode()])
  sharedSceneUniforms.uTime.value=0
  sharedSceneUniforms.uLightsOut.value=0
  sharedSceneUniforms.uHype.value=0
  const stage=new CourtScene(gfx)
  const labels=[]
  const draw=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(label,...args){
    if(String(label).trim())labels.push(String(label))
    return draw.call(this,label,...args)
  }
  const court=await stage.load(id)
  stage.apply()
  if(court!==await stage.load(id))throw Error('Court was built twice')
  if(court.id!==id||!court.root.parent)throw Error('Wrong court attached')
  const {facts}=stage
  facts.names=['GOLD','BLUE']
  facts.shotClock=18
  const views=[]
  let tick=0
  const advance=count=>{
    for(let i=0;i<count;i++){
      stage.update(1/60,++tick/60,camera,.3)
    }
  }
  function picture(event){
    const pixels=shot(()=>stage.render(camera))
    const uniforms={},lights=[],meshes=[]
    court.root.traverse(object=>{
      if(object.isLight)lights.push([object.type,object.color.getHex(),object.intensity])
      if(!object.geometry)return
      const {geometry,material}=object
      meshes.push([object.name,object.visible,geometry.attributes.position?.count,geometry.instanceCount,
        material?.type,material?.color?.getHex(),...object.matrixWorld.elements.slice(12,15)])
      // Sample effect levels, animation phases, burst clocks, footlights and crowd state.
      for(const [key,uniform] of Object.entries(material?.uniforms??{})){
        if(typeof uniform?.value==='number'&&Number.isFinite(uniform.value))uniforms[key]=uniform.value
      }
    })
    views.push({event,pixels,lights,meshes,uniforms,dark:stage.dark,mirrored:court.mirrored})
  }
  camera.position.set(-13,5,11)
  camera.lookAt(court.landmark)
  advance(1)
  picture('landmark')
  camera.position.set(3,9,19)
  camera.lookAt(0,1,0)
  advance(2)
  picture('play')
  for(const tag of events.split(' ').filter(Boolean)){
    const left=tag==='scoreLeft'
    const type=left?'score':tag
    if(type==='score')facts.score[left?1:0]+=2
    if(type==='lightsOut'||type==='lightsOn')stage.setDark(type==='lightsOut','#64ffef')
    const x=type==='fence'?15.6:type==='score'?(left?-12:12):1.5
    stage.onEvent({type,k:left?1:0,a:left?4:0,b:left?0:4,v:type==='fence'?8:2,x,y:1.8,z:-.5})
    advance(type==='lightsOut'||type==='lightsOn'?35:9)
    picture(tag)
  }
  if(events.includes('win')){
    advance(id==='icebox'?50:186)
    picture('celebration')
  }
  const metadata={landmark:court.landmark.toArray(),listeners:[...court.reactions.keys()].sort(),
    children:court.root.children.length,labels:[...new Set(labels)].sort(),
    mods:courts.find(c=>c.id===id).mods,neutralHouseRule}
  stage.unload()
  CanvasRenderingContext2D.prototype.fillText=draw
  if(stage.scene.children.length||court.root.parent||stage.scene.environment||stage.scene.fog)
    throw Error('Stale scenery on exit')
  // Subsequent frames and events have no recipients once the scene is gone.
  stage.onEvent({type:'block',k:0,x:1,y:2,z:3})
  advance(180)
  return {metadata,views}
}

function compare(label,actual,expected) {
  assert.deepEqual(actual.metadata,expected.metadata,label+' layout, palette, lettering and listeners')
  assert.equal(actual.views.length,expected.views.length)
  for(const [i,{pixels,...frame}] of actual.views.entries()){
    const {pixels:reference,...original}=expected.views[i]
    assert.deepEqual(frame,original,label+' '+frame.event+' meshes, lamps and effects')
    compareFrame(pixels,reference,label+' '+frame.event)
  }
}

test('051–060 — landmark, match view and event responses for each lazy venue',{timeout:1_200_000},async t=>{
  const browser=await launch(t)
  const groups=await subjects(t,names)
  for(const [id,[overrides,events]] of Object.entries(venues)){
    await t.test(identify(id),async()=>{
      const runs=[]
      for(const group of groups){
        const {page,errors,blocked}=await loadSubjects(browser,group)
        try{
          await page.evaluate(installCapture)
          const result=await page.evaluate(visit,[id,events,'low'])
          const {views,metadata}=result
          assert.deepEqual(metadata.mods,{...metadata.neutralHouseRule,...overrides})
          assert.ok(metadata.children>5)
          assert.notDeepEqual(views[0].pixels,views[1].pixels)
          assert.ok(views.at(-1).meshes.length>8)
          assert.ok(!views.slice(2).some(f=>JSON.stringify(f.pixels)===JSON.stringify(views[1].pixels)))
          const reload=['icebox','glasshouse'].includes(id)?'high':'low'
          // Return to the same court with a new scene, including clean scoreboard and reaction state.
          const returned=await page.evaluate(visit,[id,'',reload])
          if(reload==='low')assert.equal(returned.metadata.children,metadata.children)
          assert.deepEqual(returned.metadata.landmark,metadata.landmark)
          if(id==='icebox')assert.ok(returned.views[1].mirrored)
          runs.push([result,returned])
          assert.deepEqual(errors,[])
          assert.deepEqual(blocked,[])
        } finally {await page.close()}
      }
      compare(id,runs[1][0],runs[0][0])
      compare(id+' on return',runs[1][1],runs[0][1])
    })
  }
})

