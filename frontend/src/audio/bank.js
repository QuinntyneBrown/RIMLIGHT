// Audio synthesis queue. See issue 083.
// Owners share one decoded buffer per recipe key. Each job runs either in a
// worker or in short main-thread slices, including when a worker drops out.
import {audioSampleRate} from './synthesis.js'
import {startAudioWorker} from './worker-factory.js'
import {synthesizeJob} from './effects.js'

const maxSynthesisJobs=2
const workerStartupMs=1500
const fallbackSliceMs=5

class SoundBank {
  buffers=new Map()
  owners=new Map()
  groups=[]
  busy=new Map()
  recent=new Map()
  running=new Set()
  crew=[]
  failed=[]
  seq=0
  slicing=false
  timer=null
  disposed=false

  constructor(workerCount=Math.min(3,Math.max(1,((globalThis.navigator?.hardwareConcurrency??4)>>1)-1))){
    for(let i=0;i<workerCount;i++)this.hire()
    this.schedule(()=>this.slice(),this.crew.length?workerStartupMs:0)
  }

  schedule(work,delay) {
    if(this.disposed)return
    this.timer=setTimeout(()=>{
      this.timer=null
      if(!this.disposed)work()
    },delay)
  }

  get(key){return this.buffers.get(key)}
  has(key){return this.buffers.has(key)}
  get idle(){return !this.running.size&&!this.groups.some(group=>group.next<group.jobs.length)}

  progress(jobs,prefixLength=jobs.length) {
    if(!prefixLength)return 1
    let settled=0
    for(let i=0;i<prefixLength;i++){
      const {key}=jobs[i]
      if(this.buffers.has(key)||this.failed.includes(key))settled++
    }
    return settled/prefixLength
  }

  request(owner,jobs,priority){
    if(this.disposed)return
    for(const {key} of jobs){
      if(!this.owners.has(key))this.owners.set(key,new Set())
      this.owners.get(key).add(owner)
    }
    this.groups=this.groups.filter(group=>group.owner!==owner)
    this.groups.push({owner,prio:priority,jobs,next:0})
    this.groups.sort((a,b)=>b.prio-a.prio)
    this.feed()
    if(!this.slicing&&this.timer===null&&!this.crew.some(slot=>slot.alive)){
      this.schedule(()=>this.slice(),0)
    }
  }

  keep(category,id,jobs,priority,limit){
    if(this.disposed)return
    const owner=category+':'+id
    const recent=(this.recent.get(category)??[]).filter(key=>key!==owner)
    this.request(owner,jobs,priority)
    recent.push(owner)
    this.recent.set(category,recent)
    for(const old of recent.splice(0,Math.max(0,recent.length-limit)))this.release(old)
  }

  release(owner){
    this.groups=this.groups.filter(group=>group.owner!==owner)
    for(const [key,clients] of this.owners){
      if(clients.delete(owner)&&!clients.size){
        this.owners.delete(key)
        this.buffers.delete(key)
      }
    }
  }

  dispose(){
    if(this.disposed)return
    this.disposed=true
    if(this.timer!==null)clearTimeout(this.timer)
    this.timer=null
    this.slicing=false
    this.groups=[]
    for(const {w} of this.crew){
      w.onmessage=w.onerror=null
      w.terminate()
    }
    this.crew=[]
    this.busy.clear()
    this.running.clear()
    this.buffers.clear()
    this.owners.clear()
    this.recent.clear()
    this.failed=[]
  }

  take(){
    for(const group of this.groups){
      while(group.next<group.jobs.length){
        const job=group.jobs[group.next++]
        const {key}=job
        if(this.owners.has(key)&&!this.buffers.has(key)&&!this.running.has(key)&&!this.failed.includes(key))return job
      }
    }
    return null
  }

  store(key,channels,error){
    if(this.disposed)return
    this.running.delete(key)
    if(!channels){
      this.failed.push(key)
      console.warn('audio: '+key+' failed: '+error)
      return
    }
    if(!this.owners.has(key))return
    const buffer=new AudioBuffer({
      length:channels[0].length,numberOfChannels:channels.length,sampleRate:audioSampleRate,
    })
    channels.forEach((samples,index)=>buffer.copyToChannel(samples,index))
    this.buffers.set(key,buffer)
  }

  hire(){
    let worker
    try{worker=startAudioWorker()}catch{return}
    const slot={w:worker,load:0,alive:false}
    this.crew.push(slot)
    worker.onmessage=({data:{id,ch,error}})=>{
      if(this.disposed||!this.crew.includes(slot))return
      if(id===-1)slot.alive=true
      else{
        const pending=this.busy.get(id)
        if(pending?.w!==worker)return
        slot.load--
        this.busy.delete(id)
        this.store(pending.job.key,ch,error)
      }
      this.feed()
    }
    worker.onerror=event=>{
      event.preventDefault()
      this.retire(slot)
    }
  }

  retire(slot){
    if(this.disposed||!this.crew.includes(slot))return
    this.crew=this.crew.filter(other=>other!==slot)
    slot.w.onmessage=slot.w.onerror=null
    slot.w.terminate()
    const jobs=[]
    for(const [id,{job,w}] of this.busy){
      if(w!==slot.w)continue
      this.busy.delete(id)
      this.running.delete(job.key)
      jobs.push(job)
    }
    if(jobs.length)this.groups.unshift({owner:'lost',prio:1000,jobs,next:0})
    if(this.crew.some(other=>other.alive))this.feed()
    else if(!this.slicing)this.slice()
  }

  feed(){
    if(this.disposed)return
    for(let level=0;level<maxSynthesisJobs;level++){
      for(const slot of this.crew){
        if(!slot.alive||slot.load>level)continue
        const job=this.take()
        if(!job)return
        const id=this.seq++
        slot.load++
        this.busy.set(id,{job,w:slot.w})
        this.running.add(job.key)
        try{slot.w.postMessage({id,job})}
        catch{this.retire(slot);return}
      }
    }
  }

  slice(){
    if(this.disposed||this.slicing||this.crew.some(slot=>slot.alive))return
    if(this.timer!==null)clearTimeout(this.timer)
    this.timer=null
    this.slicing=true
    let current=null
    let generator=null
    const run=()=>{
      if(this.disposed)return
      const deadline=performance.now()+fallbackSliceMs
      do{
        if(!generator){
          if(this.crew.some(slot=>slot.alive)){
            this.slicing=false
            this.feed()
            return
          }
          current=this.take()
          if(!current){
            this.slicing=false
            return
          }
          this.running.add(current.key)
          generator=synthesizeJob(current)
        }
        try{
          const result=generator.next()
          if(result.done){
            generator=null
            this.store(current.key,result.value.ch)
          }
        }catch(error){
          generator=null
          this.store(current.key,null,String(error))
        }
      }while(performance.now()<deadline)
      this.schedule(run,4)
    }
    run()
  }
}

export {SoundBank}
