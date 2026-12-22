// Traces to: L2-004, L2-005, L2-006, L2-007, L2-008, L2-009, L2-010, L2-062
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {press} from '../support/browser.mjs'
import {frames,ready,route,select,control} from '../support/menus.mjs'
import {compareMenus} from '../support/routes.mjs'
import {pair} from '../support/modules.mjs'

async function custom(index=1){
  const [g]=await pair('createCustomAthlete')
  const c=g.createCustomAthlete('custom-friend'+index)
  c.nick='TICKET '+index
  c.body.height=1.86
  return c
}

test('102 — all crews, Meet them, built-in actions, both directions round the tabs and career numbers',async t=>{
  const r=await compareMenus(t,async page=>{
    await select(page,'locker')
    const groups=await page.evaluate(()=>app.crews.map(c=>c.members.map(id=>document.querySelector('[data-f="a:'+id+'"]')?.dataset.f)))
    const tab=()=>page.locator('[role=tab][aria-selected=true]').textContent()
    const tabs=[await tab()]
    await select(page,'a:turnstile')
    const detail=await page.locator('.close').last().innerText()
    const actions=await page.locator('.close-go [data-f]').evaluateAll(nodes=>nodes.map(n=>n.dataset.f))
    await select(page,'crew')
    tabs.push(await tab())
    const team=await page.locator('.crews-foot li b').allTextContents()
    await press(page,'Enter')
    tabs.push(await tab())
    const nickname=await page.locator('.foot-nick').innerText()
    await press(page,'q')
    tabs.push(await tab())
    const empty=await page.locator('.numbers-list').innerText()
    await page.evaluate(()=>{
      const cfg={slots:[{team:0}]}
      app.record({mode:'quick',session:{cfg,localSlots:[0],view:{
        winner:0,stats:Array.from({length:6},()=>({pts:5,dunks:2,ankles:1}))
      }},view:{tally:{lightsOut:[2,0],bestRun:[8,0]}}})
    })
    await press(page,'e')
    tabs.push(await tab())
    await press(page,'q')
    await page.waitForFunction(()=>document.querySelectorAll('.numbers-list li b')[1]?.textContent==='15')
    await page.waitForFunction(()=>document.querySelectorAll('.numbers-list li b')[5]?.textContent==='8')
    const after=await page.locator('.numbers-list li b').allTextContents()
    return {groups,detail,actions,team,tabs,nickname,empty,after}
  })
  assert.equal(r.groups.length,10)
  assert.ok(r.groups.every(group=>group.length===3&&group.every(Boolean)))
  assert.equal(new Set(r.groups.flat()).size,30)
  assert.match(r.detail,/1\.68 m/i)
  assert.match(r.detail,/Dribbling\s*95[\s\S]*Dunking\s*44/i)
  assert.deepEqual(r.actions,['gym','crew'])
  assert.deepEqual(r.tabs.map(s=>s.toLowerCase()),['people','crews','people','numbers','people'])
  assert.deepEqual(r.team.map(s=>s.toUpperCase()),['TURNSTILE','LAST STOP','EXPRESS'])
  assert.match(r.nickname,/turnstile/i)
  assert.match(r.empty,/go outside/i)
  assert.deepEqual(r.after,['1','15','6','3','2','8','0'])
})

async function history(page){
  await page.evaluate(()=>{
    window.preview=null
    app.stage.show=(scene,options)=>{if(options?.focus)window.preview=options.focus}
    window.clock=5000
    performance.now=()=>clock
    Math.random=()=>.412
  })
  await route(page,'creator',{id:'custom-friend1'})
  const check=()=>page.evaluate(()=>preview?.body.height)
  const original=await page.evaluate(()=>structuredClone(app.profile.customs[0]))
  const height=[await check()]
  for(const [key,elapsed] of [['d',10],['d',899],['r',1],['d',1000],['d',900],['r',1],['r',1]]){
    await page.evaluate(elapsed=>{window.clock+=elapsed},elapsed)
    await press(page,key)
    height.push(await check())
  }
  const snapshots=[]
  for(const key of ['f','r','i','r']){
    await press(page,key)
    snapshots.push(await page.evaluate(()=>preview))
  }
  const sections=await page.locator('.creator-rail button').allTextContents()
  // Every change has a separate timestamp. Feed the actual router on each edge.
  const capacity=await page.evaluate(async()=>{
    const act=async code=>{
      clock+=1000
      for(const type of ['keydown','keyup']){
        window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,key:code.at(-1).toLowerCase(),code}))
        app.input.update(1/60)
        app.ui.update(1/60,null)
        await Promise.resolve()
        await Promise.resolve()
      }
    }
    for(let i=0;i<61;i++)await act(i%2?'KeyA':'KeyD')
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const top=preview.body.height
    cues.length=0
    for(let i=0;i<61;i++)await act('KeyR')
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return {top,after:preview.body.height,undone:cues.filter(c=>c==='back').length,empty:cues.filter(c=>c==='error').length}
  })
  return {height,snapshots,sections,original,capacity,unchanged:await page.evaluate(()=>app.profile.customs[0])}
}

test('103 — merge identical edits below 900 ms, preserve 60 states and undo section or whole-player rolls',async t=>{
  const r=await compareMenus(t,history,{initial:{customs:[await custom()]}})
  assert.deepEqual(r.height,[1.86,1.87,1.88,1.86,1.87,1.88,1.87,1.86])
  assert.equal(r.sections.length,11)
  assert.deepEqual(r.original,r.unchanged)
  assert.notDeepEqual(r.snapshots[0].body,r.original.body)
  assert.deepEqual(r.snapshots[0].look,r.original.look)
  assert.deepEqual(r.snapshots[1],r.original)
  assert.notDeepEqual(r.snapshots[2].look,r.original.look)
  assert.deepEqual(r.snapshots[3],r.original)
  assert.deepEqual(r.capacity,{top:1.87,after:1.87,undone:60,empty:1})
})

test('104 — edit in place, make the twelfth player, refuse a thirteenth and confirm a benched squad member removal',async t=>{
  const customs=await Promise.all(Array.from({length:11},(_,i)=>custom(i+1)))
  const id=customs[0].id
  const active=['turnstile','lanes','redwood']
  const circuit={squad:[...active,id],active,beaten:['pier'],difficulty:1,finished:false}
  const r=await compareMenus(t,async page=>{
    await page.evaluate(()=>{Math.random=()=>.7421})
    await select(page,'locker')
    const show=async()=>select(page,'a:'+id)
    await show()
    await select(page,'edit')
    await press(page,'d')
    await select(page,'save')
    const edit=await page.evaluate(()=>app.profile.customs.map(c=>[c.id,c.body.height]))
    await show()
    await select(page,'copy')
    const twin=await page.evaluate(()=>app.profile.customs.at(-1))
    await press(page,'Escape')
    await show()
    const off=await control(page,'copy').getAttribute('aria-disabled')
    await control(page,'copy').evaluate(b=>b.click())
    const refused=await page.evaluate(()=>[app.ui.ctx.nav.route.name,app.profile.customs.length])
    await select(page,'drop')
    const warning=await page.locator('.ask-box').innerText()
    await select(page,'no')
    const retained=await page.evaluate(()=>[app.profile.customs.length,app.profile.circuit.squad])
    await select(page,'drop')
    await select(page,'yes')
    await page.evaluate(()=>app.flush())
    await page.reload()
    await ready(page)
    const removed=await page.evaluate(()=>[app.profile.customs.map(c=>c.id),app.profile.circuit])
    return {edit,twin,off,refused,warning,retained,removed}
  },{initial:{customs,circuit}})
  assert.deepEqual(r.edit,customs.map((c,i)=>[c.id,i?1.86:1.87]))
  assert.notEqual(r.twin.id,id)
  assert.equal(r.twin.body.height,1.87)
  assert.equal(r.twin.nick,'TICKET 12')
  assert.equal(r.off,'true')
  assert.deepEqual(r.refused,['locker',12])
  assert.match(r.warning,/Afterhours.*ends too/i)
  assert.deepEqual(r.retained,[12,circuit.squad])
  assert.deepEqual(r.removed,[[...customs.slice(1).map(c=>c.id),r.twin.id],null])
})

