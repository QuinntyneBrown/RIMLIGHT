// Deterministic browser adapter. Synthetic device frames do not measure physical-controller behaviour.
export function devices(api) {
  let time=1_000
  const listeners=new Map(),pads=[],motors=[]
  const window={
    innerWidth:1280, innerHeight:720,
    addEventListener(name,listener){listeners.set(name,listener)},
    removeEventListener(name){listeners.delete(name)},
  }
  const input=api.createInputRouter({now:()=>time,navigator:{getGamepads:()=>pads},window})
  const pad={connected:true,id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)',
    index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array(17).fill(0),
    vibrationActuator:{type:'dual-rumble',playEffect:(...args)=>{motors.push(args);return Promise.resolve('complete')}}}
  function frame(ms=16) {
    time+=ms
    input.update(ms/1000)
    return input.takeUiEvents()
  }
  function fire(type,extra={}) {
    const event={type,target:window,clientX:460,clientY:270,button:0,repeat:false,
      shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,timeStamp:time,
      defaultPrevented:false,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){},
      ...extra}
    listeners.get(type)?.(event)
    return event.defaultPrevented
  }
  function key(code,down=true,extra={}) {
    return fire(down?'keydown':'keyup',{code,key:code==='Period'?'.':code,...extra})
  }
  function commands() {
    const state={camYaw:0,athlete:{x:0,z:0},cursor:{x:3,z:4},mates:null,ago:0}
    return Object.fromEntries(input.devices().map(d=>[d.id,input.sample(d.id,state)]))
  }
  return {input,pad,pads,frame,fire,key,commands,listeners,motors}
}
