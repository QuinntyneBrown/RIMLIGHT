// Traces to: L2-052, L2-054, L2-066, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects,compareBrowser} from '../support/subject-page.mjs'

const names='SoundBank createEffectJob'
test('083 — the real worker advertises readiness and transfers the same PCM as a no-worker fallback',async t=>{
  const browser=await launch(t)
  const report=await compareBrowser(t,browser,names,page=>page.evaluate(async()=>{
    const {SoundBank,createEffectJob}=game
    const jobs=[createEffectJob('bounce'),createEffectJob('impulse'),createEffectJob('invalid')]
    const wait=async bank=>{
      const start=performance.now()
      while(bank.progress(jobs)<1){
        if(performance.now()-start>10000)throw Error('Bank timed out')
        await new Promise(resolve=>setTimeout(resolve,5))
      }
    }
    const render=async count=>{
      const bank=new SoundBank(count),messages=[]
      if(count){
        const worker=bank.crew[0].w
        worker.addEventListener('message',({data})=>messages.push([data.id,data.ch?.length??0]))
      }
      bank.request('first',jobs,40)
      bank.request('second',jobs,1)
      await wait(bank)
      const sounds=jobs.slice(0,2).map(({key})=>{
        const buffer=bank.get(key)
        return {rate:buffer.sampleRate,channels:Array.from({length:buffer.numberOfChannels},(_,n)=>Array.from(buffer.getChannelData(n)))}
      })
      bank.release('first')
      const retained=bank.progress(jobs)
      bank.release('second')
      const finished=bank.buffers.size
      bank.dispose()
      return {sounds,messages,retained,finished}
    }
    const worker=await render(1)
    const fallback=await render(0)
    return {worker,fallback}
  }))
  assert.deepEqual(report.worker.messages,[[-1,0],[0,1],[1,1],[2,0]])
  assert.deepEqual(report.worker.sounds,report.fallback.sounds)
  assert.equal(report.worker.sounds[0].rate,48000)
  assert.equal(report.worker.retained,1)
  assert.equal(report.worker.finished,0)
})

test('083 — output buffers leave the worker by transfer, including multi-channel results',async()=>{
  const events=[]
  globalThis.self={
    postMessage(data,transfer=[]){
      const copy=structuredClone(data,{transfer})
      events.push([data.id,transfer.length,transfer.every(buffer=>buffer.byteLength===0),
        copy.ch?.every(channel=>channel.byteLength>0),copy.error])
    },
  }
  try{
    await import('../../src/audio/worker.js')
    self.onmessage({data:{id:82,job:{kind:'drum',use:'snare',pan:.5,seed:2,p:{}}}})
    self.onmessage({data:{id:83,job:{kind:'fx',use:'missing'}}})
    assert.deepEqual(events,[[-1,0,true,undefined,undefined],[82,2,true,true,undefined],
      [83,0,true,undefined,'Error: unknown effect missing']])
  }finally{delete globalThis.self}
})

function simulated(){
  const tasks=[]
  class Simulation {
    sent=[]
    constructor(){tasks.push(this)}
    addEventListener(){}
    terminate(){this.stopped=true}
    postMessage(data){this.sent.push(data)}
    reply(id,value=1){this.onmessage?.({data:{id,ch:[Float32Array.of(value)]}})}
  }
  window.Worker=Simulation
  window.tasks=tasks
}

test('083 — out-of-order jobs, priority, coalescing and owner eviction',async t=>{
  const browser=await launch(t)
  const reports=await compareBrowser(t,browser,names,async page=>{
    await page.evaluate(simulated)
    return page.evaluate(()=>{
      const {SoundBank,createEffectJob}=game
      const bank=new SoundBank(1)
      const worker=tasks[0]
      const a=createEffectJob('bounce'),b=createEffectJob('impulse')
      bank.request('rare',[a],1)
      bank.request('urgent',[b,a,a],3)
      worker.reply(-1)
      const order=worker.sent.map(item=>item.job.use)
      worker.reply(1,.3)
      const first=bank.progress([a,b])
      worker.reply(0,.6)
      const samples=[a,b].map(job=>bank.get(job.key).getChannelData(0)[0])
      bank.release('urgent')
      const keys=[...bank.buffers.keys()]
      bank.release('rare')
      bank.keep('court','a',[b],1,1)
      bank.keep('court','b',[a],1,1)
      worker.reply(2)
      worker.reply(3)
      const final=[bank.buffers.size,bank.has(a.key),bank.idle]
      bank.dispose()
      return {order,first,samples,keys,final,stopped:worker.stopped}
    })
  })
  assert.deepEqual(reports.order,['impulse','bounce'])
  assert.equal(reports.first,.5)
  assert.deepEqual(reports.samples,[Math.fround(.3),Math.fround(.6)])
  assert.equal(reports.keys.length,1)
  assert.deepEqual(reports.final,[1,true,true])
  assert.equal(reports.stopped,true)
})

test('083 — dispose while busy invalidates replies, fallback slices and startup timers',async t=>{
  const browser=await launch(t)
  const [,source]=await subjects(t,names)
  const {page}=await loadSubjects(browser,source)
  await page.evaluate(simulated)
  const report=await page.evaluate(()=>{
    const {SoundBank,createEffectJob}=game
    const timers=new Map()
    let handle=0
    window.setTimeout=fn=>{timers.set(++handle,fn);return handle}
    window.clearTimeout=id=>timers.delete(id)
    const busy=new SoundBank(1),worker=tasks[0]
    worker.reply(-1)
    const jobs=[createEffectJob('bounce'),createEffectJob('impulse')]
    busy.request('late',jobs,1)
    const late=worker.onmessage
    busy.dispose()
    late({data:{id:0,ch:[Float32Array.of(1)]}})
    late({data:{id:-1,ch:null}})
    busy.request('after',jobs,2)
    const fallback=new SoundBank(0)
    fallback.request('fallback',jobs,1)
    const future=[...timers.values()]
    fallback.dispose()
    for(const fn of future)fn()
    return {busy:[busy.busy.size,busy.running.size,busy.buffers.size,busy.owners.size,busy.crew.length],
      fallback:[fallback.buffers.size,fallback.owners.size,fallback.running.size],
      pending:timers.size,stopped:worker.stopped}
  })
  assert.deepEqual(report,{busy:[0,0,0,0,0],fallback:[0,0,0],pending:0,stopped:true})
})
