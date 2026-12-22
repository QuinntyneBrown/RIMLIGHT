// Traces to: L2-044, L2-045, L2-046, L2-047, L2-063, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'

const protocol='normalizeRoomCode normalizeRoomText parseRoomRules parseRoomAction parseRoomClientMessage parseRoomHostMessage parseRoomHello parseRoomMatchStart parseLobbyPatch roomLimits roomGameDataHash buildRoomMatchConfig RoomTokenBucket createCustomAthlete defaultRules roster'

test('110 — room codes, player names, Unicode, chat and six-seat action limits',async()=>{
  const r=compare(await pair(protocol),g=>{
    const codes=[' cd-34 ','zzzz','3c 74','CDFGZ','too-short','AZ09','']
    const characters=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']
    const name=' José\u2028  A\u0000 B   '
    const names=[name,'Jose\u0301','  \n\t','123456789012345','😀'.repeat(16),null,5]
    const actions=[
      ...names.map(name=>({t:'name',name})),{t:'chat',text:'\t \u200B'},{t:'chat',text:'x'.repeat(300)},
      ...[[-1,0],[0,0],[5,3],[6,3],[0,4],[1.1,3]].map(([seat,player])=>({t:'sit',seat,player})),
      {t:'ready',ready:'true'},{t:'ready',ready:true},{t:'stand',player:-1},{t:'unknown'}
    ]
    const parsed=actions.map(g.parseRoomAction)
    for(const [i,a] of actions.entries()){
      const envelope=JSON.stringify({t:'act',a})
      assert.deepEqual(g.parseRoomClientMessage(envelope),parsed[i]?{t:'act',a:parsed[i]}:null)
    }
    return {codes:codes.map(g.normalizeRoomCode),allowed:characters.filter(c=>g.normalizeRoomCode('CDF'+c)).join(''),limits:g.roomLimits,parsed}
  })
  assert.deepEqual(r.codes,['CD34','ZZZZ','3C74',null,null,null,null])
  assert.equal(r.allowed,'CDFGHJKLMNPQRTVWXZ3479')
  assert.deepEqual(r.limits,{clients:16,localPlayers:4,name:14,chat:140,chatLog:40,json:12000,frame:1024,resumeMs:60000})
  assert.deepEqual(r.parsed.slice(0,5).map(x=>x?.name),['José A B','José',undefined,'12345678901234','😀'.repeat(14)])
  assert.ok(r.parsed.slice(5,8).every(x=>x===null))
  assert.equal(r.parsed[8].text.length,140)
  assert.deepEqual(r.parsed.slice(9).map(Boolean),[false,true,true,false,false,false,false,true,false,false])
})

test('110 — compatible messages, custom identity boundary, partial updates and malformed room data',async()=>{
  const r=compare(await pair(protocol),g=>{
    const rules={...g.defaultRules,practice:true}
    const hello={t:'hello',v:4,data:g.roomGameDataHash,key:'a'.repeat(64),want:{kind:'join',code:'cd-34'},name:' \t '}
    const legal=g.parseRoomClientMessage(JSON.stringify(hello))
    const athlete=g.createCustomAthlete('custom-peer')
    const action={t:'athlete',seat:0,id:athlete.id,custom:athlete}
    const players=g.roster.slice(0,6).map(c=>c.id)
    const start={no:1,seed:4294967295,court:'underline',rules,athletes:[athlete.id,...players.slice(1)],
      slots:[{athlete:0,lock:false,name:'  Mel  '},{athlete:3,lock:false,name:'Friend'}],
      drivers:[{peer:'host',player:0},{peer:'guest',player:1}]}
    const validated=g.parseRoomMatchStart(start)
    const built=g.buildRoomMatchConfig(validated,{[athlete.id]:athlete})
    const invalid=[
      ...[{target:13},{shotClock:7},{shotClock:61},{lightsOut:null},{winByTwo:1}].map(edit=>g.parseRoomRules({...rules,...edit})),
      g.parseRoomClientMessage({...hello,v:1.2}),g.parseRoomClientMessage('{'),g.parseRoomClientMessage({t:'unknown'}),
      g.parseRoomClientMessage({...hello,key:'short'}),g.parseRoomClientMessage({...hello,data:-1}),
      g.parseRoomAction({...action,id:players[0]}),g.parseRoomAction({...action,custom:{...athlete,id:'custom-other'}}),
      g.parseLobbyPatch({seats:[]}),g.parseLobbyPatch({phase:'won'}),g.parseLobbyPatch({customs:{other:athlete}}),
      g.parseRoomMatchStart({...start,athletes:players.slice(2)}),g.parseRoomMatchStart({...start,drivers:[]}),
      g.buildRoomMatchConfig(validated,{}),g.parseRoomHostMessage({t:'welcome',lobby:{}}),g.parseRoomHostMessage('!'),
      g.parseRoomHostMessage({t:'lobby',patch:{code:'CD34',rules:{...rules,shotClock:6}}})
    ]
    const update=g.parseRoomHostMessage(JSON.stringify({t:'lobby',patch:{phase:'results',unknown:true}}))
    const chat=g.parseRoomHostMessage({t:'chat',m:{id:1,from:'host',name:'  Ava  ',text:' a    b '}})
    const limiter=new g.RoomTokenBucket(1,5,0)
    const received=g.parseRoomHostMessage({t:'lobby',patch:{rules:{...rules,shotClock:19}}})
    return {legal,received,action:g.parseRoomAction(action),validated,built,invalid,update,chat,allowed:[0,0,0,0,0,0,999,1000].map(now=>limiter.take(now))}
  })
  assert.equal(r.legal.name,'PLAYER')
  assert.equal(r.received.patch.rules.shotClock,19)
  assert.equal(r.action.id,'custom-peer')
  assert.equal(r.built.athletes[0].id,r.action.id)
  assert.equal(r.validated.slots[0].name,'Mel')
  assert.equal(r.built.rules.practice,false)
  assert.deepEqual(r.validated.slots.map(s=>s.team),[0,1])
  assert.deepEqual(r.invalid.filter(v=>v!==null),[])
  assert.deepEqual(r.update,{t:'lobby',patch:{phase:'results'}})
  assert.equal(r.chat.m.text,'a b')
  assert.deepEqual(r.allowed,[true,true,true,true,true,false,false,true])
})


test('110, 114 — page authority keeps the previous rule when asked to set a non-menu shot clock',async()=>{
  const [reference,source]=await pair('PageLobbyAuthority parseRoomClientMessage')
  function changeRules(g){
    const room=new g.PageLobbyAuthority({now:()=>0,random:()=>123,isPublic:false,code:'CD34'})
    const host={id:'host'}
    room.lobby.hostId=host.id
    return [12,19,30,20,0,12,19].map(shotClock=>{
      const command=g.parseRoomClientMessage({t:'act',a:{t:'rules',rules:{...room.lobby.rules,shotClock}}})
      assert.equal(command.a.rules.shotClock,shotClock,'wire format remains compatible')
      room.act(host,command.a,0)
      return room.lobby.rules.shotClock
    })
  }
  assert.deepEqual(changeRules(reference),[12,19,30,20,0,12,19])
  assert.deepEqual(changeRules(source),[12,12,30,20,0,12,12])
})
