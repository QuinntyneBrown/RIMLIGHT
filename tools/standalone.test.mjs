// Traces to: L2-001, L2-072
import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {referencePath} from '../frontend/tools/reference/fixture.mjs'
import {join} from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(join(root, file), 'utf8')

test('132 — the historical page resolves its scripts, styles and icon in isolation', () => {
  const dir = referencePath()
  const html = readFileSync(join(dir, 'index.html'), 'utf8')
  const urls = Array.from(html.matchAll(/<(?:link|script)\b[^>]*\b(?:href|src)=["']([^"']+)["']/gi), m => m[1])
  for (const suffix of ['.js', '.css', '.svg']) {
    assert.ok(urls.some(url => url.endsWith(suffix)), 'Missing ' + suffix)
  }
  for (const path of urls) {
    const file = join(dir, path)
    assert.equal(file.startsWith(join(dir, '/')), true, path)
    assert.ok(statSync(file).isFile(), path)
  }
})

test('132 — the archived script names and digests still match the documented inventory', () => {
  const dir = referencePath()
  const inventory = read('docs/issues/reference/bundle-inventory.md')
  const rows = [...inventory.matchAll(/^([a-f0-9]{64})  legacy\/(assets\/\S+\.js)$/gm)]
  const files = readdirSync(join(dir, 'assets')).filter(name => name.endsWith('.js'))
  assert.ok(files.length > 0)
  assert.deepEqual(rows.map(row => row[2]).sort(), files.map(name => 'assets/' + name).sort())
  for (const [, hash, path] of rows) {
    const bytes = readFileSync(join(dir, path))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, path)
  }
})

test('132 — the only runnable game in the checkout is the frontend', () => {
  assert.equal(existsSync(join(root, 'legacy')), false, 'Remove the root legacy export')
  assert.match(read('frontend/index.html'), /src\/main\.js/)
  for (const file of ['frontend/index.html', 'frontend/vite.config.js', 'frontend/src/main.js']) {
    assert.doesNotMatch(read(file), /legacy[\\/]|tools\/reference/, file)
  }
})

test('132 — static guides resolve local styles, art and font URLs without the export', () => {
  const bad = new Set()
  for (const guide of ['docs/mocks', 'docs/design-system']) {
    const directory = join(root, guide)
    for (const entry of readdirSync(directory, {recursive:true, withFileTypes:true})) {
      if (!entry.isFile() || !/\.(html|css)$/.test(entry.name)) continue
      const file = join(entry.parentPath, entry.name)
      const text = readFileSync(file, 'utf8')
      for (const [, value] of text.matchAll(/(?:\b(?:src|href)=["']|\burl\(\s*["']?)([^"'\s)>]+)/gi)) {
        const path = value.split(/[?#]/)[0]
        if (!path || /^(?:https?:|data:|mailto:|blob:)/i.test(path)) continue
        if (/(^|\/)legacy\//.test(path) || !existsSync(join(entry.parentPath, decodeURIComponent(path)))) {
          bad.add(path)
        }
      }
    }
  }
  assert.deepEqual([...bad].sort(), [])
})
