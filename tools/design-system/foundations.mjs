import {pretty,esc,join,table,notes,code,para,themes,ratios,names,tokens,pairs,pairId,read,sources} from './common.mjs'
const keys={
 color:/^--(palette-|color-|ink$|hot$|cold$|chalk$|local-(?:dark-brown|gold|brown)$|court-(?:night|sheet|paint|rail)$)/,
 typography:/^--(font-|text-|line-height|letter-spacing|tracking-|hair|court-(sign|banner|caption|tag|timing|text-edge|.*-type)|measure-(title|focus|logo|menu|dialog-title|brand)|net-(team-size|code-tracking)|press-(title|score|stat|name))/,
 spacing:/^--(space-|court-(step|gutter)|net-slat)/,
 responsive:/^--(viewport-|sheet-footer-limit|stack-limit|court-full|preview-(width|height)|measure-(state-|note|notices|overlay))/,
 shape:/^--(radius-|border-width-|stroke$|line$|angle$|court-(rule|dots)|step-diameter|portrait-diameter|net-pill)/,
 elevation:/^--(shadow-|z-|light-glow|court-(shadow|raised))/,
 motion:/^--(duration-|ease-|spinner-inline|skeleton-)/,
 iconography:/^--(icon|brand-width)/,
 accessibility:/^--(target-|focus-|control-|sr-inset|underline-gap)/,
 theming:/^--(intro-fade|game-gradient|net-dark-fade|soften)/,
 content:/^--layout-measure$/,
 layout:/.*/
}
const group=id=>names.filter(n=>Object.entries(keys).find(([,pattern])=>pattern.test(n))[0]===id)
const find=prefix=>names.filter(n=>n.startsWith('--'+prefix))
const make=(id,title,lead,overview,sections,usage,access)=>({id,title,lead,sections:[
 ['overview','Overview',para(overview)],...sections,['usage','Usage',para(usage)],['accessibility','Accessibility',access],
 ['tokens','Tokens',tokens(group(id),true)]
]})
const swatch=t=>`<div class="ds-swatch"><div class="ds-swatch__chip" style="--swatch:var(${t})"></div><div class="ds-swatch__body"><b class="ds-swatch__name">${esc(t)}</b><span class="ds-swatch__value" data-value="${t}"></span></div></div>`
const palette=join(['orange','gray','green','amber','red'],r=>`<h3>${pretty(r)}</h3><div class="ds-ramp">${join(find('palette-'+r+'-'),n=>`<span style="--swatch:var(${n})" title="${n}" aria-label="${n}"></span>`)}</div>`)
const grid=`<div class="ds-grid-demo" aria-hidden="true">${'<span></span>'.repeat(12)}</div><p class="ds-caption"><span data-value="--layout-columns"></span> columns · <span data-value="--layout-gutter"></span> gutter · <span data-value="--layout-margin"></span> page margin</p>`
const icons=[...read('docs/mocks/pages/library/default.html').matchAll(/<img src="\.\.\/\.\.\/\.\.\/design-catalog\/details\/([^"]+)" alt="([^"]*)"/g)]
const copy=[
 ['Initial visit','Make the first basket','Choose a court and take a shot.','Open Gym'],
 ['Filter with no results','No open courts','Try another district or remove your filters.','Clear filters'],
 ['Input error','Room code','Enter the four characters your host shared.','Join room'],
 ['Connection error','You lost connection','Your seat is reserved while you reconnect.','Reconnect'],
 ['Change saved','Preferences saved','Your new mix will be here next time.','Undo'],
 ['Destructive change','Start over?','You’ll lose the blocks you lit on this run.','Start over']
]
const statusNames=['info','success','warning','danger']
const compare=themes(()=>`<div class="ds-swatches">${join(['--color-bg-canvas','--color-bg-surface','--color-bg-surface-raised','--color-accent','--color-fg-default','--color-fg-muted'],swatch)}</div>`)
export const foundations=[
 make('color','Color','Orange identifies the action. Blue distinguishes the other side of the court.',
 'The title screen uses chalk on ink. On paper, controls use a darker orange to keep their labels readable. Only team graphics use a fixed home or away color.',
 [['palette','Palette',`<div class="ds-swatches">${join(['--ink','--chalk','--hot','--cold'],swatch)}</div>`+palette],
 ['surfaces','Surface and text roles',compare],
 ['status','Status colors',themes(()=>`<div class="flow">${join(statusNames,(n,i)=>`<div class="alert alert--${n}"><strong>${['Room open','Saved','Controller disconnected','Room closed'][i]}</strong></div>`)}</div>`)],
 ['brand','Brand changes',para('Keep the team colors independent. For another brand, add a named theme and assign its accent, hover, active, selected text and focus roles together. Verify each pairing before using the scheme on a screen.')]],
 'Reserve solid emphasis for the next action. Pair a changed color with a verb, score, label or icon. Use the ramp for choosing a role and the semantic role in product CSS.',
 para('Body text requires 4.5∶1. Large type, meaningful edges and indicators require 3∶1. These ratios resolve the declared pairs in the browser. Check text over artwork on the actual scene.')+ratios(pairs.map(pairId))),
 make('typography','Typography','Archivo carries the game. Hand lettering marks a moment on the court.',
 'Condensed display text fits more of a player’s name above a portrait. Use normal width for help text, descriptions and settings. Match numbers use tabular spacing.',
 [['families','Families',`<div class="ds-type"><strong class="display">The Deep End</strong><span class="tag">The lights stay on</span><code>CD34 · 21–18 · 01:30</code></div>`],
 ['scale','Type scale',join(find('font-size-'),t=>`<div class="ds-specimen"><code>${t}</code><div style="font-size:var(${t})">Third Rail 21</div></div>`)],
 ['roles','Text roles',join(find('text-'),t=>`<div class="ds-specimen"><code>${t}</code><div style="font:var(${t})">Lifeguards at The Deep End</div></div>`)],
 ['weights','Weight and rhythm',join(find('font-weight-'),t=>`<p style="font-weight:var(${t})">${pretty(t)} · Pick your three</p>`)+para('Use a tight line height on large scores. Use the normal line height for controls and the relaxed step for long explanations.')]],
 'Keep body copy at 16px and captions at 12px or above. Let responsive display sizes clamp to a readable minimum and allow long team names to wrap. Aim for a 65-character line.',
 para('Check enlarged text and custom paragraph spacing. Keep names intact and provide the full value where a scoreboard must abbreviate.')),
 make('spacing','Spacing','Four pixels set the rhythm from a field label to a full game screen.',
 'A smaller gap binds a label to its field. A larger gap separates one choice from the next. Reserve the half step for fine alignment.',
 [['scale','Spacing scale',join(find('space-'),n=>`<div class="ds-spacing"><code>${n}</code><span style="width:var(${n})"></span><small data-value="${n}"></small></div>`)],
 ['density','Inside and between',notes(['Context','Inside','Between'],[['Field','12–16px','8px to help'],['Action group','8–16px','8–12px'],['Card or sheet','16–24px','24px'],['Section','24px','32–48px']])]],
 'Choose the smallest gap that still groups controls correctly. Let a narrow toolbar wrap before reducing tap targets.',
 para('Use spacing to separate adjacent hit areas. Keep the main action at least 44px tall on mobile.')),
 make('layout','Layout','A four, eight or twelve-column grid gives game information a predictable place.',
 'The content margin separates the page from the viewport. The gutter separates adjacent columns. Resize the browser to see the active grid.',
 [['columns','Live grid',grid],
 ['breakpoints','Breakpoints',notes(['Width','Columns','Gutter','Margin'],[['Base · below 640px','4','16px','16px'],['sm · 640px','4','16px','16px'],['md · 768px','8','24px','32px'],['lg · 1024px','12','32px','48px'],['xl · 1280px','12','32px','48px'],['2xl · 1536px','12','32px','48px']])],
 ['templates','Screen layouts',notes(['Template','Placement','Example'],[['Stack','One task per row','Settings sections'],['Split','Selection before preview','Draft and player profile'],['Grid','Auto-fill cards from 18rem','Room browser'],['Court','Clock at the top, commands below','Live play']])+code('.grid { display: grid; grid-template-columns: repeat(var(--layout-columns), minmax(0, 1fr)); gap: var(--layout-gutter); }')]],
 'Center standard layouts at 80rem. Full court and menu artwork can reach the edges. Keep text and controls within the content margins.',
 para('Keep the primary choice first in the DOM. At 320px the document scrolls vertically. Give wide score tables their own named scrolling area.')),
 make('elevation','Elevation','Surface tone and four shadow levels separate the court, cards and overlays.',
 'The dark palette raises a panel by lightening it. A shadow supports the boundary, especially on a bright court.',
 [['surfaces','Depth in both themes',themes(()=>`<div class="ds-layers">${join(['Team card','Selected card','Room menu','Confirm restart'],(label,i)=>`<div style="box-shadow:var(--shadow-${i+1})">${label}</div>`)}</div>`)],
 ['stack','Stacking order',table(['Layer','Order'],find('z-').map(n=>[esc(n),`<span data-value="${n}"></span>`]))]],
 'Isolate the scene and its tint below the HUD. Keep an overlay below its dialog, and the dialog below its own popover. Use one blocking layer at a time.',
 para('Hide inert background controls from focus. Check the focus outline independently of the shadow in forced colors.')),
 make('shape','Shape','Square cuts and small corners keep controls distinct from portraits and score pills.',
 'Small and medium controls share one radius. Larger panels have more rounding. A full radius identifies a circle or a pill.',
 [['corners','Corner samples',`<div class="ds-shapes">${join(find('radius-'),n=>`<div style="border-radius:var(${n})">${n.slice(9)}</div>`)}</div>`],
 ['edges','Edges',notes(['Stroke','Use'],[['1px','Card boundary and divider'],['2px','Focus and keycap edge'],['4px','Team or message stripe']])]],
 'Apply the radius to the outer container and clip only its image. Keep focus outlines outside the clip.',
 para('A circle still needs a rectangular hit area of at least 24px in both directions. Add a text label for a shape that communicates status.')),
 make('motion','Motion','A change in position or timing should explain what happened to the last action.',
 'The fastest step acknowledges input. Entry and exit ease in different directions. Loops are reserved for waiting states.',
 [['timing','Replay transitions',join(['fast','base','slow','deliberate'],(d,i)=>`<div class="ds-motion-demo"><button type="button" data-motion-run class="btn btn--secondary">Replay ${d}</button><div class="dot" style="--demo-duration:var(--duration-${d});--demo-ease:var(--ease-${['standard','enter','exit','spring'][i]})"></div><span data-value="--duration-${d}"></span></div>`)],
 ['transitions','Game transitions',para('Use the forward wipe to enter a mode and the reverse wipe to return. The state beneath the wipe is usable immediately. The shot release ring always has a textual result.')+sources(['pages/menu/forward','pages/menu/back','pages/library/effects-match'])]],
 'A loading skeleton matches the final layout. A short spinner fits an action whose width must stay stable. Reserve the spring curve for a small reward.',
 para('Reduced motion replaces movement with the final state. Avoid flashing sequences and provide pause or stop controls for continuous motion.')),

 make('iconography','Iconography','Use the same input glyph whenever the same controller action is available.',
 'Read the keyboard, controller and mouse symbols beside their action labels. The wordmark keeps its original proportions and colored tubes.',
 [['marks','Input symbols',`<div class="ds-icons">${join(icons,([,file,name])=>`<figure><img src="../../design-catalog/details/${file}" alt=""><figcaption>${esc(name)}</figcaption></figure>`)}</div>`],
 ['sets','Device sets',sources(['pages/library/keys','pages/library/pads','pages/library/pads-alt','pages/library/mouse','pages/library/sticks'])]],
 'Use a 20px glyph on the 16px body step and follow the surrounding text color. Leave space for the translated action and preserve the icon’s aspect ratio.',
 para('Label an icon-only button with its action. Hide purely decorative artwork from assistive technology. Never rely on a button’s color or position alone.')),
 make('theming','Theming','A semantic name keeps its meaning as the surface and text change together.',
 'Light is the default. The OS preference applies until an explicit data-theme value selects light or dark. Use the theme toggle or T and compare the two fixed examples below.',
 [['preview','Side by side',themes(()=>`<div class="panel flow"><strong class="display">The Underline</strong><span class="muted">Kai and June · 2 of 6</span><a class="btn btn--primary" href="../../mocks/pages/lobby/default.html">Open lobby</a></div>`)],
 ['tiers','Three tiers',notes(['Tier','Example','Owner'],[['Primitive','--palette-orange-600','Raw paint'],['Semantic','--color-accent','Action surface'],['Component','--btn-bg','Button instance']])],
 ['export','Use the export',para('Read the light values from $value. Resolve aliases before applying the theme overrides stored under $extensions. The CSS name is preserved with each token.')+`<a href="../tokens/tokens.json">Open tokens.json</a>`+code('<link rel="stylesheet" href="tokens/tokens.css">\n<link rel="stylesheet" href="assets/components.css">\n<section data-theme="dark"><button class="btn btn--primary">Join room</button></section>')]],
 'When adding a theme, set color-scheme and override semantic roles together. Extend the contrast file, regenerate the JSON and compare screenshots on each surface.',
 para('Check saved preference, an explicit URL theme, OS dark mode, higher contrast and forced colors separately. Keep the browser’s native form control scheme synchronized.')),
 make('responsive','Responsive behavior','Reflow choices before hiding information.',
 'Use the available width and keep the same actions in every orientation. The grid changes at 48rem and 64rem. Sheets change at 40rem.',
 [['rules','Adaptation rules',notes(['Component','Phone','Tablet','Desktop'],[
 ['Navigation','Menu and current section','Compact bar','Persistent links or rail'],
 ['Dialog','Full-width bottom sheet','Centered panel','Centered panel with bounded height'],
 ['Drawer','Full width','28rem panel','28rem panel'],
 ['Toast','Bottom stack','Right corner','Right corner'],
 ['Table','Local scroll or cards','Local scroll','Full table'],
 ['Tabs','Scrollable row','Scrollable row','Inline row'],
 ['Form','One column','Pair related short fields','Label and help stay together'],
 ['Player roster','Selection then details','Two panes when space permits','Portrait grid and controls'],
 ['Step labels','Current step','Full labels','Full labels']
 ])],
 ['test','Review sizes',notes(['Viewport','Check'],[['360 × 800','Long names, thumb reach and sheet footer'],['768 × 1024','Split layouts, scrollable data and persistent notices'],['1280 × 800','Capped widths, menu art and focus order']])]],
 'Write mobile styles first. Use rem breakpoints in queries, allow space for safe-area insets and keep hover actions visible on touch.',
 para('Try 200% and 400% zoom. Check keyboard focus, the on-screen keyboard and the orientation prompt with reduced motion.')),
 make('accessibility','Accessibility','Check the complete path from entering a screen to returning after a decision.',
 'WCAG 2.2 AA is the review target. Token checks measure declared color pairs. A real interaction test also needs keyboard, zoom and assistive technology.',
 [['perceivable','Perceivable',notes(['Criteria','Review'],[
 ['1.1.1, 1.3.5','Provide text equivalents and autocomplete tokens for personal fields.'],
 ['1.4.1, 1.4.3, 1.4.11','Pair status color with text. Check 4.5∶1 text and 3∶1 meaningful edges and large type.'],
 ['1.3.4, 1.4.4, 1.4.10, 1.4.12','Reflow at 320px in either orientation with increased text and paragraph spacing.']])],
 ['operable','Operable',notes(['Criteria','Review'],[
 ['2.1.1, 2.1.2, 2.4.1–4','Start at Skip to content. Follow meaningful links and return from overlays with Escape.'],
 ['2.4.6, 2.4.7, 2.4.11','Use descriptive headings and a 2px focus ring with a 2px offset. Keep it clear of toasts.'],
 ['2.5.2, 2.5.7, 2.5.8','Activate on release. Provide an alternative to dragging. Reserve at least 24px per target and 44px for primary actions.'],
 ['2.2.1, 2.2.2','Pause timed messages during hover and focus. Keep important errors visible until addressed.']])],
 ['understandable','Understandable',notes(['Criteria','Review'],[
 ['3.1.1, 3.2.2–4, 3.2.6','Keep language, help location and navigation consistent. Require an explicit action to submit.'],
 ['3.3.1–4','Name the error, explain how to fix it, link to the field and confirm permanent changes.'],
 ['3.3.7–8','Offer previous values, paste and password manager support. Avoid memory tests.']])],
 ['robust','Robust',para('Expose native name, role and value. Announce saved state politely and reserve assertive announcements for immediate action. Inspect headings, IDs and live regions under 4.1.2 and 4.1.3.')]],
 'Start at the keyboard. Open a dialog, submit an invalid field, follow the correction and return to the invoker. Repeat using a screen reader and forced colors.',
 ratios(['--color-fg-default|--color-bg-surface','--color-focus-ring|--color-bg-surface'])),
 make('content','Content','Use short action verbs and let the court names carry the character.',
 'Keep interface copy direct. Give the player a clear next move. Save the louder voice for commentary and game rewards.',
 [['voice','Voice and casing',para('Write labels in sentence case and preserve RIMLIGHT, Open Gym and player nicknames. CSS handles display capitals. Use “Pick your three” in the draft and “Save changes” in a form.')],
 ['numbers','Numbers and time',notes(['Use','Example'],[['Final score','21–18'],['Room capacity','2 of 6'],['Clock','01:30'],['Code','CD34'],['Date','23 December 2026']])],
 ['library','Microcopy library',notes(['Situation','Heading','Explanation','Action'],copy)]],
 'For errors, name the problem, keep the entered value and explain the correction. For empty states, explain why the space is empty and give one useful action.',
 para('Use specific links and expand unexplained abbreviations. Keep the visible action in the accessible name. Read the score in team order.'))
]
