// Compare the immutable Magic Patterns build in Chromium. Never commit its private build URL.
import { chromium } from '../../frontend/node_modules/playwright/index.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const root = '.cache/design'
const dest = 'docs/design-catalog'
const url = (await readFile(root + '/build.txt', 'utf8')).trim().split('#')[0]
const states = process.argv.slice(2)
const passes = Number(process.env.PASSES || 5)
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const rgba = (bytes) => sharp(bytes).ensureAlpha().raw().toBuffer()
const results = {}
for (const folder of [dest + '/screens', root + '/diff', root + '/results'])
  await mkdir(folder, { recursive: true })

async function compare(slug, page, n) {
  const { width, height } = JSON.parse(await readFile(root + '/states/' + slug + '.json'))
  if (page.viewportSize().width !== width || page.viewportSize().height !== height)
    await page.setViewportSize({ width, height })
  const ref = await rgba(await readFile(root + '/reference/' + slug + '.png'))
  // A new document on every pass, with fresh animation state, fonts and images.
  if (page.url() === 'about:blank') await page.goto(url + '#' + slug, { waitUntil: 'domcontentloaded' })
  else
    await page.evaluate((slug) => {
      location.hash = slug
    }, slug)
  await page.waitForFunction(
    (slug) => document.querySelector('iframe[data-ready="' + slug + '"],iframe[data-error]'),
    slug,
    { timeout: 40000 },
  )
  const error = await page.evaluate(() => document.querySelector('iframe[data-error]')?.dataset.error)
  if (error) throw Error(error)
  await page.evaluate(async () => {
    const doc = document.querySelector('iframe[data-ready]').contentDocument
    await doc.fonts.ready
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  })
  const png = await page.screenshot()
  const shot = await rgba(png)
  if (shot.length !== ref.length) throw Error('Different viewport')
  let changed = 0,
    max = 0,
    l = width,
    r = 0,
    t = height,
    b = 0
  const mask = Buffer.alloc(width * height)
  if (!shot.equals(ref))
    for (let i = 0; i < shot.length; i += 4) {
      const d = Math.max(...[0, 1, 2, 3].map((k) => Math.abs(shot[i + k] - ref[i + k])))
      if (d) {
        changed++
        max = Math.max(d, max)
        const x = (i / 4) % width,
          y = Math.floor(i / 4 / width)
        l = Math.min(l, x)
        t = Math.min(t, y)
        r = Math.max(r, x)
        b = Math.max(b, y)
        mask[i / 4] = 255
      }
    }
  const inventory = JSON.parse(await readFile(root + '/inventory/' + slug + '.json'))
  // A summed-area table counts the changed pixels inside each element's
  // clipped border box, even when an overlay covers part of the element.
  const stride = width + 1
  const integral = new Uint32Array(stride * (height + 1))
  if (changed)
    for (let y = 0; y < height; y++) {
      let row = 0
      for (let x = 0; x < width; x++) {
        row += mask[y * width + x] ? 1 : 0
        integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + row
      }
    }
  const differences = inventory.map(({ box: [x, y, w, h] }) => {
    const x1 = Math.max(0, x),
      y1 = Math.max(0, y),
      x2 = Math.min(width, x + w),
      y2 = Math.min(height, y + h)
    return (
      integral[y2 * stride + x2] -
      integral[y1 * stride + x2] -
      integral[y2 * stride + x1] +
      integral[y1 * stride + x1]
    )
  })
  if (n === 0) {
    if (changed)
      await sharp(mask, { raw: { width, height, channels: 1 } })
        .png()
        .toFile(root + '/diff/' + slug + '.png')
    await sharp(png)
      .webp({ lossless: true, effort: 2 })
      .toFile(dest + '/screens/' + slug + '.webp')
    if (!(await rgba(await readFile(dest + '/screens/' + slug + '.webp'))).equals(shot))
      throw Error('Lossy conversion')
    results[slug] = {
      width,
      height,
      reference: hash(ref),
      samples: [],
      regions: inventory.map(() => []),
    }
  }
  differences.forEach((count, i) => results[slug].regions[i].push(count))
  results[slug].samples.push({
    pixels: changed,
    hash: hash(shot),
    ...(changed ? { max, rect: [l, t, r, b] } : {}),
  })
  console.log(n + 1, slug, changed, max, changed ? [l, t, r, b].join(',') : '')
  if (n === passes - 1)
    await writeFile(root + '/results/' + slug + '.json', JSON.stringify(results[slug]))
}

try {
  const parallel = Math.min(states.length, Number(process.env.WORKERS || 3))
  let failed = false
  await Promise.all(
    Array.from({ length: parallel }, async (_, i) => {
      const part = states.filter((_, j) => j % parallel === i)
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        serviceWorkers: 'block',
      })
      for (let n = 0; n < passes; n++) {
        const page = await context.newPage()
        page.on('pageerror', (e) => console.log('Browser error', e.message.slice(0, 120)))
        page.on('response', (r) => {
          if (r.status() >= 400)
            console.log('HTTP', r.status(), new URL(r.url()).pathname.split('/').at(-1))
        })
        for (const slug of part) {
          if (n && results[slug]?.samples.length !== n) continue
          try {
            await compare(slug, page, n)
          } catch (e) {
            console.log('Retry', slug, e.message.replace(/https?:\S+/g, '[URL]').slice(0, 130))
            await page.goto('about:blank')
            try {
              await compare(slug, page, n)
            } catch (e) {
              failed = true
              console.log('FAILED', slug, e.message.replace(/https?:\S+/g, '[URL]').slice(0, 230))
            }
          }
        }
        await page.close()
      }
      await context.close()
    }),
  )
  if (failed || Object.values(results).some((x) => x.samples.some((s) => s.pixels))) process.exitCode = 1
} finally {
  await browser.close()
}
