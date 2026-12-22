// Traces to: L2-005, L2-007, L2-015, L2-050, L2-066, L2-068, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects,compareBrowser} from '../support/subject-page.mjs'

const models='AthleteModelPool roster activeAthleteAtlases ExpressionScheduler buildAthleteModel assembleAthlete'

test('079 — a lineup, reused models, appearance and quality changes respect the six-model budget',async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,models,page=>page.evaluate(async()=>{
    const {AthleteModelPool,roster,ExpressionScheduler,activeAthleteAtlases}=game
    const pool=new AthleteModelPool()
    const ids=new Map()
    const lineup=roster.slice(0,6)
    const trace=[]
    const make=pool.make.bind(pool)
    let builds=0
    pool.make=(...args)=>{builds++;return make(...args)}
    const report=()=>[pool.ready.length,builds,activeAthleteAtlases.size,ExpressionScheduler.all.length]
    async function round(defs,detail){
      pool.hurry(defs,detail)
      const entries=await Promise.all(defs.map(def=>pool.take(def,detail)))
      for(const entry of entries){
        if(!ids.has(entry.model))ids.set(entry.model,ids.size)
        if(entry.anim.rig!==entry.model.rig||entry.double.rig===entry.anim.rig)throw Error('Shared pose state')
      }
      const used=entries.map(entry=>ids.get(entry.model))
      const counts=report()
      for(const entry of entries)pool.give(entry)
      trace.push({used,counts,ready:report()})
    }
    await round(lineup,0)
    await round(structuredClone(lineup),0)
    const edited=structuredClone(lineup)
    edited[1].look.top.base='#15cc20'
    await round(edited,0)
    await round(edited,1)
    pool.clear()
    return {trace,final:report()}
  }))
  assert.deepEqual(result.trace.map(r=>r.used),[[0,1,2,3,4,5],[0,1,2,3,4,5],[0,6,2,3,4,5],[7,8,9,10,11,12]])
  for(const {ready} of result.trace)assert.equal(ready[0],6)
  assert.deepEqual(result.final,[0,13,0,0])
})

test('079 — cancelling late builds, empty expectations and clearing pending work release ownership',async t=>{
  const browser=await launch(t)
  const [,source]=await subjects(t,models)
  const {page,errors}=await loadSubjects(browser,source)
  const result=await page.evaluate(async()=>{
    const {roster,activeAthleteAtlases,ExpressionScheduler,assembleAthlete,AthleteModelPool}=game
    const report=()=>[activeAthleteAtlases.size,ExpressionScheduler.all.length]
    const model=roster[0]
    const building=assembleAthlete(model,{detail:0})
    while(!ExpressionScheduler.all.length){
      if(building.next().done)throw Error('Cancellation point not available')
    }
    const allocated=report()
    building.return()
    const cancelled=report()
    const pool=new AthleteModelPool()
    pool.expect([model],0)
    const pending=pool.making.done
    pool.expect([],0)
    await pending
    const afterEmpty=[pool.ready.length,...report()]
    pool.expect([roster[3]],0)
    const beforeClear=pool.making.done
    pool.clear()
    await beforeClear
    const afterClear=[pool.ready.length,...report()]
    const item=await pool.take(model,0)
    const previous=item.model.root.getObjectByName('body')
    const released=[]
    for(const [key,resource] of Object.entries({geometry:previous.geometry,material:previous.material,map:previous.material.map})){
      resource.addEventListener('dispose',()=>released.push(key))
    }
    pool.give(item)
    pool.clear()
    const replacement=await pool.take(model,0)
    const next=replacement.model.root.getObjectByName('body')
    const reused=['geometry','skeleton','material'].filter(key=>previous[key]===next[key])
    pool.give(replacement)
    pool.clear()
    return {allocated,cancelled,afterEmpty,afterClear,released:released.sort(),reused,final:report()}
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(result.allocated,[1,1])
  assert.deepEqual(result.cancelled,[0,0])
  assert.deepEqual(result.afterEmpty,[0,0,0])
  assert.deepEqual(result.afterClear,[0,0,0])
  assert.deepEqual(result.released,['geometry','map','material'])
  assert.deepEqual(result.reused,[])
  assert.deepEqual(result.final,[0,0])
})
