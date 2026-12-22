// Compatibility checks, errors, timing and message validation. See issues 110.

class RoomConnectionError extends Error {
  constructor(reason, message) {
    super(message);
    this.why = reason;
  }
}
function withRoomTimeout(promise, delayMs, schedule, onTimeout) {
  return new Promise((callback, callback2) => {
    const callback3 = schedule(delayMs, () => {
      try {
        callback(onTimeout());
      } catch (error) {
        callback2(error);
      }
    });
    promise.then(value => {
      callback3();
      callback(value);
    }, value => {
      callback3();
      callback2(value);
    });
  });
}
const scheduleTimeout = (delayMs, callback) => {
  const value = setTimeout(callback, delayMs);
  return () => clearTimeout(value);
};

export { RoomConnectionError, scheduleTimeout, withRoomTimeout }
