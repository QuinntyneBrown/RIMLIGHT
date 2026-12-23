import { readFileSync } from 'node:fs'
import * as site from './host.mjs'
const read = file => readFileSync(file,'utf8')
const choices = JSON.parse(read('frontend/src/data/ui/menu/menuOptions.json'))
const tracks = JSON.parse(read('tools/mocks/tracks.json'))
const boards = read('docs/design-catalog/regions.tsv').trim().split(/\r?\n/).slice(1)
  .map(row=>row.split('\t')).filter(([slug,,control])=>/^(effects|library)-/.test(slug)&&control)
const boardStates = Object.fromEntries([...new Set(boards.map(row=>row[0]))].map(slug=>[slug==='library-icons'?'default':slug.replace(/^library-/,''),slug]))
const page = (id,title,requirements,states,empty) => ({id,kind:'page',title,requirements,states,route:id==='title'?'/':'/'+id,not_applicable:empty?{empty}:{}})
const dialog = (id,title,opens_from,requirements,states,invalid) => ({id,kind:'dialog',title,requirements,states,opens_from,not_applicable:invalid?{invalid}:{}})
const form = {invalid:null,submitting:null,success:null}
const system = {loading:null,error:null}
const switcher = {info:null,success:null,warning:null,danger:null,'with-action':null,stacked:null,persistent:null}
export const screens = [
  page('title','Hit the breaker',[1,58,60,65,66,69,71],{
    default:'title',loading:'start-splash',error:'start-failure',crew:'start-boot',breaker:'breaker',calm:'extra-calm',
    rotate:'turn',unsupported:'start-webgl',startup:'start-constructor',restoring:'start-context',scripting:null,invited:null
  },'The title uses a bundled mark and has no list.'),
  page('menu','Main menu',[2,3,57,59,61,62],{
    default:'menu',...system,afterhours:'menu-afterhours',online:'menu-online',gym:'menu-gym',locker:'menu-locker',settings:'menu-settings',
    forward:'wipe',back:'wipe-back',compact:'compact-menu',share:'hover-menu-share','first-run':null,returning:null,offline:null
  },'All six activities are bundled and remain visible offline.'),
  page('settings','Settings',[54,55,56,57,59,60,61,62,67,68],{
    default:'settings-sound',...system,muted:null,picture:'settings-picture',access:'settings-access',fps:'extra-rate',
    game:'settings-game',minimum:null,maximum:null,custom:null,clamped:null,arrow:'hover-arrow',tab:'hover-tab',hint:'hover-hint',
    ...form,reset:null
  },'Sound, picture and game settings have built-in defaults.'),
  page('controls','Controls',[56,58,61,67],{
    default:'settings-controls',...system,pad:'settings-pad',keyboard:'settings-keyboard',compact:'compact-settings-controls',
    success:'binding-result',reset:null,conflict:null
  },'A device always starts with default controls.'),
  page('credits','Credits',[54,59],{
    default:'credits',...system,licenses:'credits-end',compact:'compact-credits',track:'hover-track',terms:'hover-terms'
  },'All fourteen credits are packaged with the player.'),
  dialog('player-name','Player name','settings',[55,57,62,63],{default:'settings-name',busy:null,invalid:null,failed:null,compact:'compact-settings-name',edge:null,success:null}),
  dialog('reset-settings','Reset settings','settings',[57,67],{default:'settings-reset',busy:null,confirm:null,failed:null},'Resetting preferences requires a decision and accepts no text.'),
  dialog('binding','Assign an input','controls',[56,61],{default:'binding-capture',busy:null,invalid:'binding-warning',conflict:null,timeout:null}),
  dialog('controller','Test a controller','controls',[56,58,67],{default:'settings-controller',busy:null,invalid:'settings-disconnected',stick:'settings-stick',reconnected:null}),
  {id:'device-notice',kind:'notification',title:'Device and input',opens_from:'sides',requirements:[11,58,61,67],states:{...switcher,warning:'extra-touch'}},
  {id:'save-notice',kind:'notification',title:'Profile storage',opens_from:'settings',requirements:[57,62,67],states:{...switcher,danger:'extra-storage'}},
  {id:'jukebox',kind:'notification',title:'Now playing',opens_from:'menu',requirements:[3,54],states:{...switcher,info:'extra-song'}},
  page('library','Visual reference',[50,51,52,54,56,60,61],{...boardStates,...system},'The board contents are included with the game catalog.'),
  ...site.host
]

const devices={
  default:['J','F / K','Space / L','E / I','Shift','Q / Ctrl','R','V','X','T','W','A','S','D','1','2','C','Tab','Esc'],
  keyboard:['Num 1 / .','Num 2 / ,','Num 3 / /','Num 5 / ;','R Shift','Num 0 / R Ctrl',"Num 4 / '",'Num 6 / Enter','Num + / ]','Num 9','↑','←','↓','→','Num 7','Num 8','—','—','—'],
  pad:['X','A','B / RS flick','Y','RT','LT','R','RB','LB','—','LS ↑','LS ←','LS ↓','LS →','—','—','—','View','Menu']
}
const commands=['Shoot, block','Pass, switch','Trick, steal','Lob, shove','Turbo','Stance, shield','Pump fake','Special','Next special','Show off','Up','Left','Down','Right','Teammate one','Teammate two','Camera','Box score','Pause']
const targets=['local-sides','local-squad','online-directory','local-gym','local-people','settings-sound']
const loading=rows=>`<div class="flow" role="status"><p>Loading…</p>${Array.from({length:rows},()=>'<div class="skeleton skeleton--rect waiting-row" aria-hidden="true"></div>').join('')}</div>`
const warning=(title,text,action='')=>`<div class="panel flow message" role="alert"><strong>${title}</strong><p>${text}</p>${action}</div>`
function start({state,slug},{logo,href,go,stage}){
 const fail={
    unsupported:['WebGL 2 unavailable','Enable hardware acceleration or try a browser with WebGL 2 support.'],
    scripting:['Enable JavaScript','RIMLIGHT needs JavaScript. Allow scripts for this site, then reload the game.'],
    startup:['Something shorted out','The game could not start. Reload the page to try again.'],
    error:['The court didn’t load','Check your connection and load the court again. Your local roster is safe.'],
    rotate:['Turn the phone','Courts are wider than they are tall. Turn your device sideways to play.'],
  }[state]
 const busy={loading:'Loading RIMLIGHT',crew:'Waking up the crews',restoring:'Restoring the court'}[state]
 const label={invited:'Join room CD34',breaker:'Lights on',calm:'Hit the breaker'}[state]||'Hit the breaker'
 const startLink=href(state==='invited'?'invitation':'menu')
 return {heading:fail?.[0]||busy||label,immersive:true,className:'cover',note:'Click the breaker or press Enter to continue. A valid invitation takes you straight to its room. The loading samples stay paused.',
 body:`<img src="${stage(state==='calm'?slug:'title')}" class="cover-shot" alt=""><section class="cover-lockup">${logo}
 ${fail?`<div class="fault panel flow" role="alert"><h2 class="display">${fail[0]}</h2><p>${fail[1]}</p>${go(state==='rotate'?'menu':'title',state==='rotate'?'See landscape view':'Reload game','btn btn--primary')}</div>`:busy?`<div class="load-mark" role="status"><p class="display">${busy}</p><progress aria-label="${busy}"></progress><a href="${href('title')}">Continue to title</a></div>`:
 `<a class="breaker" data-start href="${startLink}"><span aria-hidden="true">ϟ</span> ${label}</a><p class="cover-hint">Any key, any button, or click</p>`}</section>`}
}
function menu({state,slug},{logo,href,go,stage}){
 const index=Math.max(0,choices.findIndex(c=>c.id===state))
 const extra={returning:'Same six saved · Three blocks lit','first-run':'First time? Start in Open Gym.',offline:'Offline · Local play is ready.'}[state]
 return {heading:'Main menu',immersive:true,className:'court-menu '+(state==='compact'?'dense':''),note:'Use ↑ and ↓ to move, Enter to select and Escape to return. The selected mode carries its description.',
 body:`<img class="menu-shot" src="${stage(slug||'menu')}" alt=""><div class="menu-panel">
 <header><a class="mark" data-back href="${href('title')}" aria-label="Back to title">${logo}</a>${state==='share'?go('online-invite','Share the game','share-link'):''}</header>
 ${state==='loading'?loading(6):state==='error'?warning('Couldn’t read your profile','Start with the default lineup. Your local file stays untouched.',go('menu','Open main menu','btn btn--primary')):`<nav aria-label="Primary" class="mode-list">
 ${choices.map(({word,line},i)=>`<a class="mode" href="${href(targets[i])}"${i===index?' aria-current="page" data-start':''}><span class="display">${word}</span><small>${line}</small></a>`).join('\n')}</nav>`}
 ${extra?`<p class="tag">${extra}</p>`:''}
 <footer><a href="${href('title')}"><kbd>Esc</kbd> Lights off</a><a href="${href(targets[index])}"><kbd>Enter</kbd> Select</a></footer>
 </div>${['forward','back'].includes(state)?`<div aria-hidden="true" class="wipe wipe--${state}"></div>`:''}`}
}
function settings({id,state,slug},{href,go,esc}){
 const tab=id==='credits'?4:id==='controls'?3:['picture','access','fps','arrow'].includes(state)?1:['game','minimum','maximum','custom','reset','invalid'].includes(state)?2:0
 const links=['settings-sound','settings-picture','settings-game','settings-controls','credits']
 const tabs=`<nav class="setup-tabs" aria-label="Settings sections">${['Sound','Picture','Game','Controls','Credits'].map((label,i)=>`<a href="${href(links[i])}"${tab===i?' aria-current="page"':state==='tab'&&i===1?' data-state="hover"':''}>${label}</a>`).join('')}</nav>`
 const meter=(key,label,value,desc='',min=0,max=100)=>`<label class="mixer"><span>${label}${desc?`<small>${desc}</small>`:''}</span><input type="range" min="${min}" max="${max}" step="5" data-meter="read-${key}" data-unit="%" value="${value}" aria-label="${label}"><output id="read-${key}">${value}%</output></label>`
 const select=(label,keys,active=0,desc='')=>`<label class="mixer"><span>${label}${desc?`<small>${desc}</small>`:''}</span><select class="select"${state==='arrow'&&label==='Quality'?' data-state="hover"':''}>${keys.map((k,i)=>`<option${i===active?' selected':''}>${k}</option>`).join('')}</select></label>`
 const toggle=(label,on=true,desc='')=>select(label,['On','Off'],on?0:1,desc)
 const row=(label,description,action)=>`<div class="mixer"><span>${label}<small>${description}</small></span>${action}</div>`
 let body=''
 if(state==='loading')body=loading(tab===0?5:8)
 else if(state==='error')body=warning('Couldn’t open '+['the mixer','the display','game settings','key bindings','the credits'][tab], 'Your last saved preferences are still on this device.',go(links[tab],'Try again','btn btn--primary'))
 else if(tab===0){
   body=meter('all','Everything',state==='muted'?0:100)+meter('music','Music',60)+meter('court','Court sounds',90,'Ball, shoes, net, fence.')+meter('fans','Crowd',70)+meter('voice','Voices',80,'Breath, grunts and the loud ones.')
   if(state==='clamped')body+=warning('Mix restored','Volume is back within 0–100%. Picture quality is set to Auto.')
   if(state==='submitting')body+='<button class="btn btn--primary" disabled aria-busy="true">Saving mix</button>'
   else if(state==='success')body+='<p class="tag" role="status">Mix saved. The new levels are live.</p>'
   else body+=`<div class="actions">${(state==='muted'?go('settings-sound','Restore sound'):'<a class="btn" href="'+href('settings','muted')+'">Mute all</a>')}${go('credits','Find a track','btn btn--link')}</div>`
 }else if(tab===1){
   body=select('Quality',['Auto','Low','Medium','High','Ultra'],0,'Turns itself down when the machine sweats.')+select('Frame rate',['Highest','60','30'])+toggle('Show frame rate',state==='fps')+toggle('Fullscreen',false)+toggle('Calm lights',state==='access','No flicker, flashes or strobes.')+toggle('Yellow and blue',state==='access')+meter('shake','Camera shake',state==='access'?0:100)
   if(state==='fps')body=`<p class="fps" role="status">60 / 60 fps · 576 × 405 → 1280 × 900 · Low</p>`+body
 }else if(tab===2){
   const invalid=state==='invalid'
   const number=state==='minimum'?85:state==='maximum'?150:100
   body=(invalid?warning('One change needed','Choose a supported scoreboard size.','<a href="#board-size">Fix scoreboard size</a>'):'')+select('Camera',['Playmaker','Broadcast','Sideline','Follow'])+select('Camera distance',['Near','Normal','Far'],1)+toggle('Release ring')+toggle('Names overhead')+toggle('Hints')+select('Trash talk',['Plenty','Some','Off'])+
   (invalid?'<label class="field" for="board-size">Scoreboard size (%)<input id="board-size" class="input" aria-invalid="true" aria-describedby="board-error" type="number" value="175"><small id="board-error" class="field__error">Choose 85 to 150%.</small></label>':meter('score','Scoreboard size',number,'',85,150))+toggle('Rumble',true,'Pads only.')+
   row('Your name','Shown above your player.',go('settings-name',state==='custom'?'Alex':'Player 1'))+
   go('settings-reset','Reset everything','btn btn--link')
   if(state==='reset')body='<p role="status" class="tag">Defaults restored. Your players and record are safe.</p>'+body
 }else if(tab===3){
   const device=state in devices?state:'default'
   body=`<div class="setup-tabs devices">${['Keys and mouse','Second keyboard','Pad'].map((l,i)=>`<a href="${href(['settings-controls','settings-keyboard','settings-pad'][i])}"${device===Object.keys(devices)[i]?' aria-current="page"':''}>${l}</a>`).join('')}</div>
   ${state==='success'?'<p role="status" class="tag">Shoot now uses H. J is free.</p>':state==='conflict'?warning('H is already assigned','Choose a spare key or swap both bindings.',go('binding-capture','Choose a key')):state==='reset'?'<p role="status">Original keys restored.</p>':''}
   <div class="binding-list">${commands.map((label,i)=>`<a href="${href('binding-capture')}?action=${i}" aria-label="Change ${label}"><span>${label}</span><kbd>${state==='success'&&i===0?'H':devices[device][i]}</kbd></a>`).join('')}</div>
   <div class="actions"><a class="btn" href="${href('controls','reset')}">Default keys</a>${go('settings-controller','Try a controller','btn btn--primary')}</div>`
 }else{
   const terms=`<div class="flow"><h2 class="display">Licenses</h2><p>Tracks are cut and mixed for the game. <a href="https://creativecommons.org/licenses/by/4.0/"${state==='terms'?' data-state="hover"':''}>CC BY 4.0</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></p>
   <h3>Footwork</h3><p>Motion data from the Carnegie Mellon University Motion Capture Database, funded by NSF EIA-0196217.</p><h3>Lettering</h3><p>Archivo and Sedgwick Ave Display, under the SIL Open Font License 1.1.</p><h3>Engine room</h3><p>Three.js, Preact and ws. <a href="../../../../legacy/licences.txt">Read the license notices</a>.</p></div>`
   const records=`<div class="record-list">${tracks.map(({song,by,link},i)=>`<a href="${esc(link)}"${state==='track'&&!i?' data-state="hover"':''}><strong>${esc(song)}</strong><small>${esc(by)} ↗</small></a>`).join('')}</div>`
   body=['licenses','terms'].includes(state)?terms+go('credits','Back to records'):`<p>The people and the courts are fictional. The records are real.</p>${records}${terms}`
 }
 return {heading:'Settings',kicker:['Sound','Picture','Game','Controls','Credits'][tab],art:slug||links[tab],className:'preferences',body:tabs+`<div class="settings-body">${body}</div><div class="actions"><a class="btn btn--ghost" href="${href('menu')}"${state==='hint'?' data-state="hover"':''}><kbd>Esc</kbd> Menu</a>${go(links[(tab+1)%5],'Next page →','btn btn--ghost')}</div>`,note:'Settings apply as you change them. A profile write follows after 250 ms of inactivity. The mock does not persist game data.'}
}


function preferenceDialog({id,state},{go,href}){
  const busy=state==='busy'
  const failed=state==='failed'
  const invalid=state==='invalid'
  const prev=id==='binding'||id==='controller'?'settings-controls':'settings-game'
  const cancel=go(prev,'Cancel')
  if(id==='player-name'){
    const val=invalid?'':state==='edge'?'Gantry Allstar':'Alex'
    const submit=state==='success'?go('settings-game','Back to Game','btn btn--primary'):
      `<button type="submit" class="btn btn--primary" form="display-name" ${busy?'disabled aria-busy="true"':''}>${busy?'Saving…':failed?'Try again':'Save name'}</button>`
    return {heading:state==='success'?'Name saved':'Your name',subtitle:state==='success'?'Alex appears above your player in the next game.':'Up to 14 characters. Your profile stays on this device.',background:prev,
      body:state==='success'?'<p class="tag">See you on the court, Alex.</p>':`<form id="display-name" class="flow" data-next="${href(id,'success')}" action="${href(id,'success')}">
       ${invalid?warning('One field needs attention','Give your player a name.','<a href="#nick">Go to name</a>'):failed?warning('Name not saved','Allow this site to save local data, then try again.') : ''}
       <label class="field" for="nick">Display name (required)<input class="input" id="nick" value="${val}" data-room-input="text" maxlength="14" required autofocus ${invalid?'aria-invalid="true" aria-describedby="nick-error"':'aria-describedby="nick-count"'} ${busy?'readonly':''}></label>
       ${invalid?'<p class="field__error" id="nick-error">Enter between 1 and 14 characters.</p>':''}
       <small id="nick-count"><output data-room-count>${14-val.length}</output> characters left</small>
       <div class="key-bank">${[...'1234567890QWERTYUIOPASDFGHJKLZXCVBNM','Space','Delete'].map(c=>`<button type="button" data-room-key="${c}" ${busy?'disabled':''}>${c}</button>`).join('')}</div></form>`,
      actions:(state==='success'?'':cancel)+submit,note:'On a controller, move across the keyboard and select a key. Escape cancels without saving.'}
  }
  if(id==='reset-settings')return {heading:'Reset everything?',background:prev,
    subtitle:'Restore the default mix, picture, gameplay and controls.',body:`<div class="flow">${failed?warning('Reset failed','Allow saves for this site and retry. Your preferences are unchanged.'):''}<p>Your name, players, career record, lesson progress and Afterhours run stay on this device.</p>${busy?'<p role="status">Restoring the original settings…</p>':''}</div>`,
    actions:cancel+(busy?'<button type="button" class="btn btn--danger" disabled aria-busy="true">Resetting</button>':`<a class="btn btn--danger" href="${href('settings','reset')}">${failed?'Retry reset':state==='default'?'Reset settings':'Restore defaults'}</a>`)}
  if(id==='binding'){
    const info=invalid?'Up needs at least one key.':state==='conflict'?'F already passes or switches players.':state==='timeout'?'No input received. Your previous key is still assigned.':'Press a key for Shoot, block.'
    return {heading:invalid?'Keep one binding':'Assign an input',subtitle:info,background:prev,body:
      `<div class="flow">${invalid?warning('Binding required','Add a second key before you remove W.','<a href="#assign-key">Choose another key</a>'):''}
       <label class="field" for="assign-key">New key<input id="assign-key" class="input" value="${invalid?'':state==='conflict'?'F':'H'}" maxlength="1" aria-describedby="key-help" ${invalid?'aria-invalid="true"':''} ${busy?'readonly':'autofocus'}></label>
       <small id="key-help">Use one key for this slot. The second slot holds a spare.</small>${busy?'<progress aria-label="Listening for a key"></progress>':''}</div>`,
       actions:cancel+(busy?'<button class="btn" type="button" disabled aria-busy="true">Listening</button>':go(invalid||state==='timeout'?'binding-capture':'binding-result',state==='conflict'?'Swap bindings':invalid||state==='timeout'?'Try again':'Assign key','btn btn--primary'))}
  }
  return {heading:'Controller test',background:'settings-pad',subtitle:invalid?'No pad here yet. Press something on it.':busy?'Looking for a controller…':state==='reconnected'?'Controller returned. Release held buttons to continue.':'Xbox Wireless Controller',
    body:`<div class="flow">${invalid?warning('No device detected','Connect a controller and press a button.'):busy?loading(2):`<div class="test-pad"><span>✚</span><span class="stick ${state==='stick'?'deflected':''}">◉</span><span>Y<br>X　B<br>A</span></div><p role="status">${state==='stick'?'Left stick 81% right · A pressed':'Press anything on it.'}</p>`}</div>`,
    actions:go('settings-pad','Done')+go(invalid?'settings-controller':'settings-stick',invalid?'Try again':'Test stick','btn btn--primary')}
}
function notice({id,state},{go,href}){
 const examples={
   'device-notice':[
    ['Connect another player','Press a controller button or the period key on this keyboard.'],
    ['Controller connected','Release held buttons, then pick a side.'],
    ['Glass has no buttons','Pair a controller or keyboard to play.'],
    ['Controller lost','Player 2 is disconnected. Play is paused until the controller returns.']
   ],
   'save-notice':[
    ['Saving locally','Keep this tab open while your new mix is stored.'],
    ['Preferences saved','Your new mix will be here next time.'],
    ['Using default settings','The saved quality value was not recognized. Auto is active.'],
    ['Couldn’t save your changes','Allow storage for this site. Keep this tab open until you can save again.']
   ],
   jukebox:[
    ['Lemme See Yo Hands','JMHBM · Now playing'],
    ['Music is back on','The mix is at 60%.'],
    ['Sound is muted','The game will stay quiet until you turn the mix back on.'],
    ['Track unavailable','Check your connection or continue without the track.']
   ]
 }[id]
 if(state==='persistent'){
   const [heading,subtitle]={
     'device-notice':['Waiting for Player 2','Reconnect the same controller to resume this game.'],
     'save-notice':['Changes are still in memory','Allow local storage before leaving this tab to keep your mix.'],
     jukebox:['Audio is paused','Choose a track to start the music again.']
   }[id]
   return {heading,subtitle,tone:'warning',action:go(id==='device-notice'?'settings-controller':'settings-sound',id==='device-notice'?'Check controller':'Open settings','toast__action')}
 }
 const tone=['info','success','warning','danger'].includes(state)?state:'info'
 const item=type=>{const [heading,subtitle]=examples[['info','success','warning','danger'].indexOf(type)];return {heading,subtitle,tone:type}}
 const key=id==='device-notice'?'settings-controller':id==='jukebox'?'credits':'settings-sound'
 const action=tone==='success'&&id!=='device-notice'?`<a class="toast__action" href="${href('settings','muted')}">Undo</a>`:go(key,id==='jukebox'?'View credits':id==='device-notice'?'Test controller':'Review settings','toast__action')
 return {...item(tone),action:state==='info'?'':action,stack:state==='stacked'?[{heading:'Profile loaded',subtitle:'Alex · Player 1',tone:'success'},{heading:'Gamepad ready',subtitle:'Press a button to join.',tone:'info'}]:[]}
}
function library({state,slug},{href,esc}){
  const kind=state==='default'?'Icons and marks':state.replaceAll('-',' ')
  const rows=boards.filter(t=>t[0]===slug)
  const contents=state==='loading'?loading(4):state==='error'?warning('Missing artwork','Open the gallery from a complete checkout.',`<a href="${href('library-icons')}" class="btn btn--primary">Reload the icons</a>`):
  `<ul class="sample-grid">${rows.map(([, ,key,label,,,,,,,,,,,path])=>`<li><figure><img src="../../../design-catalog/${path}" alt="${esc(label)}"><figcaption>${esc(label)}<small>${esc(key)}</small></figcaption></figure></li>`).join('')}</ul>`
  return {heading:kind,kicker:'Design reference',subtitle:rows.length?rows.length+' samples · '+(slug.startsWith('effects-')?'Motion paused at the labeled positions.':'Original art and lettering.'):'RIMLIGHT library',
    body:`<nav class="setup-tabs" aria-label="Reference boards">${Object.entries(boardStates).map(([short,key])=>`<a href="${href(key)}"${short===state?' aria-current="page"':''}>${short==='default'?'Icons':short.replaceAll('-',' ')}</a>`).join('')}</nav>${contents}`,
    note:'Individual specimens are the original Magic Patterns crops. The presentation shell adapts to both themes.'}
}
export function render(view,api){
 if(view.proposal)return site.renderHost(view,api)
 if(view.id==='title')return start(view,api)
 if(view.id==='menu')return menu(view,api)
 if(view.id==='library')return library(view,api)
 if(view.kind==='dialog')return preferenceDialog(view,api)
 if(view.kind==='notification')return notice(view,api)
 return settings(view,api)
}


export const tokens=`
  --mix-span: 7rem;
  --break-width: 54rem;
  --intro-fade: linear-gradient(0deg, var(--ink), transparent 56%);
  --menu-column: 43rem;
  --game-gradient: linear-gradient(105deg, var(--color-bg-canvas) 4%, transparent 100%);
  --side-spot: 65%;
  --soften: color-mix(in srgb,var(--color-bg-canvas) 94%, transparent);
  --light-glow: 0 0 1.4rem color-mix(in srgb,var(--hot) 38%,transparent);
`
export const css=`
.cover,.court-menu{position:relative;min-height:var(--viewport-small);isolation:isolate;color:var(--color-fg-default);background:var(--color-bg-canvas)}
.cover-shot,.menu-shot{z-index:-2;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% center}
.cover{display:grid;place-items:center;padding:var(--space-6);color:var(--chalk);background:var(--ink);overflow:hidden}
.cover::after,.court-menu::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none}
.cover::after{background:var(--intro-fade)}
.cover-lockup{display:grid;justify-items:center;align-content:center;gap:var(--space-5);width:min(95%,var(--break-width));text-align:center}
.cover .wordmark{filter:drop-shadow(0 var(--space-1) var(--space-2) var(--ink));margin-bottom:var(--space-6)}
.cover .m-word-tube {filter:drop-shadow(0 0 var(--space-2) var(--hot))}
.cover .cold {filter:drop-shadow(0 0 var(--space-2) var(--cold))}
[data-variant=calm] .cover .m-word-tube {filter:none}
[data-variant=breaker] .cover .wordmark {filter:drop-shadow(0 0 var(--space-2) var(--hot))}
.breaker{display:inline-flex;align-items:center;gap:var(--space-3);justify-content:center;background:var(--hot);color:var(--ink);font:900 var(--font-size-2xl)/1 var(--font-display);font-stretch:68%;text-transform:uppercase;text-decoration:none;padding:var(--space-4) var(--space-6);transform:skewX(var(--angle));box-shadow:var(--light-glow)}
.breaker:hover{background:var(--chalk);color:var(--ink)}
[data-theme=light] .breaker {background:var(--chalk)}
[data-theme=light] .breaker:hover{background:var(--hot)}
.cover-hint,.load-mark{background:var(--ink);color:var(--chalk);padding:var(--space-2) var(--space-4);font-size:var(--font-size-sm)}
.load-mark{display:grid;gap:var(--space-3);place-items:center}
.load-mark a{color:var(--cold)}
.fault{max-width:var(--measure-panel)}
.court-menu{overflow:hidden}
.court-menu .menu-shot{object-position:75% center}
.court-menu::after{background:linear-gradient(85deg,var(--color-bg-canvas),var(--soften) 49%,color-mix(in srgb,var(--color-bg-canvas) 50%,transparent))}
.menu-panel{min-height:var(--viewport-small);display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:var(--space-5);max-width:var(--menu-column);padding:var(--space-6) var(--layout-margin)}
.menu-panel header,.menu-panel footer{display:flex;justify-content:space-between;gap:var(--space-3);align-items:center}
.menu-panel footer a,.menu-panel .mark,.share-link{color:var(--color-fg-default);font-size:var(--font-size-sm);text-decoration:none;font-weight:700;display:inline-flex;align-items:center;gap:var(--space-2);min-height:var(--target-comfortable)}
.menu-panel .mark{width:var(--measure-tile)}
.menu-panel .tag{font-size:var(--font-size-xl);color:var(--color-fg-accent)}
.menu-panel footer kbd{font-size:var(--font-size-xs);color:var(--color-fg-default)}
.mode-list{display:flex;flex-direction:column;align-items:stretch;gap:var(--space-2);width:100%}
.mode-list .mode{padding-block:var(--space-1);display:flex;align-items:flex-start;flex-direction:column;gap:var(--space-1);min-height:var(--target-comfortable);color:var(--color-fg-muted);text-decoration:none}
.mode .display{font-size:var(--measure-menu);letter-spacing:var(--tracking-menu);line-height:.96}
.mode small{display:none;max-width:var(--measure-preview);font-weight:600;color:var(--color-fg-default)}
.mode:is([aria-current],:focus-visible,:hover){color:var(--color-fg-accent)}
.mode:is([aria-current],:focus-visible,:hover) small{display:block}
.mode-list:has(:hover,:focus-visible) .mode:not(:hover,:focus-visible){color:var(--color-fg-muted)}
.mode-list:has(:hover,:focus-visible) .mode:not(:hover,:focus-visible) small{display:none}
.dense .mode .display{font-size:var(--font-size-4xl)}
.wipe{position:absolute;inset:0 0 0 auto;width:12%;background:var(--hot);transform:skewX(var(--angle));pointer-events:none;opacity:.72}
.wipe--back{background:var(--cold);width:7%}
@media(min-width:48rem){
 .court-menu::after{background:linear-gradient(95deg,var(--color-bg-canvas) 9%,var(--soften) 40%,transparent 70%)}
 .mode-list .mode{flex-direction:row;align-items:center;gap:var(--space-4)}
 .mode small{max-width:var(--measure-tile);padding:var(--space-2);background:var(--soften);border-left:var(--stroke) solid var(--color-accent)}
 .menu-panel{width:63%}
 .menu-panel .mark{width:var(--measure-preview)}
}
@media(min-width:64rem){.mode small{max-width:var(--measure-preview)}}
.setup-tabs{display:flex;align-items:center;flex-wrap:wrap;gap:var(--space-1);margin-bottom:var(--space-4)}
.setup-tabs a{display:inline-flex;align-items:center;min-height:var(--target-comfortable);font-weight:800;font-size:var(--font-size-lg);font-stretch:68%;text-transform:uppercase;text-decoration:none;color:var(--color-fg-muted);border-bottom:var(--stroke) solid transparent;padding-inline:var(--space-2)}
.setup-tabs a:hover,.setup-tabs [data-state=hover],.setup-tabs [aria-current]{color:var(--color-fg-accent);background:var(--color-accent-subtle);border-color:currentColor}
.settings-body{display:grid;gap:var(--space-2)}
.mixer{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:center;gap:var(--space-1);padding-block:var(--space-2);border-bottom:var(--line) solid var(--color-border-default)}
.mixer>span{font-stretch:75%;font-weight:750;font-size:var(--font-size-lg)}
.mixer small,.record-list small{display:block;color:var(--color-fg-muted);font:var(--text-caption)}
.mixer input{accent-color:var(--color-accent);min-width:0;width:100%;min-height:var(--target-comfortable);margin:0}
.mixer output{min-width:var(--space-12);text-align:right;font-stretch:75%;font-weight:800}
.mixer .select,.mixer .btn{grid-column:span 2}
.waiting-row{min-height:var(--space-12)}
.message{border-inline-start:var(--space-1) solid var(--color-danger-solid)}
.record-list,.binding-list{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-1);margin-bottom:var(--space-6)}
.record-list a,.binding-list a{display:flex;min-height:var(--target-comfortable);flex-wrap:wrap;align-items:center;gap:var(--space-2);padding:var(--space-2);text-decoration:none;color:var(--color-fg-default);background:var(--color-bg-surface);border-left:var(--stroke) solid var(--color-border-default)}
.record-list a:is(:hover,[data-state=hover]),.binding-list a:hover{background:var(--color-accent-subtle);border-color:var(--color-accent)}
.record-list a{display:grid}
.record-list strong{font-stretch:68%;text-transform:uppercase;font-size:var(--font-size-lg)}
.record-list~.flow a[data-state=hover],.settings-body a[data-state=hover]{text-decoration:underline}
.binding-list a{justify-content:space-between;font-weight:650;font-stretch:78%}
.binding-list kbd{font-size:var(--font-size-xs);min-width:var(--target-min);text-align:center}
.fps{color:var(--chalk);background:var(--ink);padding:var(--space-2);font:var(--text-code)}
.key-bank{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:var(--space-1)}
.key-bank button{background:var(--color-bg-subtle);border:var(--line) solid var(--color-border-default);min-height:var(--target-comfortable);padding:0;font-size:var(--font-size-sm);font-weight:750}
.key-bank button:hover {background:var(--color-accent);color:var(--color-fg-on-accent)}
.key-bank button:is([data-room-key=Space],[data-room-key=Delete]){grid-column:span 3}
.test-pad{display:flex;align-items:center;justify-content:space-around;gap:var(--space-3);border-radius:var(--radius-full);padding:var(--space-6);background:var(--ink);color:var(--chalk);font-weight:800;text-align:center}
.test-pad span:first-child,.test-pad .stick{font-size:var(--font-size-4xl)}
.test-pad .deflected{color:var(--hot);translate:var(--space-4)}
.sample-grid{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--measure-tile)),1fr));gap:var(--space-4)}
.sample-grid li{min-width:0;background:var(--color-bg-surface);box-shadow:var(--shadow-1)}
.sample-grid img{width:100%;object-fit:contain;aspect-ratio:1;background:var(--ink)}
.sample-grid figcaption{padding:var(--space-3);font-weight:700;line-height:1.2}
.sample-grid small{color:var(--color-fg-muted);margin-top:var(--space-1);display:block}
@media(min-width:64rem){.binding-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
.host-line {display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:var(--space-3);padding:var(--space-3);text-decoration:none;background:var(--color-bg-surface);color:var(--color-fg-default);border-left:var(--space-1) solid var(--color-border-default)}
.host-line:is([aria-current],:hover,:focus-visible){border-color:var(--color-accent);background:var(--color-accent-subtle)}
.host-line img {width:var(--space-16);height:var(--space-16);object-fit:cover;object-position:center 20%;background:var(--color-bg-subtle)}
.host-line small {display:block;color:var(--color-fg-muted)}
.host-line>small{min-width:var(--space-16)}
.host-list {display:grid;gap:var(--space-1)}
.host-photo {width:100%;aspect-ratio:16/7;object-fit:cover}
.host-view .input-group input {flex:1}
.host-view .input-group button {flex:none}
.host-view .panel {border-top:var(--space-1) solid var(--color-accent)}
`
