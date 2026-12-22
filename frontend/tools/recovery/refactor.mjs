import babelTraverse from '@babel/traverse'
import * as t from '@babel/types'

const traverse = babelTraverse.default

function isIdentity(path) {
  const parent=path.parentPath
  if (parent.isExportSpecifier() && path.key==='exported') return false
  if (parent.isImportSpecifier() && path.key==='imported') return false
  if (parent.isPrivateName() || parent.isLabeledStatement() || parent.isBreakStatement() || parent.isContinueStatement()) return false
  if (path.key==='key' && !parent.node.computed) return false
  if (path.key==='property' && !parent.node.computed) return false
  return path.isReferencedIdentifier() || path.isBindingIdentifier()
}

function scopeProposal(scope, suggestions) {
  const owner = scope.path
  if (owner.isFunctionDeclaration()) return suggestions.get(owner.node.id?.name)?.locals
  if (owner.parentPath?.isVariableDeclarator()) return suggestions.get(owner.parentPath.node.id.name)?.locals
  if (owner.isClassMethod() || owner.isObjectMethod()) {
    const key=owner.node.key.name
    const declaration = owner.findParent(p => p.isClassDeclaration() || (p.isVariableDeclarator() && p.scope.path.isProgram()) ||
      (p.isFunctionDeclaration() && p.parentPath.isProgram()))
    return suggestions.get(declaration?.node.id?.name)?.methods?.[key]
  }
}

function choose(base, blocked) {
  let name=base
  for(let suffix=2; blocked.has(name); suffix++) name=base+suffix
  return name
}

// Resolve every identifier against the *original* scopes first. Editing in place while looking up
// a binding can accidentally rename a newly introduced name on the next visit.
export function refactor(ast, suggestions, {infer, reference, report}={}) {
  let program
  const bindings = new Set()
  const edits = []
  const reserved=new Set(['undefined','NaN','Infinity','arguments','eval'])
  traverse(ast,{
    Program(path){program=path.scope},
    Identifier(path) {
      if (!isIdentity(path)) return
      const binding=path.scope.getBinding(path.node.name)
      if (!binding) {
        reserved.add(path.node.name)
        return
      }
      if (binding.scope===program && binding.identifier!==path.node) reference?.(path,binding)
      bindings.add(binding)
      edits.push([path,binding])
    }
  })
  // Preserve module interface names. A matching shadow is renamed locally.
  const renames=new Map()
  for(const binding of Object.values(program.bindings)) {
    const original=binding.identifier.name
    const desired=suggestions.get(original)?.name ?? original
    if (!t.isValidIdentifier(desired)) throw Error('Invalid name for '+original+': '+desired)
    if (desired!==original && reserved.has(desired)) throw Error('Conflicting name '+desired+' for '+original)
    reserved.add(desired)
    renames.set(binding,desired)
  }
  const usedInFunction=new Map()
  const localBindings=[...bindings].filter(binding=>binding.scope!==program)
  const groupOf = scope => scope.getFunctionParent() ?? scope.getProgramParent()
  // Keep names stable when a variable captured by a closure is shadowed in a nested block.
  const groups=new Map()
  function group(scope) {
    if(groups.has(scope)) return groups.get(scope)
    const parent=scope.parent && scope.parent!==program && groupOf(scope.parent)
    const set=parent?new Set(group(parent)):new Set()
    groups.set(scope,set)
    return set
  }
  for(const binding of localBindings) {
    const scope=groupOf(binding.scope)
    if(!usedInFunction.has(scope)) usedInFunction.set(scope,[])
    usedInFunction.get(scope).push(binding)
  }
  const depth=scope=>{let n=0;while(scope.parent){scope=scope.parent;n++}return n}
  for(const scope of [...usedInFunction.keys()].sort((a,b)=>depth(a)-depth(b))) {
    const names=group(scope)
    const direct=scopeProposal(scope,suggestions)
    for(const binding of usedInFunction.get(scope)) {
      const original=binding.identifier.name
      const specific=binding.scope===scope && Object.hasOwn(direct??{},original) ? direct[original] : undefined
      let desired=specific || infer?.(binding,renames) || original
      if (!t.isValidIdentifier(desired)) desired=original
      const next=choose(desired,{has:value=>reserved.has(value)||names.has(value)})
      names.add(next)
      renames.set(binding,next)
    }
  }
  for (const [path,binding] of edits) {
    const name=renames.get(binding)
    if (!name || path.node.name===name) continue
    if (path.parentPath.isObjectProperty() && path.parent.shorthand) path.parent.shorthand=false
    if (path.parentPath.isAssignmentPattern() && path.parentPath.parentPath?.isObjectProperty())
      path.parentPath.parent.shorthand=false
    path.node.name=name
  }
  // Rebind the entire graph and verify object identity after edits. This catches shadowing
  // in destructuring, loop headers and nested callbacks before any files are written.
  program.crawl()
  for(const [path,binding] of edits) {
    const current=path.scope.getBinding(path.node.name)
    if(current?.identifier!==binding.identifier)
      throw Error('Captured reference '+path.node.name+' at offset '+path.node.start)
  }
  if(report) for(const [binding,name] of renames) report(binding,name)
  return renames
}

function statements(expr) {
  if (t.isSequenceExpression(expr)) return expr.expressions.flatMap(statements)
  if (t.isConditionalExpression(expr)) return [t.ifStatement(expr.test,
    t.blockStatement(statements(expr.consequent)),t.blockStatement(statements(expr.alternate)))]
  if (t.isLogicalExpression(expr) && expr.operator !== '??') {
    const test=expr.operator==='&&'?expr.left:t.unaryExpression('!',expr.left)
    return [t.ifStatement(test,t.blockStatement(statements(expr.right)))]
  }
  return [t.expressionStatement(expr)]
}

function returning(expr) {
  if (t.isSequenceExpression(expr)) return [
    ...expr.expressions.slice(0,-1).flatMap(statements),...returning(expr.expressions.at(-1))]
  if (t.isConditionalExpression(expr)) return [
    t.ifStatement(expr.test,t.blockStatement(returning(expr.consequent))), ...returning(expr.alternate)]
  if(t.isUnaryExpression(expr,{operator:'void'})) return [...statements(expr.argument),t.returnStatement(null)]
  return [t.returnStatement(expr)]
}

function block(node) {
  return t.isBlockStatement(node) ? node : t.blockStatement([node])
}

// Expand only statement positions. In expressions, e.g. the left side of a member call,
// lifting a comma expression can change its receiver or when its side effects happen.
export function expand(ast) {
  traverse(ast,{
    noScope:true,
    ObjectProperty({node}) {
      // A literal __proto__ definition sets the prototype, unlike an ordinary shorthand.
      if(!node.computed && t.isIdentifier(node.key) && node.key.name!=='__proto__' &&
          t.isIdentifier(node.value,{name:node.key.name}))node.shorthand=true
    },
    ThrowStatement:{exit(path){
      if(!t.isSequenceExpression(path.node.argument))return
      const values=path.node.argument.expressions
      const steps=[...values.slice(0,-1).flatMap(statements),t.throwStatement(values.at(-1))]
      if(path.inList)path.replaceWithMultiple(steps)
      else path.replaceWith(t.blockStatement(steps))
    }},
    UnaryExpression(path) {
      const {operator,argument}=path.node
      if(operator==='!' && t.isNumericLiteral(argument) && [0,1].includes(argument.value))
        path.replaceWith(t.booleanLiteral(!argument.value))
      if(operator==='void' && t.isNumericLiteral(argument,{value:0}))
        path.replaceWith(t.identifier('undefined'))
    },
    BinaryExpression({node}) {
      if(t.isUnaryExpression(node.left,{operator:'typeof'}) && t.isStringLiteral(node.right,{value:'u'}) &&
          ['<','>'].includes(node.operator)){
        node.operator=node.operator==='<'?'!==':'==='
        node.right=t.stringLiteral('undefined')
      }
    },
    ArrowFunctionExpression:{exit({node}){
      if(t.isSequenceExpression(node.body)) node.body=t.blockStatement(returning(node.body))
    }},
    ExpressionStatement:{exit(path){
      const expr=path.node.expression
      if(t.isSequenceExpression(expr) || t.isConditionalExpression(expr) || t.isLogicalExpression(expr) && expr.operator!=='??'){
        const multiple=statements(expr)
        if(path.inList) path.replaceWithMultiple(multiple)
        else path.replaceWith(t.blockStatement(multiple))
      }
    }},
    ReturnStatement:{exit(path){
      const expr=path.node.argument
      if(t.isSequenceExpression(expr) || t.isConditionalExpression(expr) || t.isUnaryExpression(expr,{operator:'void'})) {
        const multiple=returning(expr)
        if (path.inList) path.replaceWithMultiple(multiple)
        else path.replaceWith(t.blockStatement(multiple))
      }
    }},
    IfStatement:{exit(path) {
      const node=path.node
      node.consequent=block(node.consequent)
      if(node.alternate&&!t.isIfStatement(node.alternate)) node.alternate=block(node.alternate)
      if(t.isSequenceExpression(node.test)&&path.inList) {
        const {expressions}=node.test
        node.test=expressions.at(-1)
        path.insertBefore(expressions.slice(0,-1).flatMap(statements))
      }
    }},
    Loop:{exit({node}){ node.body=block(node.body) }},
    VariableDeclaration:{exit(path) {
      const {kind,declarations}=path.node
      if(!path.inList)return
      if(declarations.length>1){
        path.replaceWithMultiple(declarations.map(item=>t.variableDeclaration(kind,[item])))
        return
      }
      const declaration=declarations[0]
      if(!t.isSequenceExpression(declaration.init))return
      const values=declaration.init.expressions
      const last=values.at(-1)
      // An anonymous initializer can acquire a new .name when moved into a declaration.
      if(t.isFunction(last)||t.isClass(last))return
      declaration.init=last
      path.insertBefore(values.slice(0,-1).flatMap(statements))
    }}
  })
}
