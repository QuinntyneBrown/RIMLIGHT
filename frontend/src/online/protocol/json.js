// Compatibility checks, errors, timing and message validation. See issues 110.

function readRoomJSON(payload) {
  if (typeof payload != "string") {
    return payload;
  }
  if (payload.length > 2e5) {
    return null;
  }
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

export { readRoomJSON }
