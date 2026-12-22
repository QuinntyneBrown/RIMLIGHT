// Drive the actual authority through its public text and binary entry points.
// Each port gets its own copy of what crossed the wire.
import assert from 'node:assert/strict'
export const roomSymbols='PageLobbyAuthority roomGameDataHash roomProtocolVersion parseRoomHostMessage'
export function openRoom(g,{isPublic=true,seed=13,code='CD34'}={}){
  let now=0,visits=0
  const random=()=>seed=Math.imul(1664525,seed)+1013904223>>>0
  const room=new g.PageLobbyAuthority({code,isPublic,now:()=>now,random})
  const advance=ms=>{now+=ms;room.update()}
  function connect(name,hello={},origin='client'+(++visits)){
    const messages=[],frames=[]
    const port={
      send(json){
        const message=g.parseRoomHostMessage(json)
        assert.ok(message,'invalid '+JSON.parse(json).t+' from authority')
        messages.push(message)
      },
      frame(bytes){frames.push(bytes.slice())},
      close(){this.closed=true}
    }
    const id=room.connect(port,{t:'hello',v:g.roomProtocolVersion,data:g.roomGameDataHash,name,
      key:visits.toString(16).padStart(64,'0'),want:{kind:'join',code},...hello},origin)
    const action=(t,fields={})=>room.message(id,JSON.stringify({t:'act',a:{t,...fields}}))
    const seats=()=>room.lobby.seats.filter(s=>s.peer===id)
    const drop=()=>room.disconnect(id,port)
    return {id,origin,port,messages,frames,action,seats,drop}
  }
  return {room,advance,connect,now:()=>now}
}
