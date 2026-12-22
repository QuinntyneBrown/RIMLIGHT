// Traces to: L2-001, L2-050, L2-066, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readdirSync,readFileSync} from 'node:fs'
import {dirname,join,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parse} from '@babel/parser'
import traverse from '@babel/traverse'

const source=fileURLToPath(new URL('../../src/',import.meta.url))
const browser=new Set((
  'Array ArrayBuffer Atomics Audio AudioContext BigInt Blob Boolean BroadcastChannel CanvasRenderingContext2D '+
  'DataView Date DOMException DOMParser Error Event EventTarget File Float32Array Float64Array Function '+
  'HTMLElement HTMLInputElement HTMLTextAreaElement HTMLCanvasElement Image ImageData Infinity Int8Array '+
  'Int16Array Int32Array JSON KeyboardEvent Map Math MessageChannel MouseEvent Number NaN Object OffscreenCanvas '+
  'Promise Proxy RTCPeerConnection RangeError Reflect RegExp ResizeObserver Set String Symbol TextDecoder TextEncoder '+
  'TypeError URL URLSearchParams Uint8Array Uint8ClampedArray Uint16Array Uint32Array WeakMap WeakSet WebSocket '+
  'Worker AbortController atob btoa cancelAnimationFrame clearInterval clearTimeout console createImageBitmap crypto '+
  'decodeURIComponent devicePixelRatio document encodeURIComponent fetch globalThis history innerHeight innerWidth '+
  'isFinite localStorage location matchMedia navigator parseFloat parseInt performance queueMicrotask '+
  'requestAnimationFrame requestIdleCallback self sessionStorage setInterval setTimeout structuredClone '+
  'AudioBuffer OfflineAudioContext addEventListener removeEventListener Path2D Element undefined window'
).split(/\s+/))

test('007, 046, 125 — all modules resolve their names, including paths used only by reflective courts',()=>{
  const broken=[]
  const graph=new Map()
  const namesByFile=new Map()
  const table=readFileSync(new URL('../../docs/bindings.tsv',import.meta.url),'utf8')
  for(const row of table.trimEnd().split('\n').slice(1)){
    const [sourceId,slot,,binding,file]=row.split('\t')
    if(!namesByFile.has(file))namesByFile.set(file,new Map())
    const expected=namesByFile.get(file)
    assert.ok(!expected.has(binding),file+' duplicate '+binding)
    expected.set(binding,sourceId+':'+slot)
  }
  for(const item of readdirSync(source,{recursive:true}).filter(name=>name.endsWith('.js'))){
    const file=item.replaceAll('\\','/')
    const path=join(source,file)
    const tree=parse(readFileSync(path,'utf8'),{sourceType:'module'})
    traverse.default(tree,{Program(p){
      for(const [name,node] of Object.entries(p.scope.globals)){
        if(!browser.has(name))broken.push(file+':'+node.loc.start.line+' missing '+name)
      }
      for(const [name,location] of namesByFile.get(file)??[]){
        if(!p.scope.hasOwnBinding(name))broken.push(file+' missing binding '+name+' from '+location)
      }
      namesByFile.delete(file)
      p.stop()
    }})
    const dependencies=new Set()
    for(const node of tree.program.body){
      const target=node.source?.value
      if(!target?.startsWith('.'))continue
      const dependency=relative(source,resolve(dirname(path),target.split('?')[0])).replaceAll('\\','/')
      if(dependency.endsWith('.js')) dependencies.add(dependency)
    }
    graph.set(file,dependencies)
  }
  const checked=new Set()
  function visit(file,path){
    if(checked.has(file))return
    assert.ok(!path.includes(file),'Eager import cycle '+path.concat(file).join(' -> '))
    assert.ok(graph.has(file),'Missing module '+file)
    for(const dep of graph.get(file))visit(dep,path.concat(file))
    checked.add(file)
  }
  assert.deepEqual([...namesByFile.keys()],[])
  assert.deepEqual(broken,[])
  for(const file of graph.keys())visit(file,[])
})

