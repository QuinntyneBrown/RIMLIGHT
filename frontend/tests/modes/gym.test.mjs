// Traces to: L2-005, L2-022, L2-036, L2-037, L2-056
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {press,launch} from '../support/browser.mjs'
import {frames,ready,route,select,control} from '../support/menus.mjs'
import {compareMenus} from '../support/routes.mjs'
import {games,fixture,seat} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'

test('105 — change player and court, remember only the player and fall back from a missing custom',async t=>{
  const r=await compareMenus(t,async page=>{
    const shoot=async()=>{
      await select(page,'gym')
      await select(page,'court')
      return [(await control(page,'who').locator('b').textContent()),await control(page,'where').locator('.m-opt-v b').textContent()]
    }
    const before=await shoot()
    await select(page,'who')
    await select(page,'a:turnstile')
    await control(page,'where').locator('.m-opt-v b').click()
    await frames(page)
    await page.evaluate(()=>{app.startLocal=setup=>{window.setup=setup}})
    await select(page,'go')
    const setup=await page.evaluate(()=>window.setup)
    const saved=await page.evaluate(()=>localStorage.getItem('rimlight.gym'))
    const reload=async()=>{
      await page.reload()
      await ready(page)
      await route(page,'menu')
      return shoot()
    }
    const restored=await reload()
    await page.evaluate(()=>localStorage.setItem('rimlight.gym','custom-missing'))
    const missing=await reload()
    return {before,setup,saved,restored,missing}
  })
  assert.deepEqual(r.before.map(x=>x.toLowerCase()),['lanes','the underline'])
  assert.equal(r.setup.mode,'practice')
  assert.ok(r.setup.rules.practice)
  assert.equal(r.setup.court,'nineclouds')
  assert.deepEqual(r.setup.home,['turnstile','laststop','express'])
  assert.equal(r.saved,'turnstile')
  assert.deepEqual(r.restored.map(x=>x.toLowerCase()),['turnstile','the underline'])
  assert.deepEqual(r.missing,r.before)
})

test('105 — all nine guide pages use the current binding and wrap in either direction',async t=>{
  const r=await compareMenus(t,async page=>{
    await page.evaluate(()=>{
      const bindings=app.input.getBindings()
      bindings.kbm.shoot=['KeyZ']
      app.updateSettings({bindings})
    })
    await select(page,'gym')
    await select(page,'moves')
    const tab=()=>page.locator('.moves-rail .on').textContent()
    const pages=[]
    for(let i=0;i<9;i++){
      pages.push({title:await tab(),commands:await page.locator('.moves-rows .moves-press').allTextContents(),
        names:await page.locator('.moves-rows .m-opt-k').allTextContents()})
      await press(page,'e')
    }
    const first=await tab()
    await press(page,'q')
    const last=await tab()
    await press(page,'Escape')
    await frames(page)
    return {pages,first,last,closed:await page.locator('.moves-rail').count()===0}
  })
  assert.equal(new Set(r.pages.map(p=>p.title)).size,9)
  assert.equal(r.pages[0].title,r.first)
  assert.equal(r.pages[8].title,r.last)
  assert.ok(r.pages.every(p=>p.names.length&&p.commands.length===p.names.length))
  assert.match(r.pages[1].commands[0],/Z/)
  assert.ok(r.closed)
})

test('105 — practice passes 21 without a running clock, victory or result event',async()=>{
  const both=await games('releaseBall scoreBasket holdBall')
  const r=compare(both,g=>{
    const {state,context,athletes,events,ball}=fixture(g,{slots:[seat()]},{practice:true})
    state.poss=0
    state.score[0]=21
    g.holdBall(context,athletes[0])
    g.releaseBall(context,g.ballModes.Shot,0)
    ball.worth=2
    g.scoreBasket(context,1)
    return {score:state.score,clock:state.shotClock,winner:state.winner,won:events.some(e=>e.type==='win')}
  })
  assert.deepEqual(r,{score:[23,0],clock:0,winner:-1,won:false})
})

test('105 — closing Moves from a practice pause leaves the game paused and career untouched',async t=>{
  const browser=await launch(t)
  const [,source]=await subjects(t,liveNames)
  const {page,errors,blocked}=await loadSubjects(browser,source)
  await page.evaluate(mountMatch,{rules:{practice:true}})
  const r=await page.evaluate(async()=>{
      const {app,match,view,session,ui}=window
      match.mode='practice'
      session.setPaused=v=>session.frozen=v
      const update=async()=>{
        await Promise.resolve()
        app.input.update(1/60)
        app.ui.update(1/60,view)
        await new Promise(r=>requestAnimationFrame(r))
      }
      view.cam.snap(view)
      app.ui.loading(1,'')
      app.emit()
      app.pause(true)
      await update()
      ui.querySelector('.ps [data-f="moves"]').click()
      await update()
      const pages=ui.querySelectorAll('.moves-rail button').length
      ui.querySelectorAll('.moves-rail button')[1].click()
      await update()
      const shooting=ui.querySelector('.moves-rail .on').textContent
      for(const type of ['keydown','keyup']){
        window.dispatchEvent(new KeyboardEvent(type,{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))
        await update()
      }
      app.record(match)
      return {pages,shooting,closed:!ui.querySelector('.moves-rail')&&!!ui.querySelector('.ps'),frozen:session.frozen,paused:match.paused,games:app.profile.records.games}
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
  assert.deepEqual(r,{pages:9,shooting:'Shooting',closed:true,frozen:true,paused:true,games:0})
})

