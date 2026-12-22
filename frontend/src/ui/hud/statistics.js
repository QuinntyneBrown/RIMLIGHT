// Highlight log, live stats and totals. See issues 092, 096.

import { scoreHelper13, scoreHelper41, scoreHelper9 } from './score.js'
import { commentaryHelper20, commentarySettings6 } from './commentary.js'
import { attackSign, courtDimensions, teamOf, teamSize } from '../../catalog/rules.js'
import { dunks } from '../../catalog/moves.js'
import { specialKinds, teamSpecials } from '../../catalog/lookups.js'
import { lengthXZ } from '../../match/math.js'
import { jsx } from 'preact/jsx-runtime'
import { render } from 'preact'

class StatisticsController1 {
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
    this.crews = [scoreHelper9(app, context.cfg, 0), scoreHelper9(app, context.cfg, 1)];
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
      text: commentaryHelper20(value5, value7),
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
    const apply3 = value5 => value5 >= 0 ? scoreHelper13(context.cfg, value5) : "";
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
          this.add("ankles", 5 + minValue, value4, commentarySettings6.ankles.next(), context, options2);
        }
        break;
      case "poster":
        this.add("poster", 9 + minValue, value4, commentarySettings6.poster.next(), context, options2);
        break;
      case "block":
        if (event.b >= 0) {
          this.add("block", 4 + minValue * 2, value4, commentarySettings6.block.next(), context, options2);
        }
        break;
      case "dunk":
        {
          const entry = dunks[event.k];
          this.from[event.a].air = state.time;
          if (entry && entry.tier >= 4) {
            this.add("dunk", entry.tier + 1.5 + minValue, value4, commentarySettings6.dunk.next(), context, {
              ...options2,
              n: entry.name
            });
          }
          break;
        }
      case "oop":
        this.from[event.a].air = state.time;
        if (event.b >= 0) {
          this.add("oop", 5.4 + minValue, value4, commentarySettings6.oop.next(), context, options2);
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
            this.add("quake", 5 + minValue, value4, commentarySettings6.quake.next(), context, options2);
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
            this.add("lit", 8 + minValue, value4, commentarySettings6.plug.next(), context, {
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
            this.add("lit", 8 + minValue, value4, commentarySettings6.lit.next(), context, options2);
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
    const value6 = this.add("dark", value5 > 0 ? 5 + value5 * .8 : 4, dark.team, (dark.p ? value5 > 0 ? commentarySettings6.spent : commentarySettings6.spentNone : value5 > 0 ? commentarySettings6.dark : commentarySettings6.darkNone).next(), value4, {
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
      const iterator = matches ? commentarySettings6.lastDunk : value5 > courtDimensions.arcR ? commentarySettings6.lastDeep : commentarySettings6.last;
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
        this.add("deep", 3 + (value5 - 8) + w, value4, commentarySettings6.deep.next(), context, {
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
      this.running[value4] = this.add("run", 3 + value6 * .6, value4, commentarySettings6.run.next(), context, {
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
      this.front = this.leader !== 0 && w > .4 && view.winner < 0 ? this.add("front", 5 + w * 2, value4, commentarySettings6.front.next(), context, z) : null;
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
        text: commentaryHelper20(commentarySettings6.back.next(), {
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
const statisticsTable1 = [{
  id: "pts",
  label: "PTS",
  of: value => value.pts
}, {
  id: "fg",
  label: "FG",
  of: value => value.fgm,
  show: value => `${value.fgm}/${value.fga}`
}, {
  id: "deep",
  label: "DEEP",
  of: value => value.twom,
  show: value => `${value.twom}/${value.twoa}`
}, {
  id: "dunks",
  label: "DUNK",
  of: value => value.dunks
}, {
  id: "ast",
  label: "AST",
  of: value => value.ast
}, {
  id: "reb",
  label: "REB",
  of: value => value.reb
}, {
  id: "stl",
  label: "STL",
  of: value => value.stl
}, {
  id: "blk",
  label: "BLK",
  of: value => value.blk
}, {
  id: "ankles",
  label: "ANK",
  of: value => value.ankles
}, {
  id: "tov",
  label: "LOST",
  of: value => value.tov,
  dull: true
}, {
  id: "style",
  label: "STYLE",
  of: value => Math.round(value.style)
}];
const statisticsTable2 = ["pts", "fgm", "fga", "twom", "twoa", "dunks", "ast", "reb", "stl", "blk", "tov", "ankles", "style"];
function statisticsHelper1(value) {
  const options2 = {
    ...value[0]
  };
  for (const item of statisticsTable2) {
    options2[item] = value.reduce((first, second) => first + second[item], 0);
  }
  return options2;
}
const statisticsHelper2 = value => value.pts + value.ast * .8 + value.reb * .35 + value.stl * 1.1 + value.blk * 1.1 + value.ankles * .8 + value.dunks * .25 - value.tov * .7 - (value.fga - value.fgm) * .15;
function statisticsHelper3(first, second) {
  let result = 0;
  let ratio = -1 / 0;
  first.forEach((item, index) => {
    const value = statisticsHelper2(item) + (teamOf(index) === second ? 2.5 : 0);
    if (value > ratio) {
      ratio = value;
      result = index;
    }
  });
  return result;
}
const statisticsTable3 = [{
  of: "pts",
  par: 8,
  one: "point",
  many: "points"
}, {
  of: "blk",
  par: 2.7,
  one: "block",
  many: "blocks"
}, {
  of: "stl",
  par: 3,
  one: "steal",
  many: "steals"
}, {
  of: "ankles",
  par: 2.4,
  one: "broken ankle",
  many: "broken ankles",
  other: "floored"
}, {
  of: "ast",
  par: 4.2,
  one: "assist",
  many: "assists"
}, {
  of: "reb",
  par: 7.5,
  one: "rebound",
  many: "rebounds"
}, {
  of: "twom",
  par: 3,
  one: "from deep",
  many: "from deep"
}, {
  of: "dunks",
  par: 4.4,
  one: "dunk",
  many: "dunks"
}];
function statisticsHelper4(first, second = false) {
  const values = statisticsTable3.map(item => ({
    of: item.of,
    k: first[item.of] / item.par,
    n: String(first[item.of]),
    label: second && item.other || (first[item.of] === 1 ? item.one : item.many)
  })).filter(item => item.n !== "0").sort((left, right) => right.k - left.k);
  const index = values.findIndex(item => item.of === "pts");
  if (index > 0 && values[0].k < .6) {
    values.unshift(...values.splice(index, 1));
  }
  if (first.fga >= 5 && first.fgm === first.fga) {
    values.unshift({
      of: "fgm",
      k: 9,
      n: `${first.fgm}/${first.fga}`,
      label: "did not miss"
    });
  }
  const [head, ...values2] = values.length ? values : [{
    of: "style",
    k: 0,
    n: String(Math.round(first.style)),
    label: "style"
  }];
  return {
    head,
    rest: values2.slice(0, 3)
  };
}
const statisticsLimit1 = 196;
function statisticsHelper5(value) {
  const {
    cfg,
    s: value2
  } = value;
  const items = statisticsTable1.map(item => item.dull ? 1 / 0 : Math.max(1, ...value2.stats.map(item2 => item.of(item2))));
  const apply = value3 => {
    const items2 = [0, 1, 2].map(item => value3 * teamSize + item);
    const value4 = statisticsHelper1(items2.map(item => value2.stats[item]));
    return jsx("tbody", {
      class: `bx-t${value3}`,
      children: [jsx("tr", {
        class: "bx-all",
        children: [jsx("th", {
          style: {
            "--k": Math.min(39, scoreHelper41(scoreHelper9(value.app, cfg, value3), statisticsLimit1, 62)).toFixed(1)
          },
          children: scoreHelper9(value.app, cfg, value3)
        }), statisticsTable1.map(record => jsx("td", {
          children: record.id === "pts" ? value2.score[value3] : record.show ? record.show(value4) : record.of(value4)
        }, record.id))]
      }), items2.map(item => {
        const value5 = cfg.slots.filter(item2 => item2.team === value3).length === 2 ? -1 : cfg.slots.findIndex(item2 => item2.athlete === item && item2.lock);
        return jsx("tr", {
          class: value.star === item ? "is-star" : undefined,
          children: [jsx("th", {
            children: [scoreHelper13(cfg, item), value5 >= 0 && jsx("i", {
              style: {
                color: value.colors[value5]
              },
              children: cfg.slots[value5].name
            })]
          }), statisticsTable1.map((record, index) => {
            const value6 = record.of(value2.stats[item]);
            return jsx("td", {
              class: value6 === 0 && !record.show ? "is-nil" : value6 >= items[index] ? "is-top" : undefined,
              children: record.show ? record.show(value2.stats[item]) : value6
            }, record.id);
          })]
        }, item);
      })]
    });
  };
  return jsx("table", {
    class: "bx",
    children: [jsx("thead", {
      children: jsx("tr", {
        children: [jsx("th", {}), statisticsTable1.map(record => jsx("th", {
          children: record.label
        }, record.id))]
      })
    }), apply(0), apply(1)]
  });
}
class StatisticsController2 {
  constructor(host, app) {
    this.host = host;
    this.app = app;
  }
  on = false;
  age = 0;
  update(age, on, context, colors) {
    if (on !== this.on) {
      this.on = on;
      this.host.classList.toggle("on", on);
      this.age = 1;
    }
    if (!(!on || (this.age += age) < .2)) {
      this.age = 0;
      render(jsx("div", {
        class: "hb",
        children: jsx(statisticsHelper5, {
          app: this.app,
          cfg: context.cfg,
          s: context.view,
          colors
        })
      }), this.host);
    }
  }
  hide() {
    if (this.on) {
      this.on = false;
      this.host.classList.remove("on");
    }
  }
}

export { StatisticsController1, StatisticsController2, statisticsHelper2, statisticsHelper3, statisticsHelper4, statisticsHelper5 }
