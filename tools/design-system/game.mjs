import {wordmark} from './common.mjs'
const group='Game shell'
const states=['default','hover','focus','active','current']
const interaction=s=>` data-state="${s}"${s==='current'?' aria-current="page"':''}`
const keys=[['Tab','Reach the next destination.'],['Shift + Tab','Move back one link.'],['Enter','Open the focused destination.']]
export const components=[
 {id:'wordmark',title:'Wordmark',group,lead:'The original RIMLIGHT lettering anchors the title and the masthead.',
 overview:'Show the large sign once on entry. Link the smaller mark to the mode menu on subsequent screens.',
 parts:[['Lettering','Keep the paths and original aspect ratio.'],['Light tubes','Orange and blue divide the name.'],['Link','Name the destination once for assistive technology.']],
 variants:[['Title','Lead the entry sequence.'],['Masthead','Return to mode selection.']],sizes:[],size:'The masthead uses the brand width. The title fills the available line.',
 states:states.slice(0,4),render:(v,s)=>`<div class="rim-sign"><a class="${v==='Title'?'rim-title':'mark'}" aria-label="RIMLIGHT main menu" href="../../mocks/pages/menu/default.html"${interaction(s)}>${wordmark}</a></div>`,
 responsive:'Fit the sign within a phone. Preserve the masthead size on tablets and center the larger title on desktop.',
 theme:'Keep chalk lettering on an ink panel in both themes. The two tubes retain the home and away colors.',
 role:'An image inside a native link. The link supplies the action.',keys,focus:'Outline the whole sign on focus.',label:'Use RIMLIGHT main menu as the name of the linked mark.',motion:'The default sign stays steady. Use the static version for reduced motion.',touch:'Leave a 44px-high area for the small mark.',
 content:'Keep the logo text intact. Place a mode name beside the sign.',
 contrast:['--chalk|--ink','--hot|--ink','--cold|--ink'],tips:[['Scale both axes together.','Stretch the tubes to fill a header.'],['Name the linked destination.','Announce each letter separately.']],
 tokens:['--brand-width','--chalk','--hot','--cold','--ink'],api:[['.wordmark','Scalable SVG'],['.m-word-tube','Applies the team color.']],
 sources:['pages/title/default','pages/menu/default'],drift:'The same path data now supplies the menu, entry screen and documentation rail.'},
 {id:'mode-menu',title:'Mode menu',group,lead:'A list of game modes with a short explanation for the current choice.',
 overview:'Use for the six destinations at the top of the game. Use tabs inside a single mode.',
 parts:[['Mode','Action name in condensed display type.'],['Hint','One line of context for the highlighted entry.']],
 variants:[['Pick-up','Start with a local match.'],['Online','Find an open room.'],['Locker','Inspect a roster.']],size:'Display type follows available space. The specimen limits type to its own panel.',sizes:[],states,
 render:(v,s)=>`<nav class="mode-list rim-modes" aria-label="Game mode"><a class="mode" href="../../mocks/pages/${{'Pick-up':'sides',Online:'online',Locker:'locker'}[v]}/default.html"${interaction(s)}><span class="display">${v}</span><small>${{'Pick-up':'Six players on one screen',Online:'Find a court',Locker:'Browse every crew'}[v]}</small></a></nav>`,
 responsive:'Keep labels in one column. Put hints below on phones. Place hints beside labels on wide screens if both fit.',
 theme:'The current selection uses foreground accent. Hints use the standard reading color.',
 role:'Navigation landmark with direct links. The complete menu also supports up and down arrows.',keys:[...keys,['↑ / ↓','Cycle through the modes on the source menu.']],
 focus:'Show the matching hint for keyboard and pointer focus. Retain the focus outline.',label:'Label the navigation Game mode. Use the full mode name.',motion:'Keep hints immediate. Use a still frame in reduced motion.',touch:'Keep each choice a large tap area with enough space for its hint.',
 content:'Use the actual mode name followed by a short action or capacity.',
 contrast:['--color-fg-accent|--color-bg-canvas','--color-fg-default|--color-bg-surface'],
 tips:[['Explain where Online leads.','Hide the explanation behind a pointer-only interaction.'],['Keep Pick-up spelled consistently.','Replace mode names with symbols.']],
 tokens:['--measure-menu','--tracking-menu','--color-fg-accent'],api:[['.mode-list','Stack of destinations'],['aria-current','Keeps the current hint visible.']],
 sources:['pages/menu/default','pages/menu/online','pages/menu/compact'],drift:'Compact mode keeps the same links while shortening the distance between choices.'},
 {id:'audio-mixer',title:'Audio mixer',group,lead:'A named audio channel and its current percentage.',
 overview:'Use one row for each part of the mix. Put the master control above individual sounds.',
 parts:[['Channel','Describe the sound group.'],['Track','Adjust in steps of five.'],['Output','Keep the percentage beside the track.']],
 variants:[['Everything','Master volume.'],['Music','Control the soundtrack.'],['Court sounds','Control play and crowd effects.']],
 states:['default','hover','focus','active','disabled','muted'],sizes:[],size:'Each row uses the available width. Reserve a fixed area for 100%.',
 render:(v,s,size,id)=>{
 const n=s==='muted'?0:v==='Music'?60:v==='Everything'?100:90
 return `<label class="mixer rim-channel"><span>${v}</span><input type="range" min="0" max="100" step="5" value="${n}" id="${id}" aria-label="${v}" data-state="${s}" ${s==='disabled'?'disabled':''}><output for="${id}">${n}%</output></label>`
 },responsive:'Stack the label on small panels. Keep value and slider adjacent at all widths. Use a single column of channels on the settings page.',
 theme:'The thumb follows the accent role and the output follows the surface text.',
 role:'Native slider with an associated output.',keys:[['Arrow keys','Change by five percentage points.'],['Home / End','Choose zero or full volume.']],
 focus:'Keep the track visible while the value changes.',label:'Name the channel. Show units in the associated output.',motion:'Update the number immediately. Avoid animating the track behind input.',touch:'Support direct taps and dragging on the same track.',
 content:'Use the actual channel name, then give examples of sounds only if the label is broad.',
 contrast:['--color-fg-default|--color-bg-surface','--color-focus-ring|--color-bg-surface'],
 tips:[['Show 0% when muted.','Represent mute only by desaturating the track.'],['Keep 100% on one line.','Make the value move with the thumb.']],
 tokens:['--mix-span','--color-accent','--target-comfortable'],api:[['.mixer','Channel row in Sound'],['output','Current percentage']],
 sources:['pages/settings/default','pages/settings/muted'],drift:'The number remains visible at both ends of the scale. Specimen changes affect only their own output.'}
]
export const css=`
.rim-sign{display:grid;grid-template-columns:minmax(0,1fr);place-items:center;background:var(--ink);width:100%;padding:var(--space-4)}
.rim-sign a{color:var(--chalk);display:grid;align-items:center;min-height:var(--target-comfortable);max-width:100%}
.rim-sign a:is(:hover,[data-state=hover]){color:var(--hot)}
.rim-sign a:is(:active,[data-state=active]){color:var(--cold)}
.rim-sign a:is(:focus-visible,[data-state=focus]){outline-color:var(--cold)}
.rim-title{width:100%;min-width:0;max-width:var(--measure-panel)}
.rim-modes .mode .display{font-size:var(--font-size-3xl)}
.rim-modes .mode{min-height:var(--target-comfortable);min-width:0}
.rim-modes .mode:is(:active,[data-state=active]){text-decoration:underline}
.rim-channel.mixer{width:100%;grid-template-columns:minmax(0,1fr) auto}
.rim-channel.mixer>span{grid-column:1/-1}
.rim-channel.mixer input{min-width:0;width:100%;min-height:var(--target-comfortable)}
.rim-channel input:is(:hover,[data-state=hover],:active,[data-state=active]){accent-color:var(--color-accent-hover)}
`
export const script=`
for(const input of document.querySelectorAll('.rim-channel input')){
 input.oninput=()=>{input.nextElementSibling.value=input.value+'%'}
}
`
