// Generator.return() doesn't execute code past a suspended yield. Register
// cleanup as each resource is created and transfer it to the finished model.
import * as t from '@babel/types'
import {parse} from '@babel/parser'

const statements=code=>parse(code,{sourceType:'module'}).program.body
const releases={
  atlas:['atlas'],
  geometry:['geometry.head','geometry.body','geometry.ink'],
  bodyMaterial:['bodyMaterial'],
  headMaterial:['headMaterial'],
  inkMaterial:['inkMaterial'],
  skeleton:['skeleton'],
  contact:['contact'],
  lens:['lens?.geometry','lens?.material'],
  scheduler:['scheduler'],
}
export function ownPartialModel(ast) {
  const find=name=>ast.program.body.find(node=>node.id?.name===name)
  const assemble=find('assembleAthlete')
  const owned=new Set()
  const work=[]
  for(const line of assemble.body.body){
    if(t.isReturnStatement(line)) {
      const methods=line.argument.properties
      const dispose=methods.find(method=>method.key?.name==='dispose')
      dispose.body=t.blockStatement(statements('release()'))
      methods.push(t.objectMethod('method',t.identifier('resetMotion'),[],
        t.blockStatement(statements('dynamics.reset()'))))
      work.push(...statements('complete=true'))
    }
    work.push(line)
    if(!t.isVariableDeclaration(line))continue
    for(const declaration of line.declarations){
      const name=declaration.id.name
      if(!Object.hasOwn(releases,name))continue
      owned.add(name)
      for(const resource of releases[name]){
        const call=resource==='scheduler'?'scheduler.leave()':resource+'.dispose()'
        work.push(...statements('cleanup.push(()=>'+call+')'))
      }
    }
  }
  for(const name in releases)if(!owned.has(name))throw Error('Missing model resource '+name)
  assemble.body=t.blockStatement([
    ...statements(`
      let complete=false
      const cleanup=[]
      function release(){
        for(const dispose of cleanup.splice(0))dispose()
      }
    `),
    t.tryStatement(t.blockStatement(work),null,t.blockStatement(statements('if(!complete)release()'))),
  ])
  const loader=find('buildAthleteModel')
  loader.body=statements(`async function buildAthleteModel(){
    const iterator=assembleAthlete(def,options)
    try{
      do {
        const deadline=performance.now()+(typeof budgetMs==='number'?budgetMs:budgetMs())
        do{
          const step=iterator.next()
          if(step.done)return step.value
        }while(performance.now()<deadline)
        await new Promise(resolve=>requestAnimationFrame(resolve))
      }while(keepBuilding())
      return null
    }finally{
      iterator.return()
    }
  }`)[0].body
  loader.params=statements('function build(def,options={},budgetMs=5,keepBuilding=()=>true){}')[0].params
}
