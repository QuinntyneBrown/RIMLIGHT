// Traces to: L2-043, L2-044, L2-045, L2-046, L2-047, L2-049, L2-063, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair} from '../support/modules.mjs'
import {openRoom,roomSymbols} from '../support/room.mjs'
import {compareMenus} from '../support/routes.mjs'
import {control,route,select,frames} from '../support/menus.mjs'

// Use one authority's actual lobby snapshots for both clients. No connection is made.
function fixtures(game){
  const {room,advance,connect}=openRoom(game)
  const host=connect('Alex'),guest=connect('Kai'),watcher=connect('Pat')
  watcher.action('stand',{player:0})
  host.action('chat',{text:'Ready to go?'})
  guest.action('chat',{text:'Yes!'})
  advance(300)
  const lobby=structuredClone(room.lobby)
  guest.action('athlete',{seat:3,id:'cannonball'})
  guest.action('ready',{ready:true})
  advance(300)
  const ready=structuredClone(room.lobby)
  host.action('start')
  advance(100)
  const counting=structuredClone(room.lobby)
  return {lobby,ready,counting,host:host.id,guest:guest.id,watcher:watcher.id}
}

test('115 — role actions, a taken player, change of athlete, ready cancellation, chat and one spectator start',async t=>{
  const [reference,recovered]=await pair(roomSymbols)
  const fixture=fixtures(reference)
  assert.deepEqual(fixtures(recovered),fixture)
  const {lobby,ready,counting,host,guest,watcher}=fixture
  assert.equal(ready.seats[3].athlete,'cannonball')
  assert.equal(counting.phase,'starting')
  const result=await compareMenus(t,async page=>{
    await page.evaluate(()=>{
      window.sent=[]
      window.preloads=[]
      window.launches=[]
      app.net.send=a=>sent.push(a)
      app.audio.prepare=()=>{}
      app.world.load=async id=>preloads.push(id)
      app.open=async(mode,setup,devices,start,cfg)=>launches.push([mode,devices,start().localSlots,cfg.court])
    })
    async function show(you,state){
      await page.evaluate(([you,lobby])=>{
        Object.assign(app.net,{backend:'page',status:'online',you,lobby})
        app.net.emit()
      },[you,state])
      await frames(page)
    }
    async function screen(){
      return page.evaluate(()=>({
        go:document.querySelector('.lobby [data-f="go"]').textContent,
        controls:['public','court','rules'].filter(id=>document.querySelector('.lobby [data-f="'+id+'"]')),
        seats:[...document.querySelectorAll('.lobby .plate')].map(n=>[n.getAttribute('aria-label'),n.classList.contains('me'),n.classList.contains('ready')]),
        chat:[...document.querySelectorAll('.lobby-chat span')].map(n=>n.textContent),
        watcher:document.querySelector('.lobby-watch')?.textContent,
      }))
    }
    await show(host,lobby)
    await route(page,'lobby')
    const owner=await screen()
    await select(page,'public')
    await show(guest,lobby)
    const visitor=await screen()
    await control(page,'s:0').hover()
    await frames(page)
    const taken=await page.locator('body').innerText()
    await select(page,'s:0')
    await select(page,'s:3')
    await select(page,'a:cannonball')
    await select(page,'go')
    await show(guest,ready)
    const waiting=await screen()
    await select(page,'go')
    await show(watcher,lobby)
    const spectator=await screen()
    await show(watcher,counting)
    await show(watcher,counting)
    const countdown=await page.locator('.lobby-count').textContent()
    const trace=await page.evaluate(()=>{
      app.net.session={localSlots:[],cfg:{court:app.net.lobby.nextCourt}}
      app.followRoom()
      app.followRoom()
      return {sent,preloads,launches,errors:cues.filter(x=>x==='error').length}
    })
    return {owner,visitor,waiting,spectator,countdown,taken:/taken/i.test(taken),...trace}
  })
  assert.deepEqual(result.owner.controls,['public','court','rules'])
  assert.deepEqual(result.visitor.controls,[])
  assert.deepEqual(result.spectator.controls,[])
  assert.match(result.owner.go,/tip off/i)
  assert.match(result.visitor.go,/ready/i)
  assert.match(result.waiting.go,/not ready/i)
  assert.match(result.spectator.go,/sit down/i)
  assert.match(result.spectator.watcher,/Pat is watching/i)
  assert.ok(result.spectator.seats.every(([,mine])=>!mine))
  assert.deepEqual(result.visitor.seats[3],['Kai',true,false])
  assert.deepEqual(result.waiting.seats[3],['Kai',true,true])
  assert.deepEqual(result.owner.chat.slice(-2),['AlexReady to go?','KaiYes!'])
  assert.ok(result.taken)
  assert.ok(result.errors>0)
  assert.deepEqual(result.sent,[{t:'public',on:false},{t:'athlete',seat:3,id:'cannonball'},{t:'ready',ready:true},{t:'ready',ready:false}])
  assert.equal(result.countdown,String(counting.countdown))
  assert.deepEqual(result.preloads,[counting.nextCourt])
  assert.deepEqual(result.launches,[['online',[],[],counting.nextCourt]])
})
