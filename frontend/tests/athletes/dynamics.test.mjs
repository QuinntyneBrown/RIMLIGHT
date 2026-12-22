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

// Steam has two scarf ends and a carried prop as well as the garment and hair chains.
// The first Tutti review of 078 caught a missing strand in the original test plan.
test('078 — Steam keeps all attachments constrained and resetting matches a fresh rig',async t=>{
  const browser=await launch(t)
  const trace=await compareBrowser(t,browser,motion+' buildAthleteModel',page=>page.evaluate(async()=>{
    const {AttachmentDynamics,buildAthleteModel,roster}=game
    const athlete=roster.find(def=>def.id==='steam')
    const original=AttachmentDynamics.prototype.update
    const models=[]
    let solver
    AttachmentDynamics.prototype.update=function(dt) {
      solver=this
      return original.call(this,dt)
    }
    async function build(){
      const model=await buildAthleteModel(athlete,{detail:0},1e5)
      models.push(model)
      return {model,dynamics:solver}
    }
    function pose({model},tick,x=0){
      const {root,bones}=model.rig
      const turn=tick<=12?tick/12:tick<=24?1-(tick-12)/6:-1
      const jump=Math.max(0,(tick-24)/12)
      const bend=Math.max(0,(tick-30)/6)
      root.position.set(x,.8*jump*(1-jump),0)
      root.rotation.y=Math.PI/2*turn
      bones.head.rotation.y=Math.PI/6*turn
      for(const side of ['L','R']){
        bones['thigh'+side].rotation.x=-.5*bend
        bones['shin'+side].rotation.x=bend
      }
    }
    function checkLocks({dynamics}){
      const lock=dynamics.strands.find(s=>s.bones[0].name==='lock0_0')
      if(lock.bones.length!==3)throw Error('Missing hair segments')
      for(const [i,bone] of lock.bones.entries()){
        const axes=bone.parent.matrixWorld.elements
        const v=[0,1,2].map(j=>lock.p[3*i+j]-bone.matrixWorld.elements[12+j])
        const length=Math.hypot(...v)
        if(!(Math.abs(length-lock.len[i])<1e-10))throw Error('Lock stretched')
        const rest=[0,1,2].map(j=>axes[j]*lock.rest[3*i]+axes[j+4]*lock.rest[3*i+1]+axes[j+8]*lock.rest[3*i+2])
        const dot=v.reduce((sum,x,j)=>sum+x*rest[j]/length,0)
        if(!(dot>=Math.cos(.65/(1+.5*i))-1e-8))throw Error('Lock rotated beyond limit')
      }
    }
    const coordinate=(dynamics,name,axis)=>dynamics.bones.find(b=>b.name===name).matrixWorld.elements[12+axis]
    const state=({dynamics:s})=>[
      ...s.bones.flatMap(b=>[...b.matrix.elements,...b.matrixWorld.elements]),
      ...s.strands.flatMap(c=>[...c.p,...c.v]),...s.rings.flatMap(c=>[...c.x,...c.v]),
      ...s.masses.flatMap(m=>[...m.s]),
    ]
    try{
      const active=await build(), control=await build()
      const {model,dynamics}=active
      const counts=()=>[dynamics.strands.length,dynamics.rings.length]
      const before=counts()
      model.update(0)
      const after=counts(), samples=[]
      for(let tick=1;tick<=36;tick++){
        pose(active,tick)
        model.update(1/60)
        checkLocks(active)
        if(tick%12===0)samples.push([coordinate(dynamics,'lock0_2',0),coordinate(dynamics,'hemb0',1)])
      }
      dynamics.reset()
      if(!dynamics.cold)throw Error('Solver did not reset')
      control.dynamics.time=dynamics.time
      let reset
      for(let tick=0;tick<=12;tick++){
        for(const subject of [active,control]){
          pose(subject,tick,4)
          subject.model.update(tick?1/60:0)
          checkLocks(subject)
        }
        if(!tick)reset=coordinate(dynamics,'lock0_2',0)
        const expected=state(control),actual=state(active)
        if(actual.length!==expected.length||actual.some((value,i)=>!Number.isFinite(value)||value!==expected[i])){
          throw Error('Stale motion at replay frame '+tick)
        }
      }
      return {before,after,samples,reset}
    }finally{
      for(const model of models)model.dispose()
      AttachmentDynamics.prototype.update=original
    }
  }))
  assert.deepEqual(trace.before,[18,4])
  assert.deepEqual(trace.after,trace.before)
  const expected=[-.106777587,.085366010,.011893624,.118144965,.010114750,.067052551,4.120380140]
  for(const [index,actual] of [...trace.samples.flat(),trace.reset].entries()){
    assert.ok(Math.abs(actual-expected[index])<1e-6,'attachment coordinate '+index)
  }
})
