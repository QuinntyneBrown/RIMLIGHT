// Traces to: L2-001, L2-002, L2-003, L2-057, L2-058, L2-066
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {dev,launch,press,serve,waitForText} from '../support/browser.mjs'
import {referencePath} from '../../tools/reference/fixture.mjs'
import {menuPage,control,route,frames} from '../support/menus.mjs'

const current=page=>page.evaluate(()=>[app.ui.ctx.nav.stack.map(r=>r.name),document.activeElement?.dataset.f])

// Issue 133 adds Controller to the six choices in the supplied export.
async function navigation(browser,url,extra=[]) {
  const {page,errors}=await menuPage(browser,url)
  try {
    const observed=[]
    await page.evaluate(()=>{
      const squad=app.roster.slice(0,4).map(a=>a.id)
      app.updateProfile({name:'Rae',circuit:{squad,active:squad.slice(0,3),beaten:['underline'],difficulty:2,finished:false}})
      app.ui.ctx.nav.back()
      dispatchEvent(new PageTransitionEvent('pagehide'))
    })
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage['rimlight.profile.v1']).name),'Rae')
    assert.deepEqual(await current(page),[['title'],undefined])
    await route(page,'menu')
    const choices=await page.locator('.menu [data-f]').evaluateAll(nodes=>nodes.map(n=>n.dataset.f))
    assert.deepEqual(choices,['pickup','afterhours','online','gym','locker',...extra,'settings'])
    await press(page,'ArrowDown')
    await waitForText(page,/1 of 10 lit/,4000)
    observed.push(await current(page))
    await control(page,'settings').hover()
    await frames(page)
    observed.push(await current(page))
    await press(page,'Enter')
    await waitForText(page,/everything/,4000)
    observed.push(await current(page))
    await press(page,'Escape')
    await waitForText(page,/afterhours/,4000)
    observed.push(await current(page))
    await page.evaluate(()=>app.ui.ctx.nav.to('not-mounted'))
    await frames(page)
    observed.push(await current(page))
    assert.deepEqual(observed.slice(0,3),[
      [['title','menu'],'afterhours'],[['title','menu'],'settings'],[['title','menu','settings'],'master']
    ])
    assert.deepEqual(observed.at(-1)[0],['title','menu'])
    await page.touchscreen.tap(2,2)
    assert.ok(await page.locator('#ui.touch').count())
    await press(page,'Escape')
    assert.equal(await page.locator('#ui.touch').count(),0)
    await waitForText(page,/hit the breaker/,4000)
    for(const [width,height] of [[390,844],[720,900],[721,900]]) {
      await page.setViewportSize({width,height})
      const turn=await page.locator('.m-turn').isVisible()
      assert.equal(turn,width<=720)
      observed.push(turn)
    }
    assert.deepEqual(errors,[])
    return observed
  } finally {await page.close()}
}

test('016–018 — menu stack, saved campaign, pagehide, pointer, keys, touch and portrait cutoff',async t=>{
  const browser=await launch(t)
  const expected=await navigation(browser,await serve(t,referencePath()))
  assert.deepEqual(await navigation(browser,await dev(t),['controller']),expected)
})

test('017 — replacing the UI releases the old layers, input subscriptions and window handlers',async t=>{
  const {page,errors}=await menuPage(await launch(t),await dev(t))
  const counts=()=>page.evaluate(()=>[app.listeners.size,app.input.listeners.size,
    ...['.m-menus','.m-turn','.m-over','.title'].map(selector=>document.querySelectorAll(selector).length)])
  await frames(page,8)
  const before=await counts()
  assert.deepEqual(before.slice(2),[1,1,1,1])
  for(let i=0;i<2;i++){
    await page.evaluate(async()=>{
      const {mountUiWithLoadingScreen}=await import('/src/ui/routes.js')
      app.ui=mountUiWithLoadingScreen(document.getElementById('ui'),app)
      app.ui.loading(1,'')
    })
    await frames(page,8)
    assert.deepEqual(await counts(),before)
  }
  await press(page,'Enter')
  assert.deepEqual(await page.evaluate(()=>cues.filter(cue=>cue==='breaker')),['breaker'])
  await page.evaluate(()=>{app.ui.dispose();app.ui.dispose()})
  assert.deepEqual((await counts()).slice(2),[0,0,0,0])
  assert.deepEqual(errors,[])
})

test('018 — one held controller confirmation consumes an invite and application failures match',async t=>{
  const browser=await launch(t)
  const results=[]
  for(const url of [await serve(t,referencePath()),await dev(t)]) {
    const {page,errors,blocked}=await menuPage(browser,url,{initial:{name:'Mel'},invite:'cD-fG'})
    try {
      await page.evaluate(()=>pads.push({index:0,id:'Standard pad',mapping:'standard',connected:true,
        buttons:Array(17).fill(0),axes:[0,0,0,0]}))
      await frames(page)
      await page.evaluate(()=>{pads[0].buttons[0]=1})
      await page.waitForFunction(()=>window.joins.length>0,undefined,{timeout:5000})
      await frames(page,6)
      assert.deepEqual(await page.evaluate(()=>[joins,cues.filter(cue=>cue==='breaker'),app.ui.ctx.nav.route.name]),
        [[['CDFG','Mel']],['breaker'],'online'])
      assert.deepEqual(errors,[])
      assert.deepEqual(blocked,[])
    }finally{await page.close()}
    const failure=await menuPage(browser,url,{reject:true})
    const message=await failure.page.locator('#stop').innerText()
    assert.match(message,/could not finish loading/i)
    results.push(message)
    assert.deepEqual(failure.errors,[])
    await failure.page.close()
  }
  assert.equal(results[1],results[0])
})

