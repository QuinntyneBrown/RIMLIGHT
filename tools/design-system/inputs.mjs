// Actions and inputs. Native controls work on disk and never send a draft to a service.
const action = 'Actions'
const input = 'Inputs'
const standard = ['default','hover','focus','active','disabled']
const editable = [...standard,'invalid','read-only','required']
const sizes = ['sm','md','lg']
const body = '--color-fg-default|--color-bg-surface'
const edge = '--color-border-strong|--color-bg-surface'
const ring = '--color-focus-ring|--color-bg-surface'
const fill = '--color-fg-on-accent|--color-accent'
const error = '--color-danger-fg|--color-bg-surface'
const fieldTokens = ['--color-bg-surface','--color-fg-default','--color-border-strong','--color-focus-ring','--color-danger-fg','--space-1']
const choiceTokens = ['--color-accent','--color-fg-on-accent','--color-border-strong','--color-focus-ring','--target-comfortable']
const mock = path => `../../mocks/${path}.html`
const attr = state => ['hover','focus','active'].includes(state) ? ` data-state="${state}"` : ''
const disabled = state => ['disabled','loading','submitting'].includes(state) ? ' disabled' : ''
const modifier = (name,size) => size && size !== 'md' ? ` ${name}--${size}` : ''
const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${{
  plus:'M12 4v16M4 12h16', next:'M4 12h16m-7-7 7 7-7 7', close:'m5 5 14 14M5 19 19 5', down:'m6 9 6 6 6-6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  share:'M14 4h6v6m0-6-9 9M9 5H4v15h15v-5', copy:'M8 7h12v14H8zM4 16V3h11',
  invite:'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8Zm-6 8c0-8 12-8 12 0m4-14v8m-4-4h8',
}[name]}"/></svg>`
const keys = [['Tab / Shift + Tab','Move between enabled controls.'],['Enter / Space','Activate the focused button.']]

function button(variant,state,size,id) {
  const pressed = state === 'pressed'
  const expanded = state === 'expanded'
  const [style,title,dest] = ({
    Primary:[' btn--primary','Open room','dialogs/online-privacy/default'],
    Secondary:['','View rules','dialogs/lobby-rules/default'],
    Ghost:[' btn--ghost','Back to lobby','pages/lobby/default'],
    Link:[' btn--link','Change name','dialogs/online-name/rename'],
    Danger:[' btn--danger','Remove Kai','dialogs/lobby-remove/default'],
    'Leading icon':[' btn--primary','Invite a friend','dialogs/lobby-invite/default'],
    'Trailing icon':['','Pick a court','dialogs/lobby-courts/default'],
    'Icon only':[' btn--icon','Close room settings','pages/lobby/default'],
    Block:[' btn--primary btn--block','Quick game','dialogs/online-name/default'],
  })[variant]
  const only = variant === 'Icon only'
  const label = pressed ? 'Ready' : expanded ? 'Room rules' : title
  const attrs = pressed ? ' aria-pressed="true" data-kit-press' : expanded ? ` aria-expanded="true" aria-controls="${id}-rules" data-kit-expand` :
    state === 'loading' ? ' aria-busy="true"' : ''
  const content = only ? icon(pressed ? 'plus' : expanded ? 'down' : 'close')
    : (variant === 'Leading icon' ? icon('invite') : '') + label + (variant === 'Trailing icon' ? icon('next') : '')
  return `<form class="kit-action${variant === 'Block' ? ' kit-wide' : ''}" action="${mock(dest)}">
    <button type="${pressed || expanded ? 'button':'submit'}" class="btn${style}${modifier('btn',size)}"${attr(state)}${disabled(state)}${attrs}${only ? ` aria-label="${label}" title="${label}"` : ''}>${content}</button>
    ${expanded ? `<p class="field__help" id="${id}-rules">First to 21. Win by two.</p>` : ''}
  </form>`
}

const buttonDoc = {
  id:'button', title:'Button', group:action,
  lead:'Give one action the lead, from opening a room to choosing a court.',
  overview:'Use a button to make a choice, open a dialog or confirm a change. These examples open the corresponding mock. The pressed and expanded rows let you toggle readiness and inspect rules without leaving the page.',
  parts:[['Surface','Emphasis matches the consequence of the action.'],['Label','Lead with a verb and name the target.'],['Icon','Place the cue next to the words it supports.'],['Progress','Keep the label in the accessibility tree while waiting.']],
  variants:[['Primary','Advance the current task.'],['Secondary','Offer a parallel choice like viewing rules.'],['Ghost','Let someone back out without taking emphasis from the main action.'],['Link','Edit a detail beside its value.'],['Danger','Name the player in a removal flow.'],['Leading icon','Make an invitation easy to identify.'],['Trailing icon','Signal a move into court selection.'],['Icon only','Close a familiar surface in limited space.'],['Block','Give a narrow panel one full-width action.']],
  sizes, size:'Small fits a seat tile. Medium carries the main task. Large adds space for a game-start action.',
  states:[...standard,'loading','pressed','expanded'], render:button,
  responsive:'Use a full row on phones. Pair secondary and primary actions on tablet and desktop, allowing long labels to wrap.',
  theme:'Keep the on-accent label with the orange fill. The danger pair changes together in dark mode.',
  role:'Native button with APG toggle and disclosure states when applicable.', keys,
  focus:'Focus stays on a toggle. A dialog takes focus on open and returns it to the trigger on close.',
  label:'Give icon-only actions a name and a visible tooltip. Keep the Ready label stable as aria-pressed changes. When the label itself names the next action, as in “Full screen” and “Exit full screen”, change the icon with it and leave aria-pressed off.',
  motion:'Show a spinner inside the reserved button width. Reduced motion keeps the busy name and a stationary progress mark.',
  touch:'Reserve 44 pixels for phone actions and at least 24 pixels for compact controls.',
  content:'Use direct verbs such as “Open room” or “Remove Kai”. The second is specific enough to review before confirming.',
  contrast:[fill,body,ring,'--color-fg-on-danger|--color-danger-solid'],
  tips:[['Give Quick game the primary style.','Give every directory choice equal emphasis.'],['Keep “Invite a friend” while a request runs.','Replace the label with an unnamed spinning icon.']],
  tokens:['--color-accent','--color-fg-on-accent','--color-danger-solid','--target-comfortable','--control-height-lg','--duration-fast'],
  api:[['.btn','Base secondary action.'],['.btn--primary / .btn--danger','Choose a single emphasis.'],['aria-busy + disabled','Keep the pending action from running twice.'],['aria-pressed / aria-expanded','Expose a toggle value or the visibility of associated content.']],
  sources:['pages/online/default','dialogs/lobby-remove/default','dialogs/lobby-message/busy'],
  drift:'The kit keeps the condensed labels from the room flow and adds explicit pressed and expanded examples to the existing button classes.',
}

const groupDoc = {
  id:'button-group', title:'Button group', group:action,
  lead:'Keep related team choices and independent display tools together.',
  overview:'Orange and Blue form one choice. A toolbar can instead show several active tools, such as player names and shot timing.',
  parts:[['Group name','Explain the shared purpose.'],['Segments','Give each operation its own focusable button.'],['Selection','A pressed label gains a checkmark and accent fill.']],
  variants:[['Segmented','Choose exactly one team.'],['Toolbar','Turn match aids on and off independently.']],
  sizes:['sm','md'],size:'Small fits short pairs. Medium leaves room for labels and independent tools.',
  states:[...standard,'pressed'],
  render(variant,state,size) {
    const multi=variant==='Toolbar'
    return `<div class="btn-group kit-buttons" role="group" aria-label="${multi?'Match aids':'Team'}" data-kit-group="${multi?'many':'one'}">${(multi?['Names','Timing']:['Orange','Blue']).map((value,i)=>
      `<button type="button" class="btn${modifier('btn',size)}" aria-pressed="${multi ? state==='pressed' : i===(state==='pressed'?1:0)}"${i?'':attr(state)}${disabled(state)}>${value}</button>`).join('')}</div>`
  },
  responsive:'Allow the pair to wrap on narrow phones. On larger screens align it with the caption it controls.',
  theme:'Use the same selected surface as other room choices. The check remains visible without hue.',
  role:'Named group of APG toggle buttons. Each toolbar action has its own Tab stop.',keys,
  focus:'Changing sides keeps the ring on the newly pressed segment. Each button remains reachable.',
  label:'Use a category such as Team for the group and short stable names for its members.',
  motion:'Only the button surface changes on press. Reduced motion removes the transition.',
  touch:'Each segment keeps the phone button height. Avoid treating the shared border as a second target.',
  content:'Use parallel terms. “Orange” and “Blue” describe mutually exclusive outcomes.',
  contrast:[body,ring,'--color-fg-accent|--color-accent-subtle'],
  tips:[['Keep one team selected.','Let both teams look selected for one player.'],['Label the group “Match aids”.','Assume the surrounding panel explains every toggle.']],
  tokens:['--color-accent-subtle','--color-fg-accent','--radius-md','--control-height-sm'],
  api:[['.btn-group','Join adjacent controls.'],['role="group"','Give the set an accessible name.'],['data-kit-group','Choose one or many pressed items.']],
  sources:['pages/sides/default','pages/settings/access'],
  drift:'The shared button group class gains live selection. Existing team selection and match aids motivate these compact alternatives.',
}

const linkDoc = {
  id:'link', title:'Link', group:action,
  lead:'Name the place a player can visit.',
  overview:'Use an anchor for a destination that can be bookmarked or opened separately. Keep the text underlined inside prose.',
  parts:[['Destination','Point to a working page or section.'],['Text','State what the reader will find.'],['Cue','Announce new tabs and hide decorative arrows.']],
  variants:[['Inline','Link a court name inside a sentence.'],['Standalone with icon','Show the route back to the directory.'],['External','Open the main RIMLIGHT site in a separate tab.']],
  sizes:[],size:'Inherit the surrounding type. Give a standalone destination the height of a comfortable target.',
  states:[...standard,'visited'],
  render(variant,state) {
    const outside=variant==='External'
    const prose=variant==='Inline'
    const url=outside?'https://claude.ai/artifact/2thuyLYPwWowLF42xUBX9o':mock(prose?'pages/courts/pier':'pages/online/default')
    const target=state==='disabled'?'role="link" aria-disabled="true"':`href="${url}"${outside?' target="_blank" rel="noopener noreferrer"':''}`
    return `<span>${prose?'See the sea breeze rule at ':''}<a class="kit-link${prose?'':' kit-link--solo'}" ${target}${state==='visited'?' data-state="visited"':attr(state)}>${prose?'Saltwater Pier':outside?'RIMLIGHT on Claude (opens in a new tab)'+icon('share'):'Open courts'+icon('next')}</a>${prose?'.':''}</span>`
  },
  responsive:'Let inline names wrap. Keep the standalone arrow with the link on mobile, tablet and desktop.',
  theme:'Underline stays visible in both themes. The visited color uses the muted text role on a surface.',
  role:'Native link. An unavailable preview has no href and announces aria-disabled.',
  keys:[['Tab / Shift + Tab','Move between available links.'],['Enter','Open the destination.'],['Ctrl or Command + Enter','Ask the browser to open another tab.']],
  focus:'The ring surrounds the text and icon. A disabled destination stays outside the tab order.',
  label:'Include the court or page in the link itself. Say when a new tab opens.',
  motion:'Hover changes underline weight without moving the line.',
  touch:'Keep inline links within readable prose. A separate route gets a 44-pixel target.',
  content:'A reader should recognize the destination when hearing only the links on the page.',
  contrast:['--color-fg-link|--color-bg-surface','--color-fg-link-hover|--color-bg-surface','--color-fg-muted|--color-bg-surface',ring],
  tips:[['Link “Saltwater Pier”.','Use “here” for each court.'],['Announce a separate tab in the link.','Rely on a small diagonal arrow alone.']],
  tokens:['--color-fg-link','--color-fg-link-hover','--color-fg-muted','--target-comfortable'],
  api:[['.kit-link','Underlined destination.'],['.kit-link--solo','Standalone touch target.'],['rel="noopener noreferrer"','Separate the external tab from the opener.']],
  sources:['pages/search/default','pages/online/default','dialogs/lobby-invite/default'],
  drift:'The external example links to the public artifact shown in the invitation. The visited specimen forces the muted color without reading history.',
}

function menu(variant,state,size,id) {
  const open=['open','checked','item-disabled'].includes(state)
  const item=(name,path,glyph,shortcut,danger=false)=>{
    const off=state==='item-disabled' && name==='Change rules'
    const props=off?'role="menuitem" aria-disabled="true"':`role="menuitem" href="${mock(path)}"`
    return `<a class="menu__item${danger?' menu__item--danger':''}" ${props} tabindex="-1">${variant==='With icons'?icon(glyph):''}${name}${variant==='With shortcuts'?`<kbd aria-hidden="true">${shortcut}</kbd>`:''}</a>`
  }
  const check=variant==='Checkable items'||state==='checked'
  return `<div class="menu-anchor kit-menu">
    <button type="button" class="btn" id="${id}-trigger" aria-haspopup="menu" aria-expanded="${open}" aria-controls="${id}-menu"${attr(state)}${disabled(state)}>Room actions ${icon('down')}</button>
    <div class="menu" id="${id}-menu" role="menu" aria-labelledby="${id}-trigger"${open?'':' hidden'}>
      ${item('Invite a friend','dialogs/lobby-invite/default','invite','I')}
      ${item('Change rules','dialogs/lobby-rules/default','next','C')}
      ${variant==='With sections'?'<div role="separator" class="menu__divider"></div>':''}
      ${item('Send a message','dialogs/lobby-message/default','share','S')}
      ${check?`<button class="menu__item" type="button" role="menuitemcheckbox" aria-checked="${state==='checked'}" tabindex="-1">Mute chat</button>`:''}
      ${variant==='Danger item'?item('Remove Kai','dialogs/lobby-remove/default','close','R',true):''}
    </div></div>`
}
const menuDoc = {
  id:'menu',title:'Menu',group:action,
  lead:'Expose secondary room actions from one labelled trigger.',
  overview:'Use a menu for short commands like inviting a player. Keep the primary tip-off action visible outside it. The menu expands within each specimen so adjacent examples stay readable.',
  parts:[['Trigger','Announce the menu and whether it is open.'],['Items','Use a clear action verb per row.'],['Divider','Separate commands with different purposes.'],['Check mark','Show the current value of a retained setting.']],
  variants:[['With icons','Pair familiar actions with a supporting glyph.'],['With shortcuts','Show first-letter keys that move focus.'],['With sections','Separate room management from chat.'],['Danger item','Route removal through a confirmation.'],['Checkable items','Toggle chat muting without leaving the room.']],
  sizes:[],size:'Use one compact surface with a full-width hit area per item.',
  states:[...standard,'open','item-disabled','checked'], render:menu,
  responsive:'Keep every item within the phone width. On wider layouts anchor the list to the trigger without clipping the last item.',
  theme:'Use the raised surface with shadow and border. Reserve the danger foreground for removal.',
  role:'APG menu button with menuitem links, an optional menuitemcheckbox and a named menu.',
  keys:[['Enter / Space','Open the menu or run the focused command.'],['Arrow down / Arrow up','Open at the first or last item, then cycle through the list.'],['Home / End','Move to the first or last item.'],['Letters','Move to the next matching action.'],['Escape','Close and return to Room actions.'],['Tab / Shift + Tab','Leave the menu and close it.']],
  focus:'On open, move the ring into the list. Disabled items stay discoverable with arrows and cannot run.',
  label:'Use a specific trigger such as “Room actions”. Announce checked values through aria-checked.',
  motion:'The surface opens immediately so focus is visible even with reduced motion.',
  touch:'Every item is at least 44 pixels high. Tap the trigger again or outside the menu to close.',
  content:'Start each row with an action. Give destructive choices the name of the affected player.',
  contrast:['--color-fg-default|--color-bg-surface-raised','--color-danger-fg|--color-bg-surface',ring],
  tips:[['Open a confirmation for “Remove Kai”.','Remove a guest on the first click.'],['Expose “Mute chat” with a check.','Rename it after each press.']],
  tokens:['--color-bg-surface-raised','--shadow-3','--color-danger-fg','--target-comfortable'],
  api:[['.menu-anchor.kit-menu','Connect trigger and list.'],['aria-expanded','Mirror list visibility.'],['.menu__item','Focusable command inside the menu.']],
  sources:['pages/lobby/default','dialogs/lobby-remove/default','dialogs/lobby-chat/default'],
  drift:'The menu button is a core addition. It groups commands the lobby currently presents as separate controls.',
}

const formats = {
  Text:['text','Display name','Alex','Use the name the room will see.','Enter at least one visible character.','autocomplete="nickname" maxlength="14"',''],
  Email:['email','Email address','alex@example.org','Use the address on your account.','Enter an address with a domain.','autocomplete="email"','alex@'],
  Password:['password','Password','courtside','Use at least eight characters.','Enter at least eight characters.','autocomplete="current-password" minlength="8"','abc'],
  Number:['number','Jersey number','24','Pick a number from 0 to 99.','Use one or two digits.','min="0" max="99"','284'],
  Search:['search','Player, crew or court','Pier','Search by name.','Enter a search term.','autocomplete="off"',''],
  Prefix:['text','Room code','CD34','Enter four symbols.','The code needs four symbols.','maxlength="4" pattern="[CDFGHJKLMNPQRTVWXZ3479]{4}"','CD'],
  Suffix:['number','Height in centimetres','189','Choose 162 to 218 cm.','Enter a height from 162 to 218 cm.','min="162" max="218"','150'],
  'With icon':['search','Find a court','Crown','Search by street or court name.','Type a court name.','autocomplete="off"',''],
  Counter:['text','Display name','No Ceiling','Up to 14 characters.','Enter a name before joining.','maxlength="14" autocomplete="nickname"',''],
}
const textKeys=[['Tab / Shift + Tab','Move to or away from the field.'],['Left / Right','Move the insertion point.'],['Home / End','Move to the start or end of the line.']]
function field(variant,state,size,id) {
  const textarea=['Auto-grow','Message counter'].includes(variant)
  const select=['Native','Prompt option'].includes(variant)
  const [type,title,value,hint,problem,extra,bad] = textarea ?
    ['textarea','Room message','One more on the pier?','Visible to everyone in CD34.','Type a message before sending.','maxlength="140"',''] :
    select ? ['select','Shot clock','20 sec','Applies to both teams.','Choose a supported duration.','',''] : formats[variant]
  const invalid=state==='invalid'
  const prompt=variant==='Prompt option'
  const required=state==='required' || invalid || prompt
  const data=invalid?bad:value
  const describe=`${id}-help${invalid?' '+id+'-error':''}`
  const counter=variant==='Counter'||variant==='Message counter'
  const attributes=`id="${id}" aria-describedby="${describe}"${invalid?' aria-invalid="true"':''}${attr(state)}${disabled(state)}${state==='read-only'?' readonly':''}${required?' required':''}`
  const control=textarea ? `<textarea class="textarea${counter?'':' kit-grow'}" rows="2" ${extra} ${attributes}>${data}</textarea>` :
    select ? `<select class="select${modifier('input',size)}" ${attributes}>${prompt||invalid?'<option value="" selected disabled>Choose a clock</option>':''}${['Off','12 sec','20 sec','30 sec'].map(t=>`<option${t===data&&!prompt?' selected':''}>${t}</option>`).join('')}</select>` :
    `<input class="input${modifier('input',size)}" type="${type}" value="${data}" ${extra} ${attributes}>`
  const assembled = {
    Password:`<div class="input-group">${control}<button type="button" class="btn btn--sm" aria-controls="${id}" aria-pressed="false" data-kit-password${disabled(state)}>Show<span class="sr-only"> password</span></button></div>`,
    Prefix:`<div class="input-group"><span class="addon" aria-hidden="true">#</span>${control}</div>`,
    Suffix:`<div class="input-group">${control}<span class="addon" aria-hidden="true">cm</span></div>`,
    'With icon':`<div class="search">${icon('search')}${control}</div>`,
  }[variant] || control
  return `<div class="field kit-field">
    <label for="${id}" class="field__label">${title}${required?' (required)':''}</label>
    ${assembled}
    ${invalid?`<p id="${id}-error" class="field__error">${problem}</p>`:''}
    <small class="field__help" id="${id}-help">${hint}</small>
    ${counter?`<output class="field__counter" for="${id}" data-kit-count>${(textarea?140:14)-data.length} characters left</output>`:''}
  </div>`
}
const textDoc = {
  id:'text-field',title:'Text field',group:input,
  lead:'Capture a single value with the right keyboard, label and limits.',
  overview:'Use one line for a nickname, code or search. A room code can start with a letter, so keep it as text. Reserve numeric fields for quantities that support stepping.',
  parts:[['Label','Name the expected value above the control.'],['Control','Match input type and autocomplete to the task.'],['Addon','Show a fixed unit or a password reveal button.'],['Guidance','Connect the limit and recovery text.']],
  variants:[['Text','Enter a display name.'],['Email','Allow email autofill on account pages.'],['Password','Reveal a sample password with an explicit toggle.'],['Number','Step through valid jersey numbers.'],['Search','Provide a native search control.'],['Prefix','Show a fixed room marker.'],['Suffix','Put centimetres next to the height.'],['With icon','Identify court search quickly.'],['Counter','Expose the 14-character allowance.']],
  sizes,size:'Small works in compact forms. Medium fits a single label. Large adds breathing room to first-run entry.',
  states:editable,render:field,
  responsive:'On phones keep add-ons within the field width. Pair related short fields on tablets. Cap the desktop width so a short code remains easy to scan.',
  theme:'Keep the surface inside the border and retain a strong edge. Use a separate danger message below invalid input.',
  role:'Native textbox, searchbox or spinbutton according to the input type.',keys:[...textKeys,['Up / Down','Step a numeric value.'],['Space','Toggle password visibility when Show has focus.']],
  focus:'Show a visible ring on the control. The reveal button follows the password field and preserves its value.',
  label:'Use a visible label and explicit units. Password managers and paste remain available.',
  motion:'The border changes on focus. The value and label remain still.',
  touch:'Allow a 44-pixel input on phones. Give the password control its own tap target.',
  content:'State the limit before typing. When 284 is rejected, say “Use one or two digits.”',
  contrast:[body,edge,ring,error],
  tips:[['Keep CD34 as text.','Require a numeric keyboard for a room code.'],['Put “Height in centimetres” in the label.','Make a suffix the only indication of units.']],
  tokens:[...fieldTokens,'--control-height-sm','--control-height-lg'],
  api:[['.input','Single-line control.'],['.input-group','Join a prefix, suffix or separate action.'],['aria-describedby','Point at help and current errors.'],['readonly','Keep the value selectable.']],
  sources:['pages/sign-in/default','pages/search/default','dialogs/player-entry/invalid-number','dialogs/online-name/default'],
  drift:'The account mock disables autofill. The kit restores purpose-specific autocomplete values, adds a reveal button and shows fixed add-ons alongside the original input styles.',
}
const areaDoc = {
  id:'textarea',title:'Textarea',group:input,
  lead:'Give room messages and athlete biographies enough space to read back.',
  overview:'Use a textarea for a thought that can span lines. The growing version suits a biography. A counted message protects the room limit.',
  parts:[['Label','Say where the words will appear.'],['Writing area','Start with at least two rows.'],['Help','Explain who can read the message.'],['Counter','Show remaining characters.']],
  variants:[['Auto-grow','Increase the writing area as a message wraps.'],['Message counter','Count down from 140 characters.']],
  sizes:['md'],size:'Start at two rows and keep manual vertical resizing available.',
  states:editable,render:field,
  responsive:'Use the full phone column. Keep the counter under the field as tablet and desktop panels widen.',
  theme:'Reuse the text field surface and error colors. Give a read-only invitation a sunken background.',
  role:'Native multiline textbox with an associated output.',keys:[...textKeys,['Enter','Insert a new line.'],['Up / Down','Move between lines.']],
  focus:'Keep the caret visible as lines wrap. A separate action sends the message.',
  label:'Identify the audience. Connect the help text and the current error by ID.',
  motion:'Supported browsers grow the field with the draft. Other browsers keep the resize handle and native scrolling.',
  touch:'Leave room beneath the software keyboard for the explicit send action.',
  content:'Write “Everyone in CD34 can read this” before the player sends a message.',
  contrast:[body,edge,ring,error],tokens:[...fieldTokens,'--text-caption'],
  tips:[['Keep a failed message editable.','Clear the draft on a connection failure.'],['Count the characters remaining.','Reveal the limit only after sending.']],
  api:[['.textarea','Multiline control.'],['.kit-grow','Grow with content when supported.'],['maxlength + output','Keep remaining characters accurate.']],
  sources:['dialogs/lobby-message/default','dialogs/lobby-message/failed','dialogs/lobby-invite/default','dialogs/player-entry/bio'],
  drift:'The kit uses one textarea class for chat and biography and adds progressive content sizing.',
}
const selectDoc = {
  id:'select',title:'Select',group:input,
  lead:'Choose one known value from a short list of legal game settings.',
  overview:'A shot clock offers four settings. A native select keeps the rules panel compact and uses the platform picker on phones.',
  parts:[['Label','Identify the setting.'],['Value','Show the saved value or ask for one.'],['Indicator','Keep a clear opening affordance.'],['List','Offer only supported rules.']],
  variants:[['Native','Start with the current clock.'],['Prompt option','Ask for a choice when no valid duration exists.']],
  sizes,size:'Match the adjacent text field height. Leave space for the arrow even in the small version.',
  states:[...standard,'invalid','required'],render:field,
  responsive:'Keep the picker full width on phones. Use a shared control column for rules at tablet and desktop widths.',
  theme:'Use the text color for the closed arrow and native platform colors in the open list.',
  role:'Native single-select control with platform combobox behavior.',
  keys:[['Tab','Focus the current setting.'],['Arrows','Move through durations.'],['Letters or digits','Find a matching option.'],['Enter / Escape','Confirm or dismiss the platform picker.']],
  focus:'Closing the list returns focus to the select. Changing the value alone keeps the room open.',
  label:'Keep the setting name visible when a value is selected. Mark the blank prompt as disabled.',
  motion:'The operating system controls picker motion. The surrounding row stays in place.',
  touch:'A tap anywhere on the 44-pixel phone control opens the platform picker.',
  content:'Use the same unit for every duration. “Off” clearly identifies an untimed game.',
  contrast:[body,edge,ring,error],tokens:[...fieldTokens,'--space-10'],
  tips:[['Offer Off, 12, 20 and 30 seconds.','Accept an unsupported 19-second duration.'],['Show the existing clock when reopening.','Reset every room to the first option.']],
  api:[['.select','Native picker styling.'],['option[selected]','Set an initial selection.'],['required','Prevent submission of an empty prompt.']],
  sources:['dialogs/lobby-rules/default','dialogs/lobby-rules/invalid','pages/settings/picture'],
  drift:'The kit shares size modifiers with text inputs and adds a disabled prompt for a rejected clock. Existing rooms retain their prior value.',
}

function choice(variant,state,size,id) {
  const radio=['Vertical','Horizontal','Cards','Swatches'].includes(variant)
  const swatches=variant==='Swatches'
  const group=variant==='Group'
  const desc=variant==='Description'
  const invalid=state==='invalid'
  const labels=swatches?['Chalk','Ink','Orange','Blue']:radio?['Public','Private']:group?['All players','Kai','Morgan']:['Invite Kai']
  const line=swatches?'Jersey trim':radio?'Who can join?':'Squad invitations'
  const msg=swatches?'Choose a trim color.':radio?'Choose who can join.':'Invite at least one player.'
  const mixed=state==='indeterminate'
  return `<fieldset class="kit-choice kit-choice--${variant.toLowerCase()}">
    <legend class="field__label">${line}</legend>
    <div class="kit-choice__set">${labels.map((name,i)=>{
      const checked=state==='checked' ? !radio||i===1 : group&&mixed&&i===1
      const extra=invalid?` aria-invalid="true" aria-describedby="${id}-error"`:''
      const type=radio?'radio':'checkbox'
      const mark=!i&&mixed?' data-kit-mixed':''
      const style=swatches?`local-swatch local-swatch--${i}`:'choice'
      return `<label class="${style}"${swatches?` title="${name}"`:''}${i?'':attr(state)}>
        <input type="${type}" name="${id}" value="${name}"${mark}${extra}${disabled(state)}${checked?' checked':''}>
        <span class="${swatches?'sr-only':'choice__text'}">${name}${desc?'<small>Send an invitation to CD34.</small>':''}</span></label>`
    }).join('')}</div>
    ${invalid?`<p class="field__error" id="${id}-error">${msg}</p>`:''}
  </fieldset>`
}

const checkDoc={
  id:'checkbox',title:'Checkbox',group:input,
  lead:'Pick any combination of players for a squad invitation.',
  overview:'Every selected player receives an invite. Use a summary check when the whole roster can be added or removed together.',
  parts:[['Legend','Name the collection.'],['Box','Show a tick for selected and a dash for partly selected.'],['Name','Identify a single recipient.'],['Help','Clarify what the invitation does.']],
  variants:[['Single','Offer a single opt-in.'],['Group','Set all recipients together or pick them independently.'],['Description','Explain who will see the invitation.']],
  sizes:[],size:'The visible box sits inside a full-height label. Line up longer descriptions with the player name.',
  states:[...standard,'checked','indeterminate','invalid'],render:choice,
  responsive:'Stack the roster on all widths. Keep the check aligned with the first line as names wrap.',
  theme:'Render both the dash and tick in the foreground for an accent fill. Use an explicit error message under the group.',
  role:'Native checkboxes inside a fieldset. The summary uses the indeterminate DOM property.',
  keys:[['Tab / Shift + Tab','Move between players.'],['Space','Toggle one row or change the whole roster.']],
  focus:'Toggling All players leaves focus on the summary. Recalculate its checked and mixed values after every child change.',
  label:'Include the player name in each label. Associate the group error with each affected row.',
  motion:'Swap the mark immediately. Respect reduced motion when the fill changes.',
  touch:'A tap anywhere on the 44-pixel row toggles the same box. Keep profile links separate.',
  content:'Use “All players” only when every listed recipient is eligible.',
  contrast:[body,edge,ring,fill,error],tokens:choiceTokens,
  tips:[['Show a dash when only Kai is selected.','Show a tick while Morgan is still excluded.'],['Name each invited player.','Repeat “Invite” without identifying a recipient.']],
  api:[['.choice','Label around the native input and text.'],['.choice__text','Stack the name and explanation.'],['.indeterminate','Set the summary property when only some rows are checked.']],
  sources:['pages/squad/default','pages/squad/empty'],
  drift:'The squad picker supplies the invitation context. All players adds a working mixed-state example to the individual choices.',
}
const radioDoc={
  id:'radio-group',title:'Radio group',group:input,
  lead:'Choose a single room policy or one jersey trim color.',
  overview:'Show alternatives together when players need to compare them. A select suits a long list of durations.',
  parts:[['Legend','Ask one question.'],['Option','Use the same input name across the set.'],['Marker','Identify the selected value by shape.']],
  variants:[['Vertical','Allow long policy labels.'],['Horizontal','Keep two short alternatives together.'],['Cards','Make each policy a large target.'],['Swatches','Preview trim on a small color sample.']],
  sizes:[],size:'Radio dots use the choice size. Cards add space around the label. Swatches keep one comfortably sized target per color.',
  states:[...standard,'checked','invalid'],render:choice,
  responsive:'Wrap the horizontal row and swatches as units. Cards stack when two policies no longer fit.',
  theme:'Keep the jerseys in their team colors. Use the theme ring to show selection on either canvas.',
  role:'A fieldset and legend name the native set of radio inputs. Only one value can be selected.',
  keys:[['Tab / Shift + Tab','Enter or leave the set.'],['Arrow keys','Move and select the adjacent option.'],['Space','Select the focused option.']],
  focus:'Tab returns to the current choice if one exists. The swatch label carries the visible focus outline.',
  label:'Give each color a readable name. Tie an invalid group to its visible correction.',
  motion:'Move the marker without moving the options. Keep the focus indicator visible throughout.',
  touch:'Both the card and its label select the policy. Allow space for thumb input between swatches.',
  content:'Use Public and Private consistently from the room setup through the lobby.',
  contrast:[body,edge,ring,fill,error],tokens:[...choiceTokens,'--radius-full'],
  tips:[['Use one name for both room policies.','Allow Public and Private to remain active together.'],['Name each color and show its marker.','Depend on orange and blue alone.']],
  api:[['.choice input[type=radio]','Native exclusive selection.'],['name','Give each set a unique shared value.'],['.local-swatch','Associate the color sample and hidden name.']],
  sources:['dialogs/online-privacy/default','pages/draft/default','pages/creator/skin'],
  drift:'The kit brings the privacy rows and creator swatches under a common fieldset and gives color choices a larger hit area.',
}
const switchDoc={
  id:'switch',title:'Switch',group:input,
  lead:'Apply a reversible two-state display preference immediately.',
  overview:'Use a switch when the change takes effect at once. Reserve a checkbox for selections saved together later.',
  parts:[['Setting','Keep the same label in both positions.'],['Track','Provide a clear boundary.'],['Thumb','Move between off and on.']],
  variants:[['Label left','Align settings in a list.'],['Label right','Lead a compact preference with its control.'],['Description','Explain where the setting appears.']],
  sizes:[],size:'Keep a single track size. Grow the row for supporting text.',
  states:[...standard,'on','off'],
  render(variant,state){
    const label=`<span class="choice__text">Player names${variant==='Description'?'<small>Show names above players on court.</small>':''}</span>`
    const first=variant==='Label left'
    return `<label class="switch kit-switch"${attr(state)}>${first?label:''}<input type="checkbox" role="switch"${state==='on'?' checked':''}${disabled(state)}>${first?'':label}</label>`
  },
  responsive:'Keep the track at its original width beside wrapped text. Line it up with adjacent preferences on wider screens.',
  theme:'Use accent for the on track and the surface for the thumb. Position provides the same cue without color.',
  role:'Native checkbox with role switch. The checked property exposes its on or off state.',
  keys:[['Tab','Focus the preference.'],['Space','Apply the opposite value.']],
  focus:'The ring surrounds the track. Focus stays on it after each change.',
  label:'Describe the setting once. The screen reader announces the current value separately.',
  motion:'Slide the thumb across the short track. Reduced motion switches position immediately.',
  touch:'Make the entire setting row one target. Never require a drag.',
  content:'“Player names” stays accurate both when names are hidden and when they are visible.',
  contrast:[body,edge,ring,fill],tokens:[...choiceTokens,'--color-bg-surface','--duration-base'],
  tips:[['Apply a name display preference at once.','Hide a required Save step below a switch.'],['Use one stable label.','Change the label to “Turn off” after a tap.']],
  api:[['.switch','Wrap a track and setting label.'],['role=switch','Expose a binary preference.'],['checked','Set the initial on position.']],
  sources:['pages/settings/access','dialogs/lobby-rules/default'],
  drift:'The shared stylesheet supplies the switch. The settings mocks also use On and Off selects. This example isolates the immediate toggle treatment.',
}

const sliderDoc={
  id:'slider',title:'Slider',group:input,
  lead:'Tune a bounded value with a thumb, arrows or direct track input.',
  overview:'A track works for relative changes like lowering music volume. A pair of tracks can express a minimum and maximum without requiring precise dragging.',
  parts:[['Label','Name the affected sound or range endpoint.'],['Track','Set bounds and step size.'],['Thumb','Expose the current position.'],['Output','Show the number and unit.']],
  variants:[['Single','Adjust music volume.'],['Range','Choose the quietest and loudest mix levels.'],['Value and ticks','Add visible quarter marks for comparison.']],
  sizes:[],size:'Allow room for the full 100 percent label. Give the native track a full control row.',
  states:[...standard,'minimum','maximum'],
  render(variant,state,size,id){
    const range=variant==='Range'
    const ticks=variant==='Value and ticks'
    return `<div class="kit-levels">${(range?['Quietest mix','Loudest mix']:['Music']).map((name,i)=>{
      const uid=`${id}-${i}`
      const value=state==='minimum'?0:state==='maximum'?100:range?i?80:20:60
      return `<div class="field">
        <label class="field__label" for="${uid}">${name} (%)</label>
        <input type="range" id="${uid}" min="0" max="100" step="5" value="${value}"${attr(state)}${disabled(state)}${ticks?` list="${id}-marks"`:''}>
        ${ticks?`<datalist id="${id}-marks">${[0,25,50,75,100].map(n=>`<option value="${n}"></option>`).join('')}</datalist><div class="kit-marks" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>`:''}
        <output for="${uid}">${value}%</output></div>`
    }).join('')}</div>`
  },
  responsive:'Tracks take the width of the settings column. Even at desktop widths keep range endpoints stacked for clear labeling.',
  theme:'Let the platform draw the thumb and track with the accent role. Keep the numeric output in the regular foreground.',
  role:'Native range inputs expose slider values. Each endpoint has its own label and associated output.',
  keys:[['Tab','Focus a level.'],['Left / Down','Reduce by five percentage points.'],['Right / Up','Raise by five percentage points.'],['Home / End','Move to the allowed limit.']],
  focus:'Moving a level never shifts focus to the output. A range endpoint stops when it reaches the other value.',
  label:'Include the unit in each name and distinguish the two endpoints in a range.',
  motion:'Keep values synchronized with movement. Avoid easing that would put the number behind the thumb.',
  touch:'Tap a track or drag its thumb. Leave space between neighboring rows for separate gestures.',
  content:'Use percentages for sound levels and reserve zero for silence.',
  contrast:[body,ring],tokens:['--color-accent','--color-fg-default','--target-comfortable','--space-3'],
  tips:[['Show Music at 60%.','Leave the player guessing the exact volume.'],['Keep the lower level at or below the upper level.','Accept a quietest mix of 80% with a maximum of 40%.']],
  api:[['min / max / step','Define valid increments.'],['.kit-levels','Synchronize related tracks.'],['output[for]','Display the current percentage.']],
  sources:['pages/settings/default','pages/creator/default','dialogs/pause/settings'],
  drift:'The settings volume row supplies the single track. Linked mix limits and quarter marks demonstrate extended range behavior.',
}
const wrapperDoc={
  id:'form-field',title:'Form field',group:input,
  lead:'Keep a control, its label and its recovery instructions together.',
  overview:'Use one field wrapper per value. It owns the vertical rhythm and how instructions stay associated as validation changes.',
  parts:[['Label','Say who or what changes.'],['Control','Allow one name or message.'],['Error','Place the fix immediately after the control.'],['Help','Keep the original constraint available.'],['Counter','Update the remaining allowance.']],
  variants:[['Counter','Wrap a short display name.'],['Message counter','Wrap room chat with the same supporting text order.']],
  sizes:[],size:'Separate adjacent parts by one space step. Leave a larger gap between complete fields.',
  states:editable,render:field,
  responsive:'Stack support text below the input at every width. Allow long corrections to wrap before the next field starts.',
  theme:'Use the muted role for hints and danger text with a warning marker for errors. Keep both readable on the surface.',
  role:'A structural wrapper containing the real label, form control, helper and output. The inner input supplies the role.',
  keys:[...textKeys,['Enter','Insert a line break in a multiline message.']],
  focus:'Only the editable part takes focus. The count and help remain outside the Tab order.',
  label:'Match for and id. Describe the input with the help text and append its error ID on failure.',
  motion:'Place the error in normal flow. Refresh the count in place with no entrance effect.',
  touch:'Tapping the visible label moves focus to the input. Keep the count clear of the text entry area.',
  content:'State the limit before typing. Tell players which missing value prevents them from joining.',
  contrast:[body,edge,error,ring],tokens:[...fieldTokens,'--text-label','--text-caption'],
  tips:[['Show “Up to 14 characters” below the name.','Hide the restriction inside the placeholder.'],['Give the correction a unique ID.','Describe every input with one unrelated global error.']],
  api:[['.field','Stack related parts.'],['.field__help / .field__error','Separate stable advice from a current problem.'],['.field__counter','Align the remaining allowance.']],
  sources:['dialogs/online-name/invalid','dialogs/lobby-message/edge','dialogs/player-entry/bio'],
  drift:'Name and message limits retain the mock values. Both expose their remaining characters through an output element.',
}
function form(variant,state,size,id){
  const summary=variant==='Error summary'
  const invalid=state==='invalid'||summary&&state==='default'
  const busy=state==='submitting'
  const inline=variant==='Inline'
  const account=variant==='Single column'||variant==='Two columns'||summary
  const values=inline?['Search']:account?['Text','Email']:['Counter']
  const prompt=inline?'Find a player':account?'Account details':'Room identity'
  const fields=values.map((type,i)=>field(type,invalid?'invalid':state==='default'?'required':state,size,`${id}-${i}`)).join('')
  const destination=inline?'pages/search/default':account?'pages/account/success':'pages/lobby/default'
  return `<form class="kit-form${inline?' kit-inline':''}" action="${mock(destination)}" novalidate${busy?' aria-busy="true"':''}>
    <div class="form-summary" tabindex="-1"${invalid?'':' hidden'}><strong>Review these fields</strong>
      <ul>${invalid?values.map((v,i)=>`<li><a href="#${id}-${i}">${formats[v][4]}</a></li>`).join(''):''}</ul></div>
    <fieldset${disabled(state)}><legend class="field__label">${prompt}</legend><div class="kit-fields${variant==='Two columns'?' kit-columns':''}">${fields}</div></fieldset>
    <div class="form-actions">
      ${variant==='Actions bar'?`<a class="btn btn--ghost" href="${mock('pages/lobby/default')}">Cancel</a>`:''}
      <button type="submit" class="btn btn--primary"${busy?' aria-busy="true"':''}${disabled(state)}${attr(state)}>${inline?'Search':'Save'}</button>
      ${busy?'<span role="status">Working…</span>':''}</div>
  </form>`
}
const formDoc={
  id:'form-layout',title:'Form layout',group:input,
  lead:'Arrange related fields around one clear submission.',
  overview:'A labeled fieldset keeps account details together. Short searches fit inline, while longer edits benefit from a dedicated actions row.',
  parts:[['Legend','Describe the task.'],['Summary','List the affected fields as links.'],['Fields','Follow reading order in the source.'],['Actions','Keep submission after the last field.']],
  variants:[['Single column','Lead from name to account email.'],['Two columns','Pair short values where space permits.'],['Inline','Keep a search and its action adjacent.'],['Actions bar','Allow a room edit to be canceled.'],['Error summary','Jump directly to each rejected value.']],
  sizes:[],size:'Use regular controls throughout one form. Increase space between field groups before widening the inputs.',
  states:[...standard,'invalid','submitting'],render:form,
  responsive:'Stack fields on small phones. Place a second column only when both labels and values fit. Let the actions wrap at the end.',
  theme:'Give the summary a danger edge and use normal underlined links to each affected field. Give Save the primary fill.',
  role:'Native form and fieldset with legend. Custom validation uses novalidate, an initially hidden summary and linked field messages.',
  keys:[['Tab / Shift + Tab','Follow the form order.'],['Enter','Submit a single-line field or follow a summary link.'],['Space','Activate the focused action.']],
  focus:'A failed submission focuses the summary. Each linked correction moves directly to its field. Preserve values while correcting them.',
  label:'Keep the legend specific to the task. Every summary link names a single correction.',
  motion:'Add errors before the affected group in normal flow. A pending action also shows text when motion is reduced.',
  touch:'Keep Cancel and Save separated and reachable below the fields when they stack.',
  content:'Use the same correction in the summary and beside the input. Use a verb that matches the result.',
  contrast:[body,edge,ring,fill,error],tokens:[...fieldTokens,'--space-3','--space-4','--measure-panel'],
  tips:[['Link the email problem to Email address.','Put a generic failure at the bottom of the page.'],['Expose Working while Save is busy.','Allow repeat submissions while saving.']],
  api:[['.kit-form','Group the task with its submit action.'],['novalidate','Route validation through the linked summary.'],['.form-summary','Show and focus the corrections.'],['.form-actions','Align the final actions.']],
  sources:['pages/account/default','pages/sign-up/invalid','pages/account/submitting'],
  drift:'Examples open local result mocks on valid submission. Field values stay out of the URL. The two-column layout collapses to match the single-column mobile form.',
}

function keyboard(variant,state,size,id){
  const code=variant==='Room code', digits=variant==='Number', name=variant==='Name'
  const limit=code?4:digits?2:name?14:140
  const alphabet=code?'CDFGHJKLMNPQRTVWXZ3479':digits?'1234567890':"1234567890QWERTYUIOPASDFGHJKLZXCVBNM.-'"
  const title=code?'Room code':digits?'Jersey number':name?'Display name':'Room message'
  const invalid=state==='invalid'
  const full=state==='full'
  const value=invalid?(code?'CD':digits?'284':''):
    full?(code?'CD34':digits?'24':name?'Rookie on Fire':'Meet on the pier. '.repeat(8).slice(0,limit)):
    code?'CD':digits?'2':name?'Kai':'One more?'
  const hint=code?'Enter four symbols.':digits?'Use one or two digits.':name?'Enter a name.':'Enter a room message.'
  const button=(k,i)=>`<button type="button" class="net-key" data-kit-key="${k}"${disabled(state)}${i===0?attr(state):''}>${k}</button>`
  return `<div class="kit-board" data-key-mode="${code?'code':digits?'digits':'text'}">
    <div class="field"><label class="field__label" for="${id}">${title}</label>
      <input class="input" id="${id}" type="text" maxlength="${limit}" value="${value}" required aria-describedby="${id}-hint"${disabled(state)}${invalid?' aria-invalid="true"':''}${digits?' inputmode="numeric" pattern="[0-9]{1,2}"':code?' pattern="[CDFGHJKLMNPQRTVWXZ3479]{4}" autocapitalize="characters"':''}>
      <small class="${invalid?'field__error':'field__help'}" id="${id}-hint">${hint}</small>
      <output for="${id}" data-kit-count class="field__counter">${Math.max(0,limit-value.length)} ${limit-value.length===1?'character':'characters'} left</output>
    </div>
    <div class="net-keyboard" role="group" aria-label="${title} keyboard">
      <div class="kit-board__keys">${[...alphabet].map(button).join('')}</div>
      <div>${!code&&!digits?button('Space'):''}${button('Delete')}</div>
    </div>
  </div>`
}
const keyboardDoc={
  id:'on-screen-keyboard',title:'On-screen keyboard',group:input,
  lead:'Enter a room code, jersey number or message without a physical keyboard.',
  overview:'Use this pad alongside an editable field when a player may be using a controller. The ordinary keyboard and paste remain available.',
  parts:[['Field','Expose the value and selection.'],['Hint','Identify the required format.'],['Keys','Offer valid characters in a named group.'],['Edit row','Keep Delete available when the limit is reached.']],
  variants:[['Room code','Offer the room alphabet and four digits.'],['Name','Use the 14-character nickname limit.'],['Chat','Allow up to 140 message characters.'],['Number','Use ten digits for a jersey number.']],
  sizes:[],size:'Keep the key height consistent and give Space and Delete the width of the edit row.',
  states:[...standard,'invalid','full'],render:keyboard,
  responsive:'Wrap character keys inside the current panel. Keep the edit row last and let it span the full phone width.',
  theme:'Use a sunken surface and a reinforced bottom border. Hover and focus use the accent foreground pair.',
  role:'Native text input paired with a labeled group of buttons. Buttons insert at the caret without submitting.',
  keys:[['Tab / Shift + Tab','Move between the field and key buttons.'],['Enter / Space','Press a focused key.'],['Backspace','Remove the previous character in the field.']],
  focus:'A key press keeps focus on the active button for repeated entry. Clicking the input restores normal caret editing.',
  label:'Name the whole keyboard for the field it edits. Read Space and Delete as words.',
  motion:'Show a short surface change on press. Update the count immediately.',
  touch:'Each key has a full control height and at least the minimum target width. Use the wide final row for corrections.',
  content:'Show the valid code alphabet and keep leading zeros in number entry.',
  contrast:[body,ring,edge,fill,error],tokens:['--color-bg-surface-sunken','--color-border-strong','--target-comfortable','--target-min','--space-1'],
  tips:[['Let Delete repair the invalid jersey number 284.','Block every key when a value is too long.'],['Keep the code pad limited to supported symbols.','Offer letters that cannot occur in a room key.']],
  api:[['.net-keyboard','Group the character area with editing keys.'],['.net-key[data-kit-key]','Use the visible name as the edit command.'],['maxlength','Limit insertions while allowing replacement.']],
  sources:['dialogs/online-code/default','dialogs/online-name/default','dialogs/lobby-message/controller','dialogs/player-entry/invalid-number'],
  drift:'The room alphabet, limits and deletion behavior match the mocks. A wrapping character grid allows the same keys to fit smaller specimen cells.',
}

export const components=[buttonDoc,groupDoc,linkDoc,menuDoc,textDoc,areaDoc,selectDoc,checkDoc,radioDoc,switchDoc,sliderDoc,wrapperDoc,formDoc,keyboardDoc]

export const css=`
.kit-action,.kit-menu,.kit-buttons,.kit-switch { min-width:0;max-width:100% }
.kit-action,.kit-menu { margin:0 }
.kit-action .btn,.kit-buttons .btn,.kit-menu .btn,.kit-form .btn { max-width:100%;white-space:normal;line-height:normal }
.kit-buttons { flex-wrap:wrap;row-gap:var(--space-1) }
.kit-buttons .btn:focus-visible { z-index:var(--z-dropdown) }
.kit-wide { width:100% }
.kit-action [aria-pressed=true]::before,.kit-buttons [aria-pressed=true]::before,.kit-menu [aria-checked=true]::before { content:'✓' / '' }
.kit-link--solo { display:inline-flex;align-items:center;gap:var(--space-2);min-height:var(--target-comfortable) }
.kit-link:is(:visited,[data-state=visited]) { color:var(--color-fg-muted) }
.kit-link:is(:active,[data-state=active]) { color:var(--color-fg-link-hover);background:var(--color-bg-subtle) }
.kit-link[aria-disabled] { color:var(--color-fg-disabled);cursor:not-allowed }
.kit-menu .menu { position:static;min-width:0;width:var(--measure-column);max-width:100%;animation:none }
.kit-menu .menu__item { min-height:var(--target-comfortable);white-space:normal }
.kit-menu .menu__item:focus-visible { outline:var(--focus-ring-width) solid var(--color-focus-ring);outline-offset:0 }
.kit-menu .menu[hidden],.kit-form [hidden] { display:none }
.kit-field,.kit-choice,.kit-levels,.kit-board,.kit-form { width:100%;min-width:0;max-width:var(--measure-narrow);white-space:normal;overflow-wrap:anywhere }
.kit-field .input,.kit-field .select,.kit-field .textarea,.kit-board .input { min-width:0;max-width:100% }
.kit-field .input-group .btn,.kit-field .input-group .addon { flex:none;white-space:nowrap }
.kit-field :is(.input,.select,.textarea):is(:active,[data-state=active]) { border-color:var(--color-focus-ring);background:var(--color-bg-subtle) }
.kit-field .kit-grow { field-sizing:content }
.kit-field .textarea[readonly] { background:var(--color-bg-surface-sunken) }
.kit-field .field__help,.kit-field .field__error,.kit-choice .field__error { margin:0 }
.kit-choice,.kit-form fieldset { min-width:0;margin:0;padding:0;border:0 }
.kit-choice legend,.kit-form legend { padding:0;margin-bottom:var(--space-2) }
.kit-choice__set,.kit-form,.kit-fields,.kit-board,.kit-levels { display:grid;gap:var(--space-3);grid-template-columns:minmax(0,1fr) }
.kit-choice__set { gap:var(--space-1) }
.kit-choice--horizontal .kit-choice__set,.kit-choice--swatches .kit-choice__set { display:flex;gap:var(--space-3);flex-wrap:wrap }
.kit-choice--cards .kit-choice__set { grid-template-columns:repeat(auto-fit,minmax(min(var(--measure-board),100%),1fr)) }
.kit-choice--cards .choice { border:var(--line) solid var(--color-border-strong);border-radius:var(--radius-md);padding:var(--space-3) }
.kit-choice--cards .choice:has(:checked) { background:var(--color-accent-subtle);border-color:var(--color-accent) }
.kit-choice label,.kit-switch { min-height:var(--target-comfortable);min-width:var(--target-comfortable) }
.kit-choice .choice { padding-block:var(--space-2) }
.kit-choice .choice:is(:hover,[data-state=hover]),.kit-switch:is(:hover,[data-state=hover]) { background:var(--color-bg-subtle) }
.kit-choice label:is(:active,[data-state=active]),.kit-switch:is(:active,[data-state=active]) { box-shadow:inset 0 0 0 var(--stroke) var(--color-border-strong) }
.kit-choice label:has(:disabled),.kit-switch:has(:disabled),.kit-board .net-key:disabled { opacity:0.6;cursor:not-allowed }
.kit-levels .field { min-width:0 }
.kit-levels input { width:100%;min-height:var(--target-comfortable);margin:0;accent-color:var(--color-accent) }
.kit-levels input:is(:hover,[data-state=hover]) { background:var(--color-bg-subtle) }
.kit-levels input:is(:active,[data-state=active]) { accent-color:var(--color-fg-accent) }
.kit-levels output { justify-self:end;font:var(--text-label) }
.kit-marks { display:flex;justify-content:space-between;font:var(--text-caption) }
.kit-form,.kit-board { max-width:var(--measure-panel) }
.kit-form .form-summary { padding:var(--space-3);background:var(--color-bg-subtle) }
.kit-form .form-summary ul { margin:0;padding-inline-start:var(--space-4) }
.kit-columns { grid-template-columns:repeat(auto-fit,minmax(min(var(--measure-board),100%),1fr)) }
.kit-inline { display:flex;flex-wrap:wrap;align-items:center }
.kit-inline .form-summary { flex:1 0 100% }
.kit-inline fieldset { flex:1 1 var(--measure-column) }
.kit-form .form-actions { padding-top:0;align-items:center }
.kit-board .net-keyboard > .kit-board__keys { display:grid;grid-template-columns:repeat(auto-fit,minmax(var(--target-comfortable),1fr)) }
.kit-board .net-key:is(:active,[data-state=active]) { border-bottom:var(--line) solid var(--color-focus-ring);background:var(--color-bg-subtle-hover);color:var(--color-fg-default) }
@media (max-width: 48rem) {
  .kit-field :is(.input,.select),.kit-form .btn,.kit-action .btn,.kit-buttons .btn,.kit-menu .btn { min-height:var(--target-comfortable) }
}
`

export const script=String.raw`
const toggleKit=(el,attr)=>{
  const value=el.getAttribute(attr)!=='true'
  el.setAttribute(attr,String(value))
  return value
}
document.querySelectorAll('[data-kit-mixed]').forEach(el=>el.indeterminate=true)
document.querySelectorAll('.kit-choice--group').forEach(group=>{
  const [all,...rows]=group.querySelectorAll('input')
  group.addEventListener('change',e=>{
    if(e.target===all)rows.forEach(row=>row.checked=all.checked)
    all.checked=rows.every(row=>row.checked)
    all.indeterminate=!all.checked&&rows.some(row=>row.checked)
  })
})
document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.hasAttribute('data-kit-press'))toggleKit(btn,'aria-pressed')
  const group=btn.closest('[data-kit-group]')
  if(group){
    if(group.dataset.kitGroup==='one')group.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)))
    else toggleKit(btn,'aria-pressed')
  }
  const target=document.getElementById(btn.getAttribute('aria-controls'))
  if(btn.hasAttribute('data-kit-password'))target.type=toggleKit(btn,'aria-pressed')?'text':'password'
  if(btn.hasAttribute('data-kit-expand'))target.hidden=!toggleKit(btn,'aria-expanded')
  const key=btn.dataset.kitKey
  if(key){
    const field=btn.closest('.kit-board').querySelector('input')
    let start=field.selectionStart,end=field.selectionEnd
    const text=key==='Delete'?'':key==='Space'?' ':key
    if(!text&&start===end)start=Math.max(0,start-1)
    if(text&&field.value.length-end+start+text.length>field.maxLength)return
    field.setRangeText(text,start,end,'end')
    field.dispatchEvent(new Event('input',{bubbles:true}))
  }
})
document.querySelectorAll('.kit-board input').forEach(el=>{
  el.setSelectionRange(el.value.length,el.value.length)
})
document.addEventListener('input',e=>{
  const field=e.target
  const board=field.closest('.kit-board')
  if(board){
    const current=field.value, mode=board.dataset.keyMode
    const next=mode==='code'?current.toUpperCase().replace(/[\s-]/g,''):mode==='digits'?current.replace(/\D/g,''):current
    if(current!==next)field.value=next
    if(field.validity.valid&&field.value.length<=field.maxLength){
      field.removeAttribute('aria-invalid')
      board.querySelector('small').className='field__help'
    }
  }
  const counter=field.closest('.field')?.querySelector('[data-kit-count]')
  if(counter){
    const remaining=Math.max(0,field.maxLength-field.value.length)
    counter.textContent=remaining+(remaining===1?' character left':' characters left')
  }
  const tracks=field.closest('.kit-levels')
  if(tracks){
    const [low,high]=tracks.querySelectorAll('input')
    if(high&&low.valueAsNumber>high.valueAsNumber)field.value=field===high?low.value:high.value
    field.parentElement.querySelector('output').value=field.value+'%'
  }
})
document.querySelectorAll('.kit-form').forEach(form=>{
  const summary=form.querySelector('.form-summary')
  const fields=[...form.querySelectorAll('input')]
  fields.forEach(field=>{
    if(!field.disabled){
      field.required=true
      const label=field.parentElement.querySelector('label')
      if(!label.textContent.includes('(required)'))label.textContent+=' (required)'
    }
  })
  form.addEventListener('submit',e=>{
    const list=summary.querySelector('ul')
    list.replaceChildren()
    for(const field of fields){
      const box=field.closest('.kit-field')
      const hint=box.querySelector('small')
      box.querySelector('.field__error')?.remove()
      field.removeAttribute('aria-invalid')
      field.setAttribute('aria-describedby',hint.id)
      if(field.validity.valid&&field.value.trim())continue
      const msg=document.createElement('p')
      msg.id=field.id+'-error'
      msg.className='field__error'
      msg.textContent=field.type==='email'?'Enter an address with a domain.':field.type==='search'?'Enter a search term.':'Enter at least one visible character.'
      field.after(msg)
      field.setAttribute('aria-describedby',hint.id+' '+msg.id)
      field.setAttribute('aria-invalid','true')
      const link=document.createElement('a')
      link.href='#'+field.id
      link.textContent=msg.textContent
      const item=document.createElement('li')
      item.append(link)
      list.append(item)
    }
    summary.hidden=!list.children.length
    if(!summary.hidden){
      e.preventDefault()
      summary.focus()
    }
  })
})
document.querySelectorAll('.kit-menu').forEach(root=>{
  const trigger=root.querySelector('[aria-haspopup]')
  const list=root.querySelector('.menu')
  const items=[...root.querySelectorAll('.menu__item')]
  let engaged=false
  function show(open,index=0){
    engaged=open
    trigger.setAttribute('aria-expanded',String(open))
    list.hidden=!open
    if(open)items.at(index).focus()
  }
  trigger.addEventListener('click',()=>show(list.hidden))
  root.addEventListener('focusin',()=>engaged=true)
  root.addEventListener('focusout',e=>{
    if(engaged&&!root.contains(e.relatedTarget))show(false)
  })
  document.addEventListener('pointerdown',e=>{
    if(engaged&&!root.contains(e.target))show(false)
  })
  list.addEventListener('click',e=>{
    const item=e.target.closest('.menu__item')
    if(item?.hasAttribute('aria-disabled'))e.preventDefault()
    if(item?.hasAttribute('aria-checked'))toggleKit(item,'aria-checked')
  })
  root.addEventListener('keydown',e=>{
    const i=items.indexOf(e.target)
    let next
    if(e.key==='Escape'&&!list.hidden){ show(false);trigger.focus() }
    else if(e.key==='ArrowDown')next=(i+1)%items.length
    else if(e.key==='ArrowUp')next=i<=0?-1:i-1
    else if(i<0)return
    else if(e.key==='Home')next=0
    else if(e.key==='End')next=-1
    else if(e.key===' '||e.key==='Enter')items[i].click()
    else if(e.key==='Tab'){
      if(e.shiftKey){e.preventDefault();show(false);trigger.focus()}
      return
    }else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){
      const order=items.slice(i+1).concat(items.slice(0,i+1))
      const match=order.find(item=>item.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()))
      if(!match)return
      next=items.indexOf(match)
    }else return
    e.preventDefault()
    if(next!==undefined)show(true,next)
  })
})
`
