// Possession, catch, scoring and phase transitions. See issues 027, 028.

import { athleteActions, athleteCount, attackSign, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamOf, teamSize } from '../catalog/rules.js'
import { tuningBoards, tuningBy, tuningDunk, tuningEnd, tuningFlow, tuningGrip, tuningPower, tuningSpill, tuningThrow, tuningVolt } from './attributes.js'
import { beginAction, clearAction, closestTeammate, effectiveRating, emitFlight, emitPlay, hasBigAir, hasHeatWave, isFinishing, isStanding, isTeamDown, ownsBall, playerDistance, turnToward } from './context.js'
import { advanceLights, advancePower, applyClutchBonuses, awardEnergy, bankCharge, clearCharge, endLights, endPower, heatAfterMake, rewardStop, triggerSlowMotion } from './energy.js'
import { bellCurve, clamp, lengthXZ, randomRange, randomUnit, yawFromDirection } from './math.js'
import { brokenAnkles, diveWindow, fumbleWindow, knockedDown, stuffedWindow, stumbleWindow } from '../catalog/moves.js'
import { accelerateToward, avoidBackboard, hangsOnRim, integrateJump, orientRunner, runWithInput } from './movement.js'
import { cpuReactionDelay } from './cpu/steering.js'

const clearInputBuffer = athlete => {
  athlete.buf = 0;
  athlete.bufT = 0;
};
function holdBall(context, athlete) {
  const ball = context.s.ball;
  ball.mode = ballModes.Held;
  ball.owner = athlete.id;
  ball.last = athlete.id;
  ball.to = -1;
  ball.t = ball.dur = 0;
  ball.hoop = 0;
  ball.worth = 0;
  ball.willScore = false;
  ball.quality = 0;
  ball.crowd = 1;
  ball.seq = ball.seq + 1 & 65535;
  ball.hits = 0;
  athlete.sinceCatch = 0;
  athlete.call = 0;
  athlete.dribble = 0;
  athlete.chain = 0;
  athlete.lastTrick = -1;
}
// End the owner's dribble and trick chain, preserve queued input only for a pass with soft[owner] at or below zero, and start a new unowned sequence with the source as last touch.
function releaseBall(context, mode, from) {
  const ball = context.s.ball;
  if (ball.owner >= 0) {
    const record = context.s.athletes[ball.owner];
    record.dribble = 0;
    record.chain = 0;
    record.lastTrick = -1;
    if (mode !== ballModes.Pass || context.soft[record.id] > 0) {
      clearInputBuffer(record);
    }
  }
  ball.mode = mode;
  ball.owner = -1;
  ball.from = from;
  ball.last = from;
  ball.to = -1;
  ball.t = ball.dur = 0;
  ball.worth = 0;
  ball.willScore = false;
  ball.quality = 0;
  ball.hoop = 0;
  ball.feed = -1;
  ball.seq = ball.seq + 1 & 65535;
  ball.hits = 0;
}
// Keep the former owner as the source of a loose ball, override last touch only for a supplied athlete ID and set all three velocity components in m/s.
function knockLoose(context, last, vx, vy, vz) {
  const ball = context.s.ball;
  releaseBall(context, ballModes.Loose, ball.owner);
  if (last >= 0) {
    ball.last = last;
  }
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
}
// Set the attacking team, advance the 16-bit play counter, reset the shot clock to the configured seconds (zero in practice) and start the 3.8 s rush window.
function resetPossession(context, team) {
  const state = context.s;
  state.poss = team;
  state.play = state.play + 1 & 65535;
  state.shotClock = context.cfg.rules.practice ? 0 : context.cfg.rules.shotClock;
  state.rush = tuningFlow.rush;
}
// Increment the losing athlete’s turnover count and emit turnover with the recovering athlete’s ID (−1 on clock expiry) before surrendering charge and offering the opponent its share.
function recordTurnover(context, loser, receiver) {
  const state = context.s;
  state.stats[loser].tov++;
  emitPlay(context, "turnover", teamOf(loser), loser, receiver);
  clearCharge(context, teamOf(loser), true);
}
// Count one steal and scale its immediate award by the athlete's stopVolt multiplier before checking for opposing special interruptions and team perks.
function recordSteal(context, defender) {
  context.s.stats[defender].stl++;
  awardEnergy(context, defender, tuningVolt.steal * context.men[defender].fx.stopVolt);
  rewardStop(context, defender, true);
}
// Transfer control, retain only a teammate's pass as the feed and resolve live rebounds separately from turnovers, which credit any steal to the direct taker or, on a loose ball, to the last toucher if on the gaining team.
function catchBall(context, athlete) {
  const state = context.s;
  const ball = state.ball;
  const team = teamOf(athlete.id);
  const {
    from,
    last,
    worth
  } = ball;
  const ownPass = ball.mode === ballModes.Pass && from >= 0 && teamOf(from) === team;
  const held = ball.mode === ballModes.Held;
  const stealCreditId = held || ball.mode === ballModes.Pass ? athlete.id : last >= 0 && teamOf(last) === team ? last : -1;
  const turnoverCandidateId = held ? ball.owner : from;
  const passerId = ownPass ? from : -1;
  const recoveryHeight = ball.y;
  if (held) {
    const athlete2 = state.athletes[ball.owner];
    athlete2.dribble = 0;
    athlete2.chain = 0;
    athlete2.lastTrick = -1;
    clearInputBuffer(athlete2);
  }
  holdBall(context, athlete);
  ball.feed = passerId;
  ball.from = passerId;
  if (state.phase !== matchPhases.Live) {
    return;
  }
  const changedSides = state.poss !== team;
  if (changedSides) {
    clearInputBuffer(athlete);
  }
  if (worth > 0) {
    const value = from >= 0 && teamOf(from) === team;
    state.stats[athlete.id].reb++;
    emitFlight(context, "rebound", athlete, -1, recoveryHeight, value ? 1 : 0);
    if (changedSides) {
      clearCharge(context, 1 - team, false);
      resetPossession(context, team);
    } else {
      if (state.shotClock > 0) {
        state.shotClock = Math.max(state.shotClock, tuningFlow.secondChance);
      }
    }
    if (value) {
      if (context.men[athlete.id].fx.boardAcc > 0) {
        athlete.perkT = context.men[athlete.id].fx.boardAccT;
      }
    } else {
      rewardStop(context, athlete.id, false);
    }
    return;
  }
  if (changedSides) {
    if (turnoverCandidateId >= 0 && teamOf(turnoverCandidateId) !== team) {
      recordTurnover(context, turnoverCandidateId, athlete.id);
      if (stealCreditId >= 0) {
        recordSteal(context, stealCreditId);
      }
    }
    resetPossession(context, team);
  }
}
function targetFall(context, athlete, attacker, distance) {
  let result = -Math.sin(athlete.yaw);
  let result2 = -Math.cos(athlete.yaw);
  if (attacker >= 0) {
    const point = context.s.athletes[attacker];
    const dx = athlete.x - point.x;
    const dz = athlete.z - point.z;
    const value = lengthXZ(dx, dz);
    if (value > .01) {
      result = dx / value;
      result2 = dz / value;
    }
    if (point.act === athleteActions.Trick) {
      const value2 = point.tx - point.sx;
      const value3 = point.tz - point.sz;
      const value4 = value2 * result + value3 * result2;
      result = result * tuningThrow.away - (value2 - result * value4);
      result2 = result2 * tuningThrow.away - (value3 - result2 * value4);
      const value5 = lengthXZ(result, result2) || 1;
      result /= value5;
      result2 /= value5;
    }
  }
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  athlete.tx = athlete.x + result * distance * tuningThrow.span;
  athlete.ty = 0;
  athlete.tz = athlete.z + result2 * distance * tuningThrow.span;
  athlete.actDir = result * Math.cos(athlete.yaw) - result2 * Math.sin(athlete.yaw) >= 0 ? 1 : -1;
}
// Scale the 0.8 second stumble by the affected athlete's stun perk and the impact multiplier, set the recoil path, then emit stumble with the source ID or −1 for a failed shove.
function stumble(context, athlete, attacker, impactStrength, durationMultiplier = 1, pushSpeed = tuningThrow.stumble) {
  beginAction(athlete, athleteActions.Stumble, 0, stumbleWindow.dur * context.men[athlete.id].fx.stun * durationMultiplier);
  targetFall(context, athlete, attacker, pushSpeed);
  emitFall(context, "stumble", athlete, attacker, impactStrength);
}
// Dislodge a held ball before starting a fall, scale 2.1 seconds for broken ankles or 2.6 for a knockdown by perk and impact, and credit an attributed ankle break before emitting the fall event.
function knockDown(context, athlete, action, attacker, force, durationScale = 1, distance = action === athleteActions.Ankles ? tuningThrow.ankles : tuningThrow.poster) {
  if (ownsBall(context, athlete)) {
    knockLoose(context, -1, athlete.vx * tuningSpill.keep + bellCurve(context.s) * tuningSpill.scatter, tuningSpill.up, athlete.vz * tuningSpill.keep + bellCurve(context.s) * tuningSpill.scatter);
  }
  beginAction(athlete, action, 0, (action === athleteActions.Ankles ? brokenAnkles.dur : knockedDown.dur) * context.men[athlete.id].fx.stun * durationScale);
  targetFall(context, athlete, attacker, distance);
  if (action === athleteActions.Ankles && attacker >= 0) {
    context.s.stats[attacker].ankles++;
  }
  emitFall(context, action === athleteActions.Ankles ? "ankles" : "knocked", athlete, attacker, force);
}
function emitFall(context, type, athlete, attacker, intensity2) {
  if (!context.ev) {
    return;
  }
  const source = attacker >= 0 ? context.s.athletes[attacker] : athlete;
  context.ev.push({
    type,
    tick: context.s.tick,
    key: `${type}:${source.id}:${source.actSeq}:${athlete.id}`,
    a: attacker,
    b: athlete.id,
    x: athlete.x,
    y: athlete.y,
    z: athlete.z,
    v: intensity2,
    k: 0
  });
}
function fumbleBall(context, athlete) {
  const state = context.s;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  const value = (randomUnit(state) - .5) * tuningSpill.fumbleWide;
  const value2 = tuningSpill.fumble + randomUnit(state) * tuningSpill.fumbleMore;
  knockLoose(context, -1, athlete.vx * tuningSpill.fumbleKeep + sine * value2 + cosine * value, tuningSpill.fumbleUp, athlete.vz * tuningSpill.fumbleKeep + cosine * value2 - sine * value);
  beginAction(athlete, athleteActions.Fumble, 0, fumbleWindow.dur);
}
function advanceFall(context, athlete) {
  const player = context.men[athlete.id];
  switch (athlete.act) {
    case athleteActions.Stumble:
      if (athlete.actT < tuningThrow.time) {
        slideAfterContact(context, athlete);
      } else {
        runWithInput(context, athlete, player, context.inp[athlete.id], tuningGrip.stumble);
      }
      orientRunner(context, athlete, player, tuningGrip.turnStumble);
      break;
    case athleteActions.Fumble:
      runWithInput(context, athlete, player, context.inp[athlete.id], tuningGrip.fumble);
      orientRunner(context, athlete, player, tuningGrip.turnFumble);
      break;
    case athleteActions.Ankles:
    case athleteActions.Knocked:
      {
        if (athlete.actT < tuningThrow.time) {
          slideAfterContact(context, athlete);
        } else {
          if (athlete.y <= 0) {
            accelerateToward(athlete, 0, 0, athlete.actT < tuningThrow.slideTime ? tuningThrow.slide : tuningThrow.stop, context.dt);
          }
        }
        if (athlete.act === athleteActions.Knocked && athlete.actT < knockedDown.downAt) {
          turnToward(athlete, yawFromDirection(athlete.sx - athlete.tx, athlete.sz - athlete.tz), tuningThrow.turn, context.dt);
        }
        break;
      }
    case athleteActions.Stuffed:
      if (athlete.y <= 0) {
        accelerateToward(athlete, 0, 0, tuningThrow.stuffed, context.dt);
      }
      break;
    case athleteActions.Dive:
      if (athlete.y <= 0 && athlete.actT > diveWindow.grabAt) {
        accelerateToward(athlete, 0, 0, tuningThrow.dive, context.dt);
      }
      break;
    default:
      return false;
  }
  if (athlete.act !== athleteActions.Stumble && athlete.act !== athleteActions.Fumble && athlete.y > 0) {
    accelerateToward(athlete, 0, 0, tuningThrow.air, context.dt);
  }
  const value = knockedDown.downAt - athlete.actT;
  if (athlete.act === athleteActions.Knocked && athlete.y > 0 && value > 0) {
    const ratio = (athlete.vy + Math.sqrt(athlete.vy * athlete.vy + 2 * gravityMetersPerSecondSquared * athlete.y)) / gravityMetersPerSecondSquared;
    if (ratio > value) {
      athlete.actT -= context.dt * (1 - value / ratio);
    }
  }
  avoidBackboard(context, athlete);
  integrateJump(context, athlete);
  if (athlete.actT >= athlete.actDur && athlete.y <= 0) {
    clearAction(athlete);
  }
  return true;
}
const slideAfterContact = (context, athlete) => accelerateToward(athlete, (athlete.tx - athlete.sx) / tuningThrow.span, (athlete.tz - athlete.sz) / tuningThrow.span, tuningThrow.accel, context.dt);
function stuffFinisher(context, attacker, blocker) {
  if (blocker.act === athleteActions.Block && blocker.actVar === 1 && context.men[attacker.id].fx.worstFall >= 2) {
    knockDown(context, attacker, athleteActions.Knocked, blocker.id, 1, 1, tuningThrow.sky);
  } else {
    beginAction(attacker, athleteActions.Stuffed, 0, stuffedWindow.dur * context.men[attacker.id].fx.stun);
  }
  attacker.big = blocker.big;
  attacker.vy = Math.min(attacker.vy, .6);
}
const practiceTeam = context => context.cfg.slots[0]?.team ?? 0;
// Identify the side excluded from live pickups and interceptions in practice by comparing with the first slot's team, which defaults to team 0.
const inactivePracticeTeam = (context, team) => context.cfg.rules.practice && team !== practiceTeam(context);
// Set the new phase, reset its timer and increment the 16-bit play counter with wraparound before emitting the phase event.
function enterPhase(context, phase) {
  const state = context.s;
  state.phase = phase;
  state.phaseT = 0;
  state.play = state.play + 1 & 65535;
  emitPlay(context, "phase", phase);
}
// Restore the configured possession time in seconds, or zero in practice, before entering live play from tip-off or an inbound.
function resetShotClock(context) {
  context.s.shotClock = context.cfg.rules.practice ? 0 : context.cfg.rules.shotClock;
  enterPhase(context, matchPhases.Live);
}
// Require the target outside practice and, when win by two is enabled, either a lead of at least two or a total at least nine above target.
function hasWon(context, points, opponents) {
  const rules = context.cfg.rules;
  return !rules.practice && points >= rules.target && (!rules.winByTwo || points - opponents >= 2 || points >= rules.target + tuningFlow.hardCap);
}
// Return two extra points for Lights Out, one for Heat Wave or two for a Big Air dunk or alley-oop, leaving the bonus for downed opponents to the scoring routine.
const scoringBonus = (context, team, dunk = false) => context.s.lightsTeam === team ? tuningVolt.bonus : hasHeatWave(context, team) ? tuningPower.fire.bonus : dunk && hasBigAir(context, team) ? tuningPower.air.bonus : 0;
// Predict a win from the current score plus the proposed base points and any Lights Out or Heat Wave bonus, excluding finish-specific bonuses.
const canWinWithBasket = (context, team, points) => hasWon(context, context.s.score[team] + points + scoringBonus(context, team), context.s.score[1 - team]);
// Return the lowest base value that would win from the supplied score, testing one point then two with any Lights Out or Heat Wave bonus and returning zero if neither wins.
function pointsNeededToWin(context, team, score) {
  const bonus = scoringBonus(context, team);
  const opponents = context.s.score[1 - team];
  if (hasWon(context, score + 1 + bonus, opponents)) {
    return 1;
  }
  if (hasWon(context, score + 2 + bonus, opponents)) {
    return 2;
  }
  return 0;
}
// Add the full basket value including bonuses to the score and run, reset the opposing run, credit a different passer only on a recorded scoring attempt and emit score before checking the uncapped total for victory.
function scoreBasket(context, hoop) {
  const state = context.s;
  const ball = state.ball;
  const team = hoop > 0 ? 0 : 1;
  const ownShot = ball.from >= 0 && teamOf(ball.from) === team;
  const scorer = ownShot ? ball.from : ball.last >= 0 && teamOf(ball.last) === team ? ball.last : closestTeammate(context, team * teamSize, ball.x, ball.z);
  const attempt = ownShot && ball.worth > 0;
  const basePoints = attempt ? ball.worth : 1;
  const action = state.athletes[scorer].act;
  const dunk = attempt && (action === athleteActions.Dunk || action === athleteActions.Oop);
  const points = basePoints + scoringBonus(context, team, dunk) + (dunk && isTeamDown(context, 1 - team) ? tuningPower.quake.bonus : 0);
  const assister = attempt && ball.feed !== scorer ? ball.feed : -1;
  const previousScore = state.score[team];
  state.score[team] += points;
  state.run[team] += points;
  state.run[1 - team] = 0;
  state.scorer = scorer;
  state.assister = assister;
  state.lastPoints = points;
  const scorerStats = state.stats[scorer];
  scorerStats.pts += points;
  scorerStats.fgm++;
  if (!attempt) {
    scorerStats.fga++;
  }
  if (basePoints === 2) {
    scorerStats.twom++;
    awardEnergy(context, scorer, tuningVolt.deep);
  }
  if (assister >= 0) {
    state.stats[assister].ast++;
    awardEnergy(context, assister, tuningVolt.assist * context.men[assister].fx.assistVolt);
  }
  bankCharge(context, team);
  clearCharge(context, 1 - team, false);
  if (attempt) {
    heatAfterMake(context, scorer, basePoints === 2);
  }
  applyClutchBonuses(context);
  emitPlay(context, "score", team, scorer, assister, points);
  ball.mode = ballModes.Scored;
  ball.worth = 0;
  ball.willScore = false;
  ball.to = -1;
  ball.t = 0;
  const scorer2 = state.athletes[scorer];
  const inboundDelayFactor = cpuReactionDelay(context, keepsPossession(context, team) ? team : 1 - team);
  ball.dur = tuningBy(state.lightsTeam === team || hasHeatWave(context, team) || isFinishing(scorer2) && hangsOnRim(scorer2) ? tuningFlow.savoured : isFinishing(scorer2) && scorer2.actK > 0 && scorer2.big > tuningDunk.named ? tuningFlow.named : tuningFlow.scored, inboundDelayFactor);
  state.rush = 0;
  if (hasWon(context, state.score[team], state.score[1 - team])) {
    state.winner = team;
    enterPhase(context, matchPhases.GameOver);
    emitPlay(context, "win", team);
    triggerSlowMotion(context);
    return;
  }
  const previousGamePointValue = pointsNeededToWin(context, team, previousScore);
  const newGamePointValue = pointsNeededToWin(context, team, state.score[team]);
  if (newGamePointValue > 0 && (previousGamePointValue === 0 || newGamePointValue < previousGamePointValue)) {
    emitPlay(context, "gamePoint", team, -1, -1, newGamePointValue);
  }
  enterPhase(context, matchPhases.Scored);
}
// Choose the nearest upright, grounded athlete without live control or with a sole unlocked team slot, then try any upright, grounded teammate and finally anyone on the team.
function chooseInbounder(context, team) {
  const state = context.s;
  const singlePlayer = context.people[team] === 1;
  const available = value2 => isStanding(value2) && (value2.slot < 0 || state.slots[value2.slot].live === 0 || singlePlayer && !context.cfg.slots[value2.slot].lock);
  for (const item of [available, isStanding, undefined]) {
    const value = closestTeammate(context, team * teamSize, state.ball.x, state.ball.z, -1, item);
    if (value >= 0) {
      return value;
    }
  }
  return team * teamSize;
}
const isDeadBallPhase = phase => phase === matchPhases.Scored || phase === matchPhases.Inbound;
// Retain possession for either scoring side under winner’s ball or for the first configured slot’s team in practice, defaulting to team zero without slots.
const keepsPossession = (context, team) => context.cfg.rules.makeItTakeIt || context.cfg.rules.practice && team === practiceTeam(context);
// Use the scorer and winner’s ball or practice rules to predict possession during the scoring delay and return the current possession team in every other phase.
function nextPossession(context) {
  if (context.s.phase !== matchPhases.Scored) {
    return context.s.poss;
  }
  const team = teamOf(context.s.scorer);
  if (keepsPossession(context, team)) {
    return team;
  }
  return 1 - team;
}
// Return the sign of the team’s defensive end after a turnover or change of possession, zero for a midcourt check after a retained basket or the attacking end’s sign for a retained practice basket.
function inboundEnd(context) {
  const state = context.s;
  if (state.lastPoints > 0 && state.scorer >= 0 && teamOf(state.scorer) === state.poss) {
    if (context.cfg.rules.practice) {
      return attackSign(state.poss);
    }
    return 0;
  }
  return -attackSign(state.poss);
}
// Set possession, reset the clock and rush and mark the ball dead, replacing any missing, opposing, airborne or downed inbounder before emitting the phase change.
function beginInbound(context, team) {
  const state = context.s;
  const ball = state.ball;
  state.poss = team;
  state.shotClock = context.cfg.rules.practice ? 0 : context.cfg.rules.shotClock;
  state.rush = 0;
  ball.mode = ballModes.Dead;
  ball.t = 0;
  if (ball.to < 0 || teamOf(ball.to) !== team || !isStanding(state.athletes[ball.to])) {
    ball.to = chooseInbounder(context, team);
  }
  enterPhase(context, matchPhases.Inbound);
}
// Toss once at 0.55 seconds, rank eligible blockers on descent by reach plus seeded luck and start live play on a tip toward a teammate, a drop below 1.7 m or a timeout after 3.4 seconds.
function advanceTip(context) {
  const state = context.s;
  const ball = state.ball;
  if (!(state.phaseT < tuningFlow.tossAt)) {
    if (state.phaseT - context.dt < tuningFlow.tossAt) {
      ball.vy = tuningFlow.toss;
      ball.vx = ball.vz = 0;
      return;
    }
    if (ball.vy < 0) {
      let result = -1;
      let result2 = 0;
      for (let index = 0; index < athleteCount; index++) {
        const athlete = state.athletes[index];
        if (athlete.act !== athleteActions.Block || athlete.y < .12 || playerDistance(athlete, ball) > tuningFlow.tipReach) {
          continue;
        }
        const player = context.men[index];
        const value = athlete.y + player.reach + tuningBy(tuningBoards.high, effectiveRating(context, index, "glass")) * tuningFlow.tipGlass;
        if (ball.y > value || ball.y < athlete.y + player.shoulder) {
          continue;
        }
        const value2 = value + randomUnit(state) * tuningFlow.tipLuck;
        if (value2 > result2) {
          result2 = value2;
          result = index;
        }
      }
      if (result >= 0) {
        const value3 = teamOf(result);
        let result3 = value3 * teamSize + Math.floor(randomUnit(state) * teamSize);
        if (result3 === result) {
          result3 = value3 * teamSize + (result3 + 1) % teamSize;
        }
        const point = state.athletes[result3];
        const dx = point.x - ball.x;
        const dz = point.z - ball.z;
        const maxValue = Math.max(.5, lengthXZ(dx, dz));
        const value4 = randomRange(state, tuningFlow.tipSpeed[0], tuningFlow.tipSpeed[1]);
        emitPlay(context, "tip", value3, result);
        state.athletes[result].actK = 1;
        releaseBall(context, ballModes.Loose, -1);
        ball.last = result;
        ball.vx = dx / maxValue * value4;
        ball.vz = dz / maxValue * value4;
        ball.vy = tuningFlow.tipUp;
        resetShotClock(context);
        return;
      }
    }
    if (ball.vy < 0 && ball.y < tuningFlow.tipLow || state.phaseT > tuningFlow.tipLimit) {
      releaseBall(context, ballModes.Loose, -1);
      resetShotClock(context);
    }
  }
}
// Defer clock violations and special expiry during shots in flight, passes aimed at a hoop and held attempts including dunks, alley-oops, layups and airborne jump shots.
function protectedAttempt(context) {
  const state = context.s;
  const ball = state.ball;
  if (ball.mode === ballModes.Shot) {
    return true;
  }
  if (ball.mode === ballModes.Pass) {
    return ball.hoop !== 0;
  }
  if (ball.mode !== ballModes.Held) {
    return false;
  }
  const owner = state.athletes[ball.owner];
  return isFinishing(owner) || owner.act === athleteActions.Shot && owner.y > 0;
}
// Run the enabled clock only on held balls and passes outside practice, then on unprotected expiry emit shotClock, charge the holder or passer a turnover and set up the opponent’s inbound.
function updateShotClock(context) {
  const state = context.s;
  const ball = state.ball;
  if (state.shotClock <= 0 && context.cfg.rules.shotClock <= 0 || context.cfg.rules.practice || ball.mode !== ballModes.Held && ball.mode !== ballModes.Pass || (state.shotClock = Math.max(0, state.shotClock - context.dt), state.shotClock > 0 || protectedAttempt(context))) {
    return;
  }
  const possessionTeam = state.poss;
  const violatorId = ball.mode === ballModes.Held ? ball.owner : ball.from;
  emitPlay(context, "shotClock", possessionTeam);
  recordTurnover(context, violatorId, -1);
  const previousVelocityX = ball.vx;
  const previousVelocityZ = ball.vz;
  releaseBall(context, ballModes.Dead, violatorId);
  ball.vx = clamp(previousVelocityX, -tuningFlow.dropped, tuningFlow.dropped);
  ball.vz = clamp(previousVelocityZ, -tuningFlow.dropped, tuningFlow.dropped);
  ball.vy = Math.min(0, ball.vy);
  state.lastPoints = 0;
  beginInbound(context, 1 - possessionTeam);
}
// Dispatch all six phases after the ball update, allowing a skip before 4 seconds only past 0.4 seconds with at least one live slot and every live slot ready, and deferring the 7-second inbound timeout during a pass.
function advancePhase(context) {
  const state = context.s;
  const ball = state.ball;
  switch (state.phase) {
    case matchPhases.Intro:
      {
        const values = state.slots.filter(item => item.live === 1);
        if (state.phaseT > tuningFlow.introSkipFrom && values.length > 0 && values.every(item => item.ready === 1) || state.phaseT >= tuningFlow.intro) {
          enterPhase(context, matchPhases.TipOff);
        }
        break;
      }
    case matchPhases.TipOff:
      advanceTip(context);
      break;
    case matchPhases.Live:
      state.rush = Math.max(0, state.rush - context.dt);
      updateShotClock(context);
      advanceLights(context, protectedAttempt(context));
      advancePower(context, protectedAttempt(context));
      break;
    case matchPhases.Scored:
      {
        const value = nextPossession(context);
        if (ball.to < 0 && state.phaseT >= ball.dur - tuningFlow.collect) {
          ball.to = chooseInbounder(context, value);
        }
        if (state.phaseT >= ball.dur) {
          beginInbound(context, value);
        }
        break;
      }
    case matchPhases.Inbound:
      if (ball.mode === ballModes.Held && ball.feed >= 0 || ball.mode === ballModes.Loose) {
        resetShotClock(context);
      } else {
        if (state.phaseT > tuningFlow.inboundLimit && ball.mode !== ballModes.Pass) {
          if (ball.mode === ballModes.Dead) {
            releaseBall(context, ballModes.Loose, -1);
          }
          resetShotClock(context);
        }
      }
      break;
    case matchPhases.GameOver:
      if (state.lightsTeam >= 0 && state.phaseT > tuningEnd.light) {
        endLights(context, -1);
      }
      if (state.powTeam >= 0 && state.phaseT > tuningEnd.light) {
        endPower(context, -1);
      }
      break;
  }
  if (ball.y < ballRadius) {
    ball.y = ballRadius;
  }
}
function setInboundTarget(context, athlete, target) {
  const end = inboundEnd(context);
  if (end === 0) {
    target.x = -attackSign(context.s.poss) * tuningFlow.checkSpot;
    target.z = clamp(athlete.z, -tuningFlow.checkWide, tuningFlow.checkWide);
    return;
  }
  const value = Math.abs(athlete.z) > .25 ? Math.sign(athlete.z) : athlete.id % 2 ? 1 : -1;
  target.x = end * (courtDimensions.halfLength + tuningFlow.behind);
  target.z = value * clamp(Math.abs(athlete.z), tuningFlow.beside, tuningFlow.besideMax);
}

export { advanceFall, advancePhase, canWinWithBasket, catchBall, chooseInbounder, fumbleBall, inactivePracticeTeam, isDeadBallPhase, knockDown, knockLoose, nextPossession, releaseBall, scoreBasket, scoringBonus, setInboundTarget, stuffFinisher, stumble }
