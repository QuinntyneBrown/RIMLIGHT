// One UI tree per host. The application owns its input router, canvas and audio engine.
// A menu remount must only release the listeners and layers that belong to the old UI.
const mounted = new WeakMap()

export function beginMount(host) {
  mounted.get(host)?.dispose()
  const listeners = new AbortController()
  const cleanups = []

  function dispose() {
    if (listeners.signal.aborted) return
    mounted.delete(host)
    listeners.abort()
    for (const cleanup of cleanups.reverse()) cleanup()
    cleanups.length = 0
    host.classList.remove('at-settings', 'touch', 'calm', 'rl', 'm-root')
  }

  const lifetime = {
    dispose,
    listen(type, listener, options) {
      window.addEventListener(type, listener, { ...options, signal: listeners.signal })
    },
    release(callback) {
      cleanups.push(callback)
    },
  }
  mounted.set(host, lifetime)
  return lifetime
}
