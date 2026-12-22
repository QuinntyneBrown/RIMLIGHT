// Traces to: L2-019, L2-026, L2-050, L2-052, L2-060, L2-068
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'

const context='base:CourtBuilder base:OcclusionGrid qualityPresets defaultCourtLook disposeSceneTree Scene '
function baskets(){
  const {CourtBuilder,OcclusionGrid,qualityPresets,defaultCourtLook,disposeSceneTree,
    Scene,Hoops,courtDimensions:c,basketX,boardFaceX,rimHeight}=game
  if(c.hoopX!==basketX||c.boardX!==boardFaceX||c.rimY!==rimHeight)throw Error('physics and render positions differ')
  const sample=assembly=>assembly.hoops.map((hoop,i)=>({
    pivot:hoop.pivot,hang:hoop.hang,sway:hoop.sway.x,flex:hoop.flex.x,twist:hoop.twist.x,
    arm:hoop.arm.matrix.elements.slice(),ring:hoop.ring.matrix.elements.slice(),
    nodes:Array.from(assembly.nets.cloth[i].p.slice(-15)),
  }))
  function build(){
    const court=new CourtBuilder({scene:new Scene(),quality:qualityPresets.low},{id:'hoops',look:defaultCourtLook})
    const hoops=new Hoops(court,{support:'gooseneck'})
    const grid=new OcclusionGrid()
    hoops.occlude(grid)
    grid.setLamps([])
    hoops.finish(grid)
    const positions=hoops.hoops.map((hoop,i)=>{
      const cloth=hoops.nets.cloth[i]
      const board=hoop.b.layer('board').meshes[0].geometry.attributes.position.array
      const x=board.filter((_,index)=>index%3===0)
      if(cloth.cx!==hoop.s*c.hoopX||
        Math.min(...x.map(value=>Math.abs(value-hoop.s*c.boardX)))>c.boardThickness+.01)
        throw Error('wrong rim or board on '+i)
      return [cloth.cx,Math.min(...x),Math.max(...x)]
    })
    const dispose=()=>{
      hoops.dispose()
      for(const item of court.owned)item.dispose()
      disposeSceneTree(court.root)
    }
    return {hoops,positions,dispose}
  }
  const {hoops,positions,dispose}=build()
  const initial=sample(hoops),events=[]
  let time=0
  for(const x of [c.hoopX,-c.hoopX]) for(const type of ['rim','board','net','dunk']){
    hoops.onEvent({type,x,z:.12,v:7,k:1})
    for(let i=0;i<50;i++){
      time+=1/60
      hoops.update({dt:1/60,time,ball:{x:0,y:1,z:0}})
      if([0,6,22,49].includes(i))events.push(sample(hoops))
    }
  }
  dispose()
  const next=build()
  const reset=sample(next.hoops)
  next.dispose()
  return {initial,positions,events,reset}
}
test('044 — both boards and baskets, rim, swish, dunk, springs, cloth and fresh reset',async t=>{
  const result=await compareBrowser(t,await launch(t),context+'base:Hoops courtDimensions base:basketX base:boardFaceX base:rimHeight',
    page=>page.evaluate(baskets))
  assert.deepEqual(result.initial,result.reset)
  assert.notDeepEqual(result.initial[0].nodes,result.events[0][0].nodes)
  assert.ok(result.events.some(pair=>pair[0].hang>0&&pair[0].flex>0))
  assert.ok(result.events.some(pair=>pair[1].hang>0&&pair[1].flex>0))
})

function stands(){
  const {CourtBuilder,OcclusionGrid,qualityPresets,defaultCourtLook,disposeSceneTree,Scene,SpectatorCrowd,dunks}=game
  function build(quality){
    const court=new CourtBuilder({scene:new Scene(),quality:qualityPresets[quality]},{id:'stands',look:defaultCourtLook})
    const crowd=new SpectatorCrowd(court,{tops:['#afa5ba','#7955da'],bottoms:['#646452'],accents:['#B04535'],zones:[
      {a:[-6,.2,-9],b:[6,.2,-9],kind:'stand',rows:2,fill:1},
      {a:[13,.5,-4],b:[13,.5,4],kind:'seat',rows:2,fill:.9},
    ]})
    const grid=new OcclusionGrid()
    crowd.occlude(grid)
    grid.setLamps([{at:[0,6,0],power:2,color:'#ffaacc'}])
    crowd.finish(grid)
    const groups=court.root.children.map(mesh=>[mesh.name,mesh.geometry.index?.count,
      Array.from(mesh.geometry.attributes.aTone?.array?.slice(0,32)??[])])
    const people=crowd.folk.slice(0,5).map(p=>[p.x,p.y,p.z,p.scale,p.phase,p.yaw,p.lod])
    const views=[{x:0,z:0},{x:0,z:18}].map(pos=>court.boxed.filter(item=>!item.when||item.when(pos,false)).map(item=>item.o.name))
    const uniforms=()=>[crowd.flash.value,crowd.roar.value.toArray(),crowd.eye.value.toArray(),
      crowd.wave.value.map(v=>v.toArray())]
    const moments=[uniforms()]
    for(const type of ['dunk','win']){
      crowd.onEvent({type,k:dunks.findIndex(move=>move.tier>4),x:11,z:0})
      moments.push(uniforms())
      for(let i=0;i<300;i++){
        crowd.update({dt:1/60,ball:{x:6,y:2,z:-1},hype:.85,lightsOut:0,calm:i>180})
        if([1,59,181,299].includes(i))moments.push(uniforms())
      }
    }
    const count=crowd.count
    let released=0
    crowd.tex.addEventListener('dispose',()=>released++)
    crowd.dispose()
    disposeSceneTree(court.root)
    return {count,people,groups,views,moments,released}
  }
  return [build('low'),build('high'),build('low')]
}
test('045 — density, geometry, camera visibility and crowd reactions survive rebuild',async t=>{
  const [low,high,again]=await compareBrowser(t,await launch(t),context+'base:SpectatorCrowd dunks',
    page=>page.evaluate(stands))
  assert.deepEqual(low,again)
  assert.ok(high.count>low.count&&low.count>0)
  assert.notDeepEqual(high.views[0],high.views[1])
  assert.ok(high.moments[1][0]>0)
  assert.equal(high.moments.at(-1)[0],0)
  assert.equal(low.released,1)
})
