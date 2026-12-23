// Traces to: L2-001, L2-066, L2-072
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {dev,launch,openPage,production,serve} from '../support/browser.mjs'
import {referencePath} from '../../tools/reference/fixture.mjs'

const root = new URL('../../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('tools/reference/manifest.json', root)));

test('all portraits, previews, music, fonts and attribution bytes match the supplied media', () => {
  const publicFiles = manifest.files.filter(f => ['media', 'notices'].includes(f.role));
  for (const [prefix, count] of [['music/', 69], ['img/portraits/', 30], ['img/courts/', 10], ['assets/', 9]]) {
    assert.equal(publicFiles.filter(f => f.path.startsWith(prefix)).length, count);
  }
  for (const file of publicFiles) {
    const path = file.path.startsWith('assets/') ? 'src/assets/fonts/' + file.path.slice(7) : 'public/' + file.path;
    assert.equal(createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex'), file.sha256, path);
  }
});

const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
async function checkMedia(page,url) {
  const fonts=await page.evaluate(async()=>{
    for(const family of ['Archivo Variable','Sedgwick Ave Display']){
      const list=await document.fonts.load('400 18px "' + family + '"','RIMLIGHT')
      if(!list.length||list.some(font=>font.status!=='loaded'))throw Error(family+' not loaded')
    }
    const urls=[]
    for(const sheet of document.styleSheets)if(sheet.href) {
      for(const rule of sheet.cssRules)if(rule.type===CSSRule.FONT_FACE_RULE)
        for(const [,file] of rule.style.src.matchAll(/url\(["']?([^"')]+)["']?\)/g))urls.push(new URL(file,sheet.href).href)
    }
    return [...new Set(urls)]
  })
  assert.equal(fonts.length,9)
  const files=manifest.files.filter(f=>['media','notices'].includes(f.role))
  const media=files.filter(f=>!f.path.startsWith('assets/'))
  const expected=new Map(files.map(f=>[f.sha256,f.path]))
  for(const path of [...fonts,...media.map(f=>new URL(f.path,url).href)]) {
    assert.ok(path.startsWith(url),path)
    const response=await page.request.get(path)
    assert.ok(response.ok(),path)
    const sum=digest(await response.body())
    assert.ok(expected.delete(sum),path)
    await response.dispose()
  }
  assert.deepEqual([...expected.values()],[])
}

async function splash(browser,url,reference=false) {
  let screenshot
  for (const volumes of [null, {music: 0, master: 1}, {master: 0, music: 1}]) {
    const {page,errors,requests}=await openPage(browser,url,{viewport:{width:1280,height:720}})
    // Freeze at the handoff between static DOM and module evaluation.
    await page.route(/\.js(\?|$)/, route => route.fulfill({contentType:'text/javascript',body:''}))
    if(volumes)await page.addInitScript(settings=>{
      localStorage.setItem('rimlight.profile.v1',JSON.stringify({settings}))
    },{volumes})
    await page.goto(url)
    for(const selector of ['canvas#game','#ui','#stop[hidden]','.splash[role=img][aria-label="RIMLIGHT is loading"]']) {
      assert.equal(await page.locator(selector).count(),1,selector)
    }
    assert.equal(await page.locator('link[rel=preload][as=fetch]').count(),volumes?0:1)
    if(!volumes){
      screenshot=digest(await page.locator('.splash').screenshot({animations:'disabled'}))
      if(!reference)await checkMedia(page,url)
    }
    if(!reference)assert.ok(!requests.some(path=>/legacy|index-7IR6YfCS/.test(path)))
    assert.deepEqual(errors,[])
    await page.close()
  }
  const disabled=await browser.newPage({javaScriptEnabled:false})
  await disabled.goto(url)
  assert.match(await disabled.locator('noscript').innerText(),/RIMLIGHT needs JavaScript/)
  await disabled.close()
  return screenshot
}

test('005, 009 — nested dev and production match the static splash, fonts, preload and media',async t=>{
  const browser=await launch(t)
  const expected=await splash(browser,await serve(t,referencePath()),true)
  assert.equal(await splash(browser,await dev(t,'/play/basketball/')),expected)
  const {url}=await production(t)
  assert.equal(await splash(browser,url),expected)
})

