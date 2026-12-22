import traverse from '@babel/traverse'
import * as t from '@babel/types'

function relocate(body,receiver,names){
  const ast=t.file(t.program(body))
  traverse.default(ast,{
    noScope:true,
    CallExpression(path){
      const {callee}=path.node
      if (!t.isMemberExpression(callee)||!t.isThisExpression(callee.object))return
      const fn=names.get(callee.property.name)
      if(!fn)return
      path.node.callee=t.identifier(fn)
      path.node.arguments.unshift(t.thisExpression())
    },
    ThisExpression(path){
      if(receiver)path.replaceWith(t.identifier(receiver))
    },
  })
}

function freeNames(body){
  const free=new Set()
  traverse.default(t.file(t.program(body)),{
    ReferencedIdentifier(path){
      const name=path.node.name
      if(!path.scope.getBinding(name))free.add(name)
    },
  })
  return free
}

// Private calls become functions taking an explicit owner. Keep public hooks for
// the engine, UI and input listeners, including methods used as bound callbacks.
export function separateMethods(writers,origins,{source,className,receiver,description,issues,passes,delegate=false}){
  const folder=source.slice(0,source.lastIndexOf('/')+1)
  const entry=writers.get(source)
  const controller=entry.body.find(node=>node.id?.name===className)
  const modules=new Map([[source,entry]])
  const names=new Map(),owner=new Map(),imports=new Map()
  for(const [file,methods] of Object.entries(passes)){
    const path=folder+file+'.js'
    if(writers.has(path))throw Error('Occupied module '+path)
    const writer={body:[],imports:new Map(),exports:new Set(),module:'index'}
    modules.set(path,writer)
    writers.set(path,writer)
    origins.set(path,{purpose:description+' — '+file,issues})
    for(const [method,readable] of Object.entries(methods)){
      const members=controller.body.body
      const index=members.findIndex(node=>t.isClassMethod(node)&&node.key.name===method)
      if(index<0)throw Error('Missing '+className+' method '+method)
      const [member]=members.splice(index,1)
      const fn=t.functionDeclaration(t.identifier(readable),[t.identifier(receiver),...member.params],member.body,member.generator,member.async)
      if(delegate){
        const args=member.params.map(arg=>t.cloneNode(t.isAssignmentPattern(arg)?arg.left:arg))
        if(!args.every(arg=>t.isIdentifier(arg)))throw Error('Non-trivial parameter '+method)
        const call=t.callExpression(t.identifier(readable),[t.thisExpression(),...args])
        const hook=t.classMethod('method',member.key,args,t.blockStatement([t.returnStatement(call)]))
        members.splice(index,0,hook)
      }
      t.inheritsComments(fn,member)
      writer.body.push(fn)
      owner.set(readable,path)
      if(!delegate)names.set(method,readable)
    }
  }
  for(const [path,set] of entry.imports)for(const name of set)imports.set(name,path)
  entry.imports.clear()
  for(const [file,writer] of modules){
    relocate(writer.body,writer===entry?null:receiver,names)
    for(const name of freeNames(writer.body)){
      const other=owner.get(name)
      if(other)writers.get(other).exports.add(name)
      const path=other?'./'+other.slice(folder.length):imports.get(name)
      if(!path)continue
      if(!writer.imports.has(path))writer.imports.set(path,new Set())
      writer.imports.get(path).add(name)
    }
  }
}
