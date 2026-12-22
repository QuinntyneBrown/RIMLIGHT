// Per-athlete step and shot assessment. See issues 023, 030, 037.

import { athleteActions, ballModes, inputButtons, matchPhases, teamSize } from '../catalog/rules.js'
import { tuningGrip, tuningInput } from './attributes.js'
import { lengthXZ } from './math.js'
import { clearAction, isFinishing, isStanding, playerDistance } from './context.js'
import { avoidBackboard, integrateJump, orientRunner, runWithInput, updateTurbo } from './movement.js'
import { canLeaveAction, consumeBuffer, processSpecialInput } from './actions/controls.js'
import { diveWindow, tricks } from '../catalog/moves.js'
import { advanceTrick } from './actions/tricks.js'
import { advanceJumper, advancePump } from './actions/shoot.js'
import { advanceDunkAction, advanceLayupAction } from './actions/finish.js'
import { advanceAlleyOop, advancePass } from './actions/pass.js'
import { advanceBlock, advanceDive, advanceShove, advanceSteal } from './actions/defense.js'
import { advanceFall } from './possession.js'

const recoveryTimelines = {
  [athleteActions.Catch]: tuningGrip.catch,
  [athleteActions.Land]: tuningGrip.land,
  [athleteActions.Pickup]: tuningGrip.pickup
};
function changeAction(context, athlete, player) {
  const command = context.inp[athlete.id];
  if (athlete.act === athleteActions.Emote && athlete.actT > .1 && lengthXZ(command.mx, command.mz) > tuningInput.walkOff) {
    clearAction(athlete);
  }
  runWithInput(context, athlete, player, command, recoveryTimelines[athlete.act] ?? 1);
  if (athlete.act !== athleteActions.Emote) {
    orientRunner(context, athlete, player, athlete.act === athleteActions.Pickup ? tuningGrip.turnPickup : 1, true);
  }
  avoidBackboard(context, athlete);
  integrateJump(context, athlete);
  if (athlete.act !== athleteActions.None && athlete.actT >= athlete.actDur) {
    clearAction(athlete);
  }
}
// Check whether stance or movement can end the current action, update stance and turbo outside rim finishes, then process specials and buffered commands before advancing the action timer and dispatching the resulting action.
function stepAthlete(context, athlete) {
  const player = context.men[athlete.id];
  const command = context.inp[athlete.id];
  if (athlete.act !== athleteActions.None && context.soft[athlete.id] <= 0 && ((command.buttons & inputButtons.STANCE) !== 0 || lengthXZ(command.mx, command.mz) > tuningInput.walkOff) && canLeaveAction(context, athlete)) {
    clearAction(athlete);
  }
  const isIdleCatchingOrLanding = athlete.act === athleteActions.None || athlete.act === athleteActions.Catch || athlete.act === athleteActions.Land;
  switch (isFinishing(athlete) || (athlete.stance = isIdleCatchingOrLanding && athlete.y <= 0 && athlete.stun <= 0 && (command.buttons & inputButtons.STANCE) !== 0, updateTurbo(context, athlete, player, command, !athlete.stance && (isIdleCatchingOrLanding || athlete.act === athleteActions.Trick && (player.fx.trickRefill >= 0 || athlete.actT >= tricks[athlete.actVar].chainAt)))), processSpecialInput(context, athlete, player), consumeBuffer(context, athlete, player), athlete.act !== athleteActions.None && (athlete.actT += context.dt), athlete.act) {
    case athleteActions.Trick:
      advanceTrick(context, athlete, player);
      break;
    case athleteActions.Shot:
      advanceJumper(context, athlete, player);
      break;
    case athleteActions.Layup:
      advanceLayupAction(context, athlete, player);
      break;
    case athleteActions.Dunk:
      advanceDunkAction(context, athlete, player);
      break;
    case athleteActions.Oop:
      advanceAlleyOop(context, athlete, player);
      break;
    case athleteActions.Pass:
      advancePass(context, athlete, player);
      break;
    case athleteActions.Pump:
      advancePump(context, athlete, player);
      break;
    case athleteActions.Steal:
      advanceSteal(context, athlete, player);
      break;
    case athleteActions.Shove:
      advanceShove(context, athlete, player);
      break;
    case athleteActions.Block:
      advanceBlock(context, athlete, player);
      break;
    case athleteActions.Dive:
      if (athlete.actT <= diveWindow.getUpAt) {
        advanceDive(context, athlete);
      }
      advanceFall(context, athlete);
      break;
    default:
      if (!advanceFall(context, athlete)) {
        changeAction(context, athlete, player);
      }
  }
}
function drainGuardedTurbo(context) {
  const state = context.s;
  const ball = state.ball;
  if (ball.mode !== ballModes.Held || state.phase !== matchPhases.Live) {
    return;
  }
  const handler = state.athletes[ball.owner];
  const player = context.men[handler.id];
  if (state.lightsTeam !== player.team) {
    for (let index = player.opp; index < player.opp + teamSize; index++) {
      const fx = context.men[index].fx;
      if (fx.guardDrain > 0 && isStanding(state.athletes[index]) && playerDistance(handler, state.athletes[index]) < fx.guardDrainR) {
        handler.turbo = Math.max(0, handler.turbo - fx.guardDrain * context.dt);
      }
    }
  }
}
function updateCooldowns(context, athlete) {
  const dt = context.dt;
  athlete.stun = Math.max(0, athlete.stun - dt);
  athlete.cdSteal = Math.max(0, athlete.cdSteal - dt);
  athlete.cdShove = Math.max(0, athlete.cdShove - dt);
  athlete.cdTrick = Math.max(0, athlete.cdTrick - dt);
  athlete.sinceCatch = Math.min(60, athlete.sinceCatch + dt);
  if (context.s.phase !== matchPhases.Scored) {
    athlete.call = athlete.call > 0 ? Math.max(0, athlete.call - dt) : Math.min(0, athlete.call + dt);
  }
}

export { drainGuardedTurbo, stepAthlete, updateCooldowns }
