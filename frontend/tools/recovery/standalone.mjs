// Rehearse the handoff without making the reference or the test harness available to Vite.
import {spawnSync} from 'node:child_process'
import {cpSync, mkdtempSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const frontend = fileURLToPath(new URL('../../', import.meta.url))
const npm = process.env.npm_execpath
if (!npm) throw Error('Use npm --prefix frontend run test:isolated')

function run(cwd, args, env = process.env) {
  const child = spawnSync(process.execPath, args, {cwd, env, stdio:'inherit'})
  if (child.error) throw child.error
  if (child.status !== 0) throw Error('Standalone check failed with '+(child.signal ?? child.status))
}

const isolated = mkdtempSync(join(tmpdir(), 'rimlight-isolated-'))
try {
  const inputs = ['package.json','package-lock.json','vite.config.js','index.html','public','src']
  for (const path of inputs) cpSync(join(frontend,path), join(isolated,path), {recursive:true})
  console.log('Clean standalone build inputs: '+readdirSync(isolated).sort().join(', '))
  run(isolated, [npm, 'ci', '--prefer-offline', '--no-audit', '--no-fund'])
  run(isolated, [npm, 'run', 'build'])
  // The harness stays in the original checkout. Only dist is mounted on the loopback server.
  const cases = readdirSync(join(frontend,'tests/standalone')).filter(file => file.endsWith('.test.mjs'))
  if (!cases.length) throw Error('No standalone tests found')
  run(frontend, ['--test','--test-concurrency=1',...cases.sort().map(file => 'tests/standalone/'+file)], {
    ...process.env, RIMLIGHT_DIST:join(isolated,'dist')
  })
} finally {
  rmSync(isolated, {recursive:true, force:true})
}
