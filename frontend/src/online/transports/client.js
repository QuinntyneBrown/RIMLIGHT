// Carrier discovery and stored room return state. See issues 111, 119.

import { RoomClient } from '../client/connection.js'
import { discoverRoomCarrier, randomRoomWord, roomNow } from './discovery.js'
import { scheduleTimeout } from '../protocol/timeouts.js'
import { roomVisitStorage } from '../client/visit.js'

// Build the room client with browser timing, randomness, carrier discovery and saved-room storage, applying caller overrides last.
function createRoomClient(overrides = {}) {
  return new RoomClient({
    now: roomNow,
    random: randomRoomWord,
    after: scheduleTimeout,
    find: discoverRoomCarrier,
    note: roomVisitStorage,
    ...overrides
  });
}

export { createRoomClient }
