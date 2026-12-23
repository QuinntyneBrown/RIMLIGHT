// Multiplayer examples keep the directory, roster and live notices in mock vocabulary.
const group='Online play'
const fg='--color-fg-default|--color-bg-surface'
const ring='--color-focus-ring|--color-bg-surface'
const status=t=>'--color-'+t+'-fg|--color-'+t+'-bg'
const href=p=>'../../mocks/'+p+'.html'
const states=['default','hover','focus','active','disabled']
const keys=[['Tab / Shift + Tab','Move between available destinations.'],['Enter','Follow the focused link.']]
const mark=state=>['hover','focus','active'].includes(state)?` data-state="${state}"`:''
const route=(path,label,s,style='btn')=>`<a class="${style}" ${s==='disabled'?'role="link" aria-disabled="true"':`href="${href(path)}"`}${mark(s)}>${label}</a>`
const rooms={
  'Open court':['pier','Saltwater Pier','Kai','About to start',2,'FG79','pages/online/selected'],
  'In play':['lantern','Lantern Row','Pat','Playing',4,'MJ43','pages/lobby/playing'],
  'Watch only':['underline','The Underline','Alex','Full · Watch',6,'CD34','pages/lobby/spectator'],
}
function card(v,s){
  const [art,name,host,phase,n,code,to]=rooms[v]
  if(s==='loading')return '<div class="mp-room" role="status"><div class="net-room"><span class="skeleton net-room__art"></span><span>Finding open courts…</span></div></div>'
  const pips=Array.from({length:6},(_,i)=>`<i${i<n?' class="net-filled"':''}></i>`).join('')
  const image=s==='missing art'?'<span aria-hidden="true">◯</span>':`<img alt="" src="../../../frontend/public/img/courts/${art}.webp">`
  const content=`<span class="net-room__art">${image}</span>
    <span class="net-room__copy"><strong class="display">${name}</strong><small><bdi>${s==='long name'?'RooftopRocket7':host}</bdi> · ${s==='disabled'?'Offline':phase}</small></span>
    <span class="net-occupancy"><span class="net-pips" aria-hidden="true">${pips}</span><small>${n} of 6<span class="sr-only"> seats taken</span></small></span>
    <strong class="net-code">${code}</strong>`
  return `<div class="mp-room">${route(to,content,s,'net-room')}</div>`
}
const directory={
  group,id:'room-card',title:'Room card',lead:'Show who is playing, where they are and whether there is room to join.',
  overview:'Use one linked row per public room in Open courts. Players can compare host, court, stage and remaining seats before opening a preview.',
  parts:[['Photo','Crop a court still inside the slanted frame.'],['Court and host','Lead with the venue, then show host and phase.'],['Capacity','Pair six pips with the occupied seat count.'],['Code','Keep four symbols together.']],
  variants:[['Open court','Preview the pier before tip-off.'],['In play','Open a game already in progress.'],['Watch only','Offer a spectator place when all six seats are taken.']],
  sizes:[],size:'A compact row preserves the court name, count and code even without room for the pips.',
  states:[...states,'loading','missing art','long name'],render:card,
  responsive:'Stack the count under the code in narrow lists. Bring back the pips and wider image when the card has room.',
  theme:'Keep the photo unchanged in both themes. On hover, use the accent edge and tinted background across the whole row.',
  role:'One link for each room. Seat text remains available when the decorative pips disappear.',keys,
  focus:'Wrap the ring around the row. Return to the same public room after closing its preview.',
  label:'Keep host names in bdi elements. The accessible link includes the court, phase, seat count and code.',
  motion:'Reveal artwork without changing row height. Keep the text in place when the thumbnail is missing.',
  touch:'Make the whole row one target. Keep the code inside the link so it cannot trigger a second action.',
  content:'Say “Full · Watch” when spectators are allowed. A player count excludes spectators.',
  contrast:[fg,ring],tokens:['--color-bg-surface-sunken','--color-accent-subtle','--color-fg-accent','--net-slat','--font-family-mono'],
  tips:[['Show 2 of 6 beside the pips.','Hide capacity behind a hover gesture.'],['Keep the venue visible when the picture fails.','Remove the room from the list on image failure.']],
  api:[['.net-room','Create a single linked row.'],['.net-occupancy','Group decorative pips with a numeric count.'],['.net-code','Expose the room identifier.']],
  sources:['pages/online/default','pages/online/selected','pages/online/partial','pages/online/edge'],
  drift:'The directory switches layouts at a viewport breakpoint. Isolated examples use container width so the same compact row fits inside a narrow table cell.',
}
function seat(v,s){
  const open=v==='Open',mine=v==='Your seat',cpu=v==='CPU',locked=s==='locked'
  const art=mine?'thorn':cpu?'orchid':'pipa'
  const title=mine?'Alex · Host · You':cpu?'CPU':s==='away'?'Kai · Away':'Kai · Choosing'
  const button=locked?'':open?route('dialogs/lobby-invite/default','Invite',s,'btn btn--sm'):
    mine?route('dialogs/lobby-pick/default','Pick yours',s,'btn btn--sm btn--link'):
    cpu?route('dialogs/lobby-pick/cpu','Pick for them',s,'btn btn--sm btn--link'):
    route('dialogs/lobby-remove/default','Remove Kai',s,'btn btn--sm btn--link')
  const body=s==='loading'?'<span class="net-face skeleton" aria-hidden="true"></span><span role="status">Loading seat…</span>':
    open?`<span class="net-open" aria-hidden="true">+</span><div class="net-seat__body"><strong>Open seat</strong>${button}</div>`:
    `<img class="net-face" src="../../../frontend/public/img/portraits/${art}.webp" alt="">
    <div class="net-seat__body"><small>${title}</small><strong class="display">${art}</strong>
    ${button||`<small>${cpu?'Computer':'24 ms'}</small>`}</div>`
  return `<ol class="mp-seat net-list${v==='Guest'?' mp-seat--blue':''}" aria-label="${v==='Guest'?'Blue':'Orange'} team">
    <li class="net-seat${open?' net-seat--open':mine?' net-seat--me':''}">${body}</li></ol>`
}
const lobby={
  group,id:'lobby-seat',title:'Lobby seat',lead:'Pair a player with an athlete and the action allowed for that seat.',
  overview:'Each team has three ordered places. A host can invite friends, choose a CPU athlete or open a removal confirmation. The roster locks during a countdown.',
  parts:[['Team edge','Carry the team color from the roster.'],['Portrait','Show the athlete or an open marker.'],['Player line','State the owner and role.'],['Action','Expose only a permitted change.']],
  variants:[['Your seat','Identify yourself and change your athlete.'],['Guest','Show the host’s removal action for Kai.'],['CPU','Let the host choose a computer player.'],['Open','Invite another player into the room.']],
  sizes:[],size:'Use a consistent portrait slot across empty and occupied seats. Let the text column grow for long names.',
  states:[...states,'loading','locked'],render:seat,
  responsive:'Keep the portrait and athlete side by side in a narrow roster. Place the two teams in separate columns when space permits.',
  theme:'Use the Orange or Blue team edge and a subtle accent surface for your own seat. The word You remains visible.',
  role:'List item inside an ordered team roster with a native link for edits.',keys,
  focus:'Focus the edit link inside the seat. After a picker closes, return to the originating seat if still available.',
  label:'Identify the team on the list. Repeat the guest’s name in a removal action. Decorative portraits have empty alt text.',
  motion:'Keep the roster order stable when a host locks editing. Update the action area without moving focus to another team.',
  touch:'Keep the edit link separate from the portrait and make its hit area at least one comfortable target tall.',
  content:'Distinguish the person from the athlete. Alex is the host and Thorn is the pick.',
  contrast:[fg,ring],tokens:['--net-portrait','--net-team-size','--color-accent-subtle','--hot','--cold'],
  tips:[['Show Pick yours under your athlete.','Offer another guest control of your seat.'],['Route Remove Kai to a confirmation.','Eject a player by tapping their portrait.']],
  api:[['.net-seat','Render one ordered roster position.'],['.net-seat--me','Highlight the current user.'],['.net-seat--open','Replace the portrait with an invitation.']],
  sources:['pages/lobby/default','pages/lobby/private','pages/lobby/countdown','pages/lobby/loading'],
  drift:'The specimen shows a single seat per named team list. A full roster combines three positions and the series score.',
}

function code(v,s,size,id){
  const invalid=s==='invalid'
  const busy=s==='busy'
  const attrs=busy||s==='disabled'?' disabled':''
  if(v==='Invitation'){
    return `<div class="mp-ticket">
      <p class="display net-invite"><span class="sr-only">Room code </span>CD34</p>
      <label class="field"><span class="field__label">Room invitation</span>
      <textarea class="textarea" rows="3" readonly${attrs}>Play RIMLIGHT with me&#10;https://claude.ai/artifact/2thuyLYPwWowLF42xUBX9o#CD34</textarea></label>
      ${invalid?'<span class="field__error">Clipboard unavailable. Select the link and copy it by hand.</span>':''}
      ${busy?'<span role="status">Copying invitation…</span>':route('notifications/lobby-notice/success',invalid?'Try again':'Copy invitation',s,'btn btn--primary')}</div>`
  }
  return `<form class="mp-ticket net-form" action="${href('pages/online/calling')}">
    <div class="field"><label class="field__label" for="${id}">Room code</label>
      <input class="input net-code-field" id="${id}" type="text" required value="${invalid?'CD':'CD34'}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" pattern="[CDFGHJKLMNPQRTVWXZ3479]{4}" aria-describedby="${id}-hint"${mark(s)}${attrs}${invalid?' aria-invalid="true"':''}>
      <small class="${invalid?'field__error':'field__help'}" id="${id}-hint">${invalid?'Enter all four symbols.':'Use the four symbols from the host.'}</small></div>
    <button type="submit" class="btn btn--primary"${attrs}>${busy?'Calling…':'Walk in'}</button></form>`
}
const ticket={
  group,id:'room-code',title:'Room code',lead:'Pass a four-character invitation from a host to a guest.',
  overview:'Hosts share a code and selectable link. Guests can type the same code in the directory without opening the link.',
  parts:[['Identifier','Retain all four uppercase symbols.'],['Help','Give a concrete correction or a manual copying fallback.'],['Action','Advance to a connection or copy result.']],
  variants:[['Invitation','Offer the room code and full invitation to a host.'],['Entry','Validate the four symbols before attempting to join.']],
  sizes:[],size:'Use display type on the ticket and spaced monospace type in the join field.',
  states:[...states,'busy','invalid'],render:code,
  responsive:'Keep the four symbols together at every width. Allow the URL to wrap in a selectable area below the ticket.',
  theme:'The ticket retains the ink and orange court colors. The editable field uses the current theme and focus ring.',
  role:'A read-only textarea exposes the complete invitation. A separate labeled text input uses a required four-symbol pattern.',
  keys:[...keys,['Ctrl or Command + A','Select the full invitation in its field.'],['Ctrl or Command + C','Copy selected text.'],['Enter in the code field','Join after the code passes validation.']],
  focus:'After a clipboard failure, keep the full invitation available to select. Native validation focuses the code on a rejected submission.',
  label:'Name the read-only value Room invitation and the join input Room code. Associate format help with the input.',
  motion:'Keep the code visible during copying. Replace the action with a pending message until it finishes.',
  touch:'Offer an explicit copy action and allow long-press selection in the text area.',
  content:'Keep the link fragment identical to the ticket. Room symbols use CDFGHJKLMNPQRTVWXZ and 3479.',
  contrast:[fg,ring,'--color-danger-fg|--color-bg-surface'],tokens:['--ink','--hot','--net-code-tracking','--font-family-mono','--color-danger-fg'],
  tips:[['Show CD34 beside a link ending in #CD34.','Replace the accessible link with an image.'],['Keep the invitation selectable after copy fails.','Hide the only way to share a private room.']],
  api:[['.net-invite','Display the four-symbol ticket.'],['.net-code-field','Style a native code input.'],['maxlength + pattern','Limit length and validate the supported alphabet.']],
  sources:['dialogs/lobby-invite/default','dialogs/lobby-invite/failed','dialogs/online-code/default','dialogs/online-code/invalid'],
  drift:'Copy invitation opens the mock success notice without touching the clipboard. The entry example opens the calling screen for any valid format and omits the separate on-screen keyboard.',
}
function chat(v,s,size,id){
  const busy=s==='busy', failed=s==='failed'
  const target=failed?'dialogs/lobby-message/failed':'dialogs/lobby-message/default'
  const feed=v==='Room history'
  const lines=feed?`<div role="log" aria-labelledby="${id}">
    <ol><li><b>Alex</b> Ready to go?</li><li><b>Kai</b> Yes!</li><li><bdi>ليلى</bdi> · One more on the pier?</li></ol></div>`:
    `<div class="mp-replies">${['Run it.','One more.','Switch courts?','Good game.'].map((t,i)=>route('notifications/lobby-notice/message-sent',t,busy||s==='disabled'?'disabled':!i?s:'')).join('')}</div>`
  return `<div class="net-chat mp-chat">
      <div class="net-row"><strong id="${id}" class="display">${feed?'Room chat':'Say something'}</strong><small>${feed?'Pat is watching':'To everybody in CD34'}</small></div>
      ${failed?'<span class="field__error">Message didn’t go through. Try again.</span>':''}
      ${lines}
      ${busy?'<span role="status">Sending to the room…</span>':route(feed?'dialogs/lobby-chat/default':target,feed?'Say something':failed?'Try again':'Write your own',feed?s:s==='disabled'?s:'','btn btn--block')}
    </div>`
}
const conversation={
  group,id:'chat',title:'Chat',lead:'Follow a lobby conversation and send a short reply to the room.',
  overview:'Keep the latest lines beside the team roster. Use the reply picker for common phrases and the message editor for a custom line.',
  parts:[['Heading','Identify the room or audience.'],['Log','Keep messages in chronological order.'],['Sender','Isolate player names from message direction.'],['Reply','Offer preset lines or open the editor.']],
  variants:[['Room history','Read the latest messages before replying.'],['Quick replies','Send a familiar phrase or write a new one.']],
  sizes:[],size:'Use compact message text inside a padded panel. Give each preset its own full-height button.',
  states:[...states,'busy','failed'],render:chat,
  responsive:'Wrap the audience below the title on phones. Stack replies in tight spaces and split them into columns with more room.',
  theme:'Use accent text for sender names on the surface. Keep message bodies in the default foreground.',
  role:'An ordered list in a named log exposes the conversation. Links open the reply picker, editor or mock send notice.',keys,
  focus:'Incoming lines leave focus on the current action. The reply picker returns to the conversation after sending.',
  label:'Name the log from the heading and keep the audience visible before any send action.',
  motion:'Add a line in reading order. Avoid auto-scrolling away from older text while someone is reading it.',
  touch:'Allow tapping a phrase directly. Keep sufficient separation between adjacent preset actions.',
  content:'Messages can contain 140 characters. The room keeps the 40 most recent messages.',
  contrast:[fg,ring,'--color-danger-fg|--color-bg-surface'],tokens:['--color-fg-accent','--color-fg-default','--font-size-sm','--space-2','--target-comfortable'],
  tips:[['Show “To everybody in CD34” before sending.','Imply a private reply to the last speaker.'],['Offer another attempt when delivery fails.','Add an unsent message to the confirmed log.']],
  api:[['.net-chat','Group history and reply actions.'],['role=log','Announce new messages in order.'],['bdi','Isolate a sender name from the surrounding sentence.']],
  sources:['pages/lobby/edge','dialogs/lobby-chat/default','dialogs/lobby-chat/failed','dialogs/lobby-message/default'],
  drift:'The quick picker shows four of the ten preset phrases to fit beside the log. Preset links open the local message-sent notice.',
}

const connection={
  group,id:'connection-status',title:'Connection status',lead:'Explain what a lost connection means for a player’s seat.',
  overview:'Show a compact status during play and a more explicit message when the room stops answering. Separate the reconnection window from the seat reservation.',
  parts:[['Status','State what happened in plain language.'],['Room','Identify which game is affected.'],['Next step','Say whether the game retries automatically.']],
  variants:[['Compact','Show a concise state beside the roster.'],['Notice','Explain a change and what the room will do next.']],
  sizes:[],size:'Reserve a single row for short badges. Let a full notice grow to accommodate recovery instructions.',
  states:['default','connecting','reconnecting','failed','recovered','seat released'],
  render(v,s){
    const [tone,summary,detail]=({
      default:['success','Connected · 24 ms','You’re in CD34. Choose your athlete to get ready.'],
      connecting:['info','Calling again…','Trying room CD34. You can leave the call at any time.'],
      reconnecting:['warning','Lost the line','Trying again for up to 60 seconds. Your seat stays reserved for 15 seconds.'],
      failed:['danger','Off the court','The room stopped answering. Rejoin with your code or leave and find another game.'],
      recovered:['success','Back on the court','You rejoined CD34. Your place and athlete are still here.'],
      'seat released':['info','A blue seat opened','Kai has been offline for 15 seconds. A new player can sit down now.'],
    })[s]
    const role=s==='failed'?'alert':'status'
    return v==='Compact'?`<span class="badge badge--${tone} mp-badge" role="${role}">${summary}</span>`:
      `<div class="alert alert--${tone} mp-notice" role="${role}"><div class="alert__body"><strong>${summary}</strong><span>${detail}</span></div></div>`
  },
  responsive:'Allow the badge to wrap on a small roster. Put extended notices above both teams so recovery information remains visible.',
  theme:'Pair the semantic foreground with its own status background. Every color has a written description.',
  role:'A polite status reports progress. Reserve an alert for a terminal interruption that requires attention.',keys:[],
  focus:'A connection change leaves focus on the current control. Put any separate retry action immediately after the notice.',
  label:'Announce a change in connection once. Keep routine latency updates outside repeated live announcements.',
  motion:'Use a stable status label during reconnection. A pulsing connection indicator is unnecessary.',
  touch:'The status itself is passive. Give a separate Try again action a full touch target.',
  content:'Players can retry for 60 seconds. Their seat is reserved for only the first 15 seconds.',
  contrast:[status('success'),status('warning'),status('danger'),status('info')],tokens:['--color-success-fg','--color-warning-fg','--color-danger-fg','--color-info-fg'],
  tips:[['Distinguish the reserved seat from the retry period.','Promise a reserved seat for the full minute.'],['Confirm a successful return to CD34.','Leave a stale failure banner after recovery.']],
  api:[['.badge','Compact status line.'],['.alert .alert__body','Pair a title with an explanation.'],['role=status','Announce changes without moving focus.']],
  sources:['pages/lobby/reconnecting','pages/lobby/retry','pages/lobby/error','pages/lobby/seat-released','pages/lobby/success'],
  drift:'Compact labels summarize the lobby banners. The examples show fixed points in a connection cycle and never open a network session.',
}
export const components=[directory,lobby,ticket,conversation,connection]
export const css=`
.mp-room,.mp-seat,.mp-ticket,.mp-chat,.mp-notice {
  max-width:var(--measure-panel);width:100%;min-width:0;overflow-wrap:anywhere;white-space:normal
}
.mp-room { container-type:inline-size }
.mp-room .net-room { grid-template-columns:var(--space-12) minmax(0,1fr);gap:var(--space-2);min-width:0 }
.mp-room .net-room__copy { min-width:0;grid-column:2 }
.mp-room .net-room .net-code { grid-column:1;grid-row:2;align-self:center;font-size:var(--font-size-md) }
.mp-room .net-occupancy { display:flex;grid-column:2;grid-row:2;align-items:center;gap:var(--space-2);flex-wrap:wrap }
.mp-room .net-pips { display:flex }
.mp-room .net-room__art { height:var(--space-12) }
.mp-room .net-room__copy .display { font-size:var(--font-size-xl);white-space:normal }
.mp-room .net-room:is(:active,[data-state=active]) { background:var(--color-accent-subtle-hover);border-color:var(--color-accent) }
.mp-room .net-room[aria-disabled] { cursor:not-allowed;color:var(--color-fg-muted);background:var(--color-bg-subtle);border-color:var(--color-border-default) }
@container (min-width: 25rem) {
  .mp-room .net-room { grid-template-columns:var(--space-16) minmax(0,1fr) auto auto }
  .mp-room .net-room .net-code,.mp-room .net-occupancy { grid-column:auto;grid-row:auto;align-self:center }
  .mp-room .net-occupancy { display:grid;gap:var(--space-1) }
}
.mp-seat { --team:var(--hot);max-width:var(--measure-narrow) }
.mp-seat--blue { --team:var(--cold) }
.mp-seat .net-seat { grid-template-columns:minmax(0,var(--space-16)) minmax(0,1fr);gap:var(--space-2) }
.mp-seat .net-face,.mp-seat .net-open { width:100%;height:var(--space-16) }
.mp-seat .net-seat__body .display { font-size:var(--font-size-xl);white-space:normal }
.mp-ticket,.mp-chat { max-width:var(--measure-narrow);display:grid;gap:var(--space-3);grid-template-columns:minmax(0,1fr) }
.mp-chat { border:var(--line) solid var(--color-border-default);background:var(--color-bg-surface);border-radius:var(--radius-sm) }
.mp-chat .display { font-size:var(--font-size-xl) }
.mp-ticket .net-invite { margin:0;font-size:var(--font-size-4xl);padding:var(--space-3) }
.mp-ticket .textarea,.mp-ticket .input { min-width:0;width:100% }
.mp-seat .btn,.mp-chat .btn,.mp-ticket .btn { min-height:var(--target-comfortable);max-width:100%;white-space:normal;line-height:normal;padding-inline:var(--space-2) }
.mp-replies { display:grid;gap:var(--space-2);grid-template-columns:repeat(auto-fit,minmax(min(var(--measure-board),100%),1fr)) }
.mp-badge { max-width:100%;white-space:normal;overflow-wrap:anywhere;height:auto }
.mp-notice .alert__body { display:grid;gap:var(--space-2);min-width:0 }
`
export const script=`
document.addEventListener('input',e=>{
  const field=e.target.closest('.mp-ticket .net-code-field')
  if(!field)return
  const normalized=field.value.toUpperCase().replace(/[ -]/g,'')
  if(normalized!==field.value)field.value=normalized
  if(field.validity.valid&&field.hasAttribute('aria-invalid')){
    field.removeAttribute('aria-invalid')
    const hint=field.parentNode.querySelector('small')
    hint.textContent='Use the four symbols from the host.'
    hint.className='field__help'
  }
})
`
