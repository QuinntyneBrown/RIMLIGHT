// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

const eventTickTolerance = 12;
const duplicateTickTolerance = 45;
const eventHistoryTicks = 240;
class EventJournal {
  entries = [];
  byHash = new Map();
  run = 0;
  base = 0;
  settled = false;
  beginRun(base) {
    this.run++;
    this.base = base;
    if (this.entries.length && this.entries[0].tick < base - eventHistoryTicks) {
      this.entries = this.entries.filter(item28 => item28.tick >= base - eventHistoryTicks);
      this.byHash = new Map(this.entries.map(item28 => [item28.hash, item28]));
    }
  }
  claim(hash, event) {
    const value4 = this.exact(hash, event);
    if (value4) {
      value4.run = this.run;
    }
  }
  known(hash, event) {
    const value4 = this.exact(hash, event);
    if (value4) {
      value4.run = this.run;
      return true;
    }
    const value5 = this.nearest(event, value6 => value6.run !== this.run && !(value6.confirmed && value6.tick <= this.base));
    if (value5) {
      value5.run = this.run;
      return true;
    }
    return false;
  }
  confirm(hash, event) {
    const value4 = this.exact(hash, event) ?? this.nearest(event, value5 => !value5.confirmed);
    this.settled = !!value4 && !value4.confirmed;
    if (value4) {
      if (!value4.confirmed) {
        value4.confirmed = true;
        value4.tick = event.tick;
        this.byHash.set(hash, value4);
      }
      return true;
    }
    return false;
  }
  add(hash, event, confirmed) {
    const event2 = {
      hash,
      type: event.type,
      a: event.a,
      tick: event.tick,
      confirmed,
      run: this.run
    };
    this.entries.push(event2);
    this.byHash.set(hash, event2);
  }
  exact(hash, event) {
    const value4 = this.byHash.get(hash);
    if (value4 && Math.abs(value4.tick - event.tick) <= duplicateTickTolerance) {
      return value4;
    }
    return undefined;
  }
  nearest(event, matches) {
    let result2 = null;
    let result3 = eventTickTolerance + 1;
    for (let index16 = this.entries.length - 1; index16 >= 0; index16--) {
      const event2 = this.entries[index16];
      const value4 = Math.abs(event2.tick - event.tick);
      if (value4 < result3 && event2.type === event.type && event2.a === event.a && matches(event2)) {
        result2 = event2;
        result3 = value4;
      }
    }
    return result2;
  }
}

export { EventJournal }
