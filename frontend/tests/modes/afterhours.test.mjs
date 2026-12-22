// Traces to: L2-038, L2-039, L2-040, L2-041, L2-042
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'
import {press} from '../support/browser.mjs'
import {compareMenus} from '../support/routes.mjs'
import {ready,frames,route,select,control} from '../support/menus.mjs'

const active=['cannonball','turnstile','antenna']
const ids=['deepend','underline','nineclouds','pier','morro','mirage','icebox','lantern','glasshouse','crown']
const names='canStartWith newCircuit blockTiers blockOpen blockRules markBlockWon opposingLineup mayRecruit recruitAthlete swapStarter createCustomAthlete crews roster'

function app(g){
  return {crews:g.crews,roster:g.roster,character:id=>g.roster.find(c=>c.id===id)}
}

test('107 — restrictions on initial picks, all four difficulty rows and the eight-to-nine win boundary',async()=>{
  const result=compare(await pair(names),g=>{
    const game=app(g)
    const custom=g.createCustomAthlete('custom-friend')
    const checks=[game.character('lanes'),custom,game.character('turnstile'),game.character('breaker')].map(c=>g.canStartWith(game,['cannonball'],c))
    const maps=[0,1,2,3].map(difficulty=>{
      const initial=g.newCircuit([...active],difficulty)
      const rules=g.blockTiers.map(([court])=>g.blockRules(initial,court))
      const open=[]
      let run=initial
      for(let i=0;i<10;i++){
        open.push(ids.filter(court=>g.blockOpen(run,court)))
        run=g.markBlockWon(run,ids[i])
      }
      const eight=ids.slice(0,9).map(skip=>{
        const beaten=ids.slice(0,9).filter(id=>id!==skip)
        return g.blockOpen({...initial,beaten},'crown')
      })
      return {rules,open,eight,run}
    })
    return {checks,maps}
  })
  assert.deepEqual(result.checks,[false,true,true,false])
  assert.deepEqual(result.maps.map(m=>m.rules.map(r=>r.difficulty)),[[0,0,0,1],[0,1,1,2],[1,2,2,3],[2,3,3,3]])
  for(const map of result.maps){
    assert.deepEqual(map.rules.map(r=>r.target),[11,15,21,21])
    assert.deepEqual(map.open.map(row=>row.length),[3,3,6,6,6,9,9,9,9,10])
    assert.ok(map.eight.every(value=>!value))
    assert.deepEqual(map.run.beaten,ids)
    assert.ok(map.run.finished)
  }
})

test('108 — resident starters are replaced, a declined offer remains open, duplicate wins and recruiting are idempotent',async()=>{
  const r=compare(await pair(names),g=>{
    const game=app(g)
    const run=g.newCircuit([...active],1)
    const opponents=g.opposingLineup(game,run,'deepend')
    const first=g.markBlockWon(run,'deepend')
    const repeat=g.markBlockWon(first,'deepend')
    const signed=g.recruitAthlete(repeat,'lanes')
    const swapped=g.swapStarter(signed,'turnstile','lanes')
    const unavailable=g.swapStarter(swapped,'turnstile','whistle')
    return {run,opponents,first,repeat,signed,swapped,unavailable,
      after:g.opposingLineup(game,swapped,'deepend'),same:g.recruitAthlete(signed,'lanes')===signed,
      offers:[run,first,repeat,signed].map(c=>g.mayRecruit(game,c,'deepend'))}
  })
  assert.deepEqual(r.run.beaten,[])
  assert.deepEqual(r.opponents.slice(0,2),['lanes','whistle'])
  assert.equal(new Set([...active,...r.opponents]).size,6)
  assert.deepEqual(r.first.beaten,['deepend'])
  assert.deepEqual(r.repeat,r.first)
  assert.deepEqual(r.offers,[false,true,true,false])
  assert.ok(r.same)
  assert.deepEqual(r.swapped.active,['cannonball','lanes','antenna'])
  assert.deepEqual(r.unavailable,r.swapped)
  assert.equal(new Set([...r.swapped.squad,...r.after]).size,7)
})

const pins=page=>page.evaluate(()=>[...document.querySelectorAll('.circuit .pin')].map(p=>[p.dataset.f,p.classList.contains('lit'),p.getAttribute('aria-disabled')==='true']))
const city=page=>page.evaluate(()=>structuredClone(app.profile.circuit))
async function enterCity(page){
  await select(page,'afterhours')
  await page.waitForSelector('.circuit .pin')
}
async function reload(page){
  await page.evaluate(()=>app.flush())
  await page.reload()
  await ready(page)
  await route(page,'menu')
  await enterCity(page)
}

test('107 — valid custom, refused second crew member, reload and both choices in the reset warning',async t=>{
  const [g]=await pair('createCustomAthlete')
  const custom=g.createCustomAthlete('custom-street')
  const r=await compareMenus(t,async page=>{
    await select(page,'afterhours')
    await select(page,'a:cannonball')
    await page.evaluate(()=>{cues.length=0})
    await page.locator('.wall-cell.dark[aria-label=lanes i]').evaluate(n=>n.click())
    await frames(page)
    const refused=await page.evaluate(()=>cues.includes('error'))
    await select(page,'a:turnstile')
    await select(page,'a:custom-street')
    await select(page,'go')
    const saved=await city(page)
    const initial=await pins(page)
    await reload(page)
    const restored=await city(page)
    await press(page,'r')
    await select(page,'no')
    const retained=await city(page)
    await press(page,'r')
    await select(page,'yes')
    await page.evaluate(()=>app.flush())
    const cleared=await page.evaluate(()=>[app.ui.ctx.nav.route.name,app.profile.circuit,app.profile.customs.length,app.profile.records.games,JSON.parse(localStorage.getItem('rimlight.profile.v1')).circuit])
    return {refused,saved,initial,restored,retained,cleared}
  },{initial:{customs:[custom],records:{games:5}}})
  assert.ok(r.refused)
  assert.deepEqual(r.saved.active,['cannonball','turnstile',custom.id])
  assert.equal(r.initial.length,10)
  assert.equal(r.initial.filter(([,lit,locked])=>!lit&&!locked).length,3)
  assert.deepEqual(r.restored,r.saved)
  assert.deepEqual(r.retained,r.saved)
  assert.deepEqual(r.cleared,['circuitStart',null,1,5,null])
})

test('108 — decline, reopen Recruit, accept, cancel a swap and then start with the new lineup',async t=>{
  const circuit={squad:active,active,beaten:['deepend'],difficulty:2,finished:false}
  const r=await compareMenus(t,async page=>{
    await page.evaluate(()=>{app.ui.ctx.flow.circuitCourt='deepend'})
    await enterCity(page)
    await press(page,'f')
    await select(page,'nobody')
    const declined=await city(page)
    await press(page,'f')
    await select(page,'lanes')
    const recruited=await city(page)
    await control(page,'b:deepend').evaluate(n=>n.click())
    await frames(page)
    await select(page,'s:lanes')
    await press(page,'Escape')
    const canceled=await city(page)
    await select(page,'s:lanes')
    await select(page,'s:turnstile')
    const swapped=await city(page)
    await page.evaluate(()=>{app.startLocal=setup=>{window.setup=setup}})
    await select(page,'go')
    const setup=await page.evaluate(()=>window.setup)
    await reload(page)
    const restored=await city(page)
    return {declined,recruited,canceled,swapped,setup,restored}
  },{initial:{circuit}})
  assert.deepEqual(r.declined,circuit)
  assert.deepEqual(r.recruited.squad,[...active,'lanes'])
  assert.deepEqual(r.canceled,r.recruited)
  assert.deepEqual(r.swapped.active,['cannonball','lanes','antenna'])
  assert.deepEqual(r.setup.home,r.swapped.active)
  assert.equal(r.setup.rules.target,11)
  assert.equal(new Set([...r.swapped.squad,...r.setup.away]).size,7)
  assert.deepEqual(r.restored,r.swapped)
})

