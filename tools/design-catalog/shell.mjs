import { select, frames, control } from '../../frontend/tests/support/menus.mjs'
import { press } from '../../frontend/tests/support/browser.mjs'

export async function shell({ open, capture }) {
  const page = await open({
    before: (p) =>
      p.addInitScript(() => {
        window.pads = []
        Object.defineProperty(navigator, 'getGamepads', { value: () => window.pads })
      }),
  })
  const shot = (slug, title, path, options) => capture(page, slug, title, path, options)
  const tab = async (name) => {
    await page.getByRole('tab', { name, exact: true }).click()
    await frames(page)
  }
  const click = (id) => select(page, id)
  const render = async () => page.evaluate(() => window.stageFrame(0.45, (app.time += 0.45)))
  try {
    await page.evaluate(() => {
      window.stageFrame = app.stage.update.bind(app.stage)
      app.stage.update = () => {}
    })
    await render()
    await page.waitForFunction(() => !document.querySelector('.boot'))
    await shot('title', 'Title', 'Launch the export and wait for Hit the breaker.')
    await page.keyboard.press('Enter')
    await page.locator('.title.is-lit').waitFor()
    await shot('breaker', 'Hit the breaker', 'Activate the title. Sample the illumination at 650 ms.', {
      phase: 650,
    })
    await page.locator('.menu-list').waitFor()
    await render()
    await shot('menu', 'Main menu', 'Enter at the title. Pick-up starts selected.')
    await shot('wipe', 'Forward wipe', 'Enter an activity. Inspect the forward transition at 145 ms.', {
      phase: 145,
    })
    for (const id of ['afterhours', 'online', 'gym', 'locker', 'settings']) {
      await control(page, id).hover()
      await frames(page)
      await shot(
        'menu-' + id,
        'Menu · ' +
          (await control(page, id)
            .locator('b')
            .first()
            .textContent({ timeout: 300 })
            .catch(() => id)),
        'Main menu → focus ' + id + '.',
      )
    }
    await click('settings')
    await render()
    await shot('settings-sound', 'Sound', 'Settings → Sound. Volume sliders and music selection.')
    await tab('Picture')
    await shot('settings-picture', 'Picture', 'Settings → Picture.')
    await click('calm')
    await click('alt')
    await render()
    await shot(
      'settings-access',
      'Calm lights and alternate colors',
      'Picture → Calm lights and Yellow and blue enabled.',
    )
    await click('alt')
    await click('calm')
    await render()
    await tab('Game')
    await shot('settings-game', 'Game', 'Settings → Game.')
    await click('name')
    await shot('settings-name', 'Player name', 'Game → Your name. On-screen keyboard.')
    await press(page, 'Escape')
    await click('reset')
    await shot(
      'settings-reset',
      'Reset settings',
      'Game → Reset everything. Cancel to retain the test profile.',
    )
    await click('no')
    await tab('Controls')
    await shot('settings-controls', 'Key bindings', 'Controls → Keys and mouse.')
    await control(page, 'b:up:0').hover()
    await press(page, 'f')
    await shot('binding-warning', 'Required binding', 'Controls → remove the only Up binding.')
    await click('b:shoot:2')
    await shot(
      'binding-capture',
      'Listen for a key',
      'Controls → select the third Shoot slot. Countdown at 400 ms.',
      { phase: 400 },
    )
    await press(page, 'y')
    await shot('binding-result', 'Assigned key', 'Press Y in the selected slot.')
    await click('kind')
    await shot('settings-pad', 'Controller bindings', 'Controls → Whose → Pad.')
    await click('check')
    await shot('settings-disconnected', 'No controller', 'Pad → Try it with no controller.')
    await page.evaluate(() => {
      window.pads.push({
        id: 'Xbox Wireless Controller',
        index: 0,
        mapping: 'standard',
        connected: true,
        buttons: Array(17).fill(0),
        axes: [0, 0, 0, 0],
      })
    })
    await page.locator('.padcheck svg').first().waitFor({ timeout: 4000 })
    await shot('settings-controller', 'Controller test', 'Pad → Try it. Simulated Xbox controller.')
    await page.evaluate(() => {
      pads[0].buttons[2] = 1
      pads[0].axes[0] = 0.87
    })
    await frames(page)
    await shot(
      'settings-stick',
      'Controller input',
      'Move a stick and press X on the simulated controller.',
    )
    await page.evaluate(() => {
      window.pads.length = 0
    })
    await click('done')
    await click('kind')
    await shot('settings-keyboard', 'Second keyboard', 'Controls → Whose → Second keyboard.')
    await tab('Credits')
    await shot('credits', 'Credits', 'Settings → Credits. Track list and attribution links.')
    await page.locator('[data-f="by-code"]').scrollIntoViewIfNeeded()
    await frames(page)
    await shot('credits-end', 'Credits · licenses', 'Scroll to the end for licenses and engine credits.')
    await press(page, 'Escape')
    await page.locator('.menu-list').waitFor()
    await shot('wipe-back', 'Back wipe', 'Leave Settings. Sample the return wipe at 145 ms.', {
      phase: 145,
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await frames(page)
    await shot('turn', 'Rotate phone', 'Portrait viewport at 390 × 844.')
  } finally {
    await page.close()
  }
}
