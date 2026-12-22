// Carrier discovery and stored room return state. See issues 111, 119.

import { roomStorageKey } from '../transports/discovery.js'

let lastRoomNote = null;
const roomVisitStorage = {
  read() {
    try {
      return sessionStorage.getItem(roomStorageKey);
    } catch {
      return lastRoomNote;
    }
  },
  write(value) {
    lastRoomNote = value;
    try {
      if (value === null) {
        sessionStorage.removeItem(roomStorageKey);
      } else {
        sessionStorage.setItem(roomStorageKey, value);
      }
    } catch {}
  }
};

export { roomVisitStorage }
