// Traces to: L2-043, L2-044, L2-045, L2-046, L2-048, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'
import {pageNetwork,pageNames} from '../support/page-room.mjs'

const both=await pair(pageNames)
test('113 — page stream limits, Unicode fragmentation, duplicate, gap, replacement and acknowledgements',()=>{
  const message=JSON.stringify({story:'雪🌆 "near" ~'.repeat(200)})
  const result=compare(both,g=>{
    const inbox=new g.PageMessageInbox(),outbox=new g.PageMessageOutbox(3)
    const received=[],batches=[]
    const take=batch=>inbox.take(batch,text=>{received.push(text)})
    outbox.push(message)
    assert.ok(outbox.length>2)
    while(!outbox.empty){
      const batch=outbox.pack(600)
      assert.ok(g.isPageChunkBatch(batch))
      for(const part of batch.slice(2))assert.ok(g.measureJsonStringContentBytes(part.slice(1))<=560)
      assert.ok(take(batch))
      assert.ok(take(batch))
      batches.push(batch)
      outbox.read(inbox.last)
    }
    const n=inbox.last
    const continuous=[take([3,n+1,'Bstart']),take([3,n+3,'Dend','Agood']),take([3,n+5,'Bhold']),take([4,1,'Dold','Anew'])]
    const invalid=[[1,0],[1,1,4],[-1,1],[1,1,...Array(198).fill('A')],null].map(g.isPageChunkBatch)
    return {received,continuous,batches,invalid}
  })
  assert.deepEqual(result.received,[message,'good','new'])
  assert.deepEqual(result.continuous,[true,false,true,false])
  assert.ok(result.invalid.every(x=>!x))
})

async function lobby(g){
  const {page,clock,finish,memberships,close}=pageNetwork(g)
  const host=page('Host'),guest=page('Guest'),watch=page('Spectator')
  await finish(host.quick('Host'))
  const code=host.lobby.code
  await clock.advance(1200)
  const listing=await guest.listRooms()
  await finish(guest.quick('Lee'))
  assert.equal(guest.lobby.code,code)
  await finish(watch.join(code,'Kim'))
  watch.send({t:'stand',player:0})
  guest.send({t:'chat',text:'two on court'})
  await clock.advance(1200)
  const publicRooms=await watch.listRooms()
  assert.equal(memberships(),3)
  const clients=[host,guest,watch]
  for(const client of clients){
    assert.equal(client.backend,'page')
    assert.equal(client.lobby.watchers.length,1)
    assert.equal(client.lobby.watchers[0].id,watch.you)
    assert.equal(client.lobby.chat.filter(m=>m.text==='two on court').length,1)
  }
  host.send({t:'public',on:false})
  await clock.advance(1400)
  const hidden=await watch.listRooms()
  const original=watch.you
  watch.leave()
  await clock.advance(1700)
  assert.equal(memberships(),2)
  await finish(watch.join(code,'Kim'))
  assert.notEqual(watch.you,original)
  guest.send({t:'chat',text:'back'})
  await clock.advance(600)
  const deliveries=clients.map(c=>c.lobby.chat.filter(m=>m.text==='back').length)
  await close()
  return {listing,publicRooms,hidden,deliveries}
}

test('112, 113 — quick creation, public discovery, private room, rejoin and teardown on a local page channel',async()=>{
  const reference=await lobby(both[0])
  assert.deepEqual(await lobby(both[1]),reference)
  assert.equal(reference.listing[0].players,1)
  assert.equal(reference.publicRooms[0].players,2)
  assert.deepEqual(reference.hidden,[])
  assert.deepEqual(reference.deliveries,[1,1,1])
})
