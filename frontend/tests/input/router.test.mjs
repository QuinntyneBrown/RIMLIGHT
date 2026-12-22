// Traces to: L2-011, L2-012, L2-024, L2-027, L2-055, L2-056, L2-067
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'
import {devices} from '../support/devices.mjs'

const both=await pair('createInputRouter inputButtons createBindings createPadReader blankPadState')

test('013 — split keyboard, period, held keys, mouse, release, blur and pointer expiry',()=>{
  const trace=compare(both,g=>{
    const {input,frame,key,fire,commands,listeners}=devices(g)
    input.setMode('game')
    frame(500)
    input.setSecond(true,1500)
    key('KeyW')
    key('ArrowRight')
    key('Period')
    fire('mousemove',{movementX:51})
    fire('mousedown')
    const pressed=commands()
    const held=commands()
    key('Period',false)
    key('ArrowRight',false)
    fire('mouseup')
    frame()
    const released=commands()
    fire('blur')
    const blurred=commands()
    input.dispose()
    assert.equal(listeners.size,0)
    return {pressed,held,released,blurred}
  })
  assert.equal(trace.held.kbm.mz,1)
  assert.equal(trace.held.kb2.mx,-1)
  assert.equal(trace.pressed.kb2.buttons,both[1].inputButtons.SHOOT)
  assert.equal(trace.pressed.kbm.buttons,both[1].inputButtons.SHOOT)
  assert.deepEqual([trace.pressed.kbm.ax,trace.pressed.kbm.az],[.6,.8])
  assert.equal(trace.released.kb2.buttons,0)
  assert.equal(trace.released.kbm.buttons,0)
  assert.equal(trace.blurred.kbm.mz,0)
})

test('013 — rebinding displaces an occupied key and resetting a single device retains the other',()=>{
  const {changed,reset,defaults}=compare(both,g=>{
    const {input}=devices(g)
    const defaults=input.defaultBindings(),adjusted=input.getBindings()
    adjusted.kbm.shoot=['KeyW']
    adjusted.kb2.shoot=['Numpad4']
    input.setBindings(adjusted)
    const changed=input.getBindings()
    input.setBindings({...changed,kbm:defaults.kbm})
    const reset=input.getBindings()
    input.dispose()
    return {defaults,changed,reset}
  })
  assert.deepEqual(changed.kbm.up,['Mouse0'])
  assert.deepEqual(changed.kbm.shoot,['KeyW'])
  assert.deepEqual(reset.kbm,defaults.kbm)
  assert.deepEqual(reset.kb2,changed.kb2)
  assert.notDeepEqual(reset.kb2,defaults.kb2)
})

test('014 — synthetic pad dead-zone, navigation repeat, system pause and muted motor',()=>{
  const result=compare(both,g=>{
    const {input,pads,pad,frame,commands,motors}=devices(g)
    pads.push(pad)
    frame()
    const connected=structuredClone(input.devices())
    pad.axes[1]=.95
    const down=frame()
    const early=frame(100)
    const repeat=frame(300)
    pad.axes[1]=0
    const released=frame(500)
    input.setMode('game')
    input.vibration=false
    motors.length=0
    input.rumble('pad0',1,.5,100)
    pad.axes[0]=.1
    frame()
    const still=commands()
    pad.axes[0]=.8
    frame()
    const moving=commands()
    pads[0]=null
    frame()
    const disconnected=structuredClone(input.devices())
    const system=input.takeSystemEvents()
    input.vibration=true
    input.dispose()
    return {connected,down,early,repeat,released,still,moving,disconnected,system,motors}
  })
  assert.ok(result.connected.find(d=>d.id==='pad0').connected)
  assert.deepEqual(result.down,[{device:'pad0',action:'down',repeat:false}])
  assert.deepEqual(result.early,[])
  assert.equal(result.repeat[0].repeat,true)
  assert.deepEqual(result.released,[])
  assert.equal(result.still.pad0.mx,0)
  assert.ok(result.moving.pad0.mx<-.8)
  assert.equal(result.disconnected.find(d=>d.id==='pad0').connected,false)
  assert.deepEqual(result.system,[{device:'pad0',action:'pause'}])
  assert.deepEqual(result.motors,[])
})

test('014 — standard, fallback and unsupported synthetic controller mappings stay compatible',()=>{
  for(const [mapping,id] of [['standard','Xbox'],['','Generic USB Gamepad'],['','Unknown']]) {
    compare(both,g=>{
      const {input,pad}=devices(g)
      input.dispose()
      Object.assign(pad,{id,mapping})
      if(id==='Unknown') {pad.buttons.length=6;pad.axes.length=2}
      pad.axes[0]=.55
      pad.buttons[0]={pressed:true,value:1}
      return g.createPadReader(pad).read(pad,g.blankPadState())
    },id)
  }
})

function reconnect(g,replacement) {
  const {input,pads,pad,frame}=devices(g)
  pads.push(pad)
  frame()
  pad.buttons[9]=1
  const press=frame()
  const held=frame()
  pads[0]=null
  frame()
  if(replacement)pad.id='Different pad'
  pads[0]=pad
  const returned=frame()
  pad.buttons[9]=0
  frame()
  pad.buttons[9]=1
  const next=frame()
  input.dispose()
  return [press,held,returned,next].map(events=>events.filter(e=>e.action==='start').length)
}

test('014 — only a fresh Start press rejoins on a returning controller',()=>{
  // Issue 014 explicitly corrects this one edge in the supplied export.
  assert.deepEqual(reconnect(both[0],false),[1,0,1,1])
  assert.deepEqual(reconnect(both[1],false),[1,0,0,1])
  assert.deepEqual(reconnect(both[1],true),[1,0,1,1])
})

test('015 — capture never leaks to play and disposal resolves a pending capture',async()=>{
  async function exercise(g){
    const {input,pads,pad,frame,key,commands,listeners}=devices(g)
    pads.push(pad)
    frame()
    pad.buttons[0]=1
    const first=frame()
    const held=frame(500)
    pad.buttons[0]=0
    frame()
    input.setMode('game')
    frame(500)
    const capture=input.capture('kbm')
    key('KeyD')
    const captured=await capture
    const during=commands()
    key('KeyD',false)
    key('KeyD')
    const after=commands()
    const pending=input.capture('pad')
    input.dispose()
    input.dispose()
    return {first,held,captured,during,after,cancelled:await pending,listeners:listeners.size}
  }
  const [expected,result]=await Promise.all(both.map(exercise))
  assert.deepEqual(result,expected)
  assert.equal(result.first[0].action,'confirm')
  assert.deepEqual(result.held,[])
  assert.equal(result.captured,'KeyD')
  assert.equal(result.during.kbm.mx,0)
  assert.equal(result.after.kbm.mx,-1)
  assert.equal(result.cancelled,null)
  assert.equal(result.listeners,0)
})
