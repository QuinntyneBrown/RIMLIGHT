// Traces to: L2-013, L2-014, L2-015, L2-016, L2-017, L2-018, L2-023, L2-057
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {press} from '../support/browser.mjs'
import {control,frames,ready,route,select} from '../support/menus.mjs'
import {compareMenus,context} from '../support/routes.mjs'

async function draft(page){
  await select(page,'pickup')
  await page.evaluate(()=>{Math.random=()=>.44})
  const crew=await control(page,'crew').textContent()
  await select(page,'crew')
  const comparison=await page.evaluate(()=>({
    entries:app.ui.ctx.flow.draft.picks,
    bars:[...document.querySelectorAll('.tape-row')].map(row=>[...row.querySelectorAll('b')].map(b=>+b.textContent)),
    names:[...document.querySelectorAll('.set-names p')].map(node=>node.textContent)
  }))
  await select(page,'go')
  const baseline=await context(page)
  const averages=await page.evaluate(()=>{
    const teams=app.ui.ctx.flow.teams.map(ids=>ids.map(id=>app.character(id)))
    return ['shoot','deep','handle','dish','dunk','speed','lock','swat','glass','power'].map(stat=>
      teams.map(team=>Math.round(team.reduce((sum,c)=>sum+c.stats[stat],0)/team.length)))
  })
  await select(page,'rules')
  const changes=[]
  for(const key of ['target','target','target','target','clock','clock','clock','clock','two','house','lights','keep']){
    await select(page,key)
    const {rules}=await context(page)
    changes.push([key,rules.target,rules.shotClock])
  }
  await press(page,'Escape')
  await page.evaluate(()=>{
    window.launches=[]
    app.startLocal=setup=>{
      const {devices,cfg}=app.configFor(setup)
      launches.push({setup,devices,ids:cfg.athletes.map(a=>a.id),slots:cfg.slots})
    }
  })
  await control(page,'c:random').evaluate(node=>node.click())
  await frames(page)
  const [launch]=await page.evaluate(()=>launches)
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('rimlight.ui.v1')))
  await page.reload()
  await ready(page)
  const restored=await context(page)
  await route(page,'menu')
  await select(page,'pickup')
  await select(page,'same')
  const same=await page.evaluate(()=>app.ui.ctx.flow.draft.picks.map(pick=>pick.id))
  await select(page,'again')
  await page.evaluate(()=>{Math.random=()=>.44})
  await select(page,'a:cannonball')
  // CPU picks its two players after the human's reveal.
  await page.waitForFunction(()=>app.ui.ctx.flow.draft?.picks.length===3,undefined,{timeout:7500})
  const before=await page.evaluate(()=>{cues.length=0;return app.ui.ctx.flow.draft.picks})
  await control(page,'a:cannonball').evaluate(node=>node.click())
  await frames(page)
  const duplicate=await page.evaluate(()=>({picks:app.ui.ctx.flow.draft.picks,error:cues.includes('error')}))
  await select(page,'random')
  const filled=await page.evaluate(()=>app.ui.ctx.flow.draft.picks)
  await press(page,'Escape')
  const undo=await page.evaluate(()=>app.ui.ctx.flow.draft.picks)
  return {crew,comparison,averages,baseline,changes,launch,saved,restored,same,before,duplicate,filled,undo}
}

test('099, 100 — Third Rail, comparison, every clock, seeded random court, saved six and a partial draft',async t=>{
  const r=await compareMenus(t,draft)
  assert.match(r.crew,/All Third Rail/i)
  assert.deepEqual(r.baseline.teams[0],['turnstile','laststop','express'])
  assert.deepEqual(r.comparison.bars,r.averages)
  assert.equal(r.comparison.bars.length,10)
  assert.equal(r.baseline.court,'underline')
  assert.equal(r.baseline.adaptive,true)
  assert.deepEqual(r.changes.slice(0,4).map(row=>row[1]),[11,15,21,11])
  assert.deepEqual(r.changes.slice(4,8).map(row=>row[2]),[30,0,12,20])
  assert.equal(r.launch.setup.court,'morro')
  assert.deepEqual(r.launch.ids,r.baseline.teams.flat())
  assert.deepEqual(r.launch.devices,[null])
  assert.deepEqual(r.launch.setup.rules,{target:11,shotClock:20,winByTwo:false,houseRule:false,lightsOut:false,makeItTakeIt:true,practice:false,difficulty:0})
  assert.equal(r.saved.court,'random')
  assert.deepEqual(r.saved.rules,r.restored.rules)
  assert.deepEqual(r.saved.last,r.restored.last)
  assert.deepEqual(r.same,r.baseline.teams.flat())
  assert.equal(r.before[0].id,'cannonball')
  assert.deepEqual(r.duplicate.picks,r.before)
  assert.equal(r.duplicate.error,true)
  assert.deepEqual(r.filled.slice(0,3),r.before)
  assert.equal(new Set(r.filled.map(p=>p.id)).size,6)
  assert.ok(r.undo.length<6)
})

test('099 — a removed custom makes Same six unavailable',async t=>{
  const r=await compareMenus(t,async page=>{
    await page.evaluate(()=>{
      const custom={...app.roster[0],id:'custom-six',nick:'RETURN'}
      app.profile.customs=[custom]
      const flow=app.ui.ctx.flow
      flow.last=[[custom.id,'turnstile','lanes'],['laststop','express','cannonball']]
      flow.save()
    })
    await select(page,'pickup')
    const before=await control(page,'same').count()
    await page.evaluate(()=>app.updateProfile({customs:[]}))
    await frames(page)
    const after=await control(page,'same').count()
    await page.reload()
    await ready(page)
    return {before,after,last:(await context(page)).last}
  })
  assert.deepEqual(r,{before:1,after:0,last:null})
})

