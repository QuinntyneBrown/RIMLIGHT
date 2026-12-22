// Traces to: L2-001, L2-004, L2-005, L2-007, L2-009, L2-012, L2-015, L2-050, L2-062
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser,subjects,loadSubjects} from '../support/subject-page.mjs'
import {compareFrame} from '../support/court-images.mjs'

const stageNames='GameApplication Graphics Scene MenuStage roster createCustomAthlete createDefaultProfile '+
  'savePlayerProfile loadPlayerProfile readPortraits savePortraits portraitKey matchPhases activeAthleteAtlases'

test('080 — title, heated title, selection, face-off and close inspection framing',async t=>{
  const browser=await launch(t)
  const trace=await compareBrowser(t,browser,stageNames,page=>page.evaluate(async()=>{
    const {Graphics,Scene,MenuStage,roster}=game
    const gfx=new Graphics(document.createElement('canvas'),'low')
    gfx.resize(192,112,1)
    const world={scene:new Scene(),court:{},facts:{},apply(){},setDark(){},update(){},render(){}}
    const stage=new MenuStage(gfx,world)
    stage.hero=roster[0]
    stage.resize(16/9)
    // Sample the actual cameras and model roots. Individual rendering and lighting
    // are covered in the appearance and venue tests.
    gfx.render=()=>{}
    const result=[]
    async function show(name,params={}){
      stage.show(name,params)
      while(stage.next()){
        const request=stage.next()
        if(!stage.seen.includes(request.def))break
        await stage.build({...request,slice:1e6})
      }
      stage.making=true
      for(let i=0;i<16;i++)stage.update(1/30,i/30)
      stage.making=false
      const {scene,pool,cam,focus}=stage
      const actors=[...pool.values()].filter(actor=>actor.model.root.parent)
        .map(actor=>[actor.def.id,actor.clip,actor.model.root.position.toArray(),actor.model.root.quaternion.toArray()])
      result.push({scene,focus:focus?.def.id,actors,position:cam.position.toArray(),angle:cam.quaternion.toArray(),
        fov:cam.fov,projection:cam.projectionMatrix.toArray()})
    }
    await show('title')
    await show('title',{lit:true})
    await show('select',{hot:roster.slice(0,3),cold:roster.slice(3,6)})
    await show('select',{hot:[roster[0]],cold:[roster[4]],focus:roster[4]})
    await show('locker',{focus:roster[4],at:'face',insetL:.3})
    stage.resize(.75)
    await show('locker',{focus:roster[4],at:'feet',insetR:.4})
    await show('none')
    for(const actor of stage.pool.values())actor.dispose()
    gfx.renderer.dispose()
    return result
  }))
  assert.equal(trace[0].actors[0][1],'idle_spin')
  assert.equal(trace[1].actors[0][1],'dribble_show')
  assert.equal(trace[2].actors.length,6)
  assert.equal(trace[3].actors.length,2)
  assert.equal(trace[4].focus,'laststop')
  assert.notDeepEqual(trace[4].position,trace[5].position)
  assert.equal(trace[6].actors.length,0)
})

async function shootPortrait(){
  const {GameApplication,Graphics,MenuStage,createCustomAthlete,createDefaultProfile,
    savePlayerProfile,loadPlayerProfile,portraitKey,readPortraits,savePortraits,matchPhases}=game
  const profile=createDefaultProfile()
  profile.customs=[createCustomAthlete('custom-photo')]
  savePlayerProfile(profile)
  const [original]=loadPlayerProfile().customs
  const key=portraitKey(original)
  savePortraits(new Map([[key,'data:image/webp;base64,aQ==']]),[original])
  const edited=structuredClone(original)
  edited.look.hair.color='#b25322'
  edited.hand='L'
  profile.customs=[edited]
  savePlayerProfile(profile)
  const [current]=loadPlayerProfile().customs
  const identity=portraitKey(current)
  const misses=readPortraits([current]).size
  const gfx=new Graphics(document.createElement('canvas'),'low')
  gfx.resize(192,112,1)
  const stage=new MenuStage(gfx,{})
  stage.making=false
  let changes=0
  const app=Object.assign(Object.create(GameApplication.prototype),{
    stage,profile,sitters:[current],portraits:new Map(),emit(){changes++},
  })
  const pending=app.pose()
  if(!app.posing||!stage.making)throw Error('Portrait never started')
  stage.show('none')
  app.live={session:{view:{phase:matchPhases.Live},cfg:{athletes:[current]}}}
  app.sitters.push(current)
  await pending
  const during=app.sitters.length
  app.live.session.view.phase=matchPhases.Intro
  const intro=app.sitter()?.id
  const url=app.portraits.get(identity)
  if(!url?.startsWith('data:image/webp'))throw Error('Missing WebP portrait')
  const image=new Image()
  image.src=url
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=32
  canvas.height=40
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0,32,40)
  const pixels=[...ctx.getImageData(0,0,32,40).data]
  gfx.renderer.dispose()
  return {key,identity,misses,changes,during,intro,mode:stage.scene,allocated:game.activeAthleteAtlases.size,
    pixels,width:image.width,height:image.height}
}

test('080 — editing during portrait work, switching to a match, same-origin reload and denied writes',async t=>{
  const browser=await launch(t)
  const results=[]
  for(const group of await subjects(t,stageNames)){
    const {page,errors}=await loadSubjects(browser,group)
    const {pixels,...metadata}=await page.evaluate(shootPortrait)
    await page.reload()
    const after=await page.evaluate(async paths=>{
      const g={}
      for(const path of paths)Object.assign(g,(await import(path)).__subject)
      const {customs}=g.loadPlayerProfile()
      const key=g.portraitKey(customs[0])
      const size=g.readPortraits(customs).get(key)?.length
      const block=Storage.prototype.setItem
      Storage.prototype.setItem=()=>{throw Error('Writes disabled')}
      try {g.savePortraits(new Map([[key,'data:image/webp;base64,x']]),customs)}
      finally{Storage.prototype.setItem=block}
      return {key,valid:size>1000,retained:g.readPortraits(customs).get(key)?.length===size,
        hand:customs[0].hand,hair:customs[0].look.hair.color}
    },[...group.files.keys()].map(file=>group.url+file))
    assert.deepEqual(errors,[])
    await page.close()
    results.push({metadata,after,pixels})
  }
  const [reference,source]=results
  assert.deepEqual(source.metadata,reference.metadata)
  assert.deepEqual(source.after,reference.after)
  const {key,identity,...info}=source.metadata
  assert.notEqual(key,identity)
  assert.deepEqual(info,{misses:0,changes:1,during:1,intro:'custom-photo',mode:'none',allocated:0,width:512,height:640})
  assert.deepEqual(source.after,{key:identity,valid:true,retained:true,hand:'L',hair:'#b25322'})
  compareFrame(source.pixels,reference.pixels,'Portrait downsample',3)
})
