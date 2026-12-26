// The macOS commands the installer and uninstaller share.
import {spawnSync} from 'node:child_process'
import {AGENT, HOST} from './settings.mjs'

export function requireMac() {
  if (process.platform !== 'darwin') fail('The local install supports macOS only.')
  if (process.getuid() === 0) fail('Run this as yourself, not with sudo. macOS asks for an administrator when it needs one.')
}

export function fail(message) {
  console.error(message)
  process.exit(1)
}

export const attempt = (command, ...args) => spawnSync(command, args, {encoding: 'utf8'})

export function run(command, ...args) {
  const result = attempt(command, ...args)
  if (result.status !== 0) throw new Error(`${command} ${args[0]} failed: ${(result.stderr || result.error?.message || '').trim()}`)
  return result.stdout
}

/** Runs a shell script as root after the macOS administrator dialog. */
export function asAdministrator(script, prompt) {
  console.log('macOS is asking for an administrator password. ' + prompt)
  run('/usr/bin/osascript', '-e', 'on run argv',
    '-e', 'do shell script (item 1 of argv) with prompt (item 2 of argv) with administrator privileges',
    '-e', 'end run', script, prompt)
}

const service = `gui/${process.getuid?.()}/${AGENT}`

export async function stopAgent() {
  attempt('/bin/launchctl', 'bootout', service)
  // bootout returns before the job is gone, and a bootstrap in between fails.
  for (let i = 0; i < 50 && attempt('/bin/launchctl', 'print', service).status === 0; i++) await wait(100)
}

export const startAgent = plist => run('/bin/launchctl', 'bootstrap', `gui/${process.getuid()}`, plist)

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

export function distrust(tls) {
  const ca = tls + '/ca.pem'
  attempt('/usr/bin/security', 'remove-trusted-cert', ca)
  const print = attempt('/usr/bin/openssl', 'x509', '-in', ca, '-noout', '-fingerprint', '-sha1').stdout ?? ''
  const hash = print.split('=')[1]?.trim().replaceAll(':', '')
  if (hash) attempt('/usr/bin/security', 'delete-certificate', '-Z', hash)
}

export const trusted = tls =>
  attempt('/usr/bin/security', 'verify-cert', '-c', tls + '/cert.pem', '-s', HOST, '-p', 'ssl').status === 0
