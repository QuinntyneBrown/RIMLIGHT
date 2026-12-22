// Speed, gait, foot targets and movement styles. See issues 066.

import { addChannel, armChannels, blendPose, elbowBend, hipX, hipY, hipZ, keyframe, leftArm, makePoseMask, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, poseSize, rightArm, sampleKeyframes, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw, wristRoll, wristYaw } from '../motion/decoder.js'
import { recordedClip, retimeTake } from './recorded.js'
import { catchWindow, pickupWindow } from '../catalog/moves.js'
import { compileBallPath, heldBallKey } from './poses.js'
import { getMotion } from '../motion/load.js'
import receptionMarkers from '../data/animation/receptions/receptionMarkers.json' with {type:'json'}

const reachHands = {
  rw: [0, -32, 0],
  lw: [0, -32, 0],
  rf: [4, -30],
  lf: [4, -30],
  rc: [2, 5],
  lc: [2, 5]
};
const catchHands = {
  rw: [0, -20, 0],
  lw: [0, -20, 0],
  rf: [14, -20],
  lf: [14, -20]
};
const gripChannels = [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll];
const catchNormal = [.97, .02, .14];
const catchKey = (id, mirrored) => id + (mirrored ? "~" : "");
const catchSides = [false, true];
const receptionOptions = receptionMarkers.flatMap(point => catchSides.map(item => ({
  key: catchKey(point.id, item),
  id: point.id,
  lead: point.lead,
  y: point.y,
  x: item ? -point.x : point.x,
  often: point.often,
  clip: recordedClip(`meet:${catchKey(point.id, item)}`, point.lead, retimeTake(point.id, [[point.hit - point.lead, 0], [point.hit, point.lead]], item), {
    own: gripChannels,
    base: catchHands,
    keys: [keyframe(0, {
      rw: [0, -4, 0],
      lw: [0, -4, 0],
      rf: [18, -12],
      lf: [18, -12]
    }), keyframe(point.lead * .6, reachHands, "out"), keyframe(point.lead, reachHands)]
  })
})));
const mirrorCatchKey = key => key.endsWith("~") ? key.slice(0, -1) : key && `${key}~`;
const catchHeightScale = 160;
const receptionWeight = (x, y, z, w) => {
  const ratio = (x.ballY / y.def.body.height - z) / .16;
  const ratio2 = (x.ballX - w) / .36;
  return Math.exp(-.5 * (ratio * ratio + ratio2 * ratio2));
};
function makeReceptionClip(marker, mirrored, height, high) {
  const value = catchKey(marker.id, mirrored);
  const dur = catchWindow.dur;
  const tail = high ? 0 : (marker.to - marker.home) / 1.15;
  const take = retimeTake(marker.id, high ? [[marker.hit, 0], [marker.home, dur]] : [[marker.hit, 0], [marker.home, dur], [marker.to, dur + tail]], mirrored);
  const value2 = catchHeightScale * (height - marker.y);
  const value3 = mirrored ? -marker.x : marker.x;
  const mask = high ? {
    hips: 0,
    legs: 0,
    torso: .6,
    head: .5
  } : undefined;
  const shape = Math.abs(value2) < 2 ? undefined : (first, second) => {
    const value4 = 1 - motionSmoothstep(0, dur * 1.1, second);
    for (const item of [leftArm, rightArm]) {
      first[item + shoulderPitch] += value2 * value4;
      first[item + shoulderSpread] += Math.max(0, -value2) * .12 * value4;
    }
    first[spinePitch] += Math.max(0, -value2) * .22 * value4;
  };
  return {
    clip: Object.assign(recordedClip(`catch:${value}${height.toFixed(1)}${high ? ">" : ""}`, dur + tail, take, {
      own: gripChannels,
      base: catchHands,
      keys: [keyframe(0, reachHands), keyframe(dur * .7, catchHands, "out"), keyframe(dur + tail, catchHands)],
      shape,
      mask
    }), {
      dur
    }),
    ...(high ? {
      onTheRun: 1
    } : {
      take,
      tail,
      keeps: true
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: catchNormal
    }), heldBallKey(dur + tail, "r2", {
      m: catchNormal
    })]),
    rise: 9,
    face: "focus",
    live: .4,
    vary: {
      pose: .35,
      time: .3
    },
    suits: (first, second) => {
      if (high && !getMotion()?.acts.has(marker.id)) {
        return 0;
      }
      const value4 = motionSmoothstep(.9, 1.7, first.speed);
      return (high ? value4 : 1 - value4) * receptionWeight(first, second, height, value3) * (first.met === value ? 400 : first.met ? .02 : 3 * marker.often);
    }
  };
}
const catchHeightOffsets = [0, -.14];
const receptionClips = receptionMarkers.flatMap(value => catchSides.flatMap(value2 => catchHeightOffsets.flatMap(value3 => [false, true].map(item => makeReceptionClip(value, value2, motionClamp(value.y + value3, .5, 1.1), item)))));
const lowCatchWindow = {
  id: "get_low",
  at: [3.02, 3.2, 3.48, 4.14]
};
const lowCatchVariants = (first, second) => catchSides.map(item => {
  const {
    id,
    at
  } = lowCatchWindow;
  const dur = pickupWindow.dur;
  const grabAt = pickupWindow.grabAt;
  const tail = (at[3] - at[2]) / 1.1;
  const value = dur + tail;
  const float64Array = new Float64Array(poseSize);
  const take = retimeTake(id, [[at[0], 0], [at[1], grabAt], [at[2], dur], [at[3], value]], item);
  const shape = (first2, second2) => {
    sampleKeyframes(first.clip, Math.min(second2, dur), float64Array);
    const value2 = 1 - motionSmoothstep(grabAt + .02, dur + .16, second2);
    const value3 = 1 - motionSmoothstep(dur * .7, dur + .22, second2);
    for (const item2 of [hipY, hipZ, pelvisPitch, spinePitch]) {
      first2[item2] = motionLerp(first2[item2], float64Array[item2], value2);
    }
    for (const item3 of [leftArm, rightArm]) {
      for (let index = 0; index < armChannels; index++) {
        first2[item3 + index] = motionLerp(first2[item3 + index], float64Array[item3 + index], value3);
      }
    }
  };
  return {
    ...first,
    clip: Object.assign(recordedClip(`${first.clip.name}:${catchKey(id, item)}`, value, take, {
      base: catchHands,
      own: gripChannels,
      shape
    }), {
      dur
    }),
    take,
    tail,
    keeps: true,
    steps: undefined,
    onTheRun: 0,
    vary: {
      pose: .35,
      time: .3
    },
    live: .4,
    suits: (first2, second2) => second * (1 - motionSmoothstep(1.2, 2.2, first2.speed)) * Math.max(.3, first.suits?.(first2, second2) ?? 1)
  };
});
const catchBodyMask = makePoseMask({
  hips: .85,
  legs: 0,
  L: 0,
  R: 0
});
const catchArmMask = makePoseMask({
  hips: 0,
  torso: .35,
  head: .3,
  legs: 0
});
const catchPriority = [.06, .4, .75];
class CatchAnticipation {
  key = "";
  meet = null;
  t = 0;
  age = 0;
  over = 9;
  had = [];
  pose = new Float64Array(poseSize);
  reset() {
    this.meet = null;
    this.key = "";
    this.over = 9;
  }
  step(value4, value5, value6, value7, value8, value9) {
    if (!value5) {
      if ((this.over += value4) > .1) {
        this.meet = null;
        this.key = "";
      }
      return;
    }
    if (this.over > 0) {
      this.meet = null;
      this.key = "";
      this.age = 0;
      this.over = 0;
    }
    this.age += value4;
    if (!this.meet) {
      if (this.age < .05 || !getMotion()?.acts.has(receptionOptions[0].id)) {
        return;
      }
      this.meet = this.pick(value7, value8, value9);
      this.key = this.meet.key;
      this.t = Math.max(0, this.meet.lead - value6 - .06);
    }
    const value10 = this.meet.lead - value6;
    this.t = motionClamp(value10, this.t, Math.min(this.meet.lead, this.t + 2.2 * value4));
  }
  pick(x, y, z) {
    const values2 = receptionOptions.map(point => {
      const ratio = (x - point.y) / .17;
      const ratio2 = (y - point.x) / .24;
      const value5 = this.had.indexOf(point.id);
      return point.often * (.01 + Math.exp(-.5 * (ratio * ratio + ratio2 * ratio2))) * (value5 < 0 ? 1 : catchPriority[value5]);
    });
    let result2 = z * values2.reduce((first, second) => first + second, 0);
    let result3 = 0;
    for (; result3 < values2.length - 1 && (result2 -= values2[result3]) >= 0;) {
      result3++;
    }
    const record = receptionOptions[result3];
    const value4 = this.had.indexOf(record.id);
    if (value4 >= 0) {
      this.had.splice(value4, 1);
    }
    this.had.unshift(record.id);
    this.had.length = Math.min(this.had.length, catchPriority.length);
    return record;
  }
  apply(value4, value5, value6, value7, value8) {
    const point = this.meet;
    const pose = this.pose;
    if (!point) {
      return false;
    }
    sampleKeyframes(point.clip, this.t, pose);
    const value9 = motionSmoothstep(.1, 1, this.t / point.lead);
    const value10 = motionClamp(value7 - point.y, -.6, .35);
    const value11 = motionClamp(value8 - point.x, -.5, .5);
    const maxValue = Math.max(0, -value10 - .12);
    for (const item26 of [leftArm, rightArm]) {
      addChannel(pose, item26 + shoulderPitch, motionClamp(150 * value10, -52, 44) * value9);
      addChannel(pose, item26 + elbowBend, -60 * maxValue * value9);
    }
    addChannel(pose, spineYaw, 34 * value11 * value9);
    addChannel(pose, spineRoll, 14 * value11 * value9);
    addChannel(pose, hipX, 7 * value11 * value9);
    addChannel(pose, hipY, -26 * maxValue * value9);
    addChannel(pose, pelvisPitch, 30 * maxValue * value9);
    addChannel(pose, spinePitch, (34 * maxValue + 14 * Math.max(0, -value10)) * value9);
    blendPose(value4, pose, value5 * value6, catchBodyMask);
    blendPose(value4, pose, value5, catchArmMask);
    return true;
  }
}

export { CatchAnticipation, lowCatchVariants, mirrorCatchKey, receptionClips }
