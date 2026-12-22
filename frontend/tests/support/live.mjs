export const liveNames='GameApplication LiveScene validateMatchConfig createMatchState roster defaultRules matchPhases ballModes athleteActions Vector3 cameraChoices distanceChoices courtDimensions'

// Called inside a page. Mount the actual application without scheduling its first animation frame.
// Individual specs control which subsystems receive a clock and which frames are rendered.
export function mountMatch({slots=[{athlete:0,team:0,lock:false}],rules={},seed=876,court='underline'}={}) {
  const g=window.game
  const canvas=document.body.appendChild(document.createElement('canvas'))
  const ui=document.body.appendChild(document.createElement('div'))
  const stop=document.body.appendChild(document.createElement('div'))
  stop.id='stop'
  stop.hidden=true
  const app=new g.GameApplication(canvas,ui)
  const cfg=g.validateMatchConfig({
    seed,court,athletes:g.roster.slice(0,6),slots,rules:{...g.defaultRules,...rules}
  })
  const state=g.createMatchState(cfg)
  const view=new g.LiveScene(app.gfx,app.world,cfg,app.profile.settings)
  const session={cfg,online:false,localSlots:slots.map((_,id)=>id),view:state,advance:()=>[]}
  const match={session,view,devices:[app.input.active.id],mode:'pickup',over:0,paused:false,reported:false}
  app.live=match
  view.view=state
  view.setLocal(app.localAthletes(session))
  state.phase=g.matchPhases.Live
  state.phaseT=1
  state.poss=0
  state.ball.owner=0
  state.ball.mode=g.ballModes.Held
  app.input.setMode('game')
  Object.assign(window,{app,cfg,state,view,match,canvas,ui,session})
}

