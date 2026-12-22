// Record public names across the old chunk boundary and the ordinary ES modules that replaced them.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {moduleId} from '../reference/module-id.mjs'
import {resolveBinding} from './regions.mjs'

const manifest=JSON.parse(readFileSync(new URL('../reference/manifest.json',import.meta.url)))
const files=manifest.files.filter(f=>f.path.endsWith('.js'))
const aliasesURL=new URL('../../docs/exports.tsv',import.meta.url)
const bindingsURL=new URL('../../docs/bindings.tsv',import.meta.url)

export function exportLedger(table=readFileSync(bindingsURL,'utf8')){
  const definitions=new Map(table.trimEnd().split('\n').slice(1).map(row=>{
    const [module,,symbol,name,file]=row.split('\t')
    return [module+':'+symbol,{file,name}]
  }))
  const ledger=['module\texport\tlocal\timplementation\tbinding\tconsumers']
  for(const entry of files){
    const module=moduleId(entry.path)
    for(const [alias,local] of Object.entries(entry.exports)){
      const {module:owner,symbol,library,name}=resolveBinding(module,local)
      const definition=definitions.get(owner+':'+symbol)
      let implementation=library??definition?.file
      let binding=name??definition?.name
      const users=files.filter(f=>Object.values(f.links).some(([from,key])=>from===module&&key===alias))
        .map(f=>moduleId(f.path))
      if(module==='data'||module==='acts'){
        implementation=module==='data'?'motion/data/movement.js':'motion/data/actions.js'
        binding=alias
        users.push('motion/load.js')
      }else if(alias==='build'){
        binding='build'
        users.push('courts/load.js')
      }
      if(!users.length||!binding||!implementation)throw Error('Unknown export '+module+':'+alias+' ('+local+')')
      ledger.push([module,alias,local,implementation,binding,users.join(',')].join('\t'))
    }
  }
  return ledger.join('\n')+'\n'
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=exportLedger()
  if(process.argv.includes('--write'))writeFileSync(aliasesURL,rows)
  else if(rows!==readFileSync(aliasesURL,'utf8'))throw Error('Run node tools/recovery/exports.mjs --write and review the changes')
  console.log(rows.trimEnd().split('\n').length-1,'public names checked')
}

