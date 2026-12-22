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
    if (slot >= 6124 && slot <= 6125) return 'ui/shared/styles.js'
    if (slot >= 6126 && slot <= 6128) return 'ui/shared/controls.js'
    if (slot >= 6129 && slot <= 6131) return 'ui/shared/options.js'
    if (slot >= 6132 && slot <= 6133) return 'ui/shared/tabs.js'
    if (slot >= 6134 && slot <= 6137) return 'ui/shared/ratings.js'
    if (slot >= 6138 && slot <= 6139) return 'ui/shared/athletes.js'
    if (slot === 6140) return 'ui/shared/counter.js'
    if (slot === 6141) return 'ui/shared/confirmation.js'
    if (slot >= 6142 && slot <= 6143) return 'ui/shared/words.js'
    if (slot >= 6144 && slot <= 6148) return 'ui/music/playback.js'
    if (slot >= 6149 && slot <= 6152) return 'ui/music/credits.js'
    if (slot === 6153) return 'ui/match/pause/actions.js'
    if (slot >= 6154 && slot <= 6159) return 'ui/match/pause/moves.js'
    if (slot >= 6160 && slot <= 6161) return 'ui/match/pause/overlay.js'
    if (slot >= 6162 && slot <= 6164) return 'ui/match/pause/reasons.js'
    if (slot >= 6165 && slot <= 6167) return 'ui/match/pause/settings.js'
    if (slot >= 6168 && slot <= 6169) return 'ui/match/pause/menu.js'
    if (slot >= 6170 && slot <= 6179) return 'ui/hud/commentary-banner.js'
    if (slot === 6180) return 'ui/hud/high-stakes.js'
    if (slot >= 6181 && slot <= 6197) return 'ui/match/results/stories.js'
    if (slot >= 6198 && slot <= 6201) return 'ui/match/results/bill.js'
    if (slot >= 6202 && slot <= 6204) return 'ui/match/results/choices.js'
    if (slot >= 6205 && slot <= 6206) return 'ui/match/results/front.js'
    if (slot >= 6207 && slot <= 6209) return 'ui/match/results/screen.js'
    if (slot >= 5839 && slot <= 5846) return 'modes/pickup/difficulty.js'
    if (slot === 5847) return 'modes/pickup/rules.js'
    if (slot >= 5848 && slot <= 5849) return 'profile/options.js'
    if (slot >= 5850 && slot <= 5851) return 'modes/pickup/difficulty.js'
    if (slot === 5852) return 'modes/pickup/rules.js'
    if (slot === 5853) return 'modes/pickup/setup.js'
    if (slot >= 5854 && slot <= 5855) return 'modes/gym/practice.js'
    if (slot === 5856) return 'modes/pickup/setup.js'
    if (slot === 5857) return 'modes/pickup/difficulty.js'
    if (slot >= 6347 && slot <= 6352) return 'modes/pickup/draft/rivalry.js'
    if (slot >= 6353 && slot <= 6358) return 'modes/pickup/draft/order.js'
    if (slot >= 6359 && slot <= 6361) return 'modes/pickup/draft/computer.js'
    if (slot >= 6362 && slot <= 6363) return 'modes/pickup/draft/screen.js'
    if (slot === 6364) return 'modes/pickup/limits.js'
    if (slot === 6365) return 'modes/pickup/draft/screen.js'
    if (slot === 6366) return 'modes/pickup/draft/order.js'
    if (slot === 6367) return 'modes/pickup/draft/compare.js'
    if (slot === 6368) return 'modes/pickup/limits.js'
    if (slot >= 6369 && slot <= 6374) return 'modes/pickup/seats.js'
    if (slot >= 6377 && slot <= 6380) return 'modes/pickup/rules-panel.js'
    if (slot >= 6381 && slot <= 6382) return 'modes/pickup/courts.js'
    if (slot === 6383) return 'ui/shared/picker.js'
    if (slot === 6384) return 'modes/locker/customs.js'
    if (slot >= 6385 && slot <= 6391) return 'modes/creator/draft/colors.js'
    if (slot >= 6392 && slot <= 6395) return 'modes/creator/draft/options.js'
    if (slot === 6396) return 'modes/creator/draft/accessories.js'
    if (slot >= 6397 && slot <= 6398) return 'modes/creator/draft/presets.js'
    if (slot >= 6399 && slot <= 6400) return 'modes/locker/customs.js'
    if (slot >= 6401 && slot <= 6403) return 'modes/creator/draft/presets.js'
    if (slot >= 6404 && slot <= 6420) return 'modes/creator/draft/style.js'
    if (slot >= 6421 && slot <= 6426) return 'modes/creator/draft/accessories.js'
    if (slot >= 6427 && slot <= 6440) return 'modes/creator/draft/themes.js'
    if (slot === 6441) return 'modes/creator/draft/random.js'
    if (slot >= 6442 && slot <= 6448) return 'modes/creator/draft/roll.js'
    if (slot >= 6473 && slot <= 6482) return 'modes/creator/controls.js'
    if (slot === 6483) return 'modes/creator/appearance.js'
    if (slot >= 6484 && slot <= 6486) return 'modes/locker/selection.js'
    if (slot >= 6487 && slot <= 6488) return 'modes/locker/people.js'
    if (slot >= 6489 && slot <= 6490) return 'modes/locker/card.js'
    if (slot === 6491) return 'modes/locker/crews.js'
    if (slot === 6492) return 'modes/locker/numbers.js'
    if (slot >= 6493 && slot <= 6500) return 'modes/creator/sections.js'
    if (slot === 6501) return 'modes/creator/editor.js'
    if (slot >= 6502 && slot <= 6503) return 'modes/creator/accessories.js'
    if (slot === 6504) return 'modes/creator/perks.js'
    if (slot === 6296) return 'ui/shared/slab.js'
    if (slot >= 6297 && slot <= 6299) return 'ui/shared/roster-wall.js'
    if (slot >= 6300 && slot <= 6304) return 'ui/shared/player.js'
    if (slot === 6305) return 'ui/shared/compare.js'
    if (slot === 6306) return 'ui/shared/roster-wall.js'
    if (slot >= 6307 && slot <= 6310) return 'ui/shared/entry.js'
    if (slot >= 6264 && slot <= 6273) return 'modes/gym/lesson.js'
    if (slot >= 6459 && slot <= 6465) return 'modes/gym/moves.js'
    if (slot >= 6466 && slot <= 6469) return 'modes/gym/guide.js'
    if (slot >= 6470 && slot <= 6472) return 'modes/gym/screen.js'
    if (slot >= 5859 && slot <= 5867) return 'modes/afterhours/map/tiers.js'
    if (slot >= 5868 && slot <= 5870) return 'modes/afterhours/challenge.js'
    if (slot >= 5871 && slot <= 5873) return 'modes/afterhours/squad.js'
    if (slot >= 5874 && slot <= 5877) return 'modes/afterhours/challenge.js'
    if (slot >= 5878 && slot <= 5879) return 'modes/afterhours/stories.js'
    if (slot >= 6505 && slot <= 6516) return 'modes/afterhours/map/layout.js'
    if (slot === 6517) return 'modes/afterhours/map/renderer.js'
    if (slot >= 6518 && slot <= 6523) return 'modes/afterhours/map/canvas.js'
    if (slot >= 6524 && slot <= 6525) return 'modes/afterhours/map/screen.js'
    if (slot >= 6526 && slot <= 6527) return 'modes/afterhours/start.js'
    if (slot === 6528) return 'modes/afterhours/lineup.js'
    if (slot === 6529) return 'modes/afterhours/recruit.js'
    if (slot >= 6530 && slot <= 6531) return 'modes/afterhours/ending.js'
    if (slot >= 2611 && slot <= 2613) return 'online/protocol/timeouts.js'
    if (slot >= 2614 && slot <= 2619) return 'online/protocol/game.js'
    if (slot >= 2620 && slot <= 2633) return 'online/protocol/fields.js'
    if (slot === 2634) return 'online/protocol/rules.js'
    if (slot >= 2635 && slot <= 2638) return 'online/protocol/requests.js'
    if (slot === 2639) return 'online/protocol/json.js'
    if (slot >= 2640 && slot <= 2648) return 'online/protocol/lobby.js'
    if (slot >= 2649 && slot <= 2652) return 'online/protocol/responses.js'
    if (slot >= 2653 && slot <= 2661) return 'online/protocol/resume.js'
    if (slot >= 2662 && slot <= 2667) return 'online/codec/format.js'
    if (slot >= 2668 && slot <= 2677) return 'online/codec/snapshots.js'
    if (slot >= 2678 && slot <= 2679) return 'online/codec/inputs.js'
    if (slot >= 2680 && slot <= 2693) return 'online/host/timing.js'
    if (slot === 2694) return 'online/host/inputs.js'
    if (slot === 2695) return 'online/host/session.js'
    if (slot >= 2696 && slot <= 2710) return 'online/client/clock.js'
    if (slot >= 2711 && slot <= 2714) return 'online/client/events.js'
    if (slot >= 2715 && slot <= 2721) return 'online/client/interpolate.js'
    if (slot >= 2722 && slot <= 2738) return 'online/client/session.js'
    if (slot >= 2739 && slot <= 2750) return 'online/client/connection.js'
    if (slot === 2751) return 'online/client/lobby.js'
    if (slot >= 2752 && slot <= 2763) return 'online/page/chunks.js'
    if (slot >= 2764 && slot <= 2776) return 'online/page/headers.js'
    if (slot === 2777) return 'online/page/guest.js'
    if (slot >= 2778 && slot <= 2789) return 'online/host/limits.js'
    if (slot === 2790) return 'online/host/lobby.js'
    if (slot >= 2791 && slot <= 2797) return 'online/page/host.js'
    if (slot >= 2798 && slot <= 2813) return 'online/page/channel.js'
    if (slot === 2814) return 'online/page/carrier.js'
    if (slot >= 2817 && slot <= 2821) return 'online/transports/socket.js'
    if (slot >= 2822 && slot <= 2829) return 'online/transports/discovery.js'
    if (slot >= 2830 && slot <= 2831) return 'online/client/visit.js'
    if (slot === 2832) return 'online/transports/client.js'
    if (slot >= 6449 && slot <= 6452) return 'ui/online/directory/screen.js'
    if (slot >= 6453 && slot <= 6457) return 'ui/online/lobby/screen.js'
    if (slot === 6458) return 'ui/online/lobby/court-picker.js'
    if (slot >= 3048 && slot <= 3051) return 'animation/beats.js'
    if (slot >= 3052 && slot <= 3057) return 'animation/recorded.js'
    if (slot >= 3058 && slot <= 3073) return 'animation/foot-limits.js'
    if (slot >= 3074 && slot <= 3091) return 'animation/steps.js'
    if (slot >= 5880 && slot <= 5882) return 'ui/shared/icons.js'
    if (slot >= 5883 && slot <= 5887) return 'ui/shared/halftone.js'
    if (slot >= 5888 && slot <= 5890) return 'ui/shared/elements.js'
    if (slot >= 6236 && slot <= 6239) return 'ui/shared/court-preview.js'
    if (slot === 6240) return 'ui/shared/fitted.js'
    if (slot >= 6241 && slot <= 6250) return 'ui/shared/wordmark.js'
    if (slot >= 6251 && slot <= 6257) return 'ui/loading/notices.js'
    if (slot >= 6258 && slot <= 6259) return 'ui/loading/progress.js'
    if (slot >= 6260 && slot <= 6261) return 'ui/loading/posters.js'
    if (slot >= 6262 && slot <= 6263) return 'ui/loading/screen.js'
    if (slot >= 6311 && slot <= 6317) return 'ui/settings/controller.js'
    if (slot >= 6375 && slot <= 6376) return 'ui/menu.js'
    if (slot >= 6540 && slot <= 6542) return 'presentation/images.js'
    if (slot >= 6543 && slot <= 6544) return 'presentation/backdrop.js'
    if (slot >= 6545 && slot <= 6549) return 'presentation/studio-materials.js'
    if (slot >= 6550 && slot <= 6555) return 'presentation/studio.js'
    if (slot >= 6556 && slot <= 6566) return 'presentation/stage-limits.js'
    if (slot >= 6567 && slot <= 6570) return 'presentation/stage-athlete.js'
    if (slot >= 3433 && slot <= 3465) return 'animation/idle.js'
    if (slot >= 3466 && slot <= 3483) return 'animation/variation.js'
    if (slot >= 3484 && slot <= 3491) return 'animation/gestures.js'
    if (slot >= 3492 && slot <= 3496) return 'animation/rest.js'
    if (slot >= 3497 && slot <= 3531) return 'animation/matcher.js'
    if (slot >= 3532 && slot <= 3556) return 'animation/locomotion-pose.js'
    if (slot === 3557) return 'animation/state.js'
    if (slot >= 3558 && slot <= 3560) return 'animation/selection.js'
    if (slot >= 3561 && slot <= 3572) return 'animation/dribbling/recordings.js'
    if (slot >= 3573 && slot <= 3582) return 'animation/dribbling/patterns.js'
    if (slot >= 3583 && slot <= 3592) return 'animation/dribbling/bases.js'
    if (slot >= 3593 && slot <= 3598) return 'animation/dribbling/standing.js'
    if (slot >= 3599 && slot <= 3600) return 'animation/dribbling/running.js'
    if (slot >= 3601 && slot <= 3602) return 'animation/dribbling/shield.js'
    if (slot >= 3603 && slot <= 3606) return 'animation/dribbling/holds.js'
    if (slot >= 3607 && slot <= 3613) return 'animation/dribbling/sequence.js'
    if (slot >= 3614 && slot <= 3617) return 'animation/dribbling/mixer.js'
    if (slot >= 3618 && slot <= 3649) return 'animation/secondary.js'
    if (slot >= 3650 && slot <= 3668) return 'animation/gaze.js'
    if (slot >= 3669 && slot <= 3674) return 'animation/landing.js'
    if (slot >= 3675 && slot <= 3690) return 'animation/contact-response.js'
    if (slot >= 3691 && slot <= 3717) return 'animation/inertia.js'
    if (slot >= 3718 && slot <= 3725) return 'animation/contest.js'
    if (slot >= 3726 && slot <= 3745) return 'animation/receptions.js'
    if (slot >= 3746 && slot <= 3748) return 'animation/loose-ball.js'
    if (slot >= 3749 && slot <= 3806) return 'animation/guard-poses.js'
    if (slot >= 3807 && slot <= 3812) return 'animation/gesture-timing.js'
    if (slot >= 3813 && slot <= 3835) return 'animation/off-ball.js'
    if (slot >= 3836 && slot <= 3846) return 'animation/style.js'
    if (slot === 3847) return 'animation/state.js'
    if (slot >= 3848 && slot <= 3850) return 'animation/gait.js'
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
    if (slot === 2421 || slot === 2422) return 'audio/worker.js'
    if (slot === 2423) return 'audio/worker-factory.js'
    if (slot === 2815) return 'online/interval-worker.js'
    if (slot === 2816) return 'online/timer.js'
    if (slot === 5724 || slot === 5725) return 'courts/load.js'
    if (slot >= 2592 && slot <= 2594) return 'motion/load.js'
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
