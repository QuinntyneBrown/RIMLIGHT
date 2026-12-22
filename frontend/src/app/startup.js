import { activeAthleteAtlases } from '../athletes/atlas.js'

// Keep a failed graphics probe separate from the canvas used by the renderer.
export function startGame(GameApplication) {
  const canvas = document.getElementById('game')
  const panel = document.getElementById('stop')
  function showError(title, hint) {
    const heading = document.createElement('b')
    const message = document.createElement('span')
    heading.textContent = title
    message.textContent = hint
    panel.replaceChildren(heading, message)
    panel.hidden = false
  }
  for (const font of ['900 40px "Archivo Variable"', '400 40px "Sedgwick Ave Display"']) {
    document.fonts?.load(font).catch(()=>{})
  }
  const probe = document.createElement('canvas').getContext('webgl2')
  if (!probe) {
    showError('The lights will not come on',
      'RIMLIGHT needs WebGL 2. Turn on hardware acceleration in your browser settings, or try a current version of Chrome, Edge, Firefox or Safari.')
    return
  }
  probe.getExtension('WEBGL_lose_context')?.loseContext()
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    showError('The breaker tripped',
      'The graphics driver reset. The lights should be back in a moment. If they are not, reload the page.')
  })
  try {
    const app = new GameApplication(canvas,document.getElementById('ui'))
    canvas.addEventListener('webglcontextlost', () => {
      // Atlas relief maps are shader inputs, outside the material's standard texture slots.
      // The renderer repaints both maps on restoration, including the menu's cached players.
      const maps = new Set()
      for (const atlas of activeAthleteAtlases) {
        maps.add(atlas.tex)
        maps.add(atlas.relief)
      }
      app.world.suspend(maps)
      app.gfx.release()
    })
    // Preserve the export's opt-in inspection hook. A normal URL exposes no app object.
    if (new URLSearchParams(location.search).has('inspect'))window.app = app
    app.boot().catch(error=>{
      console.error(error)
      showError('Something shorted out','The game could not finish loading. Reload the page to try again.')
    })
  } catch(error) {
    console.error(error)
    showError('Something shorted out','The game could not start. Reload the page to try again.')
  }
}
