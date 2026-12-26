// Installs frontend/dist at https://rimlight.local for this Mac user. Run `npm run install:local`, which builds first.
// Safe to repeat: administrator and trust dialogs appear only when something they cover has changed.
import {chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import https from 'node:https'
import {networkInterfaces} from 'node:os'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {current, issue} from './certificate.mjs'
import {
  HOST, HTTPS_PORT, HTTP_PORT, V4, V6, adminInstall, agentPlist, anchorRules, daemonPlist, paths, withHosts,
} from './settings.mjs'
import {asAdministrator, distrust, fail, requireMac, run, startAgent, stopAgent, trusted, wait} from './system.mjs'

requireMac()
const where = paths()
const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
const rooms = fileURLToPath(new URL('../../frontend/dist-server/rooms.mjs', import.meta.url))
const text = file => existsSync(file) ? readFileSync(file, 'utf8') : ''
if (!existsSync(join(dist, 'index.html')) || !existsSync(rooms)) fail('The build is missing. Run npm run install:local, which builds it.')

try {
  // 1. The certificate, and this account's trust in it.
  mkdirSync(where.app, {recursive: true})
  chmodSync(where.app, 0o700)
  if (!current(where.tls)) {
    distrust(where.tls)
    issue(where.tls)
  }
  if (!trusted(where.tls)) {
    console.log(`macOS is asking you to trust the certificate for ${HOST}.`)
    run('/usr/bin/security', 'add-trusted-cert', '-r', 'trustRoot', '-p', 'ssl', '-k', where.keychain, join(where.tls, 'ca.pem'))
  }

  // 2. The name and the port forward, which need an administrator.
  const hosts = text(where.hosts)
  const aliases = (networkInterfaces().lo0 ?? []).map(entry => entry.address)
  if (withHosts(hosts) !== hosts || text(where.anchor) !== anchorRules() || text(where.daemon) !== daemonPlist(where)
    || !aliases.includes(V4) || !aliases.includes(V6)) {
    asAdministrator(adminInstall(where, hosts), `RIMLIGHT wants to add ${HOST} to this Mac.`)
  }

  // 3. The game: copy beside the live folder, then swap.
  const next = where.site + '.next'
  rmSync(next, {recursive: true, force: true})
  cpSync(dist, next, {recursive: true})
  await stopAgent()
  rmSync(where.site, {recursive: true, force: true})
  renameSync(next, where.site)
  copyFileSync(fileURLToPath(new URL('server.mjs', import.meta.url)), where.server)
  copyFileSync(rooms, where.rooms)
  writeFileSync(join(where.app, 'server.json'), JSON.stringify({host: HOST, httpsPort: HTTPS_PORT, httpPort: HTTP_PORT}) + '\n')

  // 4. The server, now and at every login.
  mkdirSync(dirname(where.agent), {recursive: true})
  writeFileSync(where.agent, agentPlist(where, process.execPath))
  startAgent(where.agent)

  // 5. Proof: the address answers with this build, through the real name and port.
  const expected = readFileSync(join(dist, 'index.html'), 'utf8')
  let problem
  for (let i = 0; i < 40; i++) {
    try {
      if (await page() === expected) {
        console.log(`RIMLIGHT is installed at https://${HOST}/`)
        process.exit(0)
      }
      problem = 'it answered with a different page'
    } catch (error) { problem = error.message }
    await wait(250)
  }
  fail(`RIMLIGHT was installed, but https://${HOST}/ does not work: ${problem}. See ${where.log}.`)
} catch (error) { fail(`The install stopped: ${error.message}\nFix that and run npm run install:local again.`) }

function page() {
  return new Promise((resolve, reject) => {
    https.get(`https://${HOST}/`, {ca: readFileSync(join(where.tls, 'ca.pem')), agent: false, timeout: 5000}, res => {
      let body = ''
      res.setEncoding('utf8').on('data', part => { body += part }).on('end', () => resolve(body)).on('error', reject)
    }).on('timeout', function () { this.destroy(new Error('timed out')) }).on('error', reject)
  })
}
