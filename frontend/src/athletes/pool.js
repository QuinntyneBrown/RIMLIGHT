// Warm up one model at a time. A checkout owns the model until give().
// The lineup is immutable. A detail or appearance edit creates a new key. See issue 079.
import {buildAthleteModel} from './model.js'
import {createAthleteRig} from './rig.js'
import {createAthleteAnimator} from '../animation/frame.js'

const lineupCapacity = 6
const backgroundBudgetMs = 6
const foregroundBudgetMs = 24
const appearanceKeys = new WeakMap()

function modelKey(def,detail) {
  let appearance=appearanceKeys.get(def)
  if(!appearance){
    appearance=JSON.stringify(def)
    appearanceKeys.set(def,appearance)
  }
  return detail+'|'+appearance
}

class AthleteModelPool {
  ready=[]
  wanted=new Set()
  making=null
  slice=backgroundBudgetMs
  generation=0

  expect(lineup,detail) {
    this.wanted=new Set(lineup.map(def=>modelKey(def,detail)))
    if (!lineup.length)return
    this.slice=backgroundBudgetMs
    if(this.making)return
    const next=lineup.find(def=>{
      const key=modelKey(def,detail)
      return !this.ready.some(entry=>entry.key===key)
    })
    if(!next)return
    // A speculative build may fail. A checkout will request it again and
    // propagate a build failure to the match loading screen.
    this.make(next,detail).then(entry=>{
      if(!entry)return
      if(this.wanted.has(entry.key))this.give(entry)
      else entry.model.dispose()
    },()=>{})
  }

  hurry(lineup,detail) {
    this.wanted=new Set(lineup.map(def=>modelKey(def,detail)))
    this.slice=foregroundBudgetMs
  }

  async take(def,detail) {
    const key=modelKey(def,detail)
    const generation=this.generation
    while(this.making) {
      await this.making.done.catch(()=>null)
      if(generation!==this.generation)throw new DOMException('Lineup cleared','AbortError')
    }
    const index=this.ready.findIndex(entry=>entry.key===key)
    if(index>=0){
      const [entry]=this.ready.splice(index,1)
      entry.model.resetMotion()
      return entry
    }
    const entry=await this.make(def,detail,true)
    if(!entry || generation!==this.generation) {
      entry?.model.dispose()
      throw new DOMException('Lineup cleared','AbortError')
    }
    return entry
  }

  give(entry) {
    entry.model.root.removeFromParent()
    if(entry.generation!==this.generation){
      entry.model.dispose()
      return
    }
    this.ready.push(entry)
    while(this.ready.length>lineupCapacity){
      const index=this.ready.findIndex(candidate=>!this.wanted.has(candidate.key))
      this.ready.splice(Math.max(0,index),1)[0].model.dispose()
    }
  }

  clear(){
    this.generation++
    this.wanted.clear()
    for(const entry of this.ready.splice(0))entry.model.dispose()
  }

  make(def,detail,required=false) {
    const key=modelKey(def,detail)
    const generation=this.generation
    const active=()=>generation===this.generation && (required||this.wanted.has(key))
    const request={key,done:null}
    this.making=request
    request.done=(async()=>{
      let model
      try{
        model=await buildAthleteModel(def,{detail},()=>this.slice,active)
        if(!model)return null
        if(!active()){
          model.dispose()
          return null
        }
        model.setShadow(true)
        const rig=createAthleteRig(def.body)
        return {key,generation,model,anim:createAthleteAnimator(model.rig,def),
          double:{rig,anim:createAthleteAnimator(rig,def)}}
      }catch(error){
        model?.dispose()
        throw error
      }finally{
        if(this.making===request)this.making=null
      }
    })()
    return request.done
  }
}

export {AthleteModelPool}
