import { readFile } from 'node:fs/promises'

// Source scenes are frozen browser captures. Keep the original DOM, stage,
// textures and running animations while changing only the relevant branches.
const cases = [
  [
    'portrait',
    'local-custom',
    'Custom portrait fallback',
    'Return to Locker → People with No Ceiling selected. Show the initials and silhouette used when no portrait is available.',
  ],
  [
    'team',
    'live-play',
    'Shared controls and nickname',
    'Two local seats share a keyboard. Each tip shows its player and jump key, and the tag includes a commentator nickname.',
  ],
  [
    'line',
    'live-charged',
    'Connection notice below the special',
    'A soft network warning arrives while the Lights Out prompt occupies the row below the score.',
  ],
  [
    'block',
    'live-block',
    'Alternate block sign',
    'Dark sign with the crossed-out phrase from the legacy callout pool.',
  ],
  [
    'score',
    'live-poster',
    'Score flash and poster fallback',
    'The two-point gain and color flash at 150 ms. The event poster is missing its player portrait.',
  ],
]

const base = '.cache/design/'
const read = async (name) => JSON.parse(await readFile(base + name + '.json', 'utf8'))

async function replay({ scene, rasters, textures }) {
  const root = document.documentElement
  root.className = scene.root
  root.removeAttribute('style')
  for (const [key, value] of Object.entries({ ...textures, ...scene.vars }))
    root.style.setProperty(key, value)
  document.body.className = scene.body
  document.body.innerHTML = scene.html
  const nodes = [...document.body.querySelectorAll('*')]
  const images = {}
  await Promise.all(
    Object.entries(rasters).map(async ([id, src]) => {
      const image = new Image()
      image.src = src
      await image.decode()
      images[id] = image
    }),
  )
  for (const [index, id] of scene.drawings) nodes[index].getContext('2d').drawImage(images[id], 0, 0)
  await Promise.all(
    [...document.images].filter((img) => img.getAttribute('src')).map((img) => img.decode()),
  )
  await document.fonts.ready
  for (const [index, x, y] of scene.scroll) nodes[index].scrollTo(x, y)
  for (const m of scene.motion.filter((m) => m.frames)) {
    const animation = nodes[m.index].animate(m.frames, {
      ...m.timing,
      iterations: m.timing.iterations === -1 ? Infinity : m.timing.iterations,
    })
    animation.pause()
    animation.currentTime = m.time
  }
}

function show({ id, hints, notice }) {
  const get = (selector) => document.querySelector(selector)
  switch (id) {
    case 'portrait':
      get('.m-layer.over').remove()
      get('.m-hints').outerHTML = hints
      get('.wall-cell[data-on]').scrollIntoView({ block: 'nearest', behavior: 'instant' })
      return ['.m-face .b']
    case 'team': {
      const cards = document.querySelectorAll('.hn')
      cards[1].innerHTML = cards[0].innerHTML
      cards[1].classList.add('on')
      cards[1].querySelector('.gl-key').textContent = '.'
      for (const [i, color] of ['#ff8a1f', '#45beff'].entries()) {
        cards[i].style.setProperty('--p', color)
        cards[i].querySelector('.hn-who').textContent = 'P' + (i + 1)
      }
      get('.tg.is-mine .tg-aka').textContent = 'aka Big Splash'
      return ['.hn.on .hn-who', '.tg.is-mine .tg-aka']
    }
    case 'line':
      get('.nt').outerHTML = notice
      get('.nt').classList.add('is-low')
      return ['.nt.is-low']
    case 'block': {
      const sign = get('.co-sign.on')
      sign.classList.add('is-black')
      const sample = get('.st-say:has(.pt-no)')
      const note = sign.querySelector('.sg-note')
      note.dataset.t = sample.dataset.t
      note.innerHTML = sample.innerHTML
      return ['.co-sign.on.is-black', '.sg-note .pt-no']
    }
    case 'score': {
      const sheet = get('.co-paste.on .pp-sheet')
      sheet.classList.add('no-pic')
      sheet.querySelector('.pp-pic').removeAttribute('src')
      // Native score.js setScore() keyframes, frozen within the shared window.
      const plus = get('.sb-w0 .sb-plus').animate(
        [
          { opacity: 0, transform: 'translateY(-60%) rotate(-7deg) scale(.7)' },
          { opacity: 1, transform: 'translateY(0) rotate(-7deg)', offset: 0.14 },
          { opacity: 1, transform: 'translateY(0) rotate(-7deg)', offset: 0.78 },
          { opacity: 0, transform: 'translateY(30%) rotate(-7deg)' },
        ],
        { duration: 1500, easing: 'ease-out' },
      )
      const flash = get('.sb-w0 .sb-flash').animate(
        [{ opacity: 0.9 }, { opacity: 0.25, offset: 0.35 }, { opacity: 0 }],
        { duration: 620, easing: 'ease-out' },
      )
      for (const animation of [plus, flash]) {
        animation.pause()
        animation.currentTime = 150
      }
      return ['.pp-sheet.no-pic', '.sb-w0 .sb-plus', '.sb-w0 .sb-flash']
    }
  }
}

export async function conditional({ open, capture }) {
  const page = await open({
    wait: '.splash',
    before: (p) => p.route('**/assets/index-*.js', (r) => r.abort()),
  })
  try {
    const textures = await read('textures')
    const fragment = async (slug, selector) =>
      page.evaluate(
        ({ html, selector }) =>
          new DOMParser().parseFromString(html, 'text/html').querySelector(selector).outerHTML,
        { html: (await read('states/' + slug)).html, selector },
      )
    const hints = await fragment('local-people', '.m-hints')
    const notice = await fragment('live-bad-line', '.nt')
    for (const [id, slug, title, description] of cases) {
      const name = 'conditional-' + id
      if (!process.env.ONLY || new RegExp(process.env.ONLY).test(name)) {
        const scene = await read('states/' + slug)
        const ids = [...new Set(scene.drawings.map(([, key]) => key))]
        const rasters = Object.fromEntries(
          await Promise.all(
            ids.map(async (key) => [
              key,
              'data:image/webp;base64,' +
                (await readFile(base + 'stages/' + key + '.webp')).toString('base64'),
            ]),
          ),
        )
        await page.evaluate(replay, { scene, rasters, textures })
        const selectors = await page.evaluate(show, { id, hints, notice })
        for (const selector of selectors)
          await page.locator(selector).first().waitFor({ state: 'visible', timeout: 3000 })
      }
      await capture(page, name, title, 'Visual fixture from ' + slug + '. ' + description)
    }
  } finally {
    await page.close()
  }
}
