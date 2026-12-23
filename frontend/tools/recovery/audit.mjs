// Offline audit for a clean checkout. No package install and no evaluation of game code.
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join,posix} from 'node:path'
import {pathToFileURL} from 'node:url'
import {referencePath} from '../reference/fixture.mjs'
import {checkCoverage,regions,targetOf} from './regions.mjs'
import {declarations} from './inspect.mjs'
import {exportLedger} from './exports.mjs'

const frontend=new URL('../../',import.meta.url)
const read=path=>readFileSync(new URL(path,frontend),'utf8')
const manifest=JSON.parse(read('tools/reference/manifest.json'))
const modules=manifest.files.filter(f=>f.path.endsWith('.js'))
const labels=JSON.parse(read('tools/recovery/labels.json'))
// These unit groups have authored entry points, module workers or decoded data.
// Their complete byte spans remain in regions.tsv with the rest of the export.
const authored=new Set(['main.js','audio/worker.js','audio/worker-factory.js','online/timer.js',
  'online/interval-worker.js','motion/data/actions.js','motion/data/movement.js','courts/load.js'])
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const tsv=rows=>rows.map(row=>row.join('\t')).join('\n')+'\n'

export function regionLedger(){
  checkCoverage(regions)
  let total=0
  const rows=[['module','start','end','units','issues','purpose','destinations']]
  for(const region of regions){
    const {module,start,end,purpose,issues}=region
    const entries=declarations.filter(d=>d.module===module&&start<=d.start&&d.start<end)
    const targets=new Set(entries.map(targetOf))
    if(!entries.length||!targets.size)throw Error('Empty region '+module+':'+start)
    for(const target of targets){
      if(!target.includes(':')&&!existsSync(new URL('src/'+target,frontend)))throw Error('Missing region target '+target)
    }
    rows.push([module,start,end,entries.length,issues.join(','),purpose,[...targets].sort().join(',')])
    total+=entries.length
  }
  if(total!==declarations.length)throw Error('Unassigned declaration in region ledger')
  return tsv(rows)
}

function checkBindings(table){
  const expected=new Map()
  for(const d of declarations){
    const file=targetOf(d)
    if(file.includes(':')||authored.has(file))continue
    for(const symbol of d.names){
      const label=labels[d.module]?.[symbol]
      const name=typeof label==='string'?label:label?.name
      if(!name)throw Error('Unnamed binding '+d.module+':'+symbol)
      const row=[d.module,d.slot,symbol,name,file,d.start,d.end,label?.issue??'-'].join('\t')
      if(expected.has(row))throw Error('Duplicate binding '+row)
      expected.set(row,true)
    }
  }
  const lines=table.replace(/\n$/,'').split('\n').slice(1)
  for(const line of lines)if(!expected.delete(line))throw Error('Unexpected binding '+line)
  if(expected.size)throw Error('Missing binding '+expected.keys().next().value)
  return lines.length
}

export function checkSource(file,code){
  if(modules.some(entry=>code.includes(entry.path.slice(7))))throw Error(file+' names a compiled file')
  const forbidden=[
    [/(?:^|[\\/'"`])legacy[\\/]/im,'reference import'],
    [/\bassets\/[\w-]+-[\w-]{8}\.js\b/,'compiled asset'],
    [/\b(?:eval|Function|__vitePreload|__vite__mapDeps)\s*\(/,'code evaluation or retired build helper'],
    [/\bimport\s*\(\s*(?!\s*['"][^'"]+['"]\s*\))/,'nonliteral module path'],
    [/\bnew\s+Worker\s*\((?!\s*new\s+URL\s*\()/,'embedded worker']
  ]
  for(const [pattern,what] of forbidden)if(pattern.test(code))throw Error(file+' contains '+what)
}

// Split and renamed modules can leave obsolete JSON tables in the output tree.
// The converter emits literal static imports for data and shader files.
export function checkDataImports(files, sources){
  const available=new Set(files)
  const unused=new Set(files)
  for(const [file,source] of sources){
    for(const [,specifier] of source.matchAll(/\b(?:import|from)\s*["'](\.[^"'\n]*\.(?:json|glsl))(?:\?raw)?["']/g)){
      const path=posix.join(posix.dirname(file),specifier)
      if(!available.has(path))throw Error('Missing import '+path+' in '+file)
      unused.delete(path)
    }
  }
  if(unused.size)throw Error('Unreferenced data or shader '+[...unused].join(', '))
  return available.size
}

function checkRuntime(){
  const root=new URL('src/',frontend)
  const paths=readdirSync(root,{recursive:true}).map(path=>path.replaceAll('\\','/'))
  const data=paths.filter(path=>/\.(?:json|glsl)$/.test(path))
  const scripts=paths.filter(path=>path.endsWith('.js'))
  const sources=new Map()
  const hashes=new Set(modules.map(f=>f.sha256))
  let workers=0
  for(const file of scripts){
    const code=read('src/'+file)
    checkSource(file,code)
    sources.set(file,code)
    if(hashes.has(digest(code)))throw Error('Copied bundle in '+file)
    for(const match of code.matchAll(/\bnew\s+Worker\s*\(\s*new\s+URL\s*\(\s*["']([^"']+)["']/g)){
      const worker=new URL(match[1],new URL(file,root))
      if(!worker.href.startsWith(root.href)||!existsSync(worker))throw Error('Missing worker '+match[1])
      workers++
    }
  }
  if(workers!==modules.flatMap(f=>f.workers).length)throw Error('Missing module worker')
  checkSource('index.html',read('index.html'))
  return {scripts:scripts.length,workers,data:checkDataImports(data,sources)}
}

function checkFiles(){
  const reference=referencePath()
  const names=new Set(readdirSync(reference,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>join(e.parentPath,e.name)))
  for(const file of manifest.files){
    const path=join(reference,file.path)
    if(!names.delete(path)||digest(readFileSync(path))!==file.sha256)throw Error('Reference drift in '+file.path)
    if(file.role==='media'||file.role==='notices'){
      const copy=file.path.startsWith('assets/')?'src/assets/fonts/'+file.path.slice(7):'public/'+file.path
      if(digest(readFileSync(new URL(copy,frontend)))!==file.sha256)throw Error('Media drift in '+copy)
    }
  }
  if(names.size)throw Error('Extra reference file '+names.values().next().value)
  return manifest.files.length
}

export function audit({
  regionsTable=read('docs/regions.tsv'),
  bindingsTable=read('docs/bindings.tsv'),
  aliasesTable=read('docs/exports.tsv')
}={}){
  if(regionsTable!==regionLedger())throw Error('Stale or missing region ledger entries')
  const bindings=checkBindings(bindingsTable)
  if(aliasesTable!==exportLedger(bindingsTable))throw Error('Stale or missing alias ledger entries')
  return {files:checkFiles(),modules:modules.length,bytes:modules.reduce((sum,f)=>sum+f.bytes,0),
    regions:regions.length,declarations:declarations.length,bindings,aliases:aliasesTable.trim().split('\n').length-1,
    ...checkRuntime()}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--write'))writeFileSync(new URL('docs/regions.tsv',frontend),regionLedger())
  console.log(audit())
}
