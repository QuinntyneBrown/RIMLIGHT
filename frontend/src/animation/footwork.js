// Athlete animation — footwork. See issues 071.

import { blendQuaternion, copyQuaternion, dampingFactor, decaySpring, freeWeight, hipY, motionClamp, motionLerp, motionSmoothstep, motionUnit, multiplyQuaternion, pelvisPitch, pelvisYaw, rotateVector, signedAngle, smoothMax, toRadians, writeQuaternion } from '../motion/decoder.js'
import { footBrake, footTurnRate, landingBlendTime, legExtensionLimit, legSlack, maxFootSpeed, parametersWrapDegrees, sagCompression, sagRecovery, strideAtSpeed, strideProfile, walkingSag } from './parameters.js'
import { smoothPoseVector } from './inertia.js'

function poseLegs(animator, athlete, dt, mode, move, time, mirror, airborne, floorY) {
  const athlete2 = animator.wish;
  const value4 = animator.m;
  const solver = animator.solver;
  const fin = animator.fin;
  const unit = solver.unit;
  const style = animator.style;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  const value5 = signedAngle(fin[pelvisYaw] * toRadians);
  athlete2.x = athlete.x;
  athlete2.z = athlete.z;
  athlete2.yaw = athlete.yaw;
  athlete2.vx = animator.vx;
  athlete2.vz = animator.vz;
  athlete2.speed = value4.speed;
  athlete2.dt = dt;
  athlete2.pelvis = move ? value5 : animator.pelvis + animator.behind[0];
  const value6 = athlete.yaw + animator.pelvis + animator.behind[0] + pelvisSpin(animator, mode === "tape" && animator.tape.on && animator.tape.acts, dt);
  athlete2.spin = animator.fresh ? 0 : athlete2.spin + (motionClamp(signedAngle(value6 - athlete2.facing) / Math.max(dt, .001), -14, 14) - athlete2.spin) * dampingFactor(40, dt);
  athlete2.facing = value6;
  const way = value4.way;
  const command = value4.drive;
  const drift = command.drift;
  const stance = value4.stance;
  const value7 = (style.width - 1) * 7;
  const value8 = value4.ball ? animator.dribble.shoes(animator.places, value4) : 0;
  const value9 = value5 * .85 * (1 - value8);
  const cosine2 = Math.cos(value9);
  const sine2 = Math.sin(value9);
  const value10 = value4.ball ? animator.places : value4.shoes;
  const value11 = value4.flip ? -1 : 1;
  for (let index16 = 0; index16 < 2; index16++) {
    const value12 = value4.flip ? 1 - index16 : index16;
    const value13 = value12 ? -1 : 1;
    const value14 = value12 * 4;
    let result2 = value10[value14] + (value4.ball ? 0 : value13 * value7);
    let result3 = value10[value14 + 1];
    let result4 = value10[value14 + 2];
    let result5 = value10[value14 + 3];
    if (value4.ball) {
      result2 *= motionLerp(style.width, 1, .4 * value8);
    } else {
      const maxValue = Math.max(stance, value4.wide);
      result2 = motionLerp(result2, value13 * 17.5 * style.width, maxValue);
      result3 = motionLerp(result3, value13 * 4.5, maxValue);
      result4 = motionLerp(result4, 17, maxValue);
      result5 *= 1 - maxValue;
    }
    if (value4.box > 0) {
      result2 = motionLerp(result2, value13 * 15, value4.box);
    }
    result2 *= unit * value11;
    result3 *= unit;
    athlete2.nx[index16] = result2 * cosine2 + result3 * sine2;
    athlete2.nz[index16] = -result2 * sine2 + result3 * cosine2;
    athlete2.nyaw[index16] = value9 + (index16 ? -1 : 1) * result4 * toRadians;
    athlete2.nheel[index16] = result5 * toRadians;
  }
  athlete2.patience = motionLerp(motionLerp(.2, .12, value4.oppNear), .09, stance) + .3 * motionSmoothstep(.42, .18, command.rest);
  athlete2.quick = value4.ball ? 1.1 : motionLerp(.9, 1.35, Math.max(value4.oppNear, stance));
  athlete2.load = value4.ball ? 0 : value4.load * value11;
  animator.jostle.stagger(athlete2);
  const speed = value4.speed;
  const magnitude = Math.sqrt(.88 / solver.legLen);
  const ratio = solver.legLen / .88;
  const value15 = stance * (1 - motionSmoothstep(4.6, 6, speed));
  const value16 = command.launch * (1 - value15);
  const value17 = animator.backing ? motionSmoothstep(.6, 2, speed) : 0;
  const value18 = (1 - value15) * (1 - value17);
  const value19 = way.strict * value18;
  athlete2.duty = motionClamp(strideAtSpeed(speed, strideProfile.duty) * motionLerp(1, way.ground, value18), .2, .68);
  athlete2.cadence = strideAtSpeed(speed, strideProfile.cadence) * magnitude * motionLerp(1, way.step, value18) * (1 + .075 * drift.step);
  athlete2.cadence = motionLerp(athlete2.cadence, Math.max(athlete2.cadence, 2.3 * magnitude), Math.max(value16, motionSmoothstep(6, 14, command.along) * (1 - value15)));
  athlete2.duty = motionLerp(athlete2.duty, .42, Math.max(value16, motionSmoothstep(6, 14, command.along) * (1 - value15)));
  const maxValue2 = Math.max(1, speed * athlete2.duty / (athlete2.cadence * 1.08 * solver.legLen));
  const magnitude2 = Math.sqrt(maxValue2);
  athlete2.duty /= magnitude2;
  athlete2.cadence *= magnitude2;
  if (value19 > 0) {
    const value20 = motionLerp(.53, .38, motionSmoothstep(5.2, 8, speed));
    athlete2.duty = motionLerp(athlete2.duty, Math.max(athlete2.duty, value20), value19);
    athlete2.cadence = motionLerp(athlete2.cadence, Math.max(athlete2.cadence, speed * value20 / (1.12 * solver.legLen)), value19);
  }
  athlete2.cadence = motionLerp(athlete2.cadence, 1.2 + .36 * speed, value15) * style.tempo * motionLerp(1, 1.12, value17);
  athlete2.duty = value4.duty = motionLerp(athlete2.duty, motionLerp(.54, .42, motionSmoothstep(1.2, 3.2, speed)), value15);
  const value21 = motionClamp(command.along / 19, -1, 1);
  athlete2.ahead = motionClamp(strideAtSpeed(speed, strideProfile.ahead) - Math.max(value21, value16) * .25 + Math.max(0, -value21) * .2, .1, .72) + .08 * value15;
  athlete2.leg = solver.legLen;
  athlete2.reach = solver.legLen * .48;
  const value22 = solver.P[1] - solver.d.hipDrop - solver.d.ankleH - solver.d.toeFwd * .5;
  const value23 = solver.legLen * .985;
  athlete2.trail = Math.sqrt(Math.max(.04, value23 * value23 - value22 * value22)) + solver.d.toeFwd * .5;
  const value24 = motionClamp(speed * athlete2.duty / athlete2.cadence * (1 - athlete2.ahead) / (athlete2.trail * .94), 1, 1.6);
  athlete2.tight = animator.fresh ? value24 : athlete2.tight + (value24 - athlete2.tight) * dampingFactor(value24 > athlete2.tight ? 12 : 3, dt);
  athlete2.duty /= Math.sqrt(athlete2.tight);
  athlete2.cadence *= Math.sqrt(athlete2.tight);
  athlete2.width = motionLerp(strideAtSpeed(speed, strideProfile.width) * style.width + way.track + .7 * drift.track, 16, value15) * unit;
  athlete2.toeOut = motionLerp(strideAtSpeed(speed, strideProfile.toeOut) + way.toe * toRadians * value18, .24, value15);
  const value25 = speed > .3 ? (animator.vx * cosine - animator.vz * sine) / speed : 0;
  athlete2.slide = value15;
  athlete2.offset = .5 + .04 * way.limp * value11 * value18 - .07 * value25 * value15;
  for (let index17 = 0; index17 < 2; index17++) {
    const maxValue3 = Math.max(0, (index17 ? -1 : 1) * value11 * way.limp);
    const value26 = .24 * drift.heel * (index17 ? -1 : 1) + .1 * drift.step;
    athlete2.heel[index17] = motionLerp(motionLerp(strideAtSpeed(speed, strideProfile.heel) * way.heel * (1 + value26) * (1 - .45 * maxValue3) * (1 - .45 * value16), .08, value17), .05, value15) * ratio;
    athlete2.knee[index17] = motionLerp(motionLerp(Math.max(0, strideAtSpeed(speed, strideProfile.knee) + (way.knee - 1) * strideAtSpeed(speed, strideProfile.extra)) * (1 - .6 * value26) * (1 - .3 * maxValue3) * (1 + .3 * value16), .03, value17), .01, value15) * ratio;
  }
  athlete2.kickPitch = motionLerp(motionLerp(strideAtSpeed(speed, strideProfile.kickPitch) * motionLerp(1, way.heel, .4) * (1 - .3 * value16), .75, value17), .3, value15);
  athlete2.offPitch = motionLerp(motionLerp(strideAtSpeed(speed, strideProfile.offPitch), .12, value17), .3, value15);
  athlete2.strike = motionLerp(motionLerp((strideAtSpeed(speed, strideProfile.strike) + way.strike) * motionSmoothstep(-19, -10, fin[hipY]), .34, value17), .05, value15);
  const value27 = Math.tan(animator.lean[0] * toRadians) * .2;
  const value28 = Math.tan(animator.lean[1] * toRadians) * .72;
  const distance = Math.hypot(command.ax, command.az);
  athlete2.leanX = (sine * value27 + cosine * value28) * solver.d.hipsY;
  athlete2.leanZ = (cosine * value27 - sine * value28) * solver.d.hipsY;
  athlete2.ax = command.ax;
  athlete2.az = command.az;
  athlete2.plant = animator.gaiting ? Math.abs(command.cut) * (1 - value15) : 0;
  athlete2.outside = command.cut > 0 == sine * animator.vx + cosine * animator.vz >= 0 ? 1 : 0;
  const value29 = distance > 1 ? .36 * solver.legLen / distance : 0;
  athlete2.propX = command.ax * value29;
  athlete2.propZ = command.az * value29;
  athlete2.tape = animator.tape;
  athlete2.kick = value4.tall;
  athlete2.knees = motionLerp(1, motionClamp(way.knee, .5, 1.5), .4 * value4.own);
  athlete2.heels = motionLerp(1, motionClamp(way.heel, .5, 1.4), .4 * value4.own);
  athlete2.scale = solver.rise;
  athlete2.toe = solver.d.toeFwd;
  athlete2.hip = solver.d.hipsY;
  {
    const lacks = animator.tape.lacks;
    const ratio2 = .9 * athlete2.hip * athlete2.hip / 9.81;
    const value30 = (.36 + .25 * animator.halt.back) * athlete2.hip;
    const value31 = Math.hypot(lacks[0], lacks[1]) * ratio2;
    const value32 = animator.tape.on && value31 > 1e-6 ? -value30 * Math.tanh(value31 / value30) * ratio2 / value31 : 0;
    const sine3 = Math.sin(value6);
    const cosine3 = Math.cos(value6);
    athlete2.offX = (lacks[1] * cosine3 + lacks[0] * sine3) * value32;
    athlete2.offZ = (lacks[0] * cosine3 - lacks[1] * sine3) * value32;
  }
  if (animator.tape.on || animator.tape.ended) {
    command.halt = -1;
  }
  athlete2.cross = Math.sin(value4.time * 2.7 + style.seed * 40) > 0;
  athlete2.stop = command.kind;
  athlete2.brake = motionClamp(-command.along, 15, 42);
  if (command.halt >= 0 && (mode === "gait" || mode === "stand")) {
    if (animator.feet.mode === "halt" && animator.feet.done && speed < .4) {
      command.halt = -1;
    } else {
      mode = "halt";
    }
  }
  const value33 = mode === "air" && animator.feet.mode !== "air" && !animator.fresh;
  for (let index18 = 0; index18 < 2; index18++) {
    solver.hip(index18);
    const value34 = hipWorldX(animator, index18);
    const value35 = hipWorldZ(animator, index18);
    athlete2.jx[index18] = athlete.x + value34 * cosine + value35 * sine;
    athlete2.jz[index18] = athlete.z - value34 * sine + value35 * cosine;
    athlete2.jy[index18] = solver.P[(index18 ? 21 : 17) * 3 + 1] - floorY;
  }
  animator.trailing = mode === "air" && !animator.fresh ? (value33 ? 1 : animator.trailing) * Math.exp(-24 * dt) : 0;
  const value36 = animator.trailing > .001 ? animator.trailing * (1 - Math.log(animator.trailing)) : 0;
  animator.feet.update(mode, athlete2, move?.steps ? animator.steps : null, time, mirror, unit);
  const value37 = (mode === "tape" ? 1 : 1 - airborne) * motionSmoothstep(.5, 0, fin[freeWeight]);
  const value38 = mode === "gait" ? strideAtSpeed(speed, strideProfile.thigh) * motionLerp(1, way.knee, .45) + 12 * value16 : 108;
  athlete2.thigh = animator.fresh ? value38 : athlete2.thigh + (value38 - athlete2.thigh) * dampingFactor(16, dt);
  const value39 = Math.min(athlete2.thigh, 134 - fin[pelvisPitch]) * toRadians;
  const value40 = mode === "air" && animator.falls > .5 && animator.tape.on && fin[freeWeight] < .02 && !(animator.floored > 0) ? motionUnit(1 - (Math.sqrt(animator.falls * animator.falls + 44 * athlete.y) - animator.falls) / (22 * landingBlendTime)) : 0;
  let drop = 0;
  for (let index19 = 0; index19 < 2; index19++) {
    const point = animator.feet.f[index19];
    const point2 = solver.foot[index19];
    const value41 = signedAngle(athlete.yaw + fin[pelvisYaw] * toRadians - point.yaw);
    const value42 = point.down ? .95 : motionLerp(.95, .6, motionSmoothstep(0, .3, point.u) * motionSmoothstep(.9, .6, point.u));
    if (point.down && mode !== "air" && Math.abs(value41) > value42) {
      const value43 = point.shown < -.03 ? -solver.heelBack : solver.d.toeFwd;
      const value44 = point.x + Math.sin(point.yaw) * value43;
      const value45 = point.z + Math.cos(point.yaw) * value43;
      point.yaw += Math.sign(value41) * Math.min(Math.abs(value41) - value42, footTurnRate * dt);
      point.x = value44 - Math.sin(point.yaw) * value43;
      point.z = value45 - Math.cos(point.yaw) * value43;
      point.pitch = Math.max(point.pitch, Math.min(.4, point.pitch + dt * 6));
    }
    const point3 = animator.stood[index19];
    if (value33) {
      point3.x = point2.x;
      point3.y = point2.y;
      point3.z = point2.z;
      point3.px = point2.px;
      point3.py = point2.py;
      point3.pz = point2.pz;
      copyQuaternion(point3.q, 0, point2.q, 0);
    }
    solver.legPose(index19, fin);
    if (value36 > .01) {
      if (value33) {
        point3.x -= point2.x;
        point3.y -= point2.y;
        point3.z -= point2.z;
      }
      point2.x += point3.x * value36;
      point2.y += point3.y * value36;
      point2.z += point3.z * value36;
      point2.px = motionLerp(point2.px, point3.px, value36);
      point2.py = motionLerp(point2.py, point3.py, value36);
      point2.pz = motionLerp(point2.pz, point3.pz, value36);
      blendQuaternion(point2.q, 0, point2.q, 0, point3.q, 0, value36);
    }
    if (value40 > 0) {
      const value46 = animator.feet.reach(index19, athlete2, animator.tape);
      const distance2 = Math.hypot(value46[0], value46[1]);
      const value47 = value40 * value40 * (3 - 2 * value40 + motionClamp(.5 * landingBlendTime / Math.max(.05, animator.tape.half[index19]), 0, 1.2) * (1 - value40)) * Math.min(1, .5 * solver.legLen / Math.max(1e-6, distance2));
      point2.x += (value46[0] * cosine - value46[1] * sine) * value47;
      point2.z += (value46[0] * sine + value46[1] * cosine) * value47;
      const value48 = point2.x - hipWorldX(animator, index19);
      const value49 = point2.y - solver.P[(index19 ? 21 : 17) * 3 + 1];
      const value50 = point2.z - hipWorldZ(animator, index19);
      const magnitude3 = Math.sqrt(value48 * value48 + value49 * value49 + value50 * value50);
      const value51 = smoothMax(-magnitude3, -.97 * solver.legLen, .03);
      const value52 = -value49 - Math.sqrt(Math.max(.01, value51 * value51 - value48 * value48 - value50 * value50));
      if (value52 > 0) {
        point2.y += value52 * motionSmoothstep(0, .3, value40);
      }
    }
    let result6 = .12;
    let enabled2 = false;
    if (value37 > .001 && mode !== "air") {
      const dx = point.x - athlete.x;
      const dz = point.z - athlete.z;
      const value53 = dx * cosine - dz * sine;
      const value54 = dx * sine + dz * cosine;
      const value55 = signedAngle(point.yaw - athlete.yaw + (point.down ? 0 : value41 - motionClamp(value41, -value42, value42)));
      let pitch = point.pitch;
      solver.footOn(index19, value53, floorY + point.lift, value54, value55, pitch, 0, point2, value37);
      const value56 = value5 + signedAngle(value55 - value5) * .62 + (index19 ? -.1 : .1);
      if (!point.down) {
        const value57 = point2.x - hipWorldX(animator, index19);
        const value58 = point2.z - hipWorldZ(animator, index19);
        const value59 = solver.P[(index19 ? 21 : 17) * 3 + 1];
        const value60 = solver.legLen * .44;
        const shin = solver.d.shin;
        const value61 = value57 * Math.sin(value56) + value58 * Math.cos(value56) - solver.d.thigh * Math.sin(value39);
        const value62 = 1 + .32 * athlete2.kick;
        let result7 = value59 - Math.sqrt(Math.max(0, value60 * value60 - (value57 * value57 + value58 * value58) / (value62 * value62)));
        if (value61 > -shin) {
          result7 = Math.min(result7, value59 - solver.d.thigh * Math.cos(value39) - Math.sqrt(Math.max(0, shin * shin - value61 * value61)));
        }
        point2.y = Math.max(-smoothMax(-point2.y, -result7, .06), Math.min(point2.y, floorY + solver.d.ankleH + .03));
        if (mode === "gait") {
          const value63 = point2.y - value59;
          const magnitude4 = Math.sqrt(value57 * value57 + value63 * value63 + value58 * value58);
          const value64 = solver.legLen * motionLerp(.984, .86, motionSmoothstep(0, .3, point.u) * motionSmoothstep(.85, .55, point.u));
          const ratio3 = -smoothMax(-magnitude4, -value64, .03) / magnitude4;
          if (ratio3 < 1) {
            point2.x += value57 * (ratio3 - 1);
            point2.y += value63 * (ratio3 - 1);
            point2.z += value58 * (ratio3 - 1);
          }
        }
        if (point.fold === point.fold && dt > 1e-4 && (mode !== "script" || Math.abs(point.want - point.bend) > .1)) {
          const thigh = solver.d.thigh;
          const shin2 = solver.d.shin;
          const value65 = point2.x - hipWorldX(animator, index19);
          const value66 = point2.y - value59;
          const value67 = point2.z - hipWorldZ(animator, index19);
          const magnitude5 = Math.sqrt(value65 * value65 + value66 * value66 + value67 * value67);
          const value68 = legExtensionLimit * (thigh + shin2);
          const value69 = Math.acos(motionClamp((value68 * value68 - thigh * thigh - shin2 * shin2) / (2 * thigh * shin2), -1, 1));
          const value70 = -smoothMax(-magnitude5, -value68, .02);
          const maxValue4 = Math.max(value69, Math.acos(motionClamp((value70 * value70 - thigh * thigh - shin2 * shin2) / (2 * thigh * shin2), -1, 1)));
          const value71 = motionClamp(point.want === point.want ? (maxValue4 - point.want) / dt : point.fold, -16, 16);
          const value72 = motionSmoothstep(.35, .85, point.u);
          const value73 = (750 + (mode === "tape" ? 300 : 1500) * value72) * dt;
          const value74 = motionClamp(value71 + (26 + 34 * value72) * (maxValue4 - point.bend - value71 * dt), point.fold - value73, point.fold + value73);
          const value75 = motionClamp(point.bend + value74 * dt, value69, 2.4);
          const value76 = (Math.sqrt(thigh * thigh + shin2 * shin2 + 2 * thigh * shin2 * Math.cos(value75)) / magnitude5 - 1) * motionSmoothstep(.95, .7, point.u);
          point2.x += value65 * value76;
          point2.y += value66 * value76;
          point2.z += value67 * value76;
          point.want = maxValue4;
          animator.kneeAt[index19] = value75;
          animator.kneeV[index19] = value74;
        } else {
          point.want = NaN;
        }
      }
      const value77 = value37 * (mode === "tape" ? .45 : 1);
      point2.px = motionLerp(point2.px, Math.sin(value56), value77);
      point2.py = motionLerp(point2.py, .12, value77);
      point2.pz = motionLerp(point2.pz, Math.cos(value56), value77);
      if (point.down) {
        solver.hip(index19);
        if (mode === "tape") {
          const value78 = hipWorldX(animator, index19) - point2.x;
          const value79 = solver.P[(index19 ? 21 : 17) * 3 + 1] - point2.y;
          const value80 = hipWorldZ(animator, index19) - point2.z;
          const value81 = legExtensionLimit * solver.legLen;
          const value82 = smoothMax(Math.sqrt(value78 * value78 + value79 * value79 + value80 * value80) - value81 + legSlack[0] * solver.legLen, 0, legSlack[1] * solver.legLen) * motionSmoothstep(0, .2, value78 * Math.sin(value55) + value80 * Math.cos(value55));
          const minValue = Math.min(1.1, value82 / (.8 * solver.d.toeFwd), animator.heels[index19] + motionClamp((point.tip || 0) + 700 * dt, 3, 26) * dt);
          if (minValue > pitch) {
            pitch = point.pitch = minValue;
            solver.footOn(index19, dx * cosine - dz * sine, floorY, dx * sine + dz * cosine, value55, pitch, 0, point2, value37);
          }
        }
        const value83 = legOverreach(animator, index19);
        point.tug = false;
        if (value83 > 0) {
          const value84 = -((point2.x - hipWorldX(animator, index19)) * Math.sin(value55) + (point2.z - hipWorldZ(animator, index19)) * Math.cos(value55));
          const value85 = motionSmoothstep(-.05, .12, value84);
          if (value85 > 0) {
            pitch = point.pitch = Math.max(Math.min(pitch, 1), Math.min(1, animator.heels[index19] + motionClamp((point.tip || 0) + 700 * dt, 6, 26) * dt, pitch + Math.asin(motionUnit(value83 / solver.d.toeFwd)) * value85 * .6));
            solver.footOn(index19, value53, floorY, value54, value55, pitch, 0, point2, value37);
          }
          const value86 = solver.d.H * (mode === "tape" || mode === "gait" ? walkingSag : .075);
          const value87 = legOverreach(animator, index19) - value86;
          point.tug = value87 > -.02 || mode === "tape" && pitch > .8;
          if (value87 > 0) {
            const value88 = hipWorldX(animator, index19) - point2.x;
            const value89 = hipWorldZ(animator, index19) - point2.z;
            const value90 = Math.hypot(value88, value89) || 1;
            const value91 = solver.P[(index19 ? 21 : 17) * 3 + 1] - value86 - point2.y;
            const value92 = solver.legLen * .985;
            const ratio4 = Math.max(0, value90 - Math.sqrt(Math.max(4e-4, value92 * value92 - value91 * value91))) / value90;
            point.x += (value88 * cosine + value89 * sine) * ratio4;
            point.z += (value89 * cosine - value88 * sine) * ratio4;
            point2.x += value88 * ratio4;
            point2.z += value89 * ratio4;
          }
          drop = Math.max(drop, Math.min(legOverreach(animator, index19), value86) * value37);
          if (point.tug && mode === "tape") {
            animator.tape.release(index19);
            if (!animator.feet.f[1 - index19].down) {
              animator.tape.hurry = .45;
            }
          }
        }
        if (!point.tug && mode === "tape" && !animator.tape.acts) {
          const value93 = hipWorldX(animator, index19) - point2.x;
          const value94 = solver.P[(index19 ? 21 : 17) * 3 + 1] - point2.y;
          const value95 = hipWorldZ(animator, index19) - point2.z;
          const magnitude6 = Math.sqrt(value93 * value93 + value94 * value94 + value95 * value95);
          const ratio5 = ((animator.vx * cosine - animator.vz * sine) * value93 + (animator.vx * sine + animator.vz * cosine) * value95) / magnitude6;
          if (ratio5 > 1 && (value83 > 0 || magnitude6 + ratio5 * ratio5 / (2 * footBrake) + .4 * ratio5 * dt > legExtensionLimit * solver.legLen)) {
            animator.tape.release(index19);
          }
        }
      }
      if ((point.down || mode === "tape" && point.u < .4) && value37 >= 1) {
        const value96 = point2.x;
        const value97 = point2.z;
        const value98 = animator.edged[index19] = animator.fresh ? 1 : motionClamp(point.down ? motionSmoothstep(-.02, .08, point.since) : motionSmoothstep(.4, .05, point.u), animator.edged[index19] - 14 * dt, animator.edged[index19] + 14 * dt);
        copyQuaternion(animator.t, 0, point2.q, 0);
        if (solver.edge(index19, point2)) {
          point2.x = motionLerp(value96, point2.x, value98);
          point2.z = motionLerp(value97, point2.z, value98);
          blendQuaternion(point2.q, 0, animator.t, 0, point2.q, 0, value98);
          point2.y += Math.max(0, solver.sole(point2, floorY, true));
          if (point.down) {
            rotateVector(animator.t, 0, point2.q, 0, 0, 0, 1);
            point.shown = Math.atan2(-animator.t[1], Math.hypot(animator.t[0], animator.t[2]));
            enabled2 = true;
          }
        }
      } else {
        animator.edged[index19] = 0;
      }
      if (point.down) {
        result6 = motionLerp(result6, motionClamp(pitch, 0, .95), value37);
      }
    }
    if (!point.down && mode !== "air") {
      const value99 = mode === "gait" ? value37 * motionSmoothstep(0, .25, point.u) * motionSmoothstep(1, .7, point.u) * motionSmoothstep(.04, .17, point.lift) : 0;
      const value100 = animator.t;
      const value101 = point.hang = animator.fresh ? value99 : motionClamp(value99, point.hang - 14 * dt, point.hang + 10 * dt);
      const value102 = .5 * (motionLerp(.5, -.1, motionSmoothstep(.15, .7, point.u)) + .35 * motionClamp(value4.way.strike, -.2, .4));
      const value103 = point.droop = value101 > .001 ? motionClamp(value102, point.droop - 4.5 * dt, point.droop + 4.5 * dt) : value102;
      if (value101 > .001) {
        solver.legSolve(index19, 1);
        writeQuaternion(value100, 0, Math.sin(value103), 0, 0, Math.cos(value103));
        multiplyQuaternion(value100, 4, solver.G, (index19 ? 22 : 18) * 4, value100, 0);
        blendQuaternion(point2.q, 0, point2.q, 0, value100, 4, value101);
        point2.y += Math.max(0, solver.sole(point2, floorY));
        rotateVector(value100, 0, point2.q, 0, 0, 0, 1);
        const value104 = point.yaw - athlete.yaw;
        point.shown = Math.atan2(-value100[1], value100[0] * Math.sin(value104) + value100[2] * Math.cos(value104));
      } else {
        point.shown = point.pitch;
      }
    } else {
      point.hang = 0;
      if (!enabled2) {
        point.shown = point.pitch;
      }
    }
    if (value37 < 1 || mode === "air") {
      const value105 = solver.sole(point2, floorY);
      if (value105 > 0) {
        point2.y += value105;
      }
    }
    animator.heels[index19] = point.pitch;
    if (!point.down) {
      const value106 = mode === "air" && animator.coming;
      const value107 = mode !== "air" ? motionSmoothstep(.6, .9, point.u) * motionSmoothstep(.16, .05, point.lift) : value106 ? motionSmoothstep(.3, .1, point.lift) : 0;
      result6 = motionLerp(result6, motionClamp(value106 ? point.pitch + .35 * motionSmoothstep(0, .3, point.pitch) : point.shown, result6, .95), value107);
      animator.toes[index19] -= result6;
      decaySpring(animator.toes, animator.toesV, index19, value106 ? motionLerp(24, 90, value107) : mode === "tape" ? motionLerp(42, 90, value107 * motionSmoothstep(.05, 0, point.lift)) : 24, dt);
      result6 += animator.toes[index19];
    }
    if (!point.down && (mode === "gait" || mode === "tape")) {
      solver.clearToe(point2, result6, floorY);
    }
    const value108 = solver.toe[index19] = motionClamp(solver.tiptoe(point2, floorY), result6, 1.15);
    if (point.down && dt > 1e-4) {
      animator.toesV[index19] = animator.fresh ? 0 : motionClamp((value108 - animator.toes[index19]) / dt, -14, 14);
    }
    animator.toes[index19] = value108;
    solver.clearToe(point2, value108, floorY);
  }
  if (animator.fresh) {
    animator.drop = drop;
    animator.sagV[0] = 0;
  } else if (dt > 1e-4) {
    const sag = animator.sag;
    sag[0] = animator.drop - drop;
    decaySpring(sag, animator.sagV, 0, sag[0] < 0 ? sagCompression : sagRecovery, dt);
    animator.drop = drop + sag[0];
    if (animator.drop < 0) {
      animator.drop = 0;
      animator.sagV[0] = Math.max(0, animator.sagV[0]);
    }
  }
  if (animator.drop > 1e-4 && (solver.shift(0, -animator.drop, 0), value37 < 1)) {
    for (let index20 = 0; index20 < 2; index20++) {
      const value109 = solver.foot[index20];
      value109.y -= animator.drop * (1 - value37);
      value109.y += Math.max(0, solver.sole(value109, floorY));
      solver.toe[index20] = motionClamp(solver.tiptoe(value109, floorY), solver.toe[index20], 1.15);
      solver.clearToe(value109, solver.toe[index20], floorY);
    }
  }
  for (let index21 = 0; index21 < 2; index21++) {
    const value110 = animator.feet.f[index21];
    const value111 = solver.foot[index21];
    const value112 = mode === "air" ? 1 : Math.max(1 - value37, value110.down ? 0 : Math.max(motionSmoothstep(.02, .12, value110.lift), motionSmoothstep(0, .2, value110.u) * motionSmoothstep(1, .8, value110.u)));
    trackFootContact(animator, index21, athlete, dt, value110.down);
    const matches = value111.y - floorY < solver.d.footLen;
    if (value110.down) {
      value111.y += Math.max(0, solver.sole(value111, floorY));
    } else {
      if (matches) {
        solver.surface(index21, floorY);
      }
    }
    solver.legSolve(index21, value112);
    solver.swung(index21, value110.down ? 0 : 1, mode === "air" ? animator.coming ? motionSmoothstep(0, .12, value110.lift) : 1 : Math.max(motionSmoothstep(1, .7, value110.u), motionSmoothstep(.04, .3, value110.lift)), value112, animator.fresh ? 0 : dt, animator.feet.trail);
    for (let index22 = 0; index22 < 3 && value112 > 0 && !value110.down && matches && solver.surface(index21, floorY); index22++) {
      solver.legSolve(index21, value112);
    }
    const value113 = solver.P;
    const value114 = (index21 ? 21 : 17) * 3;
    const thigh2 = solver.d.thigh;
    const shin3 = solver.d.shin;
    const value115 = value113[value114 + 6] - value113[value114];
    const value116 = value113[value114 + 7] - value113[value114 + 1];
    const value117 = value113[value114 + 8] - value113[value114 + 2];
    const value118 = Math.acos(motionClamp((value115 * value115 + value116 * value116 + value117 * value117 - thigh2 * thigh2 - shin3 * shin3) / (2 * thigh2 * shin3), -1, 1));
    const value119 = animator.kneeAt[index21];
    if (value119 > 0) {
      value110.fold = animator.kneeV[index21];
      value110.bend = value119;
      animator.kneeAt[index21] = 0;
    } else {
      value110.fold = animator.fresh ? NaN : dt < 1e-4 ? value110.fold : (value118 - value110.bend) / dt;
      value110.bend = value118;
    }
    if (value110.down || mode === "air") {
      value110.want = NaN;
    }
    if (value110.down || value110.fold !== value110.fold) {
      value110.want = value118;
    }
  }
  if (value4.ball) {
    for (let index23 = 0; index23 < 2; index23++) {
      for (let index24 = 0, index25 = (index23 ? 21 : 17) * 3, index26 = index23 > 0 === value4.flip ? 9 : 0; index24 < 9; index24++) {
        animator.dribble.legs[index26 + index24] = solver.P[index25 + index24] / unit * (index24 % 3 ? 1 : value11);
      }
    }
  }
  if (mode === "air") {
    for (let index27 = 0; index27 < 2; index27++) {
      const point4 = animator.feet.f[index27];
      const point5 = solver.foot[index27];
      rotateVector(animator.t, 0, point5.q, 0, 0, 0, 1);
      const angle = Math.atan2(animator.t[0], animator.t[2]);
      const value120 = -Math.asin(motionClamp(animator.t[1], -1, 1));
      const value121 = motionClamp(value120, -.3, .9);
      const maxValue5 = Math.max(value121, 0);
      const value122 = solver.d.toeFwd * (1 - Math.cos(maxValue5)) + solver.d.toeDrop * Math.sin(maxValue5);
      point4.x = athlete.x + point5.x * cosine + point5.z * sine - value122 * Math.sin(athlete.yaw + angle);
      point4.z = athlete.z - point5.x * sine + point5.z * cosine - value122 * Math.cos(athlete.yaw + angle);
      point4.yaw = athlete.yaw + angle;
      point4.pitch = point4.shown = value120;
      point4.lift = Math.max(0, -solver.sole(point5, floorY));
    }
  }
}
function trackFootContact(animator, side, athlete, dt, planted) {
  const point = animator.solver.foot[side];
  const tread = animator.tread;
  const value4 = side * 12;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  const value5 = athlete.x + point.x * cosine + point.z * sine;
  const value6 = athlete.y + point.y;
  const value7 = athlete.z - point.x * sine + point.z * cosine;
  if (animator.fresh) {
    animator.treadSeen[side] = 0;
  }
  if (dt > 1e-4) {
    if (animator.treadSeen[side] < 2) {
      const value8 = animator.treadSeen[side] ? 1 / dt : 0;
      tread[value4 + 3] = (value5 - tread[value4]) * value8;
      tread[value4 + 4] = (value6 - tread[value4 + 1]) * value8;
      tread[value4 + 5] = (value7 - tread[value4 + 2]) * value8;
      tread[value4] = value5;
      tread[value4 + 1] = value6;
      tread[value4 + 2] = value7;
      tread.fill(0, value4 + 6, value4 + 12);
      animator.treadSeen[side]++;
    } else {
      if (planted) {
        const magnitude = Math.sqrt(tread[value4 + 3] * tread[value4 + 3] + tread[value4 + 5] * tread[value4 + 5]);
        if (magnitude > maxFootSpeed) {
          tread[value4 + 3] *= maxFootSpeed / magnitude;
          tread[value4 + 5] *= maxFootSpeed / magnitude;
        }
      }
      smoothPoseVector(tread, value4, value5, value6, value7, planted ? 260 : 300, planted ? 60 : 24, dt);
    }
  }
  const value9 = tread[value4 + 6];
  const value10 = tread[value4 + 8];
  point.x += value9 * cosine - value10 * sine;
  point.y += tread[value4 + 7];
  point.z += value9 * sine + value10 * cosine;
}
function pelvisSpin(animator, active, dt) {
  const late = animator.late;
  const tape = animator.tape;
  const value4 = tape.pose[pelvisYaw];
  if (!active || animator.fresh) {
    late[1] = late[2] = 0;
    late[0] = 0;
    return 0;
  }
  const value5 = parametersWrapDegrees(animator.fin[pelvisYaw] - value4);
  const value6 = tape.began || tape.jumped || late[2] === 0;
  const value7 = value6 ? value5 : late[0] + parametersWrapDegrees(value5 - late[0]);
  const value8 = value6 || dt < 1e-4 ? 0 : Math.abs(parametersWrapDegrees(value4 - late[3])) / dt;
  if (dt > 1e-4 || value6) {
    const value9 = value6 ? motionSmoothstep(30, 60, Math.abs(value5)) : motionSmoothstep(250, 450, value8);
    late[1] = value6 ? value9 : value9 > late[1] ? late[1] + (value9 - late[1]) * dampingFactor(16, dt) : late[1] * Math.exp(-5 * dt);
    late[3] = value4;
    late[2] = 1;
  }
  late[0] = value7;
  return motionClamp(value7 * late[1], -170, 170) * toRadians;
}
function hipWorldX(animator, side) {
  return animator.solver.P[(side ? 21 : 17) * 3];
}
function hipWorldZ(animator, side) {
  return animator.solver.P[(side ? 21 : 17) * 3 + 2];
}
function legOverreach(animator, side) {
  const value4 = animator.solver.P;
  const value5 = (side ? 21 : 17) * 3;
  const point = animator.solver.foot[side];
  const value6 = animator.solver.legLen * .985;
  const value7 = (point.x - value4[value5]) ** 2 + (point.z - value4[value5 + 2]) ** 2;
  return value4[value5 + 1] - (point.y + Math.sqrt(Math.max(.01, value6 * value6 - value7)));
}

export { poseLegs }
