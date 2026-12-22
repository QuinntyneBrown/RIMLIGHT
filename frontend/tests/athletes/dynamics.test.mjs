// Traces to: L2-005, L2-007, L2-024, L2-050, L2-052
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch} from '../support/browser.mjs'
import {compareBrowser} from '../support/subject-page.mjs'
import {pair,compare} from '../support/modules.mjs'

const motion='AttachmentDynamics createAthleteRig roster'

test('078 — an empty attachment solver leaves every joint alone',async()=>{
  const both=await pair(motion)
  compare(both,g=>{
    const rig=g.createAthleteRig(g.roster[1].body)
    const matrices=()=>rig.list.map(bone=>bone.matrix.toArray())
    const dynamics=new g.AttachmentDynamics(rig.list,rig.list.map(b=>b.matrixWorld.clone()),rig.root,37)
    const before=matrices()
    for(const dt of [0,.016,.05,.2,.4,.02])dynamics.update(dt)
    dynamics.reset()
    assert.deepEqual(matrices(),before)
    return before
  })
})

test('078 — long hair, garment rings, fast turns, a landing and a discontinuous seek',async t=>{
  const browser=await launch(t)
  const trace=await compareBrowser(t,browser,motion+' buildAthleteModel',page=>page.evaluate(async()=>{
    const {AttachmentDynamics,buildAthleteModel,roster}=game
    const update=AttachmentDynamics.prototype.update
    let solver
    AttachmentDynamics.prototype.update=function(dt){solver=this;return update.call(this,dt)}
    const model=await buildAthleteModel(roster.find(d=>d.id==='laststop'),{detail:1},1e5)
    const samples=[]
    function sample(){
      const maxSpeed=chains=>Math.max(...chains.flatMap(chain=>Array.from(chain.v,Math.abs)))
      const poses=solver.bones.map(bone=>bone.matrixWorld.toArray())
      if(!poses.flat().every(Number.isFinite))throw Error('Non-finite secondary transform')
      return {poses,strands:solver.strands.length,rings:solver.rings.length,
        hairSpeed:maxSpeed(solver.strands),clothSpeed:maxSpeed(solver.rings)}
    }
    try {
      for(let tick=0;tick<=70;tick++){
        const phase=(tick-10)/36
        model.root.rotation.y=Math.sin(tick/8)
        model.root.position.y=Math.max(0,4*phase*(1-phase))*.69
        model.root.updateMatrixWorld(true)
        model.update(1/60)
        if([0,12,30,45,46,60,70].includes(tick))samples.push(sample())
      }
      model.root.position.set(5,0,-7)
      model.root.rotation.y=0
      model.root.updateMatrixWorld(true)
      model.update(.5)
      const seek=sample()
      solver.reset()
      model.update(0)
      return {samples,seek,settled:sample()}
    }finally{
      model.dispose()
      AttachmentDynamics.prototype.update=update
    }
  }))
  assert.ok(trace.samples.every(s=>s.strands&&s.rings))
  assert.ok(trace.samples.some(s=>s.hairSpeed>0&&s.clothSpeed>0))
  assert.equal(trace.seek.hairSpeed,0)
  assert.equal(trace.seek.clothSpeed,0)
})
