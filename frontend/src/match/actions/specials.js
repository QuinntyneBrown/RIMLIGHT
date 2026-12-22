// Special activation, press buffering and dispatch by role. See issues 026, 030, 033, 035.

import { specialKinds, teamSpecials } from '../../catalog/lookups.js'
import { specialDuration, startLights, triggerSlowMotion } from '../energy.js'
import { athleteActions, teamSize } from '../../catalog/rules.js'
import { emitPlay, isStanding, playerDistance } from '../context.js'
import { tuningPower, tuningThrow } from '../attributes.js'
import { knockDown, stumble } from '../possession.js'

// When specials are enabled, cycle the team's pick through Lights Out, Heat Wave, Big Air, Deep Freeze and Earthquake with wraparound and emit the new index at the selecting athlete's position.
function cycleSpecial(context, athleteId) {
  const state = context.s;
  const team = context.men[athleteId].team;
  if (!context.cfg.rules.lightsOut) {
    return;
  }
  state.pick[team] = (state.pick[team] + 1) % teamSpecials.length;
  const athlete = state.athletes[athleteId];
  context.ev?.push({
    type: "pick",
    tick: state.tick,
    key: `pick:${team}:${state.tick}`,
    a: athleteId,
    b: -1,
    x: athlete.x,
    y: athlete.y,
    z: athlete.z,
    v: state.pick[team],
    k: team
  });
}
// Clear charge and refill team turbo on activation, routing Lights Out separately and resolving Earthquake immediately with 0.58 volt left and at least 3.2 seconds of rush despite the guide’s half-tube cost.
function activateSpecial(context, athleteId) {
  const state = context.s;
  const team = context.men[athleteId].team;
  const kind = state.pick[team];
  if (context.cfg.rules.lightsOut) {
    if (kind === specialKinds.Lights) {
      startLights(context, athleteId);
      return;
    }
    state.charge[team] = 0;
    for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
      state.athletes[index].turbo = 1;
    }
    emitPlay(context, "special", team, athleteId, -1, kind);
    triggerSlowMotion(context);
    if (kind === specialKinds.Quake) {
      state.volt[team] = tuningPower.quake.keeps;
      state.rush = Math.max(state.rush, tuningPower.quake.open);
      applyEarthquake(context, athleteId);
      return;
    }
    state.volt[team] = 1;
    state.powTeam = team;
    state.powKind = kind;
    state.powT = specialDuration(context, team, kind);
  }
}
// Drain each eligible grounded opponent’s turbo and knock them down if they are less than 30 court units away and their perks allow it, otherwise trip them.
function applyEarthquake(context, athleteId) {
  const player = context.men[athleteId];
  const athlete = context.s.athletes[athleteId];
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete2 = context.s.athletes[index];
    if (!(athlete2.y > 0 || !isStanding(athlete2))) {
      if (playerDistance(athlete, athlete2) < tuningPower.quake.flat && context.men[index].fx.worstFall >= 2) {
        knockDown(context, athlete2, athleteActions.Knocked, athleteId, 1, tuningPower.quake.down, tuningThrow.quake * tuningPower.quake.throws);
      } else {
        stumble(context, athlete2, athleteId, 1, tuningPower.quake.trips);
      }
      athlete2.turbo = 0;
      athlete2.big = 1;
    }
  }
}

export { activateSpecial, cycleSpecial }
