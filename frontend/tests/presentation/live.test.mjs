// Traces to: L2-015, L2-018, L2-019, L2-021, L2-022, L2-050, L2-051, L2-055, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'
import {installCapture,compareFrame} from '../support/court-images.mjs'
import {liveNames} from '../support/live.mjs'

async function boot(){
  // Use the real silent clock. AudioContext.currentTime advances while shader compilation
  // waits on the driver, so a live output device would defeat identical replay timing.
  window.AudioContext=undefined
  let seed=8172
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  const canvas=document.body.appendChild(document.createElement('canvas'))
  const root=document.body.appendChild(document.createElement('div'))
  const app=window.app=new game.GameApplication(canvas,root)
  app.updateSettings({quality:'low',frameRate:'max',replays:false})
  app.stage.prepare=async()=>{} // Menu stage has separate cold start coverage.
  app.photograph=()=>{}
  const frame=requestAnimationFrame.bind(window)
  const pending=window.pending=[]
  window.requestAnimationFrame=callback=>{
    if(callback!==app.frame)return frame(callback)
    return pending.push(callback)
  }
  window.progress=[]
  const loading=app.ui.loading.bind(app.ui)
  app.ui.loading=(fraction,...args)=>{
    progress.push(fraction)
    loading(fraction,...args)
  }
  await app.boot()
}

async function runMatch(second){
  const {app,game:g,capture,pending}=window
  const {shot,gfx}=capture
  const cfg=g.validateMatchConfig({seed:77,court:'underline',slots:[],athletes:g.roster.slice(0,6),rules:{...g.defaultRules}})
  const frames=[],events=[],scoreboard=[]
  const {world}=app
  progress.length=0
  let buildSeed=320
  Math.random=()=>((buildSeed=Math.imul(1664525,buildSeed)+1013904223>>>0)/2**32)
  // The first scene rehearses up to five simulated seconds with a wall-clock
  // deadline. Give both builds the full rehearsal before starting the RAF clock
  // so shader compilation speed cannot change the opening pose or camera.
  const realtime=performance.now.bind(performance)
  let now=second?20000:4000
  performance.now=()=>now
  if(!await app.open('pickup',null,[],()=>g.createLocalSession(cfg,[]),cfg))throw Error('Cannot open Underline '+app.slip.textContent)
  const {view,session}=app.live
  const render=world.render.bind(world)
  const state=session.view
  const names=()=>world.scene.children.map(o=>o.name).filter(n=>['ball','vfx','athlete'].includes(n))
  const actors=names()
  const hoops=world.court.hoops.hoops.length
  const delivered=app.audio.onEvent.bind(app.audio)
  app.audio.onEvent=event=>{
    if(['tip','pass','catch','score','inbound'].includes(event.type))events.push({type:event.type,tick:event.tick,a:event.a,b:event.b})
    delivered(event)
  }
  // Run every simulation and scene step. Submit full GPU draws for event frames only.
  let count=0
  world.render=(...args)=>{
    count++
    world.scene.updateMatrixWorld(true)
    const action=events.find(e=>e.tick>=state.tick-1&&!frames.some(f=>f.label===e.type))
    const label=count===1?'start':action?.type
    if(!label||frames.some(f=>f.label===label))return
    const pixels=shot(()=>render(...args))
    const points=state.athletes.map(a=>[a.x,a.y,a.z])
    frames.push({label,beat:app.audio.beat.phase,points,pixels,tick:state.tick,ball:view.ballPos.toArray(),
      transforms:view.athletes.map(({model})=>model.rig.bones.head.matrixWorld.toArray()),
      camera:view.camera.matrixWorld.toArray(),phase:state.phase,poss:state.poss,
      name:world.court.id,score:[...state.score],clock:state.shotClock})
    scoreboard.push({clock:world.facts.shotClock,score:[...world.facts.score]})
  }
  // Isolate the visual stream from random UUIDs allocated while loading. The game
  // simulation has its own seed and advances through the normal application frame.
  let random=77
  Math.random=()=>((random=Math.imul(1664525,random)+1013904223>>>0)/4294967296)
  // Before an audio gesture the crowd takes its beat from performance.now(). Drive
  // that clock from the same timeline as RAF so loading speed cannot move the spectators.
  app.asked=app.last=now
  for(let i=0;i<680;i++){
    if(pending.length!==1)throw Error('Expected one active application loop')
    now+=1000/60
    pending.shift()(now)
    if(frames.some(f=>f.label==='inbound')||second&&count>=3)break
  }
  performance.now=realtime
  world.render=render
  app.audio.onEvent=delivered
  app.close()
  return {actors,hoops,frames,events,scoreboard,callbacks:pending.length,remaining:names(),count,progress:[...progress],gpu:gfx.quality}
}

test('091 — six athletes, toss, pass, goal, inbound, court overlay and second match on one loop',{timeout:360000},async t=>{
  const browser=await launch(t)
  const both=[]
  const names=liveNames+' Graphics PerspectiveCamera createLocalSession prepareSceneShaders'
  for(const group of await subjects(t,names)){
    const {page,errors,blocked,requests}=await loadSubjects(browser,group,{viewport:{width:768,height:448}})
    try{
      const violations=[]
      if(!group.reference){
        await page.route(/\/(?:legacy\/|assets\/[^/]*-[\w-]{8}\.js)/,route=>{
          violations.push(route.request().url())
          return route.abort()
        })
      }
      for(const file of group.reference?['assets/index-D04asImT.css','assets/base-BoHeUaGz.css']:['src/assets/game.css','src/assets/court.css']){
        await page.addStyleTag({url:group.url+file})
      }
      await page.evaluate(()=>Promise.all([document.fonts.load('900 60px "Archivo Variable"'),document.fonts.ready]))
      await page.evaluate(boot)
      await page.evaluate(installCapture,true)
      const runs=[]
      for(const second of [false,true]){
        const result=await page.evaluate(runMatch,second)
        const {actors,frames,hoops,progress,events}=result
        assert.equal(hoops,2)
        assert.equal(actors.filter(n=>n==='athlete').length,6)
        assert.equal(actors.length,8)
        assert.equal(result.callbacks,1)
        assert.deepEqual(result.remaining,[])
        assert.equal(progress[0],.02)
        assert.equal(progress.at(-1),1)
        assert.ok(progress.length>=10)
        if(!second){
          for(const event of ['tip','pass','score','inbound'])assert.ok(events.some(e=>e.type===event),event)
          assert.ok(frames.some(f=>f.label==='inbound'))
          assert.ok(frames.at(-1).score.some(s=>s>0))
          assert.notDeepEqual(frames[0].points,frames.at(-1).points)
          assert.deepEqual(frames.map(f=>({score:f.score,clock:f.clock})),result.scoreboard)
        }
        runs.push(result)
      }
      assert.deepEqual(violations,[])
      if(!group.reference)assert.ok(!requests.some(url=>url.includes('/legacy/')))
      assert.deepEqual(errors,[])
      assert.deepEqual(blocked,[])
      both.push(runs)
    }finally{await page.close()}
  }
  if(process.env.FRAME_TRACE)(await import('node:fs')).writeFileSync(process.env.FRAME_TRACE,JSON.stringify(both))
  for(const [index,run] of both[1].entries()){
    const expected=both[0][index]
    assert.equal(run.frames.length,expected.frames.length)
    run.frames.forEach((frame,i)=>{
      compareFrame(frame.pixels,expected.frames[i].pixels,frame.label)
      delete frame.pixels
      delete expected.frames[i].pixels
    })
    assert.deepEqual(run,expected)
    t.diagnostic(run.count+' frames, '+run.frames.map(f=>f.label+' at tick '+f.tick).join(', '))
  }
})

