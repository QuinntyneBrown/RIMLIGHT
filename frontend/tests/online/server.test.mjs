// Traces to: L2-043, L2-044, L2-046, L2-048, L2-064
// The real clients and WebSocket carrier talk to the real server over loopback.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {test} from 'node:test'
import {createRoomServer} from '../../server/rooms.js'
import {createRoomClient} from '../../src/online/transports/client.js'
import {createWebSocketCarrier} from '../../src/online/transports/socket.js'
import {scheduleTimeout} from '../../src/online/protocol/timeouts.js'

async function start(t,options){
  const rooms=createRoomServer(options)
  const server=createServer((req,res)=>res.writeHead(404).end())
  server.on('upgrade',rooms.upgrade)
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const address='127.0.0.1:'+server.address().port
  const clients=[]
  t.after(async()=>{
    for(const client of clients)client.leave()
    // Let each close handshake finish. Node's client lingers if both ends close at once.
    await new Promise(resolve=>setTimeout(resolve,200))
    rooms.close()
    server.closeAllConnections()
    server.close()
  })
  function client(){
    let note=null
    const made=createRoomClient({
      find:async()=>createWebSocketCarrier(`ws://${address}/ws`,scheduleTimeout),
      note:{read:()=>note,write:value=>{note=value}},
    })
    clients.push(made)
    return made
  }
  return {rooms,address,client}
}
async function until(check,what,ms=15000){
  const end=Date.now()+ms
  while(!check()){
    assert.ok(Date.now()<end,'timed out waiting for '+what)
    await new Promise(resolve=>setTimeout(resolve,20))
  }
}

test('137 — public rooms are listed and quick game joins them; private rooms are reached by code',async t=>{
  const {client}=await start(t)
  const host=client(),friend=client(),other=client(),lost=client()
  assert.equal(await host.probe(),'ws')
  assert.deepEqual(await host.listRooms(),[])
  await host.create({name:'Alex',isPublic:true})
  const listed=await friend.listRooms()
  assert.deepEqual(listed.map(r=>[r.code,r.host,r.players,r.phase]),[[host.lobby.code,'Alex',1,'lobby']])
  await friend.quick('Kai')
  assert.equal(friend.lobby.code,host.lobby.code)

  await other.create({name:'Mel',isPublic:false})
  assert.notEqual(other.lobby.code,host.lobby.code)
  assert.deepEqual((await lost.listRooms()).map(r=>r.code),[host.lobby.code])
  await lost.join(other.lobby.code.toLowerCase(),'Pat')
  assert.equal(lost.lobby.code,other.lobby.code)
  lost.leave()

  const absent=['CDFG','HJKL'].find(code=>code!==host.lobby.code&&code!==other.lobby.code)
  await assert.rejects(lost.join(absent,'Pat'),/no game with the code/i)
})

test('137 — quick game opens a public room when none is open',async t=>{
  const {client}=await start(t)
  const first=client()
  await first.quick('Alex')
  assert.equal(first.lobby.isPublic,true)
  assert.equal((await client().listRooms()).length,1)
})

test('137 — the server runs the countdown and the match, and keeps a dropped seat for its player',async t=>{
  const {client}=await start(t)
  const host=client(),guest=client()
  await host.create({name:'Alex',isPublic:true})
  await guest.join(host.lobby.code,'Kai')
  guest.send({t:'ready',ready:true})
  await until(()=>host.lobby.seats.some(s=>s.peer===guest.you&&s.ready),'ready')
  host.send({t:'start'})
  await until(()=>host.lobby.phase==='starting','countdown')
  await until(()=>host.session&&guest.session,'match start')
  assert.equal(host.session.start.seed,guest.session.start.seed)
  // Both clients report as loaded, then the server's clock runs the match.
  const neutral=()=>({mx:0,mz:0,ax:0,az:0,buttons:0})
  await until(()=>{
    for(const client of [host,guest])client.session?.advance(.02,neutral)
    return host.session.view.tick>60&&guest.session.view.tick>60
  },'live play')

  const seatsBefore=host.lobby.seats.filter(s=>s.peer===guest.you).map(s=>s.index)
  const you=guest.you
  guest.line.close()
  guest.dropped()
  await until(()=>guest.status==='online','reconnection')
  assert.equal(guest.you,you)
  assert.deepEqual(guest.lobby.seats.filter(s=>s.peer===you).map(s=>s.index),seatsBefore)
})

test('137 — other sites cannot open a socket, and an abandoned room is closed',async t=>{
  let now=0
  const {rooms,address,client}=await start(t,{now:()=>now+=1})
  const host=client()
  await host.create({name:'Alex',isPublic:true})
  host.leave()
  await until(()=>rooms.size===0,'the empty room to close')

  const {WebSocket}=await import('ws')
  const status=(path,origin)=>new Promise(resolve=>{
    const socket=new WebSocket(`ws://${address}${path}`,{origin})
    socket.on('open',()=>{socket.close();resolve(101)})
    socket.on('unexpected-response',(request,response)=>{request.destroy();resolve(response.statusCode)})
    socket.on('error',()=>resolve(0))
  })
  assert.equal(await status('/ws','https://elsewhere.example'),403)
  assert.equal(await status('/other'),404)
  assert.equal(await status('/ws',`http://${address}`),101)
})
