// Removes everything install.mjs added. Saved profiles stay in the browser.
import {existsSync, readFileSync, rmSync} from 'node:fs'
import {adminUninstall, paths, withoutHosts} from './settings.mjs'
import {asAdministrator, distrust, fail, requireMac, stopAgent} from './system.mjs'

requireMac()
const where = paths()
try {
  const hosts = readFileSync(where.hosts, 'utf8')
  if (withoutHosts(hosts) !== hosts || existsSync(where.anchor) || existsSync(where.daemon)) {
    asAdministrator(adminUninstall(where, hosts), 'RIMLIGHT wants to remove its local address from this Mac.')
  }
  await stopAgent()
  if (existsSync(where.tls)) distrust(where.tls)
  for (const path of [where.agent, where.app, where.log]) rmSync(path, {recursive: true, force: true})
  console.log('RIMLIGHT is uninstalled.')
} catch (error) { fail(`The uninstall stopped: ${error.message}`) }
