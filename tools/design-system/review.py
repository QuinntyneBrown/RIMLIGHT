"""Run the local documentation through Chromium and inspect every page in both themes."""
import argparse
import asyncio
from collections import Counter
import json
from pathlib import Path
import re
from playwright.async_api import async_playwright

ROOT = Path('docs/design-system').resolve()
CAPTURES = ROOT / '.cache/shots'
PAGES = [ROOT / 'index.html', *sorted(ROOT.glob('foundations/*.html')),
         *sorted(ROOT.glob('components/*.html')), *sorted(ROOT.glob('patterns/*.html'))]
SIZES = [(360, 800), (768, 1024), (1280, 800)]

AUDIT = """async () => {
  await document.fonts.ready
  await Promise.all([...document.images].map(image=>image.decode().catch(()=>{})))
  const errors = []
  const ids = new Set()
  const main = document.querySelector('main')
  if (document.documentElement.scrollWidth > innerWidth+1) errors.push('Page overflow')
  for(const node of document.querySelectorAll('[id]')){
    if(ids.has(node.id))errors.push('Duplicate ID '+node.id)
    ids.add(node.id)
  }
  for(const node of document.querySelectorAll('[for],[aria-labelledby],[aria-controls],[aria-describedby]')){
    for(const attr of ['for','aria-labelledby','aria-controls','aria-describedby']){
      for(const id of (node.getAttribute(attr)||'').split(/\\s+/)){
        if(id&&!document.getElementById(id))errors.push('Missing ID '+id)
      }
    }
  }
  for(const el of main.querySelectorAll('[data-contrast]')){
    if(el.dataset.pass!=='true')errors.push(el.dataset.contrast+' '+el.textContent)
  }
  for(const el of main.querySelectorAll('[data-token],[data-value]')){
    if(el.textContent==='(unset)')errors.push('Unresolved '+(el.dataset.token||el.dataset.value))
  }
  for(const image of document.images)if(!image.naturalWidth)errors.push('Missing art '+image.src)
  for(const el of main.querySelectorAll('button, a, h1, h2, h3, label, input, select, textarea, summary, .ds-example, .ds-section, .ds-hero')){
    if(!el.offsetWidth || el.closest('[hidden],.sr-only,.visually-hidden,dialog:not([open])'))continue
    const r=el.getBoundingClientRect()
    if(r.width<2)continue
    if(r.left<-2||r.right>innerWidth+2){
      let parent=el.parentElement
      while(parent && !['auto','scroll'].includes(getComputedStyle(parent).overflowX))parent=parent.parentElement
      if(!parent)errors.push('Outside '+el.tagName+' '+el.className)
    }
    if(el.clientWidth>1&&el.scrollWidth>el.clientWidth+3&&el.matches('h1,h2,h3,button,a,summary')&&!['auto','scroll'].includes(getComputedStyle(el).overflowX))
      errors.push('Clipped '+el.tagName+' '+el.className+' '+el.textContent.trim().slice(0,22))
  }
  return [...new Set(errors)]
}"""


async def main(args):
    CAPTURES.mkdir(parents=True, exist_ok=True)
    tokens = re.findall(r'(--[\w-]+)\s*:', re.sub(r'/\*.*?\*/', '', (ROOT/'tokens/tokens.css').read_text('utf8'),flags=re.S))
    listed = Counter(t for path in PAGES if path.parent.name=='foundations'
                     for t in re.findall(r'data-token="([^"]+)"',path.read_text('utf8')))
    assert listed == Counter(set(tokens)), "Foundation token inventory has gaps or duplicates"
    exported = json.loads((ROOT/'tokens/tokens.json').read_text('utf8'))
    assert set(re.findall(r'"css": "(--[\w-]+)"',json.dumps(exported))) == set(tokens)
    pages = [p for p in PAGES if not args.only or p.stem in args.only]
    assert pages
    tasks = asyncio.Queue()
    for w,h in SIZES:
        for t in ('light','dark'):
            for p in pages:
                tasks.put_nowait((p,w,h,t))
    total = tasks.qsize()
    problems = {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()

        async def worker():
            page = await browser.new_page()
            js = []
            page.on('pageerror', lambda error: js.append(str(error)))
            while not tasks.empty():
                path,w,h,theme=tasks.get_nowait()
                key=f'{path.parent.name}__{path.stem}--{w}--{theme}'
                js.clear()
                await page.set_viewport_size({'width':w,'height':h})
                await page.emulate_media(color_scheme=theme)
                await page.goto(path.as_uri()+'?theme='+theme)
                errors = await page.evaluate(AUDIT)
                if not args.check_only:
                    await page.screenshot(path=CAPTURES/(key+'.png'), full_page=True, animations='disabled')
                if js or errors:
                    problems[key]=js+errors
                if tasks.qsize()%50==0:
                    print(total-tasks.qsize(), '/', total, len(problems), 'flagged',flush=True)
            await page.close()

        await asyncio.gather(*(worker() for _ in range(args.workers)))
        await browser.close()
    (CAPTURES.parent/(args.name+'.json')).write_text(json.dumps(problems,indent=2),encoding='utf8')
    print(len(pages),'pages,',len(listed),'tokens,',total,'renders,',len(problems),'flagged')
    if problems:
        raise SystemExit(1)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--only',nargs='+')
    parser.add_argument('--workers',type=int,default=4)
    parser.add_argument('--name',default='audit')
    parser.add_argument('--check-only',action='store_true')
    asyncio.run(main(parser.parse_args()))
