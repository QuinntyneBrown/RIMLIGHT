import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { launch, serve } from '../../frontend/tests/support/browser.mjs'

test('Search, filter, preview and download the measured region', async (t) => {
  const root = resolve('docs/design-catalog')
  const url = await serve(t, root, '/')
  const browser = await launch(t)
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url + 'elements.html')
  await page.locator('#viewer').waitFor({ timeout: 15000 })
  const rows = (await readFile(root + '/regions.tsv', 'utf8')).trimEnd().split(/\r?\n/).slice(1)
  assert.equal(
    await page.locator('#count').textContent(),
    rows.length.toLocaleString('en-US') + ' regions',
  )
  await page.locator('#next').click()
  assert.match(await page.locator('#range').textContent(), /^41/)
  await page.locator('#prev').click()
  await page.selectOption('#screen', 'effects-match')
  await page.selectOption('#comparison', 'exact')
  await page.fill('#query', 'fx-rs-ink')
  const sample = rows.find((row) => row.includes('\tfx-rs-ink\t')).split('\t')
  assert.equal(await page.locator('#results button').count(), 1)
  assert.equal(await page.locator('#design').getAttribute('href'), sample[13])
  assert.equal(await page.locator('#metrics td.equal').count(), 5)
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download')])
  const [left, top, width, height] = sample.slice(4, 8).map(Number)
  const pixels = await sharp(await download.path())
    .removeAlpha()
    .raw()
    .toBuffer()
  const expected = await sharp(root + '/screens/' + sample[0] + '.webp')
    .extract({ left, top, width, height })
    .removeAlpha()
    .raw()
    .toBuffer()
  assert.ok(pixels.equals(expected), 'downloaded region differs from the reviewed screenshot')
  await page.selectOption('#comparison', 'different')
  assert.ok(await page.locator('#detail').isHidden())
  await page.fill('#query', '')
  await page.selectOption('#screen', 'local-card-full')
  await page.waitForSelector('#download:enabled')
  assert.ok(await page.locator('#metrics td:not(.equal)').count())
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
})
