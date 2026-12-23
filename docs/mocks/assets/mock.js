/* mock.js — tiny runtime for HTML mocks. No framework, no build step.
   - theme: ?theme=light|dark, localStorage, the mock bar toggle, or the `t` key
   - chrome: ?chrome=0 hides the mock bar and notes (used for screenshots)
   - data-state links: elements with [data-set-state] swap data-state on a target
   Everything degrades gracefully when JavaScript is off. */
(function () {
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);

  function readStored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } }

  function currentTheme() {
    if (root.dataset.theme === 'dark' || root.dataset.theme === 'light') return root.dataset.theme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    if (persist) store('mock-theme', theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
      button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      button.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
      button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    });
  }

  var requested = params.get('theme');
  if (requested === 'light' || requested === 'dark') applyTheme(requested, false);
  else if (readStored('mock-theme')) applyTheme(readStored('mock-theme'), false);
  else applyTheme(currentTheme(), false);

  if (params.get('chrome') === '0') root.dataset.chrome = 'off';

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-theme-toggle]');
    if (toggle) { applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); return; }
    var chrome = event.target.closest('[data-chrome-toggle]');
    if (chrome) { root.dataset.chrome = root.dataset.chrome === 'off' ? 'on' : 'off'; return; }
    var setter = event.target.closest('[data-set-state]');
    if (setter) {
      var target = document.querySelector(setter.getAttribute('data-target') || 'body');
      if (target) target.dataset.state = setter.getAttribute('data-set-state');
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.target.matches('input, textarea, select, [contenteditable]')) return;
    if (event.key === 't' && !event.metaKey && !event.ctrlKey && !event.altKey) applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
    if (event.key === 'Escape') {
      var open = document.querySelector('[data-dismiss-on-escape]');
      if (open) open.hidden = true;
    }
  });

  // Carry the current theme across sibling-state links so a review stays consistent.
  document.querySelectorAll('.mock-bar a[href]').forEach(function (link) {
    link.addEventListener('click', function () {
      try {
        var url = new URL(link.href);
        url.searchParams.set('theme', currentTheme());
        if (root.dataset.chrome === 'off') url.searchParams.set('chrome', '0');
        link.href = url.toString();
      } catch (e) { /* relative file URLs in some viewers */ }
    });
  });
})();

;(() => {
  const root = document.documentElement
  const dialog = document.querySelector('[role="dialog"][aria-modal="true"]')
  const close = dialog?.querySelector('[data-close]')
  const current = document.querySelector('.mock-bar__states [aria-current]')
  if(current)current.parentElement.parentElement.scrollLeft=current.offsetLeft-current.parentElement.parentElement.offsetLeft-12
  const notices=document.querySelector('.toast-region')
  if(notices) {
    // Keep the keyboard target visible when a stack overlaps page controls.
    const keepFocusVisible=()=>{
      const target=document.activeElement
      if(!target||notices.contains(target))return
      delete notices.dataset.move
      notices.style.removeProperty('--notice-room')
      if(!target.matches(':focus-visible')||target.closest('.mock-bar'))return
      const box=target.getBoundingClientRect(), stack=notices.getBoundingClientRect()
      if(box.right>stack.left&&box.left<stack.right&&box.bottom>stack.top&&box.top<stack.bottom){
        const bar=document.querySelector('.mock-bar')?.getBoundingClientRect()
        const bottom=bar?.height?bar.top:innerHeight
        const above=box.top>bottom-box.bottom
        notices.dataset.move=above?'top':'bottom'
        const bounds=notices.getBoundingClientRect()
        const room=above?box.top-bounds.top:bounds.bottom-box.bottom
        notices.style.setProperty('--notice-room',Math.max(room,0)+'px')
      }
    }
    document.addEventListener('focusin',keepFocusVisible)
    window.addEventListener('scroll',keepFocusVisible)
    window.addEventListener('resize',keepFocusVisible)
  }
  const focusable = 'a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled),summary,[tabindex="0"]'
  const focusOrder = box => [...box.querySelectorAll(focusable)].filter(node=>node.getClientRects().length&&!node.closest('[inert],[hidden]'))
  if(dialog && self===top){
    const start=dialog.querySelector('[aria-invalid="true"],[autofocus]')||close
    start?.focus({preventScroll:true})
  }
  const restore = new URLSearchParams(location.search).get('return')
  if(restore && !dialog) {
    const button=focusOrder(document).find(node=>node.getAttribute('href')?.split('?')[0]===restore)
    button?.focus()
  }
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented)return
    if(event.key==='F6'&&current&&self===top){
      event.preventDefault()
      if(event.target.closest('.mock-bar'))(dialog?.querySelector('[autofocus]')||close||document.getElementById('main'))?.focus()
      else {root.dataset.chrome='on';current.focus()}
      return
    }
    if(event.key==='Escape' && document.querySelector('.mock-bar details[open]')){
      document.querySelector('.mock-bar details[open]').open=false
      return
    }
    if(event.key==='Escape'&&close){ event.preventDefault(); close.click(); return }
    if(event.key==='Tab'&&dialog&&!event.target.closest('.mock-bar')) {
      const order=focusOrder(dialog)
      if(event.shiftKey&&(event.target===order[0]||!dialog.contains(event.target))){event.preventDefault();order.at(-1)?.focus()}
      else if(!event.shiftKey&&(event.target===order.at(-1)||!dialog.contains(event.target))){event.preventDefault();order[0]?.focus()}
    }
    if(event.target.matches('input,textarea,select,[contenteditable]')||event.ctrlKey||event.metaKey||event.altKey)return
    if(event.key.toLowerCase()==='m')root.dataset.chrome=root.dataset.chrome==='off'?'on':'off'
    if(event.key.toLowerCase()==='g'&&self===top)document.querySelector('.mock-bar__home')?.click()
    if(event.key==='Escape'&&!dialog){
      const back=document.querySelector('.back-link,[data-back]')
      if(back){event.preventDefault();back.click()}
    }
    if(event.key==='Enter'&&event.target===document.body)document.querySelector('[data-start]')?.click()
    if(['ArrowUp','ArrowDown'].includes(event.key)&&document.querySelector('.mode-list')){
      const list=focusOrder(document.querySelector('.mode-list'))
      const i=Math.max(0,list.indexOf(document.activeElement))
      event.preventDefault()
      list[(i+list.length+(event.key==='ArrowDown'?1:-1))%list.length]?.focus()
    }
  })
  document.addEventListener('click',event=>{
    const button=event.target.closest('.toast .close')
    if(button){
      const stack=button.closest('.toast-region')
      button.closest('.toast').remove()
      ;(stack.querySelector('.close')||document.getElementById('main'))?.focus()
      return
    }
    const a=event.target.closest('a[href]')
    if(!a||!a.getAttribute('href').includes('.html')||a.host!==location.host||a.protocol!==location.protocol)return
    const url=new URL(a.href)
    url.searchParams.set('theme',root.dataset.theme)
    if(root.dataset.chrome==='off')url.searchParams.set('chrome','0')
    if(a.matches('.mock-bar__home'))url.hash=location.pathname.split('/').at(-2)
    if(a===close)url.searchParams.set('return','../../'+location.pathname.split('/').slice(-3).join('/'))
    a.href=url.href
  })
  document.addEventListener('submit',event=>{
    const form=event.target
    if(!form.hasAttribute('data-next'))return
    event.preventDefault()
    const destination=new URL(form.dataset.next,location.href)
    destination.searchParams.set('theme',root.dataset.theme)
    if(root.dataset.chrome==='off')destination.searchParams.set('chrome','0')
    location.assign(destination)
  })
  document.addEventListener('input',event=>{
    const field=event.target
    if(!field.matches('[data-meter]'))return
    const target=document.getElementById(field.dataset.meter)
    if(target)target.textContent=field.value+(field.dataset.unit||'')
  })
})()

/* Generated screen modules */

;(() => {

const players={"cannonball":{"name":"Otis Fontaine","nick":"CANNONBALL","from":"Eastmoor","stats":[55,26,42,55,80,48,54,82,92,97],"label":"LIFEGUARDS · BIG · 2.06 m · Righty","knack":"Belly Flop","effect":"+14 POWER in every collision. Can't be knocked flat by a dunk.","trick":"Shoulder Roll","dunk":"Meteor"},"lanes":{"name":"Imani Rowe","nick":"LANES","from":"Eastmoor, lane four","stats":[71,66,81,75,60,93,86,40,50,45],"label":"LIFEGUARDS · GUARD · 1.78 m · Righty","knack":"Fast Lanes","effect":"Turbo drains 35% slower.","trick":"Rainbow","dunk":"Comet"},"whistle":{"name":"Desmond Whitlock","nick":"WHISTLE","from":"The tall chair, Eastmoor","stats":[95,83,71,83,32,60,76,50,65,62],"label":"LIFEGUARDS · WING · 1.88 m · Righty","knack":"Old School","effect":"+25 SHOOT when both feet are set before the shot.","trick":"Pendulum","dunk":"One-Hand Slam"},"turnstile":{"name":"Junie Castellan","nick":"TURNSTILE","from":"Gantry Street","stats":[72,73,95,80,44,92,79,26,41,42],"label":"THIRD RAIL · GUARD · 1.68 m · Righty","knack":"Fare Evader","effect":"First trick after a catch can't be stolen and breaks ankles 35% more often.","trick":"Roulette","dunk":"One-Hand Slam"},"laststop":{"name":"Solomon Adeyi","nick":"LAST STOP","from":"The 3 AM shift","stats":[50,40,32,46,80,48,62,97,88,74],"label":"THIRD RAIL · BIG · 2.11 m · Righty","knack":"End of the Line","effect":"75% of blocked shots drop straight to a teammate.","trick":"The Leash","dunk":"Side Door"},"express":{"name":"Rico Valdane","nick":"EXPRESS","from":"Eastbound repair yard","stats":[60,46,71,55,92,94,64,51,55,63],"label":"THIRD RAIL · WING · 1.93 m · Righty","knack":"No Stops","effect":"Runs 8% faster with the ball when the lane to the rim is empty.","trick":"Rainbow","dunk":"Underpass"},"antenna":{"name":"Teo Wysock","nick":"ANTENNA","from":"Halloran Towers, laundry","stats":[79,85,52,66,64,51,57,84,78,52],"label":"ROOF RATS · BIG · 2.15 m · Righty","knack":"High Signal","effect":"A hand in the face costs deep shots 20% less.","trick":"Halo","dunk":"Double Pump"},"ledge":{"name":"Mika Sarangi","nick":"LEDGE","from":"Four roofs over","stats":[61,55,82,61,90,88,74,46,52,52],"label":"ROOF RATS · GUARD · 1.73 m · Righty","knack":"Leap of Faith","effect":"On the run, dunks take off 0.7 m earlier and go 1 tier higher.","trick":"Roulette","dunk":"Cyclone"},"satellite":{"name":"Percy Oduya","nick":"SATELLITE","from":"Thirteenth floor, window seat","stats":[74,80,80,97,36,74,73,38,48,46],"label":"ROOF RATS · GUARD · 1.80 m · Lefty","knack":"Clear Signal","effect":"Assists earn 2x Voltage and passes travel 15% faster.","trick":"Halo","dunk":"One-Hand Slam"},"riptide":{"name":"Koa Merrin","nick":"RIPTIDE","from":"A van, wherever it's parked","stats":[81,91,71,69,67,76,66,53,59,57],"label":"HIGH TIDE · WING · 1.95 m · Righty","knack":"Undertow","effect":"+20 DEEP for 8 seconds after the crew gets a stop.","trick":"Pendulum","dunk":"Comet"},"funnelcake":{"name":"Barnaby Strudwick","nick":"FUNNEL CAKE","from":"Booth 12, Saltwater Pier","stats":[58,32,38,56,82,46,58,82,91,98],"label":"HIGH TIDE · BIG · 2.02 m · Righty","knack":"Step Right Up","effect":"Shoves work 30% more often and their victims stay down 35% longer.","trick":"Shoulder Roll","dunk":"Windmill"},"tilt":{"name":"Lola Pinzon","nick":"TILT","from":"Pier arcade, back row","stats":[81,78,92,78,48,88,79,32,46,50],"label":"HIGH TIDE · GUARD · 1.70 m · Righty","knack":"Extra Ball","effect":"Each new trick in a chain adds x0.4 instead of x0.25.","trick":"Roulette","dunk":"Two-Hand Hammer"},"pipa":{"name":"Caio Bentevi","nick":"PIPA","from":"Blue door, step 316","stats":[76,74,94,86,48,94,76,28,42,40],"label":"KITE CLUB · GUARD · 1.66 m · Lefty","knack":"Tailwind","effect":"Every trick gives back 8% turbo instead of costing it, and never slows the run.","trick":"The Leash","dunk":"One-Hand Slam"},"ladeira":{"name":"Jussara Montes","nick":"LADEIRA","from":"The bottom of the steps","stats":[63,56,66,64,65,83,96,60,61,71],"label":"KITE CLUB · WING · 1.84 m · Righty","knack":"Uphill Battle","effect":"A handler guarded within 1.7 m loses 14% of a turbo tank every second.","trick":"The Leash","dunk":"Stairwell"},"trovao":{"name":"Anselmo Rochedo","nick":"TROVAO","from":"The rehearsal shed","stats":[54,34,50,52,95,63,57,76,80,84],"label":"KITE CLUB · BIG · 2.04 m · Righty","knack":"Thunderclap","effect":"Dunks stumble every defender within 2.6 m of the rim.","trick":"Shoulder Roll","dunk":"Scorpion"},"matinee":{"name":"Vera Quillon","nick":"MATINEE","from":"Ticket booth, Mirage Drive-In","stats":[90,84,76,72,46,77,63,34,44,45],"label":"DUST DEVILS · GUARD · 1.82 m · Righty","knack":"Double Feature","effect":"Every make puts +18 SHOOT and DEEP on the next shot.","trick":"Rainbow","dunk":"Two-Hand Hammer"},"midnight":{"name":"Nova Quillon","nick":"MIDNIGHT","from":"Last row, headlights off","stats":[77,73,82,74,66,82,83,40,48,51],"label":"DUST DEVILS · GUARD · 1.82 m · Lefty","knack":"The Late Show","effect":"+12 to every rating once either crew is within 4 points of the win.","trick":"Pendulum","dunk":"Eclipse"},"tumbleweed":{"name":"Hank Dubray","nick":"TUMBLEWEED","from":"The cab of a truck named Mabel","stats":[86,47,41,69,63,50,62,79,90,86],"label":"DUST DEVILS · BIG · 2.00 m · Lefty","knack":"Road Worn","effect":"Shakes off stumbles and falls 40% sooner. Hook shots are 10% more accurate.","trick":"The Leash","dunk":"Two-Hand Hammer"},"forklift":{"name":"Magnus Haldorsen","nick":"FORKLIFT","from":"Bay 6, Port Varrow","stats":[46,20,28,48,79,35,50,82,91,99],"label":"COLD STORAGE · BIG · 2.08 m · Righty","knack":"Heavy Load","effect":"Can't be boxed out or pushed off a spot. Whoever tries is the one who moves.","trick":"Shoulder Roll","dunk":"Circuit Breaker"},"blackice":{"name":"Noor Vasik","nick":"BLACK ICE","from":"Not on the manifest","stats":[62,58,78,66,56,84,97,50,46,50],"label":"COLD STORAGE · WING · 1.80 m · Lefty","knack":"Black Ice","effect":"Steals from the side or from behind land 40% more often.","trick":"Pendulum","dunk":"One-Hand Slam"},"zero":{"name":"Elias Kettunen","nick":"ZERO","from":"Weather post, north breakwater","stats":[95,86,68,60,48,67,62,42,50,52],"label":"COLD STORAGE · WING · 1.90 m · Righty","knack":"Cold Blooded","effect":"The perfect release window is 60% wider.","trick":"Pendulum","dunk":"One-Hand Slam"},"extraspicy":{"name":"Posy Tran","nick":"EXTRA SPICY","from":"Stall 9, Lantern Row","stats":[79,94,83,71,42,84,66,28,38,40],"label":"MIDNIGHT SNACK · GUARD · 1.74 m · Righty","knack":"Extra Spicy","effect":"+12 DEEP for every deep make in a row, up to +36. Any miss cools it down.","trick":"Rainbow","dunk":"Two-Hand Hammer"},"bigbatch":{"name":"Gus Palu","nick":"BIG BATCH","from":"The kitchen behind Stall 9","stats":[62,38,41,73,75,49,61,80,95,90],"label":"MIDNIGHT SNACK · BIG · 2.03 m · Righty","knack":"Family Size","effect":"Shots within 2 seconds of an offensive rebound are 20% more accurate.","trick":"Halo","dunk":"Double Pump"},"steam":{"name":"Jae Seol","nick":"STEAM","from":"Somewhere by the kettles","stats":[79,71,90,77,67,81,75,45,49,50],"label":"MIDNIGHT SNACK · WING · 1.86 m · Lefty","knack":"Smoke Screen","effect":"The trick right after a hesitation breaks ankles 50% more often.","trick":"Roulette","dunk":"Reverse"},"thorn":{"name":"Bram Nettles","nick":"THORN","from":"The potting shed","stats":[56,48,66,54,66,75,90,55,56,80],"label":"NIGHTSHADE · WING · 1.90 m · Righty","knack":"Barbed","effect":"Handlers who bump into these elbows fumble the ball 12% of the time.","trick":"Shoulder Roll","dunk":"Stairwell"},"orchid":{"name":"Odalys Verbena","nick":"ORCHID","from":"East Gallery, second balcony","stats":[89,80,80,87,58,72,66,42,52,46],"label":"NIGHTSHADE · WING · 1.86 m · Righty","knack":"Full Bloom","effect":"The whole crew earns 15% more Voltage.","trick":"Halo","dunk":"Tomahawk"},"redwood":{"name":"Cedric Alderman","nick":"REDWOOD","from":"Planted here","stats":[54,34,26,50,80,37,49,96,94,88],"label":"NIGHTSHADE · BIG · 2.18 m · Righty","knack":"Canopy","effect":"Contests shots from 35% farther away.","trick":"The Leash","dunk":"Rock-a-Bye"},"breaker":{"name":"Cassius Vaul","nick":"BREAKER","from":"Top floor","stats":[57,48,70,56,97,74,52,46,46,62],"label":"KILOWATT · WING · 1.98 m · Righty","knack":"Short Circuit","effect":"Rival specials end 25% sooner. Own steals and blocks earn 50% more Voltage.","trick":"Rainbow","dunk":"Circuit Breaker"},"filament":{"name":"Lumi Edevane","nick":"FILAMENT","from":"The mast","stats":[86,98,78,72,40,68,54,30,36,32],"label":"KILOWATT · GUARD · 1.85 m · Righty","knack":"Incandescent","effect":"The crew's specials last 25% longer.","trick":"Halo","dunk":"Two-Hand Hammer"},"ohm":{"name":"Bastian Oduro","nick":"OHM","from":"Where you left him","stats":[46,34,38,56,84,38,50,90,86,84],"label":"KILOWATT · BIG · 2.12 m · Righty","knack":"Grounded","effect":"Can stumble but never falls. Shoves do nothing.","trick":"The Leash","dunk":"Off the Glass"},"ceiling":{"name":"Bix Okonjo","nick":"NO CEILING","from":"The room above the laundry","stats":[58,53,78,62,82,88,62,42,54,61],"label":"THIRD RAIL · WING · 1.89 m · Righty","knack":"Heavy Load","effect":"Can't be boxed out or pushed off a spot. Whoever tries is the one who moves.","trick":"Pendulum","dunk":"Reverse"}}
document.addEventListener('change',event=>{
  const input=event.target
  if(!input.matches('.local-tile input[name=athlete]')) return
  const wall=input.closest('.local-wall')
  wall.querySelectorAll('[data-state]').forEach(tile=>tile.removeAttribute('data-state'))
  const squad=input.closest('#roster')
  if(squad) {
    const n=wall.querySelectorAll('input:checked').length
    squad.querySelector('legend').textContent=n+' of 3 starters'
    for (const option of wall.querySelectorAll('input')) {
      option.disabled=!option.checked&&(n>=3||!!option.closest('section').querySelector('input:checked'))
      const label=option.closest('label').lastElementChild
      label.textContent=players[option.value].nick+(option.checked?' · Picked':option.disabled?' · Taken':'')
    }
  }
  const card=wall.closest('.local-split')?.querySelector('.local-card')
  const a=players[input.value]
  if(!input.checked||!card||!a)return
  card.querySelector('.local-card__photo').firstElementChild.replaceWith(input.closest('label').querySelector('.local-avatar').cloneNode(true))
  card.querySelector('h2').textContent=a.nick
  card.querySelector('.eyebrow').textContent=a.label
  card.querySelector('strong').textContent=a.name
  card.querySelector('.muted').textContent='· '+a.from
  card.querySelectorAll('meter').forEach((m,i)=>{m.value=a.stats[i];m.nextSibling.textContent=a.stats[i]})
  card.querySelector('.local-perk strong').textContent=a.knack
  card.querySelector('.local-perk p').textContent=a.effect
  card.querySelector('.local-card__text>p').textContent='Trick · '+a.trick+' / Dunk · '+a.dunk
  const link=card.querySelector('a')
  const target=input.value==='turnstile'?'default':input.value==='ceiling'?'custom':input.value
  link.href=new URL(target+'.html',link.href)
})
document.addEventListener('input',event=>{
  const input=event.target
  if (input.matches('.local-slider input')) {
    input.nextElementSibling.textContent=input.value
    if(input.hasAttribute('data-rating')) {
      const sum=Array.from(input.closest('fieldset').querySelectorAll('[data-rating]')).reduce((n,e)=>n+Number(e.value),0)
      const target=input.closest('fieldset').querySelector('[data-budget]')
      target.textContent=sum+' / 640 · '+(sum>640?(sum-640)+' over the limit':(640-sum)+' left')
      const save=document.querySelector('.game-content .actions .btn--primary')
      if(save&&document.body.dataset.variant==='skills'){
        if(sum>640){save.dataset.save=save.href||save.dataset.save;save.removeAttribute('href');save.setAttribute('aria-disabled','true')}
        else if(save.dataset.save){save.href=save.dataset.save;save.removeAttribute('aria-disabled')}
      }
    }
  }
  if (input.hasAttribute('data-practice-court')) {
    const images=input.closest('.panel').querySelectorAll('.local-practice img')
    images.forEach((image,i)=>image.hidden=i!==input.selectedIndex)
  }
})

})();

;(() => {

document.querySelectorAll('[data-room-input]').forEach(function (input) {
  const container = input.closest('form, [data-room-entry]')
  if (!container || input.disabled || input.readOnly) return
  const count = container.querySelector('[data-room-count]')
  function refresh() {
    if (input.dataset.roomInput === 'code') {
      const code = input.value.toUpperCase().replace(/[\s-]/g, '').slice(0,4)
      if (input.value !== code) input.value = code
    }
    if (count) count.textContent = String(Math.max(0,input.maxLength - input.value.length))
    if (input.required) input.setCustomValidity(input.value && !input.value.trim() ? 'Enter text before continuing.' : '')
    else input.setCustomValidity('')
  }
  input.addEventListener('input', refresh)
  if (input.value) input.setSelectionRange(input.value.length,input.value.length)
  refresh()
  container.addEventListener('click', function (event) {
    const button = event.target.closest('[data-room-key]')
    if (!button || button.disabled) return
    const key = button.dataset.roomKey
    const value = input.value
    const start = input.selectionStart ?? value.length
    const end = input.selectionEnd ?? start
    const insert = key === 'Space' ? ' ' : key === 'Delete' ? '' : key
    if (insert && input.maxLength >= 0 && value.length - (end-start) + insert.length > input.maxLength) return
    input.setRangeText(insert, key === 'Delete' && end === start ? Math.max(start-1,0) : start, end, 'end')
    input.dispatchEvent(new Event('input', {bubbles:true}))
    if (event.detail) input.focus({preventScroll:true})
  })
})
document.querySelectorAll('form [data-room-destination]').forEach(function (option) {
  option.addEventListener('change', function () {
    if (option.checked) option.form.action = option.dataset.roomDestination
  })
})
document.querySelectorAll('form [data-room-profile]').forEach(function (radio) {
  radio.addEventListener('change', function () {
    const profile = radio.form.querySelector('[data-room-athlete]')
    if (!profile || !radio.checked) return
    profile.querySelector('img').src = radio.closest('label').querySelector('img').src
    profile.querySelector('strong').textContent = radio.closest('label').querySelector('strong').textContent
    profile.querySelector('p').textContent = radio.dataset.roomProfile
    profile.querySelector('small').textContent = radio.dataset.roomStats
  })
})

})();

;(() => {

document.querySelectorAll('.play-adjust input[type=range]').forEach(input => {
  input.addEventListener('input', () => { input.nextElementSibling.value = input.value })
})
// Keep Tab free for keyboard navigation. Only the focused court accepts
// the single-letter action shown beside the current prompt.
const commands = document.querySelector('.play-commands')
if (commands && !commands.closest('[inert]')) {
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest('input,select,textarea,[contenteditable],.mock-bar')) return
    if (event.key === 'Escape') {
      commands.querySelector('.actions a:last-child')?.click()
      return
    }
    if (event.target !== document.body && event.target !== document.querySelector('#main')) return
    const action = commands.querySelector('.btn--primary')
    const shown = action?.querySelector('kbd:last-of-type')?.textContent
    if (shown && (event.key.toUpperCase() === shown || event.key === ' ' && shown === 'Space')) {
      event.preventDefault()
      action.click()
    }
  })
}

})();
