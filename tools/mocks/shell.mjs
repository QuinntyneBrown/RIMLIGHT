import { readFileSync } from 'node:fs'
import * as site from './host.mjs'
const read = file => readFileSync(file,'utf8')
const choices = JSON.parse(read('frontend/src/data/ui/menu/menuOptions.json'))
const tracks = JSON.parse(read('tools/mocks/tracks.json'))
const boards = read('docs/design-catalog/regions.tsv').trim().split(/\r?\n/).slice(1)
  .map(row=>row.split('\t')).filter(([slug,,control])=>/^(effects|library)-/.test(slug)&&control)
const boardStates = Object.fromEntries([...new Set(boards.map(row=>row[0]))].map(slug=>[slug==='library-icons'?'default':slug.replace(/^library-/,''),slug]))
const page = (id,title,requirements,states,empty) => ({id,kind:'page',title,requirements,states,route:id==='title'?'/':'/'+id,not_applicable:empty?typeof empty==='string'?{empty}:empty:{}})
const dialog = (id,title,opens_from,requirements,states,invalid) => ({id,kind:'dialog',title,requirements,states,opens_from,not_applicable:invalid?{invalid}:{}})
const form = {invalid:null,submitting:null,success:null}
const system = {loading:null,error:null}
const switcher = {info:null,success:null,warning:null,danger:null,'with-action':null,stacked:null,persistent:null}
export const screens = [
  page('title','Hit the breaker',[1,58,60,65,66,69,71],{
    default:'title',loading:'start-splash',error:'start-failure',crew:'start-boot',breaker:'breaker',calm:'extra-calm',
    rotate:'turn',unsupported:'start-webgl',startup:'start-constructor',restoring:'start-context',scripting:null,invited:null
  },'The title uses a bundled mark and has no list.'),
  page('menu','Main menu',[2,3,57,59,61,62,74],{
    default:'menu',...system,afterhours:'menu-afterhours',online:'menu-online',gym:'menu-gym',locker:'menu-locker',settings:'menu-settings',
    forward:'wipe',back:'wipe-back',compact:'compact-menu',share:'hover-menu-share','first-run':null,returning:null,offline:null,
    controller:null,installable:null
  },'All seven activities are bundled and remain visible offline.'),
  page('pad-guide','Controller',[56,58,61,73],{
    default:null,empty:null,error:null,pressed:null,demo:null,complete:null
  },{loading:'The screen and its drawing are part of the game bundle.'}),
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
const targets=['local-sides','local-squad','online-directory','local-gym','local-people','pad-guide','settings-sound']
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
 const extra={returning:'Same six saved · Three blocks lit','first-run':'First time? Start in Open Gym.',offline:'Offline · Local play is ready.',installable:'This browser can install the game.'}[state]
 return {heading:'Main menu',immersive:true,className:'court-menu '+(state==='compact'?'dense':''),note:'Use ↑ and ↓ to move, Enter to select and Escape to return. The selected mode carries its description.',
 body:`<img class="menu-shot" src="${stage(slug||'menu')}" alt=""><div class="menu-panel">
 <header><a class="mark" data-back href="${href('title')}" aria-label="Back to title">${logo}</a>${state==='share'?go('online-invite','Share the game','share-link'):state==='installable'?go('menu','Install the game'):''}</header>
 ${state==='loading'?loading(7):state==='error'?warning('Couldn’t read your profile','Start with the default lineup. Your local file stays untouched.',go('menu','Open main menu','btn btn--primary')):`<nav aria-label="Primary" class="mode-list">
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
   <h3>Footwork</h3><p>Motion data from the Carnegie Mellon University Motion Capture Database, funded by NSF EIA-0196217.</p><h3>Lettering</h3><p>Archivo and Sedgwick Ave Display, under the SIL Open Font License 1.1.</p><h3>Engine room</h3><p>Three.js, Preact and ws. <a href="../../../../frontend/public/licences.txt">Read the license notices</a>.</p></div>`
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
const padParts=[
  ['LT','Shield','Stance'],['LB','Next special'],['L','Move'],['D-pad ↑','Show off'],['D-pad ←','Teammate one'],['D-pad →','Teammate two'],['D-pad ↓','Camera'],['View','Box score'],
  ['RT','Turbo'],['RB','Special'],['Y','Lob','Shove'],['B','Trick','Steal'],['X','Shoot','Block'],['A','Pass','Switch'],['R','Flick a trick'],['R click','Pump fake'],['Menu','Pause']
]
function padGuide({state},{href,go}){
  const at={pressed:'X',demo:'RT'}[state]
  const list=padParts.map(([key,job,off])=>`<a href="${href('pad-guide',key==='RT'?'demo':'pressed')}"${key===at?' aria-current="true"':''}><span>${job}${off?` <small>${off}</small>`:''}</span><kbd>${key}</kbd></a>`).join('')
  const job=(term,text)=>`<h3>${term}</h3><p>${text}</p>`
  const lesson={
    default:'<h2 class="display">Press anything</h2><p>Nothing you press here can go wrong. It lights up and tells you what it does.</p>',
    empty:'<h2 class="display">Hook it up</h2>'+job('Cable','Plug a USB-C cable into the top of the Xbox controller and the other end into this computer.')+job('Bluetooth','Hold the Xbox button to turn it on. Hold the small pair button on the top edge until the light blinks fast. Then pick Xbox Wireless Controller in your Bluetooth settings.')+job('Then','Press any button on it. The browser keeps quiet about it until you do.'),
    error:'<h2 class="display">Hook it up</h2><p role="alert">The site around this page keeps controllers out. Open the game in its own tab, or install it. Keyboard and mouse play everything.</p>',
    pressed:'<p><kbd>X</kbd> X</p><h2 class="display">Shoot <small>Block</small></h2>'+job('With the ball','Hold to rise, let go at the top. Just a tap is a pump fake.')+job('Without it','Go up with the shooter to block. Jump for the rebound.'),
    demo:'<p><kbd>RT</kbd> Right trigger</p><h2 class="display">Turbo</h2>'+job('With the ball','Hold to run faster while the light at your feet lasts. Add Shoot on the way to the rim to dunk.')+job('Without it','Hold to catch up. Let go and it fills again.'),
    complete:'<p><kbd>Menu</kbd> Menu</p><h2 class="display">Pause</h2>'+job('In a game','Everything stops. Online it goes on without you.')
  }[state]
  const count={pressed:1,complete:17}[state]||0
  const connected=!['empty','error'].includes(state)
  return {heading:'Controller',kicker:connected?'Xbox Wireless Controller':'No controller yet',className:'preferences',
    body:`<div class="binding-list">${list}</div><section class="panel flow" aria-label="Selected control">${lesson}
    <label>${count===17?'17 of 17. You know this pad.':count+' of 17 tried'+(connected?' · Next '+(count?'A':'left stick'):'')} <progress max="17" value="${count}"></progress></label>
    <div class="actions">${state==='demo'?go('pad-guide','Stop','btn btn--primary'):`<a class="btn btn--primary" href="${href('pad-guide','demo')}">Show me</a>`}${go('local-gym','Open gym')}</div></section>
    <div class="actions">${connected?'<p><kbd>Menu</kbd> Hold to leave</p>':`<a class="btn btn--ghost" href="${href('menu')}"><kbd>Esc</kbd> Menu</a>`}</div>`,
    note:'The game draws the pad and points each label at its button. Press a control to light it. Holding Menu for 0.8 seconds returns to the previous screen. A connected pad cannot steer this screen because every button teaches.'}
}
export function render(view,api){
 if(view.proposal)return site.renderHost(view,api)
 if(view.id==='title')return start(view,api)
 if(view.id==='menu')return menu(view,api)
 if(view.id==='pad-guide')return padGuide(view,api)
 if(view.id==='library')return library(view,api)
 if(view.kind==='dialog')return preferenceDialog(view,api)
 if(view.kind==='notification')return notice(view,api)
 return settings(view,api)
}
