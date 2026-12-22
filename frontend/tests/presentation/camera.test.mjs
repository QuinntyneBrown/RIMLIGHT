// Traces to: L2-027, L2-051, L2-055, L2-060
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {liveNames,mountMatch} from '../support/live.mjs'

test('089 — cycle, resize, change possession and target a teammate at all three distances', async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,liveNames+' createMatchCamera',async page=>{
    await page.evaluate(mountMatch)
    await page.evaluate(()=>{
      const {app,view,state}=window
      app.ui.update=()=>{}
      app.audio.update=()=>{}
      view.frame=()=>[]
      view.cam=game.createMatchCamera(innerWidth/innerHeight)
      app.input.takeSystemEvents=()=>[{action:'camera'}]
      state.athletes.forEach((a,i)=>Object.assign(a,{x:i<3?-5+i:5-i/2,z:(i%3-1)*3}))
      app.input.hand='mouse'
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:'KeyW',bubbles:true}))
    })
    const trials=[]
    for (const [width,height] of [[1280,720],[824,768]]) {
      await page.setViewportSize({width,height})
      trials.push(...await page.evaluate(()=>{
        const {app,game:g,view,match,state}=window
        const trials=[],cam=view.cam
        app.resize()
        const camera=cam.camera
        const at=(x,y,inside=true)=>{
          Object.assign(app.input.cursor,{inside,x,y})
          const floor=app.cursorOnFloor(camera)
          const command=app.sample(0,0)
          return {floor:floor&&{...floor},target:app.ctx.cursor&&{...app.ctx.cursor},command:{...command}}
        }
        const frame=()=>{
          const receiver=state.athletes[1]
          const ndc=new g.Vector3(receiver.x,1,receiver.z).project(camera)
          const pointer=at((ndc.x+1)*innerWidth/2,(1-ndc.y)*innerHeight/2)
          return {yaw:cam.stickYaw,focus:cam.focus.toArray(),fov:camera.fov,
            view:camera.matrixWorldInverse.toArray(),lens:camera.projectionMatrix.toArray(),
            pointer,center:at(innerWidth*.5,innerHeight*.5),edge:at(1,innerHeight-1),
            outside:at(-1,0,false)}
        }
        for(const {v:distance} of g.distanceChoices){
          app.updateSettings({cameraDistance:distance})
          for(let i=0;i<5;i++){
            const mode=cam.mode
            const stages=[]
            for(const owner of [0,3]){
              state.poss=owner/3
              Object.assign(state.ball,{owner,x:state.athletes[owner].x,z:state.athletes[owner].z})
              const before=JSON.stringify(state)
              if(owner===0)cam.snap(view)
              for(let i=0;i<108;i++){
                cam.update(1/60,view,{x:0,y:0,fov:0,roll:0})
                if([0,22,107].includes(i)) stages.push(frame())
              }
              if(before!==JSON.stringify(state))throw Error('Camera or sampling wrote to game state')
            }
            app.matchFrame(match,0)
            trials.push({mode,distance,stages,aspect:camera.aspect,expected:innerWidth/innerHeight,
              next:cam.mode,label:app.slip.textContent,saved:app.profile.settings.camera})
          }
        }
        return trials
      }))
    }
    return trials
  })
  const ids=['playmaker','street','broadcast','baseline','high']
  assert.equal(result.length,30)
  for(const [i,{mode,distance,stages,aspect,expected,next,label,saved}] of result.entries()){
    assert.equal(mode,ids[i%5])
    assert.equal(distance,['near','normal','far'][Math.floor(i/5)%3])
    assert.equal(aspect,expected)
    assert.equal(next,ids[(i+1)%5])
    assert.equal(saved,next)
    assert.equal(label,'Camera: '+['Street','Broadcast','Baseline','Rooftop','Playmaker'][i%5])
    assert.equal(stages.length,6)
    assert.notDeepEqual(stages[2].view,stages[5].view)
    if(mode==='baseline')assert.notEqual(stages[2].yaw,stages[5].yaw)
    for(const frame of stages){
      assert.ok([...frame.view,...frame.lens,...frame.focus,frame.fov].every(Number.isFinite))
      assert.ok(frame.center.floor)
      assert.equal(frame.outside.floor,null)
      assert.deepEqual(frame.pointer.target,{x:-4,z:0})
    }
  }
  assert.ok(result.some(t=>t.stages.some(f=>Math.abs(f.pointer.command.mx)>.5)))
})

