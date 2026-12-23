// The court layer is left out of these specimens so labels remain legible in isolation.
const group='On the court'
const text='--color-fg-default|--color-bg-surface'
const ring='--color-focus-ring|--color-bg-surface'
const ink=['--chalk|--ink','--hot|--ink','--cold|--ink']
const states=['default','hover','focus','active','disabled']
const control = state => state==='disabled' ? ' disabled' : states.includes(state)&&state!=='default' ? ` data-state="${state}"` : ''
const buttons=[['Tab / Shift+Tab','Visit the available actions.'],['Enter / Space','Activate the focused action.']]
const action = (label,state) => `<button type="button" class="btn btn--primary" data-drill-action${control(state)}>${label}</button>`

function board(v,s) {
  const low=s==='critical'
  const practice=v==='Open run'
  const end=s==='final'
  const score=end?[21,18]:s==='tip'?[0,0]:s==='game-point'?[20,20]:[15,11]
  const side = i => `<div class="play-board__side">
    <div class="play-board__team display"><span>${i?'Third Rail':'Lifeguards'}</span><strong>${score[i]}</strong></div>
    <meter min="0" max="100" value="${s==='tip'?0:s==='loaded'?100:i?30:65}" aria-label="${i?'Third Rail':'Lifeguards'} energy"></meter>
    <span class="play-board__power">${i?'Heat Wave':'Lights Out'}${s==='loaded'?' · Ready':''}</span>
  </div>`
  const label=end?'Final':s==='tip'?'Tip-off':practice?'Open run':s==='game-point'?'Win by 2':'To 21'
  const time=low?3:12
  return `<div class="kit-score"><div class="play-board" role="group" aria-label="Match score">${side(0)}
    <div class="play-board__time${low&&!practice?' play-board__time--low':''}"><span>${label}</span>
    ${practice||end||s==='tip'?'':`<strong aria-label="${time} seconds on the shot clock">${time}</strong>`}</div>${side(1)}</div>
    ${v==='Online'?'<p>Room CD34 · Kai has the ball</p>':practice?'<p>Shoot Around · No time limit</p>':s==='game-point'?'<p>Game point · Win by two</p>':''}
    </div>`
}

function meter(v,s) {
  const value = {early:35,perfect:90,late:100}[s] ?? 65
  const cue = {early:'Early',perfect:'On the dot',late:'Late'}[s]||'Hold to shoot'
  return `<div class="kit-drill kit-release" data-drill="release">
    <div class="kit-release__face">
      ${v==='Ring'?'<span class="play-ring" aria-hidden="true"></span>':''}
      <b role="status">${cue}</b></div>
    <meter aria-label="Release timing" min="0" max="100" optimum="90" value="${value}"></meter>
    <p>${v==='Controller'?'<kbd>X</kbd>':'<kbd>J</kbd>'} Release at the top of the jump.</p>
    ${action('Next release',s)}</div>`
}

function coach(v,s) {
  const defense = v==='Defense'
  const ready=s==='complete', hint=s==='hint', ball=s==='possession-change'
  const name = defense?'Get low':'Now run'
  const cue = defense?'Stay between them and the rim.':'The light at your feet is your breath.'
  const more = defense?'Hold your stance and slide with them.':'Hold Turbo while moving. Rest to refill stamina.'
  return `<section class="play-coach kit-drill${defense?' play-coach--cold':''}" data-drill="coach">
    <span class="eyebrow">${defense?'Defense · 9':'Offense · 2'} of 11</span>
    <strong class="display">${ball?'Possession changed':name}</strong>
    <p role="status" data-short="${cue}" data-more="${more}">${ready?'✓ Objective complete':ball?defense?'Your ball. Take a shot to return it.':'Wait for the ball before running.':hint?more:cue}</p>
    <div class="play-keys">${ball?'<kbd>J</kbd>':v==='Controller'?'<kbd>LS</kbd> + <kbd>RT</kbd>':`<kbd>W A S D</kbd> + <kbd>${defense?'Q':'Shift'}</kbd>`}</div>
    <progress aria-label="Objective progress" value="${ready?3:hint?2:1}" max="3"></progress>
    ${ready?`<a class="btn btn--primary" href="../../mocks/pages/lesson/${defense?'steal':'shoot'}.html">Next step</a>`:
      ball?`<a class="btn" href="../../mocks/pages/lesson/${defense?'defense':'run'}.html">Resume drill</a>`:action(hint?'Back':'Hint',s)}</section>`
}

const calls={
  'Trick chain':['Seven piece','Cannonball forgot there is a rim','stamp'],
  'Timing':['On the dot','Perfect release','timing'],
  'Block':['No vacancy','Try the fence, Turnstile','sign'],
  'Special':['Lights Out','Night shift starts now','electric'],
  'Win':['Lifeguards','Sweep up. Next crew, bring snacks.','winner'],
}
function callout(v,s) {
  const [heading,caption,treatment]=calls[v]
  return `<div class="kit-call">
    <div class="play-call play-call--${treatment}" role="status"${s==='quiet'?' data-quiet':''}>
    <b class="display">${s==='expired'?'Play on':heading}</b>
    <p class="tag">${s==='expired'?'Possession resumes':caption}</p></div>
    ${s==='stacked'?'<p class="kit-call__second">6–0 run · Lifeguards</p>':''}</div>`
}
function report(v,s) {
  const numbers=v==='Box score', online=v==='Online', loss=s==='loss'
  const winner=loss?'Third Rail':'Lifeguards'
  const person=loss?'Turnstile':'Cannonball'
  return `<article class="kit-report">
    <header class="press-mast"><strong class="display">The Outage</strong><span>${online?'5–2 tonight':'No. 1'}</span></header>
    <strong class="display">${winner}</strong><p>${loss?'Lifeguards':'Third Rail'} take the night bus home</p>
    <div class="kit-report__score"><b class="display">${s==='edge'?'30–29':'21–18'}</b>
      <span>${person}<br>13 points · 4 dunks</span></div>
    ${numbers?`<table class="table"><caption class="sr-only">Points by player</caption><tbody>
      <tr><th scope="row">${person}</th><td>13</td></tr><tr><th scope="row">Remaining crew</th><td>${s==='edge'?17:8}</td></tr></tbody></table>`:
      `<p class="tag">${s==='waiting'?'Waiting for Kai':'Tonight’s problem'}</p>`}
    <div class="cluster">${s==='waiting'||s==='disabled'?`<button type="button" class="btn" disabled>${s==='waiting'?'Waiting for Kai':'Run it back'}</button>`:
      `<a class="btn btn--primary" href="../../mocks/pages/${online?'results/rematch':'match/loading'}.html"${control(s)}>Run it back</a>`}
      <a href="../../mocks/pages/results/${numbers?'default':'numbers'}.html">${numbers?'Front page':'The numbers'}</a>
    </div></article>`
}

export const components=[
  {
    id:'scoreboard',title:'Scoreboard',group,
    lead:'Read both crew totals, remaining possession time and team energy at a glance.',
    overview:'Keep the score above play. Use the full box score for individual shooting, assists and turnovers.',
    parts:[['Crew wings','A stable left and right order pairs each team with its total.'],['Center','Shows the target and clock or an untimed mode.'],['Energy tubes','Track each crew’s selected special and charge.']],
    variants:[['Pick-up','Play to a target with a possession clock.'],['Open run','Practice without a time limit.'],['Online','Include room and possession context.']],
    sizes:[],size:'Keep the clock centered while the two wings share the available width.',
    states:['default','tip','critical','loaded','game-point','final'],render:board,
    responsive:'At phone widths wrap team names before shrinking the totals. Keep short labels above the play area and cap the board on desktop.',
    theme:'The board uses a fixed ink backing over bright or dark courts. Crew names remain visible beside their hot and cold totals.',
    role:'A labelled score group contains native team energy meters. Announce changed scores separately from every clock tick.',
    keys:[],focus:'Live numbers do not steal focus. A separate Box score action opens detailed totals.',
    label:'Include the team name on each meter and the seconds unit in the clock name.',
    motion:'Swap scores in place. Keep the final three seconds readable without flashing.',touch:'Keep the board informational and give the statistics action a separate target.',
    content:'Show To 21 during play and Final at the end. Use Open run in place of the clock in practice.',
    contrast:[...ink,'--color-fg-on-danger|--color-danger-solid'],
    tips:[['Pair 15 with Lifeguards.','Require color recognition to identify possession.'],['Say Ready when the tube fills.','Use a pulsing bar as the only cue.']],
    tokens:['--court-board','--court-score-type','--ink','--hot','--cold'],
    api:[['.play-board','Place two wings around the clock.'],['.play-board__time--low','Mark the final three seconds.'],['meter','Supply the team name, bounds and current energy.']],
    sources:['pages/match/default','pages/match/charged','pages/match/practice','pages/match/winner'],
    drift:'The isolated board keeps the game’s angled wings and removes court imagery. Open run suppresses clock changes.',
  },
  {
    id:'shot-meter',title:'Shot meter',group,
    lead:'Connect the release window to a readable timing verdict.',
    overview:'The ring teaches the jump apex. The training strip lets a player review early, accurate and late examples without a timed task.',
    parts:[['Input','Show the active device binding.'],['Ring','Use the marked arc for the release window.'],['Verdict','Explain the outcome in words.']],
    variants:[['Ring','Show the in-game cue.'],['Reduced motion','Compare timing with a static strip.'],['Controller','Use X on the gamepad.']],
    sizes:[],size:'Reserve the full ring diameter so the verdict never covers it.',
    states:[...states,'early','perfect','late'],render:meter,
    responsive:'Keep the key label and feedback together. Let the text wrap under the timing cue at small widths.',
    theme:'The arc uses the court roles. The status text uses the normal foreground on a themed surface.',
    role:'A named meter describes timing. A polite status reports the release verdict once.',
    keys:buttons,focus:'Keep focus on Next release when cycling examples.',label:'Use Release timing to distinguish this meter from stamina and team energy.',
    motion:'The demo advances one frame per action. Reduced motion preserves the written verdict.',touch:'Tap Next release to inspect timing without a hold gesture.',
    content:'Use Early, On the dot and Late. Explain how to correct the timing.',
    contrast:[text,ring],tips:[['Show J for keyboard and X for the pad.','Leave a keyboard-only hint on the pad view.'],['Pair the arc with Early.','Use an unlabelled flash for a missed window.']],
    tokens:['--court-rule','--hot','--space-20','--color-fg-default'],
    api:[['.play-ring','Draw the release window.'],['.kit-release meter','Expose the example timing value.']],
    sources:['pages/match/shooting','pages/match/early','pages/match/release','pages/match/late'],
    drift:'The ring and verdict come from separate match states. The review strip illustrates sample timing positions. The game engine determines the actual release window.',
  },
  {
    id:'coaching-prompt',title:'Coaching prompt',group,
    lead:'Teach one skill at a time while the court stays visible.',
    overview:'Use this panel for guided practice. Keep one move, its inputs and the next achievement together.',
    parts:[['Step','Names the segment and position out of eleven.'],['Objective','Names the move in plain language.'],['Binding','Shows simultaneous inputs.'],['Progress','Counts successful attempts.']],
    variants:[['Offense','Practice running with Turbo.'],['Defense','Stay between the attacker and the rim.'],['Controller','Replace keyboard chords with pad inputs.']],
    sizes:[],size:'Limit the panel to the coach width and allow extra lines for hints.',
    states:[...states,'hint','complete','possession-change'],render:coach,
    responsive:'Fit within one phone column. Place the prompt above play and offset it from the scoreboard on larger courts.',
    theme:'Use hot for offense and cold for defense. Write the segment name beside the step count.',
    role:'A named objective, native progress element and polite status provide the current lesson context.',
    keys:buttons,focus:'Hint updates the text under the objective. Keep focus on the toggle until the player moves on.',
    label:'Read the step number out of eleven separately from progress within the step.',
    motion:'Show the nudge after 26 seconds on offense or 13 on defense. Keep the example still for review.',
    touch:'Keep Hint reachable without requiring a keyboard. Pad and key labels describe the game action.',
    content:'Begin with an imperative such as Get low. Use the next line to explain position or timing.',
    contrast:[text,ring],tips:[['Explain where to stand when defending.','Repeat Get low as its own hint.'],['Keep the objective while possession changes.','Count time spent waiting for the other crew.']],
    tokens:['--court-coach','--space-4','--hot','--cold','--color-bg-surface'],
    api:[['.play-coach','Render one current objective.'],['.play-coach--cold','Indicate defense along with written context.']],
    sources:['pages/lesson/run','pages/lesson/defense','pages/lesson/defense-hint','pages/lesson/complete'],
    drift:'The live hint timer is replaced by a manual Hint toggle. Completed steps still link to the following objective.',
  },

  {
    id:'match-callout',title:'Match callout',group,
    lead:'Name the play that just changed possession, energy or the score.',
    overview:'Reserve the loudest treatment for a rare feat. Put the permanent score in the board and connection problems in a persistent notice.',
    parts:[['Headline','Identify the play in a few words.'],['Caption','Add a player or crew reaction.'],['Secondary line','Keep the run tally below the main event.']],
    variants:[['Trick chain','Celebrate seven distinct moves.'],['Timing','Give precise release feedback.'],['Block','Show the defensive stop.'],['Special','Announce a change to court rules.'],['Win','Name the winning crew.']],
    sizes:[],size:'Size lettering to the event’s importance and reserve a separate line for commentary.',
    states:['default','stacked','quiet','expired'],render:callout,
    responsive:'Wrap headlines within the court margin. Keep the callout away from the clock and leave player indicators uncovered on wide screens.',
    theme:'An ink backing preserves contrast for colored headlines. Quiet mode drops the tilt and uses a plain caption.',
    role:'Use role status for the play summary. Keep decorative lettering in CSS so the same phrase is announced once.',
    keys:[],focus:'Do not move focus when a callout appears or clears.',label:'Lead with the event or winning crew so the message stands alone.',
    motion:'Prefer an immediate swap when reduced motion is active. The examples hold their readable frame.',
    touch:'Keep the event passive. Leave replay and skip on separate controls.',
    content:'Use the announcer’s voice in the caption, after the play itself.',
    contrast:ink,tips:[['Lead with Lights Out.','Hide the special name in commentary.'],['Keep the winner above a short reaction.','Cover the new total with a repeated headline.']],
    tokens:['--court-banner','--font-tag','--ink','--chalk','--hot'],
    api:[['.play-call','Group the event and reaction.'],['.play-call--sign','Use the outlined sign for a block.'],['[data-quiet]','Reduce the display treatment.']],
    sources:['pages/match/seven','pages/match/block','pages/match/lights-out','pages/match/winner'],
    drift:'The quiet specimen drops ornamental lettering. The expired example shows the return to play in place of a timed exit.',
  },
  {
    id:'results-panel',title:'Results panel',group,
    lead:'Turn the final score into a front page and offer the next game.',
    overview:'Use the headline to celebrate the winning crew. Keep the score and the action row stable while the player reviews the numbers.',
    parts:[['Masthead','Sets the newspaper identity.'],['Headline','Names the winning crew.'],['Score','Pairs final totals with the featured player.'],['Actions','Offer a rematch or detailed numbers.']],
    variants:[['Front page','Lead with the winning story.'],['Box score','Break down the winning total.'],['Online','Carry the series record into rematch choices.']],
    sizes:[],size:'The editorial panel expands with its content. Keep the score large enough to scan before reading the story.',
    states:[...states,'loss','waiting','edge'],render:report,
    responsive:'Wrap the result and actions on phones. Give the athlete feature its own column beside the newspaper on desktop.',
    theme:'Use themed paper and foreground roles. Use an accent for the score and a dark action label on a bright primary fill.',
    role:'An article contains a score summary, a table with a caption when needed, and native links to the next view.',
    keys:[['Tab / Shift+Tab','Visit available actions.'],['Enter','Open the next match or switch between the score and story.']],
    focus:'Keep the selected report visible while a rematch is pending. A waiting action is unavailable until the room responds.',
    label:'Name the winning crew and show both totals. Identify the missing peer by name.',
    motion:'The full game guards the action row for the first 700 milliseconds. The static report opens ready for review.',
    touch:'Leave room for the action row to wrap. The score itself stays readable without tapping.',
    content:'Use Run it back for a rematch and The numbers for the box score. Phrase the outcome from the winner’s perspective.',
    contrast:[text,'--color-fg-accent|--color-bg-surface',ring],
    tips:[['Keep 21–18 above the individual totals.','Replace the final score when the table opens.'],['Say Waiting for Kai.','Offer a second rematch request while one is pending.']],
    tokens:['--court-sheet','--color-fg-accent','--font-display','--space-3'],
    api:[['.kit-report','Group one match result.'],['.press-mast','Place edition details above the winner.'],['.kit-report__score','Keep points and featured athlete together.']],
    sources:['pages/results/default','pages/results/numbers','pages/results/rematch','pages/results/edge'],
    drift:'The compact specimen preserves the editorial hierarchy and summarizes the roster. The full match report includes the portrait, itemized bill and six-player table.',
  },
]

export const script = `
document.addEventListener('click', event => {
  const button = event.target.closest('[data-drill-action]')
  if(!button)return
  const demo = button.closest('[data-drill]')
  const message = demo.querySelector('[role=status]')
  if(demo.dataset.drill==='coach'){
    const showing=message.textContent===message.dataset.more
    message.textContent=showing?message.dataset.short:message.dataset.more
    button.textContent=showing?'Hint':'Back'
    return
  }
  const meter=demo.querySelector('meter')
  const next=meter.value===35?90:meter.value===90?100:35
  meter.value=next
  message.textContent=next===35?'Early':next===90?'On the dot':'Late'
})
`

export const css = `
.kit-score,.kit-drill,.kit-report,.kit-call {max-width:100%;min-width:0;overflow-wrap:anywhere}
.kit-score {width:var(--court-board);container-type:inline-size}
.kit-score .play-board {color:var(--chalk);align-items:start;grid-template-columns:minmax(0,1fr) minmax(0,auto) minmax(0,1fr)}
.kit-score .play-board__team {padding:var(--space-2);background:var(--ink);flex-wrap:wrap;font-size:var(--font-size-md)}
.kit-score .play-board__team strong {font-size:var(--font-size-2xl)}
.kit-score .play-board__power {max-width:100%;overflow-wrap:anywhere}
.kit-score .play-board__time {min-width:0;padding:var(--space-1)}
.kit-score meter::-webkit-meter-bar {background:var(--court-rail);border:0}
.kit-score meter::-webkit-meter-optimum-value {background:var(--team)}
.kit-score p {margin-top:var(--space-3);text-align:center;font:var(--text-caption)}
.kit-drill,.kit-report {display:grid;gap:var(--space-3);background:var(--color-bg-surface);color:var(--color-fg-default);padding:var(--space-4);box-shadow:var(--shadow-2);width:var(--court-coach)}
.kit-drill.play-coach {margin:0;justify-self:auto}
.kit-drill .play-keys {margin:0}
.kit-drill :is(progress,meter) {width:100%;accent-color:var(--color-accent)}
.kit-release__face,.kit-report__score {display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap}
.kit-release .play-ring {position:static;transform:none;box-shadow:none;background:var(--ink);outline:var(--line) solid var(--color-border-strong)}
.kit-call {background:var(--ink);color:var(--chalk);padding:var(--space-5);width:var(--measure-narrow);text-align:center}
.kit-call .play-call {margin:0;max-width:100%;text-align:center;transform:rotate(-2deg)}
.kit-call .play-call b {display:block;color:var(--hot);font-size:var(--font-size-3xl)}
.kit-call .play-call--timing b {font-size:var(--font-size-lg);color:var(--chalk)}
.kit-call .play-call--sign b {padding:var(--space-1);border:var(--stroke) solid currentColor}
.kit-call .play-call--winner b {color:var(--chalk);text-shadow:var(--court-raised)}
.kit-call .play-call--electric b {color:var(--cold)}
.kit-call .play-call p {margin-inline:auto;font-size:var(--font-size-md)}
.kit-call [data-quiet] {transform:none}
.kit-call [data-quiet] :is(.display,.tag) {font:var(--text-label);text-shadow:none}
.kit-call__second {padding-top:var(--space-3);color:var(--cold)}
.kit-report {width:var(--measure-content);border-top:var(--space-1) solid var(--hot)}
.kit-report .press-mast {flex-wrap:wrap}
.kit-report .press-mast strong {font-size:var(--font-size-lg)}
.kit-report>.display {font-size:var(--font-size-4xl)}
.kit-report__score b {font-size:var(--font-size-4xl);color:var(--color-fg-accent)}
.kit-report__score span {font:var(--text-body-sm)}
.kit-report .table td {text-align:right}
.kit-report .cluster a {min-height:var(--target-comfortable);display:inline-flex;align-items:center}
`
