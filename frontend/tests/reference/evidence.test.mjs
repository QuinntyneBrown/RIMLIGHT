// Traces to: L2-072
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {checkPins, checkContributions, fingerprint, parseReport, checkProduction} from '../../tools/recovery/evidence.mjs'

const json=name=>JSON.parse(readFileSync(new URL('../../'+name,import.meta.url)))

test('008, 126 — all direct version pins and their integrity records match the clean install',()=>{
  const pkg=json('package.json')
  const lock=json('package-lock.json')
  const pins=checkPins(pkg,lock)
  assert.equal(pins.three,'0.187.0')
  assert.equal(pins.preact,'10.29.8')
  const ranged=structuredClone(pkg)
  ranged.dependencies.preact='^10.29.8'
  assert.throws(()=>checkPins(ranged,lock),/preact/)
  lock.packages['node_modules/three'].version='0.186.0'
  assert.throws(()=>checkPins(pkg,lock),/three/)
  lock.packages['node_modules/three'].version=pins.three
  delete lock.packages['node_modules/vite'].integrity
  assert.throws(()=>checkPins(pkg,lock),/vite/)
})

test('125 — each reviewed slice has one proposal and its symbols must exist in the original module',()=>{
  const issues=[38,79]
  const first='38\t'+'a'.repeat(64)+'\tindex:uI'
  const second='79\t'+'b'.repeat(64)+'\tindex:eP,index:uI'
  const check=(...rows)=>checkContributions(['issue\tsha256\tinputs',...rows].join('\n')+'\n',issues)
  assert.deepEqual(check(first,second),{slices:2,units:3,distinct:2})
  assert.throws(()=>check(first),/79/)
  assert.throws(()=>check(first,first,second),/38/)
  assert.throws(()=>check(first,second.replace('index:eP','base:noSuchUnit')),/base:noSuchUnit/)
  assert.throws(()=>check(first.replace('aaa','123Z'),second),/38/)
})

test('126 — fingerprints detect renamed files and changed bytes across checkout platforms',()=>{
  const make=(file,data)=>[[file,Buffer.from(data)],['a.js',Buffer.from('export {}')]]
  const files=make('b.js','x\n')
  assert.equal(fingerprint(files),fingerprint(make('b.js','x\r\n').reverse()))
  assert.notEqual(fingerprint(files),fingerprint(make('c.js','x\n')))
  assert.notEqual(fingerprint(files),fingerprint(make('b.js','y\n')))
  assert.notEqual(fingerprint(make('b.png','x\n')),fingerprint(make('b.png','x\r\n')))
})

test('126 — the archived report must contain complete, passing Node test summaries',()=>{
  const success='ℹ tests 3\nℹ suites 0\nℹ pass 3\nℹ fail 0\nℹ cancelled 0\nℹ skipped 0\nℹ todo 0\n'
  assert.deepEqual(parseReport(success+success),[3,3])
  for(const invalid of ['',success.split('skipped')[0],success.replace('pass 3','pass 0'),
    ...['skipped','fail','cancelled','todo'].map(key=>success.replace(key+' 0',key+' 1'))]){
    assert.throws(()=>parseReport(invalid),/test/i)
  }
})

test('126 — standalone and full-checkout builds must report the same production scripts',()=>{
  const sha256='9b'.repeat(32)
  const line='ℹ Chromium 161.0.0.0, 30 scripts, JS manifest SHA-256 '+sha256+'\n'
  const isolated=line.replace('ℹ','#')
  assert.deepEqual(checkProduction(line+isolated),{chromium:'161.0.0.0',scripts:30,sha256})
  assert.throws(()=>checkProduction(line),/two production/i)
  assert.throws(()=>checkProduction(line+isolated.replace('9b','9a')),/differ/i)
  assert.throws(()=>checkProduction(line+isolated.replace('30 scripts','31 scripts')),/differ/i)
})
