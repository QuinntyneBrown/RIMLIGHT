// Traces to: L2-005, L2-007, L2-015, L2-050, L2-054, L2-068, L2-072
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {launch} from '../support/browser.mjs'
import {compareBrowser,subjects,loadSubjects} from '../support/subject-page.mjs'
import {installCapture,compareFrame} from '../support/court-images.mjs'

const names='buildAthleteModel roster createCustomAthlete createAthleteBodyFields createHeadFields '+
  'ExpressionScheduler AttachmentDynamics activeAthleteAtlases'

async function sampleAppearance() {
  const {roster,createCustomAthlete,buildAthleteModel,createHeadFields,createAthleteBodyFields,ExpressionScheduler}=game
  async function digest(view){
    const bytes=await crypto.subtle.digest('SHA-256',view)
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
  }
  async function describe(node){
    const {geometry,material,skeleton}=node
    geometry.computeBoundingBox()
    const {min,max}=geometry.boundingBox
    const attrs=geometry.attributes
    const count=attrs.position.count
    const channels={}
    for(const [name,attr] of Object.entries(attrs)){
      if(attr.count!==count||!attr.array.every(Number.isFinite))throw Error('Bad attribute '+name)
      channels[name]=[attr.itemSize,attr.normalized,attr.array.constructor.name,await digest(attr.array)]
    }
    const index=geometry.index
    if(!index.array.every(i=>i>=0&&i<count)||index.count%3)throw Error('Index outside vertex buffer')
    if(skeleton){
      const weights=attrs.skinWeight
      if(!attrs.skinIndex.array.every(i=>i<skeleton.bones.length))throw Error('Invalid bone')
      for(let i=0;i<weights.count;i++){
        const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)
        if(Math.abs(sum-1)>1e-5)throw Error('Skin weight sum '+sum)
      }
    }
    const map=material.map?.image
    const texture=map?await digest(map.getContext('2d').getImageData(0,0,map.width,map.height).data):null
    return {node:node.name,visible:node.visible,bounds:[...min,...max],count,channels,texture,
      type:material.type,groups:geometry.groups,range:geometry.drawRange,indices:await digest(index.array)}
  }

  const def=id=>structuredClone(roster.find(a=>a.id===id))
  const custom=createCustomAthlete('walkon')
  custom.look.hair.style='bald'
  custom.look.acc=[]
  const shortest=createCustomAthlete('short')
  shortest.body.height=1.62
  const tallest=createCustomAthlete('tall')
  tallest.body.height=2.18
  const cases=[def('antenna'),def('laststop'),def('whistle'),custom,shortest,tallest]
  for(const id of ['antenna','laststop']){
    const changed=def(id)
    changed.id+='-edit'
    changed.body.head=1.12
    changed.look.top=def('satellite').look.top
    changed.look.bottom=def('turnstile').look.bottom
    changed.look.shoes=def('lanes').look.shoes
    changed.look.top.base='#037812'
    cases.push(changed)
  }
  const palette=def('antenna')
  palette.look.top.base='#09fc90'
  cases.push(palette)
  const results=[]
  for(const detail of [0,2])for(const athlete of cases){
    const original=JSON.stringify(athlete)
    const model=await buildAthleteModel(athlete,{detail},1e6)
    const {root,rig}=model
    const face=createHeadFields(athlete,createAthleteBodyFields(athlete,rig.dims))
    const parts=[]
    root.traverse(node=>{if(node.isMesh)parts.push(node)})
    const meshes=await Promise.all(parts.map(describe))
    const head=parts.find(mesh=>mesh.name==='head')
    const bones=head.skeleton.bones
    const matrix=bone=>bone.matrixWorld.toArray()
    const attach=bones.map(b=>[b.name,b.parent?.name,matrix(b)])
    const foot=matrix(rig.bones.footR)
    const expressions=[]
    for(const expression of ['neutral','grin']){
      ExpressionScheduler.next=0
      model.setExpression(expression)
      for(let i=0;i<6;i++)model.update(.08)
      expressions.push(await digest(head.geometry.attributes.position.array))
    }
    rig.bones.thighR.rotation.x=-.65
    rig.bones.shinR.rotation.x=.5
    rig.bones.head.rotation.y=.4
    model.update(.04)
    const raised=matrix(rig.bones.footR)
    const moved=bones.map(matrix)
    results.push({id:athlete.id,detail,meshes,landmarks:[face.oy,face.sc,face.mouth.y,face.eye.x,face.eye.y,...face.nose],
      attach,foot,raised,moved,expressions})
    model.dispose()
    if(JSON.stringify(athlete)!==original)throw Error('Appearance mutation for '+athlete.id)
    if(game.activeAthleteAtlases.size||ExpressionScheduler.all.length)throw Error('Unreleased model')
  }
  return results
}

test('073–075, 077 — compare skinning, head, hands, outfits, shoes, styles, attachments and both meshes',async t=>{
  const browser=await launch(t)
  const result=await compareBrowser(t,browser,names,page=>page.evaluate(sampleAppearance))
  for(const entry of result){
    const [body,head,ink]=entry.meshes
    assert.deepEqual([body.node,head.node,ink.node],['body','head','ink'])
    assert.ok(body.count>1000)
    assert.equal(body.range.start,head.range.count)
    assert.ok(body.channels.normal&&body.channels.skinIndex&&head.channels.aFace)
    assert.notDeepEqual(entry.raised,entry.foot)
    assert.equal(entry.attach.filter(([name])=>name==='jointL').length,14)
    assert.ok(entry.landmarks.every(Number.isFinite))
    assert.notEqual(entry.expressions[0],entry.expressions[1])
  }
  for(const detail of [0,2]){
    const [regular,tall,shortCut,plain,,,edited,,recolor]=result.filter(entry=>entry.detail===detail)
    assert.equal(regular.meshes.length,5)
    assert.equal(plain.meshes.length,4)
    assert.ok(tall.attach.length>plain.attach.length)
    assert.notEqual(shortCut.meshes[1].indices,tall.meshes[1].indices)
    assert.notDeepEqual(regular.meshes[0].bounds,edited.meshes[0].bounds)
    assert.deepEqual(regular.meshes[0].channels.position,recolor.meshes[0].channels.position)
    assert.notEqual(regular.meshes[0].texture,recolor.meshes[0].texture)
  }
  t.diagnostic(result.length+' model builds compared across all vertex attributes, indices and atlas pixels')
})

test('076 — compile body, face, ink, depth, lenses and contact materials under both lighting rigs',async t=>{
  const browser=await launch(t)
  const tables=await subjects(t,names+' Graphics PerspectiveCamera Scene DirectionalLight HemisphereLight Color')
  const results=[]
  for(const group of tables){
    const {page,errors}=await loadSubjects(browser,group)
    await page.evaluate(installCapture)
    const result=await page.evaluate(async()=>{
      const {buildAthleteModel,roster,Scene,DirectionalLight,HemisphereLight,Color}=game
      const {gfx,camera,shot}=window.capture
      const renderer=gfx.renderer
      const scene=new Scene()
      const key=new DirectionalLight(0xffebda,3)
      key.castShadow=true
      key.shadow.mapSize.set(256,256)
      const sky=new HemisphereLight(0xeae8ff,0x442013,1.4)
      scene.add(key,sky)
      renderer.shadowMap.enabled=true
      scene.background=new Color(0x141b2a)
      const one=await buildAthleteModel(roster[6],{detail:2},1e6)
      const two=await buildAthleteModel(roster[4],{detail:2},1e6)
      const frames=[]
      try{
        two.root.position.x=.63
        one.root.position.x=-.63
        scene.add(one.root,two.root)
        camera.position.set(.12,1.4,3)
        camera.lookAt(0,1.05,0)
        const uniform=model=>model.root.getObjectByName('body').material.userData.toon.shared.uTeamRim.value.getHex()
        two.setTeamLight(0x66d5ff)
        const before=uniform(two)
        one.setTeamLight(0xee5511)
        one.setExpression('grin')
        two.setExpression('smug')
        one.update(.1)
        two.update(.1)
        for(const daytime of [true,false]){
          key.position.set(daytime?2:-3,3,daytime?5:-1)
          sky.intensity=daytime?1.4:.5
          renderer.compile(scene,camera)
          frames.push(shot(()=>renderer.render(scene,camera)))
        }
        return {frames,before,after:uniform(two),other:uniform(one),programs:renderer.info.programs.length}
      }finally{
        one.dispose()
        two.dispose()
        renderer.dispose()
      }
    })
    assert.deepEqual(errors,[])
    await page.close()
    results.push(result)
  }
  const [legacy,source]=results
  assert.equal(source.before,source.after)
  assert.notEqual(source.before,source.other)
  assert.ok(source.programs>=6)
  assert.equal(source.programs,legacy.programs)
  assert.notDeepEqual(source.frames[0],source.frames[1])
  source.frames.forEach((frame,index)=>compareFrame(frame,legacy.frames[index],'Lighting '+index))
})
