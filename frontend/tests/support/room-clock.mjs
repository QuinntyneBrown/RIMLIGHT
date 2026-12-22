import assert from 'node:assert/strict'

// A turn of the event loop drains nested async continuations before the next deadline.
export const flush=()=>new Promise(resolve=>setImmediate(resolve))
export function roomClock(start=0){
  let time=start, id=0
  const tasks=new Map()
  const now=()=>time
  function schedule(fn,ms,repeat=false){
    const key=++id
    tasks.set(key,{fn,due:time+ms,repeat:repeat?ms:0})
    return key
  }
  function clear(key){tasks.delete(key)}
  function after(ms,fn){
    const key=schedule(fn,ms)
    return ()=>clear(key)
  }
  const pending=()=>[...tasks.values()].map(t=>t.due-time).sort((a,b)=>a-b)
  async function advance(ms){
    assert.ok(ms>=0)
    const end=time+ms
    let count=0
    await flush()
    for(;;){
      const next=[...tasks].sort(([,a],[,b])=>a.due-b.due)[0]
      if(!next||next[1].due>end)break
      if(++count>100000)throw new Error('Repeating task did not advance')
      const [key,task]=next
      time=task.due
      if(task.repeat)task.due+=task.repeat
      else clear(key)
      task.fn()
      await flush()
    }
    time=end
    await flush()
  }
  function ticker(fn){
    let key
    return {pace(ms){clear(key);if(ms)key=schedule(fn,ms,true)},stop(){clear(key)}}
  }
  const globals={setTimeout:(fn,ms)=>schedule(fn,ms),clearTimeout:clear,setInterval:(fn,ms)=>schedule(fn,ms,true),clearInterval:clear}
  return {now,after,pending,advance,ticker,globals}
}

export function overrideGlobals(patch) {
  const before=Object.getOwnPropertyDescriptors(globalThis)
  for(const [k,value] of Object.entries(patch))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value})
  return ()=>{
    for(const key of Object.keys(patch)){
      if(before[key])Object.defineProperty(globalThis,key,before[key])
      else delete globalThis[key]
    }
  }
}

