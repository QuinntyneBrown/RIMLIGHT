/* ds.js — behaviour for the design-system docs. No dependencies.
   - theme toggle (persisted; ?theme= forces), `t` shortcut
   - [data-token] cells show the resolved value for the current theme
   - [data-contrast="--fg|--bg"] shows the live WCAG ratio and pass/fail
   - .ds-copy buttons copy a token name or value
   - .ds-motion-demo buttons replay a transition
   - current-page highlighting in the sidebar */
(function () {
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
  function theme() {
    if (root.dataset.theme === 'dark' || root.dataset.theme === 'light') return root.dataset.theme;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function apply(next, persist) {
    root.dataset.theme = next;
    if (persist) store('ds-theme', next);
    document.querySelectorAll('.ds-theme-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', next === 'dark');
      b.textContent = next === 'dark' ? '☀ Light' : '☾ Dark';
    });
    refresh();
  }

  function resolve(name, scope) {
    var value = getComputedStyle(scope || root).getPropertyValue(name).trim();
    return value;
  }

  function parseColor(text) {
    var probe = document.createElement('span');
    probe.style.color = text;
    document.body.appendChild(probe);
    var rgb = getComputedStyle(probe).color;
    probe.remove();
    var m = rgb.match(/[\d.]+/g);
    if (!m) return null;
    return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 };
  }
  function luminance(c) {
    function ch(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
  }
  function composite(fg, bg) {
    return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 };
  }
  function ratio(fgText, bgText) {
    var fg = parseColor(fgText), bg = parseColor(bgText);
    if (!fg || !bg) return null;
    if (bg.a < 1) bg = composite(bg, { r: 255, g: 255, b: 255, a: 1 });
    fg = composite(fg, bg);
    var l1 = luminance(fg), l2 = luminance(bg);
    var light = Math.max(l1, l2), dark = Math.min(l1, l2);
    return (light + 0.05) / (dark + 0.05);
  }

  function refresh() {
    document.querySelectorAll('[data-token],[data-value]').forEach(function (el) {
      var scope = el.closest('[data-theme]') || root;
      var value = resolve(el.getAttribute('data-token') || el.getAttribute('data-value'), scope);
      if (el.hasAttribute('data-swatch')) { el.style.setProperty('--swatch', value); el.setAttribute('title', value); }
      else el.textContent = value || '(unset)';
    });
    document.querySelectorAll('[data-contrast]').forEach(function (el) {
      var parts = el.getAttribute('data-contrast').split('|');
      var scope = el.closest('[data-theme]') || root;
      var fg = resolve(parts[0], scope), bg = resolve(parts[1], scope);
      var min = parseFloat(el.getAttribute('data-min') || '4.5');
      var r = ratio(fg, bg);
      if (r === null) { el.textContent = 'n/a'; return; }
      el.textContent = r.toFixed(2) + ':1';
      el.setAttribute('data-pass', r >= min ? 'true' : 'false');
      el.setAttribute('title', (r >= min ? 'Passes' : 'Fails') + ' the ' + min + ':1 minimum');
      var pair = el.closest('.ds-pair');
      if (pair) { pair.style.setProperty('--pair-fg', fg); pair.style.setProperty('--pair-bg', bg); }
    });
  }

  var requested = params.get('theme');
  apply(requested === 'dark' || requested === 'light' ? requested : (read('ds-theme') || theme()), false);

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('.ds-theme-toggle');
    if (toggle) { apply(theme() === 'dark' ? 'light' : 'dark', true); return; }
    var copy = event.target.closest('.ds-copy');
    if (copy) {
      var text = copy.getAttribute('data-copy') || copy.previousElementSibling && copy.previousElementSibling.textContent || '';
      if (navigator.clipboard) navigator.clipboard.writeText(text.trim());
      var original = copy.textContent; copy.textContent = 'Copied';
      setTimeout(function () { copy.textContent = original; }, 1200);
      return;
    }
    var run = event.target.closest('[data-motion-run]');
    if (run) {
      var demo = run.closest('.ds-motion-demo');
      demo.dataset.run = 'false';
      requestAnimationFrame(function () { requestAnimationFrame(function () { demo.dataset.run = 'true'; }); });
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 't' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.matches('input, textarea, select')) apply(theme() === 'dark' ? 'light' : 'dark', true);
  });

  const nav=document.querySelector('.ds-nav')
  const browse=nav.querySelector('.ds-browse')
  const search=nav.querySelector('input')
  const list=nav.querySelector('#directory')
  const active=[...nav.querySelectorAll('a')].find(link=>link.pathname===location.pathname)
  if(active){
    active.setAttribute('aria-current','page')
    if(active.offsetTop>list.clientHeight)list.scrollTop=active.offsetTop-list.clientHeight/3
  }
  browse.onclick=()=>{
    const open=browse.getAttribute('aria-expanded')==='true'
    browse.setAttribute('aria-expanded',!open)
    if(!open)search.focus()
  }
  nav.addEventListener('keydown',e=>{
    if(e.key==='Escape' && browse.getAttribute('aria-expanded')==='true'){
      browse.click()
      browse.focus()
    }
  })
  search.oninput=()=>{
    const q=search.value.toLowerCase().trim()
    for(const li of list.querySelectorAll('li'))li.hidden=!li.textContent.toLowerCase().includes(q)
    for(const group of list.querySelectorAll('details > div, details')){
      group.hidden=!group.querySelector('li:not([hidden])')
      if(group.matches('details'))group.open=!group.hidden
    }
    list.querySelector('.ds-none').hidden=!!list.querySelector('li:not([hidden])')
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href]')
    if(!link||link.getAttribute('href').startsWith('#')||link.protocol!==location.protocol||link.host!==location.host||!link.pathname.endsWith('.html'))return
    const url=new URL(link.href)
    url.searchParams.set('theme',theme())
    link.href=url.href
  })
  window.addEventListener('resize',refresh)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh); else refresh();
})();

/* Generated component examples */

;(() => {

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

})();

;(() => {

document.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.defaultPrevented)return
  const modal=event.target.closest('.kit-overlay dialog:modal')
  if(!modal)return
  const steps=[...modal.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]')]
    .filter(el=>el.getClientRects().length&&!el.closest('[inert],[hidden]'))
  if(!steps.length)return
  const destination=event.shiftKey?steps.at(-1):steps[0]
  const edge=event.shiftKey?steps[0]:steps.at(-1)
  if(document.activeElement===edge||document.activeElement===modal){
    event.preventDefault()
    destination.focus()
  }
})
const guide = ["Getting around","Shooting","At the rim","Passing","Tricks","Without the ball","Defense","Specials","Around the game"]
function switchTab(tab) {
  const wrap = tab.closest('.kit-tabs')
  wrap.querySelectorAll('[role="tab"]').forEach(item=>{
    const on = item===tab
    item.tabIndex = on ? 0 : -1
    item.setAttribute('aria-selected', String(on))
    document.getElementById(item.getAttribute('aria-controls')).hidden = !on
  })
  tab.focus({preventScroll:true})
  const strip = tab.parentElement
  const a = strip.getBoundingClientRect(), b = tab.getBoundingClientRect()
  if(b.left<a.left)strip.scrollLeft += b.left-a.left
  else if(b.right>a.right)strip.scrollLeft += b.right-a.right
}
function paginate(pager,target) {
  const amount = Number(pager.querySelector('select')?.value || 3)
  const total = Math.ceil(guide.length / amount)
  const n = Math.max(1,Math.min(target,total))
  const status = pager.querySelector('[data-kit-page]')
  status.dataset.kitPage = n
  status.textContent = 'Page '+n+' of '+total+' · '+guide.slice((n-1)*amount,n*amount).join(' · ')
  const buttons = [...pager.querySelectorAll('[data-kit-to]')]
  const active = document.activeElement
  buttons.forEach((button,i)=>{
    const direction = i===0 ? -1 : i===buttons.length-1 ? 1 : 0
    const next = direction ? n + direction : i
    button.dataset.kitTo = next
    button.hidden = !direction && i>total
    button.disabled = next<1 || next>total
    if(!direction && next===n)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  })
  if(buttons.includes(active)&&active.disabled)buttons.find(b=>!b.disabled&&!b.hidden)?.focus()
}
function disclose(trigger,open,restore) {
  const box = document.getElementById(trigger.getAttribute('aria-controls'))
  trigger.setAttribute('aria-expanded',String(open))
  box.hidden = !open
  if(open && trigger.hasAttribute('data-kit-pop') && !box.hasAttribute('data-reading'))box.querySelector('select,a,button')?.focus()
  if(!open && restore)trigger.focus()
}
function hideTip(tip) {
  tip.removeAttribute('data-pinned')
  tip.setAttribute('data-dismissed','')
}
document.querySelectorAll('.kit-tip').forEach(tip=>{
  for(const type of ['pointerenter','focusin'])tip.addEventListener(type,()=>tip.removeAttribute('data-dismissed'))
  tip.addEventListener('focusout',()=>hideTip(tip))
})
document.querySelectorAll('.kit-overlay dialog').forEach(box=>{
  box.addEventListener('close',()=>{
    box.removeAttribute('aria-modal')
    box.previousElementSibling.focus({preventScroll:true})
  })
})
document.addEventListener('change',event=>{
  if(event.target.matches('.kit-pager select'))paginate(event.target.closest('.kit-pager'),1)
})
document.addEventListener('keydown',event=>{
  const el=event.target
  if(el.matches('.kit-tabs [role=tab]') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
    event.preventDefault()
    const tabs=[...el.parentElement.querySelectorAll('[role=tab]:not(:disabled)')]
    const delta=event.key==='ArrowLeft'?-1:1
    switchTab(event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(tabs.indexOf(el)+delta+tabs.length)%tabs.length])
  }
  if(event.key==='Escape'){
    const parent = el.closest('.kit-pop,.kit-top')
    const trigger = parent?.querySelector('[aria-expanded="true"]')
    if(trigger)disclose(trigger,false,true)
    document.querySelectorAll('.kit-tip:is(:hover,:focus-within,[data-pinned])').forEach(hideTip)
    const crumb=el.closest('.kit-crumb details[open]')
    if(crumb){crumb.open=false;crumb.querySelector('summary').focus()}
  }
})
document.addEventListener('click',event=>{
  const el=event.target
  if(el.closest('.kit-side summary[aria-disabled],.kit-accordion summary[aria-disabled],.kit-crumb summary[aria-disabled]')){event.preventDefault();return}
  document.querySelectorAll('.kit-pop [data-kit-pop][aria-expanded="true"]').forEach(button=>{
    if(!button.parentElement.contains(el))disclose(button,false,false)
  })
  document.querySelectorAll('.kit-tip[data-pinned]').forEach(tip=>{if(!tip.contains(el))hideTip(tip)})
  const tab=el.closest('.kit-tabs [role=tab]')
  if(tab){switchTab(tab);return}
  const button=el.closest('button')
  if(!button)return
  if(button.matches('[data-kit-to]'))paginate(button.closest('.kit-pager'),Number(button.dataset.kitTo))
  if(button.matches('[data-kit-menu],[data-kit-pop]'))disclose(button,button.getAttribute('aria-expanded')!=='true',false)
  if(button.matches('[data-kit-done]')){
    const wrap=button.closest('.kit-pop')
    const value=wrap.querySelector('select')?.value
    if(value)wrap.querySelector('[role=status]').textContent='Camera · '+value
    disclose(wrap.querySelector('[data-kit-pop]'),false,true)
  }
  if(button.matches('.kit-tip button')){
    const tip=button.closest('.kit-tip')
    if(tip.hasAttribute('data-pinned'))hideTip(tip)
    else {tip.removeAttribute('data-dismissed');tip.setAttribute('data-pinned','')}
  }
  if(button.matches('[data-kit-court]')){
    const selected=button.getAttribute('aria-pressed')!=='true'
    button.setAttribute('aria-pressed',String(selected))
    button.classList.toggle('card--selected',selected)
    button.querySelector('b').textContent=selected?'✓ Selected':'Select court'
  }
  const overlay=button.closest('.kit-overlay')
  if(!overlay)return
  const panel=overlay.querySelector('dialog')
  const field=panel.querySelector('input')
  const note=overlay.querySelector(':scope > [role=status]')
  if(button.matches('[data-kit-open]')){
    if(panel.open)panel.removeAttribute('open')
    note.textContent=''
    panel.showModal()
    panel.setAttribute('aria-modal','true')
    ;(field||panel.querySelector('[data-kit-cancel]')).focus()
  }
  if(button.matches('[data-kit-cancel]'))panel.close()
  if(button.matches('[data-kit-commit]')){
    if(field && !field.value.trim()){
      const message=panel.querySelector('[role=alert]')
      message.textContent='Enter a player name.'
      message.hidden=false
      field.setAttribute('aria-invalid','true')
      field.setAttribute('aria-describedby',message.id)
      field.focus()
      return
    }
    const action=button.textContent
    note.textContent=field?'Preview name · '+field.value:action==='Review invite'?'Invite · Room CD34':action==='Walk off'?'Game ended without a result.':action==='Play on'?'Play resumed.':'Preview complete.'
    panel.close()
  }
})

})();

;(() => {

for(const sheet of document.querySelectorAll('.rl-sheet')){
  const body=sheet.querySelector('tbody')
  const master=sheet.querySelector('thead input')
  // A specimen may itself sit inside a matrix tbody. Count its own data rows only.
  const options=[...body.querySelectorAll('input')]
  const clear=sheet.querySelector('[data-rl-clear]')
  if(master&&clear&&options.length){
    function refresh(){
      const n=options.filter(input=>input.checked).length
      for(const input of options){
        const row=input.closest('tr')
        if(input.checked)row.setAttribute('data-rl-selected','true')
        else row.removeAttribute('data-rl-selected')
      }
      master.indeterminate=n>0&&n<options.length
      master.checked=n===options.length
      sheet.querySelector('output').textContent=n+' selected'
      clear.disabled=!n
    }
    sheet.addEventListener('change',event=>{
      if(event.target===master)for(const input of options)input.checked=master.checked
      refresh()
    })
    clear.addEventListener('click',()=>{
      for(const input of options)input.checked=false
      refresh()
      master.focus()
    })
    refresh()
  }
  sheet.querySelector('[data-rl-sort]')?.addEventListener('click',event=>{
    const th=event.currentTarget.closest('th')
    const asc=th.getAttribute('aria-sort')==='descending'
    th.setAttribute('aria-sort',asc?'ascending':'descending')
    const rows=[...body.rows].sort((a,b)=>(a.dataset.points-b.dataset.points)*(asc?1:-1))
    body.append(...rows)
  })
  for(const toggle of sheet.querySelectorAll('button[aria-controls]')){
    toggle.addEventListener('click',()=>{
      const detail=document.getElementById(toggle.getAttribute('aria-controls'))
      detail.hidden=!detail.hidden
      toggle.setAttribute('aria-expanded',String(!detail.hidden))
    })
  }
}
for(const chip of document.querySelectorAll('.rl-chip[aria-pressed]')){
  chip.addEventListener('click',()=>chip.setAttribute('aria-pressed',String(chip.getAttribute('aria-pressed')!=='true')))
}
for(const group of document.querySelectorAll('.rl-removable')){
  const chip=group.querySelector('.rl-chip')
  const remove=chip.querySelector('.remove')
  const add=group.querySelector('[data-rl-add]')
  remove.addEventListener('click',()=>{chip.hidden=true;add.hidden=false;add.focus()})
  add.addEventListener('click',()=>{chip.hidden=false;add.hidden=true;remove.focus()})
}
for(const field of document.querySelectorAll('.rl-message')){
  const input=field.querySelector('input')
  const help=field.querySelector('[aria-live]')
  let checked=Boolean(input.value||input.hasAttribute('aria-invalid'))
  function check(){
    checked=true
    const valid=Boolean(input.value.trim())&&input.value.length<=input.maxLength
    input.setAttribute('aria-invalid',String(!valid))
    help.className=valid?'inline-status inline-status--success':'field__error'
    help.textContent=valid?'✓ Nickname fits.':'Enter a nickname of 1 to 14 characters.'
  }
  input.addEventListener('blur',check)
  input.addEventListener('input',()=>{if(checked)check()})
}
for(const wrapper of document.querySelectorAll('.rl-notice')){
  const button=wrapper.querySelector('[data-rl-dismiss]')
  if(!button)continue
  const notice=wrapper.firstElementChild
  const again=wrapper.querySelector('[data-rl-restore]')
  const timed=notice.classList.contains('toast')&&!notice.querySelector('a,[role=alert]')
  let timer,started,remaining=0
  function pause(){
    if(!timer)return
    clearTimeout(timer)
    timer=undefined
    remaining=Math.max(1,remaining-performance.now()+started)
  }
  function hide(manual){
    pause()
    remaining=0
    notice.hidden=true
    again.hidden=false
    if(manual)again.focus()
  }
  function resume(){
    if(!remaining||timer||document.hidden||notice.matches(':hover,:focus-within'))return
    started=performance.now()
    timer=setTimeout(()=>hide(false),remaining)
  }
  button.addEventListener('click',()=>hide(true))
  again.addEventListener('click',()=>{
    again.hidden=true
    notice.hidden=false
    notice.removeAttribute('data-state')
    if(timed)remaining=8000
    button.focus()
    resume()
  })
  if(timed){
    notice.addEventListener('pointerenter',pause)
    notice.addEventListener('pointerleave',resume)
    notice.addEventListener('focusin',pause)
    notice.addEventListener('focusout',()=>queueMicrotask(resume))
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
  }
}

})();

;(() => {

for(const input of document.querySelectorAll('.rim-channel input')){
 input.oninput=()=>{input.nextElementSibling.value=input.value+'%'}
}

})();

;(() => {

for (const group of document.querySelectorAll('.rl-draft')) {
  const limit=Number(group.dataset.limit)
  const options=[...group.querySelectorAll('input:not(:disabled)')]
  group.addEventListener('change',()=>{
    const count=options.filter(input=>input.checked).length
    group.querySelector('output').textContent=count+' of '+limit+' picked'
    if(limit>1)for(const input of options)input.disabled=!input.checked&&count>=limit
  })
}

})();

;(() => {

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

})();

;(() => {

document.addEventListener('click', event => {
  const button = event.target.closest('[data-drill-action]')
  if(!button)return
  const demo = button.closest('[data-drill]')
  const message = demo.querySelector('[role=status]')
  if(demo.dataset.drill==='coach'){
    const showing=message.textContent===message.dataset.more
    message.textContent=showing?message.dataset.short:message.dataset.more
    button.textContent=showing?'Hint':'Back'
    return
  }
  const meter=demo.querySelector('meter')
  const next=meter.value===35?90:meter.value===90?100:35
  meter.value=next
  message.textContent=next===35?'Early':next===90?'On the dot':'Late'
})

})();

;(() => {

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

})();
