// One certificate for rimlight.local, signed by an authority whose key is destroyed as soon as it has signed.
// Trusting that authority therefore trusts this certificate and can never vouch for another site.
import {mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {HOST} from './settings.mjs'
import {attempt, run} from './system.mjs'

const openssl = (...args) => run('/usr/bin/openssl', ...args)

/** True while the certificate is present and good for another 30 days. */
export const current = tls =>
  attempt('/usr/bin/openssl', 'x509', '-in', join(tls, 'cert.pem'), '-noout', '-checkend', String(30 * 86400)).status === 0

export function issue(tls) {
  mkdirSync(dirname(tls), {recursive: true})
  const work = mkdtempSync(tls + '.')
  const file = name => join(work, name)
  try {
    writeFileSync(file('ca.cnf'), `[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=v3\n[dn]\nCN=RIMLIGHT local (${HOST})\n[v3]
basicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign\nsubjectKeyIdentifier=hash\nnameConstraints=critical,permitted;DNS:${HOST}\n`)
    writeFileSync(file('leaf.ext'), `basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth\nsubjectAltName=DNS:${HOST}\n`)
    // 825 days is the longest validity macOS accepts for a server certificate.
    openssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', '825', '-config', file('ca.cnf'), '-keyout', file('ca-key.pem'), '-out', file('ca.pem'))
    openssl('req', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-subj', `/CN=${HOST}`, '-keyout', file('key.pem'), '-out', file('leaf.csr'))
    openssl('x509', '-req', '-sha256', '-days', '825', '-in', file('leaf.csr'), '-CA', file('ca.pem'), '-CAkey', file('ca-key.pem'),
      '-set_serial', String(Date.now()), '-extfile', file('leaf.ext'), '-out', file('cert.pem'))
    for (const name of ['ca-key.pem', 'ca.cnf', 'leaf.ext', 'leaf.csr']) rmSync(file(name))
    rmSync(tls, {recursive: true, force: true})
    renameSync(work, tls)
  } finally {
    rmSync(work, {recursive: true, force: true})
  }
}
