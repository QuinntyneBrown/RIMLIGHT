// Phase restrictions, live commands and control reassignment. See issues 028, 030.

import { lengthXZ } from './math.js'
import { tuningInput, tuningSwitch } from './attributes.js'
import { chooseReceiver, teammateIndex } from './actions/pass.js'
import { attackHoopX, isStanding } from './context.js'
import { ballModes, inputButtons, matchPhases, teamOf, teamSize } from '../catalog/rules.js'
import { teamControlsBall } from './actions/controls.js'
import { isDeadBallPhase, nextPossession } from './possession.js'
import { bestOutlet } from './phases.js'

// Reassign the slot to a free athlete, copy the slot's buttons into press history, move the call and any buffered action with its time and direction, then emit the switch if recording events.
function switchControl(context, slot, target, reason) {
  const state = context.s;
  const previous = state.athletes[state.slots[slot].athlete];
  const next = state.athletes[target];
  if (!(next.slot >= 0)) {
    previous.slot = -1;
    next.slot = slot;
    state.slots[slot].athlete = target;
    next.prev = state.slots[slot].buttons;
    next.buf = 0;
    next.bufT = 0;
    next.call = previous.call;
    previous.call = 0;
    if (previous.buf !== 0) {
      next.buf = previous.buf;
      next.bufT = previous.bufT;
      next.bufX = previous.bufX;
      next.bufZ = previous.bufZ;
      previous.buf = 0;
      previous.bufT = 0;
    }
    if (context.ev) {
      context.ev.push({
        type: "switch",
        tick: state.tick,
        key: `switch:${slot}:${target}:${reason}`,
        a: target,
        b: previous.id,
        x: next.x,
        y: next.y,
        z: next.z,
        v: 0,
        k: slot
      });
    }
  }
}
// Select by aim at or above the dead zone, or rank teammates by distance to a point toward the defended hoop with penalties for trailing the ball, being airborne or being down.
function chooseSwitch(context, athleteId, command) {
  const state = context.s;
  const ball = state.ball;
  if (lengthXZ(command.ax, command.az) >= tuningInput.dead) {
    return chooseReceiver(context, state.athletes[athleteId], command.ax, command.az);
  }
  const teamStartId = context.men[athleteId].own;
  const toHoopX = -attackHoopX(context.men[athleteId]) - ball.x;
  const toHoopZ = -ball.z;
  const ballToHoopDistance = lengthXZ(toHoopX, toHoopZ) || 1;
  const offsetFraction = Math.min(tuningSwitch.front, ballToHoopDistance * .5) / ballToHoopDistance;
  const targetX = ball.x + toHoopX * offsetFraction;
  const targetZ = ball.z + toHoopZ * offsetFraction;
  let bestAthleteId = -1;
  let lowestCost = 1 / 0;
  for (let index = teamStartId; index < teamStartId + teamSize; index++) {
    if (index === athleteId) {
      continue;
    }
    const point = state.athletes[index];
    const maxValue = Math.max(0, lengthXZ(ball.x + toHoopX - point.x, point.z) - ballToHoopDistance);
    const value = lengthXZ(targetX - point.x, targetZ - point.z) + maxValue * tuningSwitch.behind + (isStanding(point) ? 0 : tuningSwitch.down);
    if (value < lowestCost) {
      lowestCost = value;
      bestAthleteId = index;
    }
  }
  return bestAthleteId;
}
// Scan the team's athlete IDs in ascending order and return the first without a slot, or -1 if every athlete is assigned.
function unassignedTeammate(context, team) {
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    if (context.s.athletes[index].slot < 0) {
      return index;
    }
  }
  return -1;
}
// On a defensive Pass or teammate press, block lone locked slots and occupied targets, then clear the old buffer and mark the switch buttons as already pressed on the new athlete.
function switchOnPress(context, slot) {
  const state = context.s;
  const control = state.slots[slot];
  const {
    team,
    lock: locked
  } = context.cfg.slots[slot];
  const multiple = context.people[team] > 1;
  const pressed = control.buttons & ~control.prev & (inputButtons.PASS | inputButtons.MATE1 | inputButtons.MATE2);
  if (pressed === 0 || locked && !multiple || (state.phase === matchPhases.Live ? teamControlsBall(context, team) : !isDeadBallPhase(state.phase) || nextPossession(context) === team)) {
    return;
  }
  const current = control.athlete;
  const target = pressed & inputButtons.PASS ? multiple ? unassignedTeammate(context, team) : chooseSwitch(context, current, control) : teammateIndex(context.men[current], current, pressed & inputButtons.MATE1 ? 0 : 1);
  if (!(target < 0 || target === current || teamOf(target) !== team || state.athletes[target].slot >= 0)) {
    state.athletes[current].buf = 0;
    state.athletes[current].bufT = 0;
    switchControl(context, slot, target, `t${state.tick}`);
    state.athletes[target].prev = control.prev | pressed;
  }
}
// After phase processing, let a lone unlocked slot follow its team's live ball handler or intended receiver and move off the inbounder during scored or inbound setup.
function followPossession(context) {
  const state = context.s;
  const ball = state.ball;
  if (!(state.phase === matchPhases.Intro || state.phase === matchPhases.TipOff || state.phase === matchPhases.GameOver)) {
    for (let index = 0; index < state.slots.length; index++) {
      const slot = context.cfg.slots[index];
      if (slot.lock || context.people[slot.team] > 1) {
        continue;
      }
      const athlete = state.slots[index].athlete;
      let athlete2 = athlete;
      if (state.phase !== matchPhases.Live && ball.mode !== ballModes.Pass) {
        const value = ball.mode === ballModes.Held ? ball.owner : ball.to;
        if (value === athlete) {
          athlete2 = bestOutlet(context, value);
        }
      } else {
        if (teamControlsBall(context, slot.team)) {
          athlete2 = ball.mode === ballModes.Held ? ball.owner : ball.to >= 0 ? ball.to : athlete;
        }
      }
      if (athlete2 !== athlete && athlete2 >= 0) {
        switchControl(context, index, athlete2, `b${ball.seq}`);
      }
    }
  }
}

export { followPossession, switchOnPress }
