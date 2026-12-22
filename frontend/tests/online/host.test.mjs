// Traces to: L2-018, L2-045, L2-048, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'
import {roomMatch,sessionNames} from '../support/room-match.mjs'

const both=await games(sessionNames)
test('117 — held snapshots every 100 ms. After 12 s at least one player still needs to have loaded',()=>{
  const runs=compare(both,g=>[0,1,2].map(loaded=>{
    const {host,bytes,send}=roomMatch(g)
    for(const time of [0,99,100,125,199,200])host.update(time)
    assert.deepEqual(bytes.map(b=>g.decodeSnapshotPacket(b).held),[true,true,true])
    send(2,210)
    for(let i=0;i<loaded;i++)send(i,210)
    return [211,12000,12001].map(ms=>{host.update(ms);return host.held})
  }))
  assert.deepEqual(runs,[[true,true,true],[true,true,false],[false,false,false]])
})

test('117 — reject mismatched input. Bound host work and lead. Hold only after both drivers drop',()=>{
  const result=compare(both,g=>{
    const {host,bytes,send}=roomMatch(g)
    for(let i=0;i<3;i++)send(i,0)
    host.update(0)
    assert.equal(host.held,false)
    const next={players:1,newest:90,frames:[{...g.neutralCommand,mx:1}]}
    send(0,1,{...next,epoch:2})
    send(1,1,{...next,match:6})
    send(2,1,next)
    send(0,1,{...next,newest:91})
    assert.deepEqual([...host.feeds.values()].map(f=>f.last),[0,0,0])
    send(0,2,next)
    assert.equal(host.feeds.get(0).last,90)
    host.update(2000)
    const limited=host.state.tick
    const ticks=bytes.map(g.decodeSnapshotPacket).map(p=>p.tick)
    host.leave(1)
    host.update(2100)
    assert.equal(host.held,false)
    assert.ok(host.state.tick>limited)
    const live=host.state.slots.map(s=>s.live)
    const before=host.state.tick
    host.leave(0)
    host.update(2200)
    host.update(2300)
    assert.equal(host.held,true)
    assert.equal(host.state.tick,before)
    return {limited,ticks,live,final:g.decodeSnapshotPacket(bytes.at(-1))}
  })
  assert.equal(result.limited,15)
  assert.deepEqual(result.ticks,[2,4,6,8,10,12,14])
  assert.deepEqual(result.live,[1,0])
  assert.ok(result.final.held)
})
