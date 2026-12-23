import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { referencePath, revision } from '../../frontend/tools/reference/fixture.mjs'

const base = '.cache/design'
const folder = base + '/port'
const read = (path) => readFileSync(path, 'utf8')
const artwork = {}
const patterns = {}
const counts = new Map()
const chunks = (markup) => markup.split(/(?=<div class="(?:co |hud-lane|ps |in-|hud |pp |hs |rs ))/)
for (const file of readdirSync(base + '/states').filter((f) => f.startsWith('live-'))) {
  for (const part of chunks(JSON.parse(read(base + '/states/' + file)).html)) {
    if (part.length > 700) counts.set(part, (counts.get(part) || 0) + 1)
  }
}
mkdirSync(folder, { recursive: true })
const all = []
// The browser compositor can paint one frame before the animation clock
// reports completion. These offsets reproduce the photographed keyframes.
const cardTime = {
  pier: 316,
  glasshouse: 316,
  morro: 350,
  mirage: 350,
  underline: 367,
  nineclouds: 367,
  lantern: 367,
}
for (const file of readdirSync(base + '/states')) {
  const { description, ...scene } = JSON.parse(read(base + '/states/' + file))
  if (scene.slug.startsWith('local-court-')) {
    const time = cardTime[scene.slug.slice('local-court-'.length)]
    for (const m of scene.motion) if (m.name === 'lamp-on' && time) m.time = time
  }
  if (scene.slug === 'local-ending-key') {
    for (const m of scene.motion) if (m.name === 'fade-in') m.time = 0
  }
  if (scene.slug.startsWith('live-')) {
    scene.html = chunks(scene.html)
      .map((part) => {
        if ((counts.get(part) || 0) < 3) return part
        const key = createHash('sha256').update(part).digest('hex').slice(0, 16)
        patterns[key] = part
        return '@@' + key + '@@'
      })
      .join('')
  }
  for (const m of scene.motion)
    if (m.timing) {
      const { duration, delay, endDelay, iterations, iterationStart, easing, direction, fill } = m.timing
      m.timing = { duration, delay, endDelay, iterations, iterationStart, easing, direction, fill }
      for (const frame of m.frames) delete frame.computedOffset
    }
  // Keep readable markup for editing. Deduplicate the long SVG paths and textures.
  scene.html = scene.html.replace(
    /data:image\/[\w+.-]+;base64,[A-Za-z0-9+/=]{128,}|(?<= d=")[^"]{420,}/g,
    (source) => {
      const key = createHash('sha256').update(source).digest('hex').slice(0, 16)
      artwork[key] = source
      return '@@' + key + '@@'
    },
  )
  const { slug, title, width, height } = scene
  all.push({ slug, title, width, height })
  writeFileSync(
    folder + '/' + slug + '.tsx',
    `import React from 'react'
import { Screen, type Scene } from '@shared/rimlight/Screen'

export const args = { animate: false }
export const argTypes = { animate: { control: 'boolean' } }
type Props = Partial<typeof args> & { navigate?: (key: string) => void }

const scene: Scene = ${JSON.stringify(scene, null, 2)}

export default function View({animate=false,navigate}:Props) {
  return <Screen scene={scene} animate={animate} navigate={navigate}/>
}
`,
  )
}
const head = execFileSync('git', ['log', '-1', '--format=%H', '--', 'docs/design-catalog/stages'], {
  encoding: 'utf8',
}).trim()
const raw = 'https://raw.githubusercontent.com/QuinntyneBrown/RIMLIGHT/'
const ref = referencePath()
const css =
  read(join(ref, 'index.html')).split('<style>')[1].split('</style>')[0] +
  read(join(ref, 'assets/index-D04asImT.css')).replaceAll('url(./', 'url(' + raw + revision + '/legacy/assets/')
const textures = read(base + '/textures.json')
const code = `import {patterns} from './patterns'
export const styles=${JSON.stringify(css)}
export const assets='${raw + head}'
export const reference='${raw + revision}/legacy/'
export const textures: Record<string,string>=${textures}
export const artwork: Record<string,string>={...patterns,...${JSON.stringify(artwork)}}
`
writeFileSync(folder + '/artwork.ts', code)
writeFileSync(
  folder + '/patterns.ts',
  'export const patterns:Record<string,string>=' + JSON.stringify(patterns),
)
writeFileSync(folder + '/all.json', JSON.stringify(all))
console.log(
  all.length,
  code.length,
  Math.max(...all.map(({ slug }) => read(folder + '/' + slug + '.tsx').length)),
)
