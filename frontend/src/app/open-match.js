// Match integration — open-match. See issues 089, 091, 094, 095, 096.

import { validateMatchConfig } from '../match/config.js'
import { createLocalSession } from '../match/session.js'
import { courts } from '../catalog/courts.js'
import { nextFrame } from './timing.js'
import { LiveScene } from '../presentation/live.js'

function configureLineup(app, setup) {
  const athletes = [...setup.home, ...setup.away].map((id) => app.character(id))
  const humanCountByTeam = [0, 1].map((team) => setup.humans.filter((seat) => seat.team === team).length)
  const nextAthleteOffsetByTeam = [0, 0]
  const humanSlots = setup.humans.map((entry) => ({
    team: entry.team,
    athlete: entry.team * 3 + nextAthleteOffsetByTeam[entry.team]++,
    lock: humanCountByTeam[entry.team] > 1,
    name: entry.name,
  }))
  return {
    cfg: validateMatchConfig({
      seed: (Math.random() * 4294967295) >>> 0,
      court: setup.court,
      rules: setup.rules,
      athletes,
      slots: humanSlots,
    }),
    devices: setup.humans.map((seat) => (setup.humans.length === 1 ? null : seat.device)),
  }
}
async function startLocalMatch(app, setup) {
  const { cfg, devices } = app.configFor(setup)
  await app.open(
    setup.mode,
    setup,
    devices,
    () =>
      createLocalSession(
        cfg,
        cfg.slots.map((_, index) => index),
      ),
    cfg,
  )
}
async function openMatch(app, mode, setup, devices, startSession, config) {
  const opening = ++app.token
  app.close()
  if (app.gfx.spec.detail < 2) {
    app.stage.trim()
  }
  app.governor.hold()
  const courtName = courts.find((record) => record.id === config.court)?.name ?? ''
  app.ui.loading(0.02, courtName)
  app.opening = opening
  app.audio.prepare?.(config.court)
  app.audio.setCast?.(config.athletes.map((item29) => item29.voice))
  let view = null
  try {
    await nextFrame()
    await app.awake
    // A leave or a new match can supersede this request while the menu is booting.
    if (opening !== app.token) return false
    app.back ??= app.stage.aside(config.court, config.athletes)
    await app.world.load(config.court)
    if (opening !== app.token) {
      return false
    }
    view = new LiveScene(app.gfx, app.world, config, app.profile.settings, app.stage.green)
    await view.build(
      (progress) => {
        if (opening === app.token) app.ui.loading(0.4 + progress * 0.55, courtName)
      },
      async () => {
        if (opening === app.token) await app.ui.rehearse?.(view).catch(() => {})
      },
    )
    if (opening !== app.token) {
      view.dispose()
      return false
    }
  } catch (error) {
    view?.dispose()
    if (opening === app.token) {
      console.error(error)
      if (mode === 'online') {
        app.net.leave()
      }
      app.ui.loading(1, '')
      app.opening = -1
      app.note(`${courtName || 'The court'} did not load. Check your connection and try again.`)
      await app.world.load('underline').catch(() => {})
      if (opening !== app.token) return false
      app.unwind()
      app.governor.reset()
      app.emit()
    }
    return false
  }
  const session = startSession()
  app.back = null
  app.stage.show('none')
  view.begin(session.view, app.localAthletes(session))
  app.live = {
    mode,
    setup,
    session,
    view,
    devices,
    paused: false,
    over: 0,
    reported: false,
  }
  app.opening = -1
  app.audio.setCourt(config.court)
  app.audio.playMusic(courts.find((record) => record.id === config.court)?.music ?? null, 1.2)
  app.input.setMode('game')
  app.ui.loading(1, '')
  app.governor.reset()
  app.emit()
  return true
}
function closeMatch(app) {
  const match = app.live
  if (match) {
    app.live = null
    app.showReplayMark(false)
    match.session.dispose()
    match.view.dispose()
    app.governor.rest()
    app.input.setMode('ui')
    app.audio.setCourt(null)
  }
}
function restoreStage(app) {
  app.back?.()
  app.back = null
}

export { closeMatch, configureLineup, openMatch, restoreStage, startLocalMatch }
