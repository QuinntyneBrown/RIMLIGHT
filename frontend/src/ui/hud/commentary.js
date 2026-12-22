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
// Seed dialogue choices per event, exclude lines already used this match and schedule athlete exchanges and announcer lines independently in 60 Hz ticks according to speech level and priority.
class CommentaryDirector {
  constructor(config, crews2, settings) {
    this.cfg = config;
    this.crews = crews2;
    this.level = config.rules.practice ? 0 : settings.level;
    this.heard = settings.heard ?? new Set();
    this.athletes = config.athletes;
    this.ids = config.athletes.map(record => record.id);
    this.nick = config.athletes.map(item28 => item28.nick.toUpperCase());
    this.blade = hasBlade(config.athletes);
    this.seed(24301);
    if (this.level === 0) {
      return;
    }
    for (const item26 of this.ids) {
      athleteLines(item26);
      for (const item27 of this.ids) {
        rivalryFor(item26, item27)?.lines();
        friendshipFor(item26, item27)?.lines();
      }
    }
    const openingTeam = this.coin(.5) ? 0 : 1;
    const openingTopics = settings.again ? ["again", `open.${config.court}`, "open"] : this.coin(.55) ? [`open.${config.court}`, "open"] : ["open", `open.${config.court}`];
    this.tell(openingTopics, 70, 0, 0, 9 * speechTicks, {
      c: crews2[openingTeam],
      o: crews2[1 - openingTeam]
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
  tune(speechLevel2) {
    if (!this.cfg.rules.practice) {
      this.level = speechLevel2;
      if (speechLevel2 === 0) {
        this.scene = null;
        this.mc = null;
      }
    }
  }
  seed(salt) {
    this.rng.rng = (this.cfg.seed ^ salt) >>> 0;
  }
  roll() {
    return randomUnit(this.rng);
  }
  coin(probability) {
    return this.roll() < probability;
  }
  pick(choices, vars, includeRecent) {
    let chosen = null;
    let bestRoll = -1;
    for (const item26 of choices ?? []) {
      const value4 = this.roll();
      if (!(this.used.has(item26.id) || !includeRecent && this.heard.has(item26.id) || item26.text.includes("{b}") && !vars.b || item26.text.includes("{a}") && !vars.a || this.blade && refersToLegs(item26))) {
        if (value4 > bestRoll) {
          bestRoll = value4;
          chosen = item26;
        }
      }
    }
    return chosen;
  }
  say(who, category, other, allowRecent = false, preview = false) {
    const values2 = other >= 0 ? {
      b: this.nick[other]
    } : {};
    const script = athleteLines(this.ids[who]);
    for (const item26 of allowRecent ? [false, true] : [false]) {
      for (let index16 = category; index16; index16 = fallbackLines[index16]) {
        const record = this.pick(script[index16], values2, item26);
        if (record) {
          if (!preview) {
            this.used.add(record.id);
          }
          return {
            who,
            text: fillLine(record.text, values2),
            id: record.id
          };
        }
      }
    }
    return null;
  }
  reply(speaker, fallbackTopic, otherAthlete = -1) {
    return this.say(speaker, "back", otherAthlete) ?? this.say(speaker, fallbackTopic, otherAthlete);
  }
  exchange(pair, tag, source, who, other) {
    const subjectKey = pair.a === this.ids[source] ? "a" : "b";
    const exchangeLine = this.pick(pair.lines()[`${subjectKey}.${tag}`], {}, false);
    if (!exchangeLine || !exchangeLine.back) {
      return null;
    }
    this.used.add(exchangeLine.id);
    return [{
      who,
      text: exchangeLine.text
    }, {
      who: other,
      text: exchangeLine.back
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
    const lines = phrases2.filter(item26 => item26 !== null);
    if (!lines.length) {
      return false;
    }
    this.drop(tick);
    this.scene = {
      weight,
      from: start,
      until: start + lifetime,
      lines
    };
    this.soon = start;
    this.heavy = weight;
    this.words = lines;
    for (const line of lines) {
      this.nights[line.who].said++;
    }
    this.free = start + (lines.length > 1 ? replyDelayTicks + phraseTicks(lines[1].text) : phraseTicks(lines[0].text));
    return true;
  }
  drop(tick) {
    if (tick < this.soon) {
      for (const word of this.words) {
        this.nights[word.who].said--;
      }
    }
    this.scene = null;
    this.soon = -9999;
    this.words = [];
  }
  moment(kind, star, other, tick) {
    const rule = momentRules[kind];
    const startTick = tick + rule.wait;
    if (!this.open(tick, startTick, rule.weight)) {
      return false;
    }
    const windowTicks = (rule.weight >= 80 ? 5 : 3) * speechTicks;
    if (rule.feud) {
      const value4 = this.foe(star, other, rule.feud);
      const value5 = value4 < 0 ? null : rivalryFor(this.ids[star], this.ids[value4]);
      if (value5 && this.coin(value4 === other ? .85 : .4)) {
        const value6 = this.exchange(value5, rule.feud, star, star, value4) ?? (rule.feud === "down" ? this.exchange(value5, "score", star, star, value4) : null);
        if (value6) {
          return this.stage(tick, value6, rule.weight + 8, startTick, windowTicks);
        }
      }
    }
    const speakerRoll = this.roll();
    const inviteReply = this.coin(rule.back);
    const speakerOrder = speakerRoll < rule.first[2] ? [2, 0, 1] : speakerRoll < rule.first[2] + rule.first[1] ? [1, 0, 2] : [0, 1, 2];
    for (const item26 of rule.weight >= 70 ? [false, true] : [false]) {
      for (const item27 of speakerOrder) {
        const items = item27 === 2 ? this.aside(kind, star, other, item26) : item27 === 1 ? other < 0 ? [] : [this.say(other, rule.theirs, star, item26)] : [this.say(star, rule.own, other, item26)];
        if (item27 === 0 && items[0] && other >= 0 && inviteReply) {
          items.push(rule.theirs !== "flat" && this.coin(.5) ? this.reply(other, rule.theirs, star) : this.say(other, rule.theirs, star));
        }
        if (this.stage(tick, items, rule.weight, startTick, windowTicks)) {
          return true;
        }
      }
    }
    return false;
  }
  aside(kind, actor, opponent, retryRecent) {
    const positive = kind !== "brick" && kind !== "air" && kind !== "clank";
    const subject = positive ? actor : opponent;
    if (subject < 0) {
      return [];
    }
    return this.friends(subject, positive ? "good" : "bad") ?? [this.say(this.mate(subject), positive ? "yes" : "no", -1, retryRecent)];
  }
  foe(actor, opponent, topic) {
    if (opponent >= 0 && rivalryFor(this.ids[actor], this.ids[opponent])) {
      return opponent;
    }
    if (topic !== "score") {
      return -1;
    }
    const opposingStart = (1 - teamOf(actor)) * teamSize;
    for (let index16 = opposingStart; index16 < opposingStart + teamSize; index16++) {
      if (rivalryFor(this.ids[actor], this.ids[index16])) {
        return index16;
      }
    }
    return -1;
  }
  friends(subject, topic) {
    const teamStart = teamOf(subject) * teamSize;
    for (let index16 = teamStart; index16 < teamStart + teamSize; index16++) {
      const value4 = index16 === subject ? undefined : friendshipFor(this.ids[subject], this.ids[index16]);
      const value5 = value4 && this.exchange(value4, topic, subject, index16, subject);
      if (value5) {
        return value5;
      }
    }
    return null;
  }
  mate(athleteIndex) {
    const teamStart = teamOf(athleteIndex) * teamSize;
    return teamStart + (athleteIndex - teamStart + 1 + Math.floor(this.roll() * (teamSize - 1))) % teamSize;
  }
  any(team) {
    return team * teamSize + Math.floor(this.roll() * teamSize);
  }
  near(view, athleteIndex) {
    const opposingStart = (1 - teamOf(athleteIndex)) * teamSize;
    const athlete = view.athletes[athleteIndex];
    let nearest = -1;
    let bestDistance = 7;
    for (let index16 = opposingStart; index16 < opposingStart + teamSize; index16++) {
      const value4 = lengthXZ(view.athletes[index16].x - athlete.x, view.athletes[index16].z - athlete.z);
      if (value4 < bestDistance) {
        bestDistance = value4;
        nearest = index16;
      }
    }
    return nearest;
  }
  texts() {
    const athleteTexts = [];
    const announcerTexts = [];
    const collectLines = (items, second = {}) => {
      for (const item30 of Object.values(second).flat()) {
        if (item30) {
          items.push(item30.text, item30.back ?? "");
        }
      }
    };
    for (const item26 of this.ids) {
      collectLines(athleteTexts, athleteLines(item26));
      for (const item27 of this.ids) {
        collectLines(athleteTexts, rivalryFor(item26, item27)?.lines());
        collectLines(athleteTexts, friendshipFor(item26, item27)?.lines());
      }
    }
    collectLines(announcerTexts, announcerLines());
    for (const item28 of this.nick) {
      for (const item29 of ["", ",", ".", "!", "?", "’s"]) {
        athleteTexts.push(item28 + item29);
        announcerTexts.push(item28 + item29);
      }
    }
    return {
      six: athleteTexts,
      mc: announcerTexts
    };
  }
  called(athleteIndex, allowAlias = false) {
    if (athleteIndex < 0) {
      return "";
    }
    if (allowAlias && this.names[athleteIndex] && this.coin(.75)) {
      return this.names[athleteIndex];
    }
    return this.nick[athleteIndex];
  }
  due(tick, priority) {
    if (this.level === 0 || this.level === 1 && priority < 70) {
      return false;
    }
    const secondsSinceCue = (tick - this.mcAt) / speechTicks;
    const intervalScale = this.level === 1 ? 2.2 : 1;
    return secondsSinceCue >= (priority >= 80 ? 7 : priority >= 60 ? 11 : this.mcRest) * intervalScale;
  }
  tell(topics, priority, tick, delayTicks, windowTicks, values2) {
    if (this.level === 0) {
      return false;
    }
    for (const kind of topics) {
      const record = this.pick(announcerLines()[kind], values2, false);
      if (!record) {
        continue;
      }
      this.used.add(record.id);
      const values3 = fillLine(record.text, values2);
      this.mc = {
        kind,
        weight: priority,
        from: tick + delayTicks,
        until: tick + delayTicks + windowTicks,
        text: values3[0].toUpperCase() + values3.slice(1)
      };
      this.mcAt = tick + delayTicks;
      if (kind.endsWith(".n")) {
        this.counted = this.mcAt;
      }
      this.mcRest = 13 + this.roll() * 7;
      return true;
    }
    return false;
  }
  vars(actor, otherAthlete, team, view, count = 0, allowAliases = true) {
    const actorName = this.called(actor, allowAliases);
    return {
      ...(actor >= 0 ? {
        a: actorName
      } : {}),
      ...(otherAthlete >= 0 ? {
        b: this.called(otherAthlete, allowAliases && (actor < 0 || actorName === this.nick[actor]))
      } : {}),
      c: this.crews[team],
      o: this.crews[1 - team],
      n: spokenNumber(count),
      d: String(count),
      s: `${view.score[team]}–${view.score[1 - team]}`
    };
  }
  counts(milestone, tick) {
    return milestone && tick - this.counted >= 60 * speechTicks;
  }
  christen(athleteIndex, category, eligible, tick) {
    if (!eligible || athleteIndex < 0 || this.names[athleteIndex] || this.level === 0 || tick - this.lastName < 40 * speechTicks || !this.due(tick, 80)) {
      return false;
    }
    const available = nicknames[category].filter(item26 => !this.names.includes(item26));
    if (!available.length) {
      return false;
    }
    const unheard = available.filter(item26 => !this.heard.has(lineId(item26)));
    const pool = unheard.length ? unheard : available;
    const alias = pool[Math.floor(this.roll() * pool.length)];
    if (this.tell(["name"], 88, tick, 100, 7 * speechTicks, {
      b: this.nick[athleteIndex],
      x: alias
    })) {
      this.names[athleteIndex] = alias;
      this.used.add(lineId(alias));
      this.lastName = tick;
      return true;
    }
    return false;
  }
  event(event, view) {
    switch (event.type) {
      case "release":
      case "dunkStart":
        {
          this.touched[event.a] = false;
          const point = view.athletes[event.a];
          this.far[event.a] = event.type === "release" && lengthXZ(attackSign(teamOf(event.a)) * courtDimensions.hoopX - point.x, point.z) > courtDimensions.arcR;
          this.guard[event.a] = event.b >= 0 && teamOf(event.b) !== teamOf(event.a) ? event.b : this.near(view, event.a);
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
          this.guard[event.a] = this.near(view, event.a);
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
        this.onScore(event, view);
        return;
      case "miss":
        this.seed(eventSeed(event));
        this.onMiss(event, view);
        return;
      case "ankles":
        this.seed(eventSeed(event));
        this.onAnkles(event, view);
        return;
      case "block":
        this.seed(eventSeed(event));
        this.onBlock(event, view);
        return;
      case "steal":
      case "intercept":
        this.seed(eventSeed(event));
        this.onSteal(event, view);
        return;
      case "dunkMiss":
        {
          this.seed(eventSeed(event));
          this.clanked[event.a] = event.tick;
          const value4 = event.b >= 0 ? event.b : this.near(view, event.a);
          if (!(this.due(event.tick, 76) && this.tell(["clank"], 76, event.tick, 90, 5 * speechTicks, this.vars(-1, event.a, teamOf(event.a), view)))) {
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
            this.tell(["clock"], 70, event.tick, 50, 4 * speechTicks, this.vars(-1, -1, value5, view, this.cfg.rules.shotClock));
          }
          return;
        }
      case "tip":
        {
          this.seed(eventSeed(event));
          if (this.coin(.45)) {
            this.tell(["tip"], 40, event.tick, 40, 4 * speechTicks, this.vars(event.a, this.near(view, event.a), teamOf(event.a), view));
          }
          return;
        }
      case "gamePoint":
        if (event.v !== 2) {
          this.seed(eventSeed(event));
          this.onPoint(event, view);
        }
        return;
      case "lightsOut":
        {
          this.seed(eventSeed(event));
          this.total.lights++;
          this.dark = Math.round(event.v);
          const value6 = event.k === 1 ? 1 : 0;
          if (!(this.due(event.tick, 80) && this.coin(.5) && this.tell(["lights"], 80, event.tick, 130, 5 * speechTicks, this.vars(-1, -1, value6, view))) && event.a >= 0 && this.open(event.tick, event.tick + 110, 84)) {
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
            this.tell([value7], 80, event.tick, 130, 5 * speechTicks, this.vars(-1, -1, event.k === 1 ? 1 : 0, view));
          }
          return;
        }
      case "specialEnd":
        {
          if (view.phase === matchPhases.GameOver || event.a < 0) {
            return;
          }
          this.seed(eventSeed(event));
          if (this.due(event.tick, 80)) {
            this.tell(["plug"], 80, event.tick, 110, 5 * speechTicks, this.vars(event.a, -1, event.k === 1 ? 0 : 1, view));
          }
          return;
        }
      case "lightsOn":
        {
          if (view.phase === matchPhases.GameOver) {
            return;
          }
          this.seed(eventSeed(event));
          const value8 = event.k === 1 ? 1 : 0;
          if (event.v >= .5 && this.due(event.tick, 80)) {
            this.tell(["snap"], 80, event.tick, 110, 5 * speechTicks, this.vars(event.a, -1, 1 - value8, view));
          } else {
            if (event.v < .5 && this.due(event.tick, 50)) {
              this.tell(["dawn"], 50, event.tick, 30, 4 * speechTicks, this.vars(-1, -1, value8, view, this.dark));
            }
          }
          return;
        }
      case "emote":
        {
          if (event.a < 0 || view.athletes[event.a].slot < 0 || view.phase === matchPhases.GameOver || !this.open(event.tick, event.tick + 8, 72)) {
            return;
          }
          this.seed(eventSeed(event));
          this.stage(event.tick, [this.say(event.a, "up", -1, true), this.coin(.35) ? this.reply(this.any(1 - teamOf(event.a)), "down") : null], 72, event.tick + 8, 2 * speechTicks);
          return;
        }
      case "phase":
        if (event.k === matchPhases.Inbound) {
          this.seed(eventSeed(event));
          this.between(event.tick, view);
        }
        return;
      case "win":
        this.seed(eventSeed(event));
        this.onWin(event, view);
        return;
      default:
        return;
    }
  }
  onScore(event, state) {
    const scorer = event.a;
    if (scorer < 0) {
      return;
    }
    const team = event.k === 1 ? 1 : 0;
    const opponentTeam = 1 - team;
    const scorerStats = this.nights[scorer];
    scorerStats.makes++;
    scorerStats.misses = 0;
    scorerStats.pts += event.v;
    const defender = this.guard[scorer];
    const wasDunk = event.tick - this.flew[scorer] < 40;
    const wasPoster = wasDunk && this.posterBy === scorer && event.tick - this.posterAt < 1.5 * speechTicks;
    const wasDeep = !wasDunk && this.far[scorer];
    const lobPasser = this.lobBy;
    const wasAlleyOop = wasDunk && lobPasser >= 0 && lobPasser !== scorer && event.tick - this.lobAt < 2 * speechTicks && teamOf(lobPasser) === team;
    this.lobBy = -1;
    if (wasDeep) {
      scorerStats.deep++;
    }
    if (wasDunk) {
      scorerStats.dunks++;
    }
    if (wasPoster) {
      scorerStats.over++;
      this.total.posters++;
      if (defender >= 0) {
        this.nights[defender].under++;
      }
    }
    this.far[scorer] = false;
    this.lastScore = event.tick;
    this.toldDull = 0;
    if (state.phase === matchPhases.GameOver) {
      return;
    }
    const teamScore = state.score[team];
    const opponentScore = state.score[opponentTeam];
    const combinedScore = teamScore + opponentScore;
    const target = this.cfg.rules.target;
    this.behind[opponentTeam] = Math.max(this.behind[opponentTeam], teamScore - opponentScore);
    const leadSign = Math.sign(state.score[0] - state.score[1]);
    const leadChanged = leadSign !== 0 && this.leader !== -1 && this.leader !== (leadSign > 0 ? 0 : 1) && combinedScore >= 6;
    if (leadSign !== 0) {
      this.leader = leadSign > 0 ? 0 : 1;
    }
    if (state.run[opponentTeam] === 0 && state.run[team] <= event.v) {
      this.toldRun = 0;
    }
    const tick = event.tick;
    const values2 = this.vars(scorer, defender, team, state);
    const priorDeficit = this.behind[team];
    let announced = false;
    if (wasPoster) {
      const posters = this.total.posters;
      announced = this.christen(defender, "under", defender >= 0 && this.nights[defender].under >= 2, tick) || this.due(tick, 90) && this.tell(this.counts(posters === 3 || posters % 5 === 0, tick) ? ["poster.n", "poster"] : ["poster"], 90, tick, 150, 6 * speechTicks, {
        ...values2,
        n: spokenNumber(posters)
      });
      this.moment("poster", scorer, defender, tick);
      return;
    }
    const margin = teamScore - opponentScore;
    if (this.christen(scorer, "hot", scorerStats.makes >= 5, tick) || this.christen(scorer, "dunk", scorerStats.dunks >= 4, tick) || this.christen(scorer, "deep", scorerStats.deep >= 3, tick)) {
      announced = true;
    } else {
      if (priorDeficit >= 5 && margin >= -1 && margin <= 1 && this.due(tick, 82)) {
        announced = this.tell(["back"], 82, tick, 60, 6 * speechTicks, {
          ...values2,
          n: spokenNumber(priorDeficit)
        });
        this.behind[team] = 0;
      } else {
        if (state.run[team] >= 6 && state.run[team] >= this.toldRun + 3 && this.due(tick, 70)) {
          announced = this.tell(["run"], 70, tick, 80, 6 * speechTicks, this.vars(scorer, defender, team, state, state.run[team]));
          this.toldRun = state.run[team];
        } else {
          if (margin >= 8 && margin >= this.toldGap + 4 && this.due(tick, 72)) {
            announced = this.tell(["blow"], 72, tick, 70, 6 * speechTicks, values2);
            this.toldGap = margin;
          } else {
            if (!this.toldClose && Math.min(teamScore, opponentScore) >= target - 5 && Math.abs(margin) <= 1 && this.due(tick, 66)) {
              announced = this.tell(["close"], 66, tick, 60, 5 * speechTicks, values2);
              this.toldClose = true;
            } else {
              if (scorerStats.makes >= 3 && this.coin(.6) && this.due(tick, 68)) {
                announced = this.tell(["hot"], 68, tick, 60, 5 * speechTicks, this.vars(scorer, defender, team, state, scorerStats.makes));
              } else {
                if (leadChanged && this.coin(.6) && this.due(tick, 62)) {
                  announced = this.tell(["lead"], 62, tick, 90, 5 * speechTicks, values2);
                } else {
                  if (margin === 0 && combinedScore >= 8 && this.coin(.5) && this.due(tick, 58)) {
                    announced = this.tell(["tie"], 58, tick, 60, 5 * speechTicks, values2);
                  } else {
                    if (this.due(tick, 48) && this.coin(.7)) {
                      announced = this.tell(wasAlleyOop ? ["oop", "dunk"] : wasDunk ? ["dunk"] : wasDeep ? ["deep", "score"] : this.coin(.4) ? ["rhyme", "score"] : ["score", "rhyme"], 48, tick, 60, 5 * speechTicks, wasAlleyOop ? this.vars(scorer, lobPasser, team, state) : values2);
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    if (!announced || this.foe(scorer, defender, "score") >= 0) {
      this.moment(wasDunk ? "dunk" : wasDeep ? "deep" : "score", scorer, defender, tick);
    }
  }
  onMiss(event, state) {
    const shooter = event.a;
    if (shooter < 0 || event.tick - this.clanked[shooter] < 90) {
      return;
    }
    const shooterStats = this.nights[shooter];
    const airball = !this.touched[shooter];
    shooterStats.makes = 0;
    shooterStats.misses++;
    if (airball) {
      shooterStats.airs++;
      this.total.airs++;
    } else {
      shooterStats.bricks++;
      this.total.bricks++;
    }
    const totalBricks = this.total.bricks;
    const tick = event.tick;
    const values2 = this.vars(this.guard[shooter], shooter, teamOf(shooter), state);
    let announced = false;
    if (this.christen(shooter, "brick", shooterStats.bricks + shooterStats.airs >= 4 && shooterStats.misses >= 2, tick)) {
      announced = true;
    } else {
      if (airball && this.due(tick, 78)) {
        announced = this.tell(["air"], 78, tick, 40, 4 * speechTicks, values2);
      } else {
        if (shooterStats.misses >= 4 && this.coin(.7) && this.due(tick, 64)) {
          announced = this.tell(["cold"], 64, tick, 40, 5 * speechTicks, {
            ...values2,
            n: spokenNumber(shooterStats.misses)
          });
        } else {
          if (!airball && this.counts(totalBricks % 10 === 0, tick) && this.due(tick, 60)) {
            announced = this.tell(["brick.n"], 60, tick, 40, 5 * speechTicks, {
              ...values2,
              n: spokenNumber(totalBricks)
            });
          } else {
            if (shooterStats.misses >= 2 && this.due(tick, 40) && this.coin(.5)) {
              announced = this.tell(["brick"], 40, tick, 36, 4 * speechTicks, values2);
            }
          }
        }
      }
    }
    if (!announced) {
      if (airball) {
        this.moment("air", this.guard[shooter], shooter, tick);
      } else {
        if (this.guard[shooter] >= 0 && this.coin(shooterStats.misses >= 2 ? .8 : .4)) {
          this.moment("brick", this.guard[shooter], shooter, tick);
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
    const totalAnkleBreaks = this.total.ankles;
    const tick = event.tick;
    const values2 = this.vars(event.a, event.b, teamOf(event.b) === 0 ? 1 : 0, state);
    if (event.a < 0) {
      return;
    }
    if (!this.christen(event.b, "floor", this.nights[event.b].fell >= 2, tick) && this.due(tick, 84)) {
      this.tell(this.counts(totalAnkleBreaks === 3 || totalAnkleBreaks % 5 === 0, tick) ? ["ankles.n", "ankles"] : ["ankles"], 84, tick, 150, 6 * speechTicks, {
        ...values2,
        n: spokenNumber(totalAnkleBreaks)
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
    const totalBlocks = this.total.blocks;
    const tick = event.tick;
    const values2 = this.vars(event.a, event.b, teamOf(event.a), state);
    let announced = this.christen(event.a, "block", this.nights[event.a].blocks >= 3, tick);
    if (!announced && this.due(tick, 64) && this.coin(.55)) {
      announced = this.tell(this.counts(totalBlocks === 3 || totalBlocks % 5 === 0, tick) ? ["block.n", "block"] : ["block"], 64, tick, 100, 5 * speechTicks, {
        ...values2,
        n: spokenNumber(totalBlocks)
      });
    }
    if (!announced || event.b >= 0 && rivalryFor(this.ids[event.a], this.ids[event.b])) {
      this.moment("block", event.a, event.b, tick);
    }
  }
  onSteal(event, state) {
    this.nights[event.a].steals++;
    this.total.steals++;
    const totalSteals = this.total.steals;
    const tick = event.tick;
    const values2 = this.vars(event.a, event.b, teamOf(event.a), state);
    let announced = this.christen(event.a, "steal", this.nights[event.a].steals >= 3, tick);
    if (!announced && event.b >= 0 && this.due(tick, 50) && this.coin(.5)) {
      announced = this.tell(this.counts(totalSteals % 5 === 0, tick) ? ["steal.n", "steal"] : ["steal"], 50, tick, 70, 4 * speechTicks, {
        ...values2,
        n: spokenNumber(totalSteals)
      });
    }
    if (!announced || event.b >= 0 && rivalryFor(this.ids[event.a], this.ids[event.b])) {
      this.moment("steal", event.a, event.b, tick);
    }
  }
  onPoint(event, view) {
    const team = event.k === 1 ? 1 : 0;
    const values2 = this.vars(-1, -1, team, view);
    if (Math.min(view.score[0], view.score[1]) >= this.cfg.rules.target - 1) {
      if (this.due(event.tick, 84)) {
        this.tell(["both"], 84, event.tick, 120, 5 * speechTicks, values2);
      }
      return;
    }
    if (this.coin(.5) && this.due(event.tick, 80)) {
      this.tell(["point"], 80, event.tick, 110, 5 * speechTicks, values2);
      this.drop(event.tick);
      return;
    }
    if (!this.open(event.tick, event.tick + 110, 88)) {
      return;
    }
    const speaker = view.scorer >= 0 && teamOf(view.scorer) === team ? view.scorer : this.any(team);
    this.stage(event.tick, [this.say(speaker, "point", -1, true), this.coin(.5) ? this.say(this.any(1 - team), "down", -1) : null], 88, event.tick + 110, 4 * speechTicks);
  }
  onWin(event, state) {
    const winningTeam = event.k === 1 ? 1 : 0;
    if (this.level === 0) {
      return;
    }
    this.mc = null;
    const winnerSpeaker = state.scorer >= 0 && teamOf(state.scorer) === winningTeam ? state.scorer : this.any(winningTeam);
    const losingStart = (1 - winningTeam) * teamSize;
    let loserSpeaker = -1;
    let bestWeight = -1;
    for (let index16 = losingStart; index16 < losingStart + teamSize; index16++) {
      const night = this.nights[index16];
      const value4 = (rivalryFor(this.ids[winnerSpeaker], this.ids[index16]) ? 100 : 0) + night.under * 4 + night.fell * 3 + night.bricks + night.airs * 2 + this.roll();
      if (value4 > bestWeight) {
        bestWeight = value4;
        loserSpeaker = index16;
      }
    }
    const rivalry = rivalryFor(this.ids[winnerSpeaker], this.ids[loserSpeaker]);
    const exchange = rivalry && this.exchange(rivalry, "won", winnerSpeaker, winnerSpeaker, loserSpeaker);
    if (!this.stage(event.tick, exchange ?? [this.say(winnerSpeaker, "won", loserSpeaker, true), this.say(loserSpeaker, "lost", winnerSpeaker, true)], 100, event.tick + 110, 12 * speechTicks)) {
      return;
    }
    const alternateLines = [];
    for (let index17 = 0; index17 < athleteCount; index17++) {
      if (this.scene.lines.some(item26 => item26.who === index17)) {
        continue;
      }
      const value5 = teamOf(index17) === winningTeam ? this.say(index17, "won", loserSpeaker, true, true) : this.say(index17, "lost", winnerSpeaker, true, true);
      if (value5) {
        alternateLines.push(value5);
      }
    }
    this.scene.spare = alternateLines;
  }
  between(tick, view) {
    if (this.level === 0 || view.score[0] + view.score[1] === 0) {
      return;
    }
    const scoreGap = view.score[0] - view.score[1];
    if (this.due(tick, 20) && tick >= this.soon) {
      const value4 = this.idler(view);
      const value5 = this.coin(.5) ? 0 : 1;
      const value6 = this.any(value5);
      const options2 = {
        ...this.vars(-1, this.worst(1 - value5), value5, view, 0, false),
        a: this.called(value6)
      };
      if (value4 >= 0 && this.christen(value4, "none", this.coin(.6), tick) || value4 >= 0 && this.coin(.3) && this.tell(["none"], 30, tick, 10, 4 * speechTicks, {
        ...options2,
        b: this.called(value4)
      })) {
        return;
      }
      const crew = this.athletes[value5 * teamSize].crew;
      const value7 = this.athletes.slice(value5 * teamSize, (value5 + 1) * teamSize).every(item26 => item26.crew === crew);
      const values2 = [[`who.${this.ids[value6]}`], ["self"], ["rhyme"], [`court.${this.cfg.court}`], value7 ? [`crew.${crew}`] : ["self"], [`who.${this.ids[this.any(1 - value5)]}`], ["rhyme"]];
      const value8 = this.topics++ % values2.length;
      const value9 = values2[value8];
      if (value9[0].startsWith("who.")) {
        options2.a = this.called(this.ids.indexOf(value9[0].slice(4)));
      }
      if (value9[0] === "rhyme") {
        options2.b = this.called(this.worst(1 - value5));
      }
      if (this.tell(value9, 30, tick, 10, 4.5 * speechTicks, options2)) {
        return;
      }
    }
    if (!this.open(tick, tick + 10, 28) || tick - this.lastPlain < 9 * speechTicks) {
      return;
    }
    this.lastPlain = tick;
    const team = scoreGap === 0 ? this.coin(.5) ? 0 : 1 : this.coin(.66) === scoreGap > 0 ? 0 : 1;
    const tiedOrAhead = scoreGap === 0 || team === 0 == scoreGap > 0;
    const speaker = this.any(team);
    const opponent = this.any(1 - team);
    const replyTopic = tiedOrAhead ? "down" : "up";
    this.stage(tick, [this.say(speaker, tiedOrAhead ? "up" : "down", -1), this.coin(.3) ? this.coin(.5) ? this.reply(opponent, replyTopic) : this.say(opponent, replyTopic, -1) : null], 28, tick + 10, 2.5 * speechTicks);
  }
  idler(view) {
    if (Math.max(view.score[0], view.score[1]) < 9) {
      return -1;
    }
    let scorelessAthlete = -1;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      if (view.stats[index16].pts === 0 && !this.names[index16]) {
        if (scorelessAthlete >= 0) {
          return -1;
        }
        scorelessAthlete = index16;
      }
    }
    return scorelessAthlete;
  }
  worst(team) {
    let athleteIndex = team * teamSize;
    let bestWeight = -1;
    for (let index16 = athleteIndex; index16 < (team + 1) * teamSize; index16++) {
      const night = this.nights[index16];
      const value4 = night.fell * 2 + night.under * 3 + night.bricks + night.airs * 2 + this.roll();
      if (value4 > bestWeight) {
        bestWeight = value4;
        athleteIndex = index16;
      }
    }
    return athleteIndex;
  }
  update(state) {
    if (this.level === 0 || (this.scene && state.tick > this.scene.until && (this.scene = null), this.mc && state.tick > this.mc.until && (this.mc = null), state.phase !== matchPhases.Live)) {
      return;
    }
    const halfSecondTick = state.tick - state.tick % 30;
    const scorelessTicks = halfSecondTick - Math.max(this.lastScore, 0);
    if (!(scorelessTicks < 38 * speechTicks || scorelessTicks < this.toldDull + 30 * speechTicks || !this.due(halfSecondTick, 60))) {
      this.toldDull = scorelessTicks;
      this.seed(halfSecondTick);
      this.tell(["dull"], 60, halfSecondTick, 0, 4 * speechTicks, this.vars(-1, -1, 0, state));
    }
  }
  hold(tick) {
    const {
      scene,
      mc: announcerLine
    } = this;
    const earliestTick = tick + 18;
    if (scene && scene.from < earliestTick) {
      const value4 = earliestTick - scene.from;
      scene.from += value4;
      scene.until += value4;
    }
    if (announcerLine && announcerLine.from < earliestTick) {
      const value5 = earliestTick - announcerLine.from;
      announcerLine.from += value5;
      announcerLine.until += value5;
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
    const announcerLine = this.mc;
    this.mc = null;
    return announcerLine;
  }
  swap(substituteLine) {
    if (substituteLine?.id) {
      this.used.add(substituteLine.id);
    }
  }
  lastWord(results, winnerMaxDeficit) {
    const winningTeam = results.winner === 1 ? 1 : 0;
    const margin = results.score[winningTeam] - results.score[1 - winningTeam];
    const topic = margin >= 8 ? "won.blow" : winnerMaxDeficit >= 5 ? "won.back" : margin <= 2 ? "won.close" : "won";
    this.seed(hashText(`${results.score[0]}-${results.score[1]}`));
    const values2 = this.vars(-1, -1, winningTeam, results);
    const closingLine2 = this.pick(announcerLines()[topic], values2, false) ?? this.pick(announcerLines().won, values2, false) ?? this.pick(announcerLines()[topic], values2, true);
    if (closingLine2) {
      this.used.add(closingLine2.id);
    }
    if (closingLine2) {
      return fillLine(closingLine2.text, values2);
    }
    return "";
  }
}

export { CommentaryDirector, speechLevel }
