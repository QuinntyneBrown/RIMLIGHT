import { crews, roster } from '../../frontend/src/catalog/roster.js'
import { difficultyNames } from '../../frontend/src/catalog/rules.js'

// Room discovery, entry and the six-seat lobby. A null mapping is a designed
// state derived from the online requirements rather than a captured frame.
const page = (id, title, requirements, states, not_applicable = {}) =>
  ({ id, title, requirements, states, not_applicable, kind: 'page', route: '/' + id })
const dialog = (id, title, requirements, states, invalid) =>
  ({ id, title, requirements, states, kind: 'dialog', opens_from: id.startsWith('online-') ? 'online' : 'lobby',
    not_applicable: invalid ? { invalid } : {} })
export const screens = [
  page('online', 'Open courts', [43, 44, 45, 63, 65], {
    default: 'online-directory', loading: 'online-looking', empty: 'online-empty', error: 'online-reload',
    offline: 'online-offline', selected: 'online-preview', partial: 'variant-fallback', calling: 'online-calling',
    expired: 'online-expired', compact: 'compact-online-directory', 'compact-offline': 'compact-online-offline',
    share: 'hover-online-share', capacity: null, forbidden: null, long: null, edge: null, success: null,
  }),
  dialog('online-name', 'Online name', [44, 63, 65], {
    default: 'online-name', rename: 'online-rename', invalid: null, busy: null, failed: null, edge: null,
  }),
  dialog('online-code', 'Enter a room code', [1, 44, 63, 65], {
    default: 'online-code', invalid: 'online-invalid-code', compact: 'compact-online-code',
    busy: null, failed: null, normalized: null, 'invalid-symbol': null,
  }),
  dialog('online-privacy', 'Open a room', [44, 46, 64], {
    default: 'online-privacy', busy: null, failed: null, public: null,
  }, 'Both visibility choices are valid and one is always selected.'),
  page('lobby', 'Room lobby', [45, 46, 47, 48, 49, 64, 65], {
    default: 'online-host', loading: null, empty: null, error: 'online-disconnected', retry: 'online-retry',
    reconnecting: 'online-reconnecting', compact: 'compact-online-host', private: 'online-private',
    crew: 'online-crew', controller: 'variant-public', guest: 'online-guest', ready: 'online-ready',
    spectator: 'online-spectator', countdown: 'online-countdown', playing: 'online-playing',
    override: 'online-override', 'countdown-stopped': null, 'local-limit': null, full: null,
    'host-changed': null, 'seat-released': null, forbidden: null, edge: null, success: null, series: null,
  }),
  dialog('lobby-courts', 'Choose a court', [46, 64], {
    default: 'online-courts', selected: null, busy: null, failed: null, scroll: null,
  }, 'The room host can choose only a built-in court or Anywhere.'),
  dialog('lobby-rules', 'Room rules', [46, 63, 64], {
    default: 'online-rules', busy: null, failed: null, invalid: null, edited: null,
  }),
  dialog('lobby-pick', 'Pick an athlete', [45, 46, 63, 64], {
    default: 'online-pick', cpu: 'online-pick-cpu', guest: 'online-pick-guest', busy: null,
    invalid: null, failed: null, scroll: null,
  }),
  dialog('lobby-remove', 'Remove a player', [47, 64], {
    default: 'online-kick', busy: null, failed: null,
  }, 'Removal confirms a specific occupied seat. There are no editable fields.'),
  dialog('lobby-chat', 'Quick chat', [47, 63], {
    default: 'online-chat', compact: 'compact-online-chat', busy: null, failed: null,
  }, 'Preset replies contain valid text. Free-form messages have their own dialog.'),
  dialog('lobby-message', 'Write a message', [47, 63, 65], {
    default: 'online-message', controller: 'variant-typing', busy: null, invalid: null, failed: null,
    edge: null, 'rate-limited': null,
  }),
  dialog('lobby-invite', 'Invite a friend', [44, 65], {
    default: 'online-invite', busy: null, failed: null,
  }, 'The invitation is read-only. A failed copy exposes the complete link.'),
  {
    id: 'lobby-notice', kind: 'notification', title: 'Room updates', opens_from: 'lobby',
    requirements: [44, 45, 46, 47, 48, 64, 65],
    states: {
      info: null, success: 'online-copied', warning: null, danger: null, stacked: null, 'with-action': null,
      'seat-taken': null, 'ready-withdrawn': null, 'message-sent': null, removed: null, 'session-expired': null,
    },
  },
]

const courts = {
  deepend: 'The Deep End', underline: 'The Underline', nineclouds: 'Nine Clouds', pier: 'Saltwater Pier',
  morro: 'Morro Alto', mirage: 'Mirage Drive-In', icebox: 'The Icebox', lantern: 'Lantern Row',
  glasshouse: 'Glasshouse', crown: 'The Crown', random: 'Anywhere',
}
const rooms = [
  ['underline', 'Alex', 'Full · Watch', 6, 'CD34', 'online-spectator'],
  ['pier', 'Kai', 'About to start', 2, 'FG79', 'online-preview'],
  ['lantern', 'Pat', 'Playing', 4, 'MJ43', 'online-playing'],
  ['crown', 'Jules', 'Between games', 3, 'TR39', 'online-calling'],
  ['random', 'Sam', 'Waiting', 1, 'PX97', 'online-calling'],
  ['morro', 'Leon', 'Waiting', 5, 'NX94', 'online-calling'],
  ['deepend', 'Jo', 'About to start', 5, 'QM79', 'online-calling'],
  ['glasshouse', 'Lou', 'Waiting', 2, 'VW39', 'online-calling'],
  ['nineclouds', 'Luna', 'Playing', 3, 'ZH37', 'online-playing'],
  ['icebox', 'Micah', 'Between games', 4, 'XL74', 'online-calling'],
  ['mirage', 'Rue', 'Playing', 4, 'DL94', 'online-playing'],
  ['lantern', 'Noor', 'Full · Watch', 6, 'JQ37', 'online-spectator'],
]
const primary = 'btn btn--primary'
const sign = (tone, text) => `<span class="badge badge--${tone}">${text}</span>`
const notice = (tone, title, body, action = '') =>
  `<div class="alert alert--${tone}" role="${tone === 'danger' ? 'alert' : 'status'}">
    <div class="alert__body"><strong>${title}</strong><span>${body}</span>${action}</div>
  </div>`
const wait = label => `<div class="progress progress--indeterminate" role="progressbar" aria-label="${label}"><div class="progress__bar"></div></div>`
const busy = label => `<button type="button" class="btn btn--primary" aria-busy="true" disabled>${label}</button>`
const arrow = `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>`
const ticket = `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6ZM14 5v3m0 3v2m0 3v3"/></svg>`
const lines = `<svg viewBox="0 0 160 90" class="net-lines" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="152" height="82"/><circle cx="80" cy="45" r="14"/><path d="M80 4v82M4 32h26v26H4m152-26h-26v26h26M4 12a33 33 0 0 1 0 66m152-66a33 33 0 0 0 0 66"/></svg>`
const className = compact => 'net' + (compact ? ' net--compact' : '')
const avatar = (portrait, athlete) => `<img alt="" class="net-face" src="${portrait(athlete)}">`
const link = (url, text, style = 'btn', attrs = '') => `<a class="${style}" href="${url}" ${attrs}>${text}</a>`

function directory({state}, {go, href, court, esc}) {
  const compact = state.startsWith('compact')
  const offline = state.endsWith('offline')
  const preview = ['selected', 'partial'].includes(state)
  const loading = state === 'loading'
  const calling = state === 'calling'
  const empty = state === 'empty'
  const unavailable = offline || loading || calling
  const issue = {
    error: ['A newer game is waiting', 'Reload to use the same version as the room. Your local progress stays here.', 'Reload game', 'online-looking'],
    expired: ['That invitation expired', 'Ask the host for a fresh code or pick an open court below.', 'Enter another code', 'online-code'],
    capacity: ['All 16 places are taken', 'Six people are playing and ten are watching. Join a different room or open your own.', 'Open a room', 'online-privacy'],
    forbidden: ['Friends only', 'This room is private now. Ask the host for their invitation code.', 'Enter a code', 'online-code'],
  }[state]
  const roster = rooms.slice(0, state === 'long' ? rooms.length : 5)
  if (state === 'edge') {
    roster[1] = ['mirage', 'RooftopRocket7', 'About to start', 5, 'FG79', 'online-calling']
    roster[2] = ['lantern', 'ليلى', 'Playing', 4, 'MJ43', 'online-playing']
  }
  const roomRow = ([id, host, phase, players, code, slug]) => {
    const selected = preview && id === 'pier'
    const img = id === 'random' || (selected && state === 'partial') ? lines : `<img alt="" src="${court(id)}">`
    const name = courts[id]
    return `<li><a class="net-room" href="${href(selected ? 'online-calling' : slug)}"${selected ? ' data-state="focus"' : ''}>
      <span class="net-room__art">${img}</span>
      <span class="net-room__copy"><strong class="display">${name}</strong>
        <small><bdi>${esc(host)}</bdi> · ${phase}</small></span>
      <span class="net-occupancy"><span class="net-pips" aria-hidden="true">${Array.from({length:6}, (_, i) => `<i${i < players ? ' class="net-filled"' : ''}></i>`).join('')}</span>
        <small>${players} of 6<span class="sr-only"> seats taken</span></small></span>
      <strong class="net-code">${code}</strong></a></li>`
  }
  const hero = preview ? 'pier' : 'underline'
  const quick = preview ? ['Walk in · FG79', 'online-calling'] : ['Quick game', state === 'success' ? 'online-calling' : 'online-name']
  const choices = [quick, ['Open a room', 'online-privacy'], ['Enter a code', 'online-code']]
  const entry = `<section class="net-entry" aria-label="Join or host">
    <div class="net-photo">
      ${state === 'partial' ? lines : `<img alt="" src="${court(hero)}">`}
      <div><span class="tag">${preview ? 'Golden hour' : 'Run it back'}</span>
        <h2 class="display">${preview ? courts.pier : 'Find a game'}</h2></div>
    </div>
    <div class="net-actions">
      ${choices.map(([label,slug], i) => unavailable
        ? `<button type="button" class="btn" disabled>${label}</button>`
        : link(href(slug), label + (i ? '' : arrow), !i && !issue && !empty ? primary : 'btn')).join('')}
      <p class="muted">${preview ? 'Kai is hosting. Deep shots drift in the sea breeze.' :
        'Quick game finds an open seat or starts a public room for you.'}</p>
      <div class="net-person"><span>You are <strong>${state === 'default' || loading || offline ? 'Player 1' : 'Alex'}</strong></span>
        ${go('online-rename', 'Change name', 'btn btn--link btn--sm')}</div>
    </div>
  </section>`
  let content
  if (offline) {
    content = `<div class="panel flow">
      <span>${sign('warning', 'No line')}</span>
      <h2 class="display">Nobody at the other end</h2>
      <p>We couldn’t reach a room server. Ask the host for a link to a game with online play and choose Online there.</p>
      <p>On the same couch? Play together right here.</p>
      <div class="actions">${go('local-sides', 'Play on this screen', primary)}${go('online-looking', 'Check again')}</div>
    </div>`
  } else if (loading) {
    content = `<section aria-busy="true" class="flow"><h2 class="display">Open courts</h2>
      ${wait('Finding open courts')}<div class="net-list" aria-hidden="true">${'<div class="net-room"><span class="skeleton net-room__art"></span><span><i class="skeleton skeleton--title"></i><i class="skeleton skeleton--text"></i></span><span class="skeleton"></span><span class="skeleton"></span></div>'.repeat(5)}</div></section>`
  } else if (empty) {
    content = `<div class="panel flow"><span class="net-empty">${lines}</span>
      <h2 class="display">Nobody out tonight</h2><p>No public courts are open. Start one and send a friend the code.</p>
      <div>${go('online-privacy','Open the first room',primary)}</div></div>`
  } else {
    content = `<section class="net-board" aria-labelledby="net-courts">
      <div class="net-row"><h2 id="net-courts" class="display">Open courts</h2>${sign('success', 'Line is up')}</div>
      <ul class="net-list">${roster.map(roomRow).join('')}</ul>
      <div class="net-row"><small class="muted">${state === 'long' ? '12 open courts' : 'Updated just now'}</small>
        ${link(href('lobby-invite','default'),ticket+'Share the game', 'btn btn--sm',state === 'share' ? 'data-state="hover"' : '')}</div></section>`
  }
  const alert = issue ? notice('danger', issue[0], issue[1], `<div>${go(issue[3],issue[2],primary)}</div>`)
    : calling ? notice('info','Calling the room…','This can take a moment.',wait('Connecting to room') + `<div class="actions">${go('online-directory','Hang up',primary)}</div>`)
    : state === 'success' ? notice('success', 'Name saved', 'The room will see you as Alex. Choose a court to join.')
    : ''
  return {
    className: className(compact), heading:'Online', kicker:'Multiplayer',
    subtitle: loading ? 'Looking for a line…' : offline ? 'Online is unavailable. Local games are ready.' :
      empty ? 'Connected · No open courts' : `${roster.length} public courts · Up to six players per game`,
    body: `<div class="flow">${alert}<div class="net-directory">${entry}${content}</div></div>`,
    note: calling ? 'Hang up cancels the call. An accepted invitation opens the room lobby.' :
      offline ? 'Discovery retries every eight seconds while this screen is open.' :
      loading ? 'The three online actions unlock once the room service answers.' :
      'Open courts refresh every four seconds. Focus a court to preview the venue.',
  }
}

// Native controls remain usable without scripting. This enhancement lets a
// reviewer operate the on-screen keys with a pointer or keyboard.
export const script = String.raw`
document.querySelectorAll('[data-room-input]').forEach(function (input) {
  const container = input.closest('form, [data-room-entry]')
  if (!container || input.disabled || input.readOnly) return
  const count = container.querySelector('[data-room-count]')
  function refresh() {
    if (input.dataset.roomInput === 'code') {
      const code = input.value.toUpperCase().replace(/[\s-]/g, '').slice(0,4)
      if (input.value !== code) input.value = code
    }
    if (count) count.textContent = String(Math.max(0,input.maxLength - input.value.length))
    if (input.required) input.setCustomValidity(input.value && !input.value.trim() ? 'Enter text before continuing.' : '')
    else input.setCustomValidity('')
  }
  input.addEventListener('input', refresh)
  if (input.value) input.setSelectionRange(input.value.length,input.value.length)
  refresh()
  container.addEventListener('click', function (event) {
    const button = event.target.closest('[data-room-key]')
    if (!button || button.disabled) return
    const key = button.dataset.roomKey
    const value = input.value
    const start = input.selectionStart ?? value.length
    const end = input.selectionEnd ?? start
    const insert = key === 'Space' ? ' ' : key === 'Delete' ? '' : key
    if (insert && input.maxLength >= 0 && value.length - (end-start) + insert.length > input.maxLength) return
    input.setRangeText(insert, key === 'Delete' && end === start ? Math.max(start-1,0) : start, end, 'end')
    input.dispatchEvent(new Event('input', {bubbles:true}))
    if (event.detail) input.focus({preventScroll:true})
  })
})
document.querySelectorAll('form [data-room-destination]').forEach(function (option) {
  option.addEventListener('change', function () {
    if (option.checked) option.form.action = option.dataset.roomDestination
  })
})
document.querySelectorAll('form [data-room-profile]').forEach(function (radio) {
  radio.addEventListener('change', function () {
    const profile = radio.form.querySelector('[data-room-athlete]')
    if (!profile || !radio.checked) return
    profile.querySelector('img').src = radio.closest('label').querySelector('img').src
    profile.querySelector('strong').textContent = radio.closest('label').querySelector('strong').textContent
    profile.querySelector('p').textContent = radio.dataset.roomProfile
    profile.querySelector('small').textContent = radio.dataset.roomStats
  })
})
`

function lobby({state}, {esc, href, go, portrait, court}) {
  const is = (...states) => states.includes(state)
  const loading = is('loading')
  const disconnected = is('error', 'retry')
  const waiting = loading || is('reconnecting', 'retry')
  const guest = is('guest', 'ready', 'forbidden')
  const watching = is('spectator', 'playing', 'full')
  const host = !guest && !watching
  const empty = is('empty')
  const pier = is('private', 'ready', 'countdown', 'playing', 'reconnecting', 'series')
  const locked = waiting || disconnected || is('countdown', 'playing', 'full')
  const editable = host && !locked
  const changed = is('host-changed')
  const mixed = is('crew', 'controller', 'local-limit')
  const local = is('local-limit')
  const edge = is('edge')
  const full = is('full', 'edge')
  const spectator = watching ? 'You’re watching' : guest ? 'Kai · Guest' : changed ? 'Kai · Host' : 'Alex · Host'
  const first = [edge ? 'RooftopRocket7' : 'Alex', 'thorn', changed ? 'Away' : 'Host']
  const second = ['Kai', pier && !is('private') ? 'cannonball' : 'pipa',
    changed ? 'Host' : is('reconnecting') ? 'Away' : is('ready', 'countdown', 'playing', 'success') ? 'Ready' : 'Choosing']
  const members = [
    first,
    full ? ['June', 'orchid', 'Ready'] : mixed ? [local ? 'Alex · P2' : 'Pat', 'orchid', 'Ready'] : pier ? ['CPU', 'orchid'] : null,
    full ? ['Pat', 'redwood', 'Ready'] : local ? ['Alex · P3', 'redwood', 'Ready'] : is('playing', 'reconnecting') ? ['CPU','redwood'] : null,
    empty || is('seat-released','countdown-stopped') ? null : second,
    full ? [edge ? 'ليلى' : 'Jules', 'ladeira', 'Ready'] : local ? ['Alex · P4', 'ladeira', 'Ready'] : is('playing','reconnecting') ? ['CPU','ladeira'] : null,
    full ? ['Sam', 'trovao', 'Ready'] : is('playing','reconnecting') ? ['CPU','trovao'] : null,
  ]
  const seatCount = members.filter(Boolean).length
  const banners = {
    reconnecting: ['warning', 'Lost the line', 'Trying again for up to 60 seconds. Your seat stays reserved for 15 seconds.'],
    error: ['danger', 'Off the court', 'The room stopped answering. Rejoin with your code or leave and find another game.'],
    retry: ['info', 'Calling again…', 'Trying room CD34. You can leave the call at any time.'],
    override: ['warning', 'Kai isn’t ready', 'Start again within six seconds and the CPU plays for Kai.'],
    'countdown-stopped': ['warning', 'Countdown stopped', 'Kai stood up. Everyone can change seats or get ready again.'],
    'local-limit': ['info', 'Four local players', 'That’s the limit for one device. Friends on another screen can still join.'],
    full: ['info', 'All six seats are taken', 'You can watch without moving anyone. You’ll get a seat when one opens.'],
    'host-changed': ['info', 'You’re the host now', 'Alex has been away for five seconds. Choose the rules and start when the crew is ready.'],
    'seat-released': ['info', 'A blue seat opened', 'Kai has been offline for 15 seconds. A new player can sit down now.'],
    forbidden: ['warning', 'Host controls only', 'Alex sets the court and rules. Ask in chat if you want to change them.'],
    success: ['success', 'Back on the court', 'You rejoined CD34. Your place and athlete are still here.'],
    series: ['success', 'Orange leads the series 2–1', 'Choose the next court or update your lineup before the next tip.'],
    empty: ['info', 'Just you on the court', 'Share the room with friends. The CPU can fill any open spots.'],
  }[state]
  const role = (name, value) => `<span><bdi>${esc(name)}</bdi>${value ? ' · ' + value : ''}</span>`
  const seat = index => {
    if (loading) return '<li class="net-seat" aria-hidden="true"><span class="net-face skeleton"></span><span><i class="skeleton skeleton--text"></i><i class="skeleton skeleton--title"></i></span></li>'
    const member = members[index]
    const mine = !watching && (index === (guest || changed ? 3 : 0) || (local && member?.[0].startsWith('Alex')))
    const invite = !watching && (guest || changed ? index > 2 : index < 3)
    if (!member) {
      const action = invite ? go('online-invite', 'Invite', 'btn btn--sm') : go('online-pick-guest', 'Play here', 'btn btn--sm')
      return `<li class="net-seat net-seat--open"><div class="net-open" aria-hidden="true">+</div>
        <div><strong>Open seat</strong>${locked ? '' : `<div class="actions">${action}${editable ? go('online-pick-cpu','CPU plays','btn btn--link btn--sm') : ''}</div>`}</div></li>`
    }
    const [name, athlete, status] = member
    const cpu = name === 'CPU'
    const action = locked ? '' : mine ? go(guest ? 'online-pick-guest' : 'online-pick', 'Pick yours','btn btn--link btn--sm')
      : cpu && editable ? go('online-pick-cpu', 'Pick for them', 'btn btn--link btn--sm')
      : editable && name === 'Kai' ? go('online-kick', 'Remove Kai', 'btn btn--link btn--sm')
      : ''
    return `<li class="net-seat${mine ? ' net-seat--me' : ''}">
        ${avatar(portrait,athlete)}
        <div class="net-seat__body">
          <small>${role(name,status)}${mine ? ' · You' : ''}</small>
          <strong class="display">${athlete}</strong>
          ${action || (cpu ? '<small>Computer</small>' : `<small>${status === 'Away' ? 'Lost the line' : is('playing') ? '999 ms' : '24 ms'}</small>`)}
        </div>
      </li>`
  }
  const team = (label, start) => `<section class="net-team net-team--${start ? 'blue':'orange'}"${loading ? ' aria-busy="true"' : ''}>
      <h2 class="display">${label}<span><span class="sr-only">Series wins </span>${is('series') ? start ? '1' : '2' : '0'}</span></h2>
      <ol>${[0,1,2].map(n => seat(n + start)).join('')}</ol>
    </section>`
  const courtName = pier ? courts.pier : courts.random
  const detail = `<div class="net-photo">
      <img src="${court(pier ? 'pier' : 'underline')}" alt="">
      <div><span class="tag">${pier ? 'Sea breeze' : 'Random court'}</span><span class="display">${courtName}</span></div>
    </div>`
  const visibility = pier ? 'Friends only' : 'Anybody can walk in'
  const chat = `<div class="net-chat">
      <div class="net-row"><h2 class="display">Room chat</h2><small>${full ? '10 watching' : empty || mixed ? '0 watching' : 'Pat is watching'}</small></div>
      ${empty ? '<p>Share the code to get the conversation started.</p>' :
        `<ol><li><b>Alex</b> Ready to go?</li>${is('seat-released','reconnecting') ? '<li class="muted">Kai lost the line.</li>' : '<li><b>Kai</b> Yes!</li>'}
        ${edge ? '<li><bdi>ليلى</bdi> · One more on the pier?</li>' : ''}</ol>`}
      ${locked && !watching ? '' : go('online-chat','Say something','btn btn--block')}
    </div>`
  const controls = loading ? '<div class="net-setup"><div class="net-photo skeleton"></div><div class="skeleton skeleton--title"></div><div class="skeleton skeleton--text"></div><div class="skeleton skeleton--text"></div></div>'
    : `<div class="net-setup">
      ${editable ? link(href('online-courts'), detail, 'net-edit-court', 'aria-label="Change court, currently ' + courtName + '"') : detail}
      <div class="net-rules">
        <p><strong>First to 21, by two</strong><br>20 second clock · Regular CPU</p>
        ${pier ? '<p class="muted">Deep shots drift and lose 7% accuracy. Take it to the rim.</p>' : ''}
        ${editable ? `<div class="actions">${go('online-rules','Rules','btn btn--sm')}${link(href(pier ? 'online-host' : 'online-private'), visibility, 'btn btn--sm', is('controller') ? 'data-state="focus"' : '')}</div>` :
          `<p class="muted">${visibility} · Host sets rules</p>`}
      </div>
      ${chat}
    </div>`
  const tip = is('override') ? 'Without them' : guest ? is('ready') ? 'Not ready' : 'Ready' :
    watching ? is('playing', 'full') ? 'Watch game' : 'Sit down' : 'Tip off'
  const next = is('playing','full') ? 'live-play' : is('spectator') ? 'online-pick-guest' :
    guest ? is('ready') ? 'online-guest' : 'online-ready' : is('override', 'success','empty','seat-released','series','host-changed','countdown-stopped') ? 'online-countdown' : 'online-override'
  const start = is('countdown') ? link(href('lobby','countdown-stopped'),'Stop countdown',primary)
    : waiting ? busy('Connecting') : is('error') ? go('online-retry', 'Try again', primary) :
    go(next,tip,primary)
  const hint = waiting ? 'Connecting…' : is('countdown') ? 'Tip off in 5 seconds' :
    is('playing') ? 'They’re playing. You have next.' : guest ? is('ready') ? 'Waiting for the host' : 'Choose your athlete before you get ready.' :
    is('override') ? 'The CPU can cover for Kai.' : is('empty','countdown-stopped') ? 'Open seats fill with CPU players.' :
    is('ready','success','seat-released','series','host-changed') ? 'Ready for tip off' : watching ? 'You have a view from the stands.' : 'Waiting for Kai'
  const toolbar = `<div class="net-row net-bar">
      <div>${is('error') ? '' : `<strong>${hint}</strong>`}${waiting ? wait('Connecting to CD34') : ''}</div>
      <div class="actions">${go('online-directory', disconnected ? 'Leave' : 'Walk off','btn btn--ghost')}
        ${!locked && !watching ? go('online-spectator','Just watch','btn') : ''}
        ${editable && mixed ? go('online-host','Mix the crews','btn') : ''}
        ${start}</div></div>`
  return {
    className: className(is('compact')), kicker: spectator, heading: 'Room CD34',
    subtitle: loading ? 'Joining the lobby…' : disconnected ? 'Connection interrupted' : `${seatCount} of 6 seats filled · ${visibility}`,
    body: `<div class="flow">
      ${banners ? notice(...banners) : ''}
      ${!disconnected ? `<div class="net-row">
        <span>${sign(is('playing') ? 'warning':'info', loading ? 'Joining' : is('playing') ? 'Playing' : is('countdown') ? 'Starting' : 'Lobby')}
        ${is('controller') ? '<kbd>□</kbd> Chat · <kbd>R1</kbd> Mix · <kbd>×</kbd> Select' : ''}</span>
        ${locked ? '' : link(href('online-invite'),ticket+'Invite a friend')}</div>` : ''}
      ${toolbar}
      <div class="net-lobby">${team('Orange',0)}${team('Blue',3)}${controls}</div>
    </div>`,
    note: is('countdown') ? 'This five-second countdown stops if a player stands up or withdraws readiness.' :
      is('reconnecting') ? 'The room can transfer hosting after five seconds without the host. A lost session expires after 60 seconds.' :
      is('guest','forbidden') ? 'Only the host can change the rules or remove a participant.' :
      'The lobby shows the six latest messages. Up to four local players can share one screen.',
  }
}

const submit = (label, saving, danger = false) => saving ? busy(label) :
  `<button type="submit" class="btn btn--${danger ? 'danger' : 'primary'}" form="net-form">${label}</button>`
const form = (action, body) => `<form id="net-form" class="net-form" action="${action}">${body}</form>`
const invalid = (id, title) => `<div class="alert alert--danger" role="alert" tabindex="-1" autofocus>
  <div class="alert__body"><strong>Check one field</strong><a href="#${id}">${title}</a></div></div>`
const failure = message => notice('danger','Couldn’t save that change',message)

function keyboard(code, controller, saving, esc) {
  const charset = code ? ['CDFGHJKLM','NPQRTVWXZ','3479'] : ['1234567890','QWERTYUIOP','ASDFGHJKL',"ZXCVBNM.-'"]
  const key = value => `<button type="button" class="net-key" data-room-key="${esc(value)}"${controller && value === 'A' ? ' data-state="focus"' : ''}${saving ? ' disabled' : ''}>${esc(value)}</button>`
  return `<div class="net-keyboard" role="group" aria-label="On-screen keyboard">
    ${charset.map(row => `<div>${Array.from(row,key).join('')}</div>`).join('')}
    <div>${!code ? key('Space') : ''}${key('Delete')}</div></div>`
}
function entryDialog({id, state}, {esc, href, go}) {
  const code = id === 'online-code'
  const message = id === 'lobby-message'
  const saving = state === 'busy'
  const issue = state.startsWith('invalid')
  const limited = state === 'rate-limited'
  const controller = state === 'controller'
  const failed = state === 'failed'
  const rename = state === 'rename'
  const max = code ? 4 : message ? 140 : 14
  const value = code ? state === 'invalid-symbol' ? 'C0D1' : issue ? 'CD' : 'CD34'
    : issue ? '   ' : message ? state === 'edge'
      ? 'One more on the pier? I’ll take the first shift on defense. Let June use the left wing and watch the clock when Kai cuts down the middle again.'
      : 'One more on the pier?' : state === 'edge' ? 'RooftopRocket7' : rename ? 'Alex' : 'Alex'
  const text = value.slice(0, max)
  const field = code ? 'Room code' : message ? 'Message' : 'Display name'
  const hint = code ? 'Use four symbols from the keys below. Spaces and hyphens drop out automatically.' :
    message ? 'Everyone in CD34 can read this message.' : 'Up to 14 characters. This is how the room sees you.'
  const error = code ? state === 'invalid-symbol' ? 'Use the letters shown below and the digits 3, 4, 7 or 9.' : 'Enter all four symbols in the code.'
    : message ? 'Type a message with more than spaces.' : 'Add a name with at least one visible character.'
  const props = `id="net-field" data-room-input="${code ? 'code' : 'text'}" maxlength="${code ? 9 : max}" required
    aria-describedby="net-hint${issue ? ' net-error' : ''}"${issue ? ' aria-invalid="true"' : saving ? ' readonly' : ' autofocus'}`
  const target = code ? 'online-guest' : message ? 'lobby-notice' : rename ? 'online' : 'online-host'
  const destination = message ? href(target,'message-sent') : rename ? href(target,'success') : href(target)
  const alert = limited ? notice('warning','Slow down','Five messages went through. Wait a moment before sending this one.')
    : failed ? failure(code ? 'The invitation expired. Check with your host and enter the latest code.' :
      message ? 'The room lost its connection. Your message is still here. Try sending it again.' :
      'Your name is still here. Try saving again before you join.') : ''
  const control = message ? `<textarea class="textarea" rows="2" ${props}>${esc(text)}</textarea>` :
    `<input type="text" class="input${code ? ' net-code-field' : ''}" value="${esc(text)}" ${props} ${code ? 'pattern="[CDFGHJKLMNPQRTVWXZ3479]{4}" autocomplete="off" autocapitalize="characters" spellcheck="false"' : 'autocomplete="nickname"'}>`
  const inner = `${issue ? invalid('net-field', error) : alert}
    <div class="field">
      <label for="net-field" class="field__label">${field} (required)</label>${control}
      ${issue ? `<p class="field__error" id="net-error">${error}</p>` : ''}
      <p id="net-hint" class="field__help">${hint}</p>
      ${code ? '' : `<p class="field__counter"><output for="net-field" data-room-count>${max - text.length}</output> characters left</p>`}
    </div>
    ${state === 'normalized' ? notice('success','Code recognized','cd-34 becomes CD34. Walk in when you’re ready.') : ''}
    ${keyboard(code,controller,saving,esc)}
    ${controller ? '<p class="muted"><kbd>□</kbd> Delete · <kbd>△</kbd> Space · <kbd>Options</kbd> Say it</p>' : ''}
    ${saving ? '<p role="status">Sending to the room…</p>' : ''}`
  return {
    heading: code ? 'Enter a code' : message ? 'To everybody in CD34' : rename ? 'Change your name' : 'What do they shout when you’re open?',
    subtitle: code ? 'Ask whoever opened the room.' : message ? 'Your own words · 140 characters' : 'Choose a name for online play.',
    className: className(state === 'compact'), background: message ? 'online-private' : 'online-directory',
    body: form(destination, inner),
    actions: go(message ? 'online-chat' : 'online-directory', 'Never mind', 'btn btn--ghost') +
      submit(failed ? 'Try again' : code ? 'Walk in' : message ? 'Say it' : rename ? 'Keep it' : 'Go', saving),
    note: limited ? 'The allowance recovers at 0.7 messages per second, up to five.' :
      code ? 'A valid code leads into the room. Escape cancels without sending a join request.' :
      message ? 'Press Say it to send. The room keeps up to 40 recent messages.' : 'Cancel keeps the previous display name.',
  }
}

const quickMessages = ['Run it.', 'One more.', 'Give me a minute.', 'Switch courts?', 'You again?',
  'Bold pick. Bad one.', 'Bring a towel.', 'That was luck.', 'Talk less, play more.', 'Good game.']

function simpleDialog({id,state}, {go,href,esc,portrait}) {
  const saving = state === 'busy'
  const failed = state === 'failed'
  const background = 'online-private'
  const back = go(background,'Cancel','btn btn--ghost')
  if (id === 'online-privacy') {
    const everyone = state === 'public'
    const choice = (name, hint, value, checked) => `<label class="choice"><input type="radio" name="visibility" value="${value}" data-room-destination="${href(value === 'public' ? 'online-host' : background)}"${checked ? ' checked' : ''}${saving ? ' disabled' : ''}><span class="choice__text">${name}<small>${hint}</small></span></label>`
    return {
      heading:'Open a room', subtitle:'Your court, your rules. Who can walk in?',
      body: form(href(everyone ? 'online-host' : background), `${failed ? failure('The connection dropped. Your visibility choice is still selected. Try opening the room again.') : ''}
        <fieldset><legend class="sr-only">Room visibility</legend>
          ${choice('Friends only','Send a private link or code. The room stays off the public list.', 'private', !everyone)}
          ${choice('Anybody','List this room in Open courts so anyone can join.', 'public', everyone)}
        </fieldset>${saving ? '<p role="status">Opening the room…</p>' : ''}`),
      actions: go('online-directory','Back','btn btn--ghost') + submit('Open room', saving),
    }
  }
  if (id === 'lobby-remove') return {
    background, heading:'Out with Kai?', subtitle:'This frees Kai’s seat and tells them you removed them.',
    body: `${failed ? failure('Kai is still in the room. Check your connection and try again.') : ''}
      <div class="net-mini">${avatar(portrait,'pipa')}<div><strong>Kai</strong><p>Blue · Pipa</p></div></div>
      <p>They stay out for a minute, unless you share a roof.</p>${saving ? '<p role="status">Removing Kai…</p>' : ''}`,
    actions: link(href(background),'Let them stay','btn','autofocus') +
      (saving ? busy('Removing Kai') : link(href('lobby','empty'),'Show them the gate','btn btn--danger')),
  }
  if (id === 'lobby-invite') return {
    background, heading:'Send them this', subtitle:'Friends can use the link or enter the four-character code.',
    body: `${failed ? notice('warning','Clipboard unavailable','Select the link below and copy it by hand.') : ''}
      <p class="net-invite display">${ticket} CD34</p>
      <label class="field"><span class="field__label">Room invitation</span>
      <textarea rows="3" class="textarea" readonly autofocus>Play RIMLIGHT with me&#10;https://claude.ai/artifact/2thuyLYPwWowLF42xUBX9o#CD34</textarea></label>
      ${saving ? '<p role="status">Copying invitation…</p>' : ''}`,
    actions: go(background,'Done','btn btn--ghost') + (saving ? busy('Copy invitation') : go('online-copied',failed ? 'Try again' : 'Copy invitation', primary)),
    note: 'Only the invitation link and room code are shared. Copy opens the success state in this preview.',
  }
  return {
    heading:'Say something', subtitle:'Pick a line to send to everybody in CD34.', background, className:className(state === 'compact'),
    body: `${failed ? notice('danger','Message didn’t go through','Try the same line again or write your own.') : ''}
      <div class="net-presets">${quickMessages.map((text,i) => saving
        ? `<button class="btn" type="button" disabled${i === 0 ? ' aria-busy="true"' : ''}>${text}</button>`
        : link(href('lobby-notice','message-sent'),esc(text),'btn')).join('')}</div>
      ${saving ? '<p role="status">Sending “Run it.”</p>' : ''}`,
    actions: go(background,'Say nothing','btn btn--ghost') + go('online-message','Your own words',primary),
  }
}

function hostTools({id, state}, {href, go, esc, court, portrait}) {
  const saving = state === 'busy'
  const issue = state === 'invalid'
  const failed = state === 'failed'
  const guest = state === 'guest'
  const cpu = state === 'cpu'
  const venues = id === 'lobby-courts'
  const background = guest ? 'online-guest' : venues ? 'online-host' : 'online-private'
  const back = go(background, 'Back', 'btn btn--ghost')
  const disabled = saving ? ' disabled' : ''
  const warning = failed ? failure('The room didn’t get your update. Your choice is still here. Try again.') :
    saving ? '<p role="status">Updating the room…</p>' : ''
  if (id === 'lobby-rules') {
    const edited = state === 'edited'
    const rows = [
      ['target','First to',[11,15,21],edited ? 11 : 21],
      ['two','Win by two',['On','Off'],'On'],
      ['clock','Shot clock',['Off','12 sec','20 sec','30 sec'],issue ? '' : edited ? '12 sec' : '20 sec'],
      ['keep','Winner’s ball',['On','Off'],edited ? 'On' : 'Off','Score and you keep it.'],
      ['specials','Specials',['On','Off'],'On','Fill the tube to fire one of five specials.'],
      ['house','Sea Breeze',['On','Off'],'On','Deep shots lose 7% accuracy.'],
      ['cpu','CPU',difficultyNames,edited ? 'Ringer' : 'Regular'],
    ]
    const choose = ([key, label, choices, chosen, hint]) => {
      const invalidClock = issue && key === 'clock'
      return `<div class="net-rule"><label for="net-${key}">${label}${invalidClock ? ' (required)' : ''}${hint ? `<small>${hint}</small>` : ''}</label>
        <select class="select" id="net-${key}"${disabled}${invalidClock ? ' required aria-invalid="true" aria-describedby="net-clock-error"' : ''}>
        ${invalidClock ? '<option value="" selected>19 sec</option>' : ''}
        ${choices.map(choice => `<option${choice === chosen ? ' selected' : ''}>${esc(String(choice))}</option>`).join('')}</select>
        ${invalidClock ? '<p class="field__error" id="net-clock-error">Choose Off, 12, 20 or 30 seconds.</p>' : ''}</div>`
    }
    return {
      background, heading:'Room rules', subtitle:'Saltwater Pier · Applies to everyone in CD34',
      body: form(href(background), warning + (issue ? invalid('net-clock','The 19-second clock was rejected. The room still uses 20 seconds.') : '') + rows.map(choose).join('')),
      actions: go('online-rules', 'Back to street rules','btn btn--ghost') + submit('Apply rules', saving),
    }
  }
  if (venues) {
    const selection = state === 'default' ? 'random' : state === 'scroll' ? 'crown' : 'pier'
    const cards = Object.entries(courts).map(([key, name]) =>
      `<label class="net-venue"><input type="radio" name="court" value="${key}"${selection === key ? ' checked' : ''}${disabled}>
      ${key === 'random' ? lines : `<img src="${court(key)}" alt="">`}
      <span class="display">${esc(name)}</span></label>`)
    const choices = selection === 'random' ? [cards.at(-1), ...cards.slice(0,-1)] : cards
    const rule = selection === 'random' ? 'Nobody tells you where until the doors open.' :
      selection === 'pier' ? 'Sea Breeze · Deep shots drift and lose 7% accuracy.' : 'The Crown · The last stop on the hill.'
    return {
      background, heading:'Choose a court', subtitle:'Everybody in the room comes along.',
      body: form(href('online-private'), warning + `<fieldset><legend>${rule}</legend>
        <div class="net-venues">${choices.join('')}</div></fieldset>`),
      actions: back + submit('Play here',saving),
    }
  }
  const selected = cpu ? 'orchid' : guest ? 'pipa' : state === 'scroll' ? 'ohm' : 'thorn'
  const athlete = roster.find(a => a.id === selected)
  const unavailable = ['thorn','pipa','orchid'].filter(key => key !== selected)
  const identity = a => `${esc(a.name)} · ${a.body.height.toFixed(2)} m`
  const stats = a => `Speed ${a.stats.speed} · Shooting ${a.stats.shoot} · Defense ${a.stats.lock}`
  const pick = a => {
    const taken = unavailable.includes(a.id)
    return `<label class="net-player">
      <input type="radio" name="athlete" data-room-profile="${identity(a)}" data-room-stats="${stats(a)}" value="${esc(a.id)}"${!issue && selected === a.id ? ' checked' : ''}
        ${taken || saving ? ' disabled' : ' required'}>
      ${avatar(portrait,a.id)}<strong class="display">${esc(a.nick)}</strong>
      <small>${taken ? 'Taken' : esc(a.pos)}</small></label>`
  }
  const teams = crews.map(c => `<div class="net-crew"><h3 class="eyebrow">${esc(c.name)}</h3>
    <div>${roster.filter(a => a.crew === c.id).map(pick).join('')}</div></div>`).join('')
  const profile = `<div class="net-mini" data-room-athlete aria-live="polite">${avatar(portrait,selected)}<div>
    <strong class="display">${esc(athlete.nick)}</strong>
    <p>${identity(athlete)}</p>
    <small>${stats(athlete)}</small></div></div>`
  const own = issue ? invalid('net-athletes', 'Another player took Pipa. Choose an available athlete.') : ''
  const half = `<fieldset id="net-athletes" tabindex="-1"${issue ? ' aria-invalid="true" aria-describedby="net-taken"' : ''}>
    <legend>Choose one athlete (required)</legend>
    ${issue ? '<p id="net-taken" class="field__error">Pipa is taken. Thorn is still yours until you change.</p>' : ''}
    ${teams}</fieldset>`
  return {
    background, heading: cpu ? 'Pick for them' : 'Pick yours',
    subtitle: `${guest ? 'Blue' : 'Orange'} · ${cpu ? 'CPU teammate' : guest ? 'Kai' : 'Alex'} · 30 athletes`,
    body: form(href(guest ? 'online-guest' : background), warning + own + profile + half),
    actions: (cpu ? go('online-host','Keep it free','btn btn--ghost') : back) + submit('Choose athlete',saving),
    note:'A player marked Taken belongs to someone else. Changing a selection leaves that seat intact.',
  }
}

function roomUpdate({state}, {href,go}) {
  const updates = {
    info: ['info','June walked on','June joined CD34 as a spectator.'],
    success: ['success','Invitation copied','Paste the link into a message. It opens room CD34.'],
    warning: ['warning','Slow down','Five messages went through. Give the room a second before sending another.'],
    danger: ['danger','Message didn’t go through','Your words are still here. Check the line and try again.',go('online-message','Edit message')],
    'with-action': ['info','A blue seat opened','Kai stood up. You can join Blue now.',go('online-pick-guest','Sit down')],
    'seat-taken': ['warning','Pipa is taken','Kai picked Pipa first. Your current athlete is still yours.',go('online-pick','Pick another')],
    'ready-withdrawn': ['warning','Countdown stopped','Kai needs another minute. Start again when everyone is ready.'],
    'message-sent': ['success','Message sent','Everyone in CD34 can see your message.'],
    removed: ['danger','Removed from CD34','The host released your seats. Choose another court or try again in a minute.',go('online-directory','Find a court')],
    'session-expired': ['danger','Your seat expired','You were offline for a minute. Use the room code to rejoin.',go('online-code','Enter a code')],
  }
  const normalize = ([tone,heading,subtitle,action]) => ({tone,heading,subtitle,action})
  const stacking = state === 'stacked'
  const background = ['removed','session-expired'].includes(state) ? 'online-directory' :
    state === 'with-action' ? 'online-spectator' : 'online-private'
  return {
    ...normalize(updates[stacking ? 'info' : state]), background,
    stack: stacking ? [normalize(updates.success),normalize(updates['ready-withdrawn'])] : [],
    note:'Room notices stay visible for review. Errors require dismissal. Success notices normally pause on hover or focus and dismiss after eight seconds.',
  }
}

export function render(view, api) {
  switch (view.id) {
    case 'online': return directory(view,api)
    case 'lobby': return lobby(view,api)
    case 'online-name':
    case 'online-code':
    case 'lobby-message': return entryDialog(view,api)
    case 'online-privacy':
    case 'lobby-remove':
    case 'lobby-chat':
    case 'lobby-invite': return simpleDialog(view,api)
    case 'lobby-courts':
    case 'lobby-rules':
    case 'lobby-pick': return hostTools(view,api)
    case 'lobby-notice': return roomUpdate(view,api)
    default: throw new Error('Unknown online view ' + view.id)
  }
}

export const tokens = `
  --net-postcard: clamp(8rem, 15vw, 12rem);
  --net-portrait: clamp(4.5rem, 8vw, 6.75rem);
  --net-slat: .36rem;
  --net-pill: 4.5rem;
  --net-code-tracking: .45em;
  --net-team-size: clamp(1.4rem, 2.3vw, 2rem);
  --net-dark-fade: linear-gradient(0deg, var(--ink), color-mix(in srgb,var(--ink) 88%,transparent) 34%, transparent 85%);
`

export const css = `
/* Online directory */
.net-directory, .net-lobby, .net-entry, .net-board, .net-setup, .net-form {
  display:grid; align-items:start; align-content:start; grid-template-columns:minmax(0,1fr); gap:var(--space-4)
}
.net-row, .net-person, .net-mini {display:flex; gap:var(--space-3); align-items:center; justify-content:space-between; flex-wrap:wrap}
.net-entry, .net-board, .net-team, .net-setup, .net-bar {
  background:var(--color-bg-surface); color:var(--color-fg-default); box-shadow:var(--shadow-1);
  border:var(--line) solid var(--color-border-default); border-radius:var(--radius-sm)
}
.net-entry,.net-setup {gap:0}
.net-entry .net-photo {border-bottom:var(--space-1) solid var(--hot)}
.net-photo {
  position:relative; isolation:isolate; background:var(--ink); color:var(--chalk);
  min-height:var(--net-postcard); display:grid; align-items:end; padding:var(--space-4)
}
.net-photo img,.net-photo .net-lines,.net-photo::after {
  position:absolute; z-index:-2; inset:0; width:100%; height:100%; object-fit:cover
}
.net-photo::after {content:""; z-index:-1; background:var(--net-dark-fade)}
.net-photo .net-lines {color:var(--hot)}
.net-photo .display {display:block;color:var(--chalk); font-size:var(--font-size-4xl); text-align:left}
.net-photo .tag {display:inline-block; color:var(--hot); font-size:var(--font-size-xl); transform:rotate(-3deg)}
.net-actions {display:grid; padding:var(--space-4);gap:var(--space-2); grid-template-columns:repeat(2,minmax(0,1fr))}
.net-actions > :first-child, .net-actions > p, .net-person {grid-column:1/-1}
.net-actions > :first-child {font-size:var(--font-size-2xl);min-height:var(--space-12)}
.net-actions > p, .net-rules p, .net-chat li {font-size:var(--font-size-sm);margin:0}
.net-person {border-top:var(--line) solid var(--color-border-default);padding-top:var(--space-2);font-size:var(--font-size-sm)}
.net-person .btn {padding-inline:0}
.net-board {padding:var(--space-3)}
.net-list,.net-team ol,.net-chat ol {display:grid;gap:var(--space-2);list-style:none;margin:0;padding:0}
.net-room {
  display:grid;grid-template-columns:var(--space-12) minmax(0,1fr) auto;gap:var(--space-2); align-items:center;
  text-decoration:none; color:var(--color-fg-default);padding:var(--space-2);
  border-left:var(--space-1) solid transparent;background:var(--color-bg-surface-sunken)
}
.net-room:hover, .net-room:focus-visible, .net-room[data-state=focus] {
  background:var(--color-accent-subtle);color:var(--color-fg-accent);border-color:var(--color-accent)
}
.net-room__art,.net-empty {display:grid;place-items:center;background:var(--ink);color:var(--cold);overflow:hidden}
.net-room__art {width:100%;height:var(--space-12);clip-path:polygon(12% 0,100% 0,88% 100%,0 100%)}
.net-room__art.skeleton {background:var(--color-bg-subtle-hover)}
.net-room__art img {width:100%;height:100%;object-fit:cover}
.net-empty {max-width:var(--net-postcard);padding:var(--space-2)}
.net-room__copy {display:grid;gap:var(--space-1)}
.net-room__copy .display {font-size:var(--font-size-xl)}
.net-room small, .net-board small, .net-chat small, .net-seat small {font-size:var(--font-size-xs);line-height:var(--line-height-snug)}
.net-code {grid-column:3;grid-row:1;align-self:start; font-family:var(--font-family-mono);letter-spacing:var(--letter-spacing-wide)}
.net-occupancy {grid-column:3; grid-row:1; align-self:end; text-align:right}
.net-pips {display:none;gap:var(--stroke);transform:skewX(-10deg)}
.net-pips i {height:var(--space-4);width:var(--net-slat);background:var(--color-bg-subtle-hover)}
.net-pips .net-filled {background:var(--color-fg-accent)}
.net .alert__body {gap:var(--space-2)}
.net .alert__body a:not(.btn) {color:inherit;text-decoration:underline}
.net .alert__body .btn--primary {color:var(--color-fg-on-accent)}
.net .alert__body :focus-visible {outline-offset:var(--stroke)}
.net .actions {margin:0;gap:var(--space-2)}
.net .alert__body .actions {margin-top:var(--space-2)}

/* Two teams, three plates per side. Keep the game controls together when the
   two team columns stack and the compact-height roster needs less padding. */
.net-bar {padding:var(--space-3); border-left:var(--space-1) solid var(--color-accent)}
.net-team {--team:var(--hot);border-top:var(--space-1) solid var(--team)}
.net-team--blue {--team:var(--cold)}
.net-team h2 {display:flex;align-items:center;justify-content:space-between;background:var(--ink);
  color:var(--team);padding:var(--space-2) var(--space-4);font-size:var(--font-size-3xl)}
.net-team h2 span {color:var(--chalk)}
.net-team ol {padding:var(--space-2)}
.net-seat {
  display:grid; grid-template-columns:var(--net-portrait) minmax(0,1fr);align-items:center; gap:var(--space-3);
  min-height:calc(var(--net-portrait) + var(--space-4));padding:var(--space-2);
  border-inline-start:var(--space-1) solid var(--team); background:var(--color-bg-surface-sunken)
}
.net-seat--me {background:var(--color-accent-subtle)}
.net-seat--open {background:var(--color-bg-surface); border:var(--line) dashed var(--color-border-strong)}
.net-face,.net-open {width:var(--net-portrait);height:var(--net-portrait);object-fit:contain;object-position:center bottom}
.net-face {background:linear-gradient(120deg,transparent 36%,color-mix(in srgb,var(--team,var(--hot)) 42%, transparent));border-bottom:var(--stroke) solid var(--team,var(--hot))}
.net-open {display:grid;place-items:center;font-size:var(--font-size-4xl);color:var(--color-fg-muted);background:var(--color-bg-surface-sunken);
  clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)}
.net-seat__body {display:grid;justify-items:start;gap:var(--space-1)}
.net-seat__body .display {font-size:var(--net-team-size)}
.net-seat__body small {font-weight:var(--font-weight-semibold)}
.net-seat .btn--sm {padding-inline:var(--space-2)}
.net-seat .btn--link {padding-inline:0}
.net-seat .actions {gap:var(--space-1)}
.net-setup .net-photo {min-height:var(--net-portrait)}
.net-edit-court {text-decoration:none;display:block}
.net-edit-court:is(:hover,:focus-visible) .display {text-decoration:underline}
.net-rules,.net-chat {display:grid;gap:var(--space-2);padding:var(--space-3)}
.net-rules .btn {padding-inline:var(--space-2)}
.net-chat {border-top:var(--line) solid var(--color-border-default)}
.net-chat h2 {font-size:var(--font-size-xl)}
.net-chat b {color:var(--color-fg-accent);margin-inline-end:var(--space-2)}
.net--compact .net-photo {min-height:var(--space-20)}
.net--compact .net-room,.net--compact .net-seat {padding-block:var(--space-1)}
.net--compact .net-entry .net-actions, .net--compact .net-chat {padding:var(--space-2)}

/* Multiplayer drawers and input controls */
.net-form {gap:var(--space-3)}
.net-form .input, .net-form .select, .net-form .textarea {font-size:var(--font-size-md);width:100%}
.net-form .net-code-field {font-family:var(--font-family-mono);text-transform:uppercase; font-weight:var(--font-weight-bold);
  font-size:var(--font-size-3xl); letter-spacing:var(--net-code-tracking); text-align:center}
.net-keyboard {display:grid;gap:var(--space-1)}
.net-keyboard > div {display:flex; justify-content:center;gap:var(--space-1)}
.net-key {display:grid;place-content:center;flex:1 1 0;min-width:var(--target-min);min-height:var(--target-comfortable);
  font:var(--text-label);font-weight:var(--font-weight-bold);padding:0;border:var(--line) solid var(--color-border-default);
  border-bottom:var(--stroke) solid var(--color-border-strong);border-radius:var(--radius-sm);background:var(--color-bg-surface-sunken)}
.net-key:hover,.net-key[data-state=focus],.net-key:focus-visible {background:var(--color-accent);color:var(--color-fg-on-accent)}
.net-key:active {transform:translateY(var(--line))}
.net--compact .net-key {min-height:var(--control-height-sm)}
.net-presets {display:grid;gap:var(--space-2);grid-template-columns:repeat(2,minmax(0,1fr))}
.net-presets .btn {padding-inline:var(--space-2)}
.net--compact .net-presets {gap:var(--space-1)}
.net--compact .net-presets .btn {min-height:var(--control-height-sm);font-size:var(--font-size-md)}
.net-invite {display:flex;align-items:center;justify-content:center;gap:var(--space-2);padding:var(--space-4);
  background:var(--ink);color:var(--hot);font-size:var(--font-size-5xl);letter-spacing:var(--letter-spacing-wide)}
.net-mini {justify-content:start;flex-wrap:nowrap;margin-bottom:var(--space-2)}
.net-mini .net-face {width:var(--space-16);height:var(--space-16);flex:none}
.net-mini p,.net-mini small,.net-rule small {font-size:var(--font-size-sm)}
.net-rule {display:grid;align-items:center;gap:var(--space-2);grid-template-columns:minmax(0,1fr) 42%}
.net-rule label {font-weight:var(--font-weight-semibold)}
.net-rule small {display:block;color:var(--color-fg-muted);font-weight:var(--font-weight-regular)}
.net-rule .field__error {grid-column:1/-1}
.net-venues,.net-crew>div {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-2);margin-top:var(--space-2)}
.net-crew {margin-top:var(--space-4)}
.net-crew>div {grid-template-columns:repeat(3,minmax(0,1fr))}
.net-player,.net-venue {position:relative;cursor:pointer;display:grid;align-items:center;border:var(--stroke) solid var(--color-border-default);
  text-align:center;background:var(--color-bg-surface-sunken);padding:var(--space-1);gap:var(--space-1)}
.net-player {font-size:var(--font-size-sm);text-wrap:balance}
.net-player .display {font-size:var(--font-size-md)}
.net-player small {font-size:var(--font-size-xs)}
.net-player .net-face {width:100%;height:var(--space-16)}
.net-player:has(:disabled) {cursor:default}
.net-player:has(:disabled) img {filter:grayscale(1);opacity:.6}
.net-venue {background:var(--ink);color:var(--chalk);padding:0;gap:0}
.net-venue .display {font-size:var(--font-size-lg);padding:var(--space-2)}
.net-venue img,.net-venue .net-lines {width:100%;height:var(--space-20);object-fit:cover}
.net-player input,.net-venue input {position:absolute;inset:var(--space-1) auto auto var(--space-1);z-index:1;
  width:var(--target-min);height:var(--target-min);margin:0;cursor:pointer}
.net-player:has(:checked),.net-venue:has(:checked) {border-color:var(--color-accent)}
.net-player:has(:focus-visible),.net-venue:has(:focus-visible) {box-shadow:var(--shadow-focus)}
.net-player:has(:checked) {background:var(--color-accent-subtle)}
.net-player:hover,.net-venue:hover {border-color:var(--color-border-strong)}
@media (min-width:40rem) {
  .net-board {padding:var(--space-4)}
  .net-room {grid-template-columns:var(--net-pill) minmax(0,1fr) auto auto;gap:var(--space-3)}
  .net-code,.net-occupancy {grid-row:auto;grid-column:auto;align-self:center}
  .net-occupancy {display:grid;justify-items:center;gap:var(--space-1)}
  .net-pips {display:flex}
  .net-room__copy .display {font-size:var(--font-size-2xl)}
}
@media (min-width:48rem) {
  .net-directory {grid-template-columns:minmax(0,4fr) minmax(0,6fr)}
  .net-lobby {grid-template-columns:repeat(2,minmax(0,1fr))}
  .net-setup {grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}
  .net-setup > :first-child {grid-column:1/-1}
  .net-setup .net-photo {min-height:var(--space-24)}
  .net-chat {border-top:0;border-left:var(--line) solid var(--color-border-default)}
}
@media (min-width:64rem) {
  .net-directory {gap:var(--space-8)}
  .net-lobby {grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)}
  .net-setup {grid-column:2; grid-row:1;grid-template-columns:minmax(0,1fr)}
  .net-team--blue {grid-column:3; grid-row:1}
  .net-chat {border-top:var(--line) solid var(--color-border-default);border-left:0}
  .net-setup .net-photo {min-height:var(--net-portrait)}
  .net-actions,.net-board {padding:var(--space-5);gap:var(--space-3)}
  .net-room__art {height:var(--space-16)}
  .net-room {grid-template-columns:var(--space-24) minmax(0,1fr) auto auto;gap:var(--space-4)}
  .net-room .net-code {font-size:var(--font-size-xl)}
  .net-room small,.net-seat small {font-size:var(--font-size-sm)}
  .net-occupancy .net-pips i {height:var(--space-5)}
  .net--compact .net-room__art {height:var(--space-12)}
}
`
