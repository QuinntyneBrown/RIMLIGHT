// Loading pages and progress store. See issues 095, 091.

import { jsx } from 'preact/jsx-runtime'
import { classNames } from '../shared/styles.js'

// Round the progress fraction to the nearest tenth to choose how many of the ten decorative lamps to light.
function ProgressLamps(props) {
  const litCount = Math.round(props.k * 10);
  return jsx("div", {
    class: classNames("lamps", props.class),
    "aria-hidden": "true",
    children: Array.from({
      length: 10
    }, (first, second) => jsx("i", {
      class: second < litCount ? "on" : ""
    }, second))
  });
}
// Start with the first load pending and notify a snapshot of subscribers after merging each partial loading state update.
class LoadingStore {
  s = {
    on: false,
    p: 0,
    label: "",
    first: true,
    court: null
  };
  subs = new Set();
  on(listener) {
    this.subs.add(listener);
    return () => {
      this.subs.delete(listener);
    };
  }
  set(patch) {
    this.s = {
      ...this.s,
      ...patch
    };
    for (const item28 of [...this.subs]) {
      item28();
    }
  }
}

export { LoadingStore, ProgressLamps }
