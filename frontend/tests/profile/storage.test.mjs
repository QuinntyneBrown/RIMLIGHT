// Traces to: L2-003, L2-057, L2-062, L2-067
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'

const both=await pair('createDefaultProfile createBindings createCustomAthlete loadPlayerProfile',
  'savePlayerProfile sanitizeProfile GameApplication roster')
const key='rimlight.profile.v1', cache='rimlight.faces.v1'

// These hooks are scoped to this isolated test process and restored even on assertion failures.
function environment(initial,failures,exercise) {
  const values=new Map([[key,initial],[cache,'cached']]),operations=[],timers=new Map()
  let nextId=0,now=0
  const storage={
    getItem:k=>values.get(k)??null,
    removeItem(k){operations.push(['remove',k]);values.delete(k)},
    setItem(k,value){
      operations.push(['set',k,value])
      if (failures-->0)throw Error('Storage full')
      values.set(k,value)
    }
  }
  const clock={
    setTimeout(fn,delay){timers.set(++nextId,{fn,at:now+delay});return nextId},
    clearTimeout(id){timers.delete(id)},
    advance(ms){
      now+=ms
      for (const [id,{fn,at}] of timers) if (at<=now){timers.delete(id);fn()}
    }
  }
  const previous=['window','localStorage'].map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)])
  Object.defineProperties(globalThis,{window:{value:clock,configurable:true},localStorage:{value:storage,configurable:true}})
  try {return exercise({values,operations,clock})}
  finally {
    for(const [name,descriptor] of previous) {
      if(descriptor)Object.defineProperty(globalThis,name,descriptor)
      else delete globalThis[name]
    }
  }
}

test('016 — a complete save from each implementation round-trips through the other byte for byte',()=>{
  for(const [from,to] of [both,both.toReversed()]) {
    const profile=from.createDefaultProfile()
    const squad=from.roster.slice(1,5).map(a=>a.id)
    Object.assign(profile,{name:'Eva',tutorialDone:true,customs:[from.createCustomAthlete('custom-home')],
      circuit:{squad,active:squad.slice(0,3),beaten:['underline'],difficulty:2,finished:false}})
    profile.records.wins=5
    profile.settings.bindings=from.createBindings()
    environment(null,0,({values})=>{
      // The editor validates the draft before persisting, which normalizes optional field order.
      const canonical=from.sanitizeProfile(profile)
      assert.deepEqual(canonical,profile)
      assert.ok(from.savePlayerProfile(canonical))
      const saved=values.get(key)
      assert.deepEqual(Object.keys(JSON.parse(saved)),['name','settings','circuit','customs','records','tutorialDone'])
      const loaded=to.loadPlayerProfile()
      assert.deepEqual(loaded,profile)
      assert.ok(to.savePlayerProfile(loaded))
      assert.equal(values.get(key),saved)
    })
  }
})

test('016 — malformed and legacy saves, invalid squads, duplicate players and clamped values',()=>{
  const original=both[0]
  for(const value of ['?','[]','null','']) {
    assert.deepEqual(compare(both,g=>environment(value,0,()=>g.loadPlayerProfile())),original.createDefaultProfile())
  }
  const profile=original.createDefaultProfile()
  const custom=original.createCustomAthlete('custom-unique')
  profile.customs=[custom,custom,original.roster[0],...Array(9).fill({}),original.createCustomAthlete('custom-13')]
  Object.assign(profile.settings,{keys:1,bindings:original.createBindings(),hudScale:4,quality:'invalid'})
  Object.assign(profile.settings.bindings.kbm,{pass:['Mouse2','KeyK'],lights:['KeyF','Mouse1']})
  profile.settings.volumes.master=-1
  profile.circuit={squad:['missing',custom.id],active:[custom.id,custom.id,'missing']}
  const result=compare(both,g=>g.sanitizeProfile(profile))
  assert.equal(result.circuit,null)
  assert.deepEqual(result.customs.map(x=>x.id),[custom.id])
  assert.equal(result.settings.volumes.master,0)
  assert.equal(result.settings.hudScale,1.5)
  assert.equal(result.settings.quality,'auto')
  assert.equal(result.settings.keys,2)
  assert.deepEqual(result.settings.bindings.kbm.pass,['KeyF','Mouse2','KeyK'])
  assert.deepEqual(result.settings.bindings.kbm.lights,['KeyV','Mouse1'])
})

test('016 — failed writes evict only cached portraits, then retry the identical bytes once',()=>{
  for(const failures of [1,2]) {
    const result=compare(both,g=>environment(null,failures,({operations,values})=>{
      const success=g.savePlayerProfile(g.createDefaultProfile())
      return {success,operations,saved:values.get(key)}
    }))
    assert.equal(result.success,failures===1)
    assert.deepEqual(result.operations.map(x=>x.slice(0,2)),[['set',key],['remove',cache],['set',key]])
    assert.equal(result.operations[0][2],result.operations[2][2])
    if(failures===1)assert.equal(result.saved,result.operations[0][2])
  }
})

test('016 — debounce waits for the last edit, and blocked writes warn once without losing settings',()=>{
  const result=compare(both,g=>environment(null,Infinity,({operations,clock})=>{
    const notices=[]
    const app=Object.assign(Object.create(g.GameApplication.prototype),{
      profile:g.createDefaultProfile(),saveTimer:0,told:false,
      applySettings(){},emit(){},note:message=>notices.push(message)
    })
    app.updateSettings({hudScale:.85})
    clock.advance(200)
    app.updateSettings({hudScale:1.5})
    clock.advance(249)
    assert.equal(operations.length,0)
    clock.advance(1)
    assert.equal(operations.length,3)
    app.updateSettings({showFps:true})
    app.flush()
    clock.advance(500)
    return {operations,notices,settings:app.profile.settings}
  }))
  assert.equal(result.operations.length,6)
  assert.equal(result.notices.length,1)
  assert.match(result.notices[0],/for this visit only/)
  assert.equal(result.settings.showFps,true)
  assert.equal(result.settings.hudScale,1.5)
})
