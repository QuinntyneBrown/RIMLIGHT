// The only stand-in is the page API. Clients, discovery, admission, presence,
// fragmented streams, simulation, feedback and timeouts run unmodified.
import assert from 'node:assert/strict'
import {roomClock,flush} from './room-clock.mjs'
export const pageNames='createRoomClient createPageCarrier PageMessageInbox PageMessageOutbox splitPageMessage measureJsonStringContentBytes isPageChunkBatch'
export function pageNetwork(g){
  const clock=roomClock(5000)
  const groups=new Map(),clients=[],offline=new Set(),sessions=new Map()
  let sequence=0
  function channel(by,name){
    if(!groups.has(name))groups.set(name,new Map())
    const group=groups.get(name),peer='tab-'+(++sequence)
    const entry={by,peer,kind:'human',presence:{}}
    group.set(peer,entry)
    return {
      connected:()=>!offline.has(by),
      peers:()=>[...group.values()].filter(e=>!offline.has(e.by)).map(e=>({...e,isMe:e===entry})),
      async presence(patch){if(!offline.has(by)&&group.has(peer))entry.presence={...entry.presence,...structuredClone(patch)}},
      async join(key){return channel(by,key)},
      async leave(){group.delete(peer)}
    }
  }
  function page(name){
    let seed=clients.length+12
    const random=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const root=channel(name,'directory')
    const carrier=g.createPageCarrier(root,{...clock,random})
    const note={read:()=>sessions.get(name)??null,write:value=>value===null?sessions.delete(name):sessions.set(name,value)}
    const client=g.createRoomClient({...clock,random,find:async()=>carrier,note})
    clients.push(client)
    return client
  }
  async function finish(operation,budget=15000){
    let done=false,result,error
    operation.then(value=>{result=value;done=true},reason=>{error=reason;done=true})
    await flush()
    const end=clock.now()+budget
    while(!done&&clock.now()<end)await clock.advance(20)
    assert.ok(done,'operation did not settle in virtual time')
    if(error)throw error
    return result
  }
  const memberships=()=>[...groups].filter(([name])=>name!=='directory').map(([,members])=>members.size).reduce((a,b)=>a+b,0)
  async function close(){
    offline.clear()
    for(const client of clients.toReversed())client.leave()
    await clock.advance(6500)
    assert.equal(memberships(),0)
    assert.deepEqual(clock.pending(),[])
    assert.equal(sessions.size,0)
  }
  return {page,clock,finish,groups,clients,offline,sessions,memberships,close}
}
