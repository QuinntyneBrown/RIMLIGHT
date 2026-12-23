// Reach the same named internals in two isolated, loopback-only browser realms.
// Only test responses change. Neither product exposes these exports.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {normalizePath} from 'vite'
import {dev,frontend,openPage,serve} from './browser.mjs'
import {declarations} from '../../tools/recovery/inspect.mjs'
import {moduleId} from '../../tools/reference/module-id.mjs'
import {referencePath} from '../../tools/reference/fixture.mjs'
import {libraries} from '../../tools/recovery/libraries.mjs'

const manifest=JSON.parse(readFileSync(resolve(frontend,'tools/reference/manifest.json')))
const scripts=new Map(manifest.files.filter(f=>f.path.endsWith('.js')).map(f=>[moduleId(f.path),f.path]))
const index=declarations.filter(d=>d.module==='index')
const rows=new Map(readFileSync(resolve(frontend,'docs/bindings.tsv'),'utf8').trimEnd()
  .split('\n').slice(1).map(line=>{
    const [module,,original,name,file]=line.split('\t')
    return [module+':'+name,{module,original,name,file:'src/'+file}]
  }))
for(const [specifier,table] of Object.entries(libraries)) for(const [original,name] of Object.entries(table)) {
  rows.set('index:'+name,{module:'index',original,name,file:'tests/support/vendors.js',specifier})
}
function collect(names,reference) {
  const files=new Map()
  for(const id of names.trim().split(/\s+/).filter(Boolean)) {
    const row=rows.get(id.includes(':')?id:'index:'+id)
    assert.ok(row,'Unknown subject '+id)
    const path=reference?scripts.get(row.module):row.file
    if(!files.has(path))files.set(path,new Map())
    files.get(path).set(row.name,reference?row.original:row.name)
  }
  return files
}
function expose(body,symbols) {
  if(!symbols)return body
  return body+'\n;export const __subject = {' + [...symbols].map(([name,id])=>name+':'+id).join(',')+'}\n'
}

export async function subjects(t,names) {
  const source=collect(names,false)
  const code=new Map([...source].map(([file,names])=>[normalizePath(resolve(frontend,file)),names]))
  const url=await dev(t,'/',[{
    name:'test-subjects',
    transform(text,id) {
      const names=code.get(id)
      if(names)return {code:expose(text,names),map:null}
    },
  }])
  return [{url:await serve(t,referencePath()),files:collect(names,true),reference:true},{url,files:source,reference:false}]
}

export async function blank(browser,url,options={}) {
  const context=await openPage(browser,url,options)
  const {page}=context
  const fixture=url+'fixture.html?check'
  await page.route(fixture,route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body></body></html>'}))
  await page.goto(fixture)
  return context
}

export async function loadSubjects(browser,{url,files,reference},options={}) {
  const context=await blank(browser,url,options)
  const {page}=context
  if(reference) {
    // Keep the entry's dynamic import helpers and exports for the court modules.
    const entry=scripts.get('index')
    const directory=referencePath()
    for(const file of new Set([entry,...files.keys()])) {
      const bytes=readFileSync(resolve(directory,file))
      const body=file===entry?bytes.subarray(0,index[6579].end).toString()+';\n'+bytes.subarray(index[6586].start).toString():bytes.toString()
      await page.route(url+file,route=>route.fulfill({contentType:'text/javascript',body:expose(body,files.get(file))}))
    }
  }
  await page.evaluate(async paths=>{
    window.game={}
    for (const path of paths)Object.assign(window.game,(await import(path)).__subject)
  },[...files.keys()].map(file=>url+file))
  return context
}

export async function compareBrowser(t,browser,names,exercise,options) {
  const snapshots=[]
  for (const group of await subjects(t,names)) {
    const {page,errors,blocked}=await loadSubjects(browser,group,options)
    try {
      const snapshot=await exercise(page,group)
      assert.deepEqual(errors,[])
      assert.deepEqual(blocked,[])
      snapshots.push(snapshot)
    }finally{await page.close()}
  }
  assert.deepEqual(snapshots[1],snapshots[0])
  return snapshots[1]
}
