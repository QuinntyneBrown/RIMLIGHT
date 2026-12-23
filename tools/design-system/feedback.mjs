// Data display and feedback components for RIMLIGHT.
const body = '--color-fg-default|--color-bg-surface'
const muted = '--color-fg-muted|--color-bg-surface'
const ring = '--color-focus-ring|--color-bg-surface'
const selected = '--color-fg-default|--color-accent-subtle'
const brand = '--color-fg-on-accent|--color-accent'
const tones = ['info','success','warning','danger']
const tonePairs = tones.map(t=>`--color-${t}-fg|--color-${t}-bg`)
const foregrounds = tones.map(t=>`--color-${t}-fg|--color-bg-surface`)
const normal = ['default']
const interactive = [...normal,'hover','focus','active','disabled']
const pressed = state => ['hover','focus','active'].includes(state) ? ` data-state="${state}"` : ''
const control = state => state==='disabled' ? ' disabled' : pressed(state)
const route = (page,text,state='',cls='') =>
  `<a class="${cls}"${state==='disabled'?' role="link" aria-disabled="true"':` href="../../mocks/${page}.html"${pressed(state)}`}>${text}</a>`
const linkKeys = [['Tab / Shift+Tab','Move between available links.'],['Enter','Follow the focused link.']]
const buttonKeys = [['Tab / Shift+Tab','Move among available actions.'],['Enter / Space','Activate the focused button.']]
const portrait = (name,alt='')=>`<img src="../../../frontend/public/img/portraits/${name}.webp" alt="${alt}">`
const pictogram = (type) => {
  const paths = {
    person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
    ball:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2v20 M5 5q8 7 0 14 M19 5q-8 7 0 14',
    lock:'M4 10h16v11H4z M7 10V7a5 5 0 0 1 10 0v3 M12 15v2',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
    fail:'M12 2 2 21h20z M12 9v5 M12 17v.2',
    cloud:'M6 17a4 4 0 0 1 0-8 6 6 0 0 1 12 0 4 4 0 0 1 0 8 M3 3l18 18',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2'
  }
  return `<svg class="rl-symbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[type]}"/></svg>`
}
const players=[['Cannonball','cannonball',6,'5 of 6'],['Lanes','lanes',2,'2 of 3'],['Whistle','whistle',1,'1 of 3']]
const column = name=>`<th scope="col">${name}</th>`
const placeholder = shape=>`<span class="skeleton skeleton--${shape}" aria-hidden="true"></span>`
function scoreTable(variant,state,size,uid) {
  const sort=variant==='Sortable', sticky=variant==='Sticky header'
  const choose=variant==='Selectable', expand=variant==='Expandable rows'
  const actions=variant==='Row actions', cards=variant==='Cards'
  const loading=state==='loading', error=state==='error', empty=state==='empty'
  const busy=loading||empty||error
  const n=2+Number(choose||actions||expand||cards)
  const small=size==='sm'||variant==='Dense'
  const hooks=pressed(state)
  const pick=(label,checked,hook)=>`<input type="checkbox" aria-label="${label}"${checked?' checked':''}${hook}>`
  const sortAttr=sort?' aria-sort="descending"':''
  const heading=`<thead><tr>${choose?column(pick('Select all players',false,busy?' disabled':control(state))):''}
    ${column('Player')}<th scope="col" class="num"${sortAttr}>${sort?`<button type="button" data-rl-sort${busy?' disabled':control(state)}>Points</button>`:'Points'}</th>
    ${actions?column('Card'):expand?column('Details'):cards?column('Shots'):''}</tr></thead>`
  const rows=players.map(([name,id,pts,shots],i)=>{
    const current=i===0&&state==='selected'
    const action=i===0?state:''
    const mark=current?' data-rl-selected="true"':i===0?hooks:''
    const check=choose?`<td>${pick('Select '+name,current,control(action))}</td>`:''
    const more=actions?`<td>${route('pages/athlete/'+id,`View<span class="sr-only"> ${name}</span>`,action,'rl-text-link')}</td>`:
      expand?`<td><button type="button" class="rl-text-link" aria-expanded="${action==='expanded'}" aria-controls="${uid}-row-${i}"${control(action)}>Shots<span class="sr-only"> for ${name}</span></button></td>`:
      cards?`<td><span class="rl-caption" aria-hidden="true">Shots </span>${shots}</td>`:''
    return `<tr data-points="${pts}"${mark}>${check}<th scope="row">${name}${current&&!choose?'<span class="sr-only"> selected</span>':''}</th>
      <td class="num"><span class="rl-caption" aria-hidden="true">Points </span>${pts}</td>${more}</tr>`+
      (expand?`<tr id="${uid}-row-${i}"${action==='expanded'?'':' hidden'}><td colspan="3">${name} made ${shots} shots.</td></tr>`:'')
  })
  const message=loading?`<span class="sr-only">Loading box score</span>${placeholder('text').repeat(3)}`:
    error?`<span role="alert">Couldn’t load totals.</span> ${route('dialogs/box-score/mid-game','Retry','','rl-text-link')}`:
    'No players have taken the court.'
  return `<div class="rl-sheet${small?' rl-sheet--sm':''}${sticky?' rl-sheet--sticky':''}${cards?' rl-sheet--cards':''}">
    <div class="table-wrap" role="region" aria-labelledby="${uid}-score" tabindex="0"${!sort&&!actions&&!expand&&!choose?hooks:''}>
    <table class="table" aria-busy="${loading}"><caption id="${uid}-score">Lifeguards · Live totals</caption>${heading}
    <tbody>${busy?`<tr><td colspan="${n}">${message}</td></tr>`:rows.join('')}</tbody></table></div>
    ${choose&&!busy?`<div class="rl-bulk"><output>${state==='selected'?1:0} selected</output>
      <button type="button" class="btn btn--sm" data-rl-clear${state==='selected'?'':' disabled'}>Clear selection</button></div>`:''}
    </div>`
}
const data=[
{
  id:'table',title:'Table',lead:'Compare players across the same set of measurements.',
  overview:'The box score pairs each player with a row of numbers. Use a list when each result has a different description and there is no column to compare.',
  parts:[['Caption','Team and scoring period'],['Column headers','Stat names and sort direction'],['Player','A row header names the athlete'],['Value','End-aligned tabular digits'],['Actions','Selection, detail or card link']],
  variants:[['Default','Compare live totals.'],['Dense','Fit more scores into a pause panel.'],['Sortable','Order players by points using the heading.'],['Selectable','Select rows and clear the group in one step.'],['Row actions','Open the matching player card.'],['Sticky header','Keep the labels visible while scrolling.'],['Expandable rows','Reveal shooting accuracy on request.'],['Scroll','Keep the original column order in a scroll region.'],['Cards','Stack short records on phones.']],
  sizes:['sm','md'],size:'Small rows use compact padding for the pause panel. Medium rows leave room for the player name and actions.',
  states:[...interactive,'selected','expanded','loading','empty','error'],render:scoreTable,
  responsive:'On phones, scroll within the labelled region. The Cards variant stacks its three fields below 768 px. At tablet and desktop widths the same records use aligned columns.',
  theme:'The sunken header separates column labels from the surface below. A leading stroke marks a selected row in either theme.',
  role:'Use a native table with a caption and scoped row and column headers. The sorting button lives inside the header that owns aria-sort.',
  keys:[['Tab / Shift+Tab','Visit the scroll region and each available control.'],['Arrow keys','Scroll when the region has focus.'],['Space','Toggle the focused checkbox.'],['Enter','Sort, reveal shots or follow a player link.']],
  focus:'Keep focus on the sort button as records move. The shared focus ring also outlines the scroll region. Clear selection returns focus to the select-all checkbox.',
  label:'Include the player in each checkbox and action name. State which team and period the totals cover. Only selectable rows expose checkboxes.',
  motion:'Sort and expand immediately. Skeleton rows settle to a static fill with reduced motion.',
  touch:'Each checkbox has a 24 px target. Row actions stay visible for touch. Keep horizontal swipes inside the score table.',
  content:'Write full stat names where possible. Show makes and attempts together, and keep missing totals distinct from a score of zero.',
  contrast:[body,'--color-fg-muted|--color-bg-surface-sunken',selected,ring],
  tips:[['Caption the table “Lifeguards · Live totals”.','Leave the team and period out.'],['Keep a Retry link when the request fails.','Replace a failed score request with three zeros.']],
  tokens:['--color-bg-surface-sunken','--color-accent-subtle','--color-border-default','--space-3','--target-min'],
  api:[['.rl-sheet .table-wrap','Contains scroll and the focus ring.'],['.rl-sheet--cards','Presents short records as labelled rows on phones.'],['aria-sort','Exposes ascending or descending order.'],['data-rl-selected','Draws the selection stroke alongside checked rows.']],
  sources:['dialogs/box-score/mid-game','pages/results/numbers','pages/matchup/default'],
  drift:'Preserves scoped headers and the scroll region. Sorting, bulk selection, row links, expansion and phone cards extend the read-only box score.'
},
{
  id:'list',title:'List',lead:'Make players or updates easy to scan in a single column.',
  overview:'Use a list for short, independent items. The search view needs an athlete name and crew, while the roster can show names alone.',
  parts:[['Item','One player per row'],['Portrait','Optional visual cue'],['Label','The player’s nickname'],['Detail','Crew or court'],['Link','A single destination for an interactive row']],
  variants:[['Simple','Read a lineup.'],['Two-line','Add each player’s home court.'],['With avatar','Match faces to names.'],['Interactive','Open a player card.'],['Dividers','Separate rows in a busy panel.']],
  sizes:[],size:'Allow two lines of copy and at least 44 px for each linked row.',
  states:[...interactive,'selected'],
  render:(v,s)=>`<ul class="rl-list${v==='Dividers'?' rl-list--divided':''}">${players.slice(0,2).map(([name,id],i)=>{
    const current=!i&&s==='selected'
    const row=`${v==='With avatar'?`<span class="avatar">${portrait(id)}</span>`:''}<span><strong>${name}</strong>${['Simple','Dividers'].includes(v)?'':'<small>Lifeguards · Saltwater Pier</small>'}</span>`
    return `<li${current?' data-rl-selected="true"':''}${!i&&v!=='Interactive'?pressed(s):''}>${v==='Interactive'?
      route('pages/athlete/'+id,row,i?'':s,'rl-list__link').replace('<a ',current?'<a aria-current="true" ':'<a '):
      `<div>${row}${current?'<small>Picked</small>':''}</div>`}</li>`
  }).join('')}</ul>`,
  responsive:'Keep the single column on phones. Secondary lines wrap below the player. On larger screens cap the list width so the portrait stays close to the name.',
  theme:'The selected surface gets an accent stroke. Muted crew details sit on the row surface and remain readable at small sizes.',
  role:'Use an unordered list. Each navigable row contains one link. Mark the current result with aria-current.',keys:linkKeys,
  focus:'Only linked rows enter the tab order. The ring surrounds the whole row, including its portrait.',
  label:'A visible player name supplies the link name. Use an empty alt attribute on a portrait beside that name.',
  motion:'Highlight on contact without moving adjacent rows. No motion is needed to communicate selection.',
  touch:'The entire linked row takes the tap, including the supporting court line.',
  content:'Lead with the name people search for. Keep the crew and venue on the second line.',
  contrast:[body,muted,selected,ring],tips:[['Group Cannonball and Lanes under one roster.','Repeat the list title on every row.'],['Link the complete search result.','Give the portrait and name duplicate tab stops.']],
  tokens:['--color-bg-surface','--color-fg-muted','--color-accent','--target-comfortable'],
  api:[['.rl-list','Sets the row layout.'],['.rl-list--divided','Adds hairlines between siblings.'],['.rl-list__link','Extends the link across the row.']],
  sources:['pages/search/default','pages/search/selected','pages/inbox/default'],drift:'Groups the existing search links in a native list and marks decorative portraits with empty alternatives.'
},
{
  id:'description-list',title:'Description list',lead:'Pair each property with its value on a player card.',
  overview:'Use this for facts about a single athlete. Switch to a table to compare the same facts across several athletes.',
  parts:[['Term','Property name'],['Description','Value with unit'],['Group','One inseparable pair']],
  variants:[['Horizontal','Align short labels with their values.'],['Vertical','Give each value a line of its own.']],
  sizes:[],size:'One text scale pairs muted labels with heavier values.',states:normal,
  render:v=>`<dl class="rl-facts${v==='Vertical'?' rl-facts--vertical':''}"><div><dt>Player</dt><dd>No Ceiling</dd></div><div><dt>Position</dt><dd>Wing</dd></div><div><dt>Height</dt><dd>1.89 m</dd></div></dl>`,
  responsive:'Horizontal pairs wrap together in narrow cards. Vertical pairs retain their reading order on tablets and wider layouts.',
  theme:'A muted term and a bold default value keep the hierarchy visible in both themes.',
  role:'Use dl with one dt and dd inside each grouping div.',keys:[],focus:'The pairs stay in reading order and add no focus stops.',
  label:'Put units in the description. Group the list under the player’s name.',motion:'Facts appear together without transitions, including with reduced motion.',touch:'Plain pairs need no touch targets. Put actions after the list.',
  content:'Keep terms short. Write the height unit next to its number and use a consistent precision for all players.',
  contrast:[body,muted],tips:[['Height · 1.89 m','Height · 189'],['Position · Wing','Player type · Plays out wide on offense']],
  tokens:['--color-fg-muted','--color-bg-surface','--space-2','--font-weight-bold'],
  api:[['.rl-facts','Wraps each term and its description as a pair.'],['.rl-facts--vertical','Places the description below the term.']],
  sources:['pages/athlete/custom','pages/locker/numbers'],drift:'Reuses the Locker’s definition-list structure for player details with explicit height units.'
},
{
  id:'avatar',title:'Avatar',lead:'Identify a player by portrait, initials or a fallback icon.',
  overview:'A small avatar helps players recognize a teammate in search or the lobby. Keep the large, full-height cutout for the Locker.',
  parts:[['Frame','Circular crop with a subtle accent fill'],['Identity','Portrait, initials or person symbol'],['Presence','Optional status dot and word'],['Overflow','Number of additional people']],
  variants:[['Image','Identify a known player.'],['Initials','Show two letters when a custom portrait is missing.'],['Icon','Reserve space for a guest.'],['Group','Show two players and a remaining count.'],['With status','Pair a presence dot with its meaning.']],
  sizes:['sm','md','lg'],size:'Small avatars fit compact rows, medium suits search and large identifies the featured player.',
  states:normal,render:(v,s,z)=>{
    const frame=(inside,label='')=>`<span class="avatar avatar--${z}"${label?` role="img" aria-label="${label}"`:''}>${inside}</span>`
    if(v==='Group')return `<span class="avatar-group rl-avatars" role="img" aria-label="Cannonball, Lanes and four more players">${frame(portrait('cannonball'))}${frame(portrait('lanes'))}${frame('+4')}</span>`
    if(v==='With status')return `<span class="rl-presence">${frame(portrait('cannonball','Cannonball'))}<span class="badge badge--success">Ready</span></span>`
    if(v==='Icon')return frame(pictogram('person'),'Guest')
    if(v==='Initials')return frame('NC','No Ceiling')
    return frame(portrait('cannonball','Cannonball'))
  },
  responsive:'Limit grouped faces to the available row width on phones. Show the overflow count at every width. Allow the presence label to wrap independently.',
  theme:'The accent tint holds fallback letters in either theme. Rings around grouped portraits take the surface color.',
  role:'A standalone portrait uses img with alt. A named role of img covers a fallback or a grouped preview.',keys:[],
  focus:'Avatars stay outside the tab order. A surrounding player link receives the focus ring.',
  label:'Name the person once. Inside a named row use empty image alt text. Spell out a group count in its accessible name.',
  motion:'Keep portrait crops stationary. The status dot stays steady even during a ready check.',touch:'For selectable players, place the avatar and text inside the same large control.',
  content:'Use the nickname from the roster. Pick two recognizable initials for a missing custom portrait.',
  contrast:['--color-fg-accent|--color-accent-subtle',tonePairs[1]],tips:[['NC with the accessible name No Ceiling','A broken portrait icon'],['Ready beside the presence dot','A dot with no status word']],
  tokens:['--color-accent-subtle','--color-fg-accent','--radius-full','--space-10'],
  api:[['.avatar','Clips an image or centers fallback text.'],['.avatar--sm / .avatar--lg','Adjusts frame and type together.'],['.avatar-group','Overlaps portraits in source order.']],
  sources:['pages/search/edge','pages/locker/fallback','pages/lobby/ready'],drift:'Uses the compact search fallback. Grouped portraits and the combined presence label extend the individual mock treatments.'
},
{
  id:'badge',title:'Badge',lead:'Expose a room state or count at a glance.',
  overview:'Place a short badge beside the object it describes. Choose a chip when pressing the label changes a filter.',
  parts:[['Dot','A redundant status cue'],['Word','The visible state'],['Fill','Neutral, semantic or solid surface']],
  variants:[['Neutral','Mark an unassigned seat.'],['Info','Identify the host.'],['Success','Confirm readiness.'],['Warning','Flag a filling room.'],['Danger','Report lost access.'],['Solid','Identify the live match.'],['Count','Show unread updates.']],
  sizes:[],size:'One compact overline size keeps labels consistent beside player names.',states:normal,
  render:v=>v==='Count'?'<span class="badge badge--count" role="img" aria-label="2 unread updates">2</span>':
    `<span class="badge rl-badge badge--${v.toLowerCase()}">${({Neutral:'Open',Info:'Host',Success:'Ready',Warning:'Last seat',Danger:'Disconnected',Solid:'Live'})[v]}</span>`,
  responsive:'Wrap the badge onto a fresh line in narrow rows. Keep the count together and let longer words break only when they would exceed the panel.',
  theme:'Use each semantic foreground with its matching tint. The solid badge uses the primary action pair, and unread counts use the danger pair.',
  role:'Use an inline span for a status beside its subject. Give a standalone count an accessible image name with its unit.',keys:[],
  focus:'The badge travels with its parent and never receives separate focus.',
  label:'Always name the condition in text. Announce important changes once through a nearby status region.',
  motion:'Use a stable dot. A pulsing badge would distract from play.',touch:'The containing row handles selection. A badge has no separate tap behavior.',
  content:'Prefer one or two words. Count unread updates with numerals and include “unread” in the accessible name.',
  contrast:[...tonePairs,brand,'--color-fg-on-danger|--color-danger-solid','--color-fg-muted|--color-bg-subtle'],
  tips:[['Last seat','Almost there'],['2 unread updates as the count label','A bare 2 with no subject']],
  tokens:['--color-bg-subtle','--color-success-fg','--color-success-bg','--radius-full'],
  api:[['.badge','Adds the label and dot.'],['.badge--success','Pairs the ready tint with its foreground.'],['.badge--count','Centers tabular digits and hides the dot.']],
  sources:['pages/lobby/ready','pages/online/default','pages/inbox/unread'],drift:'Keeps the room status pills. Danger, solid and count badges extend the mock set to cover unavailable seats and unread updates.'
},
{
  id:'chip',title:'Chip',lead:'Toggle a roster filter or remove a compact selection.',
  overview:'A filter chip changes a query in place. A removable chip represents an existing choice. Use a plain tag for a fixed label.',
  parts:[['Label','Player, position or crew'],['Check','Whether a filter applies'],['Remove','An individually named button']],
  variants:[['Filter','Toggle the Guards filter.'],['Removable','Remove a saved player from a selection.'],['Static','Label a roster group.']],
  sizes:['sm','md'],size:'Small fits dense filter rows. Medium offers a comfortable target on phones.',states:[...interactive,'selected'],
  render:(v,s,z)=>{
    const cls=`chip rl-chip rl-chip--${z}`
    if(v==='Filter')return `<button type="button" class="${cls}" aria-pressed="${s==='selected'}"${control(s)}>Guards</button>`
    if(v==='Static')return `<span class="${cls} rl-chip--static">Lifeguards</span>`
    return `<span class="rl-removable"><span class="${cls}">Lanes<button type="button" class="remove" aria-label="Remove Lanes"${control(s)}>×</button></span><button type="button" class="btn btn--sm" data-rl-add hidden>Restore Lanes</button></span>`
  },
  responsive:'Wrap whole chips in reading order below 768 px. Keep a label and its remove button together even in a wide desktop filter row.',
  theme:'The checked filter gains both an accent tint and a checkmark. The removable chip keeps the neutral surface.',
  role:'Use a toggle button with aria-pressed for a filter, a separate button inside a removable span, and plain text for a fixed tag.',
  keys:buttonKeys,focus:'Toggle in place. Removing Lanes moves focus to Restore Lanes. Restoring returns it to the remove button.',
  label:'Keep the toggle label stable across both states. Give each remove button a verb and the selected player’s name.',
  motion:'A short fill transition respects reduced motion. Removing a chip immediately reveals its recovery action.',
  touch:'The remove button has at least a 24 px hit area. Choose medium filters for the 44 px primary target.',
  content:'Name one choice at a time. Keep player spelling consistent with search results.',
  contrast:[body,'--color-fg-accent|--color-accent-subtle',ring],
  tips:[['Keep “Guards” while pressed.','Change the name to “Remove guards”.'],['Remove Lanes','Close']],
  tokens:['--control-height-sm','--control-height-md','--color-accent-subtle','--target-min'],
  api:[['.rl-chip','Extends the compact control with a visible selected mark.'],['aria-pressed','Carries filter state.'],['.rl-removable','Groups the chip with its restore button.']],
  sources:['pages/draft/guards','pages/search/selected'],drift:'The mock position links navigate between examples. These core chips add local toggle and removal behavior and enlarge the close target.'
},
{
  id:'stat',title:'Stat',lead:'Put one career total and its recent change in context.',
  overview:'Use a stat for a single headline number. A series of different player totals belongs in the box score.',
  parts:[['Label','Metric and reporting period'],['Number','Tabular value'],['Comparison','Signed change and time window'],['Trend','Optional summary line']],
  variants:[['With delta','Compare assists with the previous game.'],['With sparkline','Summarize the last five games.']],
  sizes:[],size:'A headline value sits between a short label and smaller comparison text.',states:['default','loading'],
  render:(v,s)=>`<div class="stat rl-stat" aria-busy="${s==='loading'}"><span class="stat__label">Assists · Last game</span>
    ${s==='loading'?placeholder('title')+placeholder('text'):'<strong class="stat__value">8</strong><span class="stat__delta stat__delta--up"><span aria-hidden="true">↑</span> +2 vs. previous game</span>'+
    (v==='With sparkline'?'<svg viewBox="0 0 100 24" role="img" aria-label="Last five games, 3, 5, 4, 6 and 8 assists"><polyline points="2,20 26,13 50,16 74,9 98,2" fill="none" stroke="currentColor" stroke-width="2"/></svg>':'')}</div>`,
  responsive:'Stack totals on phones. Place related stats side by side on tablets and desktop, preserving the same value baseline.',
  theme:'The signed change uses success text on the surface. The sparkline borrows the readable accent foreground for both themes.',
  role:'Pair the value and label in reading order. Expose the trend as a named image when it contains additional data.',keys:[],
  focus:'Metrics and trend lines stay out of the tab order.',label:'Include units, period and the comparison baseline. Provide the values behind the sparkline.',
  motion:'Display the final total immediately. Loading placeholders stop shimmering with reduced motion.',touch:'All values are available without scrubbing the trend line.',
  content:'Use a plus or minus sign and the direction arrow. Reserve zero for measured results.',
  contrast:[body,muted,foregrounds[1],'--color-fg-accent|--color-bg-surface'],
  tips:[['+2 vs. previous game','Improved'],['8 assists · Last game','8 with no period']],
  tokens:['--text-h2','--text-label','--color-success-fg','--color-fg-accent'],
  api:[['.stat__value','Keeps digit widths stable.'],['.stat__delta--up','Applies a positive trend color.'],['aria-busy','Holds the place of a pending number.']],
  sources:['pages/locker/numbers','pages/results/numbers'],drift:'The career totals supply the hierarchy. The change and five-game trend illustrate additional comparisons with sample data.'
},
{
  id:'timeline',title:'Timeline',lead:'Read invitations and saved milestones in time order.',
  overview:'A timeline makes recency useful when several updates arrive together. Use a toast for immediate confirmation while the player keeps playing.',
  parts:[['Marker','One event on the rail'],['Time','Local timestamp'],['Event','Person and action']],
  variants:[['Activity feed','Read the most recent room update first.']],sizes:[],size:'Keep one rhythm between complete events so wrapped messages stay together.',states:normal,
  render:()=>`<ol class="rl-feed" aria-label="Recent activity, newest first">${[['07:30','Kai invited you to Saltwater Pier.'],['07:26','June wants a rematch.'],['07:15','No Ceiling joined your Locker.']].map(([t,label])=>`<li><time datetime="${t}">${t.slice(1)} am</time>${label}</li>`).join('')}</ol>`,
  responsive:'Timestamps sit above the action at phone width. The same rail stays beside wrapped entries on desktop.',
  theme:'Use a strong accent for markers and a quiet divider for the rail. Timestamps use the muted foreground.',
  role:'Use a named ordered list with one time element per event.',keys:[],focus:'Reading history introduces no extra focus stops. Keep the current reading position when newer items arrive.',
  label:'The list name states newest first. Include the day for older events and a machine-readable datetime.',
  motion:'Insert new entries without auto-scrolling or sliding the rail.',touch:'Allow vertical scrolling without requiring a gesture to reveal the time.',
  content:'Lead with the person and what changed. Use the same time convention throughout one feed.',
  contrast:[body,muted,'--color-accent|--color-bg-surface'],
  tips:[['Kai invited you to Saltwater Pier.','An event occurred.'],['7:30 am on each same-day update','A sequence with no timestamps']],
  tokens:['--color-accent','--color-fg-muted','--color-border-default','--space-4'],
  api:[['.rl-feed','Aligns markers and timestamps.'],['time[datetime]','Preserves the exact time behind the local display.']],
  sources:['pages/inbox/default','pages/inbox/unread'],drift:'Adds time elements and an ordered rail to the mock inbox chronology. Each example event is read-only.'
}
]

const notices={
  Info:['info','Update','Kai invited you','Saltwater Pier · Room CD34'],
  Success:['success','Done','Player saved','No Ceiling is in your Locker.'],
  Warning:['warning','Heads up','Controller disconnected','Use the keyboard to finish the game.'],
  Danger:['danger','Action needed','Couldn’t save settings','This browser has no storage left.'],
  Undo:['success','Done','Music muted','The crowd and commentary are still on.','pages/settings/default','Undo'],
  View:['info','Update','New invitation','Kai opened a seat in CD34.','pages/invitation/default','View invitation'],
  Retry:['danger','Action needed','Room unavailable','Check your connection to rejoin CD34.','pages/online/default','Retry']
}
const dismiss=(title,state)=>`<button type="button" class="close" data-rl-dismiss aria-label="Dismiss ${title}"${control(state)}>×</button>`
const restore='<button type="button" data-rl-restore class="btn btn--sm" hidden>Show again</button>'
function toast(variant,state) {
  const batch=variant==='Stacked'?['View','Success']: [variant]
  return `<div class="rl-stack" aria-label="Updates" role="group">${batch.map((key,i)=>{
    const [tone,tag,title,detail,href,text]=notices[key]
    const local=i?'':state
    return `<div class="rl-notice"><div class="toast toast--${tone}"${local==='leaving'?' data-state="leaving"':''}>
      <div class="toast__body"><div role="${tone==='danger'?'alert':'status'}"><span class="eyebrow">${tag}</span>
        <strong class="toast__title">${title}</strong><span class="toast__text">${detail}</span></div>
        ${href?route(href,text,local,'toast__action'):''}</div>${dismiss(title,href?'':local)}</div>${restore}</div>`
  }).join('')}</div>`
}
function alert(variant,state){
  const actionable=variant==='With actions', close=variant==='Dismissible'
  const [tone,,title,detail]=notices[variant==='Page banner'?'Warning':actionable?'Retry':close?'Success':variant]
  return `<div class="rl-notice"><div class="alert alert--${tone}${variant==='Page banner'?' banner':''}">
    <span aria-hidden="true">${({danger:'!',warning:'⚠',info:'ⓘ',success:'✓'})[tone]}</span>
    <div class="alert__body"><div${variant==='Page banner'?'':` role="${tone==='danger'?'alert':'status'}"`}>
      <strong class="alert__title">${title}</strong> ${detail}</div>
      ${actionable?`<div class="alert__actions">${route('pages/online/default','Retry',state,'rl-text-link')}${route('pages/sides/default','Play locally','','rl-text-link')}</div>`:''}</div>
    ${close?dismiss(title,state):''}</div>${close?restore:''}</div>`
}
const toneVariants=[['Info','Share an invitation.'],['Success','Confirm that a player was saved.'],['Warning','Offer a fallback for a lost controller.'],['Danger','Explain why a save failed.']]
const feedback=[
{
  id:'toast',title:'Toast',lead:'Acknowledge a short event without interrupting play.',
  overview:'Show the latest result near the court edge. Keep a failure that blocks the current task in an inline alert near the task.',
  parts:[['Accent rail','Severity color'],['Kicker','Urgency in words'],['Message','What changed and where'],['Action','One relevant next step'],['Dismiss','Remove only this update']],
  variants:[...toneVariants,['Undo','Reverse a sound change.'],['View','Inspect an invitation.'],['Retry','Try to reach the room again.'],['Stacked','Keep independent updates together.']],
  sizes:[],size:'One column up to 24 rem. Keep the rail and dismiss button visible when a message wraps.',
  states:[...interactive,'leaving'],render:toast,
  responsive:'Place the stack along the bottom with phone gutters. From 640 px, anchor it to the bottom right. Lift match alerts above controls. Examples stay in flow so they cannot cover the page.',
  theme:'Each severity supplies the rail and kicker ink. Raised surfaces and shadow separate the stack from busy court art.',
  role:'Give each message its own polite status. Use alert only for urgent errors. Keep the action and dismiss button outside the spoken text.',
  keys:[...linkKeys,['Space','Dismiss or restore the focused notice.']],
  focus:'Delivery leaves focus in play. Dismissing a sample moves focus to Show again. In the game, return focus to its trigger or the next available update.',
  label:'Name dismiss buttons after their update. Include the changed setting or room code in the message.',
  motion:'Samples persist for inspection. Show again starts an eight-second timer for plain notices. Hover and focus pause it. Actions and errors persist. The leaving example holds the last frame before removal. Reduced motion skips the exit.',
  touch:'A visible dismiss button replaces any need to swipe. Keep its target at least 32 px and all actions clear of the gamepad area.',
  content:'Lead with the outcome and offer one relevant action. Move long explanations to the linked destination.',
  contrast:['--color-fg-default|--color-bg-surface-raised',...tones.map(t=>`--color-${t}-fg|--color-bg-surface-raised`)],
  tips:[['Player saved · No Ceiling is in your Locker.','Operation finished.'],['Keep a failed save visible.','Dismiss a failure before the player can act.']],
  tokens:['--color-bg-surface-raised','--shadow-3','--space-4','--duration-base','--measure-content'],
  api:[['.rl-stack','Keeps updates in reading order.'],['.toast--danger','Switches the rail and urgency label.'],['data-rl-dismiss','Removes the adjacent notice.'],['data-state="leaving"','Previews the exit position.']],
  sources:['notifications/save-notice/success','notifications/device-notice/warning','notifications/lobby-notice/stacked','notifications/match-connection/with-action'],
  drift:'Separates error announcements from polite updates. The replay control demonstrates timing while keeping initial examples available to inspect.'
},
{
  id:'alert',title:'Alert',lead:'Keep a persistent explanation beside the affected task.',
  overview:'Show an alert beside a failed save or a lobby restriction. Use a page banner when the condition affects the whole session.',
  parts:[['Symbol','Second cue for severity'],['Title','Condition or outcome'],['Body','Consequence and next step'],['Actions','Optional recovery or dismissal']],
  variants:[...toneVariants,['Page banner','Keep a controller warning above play.'],['With actions','Offer reconnection and local play.'],['Dismissible','Clear an optional confirmation.']],
  sizes:[],size:'Use the same padding and type for all four tones. Persistent banners fill their containing panel.',states:interactive,render:alert,
  responsive:'Place actions on the next line in a narrow panel. Let the banner fill the available row at tablet and desktop widths.',
  theme:'Use each tone’s foreground on its dedicated background. Keep symbols and action labels in the same readable color.',
  role:'New urgent messages use alert. Confirmations use status. A persistent banner already present at page load uses plain text.',
  keys:[...linkKeys,['Space','Dismiss or restore an optional confirmation.']],
  focus:'A newly inserted message leaves focus in the form. A dismissed confirmation returns focus to the nearby recovery control.',
  label:'The heading names the condition. Recovery links explain the destination without depending on the symbol.',
  motion:'Keep alerts in place until the condition changes. Neither insertion nor dismissal needs movement.',
  touch:'Give actions separate tap areas. Place the dismiss button on the far edge of the message.',
  content:'Name what went wrong, explain what still works and offer a direct recovery step.',
  contrast:tonePairs,tips:[['Controller disconnected. Use the keyboard to finish the game.','Input error.'],['Offer Retry and Play locally for a lost room.','Send a guest to unrelated account settings.']],
  tokens:['--color-danger-bg','--color-danger-fg','--color-success-bg','--radius-md','--space-4'],
  api:[['.alert','Keeps symbol, message and actions together.'],['.alert--warning','Applies the warning colors.'],['.banner','Expands the session-wide version.']],
  sources:['pages/online/offline','pages/lobby/reconnecting','pages/sides/disconnected','pages/creator/success'],
  drift:'Uses the same semantic alert surface for device and room failures. The examples add optional dismissal and a persistent session banner.'
},
{
  id:'inline-message',title:'Inline message',lead:'Explain a field constraint or confirm a correction in place.',
  overview:'Show nickname guidance under its field. Use a form summary when several inputs need attention.',
  parts:[['Label','Field name and requirement'],['Input','Current value'],['Description','One hint, error or confirmation']],
  variants:[['Hint','Explain how the nickname will be used.'],['Field error','Describe the missing value.'],['Success','Confirm a usable nickname.']],
  sizes:[],size:'Body-small copy sits one spacing step below the full-size input.',states:interactive,
  render:(v,s,z,id)=>{
    const bad=v==='Field error',valid=v==='Success'
    return `<div class="field rl-message"><label class="field__label" for="${id}-nick">Nickname · Required</label>
      <input type="text" class="input" id="${id}-nick" required maxlength="14" autocomplete="nickname" aria-describedby="${id}-help" value="${valid?'No Ceiling':''}"${bad?' aria-invalid="true"':''}${control(s)}>
      <span id="${id}-help" aria-live="polite" class="${bad?'field__error':valid?'inline-status inline-status--success':'field__help'}">${bad?'Enter a nickname of 1 to 14 characters.':valid?'✓ Nickname fits.':'Use up to 14 characters for the name on court.'}</span></div>`
  },
  responsive:'Keep the message below the field on phones and aligned with its column on desktop. Long guidance wraps within the field width.',
  theme:'Hints use muted text, errors use danger text and successful checks use success text. Symbols reinforce the change.',
  role:'The input’s aria-describedby points to a polite message. Set aria-invalid only while the nickname needs correction.',
  keys:[['Tab / Shift+Tab','Leave the field and check its value.'],['Typing','Update the message after the first check.']],
  focus:'Keep focus in the input during correction. Only the field receives the focus ring.',
  label:'Always show the requirement in the label. The helper supplies the length limit and a corrective verb.',
  motion:'Replace text in place. A successful correction never shakes or moves the input.',touch:'Tapping the visible label focuses its input. Keep the helper outside the tap target.',
  content:'State limits in characters. If a name is missing, tell the player what to enter.',
  contrast:[muted,foregrounds[1],foregrounds[3],ring],tips:[['Enter a nickname of 1 to 14 characters.','Wrong value.'],['Keep the required label visible.','Move the requirement into a placeholder.']],
  tokens:['--text-body-sm','--color-fg-muted','--color-danger-fg','--color-success-fg'],
  api:[['.rl-message','Validates on blur and rechecks on edit.'],['.field__error','Places the symbol beside the repair instruction.'],['aria-describedby','Connects the helper to the field.']],
  sources:['dialogs/player-entry/invalid','dialogs/player-entry/default','dialogs/online-name/invalid'],drift:'Merges the existing guidance and field-level error into a single live description to avoid repeating the same limit.'
},
{
  id:'progress-bar',title:'Progress bar',lead:'Show how much of a task is complete.',
  overview:'Give exact progress when the total is known, such as ten Afterhours blocks. Use the indeterminate bar only while the total is unavailable.',
  parts:[['Label','Task or goal'],['Track','Whole task'],['Fill','Completed portion'],['Value','Readable amount or status']],
  variants:[['Determinate','Show an exact court load.'],['Indeterminate','Wait for room discovery.'],['Label and value','Show blocks lit out of ten.'],['Success','Confirm court readiness.'],['Danger','Mark the last completed step of an interrupted load.']],
  sizes:[],size:'Use one low track with a separate line for the task and value.',states:normal,
  render:(v,s,z,id)=>{
    const [name,value,max,text]=({
      Determinate:['Loading court',58,100,'58%'],Indeterminate:['Finding rooms',null,100,'Searching…'],
      'Label and value':['Blocks lit',3,10,'3 of 10'],Success:['Court ready',100,100,'Complete'],Danger:['Load stopped',58,100,'Stopped at 58%']
    })[v]
    return `<div class="rl-meter rl-meter--${v.toLowerCase().split(' ')[0]}"><label for="${id}-load">${name}</label><span>${text}</span>
      <progress id="${id}-load" max="${max}"${value===null?' aria-busy="true"':` value="${value}" aria-valuetext="${text}"`}></progress></div>`
  },
  responsive:'Let the value wrap under a long task on phones. The track spans both labels at all widths.',
  theme:'A bordered track separates the fill from the panel. Success and danger change both the fill and the adjacent wording.',
  role:'Native progress exposes a zero minimum, a maximum and its current value. Omit value when progress cannot yet be measured.',keys:[],
  focus:'Progress reports work without capturing focus. Place any retry or cancel control next to the bar.',
  label:'Name the task with a label. Use aria-valuetext for the meaningful unit and leave an unknown total unspecified.',
  motion:'Indeterminate work moves a short accent band along the track. Reduced motion holds that band still and keeps the search label.',
  touch:'The bar is read-only. No scrubbing or gestures are required.',content:'Use whole percentages for loads and completed objects for a known count. Name the failed task in words.',
  contrast:[body,'--color-accent|--color-bg-surface','--color-danger-solid|--color-bg-surface','--color-success-solid|--color-bg-surface'],
  tips:[['3 of 10 blocks lit','30 without a unit'],['Finding rooms…','A guessed 90% for an unknown wait']],
  tokens:['--color-accent','--color-success-solid','--color-danger-solid','--space-3'],
  api:[['.rl-meter','Keeps task and value aligned.'],['progress[value]','Shows the completed share.'],['.rl-meter--danger','Retains the last value on failure.']],
  sources:['pages/city/lit','pages/match/loading','pages/title/startup'],drift:'Keeps native progress and pairs it with visible amounts. Adds completed and interrupted outcomes to the loading examples.'
},
{
  id:'spinner',title:'Spinner',lead:'Identify a short wait whose length is unknown.',
  overview:'Use one spinner while checking a room code. Prefer a skeleton for an incoming roster with a known shape.',
  parts:[['Ring','Static track and moving tip'],['Status','A short loading phrase for everyone or just assistive technology']],
  variants:[['Ring','Supply a hidden loading phrase when context is visible.'],['Inline with text','Name the task alongside the ring.']],
  sizes:['sm','md','lg'],size:'Small suits a compact action, medium sits beside text and large centers in an otherwise empty panel.',states:['loading'],
  render:(v,s,z)=>`<span class="rl-spin" role="status"><span class="spinner spinner--${z}" aria-hidden="true"></span><span${v==='Ring'?' class="sr-only"':''}>Checking room CD34…</span></span>`,
  responsive:'Keep the ring at its chosen size. Let the sentence wrap in a narrow column and center the pair in a larger area.',
  theme:'The moving segment uses the accent against a quiet track. The loading phrase keeps the normal foreground.',
  role:'Use a status region with a hidden decorative ring and a phrase naming the operation.',keys:[],
  focus:'Keep focus on the initiating control. Disable repeat requests while the check is pending.',label:'Announce the task once. Omit duplicate status regions around the same wait.',
  motion:'The tip rotates at the spin duration. Reduced motion freezes the ring and keeps the message.',touch:'The spinner accepts no taps. Leave room beside it for cancellation when needed.',
  content:'Use a concrete present participle followed by the object. Include the room code only where it helps identify the request.',
  contrast:[body,'--color-accent|--color-bg-surface'],tips:[['Checking room CD34…','Busy…'],['Use one spinner for the code check.','Add one spinner to every disabled field.']],
  tokens:['--duration-spin','--color-accent','--color-border-default','--space-5'],
  api:[['.spinner','Draws a decorative rotating ring.'],['.rl-spin','Pairs the ring with the spoken status.']],
  sources:['dialogs/online-code/busy','pages/online/calling'],drift:'The mocks put waiting text on busy controls. These core examples expose the spinner separately for short waits outside a button.'
},
{
  id:'skeleton',title:'Skeleton',lead:'Reserve space for the roster or card while its data loads.',
  overview:'Match the shape and count of the incoming content. A brief operation with no predictable layout needs only a spinner.',
  parts:[['Busy region','Signals pending content'],['Shape','Approximates text or media'],['Composition','Places shapes in the incoming layout']],
  variants:[['Text','Reserve a line of body copy.'],['Title','Hold a player heading.'],['Circle','Hold a portrait.'],['Rectangle','Reserve a court image.'],['Card','Combine court art with its title and copy.'],['Row','Pair a player portrait with a name.']],
  sizes:[],size:'Set each shape from the height of its final content. Card and row layouts reuse the same pieces.',states:['loading'],
  render:v=>{
    const photo=placeholder('circle'),rect=placeholder('rect'),text=placeholder('text'),title=placeholder('title')
    const shapes={Text:text,Title:title,Circle:photo,Rectangle:rect,Card:rect+title+text,Row:photo+`<span>${title}${text}</span>`}
    return `<div class="rl-bones${v==='Row'?' rl-bones--row':''}" role="group" aria-label="Loading ${v==='Card'||v==='Rectangle'?'court':'player'} details" aria-busy="true">${shapes[v]}</div>`
  },
  responsive:'Scale bars and image placeholders to the column. Keep portrait circles square when phone layouts become desktop grids.',
  theme:'The low-contrast gradient is decorative. Any written loading message uses the standard foreground on its surface.',
  role:'The containing group owns aria-busy. Hide each decorative shape from the accessibility tree.',keys:[],
  focus:'Placeholder boxes are passive. Preserve the current tab position when real controls arrive.',
  label:'Describe the pending region once. Clear aria-busy after replacing every placeholder with its content.',
  motion:'A gentle shared shimmer stops for reduced motion. Retain the reserved height until the real image appears.',touch:'Keep unfinished rows out of the tap order.',
  content:'Use placeholder shapes only during loading. Replace them with an empty message after a successful empty response.',
  contrast:[body],tips:[['Reserve the court photo before it loads.','Let the image push a focused action down.'],['Mark the roster busy once.','Announce every placeholder as a separate player.']],
  tokens:['--color-bg-subtle','--color-bg-subtle-hover','--radius-sm','--duration-shimmer'],
  api:[['.rl-bones','Arranges reusable hidden placeholder shapes.'],['.rl-bones--row','Aligns the portrait with a text column.']],
  sources:['pages/locker/loading','pages/courts/loading','pages/results/loading'],drift:'Combines existing title, line and rectangle placeholders into reusable rows and cards. The circular fallback matches compact avatars.'
},
{
  id:'empty-state',title:'Empty state',lead:'Explain why an area has no content and offer the next useful action.',
  overview:'Distinguish a first visit from a filter with no hits, a private room or an unavailable list. Keep the surrounding screen usable.',
  parts:[['Illustration','A cue for the cause'],['Title','What is missing'],['Explanation','One sentence with context'],['Action','The most direct way forward']],
  variants:[['First run','Start a career record.'],['No results','Reset an unsuccessful search.'],['Permission','Find a room the guest can join.'],['Error','Recover a failed list request.']],
  sizes:['compact','full'],size:'Compact fits a panel. Full reserves the central content area and allows a wider illustration.',states:interactive,
  render:(v,s,z)=>{
    const [icon,title,text,url,label]={
      'First run':['ball','Your first game','Finish a game to start your career record.','pages/sides/default','Start Pick-up'],
      'No results':['search','No players found','Clear the search to see all 30 players.','pages/search/empty','Clear search'],
      Permission:['lock','Room is private','Ask the host for an invitation or find a public room.','pages/online/default','Find a public room'],
      Error:['fail','Roster unavailable','Your saved players are safe while we reconnect.','pages/locker/default','Retry']
    }[v]
    return `<div class="empty rl-vacant${z==='compact'?' empty--compact':''}${v==='Error'?' empty--error':''}"><span class="empty__icon">${pictogram(icon)}</span>
      <strong class="empty__title">${title}</strong><span class="empty__text">${text}</span>
      <div class="empty__actions">${route(url,label,s,'btn btn--primary')}</div></div>`
  },
  responsive:'Wrap the action below the explanation on phones. Center the text and limit its measure in wide panels.',
  theme:'Accent tints carry the illustration. The unavailable view uses a danger cue while keeping the recovery action in the standard accent.',
  role:'Use a titled content block with a link to the next view. Announce the result count separately when a filter updates in place.',
  keys:linkKeys,focus:'After filtering, keep focus in search. The action is next in tab order and shows the standard ring.',
  label:'The title states the condition. The icon is decorative and the action names its destination.',
  motion:'Replace the loading region once the response arrives. No animated reveal is needed.',touch:'Keep the recovery link at least 44 px tall with room to wrap.',
  content:'Use one cause, one sentence and one action. Give new players an achievable first step.',
  contrast:[body,muted,brand,ring],
  tips:[['No players found · Clear search','Nothing happened'],['Find a public room','Try the same private invitation again']],
  tokens:['--space-6','--color-fg-muted','--color-accent-subtle','--target-comfortable'],
  api:[['.empty--compact','Reduces panel padding.'],['.empty--error','Changes the illustration for failed loading.']],
  sources:['pages/welcome/empty','pages/search/no-results','pages/invitation/forbidden','pages/locker/error'],drift:'Unifies the short mock messages with a decorative symbol and a single labelled recovery action.'
},
{
  id:'error-page',title:'Error page',lead:'Keep a route back into the game when a whole destination fails.',
  overview:'Use a full error view when the requested room or page cannot open. A single bad field belongs beside its control.',
  parts:[['Game identity','RIMLIGHT shell marker'],['Status','Code or condition'],['Headline','Explanation in the player’s language'],['Detail','Impact and optional support reference'],['Recovery','One reachable destination']],
  variants:[['404','Replace a stale address.'],['403','Return to guest controls.'],['500','Offer another service check.'],['Offline','Continue with local play.'],['Maintenance','Give an expected return time.']],
  sizes:[],size:'A single reading column fits inside the game shell. Use the same heading scale for every failure.',states:interactive,
  render:(v,s)=>{
    const [icon,title,text,url,label]={
      404:['search','No court here','This address may be out of date. Choose a court from the menu.','pages/menu/default','Open menu'],
      403:['lock','Host only','Ask Kai to change the rules for this room.','pages/lobby/guest','Return to lobby'],
      500:['fail','Can’t load the room','The room service did not answer. Reference RL-502.','pages/service/default','Check again'],
      Offline:['cloud','Playing offline','Your saved players and Afterhours run are still here.','pages/sides/default','Play on this screen'],
      Maintenance:['clock','The lights are down','Online rooms reopen at 8 am. Open Gym is available now.','pages/gym/default','Practice in Open Gym']
    }[v]
    return `<div class="rl-service"><span class="eyebrow">RIMLIGHT · ${v}</span>${pictogram(icon)}<strong class="display">${title}</strong><span>${text}</span>${route(url,label,s,'btn btn--primary')}</div>`
  },
  responsive:'Stack message and action on phones. At larger widths keep the reading column narrow inside the usual shell.',
  theme:'The accent rule marks the page boundary. Use normal surface text for the explanation and reserve the strongest fill for the action.',
  role:'In the application, use the document title and main heading to name the error. The embedded specimen uses a text heading to preserve the documentation outline.',
  keys:linkKeys,focus:'On a route change, focus the new page heading. Tab reaches the recovery action with a visible focus ring.',
  label:'Use a plain-language title alongside the status code. Keep the support reference selectable.',
  motion:'Wait for a deliberate recovery action. Avoid automatic redirects, flashing counters and repeated retries.',touch:'Offer one 44 px recovery action that remains in view when copy wraps.',
  content:'Tell the player what is still available. Give a relevant reference for a service error. Keep internal diagnostics out of the message.',
  contrast:[body,brand,ring],tips:[['Can’t load the room · Reference RL-502','A raw exception trace'],['Play on this screen while offline.','Require a network request to leave the offline page.']],
  tokens:['--measure-content','--color-bg-surface','--color-accent','--space-4'],
  api:[['.rl-service','Constrains the message to a single column.'],['.rl-symbol','Shows a decorative condition icon.'],['.btn--primary','Marks the available recovery route.']],
  sources:['pages/service/not-found','pages/service/forbidden','pages/service/error','pages/service/offline','pages/service/maintenance'],
  drift:'Preserves the five service outcomes and their local routes. The compact sample represents the surrounding shell with a wordmark.'
}
]
export const components=[
  ...data.map(item=>({group:'Data display',...item})),
  ...feedback.map(item=>({group:'Feedback',...item}))
]

export const css=`
/* Data display */
.rl-sheet,.rl-list,.rl-facts,.rl-stat,.rl-feed,.rl-stack,.rl-notice,.rl-message,.rl-meter,.rl-bones,.rl-vacant,.rl-service {
  box-sizing:border-box; min-inline-size:0; inline-size:100%; max-inline-size:var(--measure-content);
  white-space:normal; overflow-wrap:anywhere; text-align:start; font:var(--text-body); color:var(--color-fg-default);
}
.rl-symbol {inline-size:var(--space-8); block-size:var(--space-8)}
.rl-sheet {font:var(--text-body-sm); --rl-cell-pad:var(--space-3) var(--space-4)}
.rl-sheet--sm {--rl-cell-pad:var(--space-2)}
.rl-sheet .table-wrap {max-width:100%;scroll-padding-top:var(--space-16)}
.rl-sheet--sticky .table-wrap {max-height:var(--measure-tile)}
.rl-sheet .table {border-collapse:separate; border-spacing:0; margin:0; text-align:start}
.rl-sheet caption {padding:var(--space-2);font:var(--text-label);caption-side:top}
.rl-sheet .table :is(th,td) {padding:var(--rl-cell-pad);white-space:nowrap;position:static}
.rl-sheet .table tbody th {background:transparent;color:inherit;font-weight:var(--font-weight-bold)}
.rl-sheet--sticky .table thead th {position:sticky;top:0;z-index:var(--z-raised)}
.rl-sheet .table th[aria-sort] button,.rl-text-link {display:inline-flex;align-items:center;min-height:var(--target-min);font:inherit;background:none;border:0;color:inherit;cursor:pointer;text-decoration:underline}
.rl-sheet .table th[aria-sort] button:is(:focus-visible,[data-state=focus]) {outline:var(--focus-ring-width) solid var(--color-focus-ring);outline-offset:var(--focus-ring-offset)}
.rl-sheet input {width:var(--target-min);height:var(--target-min);margin:0;accent-color:var(--color-accent);vertical-align:middle}
.rl-sheet .table tr[data-rl-selected],.rl-list li[data-rl-selected] {background:var(--color-accent-subtle);box-shadow:inset var(--space-1) 0 var(--color-accent)}
.rl-sheet :is(button,a):is(:disabled,[aria-disabled=true]),.rl-list [aria-disabled=true],.rl-chip:is(:disabled,:has(:disabled)),.rl-notice :is(:disabled,[aria-disabled=true]) {opacity:.6;cursor:not-allowed}
.rl-sheet button:is(:hover,[data-state=hover]),.rl-text-link:is(:hover,[data-state=hover]),.rl-notice a:is(:hover,[data-state=hover]) {text-decoration:underline double}
.rl-sheet tr[data-state=active],.rl-sheet button:is(:active,[data-state=active]),.rl-list :is(.rl-list__link:active,[data-state=active]),.rl-notice :is(button,a):is(:active,[data-state=active]),.rl-chip:is(:active,[data-state=active]),.rl-message .input:is(:active,[data-state=active]) {box-shadow:inset 0 0 0 var(--stroke) currentColor}
.rl-bulk,.rl-facts>div,.rl-presence,.rl-spin {display:flex;align-items:center;flex-wrap:wrap;gap:var(--space-2)}
.rl-bulk,.rl-facts>div {justify-content:space-between;padding-block:var(--space-2)}
.rl-caption {display:none}
@media (max-width:47.999rem) {
 .rl-sheet--cards .table thead {position:absolute;clip-path:inset(50%);inline-size:var(--line);block-size:var(--line);overflow:hidden}
 .rl-sheet--cards .table tbody,.rl-sheet--cards .table tbody tr,.rl-sheet--cards .table :is(th,td) {display:block;text-align:start;white-space:normal}
 .rl-sheet--cards .rl-caption {display:inline}
}
.rl-list,.rl-facts,.rl-feed,.rl-stat,.rl-service,.rl-vacant {background:var(--color-bg-surface);border-radius:var(--radius-md);padding:var(--space-3);margin:0}
.rl-list,.rl-feed {list-style:none}
.rl-list li,.rl-feed li {margin:0;padding:0}
.rl-list li>div,.rl-list__link {display:flex;gap:var(--space-2);align-items:center;padding:var(--space-2);min-height:var(--target-comfortable);color:inherit;flex-wrap:wrap}
.rl-list__link {text-decoration:underline}
.rl-list small {display:block;font:var(--text-body-sm);color:var(--color-fg-muted)}
.rl-list--divided li+li {border-block-start:var(--line) solid var(--color-border-default)}
.rl-list :is([href]:hover,[data-state=hover]) {background:var(--color-bg-subtle)}
.rl-facts dt,.rl-feed time {font:var(--text-label);color:var(--color-fg-muted)}
.rl-facts dd {margin:0;font-weight:var(--font-weight-bold);font-variant-numeric:tabular-nums}
.rl-facts--vertical>div {display:grid;gap:var(--space-1)}
.avatar .rl-symbol {width:65%;height:65%}
.rl-avatars {flex-wrap:wrap;padding:var(--space-1)}
.rl-badge.badge {white-space:normal;overflow-wrap:anywhere}
.rl-badge.badge--solid {background:var(--color-accent)}
.rl-chip {min-height:var(--target-comfortable)}
.rl-chip--sm {min-height:var(--control-height-sm)}
.rl-chip[aria-pressed=true]::before {content:"✓"}
.rl-chip--static,.rl-chip--static:hover {cursor:default;background:var(--color-bg-surface)}
.rl-chip.chip .remove {width:var(--target-min);height:var(--target-min);font-size:var(--font-size-xl)}
.rl-chip .remove[data-state=hover] {background:var(--color-bg-subtle-hover)}
.rl-chip .remove:is(:active,[data-state=active]) {outline:var(--stroke) solid currentColor}
.rl-stat {max-inline-size:var(--measure-card);display:flex;flex-direction:column;gap:var(--space-2);border-block-start:var(--space-1) solid var(--color-accent)}
.rl-stat svg {inline-size:100%;color:var(--color-fg-accent)}
.rl-feed li {position:relative;padding-inline-start:var(--space-5);padding-block-end:var(--space-4);border-inline-start:var(--line) solid var(--color-border-default)}
.rl-feed li:last-child {padding-block-end:0;border-color:transparent}
.rl-feed li::before {content:"";position:absolute;inset-inline-start:calc(-1 * var(--space-1));inset-block-start:var(--space-1);width:var(--space-2);height:var(--space-2);border-radius:var(--radius-full);background:var(--color-accent)}
.rl-feed time {display:block;font-variant-numeric:tabular-nums}

/* Feedback */
.rl-stack,.rl-message,.rl-service {display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3)}
.rl-notice .toast [role] {display:grid;gap:var(--space-1)}
.rl-notice :is(.alert__body,.toast__body,.alert__body>div) {min-inline-size:0}
.rl-notice .alert__title {display:block;font-weight:var(--font-weight-bold)}
.rl-notice .alert__actions {flex-wrap:wrap}
.rl-notice .alert .close {inline-size:var(--control-height-sm);block-size:var(--control-height-sm)}
.rl-notice .toast[data-state=leaving] {animation:none;transform:translateY(var(--space-1));border-style:dashed}
.rl-notice :is(.toast__action,.rl-text-link) {color:inherit;min-height:var(--target-min)}
.rl-notice .toast__action {text-decoration:underline}
.rl-notice .close[data-state=hover] {outline:var(--line) solid currentColor}
.rl-message,.rl-meter,.rl-bones {background:var(--color-bg-surface);padding:var(--space-3);border-radius:var(--radius-md)}
.rl-message {gap:var(--space-2)}
.rl-message input {min-inline-size:0;max-inline-size:100%}
.rl-meter {--rl-fill:var(--color-accent);display:flex;flex-wrap:wrap;gap:var(--space-2);justify-content:space-between;font:var(--text-label)}
.rl-meter--success {--rl-fill:var(--color-success-solid)}
.rl-meter--danger {--rl-fill:var(--color-danger-solid)}
.rl-meter progress {display:block;width:100%;min-width:0;height:var(--space-3);accent-color:var(--rl-fill);border:var(--line) solid var(--color-border-strong);border-radius:var(--radius-sm);overflow:hidden}
.rl-meter progress[value] {appearance:none;background:var(--color-bg-surface)}
.rl-meter progress::-webkit-progress-bar {background:var(--color-bg-surface)}
.rl-meter progress::-webkit-progress-value {background:var(--rl-fill)}
.rl-meter progress::-moz-progress-bar {background:var(--rl-fill)}
.rl-meter progress:indeterminate {
  appearance:none;background:linear-gradient(90deg,var(--color-bg-surface) 35%,var(--rl-fill) 35% 65%,var(--color-bg-surface) 65%);
  background-size:170% 100%;background-position:50% 0;animation:rl-searching var(--duration-progress) var(--ease-standard) alternate infinite
}
@keyframes rl-searching {from{background-position:0 0}to{background-position:100% 0}}
.rl-meter progress:indeterminate::-webkit-progress-bar {background:transparent}
.rl-meter progress:indeterminate::-moz-progress-bar {background:transparent}
.rl-spin .spinner--sm {width:var(--space-4);height:var(--space-4)}
.rl-bones {display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3)}
.rl-bones--row {grid-template-columns:auto minmax(0,1fr);align-items:center}
.rl-bones .skeleton--circle {width:var(--space-12);height:var(--space-12)}
.rl-bones .skeleton--rect {width:100%;aspect-ratio:16/9}
.rl-vacant {text-align:center;padding:var(--space-6)}
.rl-vacant.empty--compact {padding:var(--space-3)}
.rl-vacant.empty--compact .empty__icon {width:var(--space-12);height:var(--space-12)}
.rl-service {border-top:var(--space-1) solid var(--color-accent);justify-items:start;padding:var(--space-4)}
.rl-service .display {font-size:var(--font-size-3xl)}
.rl-service .btn,.rl-vacant .btn {max-width:100%;white-space:normal;min-height:var(--target-comfortable)}
.rl-vacant .empty__actions {max-width:100%}
@media (prefers-reduced-motion:reduce) {
  .rl-spin .spinner,.rl-bones .skeleton,.rl-stat .skeleton,.rl-sheet .skeleton {animation:none}
  .rl-meter progress:indeterminate {animation:none}
  .rl-notice .toast[data-state=leaving] {transform:none}
}
`

export const script=`
for(const sheet of document.querySelectorAll('.rl-sheet')){
  const body=sheet.querySelector('tbody')
  const master=sheet.querySelector('thead input')
  // A specimen may itself sit inside a matrix tbody. Count its own data rows only.
  const options=[...body.querySelectorAll('input')]
  const clear=sheet.querySelector('[data-rl-clear]')
  if(master&&clear&&options.length){
    function refresh(){
      const n=options.filter(input=>input.checked).length
      for(const input of options){
        const row=input.closest('tr')
        if(input.checked)row.setAttribute('data-rl-selected','true')
        else row.removeAttribute('data-rl-selected')
      }
      master.indeterminate=n>0&&n<options.length
      master.checked=n===options.length
      sheet.querySelector('output').textContent=n+' selected'
      clear.disabled=!n
    }
    sheet.addEventListener('change',event=>{
      if(event.target===master)for(const input of options)input.checked=master.checked
      refresh()
    })
    clear.addEventListener('click',()=>{
      for(const input of options)input.checked=false
      refresh()
      master.focus()
    })
    refresh()
  }
  sheet.querySelector('[data-rl-sort]')?.addEventListener('click',event=>{
    const th=event.currentTarget.closest('th')
    const asc=th.getAttribute('aria-sort')==='descending'
    th.setAttribute('aria-sort',asc?'ascending':'descending')
    const rows=[...body.rows].sort((a,b)=>(a.dataset.points-b.dataset.points)*(asc?1:-1))
    body.append(...rows)
  })
  for(const toggle of sheet.querySelectorAll('button[aria-controls]')){
    toggle.addEventListener('click',()=>{
      const detail=document.getElementById(toggle.getAttribute('aria-controls'))
      detail.hidden=!detail.hidden
      toggle.setAttribute('aria-expanded',String(!detail.hidden))
    })
  }
}
for(const chip of document.querySelectorAll('.rl-chip[aria-pressed]')){
  chip.addEventListener('click',()=>chip.setAttribute('aria-pressed',String(chip.getAttribute('aria-pressed')!=='true')))
}
for(const group of document.querySelectorAll('.rl-removable')){
  const chip=group.querySelector('.rl-chip')
  const remove=chip.querySelector('.remove')
  const add=group.querySelector('[data-rl-add]')
  remove.addEventListener('click',()=>{chip.hidden=true;add.hidden=false;add.focus()})
  add.addEventListener('click',()=>{chip.hidden=false;add.hidden=true;remove.focus()})
}
for(const field of document.querySelectorAll('.rl-message')){
  const input=field.querySelector('input')
  const help=field.querySelector('[aria-live]')
  let checked=Boolean(input.value||input.hasAttribute('aria-invalid'))
  function check(){
    checked=true
    const valid=Boolean(input.value.trim())&&input.value.length<=input.maxLength
    input.setAttribute('aria-invalid',String(!valid))
    help.className=valid?'inline-status inline-status--success':'field__error'
    help.textContent=valid?'✓ Nickname fits.':'Enter a nickname of 1 to 14 characters.'
  }
  input.addEventListener('blur',check)
  input.addEventListener('input',()=>{if(checked)check()})
}
for(const wrapper of document.querySelectorAll('.rl-notice')){
  const button=wrapper.querySelector('[data-rl-dismiss]')
  if(!button)continue
  const notice=wrapper.firstElementChild
  const again=wrapper.querySelector('[data-rl-restore]')
  const timed=notice.classList.contains('toast')&&!notice.querySelector('a,[role=alert]')
  let timer,started,remaining=0
  function pause(){
    if(!timer)return
    clearTimeout(timer)
    timer=undefined
    remaining=Math.max(1,remaining-performance.now()+started)
  }
  function hide(manual){
    pause()
    remaining=0
    notice.hidden=true
    again.hidden=false
    if(manual)again.focus()
  }
  function resume(){
    if(!remaining||timer||document.hidden||notice.matches(':hover,:focus-within'))return
    started=performance.now()
    timer=setTimeout(()=>hide(false),remaining)
  }
  button.addEventListener('click',()=>hide(true))
  again.addEventListener('click',()=>{
    again.hidden=true
    notice.hidden=false
    notice.removeAttribute('data-state')
    if(timed)remaining=8000
    button.focus()
    resume()
  })
  if(timed){
    notice.addEventListener('pointerenter',pause)
    notice.addEventListener('pointerleave',resume)
    notice.addEventListener('focusin',pause)
    notice.addEventListener('focusout',()=>queueMicrotask(resume))
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
  }
}
`
