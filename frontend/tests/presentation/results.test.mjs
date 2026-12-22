// Traces to: L2-006, L2-022, L2-023, L2-049, L2-053
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

async function finishGame(skip){
  const {app,session,state,match,cfg,game:g,view,ui}=window
  const setup=match.setup={mode:'quick',court:cfg.court,rules:cfg.rules,humans:[{team:0,device:'kbm'}],
    home:cfg.athletes.slice(0,3).map(a=>a.id),away:cfg.athletes.slice(3).map(a=>a.id)}
  let disposed=0, records=0, buttons=0
  session.dispose=()=>disposed++
  match.mode='quick'
  // No athlete meshes in this fixture. Reset, tape, camera and routing stay real.
  view.frame=()=>[]
  view.pose=()=>{}
  app.input.sample=()=>({...g.neutralCommand,buttons})
  const music=[]
  app.audio.playMusic=track=>music.push(track)
  const update=app.updateProfile.bind(app)
  app.updateProfile=patch=>{if(patch.records)records++;update(patch)}
  let now=5000
  performance.now=()=>now
  app.ui.loading(1,'')
  app.emit()
  view.cam.snap(view)
  app.ui.update(.05,view)
  view.tally.lightsOut=[2,1]
  view.tally.bestRun=[11,4]
  state.score=[15,0]
  state.winner=0
  state.phase=g.matchPhases.GameOver
  Object.assign(state.stats[0],{pts:15,dunks:4,ankles:3,fgm:14,fga:18,twom:1,twoa:2})
  const timings=[]
  const step=dt=>{
    app.matchFrame(match,dt)
    timings.push([match.over,match.reported,records])
  }
  if(skip){
    buttons=g.inputButtons.SHOOT
    step(2.5)
    step(.01)
    step(.01)
    buttons=0
    step(.01)
    buttons=g.inputButtons.PASS
    step(.01)
  }else{
    step(4.6)
    step(.01)
  }
  step(.1)
  step(.1)
  await Promise.resolve()
  const click=async id=>{
    ui.querySelector('.rs [data-f="'+id+'"]').click()
    await Promise.resolve()
  }
  const sheet=()=>ui.querySelector('.rs-sheet').textContent
  const headline=ui.querySelector('.rs').textContent
  const choices=Array.from(ui.querySelectorAll('.rs-go [data-f]'),el=>el.textContent)
  const pages=[sheet()]
  for(const page of ['numbers','front','numbers']){
    await click('page-'+page)
    pages.push(sheet())
  }
  now+=699
  await click('rematch')
  const locked=!ui.querySelector('.rs.is-out')
  now+=2
  const reset=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No rematch')),2500)
    const release=app.onChange(()=>{
      if(match.session!==session){
        clearTimeout(timer)
        release()
        resolve()
      }
    })
  })
  await click('rematch')
  await reset
  app.flush()
  return {timings,music,locked,headline,choices,pages,records,disposed,
    saved:JSON.parse(localStorage.getItem('rimlight.profile.v1')).records,
    kept:match.setup===setup&&match.view===view,seed:cfg.seed!==match.session.cfg.seed,
    score:view.view.score,tick:view.view.tick,tally:view.tally,reported:match.reported,over:match.over,
    overlay:!!ui.querySelector('.rs')}
}

test('096 — a 15–0 shutout shows two repeatable pages, settles once and resets the same setup after the guard',async t=>{
  const browser=await launch(t)
  for(const skip of [false,true]){
    const r=await compareBrowser(t,browser,liveNames+' neutralCommand inputButtons',async page=>{
      await page.evaluate(mountMatch)
      return page.evaluate(finishGame,skip)
    })
    assert.equal(r.timings.findIndex(([,reported])=>reported),skip?4:1)
    assert.equal(r.timings[0][0],skip?2.5:4.6)
    assert.equal(r.pages[0],r.pages[2])
    assert.equal(r.pages[1],r.pages[3])
    assert.match(r.pages[0],/CANNONBALL/i)
    assert.match(r.pages[1],/LIFEGUARDS15.*CANNONBALL15.*THIRD RAIL0.*EXPRESS0/)
    assert.match(r.headline,/LIFEGUARDS.*THIRD RAIL/)
    assert.deepEqual(r.choices,['Run it back','Change crews','Walk home'])
    assert.equal(r.records,1)
    assert.equal(r.music.filter(t=>t==='results').length,1)
    assert.deepEqual(r.saved,{games:1,wins:1,points:15,dunks:4,ankles:3,lightsOut:2,bestRun:11})
    assert.ok(r.locked&&r.kept&&r.seed&&!r.reported&&!r.overlay)
    assert.deepEqual([r.disposed,r.over,r.tick],[1,0,0])
    assert.deepEqual(r.score,[0,0])
    assert.deepEqual(r.tally,{lightsOut:[0,0],bestRun:[0,0]})
  }
})

test('096 — count each locally represented side once and exclude practice, lessons and spectators',async t=>{
  const browser=await launch(t)
  const rows=await compareBrowser(t,browser,liveNames+' emptyRecords',async page=>{
    await page.evaluate(mountMatch,{slots:[{athlete:0,team:0,lock:true},{athlete:1,team:0,lock:true},{athlete:3,team:1,lock:false}]})
    return page.evaluate(()=>{
      const {app,state,game:g,match,view,session}=window
      state.winner=0
      view.tally.lightsOut=[2,4]
      view.tally.bestRun=[6,8]
      state.stats.forEach((row,i)=>Object.assign(row,{pts:i+1,dunks:i===0?1:0,ankles:i===4?2:0}))
      return [['practice',[0]],['tutorial',[0]],['online',[]],['quick',[0,1]],['online',[2]],['quick',[0,1,2]]].map(([mode,slots])=>{
        app.profile.records=g.emptyRecords()
        session.localSlots=slots
        app.record({...match,mode})
        return app.profile.records
      })
    })
  })
  for(const row of rows.slice(0,3))assert.ok(Object.values(row).every(v=>!v))
  assert.deepEqual(rows[3],{games:1,wins:1,points:6,dunks:1,ankles:0,lightsOut:2,bestRun:6})
  assert.deepEqual(rows[4],{games:1,wins:0,points:15,dunks:0,ankles:2,lightsOut:4,bestRun:8})
  assert.deepEqual(rows[5],{games:1,wins:0,points:21,dunks:1,ankles:2,lightsOut:6,bestRun:8})
})

