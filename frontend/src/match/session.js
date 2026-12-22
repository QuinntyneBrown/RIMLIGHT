// Fixed-step local session. See issues 038.

import { copyState, createMatchState } from './state.js'
import { neutralCommand, tickSeconds } from '../catalog/rules.js'
import { normalizeCommand } from './commands.js'
import { advanceTick } from './tick.js'
import { interpolateState } from '../online/client/interpolate.js'

// Cap a local frame at five ticks and discard excess simulation time while spreading input samples over the full elapsed interval.
const maxCatchUpTicks = 5;
// Use a tolerance of 0.0001 for tick boundaries, input sample offsets and frame alignment so rounding near a boundary does not trigger an extra step.
const tickTolerance = 1e-4;
// Limit the correction for frame alignment to one percent of the frame’s capped tick count.
const driftCorrection = .01;
// For frames close to a whole number of ticks or an integer subdivision of one tick, return the excess lead above the preceding interval boundary, treating values just below the next boundary as aligned.
function snapRemainder(ticks, remainder) {
  const intervalTicks = ticks > .75 ? 1 : 1 / Math.round(1 / ticks);
  const intervalError = ticks / intervalTicks - Math.round(ticks / intervalTicks);
  if (!(Math.abs(intervalError) < tickTolerance)) {
    return 0;
  }
  const remainderTicks = remainder % intervalTicks;
  if (intervalTicks - remainderTicks < tickTolerance) {
    return 0;
  }
  return remainderTicks;
}
// Clear the reused event list before checking for pause and, when running, sample inputs from oldest to newest for up to five 60 Hz steps, saving each pre-step state for interpolation into a separate view.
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
    advance(elapsedSeconds, readInput) {
      events.length = 0;
      if (paused) {
        return events;
      }
      const frameTicks = Math.min(elapsedSeconds / tickSeconds, maxCatchUpTicks);
      const sampleIntervalMs = frameTicks > 0 ? elapsedSeconds * 1e3 / frameTicks : 0;
      let remainingTicks = frameTicks - remainder;
      for (; remainingTicks > tickTolerance; remainingTicks--) {
        const value = (Math.ceil(remainingTicks - tickTolerance) - 1) * sampleIntervalMs;
        for (const localSlot of localSlots) {
          commands[localSlot] = normalizeCommand(readInput(localSlot, value));
        }
        copyState(current, previous);
        advanceTick(current, config, commands, events);
      }
      remainder = Math.max(0, -remainingTicks);
      if (remainder > 0 && frameTicks > 0) {
        remainder -= Math.min(snapRemainder(frameTicks, remainder), driftCorrection * frameTicks);
      }
      interpolateState(previous, current, 1 - remainder, view);
      return events;
    },
    setPaused(shouldPause) {
      paused = shouldPause;
      return true;
    },
    dispose() {}
  };
}

export { createLocalSession }
