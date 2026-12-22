// Traces to: L2-015, L2-050, L2-066, L2-067
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch,openPage,production,serve} from '../support/browser.mjs'
import {ready} from '../support/menus.mjs'

test('049, 095, 122 — a failed venue download can be retried on the same page',{timeout:240000},async t=>{
  const url=process.env.RIMLIGHT_DIST?await serve(t,process.env.RIMLIGHT_DIST):(await production(t)).url
  const browser=await launch(t)
  const {page,errors,blocked}=await openPage(browser,url,{viewport:{width:640,height:360}})
  let failures=0
  await page.route(/\/assets\/deepend-[\w-]+\.js(?:\?.*)?$/,route=>{
    failures++
    return failures===1?route.abort('failed'):route.continue()
  })
  await page.addInitScript(()=>localStorage.setItem('rimlight.profile.v1',JSON.stringify({settings:{quality:'low',volumes:{master:0}}})))
  await page.goto(url+'?inspect')
  await ready(page)
  const state=await page.evaluate(async()=>{
    app.stage.show('none')
    const world=app.world
    const before=app.profile.records.games
    let message=''
    try{await world.load('deepend')}catch(error){message=String(error)}
    const clean=!world.court&&!world.lights&&!world.scene.environment&&!world.scene.fog
    const retried=await world.load('deepend')
    const count=world.scene.children.filter(node=>node===retried.root).length
    const id=retried.id
    world.unload()
    return {message,clean,id,count,detached:!retried.root.parent,games:app.profile.records.games-before}
  })
  assert.match(state.message,/import|module|fetch|load/i)
  assert.deepEqual({...state,message:undefined},{message:undefined,clean:true,id:'deepend',count:1,detached:true,games:0})
  assert.equal(failures,2)
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
})
