// Traces to: L2-015, L2-050, L2-066
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {loadSubjects,subjects} from '../support/subject-page.mjs'

const helpers='base:CourtGeometryBuilder base:OcclusionGrid base:makeSurfaceMaterial Group Matrix4 '+
  'latticeUniforms disposeSceneTree SeededRandom'
function makeBatch() {
  const {CourtGeometryBuilder,OcclusionGrid,makeSurfaceMaterial,Group,Matrix4,latticeUniforms,disposeSceneTree}=game
  const releases=[]
  const shared=latticeUniforms.tLattice.value
  shared.addEventListener('dispose',()=>releases.push('lattice'))
  function build(id) {
    const builder=new CourtGeometryBuilder('test-kit')
    const grid=new OcclusionGrid([-3,-1,-3],[3,4,3],.25)
    const root=new Group()
    const material=makeSurfaceMaterial({roughness:.72})
    material.addEventListener('dispose',()=>releases.push(id))
    const boxes=builder.layer('paint',material,{cast:true,uv:true})
    builder.group({at:[.2,0,-.4],ry:.42},()=>{
      boxes.box(1,.8,1.4,{color:'#de7548',jitter:.25})
      boxes.cyl(.22,.2,1.5,{at:[.2,0,.2],sides:8,top:'#ffff00',color:'#35acdd'})
    })
    const part=builder.part(new Matrix4().makeTranslation(0,1,0))
    const trim=part.layer('paint')
    if(trim.material!==material)throw Error('lost part material')
    trim.sphere(.45,{at:[1,0,0],color:'#2a7d6a'})
    builder.occlude(grid)
    part.occlude(grid)
    grid.setLamps([{at:[.5,2,.5],power:1,color:'#ffd6be'}])
    builder.finish(root,grid)
    part.finish(root,grid,0,new Matrix4())
    return root
  }
  function describe(root) {
    return root.children.map(mesh=>{
      const {geometry}=mesh
      geometry.computeBoundingBox()
      const attributes=Object.entries(geometry.attributes).map(([key,attr])=>[key,attr.itemSize,
        attr.normalized,attr.count,Array.from(attr.array)])
      return {attributes,index:Array.from(geometry.index.array),groups:geometry.groups,
        bounds:[...geometry.boundingBox.min,...geometry.boundingBox.max],cast:mesh.castShadow}
    })
  }
  let sample
  for (const order of [[0,1],[1,0]]){
    const roots=[build('left'),build('right')]
    const before=describe(roots[order[1]])
    disposeSceneTree(roots[order[0]])
    if(shared!==latticeUniforms.tLattice.value||!shared.image.data.byteLength)throw Error('lost shared noise')
    if(JSON.stringify(before)!==JSON.stringify(describe(roots[order[1]])))throw Error('changed survivor')
    disposeSceneTree(roots[order[1]])
    sample=before
  }
  return {sample,releases}
}

test('042 — no startup on import, seeded layer packing, part sharing and both disposal orders',async t=>{
  const browser=await launch(t)
  const snapshots=[]
  for(const group of await subjects(t,helpers)){
    const {page,errors,requests}=await loadSubjects(browser,group)
    try{
      assert.ok(!requests.some(url=>url.includes('.mp3')))
      assert.deepEqual(await page.evaluate(()=>[!!window.app,document.body.children.length,
        document.querySelectorAll('audio,canvas,.m-root').length]),[false,0,0])
      const snapshot=await page.evaluate(makeBatch)
      assert.deepEqual(snapshot.releases,['left','right','right','left'])
      assert.equal(snapshot.sample.length,2)
      assert.ok(snapshot.sample[0].attributes.some(([name])=>name==='aLamp'))
      snapshots.push(snapshot)
      assert.deepEqual(errors,[])
    }finally{await page.close()}
  }
  assert.deepEqual(snapshots[1],snapshots[0])
})
