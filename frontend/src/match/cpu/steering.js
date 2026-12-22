// Computer memory, difficulty and steering. See issues 036, 037.

import { clamp, hashText, lengthXZ, lerp, saturate, smoothstep } from '../math.js'
import { courtDimensions, inputButtons, minimumDifficulty, teamSize } from '../../catalog/rules.js'
import { tricks } from '../../catalog/moves.js'
import { attackHoopX, distanceToHoop, effectiveRating, hasUnlimitedTurbo, horizontalSpeed, isStanding, ownsBall } from '../context.js'
import { tuningBy, tuningMove, tuningTempo } from '../attributes.js'
import { massRatio, topRunSpeed } from '../movement.js'
import difficultyProfiles from '../../data/match/cpu/steering/difficultyProfiles.json' with {type:'json'}

// Map role-specific names onto 16 cells per athlete so a new play clears PLAN, STAY, FACE and BEAT, sets WAIT to 0.35 seconds for a stealing ball holder or zero otherwise, and draws MOOD once.
const memoryIndex = {
  WAIT: 0,
  REST: 0,
  PLAN: 1,
  X: 2,
  Z: 3,
  PLAY: 4,
  MOOD: 5,
  OWN: 6,
  DOWN: 6,
  HOLD: 7,
  GOES: 7,
  COMBO: 8,
  STAY: 8,
  HANDS: 8,
  SIDE: 9,
  FLAIR: 10,
  HELP: 10,
  SEE_X: 11,
  SEE_Z: 12,
  MARK: 13,
  READ: 14,
  JUMP: 15,
  FACE: 14,
  BEAT: 15,
  BALL_Z: 14
};
// Identify each athlete's current plan so teammates can account for cuts and screens and a receiver can carry a shot decision through the catch.
const cpuPlan = {
  NONE: 0,
  PROBE: 1,
  DRIVE: 2,
  POST: 3,
  FACE: 10,
  SPOT: 4,
  CUT: 5,
  SCREEN: 6,
  CATCH: 9,
  GUARD: 7,
  CRASH: 8
};
const trainingProfile = {
  timing: .65,
  lag: 1,
  react: .9,
  pause: 1,
  up: .93,
  hands: .03,
  odds: .12,
  bite: .9,
  doze: 1,
  wit: 0,
  eyes: .2,
  gap: 2.3,
  jump: .04,
  help: 0,
  waits: 1
};
const supportProfile = {
  timing: .08,
  lag: .2,
  react: .26,
  pause: .3,
  up: .93,
  hands: .72,
  odds: .15,
  bite: .32,
  doze: .06,
  wit: .8,
  eyes: 1,
  gap: .05,
  jump: .88,
  help: .5,
  waits: 0
};
const difficultyCache = new WeakMap();
// Clamp difficulty to the range from -0.5 to 3, interpolate every field between adjacent profiles including the half level below Rookie, and cache the result by match configuration.
function difficultyForConfig(config) {
  let profile = difficultyCache.get(config);
  if (!profile) {
    const value = clamp(config.rules.difficulty, minimumDifficulty, difficultyProfiles.length - 1);
    const rounded = Math.floor(value);
    const value2 = difficultyProfiles[rounded] ?? trainingProfile;
    const value3 = difficultyProfiles[rounded + 1] ?? value2;
    const value4 = rounded < 0 ? 1 - value / minimumDifficulty : value - rounded;
    const options2 = {
      ...value2
    };
    for (const item of Object.keys(options2)) {
      options2[item] = lerp(value2[item], value3[item], value4);
    }
    profile = options2;
    difficultyCache.set(config, profile);
  }
  return profile;
}
const skillForAthlete = (context, player) => context.people[player.team] > 0 && context.people[1 - player.team] === 0 ? supportProfile : difficultyForConfig(context.cfg);
const cpuReactionDelay = (context, team) => context.people[team] === 0 && context.people[1 - team] > 0 ? difficultyForConfig(context.cfg).waits : 0;
function buildTendencies(player) {
  const {
    handle,
    dish,
    shoot,
    deep,
    dunk,
    speed,
    lock,
    swat
  } = player.stats;
  const value = hashText(player.def.id);
  const apply = value2 => (value >>> value2 * 6 & 63) / 63 - .5;
  const apply2 = (first, second) => saturate((first - 25) / 70 + apply(second) * .4);
  return {
    flash: apply2(handle, 0),
    greed: apply2(50 + (Math.max(shoot, deep, dunk) - dish) * .7, 1),
    nerve: apply2(Math.max(lock, swat), 2),
    motor: apply2((speed + 60) / 2, 3),
    calm: saturate(.5 + apply(4)),
    likes: tricks.map(record => hashText(`${player.def.id} ${record.id}`) % 997 / 996 - .5)
  };
}
const tendencyCache = new WeakMap();
function tendencies(player) {
  let style = tendencyCache.get(player);
  if (!style) {
    style = buildTendencies(player);
    tendencyCache.set(player, style);
  }
  return style;
}
const comebackMargin = 7;
const cpuScratch = {};
// Fill a shared decision context with the athlete's memory, commands, traits and score pressure, using a fixed teammate profile when only this side has human slots.
function prepareDecision(context, athleteId, command, dt) {
  const player = context.men[athleteId];
  const {
    score
  } = context.s;
  cpuScratch.c = context;
  cpuScratch.s = context.s;
  cpuScratch.a = context.s.athletes[athleteId];
  cpuScratch.m = player;
  cpuScratch.mem = cpuScratch.a.ai;
  cpuScratch.out = command;
  cpuScratch.dt = dt;
  cpuScratch.L = skillForAthlete(context, player);
  cpuScratch.N = tendencies(player);
  cpuScratch.push = 0;
  const deficit = score[1 - player.team] - score[player.team];
  const leadWeight = context.people[player.team] > 0 ? 0 : 1.15 - .75 * cpuScratch.L.wit;
  cpuScratch.heart = clamp(deficit / comebackMargin, -1, 1) * (deficit < 0 ? leadWeight : 1);
  return cpuScratch;
}
const humanControlled = (context, athlete) => athlete.slot >= 0 && context.people[context.men[athlete.id].team] > 0 && context.s.slots[athlete.slot].live === 1;
const teamHasLights = (context, team) => context.s.lightsTeam === team;
const teamHasSpecial = (context, team) => context.s.lightsTeam === team || context.s.powTeam === team;
const canSprint = (context, athlete, requiredTurbo) => athlete.turbo > requiredTurbo || hasUnlimitedTurbo(context, context.men[athlete.id].team);
function pressButton(decision, button) {
  if ((decision.a.prev & button) === 0) {
    decision.out.buttons |= button;
  }
}
function aimCommand(decision, dx, dz) {
  const length = lengthXZ(dx, dz) || 1;
  decision.out.ax = dx / length;
  decision.out.az = dz / length;
}
function moveToward(decision, x, z, speed) {
  const dx = x - decision.a.x;
  const dz = z - decision.a.z;
  const length = lengthXZ(dx, dz) || 1;
  decision.out.mx = dx / length * speed;
  decision.out.mz = dz / length * speed;
}
const steeringTuning = {
  walk: 1.3,
  jog: 3,
  short: .6,
  long: 4.5,
  push: 5,
  settle: [3.3, 2.3],
  there: .5,
  ahead: 5.5
};
function steerTo(decision, x, z, value = .5, value2 = 1 / 0, value3 = 0, value4 = 0, value5 = .5) {
  const {
    c: context,
    a: athlete,
    m: player,
    out: command,
    N: tendencies2
  } = decision;
  const value6 = x - athlete.x;
  const value7 = z - athlete.z;
  const value8 = lengthXZ(value6, value7);
  const value9 = value > tuningTempo.run[athlete.sprinting ? 1 : 0] && value8 > value2 * (athlete.sprinting ? .45 : 1) && canSprint(context, athlete, athlete.sprinting ? .02 : .15);
  command.buttons = command.buttons & -34 | (value9 ? inputButtons.TURBO : 0);
  const value10 = horizontalSpeed(athlete);
  const matches = value3 * value3 + value4 * value4 < .2;
  if (value8 < value5 && value10 < .4 && matches) {
    command.mx = command.mz = 0;
    return value8;
  }
  const value11 = topRunSpeed(context, athlete, player, ownsBall(context, athlete));
  if (value8 < value5 * steeringTuning.there && matches && value < .9) {
    pushVelocity(decision, 0, 0, steeringTuning.push, value11);
    return value8;
  }
  const value12 = value9 ? 1 : saturate(value);
  const value13 = value9 ? Math.max(.75, value) : value12;
  const minValue = Math.min(lerp(steeringTuning.push, tuningBy(tuningMove.accel, effectiveRating(context, athlete.id, "speed")) * tuningMove.cut * tuningMove.unled, value13 * value13 * value13), context.soft[athlete.id]);
  const value14 = lerp(steeringTuning.walk, steeringTuning.jog, smoothstep(steeringTuning.short, steeringTuning.long, value8)) * (.9 + .25 * tendencies2.motor);
  const minValue2 = Math.min(lerp(value14, value11, value12 * value12), Math.sqrt(1.6 * minValue * value8), tuningBy(steeringTuning.settle, massRatio(player)) * value8 * (1 + value12));
  let result = value3 + (value8 > 0 ? value6 / value8 : 0) * minValue2;
  let result2 = value4 + (value8 > 0 ? value7 / value8 : 0) * minValue2;
  const value15 = lengthXZ(result, result2);
  if (value9 && !athlete.sprinting && result * athlete.vx + result2 * athlete.vz < value10 * value10) {
    command.buttons &= -2;
  }
  if (value15 > value11) {
    result *= value11 / value15;
    result2 *= value11 / value15;
  }
  decision.push = minValue;
  decision.top = value11;
  pushVelocity(decision, result, result2, minValue, value11);
  return value8;
}
function pushVelocity(decision, vx, vz, value, value2) {
  const {
    a: athlete,
    out: command
  } = decision;
  decision.wx = vx;
  decision.wz = vz;
  decision.c.soft[athlete.id] = value;
  const value3 = vx - athlete.vx;
  const value4 = vz - athlete.vz;
  const value5 = lengthXZ(value3, value4);
  const minValue = Math.min(1, value / steeringTuning.ahead / (value5 || 1));
  const ratio = (athlete.vx + value3 * minValue) / value2;
  const ratio2 = (athlete.vz + value4 * minValue) / value2;
  const maxValue = Math.max(1, lengthXZ(ratio, ratio2));
  command.mx = ratio / maxValue;
  command.mz = ratio2 / maxValue;
}
function coast(decision) {
  const {
    c: context,
    a: athlete,
    m: player
  } = decision;
  if (!(horizontalSpeed(athlete) < .8)) {
    pushVelocity(decision, athlete.vx * .8, athlete.vz * .8, steeringTuning.push, topRunSpeed(context, athlete, player, false));
  }
}
function applySteering(decision, y, z) {
  const {
    c: context,
    a: athlete,
    m: player,
    out: command,
    push
  } = decision;
  const value = push > 0 ? decision.wx / decision.top : command.mx;
  const value2 = push > 0 ? decision.wz / decision.top : command.mz;
  const value3 = lengthXZ(value, value2);
  if (value3 < .2) {
    return;
  }
  const ratio = value / value3;
  const ratio2 = value2 / value3;
  let result = 0;
  for (let index = y ? 0 : player.opp; index < (y ? 2 * teamSize : player.opp + teamSize); index++) {
    const athlete2 = context.s.athletes[index];
    if (index === athlete.id || !isStanding(athlete2)) {
      continue;
    }
    const value4 = athlete2.x + athlete2.vx * .15 - athlete.x;
    const value5 = athlete2.z + athlete2.vz * .15 - athlete.z;
    const value6 = value4 * ratio + value5 * ratio2;
    if (value6 < 0 || value6 > 2.6) {
      continue;
    }
    const value7 = value4 * ratio2 - value5 * ratio;
    if (Math.abs(value7) > 1.2) {
      continue;
    }
    const value8 = Math.abs(value7) < .2 && z !== 0 ? z : value7 > 0 ? -1 : 1;
    result += value8 * (1.2 - Math.abs(value7)) * (1 - value6 / 3.4);
  }
  if (result === 0) {
    return;
  }
  const value9 = clamp(result, -1, 1);
  const value10 = ratio + ratio2 * value9;
  const value11 = ratio2 - ratio * value9;
  const value12 = lengthXZ(value10, value11);
  if (push > 0) {
    pushVelocity(decision, value10 / value12 * value3 * decision.top, value11 / value12 * value3 * decision.top, push, decision.top);
    return;
  }
  command.mx = value10 / value12 * value3;
  command.mz = value11 / value12 * value3;
}
const anticipatedPosition = {
  x: 0,
  z: 0
};
function predictReceiver(context, athlete, z) {
  const memoryValue = athlete.ai[memoryIndex.PLAN];
  if (!humanControlled(context, athlete) && (memoryValue === cpuPlan.SPOT || memoryValue === cpuPlan.CUT || memoryValue === cpuPlan.PROBE || memoryValue === cpuPlan.FACE)) {
    anticipatedPosition.x = athlete.ai[memoryIndex.X];
    anticipatedPosition.z = athlete.ai[memoryIndex.Z];
    return anticipatedPosition;
  }
  const player = context.men[athlete.id];
  const value = z ? saturate(1 - 7 / distanceToHoop(player, athlete)) : 0;
  anticipatedPosition.x = athlete.x + (attackHoopX(player) - athlete.x) * value;
  anticipatedPosition.z = athlete.z * (1 - value);
  return anticipatedPosition;
}
const distanceAlongCourt = (player, x) => player.dir * (courtDimensions.hoopX - x);

export { aimCommand, applySteering, canSprint, coast, cpuPlan, cpuReactionDelay, distanceAlongCourt, humanControlled, memoryIndex, moveToward, predictReceiver, prepareDecision, pressButton, skillForAthlete, steerTo, teamHasLights, teamHasSpecial }
