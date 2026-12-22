// Athlete animation — footwork. See issues 071.

import { blendQuaternion, copyQuaternion, dampingFactor, decaySpring, freeWeight, hipY, motionClamp, motionLerp, motionSmoothstep, motionUnit, multiplyQuaternion, pelvisPitch, pelvisYaw, rotateVector, signedAngle, smoothMax, toRadians, writeQuaternion } from '../motion/decoder.js'
import { footBrake, footTurnRate, landingBlendTime, legExtensionLimit, legSlack, maxFootSpeed, parametersWrapDegrees, sagCompression, sagRecovery, strideAtSpeed, strideProfile, walkingSag } from './parameters.js'
import { smoothPoseVector } from './inertia.js'

function poseLegs(animator, athlete, dt, mode, move, time, mirror, airborne, floorY) {
  const wish = animator.wish;
  const motion = animator.m;
  const solver = animator.solver;
  const pose = animator.fin;
  const unit = solver.unit;
  const style = animator.style;
  const sinYaw = Math.sin(athlete.yaw);
  const cosYaw = Math.cos(athlete.yaw);
  const hipYaw = signedAngle(pose[pelvisYaw] * toRadians);
  wish.x = athlete.x;
  wish.z = athlete.z;
  wish.yaw = athlete.yaw;
  wish.vx = animator.vx;
  wish.vz = animator.vz;
  wish.speed = motion.speed;
  wish.dt = dt;
  wish.pelvis = move ? hipYaw : animator.pelvis + animator.behind[0];
  const facing = athlete.yaw + animator.pelvis + animator.behind[0] + pelvisSpin(animator, mode === "tape" && animator.tape.on && animator.tape.acts, dt);
  wish.spin = animator.fresh ? 0 : wish.spin + (motionClamp(signedAngle(facing - wish.facing) / Math.max(dt, .001), -14, 14) - wish.spin) * dampingFactor(40, dt);
  wish.facing = facing;
  const gait = motion.way;
  const drive = motion.drive;
  const drift = drive.drift;
  const stance = motion.stance;
  const widthBias = (style.width - 1) * 7;
  const dribbleWeight = motion.ball ? animator.dribble.shoes(animator.places, motion) : 0;
  const footYaw2 = hipYaw * .85 * (1 - dribbleWeight);
  const cosFoot = Math.cos(footYaw2);
  const sinFoot = Math.sin(footYaw2);
  const shoes = motion.ball ? animator.places : motion.shoes;
  const side = motion.flip ? -1 : 1;
  for (let index16 = 0; index16 < 2; index16++) {
    const value4 = motion.flip ? 1 - index16 : index16;
    const value5 = value4 ? -1 : 1;
    const value6 = value4 * 4;
    let result2 = shoes[value6] + (motion.ball ? 0 : value5 * widthBias);
    let shoe = shoes[value6 + 1];
    let shoe2 = shoes[value6 + 2];
    let shoe3 = shoes[value6 + 3];
    if (motion.ball) {
      result2 *= motionLerp(style.width, 1, .4 * dribbleWeight);
    } else {
      const maxValue = Math.max(stance, motion.wide);
      result2 = motionLerp(result2, value5 * 17.5 * style.width, maxValue);
      shoe = motionLerp(shoe, value5 * 4.5, maxValue);
      shoe2 = motionLerp(shoe2, 17, maxValue);
      shoe3 *= 1 - maxValue;
    }
    if (motion.box > 0) {
      result2 = motionLerp(result2, value5 * 15, motion.box);
    }
    result2 *= unit * side;
    shoe *= unit;
    wish.nx[index16] = result2 * cosFoot + shoe * sinFoot;
    wish.nz[index16] = -result2 * sinFoot + shoe * cosFoot;
    wish.nyaw[index16] = footYaw2 + (index16 ? -1 : 1) * shoe2 * toRadians;
    wish.nheel[index16] = shoe3 * toRadians;
  }
  wish.patience = motionLerp(motionLerp(.2, .12, motion.oppNear), .09, stance) + .3 * motionSmoothstep(.42, .18, drive.rest);
  wish.quick = motion.ball ? 1.1 : motionLerp(.9, 1.35, Math.max(motion.oppNear, stance));
  wish.load = motion.ball ? 0 : motion.load * side;
  animator.jostle.stagger(wish);
  const speed = motion.speed;
  const cadenceScale = Math.sqrt(.88 / solver.legLen);
  const legScale = solver.legLen / .88;
  const slide = stance * (1 - motionSmoothstep(4.6, 6, speed));
  const launch = drive.launch * (1 - slide);
  const backpedal = animator.backing ? motionSmoothstep(.6, 2, speed) : 0;
  const gaitWeight = (1 - slide) * (1 - backpedal);
  const strict = gait.strict * gaitWeight;
  wish.duty = motionClamp(strideAtSpeed(speed, strideProfile.duty) * motionLerp(1, gait.ground, gaitWeight), .2, .68);
  wish.cadence = strideAtSpeed(speed, strideProfile.cadence) * cadenceScale * motionLerp(1, gait.step, gaitWeight) * (1 + .075 * drift.step);
  wish.cadence = motionLerp(wish.cadence, Math.max(wish.cadence, 2.3 * cadenceScale), Math.max(launch, motionSmoothstep(6, 14, drive.along) * (1 - slide)));
  wish.duty = motionLerp(wish.duty, .42, Math.max(launch, motionSmoothstep(6, 14, drive.along) * (1 - slide)));
  const strideRatio = Math.max(1, speed * wish.duty / (wish.cadence * 1.08 * solver.legLen));
  const strideScale = Math.sqrt(strideRatio);
  wish.duty /= strideScale;
  wish.cadence *= strideScale;
  if (strict > 0) {
    const value7 = motionLerp(.53, .38, motionSmoothstep(5.2, 8, speed));
    wish.duty = motionLerp(wish.duty, Math.max(wish.duty, value7), strict);
    wish.cadence = motionLerp(wish.cadence, Math.max(wish.cadence, speed * value7 / (1.12 * solver.legLen)), strict);
  }
  wish.cadence = motionLerp(wish.cadence, 1.2 + .36 * speed, slide) * style.tempo * motionLerp(1, 1.12, backpedal);
  wish.duty = motion.duty = motionLerp(wish.duty, motionLerp(.54, .42, motionSmoothstep(1.2, 3.2, speed)), slide);
  const accel = motionClamp(drive.along / 19, -1, 1);
  wish.ahead = motionClamp(strideAtSpeed(speed, strideProfile.ahead) - Math.max(accel, launch) * .25 + Math.max(0, -accel) * .2, .1, .72) + .08 * slide;
  wish.leg = solver.legLen;
  wish.reach = solver.legLen * .48;
  const hipClearance = solver.P[1] - solver.d.hipDrop - solver.d.ankleH - solver.d.toeFwd * .5;
  const reach = solver.legLen * .985;
  wish.trail = Math.sqrt(Math.max(.04, reach * reach - hipClearance * hipClearance)) + solver.d.toeFwd * .5;
  const tightness = motionClamp(speed * wish.duty / wish.cadence * (1 - wish.ahead) / (wish.trail * .94), 1, 1.6);
  wish.tight = animator.fresh ? tightness : wish.tight + (tightness - wish.tight) * dampingFactor(tightness > wish.tight ? 12 : 3, dt);
  wish.duty /= Math.sqrt(wish.tight);
  wish.cadence *= Math.sqrt(wish.tight);
  wish.width = motionLerp(strideAtSpeed(speed, strideProfile.width) * style.width + gait.track + .7 * drift.track, 16, slide) * unit;
  wish.toeOut = motionLerp(strideAtSpeed(speed, strideProfile.toeOut) + gait.toe * toRadians * gaitWeight, .24, slide);
  const lateral = speed > .3 ? (animator.vx * cosYaw - animator.vz * sinYaw) / speed : 0;
  wish.slide = slide;
  wish.offset = .5 + .04 * gait.limp * side * gaitWeight - .07 * lateral * slide;
  for (let index17 = 0; index17 < 2; index17++) {
    const maxValue2 = Math.max(0, (index17 ? -1 : 1) * side * gait.limp);
    const value8 = .24 * drift.heel * (index17 ? -1 : 1) + .1 * drift.step;
    wish.heel[index17] = motionLerp(motionLerp(strideAtSpeed(speed, strideProfile.heel) * gait.heel * (1 + value8) * (1 - .45 * maxValue2) * (1 - .45 * launch), .08, backpedal), .05, slide) * legScale;
    wish.knee[index17] = motionLerp(motionLerp(Math.max(0, strideAtSpeed(speed, strideProfile.knee) + (gait.knee - 1) * strideAtSpeed(speed, strideProfile.extra)) * (1 - .6 * value8) * (1 - .3 * maxValue2) * (1 + .3 * launch), .03, backpedal), .01, slide) * legScale;
  }
  wish.kickPitch = motionLerp(motionLerp(strideAtSpeed(speed, strideProfile.kickPitch) * motionLerp(1, gait.heel, .4) * (1 - .3 * launch), .75, backpedal), .3, slide);
  wish.offPitch = motionLerp(motionLerp(strideAtSpeed(speed, strideProfile.offPitch), .12, backpedal), .3, slide);
  wish.strike = motionLerp(motionLerp((strideAtSpeed(speed, strideProfile.strike) + gait.strike) * motionSmoothstep(-19, -10, pose[hipY]), .34, backpedal), .05, slide);
  const leanF = Math.tan(animator.lean[0] * toRadians) * .2;
  const leanL = Math.tan(animator.lean[1] * toRadians) * .72;
  const accelMag = Math.hypot(drive.ax, drive.az);
  wish.leanX = (sinYaw * leanF + cosYaw * leanL) * solver.d.hipsY;
  wish.leanZ = (cosYaw * leanF - sinYaw * leanL) * solver.d.hipsY;
  wish.ax = drive.ax;
  wish.az = drive.az;
  wish.plant = animator.gaiting ? Math.abs(drive.cut) * (1 - slide) : 0;
  wish.outside = drive.cut > 0 == sinYaw * animator.vx + cosYaw * animator.vz >= 0 ? 1 : 0;
  const pushScale = accelMag > 1 ? .36 * solver.legLen / accelMag : 0;
  wish.propX = drive.ax * pushScale;
  wish.propZ = drive.az * pushScale;
  wish.tape = animator.tape;
  wish.kick = motion.tall;
  wish.knees = motionLerp(1, motionClamp(gait.knee, .5, 1.5), .4 * motion.own);
  wish.heels = motionLerp(1, motionClamp(gait.heel, .5, 1.4), .4 * motion.own);
  wish.scale = solver.rise;
  wish.toe = solver.d.toeFwd;
  wish.hip = solver.d.hipsY;
  {
    const lacks = animator.tape.lacks;
    const ratio = .9 * wish.hip * wish.hip / 9.81;
    const value9 = (.36 + .25 * animator.halt.back) * wish.hip;
    const value10 = Math.hypot(lacks[0], lacks[1]) * ratio;
    const value11 = animator.tape.on && value10 > 1e-6 ? -value9 * Math.tanh(value10 / value9) * ratio / value10 : 0;
    const sine = Math.sin(facing);
    const cosine = Math.cos(facing);
    wish.offX = (lacks[1] * cosine + lacks[0] * sine) * value11;
    wish.offZ = (lacks[0] * cosine - lacks[1] * sine) * value11;
  }
  if (animator.tape.on || animator.tape.ended) {
    drive.halt = -1;
  }
  wish.cross = Math.sin(motion.time * 2.7 + style.seed * 40) > 0;
  wish.stop = drive.kind;
  wish.brake = motionClamp(-drive.along, 15, 42);
  if (drive.halt >= 0 && (mode === "gait" || mode === "stand")) {
    if (animator.feet.mode === "halt" && animator.feet.done && speed < .4) {
      drive.halt = -1;
    } else {
      mode = "halt";
    }
  }
  const takeoff = mode === "air" && animator.feet.mode !== "air" && !animator.fresh;
  for (let index18 = 0; index18 < 2; index18++) {
    solver.hip(index18);
    const value12 = hipWorldX(animator, index18);
    const value13 = hipWorldZ(animator, index18);
    wish.jx[index18] = athlete.x + value12 * cosYaw + value13 * sinYaw;
    wish.jz[index18] = athlete.z - value12 * sinYaw + value13 * cosYaw;
    wish.jy[index18] = solver.P[(index18 ? 21 : 17) * 3 + 1] - floorY;
  }
  animator.trailing = mode === "air" && !animator.fresh ? (takeoff ? 1 : animator.trailing) * Math.exp(-24 * dt) : 0;
  const trailWeight = animator.trailing > .001 ? animator.trailing * (1 - Math.log(animator.trailing)) : 0;
  animator.feet.update(mode, wish, move?.steps ? animator.steps : null, time, mirror, unit);
  const plantWeight = (mode === "tape" ? 1 : 1 - airborne) * motionSmoothstep(.5, 0, pose[freeWeight]);
  const thighTarget = mode === "gait" ? strideAtSpeed(speed, strideProfile.thigh) * motionLerp(1, gait.knee, .45) + 12 * launch : 108;
  wish.thigh = animator.fresh ? thighTarget : wish.thigh + (thighTarget - wish.thigh) * dampingFactor(16, dt);
  const thighLimit = Math.min(wish.thigh, 134 - pose[pelvisPitch]) * toRadians;
  const landing = mode === "air" && animator.falls > .5 && animator.tape.on && pose[freeWeight] < .02 && !(animator.floored > 0) ? motionUnit(1 - (Math.sqrt(animator.falls * animator.falls + 44 * athlete.y) - animator.falls) / (22 * landingBlendTime)) : 0;
  let drop = 0;
  for (let index19 = 0; index19 < 2; index19++) {
    const point = animator.feet.f[index19];
    const point2 = solver.foot[index19];
    const value14 = signedAngle(athlete.yaw + pose[pelvisYaw] * toRadians - point.yaw);
    const value15 = point.down ? .95 : motionLerp(.95, .6, motionSmoothstep(0, .3, point.u) * motionSmoothstep(.9, .6, point.u));
    if (point.down && mode !== "air" && Math.abs(value14) > value15) {
      const value16 = point.shown < -.03 ? -solver.heelBack : solver.d.toeFwd;
      const value17 = point.x + Math.sin(point.yaw) * value16;
      const value18 = point.z + Math.cos(point.yaw) * value16;
      point.yaw += Math.sign(value14) * Math.min(Math.abs(value14) - value15, footTurnRate * dt);
      point.x = value17 - Math.sin(point.yaw) * value16;
      point.z = value18 - Math.cos(point.yaw) * value16;
      point.pitch = Math.max(point.pitch, Math.min(.4, point.pitch + dt * 6));
    }
    const point3 = animator.stood[index19];
    if (takeoff) {
      point3.x = point2.x;
      point3.y = point2.y;
      point3.z = point2.z;
      point3.px = point2.px;
      point3.py = point2.py;
      point3.pz = point2.pz;
      copyQuaternion(point3.q, 0, point2.q, 0);
    }
    solver.legPose(index19, pose);
    if (trailWeight > .01) {
      if (takeoff) {
        point3.x -= point2.x;
        point3.y -= point2.y;
        point3.z -= point2.z;
      }
      point2.x += point3.x * trailWeight;
      point2.y += point3.y * trailWeight;
      point2.z += point3.z * trailWeight;
      point2.px = motionLerp(point2.px, point3.px, trailWeight);
      point2.py = motionLerp(point2.py, point3.py, trailWeight);
      point2.pz = motionLerp(point2.pz, point3.pz, trailWeight);
      blendQuaternion(point2.q, 0, point2.q, 0, point3.q, 0, trailWeight);
    }
    if (landing > 0) {
      const value19 = animator.feet.reach(index19, wish, animator.tape);
      const distance = Math.hypot(value19[0], value19[1]);
      const value20 = landing * landing * (3 - 2 * landing + motionClamp(.5 * landingBlendTime / Math.max(.05, animator.tape.half[index19]), 0, 1.2) * (1 - landing)) * Math.min(1, .5 * solver.legLen / Math.max(1e-6, distance));
      point2.x += (value19[0] * cosYaw - value19[1] * sinYaw) * value20;
      point2.z += (value19[0] * sinYaw + value19[1] * cosYaw) * value20;
      const value21 = point2.x - hipWorldX(animator, index19);
      const value22 = point2.y - solver.P[(index19 ? 21 : 17) * 3 + 1];
      const value23 = point2.z - hipWorldZ(animator, index19);
      const magnitude = Math.sqrt(value21 * value21 + value22 * value22 + value23 * value23);
      const value24 = smoothMax(-magnitude, -.97 * solver.legLen, .03);
      const value25 = -value22 - Math.sqrt(Math.max(.01, value24 * value24 - value21 * value21 - value23 * value23));
      if (value25 > 0) {
        point2.y += value25 * motionSmoothstep(0, .3, landing);
      }
    }
    let result3 = .12;
    let enabled2 = false;
    if (plantWeight > .001 && mode !== "air") {
      const dx = point.x - athlete.x;
      const dz = point.z - athlete.z;
      const value26 = dx * cosYaw - dz * sinYaw;
      const value27 = dx * sinYaw + dz * cosYaw;
      const value28 = signedAngle(point.yaw - athlete.yaw + (point.down ? 0 : value14 - motionClamp(value14, -value15, value15)));
      let pitch = point.pitch;
      solver.footOn(index19, value26, floorY + point.lift, value27, value28, pitch, 0, point2, plantWeight);
      const value29 = hipYaw + signedAngle(value28 - hipYaw) * .62 + (index19 ? -.1 : .1);
      if (!point.down) {
        const value30 = point2.x - hipWorldX(animator, index19);
        const value31 = point2.z - hipWorldZ(animator, index19);
        const value32 = solver.P[(index19 ? 21 : 17) * 3 + 1];
        const value33 = solver.legLen * .44;
        const shin = solver.d.shin;
        const value34 = value30 * Math.sin(value29) + value31 * Math.cos(value29) - solver.d.thigh * Math.sin(thighLimit);
        const value35 = 1 + .32 * wish.kick;
        let result4 = value32 - Math.sqrt(Math.max(0, value33 * value33 - (value30 * value30 + value31 * value31) / (value35 * value35)));
        if (value34 > -shin) {
          result4 = Math.min(result4, value32 - solver.d.thigh * Math.cos(thighLimit) - Math.sqrt(Math.max(0, shin * shin - value34 * value34)));
        }
        point2.y = Math.max(-smoothMax(-point2.y, -result4, .06), Math.min(point2.y, floorY + solver.d.ankleH + .03));
        if (mode === "gait") {
          const value36 = point2.y - value32;
          const magnitude2 = Math.sqrt(value30 * value30 + value36 * value36 + value31 * value31);
          const value37 = solver.legLen * motionLerp(.984, .86, motionSmoothstep(0, .3, point.u) * motionSmoothstep(.85, .55, point.u));
          const ratio2 = -smoothMax(-magnitude2, -value37, .03) / magnitude2;
          if (ratio2 < 1) {
            point2.x += value30 * (ratio2 - 1);
            point2.y += value36 * (ratio2 - 1);
            point2.z += value31 * (ratio2 - 1);
          }
        }
        if (point.fold === point.fold && dt > 1e-4 && (mode !== "script" || Math.abs(point.want - point.bend) > .1)) {
          const thigh = solver.d.thigh;
          const shin2 = solver.d.shin;
          const value38 = point2.x - hipWorldX(animator, index19);
          const value39 = point2.y - value32;
          const value40 = point2.z - hipWorldZ(animator, index19);
          const magnitude3 = Math.sqrt(value38 * value38 + value39 * value39 + value40 * value40);
          const value41 = legExtensionLimit * (thigh + shin2);
          const value42 = Math.acos(motionClamp((value41 * value41 - thigh * thigh - shin2 * shin2) / (2 * thigh * shin2), -1, 1));
          const value43 = -smoothMax(-magnitude3, -value41, .02);
          const maxValue3 = Math.max(value42, Math.acos(motionClamp((value43 * value43 - thigh * thigh - shin2 * shin2) / (2 * thigh * shin2), -1, 1)));
          const value44 = motionClamp(point.want === point.want ? (maxValue3 - point.want) / dt : point.fold, -16, 16);
          const value45 = motionSmoothstep(.35, .85, point.u);
          const value46 = (750 + (mode === "tape" ? 300 : 1500) * value45) * dt;
          const value47 = motionClamp(value44 + (26 + 34 * value45) * (maxValue3 - point.bend - value44 * dt), point.fold - value46, point.fold + value46);
          const value48 = motionClamp(point.bend + value47 * dt, value42, 2.4);
          const value49 = (Math.sqrt(thigh * thigh + shin2 * shin2 + 2 * thigh * shin2 * Math.cos(value48)) / magnitude3 - 1) * motionSmoothstep(.95, .7, point.u);
          point2.x += value38 * value49;
          point2.y += value39 * value49;
          point2.z += value40 * value49;
          point.want = maxValue3;
          animator.kneeAt[index19] = value48;
          animator.kneeV[index19] = value47;
        } else {
          point.want = NaN;
        }
      }
      const value50 = plantWeight * (mode === "tape" ? .45 : 1);
      point2.px = motionLerp(point2.px, Math.sin(value29), value50);
      point2.py = motionLerp(point2.py, .12, value50);
      point2.pz = motionLerp(point2.pz, Math.cos(value29), value50);
      if (point.down) {
        solver.hip(index19);
        if (mode === "tape") {
          const value51 = hipWorldX(animator, index19) - point2.x;
          const value52 = solver.P[(index19 ? 21 : 17) * 3 + 1] - point2.y;
          const value53 = hipWorldZ(animator, index19) - point2.z;
          const value54 = legExtensionLimit * solver.legLen;
          const value55 = smoothMax(Math.sqrt(value51 * value51 + value52 * value52 + value53 * value53) - value54 + legSlack[0] * solver.legLen, 0, legSlack[1] * solver.legLen) * motionSmoothstep(0, .2, value51 * Math.sin(value28) + value53 * Math.cos(value28));
          const minValue = Math.min(1.1, value55 / (.8 * solver.d.toeFwd), animator.heels[index19] + motionClamp((point.tip || 0) + 700 * dt, 3, 26) * dt);
          if (minValue > pitch) {
            pitch = point.pitch = minValue;
            solver.footOn(index19, dx * cosYaw - dz * sinYaw, floorY, dx * sinYaw + dz * cosYaw, value28, pitch, 0, point2, plantWeight);
          }
        }
        const value56 = legOverreach(animator, index19);
        point.tug = false;
        if (value56 > 0) {
          const value57 = -((point2.x - hipWorldX(animator, index19)) * Math.sin(value28) + (point2.z - hipWorldZ(animator, index19)) * Math.cos(value28));
          const value58 = motionSmoothstep(-.05, .12, value57);
          if (value58 > 0) {
            pitch = point.pitch = Math.max(Math.min(pitch, 1), Math.min(1, animator.heels[index19] + motionClamp((point.tip || 0) + 700 * dt, 6, 26) * dt, pitch + Math.asin(motionUnit(value56 / solver.d.toeFwd)) * value58 * .6));
            solver.footOn(index19, value26, floorY, value27, value28, pitch, 0, point2, plantWeight);
          }
          const value59 = solver.d.H * (mode === "tape" || mode === "gait" ? walkingSag : .075);
          const value60 = legOverreach(animator, index19) - value59;
          point.tug = value60 > -.02 || mode === "tape" && pitch > .8;
          if (value60 > 0) {
            const value61 = hipWorldX(animator, index19) - point2.x;
            const value62 = hipWorldZ(animator, index19) - point2.z;
            const value63 = Math.hypot(value61, value62) || 1;
            const value64 = solver.P[(index19 ? 21 : 17) * 3 + 1] - value59 - point2.y;
            const value65 = solver.legLen * .985;
            const ratio3 = Math.max(0, value63 - Math.sqrt(Math.max(4e-4, value65 * value65 - value64 * value64))) / value63;
            point.x += (value61 * cosYaw + value62 * sinYaw) * ratio3;
            point.z += (value62 * cosYaw - value61 * sinYaw) * ratio3;
            point2.x += value61 * ratio3;
            point2.z += value62 * ratio3;
          }
          drop = Math.max(drop, Math.min(legOverreach(animator, index19), value59) * plantWeight);
          if (point.tug && mode === "tape") {
            animator.tape.release(index19);
            if (!animator.feet.f[1 - index19].down) {
              animator.tape.hurry = .45;
            }
          }
        }
        if (!point.tug && mode === "tape" && !animator.tape.acts) {
          const value66 = hipWorldX(animator, index19) - point2.x;
          const value67 = solver.P[(index19 ? 21 : 17) * 3 + 1] - point2.y;
          const value68 = hipWorldZ(animator, index19) - point2.z;
          const magnitude4 = Math.sqrt(value66 * value66 + value67 * value67 + value68 * value68);
          const ratio4 = ((animator.vx * cosYaw - animator.vz * sinYaw) * value66 + (animator.vx * sinYaw + animator.vz * cosYaw) * value68) / magnitude4;
          if (ratio4 > 1 && (value56 > 0 || magnitude4 + ratio4 * ratio4 / (2 * footBrake) + .4 * ratio4 * dt > legExtensionLimit * solver.legLen)) {
            animator.tape.release(index19);
          }
        }
      }
      if ((point.down || mode === "tape" && point.u < .4) && plantWeight >= 1) {
        const value69 = point2.x;
        const value70 = point2.z;
        const value71 = animator.edged[index19] = animator.fresh ? 1 : motionClamp(point.down ? motionSmoothstep(-.02, .08, point.since) : motionSmoothstep(.4, .05, point.u), animator.edged[index19] - 14 * dt, animator.edged[index19] + 14 * dt);
        copyQuaternion(animator.t, 0, point2.q, 0);
        if (solver.edge(index19, point2)) {
          point2.x = motionLerp(value69, point2.x, value71);
          point2.z = motionLerp(value70, point2.z, value71);
          blendQuaternion(point2.q, 0, animator.t, 0, point2.q, 0, value71);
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
        result3 = motionLerp(result3, motionClamp(pitch, 0, .95), plantWeight);
      }
    }
    if (!point.down && mode !== "air") {
      const value72 = mode === "gait" ? plantWeight * motionSmoothstep(0, .25, point.u) * motionSmoothstep(1, .7, point.u) * motionSmoothstep(.04, .17, point.lift) : 0;
      const value73 = animator.t;
      const value74 = point.hang = animator.fresh ? value72 : motionClamp(value72, point.hang - 14 * dt, point.hang + 10 * dt);
      const value75 = .5 * (motionLerp(.5, -.1, motionSmoothstep(.15, .7, point.u)) + .35 * motionClamp(motion.way.strike, -.2, .4));
      const value76 = point.droop = value74 > .001 ? motionClamp(value75, point.droop - 4.5 * dt, point.droop + 4.5 * dt) : value75;
      if (value74 > .001) {
        solver.legSolve(index19, 1);
        writeQuaternion(value73, 0, Math.sin(value76), 0, 0, Math.cos(value76));
        multiplyQuaternion(value73, 4, solver.G, (index19 ? 22 : 18) * 4, value73, 0);
        blendQuaternion(point2.q, 0, point2.q, 0, value73, 4, value74);
        point2.y += Math.max(0, solver.sole(point2, floorY));
        rotateVector(value73, 0, point2.q, 0, 0, 0, 1);
        const value77 = point.yaw - athlete.yaw;
        point.shown = Math.atan2(-value73[1], value73[0] * Math.sin(value77) + value73[2] * Math.cos(value77));
      } else {
        point.shown = point.pitch;
      }
    } else {
      point.hang = 0;
      if (!enabled2) {
        point.shown = point.pitch;
      }
    }
    if (plantWeight < 1 || mode === "air") {
      const value78 = solver.sole(point2, floorY);
      if (value78 > 0) {
        point2.y += value78;
      }
    }
    animator.heels[index19] = point.pitch;
    if (!point.down) {
      const value79 = mode === "air" && animator.coming;
      const value80 = mode !== "air" ? motionSmoothstep(.6, .9, point.u) * motionSmoothstep(.16, .05, point.lift) : value79 ? motionSmoothstep(.3, .1, point.lift) : 0;
      result3 = motionLerp(result3, motionClamp(value79 ? point.pitch + .35 * motionSmoothstep(0, .3, point.pitch) : point.shown, result3, .95), value80);
      animator.toes[index19] -= result3;
      decaySpring(animator.toes, animator.toesV, index19, value79 ? motionLerp(24, 90, value80) : mode === "tape" ? motionLerp(42, 90, value80 * motionSmoothstep(.05, 0, point.lift)) : 24, dt);
      result3 += animator.toes[index19];
    }
    if (!point.down && (mode === "gait" || mode === "tape")) {
      solver.clearToe(point2, result3, floorY);
    }
    const value81 = solver.toe[index19] = motionClamp(solver.tiptoe(point2, floorY), result3, 1.15);
    if (point.down && dt > 1e-4) {
      animator.toesV[index19] = animator.fresh ? 0 : motionClamp((value81 - animator.toes[index19]) / dt, -14, 14);
    }
    animator.toes[index19] = value81;
    solver.clearToe(point2, value81, floorY);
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
  if (animator.drop > 1e-4 && (solver.shift(0, -animator.drop, 0), plantWeight < 1)) {
    for (let index20 = 0; index20 < 2; index20++) {
      const value82 = solver.foot[index20];
      value82.y -= animator.drop * (1 - plantWeight);
      value82.y += Math.max(0, solver.sole(value82, floorY));
      solver.toe[index20] = motionClamp(solver.tiptoe(value82, floorY), solver.toe[index20], 1.15);
      solver.clearToe(value82, solver.toe[index20], floorY);
    }
  }
  for (let index21 = 0; index21 < 2; index21++) {
    const value83 = animator.feet.f[index21];
    const value84 = solver.foot[index21];
    const value85 = mode === "air" ? 1 : Math.max(1 - plantWeight, value83.down ? 0 : Math.max(motionSmoothstep(.02, .12, value83.lift), motionSmoothstep(0, .2, value83.u) * motionSmoothstep(1, .8, value83.u)));
    trackFootContact(animator, index21, athlete, dt, value83.down);
    const matches = value84.y - floorY < solver.d.footLen;
    if (value83.down) {
      value84.y += Math.max(0, solver.sole(value84, floorY));
    } else {
      if (matches) {
        solver.surface(index21, floorY);
      }
    }
    solver.legSolve(index21, value85);
    solver.swung(index21, value83.down ? 0 : 1, mode === "air" ? animator.coming ? motionSmoothstep(0, .12, value83.lift) : 1 : Math.max(motionSmoothstep(1, .7, value83.u), motionSmoothstep(.04, .3, value83.lift)), value85, animator.fresh ? 0 : dt, animator.feet.trail);
    for (let index22 = 0; index22 < 3 && value85 > 0 && !value83.down && matches && solver.surface(index21, floorY); index22++) {
      solver.legSolve(index21, value85);
    }
    const value86 = solver.P;
    const value87 = (index21 ? 21 : 17) * 3;
    const thigh2 = solver.d.thigh;
    const shin3 = solver.d.shin;
    const value88 = value86[value87 + 6] - value86[value87];
    const value89 = value86[value87 + 7] - value86[value87 + 1];
    const value90 = value86[value87 + 8] - value86[value87 + 2];
    const value91 = Math.acos(motionClamp((value88 * value88 + value89 * value89 + value90 * value90 - thigh2 * thigh2 - shin3 * shin3) / (2 * thigh2 * shin3), -1, 1));
    const value92 = animator.kneeAt[index21];
    if (value92 > 0) {
      value83.fold = animator.kneeV[index21];
      value83.bend = value92;
      animator.kneeAt[index21] = 0;
    } else {
      value83.fold = animator.fresh ? NaN : dt < 1e-4 ? value83.fold : (value91 - value83.bend) / dt;
      value83.bend = value91;
    }
    if (value83.down || mode === "air") {
      value83.want = NaN;
    }
    if (value83.down || value83.fold !== value83.fold) {
      value83.want = value91;
    }
  }
  if (motion.ball) {
    for (let index23 = 0; index23 < 2; index23++) {
      for (let index24 = 0, index25 = (index23 ? 21 : 17) * 3, index26 = index23 > 0 === motion.flip ? 9 : 0; index24 < 9; index24++) {
        animator.dribble.legs[index26 + index24] = solver.P[index25 + index24] / unit * (index24 % 3 ? 1 : side);
      }
    }
  }
  if (mode === "air") {
    for (let index27 = 0; index27 < 2; index27++) {
      const point4 = animator.feet.f[index27];
      const point5 = solver.foot[index27];
      rotateVector(animator.t, 0, point5.q, 0, 0, 0, 1);
      const angle = Math.atan2(animator.t[0], animator.t[2]);
      const value93 = -Math.asin(motionClamp(animator.t[1], -1, 1));
      const value94 = motionClamp(value93, -.3, .9);
      const maxValue4 = Math.max(value94, 0);
      const value95 = solver.d.toeFwd * (1 - Math.cos(maxValue4)) + solver.d.toeDrop * Math.sin(maxValue4);
      point4.x = athlete.x + point5.x * cosYaw + point5.z * sinYaw - value95 * Math.sin(athlete.yaw + angle);
      point4.z = athlete.z - point5.x * sinYaw + point5.z * cosYaw - value95 * Math.cos(athlete.yaw + angle);
      point4.yaw = athlete.yaw + angle;
      point4.pitch = point4.shown = value93;
      point4.lift = Math.max(0, -solver.sole(point5, floorY));
    }
  }
}
function trackFootContact(animator, side, athlete, dt, planted) {
  const foot = animator.solver.foot[side];
  const tread = animator.tread;
  const base = side * 12;
  const sinYaw = Math.sin(athlete.yaw);
  const cosYaw = Math.cos(athlete.yaw);
  const worldX = athlete.x + foot.x * cosYaw + foot.z * sinYaw;
  const worldY = athlete.y + foot.y;
  const worldZ = athlete.z - foot.x * sinYaw + foot.z * cosYaw;
  if (animator.fresh) {
    animator.treadSeen[side] = 0;
  }
  if (dt > 1e-4) {
    if (animator.treadSeen[side] < 2) {
      const value4 = animator.treadSeen[side] ? 1 / dt : 0;
      tread[base + 3] = (worldX - tread[base]) * value4;
      tread[base + 4] = (worldY - tread[base + 1]) * value4;
      tread[base + 5] = (worldZ - tread[base + 2]) * value4;
      tread[base] = worldX;
      tread[base + 1] = worldY;
      tread[base + 2] = worldZ;
      tread.fill(0, base + 6, base + 12);
      animator.treadSeen[side]++;
    } else {
      if (planted) {
        const magnitude = Math.sqrt(tread[base + 3] * tread[base + 3] + tread[base + 5] * tread[base + 5]);
        if (magnitude > maxFootSpeed) {
          tread[base + 3] *= maxFootSpeed / magnitude;
          tread[base + 5] *= maxFootSpeed / magnitude;
        }
      }
      smoothPoseVector(tread, base, worldX, worldY, worldZ, planted ? 260 : 300, planted ? 60 : 24, dt);
    }
  }
  const offsetX = tread[base + 6];
  const offsetZ = tread[base + 8];
  foot.x += offsetX * cosYaw - offsetZ * sinYaw;
  foot.y += tread[base + 7];
  foot.z += offsetX * sinYaw + offsetZ * cosYaw;
}
function pelvisSpin(animator, active, dt) {
  const lag = animator.late;
  const tape = animator.tape;
  const recordedYaw = tape.pose[pelvisYaw];
  if (!active || animator.fresh) {
    lag[1] = lag[2] = 0;
    lag[0] = 0;
    return 0;
  }
  const delta = parametersWrapDegrees(animator.fin[pelvisYaw] - recordedYaw);
  const restart = tape.began || tape.jumped || lag[2] === 0;
  const continuous = restart ? delta : lag[0] + parametersWrapDegrees(delta - lag[0]);
  const speed = restart || dt < 1e-4 ? 0 : Math.abs(parametersWrapDegrees(recordedYaw - lag[3])) / dt;
  if (dt > 1e-4 || restart) {
    const value4 = restart ? motionSmoothstep(30, 60, Math.abs(delta)) : motionSmoothstep(250, 450, speed);
    lag[1] = restart ? value4 : value4 > lag[1] ? lag[1] + (value4 - lag[1]) * dampingFactor(16, dt) : lag[1] * Math.exp(-5 * dt);
    lag[3] = recordedYaw;
    lag[2] = 1;
  }
  lag[0] = continuous;
  return motionClamp(continuous * lag[1], -170, 170) * toRadians;
}
function hipWorldX(animator, side) {
  return animator.solver.P[(side ? 21 : 17) * 3];
}
function hipWorldZ(animator, side) {
  return animator.solver.P[(side ? 21 : 17) * 3 + 2];
}
function legOverreach(animator, side) {
  const joints = animator.solver.P;
  const hip = (side ? 21 : 17) * 3;
  const foot = animator.solver.foot[side];
  const reach = animator.solver.legLen * .985;
  const distanceSq = (foot.x - joints[hip]) ** 2 + (foot.z - joints[hip + 2]) ** 2;
  return joints[hip + 1] - (foot.y + Math.sqrt(Math.max(.01, reach * reach - distanceSq)));
}

export { poseLegs }
