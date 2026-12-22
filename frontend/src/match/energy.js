// Charge, team energy, timed effects and counters. See issues 025, 026.

import { tuningPower, tuningSlow, tuningVolt } from './attributes.js'
import { athleteCount, teamSize } from '../catalog/rules.js'
import { emitFlight, emitPlay } from './context.js'
import { specialKinds } from '../catalog/lookups.js'
import { clamp, randomUnit } from './math.js'

function triggerSlowMotion(context, duration = tuningSlow.time) {
  context.s.slowT = Math.max(context.s.slowT, duration);
}
// Multiply the 0.78 base scale by the court’s voltGain and then by each of the team’s three crewVolt factors in roster order.
function energyMultiplier(context, team) {
  let multiplier = tuningVolt.scale * context.cfg.mods.voltGain;
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    multiplier *= context.men[index].fx.crewVolt;
  }
  return multiplier;
}
// Skip nonpositive gains and teams using timed powers, add 20% per point behind up to eight points, cap volt at 1 and emit voltFull only on reaching 1 from below, after updating the pick for a CPU-only team.
function addEnergy(context, team, amount) {
  const state = context.s;
  if (state.lightsTeam === team || state.powTeam === team || amount <= 0) {
    return;
  }
  const previousVolt = state.volt[team];
  const cappedDeficit = Math.min(tuningVolt.behindMost, Math.max(0, state.score[1 - team] - state.score[team]));
  state.volt[team] = Math.min(1, previousVolt + amount * (1 + tuningVolt.behind * cappedDeficit));
  if (!(previousVolt >= 1 || state.volt[team] < 1)) {
    if (context.people[team] === 0) {
      state.pick[team] = chooseCpuSpecial(context, team);
    }
    emitPlay(context, "voltFull", team, -1, -1, state.pick[team]);
  }
}
// For a positive reward with specials enabled, credit the athlete with 1000 times the scaled gain in style before applying special suppression, comeback scaling or the volt cap.
function awardEnergy(context, athleteId, amount) {
  if (!context.cfg.rules.lightsOut || amount <= 0) {
    return;
  }
  const team = context.men[athleteId].team;
  const scaled = amount * energyMultiplier(context, team);
  context.s.stats[athleteId].style += scaled * 1e3;
  addEnergy(context, team, scaled);
}
// For positive rewards with specials enabled, credit 1000 times the scaled gain as style even during a timed special, but add unboosted charge up to 0.30 only when the team has no timed special.
function addCharge(context, athleteId, amount) {
  if (!context.cfg.rules.lightsOut || amount <= 0) {
    return;
  }
  const state = context.s;
  const team = context.men[athleteId].team;
  const scaled = amount * energyMultiplier(context, team);
  state.stats[athleteId].style += scaled * 1e3;
  if (state.lightsTeam !== team && state.powTeam !== team) {
    state.charge[team] = Math.min(tuningVolt.chargeMax, state.charge[team] + scaled);
  }
}
// After the score changes, clear positive charge, emit chargeBank with its full pre-bonus value and apply it to the scoring team’s volt using the new score.
function bankCharge(context, team) {
  const charge = context.s.charge[team];
  if (!(charge <= 0)) {
    context.s.charge[team] = 0;
    emitPlay(context, "chargeBank", team, -1, -1, charge);
    addEnergy(context, team, charge);
  }
}
// Clear positive charge silently on a defensive rebound or an opponent’s score, but on a turnover emit chargeBank for the opponent’s 40% share before applying the usual volt gain rules.
function clearCharge(context, team, transfer) {
  const charge = context.s.charge[team];
  if (!(charge <= 0)) {
    context.s.charge[team] = 0;
    if (transfer) {
      emitPlay(context, "chargeBank", 1 - team, -1, -1, charge * tuningVolt.spoils);
      addEnergy(context, 1 - team, charge * tuningVolt.spoils);
    }
  }
}
// Scale 12 seconds for Lights Out, 15 for Heat Wave, Big Air or Deep Freeze and zero for Earthquake by the court factor, then multiply each athlete's own or rival duration factor in roster order.
function specialDuration(context, team, kind) {
  let duration = (kind === specialKinds.Lights ? tuningVolt.lights : tuningPower.time[kind]) * context.cfg.mods.lightsDur;
  for (let index = 0; index < athleteCount; index++) {
    duration *= context.men[index].team === team ? context.men[index].fx.ownLights : context.men[index].fx.rivalLights;
  }
  return duration;
}
const lightsDuration = (context, team) => specialDuration(context, team, specialKinds.Lights);
// Use one seeded draw with weights [0.8, 2s², 2d², 0.8, 0.8] in special order, where s and d are the team averages of max(shoot, deep) and dunk divided by 99, with Lights Out as fallback.
function chooseCpuSpecial(context, team) {
  let shooting = 0;
  let dunking = 0;
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    const {
      stats
    } = context.men[index];
    shooting += Math.max(stats.shoot, stats.deep) / (99 * teamSize);
    dunking += stats.dunk / (99 * teamSize);
  }
  const weights = [tuningPower.fancy, 2 * shooting * shooting, 2 * dunking * dunking, tuningPower.fancy, tuningPower.fancy];
  let choice = randomUnit(context.s) * weights.reduce((first, second) => first + second);
  for (let index2 = 0; index2 < weights.length; index2++) {
    if ((choice -= weights[index2]) < 0) {
      return index2;
    }
  }
  return specialKinds.Lights;
}
// Emit specialEnd with the original kind before resetting team, kind, clock and volt so only the first credited stop can grant the opponent 0.25 base volt subject to the deficit multiplier and cap.
function endPower(context, stopper) {
  const state = context.s;
  const team = state.powTeam;
  if (!(team < 0)) {
    emitPlay(context, "specialEnd", team, stopper, -1, state.powKind);
    state.powTeam = -1;
    state.powKind = 0;
    state.powT = 0;
    state.volt[team] = 0;
    if (stopper >= 0) {
      addEnergy(context, 1 - team, tuningVolt.stop);
    }
  }
}
// Drain Heat Wave, Big Air or Deep Freeze by elapsed live seconds and update volt from the remaining fraction, deferring expiry at zero while an attempt is protected.
function advancePower(context, protectedPlay) {
  const state = context.s;
  if (!(state.powTeam < 0)) {
    state.powT = Math.max(0, state.powT - context.dt);
    state.volt[state.powTeam] = clamp(state.powT / specialDuration(context, state.powTeam, state.powKind), 0, 1);
    if (state.powT <= 0 && !protectedPlay) {
      endPower(context, -1);
    }
  }
}
// Start the separate Lights Out timer at full volt, clear charge and refill all three turbo meters before emitting lightsOut with the duration in seconds and triggering slow motion.
function startLights(context, athleteId) {
  const state = context.s;
  const team = context.men[athleteId].team;
  state.lightsTeam = team;
  state.lightsT = lightsDuration(context, team);
  state.volt[team] = 1;
  state.charge[team] = 0;
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    state.athletes[index].turbo = 1;
  }
  emitPlay(context, "lightsOut", team, athleteId, -1, state.lightsT);
  triggerSlowMotion(context);
}
// Emit lightsOn with the interruption flag and clear the active team, clock and volt before awarding the opponent a base 0.25 volt once for a credited stop, skipping the award for -1.
function endLights(context, stopper) {
  const state = context.s;
  const team = state.lightsTeam;
  if (!(team < 0)) {
    emitPlay(context, "lightsOn", team, stopper, -1, stopper >= 0 ? 1 : 0);
    state.lightsTeam = -1;
    state.lightsT = 0;
    state.volt[team] = 0;
    if (stopper >= 0) {
      addEnergy(context, 1 - team, tuningVolt.stop);
    }
  }
}
// Interrupt a rival’s timed special on a steal, interception or block and apply the defending team’s deep shooting perks even on a defensive rebound that leaves the special active.
function rewardStop(context, athleteId, stopSpecial) {
  const state = context.s;
  const team = context.men[athleteId].team;
  if (stopSpecial && state.lightsTeam === 1 - team) {
    endLights(context, athleteId);
  }
  if (stopSpecial && state.powTeam === 1 - team) {
    endPower(context, athleteId);
  }
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    const fx = context.men[index].fx;
    if (!(fx.stopDeep <= 0)) {
      state.athletes[index].perkT = fx.stopDeepT;
      setHeat(context, index, fx.stopDeep);
    }
  }
}
// Drain Lights Out in live seconds and set volt to the remaining fraction, keeping the team active at zero through shots, passes aimed at the hoop, held finishes and airborne jump shots.
function advanceLights(context, protectedPlay) {
  const state = context.s;
  if (!(state.lightsTeam < 0)) {
    state.lightsT = Math.max(0, state.lightsT - context.dt);
    state.volt[state.lightsTeam] = clamp(state.lightsT / lightsDuration(context, state.lightsTeam), 0, 1);
    if (state.lightsT <= 0 && !protectedPlay) {
      endLights(context, -1);
    }
  }
}
function setHeat(context, athleteId, heat) {
  const athlete = context.s.athletes[athleteId];
  if (heat > athlete.heat) {
    emitFlight(context, "heat", athlete, -1, heat, 0, athlete);
  }
  athlete.heat = heat;
}
function heatAfterMake(context, athleteId, z) {
  const fx = context.men[athleteId].fx;
  if (fx.afterMake > 0) {
    setHeat(context, athleteId, fx.afterMake);
  }
  if (fx.streak > 0 && z) {
    setHeat(context, athleteId, Math.min(fx.streakMax, context.s.athletes[athleteId].heat + fx.streak));
  }
}
function resetScoringHeat(context, athleteId) {
  const fx = context.men[athleteId].fx;
  if (fx.afterMake > 0 || fx.streak > 0) {
    setHeat(context, athleteId, 0);
  }
}
function applyClutchBonuses(context) {
  const state = context.s;
  const remaining = context.cfg.rules.practice ? 1 / 0 : context.cfg.rules.target - Math.max(state.score[0], state.score[1]);
  for (let index = 0; index < athleteCount; index++) {
    const fx = context.men[index].fx;
    if (fx.late > 0) {
      setHeat(context, index, remaining <= fx.lateWithin ? fx.late : 0);
    }
  }
}
function updatePerkTimer(context, athleteId) {
  const athlete = context.s.athletes[athleteId];
  if (!(athlete.perkT <= 0)) {
    athlete.perkT = Math.max(0, athlete.perkT - context.dt);
    if (athlete.perkT === 0 && context.men[athleteId].fx.stopDeep > 0) {
      athlete.heat = 0;
    }
  }
}

export { addCharge, advanceLights, advancePower, applyClutchBonuses, awardEnergy, bankCharge, clearCharge, endLights, endPower, heatAfterMake, resetScoringHeat, rewardStop, specialDuration, startLights, triggerSlowMotion, updatePerkTimer }
