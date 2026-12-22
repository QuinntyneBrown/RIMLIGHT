// Traces to: L2-015, L2-050, L2-058, L2-060, L2-066, L2-067, L2-068, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch,openPage,production,serve} from '../support/browser.mjs'
import {ready,frames} from '../support/menus.mjs'

const courts=['underline','deepend','nineclouds','pier','morro','mirage','icebox','lantern','glasshouse','crown']

// Advance the application manually after startup. Internal shader preparation and model
// loading still receive real animation frames, even on software-only Chromium.
function controlDisplay(){
  localStorage.setItem('rimlight.profile.v1',JSON.stringify({settings:{quality:'low',volumes:{master:0}}}))
  const frame=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=callback=>window.holdFrames && callback===window.app.frame ? 0 : frame(callback)
}

async function playVenue({id,quality,colorblind,houseRule}){
  const {app}=window
  app.updateSettings({quality,colorblind,reduceFlashing:true})
  const order=app.roster.slice(0,6).map(a=>a.id)
  const setup={
    mode:'quick',home:order.slice(0,3),away:order.slice(3),court:id,
    humans:[{team:0,device:'kbm',name:'P1'}],
    rules:{...app.ui.ctx.flow.rules,houseRule},
  }
  await app.startLocal(setup)
  if(!app.live)throw Error('Failed to start '+id+' '+app.slip.textContent)
  const {world,gfx,live}=app
  const {session,view}=live
  const gl=gfx.renderer.getContext()
  const {drawingBufferWidth:w,drawingBufferHeight:h}=gl
  const roots=view.athletes.map(a=>a.model.root)
  const lineup=view.athletes.map(a=>JSON.parse(a.key.slice(a.key.indexOf('|')+1)).id)
  const original=world.court.root
  const camera=view.camera
  const actual={id:world.court.id,quality:world.built,houseRule:session.cfg.rules.houseRule,
    palette:document.documentElement.classList.contains('alt-lights'),lineup,expected:order,
    actors:roots.filter(r=>r.parent===world.scene).length}
  // Sample the RGB range along several horizontal strips after two complete display frames.
  for(let i=0;i<2;i++)app.matchFrame(live,1/60)
  const screen=[]
  for(const y of [.25,.5,.75]){
    const row=new Uint8Array(w*4)
    gl.readPixels(0,Math.floor(h*y),w,1,gl.RGBA,gl.UNSIGNED_BYTE,row)
    const levels=[]
    for(let x=0;x<w;x+=4)levels.push(row[x*4]+row[x*4+1]+row[x*4+2])
    screen.push(Math.max(...levels)-Math.min(...levels))
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('Drawing '+id+' failed')
  const draws=gfx.renderer.info.render.calls
  const aspect=camera.aspect
  const allocated={...gfx.renderer.info.memory}
  app.close()
  world.unload()
  const released={...gfx.renderer.info.memory}
  const orphaned=[...roots,original].filter(r=>r.parent!==null).length
  const objects=world.scene.children.map(c=>c.name)
  return {actual,screen,draws,aspect,allocated,released,orphaned,objects,games:app.profile.records.games}
}

async function loseAndRecover(){
  const {app}=window
  const setup={mode:'quick',home:app.roster.slice(0,3).map(a=>a.id),away:app.roster.slice(3,6).map(a=>a.id),
    court:'underline',humans:[{team:0,device:'kbm',name:'P1'}],rules:{...app.ui.ctx.flow.rules}}
  await app.startLocal(setup)
  const {gfx,live,world}=app
  const canvas=gfx.canvas
  const gl=gfx.renderer.getContext()
  const ext=gl.getExtension('WEBGL_lose_context')
  const originalCourt=world.court
  const tick=live.session.view.tick
  const panel=document.querySelector('#stop')
  function next(type){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Missing '+type)),15000)
      canvas.addEventListener(type,()=>{clearTimeout(timer);resolve()},{once:true})
    })
  }
  const lost=next('webglcontextlost')
  ext.loseContext()
  await lost
  const paused=live.paused&&gfx.lost&&!panel.hidden
  const restored=next('webglcontextrestored')
  await new Promise(requestAnimationFrame)
  ext.restoreContext()
  await restored
  await world.busy
  await new Promise(requestAnimationFrame)
  app.matchFrame(live,1/60)
  const same=live===app.live&&live.session.view.tick===tick&&live.paused
  const replaced=world.court!==originalCourt&&world.court.id===setup.court&&!originalCourt.root.parent
  const visible=panel.hidden&&!gl.isContextLost()&&!gfx.lost&&gl.getError()===gl.NO_ERROR
  app.pause(false)
  app.matchFrame(live,1/60)
  const resumed=live.session.view.tick>tick
  app.close()
  world.unload()
  return {paused,same,replaced,visible,resumed,released:gl.getError()===gl.NO_ERROR,games:app.profile.records.games}
}

test('122 — two production rotations with six athletes, orientation, rules, quality, palette and context recovery',
  {timeout:1_800_000},async t=>{
    const url=process.env.RIMLIGHT_DIST?await serve(t,process.env.RIMLIGHT_DIST):(await production(t)).url
    const browser=await launch(t)
    const {page,errors,blocked,requests}=await openPage(browser,url,{viewport:{width:640,height:360}})
    const warnings=[]
    page.on('console',item=>{if(item.type()==='error')warnings.push(item.text().slice(0,240))})
    await page.addInitScript(controlDisplay)
    await page.goto(url+'?inspect')
    await ready(page)
    await page.evaluate(()=>{window.holdFrames=true})
    await frames(page,2)
    const rotations=[]
    const levels=new Map(courts.map(id=>[id,new Set()]))
    for(let round=0;round<2;round++){
      const run=[]
      for(const [i,id] of courts.entries()){
        const portrait=(i+round)%2===1
        const size=portrait?{width:360,height:640}:{width:640,height:360}
        const quality=(i+round)%2?'medium':'low'
        await page.setViewportSize(size)
        await frames(page,2)
        const r=await page.evaluate(playVenue,{id,quality,colorblind:portrait,houseRule:!portrait})
        if(process.env.RIMLIGHT_TRACE)console.log(round,id,JSON.stringify(r))
        const {lineup,expected,...actual}=r.actual
        assert.deepEqual(actual,{id,quality,houseRule:!portrait,palette:portrait,actors:6})
        assert.deepEqual(lineup,expected,id)
        levels.get(id).add(actual.quality)
        assert.ok(Math.abs(r.aspect-size.width/size.height)<1e-6,id+' camera aspect '+r.aspect)
        assert.ok(Math.max(...r.screen)>15,id+' blank screen '+r.screen)
        assert.ok(r.draws>0,id+' no draw calls')
        assert.equal(r.orphaned,0)
        assert.deepEqual(r.objects,[],id+' retained scene objects')
        assert.equal(r.games,0)
        assert.ok(r.allocated.geometries>r.released.geometries,id+' geometry release')
        run.push({quality,...r.released})
      }
      t.diagnostic('Rotation '+(round+1)+', resources after release '+JSON.stringify(run))
      rotations.push(run)
    }
    for (const [id,seen] of levels)assert.deepEqual(seen,new Set(['low','medium']),id+' graphics settings')
    // Match the most recent release at each quality. Medium keeps two extra render targets.
    for(const quality of ['low','medium']){
      const [first,second]=rotations.map(run=>run.findLast(entry=>entry.quality===quality))
      assert.deepEqual(second,first,'No retained textures or geometries across rotations at '+quality)
    }
    assert.deepEqual(await page.evaluate(loseAndRecover),{
      paused:true,same:true,replaced:true,visible:true,resumed:true,released:true,games:0,
    })
    assert.deepEqual(errors,[])
    assert.deepEqual(blocked,[])
    assert.deepEqual(warnings,[])
    assert.ok(!requests.some(u=>u.includes('/legacy/')))
  })
