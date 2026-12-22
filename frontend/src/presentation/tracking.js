// Match camera — tracking. See issues 089, 094.

import { athleteActions, attackSign, ballModes, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamOf } from '../catalog/rules.js'
import { bigStepTime, dunkDecisionTime, dunks } from '../catalog/moves.js'
import { baselinePreset, dunkEmphasis, framingPresets, isHighBlock, lensIsFinishing } from './lens.js'
import { clamp, damp, lengthXZ, lerp, saturate, smoothstep } from '../match/math.js'

function trackAction(rig, dt, scene, snap) {
  const state = scene.view;
  const athlete = state.ball.mode === ballModes.Held ? state.athletes[state.ball.owner] : null;
  if (athlete?.act === athleteActions.Dunk && athlete.actT < dunkDecisionTime && (athlete.big ?? 0) > 2.5 * bigStepTime) {
    rig.play(dunkEmphasis[Math.round(athlete.big / bigStepTime) - 3], dunkDecisionTime - athlete.actT + .05, athlete.id);
  }
  for (const athlete2 of state.athletes) {
    if (isHighBlock(athlete2) && rig.stageT < .1) {
      rig.play(.7, .1, athlete2.id, athlete ? athlete.id : -1, .5);
    }
  }
  if (athlete && lensIsFinishing(athlete) && athlete.actK === 0 && rig.stageT > 0) {
    rig.stageT = Math.max(rig.stageT, .2);
  }
  rig.stageT = Math.max(0, rig.stageT - dt);
  rig.nightT = Math.max(0, rig.nightT - dt);
  rig.hitT = Math.max(0, rig.hitT - dt);
  const value4 = rig._mode === "baseline" ? .5 : framingPresets[rig._mode].drama;
  const matches = rig.stageT > 0;
  const matches2 = rig.foe >= 0;
  rig.stage = snap ? 0 : damp(rig.stage, matches ? rig.stageK * value4 : 0, matches ? matches2 ? 11 : 7 : matches2 ? 5 : 8, dt);
  rig.night = snap ? 0 : damp(rig.night, rig.nightT > 0 ? value4 : 0, 5, dt);
  rig.ring = rig.stage < .02 ? rig.ringK : damp(rig.ring, rig.ringK, 8, dt);
  if (snap) {
    rig.hit.set(0);
  } else {
    rig.hit.to(rig.hitT > 0 ? value4 : 0, rig.hitT > 0 ? 15 : 7, dt);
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
  const value4 = state.slow || 1;
  const apply3 = (x, y, z, w) => snap ? 1e3 : z > w ? x : y;
  const dir = attackDirection(rig, scene);
  if (dir) {
    rig.dir = dir;
  }
  rig.lean = snap ? dir : damp(rig.lean, dir, 9, dt);
  const dir2 = rig.dir;
  const value5 = ball.mode === ballModes.Held && ball.owner >= 0;
  const value6 = value5 ? teamOf(ball.owner) : ball.mode === ballModes.Pass && ball.from >= 0 ? teamOf(ball.from) : state.poss;
  let result2 = ball.x;
  let result3 = ball.z;
  let result4 = 0;
  if (value5) {
    const athlete = state.athletes[ball.owner];
    result4 = smoothstep(1.5, 5.5, athlete.vx * dir2);
    const value7 = lerp(.3, .66, result4) * value4;
    result2 = athlete.x + athlete.vx * value7;
    result3 = athlete.z + athlete.vz * value7 * .6;
    if (lensIsFinishing(athlete)) {
      const value8 = smoothstep(.05, .6, athlete.actT);
      result2 = lerp(result2, dir2 * (courtDimensions.hoopX - .7), value8);
      result3 = lerp(result3, 0, value8);
    }
  } else if (ball.mode === ballModes.Pass && ball.to >= 0) {
    const athlete2 = state.athletes[ball.to];
    const value9 = Math.min(.6, Math.max(0, ball.dur - ball.t)) + .2;
    result2 = athlete2.x + athlete2.vx * value9 * value4;
    result3 = athlete2.z + athlete2.vz * value9 * value4 * .6;
    result4 = smoothstep(1.5, 5.5, athlete2.vx * dir2);
  } else if (ball.mode === ballModes.Shot) {
    const value10 = ball.dur > 0 ? smoothstep(0, .8, ball.t / ball.dur) : 1;
    result2 = lerp(ball.x, (ball.hoop || dir2) * (courtDimensions.hoopX - 1.4), value10);
    result3 = lerp(ball.z, 0, value10);
  } else {
    if (ball.mode === ballModes.Loose) {
      result2 += clamp(ball.vx * .3 * value4, -3, 3);
      result3 += clamp(ball.vz * .25 * value4, -2, 2);
    }
  }
  rig.hx = clamp(result2, -courtDimensions.boundX, courtDimensions.boundX);
  rig.hz = clamp(result3, -courtDimensions.boundZ, courtDimensions.boundZ);
  const value11 = rig.hx * dir2;
  const value12 = dir ? smoothstep(-3, 1.5, value11) : 1;
  rig.half = damp(rig.half, value12, apply3(4, 6, value12, rig.half), dt);
  rig.running = damp(rig.running, result4, snap ? 1e3 : 3, dt);
  rig.lead = damp(rig.lead, lerp(.7, .85, result4), snap ? 1e3 : 4, dt);
  const value13 = rig._mode === "baseline" ? baselinePreset : framingPresets[rig._mode];
  const value14 = state.phase === matchPhases.Inbound && ball.mode === ballModes.Pass;
  for (const athlete3 of state.athletes) {
    const id = athlete3.id;
    const matches = teamOf(id) === value6;
    const value15 = athlete3.x * dir2 - value11;
    const value16 = lengthXZ(athlete3.x - rig.hx, athlete3.z - rig.hz);
    const maxValue = Math.max(rig.half * (1 - .8 * smoothstep(4, 9, -value15)), smoothstep(4.5, 1.5, value16));
    let result5 = (matches ? value13.mates : value13.foes) * lerp(value15 > 0 ? 1 : .2 * smoothstep(10, 4, -value15), 1, maxValue);
    if (ball.mode === ballModes.Loose || ball.mode === ballModes.Shot) {
      result5 = Math.max(result5 * .85, smoothstep(8, 3, value16));
    }
    if (state.phase === matchPhases.Scored) {
      result5 *= .6;
    }
    result5 *= 1 - .92 * rig.stage * (matches ? 1 : smoothstep(3, 6, Math.min(value16, lengthXZ(athlete3.x - dir2 * courtDimensions.hoopX, athlete3.z))));
    let result6 = 0;
    if (value5 && ball.owner === id) {
      result5 = result6 = 1;
    } else {
      if (ball.mode === ballModes.Pass && ball.to === id) {
        result5 = 1;
      } else {
        if (ball.mode === ballModes.Shot && ball.from === id) {
          result5 = Math.max(result5, .8);
        }
      }
    }
    if (isHighBlock(athlete3) || rig.stageT > 0 && (id === rig.star || id === rig.foe)) {
      result5 = 1;
    }
    if (scene.localAthletes.includes(id)) {
      result5 = result6 = 1;
    }
    if (state.phase === matchPhases.GameOver && id === rig.star) {
      result5 = result6 = 1;
    }
    rig.want[id] = damp(rig.want[id], result5, apply3(7, value14 ? 14 : 5 + 7 * rig.stage, result5, rig.want[id]), dt);
    rig.must[id] = damp(rig.must[id], result6, apply3(9, value14 ? 14 : 5, result6, rig.must[id]), dt);
  }
  const matches2 = ball.mode === ballModes.Shot;
  const value17 = matches2 || ball.mode === ballModes.Scored && state.phaseT < .2 ? Math.sign(ball.hoop || ball.x) : 0;
  const value18 = dir !== 0 && (state.phase === matchPhases.Scored || state.phase === matchPhases.Inbound);
  for (let index16 = 0; index16 < 2; index16++) {
    const value19 = index16 ? -1 : 1;
    const value20 = dir ? value17 ? value17 === value19 ? 1 : 0 : dir2 !== value19 ? 0 : rig.stage > .1 || value18 ? 1 : smoothstep(-11, -7, value11) : 0;
    rig.hoops[index16] = damp(rig.hoops[index16], value20, apply3(10, 6, value20, rig.hoops[index16]), dt);
  }
  const value21 = value5 && state.athletes[ball.owner].act === athleteActions.Shot ? smoothstep(0, .3, state.athletes[ball.owner].actT) : 0;
  const maxValue2 = Math.max(matches2 ? 1 : value21, rig.stage);
  rig.feet = damp(rig.feet, maxValue2 > 0 ? lerp(1, .2, matches2 || value21 > 0 ? 1 : maxValue2) : 1, snap ? 1e3 : maxValue2 > 0 ? 6 : 4, dt);
  rig.n = 0;
  const value22 = .3 + .24 * result4;
  const matches3 = rig._mode === "baseline";
  for (const athlete4 of state.athletes) {
    const point = rig.cols[rig.n++];
    const height = scene.cfg.athletes[athlete4.id].body.height;
    const value23 = rig.must[athlete4.id];
    let result7 = clamp(athlete4.vx * value22 * value4, -3.6, 3.6);
    let result8 = clamp(athlete4.vz * value22 * value4, -1.6, 1.6);
    if (matches3) {
      const sine = Math.sin(rig.cur.yaw);
      const cosine = Math.cos(rig.cur.yaw);
      const value24 = Math.max(0, result7 * sine + result8 * cosine) * (1 - rig.stage);
      result7 -= value24 * sine;
      result8 -= value24 * cosine;
    }
    point.x = athlete4.x + result7;
    point.z = athlete4.z + result8;
    point.wide = .34 + value23 * (.7 + .16 * Math.abs(result7));
    const maxValue3 = Math.max(value23, athlete4.id === rig.star && rig.foe >= 0 ? Math.min(1, 3 * rig.stage) : 0);
    point.low = athlete4.y * .6 + (1 - rig.feet) * (1 - maxValue3) - .28 * value23;
    point.high = athlete4.y + height + .14 + Math.max(0, athlete4.vy) * .3 * value4 + (lensIsFinishing(athlete4) ? athlete4.act === athleteActions.Dunk && dunks[athlete4.actVar]?.id === "meteor" ? 1.05 : .45 : 0);
    point.want = rig.want[athlete4.id];
    point.must = value23;
  }
  const point2 = rig.cols[rig.n++];
  const value25 = (matches2 || ball.mode === ballModes.Pass) && ball.vy > 0 ? ball.y + ball.vy * ball.vy / (2 * gravityMetersPerSecondSquared) : lerp(ball.y, 3.6 + .155 * lengthXZ(ball.x - dir2 * courtDimensions.hoopX, ball.z), value21);
  const value26 = value4 * (ball.mode === ballModes.Loose ? .35 : ball.mode === ballModes.Pass ? clamp(ball.dur - ball.t, 0, .32) : 0);
  const value27 = clamp(ball.x + ball.vx * value26, -courtDimensions.boundX, courtDimensions.boundX);
  const value28 = clamp(ball.z + ball.vz * value26, -courtDimensions.boundZ, courtDimensions.boundZ);
  if (ball.mode === ballModes.Pass) {
    point2.x = value27;
    point2.z = value28;
    point2.wide = .3;
  } else {
    point2.x = (ball.x + value27) / 2;
    point2.z = (ball.z + value28) / 2;
    point2.wide = .3 + Math.abs(value27 - ball.x) / 2;
  }
  point2.low = Math.max(0, Math.min(ball.y, 4) - .2);
  point2.high = clamp(value25, .2, 6.6) + .22;
  point2.want = point2.must = state.phase === matchPhases.GameOver ? .6 : 1;
  for (let index17 = 0; index17 < 2; index17++) {
    const point3 = rig.cols[rig.n++];
    point3.x = (index17 ? -1 : 1) * (courtDimensions.hoopX + .25);
    point3.z = 0;
    point3.wide = .4;
    point3.low = 2.4;
    point3.high = 3.8;
    point3.want = rig.hoops[index17];
    point3.must = Math.max(saturate(rig.stage * 3), rig.half) * rig.hoops[index17];
  }
}

export { attackDirection, collectSubjects, trackAction }
