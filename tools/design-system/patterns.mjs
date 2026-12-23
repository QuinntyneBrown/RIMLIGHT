import {notes,para,tips,sources,sample} from './common.mjs'
import {components as nav} from './navigation.mjs'
import {components as data} from './feedback.mjs'
const exhibit=(name,i=0)=>{const c=[...nav,...data].find(c=>c.id===name);return c.render(c.variants[i][0],'default','md','demo-'+name)}
const pattern=(id,title,lead,when,structure,html,states,responsive,access,content,examples,links)=>({
 id,title,lead,sections:[
  ['overview','Overview',para(lead)],['when','When to use it',para(when)],
  ['structure','Structure',para(structure)+sample(html,title)],
  ['states','States',notes(['Moment','Response'],states)],
  ['responsive','Responsive behavior',para(responsive)],['accessibility','Accessibility',para(access)],
  ['content','Content',para(content)],['do-dont','Do and don’t',tips(examples)],['sources','Sources',sources(links)]
 ]
})
export const patterns=[
 pattern('forms','Forms','Collect one decision at a time and keep the player’s draft intact.',
 'Choose a single field for a room code. Group related ratings in a fieldset. Use a full page for player creation and a dialog for renaming.',
 'Put the label above the input and the constraint before the error. Try an incomplete room code, then enter CD34.',
 `<form id="join-example" class="flow" novalidate>
 <div class="alert alert--danger" tabindex="-1" hidden><a href="#join-code">Check your room code</a></div>
 <label for="join-code">Room code (required)</label><small id="join-help">Use the four characters the host shared.</small>
 <input id="join-code" class="input" maxlength="4" aria-describedby="join-help join-error" required autocomplete="off">
 <span id="join-error"></span><button class="btn btn--primary" type="submit">Check code</button><output aria-live="polite"></output></form>`,
 [['Blur','Validate the edited field. Recheck it on input once an error appears.'],['Submit','Focus a linked summary on failure. Mark a pending action busy and block repeat submits.'],['Save','Announce the saved value. Autosave reversible edits and confirm permanent deletion.']],
 'Stack labels and actions at 360px. Pair short related fields at 768px. Cap the form width on desktop.',
 'Connect the help and error through aria-describedby. Return focus to the first invalid control from the summary link. Keep paste available.',
 'Use a verb and its object. State the constraint in the same terms as the label.',
 [['“Enter four characters.”','“Invalid input.”'],['Keep the entered code visible.','Clear the whole form on a failed join.']],
 ['dialogs/online-code/default','dialogs/player-name/invalid','pages/creator/default']),
 pattern('feedback','Feedback and loading','Show progress where the player started the action.',
 'Use an inline message for one field, a toast for a completed save, a banner for a continuing connection problem and a dialog for a blocking decision.',
 'Reserve the final dimensions. Advance this local example to watch the visible label and value change together.',
 `<div class="flow"><label for="load-progress">Court assets</label><progress id="load-progress" value="25" max="100"></progress><output id="load-label" aria-live="polite">25%</output><button class="btn btn--secondary" id="advance" type="button">Load next group</button></div>`,
 [['Short wait','Keep the action label and show a spinner.'],['Unknown duration','Use an inert skeleton for the expected rows.'],['Known duration','Report the measured percentage and complete at 100%.'],['Optimistic update','Offer Undo. Restore the last saved result and explain a rejected change.']],
 'Keep status next to the action. Stack text beneath progress when a row becomes narrow.',
 'Announce milestones politely. Keep decorative skeletons hidden from the accessibility tree. Respect reduced motion.',
 'Name what is loading. Let the completed message tell the player what is ready.',
 [['“Loading courts”','“Please wait”'],['Keep the selection when the network drops.','Replace the screen with a spinner.']],
 ['pages/courts/loading','pages/menu/loading','notifications/save-notice/success']),
 pattern('empty-states','Empty and error states','Explain why a space is empty and offer a way forward.',
 'Distinguish an empty first visit from a filter mismatch, a permissions problem or a service error.',
 'Start with the missing object. Explain the cause in one line and make the recovery action primary.',
 `<div class="empty flow"><strong class="display">No courts found</strong><p>Try a different district or open all rooms.</p><a href="../../mocks/pages/online/default.html" class="btn btn--primary">Show all courts</a></div>`,
 [['First visit','Show how to start a run.'],['No results','Keep filters and offer Clear filters.'],['Forbidden','Explain who can act and where to go.'],['Offline or unavailable','Offer local play or retry without losing the draft.']],
 'Use a compact message inside a list and a full page when the whole route is unavailable. Keep navigation reachable.',
 'Describe an illustration in nearby text. Keep focus on the search field during filtering and announce the result count.',
 'Write a specific heading and one useful next step.',
 [['“No rooms match CD34.”','“Nothing here.”'],['Offer Play locally while offline.','Retry automatically without a stop control.']],
 ['pages/search/no-results','pages/service/offline','pages/service/forbidden']),
 pattern('navigation','Navigation and page structure','Make it clear which mode is active and how to get back.',
 'Use a separate route for a task with its own history. Use tabs for panels that share a task. Show a breadcrumb when several parents matter.',
 'Skip link, masthead, current section and page title come before the primary action. Switch between the following settings pages.',
 `<nav aria-label="Settings example" class="setup-tabs"><a href="../../mocks/pages/settings/default.html" aria-current="page">Sound</a><a href="../../mocks/pages/settings/picture.html">Picture</a><a href="../../mocks/pages/settings/game.html">Game</a></nav>`,
 [['Entry','Place the current mode in the page title.'],['Change','Mark exactly one current destination.'],['Back','Restore the previous selection and its scroll position.']],
 'Collapse the masthead links on phones. Use a single scrolling row for tabs and restore full navigation at desktop width.',
 'Use anchors for destinations and buttons for disclosure. Move between tabs with arrows and allow Tab to leave the group.',
 'Use stable nouns for sections and familiar mode names in the same order.',
 [['“Back to draft”','“Go somewhere else”'],['Keep Settings in the same location.','Reorder links around the active page.']],
 ['pages/menu/default','pages/settings/picture','pages/locker/default']),
 pattern('dialogs','Dialogs and overlays','Isolate a decision while preserving context behind it.',
 'Use a tooltip for a short explanation, a popover for nearby actions, a drawer for inspection and a dialog for a required choice. Move multi-step work to a page.',
 'Open the confirmation, then cancel with Escape. The trigger should regain focus. Allow only one modal at a time.',
 exhibit('dialog',1),
 [['Open','Make the background inert and focus the safe choice or first editable field.'],['Busy','Block duplicate commits and keep a readable progress message.'],['Invalid','Preserve the draft and announce the correction.'],['Close','Restore the trigger and clear the backdrop.']],
 'Below 640px use a bottom sheet. Keep actions visible while the body scrolls. Center a width-limited panel on larger screens.',
 'Give the panel an accessible name, trap Tab, support Escape and include a visible close control. Avoid nesting one modal inside another.',
 'Name the consequence and use the precise action on the confirm button.',
 [['“Start over” and “Keep playing”','“Yes” and “No”'],['Explain which blocks will reset.','Hide the effect behind an icon.']],
 ['dialogs/reset-city/default','dialogs/player-name/invalid','dialogs/pause/scroll']),
 pattern('tables','Data tables and lists','Use rows for comparison and lists for choosing one item.',
 'Choose a table for box scores and aligned ratings. Use a list for invitations and rooms. Paginate long sortable sets and reserve continuous scrolling for activity history.',
 'Caption the data, identify row and column headers and put sort controls in the relevant heading.',
 exhibit('table',2),
 [['Sort','Put aria-sort on the sorted heading.'],['Filter','Keep the query visible and announce the new count.'],['Select','Name the selected players. Show bulk actions only after selection.'],['Empty','Keep the headers and offer a clear-filter action.']],
 'Use generous row spacing for touch and compact spacing for dense comparisons. Keep wide tables in a local scrolling area. Short records can become cards.',
 'Preserve header relationships and make row actions reachable without hovering. Keep focus on the button after sorting.',
 'Use tabular figures, units in column headings and an explicit zero for a recorded zero.',
 [['“Points” in the score column','Unexplained abbreviations'],['Name the player in row actions.','Repeat “Open” without a target.']],
 ['dialogs/box-score/default','pages/locker/numbers','pages/inbox/default']),
 pattern('notifications','Notifications','Match the interruption to the urgency of the event.',
 'A toast confirms an action. A banner stays until a blocking problem clears. The inbox keeps items players may revisit.',
 'Keep the action and the close control next to the message. Dismiss the latest update in this example.',
 `<div class="flow" id="message-example"><button class="btn btn--secondary" type="button">Show update</button><div role="status" aria-live="polite"></div></div>`,
 [['Informational','Announce politely. Allow at least eight seconds and pause on hover or focus.'],['Critical','Use an alert for new urgent events. Keep the recovery action until dismissal.'],['Stacked','Group repeated events by player. Show the most recent update and keep the rest accessible.']],
 'Use the full bottom width on a phone and a corner stack on desktop. During play keep the shot meter and score visible.',
 'Never steal focus when a notice arrives. After dismissal focus the next close control or the invoker.',
 'Lead with the outcome. Offer one useful action such as Undo or Reconnect.',
 [['“Profile saved”','“Operation complete”'],['Combine three joins into one update.','Fire three competing alerts.']],
 ['notifications/save-notice/stacked','notifications/lobby-notice/info','pages/inbox/unread']),
 pattern('content','Content and tone','Tell the player what happened and what to do next.',
 'Use a direct voice for decisions and a more expressive voice for a celebration. Keep a name or score intact when space is tight.',
 'Read the heading, explanation and action as a single short exchange.',
 `<div class="flow"><strong class="display">Your seat is reserved</strong><p>Kai and June are waiting in room CD34.</p><a class="btn btn--primary" href="../../mocks/pages/lobby/default.html">Return to room</a></div>`,
 [['Action','Pick a court'],['Error','That code has expired. Ask the host for a new one.'],['Empty','No games yet. Start a pick-up game.'],['Success','Alex joined room CD34.']],
 'Keep the verb visible at 360px. Wrap a full date below a name instead of clipping either value.',
 'Match visible labels and accessible names. Explain status in words and announce important changes once.',
 'Use sentence case for copy, 21–18 for a score and 23 December 2026 for a date. See the microcopy library in the content foundation.',
 [['“Remove Alex”','“Confirm”'],['Explain how to correct an expired code.','Blame the player for a service error.']],
 ['pages/service/session-expired','pages/account/empty','pages/invitation/default'])
]
export const script=`
const form=document.getElementById('join-example')
if(form){
 const field=form.querySelector('input'), summary=form.querySelector('.alert')
 function check(){
  const valid=/^[a-z0-9]{4}$/i.test(field.value)
  field.setAttribute('aria-invalid',String(!valid))
  form.querySelector('#join-error').textContent=valid?'':'Enter four letters or digits.'
  if(valid)summary.hidden=true
  return valid
 }
 field.onblur=check
 field.oninput=()=>{form.querySelector('output').textContent='';if(field.hasAttribute('aria-invalid'))check()}
 form.onsubmit=e=>{e.preventDefault();if(check()){form.querySelector('output').textContent='Code format accepted.'}else{summary.hidden=false;summary.focus()}}
}
const advance=document.querySelector('#advance')
if(advance)advance.onclick=()=>{
 const p=document.querySelector('#load-progress')
 p.value=p.value===100?0:p.value+25
 document.querySelector('#load-label').textContent=p.value===100?'Court ready':p.value+'%'
 advance.textContent=p.value===100?'Start again':'Load next group'
}
const update=document.querySelector('#message-example')
if(update)update.querySelector('button').onclick=()=>{
 const box=update.querySelector('[role=status]')
 box.innerHTML='<div class="toast toast--success"><span>Profile saved on this device.</span><button type="button" class="close" aria-label="Dismiss update">×</button></div>'
 box.querySelector('button').onclick=()=>{box.replaceChildren();update.querySelector('button').focus()}
}
`
