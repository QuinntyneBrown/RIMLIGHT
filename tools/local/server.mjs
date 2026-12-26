// Serves the installed game and its rooms over HTTPS on loopback. The installer copies this file beside
// rooms.mjs, site/ and tls/, so it needs only Node.js and never reads the checkout.
import http from 'node:http'
import https from 'node:https'
import {createReadStream, readFileSync, realpathSync, statSync} from 'node:fs'
import {extname, join, sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.mp3': 'audio/mpeg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
}

/** Answers GET and HEAD from the site folder, and nothing outside it. */
export const siteHandler = site => (req, res) => {
  const refuse = status => res.writeHead(status, {'Content-Type': 'text/plain; charset=utf-8'}).end(http.STATUS_CODES[status])
  if (req.method !== 'GET' && req.method !== 'HEAD') return refuse(405)
  let file, info
  try {
    const path = decodeURIComponent(req.url.split('?')[0])
    const root = realpathSync(site)
    file = realpathSync(join(root, path.endsWith('/') ? path + 'index.html' : path))
    info = statSync(file)
    if (!file.startsWith(root + sep) || !info.isFile()) return refuse(404)
  } catch { return refuse(404) }
  const etag = `"${info.size.toString(16)}-${Math.trunc(info.mtimeMs).toString(16)}"`
  // Revalidate every file, so a reload after an install always shows the new build.
  const headers = {ETag: etag, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'}
  if (req.headers['if-none-match'] === etag) return res.writeHead(304, headers).end()
  res.writeHead(200, {...headers, 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': info.size})
  if (req.method === 'HEAD') return res.end()
  createReadStream(file).on('error', () => res.destroy()).pipe(res)
}

export const redirectHandler = host => (req, res) =>
  res.writeHead(308, {Location: `https://${host}${req.url.startsWith('/') ? req.url : '/'}`, 'Content-Length': 0}).end()

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const here = file => fileURLToPath(new URL(file, import.meta.url))
  const {host, httpsPort, httpPort} = JSON.parse(readFileSync(here('server.json'), 'utf8'))
  const tls = {cert: readFileSync(here('tls/cert.pem')), key: readFileSync(here('tls/key.pem'))}
  // Built from frontend/server. One room server answers both addresses.
  const {createRoomServer} = await import(new URL('rooms.mjs', import.meta.url))
  const rooms = createRoomServer()
  for (const address of ['127.0.0.1', '::1']) {
    https.createServer(tls, siteHandler(here('site'))).on('upgrade', rooms.upgrade).listen(httpsPort, address)
    http.createServer(redirectHandler(host)).listen(httpPort, address)
  }
  console.log(`${new Date().toISOString()} RIMLIGHT is at https://${host}/`)
}
