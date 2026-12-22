import {seat} from './match.mjs'
export const sessionNames='HostSession ClientSession encodeInputPacket decodeInputPacket encodeSnapshotPacket decodeSnapshotPacket buildRoomMatchConfig EventJournal'
export function roomMatch(g,overrides={}){
  const start={no:7,seed:876,court:'underline',athletes:g.roster.slice(0,6).map(a=>a.id),
    rules:g.defaultRules,slots:[seat(0),seat(3)],drivers:[{peer:'one',player:0},{peer:'two',player:0}]}
  const bytes=[]
  const host=new g.HostSession({start,customs:{},now:0,epoch:3,publish:packet=>bytes.push(packet),...overrides})
  host.join(0,[0],0)
  host.join(1,[1],0)
  host.join(2,[],0)
  function send(index,at,args={}){
    const packet={match:7,epoch:3,players:index===2?0:1,stamp:at,ack:0,newest:0,frames:[],...args}
    host.input(index,g.decodeInputPacket(g.encodeInputPacket(packet)),at)
  }
  return {start,host,bytes,send}
}
