// Traces to: L2-043, L2-044, L2-048
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair} from '../support/modules.mjs'
import {roomClock,overrideGlobals,flush} from '../support/room-clock.mjs'
import {createTimer} from '../../src/online/timer.js'

function socketFactory(opened,reply=true){
  return class Socket{
    OPEN=1
    readyState=1
    bufferedAmount=0
    sent=[]
    constructor(url){
      this.url=url
      opened.push(this)
      queueMicrotask(()=>this.onopen())
    }
    close(code){
      this.readyState=3
      this.closed=code??true
      this.onclose?.()
    }
    send(data){
      this.sent.push(data)
      if(reply&&data==='{"t":"list"}'){
        this.onmessage({data:'not a reply'})
        this.onmessage({data:'{"t":"rooms","rooms":[]}'})
      }
    }
  }
}

async function discover(g){
  const clock=roomClock(),opened=[]
  const location={protocol:'file:',host:'court.example:1234'}
  const bridge={}
  const restore=overrideGlobals({...clock.globals,location,window:bridge,WebSocket:socketFactory(opened)})
  try{
    const offline=g.createRoomClient()
    assert.equal(await offline.probe(),'none')
    assert.deepEqual(await offline.listRooms(),[])
    let calls=0
    bridge.claude={use(key){
      assert.equal(key,'room')
      calls++
      return Promise.reject(Error('Not here'))
    }}
    for(const [protocol,ws] of [['http:','ws:'],['https:','wss:']]){
      location.protocol=protocol
      const client=g.createRoomClient()
      const first=client.probe()
      assert.equal(client.probe(),first)
      assert.equal(await first,'ws')
      assert.equal(opened.at(-1).url,ws+'//court.example:1234/ws')
      assert.deepEqual(opened.at(-1).sent,['{"t":"list"}'])
      assert.ok(opened.at(-1).closed)
    }
    assert.equal(calls,2)
    const client=g.createRoomClient()
    let release
    bridge.claude.use=()=>{calls++;return new Promise(resolve=>{release=resolve})}
    let resolved=false
    const fallback=client.probe().then(kind=>{resolved=true;return kind})
    const another=g.createRoomClient().probe()
    await clock.advance(3999)
    assert.equal(calls,3)
    assert.equal(resolved,false)
    await clock.advance(1)
    assert.equal(await fallback,'ws')
    assert.equal(await another,'ws')
    release({peers:()=>[]})
    await flush()
    const page=g.createRoomClient()
    assert.deepEqual(await Promise.all([page.probe(),page.probe()]),['page','page'])
    assert.deepEqual(await page.listRooms(),[])
    assert.equal(calls,3)
    assert.equal(opened.length,4)
    delete bridge.claude
    globalThis.WebSocket=socketFactory(opened,false)
    const failed=g.createRoomClient().probe()
    await clock.advance(2500)
    assert.equal(await failed,'none')
    assert.equal(opened.at(-1).closed,true)
    await clock.advance(1500)
    assert.deepEqual(clock.pending(),[])
    return {calls,urls:opened.map(ws=>ws.url)}
  }finally{restore()}
}

test('111 — shared probes, four-second wait, ws and wss selection, page preference, no available carrier',async()=>{
  const [before,after]=await pair('createRoomClient')
  assert.deepEqual(await discover(after),await discover(before))
})

test('111 — WebSocket backpressure only drops binary frames. Closing a line cancels the deadline and ignores late data',async()=>{
  for(const g of await pair('createWebSocketCarrier')){
    const clock=roomClock(),opened=[],events=[]
    const restore=overrideGlobals({WebSocket:socketFactory(opened)})
    try{
      const carrier=g.createWebSocketCarrier('ws://court.example/ws',clock.after)
      const line=await carrier.open({}, {text:t=>events.push(t),frame:b=>events.push([...b]),lost:()=>events.push('lost')})
      const socket=opened[0]
      assert.equal(socket.binaryType,'arraybuffer')
      socket.bufferedAmount=8191
      line.frame(Uint8Array.of(4,2))
      socket.bufferedAmount++
      line.frame(Uint8Array.of(9))
      line.send('hello')
      socket.onmessage({data:'abc'})
      socket.onmessage({data:Uint8Array.of(3).buffer})
      line.close()
      socket.onmessage({data:'late'})
      assert.deepEqual(socket.sent,[Uint8Array.of(4,2),'hello'])
      assert.deepEqual(events,['abc',[3]])
      assert.equal(socket.closed,1000)
      assert.deepEqual(clock.pending(),[])
    }finally{restore()}
  }
})

test('111 — blocked worker construction or late startup failure moves the active pace to one cancellable interval',async()=>{
  for(const blocked of [false,true]){
    const clock=roomClock(),ticks=[]
    let worker
    class Worker{
      constructor(){if(blocked)throw Error('blocked');worker=this}
      postMessage(ms){this.ms=ms}
      terminate(){this.stopped=true}
    }
    const restore=overrideGlobals({...clock.globals,Worker})
    try{
      const ticker=createTimer(()=>ticks.push(clock.now()))
      ticker.pace(12)
      if(worker){
        assert.equal(worker.ms,12)
        worker.onerror()
        assert.ok(worker.stopped)
      }
      await clock.advance(24)
      ticker.pace(7)
      await clock.advance(13)
      ticker.stop()
      await clock.advance(100)
      assert.deepEqual(ticks,[12,24,31])
      assert.deepEqual(clock.pending(),[])
    }finally{restore()}
  }
})

test('111 — a bridge throwing synchronously cannot strand probing. A successful page connection releases its timeout',async()=>{
  const [,g]=await pair('createRoomClient')
  const clock=roomClock()
  const restore=overrideGlobals({...clock.globals,location:{protocol:'file:'},window:{claude:{use(){throw Error('Disabled')}}}})
  try{
    // The prior test has a successful shared capability. Import the discovery module in a fresh realm.
    const {discoverRoomCarrier}=await import('../../src/online/transports/discovery.js?fresh')
    const client=g.createRoomClient({find:discoverRoomCarrier})
    assert.equal(await client.probe(),'none')
    assert.deepEqual(clock.pending(),[])
    window.claude.use=()=>({peers:()=>[]})
    assert.equal(await client.probe(),'page')
    assert.deepEqual(clock.pending(),[])
  }finally{restore()}
})
