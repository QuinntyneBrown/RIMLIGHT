// Fixed-step local session. See issues 038.

import { copyState, createMatchState } from './state.js'
import { neutralCommand, tickSeconds } from '../catalog/rules.js'
import { normalizeCommand } from './commands.js'
import { advanceTick } from './tick.js'
import { interpolateState } from '../online/client/interpolate.js'

const maxCatchUpTicks = 5;
const tickTolerance = 1e-4;
const driftCorrection = .01;
function snapRemainder(ticks, remainder) {
  const value = ticks > .75 ? 1 : 1 / Math.round(1 / ticks);
  const value2 = ticks / value - Math.round(ticks / value);
  if (!(Math.abs(value2) < tickTolerance)) {
    return 0;
  }
  const value3 = remainder % value;
  if (value - value3 < tickTolerance) {
    return 0;
  }
  return value3;
}
function createLocalSession(config, localSlots) {
  const current = createMatchState(config);
  const previous = copyState(current);
  const view = copyState(current);
  const commands = config.slots.map(() => ({
    ...neutralCommand
  }));
  const events = [];
  let remainder = 0;
  let paused = false;
  return {
    cfg: config,
    localSlots,
    view,
    online: false,
    ping: 0,
    advance(first, callback) {
      events.length = 0;
      if (paused) {
        return events;
      }
      const minValue = Math.min(first / tickSeconds, maxCatchUpTicks);
      const value = minValue > 0 ? first * 1e3 / minValue : 0;
      let result = minValue - remainder;
      for (; result > tickTolerance; result--) {
        const value2 = (Math.ceil(result - tickTolerance) - 1) * value;
        for (const localSlot of localSlots) {
          commands[localSlot] = normalizeCommand(callback(localSlot, value2));
        }
        copyState(current, previous);
        advanceTick(current, config, commands, events);
      }
      remainder = Math.max(0, -result);
      if (remainder > 0 && minValue > 0) {
        remainder -= Math.min(snapRemainder(minValue, remainder), driftCorrection * minValue);
      }
      interpolateState(previous, current, 1 - remainder, view);
      return events;
    },
    setPaused(value) {
      paused = value;
      return true;
    },
    dispose() {}
  };
}

export { createLocalSession }
