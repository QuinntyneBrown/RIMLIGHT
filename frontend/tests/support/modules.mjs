// Tests run the original logic on its own. The import hook exists only in a test process.
// Neither frontend scripts nor the build load declaration tables or reference JavaScript.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { declarations } from '../../tools/recovery/inspect.mjs'
import { moduleId } from '../../tools/reference/module-id.mjs'
import { referencePath } from '../../tools/reference/fixture.mjs'

const frontend = new URL('../../',import.meta.url)
const root = new URL('src/',frontend)
const files = JSON.parse(readFileSync(new URL('tools/reference/manifest.json',frontend))).files
const readLines=readFileSync(new URL('docs/bindings.tsv',frontend),'utf8').trim().split('\n')
const headers=readLines.shift().split('\t')
export const bindings=readLines.map(line=>{
  const values=line.split('\t')
  return Object.fromEntries(headers.map((key,index)=>[key,values[index]]))
})
const byName=new Map(), refs=new Map(), local=new Map()
const refUrls=new Map()
for (const binding of bindings) {
  const {module,name,file}=binding
  const localUrl=new URL(file,root).href
  if (!local.has(localUrl))local.set(localUrl,[])
  local.get(localUrl).push(name)
  byName.set(module+':'+name,{...binding,localUrl})
}
const index = declarations.filter(d=>d.module==='index')

// Importing a helper such as snapshot() does not need the historical files.
function prepareReference() {
  if (refUrls.size) return
  const directory=referencePath()
  for (const file of files.filter(f=>f.path.endsWith('.js'))) {
    refUrls.set(moduleId(file.path),pathToFileURL(join(directory,file.path)).href)
  }
  for (const {module,name,original} of bindings) {
    const url=refUrls.get(module)
    if(!refs.has(url))refs.set(url,[])
    refs.get(url).push(original+' as '+name)
  }
}

registerHooks({
  load(url,context,next) {
    if (url.startsWith(root.href)) {
      if(url.endsWith('.glsl?raw'))return {format:'module',shortCircuit:true,source:'export default '+JSON.stringify(readFileSync(new URL(url),'utf8'))}
      if(url.endsWith('.css'))return {format:'module',shortCircuit:true,source:''}
    }
    const names=local.get(url), aliases=refs.get(url)
    if(!names&&!aliases) return next(url,context)
    const bytes = readFileSync(new URL(url))
    let source=bytes.toString('utf8')
    if (url===refUrls.get('index')) {
      // Leave the original identifiers and code intact, excluding the DOM preload and browser startup.
      const start=index[2].start - 'const '.length
      assert.equal(bytes.subarray(start,start+8).toString(),'const oz')
      source = bytes.subarray(start,index[6579].end).toString()+';\n'+bytes.subarray(index[6586].start).toString()
    }
    // The browser-only preload helper needs a document. For pure pose tests let the same
    // decoder populate the normal cache before any lazy clip is sampled. Browser cases
    // separately exercise the real load, including concurrent rejection and retry.
    const motion=byName.get('index:decodedMotion')
    if (url===refUrls.get(motion.module) || url===motion.localUrl) {
      source+='\nexport function __setMotion(library){'+(url===motion.localUrl?motion.name:motion.original)+'=library}\n'
    }
    // The same access to private functions is provided in each test realm.
    const descriptors=names ?? aliases.map(alias=>alias.split(' as ').reverse().join(':'))
    return {format:'module',shortCircuit:true,source:source+'\nexport const __testOnly = {' + descriptors.join(',')+'};\n'}
  }
})

// Select by readable name. Prefix a non-entry identifier with the original module ID (e.g. base:...).
export async function pair(...names) {
  prepareReference()
  const source={}, reference={}
  for(const key of names.flatMap(s=>s.trim().split(/\s+/))){
    const row = byName.get(key.includes(':')?key:'index:'+key)
    assert.ok(row,'Unmapped test subject '+key)
    const [before,after] = await Promise.all([import(refUrls.get(row.module)),import(row.localUrl)])
    for (const module of [before,after])assert.ok(Object.hasOwn(module.__testOnly,row.name),key)
    source[row.name]=after.__testOnly[row.name]
    reference[row.name]=before.__testOnly[row.name]
  }
  return [reference,source]
}

export async function withMotion(...names) {
  const both=await pair('getMotion unpackMotion',...names)
  const binding=byName.get('index:decodedMotion')
  const movement=await import('../../src/motion/data/movement.js')
  const {SETS}=await import('../../src/motion/data/actions.js')
  for(const [i,api] of both.entries()){
    if(api.getMotion())continue
    const realm=await import(i===0?refUrls.get(binding.module):binding.localUrl)
    const decoder=api.unpackMotion(movement,SETS)
    let step
    do {step=decoder.next()}while(!step.done)
    realm.__setMotion(step.value)
    assert.equal(api.getMotion(),step.value)
  }
  return both
}

// Return a plain, printable value without relying on class names, object identity or method names.
export function snapshot(value) {
  if (typeof value==='function')return '[function]'
  if (value===null||typeof value!=='object')return value
  if (ArrayBuffer.isView(value))return Array.from(new Uint8Array(value.buffer,value.byteOffset,value.byteLength))
  if (value instanceof ArrayBuffer)return Array.from(new Uint8Array(value))
  if (value instanceof Map)return [...value].map(snapshot)
  if (value instanceof Set)return [...value].map(snapshot)
  if (Array.isArray(value))return value.map(snapshot)
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,snapshot(v)]))
}

export function outcome(invoke) {
  try {return {value:snapshot(invoke())}}
  catch (error) {return {error:error.name,message:error.message}}
}

export function compare([reference,source],exercise,label) {
  const expected=snapshot(exercise(reference))
  const actual=snapshot(exercise(source))
  assert.deepEqual(actual,expected,label)
  return actual
}
