// Local game flows. Data comes from the same roster, rules and guide as the game.
import { crews, perks, roster } from '../../frontend/src/catalog/roster.js'
import { courts } from '../../frontend/src/catalog/courts.js'
import { dunks, tricks } from '../../frontend/src/catalog/moves.js'
import { guidePages, directionDescriptions, triggerDescriptions, guideMoveName } from '../../frontend/src/modes/gym/moves.js'

const indexBy = data => Object.fromEntries(data.map(item => [item.id,item]))
const pages = (id,title,requirements,states,empty) => ({
  id,title,requirements,states,kind:'page',route:'/'+id,
  not_applicable: !('empty' in states) ? {empty} : {}
})
const dialog = (id,title,opens_from,requirements,states,reason) => ({
  id,title,requirements,states,kind:'dialog',opens_from,
  not_applicable: !('invalid' in states) ? {invalid:reason} : {}
})
const guides = ['default','shooting','rim','passing','tricks','off-ball','defense','specials','game']
const creator = {
  default:'Body', skin:'Skin', face:'Face', hair:'Hair', top:'Top', bottom:'Bottoms', shoes:'Shoes',
  extras:'Extras', skills:'Skills', moves:'Moves', name:'Name'
}
const defaults = {loading:null,error:null}
const cameras = {'default':'Knees up',face:'In their face',feet:'The kicks',full:'Head to toe'}
const players = roster.filter(a => a.id !== 'turnstile')
const statesFor = (items,key,source) => Object.fromEntries(items.map((a,i)=>[key(a,i),source(a,i)]))
export const screens = [
  pages('sides','Pick your team',[11,12,58],{
    default:'local-sides',...defaults,empty:null,bench:'local-bench',waiting:'local-waiting',
    compact:'compact-local-sides',record:'variant-sides',full:null,disconnected:null,ready:null
  }),
  pages('draft','Pick-up draft',[5,11,13,14],{
    default:'local-draft',...defaults,empty:null,'two-players':'local-two-players',compact:'compact-local-two-players',
    guards:'local-filter',wings:null,bigs:null,'no-results':null,selected:'local-reveal',
    computer:'local-ghost',partial:'local-partial','same-six':null,'crew-pick':null,'random-pick':null
  }),
  pages('matchup','Team comparison',[14],{
    default:'local-compare',...defaults,compact:'compact-local-compare',rematch:null
  },'The comparison opens once both teams have three players.'),
  pages('courts','Pick a court',[15,16,17],{
    ...statesFor([...courts,{id:'random'}],c=>c.id==='underline'?'default':c.id,c=>'local-court-'+c.id),
    ...defaults,compact:'compact-local-court-lantern',focus:'variant-rules',hover:'hover-court',custom:null
  },'The ten built-in courts and Anywhere are always offered together.'),
  dialog('street-rules','Street rules','courts',[15,16,17],{
    default:'local-rules',busy:null,custom:'local-rule-edits',compact:'compact-local-rules'
  },'Fixed choices restrict all seven settings to supported values.'),
  pages('gym','Open Gym',[35,36,37],{
    default:'local-gym',...defaults,success:'local-graduated'
  },'The lesson, Shoot Around and move guide are built in.'),
  pages('practice','Shoot Around',[36],{
    default:'local-practice',loading:'extra-solo',error:null,compact:'compact-local-practice',focus:'variant-athlete',selected:null
  },'Practice always starts with a valid player and court.'),
  dialog('practice-player','Choose a practice player','practice',[5,36],{
    default:'local-who',busy:null,selected:null,scroll:null
  },'The player is selected from eligible roster entries.'),
  pages('moves','The moves',[24,25,26,27,28,29,30,31,32,33,34,37],{
    ...statesFor(guides,group=>group,(_,i)=>'local-guide-'+(i+1)),...defaults,
    compact:'compact-local-guide-2',alternative:'extra-alternative',hover:'hover-moves'
  },'Each of the nine categories ships with move instructions.'),
  pages('locker','Locker',[4,5,6,10,62],{
    default:'local-people',...defaults,empty:'local-numbers-empty',crews:'local-crews',numbers:'local-numbers',
    'compact-people':'compact-local-people','compact-crews':'compact-local-crews','compact-numbers':'compact-local-numbers',
    create:'variant-create',fallback:'conditional-portrait',full:null,success:null,removed:null,partial:null
  }),
  pages('athlete','Player card',[4,5,10,36],{
    ...statesFor(Object.keys(cameras),key=>key,key=>'local-card-'+(key==='default'?'knees':key)),
    ...statesFor(players,a=>a.id,()=>null),...defaults,custom:'local-custom'
  },'An athlete is selected before the card opens.'),
  pages('creator','Create a player',[7,8,9,10,62],{
    ...statesFor(Object.keys(creator),key=>key,key=>'local-creator-'+(key==='default'?'body':key)),
    ...defaults,compact:'compact-local-creator-body',edit:'local-edit',
    ...statesFor(['face','hair','top','shoes'],key=>key+'-more',key=>'local-creator-'+key+'-2'),
    'hover-category':'hover-creator','hover-color':'hover-swatch','hover-random':'hover-random',
    twin:null,rolled:null,changed:null,invalid:null,submitting:null,success:null,'over-budget':null,locked:null
  },'The editor starts with a generated design or an existing athlete.'),
  dialog('accessory','Accessory details','creator',[7,9],{
    default:'local-accessory',busy:null
  },'The editor offers fixed options. Tape lettering is validated in Player details.'),
  dialog('knack','Choose a knack','creator',[8],{
    default:'local-knack',busy:null,scroll:null
  },'A single built-in ability is always selected.'),
  dialog('player-entry','Player details','creator',[7,9,62],{
    default:'local-entry-nick',invalid:'local-entry-invalid',busy:null,
    ...statesFor(['name','from','quote','bio','number','text','tape'],key=>key,key=>'local-entry-'+key),
    'invalid-number':null,edge:null
  }),
  dialog('discard-player','Discard changes','creator',[9],{
    default:'local-discard-new',confirm:'local-discard-edit',busy:null
  },'Discarding a draft has no form fields.'),
  dialog('remove-player','Let go','athlete',[10,42],{
    default:'local-remove',busy:null,confirm:null,failed:null
  },'Deletion needs confirmation but no typed values.'),
  pages('squad','Choose your three',[38,42],{
    default:'local-squad',...defaults,empty:null,selected:'local-squad-one',ready:'local-squad-ready',
    compact:'compact-local-squad',invalid:null,submitting:null,success:null
  }),
  pages('city','Afterhours city',[38,39,40,41,42],{
    default:'local-city',...defaults,empty:null,locked:'local-locked',lit:'local-lit',crown:'local-crown',
    complete:'local-complete',record:'variant-circuit',second:null,third:null,
    ...statesFor(courts.slice(1,9),c=>c.id,()=>null)
  }),
  dialog('reset-city','Start over','city',[42],{
    default:'local-reset',busy:null,confirm:null
  },'The reset prompt accepts a single decision.'),
  pages('challenge','Block challenge',[39,40,41],{
    default:'local-challenge',...defaults,empty:null,compact:'compact-local-challenge',reserve:'local-reserve',
    swap:'local-swap',focus:'variant-bench',success:null
  }),
  pages('recruit','Bring a player along',[40,41],{
    default:'local-recruit',...defaults,empty:null,decline:'local-nobody',record:'variant-recruit',whistle:null,success:null
  }),
  pages('ending','The lights stay on',[41,42],{
    default:'local-ending-key',...defaults,night:'local-ending-night',totals:'local-ending-totals',compact:'compact-local-ending-totals'
  },'The ending always has a completed run and its totals.')
]

const people = indexBy(roster)
const teams = indexBy(crews)
const venues = indexBy(courts)
const ratings = {
  shoot:'Shooting',deep:'Long shots',handle:'Dribbling',dish:'Passing',dunk:'Dunking',
  speed:'Speed',lock:'Defense',swat:'Blocking',glass:'Rebounds',power:'Strength'
}
const custom = {
  id:'ceiling',name:'Bix Okonjo',nick:'NO CEILING',crew:'third-rail',pos:'WING',
  body:{height:1.89},hand:'R',perk:'heavy_load',from:'The room above the laundry',
  quote:'You can have it back in a minute.',
  bio:'Learned the game from a radio, which explains the landings. Nothing explains the shorts.',
  stats:{shoot:58,deep:53,handle:78,dish:62,dunk:82,speed:88,lock:62,swat:42,glass:54,power:61}
}
const trial = {
  sides:['Pick-up','Checking connected controllers','The second keyboard stopped responding. Reconnect it or continue with one player.'],
  draft:['Pick-up','Lining up the ten crews','The last lineup includes a player who has left the roster. Start a fresh draft.'],
  matchup:['Pick-up','Comparing both lineups','A starting spot is open. Pick six different players before continuing.'],
  courts:['Pick-up','Opening the court directory','The court previews could not load. Your six picks are safe.'],
  gym:['Open Gym','Opening the practice court','The practice court did not open. You can still read the move guide.'],
  practice:['Open Gym','Setting up The Underline','The court failed to load. Lanes is still selected.'],
  moves:['Open Gym','Checking your controls','The selected device is unavailable. Use the default keyboard guide.'],
  locker:['Locker','Opening the roster','Career totals could not be read. The built-in roster is still available.'],
  athlete:['Locker','Opening the scouting card','This custom player is no longer on the roster. Browse the remaining players.'],
  creator:['Locker','Fitting the uniform','No Ceiling could not be saved on this device. Your changes are still in the editor.'],
  squad:['Afterhours','Calling the starters','A member of the saved squad is missing. Pick a new three to get back on the street.'],
  city:['Afterhours','Restoring the city','The saved run is incomplete. Your players and career numbers are safe.'],
  challenge:['Afterhours','Setting both lineups','The other crew needs a substitute. Return to the city and try this block again.'],
  recruit:['Afterhours','Checking available players','The new recruit could not be saved. The block stays lit.'],
  ending:['Afterhours','Counting the highlights','The story did not finish loading. All ten blocks are still lit.']
}
const bind = {
  move:'W A S D',turbo:'Shift',shoot:'J',pass:'F',trick:'Space',lob:'E',stance:'Q',lights:'V',next:'X',
  mate1:'1',mate2:'2',fake:'R',emote:'T',camera:'C',stats:'Tab',pause:'Esc'
}

export function render({id,title,state,slug,kind},{esc,href,stage,portrait,court}) {
  const e = esc
  const page = kind === 'page'
  const busy = state === 'busy' || state === 'submitting'
  const compact = state.startsWith('compact')
  const primary = 'btn btn--primary'
  const link = (to,label,cls='btn',attr='') =>
    `<a class="${cls}" href="${Array.isArray(to)?href(...to):href(to)}" ${attr}>${e(label)}</a>`
  const cta = (to,label) => link(to,label,primary)
  const waiting = label => `<button class="${primary}" type="button" disabled aria-busy="true">${e(label)}…</button>`
  const group = (...items) => `<div class="actions">${items.filter(Boolean).join('')}</div>`
  const nav = (name,items,active,hover) => `<nav class="local-nav" aria-label="${e(name)}">${
    items.map(([to,label],i)=>link(to,label,'local-nav__item',
      (i===active?'aria-current="page" ':'')+(i===hover?'data-state="hover"':''))).join('')
  }</nav>`
  const message = (heading,text,tone='info') =>
    `<div class="local-status local-status--${tone}" role="${tone==='danger'?'alert':'status'}"><strong>${e(heading)}</strong> ${e(text)}</div>`
  const split = (left,right) => `<div class="local-split"><div class="flow">${left}</div><div class="flow">${right}</div></div>`
  const face = (athlete,blank=false) => athlete.id==='ceiling' || blank ?
    '<span aria-hidden="true" class="local-avatar local-avatar--fallback">NC</span>' :
    `<img class="local-avatar" alt="" src="${portrait(athlete.id)}">`
  const place = venue => `<img class="local-court" src="${court(venue.id)}" alt="${e(venue.name)} court">`
  const select = (label,options,chosen,attr='') =>
    `<label class="local-field"><span>${e(label)}</span><select class="select" ${attr}>${options.map(value=>
      `<option${value===chosen?' selected':''}>${e(value)}</option>`).join('')}</select></label>`
  const choose = (label,value,...more) => select(label,[value,...more],value)
  const cardPath = a => a.id==='turnstile' ? 'local-card-knees' : a===custom?'local-custom':['athlete',a.id]
  const card = (a,source,detail=false) => {
    const ability = perks[a.perk]
    const trick = a===custom ? 'Pendulum' : tricks.find(m=>m.id===a.sigTrick).name
    const dunk = a===custom ? 'Reverse' : dunks.find(m=>m.id===a.sigDunk).name
    const image = source ? `<img src="${stage(source)}" alt="${e(a.nick)} on the player stage">` : face(a)
    return `<section class="local-card">
      <div class="local-card__photo">${image}<h2 class="display">${e(a.nick)}</h2></div>
      <div class="local-card__text flow">
        <div><p class="eyebrow">${e(teams[a.crew].name)} · ${e(a.pos)} · ${a.body.height.toFixed(2)} m · ${a.hand==='R'?'Righty':'Lefty'}</p>
        <strong>${e(a.name)}</strong> <span class="muted">· ${e(a.from)}</span></div>
        ${detail?`<p>${e(a.bio)}</p><q class="tag">${e(a.quote)}</q>`:''}
        <dl class="local-ratings">${Object.entries(ratings).map(([key,label])=>`<div><dt>${label}</dt>
          <dd><meter aria-label="${label}" value="${a.stats[key]}" max="100"></meter>${a.stats[key]}</dd></div>`).join('')}</dl>
        <div class="local-perk"><strong>${e(ability.name)}</strong><p>${e(ability.text)}</p></div>
        <p><b>Trick</b> ${e(trick)} · <b>Dunk</b> ${e(dunk)}</p>
        ${detail?'':link(cardPath(a),'Closer look','btn btn--ghost')}
      </div>
    </section>`
  }
  const lineup = (list,heading,side='') => `<section class="local-trio ${side}"><h2 class="display">${e(heading)}</h2>
    <div>${list.map(a=>`<a class="local-tile" href="${Array.isArray(cardPath(a))?href(...cardPath(a)):href(cardPath(a))}">${face(a)}
      <span>${e(a.nick)}</span></a>`).join('')}</div></section>`
  const wall = (options={}) => {
    const {pool=crews,role,active,selected=[],blocked=[],cards=false,includeCustom=false} = options
    const tile = a => {
      const picked = selected.includes(a.id), taken = blocked.includes(a.id)
      const attrs = active===a.id?' data-state="focus"':''
      const content = face(a)+`<span>${e(a.nick)}${picked?' · Picked':taken?' · Taken':''}</span>`
      if (cards) return `<a class="local-tile" href="${a===custom?href('local-custom'):href('athlete',a.id==='turnstile'?'default':a.id)}"${attrs}>${content}</a>`
      return `<label class="local-tile"${attrs}><input type="${options.multi?'checkbox':'radio'}" name="athlete" value="${a.id}"
        ${picked || (a.id===active&&!options.multi)?'checked':''} ${taken?'disabled':''}>${content}</label>`
    }
    const rows = pool.map(team=> {
      const active = team.members.map(id=>people[id]).filter(a=>!role||a.pos===role)
      return active.length ? `<section><h3 class="eyebrow">${e(team.name)}</h3><div>${active.map(tile).join('')}</div></section>` : ''
    })
    if (includeCustom) rows.push(`<section><h3 class="eyebrow">Yours</h3><div>${tile(custom)}</div></section>`)
    return `<section class="flow"><h2 class="sr-only">Roster by crew</h2><div class="local-wall">${rows.join('')}</div></section>`
  }
  const view = (heading,subtitle,body,extra={}) => ({
    heading,subtitle,body,kicker:trial[id]?.[0],className:'local-game',...extra
  })
  const modal = (heading,subtitle,body,actions,background,note='') => ({
    heading,subtitle,body,actions,background,note
  })
  const compactNote = compact ? 'Compact layout keeps the same actions and moves detail below the selection on narrow screens.' : ''
  if (page && state==='error') {
    const retry = {city:'local-squad',athlete:'local-people',creator:'local-creator-name',challenge:'local-city'}[id]
    const btn = id==='city'?'Choose three':id==='athlete'?'Browse people':id==='creator'?'Keep editing':id==='challenge'?'Return to city':'Try again'
    return view(title,trial[id][0],message('Play stopped.',trial[id][2],'danger')+
      group(cta(retry || [id,'default'],btn),link(id==='gym'?'local-guide-1':'menu',id==='gym'?'Read the guide':'Main menu')),
      {art:id==='creator'?'local-creator-name':undefined})
  }
  if (page && state==='loading') {
    const many = ['draft','locker','squad','recruit','challenge','matchup'].includes(id)
    const skeleton = `<section aria-busy="true" aria-label="${e(trial[id][1])}" class="flow">
      <div class="skeleton local-skeleton-line"></div>
      <div class="${many?'local-skeleton-roster':'flow'}">${Array.from({length:many?12:3},()=>
        `<div class="skeleton ${many?'local-skeleton-face':'local-skeleton-row'}"></div>`).join('')}</div></section>`
    return view(title,trial[id][1]+'…',split(skeleton,
      `<div class="local-skeleton-poster skeleton"></div>${group(waiting('Loading'),link('menu','Back to menu'))}`),
      {note:'The first available frame replaces these shapes. The game waits for the selected venue and lineup before tip-off.'})
  }


  if (id==='sides') {
    const joined = ['waiting','ready','full'].includes(state)
    const seat = (name,keys,status) => `<li><span><b>${e(name)}</b><small>${e(keys)}</small></span><strong>${e(status)}</strong></li>`
    const team = (label,side,items) => `<section class="local-trio ${side}"><h2 class="display">${label}</h2>
      <ul class="local-seats">${items.join('')}${Array.from({length:3-items.length},()=>'<li class="muted">Open seat</li>').join('')}</ul></section>`
    const empty = state==='empty'
    const full = state==='full'
    const row = empty?[]:[seat('P1 · Alex','Keyboard + mouse',joined?'Ready':'Choosing')]
    if (full) row.push(seat('P3 · June','Controller 1','Ready'),seat('P4','Controller 2','Ready'))
    const note = {
      full:message('Orange is full.','Three per side. P2 can stay on Blue or move to the bench.','warning'),
      disconnected:message('P2 lost connection.','Reconnect the second device, or draft with one player.','warning'),
      waiting:message('Waiting for P2.','Press Num 1 on the second keyboard or move that player to the bench.'),
      ready:message('Both sides ready.','The six draft slots are set.','success'),
      record:message('Last game','Alex and Kai played on opposite sides.'),
      empty:message('No devices connected.','Pair a controller or keyboard, then check again.')
    }[state]
    return view('Pick your team','Up to six people · Three places per side',
      (note||'')+`<div class="grid-two">${team('Orange','',row)}${team('Blue','local-trio--cold',
        joined?[seat('P2 · Kai','Arrows + numpad',state==='waiting'?'Choosing':'Ready')]:[])}</div>
      <section class="panel flow"><h2 class="display">Bench</h2>${state==='bench'?'<p>P2 · Arrows + numpad</p>':
        '<p>Press <kbd>.</kbd> on this keyboard or any button on a controller to join in. Benched devices sit this one out.</p>'}
      ${group(empty?cta('local-sides','Check devices'):state==='bench'?cta('local-waiting','Join Blue'):
        state==='waiting'?cta(['sides','ready'],'Ready as P2'):cta(joined?'local-two-players':'local-draft','Pick your three'),
        !empty&&link(state==='bench'?'local-sides':'local-bench',joined?'Move P2 to bench':state==='bench'?'Play alone':'Second keyboard'),
        joined&&link('local-sides','Clear readiness'))}</section>`,{note:compactNote||'Move with A and D or the arrow keys. When everyone is ready the game advances to the draft after 650 ms.'})
  }

  if (id==='draft') {
    const filters = [['default','All'],['guards','Guards'],['wings','Wings'],['bigs','Bigs']]
    const filter = state==='no-results'?'bigs':state
    const sort = nav('Position',filters.map(([key,label])=>[['draft',key],label]),Math.max(0,filters.findIndex(([v])=>v===filter)))
    const multi = state==='two-players'||compact
    const selected = ['selected','computer','partial','random-pick'].includes(state)
    const complete = ['same-six','crew-pick','random-pick'].includes(state)
    const active = state==='wings'||multi||state==='computer'?'antenna':state==='bigs'||state==='selected'?'cannonball':'turnstile'
    const heading = complete?'Both teams are in':state==='computer'?'Computer pick':multi?'P2 picks':state==='selected'?'Cannonball is in':'Your pick'
    const roles = {guards:'GUARD',wings:'WING',bigs:'BIG'}
    const picks = selected?state==='partial'?['cannonball','thorn','orchid']:['cannonball']:[]
    const order = `<ol class="local-order" aria-label="Draft order">${['Orange','Blue','Blue','Orange','Orange','Blue'].map((side,i)=>
      `<li ${i===picks.length?'aria-current="step"':''}>${i+1} · ${side}${picks[i]?' ✓':''}</li>`).join('')}</ol>`
    if (complete) return view(heading,state==='same-six'?'Both previous lineups restored.':state==='crew-pick'?'All Third Rail · Three spots filled.':'Your first pick stayed put. The other spots are filled.',
      split(lineup(state==='crew-pick'?roster.slice(3,6):roster.slice(0,3),'Orange'),lineup(roster.slice(24,27),'Blue','local-trio--cold'))+
      group(cta('local-compare','Compare teams'),link('local-draft','Pick again')))
    if (['no-results','empty'].includes(state)) return view('Your pick','Six places · One player per spot',
      sort+message(state==='empty'?'No eligible players.':'No bigs left.',state==='empty'?'Load the built-in roster to begin.':'The available bigs are already taken. Choose a guard or wing.')+
      group(cta('local-draft',state==='empty'?'Load roster':'Show all positions')))
    const next = state==='selected'?'local-ghost':state==='computer'?'local-partial':state==='partial'?'local-compare':'local-reveal'
    return view(heading,`Pick ${picks.length+1} of 6 · ${multi?'Arrows + numpad':'Keyboard + mouse'}`,
      order+split(sort+
        group(cta(next,selected?'Next pick':'Pick player'),link('local-sides','Second player'),link(['draft','random-pick'],'Surprise me'),
          link(['draft','crew-pick'],'All Third Rail'),selected?link('local-draft','Take it back'):link(['draft','same-six'],'Same six'))+
        wall({role:roles[filter],active,blocked:picks}),card(people[active],slug||null)),
      {note:compactNote||'Use F to change position. The preview holds one draft turn. Taking back a pick also cancels the computer picks that followed it.'})
  }

  if (id==='matchup' || id==='challenge') {
    const block = id==='challenge'
    const reserve = ['reserve','swap','focus','success'].includes(state)
    const first = (block?['cannonball',state==='success'?'lanes':'turnstile','antenna']:['cannonball','lanes','whistle']).map(key=>people[key])
    const second = (block?reserve?['whistle','bigbatch','matinee']:['lanes','whistle','bigbatch']:['thorn','orchid','redwood']).map(key=>people[key])
    const average = (list,key) => Math.round(list.reduce((sum,a)=>sum+a.stats[key],0)/list.length)
    const stats = `<table class="local-match"><caption>Team averages · out of 100</caption><thead><tr><th scope="col">${block?'Yours':'Orange'}</th><th scope="col">Rating</th><th scope="col">${block?'Rivals':'Blue'}</th></tr></thead>
      <tbody>${Object.entries(ratings).map(([key,name])=>`<tr><td>${average(first,key)}</td><th scope="row">${name}</th><td>${average(second,key)}</td></tr>`).join('')}</tbody></table>`
    const bench = state==='swap'?`<section class="panel flow"><h2>Who sits down for Lanes?</h2>${group(...first.map(a=>link(['challenge','success'],a.nick)),link('local-reserve','Never mind'))}</section>`:
      reserve?group(link('local-swap','On the bench · '+(state==='success'?'Turnstile':'Lanes'),'btn',state==='focus'?'data-state="focus"':'')):
      state==='empty'?message('No reserves yet.','Win this block to recruit one of the other crew.'): ''
    return view(block?'The Deep End':'Team comparison',block?'First to 11 · Rookie · Off the Tiles':state==='rematch'?'Rematch · Same court and players':'Pick-up · Six players ready',
      split(lineup(first,block?'Your three':'Lifeguards')+lineup(second,block?'Lifeguards':'Nightshade','local-trio--cold')+
        (block?bench:`<blockquote class="local-quote tag">“I named a slug after you.”<br>“Is it a BIG slug?”</blockquote>`),
        stats+(state==='success'?message('Lanes is starting.','Turnstile moved to the bench.','success'):'')+
        group(cta(block?'live-intro':'local-court-underline',block?'Tip off':'Pick a court'),link(block?'local-city':'local-draft',block?'Map':'Pick again'))),
      {note:compactNote})
  }

  if (id==='courts') {
    const venue = venues[compact?'lantern':['hover','focus'].includes(state)?'pier':state] || venues.underline
    const random = state==='random', custom = state==='custom'
    const list = courts.map(c=>`<a href="${href('local-court-'+c.id)}" class="local-strip" ${!random && c===venue?'aria-current="page"':''} ${state==='hover'&&c.id==='morro'?'data-state="hover"':''}>
      ${place(c)}<span>${e(c.name)}</span></a>`).join('')
    return view(random?'Anywhere':venue.name,random?'One of ten courts, drawn at tip-off.':venue.place+' · '+venue.time+' · Home of '+teams[venue.crew].name,
      split(`<section class="local-feature">${place(venue)}<div class="flow"><h2 class="display">${random?'Leave it to luck':e(venue.rule.name)}</h2>
        <p>${random?'The introduction reveals your venue and its house rule.':e(venue.rule.text)}</p>${random?'':`<p class="muted">${e(venue.blurb)}</p>`}</div></section>
        <p><strong>${custom?'First to 11 · No clock · Rookie CPU':'First to 21, by two · 20 second clock · CPU at your level'}</strong></p>
        ${group(cta('live-intro','Tip off'),link('local-rules','Street rules','btn',state==='focus'?'data-state="focus"':''),link('local-compare','Lineups'))}`,
        `<nav class="local-strips" aria-label="All courts">${list}${link('local-court-random','Anywhere','local-strip local-strip--wild',random?'aria-current="page"':'')}</nav>`),
      {note:compactNote})
  }

  if (id==='street-rules') {
    const changes = state==='custom'
    return modal('Street rules','Both sides play by the same seven rules.',
      `<fieldset class="local-options" ${busy?'disabled':''}><legend class="sr-only">Pick-up rules</legend>
        ${select('First to',['11','15','21'],changes?'11':'21','autofocus')}
        ${select('Win by two',['On','Off'],changes?'Off':'On')}
        ${select('Shot clock',['Off','12 sec','20 sec','30 sec'],changes?'Off':'20 sec')}
        ${select('Winner’s ball',['Off','On'],changes?'On':'Off')}
        ${select('Specials',['On','Off'],changes?'Off':'On')}
        ${select('House rule',['On','Off'],changes?'Off':'On')}
        ${select('CPU',['Your level','Rookie','Regular','Ringer','Nightmare'],changes?'Rookie':'Your level')}
      </fieldset><p class="muted">Live Rail · ${e(venues.underline.rule.text)}</p>`,
      group(link('local-rules','Back to street rules'),busy?waiting('Applying'):cta(['courts',changes?'custom':'default'],'Apply rules')),
      'local-court-underline',compactNote||'The custom state shows the alternate picks. Applying settings keeps all six players.')
  }


  if (id==='gym') {
    const done = state==='success'
    const options = [
      [done?'local-draft':'live-lesson',done?'A real one':'The lesson',done?'Pick a side. They won’t be nice about it.':'Eleven things to learn, from moving to blocking.'],
      ['local-practice','Shoot around','Pick a player and a court. No winning score, no countdown.'],
      ['local-guide-1','The moves','Nine chapters on controls, timing and tricks.']
    ]
    if (done) options.push(['live-lesson','Play the lesson again','Passed · Start back at movement.'])
    return view(done?'You will do':'Open Gym',done?'Lesson passed · All eleven skills complete.':'Four minutes. Five if you argue.',
      `<nav class="flow" aria-label="Practice options">${options.map(([to,label,copy],i)=>
        `<a href="${href(to)}" class="local-door ${i===0?'btn--primary':''}"><strong class="display">${e(label)} ↗</strong><span>${e(copy)}</span></a>`).join('')}</nav>`,
      {art:slug})
  }

  if (id==='practice') {
    const who = state==='selected'?people.turnstile:people.lanes
    return view('Shoot Around','Two teammates · No clock · No score limit',
      `<div class="panel flow"><a class="local-pick" href="${href('local-who')}" ${state==='focus'?'data-state="focus"':''}>
        ${face(who)}<span><small>Who</small><b class="display">${e(who.nick)}</b></span><span>Change ↗</span></a>
        ${select('Where',courts.map(c=>c.name),'The Underline','data-practice-court')}
        <div class="local-practice">${courts.map(c=>`<img src="${court(c.id)}" alt="${e(c.name)} court" ${c.id==='underline'?'':'hidden'}>`).join('')}</div>
        ${group(cta('live-practice','Get the ball'),link('local-gym','Back to gym'))}</div>`,
      {art:state==='selected'?'local-draft':'local-practice',note:compactNote||'The last eligible athlete is remembered when practice opens again.'})
  }

  if (id==='practice-player') {
    const chooseTurnstile = state==='selected'
    return modal('Who are you?','Pick one athlete for Shoot Around.',
      wall({active:chooseTurnstile?'turnstile':'lanes',pool:state==='scroll'?[...crews].reverse():crews}),
      group(link(['practice-player','selected'],'Surprise me'),busy?waiting('Choosing'):cta(chooseTurnstile?['practice','selected']:'local-practice','Use player')),
      'local-practice','Scroll the roster by crew. The practice setup shows the chosen player.')
  }
  if (id==='moves') {
    const index = compact||state==='alternative'?1:Math.max(0,guides.indexOf(state))
    const guide = guidePages[index]
    const commands = actions => actions.map(press=>(Array.isArray(press)?press:[press]).map(key=>`<kbd>${e(bind[key])}</kbd>`).join(' + ')).join(' → ')
    const active = state==='alternative'?'fake':guide.moves[0].id
    const moves = guide.moves.map(m=>`<details class="local-move" name="move" ${active===m.id?'open':''}>
      <summary><strong>${e(m.name)}</strong><span>${commands(m.actions)}${m.or?' or '+commands(m.or):''}</span></summary>
      <div class="flow"><span class="eyebrow">${e([triggerDescriptions[m.touch],directionDescriptions[m.way]].filter(Boolean).join(' · '))}</span>
        <p>${e(m.tip)}</p>${m.makes?.length?`<span class="muted">${e(m.makes.map(guideMoveName).join(' · '))}</span>`:''}</div>
    </details>`).join('')
    const navLinks = guidePages.map((g,i)=>['local-guide-'+(i+1),g.title])
    return view('The moves',`Chapter ${index+1} of 9 · ${guide.when}`,
      nav('Move categories',navLinks,index,state==='hover'?1:-1)+
      split(`<section class="panel flow"><h2 class="display">${e(guide.title)}</h2><div>${moves}</div></section>`,
        `<div class="local-lesson"><img src="${stage('extra-alternative')}" alt="Practice on The Underline"></div>
        ${(guide.notes||[]).map(n=>`<p class="tag">${e(n)}</p>`).join('')}${group(cta(navLinks[(index+1)%9][0],'Next chapter'),link('local-gym','Open Gym'),link('settings-controls','Change bindings'))}`),
      {note:compactNote||'Open any move by keyboard to see its timing. Plus means simultaneous input and the arrow means the next press.'})
  }

  if (id==='athlete') {
    const own = state==='custom'
    const a = own?custom:people[state]||people.turnstile
    const shot = a===people.turnstile ? nav('Camera',Object.entries(cameras).map(([key,label])=>[['athlete',key],label]),Object.keys(cameras).indexOf(state)):''
    return view(a.nick,own?'Yours · Custom player':'Locker · '+teams[a.crew].name,
      split(card(a,slug,true),shot+group(cta('local-practice','Shoot around'),own?link('local-edit','Change'):link('local-crews','Meet the crew'),
        own&&link(['creator','twin'],'Make a twin'),own&&link('local-remove','Let go','btn btn--danger'),link('local-people','All players'))+
        `<section class="local-feature">${place(venues[teams[a.crew].court])}<div><h2 class="display">${e(venues[teams[a.crew].court].name)}</h2>
          <p class="tag">${e(teams[a.crew].tagline)}</p></div></section>`))
  }

  if (id==='locker') {
    const numbers = ['empty','numbers','compact-numbers'].includes(state)
    const crewsView = state.endsWith('crews')
    const tabs = nav('Locker sections',[['local-people','People'],['local-crews','Crews'],['local-numbers','Numbers']],numbers?2:crewsView?1:0)
    if (numbers) {
      const fresh = state==='empty'
      const scores = [['Games',13],['Wins',10],['Points',197],['Dunks',67],['Ankle breaks',23],['Specials',15],['Best run',8],['Blocks lit','0 / 10']]
      return view('Career numbers','Completed games on this device · Practice and lessons stay off the record.',
        tabs+`<dl class="local-numbers">${scores.map(([name,value])=>`<div><dt>${e(name)}</dt><dd class="display">${fresh?0:value}</dd></div>`).join('')}</dl>`+
        (fresh?message('No games yet.','Finish a Pick-up game to put your first points on the board.'):'')+group(cta('local-draft',fresh?'Play your first game':'Play again')),
        {note:compactNote})
    }
    if (crewsView) return view('The crews','Ten home courts · Three players apiece',
      tabs+`<div class="grid-two">${[crews[1],crews[0],...crews.slice(2)].map(team=>`<details class="local-crew" ${team.id==='third-rail'?'open':''}>
        <summary><strong class="display">${e(team.name)}</strong> · ${e(venues[team.court].name)}</summary>
        ${place(venues[team.court])}<p class="tag">${e(team.tagline)}</p>
        ${lineup(team.members.map(key=>people[key]),'Meet them')}</details>`).join('')}</div>`+
        group(cta('local-card-knees','Meet Turnstile')),{note:compactNote})
    const own = ['fallback','success','full'].includes(state)
    const info = {
      success:message('No Ceiling saved.','Pick Bix in Pick-up, Afterhours or Shoot Around.','success'),
      removed:message('No Ceiling left the roster.','Your career totals are unchanged.','success'),
      full:message('All 12 places taken.','Let a custom player go before making a new one.','warning'),
      partial:message('Career totals unavailable.','Your built-in players and crew cards are still here.','warning')
    }[state]
    const extra = state==='full'?`<details class="local-crew"><summary>Yours · 12 saved players</summary>
      <p>No Ceiling, Highrise, Daybreak, Zip, Scramble, Splash, Metro, Hazel, Wick, Flick, North and Echo.</p></details>`:''
    return view('Locker','30 players · 10 crews · '+(state==='full'?12:own?1:0)+' of 12 custom places used',
      tabs+(info||'')+split(extra+group(state==='full'?cta('local-custom','Manage No Ceiling'):link('local-creator-body','Somebody new',primary,state==='create'?'data-state="focus"':''),
        link('local-draft','Start a draft'))+wall({cards:true,active:own?'ceiling':'cannonball',includeCustom:own}),
        card(own?custom:people.cannonball,own?'local-custom':'local-people')),
      {note:compactNote||'Open a portrait for the full scouting card. Q and E cycle through Locker sections in the game.'})
  }


  const entries = {
    default:['What do they shout?',custom.nick,14,'name',true],
    name:['The name on the door',custom.name,32,'name',true], from:['From where?',custom.from,32,'name'],
    quote:['Last words before tip-off',custom.quote,120,'name'], bio:['What people tell each other',custom.bio,220,'name'],
    text:['Across the chest','UPSTAIRS',10,'top'],number:['Number','28',2,'top'],tape:['In marker','UP',7,'extras',true]
  }
  const palette = (name,active=0) => `<fieldset class="local-swatches"><legend>${e(name)}</legend>${
    ['Chalk','Midnight','Orange','Blue','Red','Gold','Brown','Deep brown'].map((color,i)=>
      `<label title="${color}" class="local-swatch local-swatch--${i}" ${i===4&&state==='hover-color'?'data-state="hover"':''}>
      <input type="radio" name="${e(name)}" ${i===active?'checked':''}><span class="sr-only">${color}</span></label>`).join('')}</fieldset>`
  const editLink = (key,label) => link(['player-entry',key],label+' · '+entries[key][1],'local-line')
  const invalid = (field,copy) => `<div class="local-status local-status--danger" role="alert" tabindex="-1" autofocus>
    <strong>Check this detail</strong><a href="#${field}">${e(copy)}</a></div>`
  if (id==='creator') {
    const more = state.endsWith('-more')
    const category = {
      changed:'default',edit:'default','hover-category':'face','hover-color':'hair','hover-random':'hair',
      invalid:'name',twin:'name','over-budget':'skills',rolled:'body'
    }[state] || (state in creator?state:more?state.split('-')[0]:'default')
    const tab = category==='body'?'default':category
    const section = creator[tab]
    const exceeded = state==='over-budget'
    const range = (label,value,min=0,max=100,attr='') =>
      `<label class="local-slider"><span>${e(label)}</span><input type="range" min="${min}" max="${max}" value="${value}" ${attr}><output>${value}</output></label>`
    const jump = (key,label) => link(['creator',key],label,'btn btn--ghost')
    const controls = {
      default:()=>[
        range('Height in cm',state==='changed'?190:state==='rolled'?186:189,162,218),
        ...Object.entries({Weight:24,Muscle:76,Shoulders:56,Chest:0,Belly:0,Hips:40,Arms:42,Legs:73,Head:33}).map(([key,n])=>range(key,n))
      ],
      skin:()=>[palette('Skin',6),range('Years',42),choose('Freckles','Off','Light','Heavy'),choose('Moles','None','One','Two'),
        range('Tan line',0),choose('Face scar','None','Cheek','Brow'),choose('Arms and legs','Shin bandage','Nothing'),palette('Bandage'),
        choose('Face paint','Nothing','Stripes'),palette('Nails',1)],
      face:()=>more?[choose('Nose','Hook','Broad','Button'),range('Lips',50),palette('Lipstick',4),choose('Teeth','Even','Gap'),jump('face','Back to shape')]:
        [choose('Shape','Thistle','Round'),choose('Jaw','Long','Square'),range('Cheeks',20),range('Ears',85),choose('Eyes','Narrow','Round'),
          palette('Eye color',7),range('Apart',50),choose('Brows','Slit','Natural'),jump('face-more','Nose and mouth')],
      hair:()=>more?[choose('Hairline','Peak','Straight'),choose('Baby hair','Left alone','Styled'),choose('Beads','Many beads','None'),
        palette('Bead color',5),choose('Stuck in it','Nothing','Comb'),jump('hair','Back to haircuts')]:
        [select('Cut','Bald|Buzz|Fade|Flat top|Afro|Puffs|Twists|Long locs|Locs up|Cornrows|Long braids|Ponytail|High pony|Bun|Topknot|Two buns|Mohawk|Frohawk|Curls|Bob|Undercut|Slick|Mullet|Spikes|Long|Shag'.split('|'),'Cornrows'),
          palette('Color',1),palette('Tips',5),choose('Beard','Mustache','None','Full'),jump('hair-more','Hairline and beads')],
      top:()=>more?[range('Room',20),range('Length',50),choose('Neck','Round','V-neck'),choose('Hem','Round','Straight'),
        range('At the back',50),choose('Tucked in','No','Yes'),range('Sleeves',22),range('Sleeve width',24),choose('Turned up','No','Yes'),range('Straps',50),range('Armholes',50),jump('top','Back to print')]:
        [choose('Cut','Tank on tee','Tank','Tee'),choose('Pattern','Bolts','Plain','Stripes'),palette('Cloth',3),palette('Pattern color',5),
          palette('Edges'),palette('Underneath'),editLink('number','Number'),editLink('text','Across the chest'),choose('Washed','Once','Never'),jump('top-more','How it sits')],
      bottom:()=>[choose('Cut','Over tights','Shorts'),choose('Pattern','Bolts','Plain'),palette('Cloth',3),palette('Pattern color',5),
        palette('Edges'),palette('Tights',1),choose('Finish','Matte','Satin'),choose('Cord','Tied','Loose'),choose('One leg up','Left, a bit','No')],
      shoes:()=>more?[palette('Sock color'),range('Height',90),range('Folds',0),range('Right sock',50),jump('shoes','Back to shoes')]:
        [choose('Cut','High tops','Low tops'),choose('Model','Cage','Classic'),palette('Upper'),palette('Laces and side',3),palette('Second lace',5),
          palette('Sole'),choose('Toe patch','Tape','None'),choose('Tied','To the top','Loose'),choose('Miles','Fresh','Scuffed'),jump('shoes-more','Socks')],
      extras:()=>['Head','Eyes','Ears','Neck','Arms','Wrists','Hands','Waist','Knees','Legs','Ink','At the hip','On the chest'].map(name=>
        name==='Hands'?link('local-accessory','Hands · Left tape','local-line'):choose(name,...(name==='Knees'?['Right pad','Nothing']:
          name==='Legs'?['Right sleeve','Nothing']:name==='At the hip'?['Kite tail','Nothing']:['Nothing','Add detail']))),
      skills:()=>[exceeded?invalid('shooting','Return one point to the pool.'):'',
        `<p class="local-perk" role="status" data-budget>${exceeded?'641 / 640 · One point over':'640 / 640 · Take from one rating to raise another.'}</p>`,
        choose('Start as','Your own mix','Shooter','Handler','Flyer','Stopper','Wall','A bit of all'),choose('Position','Wing','Guard','Big'),
        ...Object.entries(ratings).map(([key,label])=>range(label,custom.stats[key]+(exceeded&&key==='shoot'?1:0),15,95,
          'data-rating '+(key==='shoot'?'id="shooting"'+(exceeded?' aria-invalid="true" aria-describedby="budget-help"':''):''))),
        exceeded?'<p id="budget-help" class="field__error">Reduce shooting to 58 or lower another rating.</p>':''],
      moves:()=>[link('local-knack','Knack · Heavy Load','local-line'),`<p class="muted">${e(perks.heavy_load.text)}</p>`,
        select('Own trick',tricks.map(m=>m.name),'Pendulum'),select('Own dunk',dunks.map(m=>m.name),'Reverse'),choose('After a big one','Flex','Crowd'),
        choose('Hand','Right','Left'),range('Release',75),range('Voice',50)],
      name:()=>[state==='invalid'?invalid('nickname','Enter a nickname for this player.')+
        '<label class="field">Nickname required<input class="input" id="nickname" required maxlength="14" aria-invalid="true" aria-describedby="nick-tip"></label><p id="nick-tip" class="field__error">Use 1 to 14 characters.</p>':
        editLink('default','They shout'),editLink('name','On the door'),editLink('from','From'),editLink('quote','Says'),
        editLink('bio','The story'),select('Runs with',crews.map(t=>t.name),teams[custom.crew].name)]
    }
    if (state==='locked'||state==='success') return view('No Ceiling',state==='success'?'Bix Okonjo · Wing · 1.89 m':'All 12 custom places are taken.',
      message(state==='success'?'Player saved.':'No more room.',state==='success'?'Find No Ceiling under Yours in the Locker.':'Let a player go before saving another.',state==='success'?'success':'warning')+
      group(cta(state==='success'?'local-custom':['locker','full'],state==='success'?'View player':'Manage roster'),link('local-people','Locker')),{art:'local-creator-body'})
    const info = state==='twin'?message('Separate copy','Editing this twin leaves the original No Ceiling untouched.'):
      state==='changed'?message('Height changed','1.90 m · Undo restores 1.89 m.'):state==='rolled'?message('New build','Body settings rolled. All other choices stayed put.'):''
    const active = Object.keys(creator).indexOf(tab)
    return view(state==='twin'?'No Ceiling II':'No Ceiling',section+' · '+(active+1)+' of 11'+(more?' · More options':''),
      nav('Player editor',Object.entries(creator).map(([key,label])=>[['creator',key],label]),active,state==='hover-category'?3:-1)+info+
      `<fieldset class="panel local-options" ${busy?'disabled':''}><legend class="sr-only">${section}</legend>${controls[tab]().join('')}</fieldset>`+
      group(busy?waiting('Saving'):state==='invalid'||exceeded?cta(exceeded?'local-creator-skills':'local-entry-nick','Fix details'):
        cta(['creator','success'],state==='edit'?'Keep it':'Send them out'),link(['creator','rolled'],'Surprise me','btn',state==='hover-random'?'data-state="hover"':''),
        jump('default','Undo'),link(state==='edit'?'local-discard-edit':'local-discard-new','Leave')),
      {art:slug||'local-creator-body',note:compactNote||'The preview shows a saved pose. Changes to one control within 900 ms share one undo step. The game keeps up to 60 edits.'})
  }

  if (id==='player-entry') {
    const key = ({invalid:'default','invalid-number':'number',edge:'bio'})[state]|| (entries[state]?state:'default')
    const [prompt,initial,max,parent,required] = entries[key]
    const number = key==='number', wrong = state.startsWith('invalid')
    const error = number?'Use one or two digits.':'Enter a nickname, up to 14 characters.'
    const value = wrong?number?'284':'':state==='edge'?(custom.bio+' '+custom.bio+' '+custom.bio).slice(0,max):initial
    const attributes = `id="entry" class="input" maxlength="${max}" data-room-input aria-describedby="entry-help${wrong?' entry-error':''}"
      ${required?'required':''} ${wrong?'aria-invalid="true"':busy?'readonly':'autofocus'} ${number?'inputmode="numeric" pattern="[0-9]{0,2}"':''}`
    const destination = key==='tape'?'local-accessory':href('creator',parent)
    const target = key==='tape'?href(destination):destination
    const keys = [...(number?'1234567890':"1234567890QWERTYUIOPASDFGHJKLZXCVBNM.-'"),...(!number?['Space']:[]),'Delete']
    return modal(prompt,'No Ceiling · '+creator[parent],
      `<form id="local-entry" class="flow" action="${target}" data-next="${target}">
        ${wrong?invalid('entry',error):''}<label class="field" for="entry">${e(prompt)}${required?' · Required':''}</label>
        ${max>32?`<textarea ${attributes} rows="4">${e(value)}</textarea>`:`<input ${attributes} value="${e(value)}">`}
        ${wrong?`<p class="field__error" id="entry-error">${error}</p>`:''}
        <p class="field__help" id="entry-help">${max} characters maximum · <output data-room-count>${Math.max(0,max-value.length)}</output> left</p>
        <fieldset class="local-keys ${number?'local-keys--numbers':''}" ${busy?'disabled':''}><legend class="sr-only">On-screen keyboard</legend>
          ${keys.map(k=>`<button type="button" data-room-key="${e(k)}">${e(k)}</button>`).join('')}</fieldset>
      </form>`,
      group(`<a href="${target}" class="btn">Never mind</a>`,busy?waiting('Keeping change'):'<button class="btn btn--primary" type="submit" form="local-entry">Keep change</button>'),
      screens.find(s=>s.id==='creator').states[parent],'Use the physical or on-screen keyboard. The preview retains sample data when another page opens.')
  }

  if (id==='knack'||id==='accessory') {
    const ability = id==='knack'
    const list = Object.values(perks).sort((a,b)=>a.name===perks.heavy_load.name?-1:b.name===perks.heavy_load.name?1:0)
    if (state==='scroll') list.reverse()
    return modal(ability?'Choose a knack':'Left tape',ability?'One ability per player · 30 available':'Hands · No Ceiling',
      ability?`<fieldset class="local-options" ${busy?'disabled':''}><legend class="sr-only">Knacks</legend>${list.map((p,i)=>
        `<label class="local-knack"><input type="radio" name="ability" ${p===perks.heavy_load?'checked':''} ${!i?'autofocus':''}>
        <span><b>${e(p.name)}</b><small>${e(p.text)}</small></span></label>`).join('')}</fieldset>`:
        `<div class="flow">${editLink('tape','Written on it')}${palette('Mostly',0)}${palette('A bit of',3)}</div>`,
      group(busy?waiting('Applying'):cta(ability?'local-creator-moves':'local-creator-extras',ability?'Use this knack':'Keep tape')),
      ability?'local-creator-moves':'local-creator-extras')
  }
  if (['remove-player','discard-player','reset-city'].includes(id)) {
    const confirm = state==='confirm'
    const [heading,detail,loss,safe,back,action,target] = {
      'remove-player':['Goodbye, No Ceiling?','Removing Bix Okonjo frees one custom place.',confirm?
        'No Ceiling is in your Afterhours squad. Removing this player also ends the run. Other players and career totals stay safe.':
        'The saved player and their design will be deleted. Career totals stay safe.','Keep No Ceiling','local-custom','Let go',['locker','removed']],
      'discard-player':['Not finished?',confirm?'Leave this edit?':'Leave the new player behind?',confirm?'Changes since you opened the editor will be lost. The saved player stays unchanged.':
        'No Ceiling will not be added to your roster.','Keep editing',confirm?'local-edit':'local-creator-name','Discard changes','local-people'],
      'reset-city':['Everything off?','Start another Afterhours run?',confirm?'All ten lights and four squad places will be cleared. Your custom players and career numbers stay with you.':
        'Your crew goes home and the city goes dark. Your Locker and career numbers stay safe.','Leave it on',confirm?'local-complete':'local-city','Pull the plug','local-squad']
    }[id]
    return modal(heading,detail,message('This cannot be undone.',loss,'warning')+
      (state==='failed'?message('Could not update the roster.','No Ceiling is still here. Try again or keep the player.','danger'):''),
      group(link(back,safe,'btn btn--primary','autofocus'),busy?waiting('Updating'):link(target,action,'btn btn--danger')),back)
  }


  if (id==='squad') {
    const ready = ['ready','submitting','success'].includes(state)
    const picked = ready?['cannonball','turnstile','antenna']:['invalid','selected'].includes(state)?['cannonball']:[]
    const status = state==='invalid'?invalid('roster','Pick no more than one built-in player per crew.'):
      state==='empty'?message('Start your first run.','No starters yet. Choose three from the opening crews or your own players.'):
      state==='success'?message('Your three are in.','The Deep End, The Underline and Nine Clouds are open.','success'):''
    return view('Afterhours','The city cuts the court lights at ten. Ten blocks, ten crews, one breaker.',
      split(status+`<fieldset class="panel flow" id="roster" ${busy?'disabled':''} ${state==='invalid'?'aria-invalid="true" aria-describedby="crew-rule"':''}>
        <legend>${picked.length} of 3 starters</legend>
        <p id="crew-rule" class="muted">One player per crew. Custom players can join any lineup.</p>
        ${wall({pool:crews.slice(0,3),selected:picked,multi:true,includeCustom:true,blocked:picked.length?['lanes','whistle']:[]})}
        ${select('City difficulty',['Rookie','Regular','Ringer','Nightmare'],'Regular')}</fieldset>`+
        group(busy?waiting('Saving lineup'):ready?cta('local-city','Hit the street'):cta(picked.length?'local-squad-ready':'local-squad-one',picked.length?'Finish lineup':'Choose a starter'),
          link('local-creator-body','Somebody new'),picked.length&&link('local-squad','Take it back')),
        card(people.turnstile,'local-squad')),{note:compactNote||'The roster locks teammates as soon as one built-in player is chosen. A fresh run begins at Regular difficulty.'})
  }

  if (id==='city') {
    const selected = ['crown','locked','complete'].includes(state)?venues.crown:
      state==='second'?venues.pier:state==='third'?venues.icebox:venues[state]||venues.deepend
    const index = courts.indexOf(selected)
    const count = ({crown:9,locked:0,complete:10,second:2,third:4,lit:1,record:4})[state] ?? (index>=6?4:index>=3?2:0)
    const wins = [0,1,3,4,6,7,2,5,8,9].slice(0,count)
    const unlocked = i => i===9?count===9||count===10:i>=6?count>=4:i>=3?count>=2:true
    const lit = wins.includes(index)
    const map = courts.map((c,i)=>`<a class="local-pin" href="${href('city',i===0?(count?'lit':'default'):unlocked(i)?c.id:'locked')}"
      ${i===index?'aria-current="page"':''}>
      ${place(c)}<span><b>${e(c.name)}</b><small>${wins.includes(i)?'● Lit':unlocked(i)?'○ Open':'× Locked'}</small></span></a>`).join('')
    const target = index<3?11:index<6?15:21
    const crew = teams[selected.crew]
    return view(state==='complete'?'City lit':'Afterhours',`${count} of 10 blocks lit · Regular · ${index===9?'The last block':'District '+(Math.floor(index/3)+1)}`,
      split(`<progress class="local-progress" value="${count}" max="10" aria-label="Blocks lit"></progress>
        ${['second','third'].includes(state)?message(state==='second'?'District 2 is open.':'District 3 is open.','Three more crews are ready to play.','success'):''}
        ${state==='empty'?message('All ten blocks are dark.','Win at two opening courts to reach the next district.'):''}
        <nav aria-label="City blocks" class="local-map">${map}</nav>
        ${group(link('local-reset','Start over'),link('menu-afterhours','Main menu'))}`,
        `<section class="local-feature">${place(selected)}<div class="flow">
        <p class="eyebrow">${e(crew.name)} · ${lit?'Power on':unlocked(index)?'Dark':'Locked'}</p>
        <h2 class="display">${e(selected.name)}</h2><p>${e(selected.time)} · ${e(selected.place)}</p>
        <p class="tag">${e(crew.tagline)}</p>
        ${unlocked(index)?`<p><b>First to ${target} · ${index<3?'Rookie':index===9?'Ringer':'Regular'}</b></p>
          <p>${e(selected.rule.name)} · ${e(selected.rule.text)}</p>`:
          message('No power.','The Crown opens when the other nine blocks are lit.','warning')}
        ${group(unlocked(index)?cta(lit?'local-reserve':'local-challenge',lit?'Run it back':'Walk over'):cta('local-city','Find an open block'),
          lit&&link('local-recruit','Recruit'))}</div></section>`),
      {note:'Two wins in a district open the next three blocks. The Crown needs all nine wins. The map preserves the opening order on narrow screens.'})
  }

  if (id==='recruit') {
    const decline = state==='decline', player=state==='whistle'?people.whistle:people.lanes
    if (state==='empty') return view('One per crew','This block is lit.',message('Lanes already joined you.','The Lifeguards can only send one recruit.')+group(cta('local-reserve','Review the bench')))
    return view('That block is lit',state==='record'?'The Deep End · Choose a recruit for the next block.':'One of them would rather win with you than lose to you twice.',
      split(nav('Recruit',[['local-recruit','Lanes'],[['recruit','whistle'],'Whistle'],['local-nobody','Nobody']],decline?2:player===people.lanes?0:1)+
        (state==='success'?message('Lanes joined the bench.','Pick a starter to sit before your next game.','success'):
        decline?message('Walk alone.','Come back to this block to recruit later.'):
        `<p class="tag">${e(player.quote)}</p>`)+
        group(cta(decline?'local-lit':state==='success'?'local-reserve':['recruit','success'],decline?'Walk alone':state==='success'?'Set your three':'Bring them along'),
          link('local-city','City map')),decline?place(venues.deepend):card(player,player===people.lanes?'local-recruit':null)))
  }

  if (id==='ending') {
    const totals = state==='totals'||compact, night=state==='night'
    return view(totals?'The lights stay on':night?'At ten o’clock':'The key','Afterhours · 10 of 10 blocks lit',
      `<section class="local-ending flow">${place(venues.crown)}
        <p class="tag">${totals?'Cannonball, Lanes and Antenna. Four in the crew, 197 points, 67 dunks, one electricity bill.':
          night?'At ten o’clock that night nothing happened. People came out to look at it.':
          'It sticks a little. You have to lean on it. Go on. They’re all looking up.'}</p>
        ${!totals&&!night?'<p>He takes the chain off over his head. It’s a small key for such a big switch.</p>':''}
        ${group(cta(totals?'local-complete':night?'local-ending-totals':'local-ending-night',totals?'Back to the city':'Go on'))}
      </section>`,{note:compactNote})
  }
  throw Error('Unknown local mock '+id)
}

const previews = Object.fromEntries([...roster,custom].map(a=>[a.id,{
  name:a.name,nick:a.nick,from:a.from,stats:Object.keys(ratings).map(key=>a.stats[key]),
  label:[teams[a.crew].name,a.pos,a.body.height.toFixed(2)+' m',a.hand==='R'?'Righty':'Lefty'].join(' · '),
  knack:perks[a.perk].name,effect:perks[a.perk].text,
  trick:a===custom?'Pendulum':tricks.find(m=>m.id===a.sigTrick).name,
  dunk:a===custom?'Reverse':dunks.find(m=>m.id===a.sigDunk).name
}]))
export const script = `
const players=${JSON.stringify(previews)}
document.addEventListener('change',event=>{
  const input=event.target
  if(!input.matches('.local-tile input[name=athlete]')) return
  const wall=input.closest('.local-wall')
  wall.querySelectorAll('[data-state]').forEach(tile=>tile.removeAttribute('data-state'))
  const squad=input.closest('#roster')
  if(squad) {
    const n=wall.querySelectorAll('input:checked').length
    squad.querySelector('legend').textContent=n+' of 3 starters'
    for (const option of wall.querySelectorAll('input')) {
      option.disabled=!option.checked&&(n>=3||!!option.closest('section').querySelector('input:checked'))
      const label=option.closest('label').lastElementChild
      label.textContent=players[option.value].nick+(option.checked?' · Picked':option.disabled?' · Taken':'')
    }
  }
  const card=wall.closest('.local-split')?.querySelector('.local-card')
  const a=players[input.value]
  if(!input.checked||!card||!a)return
  card.querySelector('.local-card__photo').firstElementChild.replaceWith(input.closest('label').querySelector('.local-avatar').cloneNode(true))
  card.querySelector('h2').textContent=a.nick
  card.querySelector('.eyebrow').textContent=a.label
  card.querySelector('strong').textContent=a.name
  card.querySelector('.muted').textContent='· '+a.from
  card.querySelectorAll('meter').forEach((m,i)=>{m.value=a.stats[i];m.nextSibling.textContent=a.stats[i]})
  card.querySelector('.local-perk strong').textContent=a.knack
  card.querySelector('.local-perk p').textContent=a.effect
  card.querySelector('.local-card__text>p').textContent='Trick · '+a.trick+' / Dunk · '+a.dunk
  const link=card.querySelector('a')
  const target=input.value==='turnstile'?'default':input.value==='ceiling'?'custom':input.value
  link.href=new URL(target+'.html',link.href)
})
document.addEventListener('input',event=>{
  const input=event.target
  if (input.matches('.local-slider input')) {
    input.nextElementSibling.textContent=input.value
    if(input.hasAttribute('data-rating')) {
      const sum=Array.from(input.closest('fieldset').querySelectorAll('[data-rating]')).reduce((n,e)=>n+Number(e.value),0)
      const target=input.closest('fieldset').querySelector('[data-budget]')
      target.textContent=sum+' / 640 · '+(sum>640?(sum-640)+' over the limit':(640-sum)+' left')
      const save=document.querySelector('.game-content .actions .btn--primary')
      if(save&&document.body.dataset.variant==='skills'){
        if(sum>640){save.dataset.save=save.href||save.dataset.save;save.removeAttribute('href');save.setAttribute('aria-disabled','true')}
        else if(save.dataset.save){save.href=save.dataset.save;save.removeAttribute('aria-disabled')}
      }
    }
  }
  if (input.hasAttribute('data-practice-court')) {
    const images=input.closest('.panel').querySelectorAll('.local-practice img')
    images.forEach((image,i)=>image.hidden=i!==input.selectedIndex)
  }
})
`


export const tokens = `
  --local-preview: 19rem;
  --local-face: 6rem;
  --local-portrait: 29rem;
  --local-lane: 15rem;
  --local-column: 10rem;
  --local-card: 38rem;
  --local-brown: #985a33;
  --local-dark-brown: #512f25;
  --local-gold: #ffd25c;
`

export const css = `
/* Local play, scouting cards and the Locker */
.local-game .game-content > * + * { margin-block-start:var(--space-5) }
.local-game :where(p,blockquote,dl,dd,h2,h3,ul,ol),.local-options,.local-swatches,.local-keys { margin:0 }
.local-game :where(fieldset,div,section,a,details),.local-options,.local-swatches,.local-keys { min-width:0;overflow-wrap:anywhere }
.local-game input,.local-options input,.local-progress { accent-color:var(--color-accent) }
.local-split,.local-wall,.local-map,.local-numbers,.local-order,.local-options { display:grid;align-items:start;gap:var(--space-4);grid-template-columns:minmax(0,1fr) }
.local-split { gap:var(--space-6) }
.local-nav { display:flex;align-items:center;flex-wrap:wrap;gap:var(--space-2) }
.local-nav__item,.local-keys button { display:inline-flex;justify-content:center;align-items:center;min-height:var(--target-comfortable);padding:var(--space-2) var(--space-3);background:var(--color-bg-surface);color:var(--color-fg-default);border:var(--line) solid var(--color-border-default);border-radius:var(--radius-sm);font-weight:700;text-decoration:none }
.local-nav__item[aria-current],.local-nav__item:is(:hover,[data-state=hover]),.local-keys button:is(:hover,:active) { background:var(--color-accent);color:var(--color-fg-on-accent);border-color:var(--color-accent) }
.local-nav__item[aria-current] { text-decoration:underline;text-underline-offset:var(--space-1) }
.local-status,.local-perk { display:grid;gap:var(--space-1);padding:var(--space-3) var(--space-4);background:var(--color-accent-subtle);color:var(--color-fg-default);border-inline-start:var(--space-1) solid var(--color-accent) }
.local-status--danger { background:var(--color-danger-bg);color:var(--color-danger-fg);border-color:var(--color-danger-solid) }
.local-status--warning { background:var(--color-warning-bg);color:var(--color-warning-fg);border-color:var(--color-warning-border) }
.local-status--success { background:var(--color-success-bg);color:var(--color-success-fg);border-color:var(--color-success-border) }
.local-status a { color:inherit;text-decoration:underline }
.local-card,.local-feature,.local-trio,.local-crew { background:var(--color-bg-surface);border:var(--line) solid var(--color-border-default);border-radius:var(--radius-md);box-shadow:var(--shadow-1) }
.local-card__text,.local-feature>div,.local-trio,.local-crew { padding:var(--space-4) }
.local-card__photo { position:relative;isolation:isolate;background:radial-gradient(ellipse,var(--color-accent),var(--ink));border-radius:var(--radius-md) var(--radius-md) 0 0;text-align:center;overflow:hidden }
.local-card__photo::after { position:absolute;inset:50% 0 0;background:linear-gradient(transparent,var(--ink));content:"";z-index:1 }
.local-card__photo img { display:block;width:100%;height:auto;max-height:var(--local-portrait);object-fit:cover }
.local-card__photo img.local-avatar { height:var(--local-preview);object-fit:contain;background:none }
.local-card__photo .display { position:absolute;inset:auto 0 var(--space-3);color:var(--chalk);font-size:var(--font-size-4xl);z-index:2 }
.local-ratings,.local-numbers { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-2) var(--space-4);font-variant-numeric:tabular-nums }
.local-ratings dt { font-size:var(--font-size-sm);color:var(--color-fg-muted) }
.local-ratings dd { display:flex;align-items:center;gap:var(--space-2);font-weight:800 }
.local-ratings meter { flex:1;width:100%;min-width:0 }
.local-ratings meter::-webkit-meter-optimum-value { background:var(--color-accent) }
.local-numbers div { padding:var(--space-4);border-top:var(--space-1) solid var(--hot);background:var(--color-bg-surface);height:100% }
.local-numbers dd { font-size:var(--font-size-5xl);text-align:right }
.local-wall { grid-template-columns:repeat(auto-fit,minmax(min(100%,var(--local-lane)),1fr)) }
.local-wall section>div,.local-trio>div { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-1);margin-top:var(--space-2) }
.local-tile,.local-pin,.local-strip { background:var(--ink);color:var(--chalk);text-decoration:none;display:grid;position:relative;align-items:start;cursor:pointer;border:var(--stroke) solid transparent;border-radius:var(--radius-sm);overflow-wrap:anywhere;font-weight:800 }
.local-tile { align-content:end;text-align:center;line-height:var(--line-height-tight);font-stretch:68%;font-size:var(--font-size-sm);background:radial-gradient(ellipse at top,var(--palette-gray-700),var(--ink));padding:var(--space-1) }
.local-avatar { width:100%;height:var(--local-face);object-fit:contain;object-position:bottom }
.local-avatar--fallback { display:grid;place-items:center;font-size:var(--font-size-3xl);font-style:italic }
.local-tile input { position:absolute;inset:var(--space-1) auto auto var(--space-1);margin:0;width:var(--target-min);height:var(--target-min) }
.local-tile:has(:disabled) { opacity:.6;cursor:default }
.local-game :is(.local-tile,.local-strip,.local-pin):is(:hover,:focus-within,[data-state],[aria-current],:has(:checked)),.local-options .local-tile:has(:checked) { border-color:var(--hot);color:var(--chalk);box-shadow:var(--shadow-2) }
.local-game [data-state=focus],.local-tile:focus-within { outline:var(--stroke) solid var(--color-focus-ring);outline-offset:var(--stroke) }
.local-trio { border-top:var(--space-1) solid var(--hot) }
.local-trio--cold { border-color:var(--cold) }
.local-seats,.local-order { list-style:none;padding:0 }
.local-seats li,.local-pick,.local-line { display:flex;gap:var(--space-3);justify-content:space-between;align-items:center;padding-block:var(--space-3);border-bottom:var(--line) solid var(--color-border-default) }
.local-seats small,.local-pick b,.local-knack small,.local-pin small { display:block }
.local-pick img { width:var(--space-16) }
.local-order { grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-1) }
.local-order li { padding:var(--space-2);border-top:var(--space-1) solid var(--hot);font-size:var(--font-size-sm);font-weight:700;background:var(--color-bg-surface) }
.local-order li:is(:nth-child(2),:nth-child(3),:nth-child(6)) { border-color:var(--cold) }
.local-order li[aria-current] { background:var(--color-accent);color:var(--color-fg-on-accent) }
.local-match { width:100%;text-align:center;border-collapse:collapse;font-variant-numeric:tabular-nums }
.local-match tr { border-bottom:var(--line) solid var(--color-border-default) }
.local-match td,.local-match th,.local-match caption { padding:var(--space-2) }
.local-match td { font-weight:900;font-size:var(--font-size-xl);background:var(--color-bg-surface) }
.local-match caption { text-align:start;font-weight:700 }
.local-strips,.local-map { display:grid;gap:var(--space-2);grid-template-columns:repeat(2,minmax(0,1fr)) }
.local-court,.local-lesson img,.local-practice img { width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:var(--radius-sm) }
.local-strip,.local-pin { min-height:var(--space-20);padding:var(--space-2);align-content:end;isolation:isolate;overflow:hidden }
.local-strip img,.local-pin img { width:100%;height:100%;position:absolute;inset:0;z-index:-2 }
.local-strip::before,.local-pin::before { content:"";position:absolute;inset:0;background:linear-gradient(transparent,var(--ink) 90%);z-index:-1 }
.local-strip span,.local-pin span { background:var(--ink);padding:var(--space-1);justify-self:start;font-stretch:80% }
.local-strip[aria-current],.local-pin[aria-current] { text-decoration:underline }
.local-strip--wild { background:repeating-linear-gradient(-45deg,var(--ink),var(--palette-gray-800) var(--space-2)) }
.local-progress { width:100%;height:var(--space-4) }
.local-ending { max-width:var(--local-card);margin-inline:auto;text-align:center }
.local-ending .actions { justify-content:center }
.local-ending .tag { font-size:var(--font-size-3xl) }
.local-crew summary,.local-move summary { padding-block:var(--space-3);cursor:pointer;min-height:var(--target-comfortable) }
.local-move summary span { display:inline-flex;gap:var(--space-1);flex-wrap:wrap;align-items:center;margin-inline-start:var(--space-2) }
.local-move,.local-knack { border-bottom:var(--line) solid var(--color-border-default) }
.local-move>div { padding:var(--space-3);background:var(--color-accent-subtle) }
.local-door { background:var(--color-bg-surface);color:var(--color-fg-default);display:grid;gap:var(--space-2);padding:var(--space-5);border-inline-start:var(--space-1) solid var(--cold);text-decoration:none }
.local-door:first-child,.local-door:hover { border-color:var(--ink);background:var(--color-accent);color:var(--color-fg-on-accent) }
.local-options { gap:var(--space-3) }
.local-options:not(.panel),.local-swatches,.local-keys { border:0;padding:0 }
.local-field,.local-slider { display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:center;gap:var(--space-2);font-weight:650 }
.local-slider { grid-template-columns:minmax(0,2fr) minmax(0,3fr) var(--space-8) }
.local-slider output { text-align:end;font-variant-numeric:tabular-nums }
.local-slider input { width:100%;margin:0;min-height:var(--target-min) }
.local-knack { display:flex;align-items:start;gap:var(--space-3);padding:var(--space-2) }
.local-line { display:block;overflow-wrap:anywhere }
.local-keys { display:grid;gap:var(--space-1);grid-template-columns:repeat(7,minmax(0,1fr)) }
.local-keys--numbers { grid-template-columns:repeat(3,minmax(0,1fr)) }
.local-keys button { padding:0;cursor:pointer }
.local-keys button:is([data-room-key=Space],[data-room-key=Delete]) { grid-column:span 2;font-size:var(--font-size-sm) }
.local-swatches { display:flex;flex-wrap:wrap;gap:var(--space-2) }
.local-swatches legend { margin-bottom:var(--space-1);font-weight:700 }
.local-swatch { display:grid;place-items:center;width:var(--space-8);height:var(--space-8);border-radius:var(--radius-full);background:var(--swatch);border:var(--line) solid var(--color-border-strong);cursor:pointer }
.local-swatch input { margin:0;opacity:0;cursor:pointer }
.local-swatch:has(:checked) input { opacity:1 }
.local-swatch:is(:focus-within,:hover,[data-state=hover],:has(:checked)) { outline:var(--stroke) solid var(--color-focus-ring);outline-offset:var(--stroke) }
${['chalk','ink','hot','cold','palette-red-500','local-gold','local-brown','local-dark-brown'].map((name,i)=>`.local-swatch--${i}{--swatch:var(--${name})}`).join('\n')}
.local-skeleton-line { height:var(--space-8);width:65% }
.local-skeleton-row { height:var(--space-16) }
.local-skeleton-roster { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-2) }
.local-skeleton-face { height:var(--local-face) }
.local-skeleton-poster { height:var(--local-preview) }
@media (max-width:47.999rem) {
  body[data-view="creator"] .local-game.with-art { display:flex;flex-direction:column }
  body[data-view="creator"] .local-game .scene { display:block;position:static;order:1;z-index:auto;mask-image:none;height:var(--local-lane);object-fit:cover;object-position:78% 44% }
  body[data-view="creator"] .local-game .game-content { order:2 }
}
@media (min-width:48rem) {
  .local-split { grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) }
  .local-order { grid-template-columns:repeat(6,minmax(0,1fr)) }
  .local-numbers { grid-template-columns:repeat(4,minmax(0,1fr)) }
}
@media (min-width:64rem) {
  .local-strips,.local-map { grid-template-columns:repeat(3,minmax(0,1fr)) }
  .local-strip,.local-pin { min-height:var(--local-face) }
  .local-card__text { padding:var(--space-5) }
}
`
