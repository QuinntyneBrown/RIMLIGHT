// Commentary data, rivalries and introductions. See issues 093.

import { eventSeed, fillLine, hasBlade, lineId, refersToLegs } from './lines.js'
import { announcerLines, athleteLines, nicknames, spokenNumber } from './scripts.js'
import { friendshipFor, rivalryFor } from './rivalries.js'
import { athleteCount, attackSign, courtDimensions, matchPhases, teamOf, teamSize } from '../../catalog/rules.js'
import { hashText, lengthXZ, randomUnit } from '../../match/math.js'
import momentRules from '../../data/ui/hud/commentary/momentRules.json' with {type:'json'}

const speechLevel = setting => setting === "off" ? 0 : setting === "some" ? 1 : 2;
const speechTicks = 60;
const phraseTicks = text => Math.round((1.05 + .03 * text.length) * speechTicks);
const replyDelayTicks = 52;
const fallbackLines = {
  poster: "dunk",
  dunk: "score",
  deep: "score",
  score: "up",
  ankles: "up",
  block: "up",
  steal: "up",
  brick: "up",
  point: "up",
  lights: "up",
  yes: "up",
  flat: "burned",
  burned: "down",
  dark: "down"
};
const lineCooldown = (level, weight) => (weight >= 84 ? 1.2 : weight >= 70 ? 2.4 : weight >= 54 ? 3.6 : weight >= 40 ? 5 : 7.5) * (level === 2 ? 1 : 2.6);
const newNight = () => ({
  makes: 0,
  misses: 0,
  bricks: 0,
  airs: 0,
  fell: 0,
  under: 0,
  over: 0,
  deep: 0,
  dunks: 0,
  blocks: 0,
  steals: 0,
  lost: 0,
  pts: 0,
  broke: 0,
  said: 0
});
class CommentaryDirector {
  constructor(config, crews2, settings) {
    this.cfg = config;
    this.crews = crews2;
    this.level = config.rules.practice ? 0 : settings.level;
    this.heard = settings.heard ?? new Set();
    this.athletes = config.athletes;
    this.ids = config.athletes.map(record => record.id);
    this.nick = config.athletes.map(item30 => item30.nick.toUpperCase());
    this.blade = hasBlade(config.athletes);
    this.seed(24301);
    if (this.level === 0) {
      return;
    }
    for (const item28 of this.ids) {
      athleteLines(item28);
      for (const item29 of this.ids) {
        rivalryFor(item28, item29)?.lines();
        friendshipFor(item28, item29)?.lines();
      }
    }
    const value4 = this.coin(.5) ? 0 : 1;
    const value5 = settings.again ? ["again", `open.${config.court}`, "open"] : this.coin(.55) ? [`open.${config.court}`, "open"] : ["open", `open.${config.court}`];
    this.tell(value5, 70, 0, 0, 9 * speechTicks, {
      c: crews2[value4],
      o: crews2[1 - value4]
    });
  }
  nights = Array.from({
    length: athleteCount
  }, newNight);
  names = new Array(athleteCount).fill(null);
  used = new Set();
  total = {
    ankles: 0,
    posters: 0,
    blocks: 0,
    steals: 0,
    bricks: 0,
    airs: 0,
    lights: 0
  };
  level;
  heard;
  nick;
  ids;
  rng = {
    rng: 0
  };
  scene = null;
  mc = null;
  free = 0;
  soon = -9999;
  heavy = 0;
  words = [];
  mcAt = -9999;
  mcRest = 12;
  guard = new Array(athleteCount).fill(-1);
  touched = new Array(athleteCount).fill(false);
  far = new Array(athleteCount).fill(false);
  clanked = new Array(athleteCount).fill(-999);
  flew = new Array(athleteCount).fill(-999);
  posterAt = -999;
  posterBy = -1;
  lobBy = -1;
  lobAt = -999;
  leader = -1;
  behind = [0, 0];
  lastScore = 0;
  lastName = 0;
  toldRun = 0;
  toldGap = 0;
  toldClose = false;
  toldDull = 0;
  topics = 0;
  lastPlain = -9999;
  counted = -9999;
  dark = 12;
  athletes;
  blade;
  tune(level) {
    if (!this.cfg.rules.practice) {
      this.level = level;
      if (level === 0) {
        this.scene = null;
        this.mc = null;
      }
    }
  }
  seed(value4) {
    this.rng.rng = (this.cfg.seed ^ value4) >>> 0;
  }
  roll() {
    return randomUnit(this.rng);
  }
  coin(value4) {
    return this.roll() < value4;
  }
  pick(choices, vars, includeRecent) {
    let result2 = null;
    let result3 = -1;
    for (const item28 of choices ?? []) {
      const value4 = this.roll();
      if (!(this.used.has(item28.id) || !includeRecent && this.heard.has(item28.id) || item28.text.includes("{b}") && !vars.b || item28.text.includes("{a}") && !vars.a || this.blade && refersToLegs(item28))) {
        if (value4 > result3) {
          result3 = value4;
          result2 = item28;
        }
      }
    }
    return result2;
  }
  say(who, category, other, allowRecent = false, preview = false) {
    const value4 = other >= 0 ? {
      b: this.nick[other]
    } : {};
    const value5 = athleteLines(this.ids[who]);
    for (const item28 of allowRecent ? [false, true] : [false]) {
      for (let index16 = category; index16; index16 = fallbackLines[index16]) {
        const record = this.pick(value5[index16], value4, item28);
        if (record) {
          if (!preview) {
            this.used.add(record.id);
          }
          return {
            who,
            text: fillLine(record.text, value4),
            id: record.id
          };
        }
      }
    }
    return null;
  }
  reply(x, y, z = -1) {
    return this.say(x, "back", z) ?? this.say(x, y, z);
  }
  exchange(pair, tag, source, who, other) {
    const value4 = pair.a === this.ids[source] ? "a" : "b";
    const record = this.pick(pair.lines()[`${value4}.${tag}`], {}, false);
    if (!record || !record.back) {
      return null;
    }
    this.used.add(record.id);
    return [{
      who,
      text: record.text
    }, {
      who: other,
      text: record.back
    }];
  }
  open(tick, start, weight) {
    if (this.level === 0 || this.level === 1 && weight < 56) {
      return false;
    }
    if (tick < this.soon + speechTicks) {
      return weight > this.heavy + 12;
    }
    return start >= this.free + lineCooldown(this.level, weight) * speechTicks;
  }
  stage(tick, phrases2, weight, start, lifetime) {
    const values2 = phrases2.filter(item29 => item29 !== null);
    if (!values2.length) {
      return false;
    }
    this.drop(tick);
    this.scene = {
      weight,
      from: start,
      until: start + lifetime,
      lines: values2
    };
    this.soon = start;
    this.heavy = weight;
    this.words = values2;
    for (const item28 of values2) {
      this.nights[item28.who].said++;
    }
    this.free = start + (values2.length > 1 ? replyDelayTicks + phraseTicks(values2[1].text) : phraseTicks(values2[0].text));
    return true;
  }
  drop(value4) {
    if (value4 < this.soon) {
      for (const word of this.words) {
        this.nights[word.who].said--;
      }
    }
    this.scene = null;
    this.soon = -9999;
    this.words = [];
  }
  moment(kind, star, other, tick) {
    const momentRule = momentRules[kind];
    const value4 = tick + momentRule.wait;
    if (!this.open(tick, value4, momentRule.weight)) {
      return false;
    }
    const value5 = (momentRule.weight >= 80 ? 5 : 3) * speechTicks;
    if (momentRule.feud) {
      const value6 = this.foe(star, other, momentRule.feud);
      const value7 = value6 < 0 ? null : rivalryFor(this.ids[star], this.ids[value6]);
      if (value7 && this.coin(value6 === other ? .85 : .4)) {
        const value8 = this.exchange(value7, momentRule.feud, star, star, value6) ?? (momentRule.feud === "down" ? this.exchange(value7, "score", star, star, value6) : null);
        if (value8) {
          return this.stage(tick, value8, momentRule.weight + 8, value4, value5);
        }
      }
    }
    const value9 = this.roll();
    const value10 = this.coin(momentRule.back);
    const value11 = value9 < momentRule.first[2] ? [2, 0, 1] : value9 < momentRule.first[2] + momentRule.first[1] ? [1, 0, 2] : [0, 1, 2];
    for (const item28 of momentRule.weight >= 70 ? [false, true] : [false]) {
      for (const item29 of value11) {
        const items = item29 === 2 ? this.aside(kind, star, other, item28) : item29 === 1 ? other < 0 ? [] : [this.say(other, momentRule.theirs, star, item28)] : [this.say(star, momentRule.own, other, item28)];
        if (item29 === 0 && items[0] && other >= 0 && value10) {
          items.push(momentRule.theirs !== "flat" && this.coin(.5) ? this.reply(other, momentRule.theirs, star) : this.say(other, momentRule.theirs, star));
        }
        if (this.stage(tick, items, momentRule.weight, value4, value5)) {
          return true;
        }
      }
    }
    return false;
  }
  aside(x, y, z, w) {
    const value4 = x !== "brick" && x !== "air" && x !== "clank";
    const value5 = value4 ? y : z;
    if (value5 < 0) {
      return [];
    }
    return this.friends(value5, value4 ? "good" : "bad") ?? [this.say(this.mate(value5), value4 ? "yes" : "no", -1, w)];
  }
  foe(x, y, z) {
    if (y >= 0 && rivalryFor(this.ids[x], this.ids[y])) {
      return y;
    }
    if (z !== "score") {
      return -1;
    }
    const value4 = (1 - teamOf(x)) * teamSize;
    for (let index16 = value4; index16 < value4 + teamSize; index16++) {
      if (rivalryFor(this.ids[x], this.ids[index16])) {
        return index16;
      }
    }
    return -1;
  }
  friends(first, second) {
    const value4 = teamOf(first) * teamSize;
    for (let index16 = value4; index16 < value4 + teamSize; index16++) {
      const value5 = index16 === first ? undefined : friendshipFor(this.ids[first], this.ids[index16]);
      const value6 = value5 && this.exchange(value5, second, first, index16, first);
      if (value6) {
        return value6;
      }
    }
    return null;
  }
  mate(value4) {
    const value5 = teamOf(value4) * teamSize;
    return value5 + (value4 - value5 + 1 + Math.floor(this.roll() * (teamSize - 1))) % teamSize;
  }
  any(value4) {
    return value4 * teamSize + Math.floor(this.roll() * teamSize);
  }
  near(state, second) {
    const value4 = (1 - teamOf(second)) * teamSize;
    const point = state.athletes[second];
    let result2 = -1;
    let result3 = 7;
    for (let index16 = value4; index16 < value4 + teamSize; index16++) {
      const value5 = lengthXZ(state.athletes[index16].x - point.x, state.athletes[index16].z - point.z);
      if (value5 < result3) {
        result3 = value5;
        result2 = index16;
      }
    }
    return result2;
  }
  texts() {
    const six = [];
    const mc = [];
    const apply3 = (items, second = {}) => {
      for (const item32 of Object.values(second).flat()) {
        if (item32) {
          items.push(item32.text, item32.back ?? "");
        }
      }
    };
    for (const item28 of this.ids) {
      apply3(six, athleteLines(item28));
      for (const item29 of this.ids) {
        apply3(six, rivalryFor(item28, item29)?.lines());
        apply3(six, friendshipFor(item28, item29)?.lines());
      }
    }
    apply3(mc, announcerLines());
    for (const item30 of this.nick) {
      for (const item31 of ["", ",", ".", "!", "?", "’s"]) {
        six.push(item30 + item31);
        mc.push(item30 + item31);
      }
    }
    return {
      six,
      mc
    };
  }
  called(first, second = false) {
    if (first < 0) {
      return "";
    }
    if (second && this.names[first] && this.coin(.75)) {
      return this.names[first];
    }
    return this.nick[first];
  }
  due(first, second) {
    if (this.level === 0 || this.level === 1 && second < 70) {
      return false;
    }
    const ratio = (first - this.mcAt) / speechTicks;
    const value4 = this.level === 1 ? 2.2 : 1;
    return ratio >= (second >= 80 ? 7 : second >= 60 ? 11 : this.mcRest) * value4;
  }
  tell(value4, weight, value5, value6, value7, value8) {
    if (this.level === 0) {
      return false;
    }
    for (const kind of value4) {
      const record = this.pick(announcerLines()[kind], value8, false);
      if (!record) {
        continue;
      }
      this.used.add(record.id);
      const values2 = fillLine(record.text, value8);
      this.mc = {
        kind,
        weight,
        from: value5 + value6,
        until: value5 + value6 + value7,
        text: values2[0].toUpperCase() + values2.slice(1)
      };
      this.mcAt = value5 + value6;
      if (kind.endsWith(".n")) {
        this.counted = this.mcAt;
      }
      this.mcRest = 13 + this.roll() * 7;
      return true;
    }
    return false;
  }
  vars(value4, value5, value6, value7, value8 = 0, value9 = true) {
    const value10 = this.called(value4, value9);
    return {
      ...(value4 >= 0 ? {
        a: value10
      } : {}),
      ...(value5 >= 0 ? {
        b: this.called(value5, value9 && (value4 < 0 || value10 === this.nick[value4]))
      } : {}),
      c: this.crews[value6],
      o: this.crews[1 - value6],
      n: spokenNumber(value8),
      d: String(value8),
      s: `${value7.score[value6]}–${value7.score[1 - value6]}`
    };
  }
  counts(first, second) {
    return first && second - this.counted >= 60 * speechTicks;
  }
  christen(x, y, z, lastName) {
    if (!z || x < 0 || this.names[x] || this.level === 0 || lastName - this.lastName < 40 * speechTicks || !this.due(lastName, 80)) {
      return false;
    }
    const values2 = nicknames[y].filter(item28 => !this.names.includes(item28));
    if (!values2.length) {
      return false;
    }
    const values3 = values2.filter(item28 => !this.heard.has(lineId(item28)));
    const values4 = values3.length ? values3 : values2;
    const value4 = values4[Math.floor(this.roll() * values4.length)];
    if (this.tell(["name"], 88, lastName, 100, 7 * speechTicks, {
      b: this.nick[x],
      x: value4
    })) {
      this.names[x] = value4;
      this.used.add(lineId(value4));
      this.lastName = lastName;
      return true;
    }
    return false;
  }
  event(event, state) {
    switch (event.type) {
      case "release":
      case "dunkStart":
        {
          this.touched[event.a] = false;
          const point = state.athletes[event.a];
          this.far[event.a] = event.type === "release" && lengthXZ(attackSign(teamOf(event.a)) * courtDimensions.hoopX - point.x, point.z) > courtDimensions.arcR;
          this.guard[event.a] = event.b >= 0 && teamOf(event.b) !== teamOf(event.a) ? event.b : this.near(state, event.a);
          return;
        }
      case "rim":
      case "board":
        if (event.a >= 0) {
          this.touched[event.a] = true;
        }
        return;
      case "poster":
        this.posterAt = event.tick;
        this.posterBy = event.a;
        this.guard[event.a] = event.b;
        return;
      case "oop":
        this.lobBy = event.b;
        this.lobAt = event.tick;
        this.flew[event.a] = event.tick;
        if (this.posterBy !== event.a || event.tick - this.posterAt > speechTicks) {
          this.guard[event.a] = this.near(state, event.a);
        }
        return;
      case "dunk":
        this.flew[event.a] = event.tick;
        if (event.b >= 0) {
          this.guard[event.a] = event.b;
        }
        return;
      case "score":
        this.seed(eventSeed(event));
        this.onScore(event, state);
        return;
      case "miss":
        this.seed(eventSeed(event));
        this.onMiss(event, state);
        return;
      case "ankles":
        this.seed(eventSeed(event));
        this.onAnkles(event, state);
        return;
      case "block":
        this.seed(eventSeed(event));
        this.onBlock(event, state);
        return;
      case "steal":
      case "intercept":
        this.seed(eventSeed(event));
        this.onSteal(event, state);
        return;
      case "dunkMiss":
        {
          this.seed(eventSeed(event));
          this.clanked[event.a] = event.tick;
          const value4 = event.b >= 0 ? event.b : this.near(state, event.a);
          if (!(this.due(event.tick, 76) && this.tell(["clank"], 76, event.tick, 90, 5 * speechTicks, this.vars(-1, event.a, teamOf(event.a), state)))) {
            this.moment("clank", value4, event.a, event.tick);
          }
          return;
        }
      case "turnover":
        if (event.a >= 0) {
          this.nights[event.a].lost++;
          if (event.b < 0) {
            return;
          }
          this.seed(eventSeed(event));
          this.christen(event.a, "lost", this.nights[event.a].lost >= 4, event.tick);
        }
        return;
      case "shotClock":
        {
          this.seed(eventSeed(event));
          const value5 = event.k === 1 ? 1 : 0;
          if (this.due(event.tick, 70)) {
            this.tell(["clock"], 70, event.tick, 50, 4 * speechTicks, this.vars(-1, -1, value5, state, this.cfg.rules.shotClock));
          }
          return;
        }
      case "tip":
        {
          this.seed(eventSeed(event));
          if (this.coin(.45)) {
            this.tell(["tip"], 40, event.tick, 40, 4 * speechTicks, this.vars(event.a, this.near(state, event.a), teamOf(event.a), state));
          }
          return;
        }
      case "gamePoint":
        if (event.v !== 2) {
          this.seed(eventSeed(event));
          this.onPoint(event, state);
        }
        return;
      case "lightsOut":
        {
          this.seed(eventSeed(event));
          this.total.lights++;
          this.dark = Math.round(event.v);
          const value6 = event.k === 1 ? 1 : 0;
          if (!(this.due(event.tick, 80) && this.coin(.5) && this.tell(["lights"], 80, event.tick, 130, 5 * speechTicks, this.vars(-1, -1, value6, state))) && event.a >= 0 && this.open(event.tick, event.tick + 110, 84)) {
            this.stage(event.tick, [this.say(event.a, "lights", -1, true), this.coin(.6) ? this.say(this.any(1 - value6), "dark", -1) : null], 84, event.tick + 110, 4 * speechTicks);
          }
          return;
        }
      case "special":
        {
          this.seed(eventSeed(event));
          this.total.lights++;
          const value7 = [null, "fire", "air.up", "freeze", "quake"][event.v];
          if (value7 && this.due(event.tick, 80)) {
            this.tell([value7], 80, event.tick, 130, 5 * speechTicks, this.vars(-1, -1, event.k === 1 ? 1 : 0, state));
          }
          return;
        }
      case "specialEnd":
        {
          if (state.phase === matchPhases.GameOver || event.a < 0) {
            return;
          }
          this.seed(eventSeed(event));
          if (this.due(event.tick, 80)) {
            this.tell(["plug"], 80, event.tick, 110, 5 * speechTicks, this.vars(event.a, -1, event.k === 1 ? 0 : 1, state));
          }
          return;
        }
      case "lightsOn":
        {
          if (state.phase === matchPhases.GameOver) {
            return;
          }
          this.seed(eventSeed(event));
          const value8 = event.k === 1 ? 1 : 0;
          if (event.v >= .5 && this.due(event.tick, 80)) {
            this.tell(["snap"], 80, event.tick, 110, 5 * speechTicks, this.vars(event.a, -1, 1 - value8, state));
          } else {
            if (event.v < .5 && this.due(event.tick, 50)) {
              this.tell(["dawn"], 50, event.tick, 30, 4 * speechTicks, this.vars(-1, -1, value8, state, this.dark));
            }
          }
          return;
        }
      case "emote":
        {
          if (event.a < 0 || state.athletes[event.a].slot < 0 || state.phase === matchPhases.GameOver || !this.open(event.tick, event.tick + 8, 72)) {
            return;
          }
          this.seed(eventSeed(event));
          this.stage(event.tick, [this.say(event.a, "up", -1, true), this.coin(.35) ? this.reply(this.any(1 - teamOf(event.a)), "down") : null], 72, event.tick + 8, 2 * speechTicks);
          return;
        }
      case "phase":
        if (event.k === matchPhases.Inbound) {
          this.seed(eventSeed(event));
          this.between(event.tick, state);
        }
        return;
      case "win":
        this.seed(eventSeed(event));
        this.onWin(event, state);
        return;
      default:
        return;
    }
  }
  onScore(event, state) {
    const value4 = event.a;
    if (value4 < 0) {
      return;
    }
    const value5 = event.k === 1 ? 1 : 0;
    const value6 = 1 - value5;
    const night = this.nights[value4];
    night.makes++;
    night.misses = 0;
    night.pts += event.v;
    const value7 = this.guard[value4];
    const matches = event.tick - this.flew[value4] < 40;
    const value8 = matches && this.posterBy === value4 && event.tick - this.posterAt < 1.5 * speechTicks;
    const value9 = !matches && this.far[value4];
    const lobBy = this.lobBy;
    const value10 = matches && lobBy >= 0 && lobBy !== value4 && event.tick - this.lobAt < 2 * speechTicks && teamOf(lobBy) === value5;
    this.lobBy = -1;
    if (value9) {
      night.deep++;
    }
    if (matches) {
      night.dunks++;
    }
    if (value8) {
      night.over++;
      this.total.posters++;
      if (value7 >= 0) {
        this.nights[value7].under++;
      }
    }
    this.far[value4] = false;
    this.lastScore = event.tick;
    this.toldDull = 0;
    if (state.phase === matchPhases.GameOver) {
      return;
    }
    const value11 = state.score[value5];
    const value12 = state.score[value6];
    const value13 = value11 + value12;
    const target = this.cfg.rules.target;
    this.behind[value6] = Math.max(this.behind[value6], value11 - value12);
    const value14 = Math.sign(state.score[0] - state.score[1]);
    const value15 = value14 !== 0 && this.leader !== -1 && this.leader !== (value14 > 0 ? 0 : 1) && value13 >= 6;
    if (value14 !== 0) {
      this.leader = value14 > 0 ? 0 : 1;
    }
    if (state.run[value6] === 0 && state.run[value5] <= event.v) {
      this.toldRun = 0;
    }
    const tick = event.tick;
    const value16 = this.vars(value4, value7, value5, state);
    const value17 = this.behind[value5];
    let enabled2 = false;
    if (value8) {
      const posters = this.total.posters;
      enabled2 = this.christen(value7, "under", value7 >= 0 && this.nights[value7].under >= 2, tick) || this.due(tick, 90) && this.tell(this.counts(posters === 3 || posters % 5 === 0, tick) ? ["poster.n", "poster"] : ["poster"], 90, tick, 150, 6 * speechTicks, {
        ...value16,
        n: spokenNumber(posters)
      });
      this.moment("poster", value4, value7, tick);
      return;
    }
    const toldGap = value11 - value12;
    if (this.christen(value4, "hot", night.makes >= 5, tick) || this.christen(value4, "dunk", night.dunks >= 4, tick) || this.christen(value4, "deep", night.deep >= 3, tick)) {
      enabled2 = true;
    } else {
      if (value17 >= 5 && toldGap >= -1 && toldGap <= 1 && this.due(tick, 82)) {
        enabled2 = this.tell(["back"], 82, tick, 60, 6 * speechTicks, {
          ...value16,
          n: spokenNumber(value17)
        });
        this.behind[value5] = 0;
      } else {
        if (state.run[value5] >= 6 && state.run[value5] >= this.toldRun + 3 && this.due(tick, 70)) {
          enabled2 = this.tell(["run"], 70, tick, 80, 6 * speechTicks, this.vars(value4, value7, value5, state, state.run[value5]));
          this.toldRun = state.run[value5];
        } else {
          if (toldGap >= 8 && toldGap >= this.toldGap + 4 && this.due(tick, 72)) {
            enabled2 = this.tell(["blow"], 72, tick, 70, 6 * speechTicks, value16);
            this.toldGap = toldGap;
          } else {
            if (!this.toldClose && Math.min(value11, value12) >= target - 5 && Math.abs(toldGap) <= 1 && this.due(tick, 66)) {
              enabled2 = this.tell(["close"], 66, tick, 60, 5 * speechTicks, value16);
              this.toldClose = true;
            } else {
              if (night.makes >= 3 && this.coin(.6) && this.due(tick, 68)) {
                enabled2 = this.tell(["hot"], 68, tick, 60, 5 * speechTicks, this.vars(value4, value7, value5, state, night.makes));
              } else {
                if (value15 && this.coin(.6) && this.due(tick, 62)) {
                  enabled2 = this.tell(["lead"], 62, tick, 90, 5 * speechTicks, value16);
                } else {
                  if (toldGap === 0 && value13 >= 8 && this.coin(.5) && this.due(tick, 58)) {
                    enabled2 = this.tell(["tie"], 58, tick, 60, 5 * speechTicks, value16);
                  } else {
                    if (this.due(tick, 48) && this.coin(.7)) {
                      enabled2 = this.tell(value10 ? ["oop", "dunk"] : matches ? ["dunk"] : value9 ? ["deep", "score"] : this.coin(.4) ? ["rhyme", "score"] : ["score", "rhyme"], 48, tick, 60, 5 * speechTicks, value10 ? this.vars(value4, lobBy, value5, state) : value16);
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    if (!enabled2 || this.foe(value4, value7, "score") >= 0) {
      this.moment(matches ? "dunk" : value9 ? "deep" : "score", value4, value7, tick);
    }
  }
  onMiss(event, state) {
    const value4 = event.a;
    if (value4 < 0 || event.tick - this.clanked[value4] < 90) {
      return;
    }
    const night = this.nights[value4];
    const enabled2 = !this.touched[value4];
    night.makes = 0;
    night.misses++;
    if (enabled2) {
      night.airs++;
      this.total.airs++;
    } else {
      night.bricks++;
      this.total.bricks++;
    }
    const bricks = this.total.bricks;
    const tick = event.tick;
    const value5 = this.vars(this.guard[value4], value4, teamOf(value4), state);
    let enabled3 = false;
    if (this.christen(value4, "brick", night.bricks + night.airs >= 4 && night.misses >= 2, tick)) {
      enabled3 = true;
    } else {
      if (enabled2 && this.due(tick, 78)) {
        enabled3 = this.tell(["air"], 78, tick, 40, 4 * speechTicks, value5);
      } else {
        if (night.misses >= 4 && this.coin(.7) && this.due(tick, 64)) {
          enabled3 = this.tell(["cold"], 64, tick, 40, 5 * speechTicks, {
            ...value5,
            n: spokenNumber(night.misses)
          });
        } else {
          if (!enabled2 && this.counts(bricks % 10 === 0, tick) && this.due(tick, 60)) {
            enabled3 = this.tell(["brick.n"], 60, tick, 40, 5 * speechTicks, {
              ...value5,
              n: spokenNumber(bricks)
            });
          } else {
            if (night.misses >= 2 && this.due(tick, 40) && this.coin(.5)) {
              enabled3 = this.tell(["brick"], 40, tick, 36, 4 * speechTicks, value5);
            }
          }
        }
      }
    }
    if (!enabled3) {
      if (enabled2) {
        this.moment("air", this.guard[value4], value4, tick);
      } else {
        if (this.guard[value4] >= 0 && this.coin(night.misses >= 2 ? .8 : .4)) {
          this.moment("brick", this.guard[value4], value4, tick);
        }
      }
    }
  }
  onAnkles(event, state) {
    if (event.b < 0) {
      return;
    }
    this.nights[event.b].fell++;
    this.total.ankles++;
    if (event.a >= 0) {
      this.nights[event.a].broke++;
    }
    const ankles = this.total.ankles;
    const tick = event.tick;
    const value4 = this.vars(event.a, event.b, teamOf(event.b) === 0 ? 1 : 0, state);
    if (event.a < 0) {
      return;
    }
    if (!this.christen(event.b, "floor", this.nights[event.b].fell >= 2, tick) && this.due(tick, 84)) {
      this.tell(this.counts(ankles === 3 || ankles % 5 === 0, tick) ? ["ankles.n", "ankles"] : ["ankles"], 84, tick, 150, 6 * speechTicks, {
        ...value4,
        n: spokenNumber(ankles)
      });
    }
    this.moment("ankles", event.a, event.b, tick);
  }
  onBlock(event, state) {
    this.nights[event.a].blocks++;
    this.total.blocks++;
    if (event.b >= 0) {
      this.nights[event.b].makes = 0;
      this.nights[event.b].misses++;
    }
    const blocks2 = this.total.blocks;
    const tick = event.tick;
    const value4 = this.vars(event.a, event.b, teamOf(event.a), state);
    let result2 = this.christen(event.a, "block", this.nights[event.a].blocks >= 3, tick);
    if (!result2 && this.due(tick, 64) && this.coin(.55)) {
      result2 = this.tell(this.counts(blocks2 === 3 || blocks2 % 5 === 0, tick) ? ["block.n", "block"] : ["block"], 64, tick, 100, 5 * speechTicks, {
        ...value4,
        n: spokenNumber(blocks2)
      });
    }
    if (!result2 || event.b >= 0 && rivalryFor(this.ids[event.a], this.ids[event.b])) {
      this.moment("block", event.a, event.b, tick);
    }
  }
  onSteal(event, state) {
    this.nights[event.a].steals++;
    this.total.steals++;
    const steals = this.total.steals;
    const tick = event.tick;
    const value4 = this.vars(event.a, event.b, teamOf(event.a), state);
    let result2 = this.christen(event.a, "steal", this.nights[event.a].steals >= 3, tick);
    if (!result2 && event.b >= 0 && this.due(tick, 50) && this.coin(.5)) {
      result2 = this.tell(this.counts(steals % 5 === 0, tick) ? ["steal.n", "steal"] : ["steal"], 50, tick, 70, 4 * speechTicks, {
        ...value4,
        n: spokenNumber(steals)
      });
    }
    if (!result2 || event.b >= 0 && rivalryFor(this.ids[event.a], this.ids[event.b])) {
      this.moment("steal", event.a, event.b, tick);
    }
  }
  onPoint(first, second) {
    const value4 = first.k === 1 ? 1 : 0;
    const value5 = this.vars(-1, -1, value4, second);
    if (Math.min(second.score[0], second.score[1]) >= this.cfg.rules.target - 1) {
      if (this.due(first.tick, 84)) {
        this.tell(["both"], 84, first.tick, 120, 5 * speechTicks, value5);
      }
      return;
    }
    if (this.coin(.5) && this.due(first.tick, 80)) {
      this.tell(["point"], 80, first.tick, 110, 5 * speechTicks, value5);
      this.drop(first.tick);
      return;
    }
    if (!this.open(first.tick, first.tick + 110, 88)) {
      return;
    }
    const value6 = second.scorer >= 0 && teamOf(second.scorer) === value4 ? second.scorer : this.any(value4);
    this.stage(first.tick, [this.say(value6, "point", -1, true), this.coin(.5) ? this.say(this.any(1 - value4), "down", -1) : null], 88, first.tick + 110, 4 * speechTicks);
  }
  onWin(event, state) {
    const value4 = event.k === 1 ? 1 : 0;
    if (this.level === 0) {
      return;
    }
    this.mc = null;
    const value5 = state.scorer >= 0 && teamOf(state.scorer) === value4 ? state.scorer : this.any(value4);
    const value6 = (1 - value4) * teamSize;
    let result2 = -1;
    let result3 = -1;
    for (let index16 = value6; index16 < value6 + teamSize; index16++) {
      const night = this.nights[index16];
      const value7 = (rivalryFor(this.ids[value5], this.ids[index16]) ? 100 : 0) + night.under * 4 + night.fell * 3 + night.bricks + night.airs * 2 + this.roll();
      if (value7 > result3) {
        result3 = value7;
        result2 = index16;
      }
    }
    const value8 = rivalryFor(this.ids[value5], this.ids[result2]);
    const value9 = value8 && this.exchange(value8, "won", value5, value5, result2);
    if (!this.stage(event.tick, value9 ?? [this.say(value5, "won", result2, true), this.say(result2, "lost", value5, true)], 100, event.tick + 110, 12 * speechTicks)) {
      return;
    }
    const items = [];
    for (let index17 = 0; index17 < athleteCount; index17++) {
      if (this.scene.lines.some(item28 => item28.who === index17)) {
        continue;
      }
      const value10 = teamOf(index17) === value4 ? this.say(index17, "won", result2, true, true) : this.say(index17, "lost", value5, true, true);
      if (value10) {
        items.push(value10);
      }
    }
    this.scene.spare = items;
  }
  between(lastPlain, second) {
    if (this.level === 0 || second.score[0] + second.score[1] === 0) {
      return;
    }
    const value4 = second.score[0] - second.score[1];
    if (this.due(lastPlain, 20) && lastPlain >= this.soon) {
      const value5 = this.idler(second);
      const value6 = this.coin(.5) ? 0 : 1;
      const value7 = this.any(value6);
      const options2 = {
        ...this.vars(-1, this.worst(1 - value6), value6, second, 0, false),
        a: this.called(value7)
      };
      if (value5 >= 0 && this.christen(value5, "none", this.coin(.6), lastPlain) || value5 >= 0 && this.coin(.3) && this.tell(["none"], 30, lastPlain, 10, 4 * speechTicks, {
        ...options2,
        b: this.called(value5)
      })) {
        return;
      }
      const crew = this.athletes[value6 * teamSize].crew;
      const value8 = this.athletes.slice(value6 * teamSize, (value6 + 1) * teamSize).every(item28 => item28.crew === crew);
      const values2 = [[`who.${this.ids[value7]}`], ["self"], ["rhyme"], [`court.${this.cfg.court}`], value8 ? [`crew.${crew}`] : ["self"], [`who.${this.ids[this.any(1 - value6)]}`], ["rhyme"]];
      const value9 = this.topics++ % values2.length;
      const value10 = values2[value9];
      if (value10[0].startsWith("who.")) {
        options2.a = this.called(this.ids.indexOf(value10[0].slice(4)));
      }
      if (value10[0] === "rhyme") {
        options2.b = this.called(this.worst(1 - value6));
      }
      if (this.tell(value10, 30, lastPlain, 10, 4.5 * speechTicks, options2)) {
        return;
      }
    }
    if (!this.open(lastPlain, lastPlain + 10, 28) || lastPlain - this.lastPlain < 9 * speechTicks) {
      return;
    }
    this.lastPlain = lastPlain;
    const value11 = value4 === 0 ? this.coin(.5) ? 0 : 1 : this.coin(.66) === value4 > 0 ? 0 : 1;
    const value12 = value4 === 0 || value11 === 0 == value4 > 0;
    const value13 = this.any(value11);
    const value14 = this.any(1 - value11);
    const value15 = value12 ? "down" : "up";
    this.stage(lastPlain, [this.say(value13, value12 ? "up" : "down", -1), this.coin(.3) ? this.coin(.5) ? this.reply(value14, value15) : this.say(value14, value15, -1) : null], 28, lastPlain + 10, 2.5 * speechTicks);
  }
  idler(value4) {
    if (Math.max(value4.score[0], value4.score[1]) < 9) {
      return -1;
    }
    let result2 = -1;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      if (value4.stats[index16].pts === 0 && !this.names[index16]) {
        if (result2 >= 0) {
          return -1;
        }
        result2 = index16;
      }
    }
    return result2;
  }
  worst(value4) {
    let result2 = value4 * teamSize;
    let result3 = -1;
    for (let index16 = result2; index16 < (value4 + 1) * teamSize; index16++) {
      const night = this.nights[index16];
      const value5 = night.fell * 2 + night.under * 3 + night.bricks + night.airs * 2 + this.roll();
      if (value5 > result3) {
        result3 = value5;
        result2 = index16;
      }
    }
    return result2;
  }
  update(state) {
    if (this.level === 0 || (this.scene && state.tick > this.scene.until && (this.scene = null), this.mc && state.tick > this.mc.until && (this.mc = null), state.phase !== matchPhases.Live)) {
      return;
    }
    const value4 = state.tick - state.tick % 30;
    const toldDull = value4 - Math.max(this.lastScore, 0);
    if (!(toldDull < 38 * speechTicks || toldDull < this.toldDull + 30 * speechTicks || !this.due(value4, 60))) {
      this.toldDull = toldDull;
      this.seed(value4);
      this.tell(["dull"], 60, value4, 0, 4 * speechTicks, this.vars(-1, -1, 0, state));
    }
  }
  hold(tick) {
    const {
      scene,
      mc
    } = this;
    const value4 = tick + 18;
    if (scene && scene.from < value4) {
      const value5 = value4 - scene.from;
      scene.from += value5;
      scene.until += value5;
    }
    if (mc && mc.from < value4) {
      const value6 = value4 - mc.from;
      mc.from += value6;
      mc.until += value6;
    }
  }
  get next() {
    return this.scene;
  }
  takeScene() {
    const scene = this.scene;
    this.scene = null;
    return scene;
  }
  get nextMc() {
    return this.mc;
  }
  takeMc() {
    const mc = this.mc;
    this.mc = null;
    return mc;
  }
  swap(record) {
    if (record?.id) {
      this.used.add(record.id);
    }
  }
  lastWord(first, second) {
    const value4 = first.winner === 1 ? 1 : 0;
    const value5 = first.score[value4] - first.score[1 - value4];
    const value6 = value5 >= 8 ? "won.blow" : second >= 5 ? "won.back" : value5 <= 2 ? "won.close" : "won";
    this.seed(hashText(`${first.score[0]}-${first.score[1]}`));
    const value7 = this.vars(-1, -1, value4, first);
    const record = this.pick(announcerLines()[value6], value7, false) ?? this.pick(announcerLines().won, value7, false) ?? this.pick(announcerLines()[value6], value7, true);
    if (record) {
      this.used.add(record.id);
    }
    if (record) {
      return fillLine(record.text, value7);
    }
    return "";
  }
}

export { CommentaryDirector, speechLevel }
