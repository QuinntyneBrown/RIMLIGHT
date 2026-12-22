import { pair } from './modules.mjs'

export const games = (...extra)=>pair(
  'roster courts defaultRules neutralHouseRule validateMatchConfig createMatchState copyState',
  'createLocalSession advanceTick matchPhases tickSeconds inputButtons ballModes athleteActions',
  'neutralCommand courtDimensions getSimulationContext bindSimulationState snapState',
  'encodeSnapshot decodeSnapshot randomUnit',
  ...extra
)

export function config(api,overrides={},rules={}) {
  return api.validateMatchConfig({
    seed:876, court:'underline', athletes:api.roster.slice(0,6), slots:[],
    rules:{...api.defaultRules,...rules}, ...overrides,
  })
}

export function seat(athlete=0,lock=false) {
  return {athlete, team:Math.floor(athlete/3), lock}
}

export function fixture(api,overrides={},rules={}) {
  const cfg=config(api,overrides,rules)
  const state=api.createMatchState(cfg)
  const context=api.bindSimulationState(state,cfg)
  const events=[]
  context.ev=events
  context.dt=api.tickSeconds
  state.phase=api.matchPhases.Live
  state.phaseT=1
  const commands=state.slots.map(()=>({...api.neutralCommand}))
  function step(count=1) {
    for(let i=0;i<count;i++)api.advanceTick(state,cfg,commands,events)
    return state
  }
  return {cfg,state,context,events,commands,step,ball:state.ball,athletes:state.athletes}
}
