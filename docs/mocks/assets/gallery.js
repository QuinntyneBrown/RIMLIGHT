// All 720 links are in the HTML. Only mount the nearby previews.
;(() => {
  const cards=[...document.querySelectorAll('.preview-card')]
  const search=document.querySelector('.showcase-search input')
  const filters=document.querySelectorAll('[data-filter]')
  const empty=document.getElementById('no-matches')
  const root=document.documentElement
  const normalize=value=>value.toLowerCase().replaceAll('-',' ')
  let group='all'
  function filter(){
    const q=normalize(search.value.trim())
    let count=0
    for(const button of filters)button.setAttribute('aria-pressed',button.dataset.filter===group)
    for(const card of cards){
      const groupMatch=group==='all'||card.dataset.kind===group||group==='proposal'&&card.hasAttribute('data-proposal')
      const name=normalize([card.id,card.querySelector('.preview-link').textContent,card.dataset.req].join(' '))
      const nameMatch=name.includes(q)
      let stateMatch=false
      for(const link of card.querySelectorAll('details a')){
        link.hidden=!(nameMatch||link.textContent.includes(q))
        if(!link.hidden)stateMatch=true
      }
      card.hidden=!(groupMatch&&stateMatch)
      card.querySelector('details').open=!card.hidden&&!nameMatch
      if(!card.hidden)count++
    }
    empty.hidden=count>0
    document.getElementById('count').textContent=count+(count===1?' screen':' screens')
  }
  for(const button of filters)button.onclick=()=>{group=button.dataset.filter;filter()}
  search.oninput=filter
  empty.querySelector('button').onclick=()=>{search.value='';group='all';filter();search.focus()}
  function load(box){
    const frame=document.createElement('iframe')
    frame.tabIndex=-1
    frame.title='Preview'
    const url=new URL(box.parentElement.href)
    url.searchParams.set('chrome','0')
    url.searchParams.set('theme',root.dataset.theme)
    frame.src=url.href
    box.replaceChildren(frame)
    frame.style.transform='scale('+box.clientWidth/frame.offsetWidth+')'
  }
  const visible=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting)load(target)
      else target.replaceChildren()
    }
  },{rootMargin:'25% 0px'})
  const resized=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries){
      const frame=target.firstElementChild
      if(frame)frame.style.transform='scale('+contentRect.width/frame.offsetWidth+')'
    }
  })
  for(const box of document.querySelectorAll('.preview-box')){
    visible.observe(box)
    resized.observe(box)
  }
  new MutationObserver(()=>{
    for(const frame of document.querySelectorAll('.preview-box iframe'))load(frame.parentElement)
  }).observe(root,{attributes:true,attributeFilter:['data-theme']})
})()
