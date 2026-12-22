// Traces to: L2-001, L2-050, L2-066, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'

const vendors = 'createElement render useState useLayoutEffect Scene Mesh OrthographicCamera '+
  'BoxGeometry MeshBasicMaterial WebGLRenderer WebGLRenderTarget SMAAPass'
test('008 — hooks, shared lazy imports, a rendered scene and two SMAA lifetimes',async t=>{
  const browser=await launch(t)
  const samples=await compareBrowser(t,browser,vendors,async (page,{reference})=>{
    const result=await page.evaluate(async()=>{
      const {createElement:h,render,useState,useLayoutEffect,Scene,Mesh,OrthographicCamera,
        BoxGeometry,MeshBasicMaterial,WebGLRenderer,WebGLRenderTarget,SMAAPass}=game
      if(window.app || document.body.childElementCount)throw Error('Unexpected startup')
      const host=document.createElement('div')
      let cleanups=0
      function Counter(){
        const [value,increment]=useState(2)
        useLayoutEffect(()=>()=>{cleanups++},[])
        return h('button',{onClick:()=>increment(v=>v+1)},value)
      }
      render(h(Counter),host)
      host.firstElementChild.click()
      await new Promise(requestAnimationFrame)
      const count=host.textContent
      render(null,host)
      const renderer=new WebGLRenderer({antialias:false})
      const scene=new Scene()
      const camera=new OrthographicCamera(-1,1,1,-1,.1,10)
      camera.position.z=3
      const box=new Mesh(new BoxGeometry(),new MeshBasicMaterial({color:0xff0000}))
      box.rotation.z=.3
      scene.add(box)
      const samples=[]
      for(let cycle=0;cycle<2;cycle++){
        const input=new WebGLRenderTarget(1,1)
        const output=new WebGLRenderTarget(1,1)
        const pass=new SMAAPass()
        await Promise.all([pass._areaTexture.image.decode(),pass._searchTexture.image.decode()])
        for(const [width,height] of [[48,32],[64,64]]){
          renderer.setSize(width,height)
          input.setSize(width,height)
          output.setSize(width,height)
          pass.setSize(width,height)
          renderer.setRenderTarget(input)
          renderer.render(scene,camera)
          pass.renderToScreen=false
          pass.render(renderer,output,input)
          for(const target of [input,output]){
            const data=new Uint8Array(width*height*4)
            renderer.readRenderTargetPixels(target,0,0,width,height,data)
            const reds=data.filter((_,i)=>i%4===0)
            samples.push([reds[0],reds[(height*width+width)/2],reds.filter(v=>v>0&&v<255).length])
          }
        }
        renderer.setRenderTarget(null)
        input.dispose()
        output.dispose()
        pass.dispose()
      }
      box.geometry.dispose()
      box.material.dispose()
      const error=renderer.getContext().getError()
      renderer.dispose()
      return {count,cleanups,children:host.childElementCount,samples,error}
    })
    assert.equal(result.count,'3')
    assert.equal(result.cleanups,1)
    assert.equal(result.children,0)
    assert.equal(result.error,0)
    if(!reference){
      assert.ok(await page.evaluate(async()=>{
        const lazy=await import('/tests/support/lazy-mesh.js')
        return lazy.createMesh() instanceof game.Mesh && lazy.Scene===game.Scene
      }))
    }
    return result.samples
  })
  assert.equal(samples.length,8)
  samples.forEach(([corner,center,edges],i)=>{
    assert.equal(corner,0)
    assert.equal(center,255)
    assert.equal(edges>0,i%2===1)
  })
})
