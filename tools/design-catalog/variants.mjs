import { readFile } from 'node:fs/promises'
import { pair } from '../../frontend/tests/support/modules.mjs'

// Each case is a visual fixture over a real 1280 x 900 legacy capture. The
// source DOM, raster layers, controller paths and styles stay in the export.
const cases = [
  ['circuit', 'local-city', 'Afterhours record', 'Song notice above the city panel.'],
  ['recruit', 'local-recruit', 'Recruitment record', 'Song notice during recruitment.'],
  ['sides', 'local-sides', 'Team selection record', 'Song notice above the team selection hints.'],
  [
    'fallback',
    'online-preview',
    'Court artwork fallback',
    'Saltwater Pier SVG when the court image cannot load.',
  ],
  [
    'stacked',
    'live-intro',
    'Stacked introductions',
    'The lineup puts longer player names above the nicknames.',
  ],
  [
    'voice',
    'live-charged',
    'Calm commentary',
    'Steady microphone waves and a speech balloon pointing to the right.',
  ],
  [
    'create',
    'local-people',
    'Create player focus',
    'Locker → People → focus the new player tile.',
    '.wall-new',
  ],
  [
    'rules',
    'local-court-pier',
    'Rules focus',
    'Pick-up → court selection → focus Rules.',
    '.courts-rules',
  ],
  ['bench', 'local-reserve', 'Reserve focus', 'Afterhours → select a reserve player.', '.bench-seat'],
  [
    'athlete',
    'local-practice',
    'Practice player focus',
    'Open Gym → Shoot around → focus Who.',
    '.gym-who',
  ],
  [
    'public',
    'online-crew',
    'Room privacy focus',
    'Simulated host highlights visibility. Controller symbols replace keyboard hints.',
    '.lobby-public',
  ],
  [
    'typing',
    'online-message',
    'Chat keyboard focus',
    'Simulated gamepad → chat → select a key. Show delete, space and send hints.',
    '[data-f="k:A"]',
  ],
]

const root = '.cache/design/'
const readJSON = async (path) => JSON.parse(await readFile(root + path + '.json', 'utf8'))

export async function mount({ source, textures, rasters }) {
  const root = document.documentElement
  root.className = source.root
  root.removeAttribute('style')
  for (const [name, value] of Object.entries({ ...textures, ...source.vars }))
    root.style.setProperty(name, value)
  document.body.className = source.body
  document.body.innerHTML = source.html
  const nodes = Array.from(document.body.querySelectorAll('*'))
  const images = {}
  await Promise.all(
    Object.entries(rasters).map(async ([id, data]) => {
      const image = new Image()
      image.src = data
      await image.decode().catch(() => {
        throw Error('Invalid stage: ' + id + ' (' + data.slice(0, 60) + ')')
      })
      images[id] = image
    }),
  )
  for (const [index, id] of source.drawings) nodes[index].getContext('2d').drawImage(images[id], 0, 0)
  await Promise.all(
    [...document.images]
      .filter((image) => image.getAttribute('src'))
      .map((image) =>
        image.decode().catch(() => {
          throw Error('Invalid image: ' + image.src.slice(0, 120))
        }),
      ),
  )
  await document.fonts.ready
  for (const [index, x, y] of source.scroll) nodes[index].scrollTo(x, y)
  for (const m of source.motion.filter((m) => m.frames)) {
    const animation = nodes[m.index].animate(m.frames, {
      ...m.timing,
      iterations: m.timing.iterations === -1 ? Infinity : m.timing.iterations,
    })
    animation.pause()
    animation.currentTime = m.time
  }
}

function change({ id, selector, song, pier, glyphs }) {
  const get = (selector) => {
    const node = document.querySelector(selector)
    if (!node) throw Error('No source for ' + selector)
    return node
  }
  if (selector) {
    const selected = get(selector)
    const layer = selected.closest('.drawer, .typing, .m-screen')
    for (const node of layer.querySelectorAll('[data-on]')) node.removeAttribute('data-on')
    selected.dataset.on = '0'
  }
  if (song) {
    get('.m-menus').insertAdjacentHTML('beforeend', song)
    get('.song').className = 'song is-new at-' + id
  }
  if (id === 'fallback') {
    // CourtBackdrop keeps the SVG when the image fails. Omit the failed
    // request so subsequent offline preview renders do not retry the asset.
    get('.online').insertAdjacentHTML('afterbegin', pier)
    const fallback = get('.online .court-pic')
    fallback.classList.add('court-back')
    fallback.querySelector('img').remove()
  }
  if (id === 'stacked') {
    const name = get('.in-who')
    for (const [i, text] of ['PLAYER ONE', 'PLAYER TWO'].entries()) {
      const panel = get('.in-c' + i)
      panel.classList.add('is-stacked')
      panel.style.setProperty('--fit', '.72')
      const label = i ? name.cloneNode() : name
      label.textContent = text
      if (i) {
        label.style.color = 'var(--cold)'
        panel.querySelector('.in-man').append(label)
      }
    }
  }
  if (id === 'voice') {
    get('.hud').classList.add('is-calm')
    get('.mb').classList.add('is-live')
    const bubble = get('.tt.to-left')
    bubble.classList.replace('to-left', 'to-right')
    Object.assign(bubble.style, {
      visibility: 'visible',
      opacity: '1',
      transform: 'translate3d(459px, 333px, 0)',
    })
  }
  if (id === 'typing' || id === 'public') {
    const hints = document.querySelectorAll('.m-hint .m-glyph')
    if (id === 'typing') {
      hints[0].innerHTML = glyphs.circle
      hints[1].innerHTML = get('.typing-ok .m-glyph').innerHTML = glyphs.Options
      for (const [key, label] of [
        ['square', 'Delete'],
        ['triangle', 'Space'],
      ]) {
        const button = hints[0].parentNode.cloneNode(true)
        button.querySelector('.m-glyph').innerHTML = glyphs[key]
        button.lastElementChild.textContent = label
        hints[1].parentNode.before(button)
      }
    } else {
      hints.forEach((hint, index) => {
        hint.innerHTML = glyphs[['circle', 'square', 'R1', 'cross'][index]]
      })
    }
  }
}

export async function variants({ open, capture }) {
  const [game] = await pair('glyphMarkup')
  const glyphs = Object.fromEntries(
    ['cross', 'circle', 'square', 'triangle', 'Options', 'R1'].map((label) => [
      label,
      game.glyphMarkup(label, { kind: 'pad' }),
    ]),
  )
  const page = await open({
    wait: '.splash',
    before: (p) => p.route('**/assets/index-*.js', (r) => r.abort()),
  })
  try {
    await page.route('**/__stage/*.webp', (request) => {
      const name = new URL(request.request().url()).pathname.split('/').pop()
      if (!/^[0-9a-f]{16}\.webp$/.test(name)) return request.abort()
      return request.fulfill({ path: root + 'stages/' + name, contentType: 'image/webp' })
    })
    const textures = await readJSON('textures')
    const song = (await readJSON('states/extra-song')).html.match(/<div class="song [^>]*>.*?<\/div>/)[0]
    const pier = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        return doc.querySelector('[data-f="c:pier"] .court-pic').outerHTML
      },
      (await readJSON('states/local-court-pier')).html,
    )
    for (const [id, slug, title, description, selector] of cases) {
      const source = await readJSON('states/' + slug)
      const ids = [...new Set(source.drawings.map(([, key]) => key))]
      const rasters = Object.fromEntries(ids.map((key) => [key, '/__stage/' + key + '.webp']))
      await page.evaluate(mount, { source, textures, rasters })
      const music = ['circuit', 'recruit', 'sides'].includes(id)
      await page.evaluate(change, { id, selector, song: music ? song : null, pier, glyphs })
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          document
            .getAnimations()
            .filter((a) => a.timeline === document.timeline && a instanceof CSSAnimation)
            .map((a) => {
              a.pause()
              a.currentTime = 1250
              return a.ready
            }),
        )
      })
      if (selector) await page.locator(selector).first().waitFor({ state: 'visible', timeout: 3000 })
      await capture(page, 'variant-' + id, title, 'Visual fixture from ' + slug + '. ' + description, {
        phase: 1250,
      })
    }
  } finally {
    await page.close()
  }
}
