// Input focus management, UI context and navigation hooks. See issues 017.

import { difficultyNames, minimumDifficulty } from '../../catalog/rules.js'
import { clamp } from '../../match/math.js'

const initialDifficulty = {
  level: 0,
  run: 0
};
const difficultyGain = .3;
const blowoutMargin = 8;
const narrowStreak = 2;
const maxDifficulty = difficultyNames.length - 1;
function adjustDifficulty(previous, margin) {
  if (!margin) {
    return previous;
  }
  const run = margin > 0 ? Math.max(previous.run, 0) + 1 : Math.min(previous.run, 0) - 1;
  if (Math.abs(margin) < blowoutMargin && Math.abs(run) < narrowStreak) {
    return {
      level: previous.level,
      run
    };
  }
  return {
    level: clamp(Math.round((previous.level + (margin > 0 ? difficultyGain : -.4)) * 10) / 10, minimumDifficulty, maxDifficulty),
    run: 0
  };
}
function readDifficulty(saved, wins) {
  const value = saved && typeof saved == "object" ? saved : {};
  return {
    level: typeof value.level == "number" && value.level >= minimumDifficulty && value.level <= maxDifficulty ? Math.round(value.level * 10) / 10 : wins > 0 ? 1 : initialDifficulty.level,
    run: Number.isInteger(value.run) ? clamp(value.run, 1 - narrowStreak, narrowStreak - 1) : 0
  };
}
function difficultyNews(previous, next) {
  if (next.level === previous.level) {
    return null;
  }
  if (next.level > previous.level) {
    return {
      big: "Up",
      text: next.level >= maxDifficulty ? "Nobody left to call but the worst of them." : "Word gets around. The next crew is better."
    };
  }
  return {
    big: "Easy",
    text: "The next crew owes you a favor."
  };
}
function activeRules(flow) {
  if (flow.eases) {
    flow.rules = {
      ...flow.rules,
      difficulty: flow.climb.level
    };
  }
  return flow.rules;
}
function applyAdaptiveResult(app, flow, score) {
  const config = app.match?.setup;
  const team = config?.humans[0]?.team;
  if (!flow.eases || config?.mode !== "quick" || team === undefined || config.humans.some(item => item.team !== team)) {
    return null;
  }
  const climb = flow.climb;
  flow.climb = adjustDifficulty(climb, score[team] - score[opponentSide(team)]);
  config.rules = activeRules(flow);
  flow.save();
  return difficultyNews(climb, flow.climb);
}
const opponentSide = team => team === 0 ? 1 : 0;

export { activeRules, applyAdaptiveResult, initialDifficulty, readDifficulty }
