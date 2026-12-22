// Traces to: L2-024, L2-026, L2-050, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {pair} from '../support/modules.mjs'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import * as movement from '../../src/motion/data/movement.js'
import {SETS} from '../../src/motion/data/actions.js'

function collect(api) {
  const decoder=api.unpackMotion(movement,SETS)
  let chunks=0
  for(;;){
    const step=decoder.next()
    if(step.done)return {chunks,...step.value}
    chunks++
  }
}

function compareBytes(actual,expected,label){
  assert.equal(actual.constructor.name,expected.constructor.name,label)
  const bytes=data=>Buffer.from(data.buffer,data.byteOffset,data.byteLength)
  assert.equal(bytes(actual).compare(bytes(expected)),0,label)
}

test('063 — decode every reel and action and sample endpoint, fractional, mirrored and wrapped times',async t=>{
  const api=await pair('unpackMotion sampleMotionFrame recordedChannels')
  const [original,source]=api.map(collect)
  for(const key of ['chunks','rows'])assert.equal(source[key],original[key])
  for(const key of ['desc','pace','rest'])compareBytes(source[key],original[key],key)
  assert.equal(api[1].recordedChannels,49)
  const clips=library=>[...library.reels,...library.acts.values()]
  const expected=clips(original), actual=clips(source)
  assert.equal(source.acts.size,SETS.reduce((count,set)=>count+set.CARDS.length,0))
  assert.deepEqual(actual.map(c=>c.id),expected.map(c=>c.id))
  const sample=(g,clip,frame,mirror)=>{
    const values=new Float64Array(g.recordedChannels),velocity=new Float64Array(g.recordedChannels)
    g.sampleMotionFrame(clip,frame,mirror,values,velocity)
    return {values,velocity}
  }
  for(const [i,clip] of actual.entries()){
    const ref=expected[i]
    for(const key of ['x','mean','phase','yaw','next'])compareBytes(clip[key],ref[key],clip.id+'.'+key)
    for(const key of ['kind','row','on','unit','from','falls','loop'])assert.deepEqual(clip[key],ref[key],clip.id+'.'+key)
    for(const time of [0,clip.n/2+.17,clip.n-1,clip.n+.25,-.5]){
      for(const mirror of [false,true]){
        // The sampler itself clamps. A loop caller wraps time before handing it to the sampler.
        for(const frame of [time,((time%clip.n)+clip.n)%clip.n]) {
          const a=sample(api[1],clip,frame,mirror),b=sample(api[0],ref,frame,mirror)
          compareBytes(a.values,b.values,clip.id+' pose at '+frame)
          compareBytes(a.velocity,b.velocity,clip.id+' velocity at '+frame)
          assert.ok(a.values.every(Number.isFinite)&&a.velocity.every(Number.isFinite),clip.id+' invalid sample')
        }
      }
    }
  }
  t.diagnostic(source.rows+' motion frames, '+source.reels.length+' movement reels, '+source.acts.size+' actions')
})

async function exercise(){
  const {getMotion,loadMotion}=game
  let decodes=0,yields=0
  const atobWindow=window.atob.bind(window)
  window.atob=text=>{
    if(text.length>256&&++decodes===1)throw Error('corrupt recording')
    return atobWindow(text)
  }
  window.requestAnimationFrame=callback=>{yields++;return setTimeout(callback)}
  const first=loadMotion(4)
  if(loadMotion(1)!==first||getMotion()!==null)throw Error('concurrent loads')
  const rejected=await first.then(()=>false,err=>err.message==='corrupt recording')
  if(!rejected||getMotion()!==null||decodes!==1)throw Error('partially decoded library exposed')
  const next=loadMotion(.2)
  if(next===first||next!==loadMotion(1))throw Error('retry promise lost')
  await next
  if(yields===0||next!==loadMotion(1))throw Error('no yield or missing cached result')
  const {acts,desc,rows,reels}=getMotion()
  return {decodes,rows,first:reels[0].id,last:reels.at(-1).id,sample:[...desc.subarray(0,46)],acts:[...acts.keys()]}
}
test('063 — concurrent callers share one failure and one successful sliced retry',{timeout:60000},async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,'getMotion loadMotion',page=>page.evaluate(exercise))
  assert.equal(result.decodes,10)
  assert.ok(result.rows>10000)
})

