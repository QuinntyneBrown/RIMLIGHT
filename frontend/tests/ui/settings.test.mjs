// Traces to: L2-054, L2-055, L2-056, L2-057, L2-060
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCustomAthlete} from '../../src/catalog/validation.js'
import {roster} from '../../src/catalog/roster.js'
import {dev,launch,press,serve,waitForText} from '../support/browser.mjs'
import {referencePath} from '../../tools/reference/fixture.mjs'
import {menuPage,control,route,frames,select,ready} from '../support/menus.mjs'

const profile=page=>page.evaluate(()=>app.profile)
async function tab(page,text) {
  await page.locator('button.m-tab').filter({hasText:text}).click()
  await frames(page)
}
async function hover(page,id) {
  await control(page,id).hover()
  await frames(page)
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.f),id)
}
async function settings(browser,url) {
  const squad=roster.slice(0,4).map(a=>a.id)
  const initial={name:'Nova',tutorialDone:true,records:{wins:8,games:11},
    circuit:{squad,active:squad.slice(0,3),beaten:['underline'],difficulty:2,finished:false},
    customs:[createCustomAthlete('custom-nova')]}
  const {page,errors}=await menuPage(browser,url,{initial})
  page.setDefaultTimeout(6000)
  try {
    const before=await profile(page)
    assert.equal(before.customs.length,1)
    assert.equal(before.records.wins,8)
    await route(page,'menu')
    await select(page,'settings')
    await waitForText(page,/everything/,4000)
    await press(page,'ArrowLeft')
    assert.equal((await profile(page)).settings.volumes.master,.95)
    await tab(page,'Picture')
    assert.equal(await control(page,'full').count(),0)
    for(const id of ['calm','alt']) {
      await hover(page,id)
      await press(page,'ArrowRight')
    }
    assert.equal(await page.locator('html.alt-lights #ui.calm').count(),1)
    await tab(page,'Game')
    await hover(page,'size')
    for(const [key,count,scale] of [['ArrowLeft',4,.85],['ArrowRight',14,1.5]]) {
      for(let i=0;i<count;i++)await press(page,key)
      assert.equal((await profile(page)).settings.hudScale,scale)
      assert.equal(await page.evaluate(()=>Number(document.documentElement.style.getPropertyValue('--hud-scale'))),scale)
      assert.match(await control(page,'size').innerText(),new RegExp(String(scale*100)))
    }
    await tab(page,'Controls')
    await hover(page,'kind')
    await press(page,'ArrowRight')
    await waitForText(page,/no pad here yet/i,4000)
    await press(page,'ArrowLeft')
    await hover(page,'b:up:0')
    await press(page,'f')
    await waitForText(page,/Up needs at least one/,4000)
    assert.deepEqual(await page.evaluate(()=>app.input.getBindings().kbm.up),['KeyW'])
    await select(page,'b:shoot:2')
    await waitForText(page,/Press a key/,4000)
    await press(page,'y')
    await waitForText(page,/Y is Shoot now/i,4000)
    const changed=await profile(page)
    assert.ok(changed.settings.bindings.kbm.shoot.includes('KeyY'))
    await tab(page,'Credits')
    await waitForText(page,/engine room/i,4000)
    // Let the browser deliver pagehide. The previous test also dispatches it before debounce.
    await page.reload()
    await ready(page)
    assert.deepEqual(await profile(page),changed)
    await route(page,'settings')
    await tab(page,'Game')
    await select(page,'reset')
    await select(page,'no')
    assert.deepEqual(await profile(page),changed)
    await select(page,'reset')
    await select(page,'yes')
    assert.deepEqual(await profile(page),before)
    assert.deepEqual(await page.evaluate(()=>app.input.getBindings()),await page.evaluate(()=>app.input.defaultBindings()))
    assert.deepEqual(errors,[])
    return {before,changed}
  } finally{await page.close()}
}
test('013, 019 — persistent tabs, binding warnings, scoreboard limits and cancellable settings-only reset',async t=>{
  const browser=await launch(t)
  const expected=await settings(browser,await serve(t,referencePath()))
  assert.deepEqual(await settings(browser,await dev(t)),expected)
})
test('019 — the pause settings drawer omits full-screen credits and profile editing',async t=>{
  const {page,errors}=await menuPage(await launch(t),await dev(t))
  await page.evaluate(async()=>{
    const {pauseActions}=await import('/src/ui/match/pause/actions.js')
    pauseActions.settings()
  })
  const drawer=page.locator('.settings.on-match')
  await drawer.waitFor({timeout:3000})
  assert.deepEqual(await drawer.locator('.m-tab').allTextContents(),['Sound','Picture','Game','Controls'])
  await tab(page,'Game')
  assert.equal(await control(page,'name').count(),0)
  await press(page,'Escape')
  assert.equal(await drawer.count(),0)
  assert.deepEqual(errors,[])
})

