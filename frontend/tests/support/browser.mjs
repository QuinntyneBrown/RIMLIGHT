// Test servers bind only to loopback. Browser contexts never contact a third-party room or origin.
import assert from 'node:assert/strict'
import { createServer as http } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer, build } from 'vite'

export const frontend = fileURLToPath(new URL('../../', import.meta.url))
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json':'application/json',
  '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon'
}
export async function serve(t, directory, prefix='/play/basketball/') {
  const root = resolve(directory)
  const server = http(async(request,response)=>{
    try {
      const url = new URL(request.url, 'http://127.0.0.1/')
      if (!url.pathname.startsWith(prefix)) throw Error()
      const file = resolve(root, decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html')
      if (!file.startsWith(root + sep)) throw Error()
      const content = await readFile(file)
      response.writeHead(200, {'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Length':content.length})
      response.end(content)
    } catch {
      response.writeHead(404)
      response.end()
    }
  })
  await new Promise((ready,reject)=>server.on('error',reject).listen(0,'127.0.0.1',ready))
  t.after(()=>{ server.closeAllConnections(); server.close() })
  return 'http://127.0.0.1:' + server.address().port + prefix
}

export async function dev(t,base='/',plugins=[]) {
  // Parallel fixtures have different entry points. A late dependency discovery in
  // one can invalidate another's Three.js URL (HTTP 504). Both vendors ship ESM.
  const server = await createServer({
    root:frontend,base,plugins,logLevel:'error',
    optimizeDeps:{noDiscovery:true,include:[]},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null}
  })
  await server.listen()
  t.after(()=>server.close())
  return server.resolvedUrls.local[0]
}

export async function production(t) {
  const outDir=await mkdtemp(join(tmpdir(),'rimlight-build-'))
  t.after(()=>rm(outDir,{recursive:true,force:true}))
  await build({root:frontend,build:{outDir,emptyOutDir:true},logLevel:'error'})
  return {outDir,url:await serve(t,outDir)}
}

export async function launch(t) {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']})
  t.after(()=>browser.close())
  return browser
}

export async function openPage(browser,url,options={}) {
  const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block',...options})
  // Reloading the whole Vite module graph has a separate budget from a UI action.
  page.setDefaultNavigationTimeout(45000)
  const errors=[],requests=[], blocked=[]
  page.on('pageerror',error=>errors.push(error.stack || error.message))
  page.on('request',request=>requests.push(request.url()))
  await page.route('**/*',route=>{
    const address=new URL(route.request().url())
    if (address.origin===new URL(url).origin||['data:','blob:'].includes(address.protocol))return route.continue()
    blocked.push(address.origin)
    return route.abort()
  })
  return {page,requests,errors,blocked}
}

export function compareStep(step,expected,actual) {
  try { assert.deepEqual(actual,expected) }
  catch(error) {throw Error(step+' expected '+JSON.stringify(expected)+' received '+JSON.stringify(actual),{cause:error})}
}

export async function waitForText(page,pattern,timeout=45000) {
  await page.waitForFunction(source=>new RegExp(source,'i').test(document.body.innerText),pattern.source,{timeout})
}

export async function press(page,key) {
  await page.keyboard.down(key)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await page.keyboard.up(key)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())))
}
