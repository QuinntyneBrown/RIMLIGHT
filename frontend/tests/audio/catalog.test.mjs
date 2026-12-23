// Traces to: L2-001, L2-052, L2-054, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {referencePath} from '../../tools/reference/fixture.mjs'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {audioGames,musicFixture} from '../support/audio.mjs'
import {compare} from '../support/modules.mjs'

const both=await audioGames('findPieceStartFrame getPieceDurationSeconds')
test('084 — all credits, source pages, file references and licensed pieces match',()=>{
  const catalog=compare(both,g=>g.musicCatalog)
  assert.equal(catalog.length,14)
  const referenceDirectory=referencePath()
  const paths=new Set()
  for(const {id,title,by,credit,page,licence,pieces} of catalog){
    assert.ok(id&&title&&by&&licence&&page)
    if(credit!==undefined)assert.ok(credit.length>0)
    for(const {file,bytes} of pieces){
      const actual=readFileSync(new URL('../../public/'+file,import.meta.url))
      const reference=readFileSync(join(referenceDirectory,file))
      assert.equal(actual.length,bytes)
      assert.equal(Buffer.compare(actual,reference),0,file)
      paths.add(file)
    }
  }
  assert.equal(paths.size,69)
})

test('084 — decode a real segment of every record and check cue points with the browser decoder',async t=>{
  const browser=await launch(t)
  const cuts=await compareBrowser(t,browser,'MusicPieceCache MusicSelector musicCatalog',page=>page.evaluate(async()=>{
    const {MusicPieceCache,MusicSelector,musicCatalog}=game
    const cache=new MusicPieceCache()
    const selector=new MusicSelector()
    const cuts=[]
    for(const song of musicCatalog){
      const piece=song.form[selector.start(song)]
      cache.want([{song,piece},{song,piece}])
      await cache.settled()
      const cut=cache.get(song,piece)
      if(!cut)throw Error('No cut for '+song.id)
      const {first,buffer}=cut
      const samples=Array.from(buffer.getChannelData(0).slice(first,first+16))
      cuts.push({id:song.id,first,length:buffer.length,channels:buffer.numberOfChannels,rate:buffer.sampleRate,samples})
    }
    return cuts
  }))
  assert.equal(cuts.length,14)
  for(const cut of cuts){
    assert.ok(cut.first>0&&cut.first<cut.length)
    assert.equal(cut.channels,2)
    assert.equal(cut.rate,48000)
  }
})

async function late(g){
  const {crate,dj,engine,music,context,advance}=musicFixture(g,{licensed:true})
  const bill=dj.bill('menu')
  const song=bill.songs[0]
  const piece=song.form[dj.start(song)]
  const entry=crate.item({song,piece})
  entry.raw=new Blob([new Uint8Array(5)])
  crate.decoder={async decodeAudioData(){throw Error('Damaged audio')}}
  const originalWarn=console.warn
  try{
    console.warn=()=>{}
    await crate.decode(entry)
  }finally{console.warn=originalWarn}
  assert.equal(entry.cut,null)
  assert.equal(entry.failed,1)
  assert.ok(crate.lost(song,piece))
  const credits=[]
  engine.onSong=()=>credits.push(engine.song?.id??null)
  engine.playMusic(bill)
  const pending=Promise.withResolvers()
  entry.raw=new Blob([new Uint8Array(5)])
  crate.decoder={decodeAudioData:()=>pending.promise}
  const decoding=crate.decode(entry)
  engine.playMusic(null,.1)
  const buffer=context.createBuffer(2,Math.ceil(g.getPieceDurationSeconds(song,piece)*48000)+48000,48000)
  buffer.getChannelData(0)[16]=.5
  pending.resolve(buffer)
  await decoding
  for(let i=0;i<22;i++)advance(.15)
  return {cut:entry.cut.first,playing:music.playing,credits,count:music.decks.length,starts:context.starts}
}

test('084 — a rejected decode is retryable and a delayed success cannot revive stopped music',async()=>{
  const before=await late(both[0]),after=await late(both[1])
  assert.deepEqual(after,before)
  assert.ok(after.cut>0)
  assert.equal(after.playing,false)
  assert.equal(after.count,0)
  assert.deepEqual(after.starts,[])
  assert.ok(after.credits.every(id=>id===null))
})
