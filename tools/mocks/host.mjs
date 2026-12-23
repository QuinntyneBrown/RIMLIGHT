// Optional host journeys. The exported game can be played without an account.
const page=(id,title,states,requirements=[65],empty='This view has no collection. It always has a single next step.')=>({
  id,kind:'page',route:'/host/'+id,title,requirements,states,
  not_applicable:'empty' in states?{}:{empty},proposal:true
})
const base={default:null,loading:null,error:null}
const form={...base,invalid:null,submitting:null,success:null}
export const host = [
  page('sign-in','Sign in',{...form,expired:null,offline:null}),
  page('sign-up','Create an account',form),
  page('forgot-password','Find your account',form),
  page('reset-password','Reset password',{...form,expired:null}),
  page('verify-email','Verify your email',{...form,expired:null}),
  page('invitation','Court invitation',{...base,success:null,expired:null,forbidden:null,full:null},[1,44,63,65]),
  {id:'sign-out',kind:'dialog',title:'Sign out',opens_from:'account',requirements:[65],states:{default:null,busy:null,failed:null,confirm:null},not_applicable:{invalid:'No input fields are required to sign out.'},proposal:true},
  page('account','Player profile',{...form,empty:null,edge:null,'read-only':null,offline:null,deleted:null},[6,57,62,65]),
  page('search','Find a player or court',{...base,empty:null,'no-results':null,partial:null,long:null,selected:null,edge:null},[4,15,37]),
  page('inbox','Notification center',{...base,empty:null,unread:null,read:null,long:null,offline:null},[44,47,49,57]),
  page('service','Game service',{...base,'not-found':null,forbidden:null,offline:null,maintenance:null,'unsupported-browser':null,'session-expired':null,'preview-ended':null},[43,65,66,68,70,71]),
  page('welcome','First run',{...base,empty:null,success:null,limit:null,archived:null},[2,3,10,35,38,57]),
  page('help','Help and about',{...base,controls:null,online:null,accessibility:null},[37,43,54,60,61,66]),
  page('privacy','Privacy',{...base,preferences:null,success:null},[57,65,71]),
  page('terms','Terms of play',base,[47,63,64,65]),
  {id:'privacy-notice',kind:'notification',title:'Storage choices',opens_from:'welcome',requirements:[57,65],proposal:true,states:{info:null,success:null,warning:null,danger:null,persistent:null,'with-action':null,stacked:null}}
]


const topics={
  help:{
    default:['Find your game','Start with The Lesson in Open Gym. Pick-up supports up to six people on one screen. Afterhours keeps a single squad’s progress across ten blocks.','local-gym','Start The Lesson'],
    controls:['Keys and controllers','Move with W A S D. Hold J and release at the top to shoot. Use F to pass, Space to trick or steal, and Tab for the box score.','settings-controls','Change controls'],
    online:['No one on the other end?','A room needs a compatible host. If you cannot connect, check your connection or play with someone on this screen.','online-offline','See local options'],
    accessibility:['Set the pace','Calm lights removes flashing effects. Set camera shake to zero for a steady view. Yellow and blue changes both the team panels and the game markers.','settings-access','Adjust picture']
  },
  privacy:{
    default:['What stays on this device','Settings, custom athletes and Afterhours progress stay in this browser. A shared room shows your chosen name and messages to the other participants. Keep personal details out of both.','privacy-notice','Review storage'],
    preferences:['Choose what to keep','Local saves keep your players and settings available. Optional diagnostics can help locate errors without recording names, chat or room codes.','privacy-notice','Change choices'],
    success:['Choice saved','Optional diagnostics are off. Local game saves are still available.','menu','Return to the menu']
  },
  terms:{default:['Respect the players','Use a name you can share with the room. Give other players space to play. The host can remove a player for disruptive conduct. An invitation grants entry to the room while it is open.','privacy','Read privacy choices']},
  service:{
    default:['Courts are open','Games and invitations are available. The last check was at 7:30 am.','online-directory','Find a game'],
    error:['500 · Can’t load the room','The room service did not answer. Try again or start a local game. Reference RL-502.','service','Check again'],
    'not-found':['404 · No court here','This address may be out of date. Go to the menu to choose another court.','menu','Open the menu'],
    forbidden:['403 · Host only','Only the host can change this room. Ask Kai to change the rules or switch courts.','online-guest','Return to the lobby'],
    offline:['Playing offline','Your saved players and Afterhours run are still here. Room invitations need a connection.','local-sides','Play on this screen'],
    maintenance:['The lights are down','Online rooms are being serviced until 8 am. Local modes are available.','local-gym','Practice in Open Gym'],
    'unsupported-browser':['WebGL 2 required','Enable graphics acceleration or open this page in a compatible browser.','title','Check again'],
    'session-expired':['Your seat has expired','Rejoin CD34 with a new session. Your display name alone cannot restore a seat.','online-code','Rejoin the room'],
    'preview-ended':['The preview has ended','The temporary court link has closed. Your local play history is still available.','menu','Play locally']
  },
  welcome:{
    default:['Your first possession','Choose an athlete, learn the release and take your first shot. The Lesson walks you through eleven skills at your pace.','live-lesson','Start The Lesson'],
    empty:['Make the first basket','Your record fills up when you finish a game. Start Pick-up to put your first score on the board.','local-sides','Start Pick-up'],
    success:['You know the moves','You finished The Lesson. Take your skills into a full game or return to practice at any time.','local-sides','Play Pick-up'],
    limit:['All 12 slots are full','To save another custom athlete, remove one from the Locker. Check the Afterhours squad before removing anyone.','local-people','Manage players'],
    archived:['This athlete was removed','The saved copy of No Ceiling is no longer in the Locker. Choose someone from the current roster.','local-people','Choose an athlete']
  },
  invitation:{
    default:['Kai invited you','CD34 · Saltwater Pier · Three players in the room. Choose your display name and take an open seat.','online-name','Accept invitation'],
    success:['You’re on the list','Kai can see Alex in the lobby. Choose a player, then mark yourself ready.','online-guest','Enter the lobby'],
    expired:['This link has expired','Ask Kai to send a fresh invitation or find an open court.','online-directory','See open courts'],
    full:['All six seats are taken','Watch this game from the sideline. A seat may open after the final buzzer.','online-spectator','Watch the game'],
    forbidden:['Room is private','Ask the host for a valid invitation. You can still join a public game.','online-directory','Find a public room']
  }
}
const auth={
  'sign-in':['Welcome back','Resume an online session or play as a guest.','Sign in','Signed in','Your room list is ready.','online-directory'],
  'sign-up':['Join a crew','Use an email address you can check on this device.','Create account','Check your inbox','Use the code sent to alex@example.org to finish setup.','verify-email'],
  'forgot-password':['Get a reset link','Enter the address you use to sign in.','Send reset link','Check your email','If this account exists, a link will arrive shortly. Follow it to choose a new password.','reset-password'],
  'reset-password':['Choose a new password','Use a password you do not use for another game.','Save password','Password updated','Use the new password the next time you sign in.','sign-in'],
  'verify-email':['Confirm your address','Type the six digits sent to alex@example.org.','Verify email','Email verified','Alex is ready to join an online room.','online-directory'],
  account:['Alex','Player 1 · 38 games · 24 wins','Save profile','Profile saved','Other players will see your new display name in the next room.','menu']
}
const fields={
  email:['Email address','email','alex@example.org','alex@','Enter a complete email address.'],
  password:['Password','password','','','Enter a password.'],
  newpass:['New password','password','','short','Use at least 12 characters for this example.'],
  repeat:['Repeat password','password','','','Enter the same password twice.'],
  code:['Verification code','text','','17','Enter all six digits.'],
  name:['Display name','text','Alex','','Use between 1 and 14 characters.']
}
const fieldSets={'sign-in':['email','password'],'sign-up':['name','email','newpass'],'forgot-password':['email'],'reset-password':['newpass','repeat'],'verify-email':['code'],account:['name']}
const inbox=[
 ['Kai sent an invitation','Saltwater Pier · Room CD34','invitation','7:30 am'],
 ['June wants a rematch','Lifeguards vs Third Rail','live-rematch','7:26 am'],
 ['New player saved','No Ceiling is in your Locker.','local-custom','7:15 am'],
 ['Campaign saved','Three blocks lit in Afterhours.','local-city','Yesterday']
]
export function renderHost(view,{href,go,esc,portrait,court}) {
 const {id,state,title}=view
 const key=(target,label,style='btn',mode)=>`<a class="${style}" href="${href(target,mode)}">${esc(label)}</a>`
 const primary=(dest,label,mode)=>key(dest,label,'btn btn--primary',mode)
 const stateLink=(label,mode)=>key(id,label,'btn',mode)
 const badge=state==='error'||state==='forbidden'||state==='expired'
 const layout={kicker:'Player services · '+title,art:id==='invitation'?'menu-online':id==='account'?'local-creator-hair':'settings-sound',className:'host-view'}
 const skeleton=count=>`<div class="flow" role="status"><span>Loading ${esc(title.toLowerCase())}…</span>${Array.from({length:count},()=>'<span class="skeleton waiting-row"></span>').join('')}</div>`
 const callout=(heading,subtitle,dest,label,body='')=>({...layout,heading,subtitle,body:`<div class="flow">${body}<div class="actions">${primary(dest,label)}${dest==='menu'?'':go('menu','Play locally','btn btn--ghost')}</div></div>`})
 if(id==='sign-out')return {heading:state==='failed'?'Couldn’t sign out':state==='confirm'?'Give up your seat?':'Leave this session?',subtitle:state==='failed'?'The service did not respond. Retry to end the session.':'Online seats will be released. Local players and settings stay on this device.',
  body:`<p>${state==='busy'?'Releasing your seat…':state==='confirm'?'Kai and June are still in room CD34.':'Signed in as Alex · alex@example.org'}</p>`,actions:go('account','Stay signed in')+(state==='busy'?'<button type="button" class="btn" disabled aria-busy="true">Signing out…</button>':go('sign-in',state==='failed'?'Try again':'Sign out','btn btn--danger'))}
 if(id==='privacy-notice'){
   if(state==='persistent')return {tone:'warning',heading:'Choose what to save',subtitle:'Your guest profile stays on this device. Review your options before joining a room.',action:go('privacy','Review storage','toast__action')}
   if(state==='with-action')return {tone:'info',heading:'Share game diagnostics?',subtitle:'Send crash details without your player name or chat history.',action:key('privacy','Check options','toast__action','preferences')}
   const tone=['danger','success','warning'].includes(state)?state:'info'
   const [heading,subtitle]={info:['Your storage choices','This browser saves rosters and settings. Optional diagnostics are off.'],warning:['Private browsing','Closing this window may remove your local progress.'],danger:['Storage blocked','Allow local storage if you want to keep this run.'],success:['Preferences saved','Only essential local saves are enabled.']}[tone]
   return {tone,heading,subtitle,action:state==='success'?go('privacy','Review choice','toast__action'):`<div class="actions">${primary('privacy','Use essentials','success')}${key('privacy','Manage','btn btn--link','preferences')}</div>`,stack:state==='stacked'?[{heading:'Roster restored',subtitle:'Your players are ready.',tone:'success'},{heading:'Playing on this device',subtitle:'No account is needed.',tone:'info'}]:[]}
 }
 if(auth[id]){
    const [heading,subtitle,submit,done,next,destination]=auth[id]
    if(state==='success')return callout(done,next,destination,{'sign-in':'Sign in','verify-email':'Enter code','reset-password':'Choose password',menu:'Open menu'}[destination]||'Find a game')
    if(state==='expired')return callout('Time’s up','The previous link has expired. Request a fresh one to continue.',id==='sign-in'?'sign-in':id==='verify-email'?'verify-email':'forgot-password','Start again')
    if(state==='offline')return callout('You’re offline','The sign-in service needs a connection. Local play and your saved roster are available.','menu','Choose a local game')
    if(state==='deleted')return callout('Profile removed','The online profile is gone. Local play and saved athletes on this device remain available.','menu','Go to main menu')
    if(state==='empty')return callout('No games yet','After you finish a game, return here to see your record.','local-sides','Start Pick-up')
    const invalid=state==='invalid',busy=state==='submitting',locked=state==='read-only'
    const fieldsHTML=fieldSets[id].map((name,i)=>{
      const [label,type,value,bad,message]=fields[name]
      const show=invalid&&(i===0||!value)
      const val=show?bad:state==='edge'?'Gantry Allstar':value
      return `<div class="field"><label class="field__label" for="${name}">${label} (required)</label>
        <input class="input" id="${name}" type="${type}" autocomplete="off" required ${name==='name'?'maxlength="14"':name==='code'?'inputmode="numeric" pattern="[0-9]{6}"':name==='newpass'?'minlength="12"':''} value="${esc(val)}" ${busy||locked?'readonly':i===0&&!invalid?'autofocus':''} ${show?`aria-invalid="true" aria-describedby="${name}-error"`:''}>
        ${show?`<span class="field__error" id="${name}-error">${message}</span>`:''}</div>`
    }).join('')
    const other={
     'sign-in':go('forgot-password','Forgot password?','btn btn--link')+go('sign-up','Create account','btn btn--link'),
     'sign-up':go('terms','Terms of play','btn btn--link')+go('privacy','Privacy','btn btn--link'),
     account:go('inbox','Updates')+go('sign-out','Sign out'),
    }[id]||go('sign-in','Return to sign in','btn btn--link')
    const errors=invalid?`<div class="alert alert--danger" role="alert" tabindex="-1" autofocus><strong>Check your entries</strong><a href="#${fieldSets[id][0]}">${fields[fieldSets[id][0]][4]}</a></div>`:state==='error'?'<p class="alert alert--danger" role="alert">The service didn’t respond. Check the connection, then try again.</p>':''
    const formHTML=`<form class="panel flow" action="${href(id,'success')}" data-next="${href(id,'success')}">
      ${errors}${fieldsHTML}
      ${locked?'<p>Guest profiles can be changed only by the account owner.</p>':`<button type="submit" class="btn btn--primary" ${busy?'disabled aria-busy="true"':''}>${busy?'Working…':state==='error'?'Try again':submit}</button>`}</form>
      <div class="actions">${other}</div>`
    return {...layout,heading,subtitle,body:state==='loading'?skeleton(fieldSets[id].length+1):formHTML,note:'Optional host flow. Use sample details only. This form sends no data and opens the local success view.'}
 }
 if(['inbox','search'].includes(id)){
   const search=id==='search'
   const empty=['no-results','empty','error'].includes(state)
   const word=state==='no-results'?'Winterhouse':state==='edge'?'Gantry Allstar':state==='empty'?'':'Pier'
   const intro=search?`<form class="flow" data-next="${href(id,'selected')}" action="${href(id,'selected')}"><label for="find">Player, crew or court</label><div class="input-group"><input class="input" id="find" type="search" value="${word}" autofocus><button class="btn btn--primary" type="submit">Search</button></div></form>`:
     `<div class="setup-tabs">${key(id,'All updates','btn btn--ghost','default')}${key(id,'Unread','btn btn--ghost','unread')}${key(id,'Read','btn btn--ghost','read')}</div>`
   const hits=state==='edge'?[['Gantry Allstar','Custom athlete','local-custom','GA']]:[['Saltwater Pier','Home of the Lifeguards','local-court-pier','pier'],['Cannonball','Lifeguards · Saltwater Pier','local-people','cannonball'],['Lanes','Lifeguards · Saltwater Pier','local-people','lanes'],['Whistle','Lifeguards · Saltwater Pier','local-people','whistle']]
   const items=search?hits:state==='read'?inbox.slice(2):state==='unread'?inbox.slice(0,2):inbox
   const message={error:'We couldn’t get the list. Try again.',empty:search?'Look up any player, crew or court. Try Saltwater Pier.':'Your invitations and game updates will appear here. Join a game to get started.','no-results':'No one plays under that name. Clear the search to try again.'}[state]
   const content=state==='loading'?skeleton(4):empty?`<div class="panel flow"><p>${message}</p>${state==='empty'&&!search?go('online-directory','Find a game','btn btn--primary'):stateLink(state==='error'?'Retry':state==='empty'?'Show Saltwater Pier':'Clear search',state==='no-results'?'empty':'default')}</div>`:
   `<div class="host-list">${items.map(([name,line,target,asset],i)=>`<a class="host-line" href="${href(target)}" ${i===0&&state==='selected'?'aria-current="true"':''}>
      ${search?(asset==='GA'?'<span class="avatar">GA</span>':`<img src="${asset==='pier'?court(asset):portrait(asset)}" alt="">`):`<small>${asset}</small>`}
      <span><strong>${name}</strong><small>${line}</small></span>
      <span aria-hidden="true">↗</span></a>`).join('')}</div>
    ${state==='long'?`<nav class="actions" aria-label="Pages">1–4 of ${search?'30':'126'} ${stateLink('Next four','default')}</nav>`:''}`
   return {...layout,heading:title,subtitle:search?'30 players · 10 courts':state==='read'?'No unread updates':'2 unread updates',body:`<div class="flow">${intro}${state==='offline'?'<p role="status">Offline · Showing saved updates.</p>':state==='partial'?'<p role="status">Custom players unavailable. Built-in results are ready.</p>':''}${content}</div>`}
 }
 const [headline,text,dest,label]=topics[id][state]||topics[id].default
 if(state==='loading')return {...layout,heading:headline,body:skeleton(3)}
 if(state==='error'&&!topics[id].error)return {...layout,heading:headline,body:`<div class="panel flow" role="alert"><p>Couldn’t load this view. Check your connection, then try again.</p>${primary(id,'Retry')}</div>`}
 const related=id==='help'?`<nav class="actions" aria-label="Help topics">${['controls','online','accessibility'].map(t=>stateLink(t,t)).join('')}</nav>`:id==='welcome'&&state==='default'?`<div class="actions">${go('sign-in','Sign in')+go('help','How to play')}</div>`:id==='invitation'?`<img class="host-photo" src="${court('pier')}" alt="Saltwater Pier at sunset">`:''
 return callout(headline,text,dest,label,related)
}
