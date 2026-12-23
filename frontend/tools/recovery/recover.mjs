// Offline source recovery, never part of the game build. Pass a separate destination for comparison.
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {dirname, join, relative, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parse} from '@babel/parser'
import {generate} from '@babel/generator'
import traverse from '@babel/traverse'
import * as t from '@babel/types'
import {format} from 'prettier'
import {moduleId} from '../reference/module-id.mjs'
import {referencePath} from '../reference/fixture.mjs'
import {declarations} from './inspect.mjs'
import {athleteHeaders} from './athlete-modules.mjs'
import {regions, targetOf, resolveBinding,checkCoverage} from './regions.mjs'
import {libraries} from './libraries.mjs'
import {literal} from './motion.mjs'
import {refactor,expand} from './refactor.mjs'
import {ownPartialModel} from './athlete-lifetime.mjs'
import {separateAnimator} from './animator.mjs'
import {separateCamera} from './camera.mjs'
import {separateApplication} from './application.mjs'
import {inferLocal} from './local-names.mjs'

const here=path=>fileURLToPath(new URL(path,import.meta.url))
const read=path=>JSON.parse(readFileSync(here(path)))
const manifest=read('../reference/manifest.json')
const labels=read('labels.json')
const options=read('../../.prettierrc.json')
const checking=process.argv[2]==='--check'
const out=checking?here('../../src/'):process.argv[2]&&resolve(process.argv[2])
const referenceDirectory=out && referencePath()
if(!out || out.startsWith(resolve(referenceDirectory)))throw Error('Specify a separate destination directory')
checkCoverage(regions)
const manual = new Set(['main.js','online/timer.js','online/interval-worker.js','courts/load.js',
  'audio/worker.js','audio/worker-factory.js','motion/data/actions.js','motion/data/movement.js'])
const moduleFiles=manifest.files.filter(f=>f.path.endsWith('.js'))
const writers = new Map()
const locations = new Map()
const origins = new Map()
const units = new Map()
const trace = []
function write(path, content) {
  const file=join(out,path)
  if(checking){
    const source=readFileSync(file,'utf8')
    if(source.replaceAll('\r\n','\n')!==content.replaceAll('\r\n','\n'))throw Error('Recovery differs in '+path)
    return
  }
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,content)
}
function relativeImport(from,to) {
  const specifier=relative(dirname(from),to).replaceAll('\\','/')
  return specifier.startsWith('.')?specifier:'./'+specifier
}
for(const declaration of declarations) {
  const {module,names,slot}=declaration
  const file=targetOf(declaration)
  if(!units.has(module))units.set(module,[])
  units.get(module).push(declaration)
  for(const symbol of names) locations.set(module+':'+symbol,file)
  if(file.includes(':')||manual.has(file))continue
  if(!writers.has(file))writers.set(file,{body:[],imports:new Map(),exports:new Set(),module})
  const origin = regions.find(r=>r.module===module&&r.start<=declaration.start&&declaration.start<r.end)
  if(!origins.has(file) || file===origin.target)origins.set(file,origin)
}

function describe(module,symbol) {
  const binding=resolveBinding(module,symbol)
  if(binding.library)return binding
  const info=labels[binding.module]?.[binding.symbol]
  if(!info)throw Error('Unknown symbol '+binding.module+'/'+binding.symbol)
  return {...binding,...(typeof info==='string'?{name:info}:info),file:locations.get(binding.module+':'+binding.symbol)}
}

function connect(consumer,binding) {
  const {file,name,library}=binding
  if(consumer===file)return
  const writer=writers.get(consumer)
  const path=library??relativeImport(consumer,file)
  if(!writer.imports.has(path))writer.imports.set(path,new Set())
  writer.imports.get(path).add(name)
  if(writers.has(file))writers.get(file).exports.add(name)
}

function split(body) {
  return body.flatMap(node=>t.isVariableDeclaration(node)
    ?node.declarations.map(d=>t.variableDeclaration(node.kind,[d])):[node])
}

function convertModule(entry) {
  const module=moduleId(entry.path)
  if(['data','acts'].includes(module))return
  const input=readFileSync(join(referenceDirectory,entry.path),'utf8')
  const ast=parse(input,{sourceType:'module',createImportExpressions:true,attachComment:false})
  const expanded=split(ast.program.body)
  const body=[], files=new Map(), descriptions=new Map()
  const info=units.get(module)
  if(expanded.length!==info.length)throw Error('Recheck inventory for '+module)
  function replaceWithImport(symbol) {
    const desc=describe(module,symbol)
    descriptions.set(symbol,desc)
    // Placeholders give Babel a real lexical binding for a removed upstream library.
    // The writer emits only the used names as imports from the selected package.
    body.push(t.variableDeclaration('let',[t.variableDeclarator(t.identifier(symbol))]))
  }
  if(module==='index'){
    for(const external of Object.values(libraries))
      for(const symbol of Object.keys(external))replaceWithImport(symbol)
    for(const symbol of ['jwt','Pyt','rGt'])replaceWithImport(symbol)
  }
  for (const [i,node] of expanded.entries()) {
    if(t.isImportDeclaration(node)){
      for(const spec of node.specifiers)replaceWithImport(spec.local.name)
      continue
    }
    const d=info[i], file=targetOf(d)
    if(t.isExportNamedDeclaration(node)||manual.has(file)||file.includes(':'))continue
    const writer=writers.get(file)
    for(const symbol of d.names) {
      const desc=describe(module,symbol)
      if(desc.file!==file)throw Error('Misplaced '+symbol)
      descriptions.set(symbol,desc)
      if (desc.purpose) t.addComment(node,'leading',' '+desc.purpose,true)
      trace.push([module,i,symbol,desc.name,file,d.start,d.end,desc.issue??'-'].join('\t'))
    }
    files.set(node,file)
    body.push(node)
    writer.body.push(node)
  }
  ast.program.body=body
  const containing=path=>{
    while(path && !files.has(path.node))path=path.parentPath
    return files.get(path?.node)
  }
  if(module==='index'){
    // Vite supplies chunk preloading. Preserve parallel requests for motion and action data.
    traverse.default(ast,{noScope:true,CallExpression(path){
      if(t.isIdentifier(path.node.callee,{name:'mc'})){
        const load=path.node.arguments[0].body
        if(!t.isImportExpression(load))throw Error('Unrecognized preload wrapper')
        const name=moduleId(load.source.value)
        const target=regions.find(r=>r.module===name).target
        path.replaceWith(t.importExpression(t.stringLiteral(relativeImport(containing(path),target))))
      }
    },NewExpression(path){
      if(t.isIdentifier(path.node.callee,{name:'jwt'})) path.replaceWith(t.callExpression(t.identifier('jwt'),[]))
    }})
  }
  refactor(ast,descriptions,{infer:inferLocal,reference(path,binding) {
    const file=containing(path)
    if(!file)return
    const symbol=binding.identifier.name
    const def=descriptions.get(symbol)
    if(!def)throw Error('Unresolved reference '+module+'/'+symbol)
    connect(file,def)
  }})
  // Vite uses a common "build" contract for each lazy venue.
  if(entry.exports.build){
    const {file,name}=describe(module,entry.exports.build)
    writers.get(file).exports.add(name+' as build')
  }
}

function boundary(module,symbol) {
  const {file,name}=describe(module,symbol)
  writers.get(file).exports.add(name)
}

function dataImports(writer,file) {
  const extracted=[]
  for (let i=0; i<writer.body.length;i++) {
    const statement=writer.body[i]
    if(!t.isVariableDeclaration(statement,{kind:'const'}) || statement.declarations.length!==1)continue
    const {id,init}=statement.declarations[0]
    if(!t.isIdentifier(id) || !init || (init.end-init.start)<480)continue
    if(t.isTemplateLiteral(init) && init.expressions.length===0 && /void\s+main|uniform\s+\w+|#include\s*</.test(init.quasis[0].value.cooked)) {
      const path='shaders/'+id.name+'.glsl'
      write(path,init.quasis[0].value.cooked)
      extracted.push("import "+id.name+" from '"+relativeImport(file,path)+"?raw'")
      writer.body[i]=null
      continue
    }
    if(!t.isObjectExpression(init)&&!t.isArrayExpression(init))continue
    let data
    try { data=literal(init) } catch { continue }
    const serialized=JSON.stringify(data,null,2)
    // JSON lacks negative zero. Keep any exceptional numerical literal in the source module.
    if(/(^|[^\w.])-0(?![\d.])/.test(generate(init).code))continue
    const path='data/'+file.replace(/\.js$/,'/')+id.name+'.json'
    write(path,serialized+'\n')
    extracted.push("import "+id.name+" from '"+relativeImport(file,path)+"' with {type:'json'}")
    writer.body[i]=null
  }
  writer.body=writer.body.filter(Boolean)
  return extracted
}

// Intentional delta from the reference for issue 014. Keep the last physical levels through
// disconnect while DeviceState.clear releases all logical actions. Only the same device on the
// same browser slot inherits those levels. A different identifier gets a new press history.
function fixControllerReconnect(file,ast) {
  const methodName = file === 'input/gamepads.js' ? 'adopt' : file === 'input/router.js' ? 'unplug' : null
  if(!methodName)return
  let edited=0
  traverse.default(ast,{noScope:true,ClassMethod({node}) {
    if(node.key.name!==methodName)return
    const param=node.params[0].name
    if(!t.isValidIdentifier(param))throw Error('Controller adapter mismatch')
    const body=node.body.body
    if(methodName==='unplug') {
      const at=body.findIndex(stmt=>stmt.expression?.callee?.property?.name==='fill' &&
        stmt.expression?.callee?.object?.property?.name==='down')
      if(at<0)throw Error('Unknown gamepad disconnect path')
      const remember = parse(param+'.disconnectedId = '+param+'.raw?.id').program.body[0]
      t.addComment(remember,'leading',' Keep button levels so holding Start through a disconnect cannot join twice.',true)
      body[at]=remember
    }else{
      const reset = parse('if (this.disconnectedId !== '+param+'.id) { this.down.fill(false) } this.disconnectedId = null').program.body
      body.unshift(...reset)
    }
    edited++
  }})
  if(edited!==1)throw Error('Missing or ambiguous controller method '+methodName)
}

// L2-063 requests a stricter rule for new host actions than for received room data.
// Existing rooms and older replay fixtures still need the wider wire domain.
function guardRoomSettings(file,ast){
  if(file!=='online/lobby.js'&&file!=='online/host/lobby.js')return
  let found=0
  traverse.default(ast,{noScope:true,ExpressionStatement(path){
    const call=path.node.expression
    if(call.callee?.property?.name!=='set'||call.arguments[0]?.value!=='rules')return
    const rules=call.arguments[1]
    if(rules?.property?.name!=='rules')throw Error('Unknown lobby rule action')
    const clocks=t.arrayExpression([0,12,20,30].map(value=>t.numericLiteral(value)))
    const valid=t.callExpression(t.memberExpression(clocks,t.identifier('includes')),
      [t.memberExpression(t.cloneNode(rules),t.identifier('shotClock'))])
    const guarded=t.ifStatement(valid,t.blockStatement([path.node]))
    t.addComment(guarded,'leading',' Keep the current rules when a client requests a clock outside the menu (L2-063).',true)
    path.replaceWith(guarded)
    path.skip()
    found++
  }})
  if(found!==1)throw Error('Expected a single lobby rule update')
}

// Issue 017 adds explicit teardown. The export assumes the UI is mounted only once per page.
function installUiLifetime(ast) {
  const mount = ast.program.body.find(node=>node.id?.name===describe('index','uYt').name)
  const body=mount.body.body
  const ui = describe('index','uYt').locals
  const focus=describe('index','m1').name
  const pause=describe('index','$P').name
  let listeners=0,subscriptions=0
  const lifetime = method=>t.memberExpression(t.identifier('mount'),t.identifier(method))
  for (const statement of body) {
    if(!t.isExpressionStatement(statement)||!t.isCallExpression(statement.expression))continue
    const expr=statement.expression
    if(t.isIdentifier(expr.callee,{name:'addEventListener'})){
      expr.callee=lifetime('listen')
      listeners++
    } else if(['onChange','on'].includes(expr.callee.property?.name)) {
      statement.expression=t.callExpression(lifetime('release'),[expr])
      subscriptions++
    }
  }
  const result=body.pop()
  if(listeners!==5||subscriptions!==3||!t.isObjectExpression(result.argument))throw Error('Unexpected menu lifetime')
  body.unshift(...parse('const mount = beginMount('+ui.e+')').program.body)
  body.push(...parse(`
    mount.release(() => {
      ${ui.g}.stop()
      ${ui.p}.dispose()
      ${pause}.settings = () => {}
      ${focus}.sound = ${focus}.redraw = () => {}
      for (const layer of [${ui.n},${ui.o},${ui.a}]) {
        render(null, layer)
        layer.remove()
      }
      ${ui.i}.remove()
    })
  `).program.body)
  result.argument.properties.push(t.objectProperty(t.identifier('dispose'),lifetime('dispose')))
  body.push(result)
}


// The introduction card subscribes to profile changes while the persistent HUD is mounted.
// Keep its unsubscribe function alongside the existing resize, media and callout cleanup.
function releaseIntroduction(file,ast) {
  let edited=0, intro
  if(file==='ui/hud/introduction.js'){
    traverse.default(ast,{noScope:true, ExpressionStatement({node}) {
      if(node.expression?.callee?.property?.name!=='onChange')return
      node.expression=t.assignmentExpression('=',t.memberExpression(t.thisExpression(),t.identifier('dispose')),node.expression)
      edited++
    }})
  } else if (file==='ui/hud/overlay.js') {
    traverse.default(ast,{noScope:true,
      VariableDeclarator({node}){
        if(t.isNewExpression(node.init)&&node.init.callee.name===describe('index','_Wt').name)intro=node.id.name
      },
      ObjectMethod({node}) {
        if(node.key.name!=='dispose'||!intro)return
        node.body.body.unshift(parse(intro+'.dispose()').program.body[0])
        edited++
      },
    })
  } else return
  if(edited!==1)throw Error('Unexpected introduction lifecycle')
}


// The callback must distinguish a failed restore from a second context loss.
// Keep the lifecycle code beside the other match interruptions (issues 095, 122).
function useDisplayRecovery(ast,writer) {
  let edited=0
  traverse.default(ast,{noScope:true,AssignmentExpression({node}){
    if(node.left?.property?.name!=='onRestored')return
    if(node.left.object?.property?.name!=='gfx'||!t.isArrowFunctionExpression(node.right))
      throw Error('Unknown display recovery path')
    node.right=t.arrowFunctionExpression([],t.callExpression(t.identifier('restoreDisplay'),
      [t.thisExpression(),t.identifier('repaintAthleteAtlases')]))
    edited++
  }})
  if(edited!==1)throw Error('Expected one display recovery callback')
  writer.imports.get('./interruptions.js').add('restoreDisplay')
}

// Preserve the maintained resource owners and the standalone client’s offline guidance.
// Keep them as ordinary JS in the source tree, even when refreshing nearby recovered bindings.
function keepMaintainedSource(file,ast) {
  const replacements = {
    'ui/online/directory/screen.js': {NoLinePanel: []},
    'courts/shared/environment.js': {
      CourtBuilder: ['checkActive','dispose','warmUp','compile','bakeMeshes','raise','update','onEvent','glass','preRender']
    },
    'render/geometry.js': {TextureBaker: ['add','run','release'],disposeSceneTree: []}
  }[file]
  if(!replacements)return
  const source=parse(readFileSync(here('../../src/'+file),'utf8'),{sourceType:'module'})
  for(const [name,methods] of Object.entries(replacements)){
    const find=body=>body.find(node=>node.id?.name===name)
    const before=find(ast.program.body), after=find(source.program.body)
    if(!before || !after) throw Error('Missing maintained declaration '+name)
    if(methods.length===0){
      // Babel also attaches the next declaration's leading comments here.
      // Its own label will emit them, so retain only inline trailing comments.
      after.trailingComments=after.trailingComments?.filter(c=>c.loc.start.line===after.loc.end.line)
      ast.program.body[ast.program.body.indexOf(before)]=after
      continue
    }
    for(const method of methods){
      const implementation=after.body.body.find(node=>node.key?.name===method)
      if(!implementation)throw Error('Missing maintained method '+name+'.'+method)
      const index=before.body.body.findIndex(node=>node.key?.name===method)
      if(index===-1)before.body.body.push(implementation)
      else before.body.body[index]=implementation
    }
  }
}

async function emit(file,writer) {
  // Keep the app and resource owners with explicit cancellation in ordinary source.
  // The binding index still records the original declarations.
  if(['courts/scene.js','athletes/pool.js','audio/bank.js','app/open-match.js','app/interruptions.js','ui/match/pause/menu.js','online/transports/discovery.js'].includes(file)){
    write(file, readFileSync(here('../../src/'+file),'utf8'))
    return
  }
  const extracted=dataImports(writer,file)
  const ast=t.file(t.program(writer.body))
  expand(ast)
  keepMaintainedSource(file,ast)
  if(file==='app/application.js')useDisplayRecovery(ast,writer)
  if(file==='athletes/model.js')ownPartialModel(ast)
  fixControllerReconnect(file,ast)
  guardRoomSettings(file,ast)
  releaseIntroduction(file,ast)
  let region=athleteHeaders.get(file)??origins.get(file)
  if(file==='athletes/rig.js')region={purpose:'Joint hierarchy and rest transforms in metres',issues:['073']}
  const imports=[...writer.imports.entries()].map(([path,items])=>
    'import { '+[...items].sort().join(', ')+" } from '"+path+"'")
  if(file==='ui/routes.js'){
    imports.push("import {beginMount} from './navigation/lifetime.js'")
    installUiLifetime(ast)
  }
  if(file==='courts/shared/primitives.js')imports.push("import '../../assets/court.css'")
  const exports=writer.exports.size?'export { '+[...writer.exports].sort().join(', ')+' }':''
  const body=generate(ast,{comments:true,jsescOption:{minimal:true}}).code
  const code=['// '+region.purpose+'. See issues '+region.issues.join(', ')+'.',
    [...imports,...extracted].join('\n'),body,exports].filter(Boolean).join('\n\n')+'\n'
  try {
    write(file,(checking||process.env.QUICK)?code:await format(code,{...options,parser:'babel'}))
  }catch(error) {
    console.error('Formatting failed in',file,error.message.slice(0,200))
    throw error
  }
}

for (const file of moduleFiles)convertModule(file)
for (const symbol of ['LYt','Kwt','eP'])boundary('index',symbol)
separateAnimator(writers,origins)
separateCamera(writers,origins)
separateApplication(writers,origins)
for (const [file,writer] of writers)await emit(file,writer)
write('../docs/bindings.tsv',['module\tslot\toriginal\tname\tfile\tstart\tend\tcontribution',...trace].join('\n')+'\n')
console.log((checking?'Reproduced ':'')+writers.size+' source modules, '+trace.length+' named bindings')

