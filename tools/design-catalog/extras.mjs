// The short-lived music and accessibility states share the export's title.
// The only persistent writes are in a fresh Playwright profile.
import { control, frames, route } from '../../frontend/tests/support/menus.mjs'
import { drawStage, prepareMenus } from './local.mjs'

async function title(page, shot) {
  await page.evaluate(() => {
    const { app } = window
    // Keep the audio service, actual menu frame clock and FPS counter active.
    window.drawMenu = app.stage.update.bind(app.stage)
    app.stage.update = () => {}
    app.updateSettings({ reduceFlashing: true })
    window.drawMenu(0.45, (app.time += 0.45))
  })
  await page.waitForSelector('.boot', { state: 'detached' })
  await page.keyboard.press('Enter')
  await page.waitForSelector('.calm .title.is-lit')
  await shot(
    'calm',
    'Calm title lights',
    'Calm lights enabled → activate the title. The orange and blue lamps rise in sequence.',
    { phase: 380 },
  )
  await page.waitForSelector('.menu-list')
  await page.evaluate(() => {
    const { app } = window
    app.updateSettings({ reduceFlashing: false })
    window.drawMenu(0.45, (app.time += 0.45))
  })
  await page.waitForSelector('.song.is-new')
  await shot(
    'song',
    'Now playing',
    'Main menu → the track and artist appear before the record peels away.',
    { phase: 1250 },
  )
}

async function picture(page, shot) {
  await control(page, 'settings').click()
  await page.getByRole('tab', { name: 'Picture', exact: true }).click()
  await frames(page)
  await page.evaluate(() => window.drawMenu(0.45, (window.app.time += 0.45)))
  await control(page, 'rate').click()
  await page.waitForFunction(() =>
    document.querySelector('.app-rate:not([hidden])')?.textContent.includes('fps'),
  )
  await shot(
    'rate',
    'Frame rate counter',
    'Settings → Picture → Show frame rate. The WebGL background is held still, so the counter is illustrative.',
  )
  await control(page, 'rate').click()
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem
    try {
      Storage.prototype.setItem = () => {
        throw new DOMException('Storage unavailable', 'QuotaExceededError')
      }
      window.app.flush()
    } finally {
      Storage.prototype.setItem = setItem
    }
  })
  await page.waitForSelector('.app-note.on')
  await shot(
    'storage',
    'Saving unavailable',
    'Simulated local storage failure → visit-only profile warning after both save attempts fail.',
  )
  await page.waitForSelector('.app-note.on', { state: 'detached' })
}

async function loading(page, shot) {
  await page.evaluate(() => window.app.audio.prepare('pier'))
  await page.waitForFunction(() => window.app.audio.songs.next)
  await page.evaluate(() => {
    const { app } = window
    const ids = app.roster.slice(0, 6).map((athlete) => athlete.id)
    app.ui.ctx.flow.up = { hot: ids.slice(0, 3), cold: ids.slice(3) }
    app.ui.loading(0.45, app.courts.find((c) => c.id === 'pier').name)
  })
  await page.waitForSelector('.walk .song.is-next')
  await shot(
    'next',
    'Up next',
    'Loading fixture → Saltwater Pier with the queued track, house notices and team portraits.',
    { phase: 300 },
  )
  await page.evaluate(() => window.app.ui.loading(1, ''))
  await page.waitForSelector('.walk', { state: 'detached' })
  await page.evaluate(() => {
    const { app } = window
    app.ui.ctx.flow.up = {
      hot: app.roster.slice(0, 3).map((athlete) => athlete.id),
      cold: null,
      plain: true,
    }
    app.ui.loading(0.72, app.courts.find((c) => c.id === 'pier').name)
  })
  await page.waitForSelector('.walk .walk-tip.wide')
  await shot(
    'solo',
    'Practice loading',
    'Open Gym loading fixture → only the home crew, with wider advice and no house rule.',
  )
  await page.evaluate(() => window.app.ui.loading(1, ''))
}

async function controls(page, shot) {
  await page.evaluate(prepareMenus)
  await page.evaluate(() => {
    window.app.stage.update = window.drawMenu
  })
  await route(page, 'menu')
  await control(page, 'gym').click()
  await control(page, 'moves').click()
  await page.locator('.moves-rail button').filter({ hasText: 'Shooting' }).click()
  await control(page, 'fake').hover()
  await page.waitForSelector('.moves-or')
  await page.evaluate(drawStage)
  await shot(
    'alternative',
    'Alternate move command',
    'Open Gym → The moves → Shooting → Pump fake. Compare the primary input with the alternate key.',
  )
  await route(page, 'menu')
  await control(page, 'pickup').tap()
  await control(page, 'more').tap()
  await page.waitForSelector('.touch .sides-note.glass')
  await page.evaluate(drawStage)
  await shot(
    'touch',
    'Touch input',
    'Tap Pick-up → Second player. Simulated touch input hides the key hints and prompts for a controller or keyboard.',
  )
}

export async function extras({ open, capture }) {
  const page = await open({ hasTouch: true })
  const shot = (key, title, description, options) =>
    capture(page, 'extra-' + key, title, description, options)
  try {
    await title(page, shot)
    await picture(page, shot)
    await loading(page, shot)
    await controls(page, shot)
  } finally {
    await page.close()
  }
}
