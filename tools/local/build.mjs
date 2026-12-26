// Installs the frontend's dependencies when the lockfile has changed, then builds frontend/dist
// and the room server that goes with it.
import {spawnSync} from 'node:child_process'
import {existsSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const frontend = fileURLToPath(new URL('../../frontend/', import.meta.url))
const npm = (...args) => {
  const {status, error} = spawnSync('npm', args, {cwd: frontend, stdio: 'inherit'})
  if (error) throw error
  if (status !== 0) process.exit(status ?? 1)
}

const installed = frontend + 'node_modules/.package-lock.json'
if (!existsSync(installed) || statSync(installed).mtimeMs < statSync(frontend + 'package-lock.json').mtimeMs) npm('ci')
npm('run', 'build')
npm('run', 'build:rooms')
