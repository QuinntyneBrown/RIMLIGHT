// Traces to: L2-001, L2-022, L2-052, L2-054, L2-067
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {AudioClock} from '../support/audio.mjs'
import {pair} from '../support/modules.mjs'

const both=await pair('createAudioService GameApplication defaultSettings')
async function exercise(g,available=true){
  const contexts=[],intervals=new Map(),timers=new Map(),events=[]
  class TestAudioContext extends AudioClock {
    constructor(){
      super()
      contexts.push(this)
      this.state='suspended'
    }
    attempts=0
    async resume(){
      if(!this.attempts++)throw new Error('Autoplay denied')
      return super.resume()
    }
  }
  const document=new EventTarget()
  document.hidden=false
  let counter=0
  const globals={
    document,AudioContext:available?TestAudioContext:undefined,
    setInterval(fn){intervals.set(++counter,fn);return counter},
    setTimeout(fn){timers.set(++counter,fn);return counter},
    clearInterval(id){intervals.delete(id)},
    clearTimeout(id){timers.delete(id)},
  }
  const previous=Object.fromEntries(Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]))
  const warn=console.warn
  try{
    console.warn=()=>events.push('blocked')
    Object.assign(globalThis,globals)
    const audio=g.createAudioService()
    const volumes={...audio.volumes}
    await audio.unlock()
    assert.equal(audio.unlocked,false)
    if(!available){
      audio.ui('move')
      audio.playMusic('menu')
      return {unlocked:audio.unlocked,engine:audio.engine,contexts:contexts.length,events}
    }
    const ctx=audio.ctx
    ctx.currentTime=1
    await audio.unlock()
    await audio.unlock()
    assert.equal(audio.unlocked,true)
    const mixer=audio.engine.mixer
    const levels=[]
    for(const master of [1,0,1]){
      audio.setVolumes({...volumes,music:.65,master})
      levels.push({retained:{...audio.volumes},shut:audio.crate.shut,
        gains:[mixer.master,mixer.musicVol,mixer.zones[0],mixer.crowdVol,mixer.voice].map(n=>n.gain.value)})
    }
    const visibility=[]
    for(const hidden of [true,true,false]){
      document.hidden=hidden
      document.dispatchEvent(new Event('visibilitychange'))
      audio.update(.016,{x:0,z:1,hype:0,lightsOut:0,paused:false,slow:1})
      visibility.push([audio.engine.hidden,mixer.paused])
    }
    const app=Object.assign(Object.create(g.GameApplication.prototype),{audio,
      showReplayMark(){},governor:{rest(){}},input:{setMode(mode){events.push(mode)}},
    })
    for(let round=0;round<3;round++){
      audio.setCourt('pier')
      audio.playMusic('pier')
      app.live={session:{dispose(){events.push('session')}},view:{dispose(){events.push('view')}}}
      app.close()
      app.close()
      assert.equal(audio.engine.inMatch,false)
      assert.equal(audio.court,null)
    }
    audio.playMusic(null)
    audio.bank.dispose()
    const active=intervals.size
    await ctx.close()
    for(const fn of intervals.values())fn()
    return {volumes,levels,visibility,attempts:ctx.attempts,contexts:contexts.length,events,active,
      intervals:intervals.size,complaints:audio.complaints}
  }finally{
    console.warn=warn
    for(const [key,descriptor] of Object.entries(previous)){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    }
  }
}

test('087 — blocked first unlock, volume retention, page visibility and repeated match teardown share a graph',async()=>{
  const before=await exercise(both[0])
  const after=await exercise(both[1])
  assert.deepEqual(after,before)
  assert.deepEqual(Object.values(after.volumes).map(f=>f*100),[100,60,90,70,80])
  assert.equal(after.attempts,2)
  assert.equal(after.contexts,1)
  assert.equal(after.active,1)
  assert.equal(after.intervals,0)
  assert.equal(after.complaints,1)
  assert.deepEqual(after.levels[0],after.levels[2])
  assert.equal(after.levels[1].gains[0],0)
  assert.equal(after.levels[1].retained.music,.65)
  assert.equal(after.levels[1].shut,true)
  assert.deepEqual(after.visibility,[[true,true],[true,true],[false,false]])
  assert.equal(after.events.filter(event=>event==='session').length,3)
  assert.equal(after.events.filter(event=>event==='view').length,3)
})

test('087 — no audio context still allows menu actions',async()=>{
  const before=await exercise(both[0],false)
  const after=await exercise(both[1],false)
  assert.deepEqual(after,before)
  assert.equal(after.unlocked,false)
  assert.equal(after.engine,null)
})
