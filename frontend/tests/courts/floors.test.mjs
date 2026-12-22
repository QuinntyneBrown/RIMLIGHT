// Traces to: L2-015, L2-050, L2-068
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'

const names='base:CourtFloor base:courtMarksGLSL TextureBaker courtDimensions qualityPresets '+
  'Scene WebGLRenderer HemisphereLight PerspectiveCamera OrthographicCamera'
async function surfaces(){
  const {CourtFloor,courtMarksGLSL,TextureBaker,courtDimensions:dimensions,qualityPresets,
    Scene,WebGLRenderer,HemisphereLight,PerspectiveCamera,OrthographicCamera}=game
  for(const [symbol,quantity] of Object.entries({HL:'halfLength',HW:'halfWidth',HX:'hoopX',AR:'arcR',KW:'keyHalfW'})){
    if(!courtMarksGLSL.includes(symbol+' = '+dimensions[quantity].toFixed(4)))throw Error('misaligned '+symbol)
  }
  const renderer=new WebGLRenderer()
  const errors=[]
  renderer.debug.onShaderError=(ctx,program,v,f)=>errors.push([ctx.getProgramInfoLog(program),ctx.getShaderInfoLog(f)])
  renderer.setSize(320,192)
  const gl=renderer.getContext()
  const overhead=new OrthographicCamera(-16,16,9.6,-9.6,.1,100)
  overhead.position.set(0,20,0)
  overhead.up.set(0,0,-1)
  const side=new PerspectiveCamera(40,5/3,.1,100)
  side.position.set(1,7,18)
  const shots=[]
  for(const [surface,level] of [['asphalt','low'],['polished','high'],['polished','low']]){
    const baker=new TextureBaker(renderer)
    const scene=new Scene()
    const floor=new CourtFloor(baker,{surface,size:[40,32],reflect:surface==='polished'?1:0,
      paint:{key:'#fc8102',inside:'#304463',border:'#f8df7f',lines:'#ffffff'},lineWidth:.09},
      qualityPresets[level],71)
    scene.add(floor.mesh,new HemisphereLight(0xffffff,0x323232,2))
    await baker.run()
    const {uniforms}=floor
    const frames=[]
    for(const camera of [overhead,side]) {
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      renderer.setRenderTarget(null)
      renderer.render(scene,camera)
      const bytes=new Uint8Array(320*192*4)
      gl.readPixels(0,0,320,192,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      const patches=[]
      // Sample 16x16 patches including the key, the corners and the centre marking.
      for(let row=0;row<192;row+=16)for(let col=0;col<320;col+=16){
        let luma=0
        for(let y=row;y<row+16;y++)for(let x=col;x<col+16;x++){
          const offset=(y*320+x)*4
          luma+=(bytes[offset]+bytes[offset+1]+bytes[offset+2])/768
        }
        patches.push(luma)
      }
      frames.push(patches)
    }
    const owned=[...floor.owned,floor.lightTex]
    if(floor.mirror)owned.push(floor.mirror.target,floor.mirror.heights)
    const disposed=new Set()
    owned.forEach(item=>item.addEventListener('dispose',()=>disposed.add(item)))
    floor.dispose()
    shots.push({surface,level,reflect:!!floor.mirror,
      uniforms:['uPKey','uPIn','uPBorder','uLine','uLineK'].map(name=>uniforms[name].value.toArray()),
      vertices:[...floor.mesh.geometry.attributes.position.array],missing:owned.length-disposed.size,
      error:gl.getError(),frames})
  }
  renderer.dispose()
  return {shots,errors}
}
test('043 — regulation marks, paint and reflections from above and at ground level',async t=>{
  const runs=[],browser=await launch(t)
  for(const group of await subjects(t,names)){
    const {page,errors}=await loadSubjects(browser,group)
    try{
      const result=await page.evaluate(surfaces)
      assert.deepEqual(result.errors,[])
      assert.deepEqual(errors,[])
      assert.deepEqual(result.shots.map(s=>s.reflect),[false,true,false])
      for(const shot of result.shots){
        assert.equal(shot.missing,0)
        assert.equal(shot.error,0)
        for(const frame of shot.frames)assert.ok(Math.max(...frame)-Math.min(...frame)>20)
      }
      runs.push(result.shots)
    }finally{await page.close()}
  }
  for(const [i,{frames,...metadata}] of runs[0].entries()){
    const {frames:actual,...result}=runs[1][i]
    assert.deepEqual(result,metadata)
    for(const [index,mean] of frames.flat().entries())assert.ok(Math.abs(actual.flat()[index]-mean)<=2)
  }
})
