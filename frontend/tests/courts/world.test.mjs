// Traces to: L2-015, L2-050, L2-066, L2-068
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {subjects,loadSubjects} from '../support/subject-page.mjs'

const names='Scene Graphics CourtLighting defaultCourtLook base:buildCourtFromSpec base:addSign'
async function world(interrupt){
  const {Scene,Graphics,CourtLighting,defaultCourtLook,buildCourtFromSpec,addSign}=game
  const gfx=new Graphics(document.createElement('canvas'),'low')
  gfx.resize(120,80,1)
  const scene=new Scene()
  const observations=[]
  const frames=[],events=[],words=[]
  const draw=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(label,...args) {
    if(label.startsWith('TEST '))words.push(label)
    return draw.call(this,label,...args)
  }
  for(const id of interrupt?['abort','first','second']:['first','second']){
    const lights=new CourtLighting(scene,1024)
    const cancel=new AbortController()
    const ctx={scene,renderer:gfx.renderer,lights,quality:gfx.spec,signal:cancel.signal}
    let old,releaseCount=0
    const spec={
      id,look:defaultCourtLook,floor:{surface:'concrete'},hoops:{support:'pole'},probe:false,
      build(court){
        old=court
        court.onFrame(frame=>frames.push([id,frame.time]))
        court.on('block',ev=>events.push([id,ev.x]))
        addSign(court,{at:[0,2,-8],size:[1.3,.5],draw(ctx){ctx.fillText('TEST '+id,4,25)}})
        court.own({dispose(){releaseCount++}})
        if(id==='abort')cancel.abort()
      },
    }
    const pending=buildCourtFromSpec(ctx,spec)
    if(id==='abort'){
      const outcome=await pending.then(()=>'installed',error=>error.name)
      if(outcome!=='AbortError')throw Error('Expected abort, got '+outcome)
      if(old.root.parent||releaseCount!==1)throw Error('aborted scene retained resources')
      old.onEvent({type:'block',x:99})
      old.update({time:88,dt:.02,ball:{x:0,y:1,z:0}})
      if(events.length||frames.length)throw Error('stale callbacks')
    }else{
      const court=await pending
      court.update({time:2,dt:1/60,ball:{x:0,y:1,z:0}})
      court.onEvent({type:'block',x:3})
      observations.push({objects:scene.children.map(item=>item.name),
        lights:lights.group.children.map(item=>item.type),
        parts:court.root.children.map(item=>[item.name,item.geometry?.attributes.position.count]),
        owned:court.owned.length})
      court.dispose()
      if(interrupt) court.dispose()
      if(releaseCount!==1)throw Error('expected single disposal')
    }
    lights.dispose()
    scene.environment=null
    scene.background=null
    scene.fog=null
    if(scene.children.length!==0)throw Error('unexpected children after disposal')
  }
  gfx.dispose()
  return {observations,frames,events,words:words.filter(label=>label!=='TEST abort')}
}

test('046 — repeated preparation, interrupted scenery, signs, callbacks and light ownership',{timeout:90000},async t=>{
  const browser=await launch(t)
  const results=[]
  for(const group of await subjects(t,names)){
    const {page,errors}=await loadSubjects(browser,group)
    try{
      const result=await page.evaluate(world,!group.reference)
      assert.deepEqual(errors,[])
      assert.deepEqual(result.words,['TEST first','TEST second'])
      assert.deepEqual(result.frames,[['first',2],['second',2]])
      assert.deepEqual(result.events,[['first',3],['second',3]])
      results.push(result)
    }finally{await page.close()}
  }
  assert.deepEqual(results[1],results[0])
})
