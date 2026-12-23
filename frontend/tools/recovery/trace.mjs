// Keep the requirements index usable in a review checkout before npm ci. Issue 125.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const root=new URL('../../../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8').replaceAll('\r\n','\n')
const index='frontend/docs/coverage.md'

export function collect(){
  const folder='frontend/tests/'
  const tests=new Map()
  const names=readdirSync(new URL(folder,root),{recursive:true})
    .filter(name=>name.endsWith('.test.mjs')).map(name=>folder+name.replaceAll('\\','/'))
  for(const file of [...names,'tools/standalone.test.mjs'].sort()){
    tests.set(file,read(file).split('\n',1)[0])
  }
  return {l1:read('docs/specs/L1.md'),l2:read('docs/specs/L2.md'),tests}
}

function sections(spec,level){
  const entries=new Map()
  for(const section of spec.split(/^## /m)){
    const heading=/^(L[12]-\d{3}): (.+)$/m.exec(section.split('\n',1)[0])
    if(!heading || !heading[1].startsWith(level))continue
    const [,id,title]=heading
    if(entries.has(id))throw Error('Duplicate '+id)
    entries.set(id,{title,section})
  }
  if(!entries.size)throw Error('Missing '+level+' requirements')
  return entries
}

export function trace({l1,l2,tests}){
  const parents=sections(l1,'L1')
  const requirements=sections(l2,'L2')
  const unused=new Set(parents.keys())
  const rows=new Map()
  for(const [id,{title,section}] of requirements){
    const links=[...section.matchAll(/^\*\*Traces to:\*\* (.+)$/gm)]
    const parent=links[0]?.[1]
    if(links.length!==1||!parents.has(parent))throw Error(id+' needs one L1 parent, found '+parent)
    unused.delete(parent)
    if(!/^\d+\. Given .+\bwhen\b.+\bthen\b/im.test(section))throw Error(id+' needs a numbered Given/When/Then criterion')
    const proposed=/^\*\*Status:\*\* Proposed\b/m.test(section)
    rows.set(id,{id,title,parent,proposed,files:[]})
  }
  if(unused.size)throw Error('Missing child of '+[...unused].join(', '))
  for(const [file,header] of tests){
    if(!/^\/\/ Traces to: L2-\d{3}(, L2-\d{3})*$/.test(header))throw Error('Check the trace header of '+file)
    for(const id of new Set(header.match(/L2-\d{3}/g))){
      const row=rows.get(id)
      if(!row)throw Error(file+' names unknown requirement '+id)
      row.files.push(file)
    }
  }
  for(const {id,files,proposed} of rows.values()){
    if(!proposed&&!files.length)throw Error('No acceptance test for '+id)
  }
  return [...rows.values()]
}

export function coverage(rows){
  const lines=[
    '# Acceptance test index','',
    'Run `npm test` at the repository root to exercise these files. A link identifies test coverage for part of a requirement. See the [verification report](verification.md) for the scope and limitations of the comparisons.','',
    'Run `node frontend/tools/recovery/trace.mjs --write` after changing a requirement or a test header.','',
    '| [Parent](../../docs/specs/L1.md) | [Requirement](../../docs/specs/L2.md) | Acceptance tests |',
    '| --- | --- | --- |',
  ]
  for(const {id,title,parent,files} of rows){
    const links=files.map(file=>'['+file.replace(/^frontend\/tests\//,'').replace(/\.test\.mjs$/,'')+'](../../'+file+')')
    lines.push('| '+parent+' | '+id+' · '+title+' | '+(links.join(', ')||'Proposed. Separate evidence required.')+' |')
  }
  return lines.join('\n')+'\n'
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const inputs=collect()
  const rows=trace(inputs)
  const table=coverage(rows)
  if(process.argv.includes('--write'))writeFileSync(new URL(index,root),table)
  else if(table!==read(index))throw Error('Stale coverage index. Run node frontend/tools/recovery/trace.mjs --write')
  console.log(inputs.tests.size+' test files, '+rows.filter(r=>r.files.length).length+' linked requirements, '+
    rows.filter(r=>!r.files.length).length+' proposed targets without local verification')
}
