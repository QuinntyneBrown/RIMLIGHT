import assert from 'node:assert/strict'
import {launch,dev,serve} from './browser.mjs'
import {referencePath} from '../../tools/reference/fixture.mjs'
import {frames,menuPage,route} from './menus.mjs'

export async function compareMenus(t,exercise,options={}){
  const browser=await launch(t)
  const results=[]
  for(const url of [await serve(t,referencePath()),await dev(t)]){
    const {page,errors,blocked}=await menuPage(browser,url,options)
    try{
      page.setDefaultTimeout(6000)
      await route(page,'menu')
      results.push(await exercise(page))
      await frames(page)
      assert.deepEqual(errors,[])
      assert.deepEqual(blocked,[])
    } finally{await page.close()}
  }
  assert.deepEqual(results[1],results[0])
  return results[1]
}

export const context=async page=>page.evaluate(()=>({
  route:app.ui.ctx.nav.route.name,humans:app.ui.ctx.flow.humans,teams:app.ui.ctx.flow.teams,
  last:app.ui.ctx.flow.last,court:app.ui.ctx.flow.court,rules:app.ui.ctx.flow.rules,
  adaptive:app.ui.ctx.flow.eases,climb:app.ui.ctx.flow.climb
}))
export async function button(page,pad,key){
  for(const value of [1,0]){
    await page.evaluate(([id,key,value])=>{pads[id].buttons[key]=value},[pad,key,value])
    await frames(page,2)
  }
}

