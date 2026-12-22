// Highlight log, live stats and totals. See issues 092, 096.

import { teamOf, teamSize } from '../../catalog/rules.js'
import { jsx } from 'preact/jsx-runtime'
import { fitLabel } from './typography.js'
import { athleteCaption, teamCaption } from './teams.js'
import { render } from 'preact'

// Define the eleven columns in display order, comparing FG and DEEP by makes while showing makes over attempts, rounding style for display and excluding LOST from leader highlights.
const boxColumns = [{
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
const sumKeys = ["pts", "fgm", "fga", "twom", "twoa", "dunks", "ast", "reb", "stl", "blk", "tov", "ankles", "style"];
// Copy the first stat line and sum all thirteen tracked fields across the team before formatting attempts or rounding style, leaving the athlete records unchanged.
function totalStats(rows) {
  const totals = {
    ...rows[0]
  };
  for (const sumKey of sumKeys) {
    totals[sumKey] = rows.reduce((first, second) => first + second[sumKey], 0);
  }
  return totals;
}
const performanceRating = stats => stats.pts + stats.ast * .8 + stats.reb * .35 + stats.stl * 1.1 + stats.blk * 1.1 + stats.ankles * .8 + stats.dunks * .25 - stats.tov * .7 - (stats.fga - stats.fgm) * .15;
// Return the first athlete with the highest rating across both teams after adding 2.5 to each winning player's rating.
function mostValuablePlayer(statLines, winningTeam) {
  let featuredIndex = 0;
  let bestRating = -1 / 0;
  statLines.forEach((item, index) => {
    const value = performanceRating(item) + (teamOf(index) === winningTeam ? 2.5 : 0);
    if (value > bestRating) {
      bestRating = value;
      featuredIndex = index;
    }
  });
  return featuredIndex;
}
const standoutBenchmarks = [{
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
// Rank nonzero stats against their benchmarks, lead with perfect shooting on at least five attempts and keep up to three supporting stats.
function standoutStats(stats, opponent = false) {
  const rankedStats = standoutBenchmarks.map(item => ({
    of: item.of,
    k: stats[item.of] / item.par,
    n: String(stats[item.of]),
    label: opponent && item.other || (stats[item.of] === 1 ? item.one : item.many)
  })).filter(item => item.n !== "0").sort((left, right) => right.k - left.k);
  const pointsIndex = rankedStats.findIndex(item => item.of === "pts");
  if (pointsIndex > 0 && rankedStats[0].k < .6) {
    rankedStats.unshift(...rankedStats.splice(pointsIndex, 1));
  }
  if (stats.fga >= 5 && stats.fgm === stats.fga) {
    rankedStats.unshift({
      of: "fgm",
      k: 9,
      n: `${stats.fgm}/${stats.fga}`,
      label: "did not miss"
    });
  }
  const [headlineStat, ...supportingStats] = rankedStats.length ? rankedStats : [{
    of: "style",
    k: 0,
    n: String(Math.round(stats.style)),
    label: "style"
  }];
  return {
    head: headlineStat,
    rest: supportingStats.slice(0, 3)
  };
}
const boxNameWidth = 196;
// Render the live, pause and final tables with three athlete rows per team, using the match score for team points, summed stats for other team cells and shared positive leader thresholds across all six athletes.
function BoxScore(props) {
  const {
    cfg: config,
    s: state
  } = props;
  const leaderThresholds = boxColumns.map(item => item.dull ? 1 / 0 : Math.max(1, ...state.stats.map(item2 => item.of(item2))));
  const renderTeam = value => {
    const items = [0, 1, 2].map(item => value * teamSize + item);
    const value2 = totalStats(items.map(item => state.stats[item]));
    return jsx("tbody", {
      class: `bx-t${value}`,
      children: [jsx("tr", {
        class: "bx-all",
        children: [jsx("th", {
          style: {
            "--k": Math.min(39, fitLabel(teamCaption(props.app, config, value), boxNameWidth, 62)).toFixed(1)
          },
          children: teamCaption(props.app, config, value)
        }), boxColumns.map(record => jsx("td", {
          children: record.id === "pts" ? state.score[value] : record.show ? record.show(value2) : record.of(value2)
        }, record.id))]
      }), items.map(item => {
        const value3 = config.slots.filter(item2 => item2.team === value).length === 2 ? -1 : config.slots.findIndex(item2 => item2.athlete === item && item2.lock);
        return jsx("tr", {
          class: props.star === item ? "is-star" : undefined,
          children: [jsx("th", {
            children: [athleteCaption(config, item), value3 >= 0 && jsx("i", {
              style: {
                color: props.colors[value3]
              },
              children: config.slots[value3].name
            })]
          }), boxColumns.map((record, index) => {
            const value4 = record.of(state.stats[item]);
            return jsx("td", {
              class: value4 === 0 && !record.show ? "is-nil" : value4 >= leaderThresholds[index] ? "is-top" : undefined,
              children: record.show ? record.show(state.stats[item]) : value4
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
        children: [jsx("th", {}), boxColumns.map(record => jsx("th", {
          children: record.label
        }, record.id))]
      })
    }), renderTeam(0), renderTeam(1)]
  });
}
// Render immediately on opening, refresh after each accumulation of at least 200 ms while held and remove the host's 'on' class on release without unmounting the table.
class LiveBoxScore {
  constructor(host, app) {
    this.host = host;
    this.app = app;
  }
  on = false;
  age = 0;
  update(dt, visible, scene, colors) {
    if (visible !== this.on) {
      this.on = visible;
      this.host.classList.toggle("on", visible);
      this.age = 1;
    }
    if (!(!visible || (this.age += dt) < .2)) {
      this.age = 0;
      render(jsx("div", {
        class: "hb",
        children: jsx(BoxScore, {
          app: this.app,
          cfg: scene.cfg,
          s: scene.view,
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

export { BoxScore, LiveBoxScore, mostValuablePlayer, performanceRating, standoutStats }
