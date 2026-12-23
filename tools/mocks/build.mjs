// Issue 130. Run from the repository root. The output has no runtime dependencies.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import * as shell from './shell.mjs'
import * as local from './local.mjs'
import * as online from './online.mjs'
import * as live from './live.mjs'
const modules=[shell,local,online,live]
const base='docs/mocks/'
const read=p=>readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const write=(p,content)=>writeFileSync(base+p,content.replace(/[ \t]+$/gm,'').trimEnd()+'\n')
const stages=json('tools/mocks/stages.json')
const catalog=json('docs/design-catalog/screens.json')
const entries=modules.flatMap(m=>m.screens.map(screen=>({...screen,render:m.render})))
const required_states={page:['default','loading','empty','error'],dialog:['default','busy','invalid'],notification:['info','success','warning','danger']}
const screens=[],byId=new Map(),sources=new Map()
const req=n=>typeof n==='number'?'L2-'+String(n).padStart(3,'0'):n
const spec=new Set([...read('docs/specs/L2.md').matchAll(/^## (L2-\d+):/gm)].map(m=>m[1]))
for(const {states,render,...meta} of entries){
  const {id,kind,requirements}=meta
  if(byId.has(id))throw Error('Duplicate id '+id)
  for(const state of required_states[kind])if(!(state in states)&&!meta.not_applicable?.[state])throw Error('Missing state '+id+' '+state)
  const s={...meta,requirements:requirements.map(req),states:Object.keys(states),sources:Object.fromEntries(Object.entries(states).filter(([k,v])=>v))}
  for(const r of s.requirements)if(!spec.has(r))throw Error('Unknown requirement '+r)
  for(const [state,key] of Object.entries(s.sources)){
    if(!catalog[key]||sources.has(key))throw Error('Invalid source '+key+' for '+id)
    sources.set(key,{id,state})
  }
  screens.push(s)
  byId.set(id,s)
}
for(const s of screens)if(s.kind!=='page'&&byId.get(s.opens_from)?.kind!=='page')throw Error('Missing parent page '+s.id)
for(const key of Object.keys(catalog))if(!sources.has(key))throw Error('Source missing '+key)
const manifest={project:'RIMLIGHT',required_states,screens}
write('manifest.json',JSON.stringify(manifest,null,2))
console.log('Mapped',sources.size,'catalog entries. Total',screens.length,'screens',screens.flatMap(s=>s.states).length,'states')
for(const kind of Object.keys(required_states)){
  const group=screens.filter(s=>s.kind===kind)
  console.log(kind,group.length,group.flatMap(s=>s.states).length)
}
// L2-072 describes traceability across documents, with no player interaction.
for(const id of spec)if(id!=='L2-072'&&!screens.some(s=>s.requirements.includes(id)))throw Error('No mock for '+id)
if(process.argv.includes('--inventory'))process.exit(0)


const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const file=(id,state)=>byId.get(id).kind+'s/'+id+'/'+state+'.html'
function resolve(key,state){
  if(state===undefined&&sources.has(key))return sources.get(key)
  const s=byId.get(key)
  if(!s)throw Error('Unknown destination '+key)
  state??=s.states[0]
  if(!s.states.includes(state))throw Error('Unknown destination '+key+' '+state)
  return {id:key,state}
}
const href=(key,state)=>{
  const target=resolve(key,state)
  return '../../'+file(target.id,target.state)
}
const go=(key,label,cls='btn btn--secondary')=>`<a class="${cls}" href="${href(key)}">${esc(label)}</a>`
const stage=key=>{
  if(!stages[key])throw Error('No stage for '+key)
  return '../../../design-catalog/stages/'+stages[key]+'.webp'
}
const portrait=id=>'../../../../legacy/img/portraits/'+id+'.webp'
const court=id=>'../../../../legacy/img/courts/'+id+'.webp'
const logo=read('tools/mocks/wordmark.svg').trim()
const api={esc,href,go,stage,portrait,court,logo}
const classes = value=>value?' '+esc(value):''
function render(id,state){
  const screen=byId.get(id)
  const details={...screen,state,slug:screen.sources[state]??null}
  const module=entries.find(e=>e.id===id)
  if(!module.render)throw Error('Renderer missing for '+id)
  const content=module.render(details,api)
  if(!content)throw Error('No data for '+id+' '+state)
  return {...details,...content,heading:content.heading||screen.title}
}
const nav=[['local-sides','Pick-up'],['local-squad','Afterhours'],['online-directory','Online'],['local-gym','Open Gym'],['local-people','Locker'],['settings-sound','Settings']]
function page(view){
  const {id,heading,subtitle,body,immersive,kicker,art,className,proposal}=view
  const area=proposal?'Player services':view.route.split('/')[1]?.replaceAll('-',' ')
  if(immersive)return `<main class="immersive${classes(className)}" id="main" tabindex="-1"><h1 class="sr-only">${esc(heading)}</h1>${body}</main>`
  const back=proposal&&id!=='welcome'?'welcome':'menu'
  return `<div class="game-shell${classes(className)}${art?' with-art':''}">
  ${art?`<img class="scene" src="${stage(art)}" alt="">`:''}
  <header class="mast"><a class="mark" href="${href('menu')}" aria-label="RIMLIGHT main menu">${logo}</a>
    <nav aria-label="Primary" class="mast-links">${nav.map(([key,name])=>`<a href="${href(key)}"${resolve(key).id===id?' aria-current="page"':''}>${name}</a>`).join('')}</nav>
    <a href="${href(back)}" class="back-link"><span aria-hidden="true">↶</span> ${back==='menu'?'Menu':'Home'}</a>
  </header>
  <main class="game-content" id="main" tabindex="-1">
    <div class="game-heading">
      <p class="eyebrow">${esc(kicker||area)}</p>
      <h1 class="display">${esc(heading)}</h1>
      ${subtitle?`<p class="lede">${esc(subtitle)}</p>`:''}
    </div>
    ${body}
  </main>
</div>`
}
function foreground(view,back){
  const {heading,subtitle,body,actions,className}=view
  if(view.kind==='dialog'){
    const focus=/\sautofocus(?:[\s=>])/.test(body||'')||/\sautofocus(?:[\s=>])/.test(actions||'')
    return `<div class="backdrop"></div>
<div class="dialog${classes(className)}" role="dialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-desc">
  <div class="dialog__panel">
    <div class="dialog__header">
      <div><h2 class="dialog__title display" id="dlg-title">${esc(heading)}</h2><p class="muted" id="dlg-desc">${esc(subtitle||view.title)}</p></div>
      <a href="${back}" data-close class="close btn btn--icon" aria-label="Close dialog"${focus?'':' autofocus'}>×</a>
    </div>
    <div class="dialog__body">${body||''}</div>
    ${actions?`<div class="dialog__footer">${actions}</div>`:''}
  </div>
</div>`
  }
  const messages=[view,...view.stack||[]]
  return `<div class="toast-region" aria-live="polite" role="status" aria-label="Updates">
   ${messages.map(({heading,subtitle,action,tone='info'})=>`<div class="toast toast--${tone}"${tone==='danger'?' role="alert"':''}>
    <div class="toast__body"><span class="eyebrow">${({info:'Update',success:'Done',warning:'Heads up',danger:'Action needed'})[tone]}</span><h2 class="toast__title">${esc(heading)}</h2>
    <p class="toast__text">${esc(subtitle)}</p>${action||''}</div>
    <button type="button" class="close" aria-label="Dismiss ${esc(heading)}">×</button></div>`).join('\n')}
</div>`
}
function documentFor(view){
  const {id,title,kind,state,slug,requirements,states,opens_from,background}=view
  const dialog=kind==='dialog'
  let ui
  if(kind==='page')ui=page(view)
  else{
    const fallback={id:opens_from,state:byId.get(opens_from).states[0]}
    const bg=background?resolve(background):fallback
    const behind=byId.get(bg.id).kind==='page'?bg:fallback
    const parent=render(behind.id,behind.state)
    const backdrop=page(parent).replaceAll(' autofocus','')
    ui=(dialog?`<div class="underlay" inert aria-hidden="true">${backdrop}</div>`:backdrop)+foreground(view,href(parent.id,parent.state))
  }
  const mp=slug?'https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file='+catalog[slug]:null
  const note=view.note||(dialog?'Escape closes this dialog and returns to its opening page.':kind==='notification'?'Dismiss each message or follow its action. Timers are held for review.':view.proposal?'Proposed host screen. Local play stays available without signing in.':'Use the state links to inspect the next step. Progress and game time are held for review.')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(state)} — RIMLIGHT</title>
<meta name="mock:kind" content="${kind}">
<meta name="mock:screen" content="${id}">
<meta name="mock:state" content="${state}">
<meta name="mock:requirements" content="${requirements.join(' ')}">
<meta name="description" content="${esc(view.subtitle||note)}">
<link rel="stylesheet" href="../../assets/tokens.css">
<link rel="stylesheet" href="../../assets/ui.css">
<link rel="stylesheet" href="../../assets/mock.css">
</head>
<body data-view="${id}" data-variant="${state}">
<a class="skip-link" href="#${dialog?'dlg-title':'main'}">Skip to ${dialog?'dialog':'content'}</a>
${ui}
<nav class="mock-bar" aria-label="Mock navigation">
  <a class="mock-bar__home" href="../../index.html" aria-label="All mocks">All</a>
  <span class="mock-bar__screen">${esc(title)}</span>
  <ul class="mock-bar__states">${states.map(s=>`<li><a href="${s}.html"${state===s?' aria-current="page"':''}>${esc(s.replaceAll('-',' '))}</a></li>`).join('')}</ul>
  <details><summary aria-label="View notes and source">Notes</summary><div class="mock-note">
    <p>${esc(note)}</p>${slug?`<a href="../../../design-catalog/screens/${slug}.webp">Reference capture</a> · <a href="${mp}">Magic Patterns</a>`:''}
  </div></details>
  <button type="button" data-theme-toggle aria-pressed="false">Theme</button>
  <button type="button" data-chrome-toggle aria-label="Hide mock bar">×</button>
</nav>
<script src="../../assets/mock.js"></script>
</body>
</html>`
}
const marker='/* Generated screen modules */'
function compile(name,section){
  const path='assets/'+name
  const authored=read(base+path).split(marker)[0].trimEnd()
  write(path,authored+'\n\n'+marker+'\n'+section)
}
compile('tokens.css',':root {\n'+modules.map(m=>m.tokens||'').join('\n')+'\n}')
compile('ui.css',modules.map(m=>m.css||'').join('\n'))
compile('mock.js',modules.filter(m=>m.script).map(m=>'\n;(() => {\n'+m.script+'\n})();').join('\n'))
const filter=new Set(process.argv.slice(2))
for(const s of screens){
  if(filter.size&&!filter.has(s.id))continue
  mkdirSync(base+s.kind+'s/'+s.id,{recursive:true})
  for(const state of s.states){
    const view=render(s.id,state)
    const html=documentFor(view)
    if(/\bundefined\b|\[object Object\]/.test(html))throw Error('Missing data '+s.id+' '+state)
    write(file(s.id,state),html)
  }
}
