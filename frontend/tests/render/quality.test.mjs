// Traces to: L2-055, L2-060, L2-068
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'

const names='RefreshEstimator FramePacer frameDivisor QualityGovernor readQualityCache writeQualityCache '+
  'FrameRateCounter initialQuality'
function runQualityTrace() {
  const {RefreshEstimator,FramePacer,frameDivisor,QualityGovernor,readQualityCache,writeQualityCache,
    FrameRateCounter,initialQuality}=game
  let now=0
  Object.defineProperty(performance,'now',{value:()=>now})
  const traces=[]
  for(const gpuTiming of [false,true]){
    let auto=true,active,sceneCost=0,postCost=0,valid=true
    let split=false
    const times={
      TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2,
    }
    const gl={
      QUERY_RESULT:3,QUERY_RESULT_AVAILABLE:4,
      getExtension:()=>gpuTiming?times:null,createQuery:()=>({}),
      beginQuery(_,query){active=query},
      endQuery(){active.time=(split?postCost:sceneCost)*1e6;split=!split},
      getQueryParameter:(query,name)=>name===4?true:query.time,
      getParameter:()=>!valid,
    }
    const changes=[]
    const gfx={
      renderer:{getContext:()=>gl},canvas:{width:1280,height:720},sceneRT:{width:960,height:540},
      lost:false,quality:'high',dynamicScale:1,mirrors:true,
      window:fn=>fn(1280,720,1),
      get renderScale(){return this.dynamicScale},
      setDynamicScale(scale){this.dynamicScale=scale;changes.push(['scale',now,scale])},
      setQuality(quality){this.quality=quality;changes.push(['quality',now,quality])},
    }
    const refresh=new RefreshEstimator()
    const pacer=new FramePacer(refresh)
    for(let i=0;i<80;i++)refresh.observe(1000/60,true)
    const pace=[16,17,16,33,48,400,16].map(duration=>pacer.next(duration))
    const governor=new QualityGovernor(gfx,()=>auto,{refresh,mirrored:()=>true})
    const counter=new FrameRateCounter(document.body)
    counter.show(true)
    function frames(count,elapsed,cpu,scene,post) {
      sceneCost=scene;postCost=post
      for(let i=0;i<count;i++) {
        now+=elapsed-cpu
        governor.begin(elapsed/1000)
        now+=cpu
        if(!gfx.lost)gfx.onScene()
        governor.end()
        counter.tick(now,gfx,refresh)
      }
      return [gfx.quality,gfx.dynamicScale,gfx.mirrors,governor.stats.gpu,governor.frameT.n]
    }
    const good=frames(120,1000/60,2,5,1)
    const text=counter.el.textContent
    counter.show(false)
    const hidden=[counter.el.hidden,counter.el.textContent]
    valid=false
    frames(5,60,15,40,20)
    valid=true
    gfx.lost=true
    frames(12,25,20,40,20)
    gfx.lost=false
    const interrupted=frames(1,2000,2,4,1)
    const slow=frames(550,50,8,35,10)
    const recovery=frames(1500,1000/60,1,3,1)
    auto=false
    gfx.quality='medium'
    gfx.dynamicScale=.6
    const fixed=frames(180,100,85,80,15)
    governor.overlay(true)
    governor.dispose()
    traces.push({good,text,hidden,interrupted,slow,recovery,fixed,changes,pace,
      released:!gfx.onScene&&!document.querySelector('canvas')})
    counter.el.remove()
  }
  writeQualityCache({quality:'medium',scale:.856},1280,720,1)
  const restart=readQualityCache(1280,720,1)
  const other=readQualityCache(3840,2160,1)
  const limits=[30,60].map(fps=>[frameDivisor(1000/60,fps),frameDivisor(1000/120,fps)])
  const initial=initialQuality('SwiftShader',1920,1080,1,1000/60)
  return {traces,restart,other,limits,initial}
}

test('041 — steady, stalled, slow and recovered frame samples with and without GPU timing',async t=>{
  const result=await compareBrowser(t,await launch(t),names,page=>page.evaluate(runQualityTrace))
  assert.deepEqual(result.limits,[[2,4],[1,2]])
  assert.deepEqual(result.restart,{quality:'medium',scale:.85})
  assert.equal(result.other,null)
  for(const [i,trace] of result.traces.entries()){
    assert.equal(trace.good[3]>0,!!i)
    assert.match(trace.text,/60 \/ 60 fps.*960 × 540 → 1280 × 720/)
    assert.deepEqual(trace.hidden,[true,''])
    assert.equal(trace.interrupted[4],0)
    assert.ok(trace.changes.length>1)
    assert.ok(trace.changes.some(([kind,,level])=>kind==='quality'&&level!=='high'))
    assert.deepEqual(trace.fixed.slice(0,2),['medium',1])
    assert.ok(trace.released)
  }
})
