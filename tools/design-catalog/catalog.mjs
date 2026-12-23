// Publish verified samples only. Run after review.mjs from the repository root.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const folder = 'docs/design-catalog'
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const cached = (path) => json('.cache/design/' + path + '.json')
const ids = json(folder + '/screens.json')
const base = 'https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file='
const link = (slug) => base + ids[slug]
const escape = (v) =>
  String(v)
    .replace(/[\r\n\t]+/g, ' ')
    .replaceAll('|', '&#124;')
    .replaceAll('<', '&lt;')
const save = (filename, text) => writeFileSync(folder + '/' + filename, text.trimEnd() + '\n')
const table = (columns, rows) =>
  [
    '| ' + columns.join(' | ') + ' |',
    '| ' + columns.map(() => '---').join(' | ') + ' |',
    ...rows.map((r) => '| ' + r.join(' | ') + ' |'),
  ].join('\n')
const hash = (data) => createHash('sha256').update(data).digest('hex')
const groups = {
  shell: 'Title, menus and settings',
  startup: 'Startup and recovery',
  local: 'Pick-up, Open Gym, Locker and Afterhours',
  online: 'Directory, rooms and invitations',
  live: 'Game, HUD, pause and results',
  extras: 'Additional interface states',
  variants: 'Additional focus and display states',
  responsive: 'Compact layout studies',
  hover: 'Pointer states',
  conditional: 'Conditional visuals',
  library: 'Artwork, controls, type and color',
  effects: 'CSS motion',
}
const pages = [],
  boards = [],
  tests = [],
  masks = [],
  regions = [
    'Screen\tElement\tControl\tLabel\tX\tY\tWidth\tHeight\tPass 1\tPass 2\tPass 3\tPass 4\tPass 5\tMagic Patterns\tScreenshot',
  ]
const seen = new Set()
let exact = 0,
  total = 0,
  stable = 0,
  items = 0,
  matched = 0,
  pixels = 0,
  changed = 0
mkdirSync(folder + '/details', { recursive: true })
for (const [group, name] of Object.entries(groups)) {
  const rows = [],
    figures = []
  for (const slug of cached(group)) {
    if (!ids[slug] || seen.has(slug)) throw Error('Missing or duplicate ' + slug)
    seen.add(slug)
    const { title, description, width, height } = cached('states/' + slug)
    const { samples, reference, regions: areas } = cached('results/' + slug)
    const inv = cached('inventory/' + slug)
    const image = 'screens/' + slug + '.webp'
    const src = await sharp(folder + '/' + image)
      .ensureAlpha()
      .raw()
      .toBuffer()
    if (samples.length !== 5 || areas?.length !== inv.length || hash(src) !== samples[0].hash)
      throw Error('Incomplete review ' + slug)
    const diffs = samples.map((x) => x.pixels),
      worst = Math.max(...diffs)
    const repeat = samples.every((s) => s.hash === samples[0].hash)
    if (!worst) exact++
    if (repeat) stable++
    total++
    changed += diffs.reduce((a, b) => a + b, 0)
    pixels += width * height * samples.length
    const view = '[Open](' + link(slug) + ')'
    rows.push([
      '[' + escape(title) + '](' + image + ')',
      escape(description),
      view,
      worst ? 'Δ ' + worst.toLocaleString('en-US') : 'Exact',
    ])
    tests.push([
      '[' + slug + '](' + image + ')',
      ...diffs,
      Math.max(...samples.map((s) => s.max || 0)),
      repeat ? 'Yes' : 'No',
      view,
    ])
    masks.push([slug, reference, ...samples.map((s) => s.hash)].join('\t'))
    for (const [i, node] of inv.entries()) {
      const {
        tag,
        classes,
        control,
        label,
        box: [x, y, w, h],
      } = node
      if (w < 1 || h < 1) continue
      const left = Math.max(x, 0),
        top = Math.max(y, 0)
      const box = {
        left,
        top,
        width: Math.min(width, x + w) - left,
        height: Math.min(height, y + h) - top,
      }
      if (box.width < 1 || box.height < 1) continue
      const delta = areas[i]
      if (!delta || delta.length !== 5) throw Error('Missing element review ' + slug + ' ' + i)
      items++
      const max = Math.max(...delta)
      if (!max) matched++
      const specimen = group === 'library' || group === 'effects'
      let path = image
      if (
        (control || ['button', 'input'].includes(tag)) &&
        box.width * box.height < (width * height) / 2
      ) {
        const detail = await sharp(src, { raw: { width, height, channels: 4 } })
          .extract(box)
          .webp({ lossless: true, effort: 1 })
          .toBuffer()
        const key = specimen ? control.replace(/[^a-zA-Z0-9-]/g, '-') : hash(detail).slice(0, 16)
        // Keep all named specimens together. Distribute repeated control crops
        // across subdirectories so each directory fits in a GitHub listing.
        const directory = specimen ? 'details' : 'details/' + key[0]
        mkdirSync(folder + '/' + directory, { recursive: true })
        path = directory + '/' + key + '.webp'
        if (specimen || !existsSync(folder + '/' + path)) writeFileSync(folder + '/' + path, detail)
        if (specimen && control) {
          const row = [
            '[' + escape(label) + '](' + path + ')',
            '`' + escape(control) + '`',
            view,
            '[Board](' + image + ')',
            max ? 'Δ ' + max : 'Exact',
          ]
          figures.push(row)
        }
      }
      regions.push(
        [
          slug,
          tag + (classes ? '.' + classes.replace(/\s+/g, '.') : ''),
          control,
          label,
          left,
          top,
          box.width,
          box.height,
          ...delta,
          link(slug),
          path,
        ]
          .map(escape)
          .join('\t'),
      )
    }
  }
  pages.push(
    '## ' + name + '\n\n' + table(['Screenshot', 'How to see it', 'Magic Patterns', 'Worst of 5'], rows),
  )
  if (figures.length)
    boards.push(
      '## ' +
        name +
        '\n\n' +
        table(['Detail', 'Specimen', 'Magic Patterns', 'Context', 'Worst of 5'], figures),
    )
}
if (seen.size !== Object.keys(ids).length) throw Error('Unexpected screen ids')
const report =
  exact +
  ' of ' +
  total +
  ' screens and ' +
  matched.toLocaleString('en-US') +
  ' of ' +
  items.toLocaleString('en-US') +
  ' measured element boxes matched on all five passes. ' +
  stable +
  ' screens rendered identically across the five hosted runs.'
save(
  'screens.md',
  '# Screen catalog\n\nOpen the screen name for its Magic Patterns screenshot. The last column gives the largest number of different pixels in a pass. See the [five comparisons](review.md) and [capture method](README.md).\n\n' +
    pages.join('\n\n'),
)
save(
  'specimens.md',
  '# Artwork and motion specimens\n\nEach detail is a lossless crop of the linked Magic Patterns board. These boards use original game assets, UI classes and keyframes in a catalog layout. Each comparison uses the same board rendered in the legacy browser.\n\n' +
    boards.join('\n\n'),
)
save(
  'review.md',
  '# Visual comparison\n\n' +
    report +
    '\n\nEach pass counts pixels with any unequal RGBA channel. Zero means exact equality. Max is the largest absolute channel difference out of 255. Stable compares the five hosted renders to each other. The linked WebP preserves the first hosted render.\n\n[Per-element results](regions.tsv) · [RGBA SHA-256 records](hashes.tsv) · [Method](README.md)\n\n' +
    table(['Screen', '1', '2', '3', '4', '5', 'Max', 'Stable', 'Magic Patterns'], tests),
)
save('hashes.tsv', 'Screen\tLegacy\tPass 1\tPass 2\tPass 3\tPass 4\tPass 5\n' + masks.join('\n'))
save('regions.tsv', regions.join('\n'))
console.log({ report, pixels, changed })
