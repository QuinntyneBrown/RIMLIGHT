// Phase restrictions, live commands and control reassignment. See issues 028, 030.

import { angleDelta, clamp, lengthXZ, smoothstep, yawFromDirection } from './math.js'
import { tuningBy, tuningEnd, tuningFlow, tuningGuide, tuningLob, tuningMove, tuningPass } from './attributes.js'
import { athleteActions, athleteCount, ballModes, courtDimensions, inputButtons, matchPhases, teamOf, teamSize } from '../catalog/rules.js'
import { decelerateUncontrolled, hangingScorer, topRunSpeed } from './movement.js'
import { chooseInbounder, inactivePracticeTeam, setInboundTarget } from './possession.js'
import { attackHoopX, distanceToHoop, horizontalSpeed, isStanding, playerDistance, winningAthlete } from './context.js'
import { beginTaunt, canTransition } from './actions/controls.js'
import { alleyOops, emotes } from '../catalog/moves.js'
import { cpuReactionDelay } from './cpu/steering.js'
import { beginPass } from './actions/pass.js'
import { beginAlleyOop } from './actions/finish.js'

function steerCommand(context, athlete, x, z, speed, value) {
  const value2 = x - athlete.x;
  const value3 = z - athlete.z;
  const value4 = lengthXZ(value2, value3);
  const value5 = value4 < tuningGuide.there ? 0 : clamp(value4 * tuningGuide.ease, tuningGuide.least, 1) * speed;
  context.mx = value4 > 0 ? value2 / value4 * value5 : 0;
  context.mz = value4 > 0 ? value3 / value4 * value5 : 0;
  context.buttons = context.buttons & -34 | (value4 > value ? inputButtons.TURBO : 0);
  return value4;
}
function guideAthlete(context, athlete, x, z, speed, value, scale = 1) {
  context.soft[athlete.id] = decelerateUncontrolled(context, athlete, context.men[athlete.id]) * scale;
  return steerCommand(context.inp[athlete.id], athlete, x, z, speed, value);
}
const suppressMotion = command => {
  command.mx = command.mz = 0;
  command.buttons &= -34;
};
function guidePhase(context) {
  const state = context.s;
  switch (state.phase) {
    case matchPhases.Intro:
    case matchPhases.TipOff:
      for (let index = 0; index < athleteCount; index++) {
        suppressMotion(context.inp[index]);
      }
      return;
    case matchPhases.GameOver:
      celebrateWin(context);
      return;
    case matchPhases.Scored:
      if (state.ball.to >= 0) {
        retrieveDeadBall(context);
      }
      break;
    case matchPhases.Inbound:
      guideInbound(context);
      break;
  }
  if (context.cfg.rules.practice) {
    for (let index2 = 0; index2 < athleteCount; index2++) {
      if (inactivePracticeTeam(context, teamOf(index2))) {
        shadowInPractice(context, index2);
      }
    }
  }
  if (state.ball.mode === ballModes.Pass && state.ball.to >= 0) {
    if (state.ball.hoop !== 0) {
      guideLobReceiver(context, state.athletes[state.ball.to]);
    } else {
      guideReceiver(context, state.athletes[state.ball.to]);
    }
  }
}
function celebrateWin(context) {
  const state = context.s;
  for (let index = 0; index < athleteCount; index++) {
    suppressMotion(context.inp[index]);
    context.soft[index] = decelerateUncontrolled(context, state.athletes[index], context.men[index]);
  }
  if (state.phaseT < tuningEnd.from || state.winner < 0) {
    return;
  }
  const value = winningAthlete(state);
  const point = state.athletes[value];
  const value2 = point.x < 0 ? -1 : 1;
  for (let index2 = 0; index2 < athleteCount; index2++) {
    const athlete = state.athletes[index2];
    const command = context.inp[index2];
    const value3 = index2 % teamSize;
    const matches = teamOf(index2) === state.winner;
    if (!(!availableForInbound(athlete) || athlete.act === athleteActions.Emote)) {
      if (matches && state.phaseT > tuningEnd.show + (index2 === value ? 0 : tuningEnd.later * (1 + value3)) && athlete.act === athleteActions.None && canTransition(context, athlete) && Math.abs(angleDelta(athlete.yaw, 0)) < tuningEnd.turned) {
        if (state.phaseT > tuningEnd.quiet) {
          continue;
        }
        beginTaunt(context, athlete, context.men[index2], Math.max(0, context.men[index2].taunts.findIndex(item => !tuningEnd.hide.includes(emotes[item].id))));
      } else if (index2 === value) {
        if (lengthXZ(value2 * courtDimensions.hoopX - athlete.x, athlete.z) < tuningEnd.clear) {
          steerCommand(command, athlete, value2 * (courtDimensions.hoopX - tuningEnd.clear - .3), Math.max(athlete.z, .8), tuningEnd.step, 1 / 0);
        }
      } else if (matches) {
        const value4 = state.winner * teamSize;
        const record = state.athletes[value4 * 2 + teamSize - value - value3];
        const value5 = athlete.x > record.x || athlete.x === record.x && athlete.id > record.id ? 1 : -1;
        steerCommand(command, athlete, clamp(point.x + value5 * tuningEnd.beside, -courtDimensions.boundX + .6, courtDimensions.boundX - .6), point.z - tuningEnd.behind, tuningEnd.run, 5);
      } else {
        const value6 = athlete.x < point.x ? -1 : 1;
        const value7 = Math.abs(athlete.x - point.x) > 2.4 || athlete.z < point.z - 1.5;
        steerCommand(command, athlete, clamp(point.x + value6 * (3.4 + value3 * 1.2), -courtDimensions.boundX + .6, courtDimensions.boundX - .6), value7 ? -3.2 - value3 * .7 : athlete.z, value7 ? tuningEnd.trudge : tuningEnd.run, 1 / 0);
      }
    }
  }
}
const availableForInbound = athlete => isStanding(athlete) && athlete.act !== athleteActions.Dunk && athlete.act !== athleteActions.Oop && athlete.act !== athleteActions.Layup;
function retrieveDeadBall(context) {
  const state = context.s;
  const ball = state.ball;
  if (hangingScorer(state) >= 0) {
    return;
  }
  if (!availableForInbound(state.athletes[ball.to])) {
    ball.to = chooseInbounder(context, teamOf(ball.to));
  }
  const point = state.athletes[ball.to];
  const value = ball.x + ball.vx * tuningGuide.fetchLead;
  const value2 = ball.z + ball.vz * tuningGuide.fetchLead;
  const minValue = Math.min(1, tuningGuide.fetchShort / (lengthXZ(point.x - value, point.z - value2) || 1));
  guideAthlete(context, point, value + (point.x - value) * minValue, value2 + (point.z - value2) * minValue, 1, tuningGuide.fetchSprint, tuningGuide.hurry);
}
function bestOutlet(context, inbounder) {
  const state = context.s;
  const teamStart = teamOf(inbounder) * teamSize;
  let best = -1;
  let highest = -1 / 0;
  for (let index = teamStart; index < teamStart + teamSize; index++) {
    if (index === inbounder) {
      continue;
    }
    const athlete = state.athletes[index];
    const value = (athlete.slot >= 0 && state.slots[athlete.slot].live === 1 ? 200 : 0) + (athlete.call !== 0 ? 400 : 0) + context.men[index].stats.handle - (isStanding(athlete) ? 0 : 1e3);
    if (value > highest) {
      highest = value;
      best = index;
    }
  }
  return best;
}
const inboundTarget = {
  x: 0,
  z: 0
};
function guideInbound(context) {
  const state = context.s;
  const ball = state.ball;
  if (ball.mode === ballModes.Dead) {
    retrieveDeadBall(context);
    return;
  }
  if (ball.mode !== ballModes.Held || ball.feed >= 0) {
    return;
  }
  const athlete = state.athletes[ball.owner];
  if (athlete.act === athleteActions.Pass) {
    return;
  }
  ball.to = bestOutlet(context, athlete.id);
  setInboundTarget(context, athlete, inboundTarget);
  const value = guideAthlete(context, athlete, inboundTarget.x, inboundTarget.z, 1, tuningGuide.spotSprint, tuningGuide.hurry);
  const point = state.athletes[ball.to];
  const value2 = athlete.slot >= 0 && state.slots[athlete.slot].live === 1;
  const value3 = value2 ? tuningFlow.ownInbound : tuningBy(tuningFlow.outlet, cpuReactionDelay(context, teamOf(athlete.id)));
  const value4 = (value < tuningGuide.spotNear || Math.abs(athlete.x) > courtDimensions.halfLength + tuningGuide.spotLine) && horizontalSpeed(athlete) < tuningGuide.spotSpeed;
  if (!value4 && Math.abs(inboundTarget.x) < courtDimensions.hoopX && state.phaseT < tuningGuide.late) {
    ball.t = 0;
  }
  if ((point.call !== 0 || ball.t >= value3 || !value2 && value4 && ball.t >= tuningFlow.outlet[0] && Math.abs(angleDelta(athlete.yaw, yawFromDirection(point.x - athlete.x, point.z - athlete.z))) < tuningGuide.spotSees) && (isStanding(point) || ball.t >= tuningGuide.getsUp) && canTransition(context, athlete)) {
    beginPass(context, athlete, context.men[athlete.id], ball.to, false);
  }
}
function guideReceiver(context, receiver) {
  const ball = context.s.ball;
  const value = ball.dur - ball.t;
  if (value <= 0 || !isStanding(receiver)) {
    return;
  }
  const command = context.inp[receiver.id];
  const value2 = ball.x + ball.vx * value - receiver.x;
  const value3 = ball.z + ball.vz * value - receiver.z;
  const value4 = lengthXZ(value2, value3);
  const value5 = smoothstep(tuningGuide.meet[0], tuningGuide.meet[1], value4);
  if (value5 <= 0) {
    return;
  }
  const value6 = 1 - value5 * (1 - tuningPass.receiver);
  const value7 = value5 * Math.min(1, value4 / (Math.max(tuningGuide.meetLast, value) * tuningGuide.meetSpeed));
  let result = command.mx * value6 + value2 / value4 * value7;
  let result2 = command.mz * value6 + value3 / value4 * value7;
  const value8 = lengthXZ(result, result2);
  if (value8 > 1) {
    result /= value8;
    result2 /= value8;
  }
  command.mx = result;
  command.mz = result2;
  command.buttons &= -33;
}
function guideLobReceiver(context, receiver) {
  if (receiver.act === athleteActions.Oop || !canTransition(context, receiver)) {
    return;
  }
  const ball = context.s.ball;
  const player = context.men[receiver.id];
  const command = context.inp[receiver.id];
  const distance = distanceToHoop(player, receiver);
  const remaining = ball.dur - ball.t - alleyOops[0].catchAt;
  if (remaining <= 0) {
    if (distance < tuningLob.takeoff[1] + tuningGuide.lobFar && remaining > -tuningGuide.lobLate) {
      beginAlleyOop(context, receiver, player);
    }
    return;
  }
  const ratio = topRunSpeed(context, receiver, player, false) / (receiver.sprinting ? tuningMove.turbo : 1);
  const value = clamp(distance - ratio * remaining, tuningLob.takeoff[0], tuningLob.takeoff[1]);
  const ratio2 = Math.max(0, distance - value) / Math.max(.08, remaining);
  const value2 = clamp(ratio2 / ratio, 0, 1);
  command.mx = (attackHoopX(player) - receiver.x) / distance * value2;
  command.mz = -receiver.z / distance * value2;
  command.buttons = command.buttons & -34 | (ratio2 > ratio * 1.02 ? inputButtons.TURBO : 0);
}
function shadowInPractice(context, athleteId) {
  const state = context.s;
  const athlete = state.athletes[athleteId];
  const opponent = state.athletes[(athleteId + teamSize) % athleteCount];
  const player = context.men[opponent.id];
  const value = distanceToHoop(player, opponent) || 1;
  const minValue = Math.min(tuningGuide.shadow, value * tuningGuide.shadowShare);
  const input = context.inp[athleteId];
  input.buttons = 0;
  guideAthlete(context, athlete, opponent.x + (attackHoopX(player) - opponent.x) / value * minValue, opponent.z - opponent.z / value * minValue, tuningGuide.shadowPace, 1 / 0);
  if (playerDistance(athlete, opponent) < tuningGuide.shadowHalt) {
    suppressMotion(input);
  }
}

export { bestOutlet, guidePhase }
