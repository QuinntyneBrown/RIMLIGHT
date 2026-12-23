import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { referencePath } from '../../frontend/tools/reference/fixture.mjs'
import { mount } from './variants.mjs'

const cases = [
  ['arrow', 'settings-picture', '.m-arrow.r', 'Picture option arrow'],
  ['tab', 'settings-sound', '.m-tab:not(.on)', 'Inactive settings tab'],
  ['hint', 'settings-sound', '.m-hint:not(.is-label)', 'Menu hint'],
  ['track', 'credits', '.records a', 'Music credit link'],
  ['terms', 'credits-end', '.records-terms a', 'Music license link'],
  ['court', 'local-court-pier', '.slice:not(.open)', 'Closed court strip'],
  ['moves', 'local-guide-2', '.moves-rail button:not(.on)', 'Moves category'],
  ['creator', 'local-creator-hair', '.creator-rail button:not(.on)', 'Player editor category'],
  ['swatch', 'local-creator-hair', '.m-glass i:nth-child(5)', 'Hair color swatch'],
  ['random', 'local-creator-hair', '.creator-luck', 'Surprise me button'],
  ['menu-share', 'menu', '.m-share button', 'Share on main menu'],
  ['online-share', 'online-directory', '.m-share button', 'Share in online directory'],
]
const root = '.cache/design/'
const read = async (path) => JSON.parse(await readFile(root + path + '.json', 'utf8'))

export async function hover({ open, capture }) {
  const page = await open({
    wait: '.splash',
    before: (p) => p.route('**/assets/index-*.js', (route) => route.abort()),
  })
  try {
    const textures = await read('textures')
    const css = await readFile(join(referencePath(), 'assets/index-D04asImT.css'), 'utf8')
    const hoverRules = css
      .match(/[^{}]*:hover[^{}]*[{][^{}]+[}]/g)
      .join('\n')
      .replaceAll(':hover', '[data-held]')
    for (const [id, slug, selector, title] of cases) {
      const source = await read('states/' + slug)
      const rasters = {}
      for (const [, key] of source.drawings)
        rasters[key] =
          'data:image/webp;base64,' +
          (await readFile(root + 'stages/' + key + '.webp')).toString('base64')
      await page.mouse.move(0, 0)
      await page.evaluate(mount, { source, textures, rasters })
      const share = id.endsWith('share')
      if (share)
        await page
          .locator('.m-share')
          .first()
          .evaluate((node) => (node.hidden = false))
      await page.evaluate(async () => {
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
      const target = page.locator(selector).first()
      await target.hover({ timeout: 4500 })
      // Record the real hovered browser state. Pin the same CSS in the replay
      // only, to preserve its appearance after the pointer leaves the frame.
      await target.evaluate((node) => {
        if (!node.matches(':hover')) throw Error('Hover target missed')
        node.dataset.held = ''
      })
      await capture(
        page,
        'hover-' + id,
        'Pointer · ' + title,
        'Hover ' +
          selector +
          ' in ' +
          slug +
          '.' +
          (share ? ' Host fixture exposes the hidden share control.' : ''),
        { phase: 1250 },
      )
    }
    const { writeFile } = await import('node:fs/promises')
    for (const [id] of cases) {
      const path = 'states/hover-' + id
      const scene = await read(path)
      scene.html += '<style>' + hoverRules + '</style>'
      await writeFile(root + path + '.json', JSON.stringify(scene))
    }
  } finally {
    await page.close()
  }
}
