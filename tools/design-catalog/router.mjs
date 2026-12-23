// The existing Title placement stays at the origin on the RIMLIGHT page.
import { readFileSync, writeFileSync } from 'node:fs'

export function router(ids) {
  let slugs = Object.keys(ids)
  const group = (k) =>
    k.startsWith('hover-')
      ? 'Pointer'
      : k.startsWith('conditional-')
        ? 'Conditional'
        : k === 'title' || k === 'breaker' || k.startsWith('start-')
          ? 'Startup'
          : k.startsWith('local-')
            ? 'Activities'
            : k.startsWith('online-')
              ? 'Online'
              : k.startsWith('live-')
                ? 'Match'
                : k.startsWith('library-')
                  ? 'Library'
                  : k.startsWith('compact-')
                    ? 'Compact'
                    : k.startsWith('variant-')
                      ? 'States'
                      : k.startsWith('extra-')
                        ? 'Variants'
                        : k.startsWith('effects-')
                          ? 'Effects'
                          : /^(menu|wipe|turn)/.test(k)
                            ? 'Menu'
                            : 'Settings'
  const groups = Object.keys(Object.groupBy(slugs, group))
  const folders = groups.map((name) => ({
    id: name.toLowerCase(),
    name,
    screens: slugs.filter((s) => group(s) === name).map((s) => ids[s]),
  }))
  let design = `import React, {useEffect,useState,useCallback} from 'react'
${slugs.map((s, i) => 'import View' + i + " from '@os/" + ids[s] + "'").join('\n')}
export const viewport = 'web'
export const args = { animate: false }
export const argTypes = { animate: { control: 'boolean' } }
export const folders = ${JSON.stringify(folders, null, 2)}
const pages: Record<string, React.ComponentType<{navigate?:(k:string)=>void;animate?:boolean}>> = {
${slugs.map((s, i) => "  '" + s + "': View" + i + ',').join('\n')}
}
const order=Object.keys(pages)
const ids:Record<string,string>=${JSON.stringify(Object.fromEntries(slugs.map((s) => [ids[s], s])), null, 2)}
const go:Record<string,string>={
 pickup:'local-draft', afterhours:'local-city', online:'online-directory', gym:'local-gym',
 locker:'local-people',settings:'settings-sound', Sound:'settings-sound',Picture:'settings-picture',
 Game:'settings-game',Controls:'settings-controls',Credits:'credits', name:'settings-name',
 reset:'settings-reset',kind:'settings-pad',check:'settings-disconnected', no:'settings-game',
 'b:shoot:2':'binding-capture',done:'settings-pad',play:'live-loading',
 quit:'live-quit',rematch:'live-rematch',chat:'online-chat',rules:'local-rules'
}
export default function Prototype({start,animate=false}:{start?:string;animate?:boolean}) {
 const initial=()=>ids[start||''] || (pages[location.hash.slice(1)]?location.hash.slice(1):'title')
 const [key,setKey]=useState(initial)
 useEffect(()=>{setKey(initial())},[start])
 useEffect(()=>{
   const change=()=>{const k=location.hash.slice(1);if(pages[k])setKey(k)}
   window.addEventListener('hashchange',change)
   return ()=>window.removeEventListener('hashchange',change)
 },[])
 const navigate=useCallback((button:string)=>{
   setKey(old=>{
     const delta=button==='PageUp'||button==='ArrowLeft'?-1:1
     const next=order[(order.indexOf(old)+order.length+delta)%order.length]
     if(button==='Escape')return old==='menu'?'title':'menu'
     if(old==='title'&&button==='Enter')return 'menu'
     const to=go[button]
     return to && pages[to] && to!==old ? to : next
   })
 },[])
 useEffect(()=>{
   const handle=(e:KeyboardEvent)=>{if(['ArrowLeft','ArrowRight','PageDown','PageUp','Enter','Escape'].includes(e.key))navigate(e.key)}
   window.addEventListener('keydown',handle)
   return ()=>window.removeEventListener('keydown',handle)
 },[navigate])
 const Active=pages[key]||View0
 return <Active navigate={navigate} animate={animate}/>
}
`
  let canvas =
    "import RIMLIGHT from '@os/" +
    'x9iKQ3HmxfctP8ZjKD9rFf' +
    "'\n\nexport const placements = [\n  place(RIMLIGHT, { id: 'design-x9iKQ3Hm', x: 0, y: 0, home: true }),\n"
  let row = 0
  for (let g of groups) {
    let list = slugs.filter((s) => group(s) === g)
    for (let [i, s] of list.entries()) {
      if (s === 'title') continue
      const x = (i % 10) * 1480 + (row === 0 && i < 10 ? 400 : 0),
        y = (row + Math.floor(i / 10)) * 1120
      canvas +=
        "  place(RIMLIGHT, { id: '" +
        s +
        "', x: " +
        x +
        ', y: ' +
        y +
        ", start: { screen: '" +
        ids[s] +
        "' } }),\n"
    }
    row += Math.ceil(list.length / 10)
  }
  return { design, canvas: canvas + ']\n' }
}

const ids = JSON.parse(readFileSync('docs/design-catalog/screens.json', 'utf8'))
const { design, canvas } = router(ids)
writeFileSync('.cache/design/port/index.tsx', design)
writeFileSync('.cache/design/port/placements.tsx', canvas)
