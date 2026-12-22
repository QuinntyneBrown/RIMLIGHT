// A URL relative to this module also works under a nested static deployment.
export function startAudioWorker(){
  return new Worker(new URL('./worker.js',import.meta.url), {type:'module', name:'rimlight-audio'})
}
