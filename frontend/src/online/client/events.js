// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

const eventTickTolerance = 12;
const duplicateTickTolerance = 45;
const eventHistoryTicks = 240;
// Reserve hash matches within 45 ticks before matching eligible events by type and actor within 12 ticks, so resimulation and first confirmation of an already shown event do not replay its effects.
class EventJournal {
  entries = [];
  byHash = new Map();
  run = 0;
  base = 0;
  settled = false;
  beginRun(baseTick) {
    this.run++;
    this.base = baseTick;
    if (this.entries.length && this.entries[0].tick < baseTick - eventHistoryTicks) {
      this.entries = this.entries.filter(item26 => item26.tick >= baseTick - eventHistoryTicks);
      this.byHash = new Map(this.entries.map(item26 => [item26.hash, item26]));
    }
  }
  claim(hash, event) {
    const exactEntry = this.exact(hash, event);
    if (exactEntry) {
      exactEntry.run = this.run;
    }
  }
  known(hash, event) {
    const exactEntry = this.exact(hash, event);
    if (exactEntry) {
      exactEntry.run = this.run;
      return true;
    }
    const priorRunEntry = this.nearest(event, value4 => value4.run !== this.run && !(value4.confirmed && value4.tick <= this.base));
    if (priorRunEntry) {
      priorRunEntry.run = this.run;
      return true;
    }
    return false;
  }
  confirm(hash, event) {
    const matchedEntry = this.exact(hash, event) ?? this.nearest(event, value4 => !value4.confirmed);
    this.settled = !!matchedEntry && !matchedEntry.confirmed;
    if (matchedEntry) {
      if (!matchedEntry.confirmed) {
        matchedEntry.confirmed = true;
        matchedEntry.tick = event.tick;
        this.byHash.set(hash, matchedEntry);
      }
      return true;
    }
    return false;
  }
  add(hash, event, confirmed) {
    const entry = {
      hash,
      type: event.type,
      a: event.a,
      tick: event.tick,
      confirmed,
      run: this.run
    };
    this.entries.push(entry);
    this.byHash.set(hash, entry);
  }
  exact(hash, event) {
    const entry = this.byHash.get(hash);
    if (entry && Math.abs(entry.tick - event.tick) <= duplicateTickTolerance) {
      return entry;
    }
    return undefined;
  }
  nearest(event, matches) {
    let nearestEntry = null;
    let bestDistanceTicks = eventTickTolerance + 1;
    for (let index16 = this.entries.length - 1; index16 >= 0; index16--) {
      const event2 = this.entries[index16];
      const value4 = Math.abs(event2.tick - event.tick);
      if (value4 < bestDistanceTicks && event2.type === event.type && event2.a === event.a && matches(event2)) {
        nearestEntry = event2;
        bestDistanceTicks = value4;
      }
    }
    return nearestEntry;
  }
}

export { EventJournal }
