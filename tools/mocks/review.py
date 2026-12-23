"""Use the installed mocks skill's file inventory, PNG names and contact sheet.
Reuse pages in parallel and run DOM checks at the same six review sizes.
"""
import argparse
import asyncio
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path('.agents/skills/writing-html-mocks/scripts').resolve()))
from screenshot_mocks import (collect, DEFAULT_THEMES, DEFAULT_VIEWPORTS,
                              target_name, write_contact_sheet)

ROOT = Path('docs/mocks')
OUT = ROOT / '.cache/mocks'
AUDIT = """async () => {
  await document.fonts.ready
  await Promise.all([...document.images].map(image => image.decode().catch(()=>{})))
  const problems = []
  if(document.documentElement.scrollWidth > innerWidth + 1)problems.push('page width '+document.documentElement.scrollWidth)
  if(!document.fonts.check('700 16px "Archivo Variable"'))problems.push('font')
  if(document.querySelector('[role=dialog]')&&!document.querySelector('[inert] main'))problems.push('missing inert')
  const ids = new Set()
  for (const el of document.querySelectorAll('[id]')){
    if(ids.has(el.id))problems.push('duplicate id '+el.id)
    ids.add(el.id)
  }
  for(const el of document.querySelectorAll('[aria-describedby],[aria-labelledby],[aria-controls],[for]')){
    for(const attr of ['aria-describedby','aria-labelledby','aria-controls','for']){
      for(const ref of el.getAttribute(attr)?.split(/\\s+/)||[]){
        if(ref && !ids.has(ref))problems.push('unknown reference '+ref)
      }
    }
  }
  for(const el of document.querySelectorAll('img'))if(!el.naturalWidth)problems.push('image '+el.getAttribute('src'))
  const app=document.querySelector('[role=dialog]')||document.body
  for(const el of app.querySelectorAll('a,button,input,select,summary,h1,h2,h3,p,label,[role=alert]')){
    if(el.closest('[hidden],[inert],.sr-only,.mock-bar')||!el.offsetWidth||el.classList.contains('sr-only'))continue
    const box=el.getBoundingClientRect()
    const name=(el.tagName+'.'+el.className).trim()+' '+el.textContent.trim().slice(0,24)
    if(box.right > innerWidth+2 || box.x<-2){
      const scroll=el.closest('.table-wrap,[data-scroll]')
      let ancestor=el.parentElement
      while(ancestor&&!['scroll','auto'].includes(getComputedStyle(ancestor).overflowX))ancestor=ancestor.parentElement
      if(!ancestor&&!scroll)problems.push('outside '+name)
    }
    if(el.scrollWidth>el.clientWidth+3&&el.clientWidth>1&&!(el instanceof HTMLInputElement||el instanceof HTMLSelectElement)
      &&!['auto','scroll'].includes(getComputedStyle(el).overflowX)&&getComputedStyle(el).textOverflow!=='ellipsis')problems.push('text width '+name)
  }
  return [...new Set(problems)]
}"""

async def review(files, jobs, workers, force):
    errors = {}
    pending = asyncio.Queue()
    for job in jobs:
        if force or not job[3].exists():
            pending.put_nowait(job)
    total = pending.qsize()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        async def worker():
            page = await browser.new_page()
            current = None
            script_errors = []
            page.on('pageerror', lambda error: script_errors.append(str(error)))
            while not pending.empty():
                path, size, theme, save = pending.get_nowait()
                if current != (size,theme):
                    width,height=map(int,size.split('x'))
                    await page.set_viewport_size({'width':width,'height':height})
                    await page.emulate_media(color_scheme=theme)
                    current=(size,theme)
                script_errors.clear()
                try:
                    await page.goto(path.resolve().as_uri()+'?theme='+theme+'&chrome=0')
                    issues = await page.evaluate(AUDIT)
                    await page.screenshot(path=save,full_page=True,animations='disabled')
                    if issues or script_errors:
                        errors[save.name]=issues+script_errors
                except Exception as exc:
                    errors[save.name]=[str(exc)[:300]]
                if pending.qsize()%100==0:
                    print(total-pending.qsize(), '/', total, len(errors), 'flagged',flush=True)
            await page.close()
        await asyncio.gather(*(worker() for _ in range(workers)))
        await browser.close()
    return errors

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--only',nargs='+',default=[])
    parser.add_argument('--states',nargs='+',default=[],help='Limit to screen/state pairs')
    parser.add_argument('--workers',type=int,default=5)
    parser.add_argument('--force',action='store_true')
    parser.add_argument('--name',default='audit')
    args=parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    files=[p for p in collect(ROOT,None) if (not args.only or p.parent.name in args.only)
           and (not args.states or p.parent.name+'/'+p.stem in args.states)]
    if not files:raise SystemExit('No matching pages')
    jobs=[(p,v,t,OUT/target_name(ROOT,p,v,t)) for v in DEFAULT_VIEWPORTS for t in DEFAULT_THEMES for p in files]
    errors=asyncio.run(review(files,jobs,args.workers,args.force))
    (OUT.parent/(args.name+'.json')).write_text(json.dumps(errors,indent=2),encoding='utf8')
    all_jobs=[(p,v,t,OUT/target_name(ROOT,p,v,t)) for p in collect(ROOT,None) for v in DEFAULT_VIEWPORTS for t in DEFAULT_THEMES if (OUT/target_name(ROOT,p,v,t)).exists()]
    write_contact_sheet(OUT,all_jobs,ROOT)
    print(len(all_jobs),'screenshots. Flagged',len(errors))
    if errors:raise SystemExit(1)
