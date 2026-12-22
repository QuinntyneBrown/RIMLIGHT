// Special activation, press buffering and dispatch by role. See issues 026, 030, 033, 035.

import { athleteActions, ballModes, inputButtons, matchPhases, teamOf } from '../../catalog/rules.js'
import { beginLob, beginPass, chooseReceiver, commandAim, teammateIndex, turboPressed } from './pass.js'
import { tuningAir, tuningBy, tuningFlow, tuningInput, tuningRunIn, tuningShoot, tuningShoveT, tuningStrip, tuningTurbo } from '../attributes.js'
import { lengthXZ } from '../math.js'
import { blocks, dunks, emotes, jumpShots, layups, passes, pickupWindow, pumpFake, shoveWindow, stealWindow, tricks } from '../../catalog/moves.js'
import { beginAction, clearAction, distanceToHoop, emitAction, emitPlay, hasUnlimitedTurbo, ownsBall, playerDistance, specialActive } from '../context.js'
import { hangsOnRim } from '../movement.js'
import { beginTrick, chainBufferedTrick, directionToHoop } from './tricks.js'
import { approachSpeed, beginJumper, beginPump, selectJumper } from './shoot.js'
import { cpuReactionDelay } from '../cpu/steering.js'
import { canWinWithBasket, inactivePracticeTeam, isDeadBallPhase, nextPossession } from '../possession.js'
import { beginBlock, beginDive, beginShove, beginSteal, canDive } from './defense.js'
import { beginDunk, beginLayup, canApproachDunk, canLayup, chooseDunkTier } from './finish.js'
import { activateSpecial, cycleSpecial } from './specials.js'

const bufferedButtons = [inputButtons.SHOOT, inputButtons.LOB, inputButtons.PASS, inputButtons.MATE1, inputButtons.MATE2, inputButtons.TRICK, inputButtons.FAKE, inputButtons.EMOTE];
// Record all rising edges, buffer only the first in priority order with aim or fallback movement, and refresh a held action's direction at or above the dead zone without restarting its timer.
function bufferButtons(context, athlete) {
  const command = context.inp[athlete.id];
  const pressed = command.buttons & ~athlete.prev;
  const aim = commandAim(command);
  athlete.prev = command.buttons;
  context.down[athlete.id] = pressed;
  for (let index = 0; index < bufferedButtons.length; index++) {
    if ((pressed & bufferedButtons[index]) !== 0) {
      athlete.buf = bufferedButtons[index];
      athlete.bufT = context.soft[athlete.id] > 0 ? tuningInput.unled : tuningInput.buffer;
      athlete.bufX = aim.x;
      athlete.bufZ = aim.z;
      return;
    }
  }
  if ((command.buttons & athlete.buf) !== 0 && lengthXZ(aim.x, aim.z) >= tuningInput.dead) {
    athlete.bufX = aim.x;
    athlete.bufZ = aim.z;
  }
}
// Require ground contact, allow immediate input while idle, catching, landing or emoting, and check the trick chain time or recovery window for other actions.
function canTransition(context, athlete) {
  if (athlete.y > 0) {
    return false;
  }
  switch (athlete.act) {
    case athleteActions.None:
    case athleteActions.Catch:
    case athleteActions.Land:
    case athleteActions.Emote:
      return true;
    case athleteActions.Trick:
      return athlete.actT >= tricks[athlete.actVar].chainAt;
    default:
      return canLeaveAction(context, athlete);
  }
}
// Check when a grounded athlete can leave the current action using elapsed seconds, action progress and ball ownership.
function canLeaveAction(context, athlete) {
  const elapsed = athlete.actT;
  if (athlete.y > 0) {
    return false;
  }
  switch (athlete.act) {
    case athleteActions.Pump:
      return elapsed >= pumpFake.chainAt / tuningShoot.tempo;
    case athleteActions.Pickup:
      return elapsed >= pickupWindow.grabAt + tuningInput.standUp && (ownsBall(context, athlete) || context.s.ball.mode !== ballModes.Loose);
    case athleteActions.Pass:
      return !ownsBall(context, athlete) && elapsed >= passes[athlete.actVar].release + tuningInput.follow;
    case athleteActions.Shot:
      return !ownsBall(context, athlete) && elapsed >= (jumpShots[athlete.actVar].dur - tuningAir.settle) / context.men[athlete.id].pace;
    case athleteActions.Layup:
    case athleteActions.Dunk:
    case athleteActions.Oop:
      return !ownsBall(context, athlete) && athlete.actK !== 0 && !hangsOnRim(athlete);
    case athleteActions.Block:
      return elapsed >= blocks[athlete.actVar].land;
    case athleteActions.Steal:
      return athlete.actK !== 0 && elapsed >= stealWindow.active[1];
    case athleteActions.Shove:
      return athlete.actK !== 0 && elapsed >= shoveWindow.active[1];
    case athleteActions.Fumble:
    case athleteActions.Stumble:
    case athleteActions.Ankles:
    case athleteActions.Knocked:
    case athleteActions.Stuffed:
    case athleteActions.Dive:
      return elapsed >= athlete.actDur - tuningInput.gotUp;
    default:
      return false;
  }
}
// Allow a grounded ball handler to interrupt a pump fake or a pre-liftoff shot, layup or dunk with a queued pass, lob or explicit teammate selection.
function canInterruptForPass(context, athlete) {
  if (athlete.y > 0 || !ownsBall(context, athlete) || (athlete.buf & (inputButtons.PASS | inputButtons.LOB | inputButtons.MATE1 | inputButtons.MATE2)) === 0) {
    return false;
  }
  switch (athlete.act) {
    case athleteActions.Pump:
      return true;
    case athleteActions.Shot:
      return athlete.actT < jumpShots[athlete.actVar].liftoff / context.men[athlete.id].pace;
    case athleteActions.Layup:
      return athlete.actT < layups[athlete.actVar].liftoff;
    case athleteActions.Dunk:
      return athlete.actT < dunks[athlete.actVar].liftoff;
    default:
      return false;
  }
}
// Attribute a held ball to the holder's team and a pass in flight to the passer's team, returning false for all other modes or an unknown passer.
function teamControlsBall(context, team) {
  const ball = context.s.ball;
  if (ball.mode === ballModes.Held) {
    return teamOf(ball.owner) === team;
  }
  return ball.mode === ballModes.Pass && ball.from >= 0 && teamOf(ball.from) === team;
}
// Handle calls before checking action windows, clear consumed presses and decay pending ones at 10% speed while held unless expiry pauses for a receiver, an inbound situation or an airborne player without the ball.
function consumeBuffer(context, athlete, player) {
  if (athlete.buf === 0) {
    reviseEarlyAction(context, athlete, player);
    return;
  }
  if (canCallForPass(context, athlete, player)) {
    callForBall(context, athlete);
    athlete.buf = 0;
    athlete.bufT = 0;
    return;
  }
  if (athlete.buf === inputButtons.SHOOT && canTransition(context, athlete) && holdForFinish(context, athlete, player)) {
    return;
  }
  if ((canTransition(context, athlete) || canInterruptForPass(context, athlete)) && dispatchAction(context, athlete, player)) {
    athlete.buf = 0;
    athlete.bufT = athlete.bufT >= heldThreshold ? heldThreshold : 0;
    return;
  }
  const state = context.s;
  if (!(state.ball.mode === ballModes.Pass && state.ball.to === athlete.id || state.phase === matchPhases.Inbound && (ownsBall(context, athlete) || state.ball.mode === ballModes.Pass && state.poss !== player.team) || athlete.y > 0 && context.soft[athlete.id] <= 0 && !ownsBall(context, athlete))) {
    athlete.bufT = Math.max(0, Math.min(athlete.bufT, tuningInput.buffer) - ((context.inp[athlete.id].buttons & athlete.buf) !== 0 ? context.dt * tuningInput.held : context.dt));
    if (athlete.bufT <= 0) {
      athlete.buf = 0;
    }
  }
}
function reviseEarlyAction(context, athlete, player) {
  const elapsed = athlete.actT;
  if (elapsed >= tuningInput.late || !ownsBall(context, athlete)) {
    return;
  }
  const button = athlete.act === athleteActions.Trick ? inputButtons.TRICK : athlete.act === athleteActions.Pass ? inputButtons.PASS : athlete.act === athleteActions.Shot || athlete.act === athleteActions.Layup ? inputButtons.SHOOT : 0;
  const command = context.inp[athlete.id];
  if ((command.buttons & button) === 0) {
    return;
  }
  const aim = commandAim(command);
  const value = lengthXZ(aim.x, aim.z);
  const value2 = lengthXZ(athlete.bufX, athlete.bufZ);
  const value3 = value >= tuningInput.dead && (value2 < tuningInput.dead || aim.x * athlete.bufX + aim.z * athlete.bufZ < tuningInput.same * value * value2);
  const matches = (context.down[athlete.id] & inputButtons.TURBO) !== 0;
  if (!(!value3 && !matches)) {
    if (value3) {
      athlete.bufX = aim.x;
      athlete.bufZ = aim.z;
    }
    if (athlete.act === athleteActions.Trick) {
      chainBufferedTrick(context, athlete, player);
      return;
    }
    if (athlete.act === athleteActions.Pass) {
      const value4 = chooseReceiver(context, athlete, athlete.bufX, athlete.bufZ);
      if (value4 < 0 || value4 === context.s.ball.to && !matches) {
        return;
      }
      beginPass(context, athlete, player, value4, turboPressed(context, athlete));
    } else {
      if (athlete.act === athleteActions.Shot && matches && holdForFinish(context, athlete, player)) {
        clearAction(athlete);
        athlete.buf = inputButtons.SHOOT;
        athlete.bufT = (athlete.bufT >= heldThreshold ? heldThreshold : 0) + tuningInput.buffer;
        return;
      }
      const value5 = chooseShot(context, athlete, player);
      if (value5 === athlete.act && (value5 === athleteActions.Layup || selectJumper(context, athlete, player) === athlete.actVar)) {
        return;
      }
      const ev = context.ev;
      context.ev = null;
      commitShot(context, athlete, player, value5);
      context.ev = ev;
    }
    athlete.actT = elapsed;
  }
}
// Dispatch by phase and possession, returning true for handled or discarded actions and false to defer attempts such as a receiver's shot while the pass is in flight.
function dispatchAction(context, athlete, player) {
  const state = context.s;
  const ball = state.ball;
  if (athlete.buf === inputButtons.EMOTE) {
    if (state.phase === matchPhases.TipOff || ownsBall(context, athlete) || athlete.act === athleteActions.Emote && (context.soft[athlete.id] > 0 || athlete.actT < tuningInput.encore)) {
      return true;
    }
    const value = state.phase === matchPhases.Scored && state.scorer === athlete.id;
    beginTaunt(context, athlete, player, !value || ball.dur > tuningBy(tuningFlow.scored, cpuReactionDelay(context, nextPossession(context))) + .01 ? 0 : state.lastPoints > 1 ? 1 : 2);
    return true;
  }
  if (inactivePracticeTeam(context, player.team)) {
    return true;
  }
  if (ownsBall(context, athlete)) {
    if (state.phase === matchPhases.Live) {
      return dispatchOffense(context, athlete, player);
    }
    if (state.phase === matchPhases.Inbound) {
      return dispatchInbound(context, athlete, player);
    }
    return true;
  }
  if (state.phase === matchPhases.TipOff) {
    if (athlete.buf === inputButtons.SHOOT && playerDistance(athlete, ball) < tuningFlow.tipJump) {
      beginBlock(context, athlete);
    }
    return true;
  }
  if (state.phase !== matchPhases.Live && !isDeadBallPhase(state.phase)) {
    return true;
  }
  if (ball.mode === ballModes.Pass && ball.to === athlete.id || teamControlsBall(context, player.team)) {
    return false;
  }
  if (state.phase === matchPhases.Live) {
    return dispatchDefense(context, athlete, player);
  }
  return nextPossession(context) === player.team || athlete.buf !== inputButtons.TRICK && athlete.buf !== inputButtons.LOB && dispatchDefense(context, athlete, player);
}
function beginTaunt(context, athlete, player, choice) {
  const length = player.taunts.length;
  athlete.shown = choice === athlete.shown ? (choice + 1) % length : choice;
  const taunt = player.taunts[athlete.shown];
  beginAction(athlete, athleteActions.Emote, taunt, emotes[taunt].dur);
  emitAction(context, "emote", athlete, -1, 0, taunt);
}
const justWonBall = (context, athlete, limit) => context.soft[athlete.id] <= 0 && athlete.sinceCatch < limit && context.s.rush > tuningFlow.rush - limit - .05;
// Check restrictions after a possession change, dispatch shots, tricks, fakes and lobs separately and use the current Turbo button for directional and explicit teammate passes.
function dispatchOffense(context, athlete, player) {
  if (athlete.buf !== inputButtons.TRICK && athlete.buf !== inputButtons.FAKE && justWonBall(context, athlete, tuningInput.won)) {
    return athlete.buf !== inputButtons.SHOOT || (context.inp[athlete.id].buttons & inputButtons.SHOOT) === 0 || distanceToHoop(player, athlete) > tuningInput.far;
  }
  switch (athlete.buf) {
    case inputButtons.SHOOT:
      {
        const value = chooseShot(context, athlete, player);
        if (value !== athleteActions.Shot || distanceToHoop(player, athlete) < tuningInput.far || !justWonBall(context, athlete, tuningInput.wonFar)) {
          commitShot(context, athlete, player, value);
        }
        break;
      }
    case inputButtons.TRICK:
      beginTrick(context, athlete, player, athlete.bufX, athlete.bufZ);
      break;
    case inputButtons.FAKE:
      beginPump(context, athlete);
      break;
    case inputButtons.LOB:
      beginLob(context, athlete, player, athlete.bufX, athlete.bufZ);
      break;
    default:
      passToChoice(context, athlete, player, turboPressed(context, athlete));
  }
  return true;
}
// Start a pass to the teammate chosen by buffered direction for Pass or inbound Lob, or by ID order excluding the passer for MATE1 and MATE2.
function passToChoice(context, athlete, player, requestFlashyPass) {
  const receiverId = athlete.buf === inputButtons.PASS || athlete.buf === inputButtons.LOB ? chooseReceiver(context, athlete, athlete.bufX, athlete.bufZ) : teammateIndex(player, athlete.id, athlete.buf === inputButtons.MATE1 ? 0 : 1);
  if (receiverId >= 0) {
    beginPass(context, athlete, player, receiverId, requestFlashyPass);
  }
}
const canPowerDunk = (context, athlete, player) => turboPressed(context, athlete) && (athlete.turbo > tuningTurbo.dunk || hasUnlimitedTurbo(context, player.team));
const heldThreshold = 1;
// Try a Turbo dunk first, suppressing early buffered dunks unless Lights Out or Big Air is active, then fall back to a layup or jump shot.
const chooseShot = (context, athlete, player, held = athlete.bufT >= heldThreshold) => canPowerDunk(context, athlete, player) && (!held || hasUnlimitedTurbo(context, player.team)) && chooseDunkTier(context, athlete, player) > 0 ? athleteActions.Dunk : canLayup(player, athlete) ? athleteActions.Layup : athleteActions.Shot;
function holdForFinish(context, athlete, player) {
  const command = context.inp[athlete.id];
  const matches = (command.buttons & inputButtons.SHOOT) !== 0;
  const value = (athlete.bufT >= heldThreshold ? heldThreshold : 0) + tuningRunIn.least;
  if ((command.buttons & inputButtons.TURBO) === 0 || !matches && athlete.bufT < value + .001 || !ownsBall(context, athlete) || context.s.phase !== matchPhases.Live) {
    return false;
  }
  const value2 = distanceToHoop(player, athlete);
  const point = directionToHoop(player, athlete);
  const value3 = lengthXZ(command.mx, command.mz);
  if (value2 > tuningRunIn.from || value2 < tuningRunIn.to || approachSpeed(player, athlete) < tuningRunIn.speed || value3 < tuningInput.sprint || command.mx * point.x + command.mz * point.z < tuningRunIn.lean * value3) {
    return false;
  }
  const value4 = athlete.bufT >= heldThreshold || value2 > tuningRunIn.early;
  const value5 = chooseShot(context, athlete, player, value4);
  if (value5 !== athleteActions.Shot && (value5 !== athleteActions.Layup || value4 && !hasUnlimitedTurbo(context, player.team) || !canPowerDunk(context, athlete, player) || !canApproachDunk(context, athlete, player))) {
    return false;
  }
  if (matches) {
    athlete.bufT = Math.max(value, athlete.bufT - context.dt * tuningInput.buffer / tuningRunIn.tap);
  }
  if (value4 && athlete.bufT < heldThreshold) {
    athlete.bufT += heldThreshold;
  }
  return true;
}
// Dispatch the selected action to its dunk, layup or jump shot initializer so a new press and an early change of direction use the same setup.
function commitShot(context, athlete, player, action) {
  if (action === athleteActions.Dunk) {
    beginDunk(context, athlete, player);
  } else {
    if (action === athleteActions.Layup) {
      beginLayup(context, athlete, player);
    } else {
      beginJumper(context, athlete, player);
    }
  }
}
function dispatchInbound(context, athlete, player) {
  if (athlete.buf === inputButtons.SHOOT || athlete.buf === inputButtons.TRICK || athlete.buf === inputButtons.FAKE) {
    return true;
  }
  if (context.s.ball.t < context.dt * 1.5) {
    return false;
  }
  passToChoice(context, athlete, player, false);
  return true;
}
// Allow off-ball Pass or Lob calls for the team in control or due to inbound, excluding inactive practice opponents, the current holder and the intended receiver of a pass in flight.
function canCallForPass(context, athlete, player) {
  if (athlete.buf !== inputButtons.PASS && athlete.buf !== inputButtons.LOB || inactivePracticeTeam(context, player.team) || ownsBall(context, athlete)) {
    return false;
  }
  const {
    phase,
    ball
  } = context.s;
  if (ball.mode === ballModes.Pass && ball.to === athlete.id) {
    return false;
  }
  if (phase === matchPhases.Scored || phase === matchPhases.Inbound && ball.mode === ballModes.Dead) {
    return nextPossession(context) === player.team;
  }
  return (phase === matchPhases.Live || phase === matchPhases.Inbound) && teamControlsBall(context, player.team);
}
// Start a signed 1.4-second timer and emit callBall with the tick in its key, using a positive timer and variant 0 for Pass or a negative timer and variant 1 for Lob.
function callForBall(context, athlete) {
  const lob = athlete.buf === inputButtons.LOB;
  athlete.call = lob ? -tuningFlow.call : tuningFlow.call;
  emitAction(context, "callBall", athlete, -1, 0, lob ? 1 : 0, `:${context.s.tick}`);
}
// Dispatch Shoot to a block after the repeat delay, Trick to a dive before considering a steal, and Lob to a shove, keeping steals buffered above 2 seconds of cooldown and shoves above 1 second.
function dispatchDefense(context, athlete, player) {
  const ball = context.s.ball;
  switch (athlete.buf) {
    case inputButtons.SHOOT:
      if (athlete.act === athleteActions.Block && athlete.actT < blocks[athlete.actVar].land + tuningInput.again) {
        return false;
      }
      beginBlock(context, athlete);
      return true;
    case inputButtons.TRICK:
      if (canDive(athlete, ball)) {
        beginDive(context, athlete);
        return true;
      }
      if (ball.mode !== ballModes.Held && ball.mode !== ballModes.Pass || athlete.cdSteal > tuningStrip.tired) {
        return false;
      }
      beginSteal(context, athlete);
      return true;
    case inputButtons.LOB:
      if (athlete.cdShove > tuningShoveT.tired) {
        return false;
      }
      beginShove(context, athlete, player);
      return true;
    default:
      return true;
  }
}
// Process a fresh Next press first, then allow held activation during live team control at full volt with no timed special active and flag game point if the new bonus puts a win within two base points.
function processSpecialInput(context, athlete, player) {
  const state = context.s;
  if ((context.down[athlete.id] & inputButtons.NEXT) !== 0) {
    cycleSpecial(context, athlete.id);
  }
  if ((context.inp[athlete.id].buttons & inputButtons.LIGHTS) === 0 || state.phase !== matchPhases.Live || specialActive(state) || state.volt[player.team] < 1 || !teamControlsBall(context, player.team)) {
    return;
  }
  const wasGamePoint = canWinWithBasket(context, player.team, 2);
  activateSpecial(context, athlete.id);
  if (!wasGamePoint && canWinWithBasket(context, player.team, 2)) {
    emitPlay(context, "gamePoint", player.team, -1, -1, canWinWithBasket(context, player.team, 1) ? 1 : 2);
  }
}

export { beginTaunt, bufferButtons, canLeaveAction, canTransition, consumeBuffer, processSpecialInput, teamControlsBall }
