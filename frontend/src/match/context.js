// Match context, per-athlete data and action predicates. See issues 021, 023.

import { athleteActions, athleteCount, attackSign, ballModes, courtDimensions, ratingKeys, teamOf, teamSize } from '../catalog/rules.js'
import { alleyOops, bigStepTime, dunkDecisionTime, dunkIndex, dunkRiseByTier, dunks, emoteIndex, layups, trickIndex } from '../catalog/moves.js'
import { gripHeight, measureAthlete } from './state.js'
import { getPerkEffects, tuningBody, tuningBy, tuningDuel, tuningMove, tuningPower, tuningShoot } from './attributes.js'
import { angleDelta, clamp, lengthXZ } from './math.js'
import { createContacts } from './ball/physics.js'
import { specialKinds } from '../catalog/lookups.js'

// Fall back to index zero if a signature trick, dunk or taunt lookup throws.
const lookupOrZero = (lookup, id) => {
  try {
    return lookup(id);
  } catch {
    return 0;
  }
};
const roleCelebrations = {
  BIG: ["flex", "stare", "crowd"],
  WING: ["salute", "bow", "crown"],
  GUARD: ["twostep", "brush", "phone"]
};
// Start with the athlete's taunt, cycle through teammates for a second distinct index and fill up to three distinct indices from the position defaults.
function selectCelebrations(athletes, athleteId) {
  const teamStart = teamOf(athleteId) * teamSize;
  const tauntIndices = [lookupOrZero(emoteIndex, athletes[athleteId].taunt)];
  const appendUniqueTaunt = (first, second) => {
    const value = lookupOrZero(emoteIndex, first);
    if (tauntIndices.length < second && !tauntIndices.includes(value)) {
      tauntIndices.push(value);
    }
  };
  for (let index = 1; index < teamSize; index++) {
    appendUniqueTaunt(athletes[teamStart + (athleteId - teamStart + index) % teamSize].taunt, 2);
  }
  for (const item of roleCelebrations[athletes[athleteId].pos]) {
    appendUniqueTaunt(item, 3);
  }
  return tauntIndices;
}
// Derive team offsets and attack direction from roster order and precompute body measurements, collision properties, handedness, release pace, moves and the stats eligible for perk heat.
function prepareAthlete(definition, athleteId, celebrations) {
  const dimensions = measureAthlete(definition.body);
  const effects = getPerkEffects(definition.perk);
  const team = teamOf(athleteId);
  const heatModifiers = {};
  for (const ratingKey of ratingKeys) {
    const value = ratingKey === "deep" ? effects.afterMake + effects.streak + effects.stopDeep : ratingKey === "shoot" ? effects.afterMake : 0;
    heatModifiers[ratingKey] = effects.late > 0 || value > 0 ? 1 : 0;
  }
  return {
    id: athleteId,
    team,
    own: team * teamSize,
    opp: (1 - team) * teamSize,
    dir: attackSign(team),
    def: definition,
    stats: definition.stats,
    fx: effects,
    heats: heatModifiers,
    dims: dimensions,
    radius: tuningBy(tuningBody.radius, clamp(definition.body.bulk, 0, 1)),
    mass: tuningBy(tuningBody.mass, clamp(definition.body.bulk, 0, 1)) * (definition.body.height / 1.9) * (1 + tuningBody.power * definition.stats.power / 99),
    hand: definition.hand === "L" ? 1 : -1,
    shoulder: dimensions.shoulderY + .035 * definition.body.height,
    arm: dimensions.upperArm + dimensions.foreArm + dimensions.palm,
    reach: dimensions.reach,
    shotY: gripHeight(dimensions),
    pace: clamp(definition.release || 1, .7, 1.4) * tuningShoot.tempo,
    sigTrick: lookupOrZero(trickIndex, definition.sigTrick),
    sigDunk: lookupOrZero(dunkIndex, definition.sigDunk),
    taunts: selectCelebrations(celebrations, athleteId)
  };
}
// Cache a simulation context by configuration object identity without keeping discarded configurations alive.
const contextCache = new WeakMap();
// Reuse the context for this configuration or build the six athlete records in roster order, count human slots per team and allocate reusable input and movement buffers.
function getSimulationContext(config) {
  let context = contextCache.get(config);
  if (!context) {
    context = {
      cfg: config,
      men: config.athletes.map(prepareAthlete),
      s: null,
      ev: null,
      dt: 0,
      inp: Array.from({
        length: athleteCount
      }, () => ({
        mx: 0,
        mz: 0,
        ax: 0,
        az: 0,
        buttons: 0
      })),
      soft: new Array(athleteCount).fill(0),
      down: new Array(athleteCount).fill(0),
      people: [config.slots.filter(item => item.team === 0).length, config.slots.filter(item => item.team === 1).length],
      was: Array.from({
        length: athleteCount
      }, () => ({
        x: 0,
        y: 0,
        z: 0
      })),
      lean: new Array(athleteCount).fill(0),
      hit: createContacts()
    };
    contextCache.set(config, context);
  }
  return context;
}
function bindSimulationState(state, config) {
  const context = getSimulationContext(config);
  context.s = state;
  context.ev = null;
  context.lean.fill(0);
  return context;
}
function effectiveRating(context, athleteId, stat) {
  const player = context.men[athleteId];
  return (player.stats[stat] + context.s.athletes[athleteId].heat * player.heats[stat] - 1) / 98;
}
const duelStrength = (context, athleteId) => effectiveRating(context, athleteId, "power") + context.men[athleteId].fx.duelPower / 98;
const hasPower = (state, team, special) => state.powTeam === team && state.powKind === special;
// Require all three athletes to be grounded in Ankles, Knocked, Dive, Stuffed or Stumble for the extra dunk or alley-oop point, regardless of rush time or what put them down.
function isTeamDown(context, team) {
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    if (isStanding(context.s.athletes[index]) || context.s.athletes[index].y > 0) {
      return false;
    }
  }
  return true;
}
const hasHeatWave = (context, team) => hasPower(context.s, team, specialKinds.Fire);
const hasBigAir = (context, team) => hasPower(context.s, team, specialKinds.Air);
const isFrozen = (context, team) => hasPower(context.s, 1 - team, specialKinds.Freeze);
const hasUnlimitedTurbo = (context, team) => context.s.lightsTeam === team || hasBigAir(context, team);
const jumpMultiplier = (context, team) => context.cfg.mods.jump * (hasBigAir(context, team) ? tuningPower.air.leap : isFrozen(context, team) ? tuningPower.cold.leap : 1);
const specialActive = state => state.lightsTeam >= 0 || state.powTeam >= 0;
const attackHoopX = player => player.dir * courtDimensions.hoopX;
const distanceToHoop = (player, position) => lengthXZ(attackHoopX(player) - position.x, position.z);
const playerDistance = (left, right) => lengthXZ(left.x - right.x, left.z - right.z);
const horizontalSpeed = velocity => lengthXZ(velocity.vx, velocity.vz);
function isStanding(athlete) {
  return athlete.y <= 0 && athlete.act !== athleteActions.Ankles && athlete.act !== athleteActions.Knocked && athlete.act !== athleteActions.Dive && athlete.act !== athleteActions.Stuffed && athlete.act !== athleteActions.Stumble;
}
const isFinishing = athlete => athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop || athlete.act === athleteActions.Layup;
function finishReleaseTime(athlete) {
  if (athlete.act === athleteActions.Layup) {
    return layups[athlete.actVar].release;
  }
  if (athlete.act === athleteActions.Oop) {
    return alleyOops[athlete.actVar].contact - tuningDuel.lead;
  }
  if (athlete.act !== athleteActions.Dunk) {
    return 1 / 0;
  }
  return (athlete.actVar === 0 && athlete.actT < dunkDecisionTime ? dunkRiseByTier[Math.round(athlete.big / bigStepTime)] : dunks[athlete.actVar]).contact - tuningDuel.lead;
}
const ownsBall = (context, athlete) => context.s.ball.mode === ballModes.Held && context.s.ball.owner === athlete.id;
function closestTeammate(context, teamStart, x, z, exclude = -1, qualifies) {
  let nearest = -1;
  let bestDistance = 1 / 0;
  for (let index = teamStart; index < teamStart + teamSize; index++) {
    const point = context.s.athletes[index];
    if (index === exclude || qualifies && !qualifies(point)) {
      continue;
    }
    const value = lengthXZ(point.x - x, point.z - z);
    if (value < bestDistance) {
      bestDistance = value;
      nearest = index;
    }
  }
  return nearest;
}
function emitEvent(context, type, key, actor, target, x, y, z, value, kind) {
  context.ev.push({
    type,
    tick: context.s.tick,
    key,
    a: actor,
    b: target,
    x,
    y,
    z,
    v: value,
    k: kind
  });
}
function emitAction(context, type, actor, target = -1, value = 0, kind = 0, suffix = "") {
  if (context.ev) {
    emitEvent(context, type, `${type}:${actor.id}:${actor.actSeq}${suffix}`, actor.id, target, actor.x, actor.y, actor.z, value, kind);
  }
}
function emitBallAction(context, type, actor, target = -1, value = 0, kind = 0) {
  const ball = context.s.ball;
  if (context.ev) {
    emitEvent(context, type, `${type}:${actor.id}:${actor.actSeq}`, actor.id, target, ball.x, ball.y, ball.z, value, kind);
  }
}
function emitFlight(context, type, actor, target = -1, value = 0, kind = 0, position = context.s.ball) {
  if (context.ev) {
    emitEvent(context, type, `${type}:${actor.id}:f${context.s.ball.seq}`, actor.id, target, position.x, position.y, position.z, value, kind);
  }
}
function emitContact(context, type, actor = -1, target = -1, value = 0, kind = 0) {
  const ball = context.s.ball;
  if (context.ev) {
    emitEvent(context, type, `${type}:${ball.seq}.${ball.hits}`, actor, target, ball.x, ball.y, ball.z, value, kind);
  }
}
function emitPlay(context, type, kind, actor = -1, target = -1, value = 0) {
  const position = actor >= 0 ? context.s.athletes[actor] : context.s.ball;
  if (context.ev) {
    emitEvent(context, type, `${type}:${kind}:${context.s.play}:${context.s.score[0]}-${context.s.score[1]}`, actor, target, position.x, position.y, position.z, value, kind);
  }
}
const winningAthlete = state => state.scorer >= 0 && teamOf(state.scorer) === state.winner ? state.scorer : Math.max(0, state.winner) * teamSize;
function beginAction(athlete, action, variant, duration, direction = 0) {
  athlete.act = action;
  athlete.actT = 0;
  athlete.actDur = duration;
  athlete.actVar = variant;
  athlete.actDir = direction;
  athlete.actK = 0;
  athlete.big = 0;
  athlete.actSeq = athlete.actSeq + 1 & 65535;
  athlete.stance = false;
}
function clearAction(athlete) {
  athlete.act = athleteActions.None;
  athlete.actT = 0;
  athlete.actDur = 0;
  athlete.actVar = 0;
  athlete.actDir = 0;
  athlete.actK = 0;
  athlete.big = 0;
}
const motionSample = {
  p: 0,
  v: 0
};
function cubicMotion(start, speed, end, endSpeed, duration, elapsed) {
  if (duration <= elapsed) {
    motionSample.p = end;
    motionSample.v = endSpeed;
    return;
  }
  const delta = end - start;
  const ratio = (3 * delta / duration - 2 * speed - endSpeed) / duration;
  const ratio2 = (-2 * delta / duration + speed + endSpeed) / (duration * duration);
  motionSample.p = start + (speed + (ratio + ratio2 * elapsed) * elapsed) * elapsed;
  motionSample.v = speed + (2 * ratio + 3 * ratio2 * elapsed) * elapsed;
}
function turnToward(athlete, targetYaw, turnRate, dt, easing = tuningMove.easeAct) {
  const delta = angleDelta(athlete.yaw, targetYaw);
  const limit = Math.min(turnRate, Math.abs(delta) * easing) * dt;
  athlete.yaw = wrapTurn(athlete.yaw + (delta > limit ? limit : delta < -limit ? -limit : delta));
}
const wrapTurn = angle => angle > Math.PI ? angle - Math.PI * 2 : angle <= -Math.PI ? angle + Math.PI * 2 : angle;

export { attackHoopX, beginAction, bindSimulationState, clearAction, closestTeammate, cubicMotion, distanceToHoop, duelStrength, effectiveRating, emitAction, emitBallAction, emitContact, emitFlight, emitPlay, finishReleaseTime, getSimulationContext, hasBigAir, hasHeatWave, hasUnlimitedTurbo, horizontalSpeed, isFinishing, isFrozen, isStanding, isTeamDown, jumpMultiplier, motionSample, ownsBall, playerDistance, specialActive, turnToward, winningAthlete, wrapTurn }
