// The legacy export exposes app at ?inspect. Control only its frame clock and
// match inputs. The court, HUD, dialogs and overlays all come from the export.
async function prepare() {
  const { app } = window
  // The queued callback schedules app.frame each time. Let it retire without
  // blocking requestAnimationFrame used by font fitting, menus or shader warmup.
  app.frame = () => {}
  await new Promise((resolve) => requestAnimationFrame(resolve))
  const setup = {
    mode: 'quick',
    court: 'underline',
    home: app.roster.slice(0, 3).map((x) => x.id),
    away: app.roster.slice(3, 6).map((x) => x.id),
    humans: [{ team: 0, device: app.input.active.id, name: 'P1' }],
    rules: { ...app.ui.ctx.flow.rules },
  }
  app.ui.ctx.flow.up = { hot: setup.home, cold: setup.away }
  app.ui.loading(0.58, app.courts.find((court) => court.id === setup.court).name)
  const configure = app.configFor.bind(app)
  app.configFor = (setup) => {
    const result = configure(setup)
    result.cfg.seed = 77
    return result
  }
  window.fixture = { setup }
}

async function begin() {
  const { app, fixture } = window
  await app.startLocal(fixture.setup)
  if (!app.live) throw new Error(app.slip.textContent || 'Match did not open')
  const { view, session } = app.live
  // The intermediate frames need camera and world transforms, but only the
  // last frame of a step needs an actual GPU draw.
  const render = app.world.render.bind(app.world)
  const transforms = () => app.world.scene.updateMatrixWorld(true)
  const step = (count) => {
    for (let i = 0; i < count; ++i) {
      app.world.render = i === count - 1 ? render : transforms
      app.time += 1 / 60
      app.input.update(1 / 60)
      app.matchFrame(app.live, 1 / 60)
    }
  }
  const hud = (count = 1) => {
    for (let i = 0; i < count; ++i) {
      app.input.update(1 / 60)
      app.ui.update(1 / 60, view)
    }
  }
  const state = session.view
  // Feed isolated examples through the game's own event dispatcher. No
  // generated captions, replacement UI, socket or controller is needed.
  let serial = 0
  const signal = (type, fields = {}) => {
    const a = view.localAthletes[0] ?? 0
    const { x, y, z } = state.athletes[a]
    app.ui.onEvent(
      {
        type,
        a,
        b: 3,
        k: 0,
        v: 1,
        tick: state.tick + ++serial,
        key: 'catalog-' + serial,
        x,
        y,
        z,
        ...fields,
      },
      view,
    )
  }
  const resetHud = (mode, rules = {}) => {
    app.live.mode = mode
    // A new config is the HUD's signal to begin a fresh match. Keep the
    // same six 3D models and camera behind these presentation-only examples.
    session.cfg = view.cfg = {
      ...session.cfg,
      rules: { ...fixture.setup.rules, ...rules },
    }
    app.emit()
    hud(12)
  }
  Object.assign(fixture, { step, hud, view, session, state, signal, resetHud })
}

// Stop JS animations at a readable instant. Waiting on wall time alone can
// miss a short callout when SwiftShader is still rendering a frame.
async function settle() {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  for (const animation of document.querySelector('.hud').getAnimations({ subtree: true })) {
    if (animation instanceof CSSTransition) animation.finish()
    else if (!(animation instanceof CSSAnimation)) {
      const node = animation.effect.target
      animation.pause()
      if (node.closest('.in')) animation.currentTime = 2450
      else if (node.closest('.sb')) animation.currentTime = 1700
      else if (node.closest('.co-lamp, .co-win')) animation.currentTime = 1060
      else if (node.closest('.co:not(.co-dot)')) animation.currentTime = 720
      else animation.currentTime = 360
    }
  }
}

async function pauseScreens(page, shot) {
  const click = (id) => page.locator('.ps [data-f="' + id + '"]').dispatchEvent('click')
  const key = async (name) => {
    await page.keyboard.down(name)
    await page.evaluate(() => fixture.hud())
    await page.keyboard.up(name)
    await page.evaluate(() => fixture.hud())
  }
  await page.keyboard.down('Tab')
  await page.evaluate(() => fixture.hud(4))
  await page.waitForSelector('.hb-host.on')
  await shot('stats', 'Live box score', 'Pick-up · hold Tab during play.')
  await page.keyboard.up('Tab')
  await page.evaluate(() => {
    fixture.hud(4)
    app.pause(true)
  })
  await shot('pause', 'Pause', 'Pick-up · pause the match.')
  await key('ArrowDown')
  await page.waitForSelector('.ps-box')
  await shot('pause-box', 'Pause · Box score', 'Pause · focus Box score for the live statistics panel.')
  await key('ArrowDown')
  await page.waitForSelector('.ps-moves')
  await shot(
    'pause-moves',
    'Pause · Moves preview',
    'Pause · focus Moves for the active athlete’s tricks.',
  )
  // The export only previews the selected athlete's moves here. Its full
  // guide is in Open Gym, unlike the additional route in the recovered client.
  await key('ArrowDown')
  await click('settings')
  await page.waitForSelector('.ps.is-inside')
  await shot('pause-settings', 'Pause · Settings', 'Pause · select Settings for quick controls.')
  await click('set-all')
  await page.waitForSelector('.on-match')
  await shot(
    'pause-all',
    'Everything else',
    'Pause · Settings · Everything else opens full settings above the match.',
  )
  await key('Escape')
  await page.waitForSelector('.on-match', { state: 'detached' })
  await key('Escape')
  await key('ArrowDown')
  await click('restart')
  await shot('restart', 'Start over confirmation', 'Pause · select Start over once.')
  await key('ArrowDown')
  await click('quit')
  await shot('quit', 'Walk off confirmation', 'Pause · select Walk off once.')
  await page.evaluate(() => {
    app.pause(false)
    const devices = app.input.devices.bind(app.input)
    app.live.devices = ['pad:lost']
    app.live.setup.humans[0].device = 'pad:lost'
    app.input.devices = () => [...devices(), { id: 'pad:lost', kind: 'pad', connected: false }]
    app.guardDevices()
    app.input.devices = devices
    app.live.devices = [null]
    app.live.setup.humans[0].device = app.input.active.id
  })
  await shot('disconnect', 'Lost controller', 'Pause · simulated controller disconnect.')
  await page.evaluate(() => {
    app.pause(false)
    document.hasFocus = () => false
    window.dispatchEvent(new Event('blur'))
    delete document.hasFocus
  })
  await shot('blur', 'Lost focus', 'Pause · simulated blur shows click-to-resume guidance.')
  await page.evaluate(() => {
    app.pause(false)
    app.showReplayMark(true)
  })
  await shot(
    'replay',
    'Replay',
    'Replay label and skip control over a held gameplay frame. Display fixture.',
  )
  await page.evaluate(() => app.showReplayMark(false))
}

async function callouts(page, shot) {
  await page.evaluate(() => {
    const { state, hud, signal } = fixture
    state.poss = 0
    state.shotClock = 2.9
    state.score = [15, 11]
    state.run = [6, 0]
    state.volt = [1, 1]
    state.pick = [0, 1]
    Object.assign(state.ball, { mode: 0, owner: state.slots[0].athlete })
    state.athletes[state.ball.owner].turbo = 0.09
    signal('callBall', { a: 2 })
    hud(18)
  })
  await shot(
    'charged',
    'Loaded specials',
    'HUD fixture · full meters, run tally, pass target, low stamina and final three seconds.',
  )
  await page.evaluate(() => {
    const { state, hud } = fixture
    state.shotClock = 12
    state.volt = [0.6, 0.25]
    state.charge = [0.25, 0]
    state.athletes[state.ball.owner].turbo = 0.65
    hud(90)
  })
  for (const [id, title, event, fields] of [
    ['tricks', 'Trick chain', 'trick', { v: 3 }],
    ['seven', 'Seven tricks', 'trick', { v: 7 }],
    ['release', 'Perfect release', 'release', { k: 0 }],
    ['deep', 'Long shot', 'score', { v: 2 }],
    ['early', 'Early release', 'release', { k: 2 }],
    ['late', 'Late release', 'release', { k: 3 }],
    ['ankles', 'Broken ankles', 'ankles'],
    ['steal', 'Steal', 'steal'],
    ['intercept', 'Interception', 'intercept'],
    ['block', 'Block', 'block'],
    ['poster', 'Poster dunk', 'poster'],
    ['dunk', 'Dunk', 'dunk', { k: 3 }],
    ['lob', 'Alley-oop', 'oop'],
    ['clock', 'Shot clock violation', 'shotClock'],
    ['lights-out', 'Lights Out', 'lightsOut', { v: 14 }],
    ['lights-on', 'Lights On', 'lightsOn'],
    ['heat', 'Heat Wave', 'special', { v: 1 }],
    ['air', 'Big Air', 'special', { v: 2 }],
    ['freeze', 'Deep Freeze', 'special', { v: 3 }],
    ['quake', 'Earthquake', 'special', { v: 4 }],
    ['power-end', 'Special expired', 'specialEnd', { a: -1, v: 4 }],
    ['game-point', 'Game point', 'gamePoint'],
  ]) {
    await page.evaluate(
      ({ event, fields, id }) => {
        const { signal, state, hud } = fixture
        hud(id === 'deep' ? 48 : 210)
        if (event === 'trick') {
          for (let i = 1; i <= fields.v; i++) signal('trick', { v: i, k: (i - 1) % 3 })
        } else {
          if (event === 'gamePoint') state.score = [20, 20]
          if (event === 'score') state.score = [17, 11]
          if (event === 'lightsOut' || event === 'lightsOn') {
            const dark = event === 'lightsOut'
            Object.assign(state, { lightsTeam: dark ? 0 : -1, lightsT: dark ? 12 : 0 })
            app.world.setDark(dark, fixture.view.teamLight(0), true)
            app.world.update(0, app.time, fixture.view.camera, 0)
            app.world.render(fixture.view.camera)
          }
          if (event === 'special') Object.assign(state, { powTeam: 0, powKind: fields.v, powT: 7 })
          if (event === 'specialEnd') Object.assign(state, { powTeam: -1, powT: 0 })
          signal(event, fields)
        }
        hud(18)
      },
      { event, fields, id },
    )
    await shot(id, title, 'Event fixture · ' + title + ' on the live HUD over a held frame.', 75)
  }
  // The seventh trick uses a bag of five looks without replacement. The
  // first appeared above, so four further chains expose all other designs.
  for (let i = 0; i < 4; i++) {
    const look = await page.evaluate(() => {
      fixture.hud(210)
      for (let v = 1; v <= 7; v++) fixture.signal('trick', { v, k: (v - 1) % 3 })
      fixture.hud(18)
      return document.querySelector('.co-stack.on').className.match(/lk-(\w+)/)[1]
    })
    await shot(
      'paint-' + look,
      'Trick chain · ' + look,
      'Seven-trick event fixture · rotating headline treatment.',
      75,
    )
  }
  await page.evaluate(() => {
    fixture.hud(210)
    fixture.signal('trick', { v: 1, k: 2 })
    fixture.signal('trick', { v: 2, k: 2 })
    fixture.hud(18)
  })
  await shot('repeat', 'Repeated trick', 'Event fixture · repeating a trick spoils the multiplier.')
  await page.evaluate(() => {
    const { view, hud } = fixture
    const bone = view.bone.bind(view)
    const originalBall = view.ballPos.clone()
    view.bone = (id, name, out) =>
      id === view.localAthletes[0] ? out.set(-30, 2, 0) : bone(id, name, out)
    view.ballPos.set(30, 1, 0)
    hud(120)
    view.bone = bone
    view.ballPos.copy(originalBall)
  })
  await shot(
    'arrows',
    'Offscreen arrows',
    'HUD fixture · offscreen player and ball projections point to opposite edges.',
  )
}

async function gym(page, shot) {
  await page.evaluate(() => {
    const { state, resetHud } = fixture
    Object.assign(state, { phase: 2, score: [0, 0], run: [0, 0], volt: [0, 0], charge: [0, 0] })
    resetHud('practice', { practice: true, houseRule: false })
    app.emit()
  })
  await shot('practice', 'Open run', 'Open Gym · practice scoreboard fixture, no countdown.')
  await page.evaluate(() => fixture.resetHud('tutorial', { practice: true, houseRule: false }))
  await shot(
    'lesson',
    'Walk around',
    'Tutorial · offense fixture with WASD diagram and progress indicators.',
  )
  await page.evaluate(() => {
    const { state, hud } = fixture
    const athlete = state.athletes[state.slots[0].athlete]
    for (let i = 0; i < 27; i++) {
      athlete.x += 0.5
      hud()
    }
    athlete.x -= 13.5
  })
  await shot(
    'lesson-done',
    'Objective complete',
    'Tutorial · simulated walking distance completes the first objective.',
  )
  await page.evaluate(() => fixture.hud(72))
  await shot(
    'lesson-chord',
    'Now run',
    'Tutorial · the next objective includes a simultaneous key combination.',
  )
  await page.evaluate(() => app.pause(true))
  await shot('lesson-pause', 'Skip class', 'Tutorial · paused with the lesson fixture active.')
  await page.evaluate(() => {
    app.pause(false)
    fixture.state.poss = 1
    fixture.resetHud('tutorial', { practice: false, houseRule: false })
  })
  await shot(
    'lesson-defense',
    'Get low',
    'Tutorial · defensive lesson fixture with the cool-toned prompt.',
  )
  await page.evaluate(() => {
    fixture.state.poss = 0
    fixture.hud(35)
  })
  await shot(
    'lesson-ball',
    'Your ball',
    'Tutorial · possession change during a defensive exercise. HUD fixture.',
  )
}

function finish({ mode, winner = 0 }) {
  const { state, view, resetHud, signal, hud } = fixture
  Object.assign(state, { phase: 2, score: [15, 15], run: [0, 0], shotClock: 7 })
  resetHud(mode)
  const scorer = winner * 3
  const rival = (1 - winner) * 3
  Object.assign(state.stats[scorer], {
    pts: 13,
    dunks: 4,
    ankles: 3,
    fgm: 10,
    fga: 13,
    twom: 3,
    twoa: 4,
  })
  Object.assign(state.stats[scorer + 1], { pts: 5, fgm: 5, fga: 8, ast: 4 })
  Object.assign(state.stats[scorer + 2], { pts: 3, fgm: 3, fga: 6, reb: 5 })
  Object.assign(state.stats[rival], { pts: 9, fgm: 8, fga: 13, twom: 1, twoa: 4 })
  Object.assign(state.stats[rival + 1], { pts: 4, fgm: 4, fga: 6, blk: 2 })
  Object.assign(state.stats[rival + 2], { pts: 5, fgm: 5, fga: 7, ast: 3 })
  signal('block', { a: rival + 1, b: scorer })
  state.score[winner] = 18
  signal('poster', { a: scorer, b: rival })
  Object.assign(state, { phase: 5, phaseT: 2, scorer, winner, score: winner ? [18, 21] : [21, 18] })
  signal('win', { a: scorer, k: winner })
  hud(42)
  fixture.results = () => {
    app.input.setMode('ui')
    app.ui.results(state, view.cfg, mode)
    app.emit()
  }
}

async function results(page, shot) {
  await page.evaluate(finish, { mode: 'quick' })
  await shot(
    'winner',
    'Winning crew',
    'Pick-up · simulated winning basket and end-of-game announcement.',
  )
  await page.evaluate(() => fixture.results())
  await shot(
    'results',
    'Front page',
    'Pick-up · results fixture, 21–18. Headline, MVP, awards and rematch options.',
    825,
  )
  await page.locator('.rs [data-f="page-numbers"]').dispatchEvent('click')
  await shot('numbers', 'The numbers', 'Pick-up · results fixture, 21–18. Switch to the box score.')
  for (const winner of [0, 1]) {
    await page.evaluate(finish, { mode: 'circuit', winner })
    await page.evaluate(() => fixture.results())
    if (winner === 0)
      await shot(
        'block-win',
        'Afterhours · Next block',
        'Afterhours · win fixture with Next block as the primary action.',
        825,
      )
    else
      await shot(
        'block-loss',
        'Afterhours · Back to the map',
        'Afterhours · loss fixture with a rematch and return to map.',
        825,
      )
  }
}

async function network(page, shot) {
  await page.evaluate(() => {
    const { state, resetHud } = fixture
    app.net = {
      status: 'online',
      you: 'home',
      silence: 0,
      session: { waiting: false },
      lobby: {
        hostId: 'home',
        phase: 'playing',
        series: [5, 2],
        seats: [
          { kind: 'human', peer: 'home', name: 'P1', ready: false },
          { kind: 'human', peer: 'away', name: 'Blue', ready: false },
        ],
      },
      send() {},
      onChange: () => () => {},
    }
    app.live.setup = null
    Object.assign(state, { phase: 2, winner: -1, score: [9, 8] })
    resetHud('online')
    app.emit()
  })
  const notice = async (id, title, change) => {
    await page.evaluate(change)
    await shot(id, title, 'Online · simulated room and connection state. ' + title + '.')
  }
  await notice('line', 'Reconnecting', () => {
    app.net.status = 'connecting'
    fixture.hud()
  })
  await notice('bad-line', 'Bad line', () => {
    app.net.status = 'online'
    app.net.silence = 2000
    fixture.hud(25)
  })
  await notice('waiting', 'Waiting for a player', () => {
    app.net.silence = 0
    app.net.session.waiting = true
    fixture.hud(100)
  })
  await notice('pregame', 'Waiting for tip-off', () => {
    fixture.state.phase = 1
    fixture.hud()
  })
  await notice('empty-match', 'Empty match', () => {
    fixture.state.phase = 2
    fixture.view.setLocal([])
    fixture.hud(280)
  })
  await notice('spectator-pause', 'Spectator pause', () => app.pause(true))
  await page.evaluate(() => {
    app.pause(false)
    fixture.view.setLocal(app.localAthletes(fixture.session))
  })
  await notice('cpu', 'CPU takeover', () => {
    app.net.session.waiting = false
    fixture.state.slots[0].live = 0
    fixture.hud()
  })
  await notice('online-pause', 'Online pause', () => {
    fixture.state.slots[0].live = 1
    fixture.hud()
    app.pause(true)
  })
  await page.locator('.ps [data-f="recall"]').click()
  await shot(
    'recall',
    'Return everyone to the lobby',
    'Online · host selects The lobby once. Simulated room.',
  )
  await page.locator('.ps [data-f="quit"]').click()
  await shot('online-quit', 'Leave the match', 'Online · host selects Walk off once. Simulated room.')
  await page.evaluate(() => {
    app.pause(false)
    app.net.lobby.phase = 'results'
  })
  await page.evaluate(finish, { mode: 'online' })
  await page.evaluate(() => fixture.results())
  await shot(
    'series',
    'Online series',
    'Online · simulated 5–2 series, seated host with rematch and lobby options.',
    825,
  )
  await page.locator('.rs [data-f="rematch"]').dispatchEvent('click')
  await shot(
    'rematch',
    'Rematch requested',
    'Online · waiting for a simulated peer to accept the rematch.',
  )
  await page.waitForFunction(() =>
    document.querySelector('.rs-go')?.textContent.includes('Start without'),
  )
  await shot(
    'rematch-timeout',
    'Start without a peer',
    'Online · host waits eight seconds for a simulated peer.',
  )
  await page.evaluate(() => {
    app.net.you = 'watcher'
    fixture.view.setLocal([])
    app.emit()
  })
  await shot(
    'spectator-results',
    'Spectator results',
    'Online · simulated spectator can leave the match.',
  )
}

async function rosterVariants(page, shot) {
  await page.evaluate(() => {
    const { session, state, resetHud, view } = fixture
    app.net.you = 'home'
    app.net.lobby.phase = 'playing'
    view.setLocal(app.localAthletes(session))
    // Add a remote slot in the presentation fixture without connecting it
    // to an input device. The second human tag shows a name and no stamina.
    session.cfg.slots.push({ team: 1, athlete: 3, lock: false, name: 'Blue' })
    state.slots.push({ ...state.slots[0], athlete: 3 })
    state.athletes[3].slot = 1
    Object.assign(state, { phase: 2, score: [9, 8], winner: -1 })
    resetHud('online')
    app.emit()
  })
  await page.waitForSelector('.tg.is-human .tg-name', { timeout: 3000 })
  await shot(
    'remote-player',
    'Remote player tag',
    'Online · simulated remote player with a name above the away athlete.',
  )
  await page.evaluate(() => {
    const { session, state, setup } = fixture
    session.cfg.slots.pop()
    state.slots.pop()
    state.athletes[3].slot = -1
    app.live.setup = setup
    app.updateSettings({ trash: 'off' })
  })
  await page.evaluate(finish, { mode: 'quick' })
  await page.evaluate(() => fixture.results())
  await page.waitForSelector('.rs-front.no-bill')
  await shot(
    'no-bill',
    'Awards without commentary',
    'Pick-up · 21–18 result fixture with Trash talk switched off.',
    825,
  )
}

export async function live({ open, capture }) {
  const page = await open()
  const shot = async (id, title, note, delay = 420) => {
    await page.evaluate(settle)
    await page.waitForTimeout(delay)
    await capture(page, 'live-' + id, title, note)
  }
  try {
    await page.waitForSelector('.boot', { state: 'detached' })
    await page.evaluate(prepare)
    await page.waitForSelector('.walk')
    await shot('loading', 'Court loading', 'Pick-up · The Underline, progress held at 58%.')
    await page.evaluate(begin)
    await page.evaluate(() => fixture.step(95))
    await shot(
      'intro',
      'Court introduction',
      'Pick-up · venue, house rule, teams and skip prompt. Seed 77.',
    )
    await page.evaluate(() => fixture.step(208))
    await shot('tip', 'Tip-off', 'Pick-up · toss and first possession. Seed 77.')
    await page.evaluate(() => fixture.step(67))
    await shot(
      'play',
      'Live play',
      'Pick-up · scoreboard, clock, teaching prompts and player tags. Seed 77.',
    )
    await pauseScreens(page, shot)
    await callouts(page, shot)
    await gym(page, shot)
    await results(page, shot)
    await network(page, shot)
    await rosterVariants(page, shot)
  } finally {
    await page.close()
  }
}
