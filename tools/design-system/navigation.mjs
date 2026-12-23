// Navigation, content layout and overlays. Every sample is independent so that
// adjacent themes and forced-state specimens can run on the same page.
const nav = 'Navigation'
const layers = 'Containers and overlays'
const ordinary = ['default', 'hover', 'focus', 'active', 'disabled']
const ring = '--color-focus-ring|--color-bg-surface'
const text = '--color-fg-default|--color-bg-surface'
const link = '--color-fg-link|--color-bg-surface'
const mark = '--color-fg-accent|--color-accent-subtle'
const raised = '--color-fg-default|--color-bg-surface-raised'
const regularKeys = [['Tab / Shift+Tab','Move between available links in reading order.'],['Enter','Follow the focused link.']]
const modalKeys = [['Enter / Space','Open the panel or activate a focused button.'],['Tab / Shift+Tab','Cycle through the modal controls in either direction.'],['Escape','Dismiss the panel and return to its opener.']]
const url = path => '../../mocks/' + path + '.html'
const page = id => 'pages/' + (id.includes('/') ? id : id + '/default')
const force = s => ['hover','focus','active'].includes(s) ? ` data-state="${s}"` : ''
const locked = s => s === 'disabled' ? ' disabled' : ''
const current = s => s ? ' aria-current="page"' : ''
function route(id, label, state='', extra='', cls='') {
  const destination = state === 'disabled' ? 'role="link" aria-disabled="true"' : `href="${url(page(id))}"`
  return `<a class="${cls}" ${destination}${force(state)}${extra}>${label}</a>`
}
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="${path}"/></svg>`
const ball = icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2v20M5 5q8 7 0 14M19 5q-8 7 0 14')
const person = icon('M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 8 0 0 1 16 0')
const room = icon('M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6')
const warning = icon('M12 3 2 21h20ZM12 9v5M12 16v2')
const tipKeys = [['Tab','Focus the control to reveal its description.'],['Escape','Hide the tip without moving focus.']]
const oneSize = 'One size. '
const quick = 'Use the fast color transition for hover. Reduced motion removes the transition.'

function top(v,s,z,u) {
  const compact = v === 'Compact', search = v === 'With search'
  const open = s==='expanded'
  const others = `<nav aria-label="Game modes" class="kit-top__more" id="${u}-more"${open?'':' hidden'}>
    ${route('sides','Pick-up')}${route('gym','Open Gym')}${route('locker','Locker')}${route('settings','Settings')}
  </nav>`
  const action = search ? `<form role="search" action="${url(page('search/selected'))}">
    <label class="sr-only" for="${u}-q">Player, crew or court</label>
    <input type="search" id="${u}-q" name="q" class="input" value="Express" required>
    <button class="btn" type="submit">Find</button></form>` :
    compact ? '' : v === 'With tabs' ? `<nav aria-label="Locker views">${route('locker','Players','',current(true))}${route('locker/crews','Crews')}</nav>` :
      route('account','My profile')
  return `<header class="mast kit-top">
    ${route('menu','Rimlight','',' aria-label="RIMLIGHT main menu"','display')}
    ${action}
    <button type="button" class="btn" data-kit-menu aria-expanded="${open}" aria-controls="${u}-more"${locked(s)}${force(s)}>Modes</button>${others}
  </header>`
}
function side(v,s,z,u) {
  const icons = v==='Icon rail'
  const folded = v==='Collapsible'
  const entries = [['sides','Pick-up',ball],['online','Online',room],['locker','Locker',person]]
  const controls = entries.map(([id,label,glyph],i)=>{
    const count = v==='With badges'&&i===1 ? '<span aria-label="2 open rooms" class="badge">2 open</span>' : ''
    return route(id, icons ? glyph : label + count, !i&&!folded ? s : '',
      current(i===(s==='current'?1:2)) + (icons ? ` title="${label}" aria-label="${label}"` : ''),'nav-link')
  }).join('')
  const list = folded ? `<details${s==='expanded'||s==='current'?' open':''}>
    <summary class="kit-summary"${force(s)}${s==='disabled'?' aria-disabled="true" tabindex="-1"':''}>Play</summary>${controls}</details>` :
    `${icons?'':'<b class="sidebar__group">Play</b>'}${controls}`
  return `<nav class="sidebar kit-side${icons?' kit-side--icons':''}" aria-label="Player sections" data-open="true">${list}
    ${!icons?'<b class="sidebar__group">Profile</b>'+route('settings','Settings','','','nav-link'):''}
    </nav>`
}
function tabs(v,s,z,u) {
  const options = v==='Scrollable' ? [['Move','Walk or sprint up the court.'],['Shoot','Release at the top of the jump.'],['Finish','Sprint toward the rim.'],['Pass','Point toward a teammate.'],['Tricks','Change direction for a new trick.'],['Defense','Keep your body between the shooter and the rim.']] :
    [['Players','Cannonball · Lanes · Whistle'],['Crews','Lifeguards · Third Rail'],['Numbers','21–18 · Lifeguards win']]
  const selected = s==='selected'?1:0
  const count = ['30','10','1']
  return `<div class="kit-tabs kit-tabs--${z}${v==='Pill'?' kit-tabs--pill':''}">
    <div class="tabs" role="tablist" aria-label="${v==='Scrollable'?'Move categories':'Locker'}">
      ${options.map(([name],i)=>`<button type="button" id="${u}-tab${i}" role="tab" aria-controls="${u}-panel${i}" class="tab" aria-selected="${selected===i}" tabindex="${selected===i?'0':'-1'}"${i===1?locked(s)+force(s):''}>${name}${v==='With counts'?`<span class="badge">${count[i]}</span>`:''}</button>`).join('')}
    </div>
    ${options.map(([,copy],i)=>`<div role="tabpanel" id="${u}-panel${i}" aria-labelledby="${u}-tab${i}" tabindex="0"${selected===i?'':' hidden'}>${copy}</div>`).join('')}
  </div>`
}
function trail(v,s) {
  const collapsed = v==='Collapsed'
  return `<nav class="kit-crumb" aria-label="Breadcrumb"><ol class="breadcrumb">
    <li>${collapsed ? `<details${s==='expanded'?' open':''}><summary class="kit-summary" aria-label="Earlier pages"${force(s)}${s==='disabled'?' aria-disabled="true" tabindex="-1"':''}>…</summary>${route('menu','Menu')}</details>` : route('menu','Menu',s)}</li>
    <li>${route('locker','Locker')}</li>
    <li aria-current="page">${s==='current'?'Lanes':'Cannonball'}</li>
  </ol></nav>`
}
const chapters=['Getting around','Shooting','At the rim','Passing','Tricks','Without the ball','Defense','Specials','Around the game']
function pager(v,s,z,u) {
  const n = s==='disabled' ? 1 : s==='current'?3:2
  const numbered = v!=='Previous and next'
  const entry = (target,label,example=false) => `<button type="button" data-kit-to="${target}"${current(target===n && typeof label==='number')}${target<1||target>3?' disabled':''}${example?force(s):''}>${label}</button>`
  return `<nav aria-label="Pagination" class="kit-pager">
    <div class="pagination">${entry(n-1,'Previous',true)}${numbered?[1,2,3].map(p=>entry(p,p)).join(''):''}${entry(n+1,'Next')}</div>
    ${v==='With page size'?`<label for="${u}-size">Chapters per page</label><select class="input" id="${u}-size"><option>3</option><option>5</option><option>9</option></select>`:''}
    <p aria-live="polite" data-kit-page="${n}">Page ${n} of 3 · ${chapters.slice((n-1)*3,n*3).join(' · ')}</p>
  </nav>`
}

export const components = [
  {
    id:'top-bar',title:'Top bar',group:nav,
    lead:'Keep the route back to the game menu within reach while players browse.',
    overview:'Use the masthead on setup, profile and settings pages. On the court the score needs the top edge, so Pause carries the exit instead.',
    parts:[['Wordmark','Links to the main menu.'],['Local action','Search, profile or the active locker section.'],['Modes','Reveals other places to play.']],
    variants:[['With search','Find a player or court by name.'],['With actions','Offer one profile route.'],['With tabs','Switch between linked Locker pages.'],['Compact','Show only the brand and Modes.']],
    sizes:[],size:oneSize+'The mast starts at the shared header height and grows when the search form wraps.',
    states:[...ordinary,'expanded'],render:top,
    responsive:'Keep the compact header on phones. Let search take a new row. Show the full list of game modes on wide screens.',
    theme:'Ink keeps the mast distinct in both themes. Chalk labels and an underlined hot mark identify the current route.',
    role:'A header contains labelled navigation and a disclosure button with aria-controls and aria-expanded.',
    keys:[...regularKeys,['Enter / Space','Toggle Modes.'],['Escape','Close Modes and focus its button.']],
    focus:'Tab into the revealed links after Modes. Use the sky ring on the dark mast.',
    label:'Give the wordmark the destination RIMLIGHT main menu. Give search its own input label.',
    motion:'The mode row opens in place without moving the page focus.',touch:'Give every link and the Modes control a comfortable target.',
    content:'Use the same short names as the title menu, including the hyphen in Pick-up.',
    contrast:['--hot|--ink','--chalk|--ink','--cold|--ink'],tips:[['Show Locker and its current section.','Repeat the player name in every menu entry.'],['Keep Modes beside the brand on phones.','Drop the only path back to Pick-up.']],
    tokens:['--ink','--chalk','--hot','--cold','--layout-topbar-height','--target-comfortable'],
    api:[['.mast.kit-top','Position the brand and actions.'],['[data-kit-menu]','Reference a unique list with aria-controls.']],
    sources:['pages/locker/default','pages/search/default','pages/settings/default'],
    drift:'The mocks hide mast links on small screens. The compact disclosure makes these destinations available without returning to Menu first.',
  },
  {
    id:'sidebar',title:'Sidebar navigation',group:nav,
    lead:'Keep related activities visible when a setup flow spans multiple pages.',
    overview:'Group play and profile destinations along the side of a wide shell. Use the compact mode switcher on short pages.',
    parts:[['Group','Names the family of routes.'],['Route','Links to a single activity.'],['Current marker','Underlines the active page.'],['Count','Adds open-room availability.']],
    variants:[['Grouped','Separate Play from Profile.'],['Collapsible','Fold the play group behind a summary.'],['With badges','Include a room count.'],['Icon rail','Reserve a narrow strip for familiar destinations.']],
    sizes:[],size:oneSize+'Use the sidebar width token for labels. The rail keeps one comfortable target per icon.',
    states:[...ordinary,'current','expanded'],render:side,
    responsive:'Below the laptop breakpoint put the list inside a navigation drawer. Keep it beside content at 64rem and wider.',
    theme:'Use the surface role, accent tint and a current-page underline. Icons inherit the link color.',
    role:'Use a labelled nav with page links and native details for optional groups.',
    keys:[...regularKeys,['Space / Enter','Expand or collapse a focused summary.']],
    focus:'A closed group removes its links from the tab order. Keep focus on the summary when folding.',
    label:'Pair every icon with an accessible route name. Count labels include the unit and availability.',
    motion:quick,touch:'Keep each row at least 44 CSS pixels high and offer labels on touch screens.',
    content:'Label destinations with the activity or section name. Use a badge only when the count changes a decision.',
    contrast:[text,mark,ring],tips:[['Mark Locker as current on player pages.','Mark every visited route as current.'],['Say 2 open rooms.','Leave an unexplained number beside Online.']],
    tokens:['--layout-sidebar-width','--color-accent-subtle','--target-comfortable','--color-fg-accent'],
    api:[['.sidebar.kit-side','Render the route list within a shell or drawer.'],['aria-current="page"','Mark the current route once.']],
    sources:['pages/menu/default','pages/locker/default','pages/online/default'],
    drift:'The persistent sidebar is a core addition. It reuses menu destinations and the room count from Online.',
  },
  {
    id:'tabs',title:'Tabs',group:nav,
    lead:'Switch between views that share a heading, filter and selection.',
    overview:'Use tabs for panels available in memory. Keep ordinary links for separate routes such as the nine move guide chapters.',
    parts:[['Tab list','Groups related views.'],['Selected tab','Names the panel and owns the tab stop.'],['Panel','Contains the active content.']],
    variants:[['Underline','Indicate a view within a quiet section.'],['Pill','Give a compact filter row a strong selected shape.'],['With counts','Show the size of each collection.'],['Scrollable','Keep many move categories in a single row.']],
    sizes:['sm','md'],size:'Small reduces the label size and horizontal padding. Medium gives crew names extra room.',
    states:[...ordinary,'selected'],render:tabs,
    responsive:'Keep one row, let it scroll within its frame and bring the selected tab into view. Show the full list as room permits.',
    theme:'Selected tabs use an accent line or an accent tint. The focus ring sits inside the scroll area.',
    role:'APG Tabs with tablist, tab and tabpanel roles. Local panels activate automatically on focus.',
    keys:[['Tab','Enter at the selected tab, then move to its panel.'],['Left / Right','Activate the previous or next enabled tab, wrapping at the ends.'],['Home / End','Select the first or last available view.']],
    focus:'Only one tab has tabindex zero. Preserve focus on the selected tab until the player tabs into the panel.',
    label:'Connect each tab to a unique panel using aria-controls. Let the panel point back with aria-labelledby.',
    motion:'Switch content immediately so repeated arrow presses stay predictable.',touch:'Both sizes keep the same 44 CSS pixel touch height.',
    content:'Prefer Players, Crews and Numbers. Include a count beside its noun.',
    contrast:[text,mark,ring],tips:[['Disable a single unavailable view.','Remove an unavailable panel and shift every label.'],['Keep Numbers selected while reading statistics.','Move focus into the first statistic after every arrow press.']],
    tokens:['--color-fg-accent','--color-accent','--space-3','--target-comfortable'],
    api:[['.kit-tabs .tabs','Wrap buttons in a tablist.'],['aria-selected','Synchronize selected state, tabindex and hidden panels.']],
    sources:['pages/locker/default','pages/locker/crews','pages/results/numbers','pages/moves/default'],
    drift:'The file-based mocks use linked sections. These examples add the arrow-key pattern for views rendered within one page.',
  },
  {
    id:'breadcrumb',title:'Breadcrumb',group:nav,
    lead:'Locate a player card within its parent collection.',
    overview:'Show a short ancestry trail when a direct link can bypass the Locker. Use the draft order for sequential progress.',
    parts:[['Ancestor','A stable destination higher in the hierarchy.'],['Disclosure','Reveals earlier pages when space is short.'],['Current page','Names the open player card.']],
    variants:[['Full','Show Menu, Locker and the player.'],['Collapsed','Keep Locker visible and place earlier ancestors under the ellipsis.']],
    sizes:[],size:oneSize+'Body-small text keeps the trail quieter than the player name.',
    states:[...ordinary,'current','expanded'],render:trail,
    responsive:'Show the immediate parent on phones. Expand the full trail on tablets and let long names wrap within the row.',
    theme:'Use muted separators and underlined ancestor links. The final name uses the default foreground.',
    role:'APG Breadcrumb. Use a labelled navigation landmark with an ordered list and aria-current on the last entry.',
    keys:[...regularKeys,['Space / Enter','Toggle the earlier pages disclosure.']],
    focus:'The current label has no tab stop. Newly disclosed links follow the summary.',
    label:'Name the navigation Breadcrumb and the ellipsis Earlier pages.',
    motion:'Expand earlier pages inline without a slide.',touch:'Give the ellipsis its own target separate from the parent link.',
    content:'Use page names that match the destination, including the athlete’s nickname.',
    contrast:[text,link,ring],tips:[['Keep Locker next to Cannonball.','Replace Locker with a generic Back label.'],['Mark Cannonball as the current page.','Link the final label to itself.']],
    tokens:['--font-size-sm','--color-fg-link','--color-fg-default','--space-2'],
    api:[['.kit-crumb .breadcrumb','Place the ordered trail in a labelled nav.'],['details','Reveal the earliest ancestors without a second navigation region.']],
    sources:['pages/locker/default','pages/athlete/cannonball'],
    drift:'The breadcrumb is a core addition for direct links into the existing Locker and athlete hierarchy.',
  },
  {
    id:'pagination',title:'Pagination',group:nav,
    lead:'Split a long collection into predictable pages while keeping the total visible.',
    overview:'Use a pager for the long search and room results. The specimen groups the nine move chapters to demonstrate page boundaries.',
    parts:[['Previous and next','Traverse one page.'],['Page number','Select a page directly.'],['Page size','Changes how many chapters appear.'],['Status','Reports the visible page and its items.']],
    variants:[['Numbered','Jump between known pages.'],['Previous and next','Browse a compact result set.'],['With page size','Choose how many chapters to show.']],
    sizes:[],size:oneSize+'Give numbers equal target widths and let Previous and Next expand to fit.',
    states:[...ordinary,'current'],render:pager,
    responsive:'Wrap the size selector below the controls. Use the two-button layout when numbers no longer fit comfortably.',
    theme:'The current page has a solid border plus tinted fill. Boundary controls remain visible when disabled.',
    role:'Use a Pagination landmark with buttons for local changes. Apply aria-current to one page number.',
    keys:[['Tab','Visit enabled page actions and the size selector.'],['Enter / Space','Change pages.'],['Up / Down','Change the focused size selector.']],
    focus:'Retain focus on the chosen number or move to the available neighbor when a boundary disables the control.',
    label:'Announce the new page and total in a polite live region. Label the selector Chapters per page.',
    motion:'Replace the range immediately. Do not jump to the top of the document.',touch:'Give each number its own comfortable hit area and gap.',
    content:'Keep page numbering one-based. Use Next and Previous so the direction is explicit.',
    contrast:[text,mark,ring],tips:[['Disable Previous on page 1.','Let the first page wrap to the last.'],['Return to page 1 when page size changes.','Leave a player on a page beyond the new total.']],
    tokens:['--color-accent','--color-accent-subtle','--target-comfortable','--space-1'],
    api:[['.kit-pager .pagination','Group the page actions.'],['[data-kit-page]','Store the current number and announce the new range.']],
    sources:['pages/search/long','pages/online/long','pages/moves/default'],
    drift:'Numbered pages and the size selector extend the long-list examples. The move guide supplies a finite set of labels.',
  },


  {
    id:'stepper',title:'Progress steps',group:nav,
    lead:'Show whose turn comes next and what remains before tip-off.',
    overview:'Use ordered steps for a draft or a lesson with known milestones. The shot clock and energy meter have continuous values.',
    parts:[['Order','Follow the actual flow.'],['Current stage','Give the sole active step its name.'],['Outcome','Mark a completed or blocked step with text and a symbol.']],
    variants:[['Horizontal','Show short setup stages.'],['Vertical','Leave room for longer names.'],['With descriptions','Explain what must happen at each stop.']],
    sizes:[],size:oneSize+'Step markers have a consistent diameter. Rows grow with their descriptions.',
    states:['default','current','complete','error'],
    render(v,s) {
      const currentStep = s==='default'?0:s==='complete'?3:1
      const copy = [['Sides','Choose a crew.'],['Draft','Pick three players.'],['Court','Set the house rule.']]
      return `<ol aria-label="Pick-up progress" class="stepper kit-steps${v==='Horizontal'?'':' kit-steps--vertical'}">
        ${copy.map(([name,hint],i)=>`<li${currentStep===i?' aria-current="step"':''}${i<currentStep?' data-complete':''}>
          <span>${i<currentStep?'<b class="sr-only">Completed </b>':''}${name}
          ${s==='error'&&i===1?'<b class="kit-error">! Pick one more player</b>':v==='With descriptions'?`<small>${hint}</small>`:''}</span></li>`).join('')}
      </ol>`
    },
    responsive:'Keep the current name visible on narrow horizontal lists. Show every label on wider screens and in the vertical layout.',
    theme:'Use an accent marker for the current stage, checkmarks for completion and a written error beside the blocked stage.',
    role:'An ordered list with aria-current="step" reports progress without implying that a player can jump ahead.',
    keys:[],focus:'Steps describe position. Keep keyboard focus on the draft controls.',label:'Name the list Pick-up progress. Include the complete state in the accessible text.',
    motion:'Change the current marker in place when a pick locks.',touch:'Provide separate buttons for changing a pick or leaving the draft.',
    content:'Use brief nouns. Name the remaining action when a step blocks play.',
    contrast:[text,'--color-fg-on-accent|--color-accent','--color-danger-fg|--color-danger-bg'],
    tips:[['Say Pick one more player.','Display only a red marker.'],['Keep completed steps in the list.','Renumber the remaining steps after every pick.']],
    tokens:['--space-4','--color-accent','--color-success-fg','--color-fg-on-accent'],
    api:[['.stepper.kit-steps','Number steps in source order.'],['[data-complete]','Show a check on each finished step.']],
    sources:['pages/draft/default','pages/lesson/complete'],drift:'The draft marks the current pick with aria-current. Setup steps reuse that convention and add plain-language recovery.',
  },
  {
    id:'footer',title:'Footer',group:nav,
    lead:'Put secondary routes and input hints after the player’s main choice.',
    overview:'Use a short footer to repeat game shortcuts or a grouped footer for help and account destinations.',
    parts:[['Context','Identifies the menu or player service.'],['Destination','Names the route.'],['Key hint','Shows a matching input where available.']],
    variants:[['Simple','Pair Lights off with Select.'],['Multi-column','Group support and policy destinations.']],
    sizes:[],size:oneSize+'Keep labels in body-small and reserve generous space above the top rule.',
    states:ordinary,
    render:(v,s)=>`<footer class="footer kit-footer">${v==='Simple' ?
      route('title','<kbd>Esc</kbd> Lights off',s)+route('sides','<kbd>Enter</kbd> Select Pick-up') :
      `<div><b>Help</b>${route('help/controls','Controls',s)}${route('help/online','Online play')}</div>
      <div><b>Player services</b>${route('privacy','Privacy')}${route('terms','Terms')}</div>`}</footer>`,
    responsive:'Stack link groups on a phone and align them side by side as width permits. A footer stays after content at every size.',
    theme:'A fine rule marks the boundary. Link color and underlines distinguish destinations from the group headings.',
    role:'Use a footer landmark at page level. Within a card the footer belongs only to the card.',
    keys:regularKeys,focus:'Enter the footer after the last primary action. Keep the ring within the page margin.',
    label:'Name destinations in words so the route remains clear without a physical keyboard.',
    motion:quick,touch:'Pair every key hint with a tappable link at least 44 CSS pixels tall.',
    content:'Use short destination names. Repeat the actual key shown in the game menu.',
    contrast:[text,link,ring],tips:[['Pair Esc with Lights off.','Use an unlabeled keycap alone.'],['Group privacy and terms together.','Bury account recovery among match controls.']],
    tokens:['--space-8','--layout-margin','--text-body-sm','--color-fg-link'],
    api:[['.footer.kit-footer','Place the footer after content.'],['kbd','Show the input beside its action.']],
    sources:['pages/menu/default','pages/help/default','pages/privacy/default'],
    drift:'The simple version keeps the title-menu key hints. The grouped version connects separate player services.',
  },
  {
    id:'skip-link',title:'Skip link',group:nav,
    lead:'Let keyboard users go straight to the first meaningful section.',
    overview:'Place one skip link before repeated masthead and menu controls. Each specimen points at its own focusable destination.',
    parts:[['First link','Appears when reached with Tab.'],['Destination','Receives focus without joining the normal tab order.']],
    variants:[['Content','Skip navigation to the current page.'],['Dialog','Target the active dialog title instead of its inert page.']],
    sizes:[],size:oneSize+'Allow a short label to wrap without cutting off its focus ring.',
    states:['default','hover','focus','active'],
    render:(v,s,z,u)=>`<div class="kit-skip"><a href="#${u}-destination" class="skip-link"${force(s)}>Skip to ${v.toLowerCase()}</a>
      <p tabindex="-1" id="${u}-destination">${v==='Dialog'?'Pause menu':'Pick-up draft'}</p></div>`,
    responsive:'Reveal the link within the available width, above the first row on both phones and desktops.',
    theme:'Use the raised surface, foreground and focus roles so the link stays legible over any court image.',
    role:'A native fragment link bypasses repeated blocks. The destination receives tabindex minus one.',
    keys:[['Tab','Reveal the first link.'],['Enter','Move focus to its target.']],
    focus:'Hide the link visually until focused and keep it available to assistive technology at all times.',
    label:'Name the destination directly with Skip to content or Skip to dialog.',
    motion:'Show immediately on keyboard focus. Hide after losing focus.',touch:'Use the same comfortable hit area as other navigation links when revealed.',
    content:'Keep the label a verb followed by the destination.',
    contrast:[raised,ring],tips:[['Target the unique main landmark.','Point at an empty anchor above the mast.'],['Keep the link in the tab order.','Hide it with display none until focus.']],
    tokens:['--color-bg-surface-raised','--color-fg-default','--z-tooltip','--target-comfortable'],
    api:[['.skip-link','Place first in the page source.'],['href','Reference the content landmark or dialog title by ID.']],
    sources:['pages/draft/default','dialogs/pause/default'],drift:'The specimen contains the reveal within its frame. Actual pages position the link above repeated navigation.',
  },
  {
    id:'card',title:'Card',group:layers,
    lead:'Group a court name, home crew and house rule into one scannable choice.',
    overview:'Use a static surface for information, a link to move to court details or a toggle when the player can select a venue in place.',
    parts:[['Identity','Venue or crew name.'],['Media','An optional image of the court.'],['Summary','Home team and active rule.'],['Action','One route or choice per interactive card.']],
    variants:[['Default','Summarize a venue.'],['Interactive','Open the venue detail from the whole card.'],['Header and footer','Separate the rule from the next action.'],['Flush media','Let the court photo meet the frame.'],['Selected','Mark the chosen court with a check and text.']],
    sizes:[],size:oneSize+'Use card padding for copy and remove only the padding around flush artwork.',
    states:[...ordinary,'selected'],
    render(v,s) {
      const selected = s==='selected'||v==='Selected'
      const content = '<strong class="card__title">The Underline</strong><span>Third Rail · Live Rail</span>'
      const media = v==='Flush media'?'<img src="../../../frontend/public/img/courts/underline.webp" alt="">':''
      if(v==='Selected')return `<button type="button" class="card card--interactive kit-card card--selected" aria-pressed="true" data-kit-court${force(s)}${locked(s)}>${content}<b>✓ Selected</b></button>`
      const status = selected?'<b>✓ Selected</b>':''
      const frame = 'card kit-card'+(selected?' card--selected':'')+(media?' card--flush':'')
      if(v==='Interactive')return route('courts',content+status,s,'',frame+' card--interactive')
      return `<article class="${frame}">${media}<div class="stack stack--sm">
        ${v==='Header and footer'?'<header class="card__header">Gantry Street</header>':''}${content}${status}
        <p>Turbo refills 30% faster.</p>
        ${v==='Header and footer'?`<footer class="card__footer">${route('courts','Review court',s)}</footer>`:''}
      </div></article>`
    },
    responsive:'Fit one card per narrow column. Add columns when the court name and the rule fit without truncation.',
    theme:'Keep the photo unchanged. The surface behind the caption and a labeled selection ring carry the theme.',
    role:'An article groups information. Use one native link for navigation or a pressed button to toggle a court.',
    keys:[...regularKeys,['Space','Toggle the focused court choice.']],
    focus:'Only interactive cards receive the ring. Avoid adding a second focus target inside a whole-card link.',
    label:'Use the visible venue name for the accessible name. The text already identifies the decorative photo.',
    motion:'A small lift and shadow mark an interactive hover. Reduced motion removes the lift transition.',
    touch:'Make the entire interactive card clickable or provide one clearly separated footer action.',
    content:'Give the venue first, then the home crew and the effect the player will notice.',
    contrast:[text,link,ring],tips:[['Say Turbo refills 30% faster.','Hide the rule inside the photograph.'],['Show ✓ Selected after choosing the court.','Rely on a bright border alone.']],
    tokens:['--color-bg-surface','--radius-lg','--shadow-1','--shadow-2','--measure-card'],
    api:[['.card','Group one venue.'],['.card--interactive','Add to a native link or button.'],['.card--selected','Pair with explicit selection text.']],
    sources:['pages/courts/default','pages/courts/hover','pages/athlete/default'],drift:'Venue content comes from the court picker. Static card variants intentionally ignore pointer states that apply only to controls.',
  },
  {
    id:'accordion',title:'Accordion',group:layers,
    lead:'Reveal move instructions without losing the category or nearby controls.',
    overview:'Group short answers in disclosures. Use single-open mode to concentrate on one move and multi-open to compare bindings.',
    parts:[['Summary','Names the move and its input.'],['Indicator','Shows the current disclosure state.'],['Answer','Explains when and how to use the move.']],
    variants:[['Single open','Keep only one instruction visible.'],['Multi-open','Compare two moves.'],['With icons','Add a basketball symbol beside the move.']],
    sizes:[],size:oneSize+'Keep the summary a full-width touch row. Let the answer grow with the description.',
    states:[...ordinary,'expanded'],
    render:(v,s,z,u)=>`<div class="accordion kit-accordion">
      ${[['Run','W A S D','Move in the direction you press.'],['Turbo','Shift','Hold while moving. Watch the light at your feet.']].map(([name,key,copy],i)=>`<details${v==='Single open'?` name="${u}-movement"`:''}${s==='expanded'&&(!i||v==='Multi-open')?' open':''}>
        <summary${i?'':force(s)}${!i&&s==='disabled'?' aria-disabled="true" tabindex="-1"':''}>${v==='With icons'?ball:''}${name}<kbd>${key}</kbd></summary>
        <p class="accordion__body">${copy}</p></details>`).join('')}</div>`,
    responsive:'Let shortcuts move onto a new line before compressing the title. Keep a single stack at every breakpoint.',
    theme:'Use surface and muted text roles. The plus changes into a cross to indicate disclosure.',
    role:'Native details and summary provide a disclosure. Give siblings the same unique name to make a single-open group.',
    keys:[['Tab','Move between summaries and any visible answer controls.'],['Enter / Space','Toggle the active disclosure.']],
    focus:'Remain on the summary when it opens or closes. Hidden details contain no reachable links.',
    label:'Use the move name and the current binding. Keep decorative icons hidden from assistive technology.',
    motion:'Rotate the indicator on disclosure. Reduced motion applies the final position immediately.',touch:'The entire summary activates the disclosure.',
    content:'Start with the movement. Explain the timing or resource cost in the answer.',
    contrast:[text,'--color-fg-muted|--color-bg-surface',ring],
    tips:[['Pair Turbo with Shift.','Make a plus the only named control.'],['Keep the first answer open for the guide landing.','Open every answer before the player chooses a category.']],
    tokens:['--target-comfortable','--space-4','--color-fg-muted','--duration-base'],
    api:[['.accordion details','Wrap each answer.'],['name','Scope a single-open group.'],['open','Reveal a default answer.']],
    sources:['pages/moves/default','pages/moves/shooting'],drift:'The guide already uses grouped details. Each example gets a unique group name so it cannot close a neighboring example.',
  },
  {
    id:'dialog',title:'Dialog',group:layers,
    lead:'Ask for one decision before the player returns to the court.',
    overview:'Reserve a modal for interruptions such as leaving a match or changing a name. Each inline preview can open as a native modal for a keyboard check.',
    parts:[['Heading','Names the task.'],['Description','Explains what will change.'],['Body','Holds short input or a scrollable explanation.'],['Actions','Place the safe choice before the commitment.']],
    variants:[['Default','Resume a held game.'],['Destructive','Confirm the loss of a match.'],['Form','Check and save a player name.'],['Scrollable','Review all move categories.'],['Full screen','Use the available height for match controls.']],
    sizes:['sm','md','lg'],size:'Small suits a confirmation, medium fits one short form and large leaves space for reference content.',
    states:[...ordinary,'open','busy','invalid','failed'],render:(v,s,z,u)=>overlay(v,s,z,u,false),
    responsive:'A live modal sits at the bottom on phones and centers from 40rem. Scroll the body independently so dismissal stays available.',
    theme:'Use a raised surface above a dim backdrop. Reserve the danger role and warning icon for irreversible choices.',
    role:'APG Modal Dialog. Open a labelled native dialog with showModal so the browser makes the rest of the document inert.',
    keys:modalKeys,focus:'Start on the name field or Cancel. A destructive button never receives initial focus. Escape and Cancel return to the opener.',
    label:'Connect the dialog to a short title and description. Associate a name error with the field and keep the entered value.',
    motion:'The preview remains still. Open the modal immediately and respect reduced motion for the backdrop.',
    touch:'Keep Cancel available during a pending request. Separate it from the destructive action and allow the row to wrap.',
    content:'Name the consequence in the description and in the commit button. Keep an error next to the field that needs work.',
    contrast:[raised,ring,'--color-fg-on-danger|--color-danger-solid','--color-danger-fg|--color-danger-bg'],
    tips:[['Explain that walking off loses the current score.','Ask only Are you sure?'],['Keep Alex visible after a network failure.','Clear the name and close the form on a failed save.']],
    tokens:['--color-bg-surface-raised','--color-bg-backdrop','--shadow-4','--color-danger-solid','--measure-panel'],
    api:[['.kit-modal','Use with a native dialog and its opener.'],['showModal()','Enter the modal top layer.'],['aria-busy','Prevent a duplicate action while preserving dismissal.']],
    sources:['dialogs/pause/confirm','dialogs/player-name/invalid','dialogs/pause/scroll'],
    drift:'Mock files show the overlay above an inert page. The embedded previews stay in flow until Open dialog enters the modal top layer. A blocked choice describes the missing requirement when no input exists.',
  },
  {
    id:'drawer',title:'Drawer and sheet',group:layers,
    lead:'Keep the room visible while checking a short list of player actions.',
    overview:'Choose an edge panel for contextual tasks that still need the player’s full attention. Use the bottom sheet when reach matters most.',
    parts:[['Opener','Identifies the secondary task.'],['Panel','Aligns to the chosen edge.'],['Body','Lists room details and players.'],['Dismissal','Closes the panel without leaving the lobby.']],
    variants:[['Right','Inspect details beside the roster.'],['Left','Review the room from a navigation edge.'],['Bottom','Keep actions near the player’s thumb.']],
    sizes:[],size:oneSize+'Side panels cap at 28rem. A bottom sheet grows to fit its contents within the dynamic viewport.',
    states:[...ordinary,'open','busy'],render:(v,s,z,u)=>overlay(v,s,z,u,true),
    responsive:'Use the full width on phones. From 40rem keep a narrow side panel or bottom sheet aligned to its edge.',
    theme:'Carry the modal surface and shadow over the same dim backdrop so panel priority remains clear.',
    role:'A drawer is a modal dialog aligned to an edge. Native showModal enforces inert background content.',
    keys:modalKeys,focus:'Open on Cancel, contain focus and restore it to Open drawer. The room remains selected.',
    label:'Include CD34 in the heading so a host knows which room is affected.',
    motion:'Slide inward from the chosen edge. Remove travel when reduced motion is requested.',
    touch:'Use a close control large enough to tap. Never require a swipe.',
    content:'Show the room code, connected players and what the next action changes.',
    contrast:[raised,ring],tips:[['Keep the room roster alongside the invite action.','Hide the room code while sharing.'],['Offer a visible Cancel control.','Require a precise edge drag to leave.']],
    tokens:['--measure-small-sheet','--viewport-dynamic','--shadow-4','--duration-slow'],
    api:[['.kit-sheet','Apply to an edge-aligned dialog.'],['.kit-sheet--left / --right / --bottom','Choose the direction of entry.']],
    sources:['dialogs/lobby-invite/default','dialogs/lobby-chat/default','dialogs/pause/default'],
    drift:'Bottom sheets match the mobile dialog behavior. Left and right docking extend the room detail pattern for wider screens.',
  },
  {
    id:'popover',title:'Popover',group:layers,
    lead:'Reveal a short explanation or local preference beside its trigger.',
    overview:'Use a popover when the player can safely move elsewhere without confirming. Use a dialog for a decision that blocks play.',
    parts:[['Trigger','Names the subject and reports expansion.'],['Surface','Contains one small task or explanation.'],['Dismissal','Close with Escape, outside click or an explicit action.']],
    variants:[['With title','Explain Live Rail.'],['With actions','Offer a route to court rules.'],['With form','Choose a camera view.']],
    sizes:[],size:oneSize+'Limit copy to a narrow measure and let actions flow below the title.',
    states:[...ordinary,'open'],render(v,s,z,u) {
      const open=s==='open', form=v==='With form', simple=v==='With title'
      const title=form?'Camera':'Live Rail'
      return `<div class="kit-pop">
        <button type="button" class="btn" data-kit-pop aria-controls="${u}-pop" aria-expanded="${open}" aria-haspopup="dialog"${locked(s)}${force(s)}>${title}</button>
        <div class="popover" id="${u}-pop" role="dialog" aria-labelledby="${u}-head"${open?'':' hidden'}${simple?' data-reading':''}>
          <strong id="${u}-head">${form?'Camera view':'The Underline'}</strong>
          ${form ? `<label for="${u}-camera">View</label><select class="input" id="${u}-camera"><option>Playmaker</option><option>Sideline</option><option>Baseline</option></select>` : '<p>Turbo refills 30% faster here.</p>'}
          ${simple?'':`<div class="cluster">${form?'':'<a href="../../mocks/dialogs/street-rules/default.html">Court rules</a>'}<button type="button" class="btn" data-kit-done>${form?'Apply':'Done'}</button></div>`}
        </div><span role="status"></span></div>`
    },
    responsive:'Place the panel below its trigger within the available width. Allow wrapping controls and a full-width select on phones.',
    theme:'Use a raised panel with a visible boundary over the containing surface.',
    role:'A button with aria-haspopup="dialog" controls a nonmodal labelled panel. Keep aria-expanded in sync with hidden.',
    keys:[['Enter / Space','Toggle the focused trigger.'],['Tab / Shift+Tab','Move through actions or continue outside.'],['Escape','Dismiss and restore trigger focus.']],
    focus:'Leave focus on the trigger for reading. Move into the first interactive control when the panel contains an action.',
    label:'Name the trigger for its subject and the panel for the information or setting inside.',
    motion:'Reveal in place. No focus or reading task waits for animation.',touch:'Make the trigger a comfortable button. Support outside tap to dismiss.',
    content:'Keep the explanation to one rule. For preferences, name the choice and show the applied value.',
    contrast:[raised,link,ring],tips:[['Explain the Turbo refill beside Live Rail.','Hide every court rule in one popup.'],['Apply one camera preference at a time.','Place the entire settings menu inside the popover.']],
    tokens:['--measure-narrow','--color-bg-surface-raised','--shadow-3','--space-4'],
    api:[['[data-kit-pop]','Open the associated panel.'],['.kit-pop .popover','Constrain the panel to its parent.'],['[data-kit-done]','Commit the preference and return focus.']],
    sources:['pages/courts/default','dialogs/pause/settings'],
    drift:'The room and court mocks use inline details or full overlays. The popover extracts one optional detail and one camera choice into a dismissible panel.',
  },
  {
    id:'tooltip',title:'Tooltip',group:layers,
    lead:'Explain a short command without adding a second button inside the hint.',
    overview:'Use a tooltip for optional context such as a shortcut. A required instruction belongs beside the control itself.',
    parts:[['Trigger','A named help button.'],['Hint','A short description associated by ID.'],['Shortcut','Optional physical input label.']],
    variants:[['Text','Explain the stat view.'],['With shortcut','Add the default keyboard command.']],
    sizes:[],size:oneSize+'Use caption text and wrap it before it reaches the edge of the specimen.',
    states:[...ordinary,'visible'],
    render:(v,s,z,u)=>`<span class="kit-tip"${s==='visible'?' data-pinned':''}>
      <button type="button" class="btn" aria-describedby="${u}-tip"${force(s)}${locked(s)}>Box score help</button>
      <span class="tooltip" id="${u}-tip" role="tooltip">${v==='Text'?'View both crews’ live numbers.':'Hold <kbd>Tab</kbd> for live numbers.'}</span></span>`,
    responsive:'Constrain the bubble to the local column. Text wraps on narrow screens, including at increased text size.',
    theme:'Use the inverse surface for the bubble and reverse the keycap to keep its boundary clear.',
    role:'APG Tooltip. Associate the noninteractive description with aria-describedby. The trigger keeps its accessible name.',
    keys:[...tipKeys,['Enter / Space','Pin or dismiss the help text.']],
    focus:'Leave focus on the trigger throughout. Keep the hint visible while the pointer is over the bubble.',
    label:'Name the button Box score help. Put the extra instruction in the description exactly once.',
    motion:'Wait 300 milliseconds before revealing a hover hint and dismiss immediately on Escape. Reduced motion skips the delay.',
    touch:'Tap the help button to pin the hint, then tap again or outside to dismiss.',
    content:'Use a single brief sentence. Leave settings, links and confirmation actions outside the bubble.',
    contrast:['--color-fg-inverse|--color-bg-inverse',ring],
    tips:[['Say Hold Tab for live numbers.','Use a paragraph to explain every statistic.'],['Keep the button name visible.','Rely on hover for the only instruction.']],
    tokens:['--color-bg-inverse','--color-fg-inverse','--duration-tooltip','--shadow-2'],
    api:[['.kit-tip .tooltip','Keep the hint next to the trigger.'],['aria-describedby','Reference a unique tooltip ID.']],
    sources:['pages/match/default','dialogs/box-score/default'],
    drift:'Tooltips are a core addition. The game already shows the box score shortcut on the court, so the help text remains optional.',
  },
  {
    id:'divider',title:'Divider',group:layers,
    lead:'Separate a change in topic without introducing another card.',
    overview:'Use a divider at a real break, such as where a match headline gives way to statistics. Use spacing alone within a group.',
    parts:[['Rule','A low-emphasis visual line.'],['Label','Names the section that follows when needed.']],
    variants:[['Horizontal','Break two stacked groups.'],['Vertical','Separate inline crew labels.'],['With label','Introduce the awards area.']],
    sizes:[],size:oneSize+'Use the line token. Increase surrounding space before increasing line weight.',
    states:['default'],render:v=>v==='Vertical'?'<div class="cluster kit-split">Lifeguards<span role="separator" aria-orientation="vertical"></span>Third Rail</div>':
      v==='With label'?'<div class="kit-split kit-split--label" role="separator" aria-label="Awards">Awards</div>':'<hr class="kit-split">',
    responsive:'Allow the horizontal rule to fill its column. Keep vertical rules inside a single row.',
    theme:'Use border-default for decorative rules. Meaning comes from structure, spacing and text.',
    role:'Use hr for a topic change. Give a vertical separator its orientation. Hide purely decorative separators from assistive technology.',
    keys:[],focus:'A static rule stays outside the tab order.',label:'Name a meaningful divider for its section. Leave an ordinary thematic break unnamed.',
    motion:'The rule is static.',touch:'Reserve space around the line so adjacent controls keep independent targets.',
    content:'A label such as Awards should predict the next section.',
    contrast:[text],tips:[['Separate the score from the awards once.','Add a rule after every word.'],['Label the awards section in text.','Convey the section only with a colored line.']],
    tokens:['--line','--color-border-default','--space-3','--color-fg-default'],
    api:[['hr.kit-split','Create a thematic break.'],['aria-orientation="vertical"','Declare the inline separator orientation.']],
    sources:['pages/results/default','dialogs/pause/moves'],drift:'Decorative rules remain exempt from text contrast. The labelled variant requires a readable foreground.',
  },
  {
    id:'container',title:'Container, grid and stack',group:layers,
    lead:'Keep margins and spacing consistent from a single player card to a full roster.',
    overview:'Center a page with a container, align related content with a grid, and use stacks or clusters inside a panel.',
    parts:[['Container','Sets the outer margin and maximum width.'],['Grid','Shares columns and gutters across sibling items.'],['Stack','Flows top to bottom.'],['Cluster','Wraps related actions or names.']],
    variants:[['Container','Center a short introduction.'],['Grid','Compare crews on responsive columns.'],['Stack','List the starting three.'],['Cluster','Group player names on a line.']],
    sizes:[],size:oneSize+'Spacing changes at layout breakpoints. The container caps content at 80rem.',
    states:['default'],render(v) {
      const row = v==='Grid'?['Lifeguards','Third Rail']:['Cannonball','Lanes','Whistle']
      if(v==='Container')return '<div class="container kit-layout"><p class="well">The Underline · Home of Third Rail</p></div>'
      return `<div class="kit-layout ${v.toLowerCase()}">${row.map(item=>`<span class="well">${item}</span>`).join('')}</div>`
    },
    responsive:'Use four columns with 16px margins and gutters on phones, eight with 32px margins and 24px gutters at 48rem, then twelve with 48px margins and 32px gutters at 64rem.',
    theme:'Spacing stays constant between themes. A sunken well exposes the column track boundaries in the example.',
    role:'Layout wrappers are neutral. The page provides headings and landmarks, and the roster supplies list semantics.',
    keys:[],focus:'Keep reading order aligned with DOM order. Layout wrappers receive no focus.',
    label:'Name the roster or section for its purpose.',
    motion:'Reflow immediately when the available width changes.',touch:'Let controls wrap before reducing their size.',
    content:'Place related player names together. Reserve a separate stack for the next crew.',
    contrast:[text,'--color-fg-default|--color-bg-surface-sunken'],
    tips:[['Stack crews at narrow widths.','Fix the roster to a desktop row.'],['Place both crew headings on matching tracks.','Adjust each edge with a custom margin.']],
    tokens:['--layout-container-max','--layout-columns','--layout-gutter','--layout-margin','--space-4'],
    api:[['.container','Center the page content.'],['.grid','Use the shared column count.'],['.stack / .cluster','Choose vertical or wrapping flow.']],
    sources:['pages/draft/default','pages/locker/default','pages/online/default'],
    drift:'The mocks pair flow, grid-two and actions. These primitives expose the same spacing choices for a reusable page shell.',
  },
]


function overlay(v,s,z,u,drawer) {
  const destructive = v==='Destructive', form = v==='Form', list = ['Scrollable','Full screen'].includes(v)
  const busy = s==='busy', bad = s==='invalid', failure = s==='failed'
  const action = drawer ? 'Review invite' : destructive ? 'Walk off' : form ? 'Save name' : list ? 'Done' : 'Play on'
  const heading = drawer ? 'Room CD34' : destructive ? 'Walk off?' : form ? 'Player name' : list ? 'Move guide' : 'Hold that thought'
  const desc = drawer ? 'Alex, June and Kai are here.' : destructive ? 'Leave this game and lose the current 9–8 score.' :
    form ? 'Use up to 14 characters on your name tag.' : list ? 'Open Gym · Nine chapters' : 'Lifeguards 9 · Third Rail 8'
  const error = bad ? form?'Enter a player name.':'Reconnect your controller to continue.' : failure?'Your changes didn’t save. Check your connection and try again.':''
  const inline = s!=='disabled'
  const sheetClass = drawer ? ' kit-sheet kit-sheet--'+v.toLowerCase() : v==='Full screen' ? ' kit-modal--full' : ''
  return `<div class="kit-overlay">
    <button type="button" class="btn" aria-haspopup="dialog" aria-controls="${u}-modal" data-kit-open${locked(s)}${force(s)}>Open ${drawer?'drawer':'dialog'}</button>
    <dialog class="kit-modal kit-modal--${z}${sheetClass}" id="${u}-modal" aria-labelledby="${u}-title" aria-describedby="${u}-desc"${inline?' open':''}>
      <div class="kit-modal__head">
        <strong id="${u}-title" class="display">${destructive?warning:''}${heading}</strong>
        <p id="${u}-desc">${desc}</p>
      </div>
      <div class="kit-modal__body">
        ${list?`<ol>${chapters.map(name=>`<li>${name}</li>`).join('')}</ol>`:''}
        ${drawer?'<p>Three open spots · The Underline</p>':''}
        ${form?`<label for="${u}-name">Display name (required)</label><input id="${u}-name" class="input" value="${bad?'':'Alex'}" required maxlength="14" autocomplete="nickname"${busy?' readonly':''}${bad?` aria-invalid="true" aria-describedby="${u}-error"`:''}>`:''}
        ${!form&&!list&&!drawer?`<p>${destructive?'There will be no final result.':'The clock stays frozen until you resume.'}</p>`:''}
        <p class="kit-error" role="alert" id="${u}-error"${!error?' hidden':''}>${error}</p>
        ${busy?'<p role="status">Waiting for the room…</p>':''}
      </div>
      <div class="kit-modal__actions">
        <button class="btn" type="button" data-kit-cancel>Cancel</button>
        <button class="btn ${destructive?'btn--danger':'btn--primary'}" type="button" data-kit-commit${busy?' aria-busy="true" disabled':bad&&!form?' disabled':''}>${failure?'Try again':action}</button>
      </div>
    </dialog>
    <span role="status"></span>
  </div>`
}

export const script = `
document.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.defaultPrevented)return
  const modal=event.target.closest('.kit-overlay dialog:modal')
  if(!modal)return
  const steps=[...modal.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]')]
    .filter(el=>el.getClientRects().length&&!el.closest('[inert],[hidden]'))
  if(!steps.length)return
  const destination=event.shiftKey?steps.at(-1):steps[0]
  const edge=event.shiftKey?steps[0]:steps.at(-1)
  if(document.activeElement===edge||document.activeElement===modal){
    event.preventDefault()
    destination.focus()
  }
})
const guide = ${JSON.stringify(chapters)}
function switchTab(tab) {
  const wrap = tab.closest('.kit-tabs')
  wrap.querySelectorAll('[role="tab"]').forEach(item=>{
    const on = item===tab
    item.tabIndex = on ? 0 : -1
    item.setAttribute('aria-selected', String(on))
    document.getElementById(item.getAttribute('aria-controls')).hidden = !on
  })
  tab.focus({preventScroll:true})
  const strip = tab.parentElement
  const a = strip.getBoundingClientRect(), b = tab.getBoundingClientRect()
  if(b.left<a.left)strip.scrollLeft += b.left-a.left
  else if(b.right>a.right)strip.scrollLeft += b.right-a.right
}
function paginate(pager,target) {
  const amount = Number(pager.querySelector('select')?.value || 3)
  const total = Math.ceil(guide.length / amount)
  const n = Math.max(1,Math.min(target,total))
  const status = pager.querySelector('[data-kit-page]')
  status.dataset.kitPage = n
  status.textContent = 'Page '+n+' of '+total+' · '+guide.slice((n-1)*amount,n*amount).join(' · ')
  const buttons = [...pager.querySelectorAll('[data-kit-to]')]
  const active = document.activeElement
  buttons.forEach((button,i)=>{
    const direction = i===0 ? -1 : i===buttons.length-1 ? 1 : 0
    const next = direction ? n + direction : i
    button.dataset.kitTo = next
    button.hidden = !direction && i>total
    button.disabled = next<1 || next>total
    if(!direction && next===n)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  })
  if(buttons.includes(active)&&active.disabled)buttons.find(b=>!b.disabled&&!b.hidden)?.focus()
}
function disclose(trigger,open,restore) {
  const box = document.getElementById(trigger.getAttribute('aria-controls'))
  trigger.setAttribute('aria-expanded',String(open))
  box.hidden = !open
  if(open && trigger.hasAttribute('data-kit-pop') && !box.hasAttribute('data-reading'))box.querySelector('select,a,button')?.focus()
  if(!open && restore)trigger.focus()
}
function hideTip(tip) {
  tip.removeAttribute('data-pinned')
  tip.setAttribute('data-dismissed','')
}
document.querySelectorAll('.kit-tip').forEach(tip=>{
  for(const type of ['pointerenter','focusin'])tip.addEventListener(type,()=>tip.removeAttribute('data-dismissed'))
  tip.addEventListener('focusout',()=>hideTip(tip))
})
document.querySelectorAll('.kit-overlay dialog').forEach(box=>{
  box.addEventListener('close',()=>{
    box.removeAttribute('aria-modal')
    box.previousElementSibling.focus({preventScroll:true})
  })
})
document.addEventListener('change',event=>{
  if(event.target.matches('.kit-pager select'))paginate(event.target.closest('.kit-pager'),1)
})
document.addEventListener('keydown',event=>{
  const el=event.target
  if(el.matches('.kit-tabs [role=tab]') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
    event.preventDefault()
    const tabs=[...el.parentElement.querySelectorAll('[role=tab]:not(:disabled)')]
    const delta=event.key==='ArrowLeft'?-1:1
    switchTab(event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(tabs.indexOf(el)+delta+tabs.length)%tabs.length])
  }
  if(event.key==='Escape'){
    const parent = el.closest('.kit-pop,.kit-top')
    const trigger = parent?.querySelector('[aria-expanded="true"]')
    if(trigger)disclose(trigger,false,true)
    document.querySelectorAll('.kit-tip:is(:hover,:focus-within,[data-pinned])').forEach(hideTip)
    const crumb=el.closest('.kit-crumb details[open]')
    if(crumb){crumb.open=false;crumb.querySelector('summary').focus()}
  }
})
document.addEventListener('click',event=>{
  const el=event.target
  if(el.closest('.kit-side summary[aria-disabled],.kit-accordion summary[aria-disabled],.kit-crumb summary[aria-disabled]')){event.preventDefault();return}
  document.querySelectorAll('.kit-pop [data-kit-pop][aria-expanded="true"]').forEach(button=>{
    if(!button.parentElement.contains(el))disclose(button,false,false)
  })
  document.querySelectorAll('.kit-tip[data-pinned]').forEach(tip=>{if(!tip.contains(el))hideTip(tip)})
  const tab=el.closest('.kit-tabs [role=tab]')
  if(tab){switchTab(tab);return}
  const button=el.closest('button')
  if(!button)return
  if(button.matches('[data-kit-to]'))paginate(button.closest('.kit-pager'),Number(button.dataset.kitTo))
  if(button.matches('[data-kit-menu],[data-kit-pop]'))disclose(button,button.getAttribute('aria-expanded')!=='true',false)
  if(button.matches('[data-kit-done]')){
    const wrap=button.closest('.kit-pop')
    const value=wrap.querySelector('select')?.value
    if(value)wrap.querySelector('[role=status]').textContent='Camera · '+value
    disclose(wrap.querySelector('[data-kit-pop]'),false,true)
  }
  if(button.matches('.kit-tip button')){
    const tip=button.closest('.kit-tip')
    if(tip.hasAttribute('data-pinned'))hideTip(tip)
    else {tip.removeAttribute('data-dismissed');tip.setAttribute('data-pinned','')}
  }
  if(button.matches('[data-kit-court]')){
    const selected=button.getAttribute('aria-pressed')!=='true'
    button.setAttribute('aria-pressed',String(selected))
    button.classList.toggle('card--selected',selected)
    button.querySelector('b').textContent=selected?'✓ Selected':'Select court'
  }
  const overlay=button.closest('.kit-overlay')
  if(!overlay)return
  const panel=overlay.querySelector('dialog')
  const field=panel.querySelector('input')
  const note=overlay.querySelector(':scope > [role=status]')
  if(button.matches('[data-kit-open]')){
    if(panel.open)panel.removeAttribute('open')
    note.textContent=''
    panel.showModal()
    panel.setAttribute('aria-modal','true')
    ;(field||panel.querySelector('[data-kit-cancel]')).focus()
  }
  if(button.matches('[data-kit-cancel]'))panel.close()
  if(button.matches('[data-kit-commit]')){
    if(field && !field.value.trim()){
      const message=panel.querySelector('[role=alert]')
      message.textContent='Enter a player name.'
      message.hidden=false
      field.setAttribute('aria-invalid','true')
      field.setAttribute('aria-describedby',message.id)
      field.focus()
      return
    }
    const action=button.textContent
    note.textContent=field?'Preview name · '+field.value:action==='Review invite'?'Invite · Room CD34':action==='Walk off'?'Game ended without a result.':action==='Play on'?'Play resumed.':'Preview complete.'
    panel.close()
  }
})
`


export const css = `
/* Game navigation */
.kit-top,.kit-side,.kit-tabs,.kit-pager,.kit-crumb,.kit-card,.kit-steps,.kit-footer,.kit-accordion,.kit-overlay,.kit-tip,.kit-pop,.kit-split,.kit-layout,.kit-skip {max-width:100%;min-width:0;overflow-wrap:anywhere}
.kit-top,.kit-top nav,.kit-top form,.kit-pager,.kit-pager .pagination,.kit-footer,.kit-modal__actions,.kit-accordion summary,.kit-steps {display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2)}
.kit-top {width:100%;padding:var(--space-3);min-height:var(--layout-topbar-height)}
.kit-top form {flex:1 1 var(--measure-column)}
.kit-top form input {flex:1 1 var(--measure-tile)}
.kit-top nav.kit-top__more {width:100%;border-top:var(--line) solid var(--chalk)}
.kit-top a,.kit-footer a,.kit-crumb a,.kit-summary {display:inline-flex;align-items:center;min-height:var(--target-comfortable);min-width:var(--target-min)}
.kit-top a {color:var(--chalk);padding:var(--space-1)}
.kit-top a:is(:hover,[aria-current]) {color:var(--hot)}
.kit-top a.display {font-size:var(--font-size-xl);text-decoration:none}
.kit-side.sidebar {position:static;height:auto;width:var(--layout-sidebar-width);padding:var(--space-2);display:flex}
.kit-side.sidebar .nav-link {justify-content:space-between;flex-wrap:wrap}
.kit-side.sidebar .nav-link[aria-current],.kit-tabs .tab[aria-selected=true] {font-weight:800;text-decoration:underline}
.kit-side.sidebar.kit-side--icons {width:fit-content}
.kit-side .icon,.kit-accordion .icon,.kit-modal .icon {width:var(--space-5);height:var(--space-5);fill:none;stroke:currentColor}
.kit-summary {cursor:pointer;padding-inline:var(--space-3);gap:var(--space-1)}
.kit-summary::before {content:'▸'}
details[open]>.kit-summary::before {content:'▾'}
.kit-tabs,.kit-pager,.kit-accordion {width:var(--measure-small-sheet)}
.kit-tabs .tabs {padding:var(--space-1);scrollbar-width:thin}
.kit-tabs .tab {flex:none;min-height:var(--target-comfortable)}
.kit-tabs--sm .tab {font-size:var(--font-size-xs);padding-inline:var(--space-2)}
.kit-tabs--pill .tab[aria-selected=true] {background:var(--color-accent-subtle);border-radius:var(--radius-full)}
.kit-tabs--pill .tab::after {display:none}
.kit-tabs [role=tabpanel] {padding:var(--space-3);font:var(--text-body-sm)}
.kit-crumb .breadcrumb a,.kit-footer a {color:var(--color-fg-link);text-decoration:underline}
.kit-crumb details {display:inline-block}
.kit-pager .pagination {gap:var(--space-1);width:100%}
.kit-pager .pagination button {min-width:var(--target-comfortable);height:auto;min-height:var(--target-comfortable)}
.kit-pager select {width:auto}
.kit-pager p {width:100%;font:var(--text-body-sm)}
.kit-steps.stepper li {flex:1 0 auto;max-width:100%}
.kit-steps.stepper li[data-complete]::before {color:var(--color-success-fg);background:var(--color-success-bg)}
.kit-steps small {display:block;font-size:var(--font-size-xs)}
.kit-steps--vertical {flex-direction:column;align-items:start}
.kit-steps--vertical.stepper li span {position:static;clip:auto;width:auto;height:auto}
.kit-footer {width:100%;padding:var(--space-3)}
.kit-footer>div {display:grid}
.kit-footer kbd {margin-right:var(--space-2);color:var(--color-fg-default)}
.kit-skip {width:100%;position:relative;padding-top:var(--space-16);overflow:hidden}
.kit-skip .skip-link {display:inline-flex;align-items:center;min-height:var(--target-comfortable)}
.kit-skip .skip-link:is(:focus,[data-state]) {top:var(--space-2);left:var(--space-2)}
.kit-card {display:grid;width:var(--measure-card);gap:var(--space-2);text-align:left;color:var(--color-fg-default)}
.kit-card.card--flush>div {padding:var(--space-4)}
.kit-card img {width:100%;aspect-ratio:16/9;object-fit:cover}
.kit-accordion summary {font-weight:700}
.kit-accordion summary::after {color:var(--color-fg-default)}
:is(.kit-accordion,.kit-side,.kit-crumb,.kit-pager,.kit-tabs,.kit-footer,.kit-skip) :is(a,summary,button):is(:hover,[data-state=hover]) {text-decoration:underline;background:var(--color-bg-subtle);color:var(--color-fg-default)}
:is(.kit-accordion,.kit-side,.kit-crumb,.kit-pager,.kit-tabs,.kit-footer,.kit-skip) :is(a,summary,button):is(:active,[data-state=active]),.kit-card:is(:active,[data-state=active]) {background:var(--color-accent-subtle);color:var(--color-fg-accent)}
:is(.kit-accordion,.kit-side,.kit-crumb,.kit-pager,.kit-tabs,.kit-footer) :is(:disabled,[aria-disabled=true]),.kit-card:is(:disabled,[aria-disabled=true]) {opacity:.55;cursor:not-allowed}
.kit-error {display:block;background:var(--color-danger-bg);color:var(--color-danger-fg);padding:var(--space-2)}

/* Dialog previews are in flow. Only a requested modal enters the top layer. */
.kit-overlay,.kit-pop {display:grid;gap:var(--space-3);justify-items:start}
.kit-overlay {width:var(--measure-small-sheet)}
.kit-modal {position:static;inset:auto;width:100%;max-width:100%;margin:0;padding:0;color:var(--color-fg-default);background:var(--color-bg-surface-raised);border:var(--line) solid var(--color-border-default);border-top:var(--space-1) solid var(--color-accent);border-radius:var(--radius-md);box-shadow:var(--shadow-2)}
.kit-modal[open] {display:flex;flex-direction:column}
.kit-modal__head,.kit-modal__body,.kit-modal__actions {padding:var(--space-3)}
.kit-modal__head .display {font-size:var(--font-size-xl)}
.kit-modal__head .icon {color:var(--color-danger-fg);margin-right:var(--space-2)}
.kit-modal__body {overflow:auto;overscroll-behavior:contain;max-height:var(--measure-board);border-block:var(--line) solid var(--color-border-default)}
.kit-modal__body ol {padding-left:var(--space-5)}
.kit-modal__actions {justify-content:end;padding-bottom:max(var(--space-3),env(safe-area-inset-bottom))}
.kit-modal:modal {position:fixed;inset:0;margin:auto auto 0;max-height:var(--viewport-dynamic);box-shadow:var(--shadow-4);overflow:auto}
.kit-modal::backdrop {background:var(--color-bg-backdrop)}
.kit-modal--full:modal,.kit-sheet:modal {height:var(--viewport-dynamic)}
.kit-modal--full:modal .kit-modal__body,.kit-sheet:modal .kit-modal__body {flex:1;max-height:none}
.kit-sheet:modal {margin:0 0 0 auto;animation:slide-in-right var(--duration-slow) var(--ease-enter)}
.kit-sheet--left:modal {margin:0 auto 0 0;animation-name:slide-in-left}
.kit-sheet--bottom:modal {height:auto;margin:auto auto 0;animation-name:slide-up}
@media (min-width:40rem) {
 .kit-modal:not(.kit-sheet):modal {margin:auto;max-width:var(--measure-panel)}
 .kit-modal.kit-modal--sm {max-width:var(--measure-narrow)}
 .kit-modal.kit-modal--lg:modal {max-width:var(--measure-sheet)}
 .kit-modal.kit-modal--full:modal {max-width:100%}
 .kit-modal.kit-sheet:modal {max-width:var(--measure-small-sheet)}
}
.kit-pop .popover {position:static;display:grid;gap:var(--space-2);width:100%;max-width:var(--measure-narrow)}
.kit-pop select {max-width:100%}
.kit-tip {position:relative;display:inline-flex;flex-direction:column;align-items:center;padding-top:var(--space-16);width:var(--measure-column)}
.kit-tip .tooltip {position:absolute;top:auto;bottom:calc(100% - var(--space-16));max-width:100%;white-space:normal;text-align:center;pointer-events:auto;visibility:hidden}
.kit-tip .tooltip kbd {color:var(--color-fg-default)}
.kit-tip:not([data-dismissed]):is(:hover,:focus-within):has(button:enabled) .tooltip {visibility:visible;transition:visibility var(--duration-instant) linear var(--duration-tooltip)}
.kit-tip[data-pinned] .tooltip,.kit-tip:has([data-state=hover],[data-state=focus]) .tooltip {visibility:visible;transition:none}
.kit-tip .tooltip::after {display:none}
hr.kit-split {width:100%;margin:0;border:0;border-top:var(--line) solid var(--color-border-default)}
.kit-split [role=separator] {border-left:var(--line) solid var(--color-border-strong);align-self:stretch}
.kit-split--label {display:flex;align-items:center;gap:var(--space-3);width:100%;color:var(--color-fg-default)}
.kit-split--label::before,.kit-split--label::after {content:'';flex:1;border-top:var(--line) solid var(--color-border-default)}
.kit-layout {width:100%}
.kit-layout.grid>span {grid-column:1/-1}
@media (min-width:48rem){.kit-layout.grid>span {grid-column:span calc(var(--layout-columns) / 2)}}
@media (prefers-reduced-motion:reduce){.kit-modal:modal,.kit-tip .tooltip {animation:none;transition:none!important}}
`
