// Carrier discovery and stored room return state. See issues 111, 119.

import { roomStorageKey } from '../transports/discovery.js'

// Keep the latest serialized visit or null in this page so a failed storage read can still reflect a save or leave.
let lastRoomNote = null;
// Update memory before attempting a storage write or removal and read from memory only when session storage throws.
const roomVisitStorage = {
  read() {
    try {
      return sessionStorage.getItem(roomStorageKey);
    } catch {
      return lastRoomNote;
    }
  },
  write(serializedVisit) {
    lastRoomNote = serializedVisit;
    try {
      if (serializedVisit === null) {
        sessionStorage.removeItem(roomStorageKey);
      } else {
        sessionStorage.setItem(roomStorageKey, serializedVisit);
      }
    } catch {}
  }
};

export { roomVisitStorage }
