// Generate the offline reference. Run at the repository root with Node 20+.
import {writeFileSync, readdirSync} from 'node:fs'
import {root,read,wordmark,esc,pretty,join,para,code,notes,table,sample,themes,tips,ratios,tokens,sources,names,pairs,pairId} from './common.mjs'
import {foundations} from './foundations.mjs'
import {patterns,script as patternScript} from './patterns.mjs'
import * as inputs from './inputs.mjs'
import * as nav from './navigation.mjs'
import * as feedback from './feedback.mjs'
import * as game from './game.mjs'
import * as court from './court.mjs'
import * as roster from './roster.mjs'
import * as rooms from './rooms.mjs'
const modules=[inputs,nav,feedback,game,roster,rooms,court]
const components=modules.flatMap(m=>m.components)
const write=(p,s)=>writeFileSync(root+p,s.replace(/[ \t]+$/gm,'').trimEnd()+'\n')
const groups=[['foundations','Foundations',foundations],['components','Components',components],['patterns','Patterns',patterns]]
const count=groups.reduce((n,[,,list])=>n+list.length,0)
const byCategory=list=>[...new Set(list.map(p=>p.group))].map(group=>[group,list.filter(p=>p.group===group)])
const link=(folder,p)=>folder+'/'+p.id+'.html'
for(const [folder,,list] of groups){
 const ids=new Set(list.map(x=>x.id))
 if(ids.size!==list.length)throw Error('Duplicate in '+folder)
 for(const path of readdirSync(root+folder))if(path.endsWith('.html')&&!ids.has(path.slice(0,-5)))throw Error('Orphan '+path)
}
const script=[...modules,{script:patternScript}].filter(m=>m.script).map(m=>'\n;(() => {\n'+m.script+'\n})();').join('\n')
for(const [file,extra] of [['ds.js',script],['components.css',modules.map(m=>m.css||'').join('\n')]]){
 const marker='/* Generated component examples */'
 const name='assets/'+file
 write(name,read(root+name).split(marker)[0].trimEnd()+'\n\n'+marker+'\n'+extra)
}
const patternsByRole={
 'button':'button','button-group':'toolbar',menu:'menu-button',link:'link',checkbox:'checkbox','radio-group':'radio',slider:'slider',switch:'switch',
 tabs:'tabs',breadcrumb:'breadcrumb',dialog:'dialog-modal',drawer:'dialog-modal',popover:'dialog-modal',tooltip:'tooltip',accordion:'accordion',
 table:'table',alert:'alert',toast:'alert',sidebar:'disclosure','top-bar':'landmarks',footer:'landmarks'
}
function component(c){
 const first=c.variants[0][0]
 let number=0
 const draw=(v=first,s='default',size=c.sizes.includes('md')?'md':c.sizes[0]||'md')=>c.render(v,s,size,'ex-'+c.id+'-'+(++number))
 const map=c.states.map(s=>s==='focus'?'Focus visible':pretty(s))
 const demo=draw()
 const anatomy=`<div class="ds-anatomy"><figure class="ds-anatomy__figure"><div class="ds-demo">${demo}</div></figure>
 <ol class="ds-anatomy__list">${join(c.parts,([n,d])=>`<li><div><b>${esc(n)}</b><small>${esc(d)}</small></div></li>`)}</ol></div>`
 const matrix=`<div class="ds-matrix" tabindex="0" role="region" aria-label="${esc(c.title)} state comparison"><table>
 <thead><tr><th scope="col">Variant</th>${join(map,s=>`<th scope="col">${esc(s)}</th>`)}</tr></thead>
 <tbody>${join(c.variants,([v])=>`<tr><th scope="row">${esc(v)}</th>${join(c.states,s=>`<td><div class="ds-demo">${draw(v,s)}</div></td>`)}</tr>`)}</tbody></table></div>`
 const apg='https://www.w3.org/WAI/ARIA/apg/patterns/'+(patternsByRole[c.id]?patternsByRole[c.id]+'/':'')
 const access=`<h3>Role and pattern</h3>${para(c.role)}<a href="${apg}">WAI-ARIA Authoring Practices</a>
 <h3>Keyboard</h3>${c.keys.length?notes(['Key','Action'],c.keys):para('Reading order follows the markup. This element has no keyboard command.')}
 <h3>Focus</h3>${para(c.focus)}<h3>Labelling</h3>${para(c.label)}
 <h3>Contrast</h3>${ratios(c.contrast)}
 <h3>Motion</h3>${para(c.motion)}<h3>Touch</h3>${para(c.touch)}`
 return [
 ['overview','Overview',para(c.overview)],
 ['anatomy','Anatomy',anatomy],
 ['variants','Variants',join(c.variants,([v,d])=>sample(draw(v),v+' · '+d))],
 ['sizes','Sizes',para(c.size)+join(c.sizes,s=>sample(draw(first,'default',s),pretty(s),false))],
 ['states','States',matrix+themes(()=>draw())],
 ['responsive','Responsive behavior',para(c.responsive)],
 ['theming','Theming',para(c.theme)+`<a href="../foundations/theming.html">Theme inheritance and overrides</a>`],
 ['accessibility','Accessibility',access],['content','Content',para(c.content)],
 ['do-dont','Do and don’t',tips(c.tips)],['tokens','Tokens',tokens(c.tokens)],
 ['code','Code',code(demo)+table(['Class or attribute','Behavior'],c.api.map(([k,v])=>[`<code>${esc(k)}</code>`,esc(v)]))],
 ['sources','Sources',sources(c.sources)+para(c.drift)]
 ]
}
function navHTML(base){
 return `<nav class="ds-nav" aria-label="Design system">
 <div class="ds-nav__brand"><a href="${base}index.html" aria-label="RIMLIGHT design system">${wordmark}</a><button class="ds-theme-toggle" type="button" aria-pressed="false">Theme</button></div>
 <button type="button" class="ds-browse" aria-expanded="false" aria-controls="directory">Browse the library <span aria-hidden="true">☰</span></button>
 <div id="directory">
 <label class="ds-find"><span class="sr-only">Search documentation</span><input type="search" placeholder="Find a page" autocomplete="off"></label>
 <p class="ds-none" role="status" hidden>No matching pages</p>
 ${join(groups,([f,title,list])=>`<details open><summary>${title} <small>${list.length}</small></summary>
 ${join(byCategory(list),([label,pages])=>`<div>${label?`<p>${esc(label)}</p>`:''}
 <ul>${join(pages,p=>`<li><a href="${base}${link(f,p)}">${esc(p.title)}</a></li>`)}</ul></div>`)}</details>`)}
 </div></nav>`
}
const header=(kicker,p,sections)=>`<header class="ds-header">
 <p class="ds-kicker">${esc(kicker)}</p>
 <h1>${esc(p.title)}</h1><p class="ds-lead">${esc(p.lead)}</p>
 <ul class="ds-toc">${join(sections,([id,label])=>`<li><a href="#${id}">${esc(label)}</a></li>`)}</ul></header>`
function page(base,title,lead,content){
 return `<!doctype html>
<html lang="en" id="top">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>
try {
  const requested = new URLSearchParams(location.search).get('theme') || localStorage.getItem('ds-theme')
  if (requested === 'light' || requested === 'dark') document.documentElement.dataset.theme = requested
} catch {}
</script>
<title>${esc(title)} · RIMLIGHT design system</title>
<meta name="description" content="${esc(lead)}">
<link rel="stylesheet" href="${base}tokens/tokens.css">
<link rel="stylesheet" href="${base}assets/components.css">
<link rel="stylesheet" href="${base}assets/ds.css">
</head>
<body>
<a href="#main" class="skip-link">Skip to content</a>
<div class="ds-shell">
${navHTML(base)}
<main class="ds-main" id="main" tabindex="-1">
${content}
<footer class="ds-footer"><span>RIMLIGHT · <a href="${base}../mocks/index.html">Mock gallery</a> · <a href="${base}tokens/tokens.json">Token export</a></span><a href="#top">Back to top ↑</a></footer>
</main>
</div>
<script src="${base}assets/ds.js"></script>
</body>
</html>`
}
const renderSections=list=>join(list,([id,label,body])=>`<section class="ds-section" id="${id}"><h2><a href="#${id}">${esc(label)}</a></h2>
${body}
</section>`)
for(const [f,label,list] of groups)for(const p of list){
 const sections=f==='components'?component(p):p.sections
 const head=header(p.group?'Component · '+p.group:label,p,sections)
 write(link(f,p),page('../',p.title,p.lead,head+renderSections(sections)))
}
const directory=groups.map(([folder,label,list])=>[folder,label,join(byCategory(list),([group,pages])=>`${group?`<h3>${esc(group)}</h3>`:''}<div class="ds-cards">${join(pages,p=>`<a class="ds-card" href="${link(folder,p)}"><b>${esc(p.title)} <span aria-hidden="true">↗</span></b><small>${esc(p.lead)}</small></a>`)}</div>`)])
const intro=`<header class="ds-hero"><div><p>RIMLIGHT &nbsp; / &nbsp; Interface library</p><h1>Design system</h1>
 <p>${names.length} tokens · ${components.length} components · ${patterns.length} patterns</p>
 <a href="foundations/color.html">Explore color <span aria-hidden="true">↗</span></a> <a href="../mocks/index.html">Open mocks</a></div></header>
 <div class="ds-paths">
 ${join([['foundations/typography.html','Aa','Typography'],['components/button.html','↗','Button'],['components/scoreboard.html','21','Scoreboard'],['patterns/forms.html','✓','Forms']],([url,icon,label])=>`<a href="${url}"><i aria-hidden="true">${icon}</i>${label}</a>`)}
 </div>
 <p class="ds-how">Start with a foundation to choose a token. Open a component to try its states and copy the HTML. Patterns show how controls work together across a task.</p>`
const guide=`<section id="usage" class="ds-section"><h2>How to use the kit</h2>
<p>Load <a href="tokens/tokens.css">tokens.css</a> before <a href="assets/components.css">components.css</a>. Copy a component’s HTML and keep its labels and state attributes. Bind the actions to your own data. The documentation scripts operate the examples.</p>
${code('<link rel="stylesheet" href="tokens/tokens.css">\n<link rel="stylesheet" href="assets/components.css">\n<button class="btn btn--primary" type="button">Join room</button>')}
<p>Read <a href="tokens/tokens.json">tokens.json</a> for design-tool values and theme overrides. See <a href="foundations/theming.html">Theming</a> for how to resolve the aliases.</p></section>
<section id="provenance" class="ds-section"><h2>Provenance</h2><p>Extracted on 23 December 2026 from <a href="../mocks/index.html">720 local HTML states</a>. The source gallery distinguishes captured game views from optional player services. The game art and fonts use files bundled in this repository.</p></section>`
write('index.html',page('','Library','Explore the visual language behind the RIMLIGHT game and its interface.',intro+renderSections(directory)+guide))
const md=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ')
const catalog=join(groups,([folder,title,list])=>`## ${title}

${folder==='components'?`| Component | Variants | States | Source mocks |
| --- | --- | --- | --- |
${join(list,p=>`| [${md(p.title)}](${link(folder,p)}) | ${p.variants.map(([v])=>md(v)).join(', ')} | ${p.states.map(md).join(', ')} | ${p.sources.map(s=>`[${s.split('/').slice(1).join(' · ')}](../mocks/${s}.html)`).join(', ')} |`)}`:`| Page | Purpose |
| --- | --- |
${join(list,p=>`| [${p.title}](${link(folder,p)}) | ${md(p.lead)} |`)}`}
`)

const path='README.md'
const [head,rest]=read(root+path).split('<!-- catalog:start -->')
write(path,head+'<!-- catalog:start -->\n\n'+catalog+'\n<!-- catalog:end -->'+rest.split('<!-- catalog:end -->')[1])
console.log({count,components:components.length,tokens:names.length,checks:pairs.reduce((sum,p)=>sum+(p.themes?.length||2),0)})
