// Names, addresses and file contents shared by the local install, its server and its tests.
import {homedir} from 'node:os'
import {join} from 'node:path'

export const HOST = 'rimlight.local'
export const HTTPS_PORT = 4610
export const HTTP_PORT = 4611
// RIMLIGHT has its own loopback addresses, so it can answer on 443 beside anything else that uses that port.
export const V4 = '127.0.0.71'
export const V6 = 'fd72:696d:6c69::1'

export const AGENT = 'local.rimlight.serve'
export const DAEMON = 'local.rimlight.forward'

export const paths = (home = homedir()) => {
  const app = join(home, 'Library/Application Support/RIMLIGHT')
  return {
    app,
    site: join(app, 'site'),
    server: join(app, 'server.mjs'),
    rooms: join(app, 'rooms.mjs'),
    tls: join(app, 'tls'),
    log: join(home, 'Library/Logs/RIMLIGHT.log'),
    agent: join(home, 'Library/LaunchAgents', AGENT + '.plist'),
    keychain: join(home, 'Library/Keychains/login.keychain-db'),
    daemon: `/Library/LaunchDaemons/${DAEMON}.plist`,
    anchor: `/etc/pf.anchors/${DAEMON}`,
    hosts: '/etc/hosts',
  }
}

const START = '# >>> rimlight: added by npm run install:local, removed by npm run uninstall:local'
const END = '# <<< rimlight'

export function withoutHosts(text) {
  const start = text.indexOf(START)
  if (start < 0) return text
  const end = text.indexOf(END, start)
  if (end < 0) throw new Error('The rimlight block in the hosts file has no end marker. Fix it by hand first.')
  return text.slice(0, start) + text.slice(end + END.length).replace(/^\n/, '')
}

export function withHosts(text) {
  const rest = withoutHosts(text)
  const other = rest.split('\n').find(line => line.replace(/#.*/, '').toLowerCase().split(/\s+/).slice(1).includes(HOST))
  if (other) throw new Error(`The hosts file already names ${HOST}: ${other}`)
  // The IPv6 line matters: without it macOS asks the network for an AAAA record and stalls on .local names.
  return `${rest}${rest && !rest.endsWith('\n') ? '\n' : ''}${START}\n${V4} ${HOST}\n${V6} ${HOST}\n${END}\n`
}

export const anchorRules = () => [[443, HTTPS_PORT], [80, HTTP_PORT]].map(([from, to]) =>
  `rdr pass on lo0 inet proto tcp from any to ${V4} port ${from} -> 127.0.0.1 port ${to}\n` +
  `rdr pass on lo0 inet6 proto tcp from any to ${V6} port ${from} -> ::1 port ${to}\n`).join('')

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const plist = body => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
${body}
</dict></plist>
`
const args = list => `<key>ProgramArguments</key><array>${list.map(arg => `<string>${escape(arg)}</string>`).join('')}</array>`

export const agentPlist = (where, node) => plist(`<key>Label</key><string>${AGENT}</string>
${args([node, where.server])}
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>ThrottleInterval</key><integer>5</integer>
<key>StandardOutPath</key><string>${escape(where.log)}</string>
<key>StandardErrorPath</key><string>${escape(where.log)}</string>`)

// macOS forgets loopback aliases and pf rules at restart, so a small root job restores them. It runs once and exits.
// pf stays enabled while anyone holds a token; ours is kept until uninstall (or restart, which clears /var/run).
const TOKEN = '/var/run/rimlight.pf-token'
export const daemonPlist = where => plist(`<key>Label</key><string>${DAEMON}</string>
${args(['/bin/sh', '-c', [
    `/sbin/ifconfig lo0 alias ${V4} netmask 255.255.255.255`,
    `/sbin/ifconfig lo0 inet6 ${V6} prefixlen 128 alias`,
    `/sbin/pfctl -a com.apple/rimlight -f ${where.anchor}`,
    `[ -s ${TOKEN} ] || /sbin/pfctl -E 2>&1 | /usr/bin/awk '/Token/ {print $NF}' > ${TOKEN}`,
  ].join('; ')])}
<key>RunAtLoad</key><true/>`)

const write = (file, text) => `printf %s '${Buffer.from(text).toString('base64')}' | /usr/bin/base64 -D > '${file}'`

export const adminInstall = (where, hosts) => ['set -e',
  write(where.hosts, withHosts(hosts)),
  write(where.anchor, anchorRules()),
  write(where.daemon, daemonPlist(where)),
  `/usr/sbin/chown root:wheel '${where.anchor}' '${where.daemon}'`,
  `/bin/chmod 644 '${where.anchor}' '${where.daemon}'`,
  `/bin/launchctl bootout system/${DAEMON} 2>/dev/null || true`,
  `/bin/launchctl bootstrap system '${where.daemon}'`,
  '/usr/bin/dscacheutil -flushcache',
  '/usr/bin/killall -HUP mDNSResponder || true',
].join('\n')

export const adminUninstall = (where, hosts) => ['set -e',
  write(where.hosts, withoutHosts(hosts)),
  `/bin/launchctl bootout system/${DAEMON} 2>/dev/null || true`,
  '/sbin/pfctl -a com.apple/rimlight -F all 2>/dev/null || true',
  `[ ! -s ${TOKEN} ] || /sbin/pfctl -X "$(/bin/cat ${TOKEN})" 2>/dev/null || true`,
  `/sbin/ifconfig lo0 -alias ${V4} 2>/dev/null || true`,
  `/sbin/ifconfig lo0 inet6 ${V6} -alias 2>/dev/null || true`,
  `/bin/rm -f '${where.anchor}' '${where.daemon}' ${TOKEN}`,
  '/usr/bin/dscacheutil -flushcache',
  '/usr/bin/killall -HUP mDNSResponder || true',
].join('\n')
