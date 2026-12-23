// Simulate unavailable hardware and interrupted boot without altering the export.
export async function startup({ open, capture }) {
  const states = [
    ['splash', 'Splash', 'Hold the module request to see the static loading artwork.'],
    ['webgl', 'WebGL unavailable', 'Fail the WebGL 2 probe.'],
    ['constructor', 'Startup failure', 'Allow the probe but fail canvas creation.'],
    ['boot', 'Crew loading', 'Hold the preparation progress callback at 50%.'],
    ['failure', 'Loading failure', 'Reject preparation after constructing the renderer.'],
    ['context', 'Graphics reset', 'Dispatch the WebGL context loss event.'],
  ]
  for (const [id, title, detail] of states) {
    const page = await open({
      wait: id === 'splash' ? '.splash' : id === 'boot' ? '.boot' : '#stop',
      before: async (page) => {
        if (id === 'splash') await page.route('**/assets/index-*.js', (r) => r.abort())
        await page.addInitScript((id) => {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            if (type === 'webgl2' && (id === 'webgl' || (id === 'constructor' && this.id === 'game')))
              return null
            return get.call(this, type, ...args)
          }
          Object.defineProperty(window, 'app', {
            configurable: true,
            set(app) {
              Object.defineProperty(window, 'app', { value: app })
              app.frame = () => {}
              app.stage.prepare = async (report) => {
                if (id === 'failure') throw Error('Boot fixture')
                if (id === 'context')
                  document
                    .querySelector('#game')
                    .dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
                report(0.5, 'Waking up the crews')
                return new Promise(() => {})
              }
            },
          })
        }, id)
      },
    })
    try {
      await capture(page, 'start-' + id, title, 'Browser fixture. ' + detail)
    } finally {
      await page.close()
    }
  }
}
