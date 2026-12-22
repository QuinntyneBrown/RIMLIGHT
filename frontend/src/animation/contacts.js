// Contact events, phase and footwork. See issues 066.

import { athleteActions, athleteCount } from '../catalog/rules.js'
import { brokenAnkles, knockedDown } from '../catalog/moves.js'
import { lengthXZ, saturate, smoothstep } from '../match/math.js'
import { captureHz, claviclePitch, clavicleRoll, decaySpring, footChannels, footForward, footHeight, footOffset, footPitch, footSideways, footYaw, hipY, keyframedClip, leftArm, lookWeight, makePose, makePoseMask, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, recordedChannels, recordedPoseChannels, rightArm, rootVelocity, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread, signedAngle, toRadians } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'

const contactsLimit1 = 24;
const contactsTable1 = [4.2, 9.5];
const contactsSettings1 = {
  from: 1.8,
  again: 1.1
};
// Queue up to 24 beats per frame, checking down, dash, each foot left to right with any skid, then slap per athlete and keeping action and sprint history across clear() until reset().
class AnimationBeatBuffer {
  list = [];
  pool = Array.from({
    length: contactsLimit1
  }, () => ({
    type: "foot",
    a: 0,
    x: 0,
    y: 0,
    z: 0,
    v: 0,
    yaw: 0
  }));
  seq = new Int32Array(athleteCount).fill(-1);
  t = new Float32Array(athleteCount);
  runs = new Uint8Array(athleteCount);
  went = new Float32Array(athleteCount).fill(-9);
  clear() {
    this.list.length = 0;
  }
  reset() {
    this.seq.fill(-1);
    this.runs.fill(1);
    this.went.fill(-9);
    this.clear();
  }
  add(type, athleteId, worldX, worldY, worldZ, intensity2, yaw = 0) {
    const beat = this.pool[this.list.length];
    if (beat) {
      beat.type = type;
      beat.a = athleteId;
      beat.x = worldX;
      beat.y = worldY;
      beat.z = worldZ;
      beat.v = intensity2;
      beat.yaw = yaw;
      this.list.push(beat);
    }
  }
  note(athlete, contacts, hipPosition, timeSeconds) {
    const athleteId = athlete.id;
    const fallTime = athlete.act === athleteActions.Knocked ? knockedDown.downAt : athlete.act === athleteActions.Ankles ? brokenAnkles.downAt : 1 / 0;
    if (this.seq[athleteId] === athlete.actSeq && this.t[athleteId] < fallTime && athlete.actT >= fallTime) {
      this.add("down", athleteId, hipPosition.x, 0, hipPosition.z, athlete.act === athleteActions.Knocked ? 1 : .75, athlete.yaw);
    }
    this.seq[athleteId] = athlete.actSeq;
    this.t[athleteId] = athlete.actT;
    const speed = lengthXZ(athlete.vx, athlete.vz);
    const heading = speed > .4 ? Math.atan2(athlete.vx, athlete.vz) : athlete.yaw;
    if (athlete.sprinting) {
      if (!this.runs[athleteId] && speed > contactsSettings1.from && athlete.y < .05) {
        this.runs[athleteId] = 1;
        if (timeSeconds - this.went[athleteId] > contactsSettings1.again || timeSeconds < this.went[athleteId]) {
          this.went[athleteId] = timeSeconds;
          this.add("dash", athleteId, athlete.x, 0, athlete.z, 1 - .55 * smoothstep(3.5, 7.5, speed), heading);
        }
      }
    } else {
      this.runs[athleteId] = 0;
    }
    if (!!contacts) {
      for (let index16 = 0; index16 < 2; index16++) {
        if (contacts.down[index16] < 0) {
          continue;
        }
        const point = contacts.at[index16];
        this.add("foot", athleteId, point.x, 0, point.z, saturate(.06 + .075 * speed + .2 * contacts.down[index16]), heading);
        const value4 = smoothstep(contactsTable1[0], contactsTable1[1], contacts.slid[index16]) * (.5 + .5 * Math.abs(Math.sin(point.yaw - heading)));
        if (value4 > .1) {
          this.add("skid", athleteId, point.x, 0, point.z, value4, heading);
        }
      }
      if (contacts.clap > 0) {
        this.add("slap", athleteId, contacts.hands.x, contacts.hands.y, contacts.hands.z, contacts.clap, athlete.yaw);
      }
    }
  }
}
function contactsHelper1(id, values, mirror = false) {
  const length = values.length;
  const items = values.map(item => item[0]);
  const items2 = values.map(item => item[1]);
  const float64Array = new Float64Array(length);
  for (let index = 1; index < length; index++) {
    if (items[index] <= items[index - 1] || items2[index] <= items2[index - 1]) {
      throw new Error(`take ${id}: moments out of order at ${items2[index]}`);
    }
  }
  const apply = value7 => (items[value7 + 1] - items[value7]) / (items2[value7 + 1] - items2[value7]);
  for (let index2 = 0; index2 < length; index2++) {
    if (length < 2) {
      float64Array[index2] = 1;
    } else if (!index2) {
      float64Array[index2] = apply(0);
    } else if (index2 === length - 1) {
      float64Array[index2] = apply(length - 2);
    } else {
      const value = apply(index2 - 1);
      const value2 = apply(index2);
      const value3 = items2[index2] - items2[index2 - 1];
      const value4 = items2[index2 + 1] - items2[index2];
      const value5 = 2 * value4 + value3;
      const value6 = value4 + 2 * value3;
      float64Array[index2] = (value5 + value6) / (value5 / value + value6 / value2);
    }
  }
  const apply2 = value7 => {
    let result = 0;
    for (; result < length - 2 && value7 >= items2[result + 1];) {
      result++;
    }
    return result;
  };
  return {
    id,
    mirror,
    at: value7 => {
      if (length < 2 || value7 <= items2[0]) {
        return items[0] + (value7 - items2[0]) * float64Array[0];
      }
      if (value7 >= items2[length - 1]) {
        return items[length - 1] + (value7 - items2[length - 1]) * float64Array[length - 1];
      }
      const value8 = apply2(value7);
      const value9 = items2[value8 + 1] - items2[value8];
      const ratio = (value7 - items2[value8]) / value9;
      const value10 = ratio * ratio;
      const value11 = value10 * ratio;
      return (2 * value11 - 3 * value10 + 1) * items[value8] + (value11 - 2 * value10 + ratio) * value9 * float64Array[value8] + (3 * value10 - 2 * value11) * items[value8 + 1] + (value11 - value10) * value9 * float64Array[value8 + 1];
    },
    rate: value7 => {
      if (length < 2 || value7 <= items2[0]) {
        return float64Array[0];
      }
      if (value7 >= items2[length - 1]) {
        return float64Array[length - 1];
      }
      const value8 = apply2(value7);
      const value9 = items2[value8 + 1] - items2[value8];
      const ratio = (value7 - items2[value8]) / value9;
      const value10 = ratio * ratio;
      return (6 * value10 - 6 * ratio) * items[value8] / value9 + (3 * value10 - 4 * ratio + 1) * float64Array[value8] + (6 * ratio - 6 * value10) * items[value8 + 1] / value9 + (3 * value10 - 2 * ratio) * float64Array[value8 + 1];
    }
  };
}
const contactsLimit2 = 9.81;
const contactsResult1 = Array.from({
  length: poseSize
}, (first, second) => second).filter(item => !recordedPoseChannels.includes(item));
function contactsHelper2(name, dur, record, w = {}) {
  let result = null;
  let result2 = null;
  const apply = () => result ?? (getMotion()?.acts.has(record.id) ? result = contactsHelper4(name, dur, record, w) : result2 ??= contactsHelper3(w.base));
  return {
    name,
    dur,
    loop: false,
    lag: 0,
    mask: makePoseMask(w.mask),
    get times() {
      return apply().times;
    },
    get val() {
      return apply().val;
    },
    get inn() {
      return apply().inn;
    },
    get out() {
      return apply().out;
    },
    get mean() {
      return apply().mean;
    },
    get span() {
      return apply().span;
    }
  };
}
function contactsHelper3(value) {
  const pose = makePose(value ?? {});
  const float64Array = new Float64Array(poseSize);
  return {
    times: new Float64Array(1),
    val: pose,
    inn: float64Array,
    out: float64Array,
    mean: pose,
    span: float64Array
  };
}
function contactsHelper4(x, y, record, w) {
  const value = getMotion().acts.get(record.id);
  const float64Array = new Float64Array(recordedChannels);
  const float64Array2 = new Float64Array(recordedChannels);
  const float64Array3 = new Float64Array(poseSize);
  const value2 = record.at(0);
  const value3 = record.at(y);
  if (value2 < value.from - .05 || value3 > value.from + (value.n - 1) / captureHz + .05) {
    console.warn(`${x}: ${record.id} has only ${value.from.toFixed(2)} to ${(value.from + (value.n - 1) / captureHz).toFixed(2)} s, wanted ${value2.toFixed(2)} to ${value3.toFixed(2)}`);
  }
  const items = [0];
  for (let index = 0; index < y - .012;) {
    index = Math.min(y, index + motionClamp(1 / (captureHz * Math.max(.1, record.rate(index))), 1 / 60, 1 / 30));
    if (y - index < .012) {
      index = y;
    }
    items.push(index);
  }
  const value4 = w.flight?.filter(value15 => value15 > 0 && value15 < y) ?? [];
  const apply = value15 => {
    let result3 = 0;
    for (let index7 = 1; index7 < items.length; index7++) {
      if (Math.abs(items[index7] - value15) < Math.abs(items[result3] - value15)) {
        result3 = index7;
      }
    }
    if (result3 > 0 && result3 < items.length - 1 && Math.abs(items[result3] - value15) < .012) {
      items[result3] = value15;
    } else {
      items.splice(items.findIndex(item => item > value15), 0, value15);
    }
  };
  value4.forEach(apply);
  if (w.anew !== undefined && w.anew > .02 && w.anew < y - .02) {
    apply(w.anew);
    items.splice(items.indexOf(w.anew), 0, w.anew);
  }
  const length = items.length;
  const times = Float64Array.from(items);
  const val = new Float64Array(length * poseSize);
  const inn = new Float64Array(length * poseSize);
  const out = new Float64Array(length * poseSize);
  const value5 = keyframedClip(x, y, w.keys?.length ? w.keys : [{
    t: 0,
    pose: {},
    ease: "flow"
  }], {
    base: w.base ?? {}
  });
  const float64Array4 = new Float64Array(poseSize);
  const value6 = w.over ? makePoseMask({
    hips: 0,
    torso: 0,
    head: 0,
    L: 0,
    R: 0,
    legs: 0,
    ...w.over.mask
  }) : null;
  if (value6) {
    value6[poseSize - 1] = 0;
  }
  if (value6) {
    value6[lookWeight] = w.over.mask.head ?? 0;
  }
  const items2 = [...contactsResult1, ...(w.own ?? [])];
  const mix = w.mix;
  const value7 = mix && getMotion().acts.get(mix.take.id);
  const value8 = mix?.mask ? makePoseMask({
    hips: 0,
    torso: 0,
    head: 0,
    L: 0,
    R: 0,
    legs: 0,
    ...mix.mask
  }) : null;
  if (mix && !value7) {
    console.warn(`${x}: no recording ${mix.take.id}`);
  }
  const [value9, value10] = w.flight ? [record.at(w.flight[0]), record.at(w.flight[1])] : [0, 0];
  const ratio = contactsLimit2 / value.unit;
  const apply2 = (x2, target, z) => {
    const value15 = record.at(x2);
    sampleMotionFrame(value, Math.min(value.n - 1, Math.max(0, (value15 - value.from) * captureHz)), record.mirror, float64Array, float64Array2);
    for (let index7 = 0; index7 < recordedPoseChannels.length; index7++) {
      float64Array3[recordedPoseChannels[index7]] = float64Array[index7];
    }
    sampleKeyframes(value5, x2, float64Array4);
    for (const item of items2) {
      float64Array3[item] = float64Array4[item];
    }
    if (value15 > value9 && value15 < value10) {
      float64Array3[hipY] -= .5 * ratio * (value15 - value9) * (value10 - value15);
    }
    if (mix && value7 && x2 > mix.from) {
      const value16 = motionSmoothstep(mix.from, mix.to, x2);
      const value17 = mix.take.at(x2);
      const value18 = mix.flight ?? w.flight;
      sampleMotionFrame(value7, Math.min(value7.n - 1, Math.max(0, (value17 - value7.from) * captureHz)), mix.take.mirror, float64Array, float64Array2);
      for (let index8 = 0; index8 < recordedPoseChannels.length; index8++) {
        const recordedPoseChannel = recordedPoseChannels[index8];
        let result3 = float64Array[index8];
        if (recordedPoseChannel === hipY && value18 && value17 > mix.take.at(value18[0]) && value17 < mix.take.at(value18[1])) {
          result3 -= .5 * contactsLimit2 / value7.unit * (value17 - mix.take.at(value18[0])) * (mix.take.at(value18[1]) - value17);
        }
        if (recordedPoseChannel === pelvisYaw || recordedPoseChannel === pelvisRoll || recordedPoseChannel === pelvisPitch) {
          result3 -= 360 * Math.round((result3 - float64Array3[recordedPoseChannel]) / 360);
        }
        float64Array3[recordedPoseChannel] += (result3 - float64Array3[recordedPoseChannel]) * value16 * (value8 ? value8[recordedPoseChannel] : 1);
      }
    }
    for (const item2 of [leftArm, rightArm]) {
      const value19 = float64Array3[item2 + shoulderPitch];
      const distance = Math.hypot(value19, float64Array3[item2 + shoulderSpread]);
      float64Array3[item2 + clavicleRoll] += motionClamp(value19 * .05, -7, 8);
      float64Array3[item2 + claviclePitch] += Math.max(0, distance - 40) * .09;
    }
    if (value6) {
      sampleKeyframes(w.over.clip, x2, float64Array4);
      for (let index9 = 0; index9 < poseSize; index9++) {
        if (value6[index9]) {
          float64Array3[index9] += (float64Array4[index9] - float64Array3[index9]) * value6[index9];
        }
      }
    }
    w.shape?.(float64Array3, x2);
    target.set(float64Array3, z);
  };
  for (let index2 = 0; index2 < length; index2++) {
    apply2(times[index2] + (index2 > 0 && times[index2 - 1] === times[index2] ? 1e-7 : 0), val, index2 * poseSize);
  }
  const value11 = .004;
  const float64Array5 = new Float64Array(poseSize);
  const float64Array6 = new Float64Array(poseSize);
  for (let index3 = 0; index3 < length; index3++) {
    const time = times[index3];
    const value12 = index3 * poseSize;
    const value13 = value4.includes(time);
    const maxValue = Math.max(0, time - value11);
    const minValue = Math.min(y, time + value11);
    apply2(maxValue, float64Array5, 0);
    apply2(minValue, float64Array6, 0);
    for (let index4 = 0; index4 < poseSize; index4++) {
      inn[value12 + index4] = out[value12 + index4] = (float64Array6[index4] - float64Array5[index4]) / (minValue - maxValue);
      if (value13) {
        inn[value12 + index4] = (val[value12 + index4] - float64Array5[index4]) / (time - maxValue);
        out[value12 + index4] = (float64Array6[index4] - val[value12 + index4]) / (minValue - time);
      } else {
        if (times[index3 + 1] === time) {
          inn[value12 + index4] = out[value12 + index4] = (val[value12 + index4] - float64Array5[index4]) / (time - maxValue);
        } else {
          if (index3 > 0 && times[index3 - 1] === time) {
            inn[value12 + index4] = out[value12 + index4] = (float64Array6[index4] - val[value12 + index4]) / (minValue - time);
          }
        }
      }
    }
  }
  const mean = new Float64Array(poseSize);
  const span = new Float64Array(poseSize);
  for (let index5 = 0; index5 < poseSize; index5++) {
    let result = val[index5];
    let result2 = val[index5];
    for (let index6 = 1; index6 < length; index6++) {
      const value14 = val[index6 * poseSize + index5];
      result = Math.min(result, value14);
      result2 = Math.max(result2, value14);
      mean[index5] += (value14 + val[(index6 - 1) * poseSize + index5]) / 2 * ((times[index6] - times[index6 - 1]) / y);
    }
    span[index5] = result2 - result;
  }
  return {
    times,
    val,
    inn,
    out,
    mean,
    span
  };
}
const contactsLimit3 = 7.5;
const contactsLimit4 = 30;
const contactsLimit5 = 850;
const contactsLimit6 = 9.5;
const contactsLimit7 = 18;
const contactsLimit8 = 12;
const contactsLimit9 = 24;
const contactsLimit10 = 300;
const contactsLimit11 = 2.5;
const contactsLimit12 = .07;
const contactsLimit13 = .97;
const contactsLimit14 = 140;
const contactsLimit15 = 1.35;
const contactsTable2 = [3.2, 1.45];
const contactsLimit16 = 4.6;
const contactsLimit17 = 6;
// Describe a swing in clip seconds with angles in degrees and distances in hundredths of rig height, leaving foot selection, lateral offset and turn direction to be mirrored at playback.
const createScriptedStep = (foot, startSeconds, endSeconds, offsetX, offsetZ, yawDegrees = 0, liftHeight = 5, heelDegrees = 34, forwardArc = 0, turnDirection = 0, endPitchDegrees = 0) => ({
  f: foot,
  t0: startSeconds,
  t1: endSeconds,
  x: offsetX,
  z: offsetZ,
  yaw: yawDegrees,
  h: liftHeight,
  heel: heelDegrees,
  out: forwardArc,
  way: turnDirection,
  up: endPitchDegrees
});
const contactsHelper5 = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  lift: 0,
  down: true,
  sx: 0,
  sz: 0,
  syaw: 0,
  spitch: 0,
  slift: 0,
  turn: 0,
  u: 1,
  dur: .2,
  h: .05,
  since: 1,
  late: false,
  from: 0,
  pace: 0,
  gx: 0,
  gz: 0,
  job: -1,
  t0: 0,
  t1: 0,
  tug: false,
  pivot: false,
  bend: .3,
  fold: 0,
  want: .3,
  tip: 0,
  was: 0,
  hang: 0,
  droop: 0,
  shown: 0,
  more: 0,
  moreV: 0,
  moreTip: 0,
  wx: 0,
  wy: 0,
  wz: 0,
  px: 0,
  py: 0,
  pz: 0,
  ex: 0,
  ey: 0,
  ez: 0
});
// Allocate per-athlete inputs for world motion, local stance targets in left/right order, cadence in cycles per second, contact fraction and leg reach limits.
const createFootPlacementInput = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  vx: 0,
  vz: 0,
  speed: 0,
  ax: 0,
  az: 0,
  dt: 0,
  nx: [.12, -.12],
  nz: [0, 0],
  nyaw: [.1, -.1],
  nheel: [0, 0],
  pelvis: 0,
  facing: 0,
  spin: 0,
  cadence: 1,
  duty: .6,
  ahead: .5,
  offset: .5,
  reach: .4,
  trail: .6,
  leg: .88,
  tight: 1,
  width: .09,
  toeOut: .08,
  heel: [.05, .05],
  knee: [.03, .03],
  kickPitch: .8,
  offPitch: .7,
  strike: -.3,
  leanX: 0,
  leanZ: 0,
  plant: 0,
  outside: 0,
  propX: 0,
  propZ: 0,
  slide: 0,
  thigh: 108,
  cross: false,
  stop: "stride",
  brake: 30,
  load: 0,
  patience: .12,
  quick: 1,
  tape: null,
  scale: .0195,
  toe: .16,
  kick: 0,
  knees: 1,
  heels: 1,
  offX: 0,
  offZ: 0,
  hip: .95,
  jx: [0, 0],
  jz: [0, 0],
  jy: [.9, .9]
});
const contactsLimit18 = 14;
const contactsLimit19 = .6;
const contactsHelper6 = value => {
  const value2 = Math.pow(value, .7);
  const value3 = 4 * value2 * (1 - value2);
  return value3 * value3;
};
// Estimate how far a plant has progressed from travel along the stride and remaining trailing reach, returning zero for stance travel of 0.3 court units or less and capping the result at one.
const estimateStanceProgress = (foot, input, directionX, directionZ, stanceTravel, plantLead) => {
  if (stanceTravel <= .3) {
    return 0;
  }
  const alongTrack = (input.x - foot.x) * directionX + (input.z - foot.z) * directionZ;
  const signedTrail = alongTrack > 0 ? Math.hypot(input.x - foot.x, input.z - foot.z) : alongTrack;
  return Math.min(1, Math.max((alongTrack + plantLead) / stanceTravel - .12, 1 + (signedTrail - input.trail) / .28));
};
const contactsLimit20 = 12;
// Predict stopping distance in court units as speed times 1/12 second until speed exceeds deceleration / 12, then use a quadratic curve with matching slope.
const estimateStoppingDistance = (speed, deceleration) => speed > deceleration / contactsLimit20 ? speed * speed / (2 * deceleration) + deceleration / (2 * contactsLimit20 * contactsLimit20) : speed / contactsLimit20;
// Blend strike pitch toward a speed-dependent midstance angle in radians, then roll toward the direction-scaled toe-off pitch starting at 40% of stance.
const computeStancePitch = (input, stanceProgress, toeOffScale) => {
  const midstancePitch = .6 * Math.max(0, input.strike) * motionSmoothstep(3, 6, input.speed);
  return motionLerp(input.strike, midstancePitch, motionSmoothstep(0, input.strike > 0 ? .32 : .16, stanceProgress)) + (input.offPitch * toeOffScale - midstancePitch) * Math.pow(motionSmoothstep(.4, 1.02, stanceProgress), 1.25);
};
const contactsHelper7 = (x, y, z) => motionUnit(.3 + y * Math.sin(x.yaw) + z * Math.cos(x.yaw));
const contactsHelper8 = value => 5.26 * Math.pow(value, 1.02) * Math.pow(1 - value, 1.42);
const contactsHelper9 = value => 14.8 * value * value * value * Math.pow(1 - value, 1.35);
const contactsLimit21 = -2;
const contactsLimit22 = -1;
const contactsLimit23 = .32;
const contactsLimit24 = .5;
// List each braking step as forward offset, half-width, yaw in radians, lift and minimum duration in seconds, with all three distances scaled by leg length.
const stopStepPatterns = {
  stride: [[.27, .13, .08, .05, .075], [-.12, .2, .5, .06, .13]],
  jump: [[.17, .22, .14, .13, .14], [.11, .22, .2, .13, .14]],
  slide: [[.5, .1, -.4, .05, .085], [-.27, .2, .75, .04, .14]],
  chop: [[.16, .15, .1, .045, .055], [.22, .16, .15, .045, .07], [.03, .18, .2, .055, .085], [.07, .19, .24, .055, .095]]
};
// Track world-space feet across stand, gait, halt, script, tape and air modes, reporting pre-contact downward speed only on new landings and suppressing strikes after reset or when dt < 0.0001 seconds.
class FootPlacementController {
  f = [contactsHelper5(), contactsHelper5()];
  phase = 0;
  mode = "stand";
  began = false;
  first = 0;
  done = false;
  caught = -1;
  asks = 0;
  strays = new Float64Array(4);
  count = 0;
  next = 0;
  hx = 0;
  hz = 1;
  hv = 0;
  last = [contactsLimit21, contactsLimit21];
  waits = 0;
  outer = -1;
  spent = false;
  beat = 1;
  fresh = true;
  steps = null;
  at = 0;
  rest = [new Float64Array(10), new Float64Array(10)];
  lured = new Float64Array(4);
  leapt = [true, true];
  flew = false;
  skim = new Float64Array(2);
  glide = new Float64Array(4);
  glideV = new Float64Array(4);
  goes = new Float64Array(4);
  age = new Float64Array(2);
  due = new Float64Array(2).fill(.2);
  mend = new Float64Array(2);
  struck = new Float64Array(2).fill(-1);
  swept = new Float64Array(2);
  reset() {
    this.fresh = true;
    this.phase = 0;
    this.asks = 0;
    this.waits = 0;
    this.outer = -1;
    this.spent = false;
    this.caught = -1;
    this.count = 0;
    this.done = false;
    this.mode = "stand";
  }
  lift(footIndex, duration, height) {
    const foot = this.f[footIndex];
    const velocityWeight = foot.down ? 0 : 1;
    foot.ex = foot.wx * velocityWeight;
    foot.ey = Math.max(foot.wy, -foot.lift / duration) * velocityWeight;
    foot.ez = foot.wz * velocityWeight;
    foot.down = false;
    foot.u = 0;
    foot.dur = duration;
    foot.h = height;
    foot.from = 0;
    foot.pace = 0;
    foot.late = false;
    foot.job = -1;
    foot.tug = false;
    foot.pivot = false;
    foot.gx = foot.gz = 0;
    foot.sx = foot.x;
    foot.sz = foot.z;
    foot.syaw = foot.yaw;
    foot.spitch = foot.pitch;
    foot.slift = foot.lift;
    foot.turn = 0;
  }
  head(foot, targetYaw, weight) {
    foot.turn += signedAngle(targetYaw - foot.syaw - foot.turn);
    foot.yaw = foot.syaw + foot.turn * weight;
  }
  chase(footIndex, input, targetX, targetZ, resetTracking) {
    const foot = this.f[footIndex];
    const deltaSeconds = input.dt;
    const base = footIndex * 2;
    const previousTargets = this.lured;
    const reachOffsets = this.pulled;
    if (deltaSeconds < 1e-4) {
      return true;
    }
    if (resetTracking) {
      reachOffsets[base] = reachOffsets[base + 1] = 0;
    } else {
      const value4 = Math.exp(-8 * deltaSeconds);
      reachOffsets[base] *= value4;
      reachOffsets[base + 1] *= value4;
      targetX += reachOffsets[base];
      targetZ += reachOffsets[base + 1];
    }
    const speedLimit = Math.min(Math.max(contactsLimit8, 1.5 * input.speed), contactsLimit9 * (.95 * input.leg - foot.lift));
    const velocityScale = Math.min(1, 1.4 * speedLimit / Math.max(.001, Math.hypot(foot.wx - input.vx, foot.wz - input.vz)));
    const initialVx = input.vx + (foot.wx - input.vx) * velocityScale;
    const initialVz = input.vz + (foot.wz - input.vz) * velocityScale;
    const targetVx = resetTracking ? initialVx : (targetX - previousTargets[base]) / deltaSeconds;
    const targetVz = resetTracking ? initialVz : (targetZ - previousTargets[base + 1]) / deltaSeconds;
    const errorX = targetX - targetVx * deltaSeconds - foot.x;
    const errorZ = targetZ - targetVz * deltaSeconds - foot.z;
    const distance = Math.hypot(errorX, errorZ);
    const correctionRate = distance > 1e-6 ? Math.min(1 / deltaSeconds, Math.sqrt(2 * contactsLimit10 / distance)) : 0;
    let nextVx = targetVx + errorX * correctionRate;
    let nextVz = targetVz + errorZ * correctionRate;
    const relativeVx = nextVx - input.vx;
    const relativeVz = nextVz - input.vz;
    const relativeSpeed = Math.hypot(relativeVx, relativeVz);
    if (relativeSpeed > speedLimit) {
      nextVx = input.vx + relativeVx * speedLimit / relativeSpeed;
      nextVz = input.vz + relativeVz * speedLimit / relativeSpeed;
    }
    {
      const cosine = Math.cos(foot.pitch);
      const sine = Math.sin(Math.abs(foot.pitch));
      const value5 = foot.pitch > 0 ? input.toe * (1 - cosine) : 0;
      const value6 = foot.x + Math.sin(foot.yaw) * value5 - input.jx[footIndex];
      const value7 = foot.z + Math.cos(foot.yaw) * value5 - input.jz[footIndex];
      const value8 = input.jy[footIndex] - foot.lift - .09 * input.leg * cosine - input.toe * sine;
      const magnitude = Math.sqrt(Math.max(.01, (motionLerp(contactsLimit15, contactsLimit13, motionSmoothstep(.1, .5, foot.u)) * input.leg) ** 2 - value8 * value8));
      const value9 = Math.hypot(value6, value7) || 1e-6;
      const value10 = magnitude - value9;
      const ratio = ((nextVx - input.vx) * value6 + (nextVz - input.vz) * value7) / value9;
      const value11 = value10 > 0 ? Math.sqrt(2 * contactsLimit14 * value10) : value10 * 22;
      if (ratio > value11) {
        const ratio2 = Math.min(ratio - value11, contactsLimit10 * deltaSeconds) / value9;
        nextVx -= ratio2 * value6;
        nextVz -= ratio2 * value7;
        reachOffsets[base] -= ratio2 * value6 * deltaSeconds;
        reachOffsets[base + 1] -= ratio2 * value7 * deltaSeconds;
        targetX -= ratio2 * value6 * deltaSeconds;
        targetZ -= ratio2 * value7 * deltaSeconds;
      }
    }
    const deltaVx = nextVx - initialVx;
    const deltaVz = nextVz - initialVz;
    const velocityChange = Math.hypot(deltaVx, deltaVz);
    const maxChange = contactsLimit10 * deltaSeconds;
    if (velocityChange > maxChange) {
      nextVx = initialVx + deltaVx * maxChange / velocityChange;
      nextVz = initialVz + deltaVz * maxChange / velocityChange;
    }
    foot.x += nextVx * deltaSeconds;
    foot.z += nextVz * deltaSeconds;
    previousTargets[base] = targetX;
    previousTargets[base + 1] = targetZ;
    return Math.hypot(foot.x - targetX, foot.z - targetZ) < .012;
  }
  carry(foot, input, targetX, targetZ) {
    const carriedX = foot.x + input.vx * input.dt;
    const carriedZ = foot.z + input.vz * input.dt;
    const errorX = targetX - carriedX;
    const errorZ = targetZ - carriedZ;
    const speedLimit = Math.min(contactsLimit6, contactsLimit7 * (.95 * input.leg - foot.lift));
    const correctionWeight = Math.min(1, speedLimit * input.dt / Math.max(1e-6, Math.hypot(errorX, errorZ)));
    foot.x = carriedX + errorX * correctionWeight;
    foot.z = carriedZ + errorZ * correctionWeight;
  }
  pitch(foot, targetPitch, deltaSeconds) {
    if (deltaSeconds < 1e-4) {
      return;
    }
    const targetRate = motionClamp((targetPitch - foot.pitch) / deltaSeconds, -contactsLimit4, contactsLimit4);
    const maxRateChange = contactsLimit5 * deltaSeconds;
    foot.pitch += (foot.tip === foot.tip ? motionClamp(targetRate, foot.tip - maxRateChange, foot.tip + maxRateChange) : targetRate) * deltaSeconds;
  }
  aims = new Float64Array(2);
  anew = [true, true];
  tips(footIndex, targetPitch, deltaSeconds, resetRate) {
    const foot = this.f[footIndex];
    if (deltaSeconds < 1e-4) {
      return;
    }
    const accelerationLimit = 620;
    const targetRate = resetRate ? 0 : motionClamp((targetPitch - this.aims[footIndex]) / deltaSeconds, -contactsLimit4, contactsLimit4);
    const pitchError = targetPitch - foot.pitch;
    const brakingRate = Math.sqrt(2 * accelerationLimit * Math.abs(pitchError - targetRate * deltaSeconds));
    const previousRate = foot.tip === foot.tip ? foot.tip : targetRate;
    const rate = motionClamp(motionClamp(pitchError / deltaSeconds, targetRate - brakingRate, targetRate + brakingRate), previousRate - accelerationLimit * deltaSeconds, previousRate + accelerationLimit * deltaSeconds);
    foot.pitch += motionClamp(rate, -contactsLimit4, contactsLimit4) * deltaSeconds;
    this.aims[footIndex] = targetPitch;
  }
  plant(footIndex) {
    const foot = this.f[footIndex];
    if (foot.hang > .02) {
      foot.pitch = foot.shown;
    }
    if (!foot.down && !this.fresh) {
      this.settles(footIndex, false);
    }
    foot.down = true;
    foot.u = 1;
    foot.lift = 0;
    foot.since = 0;
    foot.late = false;
    foot.job = -1;
    foot.pivot = false;
  }
  update(mode, input, steps, clipSeconds, mirror, rigScale) {
    const {
      struck: strikeSpeeds,
      swept: sweepSpeeds
    } = this;
    const suppressStrikes = this.fresh || input.dt < 1e-4;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = this.f[index16];
      strikeSpeeds[index16] = suppressStrikes || value4.down ? -1 : Math.max(0, -value4.wy);
      sweepSpeeds[index16] = Math.hypot(value4.wx, value4.wz);
    }
    this.put(mode, input, steps, clipSeconds, mirror, rigScale);
    for (let index17 = 0; index17 < 2; index17++) {
      if (!this.f[index17].down) {
        strikeSpeeds[index17] = -1;
      }
    }
  }
  put(mode, input, steps, clipSeconds, mirror, rigScale) {
    const sinYaw = Math.sin(input.yaw);
    const cosYaw = Math.cos(input.yaw);
    this.began = false;
    if (this.fresh) {
      this.fresh = false;
      for (let index16 = 0; index16 < 2; index16++) {
        const point = this.f[index16];
        point.x = input.x + input.nx[index16] * cosYaw + input.nz[index16] * sinYaw;
        point.z = input.z - input.nx[index16] * sinYaw + input.nz[index16] * cosYaw;
        point.yaw = input.yaw + input.nyaw[index16];
        point.pitch = input.nheel[index16];
        point.lift = 0;
        point.down = true;
        point.u = 1;
        point.since = 1;
        point.fold = point.tip = point.was = NaN;
        point.wx = point.wy = point.wz = 0;
        point.px = point.x;
        point.py = 0;
        point.pz = point.z;
      }
      this.phase = 0;
      this.beat = input.cadence;
      if (mode === "gait") {
        const {
          x: input2,
          z: input3,
          dt
        } = input;
        input.dt = 1 / (24 * input.cadence);
        for (let index17 = 0, index18 = 0; index17 < 96 && !(index17 > 48 && this.phase < index18); index17++) {
          index18 = this.phase;
          input.x += input.vx * input.dt;
          input.z += input.vz * input.dt;
          this.gait(input, false, sinYaw, cosYaw);
        }
        const value4 = input2 - input.x;
        const value5 = input3 - input.z;
        for (const item29 of this.f) {
          item29.x += value4;
          item29.sx += value4;
          item29.gx += value4;
          item29.px = item29.x;
          item29.z += value5;
          item29.sz += value5;
          item29.gz += value5;
          item29.pz = item29.z;
          item29.py = item29.lift;
        }
        input.x = input2;
        input.z = input3;
        input.dt = dt;
        this.mode = mode;
      } else if (mode === "tape") {
        this.play(input, input.tape, true, true);
      } else if (mode === "script" && steps) {
        for (const step of steps) {
          if (clipSeconds >= step.t1) {
            const point2 = this.f[step.f === "L" !== mirror ? 0 : 1];
            const value6 = mirror ? -1 : 1;
            const value7 = step.x * rigScale * value6;
            const value8 = step.z * rigScale;
            point2.x = input.x + value7 * cosYaw + value8 * sinYaw;
            point2.z = input.z - value7 * sinYaw + value8 * cosYaw;
            point2.yaw = input.yaw + step.yaw * value6 * (Math.PI / 180);
          }
        }
      }
    }
    if (this.mode === "air") {
      for (const item30 of this.f) {
        this.clock(item30, input.dt);
      }
    }
    if (mode === "air") {
      this.mode = mode;
      this.asks = 0;
      for (const item31 of this.f) {
        item31.tip = (item31.pitch - item31.was) / Math.max(input.dt, .001);
        item31.was = item31.pitch;
        item31.down = false;
        item31.u = 1;
        item31.since = 0;
        item31.job = -1;
      }
      return;
    }
    const previousMode = this.mode;
    this.flew = previousMode === "air";
    if (mode === "tape") {
      this.mode = mode;
      this.asks = 0;
      this.caught = -1;
      this.steps = steps;
      this.at = clipSeconds;
      for (const item32 of this.f) {
        item32.since += input.dt;
        item32.tip = (item32.pitch - item32.was) / Math.max(input.dt, .001);
        item32.was = item32.pitch;
      }
      this.play(input, input.tape, previousMode !== "tape", false);
      for (const item33 of this.f) {
        this.clock(item33, input.dt);
      }
      return;
    }
    const scriptRestarted = mode === "script" && (steps !== this.steps || clipSeconds < this.at - .05);
    this.steps = steps;
    this.at = clipSeconds;
    if (previousMode === "air") {
      for (let index19 = 0; index19 < 2; index19++) {
        if (mode === "script" && steps?.some(value10 => (value10.f === "L" !== mirror ? 0 : 1) === index19 && clipSeconds >= value10.t0 && clipSeconds < value10.t1)) {
          continue;
        }
        const value9 = this.f[index19];
        if (value9.lift > .07 && this.f[1 - index19].lift < value9.lift - .04) {
          this.lift(index19, motionClamp(value9.lift * .6, .08, .16), 0);
          continue;
        }
        value9.pitch = motionClamp(value9.pitch, 0, .5);
        this.plant(index19);
      }
    } else if ((previousMode !== mode || scriptRestarted) && mode !== "halt") {
      for (let index20 = 0; index20 < 2; index20++) {
        if (!this.f[index20].down) {
          this.lift(index20, motionClamp((1 - this.f[index20].u) * this.f[index20].dur, .07, .16), .02);
        }
      }
    }
    this.mode = mode;
    if (mode !== "stand") {
      this.asks = 0;
    }
    for (const item34 of this.f) {
      item34.since += input.dt;
      item34.tip = (item34.pitch - item34.was) / Math.max(input.dt, .001);
      item34.was = item34.pitch;
    }
    if (mode === "gait") {
      this.caught = -1;
    } else {
      if (this.caught >= 0) {
        this.caught += input.dt;
      }
    }
    if (mode === "gait") {
      this.gait(input, previousMode !== "gait", sinYaw, cosYaw);
    } else {
      if (mode === "halt") {
        this.halt(input, previousMode !== "halt", sinYaw, cosYaw);
      } else {
        if (mode === "script" && steps) {
          this.script(input, steps, clipSeconds, mirror, rigScale, sinYaw, cosYaw);
        } else {
          if (previousMode !== "stand") {
            this.strays.fill(0);
          }
          this.stand(input, sinYaw, cosYaw);
        }
      }
    }
    for (const item35 of this.f) {
      this.clock(item35, input.dt);
    }
  }
  clock(foot, deltaSeconds) {
    if (deltaSeconds > 1e-4) {
      const value4 = foot.down ? 0 : 1 / deltaSeconds;
      foot.wx = (foot.x - foot.px) * value4;
      foot.wy = (foot.lift - foot.py) * value4;
      foot.wz = (foot.z - foot.pz) * value4;
    }
    foot.px = foot.x;
    foot.py = foot.lift;
    foot.pz = foot.z;
  }
  strayed(input, tape, sinFacing, cosFacing) {
    const sample = tape.now;
    const sampleScale = input.scale;
    let correctionFoot = -1;
    let worstError = 1;
    for (let index16 = 0; index16 < 2; index16++) {
      const point = this.f[index16];
      const value4 = footOffset + index16 * footChannels;
      const value5 = sample[value4 + footSideways] * sampleScale;
      const value6 = sample[value4 + footForward] * sampleScale;
      if (point.since < .09 || tape.left[index16] < .16) {
        continue;
      }
      const value7 = input.x + value5 * cosFacing + value6 * sinFacing + input.offX - point.x - Math.sin(point.yaw) * input.toe;
      const value8 = input.z - value5 * sinFacing + value6 * cosFacing + input.offZ - point.z - Math.cos(point.yaw) * input.toe;
      const value9 = Math.hypot(value7, value8) / (.2 * input.hip) + Math.abs(signedAngle(input.facing + sample[value4 + footYaw] * toRadians - point.yaw)) / 1.1;
      if (value9 > worstError) {
        worstError = value9;
        correctionFoot = index16;
      }
    }
    return correctionFoot;
  }
  reach(footIndex, input, tape) {
    const sample = tape.now;
    const sampleScale = input.scale;
    const sinFacing = Math.sin(input.facing);
    const cosFacing = Math.cos(input.facing);
    const sampleSpeed = Math.hypot(sample[rootVelocity], sample[rootVelocity + 1]);
    const directionX = sampleSpeed > 14 ? sample[rootVelocity + 1] / sampleSpeed : 0;
    const directionZ = sampleSpeed > 14 ? sample[rootVelocity] / sampleSpeed : 0;
    const strideCorrection = (tape.drift[footIndex * 2] * directionX + tape.drift[footIndex * 2 + 1] * directionZ) * (tape.stride - 1);
    const driftX = (tape.drift[footIndex * 2] + strideCorrection * directionX) * sampleScale;
    const driftZ = (tape.drift[footIndex * 2 + 1] + strideCorrection * directionZ) * sampleScale;
    const lookaheadSeconds = tape.stops ? Math.min(tape.half[footIndex], .05) : tape.half[footIndex];
    this.ahead[0] = input.vx * lookaheadSeconds + driftX * cosFacing + driftZ * sinFacing + input.offX;
    this.ahead[1] = input.vz * lookaheadSeconds - driftX * sinFacing + driftZ * cosFacing + input.offZ;
    return this.ahead;
  }
  ahead = new Float64Array(2);
  pulled = new Float64Array(4);
  touch = [0, 0];
  meets = new Float64Array(12);
  tread = null;
  trail = new Float64Array(4);
  settles(footIndex, includeVertical) {
    const tread = this.tread;
    const foot = this.f[footIndex];
    const base = footIndex * 12;
    const trail = this.trail;
    foot.x += trail[footIndex * 2];
    foot.z += trail[footIndex * 2 + 1];
    trail[footIndex * 2] = trail[footIndex * 2 + 1] = 0;
    if (!!tread) {
      foot.x += tread[base + 6];
      foot.z += tread[base + 8];
      foot.wx += tread[base + 9];
      foot.wz += tread[base + 11];
      if (includeVertical) {
        foot.lift = Math.max(0, foot.lift + tread[base + 7]);
        foot.wy += tread[base + 10];
      }
      for (let index16 = 0; index16 < 6; index16++) {
        if (includeVertical || index16 % 3 !== 1) {
          tread[base + index16] += tread[base + 6 + index16];
          tread[base + 6 + index16] = 0;
        }
      }
    }
  }
  play(input, tape, entering, initialize) {
    const sample = tape.now;
    const sampleRates = tape.speed;
    const sampleScale = input.scale;
    const sinFacing = Math.sin(input.facing);
    const cosFacing = Math.cos(input.facing);
    const sampleSpeed = Math.hypot(sample[rootVelocity], sample[rootVelocity + 1]);
    const directionX = sampleSpeed > 14 ? sample[rootVelocity + 1] / sampleSpeed : 0;
    const directionZ = sampleSpeed > 14 ? sample[rootVelocity] / sampleSpeed : 0;
    const strideDelta = tape.stride - 1;
    const playbackRate = tape.rate * (1 + tape.hurry);
    this.phase = tape.phase;
    const speedWeight = motionSmoothstep(4.5, 6.5, input.speed / input.hip);
    const extraKick = tape.reel?.loop ? 0 : input.kick;
    const correctionFoot = !initialize && input.speed < .8 && !tape.acts && tape.down[0] && tape.down[1] && this.f[0].down && this.f[1].down ? this.strayed(input, tape, sinFacing, cosFacing) : -1;
    for (let index16 = 0; index16 < 2; index16++) {
      if (entering) {
        this.touch[index16] = this.flew ? 1 : 0;
      }
      const point = this.f[index16];
      const value4 = footOffset + index16 * footChannels;
      const value5 = this.rest[index16];
      const value6 = tape.down[index16] || tape.left[index16] < .1 && !tape.jumped && (this.touch[index16] > 1 || this.touch[index16] === 1 && point.lift < .02);
      const matches = correctionFoot === index16;
      let result2 = (sample[value4 + footSideways] * directionX + sample[value4 + footForward] * directionZ) * strideDelta;
      const value7 = (sample[value4 + footSideways] + result2 * directionX) * sampleScale;
      const value8 = (sample[value4 + footForward] + result2 * directionZ) * sampleScale;
      result2 = (sampleRates[value4 + footSideways] * directionX + sampleRates[value4 + footForward] * directionZ) * strideDelta;
      const value9 = (sampleRates[value4 + footSideways] + result2 * directionX) * sampleScale * playbackRate;
      const value10 = (sampleRates[value4 + footForward] + result2 * directionZ) * sampleScale * playbackRate;
      result2 = (tape.drift[index16 * 2] * directionX + tape.drift[index16 * 2 + 1] * directionZ) * strideDelta;
      const value11 = (tape.drift[index16 * 2] + result2 * directionX) * sampleScale;
      const value12 = (tape.drift[index16 * 2 + 1] + result2 * directionZ) * sampleScale;
      const value13 = value7 * cosFacing + value8 * sinFacing;
      const value14 = -value7 * sinFacing + value8 * cosFacing;
      let maxValue = Math.max(-.55, sample[value4 + footPitch] * toRadians);
      point.more = point.moreV = point.moreTip = 0;
      if (initialize) {
        const value15 = input.facing + sample[value4 + footYaw] * toRadians;
        point.down = value6;
        point.yaw = value15;
        point.pitch = maxValue;
        point.lift = value6 ? 0 : sample[value4 + footHeight] * sampleScale;
        point.x = input.x + value13 - Math.sin(value15) * input.toe;
        point.z = input.z + value14 - Math.cos(value15) * input.toe;
        point.since = 0;
        this.age[index16] = this.due[index16] = 1;
        value5.fill(0);
        point.u = value6 ? 1 : .5;
        continue;
      }
      if (point.down && value6 && !matches) {
        const value16 = (sampleRates[value4 + footYaw] + sample[rootVelocity + 2]) * toRadians * playbackRate;
        if (Math.abs(value16) > .6) {
          this.spin(point, motionClamp(value16 * input.dt, -.16, .16), point.shown < -.03 ? -.54 * input.toe : input.toe);
        }
        this.tips(index16, maxValue, input.dt, tape.jumped || this.anew[index16]);
        this.anew[index16] = false;
        point.lift = 0;
        point.u = 1;
        continue;
      }
      const value17 = tape.stops ? Math.min(tape.half[index16], .05) : tape.half[index16];
      const minValue = Math.min((value6 ? 0 : tape.left[index16]) + value17 * .5, .16);
      const value18 = this.soon(input.vx, input.ax, minValue);
      const value19 = this.soon(input.vz, input.az, minValue);
      const value20 = value7 + value11;
      const value21 = value8 + value12;
      let result3 = value18 * value17 + value20 * cosFacing + value21 * sinFacing - value13 + input.offX;
      let result4 = value19 * value17 - value20 * sinFacing + value21 * cosFacing - value14 + input.offZ;
      {
        const glide = this.glide;
        const glideV = this.glideV;
        const goes = this.goes;
        const value22 = index16 * 2;
        if (point.down || entering || tape.jumped || tape.skips[index16]) {
          glide[value22] = glide[value22 + 1] = glideV[value22] = glideV[value22 + 1] = 0;
        } else {
          const value23 = result3 - goes[value22];
          const value24 = result4 - goes[value22 + 1];
          const distance = Math.hypot(value23, value24);
          const value25 = distance - contactsLimit11 * input.dt;
          if (value25 > 0) {
            glide[value22] -= value23 * value25 / distance;
            glide[value22 + 1] -= value24 * value25 / distance;
          }
          decaySpring(glide, glideV, value22, 20, input.dt);
          decaySpring(glide, glideV, value22 + 1, 20, input.dt);
        }
        goes[value22] = result3;
        goes[value22 + 1] = result4;
        result3 += glide[value22];
        result4 += glide[value22 + 1];
      }
      const value26 = !value6 && tape.leaps < tape.left[index16];
      const value27 = value6 ? 1 : value26 ? 0 : motionSmoothstep(0, 1, tape.since[index16] / Math.max(.05, tape.since[index16] + tape.left[index16]));
      const value28 = input.facing + sample[value4 + footYaw] * toRadians;
      const value29 = input.x + value13 + result3 * value27;
      const value30 = input.z + value14 + result4 * value27;
      const maxValue2 = Math.max(.05, tape.since[index16] + tape.left[index16]);
      if (extraKick > .01 && !value6 && !value26 && !tape.acts) {
        const value31 = motionUnit(tape.since[index16] / maxValue2);
        const value32 = contactsHelper6(value31);
        point.more = contactsLimit18 * extraKick * value32 * sampleScale;
        point.moreV = contactsLimit18 * extraKick * (contactsHelper6(Math.min(1, value31 + .02)) - value32) * sampleScale / (.02 * maxValue2);
        point.moreTip = contactsLimit19 * extraKick * value32;
        maxValue += point.moreTip;
      }
      const value33 = sampleScale * motionLerp(input.heels, input.knees, motionSmoothstep(-14, 10, sample[value4 + footSideways] * directionX + sample[value4 + footForward] * directionZ));
      const value34 = value6 ? 0 : sample[value4 + footHeight] * value33 + point.more;
      this.age[index16] += input.dt;
      if (point.down || tape.jumped || tape.skips[index16]) {
        this.touch[index16] = 0;
      }
      if (value6 && this.touch[index16] === 1) {
        const meets = this.meets;
        const value35 = index16 * 6;
        this.touch[index16] = 2;
        this.settles(index16, true);
        meets[value35] = point.x + Math.sin(point.yaw) * input.toe;
        meets[value35 + 1] = point.z + Math.cos(point.yaw) * input.toe;
        meets[value35 + 2] = point.wx;
        meets[value35 + 3] = point.wz;
        meets[value35 + 4] = point.lift;
        meets[value35 + 5] = motionClamp(1.8 * point.lift / Math.max(1, -point.wy), .017, .05);
        value5.fill(0);
        value5[3] = signedAngle(point.yaw - value28);
        value5[4] = point.pitch - maxValue;
        this.age[index16] = 0;
        this.due[index16] = .06;
        this.mend[index16] = 0;
        this.anew[index16] = this.leapt[index16] = true;
        point.since = 0;
        point.sx = point.x;
        point.sz = point.z;
      }
      if (point.down || entering || tape.jumped || tape.skips[index16]) {
        const value36 = point.down ? 0 : 1;
        const value37 = value9 * cosFacing + value10 * sinFacing;
        const value38 = -value9 * sinFacing + value10 * cosFacing;
        const value39 = input.dt * value36;
        const value40 = point.tip === point.tip ? point.tip * value36 : 0;
        value5[0] = point.x + point.wx * value39 + Math.sin(point.yaw) * input.toe - value29;
        value5[1] = point.z + point.wz * value39 + Math.cos(point.yaw) * input.toe - value30;
        value5[2] = Math.max(0, point.lift + point.wy * value39) - value34;
        value5[3] = signedAngle(point.yaw - value28);
        value5[4] = point.pitch + value40 * value39 - maxValue;
        value5[5] = point.wx * value36 - (input.vx + value37 + input.spin * value14);
        value5[6] = point.wz * value36 - (input.vz + value38 - input.spin * value13);
        value5[7] = point.wy * value36 - (value6 ? 0 : sampleRates[value4 + footHeight] * value33 * playbackRate + point.moreV);
        value5[8] = -(sampleRates[value4 + footYaw] * toRadians * playbackRate + input.spin) * (1 - value36);
        value5[9] = motionClamp(value40 - sampleRates[value4 + footPitch] * toRadians * playbackRate, -12, 12) * value36;
        this.age[index16] = 0;
        this.anew[index16] = this.leapt[index16] = true;
        const distance2 = Math.hypot(value5[0], value5[1]);
        const value41 = input.dt > 0 && !value6 ? Math.hypot(input.x + value18 * (tape.left[index16] + value17) + value20 * cosFacing + value21 * sinFacing + input.offX - point.x - Math.sin(point.yaw) * input.toe, input.z + value19 * (tape.left[index16] + value17) - value20 * sinFacing + value21 * cosFacing + input.offZ - point.z - Math.cos(point.yaw) * input.toe) / (contactsTable2[0] + contactsTable2[1] * input.speed) : 0;
        this.mend[index16] = matches ? Math.min(.075, .035 + .07 * distance2) : value6 && distance2 > .12 ? Math.max(0, Math.min(.08, .16 * distance2) - point.lift * .5) : 0;
        this.due[index16] = matches ? motionClamp(.17 + .3 * distance2, .19, .34) : value6 ? motionClamp(distance2 / 4 + point.lift * .4, .05, .24) : Math.max(.17, value26 ? tape.leaps : Math.max(Math.min(value41, tape.left[index16] + .09), motionLerp(tape.left[index16], Math.min(tape.left[index16], .13), speedWeight)));
        if (point.down) {
          point.sx = point.x;
          point.sz = point.z;
          point.u = 0;
        }
        point.down = false;
        point.since = 0;
        point.tug = false;
      }
      const value42 = motionUnit(this.age[index16] / this.due[index16]);
      const value43 = 1 - motionSmoothstep(0, 1, value42);
      const value44 = this.age[index16] * (1 - value42) * (1 - value42);
      point.yaw = value28 + (value5[3] + value5[8] * value44) * value43;
      this.tips(index16, maxValue + (value5[4] + value5[9] * value44) * value43, input.dt, this.anew[index16]);
      this.anew[index16] = false;
      const value45 = value29 + (value5[0] + value5[5] * value44) * value43 - Math.sin(point.yaw) * input.toe;
      const value46 = value30 + (value5[1] + value5[6] * value44) * value43 - Math.cos(point.yaw) * input.toe;
      if (value6 && this.touch[index16] === 2) {
        const meets2 = this.meets;
        const value47 = index16 * 6;
        const value48 = motionUnit((this.age[index16] + input.dt) / meets2[value47 + 5]);
        const ratio = (1 - (1 - value48) * (1 - value48) * (1 - value48)) * meets2[value47 + 5] / 3;
        point.x = meets2[value47] + meets2[value47 + 2] * ratio - Math.sin(point.yaw) * input.toe;
        point.z = meets2[value47 + 1] + meets2[value47 + 3] * ratio - Math.cos(point.yaw) * input.toe;
        point.lift = meets2[value47 + 4] * (1 - value48) * (1 - value48);
        point.u = .95;
        point.dur = .1;
        this.leapt[index16] = true;
        if (value48 >= 1) {
          point.down = true;
          point.u = 1;
          point.lift = 0;
          point.since = 0;
          point.tug = false;
          point.pivot = false;
          this.age[index16] = this.due[index16];
          this.touch[index16] = 3;
        }
        continue;
      }
      const value49 = this.chase(index16, input, value45, value46, this.leapt[index16]);
      this.leapt[index16] = false;
      const minValue2 = Math.min(.07, .1 * Math.hypot(point.x - point.sx, point.z - point.sz));
      point.lift = Math.max(0, value34 + (value5[2] + value5[7] * value44) * value43);
      if (!value6) {
        point.lift = Math.max(point.lift, minValue2 * motionSmoothstep(0, .5, value42) * motionSmoothstep(1, .55, Math.max(value42, tape.since[index16] / Math.max(.05, tape.since[index16] + tape.left[index16]))));
      }
      {
        const value50 = input.dt > 1e-4 ? Math.hypot(point.x - point.px, point.z - point.pz) / input.dt : 0;
        const value51 = motionSmoothstep(.03, .2, Math.hypot(point.x - value45, point.z - value46));
        const value52 = contactsLimit12 * motionSmoothstep(1.2, 6, value50) * Math.max(value51 * (value6 ? motionSmoothstep(1, .55, value42) : 1), value6 ? 0 : motionSmoothstep(.01, .07, tape.left[index16]));
        const skim = this.skim;
        skim[index16] += motionClamp(value52 - skim[index16], -1.7 * input.dt, 1.7 * input.dt);
        if (entering) {
          skim[index16] = 0;
        }
        if (skim[index16] > point.lift) {
          point.lift = skim[index16];
        }
      }
      if (this.mend[index16] > 0) {
        const value53 = 4 * value42 * (1 - value42);
        point.lift = Math.max(point.lift, this.mend[index16] * value53);
        point.pitch = Math.max(point.pitch, .5 * value53 * (1 - value42));
        if (value42 >= 1) {
          this.mend[index16] = 0;
        }
      }
      point.u = this.mend[index16] > 0 ? value42 : value6 ? Math.max(.9, value42) : motionUnit(tape.since[index16] / Math.max(.05, tape.since[index16] + tape.left[index16]));
      point.dur = Math.max(.1, tape.since[index16] + tape.left[index16]);
      if (value6 && (value42 >= 1 && (value49 || this.age[index16] > this.due[index16] + .06) || point.lift < .012 && this.mend[index16] <= 0 && (value42 >= 1 && Math.hypot(point.wx, point.wz) < 8 || value49 && value42 > .45 && Math.hypot(point.wx, point.wz) < 3))) {
        this.settles(index16, false);
        point.down = true;
        point.u = 1;
        point.lift = 0;
        point.since = 0;
        point.tug = false;
        point.pivot = false;
        value5[4] = 0;
        this.age[index16] = this.due[index16];
      }
    }
  }
  soon(velocity, acceleration, secondsAhead) {
    const predictedVelocity = velocity + acceleration * secondsAhead;
    if (velocity * acceleration < 0 && velocity * predictedVelocity < 0) {
      return 0;
    }
    return predictedVelocity;
  }
  spin(foot, yawDelta, pivotOffset) {
    const pivotX = foot.x + Math.sin(foot.yaw) * pivotOffset;
    const pivotZ = foot.z + Math.cos(foot.yaw) * pivotOffset;
    foot.yaw += yawDelta;
    foot.x = pivotX - Math.sin(foot.yaw) * pivotOffset;
    foot.z = pivotZ - Math.cos(foot.yaw) * pivotOffset;
  }
  gait(input, entering, sinYaw, cosYaw) {
    const speed = Math.max(input.speed, .01);
    const directionX = input.vx / speed;
    const directionZ = input.vz / speed;
    const lateralFraction = directionX * cosYaw - directionZ * sinYaw;
    if (entering) {
      let result2;
      const [point, point2] = this.f;
      const value4 = (point.x - point2.x) * directionX + (point.z - point2.z) * directionZ;
      if (point.down) {
        if (point2.down) {
          if (Math.abs(lateralFraction) > .7) {
            result2 = lateralFraction > 0 !== input.cross ? 0 : 1;
          } else {
            result2 = Math.abs(value4) < .05 ? input.cross ? 0 : 1 : value4 < 0 ? 0 : 1;
          }
        } else {
          result2 = 1;
        }
      } else {
        result2 = 0;
      }
      const enabled2 = !this.f[result2].down;
      const value5 = enabled2 ? .35 : 0;
      this.phase = input.duty + .02 + (1 - input.duty) * value5 + (result2 ? input.offset : 0);
      this.lift(result2, .2, 0);
      this.f[result2].from = value5;
      this.began = true;
    }
    const pelvisYaw2 = input.yaw + input.pelvis;
    const sideX = Math.cos(pelvisYaw2);
    const sideZ = -Math.sin(pelvisYaw2);
    const stanceTravel = speed * input.duty / input.cadence;
    const plantLead = Math.min(stanceTravel * input.ahead, input.reach);
    if (input.plant < .1) {
      this.outer = -1;
    } else {
      if (this.outer !== input.outside) {
        this.outer = input.outside;
        this.spent = false;
      }
    }
    const cutPlantWeight = this.spent ? 0 : input.plant;
    let phaseCorrection = 0;
    let cadenceScale = 1;
    if (!entering) {
      for (let index16 = 0; index16 < 2; index16++) {
        const value6 = this.f[index16];
        const value7 = index16 === input.outside ? cutPlantWeight : 0;
        let result3 = this.phase - (index16 ? input.offset : 0);
        result3 -= Math.floor(result3);
        if (value6.down && result3 < input.duty) {
          phaseCorrection = Math.max(phaseCorrection, value6.tug ? input.duty - result3 : (Math.max(estimateStanceProgress(value6, input, directionX, directionZ, stanceTravel, plantLead), motionSmoothstep(.5, .9, Math.abs(signedAngle(pelvisYaw2 - value6.yaw)))) * input.duty - result3) * (1 - Math.exp(-22 * input.dt)) * (1 - .8 * value7));
        } else {
          if (value6.down && result3 - input.duty > .4 * (1 - input.duty)) {
            phaseCorrection = Math.max(phaseCorrection, (1 - result3) * (1 - Math.exp(-22 * input.dt)));
          }
        }
        if (value7 > .05) {
          cadenceScale = value6.down ? 1 - .45 * value7 * motionSmoothstep(.2, .08, value6.since) : 1 + 1.7 * value7 * motionSmoothstep(.1, .4, value6.u);
        } else {
          if (!value6.down && value6.u > .4 && result3 < input.duty) {
            cadenceScale *= motionLerp(1, .1, motionSmoothstep(.25, .7, result3 / input.duty));
          }
        }
      }
    }
    const targetCadence = input.cadence * cadenceScale + Math.min(phaseCorrection / Math.max(input.dt, 1e-4), 3);
    this.beat = entering || input.dt < 1e-4 ? input.cadence : motionClamp(targetCadence, this.beat - 60 * input.dt, this.beat + 60 * input.dt);
    this.phase += this.beat * input.dt;
    this.phase -= Math.floor(this.phase);
    for (let index17 = 0; index17 < 2; index17++) {
      const point3 = this.f[index17];
      const value8 = index17 ? -1 : 1;
      const value9 = index17 === input.outside ? cutPlantWeight : 0;
      let result4 = this.phase - (index17 ? input.offset : 0);
      result4 -= Math.floor(result4);
      const value10 = value8 * input.width;
      const value11 = input.slide * (value8 * lateralFraction > 0 ? .03 : -.19 * input.leg) * Math.abs(lateralFraction);
      const value12 = plantLead + value11;
      if (!entering && point3.down && point3.tug && result4 < input.duty && speed > 1.5) {
        this.lift(index17, .2, 0);
        point3.from = (result4 - input.duty) / (1 - input.duty);
        if (index17 === this.outer) {
          this.spent = true;
        }
      }
      const value13 = result4 < input.duty && !(point3.from < 0 && point3.u < .5);
      const ratio = result4 / input.duty;
      if (value13 && point3.down) {
        const value14 = Math.abs((input.x - point3.x) * directionX + (input.z - point3.z) * directionZ + value12 - stanceTravel * ratio);
        if (ratio < .7 && value14 > .42 && value9 < .3 && point3.since > .12) {
          this.lift(index17, .2, 0);
          point3.pace = 1 / motionClamp(value14 / contactsLimit3, .11, .2);
          point3.late = true;
        } else {
          point3.pitch = motionClamp(computeStancePitch(input, Math.max(ratio, estimateStanceProgress(point3, input, directionX, directionZ, stanceTravel, plantLead)), contactsHelper7(point3, directionX, directionZ)), point3.pitch - 11 * input.dt, point3.pitch + motionClamp((point3.tip || 0) + 600 * input.dt, 9, 24) * input.dt);
        }
        continue;
      }
      if (!value13 && (point3.down || point3.late)) {
        const value15 = point3.down ? (result4 - input.duty) / (1 - input.duty) : 0;
        if (value15 > .4 && !point3.tug) {
          continue;
        }
        this.lift(index17, .2, 0);
        if (value15 > .4) {
          point3.from = Math.min(value15, .6);
        }
        if (index17 === this.outer) {
          this.spent = true;
        }
      }
      point3.dur = (1 - input.duty) / input.cadence;
      const ratio2 = 1 / (point3.dur * (1 - point3.from));
      point3.pace = point3.pace ? point3.pace + Math.min(0, ratio2 - point3.pace) * (1 - Math.exp(-10 * input.dt)) : ratio2;
      let result5;
      let result6;
      const maxValue = Math.max(3, contactsLimit17 * (1 - point3.u) / Math.max(point3.lift, .01));
      if (value13) {
        point3.late = true;
        const minValue = Math.min(motionClamp(1.5 * point3.pace, 6, 10), maxValue);
        point3.u = Math.min(1, point3.u + minValue * input.dt);
        result5 = (1 - point3.u) / minValue;
        result6 = Math.max(value12 - stanceTravel * ratio - speed * result5, 0);
      } else {
        point3.u = motionUnit(motionClamp(((result4 - input.duty) / (1 - input.duty) - point3.from) / (1 - point3.from), point3.u + point3.pace * input.dt * .92, point3.u + Math.min(Math.max(point3.pace, 1 / point3.dur) * (2 + .8 * value9), Math.max(maxValue, point3.pace)) * input.dt));
        result5 = (1 - point3.u) * Math.min((1 - point3.from) * point3.dur, 1 / point3.pace) * (1 - .5 * value9);
        result6 = value12 * (1 - .6 * value9);
      }
      const value16 = point3.u;
      const minValue2 = Math.min(result5, .16);
      const value17 = input.vx + input.ax * minValue2;
      const value18 = input.vz + input.az * minValue2;
      const maxValue2 = Math.max(Math.hypot(value17, value18), .4);
      const value19 = motionLerp(directionX, value17 / maxValue2, .7);
      const value20 = motionLerp(directionZ, value18 / maxValue2, .7);
      const value21 = value10 * (1 - .5 * value9);
      const value22 = input.x + input.vx * result5 + input.ax * minValue2 * minValue2 * .5 + value19 * result6 + sideX * value21 - input.leanX - input.propX * value9;
      const value23 = input.z + input.vz * result5 + input.az * minValue2 * minValue2 * .5 + value20 * result6 + sideZ * value21 - input.leanZ - input.propZ * value9;
      if (!point3.gx && !point3.gz) {
        point3.gx = value22;
        point3.gz = value23;
      }
      const value24 = 1 - Math.exp(-26 * input.dt);
      point3.gx += (value22 - point3.gx) * value24;
      point3.gz += (value23 - point3.gz) * value24;
      const value25 = value16 * value16 * (3 - 2 * value16) + (point3.ex || point3.ez ? 0 : .3) * motionSmoothstep(1.5, 4.5, speed) * value16 * (1 - value16) * (1 - value16);
      const value26 = value16 * (1 - value16) * (1 - value16) * (1 - point3.from) * point3.dur;
      this.carry(point3, input, motionLerp(point3.sx, point3.gx, value25) + point3.ex * value26, motionLerp(point3.sz, point3.gz, value25) + point3.ez * value26);
      this.head(point3, pelvisYaw2 + value8 * input.toeOut + motionClamp(input.spin * (result5 + .06), -1.1, 1.1), motionSmoothstep(0, .8, value16));
      const value27 = 1 - Math.max(.55 * value9, .4 * input.plant);
      point3.lift = Math.max(0, Math.min(point3.slift * (1 - value16) * (1 - value16) + (input.heel[index17] * contactsHelper8(value16) + input.knee[index17] * contactsHelper9(value16)) * value27, point3.lift + contactsLimit16 * input.dt));
      const value28 = .27;
      const value29 = input.kickPitch * contactsHelper7(point3, directionX, directionZ);
      const value30 = value16 < value28 ? motionLerp(point3.spitch, value29, value16 / value28 * (2 - value16 / value28)) : motionLerp(value29, input.strike, motionSmoothstep(value28, .93, value16));
      this.pitch(point3, value30, input.dt);
      if (value16 >= 1) {
        this.plant(index17);
      }
    }
  }
  halt(input, entering, sinYaw, cosYaw) {
    const speed = input.speed;
    const pattern = stopStepPatterns[input.stop];
    const stepCount = pattern.length;
    if (entering) {
      if (speed > .05) {
        this.hx = input.vx / speed;
        this.hz = input.vz / speed;
      }
      this.hv = speed;
      for (let index16 = 0; index16 < 2; index16++) {
        const value4 = this.f[index16];
        if (!value4.down && value4.u > .5 && value4.wy <= 0 && value4.lift < .012 && !(value4.bend - value4.want > .2)) {
          this.plant(index16);
        }
      }
      const [point, point2] = this.f;
      const value5 = (point.x - point2.x) * this.hx + (point.z - point2.z) * this.hz;
      const value6 = this.hx * cosYaw - this.hz * sinYaw;
      this.next = Math.abs(value6) > .8 ? value6 > 0 ? 0 : 1 : point.down === point2.down ? (point.down ? value5 < 0 : point.u > point2.u) ? 0 : 1 : point.down ? 1 : 0;
      this.count = 0;
      this.done = false;
      this.caught = -1;
      this.last[0] = this.last[1] = contactsLimit21;
    }
    const {
      hx: directionX,
      hz: directionZ
    } = this;
    const stopDistance = estimateStoppingDistance(speed, input.brake);
    const sideX = Math.cos(input.yaw + input.pelvis);
    const sideZ = -Math.sin(input.yaw + input.pelvis);
    const lateralFraction = directionX * sideX + directionZ * sideZ;
    const movingBackward = directionX * sinYaw + directionZ * cosYaw < -.3;
    for (; this.count < stepCount;) {
      const first = this.next;
      const point3 = this.f[first];
      const value7 = this.f[1 - first];
      const value8 = input.stop === "jump" && this.count === 1;
      const matches = this.last[first] === contactsLimit21;
      if (!matches && !point3.down || !value8 && !(matches && !point3.down) && this.last[1 - first] !== contactsLimit21 && !point3.tug && !(value7.down && value7.since > (input.stop === "chop" || this.last[1 - first] === contactsLimit22 ? .01 : .03))) {
        break;
      }
      let count = this.count;
      let result2 = this.aim(first, count, input, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
      if (count === 0 && this.over > .13 * input.leg) {
        result2 = this.aim(first, count = contactsLimit22, input, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
      }
      this.next = 1 - first;
      if (count !== contactsLimit22) {
        this.count++;
      }
      if (count > 0 && count === stepCount - 1 && point3.down && !point3.tug && Math.hypot(this.gx - point3.x, this.gz - point3.z) < .17 * input.leg) {
        this.last[first] = count;
        break;
      }
      if (count <= 0) {
        this.first = first;
      }
      this.lift(first, Math.max(result2, point3.down ? 0 : .05 + Math.max(0, (point3.bend - .6) / 18, point3.lift * .35), this.last[1 - first] !== contactsLimit21 && !value7.down ? (1 - value7.u) * value7.dur + (value8 ? .02 : .05) : 0), (count === contactsLimit22 ? .05 : pattern[count][3]) * input.leg);
      this.last[first] = count;
    }
    for (let index17 = 0; index17 < 2; index17++) {
      const value9 = this.f[index17];
      const value10 = this.last[index17];
      if (value9.down) {
        if (value9.tug && this.count >= stepCount) {
          this.lift(index17, .13, .03);
          this.last[index17] = stepCount - 1;
        } else {
          value9.pitch *= Math.exp(-(value9.pitch < 0 ? 20 : 13) * input.dt);
        }
        continue;
      }
      if (value10 === contactsLimit21) {
        this.last[index17] = this.count ? Math.min(stepCount - 1, 1) : contactsLimit22;
        continue;
      }
      value9.u = Math.min(1, value9.u + input.dt / value9.dur);
      const value11 = value9.u;
      const value12 = motionSmoothstep(0, 1, value11);
      const value13 = (1 - value11) * value9.dur;
      const value14 = value11 * (1 - value11) * (1 - value11) * value9.dur;
      this.goal(index17, value10, input, value13, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
      this.carry(value9, input, motionLerp(value9.sx, this.gx, value12) + value9.ex * value14, motionLerp(value9.sz, this.gz, value12) + value9.ez * value14);
      this.head(value9, input.yaw + input.pelvis + (index17 ? -1 : 1) * (value10 === contactsLimit22 ? .06 : pattern[value10][2]) * (1 - Math.abs(lateralFraction)), motionSmoothstep(0, .9, value11));
      value9.lift = Math.max(0, value9.slift * (1 - value11) * (1 - value11) + value9.ey * value14 + value9.h * 4 * value11 * (1 - value11));
      const value15 = value10 <= 0 && input.stop !== "jump" && !movingBackward ? -.3 : .04;
      this.pitch(value9, motionLerp(value9.spitch, value15, motionSmoothstep(0, .7, value11)), input.dt);
      if (value11 >= 1) {
        this.plant(index17);
        if (value10 === 0) {
          this.caught = 0;
        }
      }
    }
    this.done = this.count >= stepCount && this.f[0].down && this.f[1].down;
  }
  aim(footIndex, stepIndex, input, stopDistance, sideX, sideZ, lateralFraction, movingBackward) {
    const speed = input.speed;
    const deceleration = input.brake;
    const foot = this.f[footIndex];
    const [forwardOffset,,,, minDuration] = stopStepPatterns[input.stop][Math.max(stepIndex, 0)];
    this.goal(footIndex, stepIndex, input, .15, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
    let duration = motionClamp(Math.hypot(this.gx - foot.x, this.gz - foot.z) / (6.5 + speed * .55), (stepIndex === contactsLimit22 ? .08 : minDuration) * (speed < 2.2 ? 1.6 : 1), .24);
    if (input.stop === "jump" && stepIndex >= 0) {
      const value4 = speed * speed - 2 * deceleration * (stopDistance + (forwardOffset - .3) * input.leg);
      duration = motionClamp(value4 > 0 ? (speed - Math.sqrt(value4)) / deceleration : .3, minDuration, .3);
    }
    this.goal(footIndex, stepIndex, input, duration, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
    return duration;
  }
  gx = 0;
  gz = 0;
  over = 0;
  goal(footIndex, stepIndex, input, secondsLeft, stopDistance, sideX, sideZ, lateralFraction, movingBackward) {
    const {
      hx: directionX,
      hz: directionZ
    } = this;
    const extraStep = stepIndex === contactsLimit22;
    const [forwardOffset, halfWidth] = stopStepPatterns[input.stop][extraStep ? 0 : stepIndex];
    const sideSign = footIndex ? -1 : 1;
    const brakingSeconds = Math.min(secondsLeft, input.speed / input.brake);
    const leadingSide = sideSign * lateralFraction > 0;
    const lateralAmount = Math.abs(lateralFraction);
    const maxAdvance = input.speed * brakingSeconds - .5 * input.brake * brakingSeconds * brakingSeconds + (input.stop === "chop" ? .38 : .48) * input.leg;
    let advance = motionLerp(forwardOffset, leadingSide ? .2 : -.16, lateralAmount * lateralAmount) * (movingBackward ? .7 : 1) * input.leg * motionSmoothstep(.2, 3.4, this.hv) + stopDistance;
    this.over = advance - maxAdvance;
    if (extraStep || this.over > 0) {
      advance = Math.min(advance, maxAdvance);
    }
    if (extraStep && lateralAmount > .7 && !leadingSide) {
      advance = Math.min(advance, (this.f[1 - footIndex].x - input.x) * directionX + (this.f[1 - footIndex].z - input.z) * directionZ - .3 * input.leg);
    }
    this.gx = input.x + directionX * advance + sideX * sideSign * (extraStep ? .09 : halfWidth) * input.leg;
    this.gz = input.z + directionZ * advance + sideZ * sideSign * (extraStep ? .09 : halfWidth) * input.leg;
  }
  stand(input, sinYaw, cosYaw) {
    const filteredErrors = this.strays;
    let stepFoot = -1;
    let worstError = 1;
    let stepDistance = 0;
    this.asks = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const point = this.f[index16];
      const value4 = input.x + input.nx[index16] * cosYaw + input.nz[index16] * sinYaw - input.leanX;
      const value5 = input.z - input.nx[index16] * sinYaw + input.nz[index16] * cosYaw - input.leanZ;
      const value6 = input.yaw + input.nyaw[index16];
      if (!point.down) {
        this.swing(index16, input, value4, value5, value6 + motionClamp(input.spin * (1 - point.u) * point.dur, -.7, .7));
        if (point.u < .6) {
          this.asks = index16 ? -1 : 1;
        }
        continue;
      }
      const value7 = signedAngle(value6 - point.yaw);
      if (point.pivot ? Math.abs(value7) < .05 : Math.abs(value7) > .42) {
        point.pivot = !point.pivot;
      }
      if (point.pivot) {
        this.round(point, motionClamp(value7 * (1 - Math.exp(-9 * input.dt)), -7 * input.dt, 7 * input.dt), input);
      }
      const maxValue = Math.max(input.nheel[index16], point.pivot ? .2 : 0);
      point.pitch += (maxValue - point.pitch) * (1 - Math.exp(-(point.pivot ? 20 : 12) * input.dt));
      const value8 = value4 - point.x;
      const value9 = value5 - point.z;
      const distance = Math.hypot(value8, value9);
      const value10 = 1 - Math.exp(-(distance > contactsLimit23 ? 40 : 5) * input.dt);
      const value11 = index16 * 2;
      filteredErrors[value11] += (value8 - filteredErrors[value11]) * value10;
      filteredErrors[value11 + 1] += (value9 - filteredErrors[value11 + 1]) * value10;
      if (point.since < contactsLimit24 && distance < contactsLimit23 && Math.abs(value7) < 1) {
        continue;
      }
      const maxValue2 = Math.max(Math.hypot(filteredErrors[value11], filteredErrors[value11 + 1]) / input.patience, Math.abs(value7) / .75);
      if (maxValue2 > worstError) {
        worstError = maxValue2;
        stepFoot = index16;
        stepDistance = distance;
      }
    }
    if (stepFoot < 0 || !this.f[0].down || !this.f[1].down || this.f[1 - stepFoot].since <= .03) {
      this.waits = 0;
      return;
    }
    const footLoad = input.load * (stepFoot ? -1 : 1);
    this.waits += input.dt;
    this.asks = stepFoot ? -1 : 1;
    if (!(stepDistance < contactsLimit23 && this.waits < (footLoad > .12 ? .3 : .14) / input.quick)) {
      this.waits = 0;
      filteredErrors[stepFoot * 2] = filteredErrors[stepFoot * 2 + 1] = 0;
      this.lift(stepFoot, motionClamp(.2 + stepDistance * .35, .2, .34) / input.quick, motionClamp(.022 + stepDistance * .14, .025, .12));
    }
  }
  round(foot, yawDelta, input) {
    const pivotRadius = input.leg * .16;
    const pivotX = foot.x + Math.sin(foot.yaw) * pivotRadius;
    const pivotZ = foot.z + Math.cos(foot.yaw) * pivotRadius;
    foot.yaw += yawDelta;
    foot.x = pivotX - Math.sin(foot.yaw) * pivotRadius;
    foot.z = pivotZ - Math.cos(foot.yaw) * pivotRadius;
  }
  swing(footIndex, input, targetX, targetZ, targetYaw) {
    const foot = this.f[footIndex];
    foot.u = Math.min(1, foot.u + input.dt / foot.dur);
    const progress = foot.u;
    const blend = motionSmoothstep(0, 1, progress);
    const secondsLeft = (1 - progress) * foot.dur;
    const velocityWeight = progress * (1 - progress) * (1 - progress) * foot.dur;
    foot.x = motionLerp(foot.sx, targetX + input.vx * secondsLeft, blend) + foot.ex * velocityWeight;
    foot.z = motionLerp(foot.sz, targetZ + input.vz * secondsLeft, blend) + foot.ez * velocityWeight;
    this.head(foot, targetYaw, blend);
    foot.lift = Math.max(0, foot.slift * (1 - progress) * (1 - progress) + foot.ey * velocityWeight + foot.h * 4 * progress * (1 - progress));
    foot.pitch = motionLerp(foot.spitch, input.nheel[footIndex], motionSmoothstep(0, .7, progress)) + .5 * Math.min(1, foot.h * 10) * Math.sin(Math.PI * Math.min(1, progress * 1.35)) * (1 - progress);
    if (progress >= 1) {
      this.plant(footIndex);
    }
  }
  script(input, steps, clipSeconds, mirror, rigScale, sinYaw, cosYaw) {
    for (let index16 = 0; index16 < 2; index16++) {
      const point = this.f[index16];
      let point2 = null;
      let result2 = null;
      let result3 = 0;
      for (let index17 = 0; index17 < steps.length; index17++) {
        const step = steps[index17];
        if ((step.f === "L" !== mirror ? 0 : 1) === index16) {
          if (clipSeconds >= step.t0) {
            point2 = step;
            result3++;
          } else {
            result2 ??= step;
          }
        }
      }
      if (point.down && point.tug && result2 && result2.t0 - clipSeconds < .22 || result2 && point.job === result2.t0) {
        point2 = result2;
      }
      const value4 = !point2 || point.job !== point2.t0;
      if (point2 && (value4 ? clipSeconds < point2.t1 : !point.down)) {
        const value5 = mirror ? -1 : 1;
        const value6 = point2.x * rigScale * value5;
        const value7 = point2.z * rigScale;
        const value8 = input.yaw + point2.yaw * value5 * (Math.PI / 180);
        let result4 = value4 ? point2.t1 - clipSeconds : point.t1 - clipSeconds;
        if (value4) {
          const distance = Math.hypot(input.x + input.vx * result4 + value6 * cosYaw + value7 * sinYaw - point.x, input.z + input.vz * result4 - value6 * sinYaw + value7 * cosYaw - point.z);
          const value9 = point.down && point2.h < 6;
          const value10 = Math.abs(signedAngle(value8 - point.yaw));
          if (value9 && result3 > 1 && distance < .075 && value10 < .3) {
            point.pitch = .42 * Math.sin(Math.PI * motionUnit((clipSeconds - point2.t0) / (point2.t1 - point2.t0)));
            continue;
          }
          if (point.down && distance < (value9 ? .11 : .02) && value10 < (value9 ? .35 : .09)) {
            continue;
          }
          result4 = Math.max(result4, .085, distance / contactsLimit3);
          this.lift(index16, result4, point2.h * rigScale);
          point.job = point2.t0;
          point.t0 = clipSeconds - input.dt;
          point.t1 = clipSeconds + result4;
          point.turn = signedAngle(value8 - point.syaw);
          if (point2.way * value5 > 0 && point.turn < -.6) {
            point.turn += Math.PI * 2;
          } else {
            if (point2.way * value5 < 0 && point.turn > .6) {
              point.turn -= Math.PI * 2;
            }
          }
        }
        result4 = Math.max(0, result4);
        const value11 = input.x + input.vx * result4 + value6 * cosYaw + value7 * sinYaw;
        const value12 = input.z + input.vz * result4 - value6 * sinYaw + value7 * cosYaw;
        const value13 = motionUnit((clipSeconds - point.t0) / (point.t1 - point.t0));
        const value14 = motionSmoothstep(0, 1, value13);
        point.u = value13;
        const value15 = point2.out * rigScale * 4 * value13 * (1 - value13);
        const value16 = value13 * (1 - value13) * (1 - value13) * (point.t1 - point.t0);
        point.x = motionLerp(point.sx, value11, value14) + value15 * sinYaw + point.ex * value16;
        point.z = motionLerp(point.sz, value12, value14) + value15 * cosYaw + point.ez * value16;
        this.head(point, value8, value14);
        point.lift = Math.max(0, point.slift * (1 - value13) * (1 - value13) + point.ey * value16 + point2.h * rigScale * 4 * value13 * (1 - value13));
        point.pitch = motionLerp(point.spitch, point2.up * (Math.PI / 180), motionSmoothstep(0, .75, value13)) + point2.heel * (Math.PI / 180) * Math.sin(Math.PI * Math.min(1, value13 * 1.18));
        if (value13 >= 1) {
          this.plant(index16);
        }
        continue;
      }
      if (point.down && point.tug) {
        this.lift(index16, .17, .05);
      }
      if (!point.down) {
        if (point.lift < .02) {
          this.plant(index16);
        } else {
          this.swing(index16, input, input.x + input.nx[index16] * cosYaw + input.nz[index16] * sinYaw, input.z - input.nx[index16] * sinYaw + input.nz[index16] * cosYaw, input.yaw + input.nyaw[index16]);
        }
        continue;
      }
      point.pitch += ((point2 ? point2.up * (Math.PI / 180) : 0) - point.pitch) * (1 - Math.exp(-16 * input.dt));
    }
  }
}

export { AnimationBeatBuffer, FootPlacementController, contactsHelper1, contactsHelper2, createFootPlacementInput, createScriptedStep }
