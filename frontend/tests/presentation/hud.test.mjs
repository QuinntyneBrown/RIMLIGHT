// Traces to: L2-050, L2-051, L2-053, L2-060
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

test('092 — live player tags, shot clock, volt, and an assisted deep basket while holding Tab',async t=>{
  const browser=await launch(t)
  const names=liveNames+' bindSimulationState tickSeconds scoreBasket MatchScoreboard'
  const result=await compareBrowser(t,browser,names,async page=>{
    await page.evaluate(mountMatch)
    return page.evaluate(()=>{
      const {app,view,ui,cfg,state,game:g}=window
      const errors=[]
      console.error=(...args)=>errors.push(args.map(String).join(' '))
      const q=s=>ui.querySelector(s)
      const show=(count=1)=>{
        for(let i=0;i<count;i++){
          state.tick++
          state.time+=1/60
          app.input.update(1/60)
          app.ui.update(1/60,view)
        }
      }
      view.bone=(id,name,out)=>{
        const a=state.athletes[id]
        return out.set(a.x,a.y+cfg.athletes[id].body.height,a.z)
      }
      view.cam.snap(view)
      app.emit()
      app.ui.loading(1,'')
      state.shotClock=6.1
      state.volt[0]=.66
      state.athletes[0].turbo=.41
      const readings=[]
      for(const [hudScale,nameTags,hints] of [[.85,true,true],[1,true,true],[1.5,true,true],[1,false,true],[1,true,false]]){
        app.updateSettings({hudScale,nameTags,hints})
        show(24)
        const tag=q('.tg.is-mine')
        const anchor={}
        view.project(view.bone(0,'head',new g.Vector3()).add(new g.Vector3(0,.24,0)),anchor)
        readings.push({
          position:tag.style.transform,anchor,name:tag.querySelector('.tg-name').textContent,
          turbo:tag.querySelector('.tg-tank i').style.transform,clock:q('.sb-clock').textContent,
          scale:q('.hud').style.getPropertyValue('--hud-scale'),volt:q('.sb-w0').style.getPropertyValue('--volt'),
          hint:q('.hn.on')?.textContent??'', showHints:app.profile.settings.hints
        })
      }
      function tab(type){
        dispatchEvent(new KeyboardEvent(type,{key:'Tab',code:'Tab',bubbles:true,cancelable:true}))
        show(2)
        return q('.hb-host').classList.contains('on')
      }
      const held=tab('keydown')
      const context=g.bindSimulationState(state,cfg)
      context.ev=[]
      context.dt=g.tickSeconds
      Object.assign(state.ball,{mode:g.ballModes.Shot,from:0,feed:1,worth:2,owner:-1})
      Object.assign(state.stats[0],{fga:1,twoa:1})
      g.scoreBasket(context,1)
      for(const event of context.ev)app.ui.onEvent(event,view)
      show(18)
      const rows=[...q('.bx').rows].map(row=>[...row.cells].map(cell=>cell.textContent))
      const released=tab('keyup')
      return {errors,held,released,rows,readings,scorer:state.scorer,assister:state.assister}
    })
  })
  const {rows,readings}=result
  assert.deepEqual(result.errors,[])
  assert.ok(result.held&&!result.released)
  assert.deepEqual([result.scorer,result.assister],[0,1])
  assert.equal(rows.length,9)
  assert.deepEqual(rows[0].slice(1,6),['PTS','FG','DEEP','DUNK','AST'])
  assert.deepEqual(rows[1].slice(0,6),['LIFEGUARDS','2','1/1','1/1','0','1'])
  assert.deepEqual(rows[2].slice(0,6),['CANNONBALL','2','1/1','1/1','0','0'])
  assert.equal(rows[3][0],'LANES')
  assert.equal(rows[3][5],'1')
  assert.deepEqual(rows[5].slice(0,6),['THIRD RAIL','0','0/0','0/0','0','0'])
  assert.deepEqual(readings.map(row=>Number(row.scale)),[.85,1,1.5,1,1])
  assert.deepEqual(readings.map(row=>row.name),['CANNONBALL','CANNONBALL','CANNONBALL','','CANNONBALL'])
  assert.equal(readings.at(-1).showHints,false)
  assert.equal(readings.at(-1).hint,'')
  for(const row of readings){
    assert.equal(row.volt,'0.65')
    assert.equal(row.clock,'7')
    assert.equal(row.turbo,'scaleX(0.417)')
    const [x,y]=row.position.match(/-?[\d.]+(?=px)/g).map(Number)
    assert.ok(Math.abs(row.anchor.x-x)<1&&Math.abs(row.anchor.y-y)<15)
  }
})

