// Traces to: L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collect,trace,coverage} from '../../tools/recovery/trace.mjs'

test('125, 126 — every local requirement has a parent, criteria and a trace to an acceptance test',()=>{
  const inputs=collect()
  const rows=trace(inputs)
  assert.equal(rows.length,74)
  assert.equal(new Set(rows.map(row=>row.parent)).size,16)
  assert.deepEqual(rows.filter(row=>!row.files.length).map(row=>row.id),
    ['L2-059','L2-061','L2-065','L2-069','L2-070','L2-071'])
  assert.equal(coverage(rows),readFileSync(new URL('../../docs/coverage.md',import.meta.url),'utf8').replaceAll('\r\n','\n'))
})

test('125 — report the broken requirement or filename when a link, criterion or test trace is missing',()=>{
  const input=collect()
  assert.throws(()=>trace({...input,l1:input.l1+'\n## L1-999: Unlinked\n'}),/L1-999/)
  assert.throws(()=>trace({...input,l2:input.l2.replace('**Traces to:** L1-001','**Traces to:** L1-999')}),/L1-999/)
  assert.throws(()=>trace({...input,l2:input.l2.replace(/^(\d+\. )Given /gm,'$1Suppose ')}),/L2-001/)
  assert.throws(()=>trace({...input,l2:input.l2+'\n## L2-001: Duplicate\n'}),/Duplicate L2-001/)
  for(const header of ['// Traces to: L2-999','// Traces to: L2-0','// Missing trace']){
    const tests=new Map(input.tests)
    tests.set('forgotten.test.mjs',header)
    assert.throws(()=>trace({...input,tests}),/forgotten.test.mjs/)
  }
  assert.throws(()=>trace({...input,tests:new Map()}),/L2-001/)
})
