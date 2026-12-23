// Offline checks for issues 125 and 126. No network, npm packages or game execution.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {declarations} from './inspect.mjs'

const root = new URL('../../../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n')
const json = file => JSON.parse(read(file))
const digest = data => createHash('sha256').update(data).digest('hex')

export function checkPins(pkg, lock) {
  const pins = {}
  for (const group of ['dependencies', 'devDependencies']) {
    for (const [name, version] of Object.entries(pkg[group])) {
      assert.match(version, /^\d+\.\d+\.\d+$/, name+' must use an exact version')
      const entry = lock.packages['node_modules/'+name]
      assert.equal(entry?.version, version, 'Lockfile version mismatch for '+name)
      assert.match(entry.integrity ?? '', /^sha512-[A-Za-z0-9+/]{86}==$/, 'Missing integrity for '+name)
      pins[name] = version
    }
    assert.deepEqual(lock.packages[''][group], pkg[group], 'Stale root '+group)
  }
  return pins
}

export function checkContributions(table, issues) {
  const names = new Set(declarations.flatMap(d => d.names.map(name => d.module+':'+name)))
  const missing = new Set(issues)
  const seen = new Set()
  let units = 0
  const [header, ...rows] = table.trimEnd().split('\n')
  assert.equal(header, 'issue\tsha256\tinputs')
  for (const row of rows) {
    const [number, hash, inputs, extra] = row.split('\t')
    assert.ok(missing.delete(Number(number)), 'Unknown or duplicate slice '+number)
    assert.equal(extra, undefined, 'Extra column for slice '+number)
    assert.match(hash, /^[0-9a-f]{64}$/, 'Invalid digest for slice '+number)
    const list = inputs.split(',')
    assert.equal(list.length, new Set(list).size, 'Duplicate declaration in slice '+number)
    for (const name of list) {
      assert.ok(names.has(name), 'Unknown declaration '+name+' for slice '+number)
      units++
      seen.add(name)
    }
  }
  if (missing.size) throw Error('Missing slices '+[...missing].join(', '))
  return {slices:rows.length, units, distinct:seen.size}
}

export function fingerprint(files) {
  const rows = files.map(([path, bytes]) => {
    const text = /\.(?:[cm]?js|css|html|json|glsl|tsv|md)$/.test(path)
    const hash = digest(text ? bytes.toString('utf8').replaceAll('\r\n', '\n') : bytes)
    return hash+'  '+path+'\n'
  })
  return digest(rows.sort().join(''))
}

export function parseReport(text) {
  // Node's spec and TAP reporters have the same summary keys.
  const totals = []
  let summary
  for (const [, key, value] of text.matchAll(/^[ℹ#] (tests|pass|fail|cancelled|skipped|todo) (\d+)$/gm)) {
    if (key === 'tests') {
      if (summary) throw Error('Incomplete test summary')
      summary = {}
    }
    if (!summary || key in summary) throw Error('Invalid test summary')
    summary[key] = Number(value)
    if (key === 'todo') {
      const {tests, pass, fail, cancelled, skipped, todo} = summary
      assert.ok(tests > 0 && pass === tests && fail+cancelled+skipped+todo === 0, 'Tests incomplete or failing')
      totals.push(tests)
      summary = undefined
    }
  }
  assert.ok(totals.length && !summary, 'Missing test summary')
  return totals
}

export function checkProduction(text) {
  const manifest = /^[ℹ#] Chromium ([\d.]+), (\d+) scripts, JS manifest SHA-256 ([0-9a-f]{64})$/gm
  const builds = Array.from(text.matchAll(manifest), ([,chromium,count,sha256]) =>
    ({chromium,scripts:Number(count),sha256}))
  assert.equal(builds.length,2,'Expected two production manifests in test results')
  assert.ok(builds[0].scripts>0,'The production build is empty')
  assert.deepEqual(builds[1],builds[0],'Full and isolated build manifests differ')
  return builds[0]
}

function entries(directory) {
  return readdirSync(new URL(directory, root), {recursive:true, withFileTypes:true})
    .filter(entry => entry.isFile() && entry.name !== '.DS_Store')
    .map(entry => new URL(entry.name, pathToFileURL(entry.parentPath+'/')).href.slice(root.href.length))
}

const hashFiles = paths => fingerprint(paths.map(path => [path, readFileSync(new URL(path,root))]))

export function inputHashes() {
  const build = ['frontend/package.json','frontend/package-lock.json','frontend/vite.config.js','frontend/index.html',
    ...entries('frontend/src/'), ...entries('frontend/public/')]
  const suite = ['package.json','tools/standalone.test.mjs','docs/issues/reference/bundle-inventory.md',
    ...entries('frontend/tests/'), ...entries('frontend/tools/')]
  return {build:hashFiles(build), suite:hashFiles(suite)}
}

function verify() {
  const numbers = readdirSync(new URL('docs/issues/',root))
    .filter(name => /^\d{3}-.*\.md$/.test(name) && Number(name.slice(0,3)) >= 4 && Number(name.slice(0,3)) <= 126)
    .filter(name => read('docs/issues/'+name).includes('**Type:** Slice'))
    .map(name => Number(name.slice(0,3)))
  assert.equal(numbers.length,111,'Expected 111 recovery slices')
  const pins = checkPins(json('frontend/package.json'),json('frontend/package-lock.json'))
  const proposals = checkContributions(read('frontend/docs/contributions.tsv'),numbers)
  const results = read('frontend/docs/test-results.txt')
  const [legacy,frontend,standalone,...other] = parseReport(results)
  assert.ok(legacy && frontend && standalone && !other.length,'Expected legacy, frontend and isolated build tests')
  const production = checkProduction(results)
  const ledgers = ['bindings','exports','regions','contributions'].map(name=>'frontend/docs/'+name+'.tsv')
  return {pins, proposals, production, tests:{legacy,frontend,standalone}, sha256:{
    ...inputHashes(), ledgers:hashFiles(ledgers), results:digest(results)
  }}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = verify()
  const target = 'frontend/docs/evidence.json'
  if (process.argv.includes('--write')) {
    writeFileSync(new URL(target,root), JSON.stringify(report,null,2)+'\n')
  } else {
    assert.deepEqual(report,json(target),'The checkout and recorded comparison do not match')
  }
  console.log(report)
}
