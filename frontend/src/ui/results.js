// Result story, statistics and rematch controls. See issues 096, 120.

import { iconsHelper5, iconsHelper6 } from './icons.js'
import { ScoreController1, ScoreController2, ScoreController3, ScoreController4, ScoreController5, scoreHelper13, scoreHelper30, scoreHelper31, scoreHelper34, scoreHelper41, scoreHelper46, scoreHelper9 } from './hud/score.js'
import { commentaryHelper5, commentaryText1 } from './hud/commentary.js'
import { athleteCount, ballModes, matchPhases, teamOf } from '../catalog/rules.js'
import { calloutsHelper6, calloutsValue1 } from './hud/callouts.js'
import { statisticsHelper2, statisticsHelper3, statisticsHelper4, statisticsHelper5 } from './hud/statistics.js'
import { randomUnit } from '../match/math.js'
import { jsx } from 'preact/jsx-runtime'
import { useEffect, useRef, useState } from 'preact/hooks'
import { useRerenderOnChange } from './navigation/focus.js'
import { AthletePortrait, MatchOverlayProvider, pauseHelper12, pauseHelper24, pauseHelper5 } from './pause.js'
import { getCourt } from '../catalog/lookups.js'
import { render } from 'preact'
import resultsSettings4 from '../data/ui/results/resultsSettings4.json' with {type:'json'}

const resultsLimit1 = 396;
const resultsLimit2 = 5;
const resultsLimit3 = 104;
const resultsSettings1 = {
  box: "0 0 44 60",
  cap: "M9 14a13 13 0 0 1 26 0v12a13 13 0 0 1-26 0z",
  grille: "M10 13h24M10 19h24M10 25h24M22 2v36",
  arm: "M5 22v5a17 17 0 0 0 34 0v-5M22 44v9M13 56h18"
};
const resultsHelper1 = items => items.map(([offset, item]) => ({
  ...item,
  offset,
  easing: "steps(1)"
}));
const resultsResult1 = resultsHelper1([[0, {
  transform: "none"
}], [.22, {
  transform: "scale(1.09,.93)"
}], [.4, {
  transform: "scale(.97,1.05) rotate(-3deg)"
}], [.66, {
  transform: "scale(1.06,.95) rotate(2deg)"
}], [.84, {
  transform: "rotate(1deg)"
}]]);
const resultsResult2 = resultsHelper1([[0, {
  opacity: 0
}], [.22, {
  opacity: 1
}], [.4, {
  opacity: .35
}], [.66, {
  opacity: 1
}], [.84, {
  opacity: 0
}]]);
const resultsSettings2 = {
  box: "0 0 700 7",
  d: `M0 0${"l7 7 7-7".repeat(50)}z`
};
const resultsHelper2 = values => 1.7 + .046 * values.length;
let ResultsController1 = class {
  constructor(x, env, field) {
    this.env = env;
    this.field = field;
    this.root = iconsHelper5("mb", x);
    this.pos = new ScoreController4(this.root);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.inner = iconsHelper5("mb-in", this.root);
    const value4 = iconsHelper5("mb-stub", this.inner);
    const value5 = iconsHelper5("mb-mic", value4);
    const value6 = iconsHelper6("svg", {
      viewBox: resultsSettings1.box
    }, value5);
    iconsHelper6("path", {
      class: "mb-cap",
      d: resultsSettings1.cap
    }, value6);
    iconsHelper6("path", {
      class: "mb-grille",
      d: resultsSettings1.grille
    }, value6);
    iconsHelper6("path", {
      class: "mb-arm",
      d: resultsSettings1.arm
    }, value6);
    const value7 = iconsHelper5("mb-waves", value5);
    const options2 = {
      duration: 420,
      iterations: 1 / 0
    };
    this.lips = [value5.animate(resultsResult1, options2), iconsHelper5("", value7, "i").animate(resultsResult2, options2), iconsHelper5("", value7, "i").animate(resultsResult2, options2)];
    for (const lip of this.lips) {
      lip.cancel();
    }
    iconsHelper5("mb-name rl-tag", value4, "div", commentaryText1);
    const value8 = iconsHelper5("mb-paper", this.inner);
    this.rows = Array.from({
      length: resultsLimit2
    }, () => new ScoreController1(iconsHelper5("mb-row", value8)));
    this.item = new ScoreController1(iconsHelper5("mb-item", value8));
    iconsHelper6("path", {
      d: resultsSettings2.d
    }, iconsHelper6("svg", {
      viewBox: resultsSettings2.box,
      preserveAspectRatio: "xMinYMin slice",
      class: "mb-torn"
    }, value8));
    this.slim = new ScoreController2(this.root, "is-slim");
    this.dark = new ScoreController2(x, "is-dark");
    this.live = new ScoreController2(this.root, "is-live");
    this.size = new ScoreController3(value8, "--fs");
    this.width = new ScoreController3(this.inner, "width");
  }
  box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  root;
  pos;
  vis;
  inner;
  lips;
  rows;
  item;
  slim;
  dark;
  live;
  size;
  width;
  t = 0;
  dur = 0;
  over = 0;
  on = false;
  leaving = null;
  wide = 0;
  high = 0;
  side = -1;
  count = 0;
  text = "";
  night = false;
  begin() {
    this.clear();
    this.count = 0;
  }
  rehearse(night) {
    this.night = night;
    this.show(night ? "Nobody told me about any of this. Nobody tells me anything, and then the lights go out, and who gets the phone calls? Me. Every single time." : "Mic check.");
  }
  prepare(text) {
    if (this.on || this.leaving) {
      return false;
    }
    if (this.text === text) {
      return true;
    }
    this.text = text;
    this.dark.set(this.night);
    const {
      w: env,
      u: env2
    } = this.env;
    const value4 = env / 2 / env2 - resultsLimit1 - 12;
    const matches = value4 < 400;
    const value5 = matches ? 24 : 27;
    const value6 = Math.min(matches ? 330 : 520, value4) - (matches ? 30 : resultsLimit3 + 40);
    let values2 = scoreHelper34(text, value6 / value5);
    let value52 = value5;
    if (values2.length > resultsLimit2 - (matches ? 0 : 1)) {
      value52 = value5 - 3;
      values2 = scoreHelper34(text, value6 / value52).slice(0, resultsLimit2);
    }
    this.rows.forEach((target, index16) => target.set(values2[index16] ?? ""));
    this.slim.set(matches);
    this.size.set(String(value52));
    const value7 = Math.max(...values2.map(scoreHelper30)) * value52 * 1.03;
    this.wide = matches ? Math.max(value7 + 30, 214) : value7 + resultsLimit3 + 40;
    this.high = (matches ? 44 : 16) + values2.length * value52 * 1.08 + (matches ? 13 : 20);
    if (!matches) {
      this.high = Math.max(this.high, 88);
    }
    this.width.set(`calc(${this.wide.toFixed(1)} * var(--s))`);
    this.item.set(`ITEM ${this.count + 1}`);
    return false;
  }
  going(value4) {
    const value5 = value4.view.poss === 1 ? 1 : 0;
    const point = this.field.rims[value5];
    const point2 = this.field.rims[1 - value5];
    if (point.w > 0 && point2.w > 0 ? point.x + point.w / 2 >= point2.x + point2.w / 2 : value5 === 0) {
      return 1;
    }
    return -1;
  }
  room(value4) {
    this.fit();
    this.at(-this.going(value4));
    return !this.hoop();
  }
  speak(value4) {
    this.live.set(value4 && this.env.calm);
    for (const lip of this.lips) {
      if (value4 && !this.env.calm) {
        lip.play();
      } else {
        lip.cancel();
      }
    }
  }
  fit() {
    const {
      u: env
    } = this.env;
    this.box.w = this.wide * env;
    this.box.h = (this.high + 7) * env;
    this.box.y = 0;
  }
  show(first, second) {
    this.leaving?.cancel();
    this.leaving = null;
    this.prepare(first);
    this.dark.set(this.night);
    const {
      calm
    } = this.env;
    const {
      box
    } = this;
    this.on = true;
    this.t = 0;
    this.over = 0;
    this.dur = resultsHelper2(first);
    this.count++;
    this.fit();
    let ratio = 1 / 0;
    const value4 = second ? this.going(second) : 0;
    for (const side of [this.side, -this.side]) {
      this.at(side);
      const value5 = this.field.cost(box) + (side === this.side ? 0 : .5) + (side === value4 ? 6 : 0);
      if (value5 < ratio) {
        ratio = value5;
        this.side = side;
      }
    }
    this.at(this.side);
    this.pos.set(box.x, box.y);
    this.vis.set(1);
    this.speak(true);
    this.inner.animate(calm ? [{
      opacity: 0
    }, {
      opacity: 1
    }] : [{
      transform: "translateY(-104%)",
      easing: "steps(3)"
    }, {
      transform: "translateY(-38%)",
      offset: .45,
      easing: "steps(3)"
    }, {
      transform: "translateY(3%)",
      offset: .88,
      easing: "linear"
    }, {
      transform: "none"
    }], {
      duration: calm ? 140 : 300
    });
  }
  leave() {
    if (!this.on) {
      return;
    }
    this.on = false;
    this.text = "";
    this.speak(false);
    const value4 = this.leaving = this.inner.animate(this.env.calm ? [{
      opacity: 1
    }, {
      opacity: 0
    }] : [{
      transform: "none",
      opacity: 1
    }, {
      transform: `rotate(${(this.side * 1.6).toFixed(1)}deg) translateY(4%)`,
      opacity: 1,
      offset: .35
    }, {
      transform: `rotate(${(-this.side * 7).toFixed(1)}deg) translateY(-112%)`,
      opacity: .4
    }], {
      duration: this.env.calm ? 120 : 190,
      easing: "ease-in",
      fill: "forwards"
    });
    value4.onfinish = () => {
      if (this.leaving === value4) {
        this.vis.set(0);
        value4.cancel();
        this.leaving = null;
      }
    };
  }
  clear() {
    this.leaving?.cancel();
    this.leaving = null;
    this.on = false;
    this.text = "";
    this.speak(false);
    this.vis.set(0);
  }
  get up() {
    return this.on;
  }
  get read() {
    if (this.on) {
      return this.t;
    }
    return 0;
  }
  get talking() {
    return this.on && this.t < this.dur * .74 && this.over < .5;
  }
  boxes() {
    if (this.on && this.vis.value > .5) {
      return [{
        kind: "mc",
        box: {
          ...this.box
        }
      }];
    }
    return [];
  }
  hoop() {
    const {
      rims
    } = this.field;
    return scoreHelper46(this.box, rims[0]) > 0 || scoreHelper46(this.box, rims[1]) > 0;
  }
  at(value4) {
    const {
      u: env,
      w: env2
    } = this.env;
    this.box.x = value4 < 0 ? env2 / 2 - resultsLimit1 * env - this.box.w : env2 / 2 + resultsLimit1 * env;
  }
  update(x, y, z) {
    this.night = y.view.lightsTeam >= 0;
    if (this.on && !z) {
      this.dark.set(this.night);
    }
    if (!this.on) {
      return;
    }
    this.t += this.vis.value > .6 ? x : x * .35;
    this.at(this.side);
    this.over = this.hoop() ? this.over + x : 0;
    if (this.over > .2) {
      this.at(-this.side);
      if (this.hoop()) {
        this.at(this.side);
      } else {
        this.side = -this.side;
        this.over = 0;
      }
    }
    this.pos.set(this.box.x, 0);
    const value4 = this.field.covers(this.box);
    this.vis.set(value4 ? Math.max(.14, this.vis.value - x * 8) : Math.min(1, this.vis.value + x * 6));
    if (this.t >= this.dur) {
      this.leave();
    }
  }
};
function resultsHelper3(context) {
  const view = context.view;
  if (view.phase !== matchPhases.Live) {
    return false;
  }
  const {
    target,
    shotClock
  } = context.cfg.rules;
  if (shotClock > 0 && view.shotClock < 5 || view.ball.mode === ballModes.Shot) {
    return true;
  }
  return target > 0 && Math.max(view.score[0], view.score[1]) >= target - 1;
}
const resultsSettings3 = {
  name: "The Outage",
  when: "Printed when the power allows",
  price: "Price: one bucket",
  weather: "Weather: dark"
};
const resultsSettings5 = {
  won: ["Your court tonight.", "Tell your mama.", "Lock the gate behind you.", "Act like you do this daily.", "Frame this one."],
  lost: ["Their court now.", "Blame the shoes.", "Walk home the long way.", "Put your name on the list.", "Don’t show this to anybody."],
  even: ["Court is taken.", "That settles that.", "Somebody owes somebody lunch."]
};
const resultsSettings6 = {
  pts: "Tonight’s problem",
  blk: "Head of security",
  stl: "Lost and found",
  ankles: "Ankle collector",
  ast: "Room service",
  reb: "Night janitor",
  twom: "Parking lot legend",
  dunks: "Air traffic",
  fgm: "Did not miss. Rude.",
  style: "Mostly decoration"
};
const resultsText1 = "Detour of the night";
const resultsHelper4 = (first, second) => second && first === "ankles" ? resultsText1 : resultsSettings6[first] ?? resultsSettings6.pts;
const resultsHelper5 = (first, second) => first.replace(/\{(\w)\}/g, (first2, second2) => second[second2] ?? "");
const resultsHelper6 = (first, second) => second ? first.filter(item => !calloutsValue1.test(item)) : first;
const resultsHelper7 = (x, y, z) => x >= y ? x / z : 0;
const resultsSettings7 = {
  ankles: {
    title: "Ankle collector",
    other: resultsText1,
    of: value => resultsHelper7(value.ankles, 2, 2.2),
    n: value => value.ankles,
    lines: ["{n} pairs. The shelf is full.", "{n} pairs, all sizes.", "{n} people still turning around."]
  },
  stl: {
    title: "Pickpocket of the night",
    of: value => resultsHelper7(value.stl, 2, 2.8),
    n: value => value.stl,
    lines: ["{n} steals. Check your keys.", "Took {n}. Never asked once.", "{n} steals. Walked, never ran."]
  },
  blk: {
    title: "Head of security",
    of: value => resultsHelper7(value.blk, 2, 2.4),
    n: value => value.blk,
    lines: ["{n} sent home. Not on the list.", "{n} turned away at the door.", "{n} blocks. Wrong shoes, all of them."]
  },
  deep: {
    title: "Parking lot legend",
    of: value => resultsHelper7(value.twom, 2, 2.6),
    n: value => value.twom,
    lines: ["{n} from deep. The net sent a postcard.", "{n} from outside. Never once came in.", "{n} from the parking lot, roughly."]
  },
  dunks: {
    title: "Air traffic",
    of: value => resultsHelper7(value.dunks, 3, 3.8),
    n: value => value.dunks,
    lines: ["{n} dunks. The rim took Monday off.", "{n} dunks. The neighbors called.", "{n} dunks. Somebody tighten those bolts."]
  },
  ast: {
    title: "Table service",
    of: value => resultsHelper7(value.ast, 3, 4),
    n: value => value.ast,
    lines: ["{n} served hot. No tips.", "{n} plates out, nothing spilled.", "{n} assists. Somebody say thank you."]
  },
  reb: {
    title: "Night janitor",
    of: value => resultsHelper7(value.reb, 5, 6.5),
    n: value => value.reb,
    lines: ["{n} misses swept up. Union rates.", "{n} rebounds. Somebody has to clean.", "{n} rebounds. None left for the birds."]
  },
  sure: {
    title: "Nothing to confess",
    of: value => value.fga >= 4 && value.fgm === value.fga ? 1.6 : 0,
    n: value => value.fgm,
    lines: ["{d} for {a}. Somebody check that ball.", "{d} for {a}. The rim felt nothing."]
  },
  style: {
    title: "Mostly decoration",
    of: value => resultsHelper7(value.style, 900, 1900),
    n: value => value.style,
    lines: ["Style: {d}. Half of it was necessary.", "Style: {d}. The ball got dizzy.", "Style: {d}. Points came second."]
  },
  brick: {
    title: "Bricklayer of the night",
    bad: true,
    of: value => value.fga >= 5 && value.fgm / value.fga < .42 ? (value.fga - value.fgm) / 4.4 * (1.15 - value.fgm / value.fga) : 0,
    n: value => value.fgm,
    lines: ["{d} for {a}. The wall is nearly done.", "{d} for {a}. Bring a level next time.", "{d} for {a}. Building permit pending.", "{d} for {a}. The rim wants an apology."]
  },
  floor: {
    title: "Most time on the floor",
    bad: true,
    of: (first, second) => resultsHelper7(second.fell, 2, 1.9),
    n: (first, second) => second.fell,
    lines: ["{n} visits. The floor says hi.", "{n} trips down. No luggage.", "{n} times. Knows every crack by name.", "Down {t}. Gets mail there now."]
  },
  under: {
    title: "Poster model",
    bad: true,
    of: (first, second) => second.under ? .6 + second.under * .55 : 0,
    n: (first, second) => second.under,
    lines: ["Great pictures. All from below.", "Now on a wall near you, lower half.", "Famous by morning. For the wrong half."]
  },
  lost: {
    title: "Charity of the night",
    bad: true,
    of: value => resultsHelper7(value.tov, 3, 3),
    n: value => value.tov,
    lines: ["{n} giveaways. Tax deductible.", "{n} gifts. Not one thank-you card.", "{n} balls, free to a good home."]
  },
  air: {
    title: "Weather balloon",
    bad: true,
    of: (first, second) => second.airs ? .75 + second.airs * .45 : 0,
    n: (first, second) => second.airs,
    lines: ["Air {t}. The rim is fine.", "Air {t}. The rim read about it.", "Air {t}. Pigeons rerouted."]
  },
  mouth: {
    title: "Loudest mouth, fewest buckets",
    bad: true,
    of: (first, second) => second.said >= 7 && first.pts <= 2 ? second.said / 7.5 : 0,
    n: (first, second) => second.said,
    lines: ["Said {n} things. Scored {p}.", "{n} speeches. The basket heard {p}."]
  },
  none: {
    title: "Thanks for coming",
    bad: true,
    of: value => value.pts === 0 ? 1.05 : 0,
    n: () => 0,
    lines: ["Zero points. Great view, though.", "Zero points and a lot of pointing.", "Zero points. Hair stayed perfect."]
  },
  quiet: {
    title: "Was also there",
    bad: true,
    of: () => .05,
    n: value => value.pts,
    lines: ["Points: {n}. We had to look it up.", "Points: {n}. Witnesses are not sure.", "Points: {n}. Mistaken for the fence."]
  }
};
const resultsHelper8 = value => value === 1 ? "once" : value === 2 ? "twice" : `${commentaryHelper5(value)} times`;
const resultsHelper9 = values => values[0].toUpperCase() + values.slice(1);
function resultsHelper10(value, value2, value3, value4, value5, value6 = false) {
  const state = {
    rng: value5 >>> 0
  };
  const items = [];
  const value7 = resultsHelper4(statisticsHelper4(value[value4], value6).head.of, value6);
  const value8 = [...value.keys()].sort((left, right) => +(teamOf(left) === value3) - +(teamOf(right) === value3) || statisticsHelper2(value[left]) - statisticsHelper2(value[right]));
  for (const [id, item] of Object.entries(resultsSettings7)) {
    const values = resultsHelper6(item.lines, value6);
    const title = value6 && item.other || item.title;
    for (let who = 0; who < athleteCount; who++) {
      const value9 = item.of(value[who], value2[who]);
      const value10 = randomUnit(state);
      const value11 = values[Math.floor(randomUnit(state) * values.length)];
      if (value9 <= 0) {
        continue;
      }
      const value12 = item.n(value[who], value2[who]);
      items.push({
        id,
        who,
        w: id === "quiet" ? .05 - value8.indexOf(who) * .005 : title === value7 ? .02 : value9 * (who === value4 ? .45 : 1) * (item.bad ? 1.2 : 1) + value10 * .12,
        bad: !!item.bad,
        title,
        text: resultsHelper9(resultsHelper5(value11, {
          n: commentaryHelper5(value12),
          d: Math.round(value12).toLocaleString("en"),
          a: String(value[who].fga),
          t: resultsHelper8(value12),
          p: commentaryHelper5(value[who].pts)
        }))
      });
    }
  }
  items.sort((left, right) => right.w - left.w);
  const items2 = [];
  const apply = value14 => {
    const value15 = items.find(record => record.bad === value14 && !items2.some(record2 => record2.who === record.who || record2.id === record.id));
    if (value15) {
      items2.push(value15);
    }
  };
  apply(false);
  apply(true);
  const value13 = items.find(record => !items2.some(record2 => record2.who === record.who || record2.id === record.id));
  if (value13) {
    items2.push(value13);
  }
  return items2.sort((left, right) => Number(left.bad) - Number(right.bad)).map(({
    id: id2,
    who: who2,
    title: title2,
    text,
    bad
  }) => ({
    id: id2,
    who: who2,
    title: title2,
    text,
    bad
  }));
}
const resultsHelper11 = value => ({
  makes: 0,
  misses: 0,
  bricks: value.fga - value.fgm,
  airs: 0,
  fell: 0,
  under: 0,
  over: 0,
  deep: value.twom,
  dunks: value.dunks,
  blocks: value.blk,
  steals: value.stl,
  lost: value.tov,
  pts: value.pts,
  broke: value.ankles,
  said: 0
});
const resultsHelper12 = (values, second) => values[Math.floor(randomUnit(second) * values.length)];
function resultsHelper13(value, value2, value3, value4, value5, value6, value7 = false) {
  const state = {
    rng: (value6 ^ 20973) >>> 0
  };
  const value8 = Math.abs(value[0] - value[1]);
  const value9 = value8 >= 8 ? "blow" : value3 >= 5 ? "back" : value8 <= 2 ? "close" : "plain";
  return resultsHelper5(resultsHelper12(resultsHelper6(resultsSettings4[value9], value7), state), {
    c: value4[value2],
    o: value4[1 - value2],
    k: value5,
    n: String(value9 === "back" ? value3 : value8)
  });
}
const resultsHelper14 = (x, y, z = false) => resultsHelper12(resultsHelper6(resultsSettings5[x], z), {
  rng: (y ^ 2766) >>> 0
});
const resultsTable1 = [{
  k: "posters",
  what: "Poster rights",
  price: 12e3
}, {
  k: "ankles",
  what: "Ankles, pair",
  other: "Directions, wrong",
  price: 4500
}, {
  k: "airs",
  what: "Air, unused",
  price: 999
}, {
  k: "lights",
  what: "Lights, off",
  price: 8e3
}, {
  k: "bricks",
  what: "Bricks, assorted",
  price: 250
}, {
  k: "blocks",
  what: "Shots, returned",
  price: 600
}, {
  k: "steals",
  what: "Ball, misplaced",
  price: 1100
}];
const resultsTable2 = [["My voice", 2e4], ["Listening to you", 15e3], ["Cord, rent of", 3500], ["Aunt’s toast, late", 650], ["Asking about it", 9900]];
function resultsHelper15(x, y, z, w = false) {
  const items = resultsTable1.filter(item => x[item.k] > 0).slice(0, y ? 4 : 5).map(item => ({
    n: x[item.k],
    what: w && item.other || item.what,
    price: item.price * x[item.k]
  }));
  if (y) {
    items.push({
      n: y,
      what: "Excuses",
      price: 0
    });
  }
  const [what, price] = resultsHelper12(resultsTable2, {
    rng: (z ^ 45329) >>> 0
  });
  items.push({
    n: 1,
    what,
    price
  });
  return {
    items,
    due: items.reduce((first, second) => first + second.price, 0)
  };
}
const resultsHelper16 = value => value ? `${Math.floor(value / 100).toLocaleString("en")}.${String(value % 100).padStart(2, "0")}` : "declined";
const resultsLimit4 = 700;
function resultsHelper17(value) {
  const value2 = scoreHelper41(value, 880, 62);
  if (value2 >= 165 || !value.includes(" ")) {
    return {
      lines: [value],
      fs: Math.min(236, value2)
    };
  }
  const values = value.split(" ");
  let result = 1;
  let ratio = 1 / 0;
  for (let index = 1; index < values.length; index++) {
    const value3 = Math.abs(values.slice(0, index).join(" ").length - values.slice(index).join(" ").length);
    if (value3 < ratio) {
      ratio = value3;
      result = index;
    }
  }
  const lines = [values.slice(0, result).join(" "), values.slice(result).join(" ")];
  return {
    lines,
    fs: Math.min(112, ...lines.map(item => scoreHelper41(item, 880, 62)))
  };
}
function resultsHelper18(x, y, z) {
  const options2 = {
    a: "menu",
    label: "Walk home"
  };
  if (x === "online") {
    return [...(z ? [{
      a: "rematch",
      label: "Run it back"
    }, {
      a: "lobby",
      label: "Back to the lobby"
    }] : []), options2];
  }
  if (x === "circuit") {
    if (y) {
      return [{
        a: "next",
        label: "Next block"
      }, {
        a: "rematch",
        label: "Run it back"
      }, options2];
    }
    return [{
      a: "rematch",
      label: "Run it back"
    }, {
      a: "next",
      label: "Back to the map"
    }, options2];
  }
  return [{
    a: "rematch",
    label: "Run it back"
  }, ...(x === "quick" ? [{
    a: "next",
    label: "Change crews"
  }] : []), options2];
}
function resultsHelper19(context) {
  const value = resultsHelper15(context.talked.total, context.talked.nights.reduce((x, y, z) => x + (teamOf(z) === context.loser ? y.said : 0), 0), context.cfg.seed, calloutsHelper6(context.cfg.athletes));
  return jsx("div", {
    class: "rs-bill",
    children: [jsx("header", {
      children: [jsx("svg", {
        viewBox: resultsSettings1.box,
        "aria-hidden": "true",
        children: [jsx("path", {
          d: resultsSettings1.cap
        }), jsx("path", {
          class: "g",
          d: resultsSettings1.grille
        }), jsx("path", {
          class: "a",
          d: resultsSettings1.arm
        })]
      }), jsx("em", {
        class: "rl-tag",
        children: commentaryText1
      }), jsx("span", {
        children: ["Bill to", jsx("b", {
          style: {
            "--k": scoreHelper41(context.to, 101, 62, 900, 18).toFixed(1)
          },
          children: context.to
        })]
      })]
    }), jsx("ul", {
      children: value.items.map(item => jsx("li", {
        children: [jsx("i", {
          children: item.n
        }), jsx("span", {
          children: item.what
        }), jsx("b", {
          children: resultsHelper16(item.price)
        })]
      }, item.what))
    }), jsx("div", {
      class: "rs-due",
      children: [jsx("span", {
        children: "Due now"
      }), jsx("b", {
        children: resultsHelper16(value.due)
      })]
    }), jsx("p", {
      children: context.talked.word.replace("–", "–⁠")
    }), jsx("svg", {
      class: "rs-torn",
      viewBox: resultsSettings2.box,
      preserveAspectRatio: "xMinYMin slice",
      "aria-hidden": "true",
      children: jsx("path", {
        d: resultsSettings2.d
      })
    })]
  });
}
function resultsHelper20(context) {
  return jsx("div", {
    class: `rs-front${context.talked?.word ? "" : " no-bill"}`,
    children: [jsx("ol", {
      children: context.prizes.map(record => jsx("li", {
        class: record.bad ? "is-bad" : "",
        children: [jsx("h3", {
          children: record.title
        }), jsx("b", {
          children: [scoreHelper13(context.cfg, record.who), context.talked?.names[record.who] && jsx("i", {
            children: ["a.k.a. ", context.talked.names[record.who]]
          })]
        }), jsx("p", {
          children: record.text
        })]
      }, record.id))
    }), context.talked?.word && jsx(resultsHelper19, {
      cfg: context.cfg,
      talked: context.talked,
      to: context.to,
      loser: context.loser
    })]
  });
}
let resultsText2 = "front";
function resultsHelper21(value) {
  const {
    app,
    cfg,
    mode,
    final
  } = value;
  const [value2, setValue] = useState(resultsText2);
  const apply = value14 => {
    resultsText2 = value14;
    setValue(value14);
  };
  useRerenderOnChange(value14 => app.onChange(value14));
  useRerenderOnChange(value14 => app.net.onChange(value14));
  const ref = useRef(performance.now());
  const [value3, setValue2] = useState(false);
  const [value4, setValue3] = useState(false);
  useEffect(() => {
    if (!value3) {
      return;
    }
    const value14 = setTimeout(() => setValue3(true), 8e3);
    return () => clearTimeout(value14);
  }, [value3]);
  const winner = final.winner;
  const loser = winner === 0 ? 1 : 0;
  const star = statisticsHelper3(final.stats, winner);
  const value5 = calloutsHelper6(cfg.athletes);
  const {
    head,
    rest
  } = statisticsHelper4(final.stats[star], value5);
  const value6 = resultsHelper17(scoreHelper9(app, cfg, winner));
  const value7 = mode === "online" ? app.net.lobby : null;
  const value8 = value7?.seats.find(value14 => value14.kind === "human" && value14.peer === app.net.you);
  const enabled = !!value8;
  const value9 = mode !== "online" || app.net.status === "online";
  useEffect(() => {
    if (value9 && value3 && value7?.phase === "results" && value8 && !value8.ready) {
      app.net.send({
        t: "rematch"
      });
    }
  }, [value9]);
  const value10 = cfg.slots.some(item => item.team === winner) && app.match?.setup?.humans.some(value14 => value14.team === winner) !== false;
  const items = resultsHelper18(mode, value10, enabled);
  const values = value7?.seats.filter(value14 => value14.kind === "human" && !value14.ready && !value14.away && value14.peer !== app.net.you).map(entry => entry.name) ?? [];
  const value11 = value7?.phase === "starting" ? "Here we go" : values.length > 1 ? `Waiting for ${values.length} people` : values.length ? `Waiting for ${values[0]}` : "Any second now";
  const values2 = value3 ? [] : value7?.seats.filter(value14 => value14.kind === "human" && value14.ready && !value14.away && value14.peer !== app.net.you).map(entry => entry.name) ?? [];
  const value12 = value4 && values.length > 0 && value7?.phase === "results" && value7.hostId === app.net.you;
  const apply2 = value14 => !value9 && value14.a === "rematch" ? "Getting you back in" : value14.a !== "rematch" ? value14.label : value12 ? `Start without ${values.length > 1 ? "them" : values[0]}` : value3 ? value11 : values2.length ? `${values2.length > 1 ? `${values2.length} people want` : `${values2[0]} wants`} more` : value14.label;
  const value13 = value7 && value7.series[0] + value7.series[1] > 0 ? value7.series : null;
  const apply3 = () => performance.now() - ref.current < resultsLimit4;
  const name = value.talked?.names[star];
  return jsx(pauseHelper24, {
    class: "rs",
    initial: items[0].a,
    style: {
      "--c": `var(--t${winner})`,
      "--c-soft": `var(--t${winner}-soft)`,
      "--c-deep": `var(--t${winner}-deep)`,
      "--ht": `var(--htd${winner})`,
      "--edge": `var(--t${winner})`
    },
    raw: value14 => apply3() && (value14.action === "confirm" || value14.action === "start"),
    onAction: value14 => value14 !== "tabL" && value14 !== "tabR" ? false : (app.audio.ui("toggle"), apply(value2 === "front" ? "numbers" : "front"), true),
    children: [jsx("div", {
      class: "rs-shade"
    }), jsx("div", {
      class: "rs-light",
      children: jsx("i", {})
    }), jsx("div", {
      class: "rs-star",
      children: [jsx(AthletePortrait, {
        c: cfg.athletes[star],
        class: "rs-face"
      }), jsx("div", {
        class: "rs-head",
        children: [jsx("b", {
          children: head.n
        }), jsx("span", {
          children: head.label
        }), rest.map(item => jsx("em", {
          children: [item.n, " ", item.label]
        }, item.label))]
      }), jsx("div", {
        class: "rs-nick rl-tag",
        style: {
          "--fs": Math.min(150, scoreHelper41(cfg.athletes[star].nick, 520, 62, 900) * .72).toFixed(0)
        },
        children: cfg.athletes[star].nick
      }), jsx("p", {
        class: "rs-role",
        children: [resultsHelper4(head.of, value5), name && jsx("i", {
          children: ["a.k.a. ", name]
        })]
      }), jsx("p", {
        class: "rs-say rl-tag",
        children: scoreHelper31(value.say)
      })]
    }), jsx("div", {
      class: "rs-ink",
      children: jsx("i", {})
    }), jsx("div", {
      class: "rs-main",
      "data-page": value2,
      children: [jsx("header", {
        class: "rs-mast",
        children: [jsx("b", {
          children: resultsSettings3.name
        }), jsx("span", {
          children: resultsSettings3.when
        }), jsx("span", {
          children: ["No. ", value.issue, jsx("br", {}), resultsSettings3.price, jsx("br", {}), resultsSettings3.weather]
        })]
      }), jsx("h1", {
        class: "rs-name",
        style: {
          "--fs": value6.fs.toFixed(1)
        },
        "aria-label": scoreHelper9(app, cfg, winner),
        children: value6.lines.map(item => jsx("span", {
          "data-t": item,
          children: item
        }, item))
      }), jsx("p", {
        class: "rs-deck",
        children: value.deck
      }), jsx("div", {
        class: "rs-mid",
        children: [jsx("div", {
          class: "rs-score rl-num",
          children: [jsx("b", {
            children: jsx(pauseHelper12, {
              v: final.score[winner],
              ms: 620
            })
          }), jsx("i", {}), jsx("s", {
            children: final.score[loser]
          }), value13 && jsx("small", {
            children: [value13[winner], "–", value13[loser], " tonight"]
          }), jsx("span", {
            children: scoreHelper9(app, cfg, loser)
          })]
        }), jsx("ul", {
          class: "rs-told",
          children: value.moments.map(item => jsx("li", {
            children: [jsx("b", {
              class: "rl-num",
              children: item.t < 0 || item.kind === "last" ? "" : `${item.at[0]}–${item.at[1]}`
            }), jsx("span", {
              children: item.text.map((entry, index) => typeof entry == "string" ? entry : jsx("strong", {
                children: entry.name
              }, index))
            })]
          }, item.kind))
        })]
      })]
    }), jsx("div", {
      class: "rs-foot",
      children: [jsx("div", {
        class: "rs-pages",
        "data-wrap": "x",
        children: [jsx(pauseHelper5, {
          id: "page-front",
          class: `rs-page${value2 === "front" ? " is-at" : ""}`,
          snd: "toggle",
          onClick: () => apply("front"),
          children: "Front page"
        }), jsx(pauseHelper5, {
          id: "page-numbers",
          class: `rs-page${value2 === "numbers" ? " is-at" : ""}`,
          snd: "toggle",
          onClick: () => apply("numbers"),
          children: "The numbers"
        }), value.news.length > 0 && jsx("div", {
          class: "rs-news",
          children: value.news.map(item => jsx("p", {
            children: [jsx("b", {
              children: item.big
            }), item.text]
          }, item.text))
        })]
      }), jsx("div", {
        class: "rs-sheet",
        "data-page": value2,
        children: value2 === "front" ? jsx(resultsHelper20, {
          cfg,
          prizes: value.prizes,
          talked: value.talked,
          to: scoreHelper9(app, cfg, loser),
          loser
        }) : jsx(statisticsHelper5, {
          app,
          cfg,
          s: final,
          colors: value.colors,
          star
        })
      }, value2), jsx("nav", {
        class: "rs-go",
        "data-wrap": "x",
        children: items.map((item, index) => jsx(pauseHelper5, {
          id: item.a,
          class: index === 0 ? "m-btn rs-first" : "m-btn",
          off: item.a === "rematch" && value3 && !value12 || !value9 && item.a !== "menu",
          onClick: () => {
            if (!apply3()) {
              if (value12 && item.a === "rematch") {
                app.net.send({
                  t: "start"
                });
                return;
              }
              if (mode === "online" && item.a === "rematch") {
                setValue2(true);
              }
              value.onPick(item.a);
            }
          },
          children: apply2(item)
        }, item.a))
      })]
    })]
  });
}
class ResultsController2 {
  constructor(host, env, log) {
    this.host = host;
    this.env = env;
    this.log = log;
  }
  live = false;
  get open() {
    return this.live;
  }
  show(value4, cfg, mode, colors, items, talked, value5) {
    const {
      app
    } = this.env;
    const final = {
      stats: value4.stats.map(item29 => ({
        ...item29
      })),
      score: [value4.score[0], value4.score[1]],
      winner: value4.winner === 1 ? 1 : 0
    };
    const seen = new Set(items.map(item29 => cfg.slots[item29]?.team));
    const value6 = (cfg.seed ^ final.score[0] * 64 + final.score[1]) >>> 0;
    const value7 = calloutsHelper6(cfg.athletes);
    const say = resultsHelper14(seen.size !== 1 ? "even" : seen.has(final.winner) ? "won" : "lost", value6, value7);
    const deck = resultsHelper13(final.score, final.winner, this.log.behind(final.winner), [scoreHelper9(app, cfg, 0), scoreHelper9(app, cfg, 1)], getCourt(cfg.court).name, value6, value7);
    const prizes = resultsHelper10(final.stats, talked?.nights ?? final.stats.map(resultsHelper11), final.winner, statisticsHelper3(final.stats, final.winner), value6, value7);
    resultsText2 = "front";
    return new Promise(callback => {
      const onPick = value8 => {
        if (mode === "online" && value8 === "rematch") {
          app.net.send({
            t: "rematch"
          });
          return;
        }
        if (value8 === "lobby") {
          app.net.send({
            t: "toLobby"
          });
          return;
        }
        this.host.firstElementChild?.classList.add("is-out");
        window.setTimeout(() => {
          this.hide();
          callback(value8);
        }, this.env.calm ? 0 : 150);
      };
      this.draw({
        app,
        cfg,
        mode,
        final,
        colors,
        moments: this.log.pick(final, 3),
        news: [...(value5 ? [value5] : []), ...this.log.news(app, value7)].slice(0, 2),
        say,
        deck,
        prizes,
        talked,
        issue: Math.max(1, app.profile.records.games),
        onPick
      });
    });
  }
  rehearse(x, colors, z) {
    const {
      cfg
    } = x;
    const stats = x.view.stats.map((item29, index16) => Object.fromEntries(Object.keys(item29).map((item30, index17) => [item30, 1 + (index16 + index17) % 5])));
    const moments = [0, 1, 2].map(item29 => ({
      kind: String(item29),
      w: 0,
      team: z,
      text: [{
        name: scoreHelper13(cfg, item29)
      }, " ended it."],
      at: [9, 11],
      t: 1
    }));
    const nights = stats.map(resultsHelper11);
    const items = [scoreHelper9(this.env.app, cfg, 0), scoreHelper9(this.env.app, cfg, 1)];
    resultsText2 = z ? "numbers" : "front";
    this.draw({
      app: this.env.app,
      cfg,
      mode: "quick",
      final: {
        stats,
        score: [21, 18],
        winner: z
      },
      colors,
      moments,
      news: [{
        big: "1st",
        text: "First win."
      }],
      say: "Your court tonight.",
      deck: resultsHelper13([21, 18], z, 4, items, getCourt(cfg.court).name, 1),
      prizes: resultsHelper10(stats, nights, z, statisticsHelper3(stats, z), 1),
      talked: {
        nights,
        names: items.map(() => null),
        total: {
          ankles: 3,
          posters: 1,
          blocks: 2,
          steals: 2,
          bricks: 4,
          airs: 1,
          lights: 2
        },
        word: "That is the game. You know where to pay."
      },
      issue: 1,
      onPick: () => {}
    });
  }
  draw(value4) {
    this.live = true;
    render(jsx(MatchOverlayProvider, {
      app: value4.app,
      children: jsx(resultsHelper21, {
        ...value4
      })
    }), this.host);
  }
  hide() {
    if (this.live) {
      this.live = false;
      render(null, this.host);
    }
  }
}

export { ResultsController1, ResultsController2, resultsHelper3 }
