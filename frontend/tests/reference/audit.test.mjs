// Traces to: L2-050, L2-066, L2-072
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audit,checkSource,checkDataImports} from '../../tools/recovery/audit.mjs'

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

test('125 — generated declaration names describe the symbol instead of its slot',()=>{
  const rows=read('bindings').trimEnd().split('\n').slice(1).map(row=>row.split('\t'))
  assert.ok(rows.every(row=>row.length===8&&/^(-|[1-9]\d*)$/.test(row[7])), 'Expected a contribution number or a dash')
  const unnamed=rows.filter(([, , ,name])=>/^[A-Za-z]+(?:Helper|Table|Limit|Controller|Settings|Value|Source|Result|Object|Text)\d+$/.test(name))
  assert.equal(unnamed.length,0,'Replace generated names such as '+unnamed.slice(0,3).map(row=>row[3]).join(', '))
})

test('125 — the extracted data and shaders all have a source import',()=>{
  const files=['data/shoes.json','shaders/cloth.glsl']
  const imports=new Map([['athletes/model.js',[
    "import patterns from '../data/shoes.json' with {type:'json'}",
    "import shader from '../shaders/cloth.glsl?raw'"
  ].join('\n')]])
  assert.equal(checkDataImports(files,imports),2)
  assert.throws(()=>checkDataImports([...files,'data/old.json'],imports),/old\.json/)
  assert.throws(()=>checkDataImports(files.slice(1),imports),/shoes\.json/)
})

test('125 — refreshing a maintained resource owner leaves one copy of the next declaration comment',()=>{
  const geometry=readFileSync(new URL('../../src/render/geometry.js',import.meta.url),'utf8')
  const labels=JSON.parse(readFileSync(new URL('../../tools/recovery/labels.json',import.meta.url)))
  const note=labels.index.jYt.purpose
  assert.equal(geometry.split(note).length-1,1,'A comment attached to both declarations must be emitted once')
})
