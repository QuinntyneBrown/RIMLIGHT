// Suggestions are conservative. Method keys and data field names stay untouched.
import * as t from '@babel/types'

const lower=word=>word[0].toLowerCase()+word.slice(1)
const clean=word=>{
  if (typeof word!=='string'||word.length<2 || word.startsWith('_') || !t.isValidIdentifier(word))return
  return lower(word)
}
function itemName(list) {
  if (!list?.endsWith('s') || list.length<4 || /(?:ss|series|status)$/i.test(list)) return
  if (/[^aeiou]ies$/i.test(list)) return clean(list.slice(0,-3)+'y')
  if (/(?:atlases|shes|ches|sses|boxes)$/i.test(list)) return clean(list.slice(0,-2))
  return clean(list.slice(0,-1))
}
const property=node=>node?.computed ? undefined : node?.property?.name
const roles=[
 ['athletes phaseT score tick slots rng', 'state'],
 ['athletes court rules seed slots', 'config'],
 ['s dt cfg defs lean was ev soft', 'context'],
 ['turbo stance act yaw sprinting vx vz', 'athlete'],
 ['shoot deep handle dish swat lock glass', 'ratings'],
 ['owner mode last vx vy vz loose', 'ball'],
 ['mx mz ax az buttons', 'command'],
 ['renderer scene camera gfx', 'view'],
 ['profile roster character input crews courts', 'app'],
 ['settings custom career afterhours', 'profile'],
 ['height shoulders muscle hips bulk', 'body'],
 ['position rotation scale matrixWorld material geometry', 'mesh'],
 ['r g b setRGB', 'color'],
 ['x y z w', 'point'],
 ['currentTime destination sampleRate createGain', 'audioContext'],
 ['gain connect disconnect start stop', 'node'],
 ['setUint8 getUint8 byteLength setFloat32', 'buffer'],
 ['key code shiftKey preventDefault target', 'event'],
 ['clientX clientY pageX pageY pointerId', 'pointer'],
 ['key type data id slot', 'message'],
 ['next done value return', 'iterator'],
 ['map reduce push filter find forEach', 'items'],
 ['style classList getBoundingClientRect append textContent', 'element'],
 ['set get has delete clear size', 'lookup'],
 ['save restore lineTo moveTo fillStyle fillRect drawImage', 'drawing'],
 ['CARDS STORE', 'recordings'],
 ['duration time active enter exit', 'phase'],
 ['stack push pop back route go replace', 'navigation'],
 ['play pause volume muted src', 'audio'],
 ['target winByTwo shotClock difficulty', 'rules'],
].map(([props,name])=>[props.split(' '),name])

function semanticRole(keys){
  let best=1, result
  for(const [props,name] of roles){
    const score=props.reduce((n,key)=>n+Number(keys.has(key)),0)
    if(score>best){best=score;result=name}
  }
  if(result) return result
  const single={
    athletes:'state', rng:'state',phaseT:'state',sprinting:'athlete',turbo:'athlete',act:'athlete',
    cfg:'context',profile:'app',session:'match',renderer:'graphics',uniforms:'material',
    buffer:'data',getContext:'canvas',buttons:'input',character:'app',charCodeAt:'text',
    push:'items',map:'items',slice:'values',classList:'element',preventDefault:'event',
    size:'collection',premultiply:'rotation',matrixWorld:'object',geometry:'mesh',getAttribute:'geometry',
    next:'iterator',length:'values',current:'ref',sampleRate:'audioContext',value:'entry',type:'event',
    add:'group',set:'target',copy:'target',id:'record',settings:'profile',rules:'config',name:'entry',
  }
  for(const k of keys) if (Object.hasOwn(single,k)) return single[k]
}

function fromInitializer(init, scope, names) {
  if(!init)return
  const renamed=node=>t.isIdentifier(node) ? names.get(scope.getBinding(node.name)) ?? node.name : undefined
  if (t.isNewExpression(init)) {
    const kind=renamed(init.callee) ?? property(init.callee)
    if(kind==='Array')return 'items'
    if(kind==='Map')return 'lookup'
    if(kind==='Set')return 'seen'
    return clean(kind)
  }
  if (t.isMemberExpression(init)||t.isOptionalMemberExpression(init)) {
    if (!init.computed || t.isStringLiteral(init.property)) return clean(init.property.name??init.property.value)
    const array=renamed(init.object) ?? property(init.object)
    if(array==='men') return 'player'
    if(array==='inp') return 'command'
    if(array==='ai') return 'memoryValue'
    return itemName(array)
  }
  if(t.isCallExpression(init)) {
    const name=renamed(init.callee)??property(init.callee)
    if(name==='useRef')return 'ref'
    if(name==='getContext')return 'context'
    if(name==='querySelector')return 'element'
    if(name==='map'||name==='filter')return 'items'
    if(name==='now')return 'now'
    if(name==='random')return 'randomValue'
    if(name==='hypot')return 'distance'
    if(name==='atan2')return 'angle'
    if(name==='sin'||name==='cos')return name==='sin'?'sine':'cosine'
    if(name==='clone')return 'copy'
    if(name==='floor'||name==='round')return 'rounded'
    if(name==='max'||name==='min')return name+'Value'
    if(name==='sqrt')return 'magnitude'
    if(name?.match(/^(?:get|create|read|load|make|build|copy|resolve|find|select|parse|compute)[A-Z]/))
      return lower(name.replace(/^[a-z]+/,''))
  }
  if(t.isArrayExpression(init))return 'items'
  if(t.isObjectExpression(init))return semanticRole(new Set(init.properties.map(prop=>prop.key?.name))) || 'options'
  if(t.isFunction(init))return 'apply'
  if(t.isStringLiteral(init)||t.isTemplateLiteral(init))return 'text'
  if(t.isBooleanLiteral(init)||t.isUnaryExpression(init,{operator:'!'}))return 'enabled'
  if(t.isBinaryExpression(init)) {
    const k=property(init.left), k2=property(init.right)
    if(init.operator==='-'&&k===k2&&['x','y','z'].includes(k)) return 'd'+k
    if(['===','!==','<','>','>=','<='].includes(init.operator))return 'matches'
    if(init.operator==='/')return 'ratio'
  }
  if(t.isIdentifier(init))return clean(renamed(init))
}

export function inferLocal(binding,names) {
  const {path,identifier,scope,referencePaths}=binding
  const original=identifier.name
  const n=path.node
  if(original.length>=4 && !/\d/.test(original))return original
  if(path.isCatchClause())return 'error'
  const props=new Set(),direct=new Set()
  let called=false
  for (const use of referencePaths){
    const p=use.parent
    if((t.isMemberExpression(p)||t.isOptionalMemberExpression(p))&&use.key==='object'&&!p.computed)
      props.add(p.property.name)
    if(t.isCallExpression(p)&&use.key==='callee')called=true
    if(t.isAssignmentExpression(p)&&use.key==='right'&&t.isMemberExpression(p.left)&&
      (t.isThisExpression(p.left.object)||binding.kind==='param')) direct.add(property(p.left))
    if(t.isObjectProperty(p)&&!p.computed && use.key==='value' && !p.shorthand)direct.add(p.key.name)
  }
  if(t.isVariableDeclarator(n) && t.isObjectPattern(n.id) && t.isIdentifier(n.init) &&
     names.get(scope.getBinding(n.init.name))==='decision') {
    const key=n.id.properties.find(x=>x.value===identifier)?.key?.name
    const role={c:'context',s:'state',a:'athlete',m:'player',mem:'memory',L:'difficulty',
      N:'tendencies',out:'command',dt:'dt',push:'push'}
    if(Object.hasOwn(role,key))return role[key]
  }
  if(direct.size===1 && clean([...direct][0]))return clean([...direct][0])
  if (t.isVariableDeclarator(n)&&t.isObjectPattern(n.id)){
    const prop=n.id.properties.find(x=>x.value===identifier)
    if(prop&&clean(prop.key.name))return clean(prop.key.name)
  }
  if (t.isVariableDeclarator(n) && path.parentPath.parentPath?.isForStatement())return 'index'
  if (t.isVariableDeclarator(n) && path.parentPath.parentPath?.isForOfStatement()) {
    const right=path.parentPath.parentPath.node.right
    const list=t.isIdentifier(right)?names.get(scope.getBinding(right.name)):property(right)
    return itemName(list)??'item'
  }
  if (t.isVariableDeclarator(n) && t.isArrayPattern(n.id) && t.isCallExpression(n.init) &&
      t.isIdentifier(n.init.callee)&&names.get(scope.getBinding(n.init.callee.name))==='useState') {
    return n.id.elements[0]===identifier?'value':'setValue'
  }
  const init=t.isVariableDeclarator(n)?n.init:null
  const name=fromInitializer(init,scope,names)
  if(t.isNewExpression(init)&&name)return name
  const role=semanticRole(props)
  if(role)return role
  if(name)return name
  if(called)return 'callback'
  if (binding.kind==='param') {
    const fn=scope.path.node
    if(t.isFunction(fn)){
      const index=fn.params.findIndex(p=>p===identifier||p.left===identifier)
      const outer=scope.path.parent
      if(t.isCallExpression(outer)&&['map','forEach','filter','some','every','find','findIndex'].includes(property(outer.callee)))
        return index===1?'index':'item'
      if(t.isCallExpression(outer)&&property(outer.callee)==='sort')return index===0?'left':'right'
      if(t.isCallExpression(outer)&&t.isIdentifier(outer.callee,{name:'setTimeout'}))return 'event'
      if(t.isNewExpression(outer)&&t.isIdentifier(outer.callee,{name:'Promise'}))return index===0?'resolve':'reject'
      if(index>=0 && fn.params.length===2) return index===0?'first':'second'
      if(index>=0 && fn.params.length>2 && fn.params.length<=4)return ['x','y','z','w'][index]
    }
    return 'value'
  }
  if (t.isFunction(n))return 'apply'
  if (t.isClass(n))return 'Controller'
  return binding.constant?'value':'result'
}
