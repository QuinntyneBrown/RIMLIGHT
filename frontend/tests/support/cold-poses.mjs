// Each run gets a new JS realm, including gesture and motion caches.
import {parentPort} from 'node:worker_threads'
import {athleteScene,animations,runSequence} from './animation.mjs'

const both=await animations()
parentPort.postMessage(both.map(g=>{
  const custom={...g.createCustomAthlete('leftie'),hand:'L'}
  return [g.roster[0],g.roster.find(d=>d.id==='turnstile'),custom].map(def=>{
    const scene=athleteScene(g,def)
    const sequence=runSequence(scene,[[142,0,0],[20,2,0],[100,5,0],[90,0,0]])
    return {id:def.id,style:scene.anim.style.idle,seed:scene.anim.style.seed,...sequence}
  })
}))
