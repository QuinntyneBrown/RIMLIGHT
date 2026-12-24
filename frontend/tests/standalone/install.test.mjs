// Traces to: L2-002, L2-074
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {extname,join} from 'node:path'
import {launch,production} from '../support/browser.mjs'
import {ready,toMenu,control,frames} from '../support/menus.mjs'

const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png',
  '.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'}
const prefix='/play/basketball/'

// A host that can go away and come back on the same address.
async function host(t,directory){
  let up=true
  const seen=[]
  const server=createServer((request,response)=>{
    const {pathname}=new URL(request.url,'http://127.0.0.1')
    seen.push(pathname)
    if(!up)return request.socket.destroy()
    try{
      if(!pathname.startsWith(prefix))throw Error()
      const file=pathname.slice(prefix.length)||'index.html'
      const body=readFileSync(join(directory,file))
      response.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'})
      response.end(body)
    }catch{response.writeHead(404);response.end()}
  })
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  t.after(()=>{server.closeAllConnections();server.close()})
  return {url:'http://127.0.0.1:'+server.address().port+prefix,seen,set up(value){up=value;server.closeAllConnections()}}
}
async function build(t){
  const directory=mkdtempSync(join(tmpdir(),'rimlight-install-'))
  t.after(()=>rmSync(directory,{recursive:true,force:true}))
  cpSync(process.env.RIMLIGHT_DIST??(await production(t)).outDir,directory,{recursive:true})
  return directory
}
const controlled=page=>page.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:60000})
const profile=()=>{
  if(!localStorage.getItem('rimlight.profile.v1'))
    localStorage.setItem('rimlight.profile.v1',JSON.stringify({settings:{quality:'low',volumes:{master:0}}}))
}

test('134 — a nested build is installable, starts a match with the server gone and updates between visits',{timeout:480000},async t=>{
  const directory=await build(t)
  const site=await host(t,directory)
  const browser=await launch(t)
  const context=await browser.newContext({viewport:{width:800,height:450},reducedMotion:'reduce'})
  await context.addInitScript(profile)
  let page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(site.url+'?inspect')
  await page.evaluate(()=>caches.open('somebody-else'))
  await controlled(page)

  const cdp=await context.newCDPSession(page)
  const {data,errors:problems,url}=await cdp.send('Page.getAppManifest')
  assert.equal(url,site.url+'manifest.webmanifest')
  assert.deepEqual(problems,[])
  const {installabilityErrors}=await cdp.send('Page.getInstallabilityErrors')
  assert.deepEqual(installabilityErrors.filter(e=>e.errorId!=='in-incognito'),[])
  const manifest=JSON.parse(data)
  assert.equal(manifest.name,'RIMLIGHT')
  assert.equal(manifest.orientation,'landscape')
  assert.equal(new URL(manifest.start_url,url).href,site.url)
  assert.equal(new URL(manifest.scope,url).href,site.url)
  for(const icon of manifest.icons.filter(i=>i.type==='image/png')){
    const bytes=readFileSync(join(directory,icon.src))
    assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes)
  }
  assert.ok(manifest.icons.some(i=>i.purpose==='maskable'))

  site.up=false
  await page.reload()
  await ready(page)
  await toMenu(page)
  await control(page,'pickup').click()
  for(const id of ['crew','go','c:underline']){
    await control(page,id).waitFor({timeout:25000})
    await control(page,id).click({timeout:25000})
    await frames(page,2)
  }
  await page.waitForFunction(()=>app.live?.session.view.tick>0,null,{timeout:120000})
  assert.equal(await page.evaluate(()=>app.live.view.athletes.length),6)
  assert.deepEqual(errors,[])

  // A changed build waits while the old one is open.
  site.up=true
  const original=readFileSync(join(directory,'index.html'),'utf8')
  writeFileSync(join(directory,'index.html'),original.replace('<title>RIMLIGHT','<title>NEW RIMLIGHT'))
  const worker=readFileSync(join(directory,'sw.js'),'utf8')
  writeFileSync(join(directory,'sw.js'),worker.replace(/"version":"[^"]+"/,'"version":"next"'))
  await page.evaluate(async()=>{
    const registration=await navigator.serviceWorker.getRegistration()
    await registration.update()
    while(!registration.waiting)await new Promise(r=>setTimeout(r,50))
  })
  await page.reload()
  assert.equal(await page.title(),'RIMLIGHT')
  await page.close()
  page=await context.newPage()
  await page.waitForTimeout(500)
  await page.goto(site.url)
  await page.waitForFunction(()=>document.title==='NEW RIMLIGHT',null,{timeout:10000})
  const names=await page.evaluate(()=>caches.keys())
  assert.ok(names.includes('somebody-else'))
  assert.equal(names.filter(name=>name.includes(':app:')).length,1)
  await context.close()
})

test('134 — the menu offers installation only when the browser does, and a refused worker is harmless',{timeout:240000},async t=>{
  const site=await host(t,await build(t))
  const browser=await launch(t)
  const context=await browser.newContext({viewport:{width:800,height:450},reducedMotion:'reduce'})
  await context.addInitScript(profile)
  await context.addInitScript(()=>{
    navigator.serviceWorker.register=()=>Promise.reject(new DOMException('No storage','SecurityError'))
  })
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(site.url+'?inspect')
  await ready(page)
  await toMenu(page)
  assert.equal(await control(page,'install').count(),0)
  await page.evaluate(()=>{
    window.asked=0
    const offer=new Event('beforeinstallprompt',{cancelable:true})
    offer.prompt=async()=>{window.asked++}
    offer.userChoice=Promise.resolve({outcome:'accepted'})
    window.dispatchEvent(offer)
    window.stopped=offer.defaultPrevented
  })
  await control(page,'install').click()
  assert.deepEqual(await page.evaluate(()=>[stopped,asked]),[true,1])
  await control(page,'install').waitFor({state:'detached',timeout:5000})
  assert.deepEqual(errors,[])
  await context.close()
})
