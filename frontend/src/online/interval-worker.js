// A new pace replaces the previous interval. Zero suspends the clock.
let interval
self.onmessage = ({data:intervalMs}) => {
  clearInterval(interval)
  if(intervalMs)interval = setInterval(()=>self.postMessage(0),intervalMs)
}
