// Traces to: L2-050, L2-066, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audit,checkSource} from '../../tools/recovery/audit.mjs'

const read=name=>readFileSync(new URL('../../docs/'+name+'.tsv',import.meta.url),'utf8')
test('125 — source audit covers every declaration and every byte. Deleting a region or binding is detected',()=>{
  const result=audit()
  assert.equal(result.regions,151)
  assert.equal(result.modules,23)
  assert.equal(result.aliases,211)
  assert.equal(result.workers,2)
  assert.ok(result.bindings>7000)
  assert.throws(()=>audit({regionsTable:read('regions').replace(/^base\t[^\n]+\n/m,'')}),/region/i)
  assert.throws(()=>audit({bindingsTable:read('bindings').replace(/^base\t1\t[^\n]+\n/m,'')}),/binding/i)
  assert.throws(()=>audit({aliasesTable:read('exports').replace(/^base\t[^\n]+\n/m,'')}),/alias/i)
})

test('125 — a compiled import, a retired loader, an embedded worker or hidden evaluation fails the source audit',()=>{
  for(const snippet of [
    'import "../../../legacy/assets/index-7IR6YfCS.js"',
    'export {x} from "../../legacy/assets/index-7IR6YfCS.js"',
    'import("./assets/index-7IR6YfCS.js")',
    'const lazy = () => import("../" + file)',
    'new Worker(URL.createObjectURL(new Blob([program])))',
    'eval(payload)','new Function("return 1")','__vitePreload(fn)'
  ])assert.throws(()=>checkSource('bad.js',snippet),/bad\.js/,snippet)
  assert.doesNotThrow(()=>checkSource('good.js','export const play = () => import("./game.js")'))
})
