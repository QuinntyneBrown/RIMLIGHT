// Traces to: L2-018, L2-051, L2-052, L2-055, L2-060
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'
import {compare} from '../support/modules.mjs'
import {config,games} from '../support/match.mjs'

test('093 — rivalry, replies, recent-history exclusion, priorities and queue times',async ()=>{
  const both=await games('CommentaryDirector speechLevel rivalryFor')
  const run=compare(both,g=>{
    const cfg=config(g,{athletes:g.roster.slice(0,6).map((a,i)=>i===3?g.roster.find(r=>r.id==='thorn'):a)})
    function script(mode,heard=new Set()){
      const s=g.createMatchState(cfg)
      const dialog=new g.CommentaryDirector(cfg,['Lifeguards','Roses'],{level:g.speechLevel(mode),heard})
      s.phase=g.matchPhases.Live
      const initial=dialog.takeMc()
      const output=[]
      for(const [tick,type,a,b,v] of [[120,'tip',0,3,1],[480,'ankles',3,0,1],[590,'release',0,3,2],[650,'score',0,1,2],[860,'steal',0,3,1],[1500,'steal',0,3,1]]){
        s.tick=tick
        if(type==='score')s.score[0]+=v
        dialog.event({tick,type,a,b,k:0,v,key:type+'.'+tick,x:1,y:0,z:1},s)
        dialog.update(s)
        output.push([type,dialog.takeScene(),dialog.takeMc()])
        assert.equal(dialog.next,null)
        assert.equal(dialog.nextMc,null)
      }
      const prior=dialog.used.size
      const repeated=dialog.exchange(g.rivalryFor('cannonball','thorn'),'take',0,0,3)
      return {initial,output,used:[...dialog.used].slice(0,prior),repeated}
    }
    const plenty=script('plenty')
    return {plenty,off:script('off'),heard:script('plenty',new Set(plenty.used))}
  })
  const {plenty,off,heard}=run
  assert.equal(off.initial,null)
  assert.ok(off.output.every(([,line,mc])=>!line&&!mc))
  assert.deepEqual(off.used,[])
  assert.equal(plenty.initial.until,540)
  assert.equal(plenty.output[0][2].from,160)
  const exchange=plenty.output[4][1]
  assert.equal(exchange.from,920)
  assert.deepEqual(exchange.lines.map(l=>l.who),[0,3])
  assert.equal(plenty.repeated,null)
  assert.notDeepEqual(heard.output[4][1]?.lines,exchange.lines)
  const spoken=plenty.output.flatMap(([,line])=>line?.lines.map(l=>l.text)??[])
  assert.equal(new Set(spoken).size,spoken.length)
})

test('093 — last 180 distinct IDs and a live three-trick combination interrupted by a score',async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,liveNames+' readRecentLines rememberLines',async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(()=>{
      const {app,state,view,ui,game:g}=window
      const key='rimlight.hud.said'
      localStorage.setItem(key,'{')
      const empty=g.readRecentLines().size
      const ids=Array.from({length:210},(_,i)=>'id'+i)
      g.rememberLines(new Set(ids))
      g.rememberLines(new Set(['id45','id123','new']))
      const stored=JSON.parse(localStorage.getItem(key))
      const recent=[...g.readRecentLines()]
      const errors=[]
      console.error=(...args)=>errors.push(args.map(String).join(' '))
      view.cam.snap(view)
      app.emit()
      app.ui.loading(1,'')
      const tick=n=>{for(let i=0;i<n;i++){
        state.tick++
        state.time+=1/60
        app.ui.update(1/60,view)
      }}
      tick(10)
      const chain=[]
      const snap=()=>{
        const card=ui.querySelector('.ch')
        chain.push([card.style.opacity,card.textContent])
      }
      for(let i=0;i<3;i++){
        state.athletes[0].chain=i+1
        app.ui.onEvent({tick:state.tick,key:'x'+i,type:'trick',a:0,b:3,v:i+1,k:i,x:0,y:0,z:0},view)
        tick(12)
        snap()
      }
      state.athletes[0].chain=0
      state.score[0]=2
      state.phase=g.matchPhases.Scored
      app.ui.onEvent({type:'score',a:0,b:1,k:0,v:2,tick:state.tick,key:'y',x:0,y:3,z:0},view)
      tick(90)
      snap()
      return {chain,empty,stored,recent,errors}
    })
  })
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.chain.map(([opacity])=>Number(opacity)),[0,1,1,0])
  assert.equal(result.chain[2][1],'×1.5Behind the BackBetween the LegsCrossover')
  assert.equal(result.empty,0)
  assert.equal(result.stored.length,180)
  assert.equal(new Set(result.stored).size,180)
  assert.deepEqual(result.stored,result.recent)
  assert.deepEqual(result.recent.slice(-3),['id45','id123','new'])
})

test('093 — credits change once per new record and retire seven seconds later',async t=>{
  const browser=await launch(t)
  const credits=await compareBrowser(t,browser,liveNames+' NowPlaying',async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(async()=>{
      const {app,ui}=window
      const ctx=app.ui.ctx,labels=[],listeners=new Set(),timers=new Map()
      const schedule=window.setTimeout.bind(window)
      const cancel=window.clearTimeout.bind(window)
      let current=null
      window.setTimeout=(fn,ms,...args)=>{
        if(ms!==7000)return schedule(fn,ms,...args)
        const id=-timers.size-100
        timers.set(id,fn)
        return id
      }
      window.clearTimeout=id=>timers.delete(id)||cancel(id)
      Object.defineProperty(app.audio,'unlocked',{value:true})
      app.audio.songs={get now(){return current},onChange(fn){listeners.add(fn);return()=>listeners.delete(fn)}}
      app.live=null
      app.emit()
      app.ui.loading(1,'')
      ctx.nav.to('menu')
      const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const sample=async()=>{
        await paint()
        labels.push([...ui.querySelectorAll('.song')].map(node=>node.textContent))
      }
      await sample()
      for(const title of ['First','Second']){
        current={id:title,title,by:'Music'}
        for(const fn of listeners)fn()
        await sample()
      }
      for(const fn of listeners)fn()
      await sample()
      const active=timers.size
      for(const fn of timers.values())fn()
      await sample()
      return {labels,active}
    })
  })
  assert.equal(credits.active,1)
  assert.deepEqual(credits.labels,[[],['FirstMusic'],['SecondMusic'],['SecondMusic'],[]])
})

