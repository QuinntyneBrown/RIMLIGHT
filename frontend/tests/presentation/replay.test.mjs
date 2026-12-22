// Traces to: L2-019, L2-023, L2-049, L2-052
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,fixture} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

test('094 — a delayed score replays a retained highlight after the original tape wraps',async()=>{
  const both=await games('ReplayTape HighlightDirector')
  const record=compare(both,g=>{
    const desk=new g.HighlightDirector()
    const {state}=fixture(g)
    for(let tick=1;tick<=741;tick++){
      state.tick=tick
      state.time=tick/60
      state.athletes[0].x=tick/60
      const events=[]
      if(tick===295)events.push({type:'ankles',a:0,b:3,v:.92,tick})
      if(tick===680){
        events.push({type:'score',a:3,b:4,v:2,tick})
        state.phase=g.matchPhases.Scored
      }
      desk.push(1/60,state,events,true)
    }
    const selected=desk.start()
    const sample=g.copyState(state)
    selected.tape.sample(selected.story.moment,sample)
    const clip=selected.tape.between(selected.tape.start,selected.tape.now,[])
    const copy=[sample.tick,sample.athletes[0].x]
    state.athletes[0].x=200
    selected.tape.sample(selected.story.moment,sample)
    assert.deepEqual([sample.tick,sample.athletes[0].x],copy)
    return {story:selected.story,clip,copy,again:desk.start(),recent:desk.tape.count,
      retained:selected.tape===desk.aside,saved:desk.aside.count,capacity:desk.aside.frames}
  })
  assert.equal(record.story.what,'ankles')
  assert.equal(record.recent,300)
  assert.equal(record.capacity,180)
  assert.ok(record.saved>100&&record.retained)
  assert.equal(record.again,null)
  assert.equal(record.clip.length,1)
  assert.equal(record.clip[0].tick,295)
})

function playback(mode){
  const {game:g,app,cfg,view,match,session,state}=window
  const online=mode==='online'
  const skip=mode==='skip'
  const localAudio=[],replayAudio=[],visible=[],buzz=[],tape=[],sampled=[]
  const original=app.input.sample.bind(app.input)
  let elapsed=0,steps=0,notice='',start=-1,end=-1,angle,overrides=0,resets=0
  const rig=g.createAthleteRig(cfg.athletes[0].body)
  const anim=g.createAthleteAnimator(rig,cfg.athletes[0])
  // Keep the preview rig, real camera and tape. Frames submitted to WebGL and all
  // six live poses are covered separately in the seeded full-scene comparison.
  view.tapeView=g.copyState(state)
  view.applySettings(app.profile.settings)
  view.athletes.push({double:{rig,anim},anim:{reset:()=>resets++}})
  view.pose=()=>{}
  view.act=dt=>view.cam.update(dt,view,{x:0,y:0,roll:0,fov:0})
  view.world.render=()=>{}
  view.world.onEvent=()=>{}
  app.audio.onEvent=e=>(view.replaying?replayAudio:localAudio).push(e.type)
  app.audio.update=()=>{}
  app.ui.update=()=>{}
  app.ui.onEvent=e=>visible.push(e.type)
  app.rumble=(_,e)=>buzz.push(e.type)
  session.online=online
  session.advance=()=>{
    state.tick=++steps
    state.time=steps/60
    state.athletes[0].x=Math.sin(steps/60)
    const event={tick:steps,key:'event'+steps,a:0,b:3,x:1,y:2,z:0,k:0,v:1}
    if(steps===304)return [{...event,type:'release'}]
    if(steps===330){
      state.score[0]=2
      state.stats[0].pts=2
      state.stats[1].ast=1
      state.scorer=0
      state.assister=1
      state.phase=online?g.matchPhases.GameOver:g.matchPhases.Scored
      return [{...event,type:'poster'},{...event,type:'score',b:1,v:2},...(online?[{...event,type:'win'}]:[])]
    }
    return []
  }
  match.devices=['kbm','second']
  app.input.sample=(device,context)=>{
    sampled.push([elapsed,device])
    if(device==='second'){
      const pressed=skip&&(elapsed<3||elapsed>=12)
      if(pressed)overrides++
      return {buttons:pressed?g.inputButtons.SHOOT:0}
    }
    return original(device,context)
  }
  const expected=g.actionGlyph(app,'shoot')
  for(let i=0;i<820;i++){
    const replay=view.replaying
    if(replay)elapsed++
    app.time+=1/60
    app.matchFrame(match,1/60)
    if(view.replaying){
      if(!replay){
        start=steps
        notice=app.mark.lastChild.innerHTML
      }
      if(elapsed%12===0)tape.push([view.view.tick,view.play.t,view.play.pace,view.cam.camera.position.toArray()])
    }
    if(replay&&!view.replaying){
      end=steps
      angle=view.cam.stickYaw
      app.matchFrame(match,1/60)
      break
    }
    if(mode==='practice'&&steps>475)break
  }
  return {start,end,steps,elapsed,notice,angle,tape,sampled,overrides,resets,localAudio,replayAudio,
    visible,buzz,reset:view.view===session.view,score:state.score,assist:state.stats[1].ast,
    badge:document.documentElement.classList.contains('replaying'),expected}
}

test('094 — normal playback, held skip, second-seat press, practice suppression and online advancement',async t=>{
  const browser=await launch(t)
  const names=liveNames+' createAthleteRig createAthleteAnimator copyState inputButtons actionGlyph loadMotion'
  for(const mode of ['local','skip','practice','online']){
    const r=await compareBrowser(t,browser,names,async page=>{
      await page.evaluate(mountMatch,{slots:[{athlete:0,team:0,lock:true},{athlete:3,team:1,lock:true}],rules:{practice:mode==='practice'}})
      await page.evaluate(()=>game.loadMotion())
      return page.evaluate(playback,mode)
    })
    assert.equal(r.visible.filter(t=>t==='score').length,1)
    assert.deepEqual(r.buzz,r.visible)
    assert.deepEqual(r.localAudio,r.visible)
    assert.deepEqual(r.score,[2,0])
    assert.equal(r.assist,1)
    assert.ok(r.reset&&!r.badge)
    if(mode==='practice'){
      assert.equal(r.start,-1)
      assert.deepEqual(r.replayAudio,[])
      continue
    }
    assert.ok(r.start>330&&r.resets>=2)
    assert.ok(r.notice.endsWith(' to skip')&&r.notice.startsWith(r.expected))
    assert.ok(r.tape.flat(2).every(Number.isFinite))
    assert.equal(r.steps,r.end+1)
    if(mode==='online')assert.equal(r.end-r.start,r.elapsed)
    if(mode==='local')assert.equal(r.end,r.start)
    if(mode==='skip'){
      assert.equal(r.elapsed,12)
      assert.equal(r.overrides,3)
      assert.equal(r.end,r.start+1)
      assert.deepEqual(r.sampled.at(-1),[12,'second'])
    }else {
      assert.ok(r.elapsed>90)
      assert.equal(r.replayAudio.filter(t=>t==='score').length,1)
    }
  }
})

