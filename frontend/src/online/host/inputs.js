// Feed buffer and page-host simulation. See issues 117.

import { extraFramesPerSlot, feedRingSize, maxHeldInputTicks } from './timing.js'
import { neutralCommand } from '../../catalog/rules.js'

// Buffer one slot's frames by tick, repeat the last frame across short gaps and apply any previously unused button bits from late frames to the next sample only.
class HostInputBuffer {
  ticks = new Int32Array(feedRingSize).fill(-1);
  frames = Array.from({
    length: feedRingSize
  }, () => ({
    ...neutralCommand
  }));
  used = new Uint16Array(feedRingSize);
  last = {
    ...neutralCommand
  };
  late = 0;
  gap = 0;
  touched = 0;
  now = {
    ...neutralCommand
  };
  put(tick, command, currentTick) {
    const ringIndex = tick % feedRingSize;
    if (tick > currentTick) {
      this.ticks[ringIndex] = tick;
      Object.assign(this.frames[ringIndex], command);
    } else {
      if (currentTick - tick < feedRingSize) {
        this.late |= command.buttons & ~this.used[ringIndex];
      }
    }
  }
  take(tick) {
    const ringIndex = tick % feedRingSize;
    if (this.ticks[ringIndex] === tick) {
      Object.assign(this.last, this.frames[ringIndex]);
      this.gap = 0;
    } else {
      if (++this.gap > maxHeldInputTicks) {
        Object.assign(this.last, neutralCommand);
      }
    }
    Object.assign(this.now, this.last);
    this.now.buttons |= this.late;
    this.late = 0;
    this.used[ringIndex] = this.now.buttons;
    if (this.now.mx || this.now.mz || this.now.buttons) {
      this.touched = tick;
    }
  }
  ahead(tick) {
    const frames = [];
    for (let index16 = tick + 1; index16 <= tick + extraFramesPerSlot && this.ticks[index16 % feedRingSize] === index16; index16++) {
      frames.push(this.frames[index16 % feedRingSize]);
    }
    return frames;
  }
}

export { HostInputBuffer }
