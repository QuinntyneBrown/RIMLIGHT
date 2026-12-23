import { readFile } from 'node:fs/promises'

// Exercise compact and ultrawide CSS against the same UI trees.
// Keep the original art and data fixed to isolate the stylesheet's changes.
const examples = [
  'menu',
  'settings-name',
  'settings-controls',
  'credits',
  'local-sides',
  'local-two-players',
  'local-compare',
  'local-court-lantern',
  'local-rules',
  'local-guide-2',
  'local-practice',
  'local-people',
  'local-crews',
  'local-numbers',
  'local-creator-body',
  'local-squad',
  'local-challenge',
  'local-ending-totals',
  'online-directory',
  'online-offline',
  'online-host',
  'online-code',
  'online-chat',
  'live-loading',
  'live-results',
]

export async function responsive({ open, capture }) {
  const page = await open({
    viewport: { width: 1100, height: 540 },
    wait: '.splash',
    before: (p) => p.route('**/assets/index-*.js', (r) => r.abort()),
  })
  const read = async (name) => JSON.parse(await readFile('.cache/design/' + name + '.json'))
  const textures = await read('textures')
  try {
    for (const slug of examples) {
      const scene = await read('states/' + slug)
      const images = await Promise.all(
        scene.drawings.map(async ([n, id]) => {
          const name = 'docs/design-catalog/stages/' + id + (n ? '.png' : '.webp')
          return [
            n,
            'data:image/' +
              (n ? 'png' : 'webp') +
              ';base64,' +
              (await readFile(name)).toString('base64'),
          ]
        }),
      )
      await page.evaluate(
        async ({ scene, images, textures }) => {
          const root = document.documentElement
          root.className = scene.root
          root.removeAttribute('style')
          for (const [key, value] of Object.entries({ ...textures, ...scene.vars }))
            root.style.setProperty(key, value)
          document.body.innerHTML = scene.html
          const nodes = [...document.body.querySelectorAll('*')]
          for (const [i, url] of images) {
            const image = new Image()
            image.src = url
            await image.decode()
            nodes[i].getContext('2d').drawImage(image, 0, 0)
          }
          await document.fonts.ready
          await Promise.all(
            [...document.images].filter((i) => i.getAttribute('src')).map((i) => i.decode()),
          )
          // Follow FittedMenuText's compact-mode measurement on the loading card.
          const u = Math.min(innerHeight / 760, innerWidth / 1840)
          for (const node of document.querySelectorAll('.walk .m-fit')) {
            const heading = !!node.closest('h1')
            node.style.fontSize = '100px'
            const width = node.getBoundingClientRect().width || 1
            node.style.fontSize =
              Math.min((heading ? 250 : 50) * u * 0.74, (((heading ? 1180 : 200) * u) / width) * 100) +
              'px'
          }
          for (const [i, x, y] of scene.scroll) nodes[i].scrollTo(x, y)
        },
        { scene, images, textures },
      )
      await page.waitForTimeout(550)
      await capture(
        page,
        'compact-' + slug,
        'Compact · ' + scene.title,
        'CSS fixture at 1100 × 540. ' +
          scene.title +
          ' with the original display data and a fixed background.',
      )
    }
  } finally {
    await page.close()
  }
}
