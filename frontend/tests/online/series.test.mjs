// Traces to: L2-043, L2-044, L2-045, L2-046, L2-047, L2-048, L2-049, L2-053, L2-063, L2-064
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../support/match.mjs'
import {pageNetwork,pageNames} from '../support/page-room.mjs'

const both=await games(pageNames,'holdBall releaseBall scoreBasket')

function gamePoint(g,runner){
  // Set up the last basket on the actual authority, then use its own score,
  // event, snapshot and result handling. Never set the winner or the series.
  const state=runner.state
  const context=g.bindSimulationState(state,runner.cfg)
  context.dt=g.tickSeconds
  context.ev=runner.events
  state.phase=g.matchPhases.Live
  state.poss=0
  state.score[0]=runner.cfg.rules.target-1
  g.holdBall(context,state.athletes[0])
  g.releaseBall(context,g.ballModes.Shot,0)
  state.ball.worth=1
  g.scoreBasket(context,1)
}

async function playPageSeries(g){
  const {clock,page,finish,offline,close}=pageNetwork(g)
  const host=page('Host'),guest=page('Guest'),viewer=page('Spectator')
  const clients=[host,guest,viewer]
  const trace=[]
  const capture=()=>trace.push(clients.map(c=>({backend:c.backend,status:c.status,you:c.you,
    phase:c.lobby?.phase,code:c.lobby?.code,court:c.lobby?.court,slots:c.session?.localSlots,
    seats:c.lobby?.seats.map(s=>[s.kind,s.peer,s.player,s.athlete,s.ready]),watchers:c.lobby?.watchers,
    start:c.session?.start.no,series:c.lobby?.series,winner:c.session?.official.winner,score:c.session?.official.score.slice()})))
  async function play(ms){
    for(let step=0;step<ms;step+=40){
      for(const c of clients)c.session?.advance(.04,()=>c===guest?{...g.neutralCommand,mx:1}:g.neutralCommand)
      await clock.advance(40)
    }
  }
  await finish(host.quick('Host'))
  const {code}=host.lobby
  await clock.advance(1200)
  assert.equal((await guest.listRooms())[0].code,code)
  await finish(guest.join(code,'Lee'))
  await finish(viewer.join(code,'Kim'))
  viewer.send({t:'stand',player:0})
  guest.send({t:'court',id:'underline'})
  await clock.advance(500)
  capture()
  assert.ok(clients.every(c=>c.lobby.court==='random'))
  guest.send({t:'ready',ready:true})
  await clock.advance(300)
  host.send({t:'start'})
  await clock.advance(5300)
  capture()
  assert.deepEqual(clients.map(c=>c.session.localSlots),[[0],[1],[]])
  const room=host.line.host.room,runner=room.runner
  const original=clients.map(c=>c.session)
  await play(640)
  assert.equal(runner.slots[1].now.mx,1)
  const tick=runner.state.tick
  offline.add('Guest')
  await play(2320)
  capture()
  assert.equal(guest.status,'connecting')
  assert.ok(guest.session.frozen)
  assert.ok(runner.state.tick>tick+100)
  assert.deepEqual(runner.slots[1].now,g.neutralCommand)
  offline.clear()
  await play(960)
  assert.equal(guest.status,'online')
  assert.equal(guest.session,original[1])
  assert.equal(guest.session.frozen,false)
  assert.equal(runner.slots[1].now.mx,1)
  capture()
  gamePoint(g,runner)
  await play(400)
  assert.equal(runner.state.winner,0)
  for(const client of clients){
    assert.equal(client.lobby.phase,'results')
    assert.equal(client.session.official.winner,0)
    assert.equal(client.session.finished,true)
    assert.deepEqual(client.lobby.series,[1,0])
    const result=JSON.stringify({t:'lobby',patch:{phase:'results',series:[1,0]}})
    client.hear(result)
    client.hear(result)
    assert.deepEqual(client.lobby.series,[1,0])
  }
  assert.equal(room.lobby.chat.filter(m=>m.text.includes('take it')).length,1)
  capture()
  host.send({t:'rematch'})
  viewer.send({t:'rematch'})
  await clock.advance(450)
  assert.equal(room.lobby.phase,'results')
  guest.send({t:'rematch'})
  await clock.advance(220)
  assert.equal(host.lobby.countdown,3)
  capture()
  const remaining=room.startsAt-clock.now()
  assert.ok(remaining>2700&&remaining<3000)
  await clock.advance(remaining-1)
  assert.equal(room.lobby.phase,'starting')
  await clock.advance(450)
  capture()
  for(const [i,c] of clients.entries()){
    assert.equal(c.lobby.phase,'match')
    assert.ok(original[i].closed)
    assert.equal(c.session.start.no,original[i].start.no+1)
    assert.notEqual(c.session.start.seed,original[i].start.seed)
    assert.deepEqual(c.session.localSlots,original[i].localSlots)
    assert.deepEqual(c.lobby.series,[1,0])
  }
  host.send({t:'toLobby'})
  await clock.advance(500)
  host.send({t:'court',id:'underline'})
  await clock.advance(500)
  for(const c of clients){
    assert.equal(c.lobby.phase,'lobby')
    assert.equal(c.lobby.court,'underline')
    assert.equal(c.session,null)
  }
  capture()
  await close()
  for(const c of clients){
    assert.equal(c.lobby,null)
    assert.equal(c.status,'offline')
    assert.equal(c.unfinished,null)
  }
  return trace
}

test('119, 120, 124 — in-memory page transport from discovery through disconnect, game point, spectator vote, rematch and cleanup',async()=>{
  const original=await playPageSeries(both[0])
  assert.deepEqual(await playPageSeries(both[1]),original)
})
