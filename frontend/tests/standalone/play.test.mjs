// Traces to: L2-001, L2-002, L2-006, L2-015, L2-019, L2-023, L2-043, L2-066, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {launch,openPage,production,serve,waitForText} from '../support/browser.mjs'
import {pickup} from '../support/pickup-trace.mjs'
import {ready,toMenu,control,frames} from '../support/menus.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')

// Exercise the actual emitted workers at their nested deployment URLs, including one data transfer.
async function exerciseWorkers(page,scripts){
  const worker=name=>{
    const paths=scripts.filter(file=>file.startsWith('assets/'+name+'-'))
    assert.equal(paths.length,1,name)
    return paths[0]
  }
  const result=await page.evaluate(async([a,b])=>{
    const audio=new Worker(a,{type:'module'})
    const interval=new Worker(b,{type:'module'})
    const reply=worker=>new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Worker did not respond')),10000)
      worker.onerror=e=>reject(Error(e.message))
      worker.onmessage=e=>{clearTimeout(timeout);resolve(e.data)}
    })
    try {
      const ready=await reply(audio)
      audio.postMessage({id:13,job:{kind:'drum',use:'snare',pan:.5,seed:2,p:{}}})
      const data=await reply(audio)
      interval.postMessage(10)
      const tick=await reply(interval)
      interval.postMessage(0)
      return {ready:ready.id,id:data.id,pcm:data.ch?.map(ch=>ch.every(Number.isFinite)&&ch.some(x=>x!==0)),tick}
    } finally {
      interval.terminate()
      audio.terminate()
    }
  },[worker('worker'),worker('interval-worker')])
  assert.deepEqual(result,{ready:-1,id:13,pcm:[true,true],tick:0})
}

async function choose(page,id,seed){
  const button=control(page,id)
  await button.waitFor({state:'visible',timeout:25000})
  // Keep GPU frame scheduling and ambient audio draws out of the two menu choices.
  // Only the click handler draws from this stream. The match runs on its own seed.
  if(seed!==undefined)await button.evaluate((element,initial)=>{
    element.addEventListener('click',()=>{
      const original=Math.random
      let state=initial
      Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32)
      setTimeout(()=>{Math.random=original},0)
    },{capture:true,once:true})
  },seed)
  await button.click({timeout:25000})
  await frames(page,2)
}

// The local player stands still. Let the other five athletes play out the game using the
// production session. Advance time faster than the display, without writing a score or a winner.
function playThrough(){
  const {session,view}=app.live
  const {cfg}=session
  const initial=app.profile.records.games
  const goals=[]
  const neutral=()=>({mx:0,mz:0,ax:0,az:0,buttons:0})
  for(let i=0;i<16000 && session.view.winner<0;i++){
    const events=session.advance(5/60,neutral)
    for(const e of events)if(e.type==='score')goals.push(e.tick)
  }
  const {winner,score,tick}=session.view
  return {seed:cfg.seed,roster:cfg.athletes.map(a=>a.id),initial,goals,winner,score:[...score],tick,players:view.athletes.length,venue:cfg.court,target:cfg.rules.target}
}

test('112, 123, 126 — only nested production files, both workers, offline Online, Pick-up to results and another venue',
  {timeout:480000},async t=>{
    const out=process.env.RIMLIGHT_DIST
    const {url,outDir}=out?{outDir:out,url:await serve(t,out)}:await production(t)
    const files=readdirSync(outDir,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort()
    const scripts=files.filter(file=>file.endsWith('.js'))
    const manifest=JSON.parse(readFileSync(new URL('../../tools/reference/manifest.json',import.meta.url)))
    const original=manifest.files.filter(f=>f.path.endsWith('.js'))
    const digest=createHash('sha256')
    for(const script of scripts){
      const bytes=readFileSync(join(outDir,script))
      assert.ok(bytes.length<=2_000_000,script+' exceeds the 2 MB Vite chunk warning threshold: '+bytes.length)
      const hash=sha(bytes)
      assert.ok(!original.some(f=>f.sha256===hash||bytes.includes(f.path)),script+' uses a reference bundle')
      digest.update(script+'\t'+hash+'\n')
    }
    const browser=await launch(t)
    t.diagnostic('Chromium '+browser.version()+', '+scripts.length+' scripts, JS manifest SHA-256 '+digest.digest('hex'))
    const {page,errors,requests,blocked}=await openPage(browser,url,{viewport:{width:800,height:450},reducedMotion:'reduce'})
    const failed=[]
    page.on('response',r=>{if(r.status()>=400)failed.push([r.status(),r.url()])})
    await page.addInitScript(()=>{
      if(!localStorage.getItem('rimlight.profile.v1'))
        localStorage.setItem('rimlight.profile.v1',JSON.stringify({settings:{quality:'low',volumes:{master:0}}}))
      Object.defineProperty(document,'fullscreenEnabled',{value:false})
    })
    await page.goto(url+'?inspect')
    await ready(page)
    await exerciseWorkers(page,scripts)
    await toMenu(page)
    await choose(page,'online')
    await waitForText(page,/Play on this screen/)
    const offline=await page.locator('.noline').innerText()
    assert.match(offline,/server/i)
    await choose(page,'couch')
    await choose(page,'crew',378)
    await choose(page,'go')
    await choose(page,'rules')
    await choose(page,'target')
    await page.keyboard.press('Escape')
    await frames(page)
    await choose(page,'c:underline',378)
    await page.waitForFunction(()=>app.live?.session.view.tick>0,null,{timeout:90000})
    const result=await page.evaluate(playThrough)
    t.diagnostic(JSON.stringify(result))
    assert.equal(result.initial,0)
    assert.equal(result.players,6)
    for(const key of Object.keys(pickup))assert.deepEqual(result[key],pickup[key],key)
    assert.ok(result.tick>=pickup.goals.at(-1)&&result.tick<pickup.goals.at(-1)+5)
    // Results open after 4.6 seconds of game time. On a software renderer the
    // frame pacer treats long draws as interruptions, so wall time is unreliable.
    // Run at most five seconds through the real match, rendering and settlement.
    const reported=await page.evaluate(()=>{
      const step=5/60
      for(let i=0;i<60&&!app.live.reported;i++){
        app.time+=step
        app.matchFrame(app.live,step)
      }
      return app.live.reported
    })
    assert.equal(reported,true,'Results should open within five seconds of game time')
    await waitForText(page,/Run it back/)
    const recorded=await page.evaluate(()=>app.profile.records)
    assert.equal(recorded.games,1)
    assert.equal(recorded.wins,Number(result.winner===0))
    // Results ignore the first 700 ms of input so a late shot cannot dismiss them.
    await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,750)))
    await choose(page,'menu')
    await choose(page,'pickup')
    await choose(page,'same')
    await choose(page,'go')
    await choose(page,'c:deepend')
    await page.waitForFunction(()=>app.live?.session.cfg.court==='deepend'&&app.live.session.view.tick>0,null,{timeout:90000})
    assert.equal(await page.evaluate(()=>app.live.view.athletes.length),6)
    await page.reload()
    await ready(page)
    assert.deepEqual(await page.evaluate(()=>app.profile.records),recorded)
    assert.deepEqual(errors,[])
    assert.deepEqual(blocked,[])
    assert.deepEqual(failed,[])
    const allowed=new Set(files.map(file=>new URL(file,url).pathname))
    for(const request of requests){
      if(/^(blob|data):/.test(request))continue
      const path=new URL(request).pathname
      assert.ok(path===new URL(url).pathname||allowed.has(path),request)
    }
    assert.doesNotMatch(offline,/npm start|comes with the game/i,'This distribution contains no multiplayer server')
  })
