// Keep host ticks running independently of display refresh. Issue 117.
export function createTimer(onTick) {
  let intervalMs = 0
  let worker = null
  let fallbackIntervalId
  function applyInterval() {
    clearInterval(fallbackIntervalId)
    if (worker) worker.postMessage(intervalMs)
    else if (intervalMs) fallbackIntervalId = setInterval(onTick,intervalMs)
  }
  try {
    worker = new Worker(new URL('./interval-worker.js', import.meta.url),{type:'module',name:'rimlight-host-clock'})
    worker.onmessage = onTick
    worker.onerror = () => {
      worker?.terminate()
      worker = null
      applyInterval()
    }
  } catch {
    // Construction can fail when a browser policy prevents workers.
    worker = null
  }
  return {
    pace(nextIntervalMs) {
      intervalMs = nextIntervalMs
      applyInterval()
    },
    stop() {
      intervalMs = 0
      worker?.terminate()
      worker = null
      clearInterval(fallbackIntervalId)
    },
  }
}
