// Traces to: L2-043, L2-044, L2-045, L2-047, L2-048, L2-049, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair} from '../support/modules.mjs'
import {openRoom,roomSymbols} from '../support/room.mjs'
import {roomClock,overrideGlobals} from '../support/room-clock.mjs'

async function exercise(g){
  const clock=roomClock()
  const {room,connect,advance}=openRoom(g)
  const host=connect('Pat'),guest=connect('Rae')
  const initial=structuredClone(room.lobby)
  const summary=room.summary()
  guest.action('ready',{ready:true})
  host.action('start')
  advance(5000)
  const start=room.runner.start
  const deliveries=[],sockets=[]
  class Relay{
    OPEN=1
    readyState=1
    bufferedAmount=0
    constructor(url){
      assert.equal(url,'wss://local.invalid/ws')
      sockets.push(this)
      queueMicrotask(()=>this.onopen())
    }
    receive(message){this.onmessage({data:JSON.stringify(message)})}
    send(data){
      if(typeof data!=='string'){
        const frame=g.decodeInputPacket(data)
        deliveries.push(['report',frame.match,frame.epoch,frame.players])
        return
      }
      const m=JSON.parse(data)
      deliveries.push([m.t,m.a?.t??m.want?.kind])
      if(m.t==='list')this.receive({t:'rooms',rooms:[summary]})
      if(m.t==='hello'){
        if(m.want.kind==='quick'){
          this.receive({t:'gone',why:'missing',text:'Game expired'})
          return
        }
        this.receive({t:'welcome',index:1,you:guest.id,lobby:initial,start:null})
      }
    }
    close(){this.readyState=3;this.onclose?.()}
  }
  const restore=overrideGlobals({...clock.globals,WebSocket:Relay,window:{},location:{host:'local.invalid',protocol:'https:'}})
  try{
    let note
    const client=g.createRoomClient({...clock,random:()=>19,note:{read:()=>note,write:value=>note=value}})
    assert.deepEqual(await client.listRooms(),[summary])
    assert.equal(client.backend,'ws')
    await client.quick('Rae')
    const socket=sockets.at(-1)
    assert.equal(client.status,'online')
    assert.equal(client.you,guest.id)
    const patch=fields=>socket.receive({t:'lobby',patch:fields})
    patch({phase:'match'})
    socket.receive({t:'start',start})
    const first=client.session
    assert.deepEqual(first.localSlots,[1])
    room.runner.snapshot(5000)
    socket.onmessage({data:guest.frames.at(-1).buffer})
    first.advance(.01,()=>g.neutralCommand)
    assert.equal(first.probe.applied,1)
    for(let i=0;i<2;i++)patch({phase:'results',series:[1,0]})
    assert.equal(first.finished,true)
    assert.deepEqual(client.lobby.series,[1,0])
    client.send({t:'rematch'})
    patch({phase:'starting',countdown:3})
    assert.equal(first.closed,true)
    await clock.advance(3000)
    patch({phase:'match',countdown:0})
    socket.receive({t:'start',start:{...start,no:start.no+1,seed:1988}})
    assert.equal(client.session.start.no,start.no+1)
    client.send({t:'toLobby'})
    patch({phase:'lobby'})
    assert.equal(client.session,null)
    client.leave()
    assert.ok(sockets.every(s=>s.readyState===3))
    assert.equal(note,null)
    assert.deepEqual(clock.pending(),[])
    return deliveries
  }finally{restore()}
}

test('120, 124 — scripted WebSocket directory, expired quick match, creation, repeated results, rematch, lobby and explicit exit',async()=>{
  const [before,after]=await pair(roomSymbols,'createRoomClient decodeInputPacket neutralCommand')
  const deliveries=await exercise(before)
  assert.deepEqual(await exercise(after),deliveries)
  assert.deepEqual(deliveries.map(([t,op])=>op??t),['list','list','quick','create',1,'rematch','toLobby','bye'])
})
