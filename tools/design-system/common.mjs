import {readFileSync,existsSync} from 'node:fs'
export const root='docs/design-system/'
export const read=p=>readFileSync(p,'utf8')
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const pretty=s=>s.replace(/^--/,'').replaceAll('-',' ').replace(/^./,s=>s.toUpperCase())
export const wordmark=read('tools/mocks/wordmark.svg').trim()
export const join=(list,fn)=>list.map(fn).join('\n')
export const para=text=>`<p>${esc(text)}</p>`
export const code=html=>`<pre tabindex="0"><code>${esc(html.trim().replaceAll('><','>\n<'))}</code></pre>`
export const table=(labels,rows)=>`<div class="ds-table-wrap" tabindex="0"><table class="ds-table">
<thead><tr>${join(labels,h=>`<th scope="col">${esc(h)}</th>`)}</tr></thead>
<tbody>${join(rows,row=>`<tr>${join(row,(val,i)=>i?`<td>${val}</td>`:`<th scope="row">${val}</th>`)}</tr>`)}</tbody></table></div>`
export const notes=(labels,rows)=>table(labels,rows.map(row=>row.map(esc)))
export const sample=(html,caption,showCode=true)=>`<div class="ds-example"><div class="ds-example__canvas">${html}</div>
<div class="ds-example__caption">${esc(caption)}</div>${showCode?`<details class="ds-example__code"><summary>View HTML</summary>${code(html)}</details>`:''}</div>`
export const sources=paths=>`<ul class="ds-source">${join(paths,p=>{
  p=p.replace(/\.html$/,'')
  if(!existsSync('docs/mocks/'+p+'.html'))throw Error('Missing mock '+p)
  return `<li><a href="../../mocks/${p}.html">${esc(p)}</a></li>`
})}</ul>`
export const tips=rows=>join(rows,([a,b])=>`<div class="ds-dodont"><figure class="ds-do"><figcaption><b>Do</b> ${esc(a)}</figcaption></figure>
<figure class="ds-dont"><figcaption><b>Avoid</b> ${esc(b)}</figcaption></figure></div>`)
export const themes=fn=>`<div class="ds-themes">${join(['light','dark'],t=>`<div data-theme="${t}"><b class="ds-mode">${pretty(t)}</b><div class="ds-demo">${fn(t)}</div></div>`)}</div>`
export const tokenCSS=read(root+'tokens/tokens.css')
export const names=[...new Set([...tokenCSS.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/(--[\w-]+)\s*:/g)].map(m=>m[1]))]
export const pairs=JSON.parse(read(root+'tokens/contrast-pairs.json')).pairs
export const pairId=p=>p.fg+'|'+p.bg
export function ratios(list){
  return join(list,key=>{
    const p=pairs.find(p=>pairId(p)===key)
    if(!p)throw Error('Contrast pair missing '+key)
    return `<div class="ds-ratio"><div><strong>${esc(p.note)}</strong><small>${esc(p.fg)} / ${esc(p.bg)} · ≥ ${p.min}∶1</small></div>
    ${join(p.themes||['light','dark'],theme=>`<div class="ds-pair" data-theme="${theme}"><span>${pretty(theme)}</span><span class="ds-pair__ratio" data-contrast="${key}" data-min="${p.min}"></span></div>`)}</div>`
  })
}
function value(name,theme,live){
 const style=/^--(color-|palette-|ink$|hot$|cold$|chalk$|local-(dark-brown|gold|brown)$)/.test(name)
 return `<span class="ds-swatch-cell" data-theme="${theme}">${style?`<i aria-hidden="true" style="--swatch:var(${name})"></i>`:''}<span ${live?'data-token':'data-value'}="${name}"></span></span>`
}
export function tokens(list,unique=false){
 return table(['Token','Light','Dark'],list.map(t=>{
   if(!names.includes(t))throw Error('Unknown token '+t)
   return [`<code>${t}</code>`,value(t,'light',true),value(t,'dark',!unique)]
 }))
}
