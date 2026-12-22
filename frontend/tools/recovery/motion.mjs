import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {parseExpression} from '@babel/parser'
import {declarations,source} from './inspect.mjs'

// Accept literal tables only. Never run the original data or initialization code.
export function literal(node) {
  switch(node.type) {
    case 'NumericLiteral': case 'StringLiteral': case 'BooleanLiteral': return node.value
    case 'NullLiteral': return null
    case 'UnaryExpression':
      if(node.operator==='-' && node.argument.type==='NumericLiteral') return -node.argument.value
      if(node.operator==='!' && node.argument.type==='NumericLiteral') return !node.argument.value
      break
    case 'ArrayExpression':
      return node.elements.map(literal)
    case 'ObjectExpression':
      return Object.fromEntries(node.properties.map(prop=>{
        if(prop.type!=='ObjectProperty'||prop.computed) throw Error('Computed table')
        const key = prop.key.name ?? prop.key.value
        if(key==='__proto__') throw Error('Unexpected object prototype')
        return [key,literal(prop.value)]
      }))
  }
  throw Error('Expected static value, got '+node.type)
}

export function unpackTables() {
  const tables=[]
  for (const module of ['data','acts']) {
    const rows=declarations.filter(d=>d.module===module)
    for (let i=0;i<rows.length;i++) {
      if(rows[i].kind!=='ArrayExpression'||rows[i+1]?.kind!=='StringLiteral')continue
      const read=d=>literal(parseExpression(source(d)).right)
      tables.push({CARDS:read(rows[i]), STORE:read(rows[i+1])})
    }
  }
  if(tables.length!==9)throw Error('Expected a movement table and eight action tables')
  return tables
}

// Offsets are half-bytes. Each sample consumes a four-bit delta or a 0xf marker and 16-bit residual.
export function validatePacked({CARDS,STORE},label) {
  const bytes=Buffer.from(STORE,'base64')
  const channelCount=12+2*7+2*5+2*5+3
  let cursor=0
  const nibble=offset=>offset%2 ? bytes[offset>>1]&15 : bytes[offset>>1]>>4
  for (const {id,at,n} of CARDS) {
    if (cursor!==at || !Number.isInteger(n) || n<=0) throw Error(label+': invalid span at '+id)
    for(let value=0; value<channelCount*n; value++){
      cursor+=nibble(cursor)===15 ? 5 : 1
      if(cursor>bytes.length*2)throw Error(label+': truncated data for '+id)
    }
  }
  if(Math.ceil(cursor/2)!==bytes.length)throw Error(label+': trailing bytes')
  return CARDS.length
}

export function writeTables(dir) {
  mkdirSync(dir,{recursive:true})
  const sets=unpackTables()
  for(const [i,table] of sets.entries()) {
    const name=i?'actions-'+i:'movement'
    validatePacked(table,name)
    writeFileSync(new URL(name+'.json',dir),JSON.stringify(table,null,2)+'\n')
  }
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  writeTables(new URL('../../src/motion/data/',import.meta.url))
