// Traces to: L2-001, L2-072
import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {parse} from '@babel/parser'
import {generate} from '@babel/generator'
import {refactor, expand} from '../../tools/recovery/refactor.mjs'

const load = source => import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source))
test('renaming preserves field names, nested shadows, public aliases, writes and side effects', async () => {
  const code = `
  const v = [], a = (v.push(1), { x: 4 })
  let z = 0
  function run(x){
    const t = {a, x}
    for (const a of [3, 5]) v.push(a)
    const inner = (x)=>({x,a})
    z++
    return x ? (v.push(x), {t, z, child:inner(2)}) : (v.push(0), null)
  }
  export { v, a, run as invoke, z }
  `
  const ast = parse(code, {sourceType:'module'})
  refactor(ast, new Map([
    ['v',{name:'writes'}], ['a',{name:'original'}], ['z',{name:'calls'}],
    ['run',{name:'dispatch',locals:{x:'input',t:'request'}}]
  ]))
  expand(ast)
  const before = await load(code)
  const transformed = generate(ast).code
  const after = await load(transformed)
  assert.match(transformed, /function dispatch\(input\)/)
  assert.match(transformed, /a: original/)
  assert.match(transformed, /x: input/)
  assert.match(transformed, /dispatch as invoke/)
  for (const input of [7,0,5]) assert.deepEqual(after.invoke(input), before.invoke(input))
  assert.deepEqual(after.v, before.v)
  assert.equal(after.z, before.z)
})

test('do not capture a shadowed or global name, or change mutable assignment targets', async () => {
  const code = 'let a=2; function f(b){let points=4; ({a}={a:b}); return {n:a+points, on:!0, missing:void 0}} export {f}'
  const ast = parse(code, {sourceType:'module'})
  refactor(ast, new Map([['a',{name:'points'}],['f',{name:'changeScore'}]]))
  expand(ast)
  const m = await load(generate(ast).code)
  assert.deepEqual(m.f(10), {n:14,on:true,missing:undefined})
})

test('nested logical and conditional expressions preserve the order of effects', async () => {
  const code = `export function exercise(flag,n){
    const calls=[], add=i=>calls.push(i)
    flag&&(add(0),n?add(1):add(2))
    flag||add(3)
    if((add(4),n>0))return add(5),calls
    return (n<0?(add(6),calls):calls)
  }`
  const ast=parse(code,{sourceType:'module'})
  expand(ast)
  const original = await load(code), edited=await load(generate(ast).code)
  for (const n of [1,0,-1]) for (const flag of [true,false])
    assert.deepEqual(edited.exercise(flag,n), original.exercise(flag,n))
})

test('top-level destructured loop bindings survive nested loops and callbacks', async () => {
  const code = 'export const output=[]; for(const [a,b] of [[[1,2],4]])for (const c of a)[3].forEach(d=>output.push(b+c+d))'
  const ast = parse(code, {sourceType:'module'})
  refactor(ast,new Map(),{infer:()=> 'entry'})
  assert.deepEqual((await load(generate(ast).code)).output,[8,9])
})

test('007, 125 — readable branches, throw cleanup and shorthand retain object semantics',async()=>{
  const code=`
    export function inspect(when){
      const calls=[], mark=name=>calls.push(name)
      const payload=(mark('initial'),{when:when,tag:when})
      const proto={when:2}, __proto__=proto
      const special={__proto__:__proto__, when:when}
      try{
        if(when)throw mark('failed'), payload
        mark('ready')
      }catch(error){
        return {calls:calls, payload:error, inherits:Object.getPrototypeOf(special)===proto}
      }
      return {calls:calls, payload:payload, keyed:special.when}
    }`
  const ast=parse(code,{sourceType:'module'})
  expand(ast)
  const readable=generate(ast).code
  assert.doesNotMatch(readable,/throw mark|payload = \(mark|when: when|calls: calls/)
  assert.match(readable,/throw payload/)
  const before=await load(code),after=await load(readable)
  for(const flag of [true,false])assert.deepEqual(after.inspect(flag),before.inspect(flag))
})

test('007, 125 — local names preserve the singular of geometry, atlas and mesh collections',async()=>{
  const {inferLocal}=await import('../../tools/recovery/local-names.mjs')
  const code='function a(b,c,d,e){for(const x of b)e(x);for(const y of c)e(y);const z=d[0];e(z)} export {a as collect}'
  const tree=parse(code,{sourceType:'module'})
  const locals={b:'geometries',c:'activeAthleteAtlases',d:'meshes',e:'collectItem'}
  refactor(tree,new Map([['a',{name:'collectParts',locals}]]),{infer:inferLocal})
  const output=generate(tree).code
  assert.match(output,/const geometry of geometries/)
  assert.match(output,/const activeAthleteAtlas of activeAthleteAtlases/)
  assert.match(output,/const mesh = meshes\[0\]/)
  const observed=[]
  const {collect}=await load(output)
  collect([1,2],[3,4],[5,6],item=>observed.push(item))
  assert.deepEqual(observed,[1,2,3,4,5])
})
