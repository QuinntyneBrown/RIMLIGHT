// Input focus management, UI context and navigation hooks. See issues 017.

import { difficultyNames, minimumDifficulty } from '../../catalog/rules.js'
import { clamp } from '../../match/math.js'

const initialDifficulty = {
  level: 0,
  run: 0
};
// Increase difficulty by 0.3 for a qualifying win, a smaller step than the 0.4 decrease for a qualifying loss.
const difficultyGain = .3;
// Adjust immediately when either side wins by at least eight points, even if the previous game went the other way.
const blowoutMargin = 8;
// Require two consecutive wins or two consecutive losses for close games, leaving room for one pending result in either direction in a save.
const narrowStreak = 2;
// Use the last fixed CPU index, 3 for Nightmare, as the highest adaptive level.
const maxDifficulty = difficultyNames.length - 1;
// Ignore ties, restart the streak at +1 for a win after a loss or −1 for the reverse, and at either threshold round the level to tenths, clamp it and clear the streak even at a limit.
function adjustDifficulty(previous, margin) {
  if (!margin) {
    return previous;
  }
  const signedStreak = margin > 0 ? Math.max(previous.run, 0) + 1 : Math.min(previous.run, 0) - 1;
  if (Math.abs(margin) < blowoutMargin && Math.abs(signedStreak) < narrowStreak) {
    return {
      level: previous.level,
      run: signedStreak
    };
  }
  return {
    level: clamp(Math.round((previous.level + (margin > 0 ? difficultyGain : -.4)) * 10) / 10, minimumDifficulty, maxDifficulty),
    run: 0
  };
}
// Round valid levels to tenths, default to level 1 after a career win or 0 otherwise, and clamp the signed streak to one game in either direction.
function readDifficulty(saved, wins) {
  const progress = saved && typeof saved == "object" ? saved : {};
  return {
    level: typeof progress.level == "number" && progress.level >= minimumDifficulty && progress.level <= maxDifficulty ? Math.round(progress.level * 10) / 10 : wins > 0 ? 1 : initialDifficulty.level,
    run: Number.isInteger(progress.run) ? clamp(progress.run, 1 - narrowStreak, narrowStreak - 1) : 0
  };
}
// Return no notice for an unchanged level, “Easy” for a drop or “Up” for a rise, with special wording on reaching Nightmare.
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
// Copy the current CPU level into the pending rules when adaptive play is on and return the effective rules in either mode.
function activeRules(flow) {
  if (flow.eases) {
    flow.rules = {
      ...flow.rules,
      difficulty: flow.climb.level
    };
  }
  return flow.rules;
}
// For adaptive Quick games with humans on exactly one side, use their score margin to update the rematch rules and save progress even when only the streak changes.
function applyAdaptiveResult(app, flow, score) {
  const setup = app.match?.setup;
  const humanTeamIndex = setup?.humans[0]?.team;
  if (!flow.eases || setup?.mode !== "quick" || humanTeamIndex === undefined || setup.humans.some(item => item.team !== humanTeamIndex)) {
    return null;
  }
  const previousProgress = flow.climb;
  flow.climb = adjustDifficulty(previousProgress, score[humanTeamIndex] - score[opponentSide(humanTeamIndex)]);
  setup.rules = activeRules(flow);
  flow.save();
  return difficultyNews(previousProgress, flow.climb);
}
// Use the opposite score index so the margin is positive for a human win on either team.
const opponentSide = team => team === 0 ? 1 : 0;

export { activeRules, applyAdaptiveResult, initialDifficulty, readDifficulty }
