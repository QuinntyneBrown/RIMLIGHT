// Match camera — tracking. See issues 089, 094.

import { athleteActions, attackSign, ballModes, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamOf } from '../catalog/rules.js'
import { bigStepTime, dunkDecisionTime, dunks } from '../catalog/moves.js'
import { baselinePreset, dunkEmphasis, framingPresets, isHighBlock, lensIsFinishing } from './lens.js'
import { clamp, damp, lengthXZ, lerp, saturate, smoothstep } from '../match/math.js'

function trackAction(rig, dt, scene, snap) {
  const state = scene.view;
  const ballHandler = state.ball.mode === ballModes.Held ? state.athletes[state.ball.owner] : null;
  if (ballHandler?.act === athleteActions.Dunk && ballHandler.actT < dunkDecisionTime && (ballHandler.big ?? 0) > 2.5 * bigStepTime) {
    rig.play(dunkEmphasis[Math.round(ballHandler.big / bigStepTime) - 3], dunkDecisionTime - ballHandler.actT + .05, ballHandler.id);
  }
  for (const athlete of state.athletes) {
    if (isHighBlock(athlete) && rig.stageT < .1) {
      rig.play(.7, .1, athlete.id, ballHandler ? ballHandler.id : -1, .5);
    }
  }
  if (ballHandler && lensIsFinishing(ballHandler) && ballHandler.actK === 0 && rig.stageT > 0) {
    rig.stageT = Math.max(rig.stageT, .2);
  }
  rig.stageT = Math.max(0, rig.stageT - dt);
  rig.nightT = Math.max(0, rig.nightT - dt);
  rig.hitT = Math.max(0, rig.hitT - dt);
  const dramaScale = rig._mode === "baseline" ? .5 : framingPresets[rig._mode].drama;
  const emphasisActive = rig.stageT > 0;
  const hasOpponent = rig.foe >= 0;
  rig.stage = snap ? 0 : damp(rig.stage, emphasisActive ? rig.stageK * dramaScale : 0, emphasisActive ? hasOpponent ? 11 : 7 : hasOpponent ? 5 : 8, dt);
  rig.night = snap ? 0 : damp(rig.night, rig.nightT > 0 ? dramaScale : 0, 5, dt);
  rig.ring = rig.stage < .02 ? rig.ringK : damp(rig.ring, rig.ringK, 8, dt);
  if (snap) {
    rig.hit.set(0);
  } else {
    rig.hit.to(rig.hitT > 0 ? dramaScale : 0, rig.hitT > 0 ? 15 : 7, dt);
  }
}
function attackDirection(rig, scene) {
  const state = scene.view;
  const ball = state.ball;
  if (state.phase === matchPhases.Intro || state.phase === matchPhases.TipOff) {
    return 0;
  }
  if (state.phase === matchPhases.Inbound) {
    return attackSign(state.poss);
  }
  if (state.phase === matchPhases.Scored && state.scorer >= 0) {
    const value4 = attackSign(teamOf(state.scorer));
    if (scene.cfg.rules.makeItTakeIt || scene.cfg.rules.practice || state.phaseT < .1 || rig.stageT > 0) {
      return value4;
    }
    return -value4;
  }
  if (ball.mode === ballModes.Held && ball.owner >= 0) {
    return attackSign(teamOf(ball.owner));
  }
  if (ball.mode === ballModes.Pass && ball.from >= 0) {
    return attackSign(teamOf(ball.from));
  }
  if (ball.mode === ballModes.Shot && ball.hoop) {
    if (ball.hoop > 0) {
      return 1;
    }
    return -1;
  }
  return rig.dir;
}
function collectSubjects(rig, dt, scene, snap) {
  const state = scene.view;
  const ball = state.ball;
  const timeScale = state.slow || 1;
  const selectDampingRate = (x, y, z, w) => snap ? 1e3 : z > w ? x : y;
  const playDirection = attackDirection(rig, scene);
  if (playDirection) {
    rig.dir = playDirection;
  }
  rig.lean = snap ? playDirection : damp(rig.lean, playDirection, 9, dt);
  const attackSign2 = rig.dir;
  const hasHandler = ball.mode === ballModes.Held && ball.owner >= 0;
  const attackingTeam = hasHandler ? teamOf(ball.owner) : ball.mode === ballModes.Pass && ball.from >= 0 ? teamOf(ball.from) : state.poss;
  let predictedX = ball.x;
  let predictedZ = ball.z;
  let runWeight = 0;
  if (hasHandler) {
    const athlete = state.athletes[ball.owner];
    runWeight = smoothstep(1.5, 5.5, athlete.vx * attackSign2);
    const value4 = lerp(.3, .66, runWeight) * timeScale;
    predictedX = athlete.x + athlete.vx * value4;
    predictedZ = athlete.z + athlete.vz * value4 * .6;
    if (lensIsFinishing(athlete)) {
      const value5 = smoothstep(.05, .6, athlete.actT);
      predictedX = lerp(predictedX, attackSign2 * (courtDimensions.hoopX - .7), value5);
      predictedZ = lerp(predictedZ, 0, value5);
    }
  } else if (ball.mode === ballModes.Pass && ball.to >= 0) {
    const athlete2 = state.athletes[ball.to];
    const value6 = Math.min(.6, Math.max(0, ball.dur - ball.t)) + .2;
    predictedX = athlete2.x + athlete2.vx * value6 * timeScale;
    predictedZ = athlete2.z + athlete2.vz * value6 * timeScale * .6;
    runWeight = smoothstep(1.5, 5.5, athlete2.vx * attackSign2);
  } else if (ball.mode === ballModes.Shot) {
    const value7 = ball.dur > 0 ? smoothstep(0, .8, ball.t / ball.dur) : 1;
    predictedX = lerp(ball.x, (ball.hoop || attackSign2) * (courtDimensions.hoopX - 1.4), value7);
    predictedZ = lerp(ball.z, 0, value7);
  } else {
    if (ball.mode === ballModes.Loose) {
      predictedX += clamp(ball.vx * .3 * timeScale, -3, 3);
      predictedZ += clamp(ball.vz * .25 * timeScale, -2, 2);
    }
  }
  rig.hx = clamp(predictedX, -courtDimensions.boundX, courtDimensions.boundX);
  rig.hz = clamp(predictedZ, -courtDimensions.boundZ, courtDimensions.boundZ);
  const forwardX = rig.hx * attackSign2;
  const halfCourtWeight = playDirection ? smoothstep(-3, 1.5, forwardX) : 1;
  rig.half = damp(rig.half, halfCourtWeight, selectDampingRate(4, 6, halfCourtWeight, rig.half), dt);
  rig.running = damp(rig.running, runWeight, snap ? 1e3 : 3, dt);
  rig.lead = damp(rig.lead, lerp(.7, .85, runWeight), snap ? 1e3 : 4, dt);
  const preset = rig._mode === "baseline" ? baselinePreset : framingPresets[rig._mode];
  const inboundPass = state.phase === matchPhases.Inbound && ball.mode === ballModes.Pass;
  for (const athlete3 of state.athletes) {
    const id = athlete3.id;
    const matches = teamOf(id) === attackingTeam;
    const value8 = athlete3.x * attackSign2 - forwardX;
    const value9 = lengthXZ(athlete3.x - rig.hx, athlete3.z - rig.hz);
    const maxValue = Math.max(rig.half * (1 - .8 * smoothstep(4, 9, -value8)), smoothstep(4.5, 1.5, value9));
    let result2 = (matches ? preset.mates : preset.foes) * lerp(value8 > 0 ? 1 : .2 * smoothstep(10, 4, -value8), 1, maxValue);
    if (ball.mode === ballModes.Loose || ball.mode === ballModes.Shot) {
      result2 = Math.max(result2 * .85, smoothstep(8, 3, value9));
    }
    if (state.phase === matchPhases.Scored) {
      result2 *= .6;
    }
    result2 *= 1 - .92 * rig.stage * (matches ? 1 : smoothstep(3, 6, Math.min(value9, lengthXZ(athlete3.x - attackSign2 * courtDimensions.hoopX, athlete3.z))));
    let result3 = 0;
    if (hasHandler && ball.owner === id) {
      result2 = result3 = 1;
    } else {
      if (ball.mode === ballModes.Pass && ball.to === id) {
        result2 = 1;
      } else {
        if (ball.mode === ballModes.Shot && ball.from === id) {
          result2 = Math.max(result2, .8);
        }
      }
    }
    if (isHighBlock(athlete3) || rig.stageT > 0 && (id === rig.star || id === rig.foe)) {
      result2 = 1;
    }
    if (scene.localAthletes.includes(id)) {
      result2 = result3 = 1;
    }
    if (state.phase === matchPhases.GameOver && id === rig.star) {
      result2 = result3 = 1;
    }
    rig.want[id] = damp(rig.want[id], result2, selectDampingRate(7, inboundPass ? 14 : 5 + 7 * rig.stage, result2, rig.want[id]), dt);
    rig.must[id] = damp(rig.must[id], result3, selectDampingRate(9, inboundPass ? 14 : 5, result3, rig.must[id]), dt);
  }
  const shotInFlight = ball.mode === ballModes.Shot;
  const shotHoopSign = shotInFlight || ball.mode === ballModes.Scored && state.phaseT < .2 ? Math.sign(ball.hoop || ball.x) : 0;
  const scoredOrInbound = playDirection !== 0 && (state.phase === matchPhases.Scored || state.phase === matchPhases.Inbound);
  for (let index16 = 0; index16 < 2; index16++) {
    const value10 = index16 ? -1 : 1;
    const value11 = playDirection ? shotHoopSign ? shotHoopSign === value10 ? 1 : 0 : attackSign2 !== value10 ? 0 : rig.stage > .1 || scoredOrInbound ? 1 : smoothstep(-11, -7, forwardX) : 0;
    rig.hoops[index16] = damp(rig.hoops[index16], value11, selectDampingRate(10, 6, value11, rig.hoops[index16]), dt);
  }
  const shotWindup = hasHandler && state.athletes[ball.owner].act === athleteActions.Shot ? smoothstep(0, .3, state.athletes[ball.owner].actT) : 0;
  const actionWeight = Math.max(shotInFlight ? 1 : shotWindup, rig.stage);
  rig.feet = damp(rig.feet, actionWeight > 0 ? lerp(1, .2, shotInFlight || shotWindup > 0 ? 1 : actionWeight) : 1, snap ? 1e3 : actionWeight > 0 ? 6 : 4, dt);
  rig.n = 0;
  const athleteLeadSeconds = .3 + .24 * runWeight;
  const isBaseline = rig._mode === "baseline";
  for (const athlete4 of state.athletes) {
    const point = rig.cols[rig.n++];
    const height = scene.cfg.athletes[athlete4.id].body.height;
    const value12 = rig.must[athlete4.id];
    let result4 = clamp(athlete4.vx * athleteLeadSeconds * timeScale, -3.6, 3.6);
    let result5 = clamp(athlete4.vz * athleteLeadSeconds * timeScale, -1.6, 1.6);
    if (isBaseline) {
      const sine = Math.sin(rig.cur.yaw);
      const cosine = Math.cos(rig.cur.yaw);
      const value13 = Math.max(0, result4 * sine + result5 * cosine) * (1 - rig.stage);
      result4 -= value13 * sine;
      result5 -= value13 * cosine;
    }
    point.x = athlete4.x + result4;
    point.z = athlete4.z + result5;
    point.wide = .34 + value12 * (.7 + .16 * Math.abs(result4));
    const maxValue2 = Math.max(value12, athlete4.id === rig.star && rig.foe >= 0 ? Math.min(1, 3 * rig.stage) : 0);
    point.low = athlete4.y * .6 + (1 - rig.feet) * (1 - maxValue2) - .28 * value12;
    point.high = athlete4.y + height + .14 + Math.max(0, athlete4.vy) * .3 * timeScale + (lensIsFinishing(athlete4) ? athlete4.act === athleteActions.Dunk && dunks[athlete4.actVar]?.id === "meteor" ? 1.05 : .45 : 0);
    point.want = rig.want[athlete4.id];
    point.must = value12;
  }
  const ballColumn = rig.cols[rig.n++];
  const ballTop = (shotInFlight || ball.mode === ballModes.Pass) && ball.vy > 0 ? ball.y + ball.vy * ball.vy / (2 * gravityMetersPerSecondSquared) : lerp(ball.y, 3.6 + .155 * lengthXZ(ball.x - attackSign2 * courtDimensions.hoopX, ball.z), shotWindup);
  const ballLeadSeconds = timeScale * (ball.mode === ballModes.Loose ? .35 : ball.mode === ballModes.Pass ? clamp(ball.dur - ball.t, 0, .32) : 0);
  const predictedBallX = clamp(ball.x + ball.vx * ballLeadSeconds, -courtDimensions.boundX, courtDimensions.boundX);
  const predictedBallZ = clamp(ball.z + ball.vz * ballLeadSeconds, -courtDimensions.boundZ, courtDimensions.boundZ);
  if (ball.mode === ballModes.Pass) {
    ballColumn.x = predictedBallX;
    ballColumn.z = predictedBallZ;
    ballColumn.wide = .3;
  } else {
    ballColumn.x = (ball.x + predictedBallX) / 2;
    ballColumn.z = (ball.z + predictedBallZ) / 2;
    ballColumn.wide = .3 + Math.abs(predictedBallX - ball.x) / 2;
  }
  ballColumn.low = Math.max(0, Math.min(ball.y, 4) - .2);
  ballColumn.high = clamp(ballTop, .2, 6.6) + .22;
  ballColumn.want = ballColumn.must = state.phase === matchPhases.GameOver ? .6 : 1;
  for (let index17 = 0; index17 < 2; index17++) {
    const point2 = rig.cols[rig.n++];
    point2.x = (index17 ? -1 : 1) * (courtDimensions.hoopX + .25);
    point2.z = 0;
    point2.wide = .4;
    point2.low = 2.4;
    point2.high = 3.8;
    point2.want = rig.hoops[index17];
    point2.must = Math.max(saturate(rig.stage * 3), rig.half) * rig.hoops[index17];
  }
}

export { attackDirection, collectSubjects, trackAction }
