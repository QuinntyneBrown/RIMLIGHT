// Traces to: L2-044, L2-045, L2-046, L2-063, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'
import {openRoom,roomSymbols} from '../support/room.mjs'

test('114 — page room enforces four local positions, six seats, 16 connections and distinct identities',async()=>{
  const r=compare(await pair(roomSymbols),g=>{
    const {room,connect}=openRoom(g)
    const host=connect('Mel')
    for(const player of [1,2,3,4])host.action('sit',{seat:player,player})
    const peers=Array.from({length:16},()=>connect('Mel'))
    const last=peers.at(-1)
    assert.equal(last.port.closed,true)
    return {owned:host.seats().map(s=>s.player),connected:room.connected().map(c=>c.name),
      full:last.messages.at(-1),summary:room.summary(),spectators:room.lobby.watchers.length,joinable:room.joinable}
  })
  assert.deepEqual(r.owned,[0,1,2,3])
  assert.equal(r.connected.length,16)
  assert.equal(new Set(r.connected).size,16)
  assert.equal(r.full.why,'full')
  assert.equal(r.summary.players,6)
  assert.equal(r.spectators,13)
  assert.equal(r.joinable,false)
})

test('114 — guests cannot edit host settings, assign a second human’s athlete or take a foreign seat',async()=>{
  const r=compare(await pair(roomSymbols+' createCustomAthlete'),g=>{
    const {room,connect}=openRoom(g)
    const host=connect('Quinn'),guest=connect('Lee')
    const original=structuredClone(room.lobby)
    const [mine]=guest.seats(),[theirs]=host.seats()
    for(const [t,args] of [['public',{on:false}],['court',{id:'underline'}],['rules',{rules:{...original.rules,shotClock:12}}],
      ['cpu',{seat:2,on:true}],['kick',{peer:host.id}],['mix'],['start'],['athlete',{seat:theirs.index,id:mine.athlete}],
      ['sit',{seat:theirs.index,player:1}],['athlete',{seat:mine.index,id:theirs.athlete}]]){
      guest.action(t,args)
      assert.deepEqual(room.lobby,original,t)
    }
    const warning=guest.messages.at(-1).m.text
    const custom=g.createCustomAthlete('custom-athlete')
    host.action('athlete',{seat:theirs.index,id:custom.id,custom})
    guest.action('athlete',{seat:mine.index,id:custom.id,custom:{...custom,nick:'Slice'}})
    host.action('public',{on:false})
    host.action('court',{id:'underline'})
    host.action('cpu',{seat:2,on:true})
    return {warning,left:theirs.athlete,right:mine.athlete,keys:Object.keys(room.lobby.customs),lobby:room.lobby}
  })
  assert.match(r.warning,/taken/)
  assert.equal(r.left,'custom-athlete')
  assert.notEqual(r.left,r.right)
  assert.equal(r.keys.length,2)
  assert.equal(r.lobby.court,'underline')
  assert.equal(r.lobby.isPublic,false)
  assert.equal(r.lobby.seats[2].kind,'cpu')
})

test('114 — five chat lines in a burst, private throttle notice, refill and 40 retained messages',async()=>{
  const r=compare(await pair(roomSymbols),g=>{
    const {room,advance,connect}=openRoom(g)
    const host=connect('Jesse'),guest=connect('Ash')
    const post=i=>guest.action('chat',{text:'line '+i})
    for(let i=1;i<=6;i++)post(i)
    const accepted=room.lobby.chat.filter(m=>m.from===guest.id).length
    const warning=guest.messages.at(-1).m.text
    assert.equal(host.messages.at(-1).m.text,'line 5')
    advance(1428)
    post(7)
    assert.equal(room.lobby.chat.at(-1).text,'line 5')
    advance(1)
    post(8)
    assert.equal(room.lobby.chat.at(-1).text,'line 8')
    for(let i=9;i<=55;i++){advance(1500);post(i)}
    return {warning,accepted,retained:room.lobby.chat.map(m=>m.text)}
  })
  assert.equal(r.accepted,5)
  assert.match(r.warning,/One line/)
  assert.deepEqual(r.retained,Array.from({length:40},(_,i)=>'line '+(16+i)))
})

test('114 — second request through six seconds, cancel on readiness change, single launch after five seconds',async()=>{
  const r=compare(await pair(roomSymbols),g=>{
    const {room,advance,connect}=openRoom(g)
    const host=connect('Al'),guest=connect('Lee')
    host.action('start')
    advance(6001)
    host.action('start')
    assert.equal(room.lobby.phase,'lobby')
    assert.match(host.messages.at(-1).m.text,/Waiting for Lee/)
    advance(6000)
    host.action('start')
    assert.equal(room.lobby.countdown,5)
    advance(1000)
    guest.action('ready',{ready:false})
    assert.equal(room.lobby.phase,'lobby')
    guest.action('ready',{ready:true})
    host.action('start')
    const countdown=[room.lobby.countdown]
    for(const delay of [1000,1000,1000,1000,999,1,1]){
      advance(delay)
      countdown.push(room.lobby.countdown)
    }
    return {countdown,start:host.messages.filter(m=>m.t==='start'),summary:room.summary()}
  })
  assert.deepEqual(r.countdown,[5,4,3,2,1,1,0,0])
  assert.equal(r.start.length,1)
  assert.equal(r.start[0].start.drivers.length,2)
  assert.equal(r.summary.phase,'match')
})
