// Traces to: L2-045, L2-048, L2-063, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,fixture,seat} from '../support/match.mjs'

const both=await games('encodeInputPacket decodeInputPacket encodeSnapshotPacket decodeSnapshotPacket peekSnapshotTick isValidSnapshotState')
const max={mx:-1,mz:0,ax:0,az:1,buttons:0xffff}
const wrap=bytes=>Uint8Array.of(111,222,...bytes,0).subarray(2,-1)
function change(bytes,offset,value){
  const copy=bytes.slice()
  copy[offset]=value
  return copy
}

test('116 — input bytes are interchangeable across builds for zero to four players and 0–32 ticks',()=>{
  for(const players of [0,1,2,4])for(const length of [0,1,32])for(const newest of [0,65536,0xffffffff]){
    const input={match:0x109,epoch:258,players,stamp:65535,ack:99,newest,
      frames:Array.from({length:players*length},(_,i)=>i%2?max:both[0].neutralCommand)}
    const packets=both.map(g=>g.encodeInputPacket(input))
    assert.deepEqual(packets[0],packets[1])
    assert.equal(packets[1].length,15+players*length*6)
    assert.deepEqual([...packets[1].slice(0,10)],[73,9,2,players,255,255,99,0,0,0])
    const decoded=both.map((g,i)=>g.decodeInputPacket(wrap(packets[1-i])))
    assert.deepEqual(decoded[1],decoded[0])
    assert.equal(decoded[1].newest,newest)
    assert.equal(decoded[1].frames.length,players*length)
    for(const g of both){
      const bytes=packets[0]
      for(const bad of [bytes.slice(0,-1),change(bytes,0,83),change(bytes,3,5),change(bytes,14,33)])assert.equal(g.decodeInputPacket(bad),null)
    }
  }
})

function snapshot(g,budget){
  const {cfg,state}=fixture(g,{slots:[seat(0),seat(3)]})
  state.score[0]=9
  state.tick=86000
  const score={type:'score',tick:85999,key:'bucket',a:1,b:-1,x:1.125,y:2,z:-3,v:2,k:0}
  const packet={match:259,epoch:257,tick:state.tick,held:false,state:g.encodeSnapshot(state),
    events:[score,{...score,type:'step',key:'step'}],
    ahead:[{slot:1,frames:[max,g.neutralCommand]}],
    echoes:[{index:1,stamp:96000,hold:70000,last:85997,at:85998,margin:-4}]}
  return {cfg,bytes:g.encodeSnapshotPacket(packet,budget)}
}

test('116 — cross-decode a scored state, echoes and queued inputs. Drop low priority events first when constrained',()=>{
  const packets=both.map(g=>snapshot(g))
  assert.deepEqual(packets[1].bytes,packets[0].bytes)
  for(const [i,g] of both.entries()){
    const bytes=packets[1-i].bytes
    assert.equal(g.peekSnapshotTick(wrap(bytes)),86000)
    assert.equal(g.peekSnapshotTick(bytes.slice(0,7)),0)
    const decoded=g.decodeSnapshotPacket(wrap(bytes))
    assert.deepEqual(decoded.echoes,[{index:1,stamp:30464,hold:65535,last:85997,at:85998,margin:-4}])
    assert.equal(decoded.ahead[0].frames[0].mx,-1)
    assert.deepEqual(decoded.events.map(e=>e.e.type),['score','step'])
    assert.equal(decoded.events[0].e.x,1.125)
    const restored=g.decodeSnapshot(decoded.state)
    assert.equal(restored.score[0],9)
    assert.equal(g.isValidSnapshotState(restored,packets[i].cfg),true)
    const trimmed=g.decodeSnapshotPacket(snapshot(g,bytes.length-18).bytes)
    assert.deepEqual(trimmed.events.map(e=>e.e.type),['score'])
    for(const edit of [
      s=>s.stats.pop(),s=>s.athletes.pop(),s=>s.slots.pop(),s=>s.slots[0].athlete=-1,
      s=>s.athletes[0].ai=[],s=>s.athletes[0].x=61,s=>s.athletes[0].act=21,
      s=>s.ball.owner=6,s=>s.ball.mode=6,s=>s.ball.z=Infinity,s=>s.phase=6,s=>s.time=NaN
    ]){
      const bad=structuredClone(restored)
      edit(bad)
      assert.equal(g.isValidSnapshotState(bad,packets[i].cfg),false,String(edit))
    }
    for(let end=0;end<bytes.length;end++)assert.equal(g.decodeSnapshotPacket(bytes.subarray(0,end)),null)
    const eventOffset=9+10+1+1+12+1
    const nan=bytes.slice()
    new DataView(nan.buffer).setFloat32(eventOffset+9,NaN,true)
    for(const bad of [change(bytes,0,73),change(bytes,8,255),change(bytes,eventOffset,255),nan,Uint8Array.of(...bytes,1)]){
      assert.equal(g.decodeSnapshotPacket(bad),null)
    }
  }
})
