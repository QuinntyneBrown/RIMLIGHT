// Takeoff, finish and release pose recipes. See issues 068.

import { passes } from '../../catalog/moves.js'
import { armChannels, claviclePitch, elbowBend, headPitch, headRoll, headYaw, hipY, hipZ, leftArm, lookWeight, makePose, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, sampleKeyframes, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw, wristRoll, wristYaw } from '../../motion/decoder.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { compileBallPath, createChannelClip } from '../poses.js'
import { getMotion } from '../../motion/load.js'
import passMarkers from '../../data/animation/passes/recordings/passMarkers.json' with {type:'json'}

const passClocks = Object.fromEntries(passes.map(record => [record.id, record]));
const passFingers = {
  rf: [14, -20],
  lf: [22, -8]
};
const passArmOffsets = [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll];
function buildRecordedPass(type, name, recording, options2) {
  const {
    dur: duration,
    release
  } = passClocks[type];
  const marker = passMarkers[recording];
  const mirror = !!marker.left != !!options2.flip;
  const arms = options2.arms;
  const value = arms && !options2.run ? marker.body ?? marker.go : marker.go;
  const ratio = (marker.to - value - (duration - release)) / 1.08;
  const tail = options2.run ? 0 : ratio;
  const take = retimeTake(marker.id, [[Math.max(marker.pre === 1 ? .005 : 0, value - release * (marker.pre ?? 1.3)), 0], [value, release], [value + duration - release, duration], [marker.to, duration + ratio]], mirror);
  const value2 = duration + tail;
  const value3 = options2.turn ?? 1;
  const float64Array = new Float64Array(makePose({}).length);
  const value4 = options2.score ? createChannelClip(`${name}:hands`, value2, options2.score, {
    base: passFingers
  }) : null;
  const shape = (first, second) => {
    first[pelvisYaw] *= value3;
    first[spineYaw] *= value3;
    first[spineRoll] *= motionLerp(value3, 1, .4);
    if (arms) {
      sampleKeyframes(arms.clip, Math.min(second, arms.clip.dur), float64Array);
      const value6 = 1 - motionSmoothstep(arms.home[0], arms.home[1], second);
      const value7 = value6 * (arms.chest ?? 0);
      const value8 = float64Array[pelvisPitch] + float64Array[spinePitch];
      const value9 = float64Array[pelvisYaw] + float64Array[spineYaw];
      for (const item of [pelvisPitch, spinePitch, spineYaw, spineRoll]) {
        first[item] += (float64Array[item] * (item === spineYaw || item === spineRoll ? value3 : 1) - first[item]) * value7;
      }
      const value10 = first[pelvisPitch] + first[spinePitch] - value8;
      const value11 = motionClamp(value9 - first[pelvisYaw] - first[spineYaw], -40, 40);
      const value12 = options2.flip ? leftArm : rightArm;
      const value13 = value12 === leftArm ? rightArm : leftArm;
      if (arms.of.length > 1 && !marker.pair) {
        for (let index = 0; index < wristYaw; index++) {
          first[value12 + index] = first[value13 + index] * (index === elbowBend ? 1.12 : 1);
        }
      }
      for (const item2 of arms.of) {
        const value14 = 1 - motionSmoothstep(arms.home[0] + (item2 === rightArm ? .03 : 0), arms.home[1] + (item2 === rightArm ? .05 : 0), second);
        float64Array[item2 + shoulderPitch] += value10 * motionSmoothstep(20, 60, float64Array[item2 + shoulderPitch]) - (arms.down ?? 0) * motionSmoothstep(.25 * release, release, second);
        float64Array[item2 + shoulderSpread] += item2 === leftArm ? value11 : -value11;
        for (let index2 = 0; index2 < armChannels; index2++) {
          first[item2 + index2] += (float64Array[item2 + index2] - first[item2 + index2]) * value14;
        }
      }
    }
    const value15 = motionSmoothstep(0, release, second) * (1 - motionSmoothstep(release + .1, release + .5, second));
    if (options2.bow && (first[spinePitch] += options2.bow * .6 * value15, first[pelvisPitch] += options2.bow * .4 * value15, arms)) {
      for (const item3 of arms.of) {
        first[item3 + shoulderPitch] += options2.bow * value15;
      }
    }
    if (options2.sink) {
      first[hipY] -= options2.sink * value15;
      first[hipZ] += options2.sink * .3 * value15;
    }
    if (options2.fold) {
      const value16 = options2.fold * motionSmoothstep(release - .06, release + .17, second) * (1 - motionSmoothstep(release + .3, release + .95, second));
      first[spinePitch] += .55 * value16;
      first[pelvisPitch] += .45 * value16;
      first[hipY] -= .14 * value16;
      first[hipZ] += .12 * value16;
      first[headPitch] -= .5 * value16;
    }
    if (options2.lift) {
      const value17 = options2.lift * motionSmoothstep(.3 * release, release, second) * (1 - motionSmoothstep(release + .2, release + .7, second));
      for (const item4 of [leftArm, rightArm]) {
        first[item4 + shoulderPitch] += value17 * motionSmoothstep(40, 90, first[item4 + shoulderPitch]);
      }
    }
    if (value4) {
      sampleKeyframes(value4, second, float64Array);
      for (const item5 of [leftArm, rightArm]) {
        for (let index3 = wristYaw; index3 < claviclePitch; index3++) {
          first[item5 + index3] = float64Array[item5 + index3];
        }
      }
    }
  };
  const mask = options2.run ? {
    hips: 0,
    legs: 0,
    torso: .75,
    head: .5
  } : undefined;
  const options3 = {
    base: passFingers,
    own: passArmOffsets,
    shape
  };
  const value5 = options2.run ? arms ? arms.home[1] + .05 : Math.min(duration + ratio, release + .62) : 0;
  return {
    clip: Object.assign(recordedClip(name, value2, take, {
      ...options3,
      mask
    }), {
      dur: duration
    }),
    ...(options2.run ? {
      onTheRun: 1,
      tail: .03,
      trail: {
        clip: recordedClip(`${name} trail`, value5, take, {
          ...options3,
          mask: {
            hips: 0,
            legs: 0,
            torso: .4,
            head: .3
          }
        }),
        tail: 0,
        trails: true,
        out: value5 - .32,
        vary: 0,
        live: .3,
        face: "focus"
      }
    } : {
      take,
      tail
    }),
    track: compileBallPath(options2.ball),
    release,
    rise: 8,
    live: .3,
    vary: {
      pose: .35,
      time: .3
    },
    face: "focus",
    suits: (first, second) => {
      if (options2.run && !getMotion()?.acts.has(marker.id)) {
        return 0;
      }
      const value6 = motionSmoothstep(.9, 1.8, first.speed);
      return (options2.run ? value6 : 1 - value6) * (options2.suits?.(first, second) ?? 1);
    },
    ...options2.more
  };
}
function addPassFootwork(move, recording, times, options2) {
  const duration = move.clip.dur;
  const release = move.release;
  const tail = Math.max(.1, (times[2] - times[1] - (duration - release)) / 1.1);
  const end = duration + tail;
  const float64Array = new Float64Array(makePose({}).length);
  const value = options2.turn ?? 1;
  const value2 = options2.trunk ?? .35;
  const text = `${move.clip.name}:${recording}${options2.flip ? "~" : ""}${options2.run ? ">" : ""}`;
  const take = retimeTake(recording, [[times[0], 0], [times[1], release], [times[1] + duration - release, duration], [times[2], end]], !!options2.flip);
  const options3 = {
    base: passFingers,
    own: passArmOffsets,
    shape: (first, second) => {
      sampleKeyframes(move.clip, Math.min(second, duration + (move.tail || 0)), float64Array);
      const value4 = 1 - motionSmoothstep(release + .16, release + .5, second);
      const value5 = value2 * (1 - motionSmoothstep(release + .1, release + .55, second));
      first[pelvisYaw] *= value;
      first[spineYaw] *= value;
      const value6 = first[pelvisPitch] + first[spinePitch];
      for (const item of [pelvisPitch, pelvisYaw, pelvisRoll, spinePitch, spineYaw, spineRoll]) {
        first[item] = motionLerp(first[item], float64Array[item], value5);
      }
      for (const item2 of [headPitch, headYaw, headRoll, lookWeight]) {
        first[item2] = motionLerp(first[item2], float64Array[item2], value4);
      }
      const value7 = motionClamp(value6 * (1 - value5) + (float64Array[pelvisPitch] + float64Array[spinePitch]) * value5 - float64Array[pelvisPitch] - float64Array[spinePitch], -20, 40);
      for (const item3 of [leftArm, rightArm]) {
        for (let index = 0; index < armChannels; index++) {
          first[item3 + index] = motionLerp(first[item3 + index], float64Array[item3 + index] + (index === shoulderPitch ? value7 * motionSmoothstep(20, 60, float64Array[item3 + shoulderPitch]) : 0), value4);
        }
      }
    }
  };
  const minValue = Math.min(end, release + .66);
  const options4 = {
    hips: 0,
    legs: 0
  };
  const value3 = options2.run ? {
    clip: Object.assign(recordedClip(text, end, take, {
      ...options3,
      mask: {
        ...options4,
        torso: .8,
        head: 1
      }
    }), {
      dur: duration
    }),
    onTheRun: 1,
    tail: .03,
    trail: {
      clip: recordedClip(`${text} trail`, minValue, take, {
        ...options3,
        mask: {
          ...options4,
          torso: .45,
          head: .6
        }
      }),
      tail: 0,
      trails: true,
      out: minValue - .3,
      vary: 0,
      live: .3
    }
  } : {
    clip: Object.assign(recordedClip(text, end, take, options3), {
      dur: duration
    }),
    take,
    tail,
    onTheRun: 0
  };
  return {
    ...move,
    ...value3,
    steps: undefined,
    live: .3,
    vary: {
      pose: .35,
      time: .3
    },
    suits: (first, second) => {
      if (options2.run && !getMotion()?.acts.has(recording)) {
        return 0;
      }
      const value4 = motionSmoothstep(1.1, 2, first.speed);
      return options2.often * (options2.run ? value4 : 1 - value4) * (move.suits?.(first, second) ?? 1);
    }
  };
}
function buildPassArms(recording, release, options2 = {}) {
  const {
    id,
    go
  } = passMarkers[recording];
  const value = options2.hold ?? .06;
  const value2 = recording === "two" ? .33 : .29;
  const value3 = value2 + .13;
  const value4 = release + (value2 - go) + value + .36;
  const value5 = options2.down ?? 0;
  const value6 = options2.bend ?? (recording === "two" ? 12 : 16);
  const channelClip = createChannelClip(`wrists:${recording}${release}${value}`, value4, {
    rw: [[0, [0, -34, 0]], [release * .42, [0, -56, 0]], [release, [0, -22, 0]], [release + .055, [0, 38, 0], "hit"], [release + .16 + value, [0, 44, 0]], [release + .36 + value, [0, 12, 0]], [value4, [0, 4, 0]]],
    lw: [[0, [0, -34, 0]], [release * .42, [0, -56, 0]], [release, [0, -22, 0]], [release + .06, [0, 34, 0], "hit"], [release + .14 + value, [0, 40, 0]], [release + .33 + value, [0, 10, 0]], [value4, [0, 4, 0]]],
    rf: [[0, [12, -22]], [release + .05, [2, -32]], [release + .18 + value, [10, -22]], [release + .4 + value, [26, -4]]],
    lf: [[0, [12, -22]], [release + .05, [2, -32]], [release + .16 + value, [10, -22]], [release + .37 + value, [26, -4]]]
  }, {
    base: passFingers
  });
  const float64Array = new Float64Array(makePose({}).length);
  return {
    clip: recordedClip(`arms:${recording}${release}${value}${value5}${value6}${options2.mirror ? "~" : ""}`, value4, retimeTake(id, [[.005, 0], [go, release], [value2, release + (value2 - go) + value], [value3, release + (value3 - go) + value + .03], [value3 + .2, release + (value3 - go) + value + .23]], !!options2.mirror), {
      base: passFingers,
      own: passArmOffsets,
      shape: (first, second) => {
        sampleKeyframes(channelClip, second, float64Array);
        for (const item of [leftArm, rightArm]) {
          for (let index = wristYaw; index < claviclePitch; index++) {
            first[item + index] = float64Array[item + index];
          }
          const value7 = motionSmoothstep(.5 * release, release + .03, second) * (1 - motionSmoothstep(release + value + .06, release + value + .22, second));
          first[item + elbowBend] = motionLerp(first[item + elbowBend], value6, value7 * .8);
        }
      }
    }),
    of: [leftArm, rightArm],
    home: [release + (value2 - go) + value + .05, value4],
    chest: options2.chest ?? 1,
    down: options2.down
  };
}
const pushArmClip = (release, duration) => createChannelClip("arms:push", duration, {
  R: [[0, [26, 34, -30, 122]], [release * .45, [26, 50, -14, 138], "out"], [release, [80, 18, -8, 16], "whip"], [release + .055, [92, 18, -6, 3], "out"], [release + .18, [88, 20, -6, 8]], [release + .36, [50, 18, 0, 30]], [duration, [14, 14, 0, 32]]],
  rw: [[0, [40, -40, 0]], [release * .45, [66, -66, 0]], [release, [84, -40, 0]], [release + .05, [90, 46, 0], "hit"], [release + .2, [88, 52, 0]], [release + .42, [40, 10, 0]], [duration, [20, 4, 0]]],
  rf: [[0, [12, -22]], [release + .05, [4, -28]], [release + .22, [16, -16]], [release + .5, [26, -4]]],
  rc: [[0, [0, -4]], [release * .45, [6, -11]], [release + .03, [4, 18]], [release + .2, [4, 12]], [release + .42, [0, 0]]]
});
const overheadWristKeys = (release, duration) => ({
  rw: [[0, [40, -48, 0]], [release * .7, [50, -64, 0]], [release, [60, -24, 0]], [release + .045, [70, 44, 0], "hit"], [release + .2, [70, 50, 0]], [release + .45, [40, 12, 0]], [duration, [20, 4, 0]]],
  rf: [[0, [12, -22]], [release, [6, -26]], [release + .1, [22, -10]], [duration, [28, -2]]],
  lw: [[0, [20, -14, 0]], [release, [10, -10, 0]], [duration, [14, 4, 0]]],
  lf: [[0, [18, -14]], [release, [12, -18]], [duration, [28, -2]]]
});
const underhandWristKeys = (release, duration) => ({
  rw: [[0, [-30, -34, 0]], [release * .7, [-40, -40, 0]], [release, [-50, -10, 0]], [release + .05, [-50, 34, 0], "hit"], [release + .22, [-40, 36, 0]], [release + .5, [0, 8, 0]], [duration, [14, 4, 0]]],
  rf: [[0, [14, -20]], [release, [8, -26]], [release + .12, [18, -14]], [duration, [28, -2]]],
  lw: [[0, [20, -14, 0]], [release, [14, -4, 0]], [duration, [14, 4, 0]]],
  lf: [[0, [18, -14]], [release, [24, -6]], [duration, [28, -2]]]
});
const lobWristKeys = (release, duration) => ({
  rw: [[0, [40, -40, 0]], [release * .6, [60, -70, 0]], [release, [70, -44, 0]], [release + .05, [76, 52, 0], "hit"], [release + .3, [76, 62, 0]], [release + .6, [70, 50, 0]], [release + .95, [30, 8, 0]], [duration, [20, 4, 0]]],
  rf: [[0, [14, -20]], [release, [2, -30]], [release + .12, [20, -12]], [release + .6, [24, -8]], [duration, [28, -2]]],
  lw: [[0, [40, -10, 0]], [release * .8, [50, -20, 0]], [release + .1, [46, -26, 0]], [release + .6, [30, -6, 0]], [duration, [14, 4, 0]]],
  lf: [[0, [12, -22]], [release + .3, [10, -24]], [duration, [28, -2]]]
});

export { addPassFootwork, buildPassArms, buildRecordedPass, lobWristKeys, overheadWristKeys, passClocks, pushArmClip, underhandWristKeys }
