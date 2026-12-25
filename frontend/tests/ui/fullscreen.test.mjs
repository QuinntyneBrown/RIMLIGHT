// Traces to: L2-055
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dev,launch,press} from '../support/browser.mjs'
import {control,frames,menuPage,route} from '../support/menus.mjs'
import {button} from '../support/routes.mjs'

const isFull=page=>page.evaluate(()=>document.fullscreenElement!==null)
const until=(page,full)=>page.waitForFunction(full=>(document.fullscreenElement!==null)===full,full)
const label=async(page,text)=>{
  await frames(page)
  assert.equal((await control(page,'fullscreen').textContent()).trim(),text)
}
const focused=page=>page.evaluate(()=>document.activeElement?.dataset.f)

// The real pause layer over the menu, without preparing a 3D match.
async function openPause(page){
  await page.evaluate(async()=>{
    const {PauseController}=await import('/src/ui/match/pause/menu.js')
    const host=document.querySelector('#ui').appendChild(document.createElement('div'))
    window.pauseMenu=new PauseController(host,{app})
    window.pauses=[]
    app.pause=value=>window.pauses.push(value)
    pauseMenu.show({view:{score:[4,2]},localAthletes:[0],cfg:{athletes:app.roster.slice(0,6),slots:[],rules:{practice:true}}},[])
  })
  await frames(page)
}

test('135 — the main menu button enters and leaves full screen and follows the browser',async t=>{
  const browser=await launch(t),url=await dev(t)
  const {page,errors}=await menuPage(browser,url,{fullscreen:true})
  page.setDefaultTimeout(6000)
  await route(page,'menu')
  await label(page,'Full screen')
  await control(page,'fullscreen').click()
  await until(page,true)
  await label(page,'Exit full screen')
  await control(page,'fullscreen').click()
  await until(page,false)
  await label(page,'Full screen')

  // Keyboard: right reaches the button and left returns to the word it came from.
  await control(page,'gym').hover()
  await press(page,'ArrowRight')
  assert.equal(await focused(page),'fullscreen')
  await press(page,'Enter')
  await until(page,true)
  // Esc and other browser controls end full screen without going through the button.
  await page.evaluate(()=>document.exitFullscreen())
  await until(page,false)
  await label(page,'Full screen')
  await press(page,'ArrowLeft')
  assert.equal(await focused(page),'gym')

  // The Settings row reports the same state.
  await control(page,'fullscreen').click()
  await until(page,true)
  await route(page,'settings')
  await page.locator('button.m-tab').filter({hasText:'Picture'}).click()
  assert.match(await control(page,'full').innerText(),/On/i)
  assert.deepEqual(errors,[])
})

test('135 — the pause screen has the button and keeps the game paused',async t=>{
  const browser=await launch(t),url=await dev(t)
  const {page,errors}=await menuPage(browser,url,{fullscreen:true})
  page.setDefaultTimeout(6000)
  await route(page,'menu')
  await openPause(page)
  await press(page,'ArrowRight')
  assert.equal(await focused(page),'fullscreen')
  await press(page,'Enter')
  await until(page,true)
  await label(page,'Exit full screen')
  await press(page,'ArrowLeft')
  assert.equal(await focused(page),'resume')
  await control(page,'fullscreen').click()
  await until(page,false)
  await label(page,'Full screen')
  assert.deepEqual(await page.evaluate(()=>pauses),[])
  await press(page,'Escape')
  assert.deepEqual(await page.evaluate(()=>pauses),[false])
  assert.deepEqual(errors,[])
})

test('135 — a refused controller press explains what to do. An unsupported browser has no button',async t=>{
  const browser=await launch(t),url=await dev(t)
  const {page,errors}=await menuPage(browser,url,{fullscreen:true})
  page.setDefaultTimeout(6000)
  await route(page,'menu')
  await page.evaluate(()=>{
    Element.prototype.requestFullscreen=()=>Promise.reject(new TypeError('Permissions check failed'))
    pads.push({id:'Controller 0',index:0,connected:true,mapping:'standard',buttons:Array(17).fill(0),axes:[0,0,0,0]})
  })
  await frames(page,4)
  await button(page,0,15)
  assert.equal(await focused(page),'fullscreen')
  await button(page,0,0)
  await page.getByRole('status').filter({hasText:/click the button or press Enter/i}).waitFor()
  assert.equal(await isFull(page),false)
  await label(page,'Full screen')
  // A successful change clears the message.
  await page.evaluate(()=>document.dispatchEvent(new Event('fullscreenchange')))
  await frames(page)
  assert.doesNotMatch(await page.locator('.full-note').innerText(),/click/i)
  assert.deepEqual(errors,[])

  const plain=await menuPage(browser,url)
  await route(plain.page,'menu')
  assert.equal(await control(plain.page,'fullscreen').count(),0)
  await openPause(plain.page)
  assert.equal(await control(plain.page,'fullscreen').count(),0)
  assert.deepEqual(plain.errors,[])
})
