// Match surfaces. The stage is the game canvas alone. Names, scores, prompts,
// progress, stories and all controls remain HTML at every viewport size.
const lessons = [
  ['default', 'Walk around', 'Nobody here will stop you.', 'W A S D', 4, 'Any direction. The court is yours.'],
  ['run', 'Now run', 'The light at your feet is your breath.', 'W A S D + Shift', 3, 'Hold it down while you move. Let the light fill up again.'],
  ['shoot', 'Put one up', 'Hold it. Let go at the top of the jump.', 'J', 2, 'Walk closer. Hold, wait for the top, let go.'],
  ['pass', 'Share it', 'It goes where you point. Complete two passes.', 'F', 2, 'Look at a teammate and press it. Only catches count.'],
  ['trick', 'Three in a row', 'A direction and the button. Never the same twice.', 'W A S D + Space', 3, 'Start the next trick before the first ends. Left, then back, then right.'],
  ['dunk', 'Go up', 'Run at the rim. Keep running, then take off.', 'W A S D + Shift + J', 1, 'Sprint from further out and jump two steps before the rim.'],
  ['lob', 'Throw it up', 'A live ring around a teammate? Throw. They finish it.', 'E', 1, 'Wait until one of them runs at the rim. Then press once.'],
  ['special', 'Fire your special', 'Tricks load the tube. Scoring keeps it. Full? Hit it.', 'V', 5, 'Three different tricks, then a dunk. Do it again. The tube remembers.'],
  ['defense', 'Get low', 'Stay between them and the rim.', 'W A S D + Q', 3, 'Hold it when they have the ball. Slide with them.'],
  ['steal', 'Take it', 'Reach when the ball is on your side. Miss, and they’re gone.', 'Space', 1, 'Get within an arm of whoever has it. Then press once.'],
  ['block', 'Get a hand up', 'Jump with the shooter. Send it back or spoil it.', 'J', 1, 'Stay close and go up when they do.'],
]

// [headline, handwritten caption, graphic treatment]. These are the HUD's
// own short-lived, in-play callouts. Room messages use the status region.
const calls = {
  seven: ['Seven piece', 'Cannonball forgot there is a rim', 'stamp'],
  release: ['On the dot', 'Perfect release', 'timing'],
  deep: ['11.7 m', 'Bad shot, until it wasn’t', 'distance'],
  early: ['Early', 'Hold it to the top of the jump', 'timing'],
  late: ['Late', 'Let go a little sooner', 'timing'],
  ankles: ['Get up', 'Turnstile took the stairs. All of them.', 'scatter'],
  steal: ['Thanks for holding it', 'Turnstile → Cannonball', 'ribbon'],
  intercept: ['Wrong number', 'Turnstile → Cannonball', 'ribbon'],
  block: ['No vacancy', 'Try the fence, Turnstile', 'sign'],
  poster: ['Cannonball', 'With Turnstile in the way', 'poster'],
  dunk: ['Reverse', 'Excuse me, Turnstile', 'stamp'],
  lob: ['Room service', 'Third Rail watched the whole thing', 'scatter'],
  clock: ['Too slow', 'The clock ate it', 'ribbon'],
  'lights-out': ['Lights Out', 'Night shift starts now', 'electric'],
  'lights-on': ['Lights On', 'Cannonball don’t do darkness', 'electric'],
  heat: ['Heat Wave', 'Smells like Third Rail', 'electric'],
  air: ['Big Air', 'Third Rail, look up', 'electric'],
  freeze: ['Deep Freeze', 'Third Rail forgot how legs work', 'ice'],
  quake: ['Earthquake', 'Everybody sit down, Third Rail', 'electric'],
  'power-end': ['Earthquake is over', 'Back on solid ground', 'ribbon'],
  'game-point': ['Game point', 'Win by two, no favors', 'ribbon'],
  'paint-spray': ['Seven deep', 'One for every day of the week', 'spray'],
  'paint-tape': ['Seven piece', 'Third Rail is dizzy just watching', 'tape'],
  'paint-marker': ['Seven deep', 'Extra sauce, no napkins', 'marker'],
  'paint-stencil': ['Seven piece', 'Somebody check that ball for strings', 'stencil'],
  winner: ['Lifeguards', 'Sweep up. Next crew, bring snacks.', 'winner'],
}

const gaps = names => Object.fromEntries(names.map(name => [name, null]))
const catalog = names => Object.fromEntries(names.map(name => [name, 'live-' + name]))
export const screens = [
  {
    id: 'match', kind: 'page', title: 'On the court', route: '/match',
    requirements: [15, 16, 18, 19, 20, 21, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 48, 50, 51, 52, 58, 59, 60, 66],
    states: {
      default: 'live-play', loading: 'live-loading', error: null,
      'compact-loading': 'compact-live-loading', 'up-next': 'extra-next',
      intro: 'live-intro', 'intro-stacked': 'variant-stacked', 'skip-requested': null,
      tip: 'live-tip', shared: 'conditional-team', 'calm-commentary': 'variant-voice',
      ...catalog(['practice', 'replay', 'charged', 'tricks', 'repeat', 'arrows', 'remote-player']),
      ...gaps(['inbound', 'untimed', 'shooting', 'pass', 'defending', 'loose-ball', 'special-stopped', 'special-off', 'camera', 'edge']),
      ...catalog(Object.keys(calls)), 'alternate-block': 'conditional-block', 'score-flash': 'conditional-score',
    },
    not_applicable: {empty: 'A match starts only when the crews and venue have been chosen. The room handles empty seats.'},
  },
  {
    id: 'lesson', kind: 'page', title: 'The Lesson', route: '/open-gym/lesson',
    requirements: [24, 25, 26, 27, 29, 30, 33, 35, 50, 51, 56],
    states: {
      ...gaps(lessons.map(row => row[0])), default: 'live-lesson', run: 'live-lesson-chord',
      defense: 'live-lesson-defense', 'your-ball': 'live-lesson-ball', complete: 'live-lesson-done',
      ...gaps(lessons.map(row => row[0] + '-hint')),
      loading: null, error: null, 'gamepad-pass': null, 'switch-sides': null, 'auto-advance': null, success: null,
    },
    not_applicable: {empty: 'The eleven built-in objectives always begin with Walk around.'},
  },
  {
    id: 'pause', kind: 'dialog', title: 'Pause', opens_from: 'match',
    requirements: [22, 35, 36, 37, 48, 51, 53, 54, 55, 56, 64, 67],
    states: {
      default: 'live-pause', 'box-score': 'live-pause-box', moves: 'live-pause-moves',
      settings: 'live-pause-settings', sound: 'live-pause-all',
      restart: 'live-restart', confirm: 'live-quit', disconnect: 'live-disconnect', blur: 'live-blur',
      lesson: 'live-lesson-pause', spectator: 'live-spectator-pause', online: 'live-online-pause',
      recall: 'live-recall', 'leave-room': 'live-online-quit',
      ...gaps(['busy', 'failed', 'skip-class', 'practice', 'guest', 'scroll', 'picture', 'game', 'controls']),
    },
    not_applicable: {invalid: 'The menu has no free-form fields. Quick settings use bounded sliders and fixed choices.'},
  },
  {
    id: 'box-score', kind: 'dialog', title: 'Live box score', opens_from: 'match',
    requirements: [22, 53, 59, 61],
    states: {default: 'live-stats', 'mid-game': null, edge: null},
    not_applicable: {busy: 'Live totals are already in memory. The overlay does not submit an action.', invalid: 'The live box score is read-only.'},
  },
  {
    id: 'results', kind: 'page', title: 'The Outage', route: '/match/results',
    requirements: [6, 19, 23, 41, 49, 52, 53, 59, 64],
    states: {
      default: 'live-results', compact: 'compact-live-results',
      ...catalog(['numbers', 'no-bill', 'block-win', 'block-loss', 'series', 'rematch', 'rematch-timeout']),
      spectator: 'live-spectator-results',
      ...gaps(['loading', 'error', 'partial', 'edge', 'shutout', 'locked', 'offline', 'success', 'rematch-failed']),
    },
    not_applicable: {empty: 'A completed match always has a winner and final score. Abandoned matches return directly to the menu.'},
  },
  {
    id: 'match-connection', kind: 'notification', title: 'Room updates during play', opens_from: 'match',
    requirements: [45, 48, 64, 67],
    states: {
      info: 'live-pregame', success: null, warning: 'live-bad-line', danger: null,
      'with-action': 'live-cpu', persistent: 'live-line', waiting: 'live-waiting', empty: 'live-empty-match',
      'during-special': 'conditional-line', stacked: null,
    },
  },
]

const teams = ['Lifeguards', 'Third Rail']
const roster = [
  ['cannonball', 'Cannonball'], ['lanes', 'Lanes'], ['whistle', 'Whistle'],
  ['turnstile', 'Turnstile'], ['laststop', 'Last Stop'], ['express', 'Express'],
]
const button = 'btn btn--secondary'
const primary = 'btn btn--primary'
const keys = combo => combo.split(' ').map(key => key === '+' ? '+' : `<kbd>${key}</kbd>`).join(' ')
function links({href, esc}) {
  return (id, state, label, style = button, attrs = '') =>
    `<a href="${href(id, state)}" class="${style}" ${attrs}>${esc(label)}</a>`
}

function walkIn({id, state}, api) {
  const {go, court, portrait} = api
  const lesson = id === 'lesson'
  const pier = state === 'up-next'
  const error = state === 'error'
  const compact = state === 'compact-loading'
  const venue = pier ? 'Saltwater Pier' : 'The Underline'
  const squad = lesson ? [['express', 'Express'], ['ledge', 'Ledge'], ['trovao', 'Trovão'],
    ['funnelcake', 'Funnel Cake'], ['whistle', 'Whistle'], ['antenna', 'Antenna']] : roster
  const people = squad.map(([icon, name]) => `<li><img alt="" src="${portrait(icon)}"><span>${name}</span></li>`).join('')
  const next = lesson ? 'live-lesson' : 'live-intro'
  const back = lesson ? 'local-gym' : 'local-court-underline'
  return {
    immersive: true, heading: error ? 'Court unavailable' : 'Up next · ' + venue,
    note: error ? 'Your crew and rules stay selected while you retry.' :
      'Court loading holds at 58%. When the court is ready, the game moves on automatically.',
    body: `<div class="play-in${compact ? ' play-in--small' : ''}">
      <img class="play-stage" src="${court(pier ? 'pier' : 'underline')}" alt="">
      <div class="play-in__copy">
        <p class="eyebrow">${pier ? 'Golden hour · The far end, past the big wheel' : '1:10 AM · Gantry Street, below the tracks'}</p>
        <h2 class="display">${venue}</h2>
        <p class="play-slip">${lesson ? 'The Lesson · No house rule' : pier ? 'Home of High Tide · Up next, Circus Act by JMHBM' : '<b>Live Rail</b> · Something down here is still live. Turbo refills 30% faster.'}</p>
        <p>${lesson ? 'Open Gym' : 'Pick-up'} · ${pier ? 'High Tide' : 'Third Rail'} home court</p>
      </div>
      <aside class="play-flyer">
        <h3 class="display">House rules</h3>
        <ol><li>There are no fouls.</li><li>Stop asking about fouls.</li><li>Shoes on. Bare feet are a personal choice.</li></ol>
        <span class="tag">The management</span>
      </aside>
      <div class="play-in__lineup">
        ${error ? `<div role="alert"><h3>The court didn’t load</h3><p>Check your connection. Your six players are still here.</p></div>` :
          `<div role="status"><b>${pier ? 'Up next · ' : ''}Getting the court ready · 58%</b>
            <progress value="58" max="100" aria-label="Court loading"></progress></div>`}
        <ul aria-label="Starting six">${people}</ul>
        <div class="actions">${error ? links(api)(id, 'loading', 'Try again', primary) : go(next, lesson ? 'Start the lesson' : 'Meet the crews', primary)}
          ${go(back, lesson ? 'Open Gym' : 'Change court')}</div>
      </div></div>`,
  }
}

function introduction({state}, {go, stage, portrait, href}) {
  const multiple = state !== 'intro'
  const waiting = state === 'skip-requested'
  return {
    immersive: true, heading: 'The Underline · Introductions',
    note: 'Each local player confirms a skip. The tip starts when everyone agrees or the introduction ends.',
    body: `<div class="play-intro">
      <img class="play-stage" src="${stage('live-intro')}" alt="">
      <div class="play-intro__title"><p class="eyebrow">1:10 AM · Gantry Street, below the tracks</p>
        <h2 class="display">The Underline</h2>
        <p class="play-slip"><b>Live Rail</b> · Turbo refills 30% faster.</p></div>
      <div class="play-intro__teams${multiple ? ' play-intro__teams--stacked' : ''}">
        ${teams.map((team,i) => `<section>
          <div><h3 class="eyebrow">${team}</h3>
          <ul class="display">${roster.slice(i*3,i*3+3).map(([,name], index) =>
            `<li>${name}${!index && (!i || multiple) ? ` <small>${!multiple ? 'P1' : i ? 'Kai' : 'Alex'}</small>` : ''}</li>`).join('')}</ul>
          </div><img src="${portrait(i ? 'turnstile' : 'cannonball')}" alt="">
          <p class="play-slip tag">${i ? 'I don’t play for parks or attention.' : 'I clocked you. I needed a calendar.'}</p>
        </section>`).join('')}
      </div>
      <div class="play-intro__start">
        <strong>${waiting ? '1 of 2 ready · Waiting for Kai' : 'First to 21 · Win by two'}</strong>
        ${multiple && !waiting ? `<a class="${primary}" href="${href('match','skip-requested')}">${keys('J')} Request skip</a>` : go('live-tip', waiting ? 'Kai · Skip intro' : 'J · Skip intro', primary)}
      </div>
    </div>`,
  }
}

function scoreboard(state, lesson) {
  const practice = state === 'practice' || lesson
  const timed = !practice && !['untimed', 'tip', 'winner'].includes(state)
  const ready = ['charged', 'calm-commentary'].includes(state)
  const special = ['lights-out','heat','air','freeze','quake'].includes(state)
  const home = ready || ['tricks','seven','release'].includes(state) ? 15 : state === 'winner' ? 21 :
    state === 'game-point' ? 20 : state === 'remote-player' ? 9 : state === 'edge' ? 30 :
    calls[state] || ['score-flash','alternate-block','repeat','arrows','special-stopped'].includes(state) ? 17 : 0
  const away = home === 30 ? 29 : home === 21 ? 18 : home === 20 ? 20 : home === 9 ? 8 : home ? 11 : 0
  const time = ready ? 3 : state === 'clock' ? 0 : state === 'remote-player' ? 7 : home ? 12 : 20
  const side = (i) => `<div class="play-board__side">
    <div class="play-board__team display"><span>${teams[i]}</span> <strong>${i ? away : home}</strong></div>
    ${state === 'special-off' ? '' : `<meter min="0" max="100" value="${ready ? 100 : special && !i ? 0 : home ? (i ? 25 : 60) : 0}" aria-label="${teams[i]} energy"></meter>`}
    ${i === 0 && state !== 'special-off' ? `<span class="play-board__power">
      ${special ? calls[state][0] + (state === 'lights-out' ? ' · 12s' : ' · 7s') : ready ? keys('V') + ' Lights Out' : 'Lights Out ' + keys('X')}</span>` :
      i && ready ? '<span class="play-board__power">Heat Wave · Loaded</span>' : ''}
  </div>`
  return `<section aria-label="Scoreboard" class="play-board">
    ${side(0)}
    <div class="play-board__time${ready || state === 'clock' ? ' play-board__time--low' : ''}">
      <span>${practice ? 'Open run' : timed ? 'To 21' : state === 'tip' ? 'Jump' : state === 'winner' ? 'Final' : 'To 21'}</span>
      ${timed ? `<strong aria-label="${time} seconds on the shot clock">${time}</strong>` : state === 'untimed' ? '<span>No clock</span>' : ''}
    </div>
    ${side(1)}
  </section>`
}
function athleteTags(state, lesson) {
  const remote = state === 'remote-player'
  const shared = state === 'shared'
  const low = state === 'charged'
  const name = state === 'edge' ? 'No Ceiling' : lesson ? 'Express' : 'Cannonball'
  return `<div class="play-tags">
    <span class="play-tag play-tag--mine"><b>${shared ? 'P1 · Alex' : 'P1'}</b> ${name}
      <meter aria-label="Stamina" min="0" max="100" value="${low ? 9 : 75}"></meter>
    </span>
    ${low || state === 'pass' || shared ? `<span class="play-tag play-tag--catch">${shared ? 'P2 · Kai' : keys('F')} Whistle</span>` : ''}
    ${remote ? '<span class="play-tag play-tag--away">Kai</span>' : ''}
    ${state === 'arrows' ? '<b class="play-edge">◀ P1</b><b class="play-edge">Ball ▶</b>' : ''}
    ${state === 'shooting' ? '<span class="play-ring" role="img" aria-label="Release ring nearing the perfect window"></span>' : ''}
    ${state === 'score-flash' ? '<b class="play-flash">+2</b>' : ''}
  </div>`
}

function headline(state, api) {
  if (state === 'tricks' || state === 'repeat') {
    const same = state === 'repeat'
    return `<div class="play-chain" role="status">
      <strong class="tag">${same ? '×0.5' : '×1.5'}</strong>
      <ol class="display"><li>Behind the Back</li>${same ? '<li><s>Behind the Back</s></li>' : '<li>Between the Legs</li><li>Crossover</li>'}</ol>
    </div>`
  }
  const row = state === 'alternate-block' ? ['No vacancy', 'Last seen below · Out', 'sign'] :
    state === 'score-flash' ? ['Turnstile', 'In the way', 'poster'] : calls[state]
  if (!row) return ''
  const [title, subtitle, style] = row
  return `<div class="play-call play-call--${style}" role="status">
    ${style === 'poster' ? `<span>Live on this corner</span>${state !== 'score-flash' ? `<img src="${api.portrait('cannonball')}" alt="">` : ''}` : ''}
    ${state === 'deep' ? '<span>6–0 run · Third Rail, say something</span>' : ''}
    <h2 class="display">${title}</h2><p class="tag">${subtitle}</p>
  </div>`
}

function lessonCard(state, link, go) {
  if (state === 'success') return `<section class="play-coach">
    <span class="eyebrow">11 of 11 · Passed</span><h2 class="display">Class dismissed</h2>
    <p>All eleven skills down. Take them into Pick-up.</p>
    <div class="actions">${go('local-sides','Play Pick-up',primary)}${go('local-graduated','Open Gym')}</div></section>`
  if (state === 'switch-sides') return `<section class="play-coach play-coach--cold">
    <span class="eyebrow">Offense complete</span><h2 class="display">Make a stop</h2>
    <p>Whistle, Antenna and Satellite have the ball. Stay between them and the rim.</p>
    ${go('live-lesson-defense','Start defense',primary)}</section>`
  const hint = state.endsWith('-hint')
  const step = state === 'your-ball' ? 'defense' : state === 'gamepad-pass' ? 'pass' : state.replace(/-hint$/, '')
  const index = Math.max(0, lessons.findIndex(row => row[0] === step))
  const [id, title, text, combo, count, nudge] = lessons[index]
  const next = index === 7 ? 'switch-sides' : lessons[index + 1]?.[0] || 'success'
  const done = ['complete', 'auto-advance'].includes(state)
  const ours = state === 'your-ball'
  const progress = done ? count : hint ? Math.max(0, count - 1) : 0
  return `<section class="play-coach${index >= 8 ? ' play-coach--cold' : ''}">
    <span class="eyebrow">${index >= 8 ? 'Defense' : 'Offense'} · ${index+1} of 11</span>
    <h2 class="display">${ours ? 'Your ball' : title}</h2>
    <p>${ours ? 'Throw it up, then it’s theirs.' : hint ? nudge : text}</p>
    <div class="play-keys">${keys(ours ? 'J' : state === 'gamepad-pass' ? 'LS + A' : combo)}</div>
    <div class="play-progress" role="progressbar" aria-label="Objective progress" aria-valuemin="0" aria-valuemax="${count}" aria-valuenow="${progress}">
      ${Array.from({length:count},(_,i)=>`<span class="${i < progress ? 'is-filled' : ''}"></span>`).join('')}
    </div>
    ${done ? `<b role="status">${state === 'complete' ? '✓ Walk complete' : 'Time’s up. Moving on to running.'}</b>` : ''}
    <div class="actions">${link('lesson', ours ? 'defense' : !done && !index ? 'complete' : next, ours ? 'Give it back' : index === 10 ? 'Finish lesson' : 'Next step', primary)}
      ${!ours && !done ? link('lesson',hint ? id : id + '-hint',hint ? 'Back' : 'Hint') : ''}</div>
  </section>`
}



const prompts = {
  default: ['J', 'Hold to shoot. Let go at the top.', 'live-release'],
  tip: ['J', 'Jump when the ball is at its highest', 'live-play'],
  shared: ['P1 J', 'Jump when the ball is at its highest', 'live-play'],
  'calm-commentary': ['X', 'Switch special', 'live-heat'],
  charged: ['V', 'Lights Out · Both teams loaded', 'live-lights-out'],
  inbound: ['F', 'Inbound to the open teammate', 'live-play'],
  untimed: ['J', 'Take your time. The shot clock is off.', 'live-release'],
  shooting: ['J', 'Release at the top of the jump', 'live-release'],
  pass: ['F', 'Whistle is open. Pass now.', 'live-lob'],
  defending: ['Q', 'Get low, stay in front', 'live-steal'],
  'loose-ball': ['Space', 'Dive for the loose ball', 'live-play'],
  'special-off': ['Space', 'Specials off · Play for style', 'live-tricks'],
  'special-stopped': ['X', 'Intercepted · Heat Wave ends early', 'live-play'],
  camera: ['C', 'Playmaker · Cycle camera', 'live-play'],
  practice: ['J', 'Shoot around · No clock or target', 'live-release'],
  tricks: ['Space', 'Change direction to keep the chain going', 'live-seven'],
  repeat: ['Space', 'Same move twice. Switch it up.', 'live-tricks'],
  replay: ['J', 'Skip replay', 'live-play'],
  winner: ['J', 'See tonight’s results', 'live-results'],
  'game-point': ['J', 'Play the next possession', 'live-winner'],
  'remote-player': ['F', 'Pass to Whistle', 'live-play'],
  arrows: ['C', 'Bring the ball back into view', 'live-play'],
}
function play(scene, api) {
  const {state, id} = scene
  const {stage, go, href} = api
  const lesson = id === 'lesson'
  if (['loading','compact-loading','up-next','error'].includes(state)) return walkIn(scene, api)
  if (['intro','intro-stacked','skip-requested'].includes(state)) return introduction(scene, api)
  const replay = state === 'replay'
  const surface = state === 'lights-out' ? 'live-lights-out' : state === 'tip' ? 'live-tip' : 'live-play'
  const pause = lesson ? 'live-lesson-pause' : state === 'remote-player' ? 'live-online-pause' : 'live-pause'
  const [key, hint, destination] = prompts[state] ?? ['J', 'Play on', 'live-play']
  const commentator = !lesson && ['default','tip','shared','charged','calm-commentary'].includes(state)
  const resume = `<a class="${primary}" href="${href(destination)}">${keys(key)} ${hint}</a>`
  const note = lesson ?
    'Practice time pauses with the menu. A hint appears after 26 seconds on offense or 13 on defense. A completed objective holds for 1.15 seconds.' :
    state === 'winner' ? 'The winning call holds for 4.6 seconds outside replay. Skip to open the results.' :
    replay ? 'The highlight plays once. Skip returns to the live possession.' :
    'This frame holds the score and player positions still. Use the action links to move between examples.'
  return {
    immersive: true, heading: lesson ? 'The Lesson' : replay ? 'Replay' : 'Lifeguards vs Third Rail · The Underline',
    note,
    body: `<div class="play-floor${state === 'camera' ? ' play-floor--wide' : ''}">
      <img src="${stage(surface)}" alt="The Underline basketball court under the elevated tracks" class="play-stage">
      ${replay ? '<h2 class="play-replay display">▶ Replay</h2>' : scoreboard(lesson ? 'practice' : state, lesson)}
      ${commentator ? `<aside class="play-voice">
        <b>${state === 'calm-commentary' ? 'Lanes' : 'Late Fee'}</b>
        <p>${state === 'calm-commentary' ? 'No.' : 'Trains every thirty-five seconds down here. Still faster than Third Rail.'}</p>
      </aside>` : ''}
      ${replay ? '' : athleteTags(lesson ? 'lesson' : state, lesson)}
      ${lesson ? lessonCard(state, links(api), go) : headline(state,api)}
      <nav aria-label="Match actions" class="play-commands">
        ${lesson ? '' : resume}
        ${state === 'winner' || replay ? '' : `<div class="actions">
          ${go('live-stats', 'Tab · Box score')}
          ${state === 'practice' ? links(api)('pause','practice','Esc · Pause') : go(pause, 'Esc · Pause')}
        </div>`}
      </nav>
    </div>`,
  }
}

const columns = [
  ['PTS','Points'],['FG','Field goals'],['Deep','Long shots'],['Dunk','Dunks'],
  ['AST','Assists'],['REB','Rebounds'],['STL','Steals'],['BLK','Blocks'],
  ['ANK','Ankles broken'],['Lost','Turnovers'],['Style','Style points'],
]
const stats = [
  [13,'10/13','3/4',4,0,0,0,0,3,0,0],
  [5,'5/8','0/0',0,4,0,0,0,0,0,0],
  [3,'3/6','0/0',0,0,5,0,0,0,0,0],
  [9,'8/13','1/4',0,0,0,0,0,0,0,0],
  [4,'4/6','0/0',0,0,0,0,2,0,0,0],
  [5,'5/7','0/0',0,3,0,0,0,0,0,0],
]
function boxScore(mode = 'live') {
  const ongoing = mode === 'mid-game'
  const blank = mode === 'live'
  const rows = stats.map((values,i) => blank ? [0,'0/0','0/0',0,0,0,0,0,0,0,0] :
    ongoing ? [[6,'5/6','1/2',2],[2,'2/3','0/0',0],[1,'1/3','0/0',0],
      [4,'3/5','1/2',0],[2,'2/3','0/0',0],[2,'2/3','0/0',0]][i].concat([0,0,0,0,0,0,0]) : values)
  function sums(i) {
    return columns.map((_,j) => {
      const vals = rows.slice(3*i,3*i+3).map(row => row[j])
      if (typeof vals[0] === 'number') return vals.reduce((a,b)=>a+b,0)
      return [0,1].map(k=>vals.reduce((a,b)=>a+Number(b.split('/')[k]),0)).join('/')
    })
  }
  const cells = values => values.map(value=>`<td>${value}</td>`).join('')
  return `<div class="table-wrap play-box" tabindex="0" role="region" aria-label="Box score, scroll for more columns">
    <table class="table"><caption class="sr-only">${blank || ongoing ? 'Live' : 'Final'} totals and individual statistics</caption>
    <thead><tr><th scope="col">Player</th>${columns.map(([short,long]) => `<th scope="col"><abbr title="${long}">${short}</abbr></th>`).join('')}</tr></thead>
    ${teams.map((team,i) => `<tbody><tr><th scope="row">${team}</th>${cells(sums(i))}</tr>
      ${roster.slice(3*i,3*i+3).map(([,name],j) => `<tr><th scope="row">${mode==='edge' && !i && !j ? 'No Ceiling' : name}</th>
        ${cells(rows[3*i+j])}</tr>`).join('')}</tbody>`).join('')}
    </table></div>`
}

function scoreboardDialog({state}, {go}) {
  const mid = state === 'mid-game'
  return {
    heading: 'Box score', subtitle: mid ? 'Lifeguards 9 · Third Rail 8' : state === 'edge' ? 'Lifeguards 21 · Third Rail 18' : 'Lifeguards 0 · Third Rail 0',
    body: boxScore(mid ? state : state === 'edge' ? state : 'live'),
    className: 'dialog--wide', background: mid ? 'live-remote-player' : state === 'edge' ? 'live-winner' : 'live-play',
    actions: go(mid ? 'live-remote-player' : state === 'edge' ? 'live-winner' : 'live-play', 'Back to court',primary),
    note: 'Hold Tab or View to check the numbers. Release to return to play. Scroll across the table for more columns.',
  }
}

const quickControls = [
  ['Music',60], ['Song',['Fugitive · JMHBM', 'Territorial · JMHBM']], ['Court sounds',90],
  ['Camera',['Playmaker','Sideline','Baseline']], ['Camera distance',['Normal','Near','Far']],
  ['Camera shake',100], ['Release ring',['On','Off']], ['Names overhead',['On','Off']],
  ['Hints',['On','Off']], ['Trash talk',['Plenty','Some','Off']], ['Scoreboard size',100],
]
const panels = {
  sound: [['Everything',100], ['Music',60], ['Court sounds',90], ['Crowd',70], ['Voices',80]],
  picture: [['Quality',['Auto','High','Low']], ['Fullscreen',['Off','On']], ['Camera shake',100], ['Contrast',['Normal','High']]],
  game: quickControls.slice(3,10),
  controls: [['Device',['Keyboard','Controller']], ['Move',['W A S D','Arrow keys']], ['Shoot',['J','Mouse 1']], ['Pass',['F','K','Mouse 2']]],
}
function quickSettings(state, link) {
  const extended = state in panels
  const items = state === 'scroll' ? quickControls.slice(5) : panels[state] || quickControls
  return `<div class="play-adjust">${state === 'scroll' ? link('pause','settings','↑ Back to music',button) : ''}${extended ? `<nav aria-label="Settings pages" class="actions">
    ${Object.keys(panels).map(name=>link('pause',name,name,button,state===name?'aria-current="page"':'')).join('')}</nav>` : ''}
    ${items.map(([name,value])=>`<label>${name}
      ${Array.isArray(value) ? `<select class="input">${value.map(option=>`<option>${option}</option>`).join('')}</select>` :
        `<span><input type="range" min="0" max="${name === 'Scoreboard size' ? 150 : 100}" value="${value}">
          <output>${value}</output></span>`}
    </label>`).join('')}
    ${extended ? '' : link('pause','sound','Everything else', button)}
  </div>`
}

function pause({state}, api) {
  const {go} = api
  const link = links(api)
  const online = ['online','guest','spectator','recall','leave-room','busy','failed'].includes(state)
  const lesson = state === 'lesson' || state === 'skip-class'
  const practice = state === 'practice'
  const moving = online ? 'live-remote-player' : lesson ? 'live-lesson' : practice ? 'live-practice' : 'live-play'
  const back = online ? 'live-online-pause' : lesson ? 'live-lesson-pause' : 'live-pause'
  const choices = {
    restart: ['Start over?', 'Same six, same court and rules. The current score and stats will be lost.', 'Start over', 'live-loading'],
    confirm: ['Walk off?', 'This ends your game without a final result. Your current score will be lost.', 'Walk off', 'menu'],
    'skip-class': ['Skip class?', 'Return to Open Gym. You’ll need to start over to earn a pass.', 'Skip class', 'local-gym'],
    'leave-room': ['Leave the match?', 'The crew keeps playing and the CPU takes your place.', 'Walk off', 'online-directory'],
    recall: ['Call everyone back?', 'This ends the game for everyone in CD34. No result will be saved.', 'Return to lobby', 'online-host'],
  }
  const common = {className:'dialog--wide play-pause',background:moving}
  if (choices[state]) {
    const [heading, subtitle, label, dest] = choices[state]
    return {...common, heading, subtitle, body: `<p class="play-caution">${online ? 'Room CD34 · 9–8' : lesson ? 'The Lesson · Not passed' : 'The Underline · 0–0'}</p>`,
      actions: go(back,'Cancel',button) + (state === 'recall' ? link('pause','busy',label,'btn btn--danger') : go(dest,label,'btn btn--danger')),
      note: 'Escape cancels the confirmation. Focus starts on a safe action.'}
  }
  if (state === 'busy' || state === 'failed') {
    const busy = state === 'busy'
    return {...common, heading: busy ? 'Calling the crew back' : 'The room didn’t answer',
      subtitle: 'Room CD34 · Lifeguards 9 · Third Rail 8',
      body: busy ? '<p role="status">Waiting for the host to close out this game. The clock keeps running until then.</p>' :
        '<p role="alert">The line dropped. Your crew is still on the court. Check your connection and try again.</p>',
      actions: go(back,'Back to pause') + (busy ? '<button type="button" class="btn" disabled aria-busy="true">Returning…</button>' : link('pause','busy','Try again',primary)),
      note: 'Closing the menu does not send a second request.'}
  }
  const heading = online ? 'The game goes on' : state === 'disconnect' ? 'The pad went dark' : state === 'blur' ? 'You looked away' : 'Hold that thought'
  const subtitle = state === 'spectator' ? 'You’re only watching. Take your time.' : online ? 'Stay a little longer and the CPU runs for you.' :
    lesson ? 'The Lesson · Offense' : practice ? 'Shoot Around · Open run' : 'Lifeguards 0 · Third Rail 0'
  const panel = ['box-score','moves','settings','scroll'].includes(state) || state in panels
  const resume = go(moving, online ? 'Back in' : 'Play on', primary)
  const menu = `<nav aria-label="Pause choices" class="play-pause__words display">
    ${resume}
    ${link('pause','box-score','Box score','play-word')}
    ${link('pause','moves','Moves','play-word')}
    ${link('pause','settings','Settings','play-word')}
    ${online ? (state === 'guest' ? '' : link('pause','recall','The lobby','play-word')) : lesson ? '' : link('pause','restart','Start over','play-word')}
    ${link('pause',online?'leave-room':lesson?'skip-class':'confirm',lesson?'Skip class':'Walk off','play-word')}
  </nav>`
  const moves = `<div class="play-moves"><h3 class="display">Cannonball · With the ball</h3>
    <p>${keys('Space + W A S D')} Chain different moves to build energy.</p>
    <dl>${[['At the rim','In and Out · Keyhole · Orbit'],['To the side','Crossover · Behind the Back'],['Away','Step Back · Snatch Back'],['Nothing held','Hesitation'],['Shoot','J · Hold. Let go at the top.']].map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${go('local-guide-1','Open the move guide')}</div>`
  const panelTitle = state === 'box-score' ? 'Box score' : state === 'moves' ? 'Moves' : 'Settings'
  const body = panel ? state === 'box-score' ? boxScore() : state === 'moves' ? moves : quickSettings(state,link) :
    `<div class="play-pause__split">${menu}<div>
      ${state === 'disconnect' ? '<p role="alert">Reconnect the controller or press a key to continue.</p>' :
        state === 'blur' ? '<p>Return to the court to play on.</p>' : ''}
      <p class="tag">The Underline</p>
      <p class="eyebrow">${online ? 'Room CD34 · 9–8' : 'Gantry Street · 1:10 AM'}</p>
      <p>♪ ${online ? 'Territorial' : 'Fugitive'} · JMHBM</p>
    </div></div>`
  return {...common,heading:panel ? panelTitle : heading, subtitle, body,
    actions:panel ? go(state in panels ? 'live-pause-settings' : 'live-pause','Back') + resume : '',
    note: online ? 'Online play continues while this menu is open.' : 'The possession and clock stay frozen until you resume.'}
}


function receipt(team, online) {
  const rows = online ? [] : [['Shots, returned','6.00'],['Excuses','declined']]
  rows.push(['Asking about it','99.00'])
  return `<aside class="press-receipt"><h3 class="tag">Late Fee</h3>
    <p>Bill to <b>${team}</b></p>
    <dl>${rows.map(([item,cost])=>`<dt>1 × ${item}</dt><dd>${cost}</dd>`).join('')}
      <dt>Due now</dt><dd>${online ? '99.00' : '105.00'}</dd></dl>
    <small>Cash only. Third time asking.</small></aside>`
}
function awards(loss, state, online) {
  const rows = loss ? [
    ['Detour of the night','Cannonball','Three people still turning around.'],
    ['Table service','Express','Three assists. No tips.'],
    ['The wall','Lanes','Two shots sent back.'],
  ] : [
    ['Table service','Lanes','Four served hot. No tips.'],
    ['Night janitor','Whistle','Five rebounds swept up.'],
    ['Was also there','Last Stop','Two blocks. Two witnesses.'],
  ]
  return `<div class="press-awards"><div>${rows.map(([title,name,desc])=>
    `<article><h3>${title}</h3><b class="display">${name}</b><p>${desc}</p></article>`).join('')}</div>
    ${state === 'no-bill' ? '' : receipt(teams[loss ? 0 : 1], online)}</div>`
}
function results({state}, api) {
  const {go, portrait} = api
  const link = links(api)
  const loss = state === 'block-loss'
  const campaign = loss || state === 'block-win'
  const online = ['series','spectator','rematch','rematch-timeout','rematch-failed','offline','success'].includes(state)
  const winner = teams[Number(loss)]
  const loser = teams[Number(!loss)]
  const [portraitId,name] = roster[loss ? 3 : 0]
  const score = state === 'shutout' ? [15,0] : state === 'edge' ? [30,29] : [21,18]
  const loading = state === 'loading'
  const failed = state === 'error'
  const points = state === 'shutout' ? 10 : state === 'edge' ? 22 : 13
  const clocked = state === 'locked'
  const numbers = state === 'numbers'
  const mast = `<header class="press-mast">
    <p class="display">The Outage</p>
    <span>Printed when the power allows</span><span>No. 1 · Dec 23, 2026<br>Price ${state === 'no-bill' ? 'one bucket' : 'one buck'}</span>
  </header>`
  const status = {
    offline: 'You’re offline. Tonight’s result is still here. Reconnect to ask for a rematch.',
    'rematch-failed': 'The room closed before Kai could answer. Join another crew to play again.',
    success: 'Everyone is ready. The same six go back on the court.',
    spectator: 'Watching only · Seated players choose the rematch.',
    rematch: 'Waiting for Kai to agree. You can return to the lobby.',
    'rematch-timeout': 'Kai hasn’t answered in eight seconds. A CPU can take the open seat.',
    locked: 'The ink is drying. Match choices unlock in a moment.',
  }[state]
  const narrative = state === 'edge' ? [['30–29','Cannonball hit the hard cap with a free lane.'],['29–29','Express tied it from deep.']] :
    state === 'shutout' ? [['15–0','Cannonball called game.'],['12–0','Lanes found Whistle under the rim.']] :
    loss ? [['18–15','Turnstile used Cannonball as a ladder.'],['15–15','Lanes sent Turnstile back to the station.']] :
    [['18–15','Cannonball went over Turnstile. There are pictures.'],['15–15','Last Stop sent Cannonball home without the ball.']]
  const controls = {
    'block-win': go('local-recruit','Next block',primary) + go('live-loading','Run it back'),
    'block-loss': go('live-loading','Run it back',primary) + go('local-city','Back to the map'),
    spectator: '',
    series: go('live-rematch','Run it back',primary) + go('online-host','Back to the lobby'),
    rematch: '<button type="button" class="btn" disabled aria-busy="true">Waiting for Kai</button>' + go('online-host','Back to the lobby',primary),
    'rematch-timeout': go('online-countdown','Start without Kai',primary) + go('online-host','Back to the lobby'),
    'rematch-failed': go('online-directory','Find another game',primary),
    offline: go('online-retry','Reconnect',primary),
    success: go('online-countdown','Go to tip-off',primary),
    locked: '<button type="button" class="btn" disabled>Run it back</button><button type="button" class="btn" disabled>Change crews</button>',
  }[state] ?? go('live-loading','Run it back',primary) + go('local-draft','Change crews')
  const actions = controls + (clocked ? '<button type="button" class="btn" disabled>Walk home</button>' : go('menu','Walk home',state === 'spectator' ? primary : button))
  const tabs = `<nav class="press-sections" aria-label="Results pages">
    ${link('results','default','Front page','btn',!numbers?'aria-current="page"':'')}
    ${link('results','numbers','The numbers','btn',numbers?'aria-current="page"':'')}
  </nav>`
  const summary = `<section class="press-report">
    <h2 class="display">${winner}</h2>
    <p class="display">${loss ? 'Third Rail keep the ball, the court and the receipt' :
      state === 'shutout' ? 'Third Rail leave without a bucket' : 'Third Rail take the night bus home'}</p>
    <div class="press-line"><div>
      <p class="press-score display"><span>${score[0]}</span>–${score[1]}</p>
      <b>${loser}${online ? ' · 5–2 tonight' : ''}</b></div>
      <dl>${narrative.map(([at,description])=>`<dt>${at}</dt><dd>${description}</dd>`).join('')}</dl>
    </div>
  </section>`
  const front = loading ? `<div class="press-placeholder" aria-busy="true">
      <p role="status">Printing the final score…</p><span class="skeleton skeleton--title"></span>
      <span class="skeleton skeleton--text"></span><span class="skeleton skeleton--rect"></span>
      <span class="skeleton skeleton--text"></span><span class="skeleton skeleton--text"></span></div>` :
    failed ? `<section role="alert" class="play-caution"><h2 class="display">The paper didn’t print</h2>
      <p>Lifeguards won 21–18. The box score failed to open. Reload tonight’s edition to try again.</p></section>` :
    summary + tabs + (numbers ? boxScore('final') : state === 'partial' ?
      `<p class="play-caution" role="alert">Player awards didn’t load. Your final numbers are safe. ${go('live-results','Retry awards')}</p>` :
      awards(loss,state,online))
  return {
    immersive: true, heading: 'The Outage · ' + (campaign ? 'Afterhours' : online ? 'Room CD34' : 'Pick-up'),
    note: online ? 'Only seated players request a rematch. After eight seconds the host can fill a vacant spot with a CPU.' :
      'Actions unlock after 700 milliseconds. The two newspaper sections share one final score.',
    body: `<div class="press${state==='compact' ? ' press--compact' : ''}"><div class="press-page">${mast}
      ${front}
      ${status ? `<p role="${['offline','rematch-failed'].includes(state)?'alert':'status'}" class="play-caution">${status}</p>` : ''}
      <div class="actions">${failed ? go('live-results','Reload results',primary) + go('menu','Walk home') : loading ? go('menu','Walk home') : actions}</div>
    </div>
    <aside class="press-star">
      ${loading ? '<span class="skeleton skeleton--rect"></span>' : `<div class="press-star__score">
        <strong class="display">${points}</strong><b class="display">Points</b>
        <p>3 floored<br>${state === 'shutout' ? 2 : 3} from deep<br>4 dunks</p></div>
        <p class="tag">Your court<br>tonight.</p>
        <img src="${portrait(portraitId)}" alt="">
        <h2 class="tag">${name}<small>Tonight’s problem</small></h2>`}
    </aside></div>`,
  }
}

function connection({state}, {go}) {
  const states = {
    info: ['Waiting for tip-off','Somebody is still on the way. We tip off in a moment.','info'],
    success: ['You’re back','You have your spot again. Lifeguards lead 9–8.','success'],
    warning: ['Bad line','Hang on. The room is catching up.','warning'],
    danger: ['The room closed','The host ended this game. Find a new match or go back to Pick-up.','danger','online-directory','Find a game'],
    'with-action': ['CPU takeover','The CPU has your spot. Touch anything to take it back.','info','live-remote-player','Take my spot'],
    persistent: ['The line dropped','Getting you back in. Your spot is covered by a CPU.','warning','online-retry','Reconnect'],
    waiting: ['Hold up','Somebody is getting back in. The game keeps going.','info'],
    empty: ['The court cleared','Everybody who was playing is gone. Back to the lobby in a minute.','warning','online-host','Back to lobby'],
    'during-special': ['Bad line','Hang on. Lights Out is ready when you’re back.','warning'],
    stacked: ['Host changed','Alex now runs room CD34.','info'],
  }
  const [heading,subtitle,tone,target,label] = states[state]
  return {
    heading,subtitle,tone,background: state === 'during-special' ? 'live-charged' : 'live-remote-player',
    action: target ? go(target,label,'toast__action') : '',
    stack: state === 'stacked' ? [
      {heading:'Kai is back',subtitle:'Kai reclaimed the away spot.',tone:'success'},
      {heading:'CPU takeover',subtitle:'June lost the line. A CPU will play until June reconnects.',tone:'warning'},
    ] : [],
    note: 'The game keeps running during a reconnect. Dismissing a notice does not drop your seat.',
  }
}

export function render(scene, api) {
  switch (scene.id) {
    case 'match':
    case 'lesson': return play(scene, api)
    case 'pause': return pause(scene, api)
    case 'box-score': return scoreboardDialog(scene, api)
    case 'results': return results(scene, api)
    case 'match-connection': return connection(scene, api)
    default: throw new Error('Unknown match screen ' + scene.id)
  }
}

export const script = `
document.querySelectorAll('.play-adjust input[type=range]').forEach(input => {
  input.addEventListener('input', () => { input.nextElementSibling.value = input.value })
})
// Keep Tab free for keyboard navigation. Only the focused court accepts
// the single-letter action shown beside the current prompt.
const commands = document.querySelector('.play-commands')
if (commands && !commands.closest('[inert]')) {
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest('input,select,textarea,[contenteditable],.mock-bar')) return
    if (event.key === 'Escape') {
      commands.querySelector('.actions a:last-child')?.click()
      return
    }
    if (event.target !== document.body && event.target !== document.querySelector('#main')) return
    const action = commands.querySelector('.btn--primary')
    const shown = action?.querySelector('kbd:last-of-type')?.textContent
    if (shown && (event.key.toUpperCase() === shown || event.key === ' ' && shown === 'Space')) {
      event.preventDefault()
      action.click()
    }
  })
}
`


export const tokens = `
  --court-full: 100svh;
  --court-min: 44rem;
  --court-gutter: clamp(.875rem, 3vw, 3.5rem);
  --court-sign: clamp(3.1rem, 9.6vw, 8.5rem);
  --court-board: 44rem;
  --court-board-type: clamp(.875rem, 3vw, 1.625rem);
  --court-score-type: clamp(1.8rem, 5vw, 3.25rem);
  --court-banner: clamp(2.5rem, 8.8vw, 6rem);
  --court-banner-wide: clamp(2.3rem, 8vw, 6.7rem);
  --court-coach: 23rem;
  --court-flyer: 17rem;
  --court-axis: 42%;
  --court-caption: clamp(1rem, 1.9vw, 1.45rem);
  --court-tag: clamp(.75rem, 1.1vw, 1rem);
  --court-timing: clamp(1.6rem, 3.4vw, 3rem);
  --court-rule: .3rem;
  --court-text-edge: .025em;
  --court-step: .4rem;
  --court-dots: .32rem;
  --court-shadow: 0 .05em .025em var(--ink);
  --court-raised: .025em .035em var(--ink), .055em .065em var(--hot);
  --court-night: color-mix(in srgb, var(--ink) 92%, transparent);
  --court-rail: color-mix(in srgb, var(--chalk) 25%, var(--ink));
  --court-sheet: color-mix(in srgb, var(--color-bg-surface) 88%, var(--hot));
  --court-paint: color-mix(in srgb, var(--hot) 38%, var(--chalk));
  --press-title: clamp(3.3rem, 11.8vw, 9.7rem);
  --press-score: clamp(3.5rem, 8.4vw, 7.4rem);
  --press-stat: clamp(4.25rem, 12vw, 12rem);
  --press-name: clamp(1.8rem, 4.4vw, 4rem);
  --press-photo-height: clamp(17rem, 39vw, 37rem);
  --press-card: 12.5rem;
  --press-grid: 43rem;
`

export const css = `
/* On the court */
.play-stage {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:var(--court-axis) center;z-index:-2}
.play-in,.play-intro,.play-floor {isolation:isolate;position:relative;min-height:var(--court-full);display:grid;grid-template-columns:minmax(0,1fr);color:var(--chalk);background:var(--ink);overflow:clip}
.play-in,.play-intro {padding:var(--court-gutter);gap:var(--space-6)}
.play-in::before,.play-intro::before,.play-floor::before {content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,var(--court-night),transparent 55%,var(--court-night))}
.play-in .eyebrow,.play-intro .eyebrow {color:var(--hot)}
.play-in h2,.play-intro h2 {font-size:var(--court-sign);line-height:.9;text-shadow:var(--court-raised);margin-block:var(--space-2) var(--space-4)}
.play-slip,.play-flyer {background:var(--color-bg-surface);color:var(--color-fg-default);box-shadow:var(--shadow-2);padding:var(--space-2) var(--space-3);width:fit-content}
.play-slip {font-size:var(--font-size-sm);font-weight:650;transform:rotate(-1deg);margin-bottom:var(--space-3)}
.play-flyer {max-width:var(--court-flyer);margin-left:auto;align-self:center;position:relative;transform:rotate(2deg);font-size:var(--font-size-sm);padding:var(--space-4)}
.play-flyer::before,.play-voice::before {content:"";position:absolute;top:calc(-1 * var(--space-2));left:38%;width:24%;height:var(--space-4);background:var(--court-paint);opacity:.9;transform:rotate(-6deg)}
.play-flyer ol {margin-block:var(--space-2);padding-inline-start:var(--space-5);font-weight:700}
.play-flyer li {padding-block:var(--space-1);border-top:var(--line) dashed var(--color-border-strong)}
.play-flyer .tag {color:var(--color-danger-fg)}
.play-in__lineup {grid-column:1/-1;align-self:end}
.play-in__lineup ul,.play-intro ul,.play-chain ol {list-style:none;padding:0;margin:0}
.play-in__lineup ul {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:var(--space-3);gap:var(--space-1)}
.play-in__lineup li {background:linear-gradient(transparent 40%,var(--hot));display:grid;justify-items:center;color:var(--chalk);font:var(--text-overline);font-weight:900;text-transform:uppercase}
.play-in__lineup li:nth-child(n+4) {background:linear-gradient(transparent 40%,var(--cold))}
.play-in__lineup li img {display:block;width:100%;max-height:var(--measure-board);aspect-ratio:1.2;object-fit:contain;object-position:center bottom}
.play-in__lineup li span {display:block;text-align:center;width:100%;padding:var(--space-1);background:var(--ink);border-bottom:var(--space-1) solid var(--hot)}
.play-in__lineup li:nth-child(n+4) span {border-color:var(--cold)}
.play-in__lineup>div:first-child {max-width:var(--measure-panel);padding:var(--space-3);background:var(--court-night)}
.play-in progress {display:block;width:100%;accent-color:var(--hot)}
.play-intro {grid-template-rows:auto 1fr auto;align-items:end;row-gap:var(--space-5)}
.play-intro__teams {display:grid;gap:var(--space-16);margin-top:var(--space-16)}
.play-intro__teams section {background:var(--court-night);color:var(--chalk);padding:var(--space-3);position:relative;display:flex;align-items:end;border-top:var(--space-1) solid var(--hot)}
.play-intro__teams section:last-child {flex-direction:row-reverse;text-align:right;border-color:var(--cold)}
.play-intro__teams section:last-child .eyebrow {color:var(--cold)}
.play-intro__teams img {width:38%;max-height:var(--measure-board);object-fit:contain;object-position:bottom;align-self:end}
.play-intro__teams .play-slip {position:absolute;bottom:100%;max-width:96%;font-size:var(--font-size-md);line-height:1.1}
.play-intro__teams ul {font-size:var(--court-timing)}
.play-intro__teams li {margin-top:var(--space-1)}
.play-intro__teams small {font-size:var(--font-size-sm);color:var(--hot)}
.play-intro__teams section:last-child small {color:var(--cold)}
.play-intro__start {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--space-2)}
.play-intro__start>strong {font-size:var(--font-size-sm)}
@media (min-width:48rem) {
  .play-in {grid-template-columns:minmax(0,1fr) var(--court-flyer)}
  .play-in__lineup ul {grid-template-columns:repeat(6,minmax(0,1fr))}
  .play-in--small .play-in__lineup li img {max-height:var(--space-24)}
  .play-intro__teams {grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-8);margin-top:var(--measure-tile)}
  .play-intro__teams--stacked {grid-template-columns:1fr;max-width:var(--court-board);row-gap:var(--space-16);margin-top:var(--space-16)}
  .play-intro__teams>section {justify-content:space-between;padding:var(--space-5)}
  .play-intro__teams--stacked img {max-height:var(--space-24)}
}

.play-floor {min-height:max(var(--court-full),var(--court-min));grid-template-rows:auto 1fr auto;align-items:start}
.play-floor--wide .play-stage {object-fit:contain}
.play-floor::before {background:linear-gradient(transparent 70%,var(--court-night))}
.play-board {display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);width:min(100%,var(--court-board));margin:auto;align-items:start}
.play-board__side {--team:var(--hot);display:flex;flex-direction:column;align-items:end;transform:skew(7deg);margin-left:var(--space-2)}
.play-board__side:last-child {--team:var(--cold);transform:skew(-7deg);align-items:start;margin-inline:0 var(--space-2)}
.play-board__team {display:flex;width:100%;justify-content:space-between;align-items:center;gap:var(--space-1);font-size:var(--court-board-type);background:var(--court-night);padding:var(--space-2);font-variant-numeric:tabular-nums}
.play-board__team strong {font-size:var(--court-score-type);font-weight:900;color:var(--team)}
.play-board__side:last-child .play-board__team {flex-direction:row-reverse}
.play-board__side meter,.play-tag meter {display:block;width:100%;height:var(--space-2);background:var(--court-rail);border:0}
.play-floor meter::-webkit-meter-bar {background:var(--court-rail);border:0;border-radius:0}
.play-floor meter::-webkit-meter-optimum-value {background:var(--team, var(--hot))}
.play-floor meter::-moz-meter-bar {background:var(--team, var(--hot))}
.play-board__power {background:var(--ink);padding:var(--space-1) var(--space-2);font-size:var(--font-size-xs);font-weight:800;color:var(--team);text-transform:uppercase}
.play-board__time {min-width:var(--space-12);max-width:var(--space-20);text-transform:uppercase;text-align:center;background:var(--ink);box-shadow:var(--shadow-3);font-weight:850;font-size:var(--font-size-xs);padding:var(--space-1);z-index:1}
.play-board__time--low {background:var(--color-danger-solid);color:var(--color-fg-on-danger)}
.play-board__time>* {display:block}
.play-board__time strong {font-size:var(--court-board-type);font-variant-numeric:tabular-nums}
.play-tags {position:absolute;inset:var(--court-axis) 0 auto;height:var(--space-20);pointer-events:none}
.play-tag,.play-edge,.play-flash {position:absolute;top:0;display:block;font-size:var(--court-tag);font-weight:900;color:var(--chalk);background:var(--ink);padding:var(--space-1);line-height:1.3;text-transform:uppercase}
.play-tag--mine {left:41%;transform:translateX(-50%);color:var(--chalk)}
.play-tag--mine b,.play-edge {background:var(--hot);color:var(--ink);padding-inline:var(--space-1)}
.play-tag--mine meter {margin-top:var(--space-1);height:var(--space-1)}
.play-tag--catch {left:8%;top:35%}
.play-tag--away {left:67%;color:var(--cold)}
.play-edge {top:65%;padding:var(--space-2)}
.play-edge:last-child {right:0}
.play-flash {left:32%;top:calc(-1 * var(--measure-preview));color:var(--hot);font-size:var(--font-size-2xl)}
.play-ring {position:absolute;left:42%;top:80%;transform:translateX(-50%);width:var(--space-20);aspect-ratio:1;border:var(--court-rule) solid var(--chalk);border-top-color:var(--hot);border-radius:50%;box-shadow:var(--shadow-4)}
.play-voice {max-width:min(65%,var(--measure-preview));display:block;position:absolute;top:var(--space-24);left:var(--space-3);font-size:var(--font-size-sm);font-weight:650;line-height:1.2;background:var(--color-bg-surface);color:var(--color-fg-default);padding:var(--space-3);transform:rotate(-1deg);box-shadow:var(--shadow-3)}
.play-voice b {color:var(--color-fg-accent);text-transform:uppercase}
.play-replay {margin:var(--court-gutter);width:fit-content;padding:var(--space-2);color:var(--chalk);background:var(--ink);border-left:var(--space-2) solid var(--hot)}
.play-commands {grid-row:3;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:var(--space-2);padding:var(--space-3)}
.play-commands .actions {margin:0;gap:var(--space-2)}
.play-floor:has(.play-coach) .play-tags {top:48%}
body[data-view=match-connection] .toast-region {bottom:auto;top:var(--space-24);max-height:var(--measure-notices)}
body[data-view=match-connection] .play-voice {display:none}
.play-commands .btn {white-space:normal;max-width:100%;text-align:center;line-height:1.15;box-shadow:var(--shadow-2)}
.play-floor kbd,.play-intro kbd,.play-moves kbd {color:var(--color-fg-default);font-size:var(--font-size-xs);line-height:1.3;white-space:nowrap}
.play-floor a:focus-visible,.play-intro a:focus-visible,.play-in a:focus-visible {outline-color:var(--cold);box-shadow:0 0 0 var(--stroke) var(--ink)}

.play-coach {grid-row:2;justify-self:start;max-width:min(var(--court-coach),calc(100% - var(--space-6)));background:var(--color-bg-surface);color:var(--color-fg-default);box-shadow:var(--shadow-3);padding:var(--space-4);margin:var(--space-4) var(--space-3);border-top:var(--space-2) solid var(--hot)}
.play-coach--cold {border-top-color:var(--cold)}
.play-coach h2 {margin-block:var(--space-1);font-size:var(--font-size-3xl)}
.play-coach p {line-height:1.3;font-size:var(--font-size-sm)}
.play-coach .actions,.play-keys {display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-1);margin-top:var(--space-2)}
.play-progress {display:flex;gap:var(--space-1);margin-block:var(--space-3) var(--space-2)}
.play-progress span {flex:1;background:var(--color-border-strong);height:var(--court-step)}
.play-progress .is-filled {background:var(--color-success-solid)}
.play-coach [role=status] {color:var(--color-success-fg);font-weight:700}
.play-chain,.play-call {grid-row:2;align-self:end;justify-self:end;position:relative;max-width:calc(100% - var(--space-8));margin:var(--space-5);text-align:right;transform:rotate(-3deg)}
.play-chain strong {display:block;text-shadow:var(--court-shadow);font-size:var(--font-size-5xl);color:var(--hot)}
.play-chain ol {font-size:var(--font-size-xl);line-height:1.1;color:var(--chalk);background:var(--court-night);padding:var(--space-2)}
.play-call h2 {font-size:var(--court-banner);line-height:.92;font-weight:900;text-shadow:var(--court-raised);-webkit-text-stroke:var(--court-text-edge) var(--ink);color:var(--chalk);overflow-wrap:anywhere}
.play-call>p,.play-call>span {font-size:var(--court-caption);padding:var(--space-1) var(--space-3);width:fit-content;margin:var(--space-2) 0 0 auto;background:var(--ink);line-height:1.2;color:var(--chalk)}
.play-call>span {font:var(--text-overline);font-weight:900;color:var(--hot);text-transform:uppercase}
.play-call--stamp h2,.play-call--distance h2 {color:var(--hot);text-shadow:var(--space-1) var(--space-1) var(--ink)}
.play-call--scatter h2 {letter-spacing:var(--letter-spacing-wide);transform:skew(-8deg)}
.play-call--ribbon h2,.play-call--sign h2 {font-size:var(--court-score-type);background:var(--ink);color:var(--hot);padding:var(--space-3);border:var(--stroke) solid var(--hot);text-shadow:none;-webkit-text-stroke:0}
.play-call--sign h2 {border:var(--space-1) double var(--hot);letter-spacing:var(--letter-spacing-wide)}
.play-call--timing {align-self:start;justify-self:center;text-align:center;transform:none}
.play-call--timing h2 {font-size:var(--court-timing);background:var(--ink);padding:var(--space-2);color:var(--chalk);text-shadow:none}
.play-call--poster img {position:absolute;z-index:-1;right:0;bottom:25%;max-height:var(--measure-preview)}
.play-call--spray h2 {background:radial-gradient(var(--hot) 24%,transparent 30%) center/var(--court-dots) var(--court-dots);transform:skew(-8deg)}
.play-call--tape h2 {background:var(--hot);color:var(--ink);padding-inline:var(--space-3);transform:rotate(4deg);text-shadow:none}
.play-call--marker h2 {font-family:var(--font-tag);line-height:1.1;font-size:var(--court-score-type)}
.play-call--stencil h2 {color:var(--ink);-webkit-text-stroke:var(--court-text-edge) var(--chalk);letter-spacing:var(--letter-spacing-wide)}
.play-call--electric,.play-call--ice,.play-call--winner {justify-self:center;transform:none;text-align:center}
.play-call--electric h2,.play-call--ice h2,.play-call--winner h2 {color:var(--ink);font-size:var(--court-banner-wide);-webkit-text-stroke:var(--court-text-edge) var(--hot);text-shadow:0 0 var(--space-3) var(--hot)}
.play-call--ice h2 {text-shadow:0 0 var(--space-3) var(--cold);-webkit-text-stroke-color:var(--cold)}
.play-call--winner h2 {color:var(--chalk);text-shadow:var(--court-raised);-webkit-text-stroke-color:var(--ink)}
.play-call--electric p,.play-call--ice p,.play-call--winner p {margin-inline:auto}
@media (min-width:48rem) {
  .play-voice,.play-coach {margin:var(--space-8)}
  .play-voice {left:0}
  .play-coach {padding:var(--space-6)}
  .play-call,.play-chain {margin:var(--court-gutter);max-width:75%}
  .play-board__team {padding-inline:var(--space-5)}
  .play-board__time {padding:var(--space-2) var(--space-4)}
  .play-commands {padding:var(--space-6)}
  .play-intro__teams ul {font-size:var(--court-score-type)}
}
`

+ `
/* A held game, box score and settings */
.play-box {font-variant-numeric:tabular-nums;max-width:100%}
.play-box .table {min-width:var(--press-grid);font-size:var(--font-size-xs)}
.play-box .table :is(td,th) {text-align:right;white-space:nowrap;padding:var(--space-2) var(--space-1)}
.play-box .table tr :first-child {position:sticky;left:0;background:var(--color-bg-surface);text-align:left;padding-inline:var(--space-2)}
.play-box .table tbody tr:first-child>* {background:var(--ink);color:var(--hot);font-weight:900}
.play-box .table tbody:nth-of-type(2) tr:first-child>* {color:var(--cold)}
.play-box abbr {text-decoration:underline dotted;text-underline-offset:var(--space-1)}
.play-pause__split {display:grid;gap:var(--space-4)}
.play-pause__split .tag {font-size:var(--font-size-2xl)}
.play-pause__split>div {border-top:var(--stroke) solid var(--color-border-default);padding-top:var(--space-2)}
.play-pause__words {display:grid;align-content:start;gap:var(--space-1);font-size:var(--measure-dialog-title)}
.play-pause__words .btn {font-size:inherit;justify-content:start}
.play-word {display:flex;align-items:center;color:var(--color-fg-default);padding:var(--space-1) var(--space-4);min-height:var(--target-comfortable);text-decoration:none;border-left:var(--space-1) solid transparent}
.play-word:is(:hover,:focus-visible) {background:var(--color-accent-subtle);border-color:var(--color-accent);color:var(--color-fg-accent)}
.play-moves dl {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:var(--space-3);padding-block:var(--space-5)}
.play-moves dd,.press dd {margin:0}
.play-moves dt {font-weight:750;color:var(--color-fg-accent)}
.play-moves p {padding-block-start:var(--space-2)}
.play-adjust {display:grid;gap:var(--space-2)}
.play-adjust .actions {margin-top:0;margin-bottom:var(--space-3)}
.play-adjust a[aria-current],.press-sections a[aria-current] {background:var(--color-bg-inverse);color:var(--color-fg-inverse)}
.play-adjust label {display:grid;align-items:center;gap:var(--space-1);font-weight:700;padding-block-end:var(--space-2);border-bottom:var(--line) solid var(--color-border-default)}
.play-adjust label span {display:flex;gap:var(--space-3);align-items:center}
.play-adjust output {font-variant-numeric:tabular-nums;text-align:end;min-width:var(--space-8)}
.play-adjust input[type=range] {flex:1;min-width:0;accent-color:var(--color-accent);height:var(--target-comfortable)}
.play-adjust select {width:100%;min-width:0}
.play-caution {padding:var(--space-3);background:var(--color-info-bg);color:var(--color-info-fg);border-left:var(--space-1) solid currentColor}
.play-caution[role=alert] {color:var(--color-danger-fg);background:var(--color-danger-bg)}
@media (min-width:40rem) {
  .play-pause__split {grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-8)}
  .play-pause__split>div {border:0;border-left:var(--space-1) solid var(--color-accent);padding-inline-start:var(--space-6);align-self:center}
  .play-adjust label {grid-template-columns:minmax(0,2fr) minmax(0,3fr)}
}

/* The Outage */
.press {min-height:var(--court-full);display:grid;grid-template-columns:minmax(0,1fr);isolation:isolate;color:var(--color-fg-default);background:var(--court-sheet)}
.press-page {padding:var(--court-gutter);display:flex;flex-direction:column;min-width:0;gap:var(--space-3)}
.press-page>.actions {margin-top:auto;padding-top:var(--space-2)}
.press-mast {display:flex;align-items:end;gap:var(--space-3);border-block-end:var(--stroke) solid currentColor;line-height:1.1;padding-bottom:var(--space-2)}
.press-mast .display {font-stretch:115%;font-size:var(--measure-brand);line-height:.92}
.press-mast span {font-weight:650;font-size:var(--font-size-xs)}
.press-mast span:nth-child(2) {display:none}
.press-mast span:last-child {margin-left:auto;text-align:right}
.press-report h2 {font-size:var(--press-title);line-height:.94;letter-spacing:var(--tracking-headline);text-shadow:var(--line) var(--stroke) var(--hot)}
.press-report>p {font-size:var(--font-size-xl);padding-top:var(--space-1)}
.press-line {display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3);margin-top:var(--space-3);font-size:var(--font-size-sm)}
.press-score {font-size:var(--press-score);line-height:.95;font-variant-numeric:tabular-nums}
.press-score span {color:var(--color-fg-accent)}
.press-line dl,.press-receipt dl {display:grid;grid-template-columns:auto minmax(0,1fr);align-content:start;gap:var(--space-2);line-height:1.25}
.press-line dt {font-weight:850;font-variant-numeric:tabular-nums}
.press-line dd {padding-bottom:var(--space-1);border-bottom:var(--line) solid var(--color-border-default)}
.press-sections {border-top:var(--stroke) solid currentColor;margin-top:var(--space-2);display:flex;gap:var(--space-1);padding-top:var(--space-2);flex-wrap:wrap}
.press-awards {display:grid;gap:var(--space-4);align-items:start}
.press-awards article {border-bottom:var(--line) solid var(--color-border-default);padding:var(--space-1) 0}
.press-awards article:last-child {border-bottom:0}
.press-awards article h3 {line-height:1;font-size:var(--font-size-xs);background:var(--hot);color:var(--ink);padding:var(--space-1);width:fit-content;text-transform:uppercase;font-weight:900}
.press-awards article:nth-child(2) h3 {background:var(--cold)}
.press-awards article:nth-child(3) h3 {background:var(--ink);color:var(--chalk)}
.press-awards article .display {display:block;font-size:var(--font-size-xl);padding-top:var(--space-1)}
.press-awards article p,.press-receipt {font-size:var(--font-size-sm);line-height:1.25}
.press-receipt {background:var(--color-bg-surface);border-block:var(--line) dashed var(--color-border-strong);padding:var(--space-3);box-shadow:var(--shadow-1)}
.press-receipt h3 {font-size:var(--font-size-xl);color:var(--color-danger-fg)}
.press-receipt dl {grid-template-columns:minmax(0,1fr) auto;gap:var(--space-1);font-size:var(--font-size-xs);margin-block:var(--space-2)}
.press-receipt dt:last-of-type,.press-receipt dd:last-of-type {font-weight:900;border-top:var(--line) solid currentColor;padding-top:var(--space-1)}
.press-receipt dd {text-align:right;font-variant-numeric:tabular-nums}
.press-receipt small {font-size:var(--font-size-xs)}
.press-star {position:relative;isolation:isolate;overflow:hidden;background:var(--hot);color:var(--ink);border-top:var(--space-1) solid var(--ink);min-height:var(--press-photo-height);padding:var(--court-gutter)}
.press-star::before {content:"";position:absolute;inset:0;z-index:-1;opacity:.18;background:radial-gradient(var(--ink) 20%,transparent 22%) center/var(--court-dots) var(--court-dots);mask-image:linear-gradient(transparent 25%,var(--ink))}
.press-star__score .display {display:block;line-height:.95}
.press-star__score strong {font-size:var(--press-stat)}
.press-star__score b {font-size:var(--font-size-xl)}
.press-star__score p {margin-top:var(--space-2);font-size:var(--font-size-sm);font-weight:800;line-height:1.2}
.press-star>.tag {position:absolute;text-align:right;right:var(--court-gutter);transform:rotate(-5deg);color:var(--chalk);text-shadow:var(--court-shadow);-webkit-text-stroke:var(--court-text-edge) var(--ink)}
.press-star>p {top:var(--court-gutter);font-size:var(--font-size-xl)}
.press-star>h2 {bottom:var(--court-gutter);font-size:var(--press-name)}
.press-star h2 small {display:block;width:fit-content;margin-left:auto;padding:var(--space-1) var(--space-2);background:var(--ink);font:var(--text-overline);color:var(--chalk);-webkit-text-stroke:0}
.press-star img {position:absolute;bottom:0;right:0;z-index:-1;height:83%;max-width:77%;object-fit:contain;object-position:right bottom}
.press-placeholder {display:grid;gap:var(--space-4)}
.press-placeholder .skeleton--title {width:90%;height:var(--press-title)}
.press-placeholder .skeleton--rect {height:var(--measure-board)}
.press-star .skeleton {height:100%;opacity:.65}
@media (min-width:40rem) {
  .press-mast span:nth-child(2) {display:block}
  .press-line {grid-template-columns:auto minmax(0,1fr)}
  .press-awards {grid-template-columns:minmax(0,1fr) var(--press-card)}
}
@media (min-width:48rem) {
  .press {grid-template-columns:minmax(0,3fr) minmax(0,2fr)}
  .press-page {padding-right:var(--space-3)}
  .press-star {clip-path:polygon(11% 0,100% 0,100% 100%,0 100%);border-top:0;padding-left:16%}
  .press-star img {max-width:100%;height:70%}
  .press-report h2 {font-size:var(--court-banner-wide)}
  .press--compact .press-awards {grid-template-columns:minmax(0,1fr)}
}
@media (min-width:48rem) and (max-width:63.99rem) {
  .press-star img {object-fit:cover;object-position:center}
  .press-star>p {top:var(--space-24);right:var(--space-3)}
}
@media (min-width:64rem) {
  .press-report h2 {font-size:var(--press-title)}
  .press-mast .display {font-size:var(--font-size-3xl)}
  .press-star>p {font-size:var(--font-size-2xl)}
  .press-star__score b {font-size:var(--font-size-3xl)}
  .press-star__score p {font-size:var(--font-size-md)}
  .press-star img {max-width:97%;height:80%}
  .press-page {gap:var(--space-3);padding-block:var(--space-5)}
  .press-awards {grid-template-columns:minmax(0,1fr) minmax(var(--press-card),.65fr);gap:var(--space-6)}
  .press-page .play-box .table :is(th,td) {padding-block:var(--space-1);line-height:1.2}
  .press-page .play-box .table {min-width:100%;width:100%}
}
`
