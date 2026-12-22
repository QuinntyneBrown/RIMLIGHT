// Traces to: L2-050, L2-060, L2-066, L2-068
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'

const names='Graphics Scene ShaderChunk PerspectiveCamera Mesh BoxGeometry MeshStandardMaterial '+
  'HemisphereLight DirectionalLight sharedSceneUniforms'

async function draw() {
  const {Graphics,Scene,ShaderChunk,PerspectiveCamera,Mesh,BoxGeometry,MeshStandardMaterial,
    HemisphereLight,DirectionalLight,sharedSceneUniforms}=game
  const chunks=ShaderChunk.lights_pars_begin
  if(chunks.split('uniform LightBlock').length!==2)throw Error('LightBlock registration')
  const canvas=document.createElement('canvas')
  const gfx=new Graphics(canvas,'low')
  const gl=gfx.renderer.getContext()
  const failures=[]
  gfx.renderer.debug.onShaderError=(context,program,vertex,fragment)=>{
    failures.push([context.getProgramInfoLog(program),context.getShaderInfoLog(vertex),context.getShaderInfoLog(fragment)])
  }
  const scene=new Scene()
  const camera=new PerspectiveCamera(45,1,.1,20)
  camera.position.z=3
  const mesh=new Mesh(new BoxGeometry(),new MeshStandardMaterial({color:0x43bddb,roughness:.8}))
  mesh.rotation.set(.25,.4,.1)
  const key=new DirectionalLight(0xffeacf,2)
  key.position.set(2,3,5)
  scene.add(mesh,key,new HemisphereLight(0xffffff,0x555555,.8))
  const passes=[],shots=[]
  const log=name=>passes.push(name)
  gfx.onScene=()=>log('scene')
  for(const key of ['down','up','grade','gradeFx','fxaa','smaa','direct','output']){
    const pass=gfx[key],render=pass.render.bind(pass)
    pass.render=(...args)=>{log(key);return render(...args)}
  }
  // Disable grain so regions only measure the scene, lighting and post-processing sequence.
  gfx.finish.uGrain.value=0
  const textures=gfx.smaa.inner
  await Promise.all([textures._searchTexture.image.decode(),textures._areaTexture.image.decode()])
  for(const [quality,width,height,mirrors] of [['low',128,96,false],['high',144,96,true],['medium',100,80,false]]) {
    gfx.mirrors=mirrors
    gfx.setQuality(quality)
    gfx.resize(width,height,1)
    camera.aspect=gfx.aspect
    camera.updateProjectionMatrix()
    gfx.render(scene,camera)
    const pixels=new Uint8Array(width*height*4)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    const region=(x,y)=>{
      const rgb=[0,0,0]
      for(let row=y;row<y+8;row++)for(let column=x;column<x+8;column++)
        for(let i=0;i<3;i++)rgb[i]+=pixels[4*(row*width+column)+i]/64
      return rgb
    }
    shots.push({quality,mirrors:gfx.mirrors,passes:passes.splice(0),error:gl.getError(),
      targets:gfx.targets.map(t=>[t.texture.name,t.width,t.height,t.samples]),
      resolution:sharedSceneUniforms.uResolution.value.toArray(),
      pixels:[region(0,0),region(width/2-4,height/2-4),region(Math.floor(width*.6),height/2-4)]})
  }
  let disposed=0
  const count=gfx.targets.length
  for(const target of gfx.targets)target.addEventListener('dispose',()=>disposed++)
  mesh.geometry.dispose()
  mesh.material.dispose()
  gfx.dispose()
  if(disposed!==count||gfx.targets.length)throw Error('Render target leak')
  if(ShaderChunk.lights_pars_begin!==chunks)throw Error('Shader registration changed')
  return {shots,failures}
}

test('040 — lit geometry, render targets, grade, bloom, FXAA, SMAA, resize and release',async t=>{
  const browser=await launch(t),runs=[]
  for(const group of await subjects(t,names)){
    const {page,errors,blocked}=await loadSubjects(browser,group)
    try {
      const {shots,failures}=await page.evaluate(draw)
      assert.deepEqual(failures,[])
      assert.deepEqual(errors,[])
      assert.deepEqual(blocked,[])
      for(const [i,shot] of shots.entries()){
        assert.equal(shot.error,0)
        assert.equal(shot.passes[0],'scene')
        assert.ok(shot.passes.includes(i?'smaa':'fxaa'))
        assert.ok(shot.pixels[1][2]-shot.pixels[0][2]>40,'box distinguishes itself from background')
      }
      runs.push(shots)
    } finally {await page.close()}
  }
  for(let i=0;i<runs[0].length;i++){
    const {pixels:expected,...metadata}=runs[0][i]
    const {pixels:actual,...result}=runs[1][i]
    assert.deepEqual(result,metadata)
    // Integer framebuffers can round one 8-bit level either side of the nominal value.
    expected.flat().forEach((mean,index)=>assert.ok(Math.abs(mean-actual.flat()[index])<=2,
      '8×8 region channel '+index+' in '+metadata.quality))
  }
})
