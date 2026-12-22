// Carrier discovery and stored room return state. See issues 111, 119.

import { scheduleTimeout, withRoomTimeout } from '../protocol/timeouts.js'
import { createTimer } from '../timer.js'
import { createPageCarrier } from '../page/carrier.js'
import { createWebSocketCarrier } from './socket.js'

// Limit each caller's wait for the page capability to 4000 ms before allowing carrier discovery to continue.
const pageRoomTimeoutMs = 4e3;
const roomStorageKey = "rimlight.room";
const roomNow = () => performance.now();
const randomRoomWord = () => crypto.getRandomValues(new Uint32Array(1))[0];
// Supply the page carrier with a monotonic millisecond clock, random unsigned 32-bit values, cancellable timeouts and a ticker factory.
const pageCarrierEnvironment = {
  now: roomNow,
  random: randomRoomWord,
  after: scheduleTimeout,
  ticker: createTimer
};
// Share the pending or successful room capability across clients and clear the cache when the request rejects or resolves to a falsy value.
let pageRoomPromise = null;
// Return null when the bridge has no use() method and otherwise give each caller four seconds to obtain the shared room capability without cancelling a late request.
function requestPageRoom() {
  const pageBridge = window.claude;
  if (typeof pageBridge?.use != "function") {
    return Promise.resolve(null);
  }
  pageRoomPromise ??= Promise.resolve().then(() => pageBridge.use("room")).then(value => value || null).catch(() => null).then(value => {
    if (!value) {
      pageRoomPromise = null;
    }
    return value;
  });
  return withRoomTimeout(pageRoomPromise, pageRoomTimeoutMs, scheduleTimeout, () => null);
}
// Prefer a page room, then try a same-host list request at /ws using ws for HTTP or wss for HTTPS, returning null for unsupported schemes or a failed request.
async function discoverRoomCarrier() {
  const pageRoom = await requestPageRoom();
  if (pageRoom) {
    return createPageCarrier(pageRoom, pageCarrierEnvironment);
  }
  if (!/^https?:$/.test(location.protocol)) {
    return null;
  }
  const socketCarrier = createWebSocketCarrier(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`, scheduleTimeout);
  try {
    await socketCarrier.rooms();
    return socketCarrier;
  } catch {
    return null;
  }
}

export { discoverRoomCarrier, randomRoomWord, roomNow, roomStorageKey }
