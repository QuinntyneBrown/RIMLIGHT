// Isolate menu behaviour from GPU frame rate. This hook runs before boot in either build.
// App, storage, device routing, event handlers, Preact providers, CSS and focus are real.
import {openPage,waitForText,press} from './browser.mjs'

export async function menuPage(browser,url,{initial,invite='',reject=false,fullscreen=false}={}) {
  const context=await openPage(browser,url,{viewport:{width:1120,height:720},hasTouch:true})
  const {page}=context
  await page.addInitScript(({initial,reject,fullscreen})=>{
    if(initial && !localStorage.getItem('rimlight.profile.v1')){
      localStorage.setItem('rimlight.profile.v1',JSON.stringify(initial))
    }
    if(!fullscreen)Object.defineProperty(document,'fullscreenEnabled',{value:false})
    window.pads=[]
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads})
    Object.defineProperty(window,'app',{configurable:true,set(application){
      Object.defineProperty(window,'app',{configurable:true,value:application})
      const stage=application.stage
      stage.show=()=>{}
      stage.update=()=>{}
      stage.prepare=async()=>{if(reject)throw Error('Stage fixture')}
      application.audio.unlock=()=>{}
      application.audio.playMusic=()=>{}
      // A room rehearsal may never contact an actual relay.
      application.net.probe=async()=>'none'
      window.joins=[]
      application.net.join=async(code,name)=>{
        window.joins.push([code,name])
        throw Error('Offline fixture')
      }
      application.photograph=()=>{}
      window.cues=[]
      application.audio.ui=cue=>window.cues.push(cue)
      // Tests exercise menu ticks without preparing a 3D court. Full boot is tested separately.
      application.frame=()=>{
        application.input.update(1/60)
        application.ui.update(1/60,null)
        requestAnimationFrame(application.frame)
      }
    }})
  },{initial,reject,fullscreen})
  await page.goto(url+'?inspect'+(invite?'#'+invite:''))
  if(reject)await waitForText(page,/Something shorted out/)
  else await ready(page)
  return context
}
export async function ready(page) {
  await waitForText(page,/Hit the breaker/)
  // Software WebGL can spend the first 30 seconds compiling court shaders.
  await page.waitForFunction(()=>window.app&&!document.querySelector('.boot:not(.gone)'),null,{timeout:90000})
}
export async function frames(page,n=3) {
  await page.evaluate(async n=>{
    while(n-->0)await new Promise(requestAnimationFrame)
  },n)
}
export async function route(page,name,params={}) {
  await page.evaluate(([name,params])=>window.app.ui.ctx.nav.go({name,...params}),[name,params])
  await frames(page)
}
export async function toMenu(page) {
  await press(page,'Enter')
  await waitForText(page,/afterhours/)
  await frames(page)
}
export const control = (page,id)=>page.locator('[data-f="'+id+'"]').last()
export async function select(page,id) {
  await control(page,id).click({timeout:4500})
  await frames(page)
}

