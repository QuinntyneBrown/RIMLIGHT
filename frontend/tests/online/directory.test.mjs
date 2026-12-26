// Traces to: L2-002, L2-009, L2-043, L2-044, L2-063
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dev,launch,waitForText} from '../support/browser.mjs'
import {compareMenus} from '../support/routes.mjs'
import {menuPage,route,select,control,frames} from '../support/menus.mjs'

test('137 — the missing-server panel matches the source of truth',async t=>{
  await compareMenus(t,async page=>{
    await select(page,'online')
    await waitForText(page,/Play on this screen/)
    return page.locator('.noline').innerHTML()
  })
})

test('112 — standalone discovery explains the missing server and offers a direct local game',async t=>{
  const browser=await launch(t)
  const {page,errors,blocked}=await menuPage(browser,await dev(t))
  await route(page,'menu')
  await select(page,'online')
  await waitForText(page,/Play on this screen/)
  const message=await page.locator('.noline').innerText()
  // The server ships with the game again (issue 137), so the panel says how to start it.
  assert.match(message,/comes with the game/i)
  assert.match(message,/npm run build\s+npm start/)
  await select(page,'couch')
  assert.equal(await page.evaluate(()=>app.ui.ctx.nav.route.name),'draft')
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
})

test('112, 124 — public listings, first name cancellation, expired codes and choosing a private room',async t=>{
  const r=await compareMenus(t,async page=>{
    await page.evaluate(()=>{
      const net=app.net
      window.attempts=[]
      net.backend='page'
      net.probe=async()=>net.backend
      net.listRooms=async()=>[
        {code:'CD34',court:'underline',host:'Alex',phase:'lobby',players:6,max:6},
        {code:'FG56',court:'pier',host:'Kai',phase:'starting',players:2,max:6},
      ]
      const deny=async(...args)=>{
        attempts.push(args)
        net.status='error'
        net.error='This room has expired.'
        net.emit()
        throw Error(net.error)
      }
      net.join=(code,name)=>deny('join',code,name)
      net.create=({name,isPublic})=>deny('create',name,isPublic)
      net.quick=name=>deny('quick',name)
    })
    await select(page,'online')
    const room=control(page,'r:CD34')
    await room.waitFor({state:'visible'})
    const rooms=await page.locator('.room').allTextContents()
    const occupancy=await page.locator('.room em').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))
    await select(page,'quick')
    const input=page.locator('.typing input')
    await input.press('Escape')
    await frames(page)
    const cancelled=await page.evaluate(()=>[attempts.length,app.profile.name])
    await select(page,'r:FG56')
    await input.fill('  Mel  ')
    await input.press('Enter')
    await frames(page)
    const error=await page.locator('.online-say').textContent()
    await select(page,'code')
    await input.fill('CD')
    await input.press('Enter')
    await frames(page)
    const invalid=await page.evaluate(()=>attempts.length)
    await input.fill('cd-34')
    await input.press('Enter')
    await frames(page)
    await select(page,'quick')
    await select(page,'open')
    await select(page,'friends')
    const attempts=await page.evaluate(()=>window.attempts)
    return {rooms,occupancy,cancelled,invalid,error,attempts}
  })
  assert.equal(r.rooms.length,2)
  assert.match(r.rooms[0],/AlexFull, you can watchCD34/)
  assert.match(r.rooms[1],/KaiAbout to startFG56/)
  assert.deepEqual(r.occupancy,['6 of 6','2 of 6'])
  assert.deepEqual(r.cancelled,[0,'PLAYER 1'])
  assert.equal(r.invalid,1)
  assert.match(r.error,/expired/)
  assert.deepEqual(r.attempts,[['join','FG56','Mel'],['join','CD34','Mel'],['quick','Mel'],['create','Mel',false]])
})
