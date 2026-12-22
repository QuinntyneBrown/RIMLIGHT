// Simulation entry, tick ordering and input assignment. See issues 038, 030.

import { getSimulationContext } from './context.js'
import { athleteCount, inputButtons, matchPhases, tickSeconds } from '../catalog/rules.js'
import { lerp, saturate } from './math.js'
import { tuningSlow } from './attributes.js'
import { drainGuardedTurbo, stepAthlete, updateCooldowns } from './athletes.js'
import { updatePerkTimer } from './energy.js'
import { bufferButtons } from './actions/controls.js'
import { guidePhase } from './phases.js'
import { computeLeans, constrainToCourt, resolveAthleteCollisions } from './movement.js'
import { tryBump } from './actions/defense.js'
import { stepBall } from './ball/advance.js'
import { advancePhase } from './possession.js'
import { followPossession, switchOnPress } from './controls.js'
import { snapState } from './state.js'
import { clampCommand } from './commands.js'
import { decideCpuCommand } from './cpu/handler.js'

// Run one simulation tick in place and append to the caller’s events without returning the count of nonfinite values repaired during normalization.
function advanceTick(state, config, commands, events) {
  stepSimulation(state, config, commands, events);
}
// Count down slow motion at 60 Hz, scale game and phase time, prepare inputs, step athletes in reverse order on odd ticks and forward on even ticks, then resolve collisions and court bounds before the ball, phase, control changes and state normalization.
function stepSimulation(current, config, commands, events) {
  const state = current;
  const context = getSimulationContext(config);
  context.s = state;
  context.lean.fill(0);
  state.tick++;
  state.slowT = Math.max(0, state.slowT - tickSeconds);
  state.slow = Math.max(lerp(1, tuningSlow.scale, saturate(state.slowT / tuningSlow.release)), state.slow - tickSeconds * tuningSlow.brake);
  context.dt = tickSeconds * state.slow;
  state.time += context.dt;
  state.phaseT += context.dt;
  context.ev = null;
  assignControls(context, commands, events);
  context.ev = events;
  for (let index = 0; index < athleteCount; index++) {
    const point = state.athletes[index];
    context.was[index].x = point.x;
    context.was[index].y = point.y;
    context.was[index].z = point.z;
    updateCooldowns(context, point);
    updatePerkTimer(context, index);
    bufferButtons(context, point);
  }
  guidePhase(context);
  computeLeans(context);
  const reverseOrder = state.tick & 1;
  for (let index2 = 0; index2 < athleteCount; index2++) {
    stepAthlete(context, state.athletes[reverseOrder ? athleteCount - 1 - index2 : index2]);
  }
  drainGuardedTurbo(context);
  resolveAthleteCollisions(context, tryBump);
  for (let index3 = 0; index3 < athleteCount; index3++) {
    constrainToCourt(state.athletes[index3], context.men[index3]);
  }
  stepBall(context);
  advancePhase(context);
  followPossession(context);
  return snapState(state);
}
// Track previous buttons, mark live slots ready on an intro Shoot press and switch defenders before routing their inputs, then generate sanitized computer commands in ID order for uncovered athletes.
function assignControls(context, commands, events) {
  const state = context.s;
  context.soft.fill(0);
  let humanMask = 0;
  for (let index = 0; index < state.slots.length; index++) {
    const command = state.slots[index];
    const buttons = command.buttons;
    clampCommand(commands[index] ?? command, command);
    command.prev = buttons;
    if (command.live === 0) {
      continue;
    }
    if (state.phase === matchPhases.Intro && (command.buttons & ~buttons & inputButtons.SHOOT) !== 0) {
      command.ready = 1;
    }
    context.ev = events;
    switchOnPress(context, index);
    context.ev = null;
    const command2 = context.inp[command.athlete];
    command2.mx = command.mx;
    command2.mz = command.mz;
    command2.ax = command.ax;
    command2.az = command.az;
    command2.buttons = command.buttons;
    humanMask |= 1 << command.athlete;
  }
  for (let index2 = 0; index2 < athleteCount; index2++) {
    if (humanMask & 1 << index2) {
      continue;
    }
    const command3 = context.inp[index2];
    command3.mx = command3.mz = command3.ax = command3.az = command3.buttons = 0;
    decideCpuCommand(state, context.cfg, index2, command3);
    clampCommand(command3, command3);
  }
}

export { advanceTick }
