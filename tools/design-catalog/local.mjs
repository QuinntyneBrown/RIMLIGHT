// Traces to L2-004–018, L2-036–042. The app and menu components are the
// original export, running in an isolated ?inspect browser context.
import { control, frames, route } from '../../frontend/tests/support/menus.mjs'
import { press } from '../../frontend/tests/support/browser.mjs'

// Tick input and menus normally but draw WebGL only on demand. Otherwise a
// software GPU spends most of the run drawing the same background over and
// over, and the CPU can finish its draft before the first model is ready.
export function prepareMenus() {
  const { app } = window
  app.frame = () => {
    app.input.update(1 / 60)
    app.ui.update(1 / 60, null)
    requestAnimationFrame(app.frame)
  }
  app.audio.playMusic = () => {}
  app.audio.unlock = () => {}
  app.net.probe = async () => 'none'
}

export async function drawStage() {
  const { app } = window
  const { stage } = app
  const nextFrame = () => new Promise(requestAnimationFrame)
  await nextFrame()
  await nextFrame()
  if (stage.scene === 'none') return
  // Menus and dialogs that share a backdrop use one preserved WebGL frame.
  const view = JSON.stringify([stage.scene, stage.p])
  if (window.designStageView === view) return
  const deadline = performance.now() + 60000
  const wait = async () => {
    if (performance.now() > deadline) throw Error('Menu stage did not settle')
    await nextFrame()
  }
  // Let the original model builder resolve visible athletes at full quality.
  // No need to warm adjacent models or build a match in this context.
  stage.near = []
  stage.later = []
  while (stage.making || stage.next()) {
    if (stage.making) await wait()
    else await stage.build(stage.next())
    if (performance.now() > deadline) throw Error('Model build timed out')
  }
  if (stage.scene === 'court') {
    while (!stage.backdrop.cache.has(stage.backdrop.want)) await wait()
  }
  // Advance camera easing, the model fade and the incoming court sweep.
  // Draw only the last frame. The exported camera, shaders and meshes render it.
  const { render } = app.gfx
  const { work } = stage
  try {
    stage.work = () => {}
    if (stage.scene !== 'title') {
      app.gfx.render = () => {}
      for (let i = 0; i < 16; i++) stage.update(0.05, (app.time += 0.05))
      app.gfx.render = render
    }
    const dt = stage.scene === 'title' ? 0.4 : 0.05
    stage.update(dt, (app.time += dt))
    window.designStageView = view
  } finally {
    app.gfx.render = render
    stage.work = work
  }
}

async function pickup({ page, pick, key, shot, menu }) {
  await pick('pickup')
  await shot('draft', 'Pick-up draft', 'Pick-up opens the roster wall for a single keyboard.')
  await pick('more')
  await shot('sides', 'Pick your team', 'Second player opens the side selector.')
  await key('.')
  await shot('bench', 'Second keyboard', 'Press period to join the bench with the arrow keys.')
  await key('ArrowRight')
  await key('Enter')
  await shot('waiting', 'Waiting for P2', 'Put the second keyboard on the right, then ready the first.')
  await key('.')
  await page.waitForSelector('.draft [data-on~="P2"]')
  await shot('two-players', 'Two-player draft', 'Ready both sides to reveal the player cursors.')

  await menu()
  await page.evaluate(() => {
    const { flow, nav } = app.ui.ctx
    flow.humans = [{ team: 0, device: 'kbm', name: app.profile.name }]
    flow.last = ['cannonball', 'thorn'].map(
      (id) => app.crews.find((crew) => crew.members.includes(id)).members,
    )
    flow.draft = null
    nav.go({ name: 'draft' })
  })
  await page.locator('.draft-roles button').nth(1).click()
  await shot(
    'filter',
    'Draft position filter',
    'Select Guards. A saved lineup fixture enables Same six.',
  )
  await page.locator('.draft-roles button').first().click()
  // Hold the game's 1.5 s pick reveal and first CPU lock long enough to
  // photograph the quote, then the ghost cursor, even on software WebGL.
  await page.evaluate(() => {
    const schedule = window.setTimeout
    window.pickTimers = []
    window.setTimeout = (fn, ms, ...args) => {
      if (ms !== 1500 && !(ms >= 1980 && ms <= 2300)) return schedule(fn, ms, ...args)
      return -window.pickTimers.push({ ms, run: () => fn(...args) })
    }
    window.restoreTimers = () => {
      window.setTimeout = schedule
    }
  })
  await pick('a:cannonball')
  await page.waitForSelector('.tagline')
  await shot('reveal', 'Draft pick reveal', 'Choose Cannonball. The pick timer is held on the quote.')
  await page.evaluate(() => {
    window.restoreTimers()
    for (const timer of window.pickTimers) if (timer.ms === 1500) timer.run()
  })
  await page.waitForSelector('.wall-cell.ghost')
  await shot(
    'ghost',
    'Computer preview',
    'Hold the computer’s first pick timer to see the ghost cursor.',
  )
  await page.evaluate(() => {
    for (const timer of window.pickTimers) if (timer.ms > 1500) timer.run()
  })
  await page.waitForFunction(() => app.ui.ctx.flow.draft.picks.length === 3)
  await shot(
    'partial',
    'Draft in progress',
    'Pick Cannonball and wait for the computer to make two picks.',
  )
  await pick('same')
  await page.waitForSelector('.set')
  await page.waitForSelector('.beef-about')
  await shot(
    'compare',
    'Team comparison',
    'Same six restores two rival crews from the saved lineup fixture.',
  )
  await pick('go')
  const courts = await page
    .locator('.slice')
    .evaluateAll((nodes) => nodes.map((n) => [n.dataset.f, n.ariaLabel]))
  for (const [id, label] of courts) {
    await control(page, id).hover()
    await page.waitForSelector(`.slice.open[data-f="${id}"]`)
    await shot('court-' + id.slice(2), 'Court · ' + label, 'Pick a court, then highlight ' + label + '.')
  }
  await control(page, 'c:underline').hover()
  await key('f')
  await shot('rules', 'Street rules', 'Open Rules on The Underline with the adaptive CPU enabled.')
  for (const id of ['target', 'clock', 'clock', 'two', 'keep', 'lights', 'house', 'cpu']) await pick(id)
  await shot(
    'rule-edits',
    'Custom rules',
    'Change target, clock, possession, win condition, effects, house rule and CPU.',
  )
}

async function gym({ page, pick, key, shot, menu }) {
  await menu()
  await pick('gym')
  await shot('gym', 'Open gym', 'Open gym before completing The lesson.')
  await pick('court')
  await shot('practice', 'Shoot around', 'Open Shoot around for the player and venue drawer.')
  await pick('who')
  await shot('who', 'Who are you', 'Choose Who to open the practice roster picker.')
  await pick('a:turnstile')
  await key('Escape')
  await pick('moves')
  const tabs = page.locator('.moves-rail button')
  const titles = await tabs.allTextContents()
  for (const [index, title] of titles.entries()) {
    await tabs.nth(index).click()
    await shot('guide-' + (index + 1), 'Moves · ' + title, 'Open gym → The moves → ' + title + '.')
  }
  await menu()
  await page.evaluate(() => {
    app.updateProfile({ tutorialDone: true })
    app.ui.ctx.flow.graduated = true
  })
  await pick('gym')
  await shot(
    'graduated',
    'You will do',
    'Lesson completion fixture reveals A real one and the Passed badge.',
  )
  await page.evaluate(() => {
    app.ui.ctx.flow.graduated = false
  })
}

async function locker(api) {
  const { page, pick, key, shot, menu } = api
  await menu()
  await pick('locker')
  await shot('people', 'Locker · People', 'Open Locker to see the built-in roster and player ratings.')
  await pick('a:turnstile')
  for (const [id, label] of [
    ['knees', 'Knees up'],
    ['face', 'In their face'],
    ['feet', 'The kicks'],
    ['full', 'Head to toe'],
  ]) {
    if (id !== 'knees') await key('f')
    await shot(
      'card-' + id,
      'Player card · ' + label,
      'Open Turnstile in People and cycle the camera to ' + label + '.',
    )
  }
  await pick('crew')
  await shot(
    'crews',
    'Locker · Crews',
    'The other two opens Third Rail, its home court and crew podium.',
  )
  await key('e')
  await shot('numbers-empty', 'Locker · No games', 'Open Numbers on a fresh profile.')
  await page.evaluate(() => {
    app.updateProfile({
      records: { games: 13, wins: 10, points: 197, dunks: 67, ankles: 24, lightsOut: 15, bestRun: 8 },
    })
  })
  await key('q')
  await key('e')
  await page.waitForFunction(() => document.querySelector('.numbers-list li b')?.textContent === '13')
  await shot('numbers', 'Locker · Numbers', 'Numbers with a fixture of thirteen games and ten wins.')
  await key('e')
  await creator(api)
  const id = await page.evaluate(() => app.profile.customs[0].id)
  await pick('a:' + id)
  await shot(
    'custom',
    'Custom player card',
    'Select the saved player in Yours to reveal Change, Make a twin and Let go.',
  )
  await pick('drop')
  await shot('remove', 'Let go', 'Choose Let go on the custom player card. No deletion is confirmed.')
  await pick('no')
  await pick('edit')
  await shot('edit', 'Change a player', 'Change opens a saved player with the Keep it action.')
  await key('d')
  await key('Escape')
  await shot('discard-edit', 'Discard changes', 'Change height, then leave the editor without saving.')
  await pick('yes')
}

async function creator({ page, pick, key, shot }) {
  // Use the legacy generator with a fixed seed so the Hands slot contains
  // tape and the nested lettering editor can always be opened.
  await page.evaluate(async () => {
    const random = Math.random
    try {
      Math.random = () => 1 / 2 ** 32
      document.querySelector('[data-f="make"]').click()
      await Promise.resolve()
    } finally {
      Math.random = random
    }
  })
  await page.waitForSelector('.creator')
  const prompts = {
    top: ['number', 'text'],
    extras: ['tape'],
    name: ['nick', 'name', 'from', 'quote', 'bio'],
  }
  const tabs = page.locator('.creator-rail button')
  for (const [index, label] of (await tabs.allTextContents()).entries()) {
    await tabs.nth(index).click()
    const section = await page.locator('.creator').getAttribute('data-sec')
    await shot(
      'creator-' + section,
      'Creator · ' + label,
      'Locker → Somebody new → ' + label + '. Seeded player.',
    )
    const rows = page.locator('.creator-rows').first()
    const overflow = await rows.evaluate((el) => el.scrollHeight - el.clientHeight)
    if (overflow > 1) {
      const height = await rows.evaluate((el) => el.clientHeight)
      const pages = Math.ceil(overflow / (height * 0.88))
      for (let n = 1; n <= pages; n++) {
        await rows.evaluate(
          (el, y) => el.scrollTo({ top: y, behavior: 'instant' }),
          Math.round((n * overflow) / pages),
        )
        await shot(
          'creator-' + section + '-' + (n + 1),
          'Creator · ' + label + ' (' + (n + 1) + ')',
          'Scroll down in ' + label + ' to see the remaining controls.',
        )
      }
      await rows.evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }))
    }
    if (section === 'moves') {
      await pick('perk')
      await shot('knack', 'Knack picker', 'Select Knack in Moves to compare perks.')
      await key('Escape')
    }
    if (section === 'extras') {
      await pick('x:hands')
      await shot('accessory', 'Accessory editor', 'Open the seeded player’s tape under Extras → Hands.')
    }
    for (const field of prompts[section] ?? []) {
      await pick(field)
      const title = await page.locator('.typing input').getAttribute('aria-label')
      await shot(
        'entry-' + field,
        'Entry · ' + title,
        'Creator → ' + label + ' → ' + title + ' on the seeded player.',
      )
      if (field === 'nick') {
        await page.locator('.typing input').fill('')
        await page.keyboard.press('Enter')
        await shot(
          'entry-invalid',
          'Empty nickname',
          'Clear the nickname and submit to trigger the disabled action and shake.',
        )
      }
      await page.keyboard.press('Escape')
      await page.waitForSelector('.typing', { state: 'detached' })
    }
    if (section === 'extras') await pick('done')
  }
  await pick('crew')
  await key('Escape')
  await shot(
    'discard-new',
    'Discard a new player',
    'Change the player’s crew, then back out of the editor before saving.',
  )
  await pick('no')
  await key('r')
  await pick('save')
  await page.waitForSelector('.locker')
}

async function afterhours({ page, pick, key, shot, menu }) {
  await menu()
  await pick('afterhours')
  await shot(
    'squad',
    'Afterhours · Select three',
    'Afterhours with no saved run and one created player.',
  )
  await pick('a:cannonball')
  await shot(
    'squad-one',
    'One per crew',
    'Choose Cannonball to dim the other Lifeguards and mark the first slot.',
  )
  await pick('a:turnstile')
  await pick('a:antenna')
  await shot('squad-ready', 'Hit the street', 'Add Turnstile and Antenna to enable the starting action.')
  await pick('go')
  await shot(
    'city',
    'Afterhours · City',
    'Hit the street to see the ten dark blocks with three open challenges.',
  )
  await key('r')
  await shot(
    'reset',
    'Everything off?',
    'Choose Start over on the city map. Cancel to preserve the run.',
  )
  await pick('no')
  await control(page, 'b:crown').hover()
  await shot('locked', 'No power', 'Highlight The Crown before the other nine blocks are lit.')
  await pick('b:deepend')
  await shot('challenge', 'Block challenge', 'Walk over to The Deep End to compare the lineups.')

  // Stage checkpoints through the inspection API. No live match or save
  // outside this disposable browser context is necessary.
  async function checkpoint(count, focus) {
    await page.evaluate(
      ({ count, focus }) => {
        const { flow, nav } = app.ui.ctx
        const beaten = [
          'deepend',
          'underline',
          'nineclouds',
          'pier',
          'morro',
          'mirage',
          'icebox',
          'lantern',
          'glasshouse',
          'crown',
        ].slice(0, count)
        app.updateProfile({ circuit: { ...app.profile.circuit, beaten, finished: count === 10 } })
        flow.circuitCourt = focus
        nav.reset({ name: 'title' }, { name: 'menu' }, { name: 'circuit' })
      },
      { count, focus },
    )
  }
  await checkpoint(1, 'deepend')
  await shot('lit', 'Power on', 'One-win fixture. The Deep End is lit with Recruit available.')
  await key('f')
  await shot(
    'recruit',
    'Recruit',
    'Open Recruit after the staged first win to compare the remaining residents.',
  )
  await control(page, 'nobody').hover()
  await shot('nobody', 'Walk alone', 'Highlight Nobody on the staged recruitment offer.')
  await pick('lanes')
  await pick('b:deepend')
  await shot('reserve', 'On the bench', 'Recruit Lanes and replay the staged winning block.')
  await pick('s:lanes')
  await shot('swap', 'Who sits down?', 'Select the reserve to choose a starter to replace.')
  await pick('s:turnstile')
  await checkpoint(9, 'crown')
  await shot('crown', 'The Crown unlocked', 'Nine-win fixture with the final block open.')
  await checkpoint(10, 'crown')
  await route(page, 'ending')
  for (const [id, title] of [
    ['key', 'The key'],
    ['night', 'At ten o’clock'],
    ['totals', 'The lights stay on'],
  ]) {
    await shot(
      'ending-' + id,
      'Ending · ' + title,
      'Ten-win fixture. Advance the final sequence to ' + title + '.',
    )
    await key('Enter')
  }
  await shot('complete', 'City lit', 'Return from the ending to a fully lit city. Ten-win fixture.')
}

export async function local({ open, capture }) {
  const page = await open()
  try {
    await page.evaluate(prepareMenus)
    await frames(page)
    const menu = () => page.evaluate(() => app.ui.ctx.nav.to('menu'))
    const pick = async (id) => {
      await control(page, id).evaluate((button) => button.click())
      await frames(page, 2)
    }
    const key = (value) => press(page, value)
    const shot = async (id, title, description) => {
      await page.evaluate(drawStage)
      await capture(page, 'local-' + id, title, description)
    }
    const api = { page, pick, key, shot, menu }
    await menu()
    await pickup(api)
    await gym(api)
    await locker(api)
    await afterhours(api)
  } finally {
    await page.close()
  }
}
