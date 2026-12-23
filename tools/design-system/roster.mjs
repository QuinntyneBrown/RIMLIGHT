// Reuse the same crew and court records that supply the game and local mocks.
import {crews, perks, roster} from '../../frontend/src/catalog/roster.js'
import {courts} from '../../frontend/src/catalog/courts.js'
import {esc} from './common.mjs'

const interactive=['default','hover','focus','active','disabled']
const keys=[['Tab / Shift+Tab','Move among available links in display order.'],['Enter','Open the corresponding view.']]
const body='--color-fg-default|--color-bg-surface'
const muted='--color-fg-muted|--color-bg-surface'
const lettering='--chalk|--ink'
const pick='--hot|--ink'
const focus='--color-focus-ring|--color-bg-surface'
const stats={shoot:'Shooting',deep:'Long shots',handle:'Dribbling',dish:'Passing',dunk:'Dunking',speed:'Speed',lock:'Defense',swat:'Blocking',glass:'Rebounds',power:'Strength'}
const guest={id:'custom',nick:'NO CEILING',name:'Bix Okonjo',pos:'WING',crew:'third-rail',body:{height:1.89},perk:'heavy_load',stats:{shoot:58,deep:53,handle:78,dish:62,dunk:82,speed:88,lock:62,swat:42,glass:54,power:61}}
const crew = player=>crews.find(c=>c.id===player.crew).name
const link = path=>`../../mocks/pages/${path}.html`
const art = (folder,id)=>`<img class="${folder==='courts'?'local-court':'local-avatar'}" src="../../../frontend/public/img/${folder}/${id}.webp" alt="">`
const playerArt = a=>a===guest?'<span aria-hidden="true" class="local-avatar local-avatar--fallback">NC</span>':art('portraits',a.id)
const force=s=>['hover','focus','active'].includes(s)?` data-state="${s}"`:''
const navigate=(path,state)=>state==='disabled'?'role="link" aria-disabled="true"':`href="${link(path)}"${force(state)}`
const loading=label=>`<div class="rl-roster rl-roster--loading" role="group" aria-label="${label}" aria-busy="true"><span class="skeleton skeleton--rect" aria-hidden="true"></span><span class="skeleton skeleton--title" aria-hidden="true"></span></div>`
function meter(key,value,owner='') {
  const name=stats[key]
  const line=value==null?'<span class="rl-absent">Unavailable</span>':
    `<meter min="0" max="100" value="${value}" aria-label="${esc(owner+name)}">${value} of 100</meter><span aria-hidden="true">${value}</span>`
  return `<div><dt>${name}</dt><dd>${line}</dd></div>`
}
function playerCard(variant,state,size,uid) {
  if(state==='loading')return loading('Loading athlete')
  const player=variant==='Custom player'?guest:roster[0]
  const profile=variant==='Locker profile'
  const skill=perks[player.perk]
  return `<article class="local-card rl-roster rl-profile" aria-labelledby="${uid}-player">
    <div class="local-card__photo">${playerArt(player)}<strong class="display" id="${uid}-player">${esc(player.nick)}</strong></div>
    <div class="local-card__text"><span class="eyebrow">${esc(crew(player))} · ${player.pos} · ${player.body.height.toFixed(2)} m</span>
      <strong>${esc(player.name)}</strong>${profile?`<q>${esc(player.quote)}</q>`:''}
      <dl class="local-ratings rl-ratings">${Object.keys(stats).slice(0,profile?10:4).map(k=>meter(k,player.stats[k],player.nick+' ')).join('')}</dl>
      <div class="local-perk"><strong>${esc(skill.name)}</strong>${esc(skill.text)}</div>
      <a class="btn btn--ghost" ${navigate('athlete/'+player.id,state)}>View ${player===guest?'No Ceiling':'Cannonball'}</a></div></article>`
}
function draft(variant,state,size,uid) {
  if(state==='loading')return loading('Getting starters')
  const squad=variant==='Afterhours squad'
  const list=variant==='Custom slot'?[guest,roster[0]]:squad?[roster[0],roster[3],roster[6],guest]:roster.slice(0,3)
  const tile=(player,i)=>{
    const unavailable=i===0&&state==='disabled'
    const chosen=i===0&&state==='selected'
    return `<label class="local-tile"${i===0?force(state):''}><input type="${squad?'checkbox':'radio'}" name="${uid}-pick" value="${player.id}"${unavailable?' disabled':''}${chosen?' checked':''}>
      ${playerArt(player)}<span>${esc(player.nick)}${unavailable?' · Taken':''}</span></label>`
  }
  const caption=squad?'Afterhours · Choose up to three':variant==='Custom slot'?'Choose a starter':'Lifeguards · Choose one'
  return `<fieldset class="rl-roster rl-draft" data-limit="${squad?3:1}"><legend>${caption}</legend>
    <div>${list.map(tile).join('')}</div><output>${state==='selected'?1:0} of ${squad?3:1} picked</output></fieldset>`
}
function courtPicker(variant,state) {
  if(state==='loading')return loading('Opening the court directory')
  const random=variant==='Anywhere'
  const selected=state==='selected'
  const options=random?[null,courts[1]]:variant==='District'?courts.slice(0,3):[courts[3],courts[4]]
  return `<nav class="local-strips rl-roster rl-sites" aria-label="Pick a court">${options.map((c,i)=>{
    const name=c?esc(c.name):'Anywhere'
    const path=c?c.id==='underline'?'default':c.id:'random'
    return `<a class="local-strip${c?'':' local-strip--wild'}" ${navigate('courts/'+path,!i?state:'')}${selected&&!i?' aria-current="page"':''}>
      ${c?art('courts',c.id):''}<span>${name}<small>${c?esc(c.rule.name):'Draw at tip-off'}</small></span></a>`
  }).join('')}</nav>`
}
function cityMap(variant,state) {
  if(state==='loading')return loading('Getting city progress')
  const total=variant==='Complete'?10:variant==='Last block'?9:0
  const current=state==='current'
  const initial=total?9:0
  const pins=courts.map((court,i)=>{
    const won=i<total,locked=i>=3&&total===0
    const target=locked?'locked':i===0?(won?'lit':'default'):i===9&&total===10?'complete':court.id
    const status=won?'● Lit':locked?'× Locked':'○ Open'
    return `<a class="local-pin" ${navigate('city/'+target,i===initial?state:'')}${i===initial&&current?' aria-current="page"':''}>
      ${art('courts',court.id)}<span>${esc(court.name)}<small>${status}</small></span></a>`
  })
  return `<div class="rl-roster rl-city"><strong>${total} of 10 blocks lit</strong>
    <progress class="local-progress" aria-label="Blocks lit" value="${total}" max="10"></progress>
    <nav class="local-map rl-sites" aria-label="Afterhours blocks">${pins.join('')}</nav></div>`
}
function ratings(variant,state) {
  if(state==='loading')return loading('Loading ratings')
  const values=state==='missing'?{}:roster[0].stats
  const rows=variant==='Full set'?Object.keys(stats):variant==='Pair'?['dunk','swat']:['shoot']
  return `<div class="rl-roster rl-scout"><strong>Cannonball · out of 100</strong>
    <dl class="local-ratings rl-ratings">${rows.map(key=>meter(key,values[key])).join('')}</dl></div>`
}

export const components=[
{
  id:'player-card',title:'Player card',lead:'Give a draft pick a face, a playing style and a reason to choose them.',
  overview:'Pair the nickname with a portrait and the ratings needed for the next decision. A draft tile handles selection while this card explains the athlete.',
  parts:[['Portrait','Player art or initials'],['Identity','Nickname, crew, position and height'],['Ratings','Named abilities on a 100-point scale'],['Knack','The player’s special advantage'],['Link','Open the full profile']],
  variants:[['Draft preview','Show four key ratings beside the selection grid.'],['Locker profile','Include a player quote and all ten ratings.'],['Custom player','Use the saved nickname and initials when art is unavailable.']],
  sizes:[],size:'A single flexible panel keeps the portrait and copy together. The fuller profile grows vertically.',
  states:[...interactive,'loading'],render:playerCard,
  responsive:'Stack the profile below draft tiles on phones. At tablet width, place it beside the roster. Keep the art centered and cap the copy width on desktop.',
  theme:'Use chalk lettering on an opaque ink plate across the portrait. The body and rating labels follow the surrounding surface theme.',
  role:'An article labelled by its visible nickname contains a description list and one link to the profile.',
  keys,focus:'Only the profile link receives focus. Allow the shared ring to extend into the body padding.',
  label:'Give the card the visible nickname. Keep the decorative image or initials silent so the name is announced once.',
  motion:'Swap portraits without zooming. The loading block stops shimmering under reduced motion.',
  touch:'Keep the profile link at least 44 px tall. Leave the rating bars available to read without gestures.',
  content:'Use roster spelling, height in meters to two decimals and the full knack description. Keep a quotation separate from mechanical effects.',
  contrast:[lettering,body,muted,focus],
  tips:[['Show NC and spell out No Ceiling underneath.','Leave a broken photo in the saved slot.'],['Pair the knack name with its effect.','Expect a nickname to explain an ability.']],
  tokens:['--ink','--chalk','--color-bg-surface','--color-fg-muted','--space-4','--shadow-1'],
  api:[['.local-card.rl-profile','Holds the portrait and scouting copy.'],['.local-card__photo','Centers the silhouette and name.'],['.local-perk','Keeps an ability and its effect together.']],
  sources:['pages/athlete/cannonball','pages/athlete/custom','pages/draft/default'],drift:'Preserves real roster data and the custom fallback. The compact preview reduces the ten ratings to four and the nickname receives an opaque backing.'
},
{
  id:'draft-tile',title:'Draft tile',lead:'Choose one athlete for a turn or several starters for Afterhours.',
  overview:'Use a radio group for one Pick-up choice. The squad variant uses checkboxes and includes one candidate per crew so a player can fill up to three spots.',
  parts:[['Legend','Crew and selection limit'],['Tile','Portrait and nickname form one target'],['Input','Native selection control'],['Count','Updated number of choices']],
  variants:[['Pick-up','Select a Lifeguards player for the current turn.'],['Afterhours squad','Combine three crews or include a custom player.'],['Custom slot','Compare a saved player with a built-in pick.']],
  sizes:[],size:'Each tile reserves a constant portrait height and lets the nickname take a second line.',
  states:[...interactive,'selected','loading'],render:draft,
  responsive:'Wrap complete tiles to the next row when the nickname would become cramped. Desktop shows the whole crew side by side. Keep the chosen count below the grid.',
  theme:'A checkmark or radio dot accompanies the orange border. The control rests on a themed surface so it stays distinct against the art.',
  role:'A fieldset and legend label native radios or checkboxes. An output reports the number picked. After three picks the remaining unchecked option is disabled.',
  keys:[['Tab / Shift+Tab','Enter or leave the radio group, or visit each available checkbox.'],['Arrow keys','Move the radio choice to another player.'],['Space','Choose the focused radio or toggle a starter.']],
  focus:'Draw the ring around the entire tile. Leave focus on the third choice so it can be unchecked to reopen the other slots.',
  label:'The label includes the nickname. A taken player stays visible and the disabled input cannot be selected. The group announces its own limit.',
  motion:'Update the edge and count immediately. Reduced motion holds the placeholder still.',
  touch:'The label, including the artwork, activates its native input. Reserve a 24 px control even in the tightest grid.',
  content:'Use the nickname from the card and describe an already drafted player as Taken. Put the roster rule in the legend.',
  contrast:[lettering,pick,body,focus],
  tips:[['Use radios for a single Pick-up turn.','Allow four choices when only one pick is due.'],['Keep an occupied portrait visible with Taken.','Hide a drafted player without explanation.']],
  tokens:['--local-face','--ink','--chalk','--hot','--target-min','--color-focus-ring'],
  api:[['.rl-draft','Scopes the group count.'],['.local-tile','Makes portrait and nickname clickable.'],['data-limit','Sets the maximum number of active choices.']],
  sources:['pages/draft/default','pages/draft/selected','pages/squad/ready','pages/locker/fallback'],
  drift:'Uses the same labelled portrait inputs as the draft. The shorter squad example includes one built-in candidate per crew and keeps the three-player cap.'
},
{
  id:'court-picker',title:'Court picker',lead:'Compare venues and house rules before tip-off.',
  overview:'Offer venue links for a Pick-up game. The city map handles the separate question of which blocks the squad has unlocked.',
  parts:[['Photo','Recognizable venue artwork'],['Name','Court name on an ink strip'],['Rule','The matching house rule'],['Current marker','Underline and orange border']],
  variants:[['Venue pair','Compare two neighboring venues.'],['District','Show the opening three courts in one group.'],['Anywhere','Delay the venue draw until tip-off.']],
  sizes:[],size:'A shallow landscape tile keeps enough room for the name and one short rule.',
  states:[...interactive,'selected','loading'],render:courtPicker,
  responsive:'In narrow panels the grid collapses to a single venue. At tablet and desktop sizes add columns as space permits, keeping the entire court name visible.',
  theme:'Court photos remain unchanged between themes. An opaque ink strip separates chalk text from highlights, even on a sunlit court.',
  role:'A labelled nav groups links to court previews. The displayed preview has aria-current set to page.',
  keys,focus:'Focus moves in venue order and outlines the complete tile. Activation opens the selected preview.',
  label:'Keep the full venue and rule names in the link. The picture repeats that identity and takes empty alt text.',
  motion:'Selection changes the border and underline. Retain a fixed crop under reduced motion.',
  touch:'Tap anywhere in the picture or label. The rule is visible without a hover or long press.',
  content:'Use the exact house rule title from the court directory. Explain when Anywhere resolves without promising a specific location.',
  contrast:[lettering,pick,focus],
  tips:[['Saltwater Pier · Sea Breeze','Court 04'],['Anywhere · Draw at tip-off','Show a specific court before the draw.']],
  tokens:['--ink','--chalk','--hot','--space-2','--radius-sm'],
  api:[['.local-strips.rl-sites','Fits venue links to the available width.'],['.local-strip--wild','Replaces the photo with the random treatment.'],['aria-current','Marks the active preview.']],
  sources:['pages/courts/pier','pages/courts/random','pages/courts/hover'],
  drift:'The mock directory shows the rule in a separate panel. Each compact example repeats the rule title directly under its venue to support comparison.'
},
{
  id:'city-map',title:'City map',lead:'Show which Afterhours courts are lit, open or still locked.',
  overview:'Pair ten ordered blocks with the number already won. The first three courts start open. The final court opens after nine wins.',
  parts:[['Total','Lit blocks out of ten'],['Track','Campaign progress'],['Block','Link to one court'],['Status','Lit, open or locked'],['Marker','The current court']],
  variants:[['Opening district','Three playable courts and seven locked blocks.'],['Last block','Nine wins unlock The Crown.'],['Complete','Every light is on.']],
  sizes:[],size:'Each map uses ten tiles. Keep the progress count above the first row even when the grid grows taller.',
  states:[...interactive,'current','loading'],render:cityMap,
  responsive:'The map uses all available columns that fit a legible block name. Keep reading order stable when a phone grid expands beside a tablet or desktop detail panel.',
  theme:'Each status includes a word and symbol on an ink surface. Progress uses the theme accent. The current court gains an underline in both themes.',
  role:'Use a nav landmark for the blocks and native progress for the lit count. Locked links open a requirement preview, while unavailable destinations have no href.',
  keys,focus:'The progress indicator stays out of the tab order. A focus ring distinguishes the active link from the underlined current block.',
  label:'Include court name and status in each link. Label the progress element Blocks lit and keep a written count above it.',
  motion:'Switch the status immediately on a win. Avoid a repeated flash around newly unlocked blocks. Reduced motion stops loading shimmer.',
  touch:'Make the whole block actionable. Include the locked requirement in its destination so a touch player can find out how to unlock it.',
  content:'Reserve Lit for a completed court, Open for an available challenge and Locked for a visible requirement. Keep the count and individual labels in sync.',
  contrast:[lettering,pick,body,focus,'--color-accent|--color-bg-surface'],
  tips:[['9 of 10 blocks lit · The Crown open','Mark the tenth block lit before a win.'],['Use a lock symbol and the word Locked.','Fade an entire district until names disappear.']],
  tokens:['--ink','--chalk','--hot','--space-2','--color-accent'],
  api:[['.rl-city','Pairs the live total with its ten court links.'],['.local-map','Maintains district order.'],['.local-pin','Contains one block and its status.']],
  sources:['pages/city/default','pages/city/locked','pages/city/crown','pages/city/complete'],
  drift:'Keeps all ten courts and the original unlock milestones. Links open fixed mock states, so a selection does not write campaign progress.'
},
{
  id:'rating-meter',title:'Rating meter',lead:'Read an athlete’s ability on a shared scale from zero to 100.',
  overview:'Use a meter for a bounded attribute like shooting strength. A progress bar tracks a task and a slider lets someone edit a rating.',
  parts:[['Skill','Name of the ability'],['Scale','The same bounds for every player'],['Value','An exact number beside the fill']],
  variants:[['Single','Read Cannonball’s shooting rating.'],['Pair','Compare dunking and blocking.'],['Full set','Read all ten attributes on the player card.']],
  sizes:[],size:'Labels and digits keep their text sizes as the meter expands to fill the remaining line.',
  states:['default','loading','missing'],render:ratings,
  responsive:'One attribute can fill a phone row. When enough space is available the full set forms two columns with consistent label and value baselines.',
  theme:'The browser draws a native meter with an accent fill. Always include the number beside it so the reading survives forced colors.',
  role:'The native meter exposes the minimum, maximum and current value. A description list associates each ability with its reading.',
  keys:[],focus:'Meters are read-only and add no tab stops. Put editing controls in the player creator.',
  label:'Name each meter after its ability and put the common maximum in the group label. A missing value is plain text.',
  motion:'Ratings do not animate between players. Only the pending content shimmers and it stops under reduced motion.',
  touch:'Values remain visible without a tap. A player should never need to drag along the meter to read the number.',
  content:'Use integer scores and a consistent label order. Show Unavailable for a missing score and reserve zero for an actual measurement.',
  contrast:[body,muted,'--color-accent|--color-bg-surface'],
  tips:[['Shooting · 55 out of 100','Shooting · a little over half'],['Write Unavailable when the rating is missing.','Treat missing data as the weakest possible score.']],
  tokens:['--color-accent','--color-fg-muted','--color-bg-surface','--space-2'],
  api:[['.rl-ratings','Places abilities in a responsive description list.'],['meter[value]','Expresses the current reading from 0 to 100.'],['.rl-absent','Explains missing data in place.']],
  sources:['pages/athlete/cannonball','pages/draft/default','pages/squad/default'],
  drift:'Keeps the original ten attributes and exact roster values. Adds an explicit missing state and preserves a numeric reading beside every measured fill.'
}
].map(component=>({group:'Roster and courts',...component}))

export const css=`
/* Roster and court specimens reuse the game’s local cards and image strips. */
.rl-roster {
  box-sizing:border-box; width:100%; max-width:var(--measure-panel); min-inline-size:0;
  white-space:normal; overflow-wrap:anywhere; text-align:start; font:var(--text-body); color:var(--color-fg-default);
}
.rl-roster--loading,.rl-roster .local-card__text,.rl-city,.rl-scout {
  display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-3)
}
.rl-roster--loading .skeleton--rect {aspect-ratio:16/9}
.rl-profile {max-width:var(--measure-content)}
.rl-profile .local-card__photo :is(.local-avatar,.local-avatar.local-avatar--fallback) {height:var(--measure-board);color:var(--chalk);background:var(--ink)}
.rl-profile .local-card__photo .display {
  background:var(--ink);padding:var(--space-1) var(--space-2);font-size:var(--font-size-2xl);
  inset:auto auto var(--space-2) 50%;width:max-content;max-width:100%;transform:translateX(-50%)
}
.rl-profile .local-card__text .btn {min-height:var(--target-comfortable);white-space:normal}
.rl-profile .local-card__text .eyebrow {color:var(--color-fg-muted)}
.rl-profile .local-card__text .local-perk {border-color:var(--color-accent)}
.rl-roster [aria-disabled=true] {cursor:not-allowed;opacity:.6}
.rl-ratings.local-ratings {
  display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(var(--space-24) + var(--space-6))),1fr));margin:0;
  text-align:start;gap:var(--space-3)
}
.rl-ratings dt,.rl-ratings dd {margin:0}
.rl-ratings .rl-absent {font:var(--text-body-sm)}
.rl-scout,.rl-city,.rl-draft {padding:var(--space-3);border:var(--line) solid var(--color-border-default);border-radius:var(--radius-md);background:var(--color-bg-surface)}
.rl-draft {margin:0;min-width:0}
.rl-draft legend {white-space:normal;max-width:100%;font:var(--text-label)}
.rl-draft output {display:block;margin-top:var(--space-2);font:var(--text-body-sm)}
.rl-draft>div,.rl-sites {display:grid;gap:var(--space-2);grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(var(--space-24) + var(--space-6))),1fr))}
.rl-draft .local-tile {background:var(--ink);font:var(--text-label);font-stretch:70%;min-width:0}
.rl-draft .local-tile input {accent-color:var(--color-accent);box-shadow:0 0 0 var(--line) var(--color-bg-surface)}
.rl-draft .local-tile:has(input:checked) {border-color:var(--hot);text-decoration:underline}
.rl-sites :is(.local-pin,.local-strip) {min-width:0;white-space:normal;text-align:start;min-height:var(--space-24)}
.rl-sites small {display:block;font:var(--text-caption)}
.rl-roster :is(.local-pin,.local-strip,.local-tile):is(:hover,[data-state=hover],[aria-current]) {border-color:var(--hot);color:var(--chalk);box-shadow:var(--shadow-2)}
.rl-roster :is(.local-pin,.local-strip,.local-tile):is(:active,[data-state=active]) {border-color:var(--chalk);box-shadow:inset 0 0 0 var(--stroke) var(--hot)}
.rl-roster :is(.local-pin,.local-strip,.local-tile):is(:focus-visible,:focus-within,[data-state=focus]) {outline:var(--focus-ring-width) solid var(--color-focus-ring);outline-offset:var(--focus-ring-offset)}
@media (prefers-reduced-motion:reduce){.rl-roster .skeleton{animation:none}}
`

export const script=`
for (const group of document.querySelectorAll('.rl-draft')) {
  const limit=Number(group.dataset.limit)
  const options=[...group.querySelectorAll('input:not(:disabled)')]
  group.addEventListener('change',()=>{
    const count=options.filter(input=>input.checked).length
    group.querySelector('output').textContent=count+' of '+limit+' picked'
    if(limit>1)for(const input of options)input.disabled=!input.checked&&count>=limit
  })
}
`
