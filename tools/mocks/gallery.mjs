// Run after check_mocks.py --write to add search and live page previews.
import {readFileSync,writeFileSync} from 'node:fs'
const root='docs/mocks/'
const {screens}=JSON.parse(readFileSync(root+'manifest.json','utf8'))
const logo=readFileSync('tools/mocks/wordmark.svg','utf8').trim()
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const groups=[
  ['all','All screens'],['page','Pages'],['dialog','Dialogs'],['notification','Notifications'],['proposal','Proposals']
]
const filters=groups.map(([key,label])=>{
  const count=screens.filter(s=>key==='all'||key===s.kind||key==='proposal'&&s.proposal).length
  return `<button type="button" data-filter="${key}" aria-pressed="${key==='all'}">${label} <span>${count}</span></button>`
})
const card=s=>{
  const file=state=>s.kind+'s/'+s.id+'/'+state+'.html'
  const links=s.states.map(state=>`<a href="${file(state)}">${esc(state.replaceAll('-',' '))}</a>`)
  return `<article class="preview-card" id="${s.id}" data-kind="${s.kind}" data-req="${s.requirements.join(' ')}"${s.proposal?' data-proposal':''}>
    <a class="preview-link" href="${file(s.states[0])}">
      <span class="preview-box" aria-hidden="true" inert></span>
      <span class="eyebrow">${s.kind}${s.proposal?' · Proposal':''}</span>
      <h2>${esc(s.title)} <span aria-hidden="true">↗</span></h2>
    </a>
    <details><summary>Browse ${s.states.length} states</summary>
      <div class="preview-states">${links.join('\n        ')}</div>
    </details>
  </article>`
}
const ordered=[...screens].sort((a,b)=>Number(!!a.proposal)-Number(!!b.proposal))
writeFileSync(root+'index.html',`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>RIMLIGHT · Screen gallery</title>
  <link rel="stylesheet" href="../design-system/tokens/tokens.css">
  <link rel="stylesheet" href="../design-system/assets/components.css">
  <link rel="stylesheet" href="assets/mock.css">
  <script defer src="assets/mock.js"></script>
  <script defer src="assets/gallery.js"></script>
</head>
<body class="showcase">
  <a href="#screens" class="skip-link">Skip to screens</a>
  <header class="mast">
    <a class="mark" href="pages/title/default.html" aria-label="Open RIMLIGHT">${logo}</a>
    <button type="button" data-theme-toggle class="btn btn--secondary">Theme</button>
  </header>
  <main id="main">
    <section class="showcase-hero">
      <div>
        <p class="eyebrow">${screens.length} screens &nbsp; / &nbsp; ${screens.flatMap(s=>s.states).length} states</p>
        <h1>Screen gallery</h1>
        <a class="btn btn--primary" href="pages/menu/default.html">Open main menu <span aria-hidden="true">→</span></a>
      </div>
    </section>
    <div class="showcase-body" id="screens" tabindex="-1">
      <div class="showcase-tools">
        <div role="group" aria-label="Filter screens">${filters.join('\n          ')}</div>
        <label class="showcase-search"><span class="sr-only">Find a screen, state or requirement</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
          <input type="search" placeholder="Find a screen or state" autocomplete="off">
        </label>
      </div>
      <p class="sr-only" role="status" id="count"></p>
      <div id="no-matches" hidden><h2>No screens found</h2><p>Try a shorter name or check another group.</p><button class="btn btn--primary" type="button">Clear filters</button></div>
      <div class="showcase-grid">
        ${ordered.map(card).join('\n        ')}
      </div>
      <footer><a href="#screens">Back to filters ↑</a> <a href="../design-system/index.html">Design system ↗</a></footer>
    </div>
  </main>
</body>
</html>
`)
