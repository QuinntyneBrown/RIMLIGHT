// Traces to: L2-001, L2-002, L2-003, L2-066, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch,openPage,compareStep,waitForText,serve,dev} from '../support/browser.mjs'
import {referencePath} from '../../tools/reference/fixture.mjs'

test('the comparison includes the failing step and both values',()=>{
  assert.throws(()=>compareStep('breaker','ready','loading'),/breaker expected "ready" received "loading"/)
})

export async function noWebGL(browser,url) {
  const {page,errors}=await openPage(browser,url)
  try {
    await page.addInitScript(()=>{
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(kind,...args) {
        if(kind==='webgl2')return null
        return getContext.call(this,kind,...args)
      }
    })
    await page.goto(url+'?inspect')
    const message=await page.evaluate(()=>({
      title:document.querySelector('#stop b')?.textContent,
      hint:document.querySelector('#stop span')?.textContent,
      visible:!document.querySelector('#stop').hidden,
      started:!!window.app
    }))
    assert.deepEqual(errors,[])
    assert.equal(message.title,'The lights will not come on')
    assert.equal(message.visible,true)
    assert.equal(message.started,false)
    return message
  } finally { await page.close() }
}

export async function enterMenu(page) {
  await waitForText(page,/Hit the breaker/)
  await page.waitForFunction(()=>!document.querySelector('.boot:not(.gone)'),undefined,{timeout:60000})
  // Two almost simultaneous inputs still activate the title only once.
  await page.evaluate(()=>{
    const audio=window.app.audio
    window.breakers=0
    const ui=audio.ui.bind(audio)
    audio.ui=(cue,...rest)=>{
      if(cue==='breaker')window.breakers++
      return ui(cue,...rest)
    }
  })
  await page.keyboard.press('Enter')
  await page.mouse.click(12,12)
  await waitForText(page,/AFTERHOURS/)
  return page.evaluate(()=>({
    lights:window.breakers,
    options:[...document.querySelectorAll('.menu button')].map(b=>b.getAttribute('aria-label')||b.textContent),
    error:!document.querySelector('#stop').hidden
  }))
}

async function start(browser,url,reference) {
  const {page,errors,requests}=await openPage(browser,url,{viewport:{width:640,height:360}})
  try {
    await page.goto(url+'?inspect')
    const menu=await enterMenu(page)
    assert.deepEqual(errors,[])
    assert.equal(menu.lights,1)
    assert.equal(menu.error,false)
    assert.match(menu.options.join(' '),/pick-up.*afterhours.*online.*open gym.*locker.*settings/i)
    if(!reference)assert.ok(!requests.some(path=>/legacy|index-7IR6YfCS/.test(path)))
    // Issue 135 adds this button. Everything else must still match the export.
    const added=menu.options.filter(text=>text==='Full screen')
    assert.equal(added.length,reference?0:1)
    menu.options=menu.options.filter(text=>text!=='Full screen')
    return menu
  } finally {await page.close()}
}

test('a disabled WebGL 2 context shows the same guidance without starting a match',async t=>{
  const browser=await launch(t)
  const reference=await noWebGL(browser,await serve(t,referencePath()))
  compareStep('no WebGL',reference,await noWebGL(browser,await dev(t)))
})

test('two fresh export launches and the development frontend agree at the menu',{timeout:240000},async t=>{
  const browser=await launch(t)
  const url=await serve(t,referencePath())
  const first=await start(browser,url,true)
  compareStep('fresh profile',first,await start(browser,url,true))
  compareStep('enter menu',first,await start(browser,await dev(t),false))
})

test('091, 125 — simultaneous cold fixtures can import the live application graph',async t=>{
  const browser=await launch(t)
  const servers=await Promise.all([dev(t),dev(t)])
  assert.notEqual(servers[0],servers[1])
  await Promise.all(servers.map(async url=>{
    const {page,errors,blocked}=await openPage(browser,url)
    try{
      const failed=[]
      page.on('response',response=>{
        if(!response.ok())failed.push([response.status(),response.url()])
      })
      await page.route(url+'fixture.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
      await page.goto(url+'fixture.html')
      const app=await page.evaluate(async()=>{
        const module=await import('./src/app/application.js')
        return typeof module.GameApplication
      }).catch(error=>{throw Error(error.message+' '+JSON.stringify(failed))})
      assert.equal(app,'function')
      assert.deepEqual(failed,[])
      assert.deepEqual(errors,[])
      assert.deepEqual(blocked,[])
    }finally{await page.close()}
  }))
})
