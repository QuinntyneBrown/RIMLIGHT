// Traces to: L2-050, L2-052, L2-054, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair} from '../support/modules.mjs'

const both=await pair('createEffectJob synthesizeJob compileProceduralScore proceduralScoresById instrumentRecipes')
function jobs(g){
  const pcm=Float32Array.from({length:40000},(_,i)=>Math.sin(i/30)*.5)
  const menu=g.compileProceduralScore(g.proceduralScoresById.menu).jobs
  return [
    menu.find(job=>job.kind==='record'),
    menu.find(job=>job.kind==='tone'),
    menu.find(job=>job.kind==='drum'),
    {kind:'drum',use:'snare',p:{},pan:.2,seed:'snare2'},
    {kind:'cut',use:'scratch',p:{k:1,step:.1,long:.6},pcm,seed:17},
    {kind:'cut',use:'rewind',p:{},pcm,seed:17},
    g.createEffectJob('impulse'),
    g.createEffectJob('bounce'),
    g.createEffectJob('ui.move'),
    ...Object.keys(g.instrumentRecipes).map(use=>({
      kind:'tone',use,p:{},notes:[45,60],dur:.15,v:.65,seed:'test-'+use,pan:-.35,
    })),
  ]
}

function render(g,job) {
  const generator=g.synthesizeJob(job)
  let step,yields=0
  while(!(step=generator.next()).done)yields++
  const {sr,ch}=step.value
  assert.equal(sr,48000)
  const peaks=ch.map(channel=>{
    assert.ok(channel instanceof Float32Array)
    const peak=channel.reduce((max,x)=>Math.max(max,Math.abs(x)),0)
    assert.ok(peak>0&&Number.isFinite(peak),job.use)
    return peak
  })
  return {yields,peaks,ch}
}

test('082 — exact PCM, yield count and peak for every job family and all eighteen instruments',t=>{
  const [reference,source]=both
  const before=jobs(reference),after=jobs(source)
  assert.equal(before.length,27)
  let samples=0
  for(const [index,job] of after.entries()){
    const expected=render(reference,before[index])
    const actual=render(source,job)
    const name=job.kind+' '+job.use
    assert.deepEqual(actual.peaks,expected.peaks,name)
    assert.equal(actual.yields,expected.yields,name)
    for(const [i,channel] of actual.ch.entries()){
      const other=expected.ch[i]
      assert.equal(channel.length,other.length)
      assert.equal(Buffer.compare(Buffer.from(channel.buffer),Buffer.from(other.buffer)),0,name)
      samples+=channel.length
    }
    if(job.use==='impulse')assert.deepEqual([actual.ch.length,actual.ch[0].length,actual.yields],[1,4032,0])
    if(job.use==='bounce')assert.equal(actual.ch[0].length,7477)
    if(job.use==='room')assert.deepEqual([actual.ch.length,actual.ch[0].length,actual.yields],[2,512000,101])
    if(job.kind==='cut')assert.deepEqual(job.pcm,before[index].pcm)
  }
  t.diagnostic(samples+' samples checked without rounding')
})

test('082 — unknown effects and unsupported instruments fail explicitly',()=>{
  for(const [kind,label] of [['fx','effect'],['drum','drum'],['tone','instrument']])for(const g of both){
    assert.throws(()=>g.synthesizeJob({kind,use:'unknown',p:{}}).next(),{message:'unknown '+label+' unknown'})
  }
})
