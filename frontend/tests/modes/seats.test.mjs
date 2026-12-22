// Traces to: L2-011, L2-012, L2-058
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {press} from '../support/browser.mjs'
import {frames,select} from '../support/menus.mjs'
import {button,compareMenus,context} from '../support/routes.mjs'

async function join(page){
  await select(page,'pickup')
  const solo=await context(page)
  await select(page,'more')
  const strips=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.sides-strip'),s=>[s.style.getPropertyValue('--x'),s.classList.contains('ready')]))
  const single=await strips()
  await press(page,'.')
  const keyboard=await strips()
  await press(page,'ArrowRight')
  const divided=await strips()
  await press(page,'Enter')
  const waiting=await page.locator('.sides').innerText()
  await press(page,'Escape')
  const unready=await strips()
  await press(page,'ArrowLeft')
  await press(page,'ArrowLeft')
  await page.evaluate(()=>{
    for(const index of [0,1])pads.push({id:'Controller '+index,index,connected:true,mapping:'standard',buttons:Array(17).fill(0),axes:[0,0,0,0]})
    const schedule=window.setTimeout,cancel=window.clearTimeout
    window.confirmed=[]
    window.readyJobs=new Map()
    window.setTimeout=(fn,ms,...args)=>{
      if(ms!==650)return schedule(fn,ms,...args)
      const id=-confirmed.push(ms)
      readyJobs.set(id,fn)
      return id
    }
    window.clearTimeout=id=>readyJobs.delete(id)||cancel(id)
  })
  await frames(page,4)
  await button(page,0,14)
  await page.evaluate(()=>{cues.length=0})
  await button(page,1,14)
  const full=await strips()
  const refused=await page.evaluate(()=>cues.includes('error'))
  await press(page,'Enter')
  await press(page,'.')
  await button(page,0,0)
  await frames(page)
  const timer=()=>page.evaluate(()=>[app.ui.ctx.nav.route.name,readyJobs.size,[...confirmed]])
  const started=await timer()
  await press(page,'Escape')
  await frames(page)
  const cancelled=await timer()
  await press(page,'Enter')
  await frames(page)
  const resumed=await timer()
  await page.evaluate(()=>{for(const callback of readyJobs.values())callback();readyJobs.clear()})
  await frames(page,4)
  const draft=await context(page)
  const slots=await page.evaluate(()=>{
    const {cfg,devices}=app.configFor({court:app.courts[0].id,rules:app.ui.ctx.flow.rules,humans:app.ui.ctx.flow.humans,
      home:app.roster.slice(0,3).map(a=>a.id),away:app.roster.slice(3,6).map(a=>a.id)})
    return {devices,slots:cfg.slots.map(s=>[s.athlete,s.team,s.lock])}
  })
  return {solo,single,keyboard,divided,waiting,unready,full,refused,started,cancelled,resumed,draft,slots}
}

test('098 — solo shortcut, period joins, full side, cancel and restart the 650 ms ready timer without the bench',async t=>{
  const r=await compareMenus(t,join)
  assert.equal(r.solo.route,'draft')
  assert.deepEqual(r.solo.humans,[{device:'kbm',team:0,name:'PLAYER 1'}])
  assert.deepEqual(r.single,[['-1',false]])
  assert.deepEqual(r.keyboard,[['-1',false],['0',false]])
  assert.deepEqual(r.divided,[['-1',false],['1',false]])
  assert.match(r.waiting,/Waiting for Arrows \+ numpad/i)
  assert.deepEqual(r.unready,r.divided)
  assert.deepEqual(r.full.map(s=>s[0]),['-1','-1','0','-1'])
  assert.equal(r.refused,true)
  assert.deepEqual(r.started,['sides',1,[650]])
  assert.deepEqual(r.cancelled,['sides',0,[650]])
  assert.deepEqual(r.resumed,['sides',1,[650,650]])
  assert.equal(r.draft.route,'draft')
  assert.deepEqual(r.slots.devices,['kbm','pad0','kb2'])
  assert.deepEqual(r.slots.slots,[[0,0,true],[1,0,true],[2,0,true]])
})

