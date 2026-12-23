// Build the reference from the browser samples. Run from the repository root.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { launch, openPage, serve } from '../../frontend/tests/support/browser.mjs'
import { referencePath } from '../../frontend/tools/reference/fixture.mjs'
import { pair } from '../../frontend/tests/support/modules.mjs'
import { pathToFileURL } from 'node:url'

const base = '.cache/design'
const destination = 'docs/design-catalog/components'
const url = 'https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file='
const read = async (path) => JSON.parse(await readFile(base + '/' + path + '.json', 'utf8'))
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const unique = (values) => [...new Set(values)].sort(compare)
const normalize = (classes) => classes.trim().split(/\s+/).join(' ')

// Use the browser's CSS parser. A comma in :is(), :where() or :has() does not
// separate rules. Keep enclosing conditions and repeated selectors by source.
function stylesheet() {
  function split(text) {
    let start = 0,
      depth = 0
    const parts = []
    for (const [i, ch] of [...text].entries()) {
      if (ch === '(' || ch === '[') depth++
      if (ch === ')' || ch === ']') depth--
      if (ch === ',' && !depth) {
        parts.push(text.slice(start, i).trim())
        start = i + 1
      }
    }
    return [...parts, text.slice(start).trim()]
  }
  const selectors = new Map()
  function visit(rules, source, conditions = []) {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule) {
        visit(
          rule.cssRules,
          source,
          conditions.concat({
            type: rule instanceof CSSMediaRule ? 'media' : 'supports',
            text: rule.conditionText,
          }),
        )
      } else if (rule instanceof CSSStyleRule) {
        for (const selector of split(rule.selectorText)) {
          const key = JSON.stringify([source, conditions, selector])
          if (selectors.has(key)) selectors.get(key).count++
          else {
            const pseudo = selector.match(/::[-a-z]+$/)?.[0] || ''
            const host = pseudo
              ? selector.slice(0, -pseudo.length).replace(/(?<=\s|[>+~])$/, '*')
              : selector
            selectors.set(key, { selector, host: host || '*', pseudo, source, conditions, count: 1 })
          }
        }
      } else if (!(
        rule instanceof CSSKeyframesRule ||
        rule instanceof CSSFontFaceRule ||
        rule instanceof CSSPropertyRule
      )) {
        throw Error('Check coverage of CSS rule ' + rule.constructor.name)
      }
    }
  }
  for (const sheet of document.styleSheets) {
    visit(sheet.cssRules, sheet.href ? 'Bundle' : 'HTML')
  }
  window.rules = [...selectors.values()]
  return window.rules
}

// Rehydrate static markup with the legacy CSS so repeated, unlabeled SVGs and
// selectors can be associated with the correct recorded boxes. Keep the
// original inventory authoritative for every color, type and box measurement.
async function examine({ state, rows }) {
  const root = document.documentElement
  root.className = state.root
  root.removeAttribute('style')
  for (const [k, v] of Object.entries(state.vars)) root.style.setProperty(k, v)
  document.body.className = state.body
  document.body.innerHTML = state.html
  const nodes = [...document.body.querySelectorAll('*')]
  const key = (tag, classes, control, label) => JSON.stringify([tag, classes, control, label])
  const wanted = new Map()
  for (const [i, row] of rows.entries()) {
    const k = key(row.tag, row.classes, row.control, row.label)
    if (!wanted.has(k)) wanted.set(k, [])
    wanted.get(k).push(i)
  }
  // Layout starts any newly used fonts. Finish transient animations and seek
  // the CSS and Web Animations effects still present in the source capture.
  void root.offsetHeight
  await Promise.all([
    document.fonts.ready,
    ...Array.from(document.images, (img) => img.decode().catch(() => {})),
  ])
  for (const [i, x, y] of state.scroll) nodes[i]?.scrollTo(x, y)
  const animations = document.getAnimations().filter((a) => a.timeline === document.timeline)
  for (const animation of animations) {
    const end = animation.effect.getComputedTiming().endTime
    animation.pause()
    animation.currentTime = Number.isFinite(end) ? end : 725
  }
  for (const effect of state.motion) {
    const el = nodes[effect.index]
    if (!el) continue
    const a = effect.frames
      ? el.animate(effect.frames, {
          ...effect.timing,
          iterations: effect.timing.iterations === -1 ? Infinity : effect.timing.iterations,
        })
      : animations.find(
          (a) =>
            a.animationName === effect.name &&
            a.effect.target === el &&
            (a.effect.pseudoElement || null) === (effect.pseudo || null),
        )
    if (a) {
      a.pause()
      a.currentTime = effect.time
    }
  }

  const classes = new Set()
  const candidates = []
  for (const el of [root, document.body, ...nodes]) {
    for (const name of el.classList) classes.add(name)
    const tag = el.localName
    const label =
      el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60)
    const indices = wanted.get(
      key(tag, el.getAttribute('class')?.trim() || '', el.dataset.f || '', label),
    )
    if (!indices) continue
    const box = el.getBoundingClientRect()
    if (
      !box.width ||
      !box.height ||
      !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      continue
    const coords = [box.x, box.y, box.width, box.height]
    for (const i of indices) {
      const difference = Math.max(
        ...coords.map((value, n) => Math.abs(Math.round(value) - rows[i].box[n])),
      )
      if (difference <= 3) candidates.push({ el, i, difference })
    }
  }
  const attached = new Map(),
    details = {},
    ancestors = new Set()
  const labelOf = (el) =>
    el.getAttribute('aria-label') ||
    [...el.childNodes]
      .map((n) => {
        if (n.nodeType === Node.TEXT_NODE) return n.textContent
        return n.getAttribute('aria-label') || n.textContent
      })
      .join(' ')
      .trim()
      .replace(/\s+/g, ' ')
  for (const { el, i } of candidates.sort((a, b) => a.difference - b.difference)) {
    if (attached.has(el) || details[i]) continue
    attached.set(el, i)
    const info = (details[i] = {})
    const parent = el.parentElement
    for (let p = parent; p; p = p.parentElement) {
      for (const token of p.classList) ancestors.add(token)
    }
    info.parent = parent?.classList[0] || parent?.id || parent?.localName
    info.focus = el.hasAttribute('data-on')
    info.disabled = el.getAttribute('aria-disabled') === 'true' || el.disabled === true
    info.label = el.querySelector(':scope > [data-t]')?.dataset.t || labelOf(el).slice(0, 72)
    info.name = el.querySelector(':scope > .m-opt-k')?.firstChild?.textContent || info.label
    if (el.childElementCount && el instanceof HTMLElement && !el.hasAttribute('aria-label')) {
      info.caption = el.innerText.trim().replace(/\s+/g, ' ').slice(0, 48)
    }
    if (el.localName !== 'svg') continue
    const path = el.querySelector('path')?.getAttribute('d') || ''
    const ink = el.querySelector('path,polygon,circle,rect')
    const style = getComputedStyle(ink || el)
    info.svg = {
      view: el.getAttribute('viewBox'),
      icon: window.icons[path],
      start: path.slice(0, 11),
      glyph: parent.getAttribute('aria-label'),
      fill: style.fill,
      stroke: style.stroke,
      transform: el.style.transform,
      count: el.querySelectorAll('path,polygon,ellipse,rect,circle,line,polyline').length,
    }
  }

  // capture.mjs deduplicates repeated non-buttons by tag, class and control.
  // Account for those nodes separately. A live layout match is only a lead.
  const extra = new Map()
  function hasLayout(el) {
    if (!extra.has(el)) {
      const box = el.getBoundingClientRect()
      extra.set(
        el,
        Boolean(
          box.width &&
          box.height &&
          box.bottom > 0 &&
          box.top < innerHeight &&
          box.right > 0 &&
          box.left < innerWidth &&
          el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
        ),
      )
    }
    return extra.get(el)
  }
  const matches = []
  for (const [n, rule] of window.rules.entries()) {
    // A pointer cannot be held simultaneously over every replayed example.
    const list = document.querySelectorAll(rule.host.replaceAll(':hover', '[data-held]'))
    if (!list.length) continue
    const active = rule.conditions.every((c) =>
      c.type === 'media' ? matchMedia(c.text).matches : CSS.supports(c.text),
    )
    const index = [...list].map((el) => attached.get(el)).find((i) => i !== undefined)
    matches.push([n, active, index ?? -1, active && index === undefined && [...list].some(hasLayout)])
  }
  return { matches, details, classes: [...classes], ancestors: [...ancestors] }
}

async function inspect() {
  const cleanup = []
  const context = { after: (fn) => cleanup.unshift(fn) }
  const result = { rows: [], classes: new Set(), ancestors: new Map() }
  const files = (await readdir(base + '/inventory')).filter(
    (file) => file.endsWith('.json') && !/^(library|effects)-/.test(file),
  )
  try {
    const [game] = await pair('iconPaths')
    const home = await serve(context, referencePath(), '/')
    const browser = await launch(context)
    const { page } = await openPage(browser, home, { viewport: { width: 1280, height: 900 } })
    await page.route('**/assets/index-*.js', (route) => route.abort())
    await page.route('**/music/**', (route) => route.abort())
    await page.goto(home)
    const rules = await page.evaluate(stylesheet)
    await page.addStyleTag({
      content: '*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}',
    })
    await page.evaluate(
      (icons) => {
        window.icons = icons
      },
      Object.fromEntries(Object.entries(game.iconPaths).map(([name, path]) => [path, name])),
    )
    for (const file of files.sort(compare)) {
      const name = file.slice(0, -5)
      const [state, rows] = await Promise.all([read('states/' + name), read('inventory/' + name)])
      const { slug, title, width, height } = state
      if (name !== slug) throw Error('Mismatched state ' + slug)
      const viewport = page.viewportSize()
      if (width !== viewport.width || height !== viewport.height)
        await page.setViewportSize({ width, height })
      const found = await page.evaluate(examine, { state, rows })
      for (const token of found.classes) result.classes.add(token)
      for (const token of found.ancestors) {
        if (!result.ancestors.has(token)) result.ancestors.set(token, { slug, title })
      }
      for (const [i, row] of rows.entries()) {
        Object.assign(row, { slug, title, width, height, detail: found.details[i] })
        row.classes = normalize(row.classes)
        result.rows.push(row)
      }
      for (const [n, active, index, layout] of found.matches) {
        const rule = rules[n]
        rule.inDOM = true
        if (!active) continue
        rule.active = true
        if (index !== -1) rule.example = choose(rule.example, rows[index])
        else if (layout && !rule.layout) rule.layout = { slug, title }
      }
    }
    return { ...result, rules, screens: files.length }
  } finally {
    for (const close of cleanup) await close()
  }
}

function rank({ slug, width, height, box: [x, y, w, h], detail }) {
  const within = x >= 0 && y >= 0 && x + w <= width && y + h <= height
  const featured = [
    'menu',
    'title',
    'start-splash',
    'settings-sound',
    'local-draft',
    'local-locker',
    'local-courts',
    'online-host',
    'live-play',
  ]
  return (
    (within ? 20 : 0) +
    (detail ? 10 : 0) +
    (detail?.focus ? 3 : 0) +
    (featured.includes(slug) ? 5 : 0) -
    (/^(binding-|wipe|extra-|online-(chat|invite|rename)|local-entry-invalid)/.test(slug) ? 4 : 0)
  )
}
function choose(previous, next) {
  return !previous || rank(next) > rank(previous) ? next : previous
}

const code = (value) =>
  '\x60' + String(value).replaceAll('\x60', '&#96;').replaceAll('|', '\\|') + '\x60'
const text = (value) =>
  String(value)
    .trim()
    .replace(/\s+/g, ' ')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[|\[\]*_\x60\\]/g, (c) => '\\' + c)
const table = (headings, rows) =>
  [
    '| ' + headings.join(' | ') + ' |',
    '| ' + headings.map(() => '---').join(' | ') + ' |',
    ...rows.map((row) => '| ' + row.join(' | ') + ' |'),
  ].join('\n')
function color(value) {
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(value)
  if (rgb)
    return (
      '#' +
      rgb
        .slice(1)
        .map((x) => Number(x).toString(16).padStart(2, '0'))
        .join('')
    )
  return value === 'rgba(0, 0, 0, 0)' ? 'transparent' : value
}
function measurements({
  box: [x, y, w, h],
  font: [face, size, weight, stretch],
  color: ink,
  bg,
  animation,
}) {
  return [
    code(w + '×' + h) + ' at ' + code(x + ', ' + y),
    text(face.replaceAll('"', '')) + ' ' + code(size + ' / ' + weight + ' / ' + stretch),
    code(color(ink)) + ' on ' + code(color(bg)),
    animation === 'none' ? '—' : code(animation),
  ]
}
const fields = [
  'Box and origin',
  'Family, size / weight / stretch',
  'Color and background',
  'Animation',
  'Example',
]
const element = (row) => code(row.tag + (row.classes ? '.' + row.classes.replaceAll(' ', '.') : ''))
const initials = (row) => row.classes.split(' ')[0]
const group = (rows, key) => Object.entries(Object.groupBy(rows, key)).sort(([a], [b]) => compare(a, b))
const winners = (rows, key) => group(rows, key).map(([, items]) => items.reduce(choose))

const controlKinds = {
  word: 'Menu item',
  'm-btn': 'Button',
  'm-cta': 'Primary action',
  'm-tab': 'Tab',
  'm-hint': 'Input hint',
  'm-row': 'Option row',
  key: 'On-screen key',
  slice: 'Court preview',
  pin: 'Afterhours stop',
  plate: 'Lobby seat',
  room: 'Room listing',
  'wall-cell': 'Roster slot',
  'wall-new': 'Create a player',
  'say-it': 'Chat message',
  'rs-page': 'Results page',
  'bind-key': 'Input binding',
  peg: 'Choice',
  'bench-seat': 'Bench spot',
  'gym-who': 'Gym player',
  'online-name': 'Display name',
  'lobby-code': 'Invite code',
  'lobby-rules': 'Lobby rules',
  'lobby-chat': 'Lobby chat',
  'lobby-public': 'Room access',
  'lobby-court': 'Lobby court',
  'courts-rules': 'Match rules',
  'sides-word': 'Team choice',
  'sides-bench': 'Bench',
  'close-body': 'Preview framing',
  'ending-next': 'Continue',
}
function controlName(row) {
  const css = row.classes.split(' ')
  const kind = css.includes('m-range')
    ? 'Range'
    : css.includes('m-swatches')
      ? 'Swatches'
      : css.includes('m-opt')
        ? 'Option'
        : css.includes('m-line')
          ? 'Text field'
          : controlKinds[css[0]] ||
            (row.control.startsWith('by-') ? 'Music credit' : row.tag === 'a' ? 'Link' : 'Tab')
  const label = row.detail?.label || row.label
  return kind + ' · ' + text(label || row.control || row.tag)
}

const families = {
  app: 'Application status',
  ar: 'Directional cue',
  ask: 'Confirmation',
  beef: 'Rival intro',
  bind: 'Bindings',
  block: 'Afterhours block',
  bx: 'Box score',
  ch: 'Chain',
  city: 'Afterhours map',
  close: 'Player close-up',
  co: 'Court callout',
  court: 'Court',
  courts: 'Court chooser',
  creator: 'Player editor',
  crews: 'Team selection',
  draft: 'Draft',
  drawer: 'Side panel',
  dt: 'Target dot',
  ending: 'Ending',
  gl: 'Input glyph',
  gym: 'Open Gym',
  hb: 'HUD',
  hn: 'HUD notice',
  hs: 'Match overlay',
  hud: 'HUD',
  in: 'Match intro',
  lb: 'Name card',
  lm: 'Light switch',
  lobby: 'Lobby',
  locker: 'Locker',
  m: 'Menu',
  mb: 'Commentary',
  moves: 'Move guide',
  mv: 'Move command',
  nick: 'Player bio',
  nt: 'Notification',
  online: 'Online play',
  padcheck: 'Controller check',
  plate: 'Seat',
  pp: 'Player poster',
  ps: 'Pause',
  pt: 'Paint',
  pw: 'Special',
  rb: 'Ribbon',
  recruit: 'Recruitment',
  replay: 'Replay',
  rl: 'UI',
  rs: 'Results',
  say: 'Chat',
  sb: 'Scoreboard',
  set: 'Lineup',
  sg: 'Sign',
  sheet: 'Player sheet',
  sides: 'Team assignment',
  sl: 'Slip',
  slice: 'Court card',
  sp: 'Special',
  st: 'Lettering',
  tg: 'Player tag',
  tk: 'Lesson',
  tm: 'Timer',
  tt: 'Speech',
  typing: 'Text entry',
  walk: 'Walk-in',
  wall: 'Roster',
  wn: 'Winner',
  words: 'Menu list',
}
const aliases = {
  'm-word': 'Wordmark',
  'm-cta': 'Primary action',
  'm-slab': 'Angled panel',
  'm-fit': 'Fitted text',
  'm-row': 'Menu row',
  'm-hints': 'Input hints',
  'm-layer': 'Menu layer',
  'm-root': 'Menu root',
  'm-opt-k': 'Option label',
  'm-opt-v': 'Option value',
  'm-line-v': 'Text value',
  'm-copy': 'Menu copy',
  'm-range-v': 'Range value',
  'm-glass': 'Color palette',
  'm-wipe': 'Screen transition',
  'sb-svg': 'Scoreboard outline',
  'pp-pic': 'Player portrait',
  'pp-art': 'Poster art',
  'co-in': 'Callout content',
  'rl-num': 'Numeric text',
  'rl-tag': 'Handwritten text',
  on: 'Active',
  off: 'Off',
  hot: 'Orange team',
  cold: 'Blue team',
  cap: 'Cap',
  h: 'Orange stroke',
  c: 'Blue stroke',
  'is-bad': 'Error state',
  a: 'Microphone stand',
  g: 'Microphone grille',
  noline: 'Offline notice',
  bad: 'Connection warning',
  'm-menus': 'Menu stack',
  'm-over': 'Overlay container',
  'm-turn': 'Rotate device prompt',
  'm-slab-bg': 'Panel background',
  'm-slab-spot': 'Panel spotlight',
  'm-face': 'Portrait',
  'm-track': 'Range track',
  'co-l': 'Callout letter',
  'ch-mult': 'Chain multiplier',
  'lb-card': 'Interception card',
  'mb-in': 'Commentary content',
  'in-crewname': 'Intro crew name',
  'in-rulename': 'Intro rule name',
  'in-the': 'Intro article',
  'mb-mic': 'Microphone',
  'pt-ln': 'Paint line',
  'rb-sub': 'Ribbon caption',
  'rs-go': 'Results actions',
  'rs-say': 'Results quote',
  'sb-callicon': 'Call icon',
  'sb-callkey': 'Call key',
  'sb-calltext': 'Call label',
  'sb-loadicon': 'Loaded special icon',
  'sb-loadkey': 'Load key',
  'sb-loadtext': 'Load label',
  'sh-in': 'Callout content',
  'sh-text': 'Callout text',
  'tg-in': 'Player tag content',
  'tk-prog': 'Lesson progress',
  'tm-num': 'Timer value',
  'tt-free': 'Speech bubble',
  'tt-in': 'Speech bubble body',
  'wn-what': 'Winning score label',
  'nick-bio': 'Biography',
  'slice-card': 'Court card',
  'slice-in': 'Court card content',
  'court-pic': 'Court artwork',
  'walk-bg': 'Walk-in background',
  'is-big': 'Large variant',
  'is-nil': 'Empty value',
  'is-star': 'Star player row',
  'is-top': 'Leading value',
  at: 'Active code cell',
  full: 'Filled code cell',
  core: 'Neon core',
  none: 'Empty color choice',
  'extra-c': 'Accessory color',
  'mv-sig': 'Signature move',
  'word-pin': 'Menu annotation',
  'app-rate': 'Frame rate',
  'ask-go': 'Confirmation actions',
  'title-press': 'Start prompt',
  'title-word': 'Title wordmark',
  'close-go': 'Player actions',
  'lobby-go': 'Lobby actions',
  'creator-go': 'Editor actions',
  'lobby-hostnote': 'Host note',
  'draft-head': 'Draft heading',
  'm-arrow': 'Option arrow',
  'sides-ok': 'Ready indicator',
  'sheet-sig': 'Signature move',
  'set-go': 'Lineup actions',
  'bx-t0': 'Orange box score',
  'bx-t1': 'Blue box score',
  'm-rows-end': 'List end',
}
function describe(row) {
  if (row.tag === 'svg' && row.detail?.svg) return vectorName(row)
  if (row.control || ['button', 'a'].includes(row.tag)) return controlName(row)
  const [base, variant] = row.classes.split(' ')
  const name = ['co', 'co-ink', 'rl'].includes(base) && variant ? variant : base
  const [component, ...parts] = name.split('-')
  const role =
    aliases[name] ||
    controlKinds[name] ||
    (families[component] ? [families[component], ...parts] : [component, ...parts]).join(' ')
  const parent = row.detail?.parent
  const sample = row.detail?.caption || row.detail?.label || row.label
  const part = base === 'm-layer' && variant ? ' · ' + text(variant.replaceAll('-', ' ')) : ''
  const caption =
    part || (sample && sample.length < 33 ? ' · ' + text(sample) : parent ? ' in ' + code(parent) : '')
  return text(role ? role[0].toUpperCase() + role.slice(1) : row.tag.toUpperCase()) + caption
}

const vectors = {
  'm-word': 'Title wordmark',
  'm-word credits-word': 'Credits wordmark',
  'm-word menu-word': 'Menu wordmark',
  'ar-icon': 'Ball locator',
  'lb-cross': 'Crossed-out name',
  'mb-torn': 'Torn commentary paper',
  'pt-mark in-under': 'Player underline',
  'pt-mark sg-arrow': 'Sign arrow',
  'pt-mark st-mark st-star': 'Painted star',
  'pt-mark st-mark st-rays': 'Painted rays',
  'pt-mark st-mark st-strike': 'Painted strike',
  'pt-mark st-mark st-arrow': 'Painted arrow',
  'pt-mark st-mark st-swoosh': 'Painted swoosh',
  'rs-torn': 'Torn results paper',
  'sg-print': 'Basketball sign',
  'sl-floor': 'Slip baseline',
}
const graphics = {
  'court-pic': 'Court illustration',
  div: 'Splash wordmark',
  header: 'Results microphone',
  'mb-mic': 'Commentary microphone',
  'padcheck-row': 'Controller diagram',
  'sb-puck': 'Scoreboard ball',
  sb: 'Team score panels',
  'sb-box': 'Center clock panel',
}
function vectorName({ classes, detail: { parent, svg } }) {
  if (svg.icon) return 'Menu icon · ' + text(svg.icon)
  if (svg.glyph) return 'Input · ' + text(svg.glyph)
  if (classes === 'ar-head') return 'Direction arrow · ' + code(svg.transform)
  if (classes === 'ar-path') return svg.transform ? 'Flipped trajectory' : 'Trajectory'
  if (classes === 'sb-fives') return 'Tally · ' + svg.count + ' strokes'
  if (classes === 'sp-icon') {
    const special = {
      M1: 'Quake',
      M12: svg.start.startsWith('M12 1.6') ? 'Lights' : 'Freeze',
      M13: 'Fire',
      m12: 'Air',
    }
    return 'Special · ' + special[svg.start.split(/[ .]/)[0]]
  }
  return vectors[classes] || graphics[parent] || text(classes || parent)
}

function controlPage({ control, classes }) {
  if (!control) return 'Other buttons and links'
  if (/^b:.+:\d+$/.test(control) || control.startsWith('k:')) return 'Bindings and on-screen keys'
  if (/^(hair|perk|x):/.test(control) || classes.includes('m-swatches')) return 'Player customization'
  if (/^(a|b|c|r|s):/.test(control)) return 'Athletes, courts, rooms and seats'
  return control < 'm' ? 'Actions and options A–L' : 'Actions and options M–Z'
}
function familyPage(row) {
  const name = initials(row)
  if (!name) return 'Elements without classes'
  if (/^(m|gl|rl)-|^(rl|gl)$/.test(name)) return 'Shared menu and input'
  if (
    /^(ar|ch|co|dt|hb|hn|hs|hud|in|lb|lm|mb|nt|pp|ps|pt|pw|rb|rs|sb|sg|sh|sl|sp|st|tg|tk|tm|tt|wn)(-|$)/.test(
      name,
    )
  )
    return 'Match, HUD and results'
  return name < 'm' ? 'Screen details A–L' : 'Screen details M–Z'
}

const status = (rule) =>
  rule.example
    ? rule.pseudo
      ? 'Recorded host'
      : 'Recorded'
    : rule.layout
      ? 'Layout only'
      : rule.active
        ? 'DOM only'
        : rule.inDOM
          ? 'Inactive condition'
          : 'No match'
const sections = {
  Recorded: 'A matched node corresponds to a measured inventory row.',
  'Recorded host':
    'The host of this pseudo-element corresponds to a measured row. The generated part has no separate measurement.',
  'Layout only':
    'A matching box occupies the viewport in the replay. The capture may have grouped it with another instance. The example is a lead.',
  'DOM only':
    'The selector or pseudo-element host matches stored markup but no corresponding visible box was found.',
  'Inactive condition':
    'The host exists in one or more snapshots, but the enclosing media query or feature test was inactive there.',
  'No match':
    'No matching node was found. Pointer, player-count and transient states can be absent from static captures.',
}
const selectorTokens = (rule) =>
  [...rule.selector.matchAll(/\.([A-Za-z_-][\w-]*)/g)].map((match) => match[1])
function band(name) {
  return name < 'f' ? 'A–E' : name < 'm' ? 'F–L' : name < 'n' ? 'M' : name < 's' ? 'N–R' : 'S–Z'
}
function filename(name) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-$/, '') + '.md'
  )
}

export async function components(ids) {
  const { rows, classes, ancestors, rules, screens } = await inspect()
  const pages = new Map()
  const links = []
  function example({ slug, title }) {
    const id = ids[slug]
    if (id && !/^[A-Za-z0-9_-]+$/.test(id)) throw Error('Invalid file ID for ' + slug)
    return (
      '[' +
      text(title) +
      '](../screens/' +
      slug +
      '.webp) · ' +
      (id ? '[Magic Patterns](' + url + id + ')' : 'No file ID')
    )
  }
  function section(name, intro, groups, headings, format) {
    const list = []
    for (const [part, entries] of groups) {
      const heading = name + ' · ' + part
      const file = filename(heading)
      if (pages.has(file)) throw Error('Duplicate catalog section ' + file)
      const content = entries.map(format)
      if (content.some((row) => row.length !== headings.length)) throw Error('Invalid table in ' + file)
      pages.set(
        file,
        [
          '# ' + heading,
          '[Component index](README.md) · [Design catalog](../README.md)',
          intro,
          table(headings, content),
          '[Component index](README.md)',
        ].join('\n\n'),
      )
      list.push(['[' + part + '](' + file + ')', entries.length])
    }
    links.push('## ' + name + '\n\n' + intro + '\n\n' + table(['Section', 'Rows'], list))
  }

  const controls = winners(
    rows.filter((r) => r.control || ['button', 'input', 'a'].includes(r.tag)),
    (r) => [r.control, r.tag, r.classes, r.detail?.name || r.label].join('|'),
  )
  const count = unique(controls.map((r) => r.control).filter(Boolean)).length
  section(
    'Controls',
    'The browser recorded ' +
      count +
      ' distinct ' +
      code('data-f') +
      ' identifiers. Rows distinguish class variants and labels when an identifier serves several actions. A dash marks buttons or links without an identifier. Labels can include displayed values or keyboard hints.',
    group(controls, controlPage),
    ['Identifier', 'Control and sample', 'Element', ...fields],
    (row) => [
      row.control ? code(row.control) : '—',
      controlName(row),
      element(row) +
        (row.detail?.disabled ? ' · disabled' : row.detail?.focus ? ' · ' + code('data-on') : ''),
      ...measurements(row),
      example(row),
    ],
  )

  const variants = winners(rows, (row) => row.classes + '|' + row.tag)
  const combinations = unique(rows.map((row) => row.classes).filter(Boolean)).length
  section(
    'Elements',
    'Each row identifies a tag and its ordered class list. The captures contain ' +
      combinations +
      ' nonempty combinations. A sample shows one use, including inherited type and color on containers.',
    group(variants, familyPage),
    ['Element and classes', 'Role or sample', ...fields],
    (row) => [element(row), describe(row), ...measurements(row), example(row)],
  )

  const drawings = winners(
    rows.filter((row) => row.detail?.svg),
    (row) => vectorName(row) + '|' + row.classes,
  )
  section(
    'Vectors',
    'Visible inline SVGs are grouped by their artwork and use. Counts include path, circle, rectangle, ellipse, line, polyline and polygon elements. Fill and stroke come from the first path, polygon, circle or rectangle in the replay. They can vary across a drawing.',
    [['Icons and illustrations', drawings]],
    ['Name', 'SVG and parent', 'View box', 'Shapes', 'First fill / stroke', 'Box and origin', 'Example'],
    (row) => {
      const { svg, parent } = row.detail
      return [
        vectorName(row),
        element(row) + ' in ' + code(parent),
        code(svg.view),
        svg.count,
        code(color(svg.fill)) + ' / ' + code(color(svg.stroke)),
        measurements(row)[0],
        example(row),
      ]
    },
  )

  const sourceClasses = new Set(rules.flatMap(selectorTokens))
  const tokens = unique([...sourceClasses, ...classes]).map((name) => {
    const items = variants.filter((row) => row.classes.split(' ').includes(name))
    const row = items.length ? items.reduce(choose) : null
    return { name, row, source: sourceClasses.has(name), uses: items.length }
  })
  const uncovered = tokens.filter((t) => t.source && !t.row)
  section(
    'Class index',
    'The legacy stylesheets reference ' +
      sourceClasses.size +
      ' class names. ' +
      uncovered.length +
      ' have no measured example. The index also includes names found only in markup. Uses count distinct measured tag and class combinations. An ancestor link points to a screen containing a measured child. The parent may have a zero-size box or be outside the capture inventory.',
    group(tokens, (t) => (!t.row ? 'Without a measured sample' : band(t.name))),
    ['Class', 'In CSS', 'Uses', 'Representative element', 'Example or coverage'],
    ({ name, row, source, uses }) => [
      code('.' + name),
      source ? 'Yes' : 'No',
      uses,
      row ? element(row) : '—',
      row
        ? example(row)
        : ancestors.has(name)
          ? 'Ancestor · ' + example(ancestors.get(name))
          : classes.has(name)
            ? 'DOM only'
            : 'Absent from captured markup',
    ],
  )

  const selectors = rules.sort((a, b) => compare(a.selector, b.selector))
  const recorded = selectors.filter((r) => r.example).length
  section(
    'Selectors',
    'These tables cover ' +
      selectors.length +
      ' selector, source and condition combinations. ' +
      recorded +
      ' have a measured element or pseudo-element host. The first class name determines the alphabetical section. The unmeasured sections separate replay evidence from missing coverage. [Read the coverage key](README.md#coverage-key).',
    group(selectors, (r) =>
      r.example
        ? 'Measured ' +
          (selectorTokens(r).length ? band(selectorTokens(r)[0]) : 'without class selectors')
        : r.layout
          ? 'Replay ' + (selectorTokens(r)[0] < 'm' ? 'A–L' : 'M–Z')
          : status(r),
    ),
    ['Selector', 'Source and condition', 'Rules', 'Coverage', 'Example'],
    (r) => [
      code(r.selector),
      r.source + r.conditions.map((c) => ' · ' + code('@' + c.type + ' ' + c.text)).join(''),
      r.count,
      status(r),
      r.example || r.layout ? example(r.example || r.layout) : '—',
    ],
  )

  const unmatched = rows.filter((r) => !r.detail)
  const available = unique(rows.filter((r) => ids[r.slug]).map((r) => r.slug)).length
  pages.set(
    'README.md',
    [
      '# Browser components',
      '[Design catalog](../README.md)',
      'This reference groups ' +
        rows.length +
        ' browser measurements from ' +
        screens +
        ' legacy captures. It excludes the separate library and effects boards. The screen name opens the corresponding WebP. Magic Patterns opens the same named design in the RIMLIGHT project.',
      available < screens
        ? 'File IDs are available for ' +
          available +
          ' of ' +
          screens +
          ' screens. Rows without a file ID have no project link yet.'
        : '',
      '## Reading the measurements',
      'Dimensions are width × height in CSS pixels, rounded after transforms. The origin is the top-left corner relative to the viewport. A negative coordinate can indicate a partially visible element. Font values show the first computed family, size, weight and stretch. Color and background are the CSS color and background-color values before compositing. A dash in the animation column means the computed animation-name was none.',
      'The capture checked box dimensions, viewport intersection, visibility and opacity. It grouped repeated elements with the same tag, class and identifier except for buttons, inputs and SVGs. A measured box can still be obscured by another layer. Counts describe the captured examples and do not establish visual parity.',
      ...links,
      '## Coverage key',
      table(
        ['Evidence', 'Combinations', 'Meaning'],
        Object.entries(sections).map(([key, description]) => [
          key,
          selectors.filter((r) => status(r) === key).length,
          description,
        ]),
      ),
      'Selectors come from the [inline styles](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/index.html) and the [compiled stylesheet](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-D04asImT.css). Chromium normalizes selector syntax. Each top-level comma-separated selector is listed separately. Repeated selectors in the same source and condition share a count. Font faces, keyframes and property registrations are outside the selector list.',
      'Matches use the saved DOM and viewport with the legacy styles in Chromium. The generator associates a node with an inventory row by tag, classes, identifier, caption and bounding box within three CSS pixels. Media and feature conditions are evaluated in the replay. A matching selector does not establish that its declarations won the cascade or that a pseudo-element painted pixels.',
      unmatched.length
        ? 'Inventory rows without a matching replay box within tolerance remain in the measurement pool. The ' +
          unmatched.length +
          ' affected ' +
          (unmatched.length === 1 ? 'row is' : 'rows are') +
          ' from ' +
          unique(unmatched.map((r) => r.slug))
            .map(code)
            .join(', ') +
          '.'
        : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
  )
  await mkdir(destination, { recursive: true })
  for (const [file, content] of pages) await writeFile(destination + '/' + file, content + '\n')
  return {
    screens,
    controls: count,
    combinations,
    vectors: drawings.length,
    sourceClasses: sourceClasses.size,
    uncoveredClasses: uncovered.length,
    selectors: selectors.length,
    recorded,
    pages: pages.size,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = JSON.parse(await readFile('docs/design-catalog/screens.json', 'utf8'))
  console.log(await components(ids))
}
