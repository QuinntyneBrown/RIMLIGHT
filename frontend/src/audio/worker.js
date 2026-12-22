// Use the same DSP generators as the cooperative main-thread fallback. Issue 083.
import {synthesizeJob} from './effects.js'

self.onmessage = ({data:{id,job}}) => {
  try {
    const synthesis = synthesizeJob(job)
    let step
    do {
      step = synthesis.next()
    } while (!step.done)
    const channels = step.value.ch
    self.postMessage({id, ch:channels}, channels.map(channel=>channel.buffer))
  } catch (error) {
    self.postMessage({id,ch:null,error:String(error)})
  }
}
self.postMessage({id:-1,ch:null})
