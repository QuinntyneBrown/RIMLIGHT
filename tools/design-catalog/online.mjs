// Traces to L2-043–049 and L2-063–064. Only the legacy browser client draws the UI.
import { prepareMenus, drawStage } from './local.mjs'
import { control, route, frames } from '../../frontend/tests/support/menus.mjs'
import { openRoom, roomSymbols } from '../../frontend/tests/support/room.mjs'

// Use the original page host with three in-memory peers, as in lobby-screen.test.mjs.
// No published room, real clipboard write, or live server is involved.
export async function roomFixture() {
  const { pair } = await import('../../frontend/tests/support/modules.mjs')
  const [reference] = await pair(roomSymbols)
  const { room, connect, advance } = openRoom(reference)
  const host = connect('Alex'),
    guest = connect('Kai'),
    watcher = connect('Pat')
  const snapshot = () => structuredClone(room.lobby)
  const crew = snapshot()
  watcher.action('stand', { player: 0 })
  host.action('chat', { text: 'Ready to go?' })
  guest.action('chat', { text: 'Yes!' })
  advance(300)
  const lobby = snapshot()
  host.action('public', { on: false })
  host.action('court', { id: 'pier' })
  host.action('cpu', { seat: 1, on: true })
  host.action('rules', { rules: { ...lobby.rules, houseRule: true } })
  advance(300)
  const privateRoom = snapshot()
  guest.action('athlete', { seat: 3, id: 'cannonball' })
  guest.action('ready', { ready: true })
  advance(300)
  const ready = snapshot()
  host.action('start')
  advance(100)
  const counting = snapshot()
  advance(5500)
  const playing = snapshot()
  guest.drop()
  advance(150)
  return {
    host: host.id,
    guest: guest.id,
    watcher: watcher.id,
    crew,
    lobby,
    privateRoom,
    ready,
    counting,
    playing,
    missing: snapshot(),
  }
}

// Cover the five different lines the directory can put beneath a host name.
const listings = [
  ['CD34', 'underline', 'Alex', 'lobby', 6],
  ['FG79', 'pier', 'Kai', 'starting', 2],
  ['MJ43', 'lantern', 'Pat', 'match', 4],
  ['TR39', 'crown', 'Jules', 'results', 3],
  ['PX97', 'random', 'Sam', 'lobby', 1],
].map(([code, court, host, phase, players]) => ({ code, court, host, phase, players, max: 6 }))

async function select(page, id) {
  await control(page, id).click({ timeout: 45000 })
  await frames(page, 2)
}

export async function online({ open, capture }) {
  const fixture = await roomFixture()
  const page = await open()
  const shot = async (id, title, path, selector) => {
    await page.locator(selector).first().waitFor({ state: 'visible', timeout: 45000 })
    await page.evaluate(drawStage)
    await capture(page, 'online-' + id, title, path + ' · Simulated room service and peers.')
  }
  try {
    await page.evaluate(prepareMenus)
    await directory(page, shot)
    await lobby(page, shot, fixture)
  } finally {
    await page.close()
  }
}

async function directory(page, shot) {
  await page.evaluate(() => {
    const { net } = window.app
    // Hold the first discovery attempt until the looking state has been recorded.
    net.probe = () =>
      new Promise((resolve) => {
        window.finishLookup = () => {
          net.probe = async () => net.backend
          resolve('none')
        }
      })
    net.listRooms = async () => []
    net.send = () => {}
    net.quick =
      net.create =
      net.join =
        () =>
          new Promise(() => {
            Object.assign(net, { status: 'connecting', error: null })
            net.emit()
          })
  })
  await route(page, 'menu')
  await route(page, 'online')
  await shot(
    'looking',
    'Looking for a line',
    'Main menu → Online, before discovery completes',
    '.online-line',
  )
  await page.evaluate(() => window.finishLookup())
  await shot(
    'offline',
    'No line',
    'Discovery returns no carrier twice, with local play available',
    '.noline',
  )
  await page.evaluate(() => {
    const { net, ui } = window.app
    net.backend = 'page'
    ui.ctx.nav.replace({ name: 'online' })
  })
  await shot(
    'empty',
    'Empty directory',
    'Online → connected page with no public rooms',
    '.online-quiet .m-copy',
  )
  await page.evaluate((rooms) => {
    const { net, ui } = window.app
    net.listRooms = async () => rooms
    ui.ctx.nav.replace({ name: 'online' })
  }, listings)
  await shot(
    'directory',
    'Open courts',
    'Online → full, starting, active, between games and waiting rooms',
    '.room',
  )
  await control(page, 'r:FG79').hover()
  await shot(
    'preview',
    'Room preview',
    'Focus a row with a specific court and available seats',
    '.room[data-on]',
  )

  const input = page.locator('.typing input')
  await select(page, 'quick')
  await input.fill('Alex')
  await shot('name', 'First online name', 'Quick game → choose a name before joining', '.typing-name')
  await input.press('Escape')
  await select(page, 'name')
  await input.fill('Alex')
  await shot('rename', 'Change online name', 'Online → You are → edit the saved name', '.typing-name')
  await input.press('Enter')
  await select(page, 'open')
  await shot('privacy', 'Room visibility', 'Open a room → Friends only or Anybody', '[data-f="friends"]')
  await page.keyboard.press('Escape')
  await select(page, 'code')
  await input.fill('CD')
  await input.press('Enter')
  await shot(
    'invalid-code',
    'Incomplete code',
    'Enter a code → submit two characters to shake the cells',
    '.typing-cells.shake',
  )
  await input.fill('CD34')
  await shot('code', 'Room code', 'Enter a code → complete all four cells', '.typing-code')
  await input.press('Enter')
  await shot(
    'calling',
    'Calling a room',
    'Walk in → pending connection with Hang up available',
    '.online-say',
  )
  for (const [id, title, error] of [
    ['expired', 'Expired room', 'This room has expired.'],
    [
      'reload',
      'Client version mismatch',
      'This page is from an older version of the game. Reload it and try again.',
    ],
  ]) {
    await page.evaluate((error) => {
      const { net } = window.app
      Object.assign(net, { status: 'error', error })
      net.emit()
    }, error)
    await shot(id, title, 'Online → connection failure · ' + error, '.online-say.bad')
  }
}

async function lobby(page, shot, fixture) {
  const { host, guest, watcher, lobby, ready, counting, playing, missing, privateRoom, crew } = fixture
  const show = async (you, state, status = 'online', error = null) => {
    await page.evaluate(
      (values) => {
        const { net } = window.app
        Object.assign(net, values)
        net.emit()
      },
      { you, lobby: state, status, error },
    )
    await frames(page)
  }
  const back = async () => {
    await page.keyboard.press('Escape')
    await frames(page)
  }
  const hint = (label) => page.locator('.m-hint').filter({ hasText: label }).click()
  await show(host, crew)
  await route(page, 'lobby')
  await shot('crew', 'Mix the crews', 'Host lobby → three seated people enable team mixing', '.lobby')
  await show(host, lobby)
  await shot(
    'host',
    'Public lobby',
    'Host → random court, spectator, team plates and chat',
    '.lobby-watch',
  )
  await select(page, 'go')
  await shot('override', 'Unready guest warning', 'Host → Tip off before Kai is ready', '.lobby-go')
  // Remount to clear the transient warning before entering independent dialogs.
  await page.evaluate(() => window.app.ui.ctx.nav.replace({ name: 'lobby' }))
  await select(page, 'court')
  await shot(
    'courts',
    'Host court picker',
    'Host → Anywhere → choose a court for everyone',
    '.courts.over',
  )
  await back()
  await show(host, privateRoom)
  await shot(
    'private',
    'Private lobby',
    'Host → Friends only, Saltwater Pier, CPU teammate and house rule',
    '.lobby-house',
  )
  await select(page, 'rules')
  await shot('rules', 'Room rules', 'Host → Rules drawer over the selected court', '.drawer')
  await back()
  await select(page, 's:0')
  await shot('pick', 'Pick yours', 'Host → own plate → athlete picker with taken players', '.draft.over')
  await back()
  await control(page, 's:1').hover()
  await hint('Pick for them')
  await shot('pick-cpu', 'Pick for them', 'Host → CPU plate → Pick for them', '.draft.over')
  await back()
  await control(page, 's:3').hover()
  await hint('Show them the gate')
  await shot('kick', 'Remove a player', 'Host → guest plate → Show them the gate', '.ask-box')
  await select(page, 'no')
  await select(page, 'say')
  await shot('chat', 'Quick chat', 'Lobby → Say something → ten presets and custom entry', '.say-band')
  await select(page, 'type')
  await page.locator('.typing input').fill('One more on the pier?')
  await shot('message', 'Custom chat', 'Your own words → message with character counter', '.typing-line')
  await page.locator('.typing input').press('Escape')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  await select(page, 'code')
  await shot(
    'invite',
    'Manual invitation',
    'Room code → Send them this, clipboard unavailable',
    '.lobby-link',
  )
  await select(page, 'ok')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } })
  })
  await select(page, 'code')
  await shot(
    'copied',
    'Invitation copied',
    'Room code → successful copy to a simulated clipboard',
    '.lobby-invite.did',
  )
  await show(guest, lobby)
  await page.evaluate(() => window.app.ui.ctx.nav.replace({ name: 'lobby' }))
  await control(page, 's:0').hover()
  await shot('guest', 'Guest lobby', 'Guest → focus an occupied host plate', '.lobby .plate[data-on]')
  await select(page, 's:3')
  await shot(
    'pick-guest',
    'Guest athlete picker',
    'Guest → own plate → blue team selection',
    '.draft.over',
  )
  await back()
  await show(guest, ready)
  await shot('ready', 'Guest ready', 'Guest → Ready → wait for the host', '.lobby .me.ready')
  await show(watcher, lobby)
  await shot(
    'spectator',
    'Spectator lobby',
    'Just watch → spectators can sit down again',
    '.lobby-watch',
  )
  await show(watcher, counting)
  await shot(
    'countdown',
    'Tip-off countdown',
    'Host starts after guest confirms readiness',
    '.lobby-count',
  )
  await show(watcher, playing)
  await shot('playing', 'Game in progress', 'Watch a room while the match is running', '.lobby-note')
  await show(host, missing, 'connecting')
  await shot(
    'reconnecting',
    'Lost the line',
    'Lobby with an away seat and reconnection status',
    '.lobby-note .bad',
  )
  await show(host, null, 'error', 'Lost the line. The server stopped answering.')
  await shot('disconnected', 'Off the court', 'Lost room → Try again or Leave', '.ask-box')
  await select(page, 'again')
  await shot('retry', 'Retrying a room', 'Off the court → Try again while disconnected', '.ask-box')
}
