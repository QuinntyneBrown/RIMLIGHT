// Traces to: L2-001, L2-050, L2-052, L2-054, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from '../support/match.mjs'
import {compare} from '../support/modules.mjs'
import {audioGames,seeded,musicFixture} from '../support/audio.mjs'

const both=await audioGames()

test('084 — credits, repeated selection, court rotation, user override, results and stopping',()=>{
  const result=compare(both,g=>seeded(()=>{
    const {context,engine,music,dj,advance}=musicFixture(g,{licensed:true,decoded:true})
    const transitions=[],credits=[]
    engine.onSong=()=>credits.push(engine.song?.id??null)
    function play(id){
      if(id==='underline')dj.opened(id)
      const selection=id?dj.bill(id):null
      engine.playMusic(selection,.05)
      for(let n=0;n<48;n++)advance(.125)
      transitions.push({cue:music.bill?.id,current:engine.song?.id??null,choices:selection?.songs.map(d=>d.id),
        playing:music.playing,active:music.decks.length,section:music.where})
    }
    for(const id of ['menu','select','select','underline','results','underline'])play(id)
    dj.choice='wolf'
    play('pier')
    play(null)
    return {credits,transitions,starts:context.starts,stops:context.stops}
  }))
  const {transitions,credits}=result
  assert.equal(transitions[0].current,'lemme-see-yo-hands')
  assert.equal(transitions[1].current,'night-city')
  assert.equal(transitions[2].active,1)
  assert.notDeepEqual(transitions[3].choices,transitions[5].choices)
  assert.deepEqual(transitions[6].choices,['wolf'])
  assert.equal(transitions.at(-1).active,0)
  assert.ok(credits.includes('night-city'))
  assert.equal(credits.at(-1),null)
})

function venue(g,court){
  const {engine,context,mixer,advance,music,dj}=musicFixture(g)
  const {state}=fixture(g)
  const bill=dj.bill(court.music)
  engine.setCourt(court.id,bill)
  engine.playMusic(bill,.2)
  engine.court.cast=g.roster.slice(0,6)
  const changes=[]
  function play(ticks,paused=false){
    for(let i=0;i<ticks;i++){
      state.tick++
      advance(.1)
      engine.update(.1,{x:0,z:0,hype:.4,slow:1,lightsOut:+engine.dark,paused,state})
    }
    const beat={}
    const playing=music.read(context.currentTime,beat)
    changes.push({playing,beat,mode:music.mode,next:music.nextBarLine(),where:music.where,
      paused:mixer.paused,starts:context.starts.length})
  }
  play(64)
  const original=music.deck
  for(const type of ['score','lightsOut','lightsOn']){
    engine.onEvent({type,tick:state.tick,a:0,b:1,k:0,x:2,y:0,z:1,v:.8})
    play(4)
  }
  play(6,true)
  engine.onEvent({type:'win',tick:state.tick,a:0,b:1,k:0,x:2,y:0,z:1,v:1})
  play(8)
  const other=court.id==='mirage'?'pier':'mirage'
  engine.setCourt(other,dj.bill(other))
  engine.playMusic(dj.bill(other),.15)
  play(21)
  const retired=[original.out.outputs,original.verb.outputs,...original.feedback.map(node=>node.outputs)]
  const active=music.decks.length
  engine.setCourt(null,null)
  engine.playMusic(null,.05)
  for(let i=0;i<15;i++)advance(.1)
  return {changes,active,remaining:music.decks.length,retired,starts:context.starts,stops:context.stops,ops:context.ops}
}

test('085 — all ten venue scores schedule the same notes, bars and transitions on a fixed clock',()=>{
  for(const court of both[1].courts){
    const {changes,retired,active,remaining}=compare(both,g=>seeded(()=>venue(g,court)),court.id)
    assert.ok(changes[0].starts>6)
    assert.ok(changes[0].next>6.3)
    assert.equal(changes[2].mode,'dark')
    assert.equal(changes[4].paused,true)
    assert.equal(changes[5].paused,false)
    assert.ok(retired.every(outputs=>!outputs.length))
    assert.equal(active,1)
    assert.equal(remaining,0)
  }
})

function eventSequence(g,repeat){
  const {engine,context,effects,dj,advance}=musicFixture(g)
  const {state}=fixture(g)
  engine.court.cast=g.roster.slice(0,6)
  const timeline=[]
  for(const court of repeat?['underline','mirage','underline']:['underline']){
    engine.setCourt(court,dj.bill(court))
    const play=()=>{
      advance(.13)
      engine.update(.13,{state,side:(x,z)=>x/9-z/16,x:0,z:0,hype:.45,lightsOut:0,slow:1,paused:false})
    }
    play()
    const ambience=engine.air.bed?.src.buffer.key
    const oldBed=engine.air.bed
    for(const type of ['dribble','foot','rim','score','win']){
      const from=effects.length
      const event={type,tick:10,a:0,b:1,k:0,x:2,y:0,z:1,v:.8}
      if(type==='foot')engine.court.onBeat(event,true)
      else engine.onEvent(event)
      if(type==='dribble')engine.onEvent(event)
      play()
      timeline.push({court,ambience,type,cues:effects.slice(from)})
    }
    engine.setCourt(null,null)
    assert.equal(engine.air.bed,null)
    assert.ok(Number.isFinite(oldBed.end))
  }
  return {timeline,starts:context.starts,stops:context.stops}
}

test('086 — rapid dribbles coalesce, and foot, rim, score and win respect panning and venue changes',()=>{
  const result=compare(both,g=>seeded(()=>eventSequence(g,true)))
  const [first,step,rim,score,win]=result.timeline
  assert.equal(first.cues.filter(([key])=>key.includes('bounce')).length,1)
  assert.ok(first.cues.some(cue=>cue[3]>0))
  for(const [entry,name] of [[step,'step'],[rim,'rim'],[score,'react'],[win,'finale']]){
    assert.ok(entry.cues.some(([key])=>key.startsWith('fx:'+name+'|')),entry.type)
  }
  assert.notEqual(first.ambience,result.timeline[5].ambience)
  assert.equal(first.ambience,result.timeline[10].ambience)
  const replay=compare(both,g=>seeded(()=>eventSequence(g,false)))
  assert.deepEqual(result.timeline.slice(0,5),replay.timeline)
})
