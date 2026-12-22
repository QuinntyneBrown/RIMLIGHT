// An inspectable Web Audio clock. Timelines and gain automation run through
// the game's own schedulers. No speakers, real-time sleeps or external media.
import {games} from './match.mjs'

export const audioGames=(...extra)=>games('GameAudioEngine MusicPieceCache MusicSelector musicCatalog',
  'MusicDeckController ProceduralScoreDeck LicensedMusicDeck proceduralScoresById compileProceduralScore',...extra)

export function seeded(exercise){
  const random=Math.random
  let seed=438
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  try{return exercise()}finally{Math.random=random}
}

function parameter(context,id,kind,value=0){
  const result={value}
  for(const method of ['setValueAtTime','setTargetAtTime','cancelScheduledValues','cancelAndHoldAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime']){
    result[method]=(...args)=>{
      if(!args.every(Number.isFinite))throw Error('Invalid '+kind+' '+method+' '+args)
      context.ops.push([id,kind,method,...args])
      if(method[0]!=='c')result.value=args[0]
      return result
    }
  }
  return result
}

export class AudioClock {
  sampleRate=48000
  currentTime=0
  state='running'
  ops=[]
  nodes=[]
  starts=[]
  stops=[]
  destination=this.node('destination')
  node(kind) {
    const ctx=this
    const id=this.nodes.length
    const node={
      id,kind,context:this,outputs:[],
      connect(target){
        if(!target)throw Error('Missing destination '+kind)
        this.outputs.push(target.id)
        return target
      },
      disconnect(){this.outputs.length=0;ctx.ops.push([id,'disconnect'])},
      start(...args){
        if(!args.every(Number.isFinite))throw Error('Invalid playback time '+args)
        ctx.starts.push([id,this.buffer?.key,!!this.loop,this.playbackRate.value,...args])
      },
      stop(...args){ctx.stops.push([id,...args])},
    }
    for(const name of ['gain','playbackRate','detune','pan','frequency','delayTime','Q','attack','release','ratio','threshold','knee']){
      node[name]=parameter(this,id,name,['gain','playbackRate','Q'].includes(name)?1:0)
    }
    this.nodes.push(node)
    return node
  }
  createBuffer(channels,length,rate){
    const data=Array.from({length:channels},()=>new Float32Array(length))
    return {length,sampleRate:rate,duration:length/rate,numberOfChannels:channels,getChannelData:index=>data[index]}
  }
  createGain(){return this.node('gain')}
  createStereoPanner(){return this.node('pan')}
  createBufferSource(){return this.node('source')}
  createBiquadFilter(){return this.node('filter')}
  createWaveShaper(){return this.node('shaper')}
  createChannelMerger(){return this.node('merger')}
  createConvolver(){return this.node('reverb')}
  createDelay(){return this.node('delay')}
  createDynamicsCompressor(){return this.node('compressor')}
  resume(){this.state='running';return Promise.resolve()}
  close(){this.state='closed';return Promise.resolve()}
}

export function musicFixture(g,{licensed=false,decoded=false}={}){
  const context=new AudioClock()
  const cache=new Map()
  const requested=[]
  const bank={
    request(owner,jobs,priority){requested.push([owner,jobs.map(j=>j.key),priority])},
    keep(category,id,jobs,priority){this.request(category+':'+id,jobs,priority)},
    has(key){return !!key},
    progress(){return 1},
    get(key){
      if(!key)return
      if(!cache.has(key))cache.set(key,{key,duration:.65,length:31200,sampleRate:48000,numberOfChannels:1})
      return cache.get(key)
    },
  }
  const crate=new g.MusicPieceCache()
  const dj=new g.MusicSelector()
  if(!licensed)dj.choice='beats'
  if(decoded){
    // Licensed playback only asks for a decoded buffer and start frame. Real
    // MP3 bytes, lengths and decoder errors are checked separately.
    crate.get=(song,piece)=>({buffer:{key:song.pieces[piece].file,duration:240,sampleRate:48000},first:480})
    crate.came=()=>true
  }
  const engine=new g.GameAudioEngine(context,bank,crate,dj)
  const {music,mixer,voices}=engine
  const effects=[]
  const play=voices.play.bind(voices)
  voices.play=(key,options)=>{
    const voice=play(key,options)
    if(voice)effects.push([key,options.to.id,options.gain,options.pan,options.at,options.rate,options.loop,voice.end])
    return voice
  }
  function advance(seconds,look=.22){
    context.currentTime+=seconds
    engine.clock=context.currentTime
    engine.tick(look)
  }
  return {context,bank,crate,dj,engine,music,mixer,advance,requested,effects}
}
