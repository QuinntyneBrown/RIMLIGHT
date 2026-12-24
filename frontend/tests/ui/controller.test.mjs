// Traces to: L2-002, L2-056, L2-073
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {dev,launch,press} from '../support/browser.mjs'
import {menuPage,control,route,frames,select,toMenu} from '../support/menus.mjs'

const xbox={index:0,id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
  mapping:'standard',connected:true,buttons:Array(18).fill(0),axes:[0,0,0,0]}
const connect=async(page,down=[])=>{
  await page.evaluate(([pad,down])=>{for(const i of down)pad.buttons[i]=1;pads[0]=pad},[xbox,down])
  await frames(page)
}
const hold=async(page,index,value=1)=>{
  await page.evaluate(([i,v])=>{pads[0].buttons[i]=v},[index,value])
  await frames(page)
}
const tap=async(page,index)=>{await hold(page,index);await hold(page,index,0)}
const push=async(page,axis,value)=>{
  await page.evaluate(([i,v])=>{pads[0].axes[i]=v},[axis,value])
  await frames(page)
}
const here=page=>page.evaluate(()=>app.ui.ctx.nav.route.name)
const lesson=page=>page.locator('.pad-lesson').innerText()
const tried=async page=>Number(/(\d+) of 17/.exec(await page.locator('.pad-progress').innerText())[1])

test('133 — the menu opens a pad diagram that lights, explains and counts every control',async t=>{
  const {page,errors}=await menuPage(await launch(t),await dev(t))
  await toMenu(page)
  await connect(page)
  await select(page,'controller')
  assert.equal(await here(page),'controller')
  assert.match(await page.locator('.pad-screen').innerText(),/Xbox Wireless Controller/)
  assert.equal(await page.locator('.pad-label').count(),17)
  assert.equal(await tried(page),0)
  const expected=[[0,/^A[\s\S]*pass[\s\S]*switch/i],[1,/^B[\s\S]*trick[\s\S]*steal/i],[2,/^X[\s\S]*shoot[\s\S]*block/i],
    [3,/^Y[\s\S]*lob[\s\S]*shove/i],[4,/^LB[\s\S]*next special/i],[5,/^RB[\s\S]*special/i],[6,/^LT[\s\S]*shield/i],
    [7,/^RT[\s\S]*turbo/i],[8,/^View[\s\S]*box score/i],[9,/^Menu[\s\S]*pause/i],[11,/^R[\s\S]*right stick click[\s\S]*pump fake/i],
    [12,/show off/i],[13,/camera/i],[14,/teammate one/i],[15,/teammate two/i]]
  for(const [i,[button,pattern]] of expected.entries()){
    await hold(page,button)
    assert.match(await lesson(page),pattern,'Pad'+button)
    assert.equal(await page.locator('.pad-label.lit').count(),1)
    await hold(page,button,0)
    assert.equal(await page.locator('.pad-label.lit').count(),0)
    assert.equal(await tried(page),i+1)
    assert.equal(await here(page),'controller')
  }
  await tap(page,0)
  assert.equal(await tried(page),15,'A second press does not count again')
  await push(page,0,-1)
  assert.match(await lesson(page),/move/i)
  await push(page,0,0)
  await push(page,2,1)
  assert.match(await lesson(page),/flick/i)
  await push(page,2,0)
  assert.equal(await tried(page),17)
  assert.match(await page.locator('.pad-progress').innerText(),/know this pad/i)
  // Share belongs to the computer. Explain it without counting it.
  await tap(page,17)
  assert.match(await lesson(page),/share/i)
  assert.equal(await tried(page),17)
  await tap(page,9)
  assert.equal(await here(page),'controller')
  await hold(page,9)
  await page.waitForFunction(()=>app.ui.ctx.nav.route.name==='menu',null,{timeout:3000})
  await frames(page,30)
  assert.equal(await here(page),'menu','A held Menu button does not act on the screen behind')
  assert.deepEqual(errors,[])
})

test('133 — a button held on arrival waits for a fresh press, and labels follow a new binding',async t=>{
  const {page,errors}=await menuPage(await launch(t),await dev(t))
  await route(page,'menu')
  await page.evaluate(()=>{
    const bindings=app.input.getBindings()
    bindings.pad.shoot=['Pad3']
    bindings.pad.lob=['Pad2']
    app.input.setBindings(bindings)
  })
  await connect(page,[0])
  await route(page,'controller')
  await frames(page,5)
  assert.equal(await tried(page),0)
  await hold(page,0,0)
  await tap(page,0)
  assert.equal(await tried(page),1)
  await tap(page,3)
  assert.match(await lesson(page),/^Y[\s\S]*shoot/i)
  assert.match(await control(page,'part:Pad2').innerText(),/lob/i)
  assert.deepEqual(errors,[])
})

test('133 — without a pad the screen explains pairing and stays usable by keyboard, and Show me yields to the pad',async t=>{
  const {page,errors}=await menuPage(await launch(t),await dev(t))
  await route(page,'menu')
  await route(page,'controller')
  assert.match(await lesson(page),/USB-C[\s\S]*Bluetooth/i)
  await control(page,'part:Pad7').hover()
  await frames(page)
  assert.match(await lesson(page),/turbo/i)
  await press(page,'ArrowDown')
  assert.match(await lesson(page),/special/i)
  await select(page,'show')
  const first=await lesson(page)
  await page.waitForFunction(before=>document.querySelector('.pad-lesson').innerText!==before,first,{timeout:6000})
  assert.equal(await page.locator('.pad-label.demo').count(),1)
  assert.equal(await tried(page),0,'A demonstration is not practice')
  await connect(page)
  await tap(page,2)
  assert.equal(await page.locator('.pad-label.demo').count(),0)
  assert.match(await lesson(page),/shoot/i)
  await press(page,'Escape')
  assert.equal(await here(page),'menu')
  assert.deepEqual(errors,[])
})
