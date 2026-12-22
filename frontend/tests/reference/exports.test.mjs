// Traces to: L2-015, L2-068, L2-072
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {exportLedger} from '../../tools/recovery/exports.mjs'

test('047, 048, 125 — every public name resolves to an implementation and a consumer',()=>{
  const checked=readFileSync(new URL('../../docs/exports.tsv',import.meta.url),'utf8')
  assert.equal(checked,exportLedger())
  const props=checked.trimEnd().split('\n').filter(row=>row.includes('\tcourts/props/'))
  assert.equal(props.length,57)
  for(const row of props){
    const [,,,source,name,consumers]=row.split('\t')
    const code=readFileSync(new URL('../../src/'+source,import.meta.url),'utf8')
    assert.match(code,new RegExp('export\\s*\\{[^}]*\\b'+name+'\\b'))
    assert.ok(consumers)
    for(const id of consumers.split(',')){
      const group=props.some(line=>line.startsWith(id+'\t'))?'props':'venues'
      const importer=readFileSync(new URL('../../src/courts/'+group+'/'+id+'.js',import.meta.url),'utf8')
      assert.match(importer,new RegExp('import\\s*\\{[^}]*\\b'+name+'\\b'),id+' uses '+name)
    }
  }
  const table=readFileSync(new URL('../../docs/bindings.tsv',import.meta.url),'utf8')
  assert.throws(()=>exportLedger(table.replace(/^props\t13\t.*\n/m,'')),/Unknown export props/)
})

