// Feed buffer and page-host simulation. See issues 117.

import { extraFramesPerSlot, feedRingSize, maxHeldInputTicks } from './timing.js'
import { neutralCommand } from '../../catalog/rules.js'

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
    const value4 = tick % feedRingSize;
    if (tick > currentTick) {
      this.ticks[value4] = tick;
      Object.assign(this.frames[value4], command);
    } else {
      if (currentTick - tick < feedRingSize) {
        this.late |= command.buttons & ~this.used[value4];
      }
    }
  }
  take(tick) {
    const value4 = tick % feedRingSize;
    if (this.ticks[value4] === tick) {
      Object.assign(this.last, this.frames[value4]);
      this.gap = 0;
    } else {
      if (++this.gap > maxHeldInputTicks) {
        Object.assign(this.last, neutralCommand);
      }
    }
    Object.assign(this.now, this.last);
    this.now.buttons |= this.late;
    this.late = 0;
    this.used[value4] = this.now.buttons;
    if (this.now.mx || this.now.mz || this.now.buttons) {
      this.touched = tick;
    }
  }
  ahead(tick) {
    const items = [];
    for (let index16 = tick + 1; index16 <= tick + extraFramesPerSlot && this.ticks[index16 % feedRingSize] === index16; index16++) {
      items.push(this.frames[index16 % feedRingSize]);
    }
    return items;
  }
}

export { HostInputBuffer }
