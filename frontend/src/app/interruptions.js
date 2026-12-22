// Match integration — interruptions. See issues 089, 091, 094, 095, 096.

import { createLocalSession } from '../match/session.js'
import { courts } from '../catalog/courts.js'

// Restore only the display. A local session stays paused until the player resumes.
async function restoreDisplay(app, repaintAtlases) {
  const { world, gfx } = app
  const { signal } = world.generation
  const panel = document.getElementById('stop')
  try {
    repaintAtlases()
    await world.rebuild()
    if (signal.aborted || gfx.lost) return
    app.stage.relook()
    panel.hidden = true
  } catch (error) {
    // A later context loss owns the panel and its own restoration attempt.
    if (signal.aborted || gfx.lost) return
    console.error(error)
    panel.textContent = 'The court could not be restored. Reload the page to try again.'
    panel.hidden = false
  }
}

function pauseMatch(app, paused) {
  const match = app.live
  if (!match || match.paused === paused || (paused && match.reported)) return
  match.session.setPaused(paused)
  match.paused = paused
  app.input.setMode(paused ? 'ui' : 'game')
  app.emit()
}
function restartMatch(app) {
  const match = app.live
  if (!match || !match.setup) {
    return
  }
  const { cfg, devices } = app.configFor(match.setup)
  match.session.dispose()
  match.session = createLocalSession(
    cfg,
    cfg.slots.map((_, index) => index),
  )
  match.devices = devices
  match.paused = false
  match.over = 0
  match.reported = false
  match.view.reset(cfg, match.session.view, app.localAthletes(match.session))
  app.audio.setCast?.(cfg.athletes.map((athlete) => athlete.voice))
  app.audio.playMusic(courts.find((record) => record.id === cfg.court)?.music ?? null, 0.8)
  app.input.setMode('game')
  app.emit()
}
function leaveMatch(app) {
  if (app.opening === app.token) {
    app.opening = -1
    app.ui.loading(1, '')
    app.governor.reset()
  }
  app.token++
  const wasOnline = app.live?.mode === 'online'
  app.close()
  app.unwind()
  if (wasOnline) {
    app.net.leave()
  }
  app.world.setDark(false, undefined, true)
  app.audio.playMusic('menu', 1.2)
  app.emit()
}
function pauseOnDisconnect(app) {
  const live = app.live
  if (!live || live.paused || live.mode === 'online') {
    return
  }
  const devices = app.input.devices()
  if (live.devices.some((id) => id !== null && !devices.find((device) => device.id === id)?.connected)) {
    app.pause(true)
  }
}

export { leaveMatch, pauseMatch, pauseOnDisconnect, restartMatch, restoreDisplay }
