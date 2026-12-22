// Traces to: L2-019, L2-048, L2-049, L2-052
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'
import {roomMatch,sessionNames} from '../support/room-match.mjs'

const both=await games(sessionNames)
function remote(g,localSlots=[0]){
  let now=0
  const {start,host,send,bytes}=roomMatch(g)
  const sent=[]
  const client=new g.ClientSession({start,cfg:host.cfg,index:0,localSlots,rtt:40,now:()=>now,send:b=>sent.push(g.decodeInputPacket(b))})
  function advance(ms,command=g.neutralCommand){
    now+=ms
    return client.advance(ms/1000,()=>command).map(e=>e.type)
  }
  function publish(tick,events=[],held=true){
    host.state.tick=tick
    const frame=g.encodeSnapshotPacket({match:start.no,epoch:3,tick,held,events,echoes:[],ahead:[],state:g.encodeSnapshot(host.state)})
    client.frame(frame)
    return frame
  }
  return {host,client,send,bytes,sent,advance,publish}
}

test('118 — limit the queued snapshots, ignore repeats and late epochs, rebase after a delayed batch',()=>{
  const result=compare(both,g=>{
    const {host,client,send,bytes,advance,sent}=remote(g)
    send(0,0)
    send(1,0)
    host.update(0)
    host.update(250)
    host.update(500)
    assert.equal(bytes.length,15)
    for(const index of [0,2,1,3,2,4,5,6,6,7,8,10,9,11,12,13,14,14]){
      client.frame(bytes[index])
    }
    const stale=bytes.at(-1).slice()
    stale[3]=2
    client.frame(stale)
    const queue=client.queue.map(s=>s.tick)
    advance(20,{...g.neutralCommand,mx:1})
    advance(30)
    for(let i=0;i<10;i++){
      host.update(550+i*50)
      client.frame(bytes.at(-1))
      client.frame(bytes.at(-3))
      advance(50)
    }
    for(let i=0;i<6;i++)advance(32)
    const latest=g.decodeSnapshotPacket(bytes.at(-1))
    const expected=g.decodeSnapshot(latest.state)
    assert.deepEqual(client.official.score,expected.score)
    assert.equal(client.official.tick,expected.tick)
    assert.equal(client.official.ball.x,expected.ball.x)
    return {queue,sent:sent.map(s=>s.newest),tick:client.tick,accepted:client.probe.applied,epoch:client.probe.epoch}
  })
  assert.deepEqual(result.queue,[14,16,18,22,24,26,28,30])
  assert.ok(result.sent.length>=10)
  assert.ok(result.accepted>5)
  assert.equal(result.epoch,3)
})

test('118 — small correction decays while a nine-tick cut uses the received pose immediately',()=>{
  const r=compare(both,g=>{
    const {host,client,publish,advance}=remote(g)
    publish(1)
    advance(0)
    const x=client.view.athletes[0].x
    host.state.athletes[0].x=x+.5
    publish(2)
    advance(16)
    const gap=()=>Math.abs(client.view.athletes[0].x-client.official.athletes[0].x)
    const before=gap()
    advance(120)
    const decayed=gap()
    for(let i=0;i<12;i++)advance(120)
    const settled=gap()
    host.state.athletes[0].x=x+1
    publish(11)
    advance(16)
    return {before,decayed,settled,cut:gap(),tick:client.tick}
  })
  assert.ok(r.before>.49&&r.before<.51)
  assert.ok(r.decayed>.18&&r.decayed<.19)
  assert.ok(r.settled<.00001)
  assert.equal(r.cut,0)
  assert.equal(r.tick,11)
})

test('118 — corrected scoring, special and victory reach the sound and results consumers exactly once',()=>{
  const r=compare(both,g=>{
    const {host,client,publish,advance}=remote(g)
    const events=['score','special','win'].map(type=>({type,tick:6,key:type,a:3,b:-1,x:0,y:0,z:0,v:2,k:0}))
    client.show(events)
    assert.deepEqual(client.out,[])
    assert.deepEqual(client.secret,{score:true,lights:true,over:true})
    host.state.score[1]=21
    host.state.phase=g.matchPhases.GameOver
    host.state.winner=1
    const frame=publish(6,events)
    client.frame(frame)
    const first=advance(16)
    const news=client.news().map(e=>e.type)
    client.frame(frame)
    const next=advance(16)
    client.show(events)
    return {first,news,next,reported:client.news().length,replayed:client.out.length,score:client.view.score,winner:client.view.winner}
  })
  assert.deepEqual(r.first,['score','special','win'])
  assert.deepEqual(r.news,r.first)
  assert.deepEqual(r.next,[])
  assert.equal(r.reported+r.replayed,0)
  assert.equal(r.score[1],21)
  assert.equal(r.winner,1)
})
