import {readFileSync} from 'node:fs'
import {libraries} from './libraries.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const manifest = JSON.parse(read('../reference/manifest.json'))
const modules = new Map(manifest.files.filter(f => f.path.endsWith('.js')).map(f =>
  [f.path.slice('assets/'.length,-12),f]))
const inventory = read('../../../docs/issues/reference/bundle-inventory.md')

// Parallel to the reviewed byte ranges. A colon marks an external dependency or retired build step.
const indexTargets = [
  'build:module-preload', 'npm:three', 'catalog/rules', 'catalog/moves',
  'catalog/validation', 'catalog/lookups', 'match/state', 'match/attributes',
  'match/ball/physics', 'match/context', 'match/movement', 'match/cpu/steering',
  'match/energy', 'match/possession', 'match/actions/tricks', 'match/actions/defense',
  'match/actions/shoot', 'match/actions/finish', 'match/actions/pass', 'match/actions/controls',
  'match/athletes', 'match/cpu/support', 'match/cpu/handler', 'match/ball/advance',
  'match/phases', 'match/commands', 'match/tick', 'npm:three/addons',
  'render/graphics', 'render/quality', 'input/bindings', 'input/gamepads',
  'input/router', 'audio/synthesis', 'audio/mixer', 'audio/music',
  'audio/score', 'audio/cues', 'audio/effects', 'audio/bank', 'audio/service',
  'build:dynamic-imports', 'motion/decoder', 'motion/load', 'online/protocol',
  'online/packets', 'online/host', 'online/prediction', 'online/connection',
  'online/transport', 'online/lobby', 'online/presence', 'online/socket',
  'online/carriers', 'match/session', 'presentation/focus', 'render/geometry',
  'presentation/camera', 'presentation/effects', 'animation/contacts',
  'animation/poses', 'animation/style', 'animation/gait', 'animation/body',
  'animation/finishes', 'animation/dribble', 'animation/constraints', 'animation/frame',
  'athletes/proportions', 'athletes/faces', 'athletes/skeleton', 'athletes/features',
  'athletes/clothing', 'athletes/surfaces', 'athletes/materials', 'athletes/accessories',
  'athletes/dynamics', 'athletes/hair', 'athletes/model', 'presentation/teams',
  'presentation/replay', 'presentation/live', 'courts/scene', 'npm:preact',
  'ui/navigation/focus', 'profile/options', 'ui/navigation/stack', 'campaign/season',
  'ui/icons', 'ui/hud/score', 'ui/hud/callouts', 'ui/hud/indicators',
  'ui/hud/commentary', 'ui/hud/statistics', 'ui/pause', 'ui/results', 'ui/hud/overlay',
  'ui/loading', 'gym/lesson', 'profile/storage', 'athletes/portraits', 'ui/shared',
  'ui/settings', 'ui/title', 'online/invites', 'ui/pickup/matchup', 'ui/pickup/draft',
  'ui/pickup/sides', 'ui/menu', 'ui/pickup/rules', 'locker/appearance',
  'ui/online', 'ui/gym', 'ui/locker/controls', 'ui/locker/roster', 'ui/locker/editor',
  'ui/afterhours', 'ui/routes', 'presentation/stage', 'app/frame', 'app/timing',
  'app/application', 'main', 'build:direct-module-exports'
]
const baseTargets = [
  'courts/shared/primitives', 'courts/shared/crowd', 'courts/shared/surfaces',
  'courts/shared/hoops', 'courts/shared/environment', 'build:direct-module-exports'
]
const sourceName = target => target.includes(':') ? target : target + '.js'
const owners = line => [...line.matchAll(/\[(\d{3})\]/g)].map(m => m[1])
const byModule = new Map()
export const regions = []
for (const [module, file] of modules) {
  const list = []
  byModule.set(module, list)
  if (module === 'index' || module === 'base') {
    const section = inventory.split(module === 'index' ? '## Entry module' : '## Court base')[1].split('\n## ')[0]
    const targets = module === 'index' ? indexTargets : baseTargets
    for (const m of section.matchAll(/^\| (\d+)–(\d+) \| `([^`]+)` \| (.*?) \| (.*)$/gm)) {
      list.push({module, start:+m[1], end:+m[2], first:m[3], purpose:m[4],
        issues:owners(m[5]), target:sourceName(targets[list.length])})
    }
    if (list.length !== targets.length) throw Error('Inventory changed for ' + module)
  } else {
    const packed = ['data','acts'].includes(module)
    const scene = Object.hasOwn(file.exports, 'build')
    const target = packed ? 'motion/data/' + (module === 'data' ? 'movement' : 'actions')
      : 'courts/' + (scene ? 'venues/' : 'props/') + module
    const line = inventory.split('\n').find(l => l.startsWith('| `' + file.path.slice(7) + '`'))
    list.push({module, start:0, end:file.bytes, purpose:file.role, issues:owners(line), target:sourceName(target)})
  }
  regions.push(...list)
}

export function checkCoverage(entries) {
  for (const [module, file] of modules) {
    let position = 0
    for (const region of entries.filter(r => r.module === module)) {
      if (region.start !== position || region.end <= position || !region.target || !region.issues.length)
        throw Error(module + ' missing or overlapping assignment at ' + position)
      position = region.end
    }
    if (position !== file.bytes) throw Error(module + ' incomplete at ' + position)
  }
}

export function targetOf({module, start, slot}) {
  // These variables are assigned by functions across a proposed split. Move their declarations
  // alongside all writes so other modules consume live ES exports without mutating imports.
  if (module === 'index') {
    // The inventory rounds to byte ranges. Co-locate initializers and their helpers to
    // avoid import cycles, especially when gamepad button sets read the keyboard map.
    if (slot >= 2047 && slot <= 2052) return 'audio/parameters.js'
    if (slot >= 2053 && slot <= 2061) return 'audio/pieces.js'
    if (slot >= 2062 && slot <= 2074) return 'audio/playlist.js'
    if (slot >= 2075 && slot <= 2084) return 'audio/chants.js'
    if (slot >= 2085 && slot <= 2097) return 'audio/accompaniment.js'
    if (slot >= 2136 && slot <= 2159) return 'audio/notation.js'
    if (slot >= 2160 && slot <= 2176) return 'audio/parts.js'
    if (slot >= 2177 && slot <= 2216) return 'audio/scores.js'
    if (slot >= 2237 && slot <= 2269) return 'audio/impacts.js'
    if (slot >= 2270 && slot <= 2277) return 'audio/shots.js'
    if (slot >= 2278 && slot <= 2280) return 'audio/soundscapes.js'
    if (slot >= 2281 && slot <= 2299) return 'audio/kits.js'
    if (slot >= 2300 && slot <= 2303) return 'audio/player.js'
    if (slot >= 2304 && slot <= 2306) return 'audio/audience.js'
    if (slot >= 2307 && slot <= 2309) return 'audio/location.js'
    if (slot === 2310) return 'audio/voices.js'
    if (slot >= 2323 && slot <= 2343) return 'audio/turntable.js'
    if (slot >= 2344 && slot <= 2374) return 'audio/instruments.js'
    if (slot >= 2375 && slot <= 2378) return 'audio/loop.js'
    if (slot >= 2379 && slot <= 2407) return 'audio/signals.js'
    if (slot >= 2408 && slot <= 2416) return 'audio/powers.js'
    if (slot >= 2885 && slot <= 2886) return 'presentation/spring.js'
    if (slot >= 2887 && slot <= 2914) return 'presentation/lens.js'
    if (slot >= 2917 && slot <= 2927) return 'presentation/lens.js'
    if (slot >= 2928 && slot <= 2935) return 'presentation/highlights.js'
    if (slot === 2936) return 'presentation/floor-overlays.js'
    if (slot >= 2937 && slot <= 2954) return 'presentation/chalk.js'
    if (slot >= 2955 && slot <= 2964) return 'presentation/effect-pool.js'
    if (slot >= 2965 && slot <= 2973) return 'presentation/prints.js'
    if (slot >= 2974 && slot <= 2979) return 'presentation/stamps.js'
    if (slot >= 2980 && slot <= 2988) return 'presentation/ribbons.js'
    if (slot >= 2989 && slot <= 2992) return 'presentation/particles.js'
    if (slot >= 2993 && slot <= 2997) return 'presentation/bolts.js'
    if (slot >= 2998 && slot <= 3010) return 'presentation/field.js'
    if (slot >= 3011 && slot <= 3019) return 'presentation/markers.js'
    if (slot >= 3020 && slot <= 3022) return 'presentation/powers.js'
    if (slot >= 3023 && slot <= 3032) return 'presentation/impact.js'
    if (slot >= 3033 && slot <= 3036) return 'render/toon.js'
    if (slot >= 3037 && slot <= 3044) return 'presentation/ball.js'
    if (slot >= 5709 && slot <= 5716) return 'presentation/warmup.js'
    if (slot >= 6578 && slot <= 6579) return 'app/timing.js'
    if (slot >= 5891 && slot <= 5895) return 'ui/hud/dom.js'
    if (slot >= 5896 && slot <= 5903) return 'ui/hud/palette.js'
    if (slot >= 5904 && slot <= 5912) return 'ui/hud/teams.js'
    if (slot >= 5913 && slot <= 5921) return 'ui/hud/glyphs.js'
    if (slot >= 5922 && slot <= 5924) return 'ui/hud/specials.js'
    if (slot >= 5925 && slot <= 5931) return 'ui/hud/tube.js'
    if (slot >= 5932 && slot <= 5957) return 'ui/hud/typography.js'
    if (slot >= 5958 && slot <= 5961) return 'ui/hud/ink.js'
    if (slot >= 5972 && slot <= 5977) return 'ui/hud/layout.js'
    if (slot >= 5978 && slot <= 5985) return 'ui/hud/lines.js'
    if (slot >= 5986 && slot <= 5998) return 'ui/hud/paint.js'
    if (slot >= 5999 && slot <= 6014) return 'ui/hud/cards.js'
    if (slot >= 6015 && slot <= 6022) return 'ui/hud/combo.js'
    if (slot >= 6023 && slot <= 6031) return 'ui/hud/phrases.js'
    if (slot >= 6048 && slot <= 6059) return 'ui/hud/hints.js'
    if (slot >= 6060 && slot <= 6064) return 'ui/hud/rivalries.js'
    if (slot >= 6065 && slot <= 6075) return 'ui/hud/scripts.js'
    if (slot >= 6085 && slot <= 6089) return 'ui/hud/history.js'
    if (slot >= 6090 && slot <= 6103) return 'ui/hud/speech.js'
    if (slot >= 6104 && slot <= 6108) return 'ui/hud/introduction.js'
    if (slot >= 6109 && slot <= 6113) return 'ui/hud/highlights.js'
    if (slot >= 6210 && slot <= 6220) return 'ui/hud/lesson.js'
    if (slot >= 6221 && slot <= 6233) return 'ui/hud/director.js'
    if (slot === 1003 || slot === 1004) return 'match/config.js'
    if (slot === 1162) return 'match/context.js'
    if (slot === 1254 || slot === 1255) return 'match/possession.js'
    if (slot >= 1353 && slot <= 1357) return 'match/actions/shoot.js'
    if (slot >= 1477 && slot <= 1479) return 'match/actions/specials.js'
    if (slot === 1408 || slot === 1409 || slot === 1410) return "match/actions/shoot.js"
    if (slot === 1403 || slot === 1404) return 'match/actions/finish.js'
    if (slot >= 1508 && slot <= 1536) return 'match/cpu/evaluation.js'
    if (slot === 1537 || slot === 1538) return 'match/cpu/support.js'
    if (slot >= 1566 && slot <= 1569) return 'match/cpu/handler.js'
    if (slot >= 1660 && slot <= 1662) return 'match/phases.js'
    if (slot >= 1673 && slot <= 1677) return 'match/controls.js'
    if (slot === 1838) return 'input/bindings.js'
    if (slot >= 1977 && slot <= 1998) return 'audio/percussion.js'
    if (slot >= 1999 && slot <= 2014) return 'audio/crowd.js'
    if (slot >= 2015 && slot <= 2028) return 'audio/ambience.js'
    if (slot >= 2029 && slot <= 2043) return 'audio/parameters.js'
    if (slot === 2046) return 'audio/mixer.js'
    if (slot === 2134 || slot === 2135) return 'audio/music.js'
    if (slot === 2235 || slot === 2236) return 'audio/score.js'
    if (slot >= 2603 && slot <= 2610) return 'motion/decoder.js'
    if (slot >= 4806 && slot <= 4819) return 'athletes/rig.js'
    if (slot >= 4870 && slot <= 4927) return 'animation/parameters.js'
    if (slot === 5623) return 'athletes/hair.js'
    if (slot >= 5641 && slot <= 5666) return 'athletes/paint.js'
    if (slot >= 5674 && slot <= 5684) return 'athletes/portrait-renderer.js'
    if (slot >= 5685 && slot <= 5690) return 'athletes/pool.js'
    if (slot === 6059) return 'ui/hud/indicators.js'
    if (slot === 6578 || slot === 6579) return 'app/application.js'
    if (slot === 2421 || slot === 2422) return 'audio/worker.js'
    if (slot === 2423) return 'audio/worker-factory.js'
    if (slot === 2815) return 'online/interval-worker.js'
    if (slot === 2816) return 'online/timer.js'
    if (slot === 5724 || slot === 5725) return 'courts/load.js'
    if (slot >= 2592 && slot <= 2594) return 'motion/load.js'
    if (slot >= 6370 && slot <= 6372) return 'ui/pickup/sides.js'
    if (slot >= 847 && slot <= 865) return 'match/math.js'
    if (slot >= 866 && slot <= 870) return 'catalog/courts.js'
    if (slot >= 871 && slot <= 888) return 'catalog/roster.js'
  }
  return byModule.get(module).find(r => start >= r.start && start < r.end)?.target
}

export function resolveBinding(module, symbol) {
  const link = modules.get(module).links[symbol]
  if (link) {
    const [other, alias] = link
    const original = modules.get(other).exports[alias]
    if (!original) throw Error('Unresolved alias ' + other + '.' + alias)
    return resolveBinding(other, original)
  }
  if (module === 'index') {
    for (const [library, names] of Object.entries(libraries))
      if (Object.hasOwn(names, symbol)) return {module, symbol, library, name:names[symbol]}
  }
  return {module, symbol}
}
