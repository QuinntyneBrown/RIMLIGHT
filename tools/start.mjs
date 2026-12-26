// Serves the built game and its rooms to everybody who opens the printed address. Run
// `npm run build`, then `npm start`. See issue 137.
import {existsSync} from 'node:fs'
import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {fileURLToPath} from 'node:url'
import {createRoomServer} from '../frontend/server/rooms.js'
import {siteHandler} from './local/server.mjs'

const site = fileURLToPath(new URL('../frontend/dist', import.meta.url))
if (!existsSync(site + '/index.html')) {
  console.error('There is no build yet. Run npm run build first.')
  process.exit(1)
}

const server = http.createServer(siteHandler(site)).on('upgrade', createRoomServer().upgrade)
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'That port is taken. Set PORT to another one.' : error.message)
  process.exit(1)
})
server.listen(Number(process.env.PORT ?? 8080), () => {
  const {port} = server.address()
  const others = Object.values(networkInterfaces()).flat()
    .filter(entry => entry.family === 'IPv4' && !entry.internal)
    .map(entry => `  http://${entry.address}:${port}/`)
  console.log(`RIMLIGHT is at http://localhost:${port}/`)
  if (others.length) console.log(['Everybody else on your network opens one of these:', ...others].join('\n'))
})
