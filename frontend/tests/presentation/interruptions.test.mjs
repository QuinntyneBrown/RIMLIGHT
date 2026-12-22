// Traces to: L2-022, L2-055, L2-066, L2-067
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects,compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

async function pauseSequence(){
  const {game:g,app,view,cfg,match,ui}=window
  const setup={mode:'quick',court:cfg.court,rules:cfg.rules,humans:[{team:0,device:'kbm'}],
    home:cfg.athletes.slice(0,3).map(a=>a.id),away:cfg.athletes.slice(3).map(a=>a.id)}
  match.mode='quick'
  match.setup=setup
  const session=match.session=g.createLocalSession(cfg,[0])
  for(let i=0;i<90;i++)session.advance(5/60,()=>g.neutralCommand)
  view.view=session.view
  view.cam.snap(view)
  app.ui.loading(1,'')
  app.emit()
  const update=async()=>{
    await Promise.resolve()
    app.input.update(1/60)
    app.ui.update(1/60,app.live?view:null)
    await new Promise(r=>requestAnimationFrame(r))
  }
  const click=async id=>{
    ui.querySelector('.ps [data-f="'+id+'"]').click()
    await update()
  }
  const back=async()=>{
    for(const type of ['keydown','keyup']){
      window.dispatchEvent(new KeyboardEvent(type,{key:'Escape',code:'Escape',cancelable:true,bubbles:true}))
      await update()
    }
  }
  await update()
  const tick=session.view.tick
  window.dispatchEvent(new Event('blur'))
  await update()
  session.advance(1,()=>g.neutralCommand)
  const blurred=match.paused&&tick===session.view.tick
  await click('settings')
  const inSettings=!!ui.querySelector('.ps.has-page.is-inside')
  await back()
  const onMenu=match.paused&&!ui.querySelector('.ps.is-inside')
  await click('restart')
  const restart=ui.querySelector('.ps-line.is-sure').textContent
  await back()
  const cancelled=!match.paused&&match.session===session&&tick===session.view.tick
  session.advance(1/60,()=>g.neutralCommand)
  const resumed=session.view.tick-tick
  match.devices=['pad:lost']
  app.guardDevices()
  await update()
  const disconnected=match.paused
  await click('quit')
  const confirm=ui.querySelector('.ps-line.is-sure').textContent
  await click('quit')
  return {blurred,inSettings,onMenu,restart,cancelled,resumed,disconnected,confirm,
    live:!!app.live,overlay:!!ui.querySelector('.ps'),games:app.profile.records.games}
}

test('095 — blur freezes the session, Escape leaves settings and cancels a restart, a lost pad pauses, walk-off earns nothing',async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,liveNames+' createLocalSession neutralCommand',async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(pauseSequence)
  })
  assert.ok(result.blurred&&result.inSettings&&result.onMenu&&result.cancelled&&result.disconnected)
  assert.match(result.restart,/Once more/)
  assert.match(result.confirm,/Once more/)
  assert.equal(result.resumed,1)
  assert.ok(!result.live&&!result.overlay)
  assert.equal(result.games,0)
})

test('095 — reject a court, recover to Underline and let only the newest request open a live view',async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,liveNames,async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(async()=>{
      const {app,game:g,cfg,state}=window
      app.live=null
      let built=0,resumed=0,restored=0
      const loading=[],calls=[]
      app.stage.aside=()=>()=>restored++
      app.stage.show=()=>{}
      app.audio.prepare=()=>{}
      app.audio.playMusic=()=>{}
      app.ui.loading=progress=>loading.push(progress)
      g.LiveScene.prototype.build=async function(progress){built++;progress(1)}
      g.LiveScene.prototype.begin=function(){this.view=state}
      const open=court=>app.open('quick',null,[],()=>{
        resumed++
        return {localSlots:[],view:state,cfg,dispose(){}}
      },{...cfg,court})
      app.world.load=async id=>{
        calls.push(id)
        if(id==='pier')throw Error('rejected court import')
      }
      const rejected=await open('pier')
      const notice=app.slip.textContent
      const restoredLoading=loading.at(-1)
      let release,started
      const slow=new Promise(resolve=>started=resolve)
      app.world.load=id=>{
        calls.push(id)
        if(id==='icebox')return new Promise(resolve=>{release=resolve;started()})
        return Promise.resolve()
      }
      const outdated=open('icebox')
      await slow
      const latest=await open('morro')
      release()
      const stale=await outdated
      return {rejected,notice,restoredLoading,calls,built,resumed,restored,latest,stale,court:app.live.view.cfg.court,opening:app.opening}
    })
  })
  assert.equal(result.rejected,false)
  assert.match(result.notice,/did not load.*try again/i)
  assert.equal(result.restoredLoading,1)
  assert.deepEqual(result.calls,['pier','underline','icebox','morro'])
  assert.deepEqual([result.built,result.resumed,result.restored],[1,1,1])
  assert.ok(result.latest&&!result.stale)
  assert.equal(result.court,'morro')
  assert.equal(result.opening,-1)
})

test('095 — the graphics context is rebuilt once and local play stays paused',async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,liveNames,async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(async()=>{
      const {app,canvas,view,match,session}=window
      const stop=document.getElementById('stop')
      session.setPaused=value=>session.frozen=value
      let rebuilt=0,stage=0
      app.world.rebuild=async()=>{rebuilt++}
      app.stage.relook=()=>stage++
      const gl=app.gfx.renderer.getContext()
      const extension=gl.getExtension('WEBGL_lose_context')
      if(!extension)throw Error('Cannot simulate WebGL context loss')
      const event=type=>new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Missing '+type)),5000)
        canvas.addEventListener(type,e=>{e.preventDefault();clearTimeout(timer);resolve()},{once:true})
      })
      const lost=event('webglcontextlost')
      extension.loseContext()
      await lost
      const paused=match.paused&&session.frozen&&app.gfx.lost
      stop.hidden=false
      const restored=event('webglcontextrestored')
      await new Promise(resolve=>requestAnimationFrame(resolve))
      extension.restoreContext()
      await restored
      await Promise.resolve()
      return {paused,rebuilt,stage,restored:!gl.isContextLost()&&!app.gfx.lost&&stop.hidden,
        frozen:session.frozen,same:app.live?.view===view,games:app.profile.records.games}
    })
  })
  assert.deepEqual(result,{paused:true,rebuilt:1,stage:1,restored:true,frozen:true,same:true,games:0})
})

test('095 — leaving before startup resolves cannot revive a pending court or install a stale return action',async t=>{
  const browser=await launch(t)
  const [_,source]=await subjects(t,liveNames)
  const {page,errors}=await loadSubjects(browser,source)
  await page.evaluate(mountMatch)
  const observed=await page.evaluate(async()=>{
    const {app,cfg}=window
    app.live=null
    const calls=[]
    app.world.load=async id=>calls.push('loaded '+id)
    app.stage.aside=()=>{calls.push('aside');return ()=>calls.push('unwind')}
    app.audio.prepare=app.audio.playMusic=()=>{}
    let ready
    app.awake=new Promise(resolve=>ready=resolve)
    const pending=app.open('quick',null,[],()=>{throw Error('stale session')},cfg)
    app.quit()
    ready()
    return {opened:await pending,calls,returned:app.back===null}
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(observed,{opened:false,calls:[],returned:true})
})


test('095 — a delayed fallback cannot restore the menu over a newer match',async t=>{
  const browser=await launch(t)
  const [,source]=await subjects(t,liveNames)
  const {page,errors}=await loadSubjects(browser,source)
  await page.evaluate(mountMatch)
  const result=await page.evaluate(async()=>{
    const {app,cfg,state,game:g}=window
    app.live=null
    let release,notify,resets=0,emits=0
    const began=new Promise(resolve=>notify=resolve)
    app.stage.aside=()=>()=>{}
    app.stage.show=()=>{}
    app.audio.prepare=app.audio.playMusic=()=>{}
    app.world.load=async id=>{
      if(id==='pier')throw Error('broken court')
      if(id==='underline')await new Promise(resolve=>{release=resolve;notify()})
    }
    g.LiveScene.prototype.build=async()=>{}
    g.LiveScene.prototype.begin=function(){this.view=state}
    const open=court=>app.open('quick',null,[],()=>({localSlots:[],view:state,cfg,dispose(){}}),{...cfg,court})
    const first=open('pier')
    await began
    const second=await open('morro')
    app.governor.reset=()=>resets++
    app.emit=()=>emits++
    release()
    return {first:await first,second,court:app.live.view.cfg.court,emits,resets}
  })
  assert.deepEqual(result,{first:false,second:true,court:'morro',emits:0,resets:0})
  assert.deepEqual(errors,[])
})

test('095, 122 — a rejected rebuild keeps recovery guidance visible without crediting a result',async t=>{
  const browser=await launch(t)
  const [,source]=await subjects(t,liveNames)
  const {page,errors}=await loadSubjects(browser,source)
  await page.evaluate(mountMatch)
  const result=await page.evaluate(async()=>{
    const {app}=window
    const panel=document.getElementById('stop')
    panel.textContent='Restoring'
    panel.hidden=false
    const session=app.live.session
    let reloaded=0
    app.world.rebuild=async()=>{throw Error('Venue could not be rebuilt')}
    app.stage.relook=()=>reloaded++
    await app.gfx.onRestored()
    await new Promise(resolve=>setTimeout(resolve,0))
    return {hidden:panel.hidden,notice:panel.textContent,reloaded,
      same:session===app.live?.session,games:app.profile.records.games}
  })
  assert.match(result.notice,/reload/i)
  assert.deepEqual({...result,notice:undefined},{hidden:false,notice:undefined,reloaded:0,same:true,games:0})
  assert.deepEqual(errors,[])
})
