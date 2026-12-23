// Read-only browser extraction. Run from the repository root.
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { launch, openPage, serve } from '../../frontend/tests/support/browser.mjs'
import { referencePath } from '../../frontend/tools/reference/fixture.mjs'

const out = '.cache/design'
const cleanup = []
const context = { after: (fn) => cleanup.unshift(fn) }
const url = await serve(context, referencePath(), '/')
const browser = await launch(context)
const stages = new Map()
const files = []
for (const dir of ['states', 'reference', 'stages', 'inventory'])
  await mkdir(out + '/' + dir, { recursive: true })

async function open({
  before,
  wait = '.title',
  viewport = { width: 1280, height: 900 },
  hasTouch = false,
} = {}) {
  const { page } = await openPage(browser, url, { viewport, hasTouch })
  page.setDefaultTimeout(90000)
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return get.call(
        this,
        type,
        type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
      )
    }
    const frame = requestAnimationFrame
    window.requestAnimationFrame = (fn) =>
      frame(function tick(t) {
        if (window.holdDesign) frame(tick)
        else fn(t)
      })
  })
  await before?.(page)
  await page.goto(url + '?inspect', { waitUntil: 'domcontentloaded' })
  if (wait) await page.locator(wait).first().waitFor()
  if (wait === '.title')
    await page.waitForFunction(() => window.app && !document.querySelector('.boot:not(.gone)'))
  return page
}

// Resolve the visible parts of the real tree before taking the reference.
// Store input values, scroll offsets, GPU frames and animations separately
// because HTML serialization alone loses all four.
async function snapshot({ phase }) {
  window.holdDesign = true
  await document.fonts.ready
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
  const root = document.documentElement
  const css = root.style
  const textures = {},
    vars = {}
  for (const key of css)
    (key.startsWith('--tone-') || key === '--dots' ? textures : vars)[key] = css.getPropertyValue(key)
  const sheet = document.createElement('style')
  sheet.textContent =
    '*,*::before,*::after{caret-color:transparent!important;transition:none!important;scroll-behavior:auto!important}'
  document.head.append(sheet)
  const motion = [],
    running = []
  const nodes = [...document.body.querySelectorAll('*')]
  const copy = document.body.cloneNode(true)
  const clones = [...copy.querySelectorAll('*')]
  for (const a of document.getAnimations()) {
    if (a.timeline !== document.timeline || !a.effect?.target || a instanceof CSSTransition) continue
    const index = nodes.indexOf(a.effect.target)
    if (index < 0) continue
    const timing = a.effect.getComputedTiming()
    const wasRunning = a.playState === 'running'
    if (wasRunning) running.push([a, a.currentTime])
    const native = a instanceof CSSAnimation
    a.pause()
    if (native) {
      a.currentTime = phase ?? (Number.isFinite(timing.endTime) ? timing.endTime : 725)
    }
    const item = {
      index,
      time: a.currentTime,
      name: native ? a.animationName : '',
      pseudo: a.effect.pseudoElement,
    }
    if (!native) {
      item.frames = a.effect.getKeyframes()
      item.timing = { ...timing, iterations: timing.iterations === Infinity ? -1 : timing.iterations }
    }
    motion.push(item)
  }
  window.releaseDesign = () => {
    for (const [a, time] of running)
      if (a.playState === 'paused') {
        a.currentTime = time
        a.play()
      }
    sheet.remove()
    window.holdDesign = false
  }
  const elements = [],
    scroll = [],
    drawings = [],
    seen = new Set()
  for (const [index, el] of nodes.entries()) {
    const clone = clones[index]
    if (el instanceof HTMLInputElement) clone.setAttribute('value', el.value)
    if (el.scrollTop || el.scrollLeft) scroll.push([index, el.scrollLeft, el.scrollTop])
    if (el instanceof HTMLCanvasElement && el.width && el.height && el.getClientRects().length)
      drawings.push([index, el.toDataURL()])
    const rect = el.getBoundingClientRect()
    if (
      !rect.width ||
      !rect.height ||
      rect.bottom <= 0 ||
      rect.top >= innerHeight ||
      rect.right <= 0 ||
      rect.left >= innerWidth
    )
      continue
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const style = getComputedStyle(el)
    const classes = el.getAttribute('class')?.trim() || ''
    const label =
      el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60)
    const control = el.dataset.f || ''
    const tag = el.localName
    const key = [classes, control, tag].join('|')
    if (seen.has(key) && !['button', 'svg', 'input'].includes(tag)) continue
    seen.add(key)
    elements.push({
      classes,
      tag,
      label,
      control,
      box: [rect.x, rect.y, rect.width, rect.height].map(Math.round),
      font: [style.fontFamily.split(',')[0], style.fontSize, style.fontWeight, style.fontStretch],
      color: style.color,
      bg: style.backgroundColor,
      animation: style.animationName,
    })
  }
  return {
    html: copy.innerHTML,
    root: root.className,
    vars,
    textures,
    motion,
    drawings,
    scroll,
    elements,
    width: innerWidth,
    height: innerHeight,
    body: document.body.className,
    text: document.body.innerText.slice(0, 130),
  }
}

async function capture(page, slug, title, description, options = {}) {
  if (!/^[a-z0-9-]+$/.test(slug) || files.includes(slug))
    throw Error('Invalid or duplicate slug: ' + slug)
  files.push(slug)
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(slug)) return
  const state = await page.evaluate(snapshot, options)
  try {
    await page.screenshot({ path: out + '/reference/' + slug + '.png', timeout: 90000 })
  } finally {
    await page.evaluate(() => window.releaseDesign())
  }
  const { drawings, textures, elements, text, ...data } = state
  if (Object.keys(textures).length) await writeFile(out + '/textures.json', JSON.stringify(textures))
  data.drawings = []
  for (const [i, src] of drawings) {
    const bytes = Buffer.from(src.split(',')[1], 'base64')
    const id = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
    if (!stages.has(id)) {
      await sharp(bytes)
        .webp({ lossless: true, effort: 2 })
        .toFile(out + '/stages/' + id + '.webp')
      stages.set(id, true)
    }
    data.drawings.push([i, id])
  }
  await writeFile(
    out + '/states/' + slug + '.json',
    JSON.stringify({ slug, title, description, ...data }),
  )
  await writeFile(out + '/inventory/' + slug + '.json', JSON.stringify(elements))
  console.log(
    slug,
    data.html.length,
    data.drawings.map((d) => d[1]).join(','),
    text.replaceAll('\n', ' ').slice(0, 65),
  )
}

try {
  for (const group of process.argv.slice(2)) {
    if (
      ![
        'shell',
        'local',
        'online',
        'live',
        'library',
        'startup',
        'extras',
        'effects',
        'variants',
        'responsive',
        'conditional',
        'hover',
      ].includes(group)
    )
      throw Error('Unknown group')
    const scenarios = await import('./' + group + '.mjs')
    files.length = 0
    await scenarios[group]({ open, capture })
    await writeFile(out + '/' + group + '.json', JSON.stringify(files, null, 2))
  }
} finally {
  for (const close of cleanup) await close()
}
