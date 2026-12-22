// Commentary data, rivalries and introductions. See issues 093.

import { PhraseRotation } from './phrases.js'
import { athleteCaption, teamCaption } from './teams.js'
import { attackSign, courtDimensions, teamOf } from '../../catalog/rules.js'
import { dunks } from '../../catalog/moves.js'
import { specialKinds, teamSpecials } from '../../catalog/lookups.js'
import { lengthXZ } from '../../match/math.js'

function splitComment(value) {
  const values = value.split(" ");
  let result = 1;
  let ratio = 1 / 0;
  for (let index = 1; index < values.length; index++) {
    const value2 = Math.abs(values.slice(0, index).join(" ").length - values.slice(index).join(" ").length);
    if (value2 < ratio) {
      ratio = value2;
      result = index;
    }
  }
  return [values.slice(0, result).join(" "), values.slice(result).join(" ")];
}
const renderComment = (first, second) => first.split(/(\{\w\})/).filter(Boolean).map(item => /^\{\w\}$/.test(item) ? item === "{n}" ? second.n ?? "" : {
  name: second[item[1]] ?? ""
} : item);
const commentPhrases = (...value) => new PhraseRotation(value);
const headlinePhrases = {
  ankles: commentPhrases("{b} sat down. {a} kept walking.", "{a} sent {b} the wrong way. All the way.", "{a} put {b} on the asphalt without a finger."),
  poster: commentPhrases("{a} went over {b}. There are pictures.", "{b} had the best view of {a} all night.", "{a} landed. {b} was already down there.", "{a} used {b} as a ladder."),
  block: commentPhrases("{a} sent {b} home without dinner.", "{b} asked nicely. {a} said no.", "{a} read {b} the house rules."),
  dunk: commentPhrases("{a} brought out the {n}. The rim felt it.", "One {n}, signed {a}."),
  oop: commentPhrases("{b} threw it at the roof. {a} lives there.", "{b} to {a}, over everybody."),
  dark: commentPhrases("{c} killed the lights and took {n}.", "{c} put up {n} in the dark.", "{c} went dark. {n} went missing."),
  darkNone: commentPhrases("{c} killed the lights for nothing.", "{c} paid for the dark and tripped over it."),
  spent: commentPhrases("{c} fired {p} and took {n}.", "{p}, courtesy of {c}. {n} points of it.", "{n} for {c} during {p}. Fair is fair."),
  spentNone: commentPhrases("{c} wasted a perfectly good {p}.", "{c} fired {p}. The rim did not notice."),
  quake: commentPhrases("{a} moved the ground. Three people went with it.", "{a} shook the block and strolled through what was left."),
  plug: commentPhrases("{a} pulled the plug on {p}.", "{a} sent {p} back to the kitchen."),
  lit: commentPhrases("{a} turned the lights back on. Rude.", "{a} ended the party."),
  run: commentPhrases("{c} scored {n} straight. Unsupervised.", "{n} in a row for {c}. It got quiet."),
  front: commentPhrases("{a} put {c} in front for good.", "{a} took the lead and hid it."),
  deep: commentPhrases("{a} hit one from {n} meters. On purpose.", "{a} from {n} meters, without permission."),
  back: commentPhrases("{c} were {n} down. Were.", "{c} came back from {n} down and kept going."),
  lastDeep: commentPhrases("{a} ended it from {n} meters. Good night.", "{a} didn't even come inside to end it."),
  lastDunk: commentPhrases("{a} ended it at the rim, with feeling.", "{a} hung up the last one."),
  last: commentPhrases("{a} ended it.", "{a} locked up.", "{a} made the last one and asked who's next.")
};
class MatchHighlights {
  moments = [];
  bestRun = [0, 0];
  before = null;
  crews = ["ORANGE", "BLUE"];
  from = Array.from({
    length: 6
  }, () => ({
    x: 0,
    z: 0,
    at: -9,
    air: -9
  }));
  dark = null;
  leader = 0;
  front = null;
  down = [0, 0];
  running = [null, null];
  begin(app, context) {
    this.moments.length = 0;
    this.bestRun[0] = this.bestRun[1] = 0;
    this.before = {
      ...app.profile.records
    };
    this.crews = [teamCaption(app, context.cfg, 0), teamCaption(app, context.cfg, 1)];
    this.dark = null;
    this.front = null;
    this.running = [null, null];
    for (const item29 of this.from) {
      item29.at = item29.air = -9;
    }
    this.leader = Math.sign(context.view.score[0] - context.view.score[1]);
    this.down[0] = this.down[1] = 0;
  }
  add(kind, value4, team, value5, value6, value7) {
    const options2 = {
      kind,
      w: value4,
      team,
      text: renderComment(value5, value7),
      at: [value6.view.score[0], value6.view.score[1]],
      t: value6.view.time
    };
    this.moments.push(options2);
    if (this.moments.length > 60) {
      this.moments.splice(this.moments.reduce((x, y, z, w) => y.w < w[x].w ? z : x, 0), 1);
    }
    return options2;
  }
  onEvent(event, context) {
    if (context.cfg.rules.practice) {
      return;
    }
    const state = context.view;
    const apply3 = value5 => value5 >= 0 ? athleteCaption(context.cfg, value5) : "";
    const value4 = event.a >= 0 ? teamOf(event.a) : 0;
    const minValue = Math.min(1, Math.max(state.score[0], state.score[1]) / context.cfg.rules.target);
    const options2 = {
      a: apply3(event.a),
      b: apply3(event.b),
      c: this.crews[value4],
      o: this.crews[1 - value4]
    };
    switch (event.type) {
      case "release":
        {
          const point = this.from[event.a];
          point.x = state.athletes[event.a].x;
          point.z = state.athletes[event.a].z;
          point.at = state.time;
          break;
        }
      case "ankles":
        if (event.a >= 0 && event.b >= 0) {
          this.add("ankles", 5 + minValue, value4, headlinePhrases.ankles.next(), context, options2);
        }
        break;
      case "poster":
        this.add("poster", 9 + minValue, value4, headlinePhrases.poster.next(), context, options2);
        break;
      case "block":
        if (event.b >= 0) {
          this.add("block", 4 + minValue * 2, value4, headlinePhrases.block.next(), context, options2);
        }
        break;
      case "dunk":
        {
          const entry = dunks[event.k];
          this.from[event.a].air = state.time;
          if (entry && entry.tier >= 4) {
            this.add("dunk", entry.tier + 1.5 + minValue, value4, headlinePhrases.dunk.next(), context, {
              ...options2,
              n: entry.name
            });
          }
          break;
        }
      case "oop":
        this.from[event.a].air = state.time;
        if (event.b >= 0) {
          this.add("oop", 5.4 + minValue, value4, headlinePhrases.oop.next(), context, options2);
        }
        break;
      case "lightsOut":
        {
          const team = event.k === 1 ? 1 : 0;
          this.dark = {
            team,
            score: state.score[team],
            t: state.time
          };
          break;
        }
      case "special":
        {
          if (event.v === specialKinds.Quake) {
            this.add("quake", 5 + minValue, value4, headlinePhrases.quake.next(), context, options2);
          } else {
            const team2 = event.k === 1 ? 1 : 0;
            this.dark = {
              team: team2,
              score: state.score[team2],
              t: state.time,
              p: teamSpecials[event.v].name
            };
          }
          break;
        }
      case "specialEnd":
        {
          if (event.a >= 0) {
            this.add("lit", 8 + minValue, value4, headlinePhrases.plug.next(), context, {
              ...options2,
              p: teamSpecials[event.v].name
            });
          }
          this.endDark(context);
          break;
        }
      case "lightsOn":
        {
          if (event.v >= .5 && event.a >= 0) {
            this.add("lit", 8 + minValue, value4, headlinePhrases.lit.next(), context, options2);
          }
          this.endDark(context);
          break;
        }
      case "score":
        this.onScore(event, context, options2, minValue);
        break;
      case "win":
        this.endDark(context);
        break;
    }
  }
  endDark(value4) {
    const dark = this.dark;
    this.dark = null;
    if (!dark) {
      return;
    }
    const value5 = value4.view.score[dark.team] - dark.score;
    const value6 = this.add("dark", value5 > 0 ? 5 + value5 * .8 : 4, dark.team, (dark.p ? value5 > 0 ? headlinePhrases.spent : headlinePhrases.spentNone : value5 > 0 ? headlinePhrases.dark : headlinePhrases.darkNone).next(), value4, {
      c: this.crews[dark.team],
      n: String(value5),
      p: dark.p ?? ""
    });
    value6.t = dark.t;
  }
  onScore(x, context, z, w) {
    const view = context.view;
    const value4 = x.k === 1 ? 1 : 0;
    const point = this.from[x.a];
    const value5 = view.time - point.at < 4 ? lengthXZ(attackSign(value4) * courtDimensions.hoopX - point.x, point.z) : 0;
    const matches = view.time - point.air < 1;
    this.bestRun[value4] = Math.max(this.bestRun[value4], view.run[value4]);
    if (view.winner >= 0 || view.score[value4] >= context.cfg.rules.target) {
      const iterator = matches ? headlinePhrases.lastDunk : value5 > courtDimensions.arcR ? headlinePhrases.lastDeep : headlinePhrases.last;
      const index16 = this.moments.findIndex(item29 => item29.kind === "last");
      if (index16 >= 0) {
        this.moments.splice(index16, 1);
      }
      this.add("last", 99, value4, iterator.next(), context, {
        ...z,
        n: value5.toFixed(1)
      });
    } else {
      if (!matches && value5 > 8.6) {
        this.add("deep", 3 + (value5 - 8) + w, value4, headlinePhrases.deep.next(), context, {
          ...z,
          n: value5.toFixed(1)
        });
      }
    }
    const value6 = view.run[value4];
    this.running[1 - value4] = null;
    if (value6 >= 6) {
      const value7 = this.running[value4];
      if (value7) {
        this.moments.splice(this.moments.indexOf(value7), 1);
      }
      this.running[value4] = this.add("run", 3 + value6 * .6, value4, headlinePhrases.run.next(), context, {
        c: this.crews[value4],
        n: String(value6)
      });
    }
    const leader = Math.sign(view.score[0] - view.score[1]);
    this.down[value4] = Math.max(this.down[value4], view.score[1 - value4] - view.score[value4] + x.v);
    if (leader !== 0 && leader !== this.leader) {
      if (this.front) {
        this.moments.splice(this.moments.indexOf(this.front), 1);
      }
      this.front = this.leader !== 0 && w > .4 && view.winner < 0 ? this.add("front", 5 + w * 2, value4, headlinePhrases.front.next(), context, z) : null;
      this.leader = leader;
    }
  }
  behind(value4) {
    return this.down[value4 === 1 ? 1 : 0];
  }
  pick(first, second) {
    const items = [...this.moments];
    const team = first.winner === 1 ? 1 : 0;
    if (this.down[team] >= 5) {
      items.push({
        kind: "back",
        w: 6 + this.down[team] * .4,
        team,
        text: renderComment(headlinePhrases.back.next(), {
          c: this.crews[team],
          n: String(this.down[team])
        }),
        at: [0, 0],
        t: -1
      });
    }
    const values2 = [];
    for (const item29 of items.sort((left, right) => right.w - left.w)) {
      if (values2.length >= second) {
        break;
      }
      if (!values2.some(item30 => item30.kind === item29.kind)) {
        values2.push(item29);
      }
    }
    return values2.sort((left, right) => left.t - right.t);
  }
  news(app, second = false) {
    const before = this.before;
    const records = app.profile.records;
    if (!before || records.games <= before.games) {
      return [];
    }
    const items = [];
    if (records.bestRun > before.bestRun && before.games > 0) {
      items.push({
        big: `${records.bestRun}–0`,
        text: before.bestRun ? `Your longest run yet. It was ${before.bestRun}.` : "Your longest run yet."
      });
    }
    if (before.wins === 0 && records.wins === 1) {
      items.push({
        big: "1st",
        text: "First win. Be insufferable."
      });
    }
    const items2 = [["wins", "wins", [10, 25, 50, 100, 250, 500]], ["dunks", "dunks", [25, 100, 250, 500, 1e3]], ["ankles", second ? "people floored" : "broken ankles", [10, 50, 100, 250, 500]], ["points", "points", [100, 500, 1e3, 2500, 5e3, 1e4]], ["lightsOut", "specials fired", [10, 50, 100, 250]], ["games", "games", [10, 50, 100, 250, 500]]];
    for (const [item29, item30, item31] of items2) {
      const value4 = [...item31].reverse().find(item32 => before[item29] < item32 && records[item29] >= item32);
      if (value4) {
        items.push({
          big: value4.toLocaleString("en"),
          text: `${item30}, all told.`
        });
      }
    }
    return items.slice(0, 2);
  }
}

export { MatchHighlights, splitComment }
