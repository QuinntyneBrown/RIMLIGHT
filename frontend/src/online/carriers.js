// Carrier discovery and stored room return state. See issues 111, 119.

import { protocolHelper2 } from './protocol.js'
import { createTimer } from './timer.js'
import { createPageCarrier } from './presence.js'
import { createWebSocketCarrier } from './socket.js'
import { RoomClient } from './connection.js'

// Limit each caller's wait for the page capability to 4000 ms before allowing carrier discovery to continue.
const pageRoomTimeoutMs = 4e3;
const carriersText1 = "rimlight.room";
const carriersHelper1 = () => performance.now();
const carriersHelper2 = () => crypto.getRandomValues(new Uint32Array(1))[0];
// Supply the page carrier with a monotonic millisecond clock, random unsigned 32-bit values, cancellable timeouts and a ticker factory.
const pageCarrierEnvironment = {
  now: carriersHelper1,
  random: carriersHelper2,
  after: protocolHelper2,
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
  pageRoomPromise ??= Promise.resolve(pageBridge.use("room")).then(value => value || null).catch(() => null).then(value => {
    if (!value) {
      pageRoomPromise = null;
    }
    return value;
  });
  return Promise.race([pageRoomPromise, new Promise(callback => setTimeout(() => callback(null), pageRoomTimeoutMs))]);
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
  const socketCarrier = createWebSocketCarrier(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`, protocolHelper2);
  try {
    await socketCarrier.rooms();
    return socketCarrier;
  } catch {
    return null;
  }
}
let carriersValue1 = null;
const carriersSettings1 = {
  read() {
    try {
      return sessionStorage.getItem(carriersText1);
    } catch {
      return carriersValue1;
    }
  },
  write(value) {
    carriersValue1 = value;
    try {
      if (value === null) {
        sessionStorage.removeItem(carriersText1);
      } else {
        sessionStorage.setItem(carriersText1, value);
      }
    } catch {}
  }
};
// Build the room client with browser timing, randomness, carrier discovery and saved-room storage, applying caller overrides last.
function createRoomClient(overrides = {}) {
  return new RoomClient({
    now: carriersHelper1,
    random: carriersHelper2,
    after: protocolHelper2,
    find: discoverRoomCarrier,
    note: carriersSettings1,
    ...overrides
  });
}

export { createRoomClient }
