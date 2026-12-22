// Individual style, gestures, samples and blending. See issues 065.

import { athleteActions } from '../catalog/rules.js'
import { getMotion } from '../motion/load.js'

const repeatWeights = [.03, .15, .35, .6, .8];
const moveHistorySize = 64;
class ActionChooser {
  move = null;
  list = null;
  only = -1;
  seq = -1;
  made = [];
  reset() {
    this.list = null;
    this.seq = -1;
    this.move = null;
  }
  choose(list, athlete, z, w) {
    if (list === this.list && athlete.actSeq === this.seq) {
      return this.move;
    }
    this.list = list;
    this.seq = athlete.actSeq;
    if (!list) {
      return this.move = null;
    }
    if (list.length === 1) {
      return this.move = list[0];
    }
    if (this.only >= 0) {
      return this.move = list[this.only % list.length];
    }
    const value4 = this.made.find(item28 => item28.seq === athlete.actSeq && item28.list === list);
    const value5 = !value4 && athlete.act === athleteActions.Dunk && athlete.actK >= 0 ? this.made.find(item28 => item28.seq === athlete.actSeq) : undefined;
    this.move = value4 ? value4.move : value5 ? list[value5.list.indexOf(value5.move) % list.length] : this.pick(list, z, w);
    if (!value4) {
      this.made.unshift({
        seq: athlete.actSeq,
        list,
        move: this.move
      });
      this.made.length = Math.min(this.made.length, moveHistorySize);
    }
    return this.move;
  }
  pick(items, y, z) {
    const items2 = this.made.filter(item28 => item28.list === items).slice(0, repeatWeights.length).map(item28 => item28.move);
    const items3 = items.map(item28 => {
      const value4 = items2.indexOf(item28);
      if (item28.take && !getMotion()?.acts.has(item28.take.id)) {
        return 0;
      }
      return Math.max(0, item28.suits ? item28.suits(y, z) : 1) * (value4 < 0 ? 1 : repeatWeights[value4]);
    });
    let result2 = y.u * items3.reduce((first, second) => first + second, 0);
    for (let index16 = 0; index16 < items.length; index16++) {
      if (items3[index16] > 0 && (result2 -= items3[index16]) < 0) {
        return items[index16];
      }
    }
    return items[0];
  }
}

export { ActionChooser }
