import { style } from './library.mjs'

// Each row identifies the original keyframes, an example selector, the
// duration in ms, the sampled fraction and a small subject for the effect.
// Use the game's keyframes directly. Scale the viewport-wide wipes to fit.
const sweep = 'cubic-bezier(.35,0,.2,1)'
const print = 'cubic-bezier(.5,0,.8,.5)'
const stamp = 'cubic-bezier(.3,0,.1,1)'
const boards = [
  [
    'lights',
    'Lights & lettering',
    [
      ['splash', '.splash .h', 1500, 0.68, 'logo', 'ease-in-out'],
      ['title-press', '.title-press', 2600, 0.46, 'Hit the breaker', 'ease-in-out'],
      ['lamp-on', '.lamps i.on', 300, 0.81, 'lamps'],
      ['word-on', '.sides-word.on', 260, 0.73, 'Orange'],
      ['pass-hot', '.title .m-word', 7000, 0.26, 'logo', 'ease-in-out'],
      ['lamp-hot', '.title.is-lit .m-word', 620, 0.37, 'logo'],
      ['rise-hot', '.calm .title.is-lit .m-word', 500, 0.66, 'logo'],
      ['beef-slap', '.beef-said .tt-in', 190, 0.59, 'Your move!', 'cubic-bezier(.5,0,.6,1)'],
      ['pass-cold', '.title .m-word', 7000, 0.62, 'logo', 'ease-in-out'],
      ['lamp-cold', '.title.is-lit .m-word', 560, 0.5, 'logo'],
      ['rise-cold', '.calm .title.is-lit .m-word', 500, 0.66, 'logo'],
      ['away', '.plate.away', 1200, 0.55, 'portrait', 'steps(2)'],
    ],
  ],
  [
    'menus',
    'Menus & input',
    [
      ['reveal-fwd', '.m-screen.in-fwd', 260, 0.48, 'venue', sweep],
      ['reveal-back', '.m-screen.in-back', 260, 0.48, 'venue', sweep],
      ['wipe-fwd', '.m-wipe.fwd i', 260, 0.31, 'wipe', sweep],
      ['wipe-back', '.m-wipe.back i', 260, 0.31, 'wipe', sweep],
      ['drawer-in', '.drawer-slab', 220, 0.39, 'Rules', 'var(--ease)'],
      ['ps-page', '.ps-page', 160, 0.37, 'The moves', 'var(--ease)'],
      ['fade-in', '.court-back', 240, 0.72, 'venue'],
      ['list-ends', '[data-scroll]', 1200, 0.5, 'list'],
      ['tag-in', '.tagline', 200, 0.86, 'Afterhours', 'steps(6)'],
      ['run-out', '.capture-time:after', 6000, 0.32, 'timer'],
      ['caret', '.typing-text i', 1100, 0.35, 'cursor', 'steps(1)'],
      ['refuse', '.typing-cells.shake', 220, 0.5, 'C D 3 _'],
    ],
  ],
  [
    'match',
    'Courts & results',
    [
      ['walk-in', '.walk-bg', 9000, 0.38, 'venue', 'cubic-bezier(.2,.6,.3,1)'],
      ['walk-up', '.walk-three li', 260, 0.38, 'portrait', 'var(--ease)'],
      ['song-turn', '.song i', 1800, 0.37, 'disc'],
      ['song-stick', '.song.is-new', 320, 0.43, 'record', 'cubic-bezier(.2,.9,.3,1)'],
      ['song-peel', '.song.is-new', 300, 0.38, 'record', 'ease-in'],
      ['tk-in', '.tk', 240, 0.35, 'Get low', 'cubic-bezier(.12,.86,.24,1)'],
      ['tk-out', '.tk.is-out', 200, 0.41, 'Get low', 'ease-in'],
      ['fade-out', '.is-calm .tk.is-out', 160, 0.38, 'Get low'],
      ['hs-in', '.nt', 160, 0.79, 'Bad line'],
      ['rs-light', '.rs-light', 260, 0.29, 'light', stamp],
      ['rs-ink', '.rs-ink', 240, 0.44, 'Final', stamp],
      ['rs-print', '.rs-name', 190, 0.88, 'Lifeguards', print],
      ['rs-face', '.rs-face', 280, 0.48, 'portrait', 'cubic-bezier(.2,.9,.2,1)'],
      ['rs-stat', '.rs-head', 200, 0.9, '21 – 18', print],
      ['rs-say', '.rs-say', 340, 0.74, 'On fire!'],
    ],
  ],
]

const css = `
  .fx figure { gap:13px; --accent:var(--hot) }
  .fx figure:nth-child(even), .fx figure[data-f$=cold] { --accent:var(--cold) }
  .fx figure[data-f$=hot] { --accent:var(--hot) }
  .fx figcaption { display:grid; justify-items:center; gap:7px; font-size:14px }
  .fx figcaption strong { color:var(--chalk); font-size:20px }
  .fx figcaption small { color:var(--accent); letter-spacing:.08em; font-size:12px }
  .fx .stage { height:90px; width:190px; display:grid; place-items:center;
    position:relative; overflow:hidden; color:var(--chalk); --u:.45px }
  .fx .stage svg { width:170px; fill:#fff5e8; overflow:visible }
  .fx .h { fill:var(--hot); opacity:var(--hot-on); filter:drop-shadow(0 0 6px var(--hot)) }
  .fx .c { fill:var(--cold); opacity:var(--cold-on); filter:drop-shadow(0 0 6px var(--cold)) }
  .fx .logo { --hot-on:.18; --cold-on:.18 }
  .fx .stage b { font-size:30px; text-transform:uppercase; color:var(--chalk) }
  .fx .stage b.rl-tag { font-size:27px; color:var(--accent) }
  .fx .stage .portrait { height:90px }
  .fx .stage .venue { width:100%; height:100%; object-fit:cover; position:absolute; inset:0 }
  .fx .light { width:165px; height:56px; background:linear-gradient(90deg,var(--accent),#ffe8ba) }
  .fx .stage .song { position:static; --u:.72px; transform:none; padding:0 12px }
  .fx .stage .song b { font-size:17px; color:var(--ink) }
  .fx .stage .song i { animation:none }
  .fx .stage .record { transform:rotate(-3deg) }
  .fx .stage .disc { background:none; padding:0; height:auto; clip-path:none }
  .fx .stage .disc i { width:77px; height:77px }
  .fx .stage .m-wipe { position:absolute; inset:0; width:100vw; height:600px; transform:scale(.1484); transform-origin:0 0 }
  .fx .stage .timer { width:166px; height:8px; background:#414050 }
  .fx .timer i { display:block; height:100%; background:var(--hot); transform-origin:left }
  .fx .cursor i { width:3px; height:26px; background:var(--hot); display:inline-block; margin-left:5px }
  .fx .list { display:grid; text-align:center; line-height:1.05; font-size:25px;
    mask-image:linear-gradient(transparent,#000 calc(var(--dim-t)*28px),#000 calc(100% - var(--dim-b)*28px),transparent) }
  .fx .lamps i.on { animation:none; height:34px; width:7px; background:var(--accent) }
`

function tile([name, selector, ms, fraction, subject, easing = 'linear'], logo) {
  const motion = `style="animation:${name} ${ms}ms ${easing} -${Math.round(ms * fraction)}ms both"`
  const venue = '<img class="venue" src="./img/courts/pier.webp" alt="Saltwater Pier"'
  const subjects = {
    logo: `<div class="logo" ${motion}>${logo}</div>`,
    lamps: `<div class="lamps" ${motion}>${'<i class="on"></i>'.repeat(10)}</div>`,
    portrait: `<img class="portrait" ${motion} src="./img/portraits/cannonball.webp" alt="Cannonball">`,
    venue: `${venue} ${motion}>`,
    wipe: `${venue}><div class="m-wipe ${name.slice(5)}"><i ${motion}></i></div>`,
    list: `<div class="list rl-xc" ${motion}>Pick-up<br>Afterhours<br>Online</div>`,
    timer: `<div class="timer"><i ${motion}></i></div>`,
    cursor: `<b class="cursor rl-xc">Alex<i ${motion}></i></b>`,
    disc: `<div class="song disc"><i ${motion}></i></div>`,
    record: `<div class="song record" ${motion}><i></i><b class="rl-tag">Circus Act</b></div>`,
    light: `<div class="light" ${motion}></div>`,
  }
  const kind = subject.endsWith('!') || name === 'tag-in' ? 'rl-tag' : 'rl-xc'
  const content = subjects[subject] ?? `<b class="${kind}" ${motion}>${subject}</b>`
  return `<figure data-f="fx-${name}" class="fx-${name}" aria-label="${name} · ${selector}">
    <div class="stage">${content}</div>
    <figcaption><strong>${name}</strong><span>${selector}</span>
      <small class="rl-num">${name === 'list-ends' ? 'SCROLL' : ms + ' MS'} · ${Math.round(fraction * 100)}%</small>
    </figcaption></figure>`
}

export async function effects({ open, capture }) {
  const page = await open({
    wait: '.splash',
    before: (p) => p.route('**/assets/index-*.js', (r) => r.abort()),
  })
  try {
    const logo = await page.locator('.splash svg').evaluate((node) => node.outerHTML)
    // Hold the labeled sample point even if the first image takes a frame to decode.
    await page.addStyleTag({
      content: '.fx *, .fx *::before, .fx *::after { animation-play-state:paused!important }',
    })
    await page.evaluate(() => {
      document.querySelector('#game').remove()
      document.querySelector('#ui').className = 'rl m-root'
    })
    for (const [index, [slug, title, rows]] of boards.entries()) {
      const markup = `<style>${style}${css}</style><main class="spec m-menus">
        <header><h1 class="m-title">${title}</h1><div>${logo}<p class="rl-label">MOTION · 0${index + 1} / 03</p></div></header>
        <div class="tiles fx" style="--columns:${rows.length / 3}">${rows.map((row) => tile(row, logo)).join('')}</div></main>`
      await page.locator('#ui').evaluate((node, html) => {
        node.innerHTML = html
      }, markup)
      await page.evaluate(async () => {
        await Promise.all([...document.images].map((image) => image.decode()))
        await document.fonts.ready
        // Allow the compositor to seek short transforms before taking the still.
        await Promise.all(
          document.getAnimations().map((animation) => {
            animation.pause()
            animation.currentTime = 0
            return animation.ready
          }),
        )
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        for (const tile of document.querySelectorAll('figure')) {
          const name = tile.dataset.f.slice(3)
          if (!tile.getAnimations({ subtree: true }).some((a) => a.animationName === name))
            throw Error('No animation for ' + name)
          if (tile.scrollHeight > tile.clientHeight + 1 || tile.scrollWidth > tile.clientWidth + 1)
            throw Error('Overflow in ' + name)
        }
      })
      await capture(
        page,
        'effects-' + slug,
        title + ' · Motion',
        'Original CSS keyframes on isolated samples. Labels show a source selector, duration and sample point. Scroll progress is represented on a time axis.',
        { phase: 0 },
      )
    }
  } finally {
    await page.close()
  }
}
