// Traces to legacy catalog issue 129. Run with node --test tools/design-catalog/check.test.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const dir = 'docs/design-catalog'
const read = (file) => readFileSync(join(dir, file), 'utf8')
const ids = () => JSON.parse(read('screens.json'))
const url = 'https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file='
const records = (path) =>
  read(path)
    .trimEnd()
    .split(/\r?\n/)
    .slice(1)
    .map((r) => r.split('\t'))

test('Catalog links resolve locally or use a known Magic Patterns file ID', () => {
  const destinations = new Set([...Object.values(ids()), 'x9iKQ3HmxfctP8ZjKD9rFf'])
  const files = readdirSync(dir, { recursive: true }).filter((path) => path.endsWith('.md'))
  for (const path of files) {
    const markdown = read(path)
    for (const [, link] of markdown.matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith(url)) assert.ok(destinations.has(link.slice(url.length)), path + ' ' + link)
      else if (
        !link.startsWith('https://') &&
        !link.startsWith('http://127.0.0.1:') &&
        !link.startsWith('#')
      ) {
        assert.ok(existsSync(join(dir, dirname(path), link.split('#')[0])), path + ' ' + link)
      }
    }
  }
})

test('All specimens lead to a saved detail on the correct board', () => {
  const table = read('specimens.md')
  const screens = ids()
  const samples = records('regions.tsv').filter((row) => /^(effects|library)-/.test(row[0]) && row[2])
  assert.equal(samples.length, 407)
  const lines = table.split('\n')
  for (const [slug, , key, ...fields] of samples) {
    assert.ok(
      lines.some(
        (line) =>
          line.includes(fields.at(-1)) &&
          line.includes(url + screens[slug]) &&
          line.includes('screens/' + slug + '.webp'),
      ),
      key,
    )
  }
})

test('One unique Magic Patterns destination and screen capture per catalog entry', () => {
  const screens = ids()
  const table = read('screens.md')
  assert.equal(new Set(Object.values(screens)).size, Object.keys(screens).length)
  for (const [slug, id] of Object.entries(screens)) {
    assert.match(id, /^[a-zA-Z\d]{22}$/)
    assert.ok(
      table
        .split('\n')
        .some((row) => row.includes('screens/' + slug + '.webp') && row.includes(url + id)),
      slug,
    )
  }
  assert.deepEqual(
    readdirSync(join(dir, 'screens')).sort(),
    Object.keys(screens)
      .map((s) => s + '.webp')
      .sort(),
  )
})

test('Five comparisons per region, each with a matching file and design link', () => {
  const screens = ids()
  const covered = new Set()
  for (const row of records('regions.tsv')) {
    assert.equal(row.length, 15)
    const [slug] = row
    assert.equal(row[13], url + screens[slug])
    assert.ok(existsSync(join(dir, row[14])), row[14])
    for (const field of row.slice(4, 13)) assert.match(field, /^\d+$/)
    assert.ok(row.slice(8, 13).every((d) => Number(d) <= row[6] * row[7]))
    covered.add(slug)
  }
  assert.deepEqual([...covered].sort(), Object.keys(screens).sort())
})

test('Hosted screenshots decode to the reviewed RGBA samples and exact labels are supported', async () => {
  const hashes = records('hashes.tsv')
  const review = read('review.md').split('\n')
  const pages = read('screens.md').split('\n')
  assert.deepEqual(hashes.map((a) => a[0]).sort(), Object.keys(ids()).sort())
  for (const [slug, reference, ...samples] of hashes) {
    assert.equal(samples.length, 5)
    for (const digest of [reference, ...samples]) assert.match(digest, /^[\da-f]{64}$/)
    const raw = await sharp(join(dir, 'screens', slug + '.webp'))
      .ensureAlpha()
      .raw()
      .toBuffer()
    assert.equal(createHash('sha256').update(raw).digest('hex'), samples[0], slug)
    const row = review.find((line) => line.startsWith('| [' + slug + ']('))
    const diffs = row.split('|').slice(2, 7).map(Number)
    samples.forEach((value, index) => assert.equal(diffs[index] === 0, value === reference, slug))
    const page = pages.find((line) => line.includes('screens/' + slug + '.webp'))
    assert.equal(
      page.includes('| Exact |'),
      diffs.every((d) => d === 0),
      slug,
    )
  }
})
