// Traces to: L2-035, L2-036, L2-056, L2-057
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compare,pair} from '../support/modules.mjs'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

function runLesson(g,defense=false){
  const starts=[],cues=[],prompts=[]
  const app={audio:{ui:cue=>cues.push(cue)},profile:{name:'Mel'},input:{active:{id:'kbm',kind:'kbm'}},
    startLocal:setup=>starts.push(setup),match:{paused:false}}
  const state={phase:g.matchPhases.Live,poss:defense?1:0,slots:[{athlete:0}],athletes:[{x:0,z:0}],volt:[0,0]}
  const scene={cfg:{slots:[{team:0}],rules:{practice:!defense}},view:state}
  const lesson=new g.LessonController(app,{},()=>starts.push('graduated'))
  const display=lesson.show.bind(lesson)
  lesson.show=nudge=>{
    display(nudge)
    prompts.push([lesson.steps[lesson.i].id,lesson.done,nudge??'',lesson.ours])
  }
  const update=dt=>lesson.update(dt,scene)
  update(0)
  return {lesson,app,state,update,starts,cues,prompts}
}

test('106 — eleven objectives, interceptions never count, two completed passes, transition and graduation timers',async()=>{
  const both=await pair('LessonController matchPhases')
  const result=compare(both,g=>{
    const real=setTimeout,alarms=[]
    globalThis.setTimeout=(fn,ms)=>{alarms.push({fn,ms})}
    try{
      const {lesson,state,update,prompts,cues,starts}=runLesson(g)
      const event=(type,a=0,b=-1,k=0,v=1)=>lesson.onEvent({type,a,b,k,v})
      const steps=[]
      const next=()=>{
        steps.push([lesson.steps[lesson.i].id,lesson.done,lesson.rest])
        update(1.16)
      }
      for(let i=0;i<32;i++){
        state.athletes[0].x+=.4
        update(1/60)
      }
      next()
      state.athletes[0].sprinting=true
      for(let i=0;i<99;i++)update(1/60)
      next()
      event('release')
      event('dunk')
      next()
      for(let i=0;i<2;i++){
        event('pass')
        event('intercept',3,0)
      }
      const failed=lesson.done
      event('pass')
      event('catch',1,0)
      event('pass',1)
      event('catch',2,1)
      next()
      for(const count of [1,2,3])event('trick',0,-1,0,count)
      next()
      event('dunk')
      next()
      event('oop',2,1)
      next()
      state.volt[0]=1
      update(.05)
      const full=lesson.done
      event('lightsOut')
      next()
      alarms[0].fn()
      const defense=runLesson(g,true)
      defense.state.athletes[0].stance=true
      for(let i=0;i<126;i++)defense.update(1/60)
      const stop=type=>{
        const controller=defense.lesson
        if(type)controller.onEvent({type,a:0,b:3})
        steps.push([controller.steps[controller.i].id,controller.done,controller.rest])
        defense.update(1.16)
      }
      stop()
      stop('steal')
      stop('block')
      alarms[1].fn()
      return {failed,full,steps,prompts,cues,starts,graduation:defense.starts,delays:alarms.map(a=>a.ms)}
    }finally{globalThis.setTimeout=real}
  })
  assert.equal(result.failed,0)
  assert.equal(result.full,4)
  assert.deepEqual(result.steps.map(([name,n])=>[name,n]),[['move',4],['turbo',3],['shoot',2],['pass',2],['trick',3],['dunk',1],['lob',1],['lights',5],['stance',3],['steal',1],['block',1]])
  assert.ok(result.steps.every(s=>s[2]===1.15))
  assert.deepEqual(result.delays,[1900,2600])
  assert.equal(result.starts[0].rules.practice,false)
  assert.deepEqual(result.graduation,['graduated'])
})

test('106 — pause, possession and the strictly greater than 26/95 and 13/42 second help thresholds',async()=>{
  const both=await pair('LessonController matchPhases')
  for(const defense of [false,true]){
    const r=compare(both,g=>{
      const {app,lesson,state,prompts,update}=runLesson(g,defense)
      app.match.paused=true
      update(120)
      app.match.paused=false
      if(defense){
        state.poss=0
        update(.6)
        update(68)
      }
      const excluded=lesson.t
      state.poss=defense?1:0
      const [hint,max]=defense?[13,42]:[26,95]
      update(hint)
      const early=prompts.at(-1)[2]
      update(.125)
      const text=prompts.at(-1)[2]
      update(max-hint-.125)
      const waiting=lesson.rest===0
      update(.125)
      return {excluded,early,text,waiting,rest:lesson.rest}
    })
    assert.equal(r.excluded,0)
    assert.equal(r.early,'')
    assert.ok(r.text.length>10)
    assert.ok(r.waiting&&r.rest===1.15)
  }
})

test('106 — leaving the lesson keeps it pending, finishing records graduation and unlocks the Pick-up shortcut',async t=>{
  const browser=await launch(t)
  for(const finish of [false,true]){
    const r=await compareBrowser(t,browser,liveNames,async page=>{
      await page.evaluate(mountMatch,{rules:{practice:true}})
      return page.evaluate(async finish=>{
        const {app,match,session,state,cfg,view,ui}=window
        session.dispose=()=>{}
        view.dispose=()=>{}
        app.ui.ctx.nav.go({name:'gym'})
        match.mode='tutorial'
        app.audio.playMusic=()=>{}
        app.ui.loading(1,'')
        app.emit()
        view.cam.snap(view)
        app.ui.update(.05,view)
        await new Promise(r=>requestAnimationFrame(r))
        if(finish)app.ui.results(state,cfg,'tutorial')
        else app.quit()
        app.flush()
        const frame=async()=>new Promise(r=>requestAnimationFrame(r))
        await frame()
        await frame()
        const play=ui.querySelector('.gym [data-f="play"]')
        const finished=JSON.parse(localStorage.getItem('rimlight.profile.v1')).tutorialDone
        const before=app.ui.ctx.nav.route.name
        play?.click()
        await frame()
        return {finished,before,shortcut:!!play,after:app.ui.ctx.nav.route.name,records:app.profile.records.games}
      },finish)
    })
    assert.equal(r.finished,finish)
    assert.equal(r.shortcut,finish)
    assert.equal(r.records,0)
    if(finish)assert.deepEqual([r.before,r.after],['gym','draft'])
  }
})

