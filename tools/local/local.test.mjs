// Traces to: L2-001, L2-043, L2-072
// Nothing here touches the real hosts file, keychain or launchd.
import assert from 'node:assert/strict'
import {execFileSync, spawn, spawnSync} from 'node:child_process'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
import {current, issue} from './certificate.mjs'
import {redirectHandler, siteHandler} from './server.mjs'
import {HOST, V4, V6, adminInstall, adminUninstall, agentPlist, anchorRules, daemonPlist, paths, withHosts, withoutHosts} from './settings.mjs'

const mac = {skip: process.platform !== 'darwin' && 'macOS only'}
const temp = t => {
  const dir = mkdtempSync(join(tmpdir(), 'rimlight-local-'))
  t.after(() => rmSync(dir, {recursive: true, force: true}))
  return dir
}
const listen = async (t, server) => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.closeAllConnections(); server.close() })
  return server.address().port
}

test('136 — the hosts file gains one block, keeps every other line and is restored exactly', () => {
  const before = '127.0.0.1 localhost\n# >>> fonti\n127.0.0.70 fonti.local\n# <<< fonti\n'
  const after = withHosts(before)
  assert.ok(after.startsWith(before))
  assert.match(after, new RegExp(`^${V4} ${HOST}$`, 'm'))
  assert.match(after, new RegExp(`^${V6} ${HOST}$`, 'm'))
  assert.equal(withHosts(after), after)
  assert.equal(withoutHosts(after), before)
  assert.equal(withoutHosts(after + '10.0.0.1 later\n'), before + '10.0.0.1 later\n')
})

test('136 — a conflicting name or a damaged block stops the install', () => {
  assert.throws(() => withHosts('10.0.0.5 RIMLIGHT.local # other\n'), /already names/)
  assert.doesNotThrow(() => withHosts('# 10.0.0.5 rimlight.local\n'))
  assert.throws(() => withoutHosts(withHosts('').replace('# <<< rimlight\n', '')), /end marker/)
})

test('136 — the forward covers only the RIMLIGHT addresses', () => {
  const rules = anchorRules().trim().split('\n')
  assert.equal(rules.length, 4)
  for (const rule of rules) assert.ok(rule.includes(` to ${V4} `) || rule.includes(` to ${V6} `), rule)
})

test('136 — the launchd files and administrator scripts are well formed', mac, t => {
  const where = paths("/Users/a & <b>")
  for (const text of [agentPlist(where, '/usr/local/bin/node'), daemonPlist(where)]) {
    execFileSync('/usr/bin/plutil', ['-lint', '-'], {input: text})
  }
  for (const script of [adminInstall(where, ''), adminUninstall(where, withHosts(''))]) {
    const {status, stderr} = spawnSync('/bin/sh', ['-n'], {input: script, encoding: 'utf8'})
    assert.equal(status, 0, stderr)
  }
})

test('136 — the server returns the site and nothing outside it', async t => {
  const dir = temp(t)
  const site = join(dir, 'site')
  mkdirSync(join(site, 'assets'), {recursive: true})
  writeFileSync(join(site, 'index.html'), '<title>RIMLIGHT</title>')
  writeFileSync(join(site, 'assets/a b.js'), 'export {}')
  writeFileSync(join(dir, 'secret.pem'), 'secret')
  symlinkSync(join(dir, 'secret.pem'), join(site, 'link.pem'))
  const port = await listen(t, http.createServer(siteHandler(site)))
  const get = (path, options = {}) => new Promise((resolve, reject) => {
    http.request({port, host: '127.0.0.1', path, ...options}, res => {
      let body = ''
      res.on('data', part => { body += part }).on('end', () => resolve({status: res.statusCode, headers: res.headers, body}))
    }).on('error', reject).end()
  })
  const home = await get('/?x=1')
  assert.equal(home.status, 200)
  assert.equal(home.body, '<title>RIMLIGHT</title>')
  assert.match(home.headers['content-type'], /text\/html/)
  assert.equal((await get('/', {headers: {'If-None-Match': home.headers.etag}})).status, 304)
  assert.match((await get('/assets/a%20b.js')).headers['content-type'], /javascript/)
  assert.equal((await get('/', {method: 'HEAD'})).body, '')
  assert.equal((await get('/', {method: 'POST'})).status, 405)
  for (const path of ['/../secret.pem', '/%2e%2e/secret.pem', '/..%2fsecret.pem', '/link.pem', '/assets', '/missing', '/%', '/%00']) {
    assert.equal((await get(path)).status, 404, path)
  }
})

test('136 — plain HTTP moves to HTTPS and keeps the path', async t => {
  const port = await listen(t, http.createServer(redirectHandler(HOST)))
  const res = await fetch(`http://127.0.0.1:${port}/a?b=1`, {redirect: 'manual'})
  assert.equal(res.status, 308)
  assert.equal(res.headers.get('location'), `https://${HOST}/a?b=1`)
})

test('136 — the certificate works for the game name and leaves no signing key behind', mac, async t => {
  const tls = join(temp(t), 'tls')
  assert.equal(current(tls), false)
  issue(tls)
  assert.equal(current(tls), true)
  assert.deepEqual(readdirSync(tls).sort(), ['ca.pem', 'cert.pem', 'key.pem'])
  const read = name => readFileSync(join(tls, name))
  const port = await listen(t, https.createServer({cert: read('cert.pem'), key: read('key.pem')}, (req, res) => res.end('ok')))
  const status = servername => new Promise((resolve, reject) => {
    https.get({host: '127.0.0.1', port, servername, ca: read('ca.pem'), agent: false}, res => { res.resume(); resolve(res.statusCode) }).on('error', reject)
  })
  assert.equal(await status(HOST), 200)
  await assert.rejects(status('other.local'), {code: 'ERR_TLS_CERT_ALTNAME_INVALID'})
})

const repo = fileURLToPath(new URL('../../', import.meta.url))
const lines = (child, pattern) => new Promise((resolve, reject) => {
  let output = ''
  const read = part => {
    output += part
    const match = output.match(pattern)
    if (match) resolve(match)
  }
  child.stdout.setEncoding('utf8').on('data', read)
  child.stderr.setEncoding('utf8').on('data', read)
  child.on('exit', () => reject(Error('The server stopped:\n' + output)))
})
const freePort = async () => {
  const server = http.createServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const {port} = server.address()
  await new Promise(resolve => server.close(resolve))
  return port
}
// Padded well past 48 bytes, the size at which ws stops unmasking in plain JavaScript.
const listRequest = JSON.stringify({t: 'list', pad: 'x'.repeat(500)})
const roomList = (url, options) => new Promise((resolve, reject) => {
  const {WebSocket} = createRequire(join(repo, 'frontend/package.json'))('ws')
  const socket = new WebSocket(url, options)
  socket.on('error', reject)
  socket.on('open', () => socket.send(listRequest))
  socket.on('close', () => reject(Error('The socket closed before the list arrived')))
  socket.on('message', data => {
    socket.close()
    resolve(JSON.parse(data))
  })
})

test('137 — the installed server answers for rooms using only the files beside it', mac, async t => {
  const built = spawnSync('npm', ['run', 'build:rooms'], {cwd: join(repo, 'frontend'), encoding: 'utf8'})
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const dir = temp(t)
  mkdirSync(join(dir, 'site'))
  issue(join(dir, 'tls'))
  copyFileSync(join(repo, 'tools/local/server.mjs'), join(dir, 'server.mjs'))
  copyFileSync(join(repo, 'frontend/dist-server/rooms.mjs'), join(dir, 'rooms.mjs'))
  const [httpsPort, httpPort] = [await freePort(), await freePort()]
  writeFileSync(join(dir, 'server.json'), JSON.stringify({host: HOST, httpsPort, httpPort}))
  const child = spawn(process.execPath, [join(dir, 'server.mjs')], {cwd: dir})
  t.after(() => child.kill())
  await lines(child, /RIMLIGHT is at/)
  const reply = await roomList(`wss://127.0.0.1:${httpsPort}/ws`,
    {ca: readFileSync(join(dir, 'tls/ca.pem')), servername: HOST, checkServerIdentity: () => undefined})
  assert.deepEqual(reply, {t: 'rooms', rooms: []})
})

test('137 — npm start serves the build and its rooms at one address', async t => {
  const built = spawnSync('npm', ['run', 'build'], {cwd: join(repo, 'frontend'), encoding: 'utf8'})
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const child = spawn('npm', ['start'], {cwd: repo, env: {...process.env, PORT: '0'}, detached: true})
  t.after(() => process.kill(-child.pid))
  const [, port] = await lines(child, /http:\/\/localhost:(\d+)\//)
  const page = await fetch(`http://127.0.0.1:${port}/`)
  assert.match(await page.text(), /RIMLIGHT/)
  assert.deepEqual(await roomList(`ws://127.0.0.1:${port}/ws`), {t: 'rooms', rooms: []})
})
