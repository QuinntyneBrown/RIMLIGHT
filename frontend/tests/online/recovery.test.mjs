// Traces to: L2-048, L2-064, L2-067
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'
import {openRoom,roomSymbols} from '../support/room.mjs'
import {roomClock,overrideGlobals} from '../support/room-clock.mjs'

const both=await pair(roomSymbols+' createRoomClient roomVisitStorage')

test('119 — transfer, free the seats and forget the disconnected player only after the respective grace periods',()=>{
  const result=compare(both,g=>{
    const {room,connect,advance}=openRoom(g)
    const host=connect('Quinn')
    const next=connect('Lou')
    host.drop()
    const phases=[]
    for(const ms of [5000,1,9999,1,45000-1,1]){
      advance(ms)
      phases.push([room.lobby.hostId===next.id,host.seats().length,room.clients.has(host.id)])
    }
    return phases
  })
  assert.deepEqual(result,[[false,1,true],[true,1,true],[true,1,true],[true,0,true],[true,0,true],[true,0,false]])
})

test('119 — a denied session store uses memory through 59,999 ms. Leave clears the visit',()=>{
  const restore=overrideGlobals({sessionStorage:new Proxy({},{get(){throw Error('denied')}})})
  const original=Date.now
  let now=1000000
  Date.now=()=>now
  try{
    for(const g of both){
      const client=g.createRoomClient()
      client.place={code:'CD34',id:'one',seed:'demo',pass:100}
      client.remember()
      now+=59999
      assert.equal(g.createRoomClient().unfinished,'CD34')
      now+=1
      assert.equal(client.unfinished,null)
      client.remember()
      client.leave()
      assert.equal(g.roomVisitStorage.read(),null)
    }
  }finally{Date.now=original;restore()}
})

async function replay(g,changed){
  const {room,connect,advance}=openRoom(g)
  const host=connect('Host'),guest=connect('Guest')
  guest.action('ready',{ready:true})
  host.action('start')
  advance(5000)
  const clock=roomClock()
  const calls=[],sent=[]
  let handlers,note=null
  const carrier={kind:'page',async open(want,next){
    calls.push(clock.now())
    handlers=next
    if(calls.length>1&&calls.length<7)throw Error('Temporarily offline')
    return {
      send(text){
        const message=JSON.parse(text)
        sent.push(message.t)
        if(message.t==='hello'){
          const start=structuredClone(room.runner.start)
          if(changed&&calls.length>1)start.seed++
          next.text(JSON.stringify({t:'welcome',you:guest.id,index:calls.length===1?1:6,lobby:room.lobby,start}))
        }
      },frame(){},close(){}
    }
  }}
  const client=g.createRoomClient({...clock,random:()=>9,find:async()=>carrier,note:{read:()=>note,write:v=>note=v}})
  await client.join('cd-34','Guest')
  const old=client.session,original=handlers
  assert.deepEqual(old.localSlots,[1])
  original.lost()
  assert.equal(old.frozen,true)
  await clock.advance(7849)
  assert.equal(client.status,'connecting')
  await clock.advance(1)
  assert.equal(client.status,'online')
  assert.equal(old===client.session,!changed)
  assert.equal(old.closed,changed)
  assert.equal(client.session.frozen,false)
  assert.equal(client.session.index,6)
  original.lost()
  assert.equal(client.status,'online')
  client.leave()
  assert.equal(note,null)
  assert.deepEqual(clock.pending(),[])
  return {calls,sent}
}

test('119 — reconnect with backoff. Restore a matching start, replace a changed seed and ignore the stale line',async()=>{
  for(const changed of [false,true]){
    const before=await replay(both[0],changed)
    assert.deepEqual(await replay(both[1],changed),before)
    assert.deepEqual(before.calls,[0,150,550,1350,2850,5350,7850])
    assert.deepEqual(before.sent,['hello','hello','bye'])
  }
})
