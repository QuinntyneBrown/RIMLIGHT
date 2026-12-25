// Historical comparisons only. The client, build and standalone tests never call this.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export const revision = '1b9587cec2d701caa699486eba0984850add7e51'
const repo = fileURLToPath(new URL('../../../', import.meta.url))
let verified

function unpack(files) {
  const tree = revision + ':legacy'
  const env = {...process.env, GIT_NO_LAZY_FETCH:'1', GIT_NO_REPLACE_OBJECTS:'1'}
  let bytes
  try {
    // Read the exact bytes in one Git invocation, independent of checkout EOL settings.
    bytes = execFileSync('git', ['cat-file', '--batch'], {
      cwd:repo, env, windowsHide:true, maxBuffer:64 * 1024 * 1024,
      input:files.map(file => tree + '/' + file.path + '\n').join(''),
    })
  } catch (cause) {
    throw Error('The comparison suite needs Git history at ' + revision +
      ' or RIMLIGHT_REFERENCE pointing to an archived export.', {cause})
  }
  const dir = mkdtempSync(join(tmpdir(), 'rimlight-reference-'))
  process.once('exit', () => rmSync(dir, {recursive:true, force:true}))
  let offset = 0
  for (const {path, bytes:size} of files) {
    const end = bytes.indexOf(10, offset)
    const header = bytes.toString('ascii', offset, end)
    if (end < 0 || !header.endsWith(' blob ' + size)) {
      throw Error('Missing or changed historical file ' + path + ' at ' + revision +
        '. Use a full clone or set RIMLIGHT_REFERENCE to an archived export.')
    }
    if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(path) || path.split('/').includes('..')) {
      throw Error('Invalid reference path ' + path)
    }
    const output = join(dir, path)
    mkdirSync(dirname(output), {recursive:true})
    writeFileSync(output, bytes.subarray(end + 1, end + 1 + size), {flag:'wx'})
    offset = end + size + 2
  }
  return dir
}

export function referencePath() {
  if (verified) return verified
  const {files} = JSON.parse(readFileSync(new URL('manifest.json', import.meta.url)))
  const supplied = process.env.RIMLIGHT_REFERENCE
  const dir = supplied ? resolve(supplied) : unpack(files)
  for (const file of files) {
    const bytes = readFileSync(join(dir, file.path))
    if (createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
      throw Error('Reference drift in ' + file.path)
    }
  }
  // Node resolves symlinks in module URLs. The macOS temp folder is one, so resolve it here too.
  verified = realpathSync(dir)
  return verified
}
