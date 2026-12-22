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
// Track runs and deficits, show the top moments of distinct kinds in time order and compare career records with the pregame snapshot for milestones.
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
  begin(app, matchView) {
    this.moments.length = 0;
    this.bestRun[0] = this.bestRun[1] = 0;
    this.before = {
      ...app.profile.records
    };
    this.crews = [teamCaption(app, matchView.cfg, 0), teamCaption(app, matchView.cfg, 1)];
    this.dark = null;
    this.front = null;
    this.running = [null, null];
    for (const item26 of this.from) {
      item26.at = item26.air = -9;
    }
    this.leader = Math.sign(matchView.view.score[0] - matchView.view.score[1]);
    this.down[0] = this.down[1] = 0;
  }
  add(kind, weight, team, template, matchView, substitutions) {
    const moment = {
      kind,
      w: weight,
      team,
      text: renderComment(template, substitutions),
      at: [matchView.view.score[0], matchView.view.score[1]],
      t: matchView.view.time
    };
    this.moments.push(moment);
    if (this.moments.length > 60) {
      this.moments.splice(this.moments.reduce((x, y, z, w) => y.w < w[x].w ? z : x, 0), 1);
    }
    return moment;
  }
  onEvent(event, matchView) {
    if (matchView.cfg.rules.practice) {
      return;
    }
    const state = matchView.view;
    const athleteName = value4 => value4 >= 0 ? athleteCaption(matchView.cfg, value4) : "";
    const actorTeam = event.a >= 0 ? teamOf(event.a) : 0;
    const targetProgress = Math.min(1, Math.max(state.score[0], state.score[1]) / matchView.cfg.rules.target);
    const substitutions = {
      a: athleteName(event.a),
      b: athleteName(event.b),
      c: this.crews[actorTeam],
      o: this.crews[1 - actorTeam]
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
          this.add("ankles", 5 + targetProgress, actorTeam, headlinePhrases.ankles.next(), matchView, substitutions);
        }
        break;
      case "poster":
        this.add("poster", 9 + targetProgress, actorTeam, headlinePhrases.poster.next(), matchView, substitutions);
        break;
      case "block":
        if (event.b >= 0) {
          this.add("block", 4 + targetProgress * 2, actorTeam, headlinePhrases.block.next(), matchView, substitutions);
        }
        break;
      case "dunk":
        {
          const entry = dunks[event.k];
          this.from[event.a].air = state.time;
          if (entry && entry.tier >= 4) {
            this.add("dunk", entry.tier + 1.5 + targetProgress, actorTeam, headlinePhrases.dunk.next(), matchView, {
              ...substitutions,
              n: entry.name
            });
          }
          break;
        }
      case "oop":
        this.from[event.a].air = state.time;
        if (event.b >= 0) {
          this.add("oop", 5.4 + targetProgress, actorTeam, headlinePhrases.oop.next(), matchView, substitutions);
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
            this.add("quake", 5 + targetProgress, actorTeam, headlinePhrases.quake.next(), matchView, substitutions);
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
            this.add("lit", 8 + targetProgress, actorTeam, headlinePhrases.plug.next(), matchView, {
              ...substitutions,
              p: teamSpecials[event.v].name
            });
          }
          this.endDark(matchView);
          break;
        }
      case "lightsOn":
        {
          if (event.v >= .5 && event.a >= 0) {
            this.add("lit", 8 + targetProgress, actorTeam, headlinePhrases.lit.next(), matchView, substitutions);
          }
          this.endDark(matchView);
          break;
        }
      case "score":
        this.onScore(event, matchView, substitutions, targetProgress);
        break;
      case "win":
        this.endDark(matchView);
        break;
    }
  }
  endDark(matchView) {
    const darkInterval = this.dark;
    this.dark = null;
    if (!darkInterval) {
      return;
    }
    const pointsScored = matchView.view.score[darkInterval.team] - darkInterval.score;
    const moment = this.add("dark", pointsScored > 0 ? 5 + pointsScored * .8 : 4, darkInterval.team, (darkInterval.p ? pointsScored > 0 ? headlinePhrases.spent : headlinePhrases.spentNone : pointsScored > 0 ? headlinePhrases.dark : headlinePhrases.darkNone).next(), matchView, {
      c: this.crews[darkInterval.team],
      n: String(pointsScored),
      p: darkInterval.p ?? ""
    });
    moment.t = darkInterval.t;
  }
  onScore(event, matchView, substitutions, targetProgress) {
    const state = matchView.view;
    const scoringTeam = event.k === 1 ? 1 : 0;
    const shotOrigin = this.from[event.a];
    const releaseDistanceMeters = state.time - shotOrigin.at < 4 ? lengthXZ(attackSign(scoringTeam) * courtDimensions.hoopX - shotOrigin.x, shotOrigin.z) : 0;
    const recentDunkOrOop = state.time - shotOrigin.air < 1;
    this.bestRun[scoringTeam] = Math.max(this.bestRun[scoringTeam], state.run[scoringTeam]);
    if (state.winner >= 0 || state.score[scoringTeam] >= matchView.cfg.rules.target) {
      const iterator = recentDunkOrOop ? headlinePhrases.lastDunk : releaseDistanceMeters > courtDimensions.arcR ? headlinePhrases.lastDeep : headlinePhrases.last;
      const index16 = this.moments.findIndex(item26 => item26.kind === "last");
      if (index16 >= 0) {
        this.moments.splice(index16, 1);
      }
      this.add("last", 99, scoringTeam, iterator.next(), matchView, {
        ...substitutions,
        n: releaseDistanceMeters.toFixed(1)
      });
    } else {
      if (!recentDunkOrOop && releaseDistanceMeters > 8.6) {
        this.add("deep", 3 + (releaseDistanceMeters - 8) + targetProgress, scoringTeam, headlinePhrases.deep.next(), matchView, {
          ...substitutions,
          n: releaseDistanceMeters.toFixed(1)
        });
      }
    }
    const scoringRun = state.run[scoringTeam];
    this.running[1 - scoringTeam] = null;
    if (scoringRun >= 6) {
      const value4 = this.running[scoringTeam];
      if (value4) {
        this.moments.splice(this.moments.indexOf(value4), 1);
      }
      this.running[scoringTeam] = this.add("run", 3 + scoringRun * .6, scoringTeam, headlinePhrases.run.next(), matchView, {
        c: this.crews[scoringTeam],
        n: String(scoringRun)
      });
    }
    const leadSign = Math.sign(state.score[0] - state.score[1]);
    this.down[scoringTeam] = Math.max(this.down[scoringTeam], state.score[1 - scoringTeam] - state.score[scoringTeam] + event.v);
    if (leadSign !== 0 && leadSign !== this.leader) {
      if (this.front) {
        this.moments.splice(this.moments.indexOf(this.front), 1);
      }
      this.front = this.leader !== 0 && targetProgress > .4 && state.winner < 0 ? this.add("front", 5 + targetProgress * 2, scoringTeam, headlinePhrases.front.next(), matchView, substitutions) : null;
      this.leader = leadSign;
    }
  }
  behind(team) {
    return this.down[team === 1 ? 1 : 0];
  }
  pick(finalState, limit) {
    const candidates = [...this.moments];
    const winningTeam = finalState.winner === 1 ? 1 : 0;
    if (this.down[winningTeam] >= 5) {
      candidates.push({
        kind: "back",
        w: 6 + this.down[winningTeam] * .4,
        team: winningTeam,
        text: renderComment(headlinePhrases.back.next(), {
          c: this.crews[winningTeam],
          n: String(this.down[winningTeam])
        }),
        at: [0, 0],
        t: -1
      });
    }
    const selectedMoments = [];
    for (const item26 of candidates.sort((left, right) => right.w - left.w)) {
      if (selectedMoments.length >= limit) {
        break;
      }
      if (!selectedMoments.some(item27 => item27.kind === item26.kind)) {
        selectedMoments.push(item26);
      }
    }
    return selectedMoments.sort((left, right) => left.t - right.t);
  }
  news(app, hasBlade2 = false) {
    const previousRecords = this.before;
    const currentRecords = app.profile.records;
    if (!previousRecords || currentRecords.games <= previousRecords.games) {
      return [];
    }
    const milestones = [];
    if (currentRecords.bestRun > previousRecords.bestRun && previousRecords.games > 0) {
      milestones.push({
        big: `${currentRecords.bestRun}–0`,
        text: previousRecords.bestRun ? `Your longest run yet. It was ${previousRecords.bestRun}.` : "Your longest run yet."
      });
    }
    if (previousRecords.wins === 0 && currentRecords.wins === 1) {
      milestones.push({
        big: "1st",
        text: "First win. Be insufferable."
      });
    }
    const thresholdsByStat = [["wins", "wins", [10, 25, 50, 100, 250, 500]], ["dunks", "dunks", [25, 100, 250, 500, 1e3]], ["ankles", hasBlade2 ? "people floored" : "broken ankles", [10, 50, 100, 250, 500]], ["points", "points", [100, 500, 1e3, 2500, 5e3, 1e4]], ["lightsOut", "specials fired", [10, 50, 100, 250]], ["games", "games", [10, 50, 100, 250, 500]]];
    for (const [item26, item27, item28] of thresholdsByStat) {
      const value4 = [...item28].reverse().find(item29 => previousRecords[item26] < item29 && currentRecords[item26] >= item29);
      if (value4) {
        milestones.push({
          big: value4.toLocaleString("en"),
          text: `${item27}, all told.`
        });
      }
    }
    return milestones.slice(0, 2);
  }
}

export { MatchHighlights, splitComment }
