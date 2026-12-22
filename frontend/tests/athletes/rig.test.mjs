// Traces to: L2-005, L2-007, L2-050
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,compare} from '../support/modules.mjs'

const subjects=await pair('createAthleteRig resetRig applyBindPose createCustomAthlete bodyBounds roster',
  'AthleteSkinSkeleton createHandPose createAthleteBodyFields')

function shape(g,which,index){
  const def=g.createCustomAthlete('sizing')
  if(which)def.body[which]=g.bodyBounds[which][index]
  const rig=g.createAthleteRig(def.body)
  const body=g.createAthleteBodyFields(def,rig.dims)
  const skin=new g.AthleteSkinSkeleton(rig,g.createHandPose(body))
  const hierarchy=skin.bones.map(b=>[b.name,b.parent?.name,b.position.toArray(),b.quaternion.toArray()])
  const bindings=skin.bind.map(matrix=>matrix.toArray())
  const skeleton=skin.finish()
  const inverse=skeleton.boneInverses.map(matrix=>matrix.toArray())
  for(const transforms of [bindings,inverse])assert.ok(transforms.flat().every(Number.isFinite))
  const left=hierarchy.filter(([name])=>name==='jointL')
  const right=hierarchy.filter(([name])=>name==='jointR')
  assert.equal(left.length,14)
  assert.equal(right.length,left.length)
  for(const [i,[,,[x,y,z]]] of left.entries())assert.deepEqual(right[i][2],[-x,y,z])
  g.resetRig(rig)
  for(const bone of rig.list)assert.deepEqual(bone.position.toArray(),rig.rest[bone.name].toArray())
  g.applyBindPose(rig)
  skin.drive()
  rig.root.updateMatrixWorld(true)
  skeleton.dispose()
  return {dimensions:rig.dims,hierarchy,bindings,inverse,bindAgain:rig.list.map(b=>b.matrixWorld.toArray())}
}

test('073 — default and all twenty extremes retain bind matrices, finite joints and mirrored hands',()=>{
  for(const key of [null,...Object.keys(subjects[1].bodyBounds)])for(const end of key?[0,1]:[0]){
    const {hierarchy}=compare(subjects,g=>shape(g,key,end),key+' '+end)
    assert.equal(hierarchy.length,69)
  }
})
