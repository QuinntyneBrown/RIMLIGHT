// The boards use the original icon paths, glyph renderer, key names and
// ordered art lists extracted by the repository's legacy test adapter.
import { pair } from '../../frontend/tests/support/modules.mjs'

export const style = `
  .spec { position:absolute; inset:0; padding:44px 52px 42px; display:flex;
    flex-direction:column; background:radial-gradient(ellipse at 8% -25%,#482816,transparent 53%),
    radial-gradient(ellipse at 106% 8%,#152634,transparent 48%),var(--ink) }
  .spec:before { content:""; position:absolute; inset:0; opacity:.12;
    background:radial-gradient(circle,#ffeecc 1.4px,transparent 1.6px) 0 0 / 12px 12px,
    radial-gradient(circle,#ffeecc 1.4px,transparent 1.6px) 6px 6px / 12px 12px;
    mask-image:linear-gradient(164deg,#000 0%,transparent 38%) }
  .spec > * { position:relative }
  .spec header { display:flex; align-items:center; justify-content:space-between;
    padding-bottom:27px; margin-bottom:27px; border-bottom:1px solid #ffffff35 }
  .spec header:after { content:""; position:absolute; bottom:-2px; left:0; width:136px; height:4px;
    background:linear-gradient(90deg,var(--hot) 76%,transparent 76% 81%,var(--cold) 81%);
    transform:skewX(-18deg) }
  .spec header svg { display:block; width:190px; fill:var(--chalk) }
  .spec header .h { fill:var(--hot); filter:drop-shadow(0 0 7px var(--hot)) }
  .spec header .c { fill:var(--cold); filter:drop-shadow(0 0 7px var(--cold)) }
  .spec header p { text-align:right; margin-top:8px; font-size:13px; color:var(--chalk); letter-spacing:.15em }
  .spec h1 { font-size:76px }
  .spec h2 { font-size:26px; margin-bottom:12px; color:var(--accent,var(--hot)) }
  .spec .collection { display:flex; flex-direction:column; flex:1; min-height:0; gap:24px }
  .spec .group { display:flex; flex-direction:column; min-height:0; flex:1 }
  .spec .group:nth-child(even) { --accent:var(--cold) }
  .spec .tiles { flex:1; display:grid; grid-template-columns:repeat(var(--columns),minmax(0,1fr));
    grid-auto-rows:1fr; gap:10px; min-height:0 }
  .spec figure { margin:0; display:flex; flex-direction:column; justify-content:center;
    align-items:center; min-width:0; min-height:0; gap:12px; position:relative;
    background:linear-gradient(125deg,var(--ink-3),var(--ink-2));
    clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px) }
  .spec figcaption { font-size:16px; line-height:1.05; font-weight:660; font-stretch:88%; color:var(--chalk-2) }
  .spec .mark { color:var(--chalk); display:grid; place-items:center; height:72px }
  .spec .mark > svg { height:58px; width:58px }
  .spec .mark > svg[viewBox^="-6"] { height:auto; width:145px; fill:var(--chalk) }
  .spec .mark .h { fill:var(--hot) }
  .spec .mark .c { fill:var(--cold) }
  .spec .marks figcaption { font-size:20px; color:var(--chalk) }
  .spec .marks .tiles { gap:15px }
  .spec .pad .tiles, .spec .keys .tiles { gap:8px }
  .spec .pad figure, .spec .keys figure { gap:8px }
  .spec .pad figcaption, .spec .keys figcaption { font-size:14px; text-align:center }
  .spec .pad .m-glyph, .spec .keys .m-glyph { display:grid; place-items:center; font-size:22px; height:40px }
  .spec .keys .m-glyph { font-size:19px }
  .spec .palette figure { align-items:flex-start; gap:9px; background:none }
  .spec .palette figure i { width:100%; flex:1; box-shadow:inset 0 0 0 1px #ffffff1c }
  .spec .palette figcaption { font-size:15px; display:flex; width:100%; justify-content:space-between;
    padding:0 9px 0 1px; color:var(--chalk) }
  .spec .palette figcaption span { font-weight:500; color:var(--chalk-2) }
  .spec .crew-colors { flex:1; display:grid; grid-template-columns:1fr 1fr; grid-auto-rows:1fr; gap:14px 32px }
  .spec .crew-colors section { display:grid; grid-template-columns:1.5fr repeat(3,1fr); gap:8px; align-items:center }
  .spec .crew-colors h2 { margin:0; color:var(--chalk); font-size:25px }
  .spec .crew-colors figure { height:100%; gap:8px }
  .spec .crew-colors figcaption { justify-content:center }
  .spec .type { gap:14px }
  .spec .sample { display:grid; flex:1; grid-template-columns:275px 1fr; gap:12px; align-items:center;
    border-bottom:1px solid #ffffff1d }
  .spec .sample small { color:var(--chalk-2); font-size:15px; line-height:1.45; font-weight:500 }
  .spec .sample strong { display:block; color:var(--cold); font-size:19px }
  .spec .sample:last-child { border-bottom:none }
  .spec .roster { display:grid; grid-template-columns:repeat(5,1fr); gap:14px; flex:1 }
  .spec .roster section { display:grid; grid-template-rows:36px repeat(3,1fr); gap:10px }
  .spec .roster h2 { font-size:30px; margin:0; text-align:center }
  .spec .roster figure { background:linear-gradient(165deg,var(--shade),var(--ink-2));
    border-bottom:3px solid var(--accent); gap:0; justify-content:flex-end }
  .spec .roster img { position:absolute; bottom:0; width:auto; height:100%; max-width:100%; object-fit:contain }
  .spec .roster figcaption { font-size:25px; font-stretch:62%; color:var(--chalk); font-weight:900;
    position:relative; width:100%; padding:32px 4px 10px; text-align:center;
    background:linear-gradient(transparent,#0b0a12eb 69%); text-shadow:0 2px 1px var(--ink) }
  .spec .venues { display:grid; grid-template-columns:repeat(6,1fr); gap:20px; align-content:space-between }
  .spec .venues figure { grid-column:span 2; gap:12px; align-items:stretch; background:none; padding-bottom:6px }
  .spec .venues figure:nth-child(-n+2) { grid-column:span 3 }
  .spec .venues img { width:100%; aspect-ratio:16 / 9; display:block; object-fit:contain;
    background:var(--ink); border-bottom:3px solid var(--accent) }
  .spec .venues figcaption { display:flex; justify-content:space-between; align-items:center;
    color:var(--chalk); font-size:28px; padding-right:11px }
  .spec .venues span { color:var(--accent); font-size:18px; font-family:var(--font-tag); white-space:nowrap }
`

function escape(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const attrs = (id, name) => `data-f="${id}" aria-label="${escape(name)}"`
const figure = (id, name, content, caption = escape(name), styles = '') =>
  `<figure ${attrs(id, name)} style="${styles}">${content}<figcaption>${caption}</figcaption></figure>`
const group = (name, columns, items) =>
  `<section class="group" style="flex-grow:${Math.ceil(items.length / columns)}"><h2 class="rl-xc">${escape(name)}</h2><div class="tiles" style="--columns:${columns}">${items.join('')}</div></section>`
const glyph = (html) => `<div class="m-glyph">${html}</div>`

function typography() {
  const rows = [
    ['title', 'Menu title', 'Archivo Variable · 900 / 62%', 'm-title', '', 'Pick your team'],
    [
      'condensed',
      'Condensed',
      'Archivo Variable · 900 / 62%',
      'rl-xc',
      'font-size:56px',
      'LIFEGUARDS / 03',
    ],
    ['expanded', 'Expanded', 'Archivo Variable · 900 / 125%', 'rl-xp', 'font-size:44px', 'Afterhours'],
    [
      'score',
      'Tabular numerals',
      'Archivo Variable · tnum',
      'rl-num rl-xc',
      'font-size:51px;color:var(--hot)',
      '0123456789  /  21 – 19',
    ],
    ['label', 'Label', 'Archivo Variable · 700 / 100%', 'rl-label', '', 'First to 21, by two'],
    [
      'copy',
      'Menu copy',
      'Archivo Variable · Latin, extended, Vietnamese',
      'm-copy',
      '',
      'Open gym  /  Łódź – São Paulo  /  Thành phố Hồ Chí Minh',
    ],
    [
      'tag',
      'Tag lettering',
      'Sedgwick Ave Display · 400 / 100%',
      'rl-tag',
      'font-size:39px;color:var(--cold)',
      'No running. No diving. No chance.',
    ],
    [
      'tag-extended',
      'Tag character sets',
      'Sedgwick Ave Display · Latin, extended, Vietnamese',
      'rl-tag',
      'font-size:31px',
      'Back to the city   /   Łódź   /   Hà Nội',
    ],
    [
      'stop',
      'Graphics error',
      'System UI · 500 / 100%',
      '',
      'font:500 18px/1.5 system-ui,sans-serif',
      'The lights will not come on',
    ],
  ]
  return rows
    .map(
      ([id, title, info, cls, css, text]) =>
        `<div class="sample"><small><strong>${title}</strong>${info}</small>
    <div ${attrs('type-' + id, title + ' · ' + info)} class="${cls}" style="${css}">${text}</div></div>`,
    )
    .join('')
}

function color(id, title, hex) {
  const caption = (title ? escape(title) : '') + `<span class="rl-num">${hex.toUpperCase()}</span>`
  return figure(id, title + ' ' + hex, `<i style="background:${hex}"></i>`, caption)
}

async function palette(page) {
  const swatches = await page.evaluate(() => {
    const root = document.documentElement
    const colors = () =>
      Object.entries(
        Object.fromEntries(
          [...getComputedStyle(root)]
            .filter((name) => name.startsWith('--'))
            .map((name) => [name, getComputedStyle(root).getPropertyValue(name).trim()]),
        ),
      ).filter(([, value]) => /^#[a-f0-9]{6}$/i.test(value))
    const defaults = colors()
    root.classList.add('alt-lights')
    const changed = colors().filter(
      ([key, value]) => !defaults.some(([k, v]) => key === k && value === v),
    )
    root.classList.remove('alt-lights')
    return [defaults, changed]
  })
  const team = ['hot', 'hot-deep', 'hot-soft', 'cold', 'cold-deep', 'cold-soft']
  const neutral = ['ink', 'ink-2', 'ink-3', 'ink-4', 'chalk', 'chalk-2', 'chalk-3']
  const draw = (names, alt = false) => {
    const tokens = Object.fromEntries(swatches[alt ? 1 : 0])
    return names.map((name) =>
      color((alt ? 'alt-' : '') + 'color-' + name, '--' + name, tokens['--' + name]),
    )
  }
  return (
    group('Teams', 6, draw(team)) +
    group('Alternate lights', 6, draw(team, true)) +
    group('Surfaces and lettering', 7, draw(neutral)) +
    group('Feedback', 3, draw(['danger', 'go', 'gold']))
  )
}

function teamColors(crews) {
  return (
    `<div class="crew-colors">` +
    crews
      .map(
        ({ id, name, colors }) =>
          `<section><h2 class="rl-xc">${name}</h2>` +
          Object.entries(colors)
            .map(([key, hex]) =>
              figure(
                'crew-' + id + '-' + key,
                name + ' · ' + key + ' ' + hex,
                `<i style="background:${hex}"></i>`,
                `<span class="rl-num">${hex.toUpperCase()}</span>`,
              ),
            )
            .join('') +
          '</section>',
      )
      .join('') +
    '</div>'
  )
}

async function inputs(g, board) {
  const layout = new g.KeyboardLayout()
  const keyboard = (code) =>
    figure(
      'key-' + code,
      g.spokenKeyName(code, layout),
      glyph(g.glyphMarkup(g.keyCaption(code, layout), { kind: 'kbm' })),
    )
  const movement = (kind, name) =>
    figure(
      'move-' + kind,
      name,
      glyph(
        g.moveGlyph(
          {
            input: { glyph: (action) => g.keyCaption(g.defaultBindings[kind][action][0], layout) },
          },
          { kind },
        ),
      ),
    )
  const digits = (prefix) => Array.from({ length: 10 }, (_, i) => prefix + i)
  const keys = Object.keys(g.keyLabels)
  const functions = Array.from({ length: 24 }, (_, i) => 'F' + (i + 1))
  const other = keys.filter((key) => !/^(Numpad|Mouse|Wheel|Audio|Media)/.test(key))
  const punctuation = Object.keys(g.punctuationKeys)
  await board(
    'keyboard',
    'Keyboard',
    'Latin layout',
    'keys',
    group('Letters', 13, g.letterCodes.map(keyboard)) +
      group('Number row', 10, digits('Digit').map(keyboard)) +
      group('Punctuation and international keys', 7, punctuation.map(keyboard)),
  )
  await board(
    'keys',
    'Key labels',
    'Modifiers & navigation',
    'keys',
    group('Editing, navigation and language', 8, other.map(keyboard)) +
      group('Function key labels', 12, functions.map(keyboard)),
  )
  await board(
    'mouse',
    'Mouse & numpad',
    'Secondary controls',
    'keys',
    group('Movement and pointer', 9, [
      movement('kbm', 'WASD'),
      movement('kb2', 'Arrows'),
      ...keys.filter((key) => /^(Mouse|Wheel)/.test(key)).map(keyboard),
    ]) +
      group(
        'Number pad',
        9,
        [...digits('Numpad'), ...keys.filter((key) => key.startsWith('Numpad'))].map(keyboard),
      ) +
      group('Volume and playback', 7, keys.filter((key) => /^(Audio|Media)/.test(key)).map(keyboard)),
  )
  const pad = (device, code, stick = 'L') => {
    const { name, text } = g.padCaption(code, device, stick)
    const slug = code.replace('+', 'Plus').replace('-', 'Minus') + (code === 'PadFlick' ? stick : '')
    return figure(
      'pad-' + device.label.toLowerCase() + '-' + slug,
      device.label + ' · ' + name,
      glyph(g.glyphMarkup(text, { kind: 'pad' })),
      escape(name),
    )
  }
  for (const [slug, families] of [
    ['pads', ['xbox', 'playstation']],
    ['pads-alt', ['switch', 'generic']],
  ]) {
    const labels = { xbox: 'Xbox', playstation: 'PlayStation', switch: 'Switch', generic: 'Generic' }
    await board(
      slug,
      'Controller buttons',
      families.map((f) => labels[f]).join(' / '),
      'pad',
      families
        .map((f) =>
          group(
            labels[f],
            9,
            g.padLabels[f].map((_, i) => pad({ glyphs: f, label: labels[f] }, 'Pad' + i)),
          ),
        )
        .join(''),
    )
  }
  const generic = { glyphs: 'generic', label: 'Standard' }
  const numbered = {
    glyphs: 'generic',
    label: 'Remapped',
    numbers: Array.from({ length: 12 }, (_, i) => i),
  }
  await board(
    'sticks',
    'Sticks & mapping',
    'Controller variants',
    'pad',
    group('Stick directions and flicks', 5, [
      ...g.stickDirections.map((code) => pad(generic, code)),
      pad(generic, 'PadFlick', 'L'),
      pad(generic, 'PadFlick', 'R'),
    ]) +
      group(
        'Numbered buttons',
        6,
        numbered.numbers.map((i) => pad(numbered, 'Pad' + i)),
      ) +
      group('Other prompts', 4, [
        movement('pad', 'Left stick'),
        pad({ glyphs: 'playstation', label: 'DualSense' }, 'Pad8'),
        pad(generic, 'Pad18'),
        pad(generic, 'Pad19'),
      ]),
  )
}

export async function library({ open, capture }) {
  const [g] = await pair(
    'iconPaths glyphMarkup moveGlyph padLabels padCaption stickDirections keyLabels keyCaption spokenKeyName KeyboardLayout punctuationKeys letterCodes defaultBindings roster crews courts rosterPortraitPath courtPreviewPath',
  )
  const page = await open({
    wait: '.splash',
    before: (p) => p.route('**/assets/index-*.js', (r) => r.abort()),
  })
  const ids = new Set()
  try {
    const logo = await page.locator('.splash svg').evaluate((n) => n.outerHTML)
    await page.evaluate(() => {
      document.querySelector('#game').remove()
      document.querySelector('#ui').className = 'rl m-root'
    })
    const board = async (slug, name, label, cls, content) => {
      const html = `<style>${style}</style><main class="spec m-menus">
        <header><h1 class="m-title">${escape(name)}</h1><div>${logo}<p class="rl-label">${escape(label)}</p></div></header>
        <div class="collection ${cls}">${content}</div></main>`
      await page.locator('#ui').evaluate((element, html) => {
        element.innerHTML = html
      }, html)
      const specimens = await page.evaluate(async () => {
        await Promise.all([...document.images].map((image) => image.decode()))
        await document.fonts.ready
        for (const node of document.querySelectorAll('[data-f], figcaption, h2')) {
          const box = node.getBoundingClientRect()
          if (
            box.top < 0 ||
            box.bottom > innerHeight ||
            box.left < 0 ||
            box.right > innerWidth ||
            box.height < 1 ||
            node.scrollWidth > node.clientWidth + 2 ||
            (node.localName === 'figure' && node.scrollHeight > node.clientHeight + 2)
          ) {
            throw Error(
              'Specimen overflow at ' +
                (node.dataset.f ?? node.textContent) +
                ' (' +
                node.scrollHeight +
                'px in ' +
                node.clientHeight +
                'px)',
            )
          }
        }
        return [...document.querySelectorAll('[data-f]')].map((node) => node.dataset.f)
      })
      for (const id of specimens) {
        if (!id || ids.has(id)) throw Error('Invalid specimen id ' + id)
        ids.add(id)
      }
      await capture(
        page,
        'library-' + slug,
        name + ' · ' + label,
        'Specimen board using original RIMLIGHT styles, assets and labels. The arrangement is for review.',
      )
    }
    const icons = Object.entries(g.iconPaths).map(([name, path]) =>
      figure(
        'icon-' + name,
        name,
        `<div class="mark"><svg class="m-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="currentColor" fill-rule="evenodd"/></svg></div>`,
      ),
    )
    icons.push(
      figure(
        'icon-favicon',
        'Favicon',
        '<div class="mark"><img src="./icon.svg" width="64" height="64" alt=""></div>',
      ),
    )
    icons.push(figure('icon-logo', 'Wordmark', `<div class="mark">${logo}</div>`))
    await board(
      'icons',
      'Icons & marks',
      'Menu and identity',
      'marks',
      `<div class="tiles" style="--columns:6">${icons.join('')}</div>`,
    )
    await board('type', 'Typography', 'Font specimens', 'type', typography())
    await board('colors', 'Color palette', 'Interface tokens', 'palette', await palette(page))
    await board('crews', 'Crew colors', 'Primary / secondary / dark', 'palette', teamColors(g.crews))
    await inputs(g, board)
    for (const start of [0, 5]) {
      const range = start ? '06 – 10' : '01 – 05'
      const crews = g.crews.slice(start, start + 5)
      await board(
        'portraits-' + (start ? 2 : 1),
        'Player portraits',
        'Crews ' + range,
        'roster',
        crews
          .map(
            (crew) =>
              `<section style="--shade:${crew.colors.dark};--accent:${crew.colors.primary}">
          <h2 class="rl-xc">${crew.name}</h2>` +
              crew.members
                .map((id) => {
                  const { nick } = g.roster.find((record) => record.id === id)
                  return figure(
                    'portrait-' + id,
                    crew.name + ' · ' + nick,
                    `<img src="${g.rosterPortraitPath(id)}" alt="${nick}">`,
                    nick,
                  )
                })
                .join('') +
              '</section>',
          )
          .join(''),
      )
      await board(
        'courts-' + (start ? 2 : 1),
        'Court artwork',
        'Courts ' + range,
        'venues',
        g.courts
          .slice(start, start + 5)
          .map(({ id, name, time, palette }) =>
            figure(
              'venue-' + id,
              name + ' · ' + time,
              `<img src="${g.courtPreviewPath(id)}" alt="${name}">`,
              `<b class="rl-xc">${name}</b><span>${time}</span>`,
              '--accent:' + palette.a,
            ),
          )
          .join(''),
      )
    }
  } finally {
    await page.close()
  }
}
