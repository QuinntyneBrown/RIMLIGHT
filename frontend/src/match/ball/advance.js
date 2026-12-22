// Held and airborne ball update, rebounds and contacts. See issues 024, 027.

import { athleteActions, athleteCount, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamOf, teamSize } from '../../catalog/rules.js'
import { attackHoopX, beginAction, effectiveRating, emitAction, emitBallAction, emitContact, emitFlight, horizontalSpeed, isFinishing, isStanding, playerDistance } from '../context.js'
import { bellCurve, clamp, lengthXZ, lerp, randomUnit, saturate, smoothstep } from '../math.js'
import { alleyOops, catchWindow, dunks, jumpShots, layups, passes, pickupWindow, stealWindow, tricks } from '../../catalog/moves.js'
import { tuningAir, tuningBoards, tuningBounce, tuningBy, tuningCarry, tuningLane, tuningLob, tuningNet, tuningPass, tuningSlow, tuningWatchdog } from '../attributes.js'
import { glassTimes, isOffGlass } from '../actions/finish.js'
import { clearContacts, integrateBall } from './physics.js'
import { canWinWithBasket, catchBall, inactivePracticeTeam, releaseBall, scoreBasket } from '../possession.js'
import { resetScoringHeat, triggerSlowMotion } from '../energy.js'
import { shotContest } from '../actions/shoot.js'

// Follow the owner in Held mode and run free ball physics for every other mode, including Scored and Dead.
function stepBall(context) {
  if (context.s.ball.mode === ballModes.Held) {
    followHandler(context);
  } else {
    advanceFreeBall(context);
  }
}
const ballOffset = {
  side: 0,
  up: 0,
  front: 0
};
const setBallOffset = (side, up, front) => {
  ballOffset.side = side;
  ballOffset.up = up;
  ballOffset.front = front;
};
const trickLift = {
  rainbow: 1.32,
  halo: 1.12,
  roulette: .95,
  pendulum: .8,
  shoulders: .95
};
const bounceProfile = progress => {
  const value = 1 - Math.abs(2 * progress - 1);
  return 1 - value * value;
};
function advanceDribble(context, athlete, rate) {
  const dribble = athlete.dribble;
  let result = dribble + rate * context.dt;
  if (result >= 1) {
    result = result - 1 || .001;
  }
  athlete.dribble = result;
  if (dribble < .5 && result >= .5) {
    const ball = context.s.ball;
    ball.hits = ball.hits + 1 & 255;
    emitContact(context, "dribble", athlete.id, -1, saturate(.4 + horizontalSpeed(athlete) / 14));
  }
}
function offsetDuringTrick(context, athlete, player) {
  const record = tricks[athlete.actVar];
  const value = record.swap ? record.swapAt * .6 : (record.evade[0] + record.breakAt) * .5 + .04;
  const value2 = record.swap ? record.swapAt : value + .2;
  const actT = athlete.actT;
  if (actT < value2) {
    const value3 = actT < value ? .5 / value : .5 / (value2 - value);
    if (actT - context.dt <= 0) {
      athlete.dribble = .001;
    }
    advanceDribble(context, athlete, value3);
  } else {
    advanceDribble(context, athlete, tuningCarry.low);
  }
  const value4 = record.swap && actT < record.swapAt ? lerp(athlete.hand, -athlete.hand, smoothstep(0, record.swapAt, actT)) : athlete.hand;
  const value5 = trickLift[record.id];
  if (value5) {
    const value6 = saturate((actT - record.evade[0]) / (record.breakAt * 1.6));
    const value7 = 4 * value6 * (1 - value6);
    setBallOffset(value4 * tuningCarry.side, lerp(tuningCarry.hand * player, value5 * player, value7), tuningCarry.front + value7 * .2);
  } else {
    setBallOffset(value4 * tuningCarry.side, ballRadius + (.42 * player - ballRadius) * bounceProfile(athlete.dribble), tuningCarry.front);
  }
}
function heldPosition(context, athlete, player) {
  const height = player.def.body.height;
  const actT = athlete.actT;
  const value = player.shoulder + player.arm * .9;
  switch (athlete.act) {
    case athleteActions.Trick:
      offsetDuringTrick(context, athlete, height);
      return;
    case athleteActions.Shot:
      {
        const record = jumpShots[athlete.actVar];
        const value2 = smoothstep(.02, record.ideal * .8 / player.pace, actT);
        const matches = record.id === "hook";
        setBallOffset(player.hand * (matches ? .42 * value2 : .1), lerp(tuningCarry.belt * height, player.shotY, value2), lerp(.3, matches ? .02 : .2, value2));
        return;
      }
    case athleteActions.Layup:
      {
        const layup = layups[athlete.actVar];
        const value3 = smoothstep(layup.liftoff * .6, layup.release, actT);
        setBallOffset(athlete.hand * .16, lerp(tuningCarry.chest * height, value, value3), .28);
        return;
      }
    case athleteActions.Dunk:
    case athleteActions.Oop:
      setBallOffset(athlete.hand * .14, lerp(tuningCarry.belt * height, value, smoothstep(.02, .36, actT)), .16);
      return;
    case athleteActions.Pass:
      {
        const record2 = passes[athlete.actVar];
        const value4 = smoothstep(0, record2.release, actT);
        if (record2.id === "over" || record2.id === "lob") {
          setBallOffset(0, lerp(tuningCarry.chest * height, height * 1.04, value4), lerp(.16, .3, value4));
        } else {
          if (record2.id === "back" || record2.id === "elbow") {
            setBallOffset(athlete.hand * lerp(.3, -.2, value4), .52 * height, lerp(.2, -.24, value4));
          } else {
            setBallOffset(record2.hands === 1 ? athlete.hand * .22 : 0, (record2.id === "shovel" ? .44 : tuningCarry.chest) * height, lerp(.26, .46, value4));
          }
        }
        return;
      }
    case athleteActions.Pump:
      setBallOffset(player.hand * .08, lerp(tuningCarry.chest * height, .98 * height, Math.sin(Math.PI * saturate(actT / athlete.actDur))), .26);
      return;
    case athleteActions.Block:
      setBallOffset(0, athlete.y > 0 ? player.reach - .12 : tuningCarry.chest * height, .2);
      return;
    case athleteActions.Pickup:
      setBallOffset(0, lerp(ballRadius, tuningCarry.belt * height, smoothstep(pickupWindow.grabAt, pickupWindow.dur, actT)), .42);
      return;
    case athleteActions.Catch:
    case athleteActions.Emote:
      setBallOffset(0, .6 * height, .27);
      return;
    case athleteActions.Stumble:
    case athleteActions.Fumble:
      setBallOffset(athlete.hand * .3, .36 * height, .36);
      return;
  }
  const value5 = horizontalSpeed(athlete);
  const command = context.inp[athlete.id];
  if (!(context.s.phase !== matchPhases.Live) && (athlete.dribble > 0 || value5 > .7 || lengthXZ(command.mx, command.mz) > .3)) {
    advanceDribble(context, athlete, athlete.stance ? tuningCarry.low : tuningBy(tuningCarry.rate, saturate(value5 / 7.5)));
    const value6 = (athlete.stance ? .36 : tuningCarry.hand) * height;
    setBallOffset(athlete.hand * tuningCarry.side, ballRadius + (value6 - ballRadius) * bounceProfile(athlete.dribble), tuningCarry.front + value5 * .03);
  } else {
    athlete.dribble = 0;
    setBallOffset(0, .6 * height, .27);
  }
}
function timeToFinish(athlete) {
  if (athlete.actK !== 0) {
    return 1 / 0;
  }
  if (athlete.act === athleteActions.Dunk) {
    return dunks[athlete.actVar].contact - athlete.actT;
  }
  if (athlete.act === athleteActions.Oop) {
    return alleyOops[athlete.actVar].contact - athlete.actT;
  }
  return 1 / 0;
}
// Carry the ball by the owner's displacement, reach toward the hoop for imminent dunks and alley-oops or track the action pose at up to 15 m/s relative to the owner, then clamp the position to court limits and each derived velocity component to ±14 m/s.
function followHandler(context) {
  const ball = context.s.ball;
  const owner = context.s.athletes[ball.owner];
  const player = context.men[owner.id];
  const previousOwnerPosition = context.was[owner.id];
  const seconds = context.dt;
  ball.t += seconds;
  let nextX = ball.x + owner.x - previousOwnerPosition.x;
  let nextY = ball.y + owner.y - previousOwnerPosition.y;
  let nextZ = ball.z + owner.z - previousOwnerPosition.z;
  const secondsToRimContact = timeToFinish(owner);
  let moveFraction = 1;
  if (secondsToRimContact > -seconds && secondsToRimContact < tuningCarry.reachOut) {
    const value = attackHoopX(player) - nextX;
    const value2 = courtDimensions.rimY + tuningAir.above - nextY;
    const value3 = -nextZ;
    moveFraction = secondsToRimContact <= 1e-4 ? 1 : Math.min(1, seconds / (secondsToRimContact + seconds));
    nextX += value * moveFraction;
    nextY += value2 * moveFraction;
    nextZ += value3 * moveFraction;
  } else {
    heldPosition(context, owner, player);
    const sine = Math.sin(owner.yaw);
    const cosine = Math.cos(owner.yaw);
    let result = owner.x + cosine * ballOffset.side + sine * ballOffset.front - nextX;
    let result2 = owner.y + ballOffset.up - nextY;
    let result3 = owner.z - sine * ballOffset.side + cosine * ballOffset.front - nextZ;
    if (isOffGlass(owner)) {
      const value4 = owner.actT < glassTimes.glass ? (owner.actT - glassTimes.from) / (glassTimes.glass - glassTimes.from) : (glassTimes.back - owner.actT) / (glassTimes.back - glassTimes.glass);
      result = lerp(result, player.dir * (courtDimensions.boardX - ballRadius) - nextX, value4);
      result2 = lerp(result2, (courtDimensions.rimY + courtDimensions.boardY1) * .5 - nextY, value4) + value4 * (1 - value4);
      result3 = lerp(result3, owner.z * .3 - nextZ, value4);
    }
    const magnitude = Math.sqrt(result * result + result2 * result2 + result3 * result3);
    const value5 = tuningCarry.speed * seconds;
    moveFraction = magnitude > value5 ? value5 / magnitude : 1;
    nextX += result * moveFraction;
    nextY += result2 * moveFraction;
    nextZ += result3 * moveFraction;
  }
  if (nextY < ballRadius) {
    nextY = ballRadius;
  }
  nextX = clamp(nextX, ballRadius - courtDimensions.boundX, courtDimensions.boundX - ballRadius);
  nextZ = clamp(nextZ, ballRadius - courtDimensions.boundZ, courtDimensions.boundZ - ballRadius);
  ball.vx = clamp((nextX - ball.x) / seconds, -14, 14);
  ball.vy = clamp((nextY - ball.y) / seconds, -14, 14);
  ball.vz = clamp((nextZ - ball.z) / seconds, -14, 14);
  ball.x = nextX;
  ball.y = nextY;
  ball.z = nextZ;
}
function emitBounce(context, value, value2, speed, value3) {
  const ball = context.s.ball;
  ball.hits = ball.hits + 1 & 255;
  if (speed >= tuningBounce.audible) {
    emitContact(context, value, value2, -1, speed, value3);
  }
}
// Apply pass guidance or scored net drag before physics, count contacts in bounce, fence, board, rim, net order, emit the first four at 0.55 m/s or higher and always emit a positive net hit before delegating live scoring for an unscored ball.
function advanceFreeBall(context) {
  const state = context.s;
  const ball = state.ball;
  const contacts = context.hit;
  if (ball.mode === ballModes.Pass) {
    guidePass(context);
  } else {
    if (ball.mode === ballModes.Scored) {
      slowInsideNet(context);
    }
  }
  clearContacts(contacts);
  const previousVy = ball.vy;
  integrateBall(ball, context.dt, context.cfg.mods.bounce, contacts);
  ball.t += context.dt;
  if (ball.mode === ballModes.Loose || ball.mode === ballModes.Dead) {
    rescueStuckBall(context, Math.abs(ball.vy - previousVy) < gravityMetersPerSecondSquared * context.dt * .5);
  }
  const shooterId = ball.mode === ballModes.Shot || ball.mode === ballModes.Loose && ball.worth > 0 ? ball.from : -1;
  if (contacts.floor > 0) {
    emitBounce(context, "bounce", -1, contacts.floor, 0);
  }
  if (contacts.fence > 0) {
    emitBounce(context, "fence", -1, contacts.fence, 0);
  }
  if (contacts.board > 0) {
    emitBounce(context, "board", shooterId, contacts.board, contacts.hoop);
  }
  if (contacts.rim > 0) {
    emitBounce(context, "rim", shooterId, contacts.rim, contacts.hoop);
  }
  if (contacts.net > 0 && (ball.hits = ball.hits + 1 & 255, emitContact(context, "net", ball.from, -1, contacts.net, contacts.hoop), state.phase === matchPhases.Live && ball.mode !== ballModes.Scored)) {
    scoreBasket(context, contacts.hoop);
    return;
  }
  if (ball.mode === ballModes.Shot) {
    checkShotFlight(context);
  } else {
    if (ball.mode === ballModes.Pass) {
      resolvePass(context);
    } else {
      if (ball.mode === ballModes.Loose || ball.mode === ballModes.Dead) {
        contestRebound(context);
      }
    }
  }
}
// Within the 0.42 m net depth and 0.06 m radial margin, damp horizontal motion toward the hoop center and brake descents faster than 3.1 m/s by up to 60 m/s².
function slowInsideNet(context) {
  const ball = context.s.ball;
  const end = ball.x < 0 ? -1 : 1;
  const dx = ball.x - end * courtDimensions.hoopX;
  if (ball.y > courtDimensions.rimY || ball.y < courtDimensions.rimY - tuningNet.depth || lengthXZ(dx, ball.z) > courtDimensions.rimR + .06) {
    return;
  }
  const friction = Math.exp(-tuningNet.grip * context.dt);
  ball.vx = ball.vx * friction - dx * 6 * context.dt;
  ball.vz = ball.vz * friction - ball.z * 6 * context.dt;
  if (ball.vy < -tuningNet.exit) {
    ball.vy = Math.min(-tuningNet.exit, ball.vy + tuningNet.brake * context.dt);
  }
}
// Use one seeded angle to nudge a nearly stationary ball above 0.5 m inward and up when vertical speed barely changes, otherwise steer a loose ball below 1 m after five seconds toward the nearest athlete allowed by practice rules.
function rescueStuckBall(context, contact) {
  const state = context.s;
  const ball = state.ball;
  if (contact && ball.y > tuningWatchdog.height && Math.abs(ball.vx) + Math.abs(ball.vy) + Math.abs(ball.vz) < tuningWatchdog.still) {
    const value = randomUnit(state) * Math.PI - Math.PI / 2;
    ball.vx = -Math.sign(ball.x || 1) * tuningWatchdog.nudge * Math.cos(value);
    ball.vz = tuningWatchdog.nudge * Math.sin(value);
    ball.vy = tuningWatchdog.nudge;
  } else if (ball.mode === ballModes.Loose && ball.t > tuningWatchdog.loose && ball.y < 1) {
    let result = 0;
    let ratio = 1 / 0;
    for (let index = 0; index < athleteCount; index++) {
      const value2 = playerDistance(state.athletes[index], ball);
      if (value2 < ratio && !inactivePracticeTeam(context, teamOf(index))) {
        ratio = value2;
        result = index;
      }
    }
    const point = state.athletes[result];
    const maxValue = Math.max(.3, ratio);
    ball.vx = (point.x - ball.x) / maxValue * tuningWatchdog.homeSpeed;
    ball.vz = (point.z - ball.z) / maxValue * tuningWatchdog.homeSpeed;
  }
}
function checkShotFlight(context) {
  const ball = context.s.ball;
  const remaining = ball.dur - ball.t;
  if (remaining <= tuningSlow.breath && remaining + context.dt > tuningSlow.breath && ball.dur > tuningSlow.flight && ball.from >= 0 && canWinWithBasket(context, teamOf(ball.from), ball.worth)) {
    triggerSlowMotion(context, tuningSlow.hang);
  }
  if (!ball.willScore && (context.hit.rim > 0 || context.hit.board > 0) || ball.y < courtDimensions.rimY - .3 && ball.vy < 0) {
    missToRebound(context);
  }
}
// Restart loose-ball time and report the miss for a known shooter while retaining the source and shot value so a later recovery can count as a rebound.
function missToRebound(context) {
  const ball = context.s.ball;
  ball.mode = ballModes.Loose;
  ball.willScore = false;
  ball.t = 0;
  if (ball.from >= 0) {
    emitContact(context, "miss", ball.from);
    resetScoringHeat(context, ball.from);
  }
}
const catchPoint = {
  x: 0,
  y: 0,
  z: 0
};
function predictCatch(context, receiver, time) {
  const point = context.s.ball;
  const value = receiver.x + receiver.vx * time;
  const value2 = receiver.z + receiver.vz * time;
  const value3 = point.x - value;
  const value4 = point.z - value2;
  const value5 = lengthXZ(value3, value4);
  const minValue = Math.min(tuningPass.handsOut, value5);
  catchPoint.x = value5 > .01 ? value + value3 / value5 * minValue : value;
  catchPoint.z = value5 > .01 ? value2 + value4 / value5 * minValue : value2;
  catchPoint.y = receiver.y + context.men[receiver.id].def.body.height * tuningPass.handsY;
}
function guidePass(context) {
  const ball = context.s.ball;
  if (ball.to < 0 || ball.hoop !== 0) {
    return;
  }
  const athlete = context.s.athletes[ball.to];
  const value = ball.dur - ball.t;
  if (value < .04) {
    return;
  }
  predictCatch(context, athlete, value);
  let ratio = ((catchPoint.x - ball.x) / value - ball.vx) / .1;
  let ratio2 = ((catchPoint.z - ball.z) / value - ball.vz) / .1;
  const value2 = lengthXZ(ratio, ratio2);
  if (value2 > tuningPass.homing) {
    ratio *= tuningPass.homing / value2;
    ratio2 *= tuningPass.homing / value2;
  }
  ball.vx += ratio * context.dt;
  ball.vz += ratio2 * context.dt;
}
// Let contact with the rim, board or fence or a delay over 0.30 s turn a pass loose before testing the target (after 0.05 s or at the lob catch window), other teammates in ID order on regular passes after 0.12 s, then defenders.
function resolvePass(context) {
  const state = context.s;
  const ball = state.ball;
  const lob = ball.hoop !== 0;
  if (context.hit.rim > 0 || context.hit.board > 0 || context.hit.fence > 0 || ball.t > ball.dur + tuningPass.late) {
    ball.mode = ballModes.Loose;
    ball.to = -1;
    ball.hoop = 0;
    ball.t = 0;
    return;
  }
  if (ball.to >= 0) {
    const athlete = state.athletes[ball.to];
    if (lob) {
      if (athlete.act === athleteActions.Oop && athlete.actT >= alleyOops[athlete.actVar].catchAt && playerDistance(athlete, ball) < tuningLob.catchR && Math.abs(ball.y - athlete.y - context.men[athlete.id].reach) < tuningLob.catchY) {
        const from = ball.from;
        catchBall(context, athlete);
        emitBallAction(context, "catch", athlete, from);
        return;
      }
      if (athlete.act !== athleteActions.Oop && ball.t < ball.dur) {
        interceptPass(context);
        return;
      }
    } else if (reachableBall(context, athlete, tuningPass.catchR) && ball.t > tuningPass.catchFrom) {
      receiveBall(context, athlete);
      return;
    }
  }
  if (ball.t > tuningPass.mateFrom && ball.from >= 0 && !lob) {
    const value = teamOf(ball.from) * teamSize;
    for (let index = value; index < value + teamSize; index++) {
      if (index !== ball.from && index !== ball.to && reachableBall(context, state.athletes[index], tuningPass.mateR)) {
        receiveBall(context, state.athletes[index]);
        return;
      }
    }
  }
  interceptPass(context);
}
// Require a catchable action, horizontal distance strictly inside the supplied radius and ball height strictly between 0.10 m and the athlete's elevated reach plus 0.05 m.
function reachableBall(context, athlete, radius) {
  const ball = context.s.ball;
  return canReceive(athlete) && playerDistance(athlete, ball) < radius && ball.y > .1 && ball.y < athlete.y + context.men[athlete.id].reach + .05;
}
// Allow blockers even in midair and otherwise require a grounded athlete who can stand and is neither fumbling nor passing.
const canReceive = athlete => isStanding(athlete) ? athlete.act !== athleteActions.Fumble && athlete.act !== athleteActions.Pass : athlete.act === athleteActions.Block;
// Save the passer before taking control, measure defensive pressure, start the 0.18 s catch action only on the ground and emit the catch with the saved ID.
function receiveBall(context, athlete) {
  const passerId = context.s.ball.from;
  catchBall(context, athlete);
  context.s.ball.crowd = shotContest(context, athlete);
  if (athlete.y <= 0) {
    beginAction(athlete, athleteActions.Catch, 0, catchWindow.dur);
  }
  emitAction(context, "catch", athlete, passerId);
}
// From 0.09 s of flight, test eligible defenders in ID order using a rate scaled by passing, defense, lunge and court effects, stopping at the first success for a clean takeover or a loose tip that retains the passer as source.
function interceptPass(context) {
  const state = context.s;
  const ball = state.ball;
  if (ball.from < 0 || ball.t < tuningLane.react || state.phase !== matchPhases.Live && tuningLane.inbound === 0) {
    return;
  }
  const firstDefenderId = (1 - teamOf(ball.from)) * teamSize;
  if (inactivePracticeTeam(context, 1 - teamOf(ball.from))) {
    return;
  }
  const passerRateMultiplier = tuningBy(tuningLane.dish, effectiveRating(context, ball.from, "dish"));
  for (let index = firstDefenderId; index < firstDefenderId + teamSize; index++) {
    const athlete = state.athletes[index];
    if (!canReceive(athlete) && athlete.act !== athleteActions.Steal) {
      continue;
    }
    const player = context.men[index];
    const value = effectiveRating(context, index, "lock");
    if (playerDistance(athlete, ball) > tuningBy(tuningLane.reach, value) || ball.y > athlete.y + player.reach || ball.y < .08) {
      continue;
    }
    const value2 = athlete.act === athleteActions.Steal && athlete.actT >= stealWindow.active[0] && athlete.actT <= stealWindow.active[1] + .06;
    const value3 = tuningBy(tuningLane.rate, value) * passerRateMultiplier * context.cfg.mods.slipBall * (value2 ? tuningLane.lunge : 1) * (state.phase === matchPhases.Live ? 1 : tuningLane.inbound);
    if (randomUnit(state) >= 1 - Math.exp(-value3 * context.dt)) {
      continue;
    }
    const from = ball.from;
    if (athlete.act === athleteActions.Steal) {
      athlete.actK = 1;
    }
    if (randomUnit(state) < tuningBy(tuningLane.clean, value)) {
      catchBall(context, athlete);
      emitFlight(context, "intercept", athlete, from, 0, 1);
      if (athlete.y <= 0 && athlete.act !== athleteActions.Steal) {
        beginAction(athlete, athleteActions.Catch, 0, catchWindow.dur);
      }
    } else {
      const vx = ball.vx;
      const vz = ball.vz;
      releaseBall(context, ballModes.Loose, from);
      ball.last = index;
      ball.vx = vx * tuningLane.tipKeep + bellCurve(state) * tuningLane.tipScatter;
      ball.vz = vz * tuningLane.tipKeep + bellCurve(state) * tuningLane.tipScatter;
      ball.vy = tuningLane.tipUp + randomUnit(state) * tuningLane.tipUpMore;
      emitFlight(context, "intercept", athlete, from, 0, 0);
    }
    return;
  }
}
// Reserve inbounds for the designated athlete outside a finishing action, and in live play check practice side and action while excluding source and last touch for 0.28 s and everyone for the first 0.12 s of a deflected shot.
function availableForPickup(context, athlete) {
  const state = context.s;
  const ball = state.ball;
  if (state.phase === matchPhases.Scored || state.phase === matchPhases.GameOver || state.phase === matchPhases.Intro || state.phase === matchPhases.TipOff) {
    return false;
  }
  if (state.phase === matchPhases.Inbound) {
    return athlete.id === ball.to && !isFinishing(athlete);
  }
  if (inactivePracticeTeam(context, teamOf(athlete.id)) || ball.t < tuningBoards.again && (athlete.id === ball.from || athlete.id === ball.last || ball.worth > 0 && ball.last !== ball.from && ball.t < tuningBoards.swatted)) {
    return false;
  }
  switch (athlete.act) {
    case athleteActions.None:
    case athleteActions.Catch:
    case athleteActions.Land:
    case athleteActions.Pickup:
    case athleteActions.Block:
    case athleteActions.Emote:
      return true;
    case athleteActions.Steal:
      return athlete.actT > stealWindow.active[1];
    default:
      return false;
  }
}
// Reuse one weight per athlete ID to draw from the same candidates and distances evaluated during the loose-ball reach scan.
const reboundScores = new Array(athleteCount).fill(0);
// Defer misses near the rim, take the first eligible pickup at 0.14 to under 0.27 s below 0.75 m and, for higher balls, require one athlete in reach before testing speed and drawing by ID with nearby challengers included and defensive rebound weights multiplied by 2.7.
function contestRebound(context) {
  const state = context.s;
  const ball = state.ball;
  if (ball.worth > 0 && ball.y > courtDimensions.rimY - .12 && lengthXZ(Math.abs(ball.x) - courtDimensions.hoopX, ball.z) < tuningBoards.onRing) {
    return;
  }
  const ballSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy + ball.vz * ball.vz);
  let hasAthleteInReach = false;
  let totalWeight = 0;
  for (let index = 0; index < athleteCount; index++) {
    reboundScores[index] = 0;
    const athlete = state.athletes[index];
    if (!availableForPickup(context, athlete)) {
      continue;
    }
    const player = context.men[index];
    const value = effectiveRating(context, index, "glass");
    const value2 = playerDistance(athlete, ball);
    const value3 = tuningBy(tuningBoards.wide, value);
    if (ball.y < tuningBoards.low) {
      if (athlete.y > 0) {
        continue;
      }
      if (athlete.act === athleteActions.Pickup) {
        if (athlete.actT >= pickupWindow.grabAt && athlete.actT < pickupWindow.dur - .06 && value2 < tuningBoards.pickup + tuningBoards.pickupSlack) {
          catchBall(context, athlete);
          emitAction(context, "pickup", athlete);
          return;
        }
      } else {
        if (value2 < tuningBoards.pickup && ballSpeed < tuningBoards.hot) {
          beginAction(athlete, athleteActions.Pickup, 0, pickupWindow.dur);
        }
      }
      continue;
    }
    const minValue = Math.min(tuningBoards.highest, athlete.y + player.reach + tuningBy(tuningBoards.high, value) * (athlete.y > .05 ? 1 : tuningBoards.standing));
    const value4 = value2 - value3;
    if (!(ball.y > minValue + tuningBoards.fightHigh || value4 > tuningBoards.fightWide)) {
      reboundScores[index] = (tuningBoards.anybody + tuningBoards.glass * value + tuningBoards.power * effectiveRating(context, index, "power") + tuningBoards.near * saturate(1 - value2 / (value3 + tuningBoards.fightWide))) * (ball.worth > 0 && state.poss !== player.team ? tuningBoards.stop : 1);
      totalWeight += reboundScores[index];
      if (ball.y <= minValue && value4 <= 0) {
        hasAthleteInReach = true;
      }
    }
  }
  if (!hasAthleteInReach || ballSpeed > tuningBoards.hot && randomUnit(state) > tuningBoards.hotHold) {
    return;
  }
  let remainingDraw = randomUnit(state) * totalWeight;
  for (let index2 = 0; index2 < athleteCount; index2++) {
    if (reboundScores[index2] <= 0 || (remainingDraw -= reboundScores[index2], remainingDraw > 0)) {
      continue;
    }
    const athlete2 = state.athletes[index2];
    catchBall(context, athlete2);
    if (athlete2.y <= 0) {
      beginAction(athlete2, athleteActions.Catch, 0, catchWindow.dur);
    }
    if (ball.y < 1.4) {
      emitAction(context, "pickup", athlete2);
    }
    return;
  }
}

export { stepBall }
