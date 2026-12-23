// Share one verified historical copy between test processes. The nested deployment
// tests also run independently via test:isolated without a reference or Git.
import {spawnSync} from 'node:child_process'
import {referencePath} from './fixture.mjs'

const result = spawnSync(process.execPath, [
  '--test', '--test-concurrency=1', ...process.argv.slice(2), 'tests/**/*.test.mjs',
], {
  env: {...process.env, RIMLIGHT_REFERENCE:referencePath()},
  stdio:'inherit',
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
