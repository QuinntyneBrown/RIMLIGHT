// Trick tracks, dribble variants and stage poses. See issues 069.

import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { compileBallPath, createSparsePoseClip, mirrorTouchTarget, recordingKeys, stanceSteps, weightLeft } from '../poses.js'
import { ballPoseCarry, ballPoseHome, ballPoseTucked } from './grips.js'
import { createScriptedStep } from '../steps.js'
import { getMotion } from '../../motion/load.js'
import { ballPoseChange, ballPoseClap, ballPoseFake, ballPoseForm, ballPoseGreet, ballPoseHitch, ballPoseLob, ballPoseLook, ballPosePoint, ballPoseRestHand, ballPoseSlam, ballPoseThrough, ballPoseToss } from './ball.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { ballPoseBehind, ballPoseDrum, ballPoseEar, ballPoseGather, ballPoseNeck, ballPoseOffer, ballPosePalm, ballPosePolish, ballPoseRead, ballPoseRelease, ballPoseRoll, ballPoseShoulder, ballPoseSit, ballPoseSqueeze, ballPoseTall, ballPoseTip, ballPoseWaist } from './balance.js'

const previewBoneNames = {
  head: "head",
  chest: "chest",
  hips: "hips",
  armL: "armR",
  armR: "armL",
  kneeL: "kneeR",
  kneeR: "kneeL"
};
function ballPoseOneHanded(entry) {
  const {
    move,
    score
  } = entry;
  const items = move.touch ?? [];
  const value = items.some(item => item.k === 1);
  if (!score.keys.length || value && items.some(item => item.k === 0)) {
    return null;
  }
  const apply = value2 => {
    const {
      R: value3,
      rw,
      rf,
      rc,
      ...value4
    } = value ? mirroredKeys(value2) : value2;
    return value4;
  };
  const items2 = score.keys.map((item, index) => ({
    ...item,
    pose: {
      ...(index ? {} : {
        ...score.base,
        ...weightLeft
      }),
      ...apply(item.pose),
      ...(index ? {} : ballPoseCarry)
    }
  }));
  const steps = move.steps?.map(point => value ? createScriptedStep(point.f === "L" ? "R" : "L", point.t0, point.t1, -point.x, point.z, -point.yaw, point.h, point.heel, -(point.out ?? 0)) : point);
  const clip = createSparsePoseClip(`ball:${entry.name}`, score.dur, items2, {
    base: weightLeft
  });
  return {
    move: {
      ...move,
      clip,
      steps,
      touch: value ? items.map(item => ({
        ...item,
        ...mirrorTouchTarget(item),
        on: previewBoneNames[item.on],
        k: 0
      })) : items,
      out: undefined,
      into: undefined,
      rise: 6,
      track: compileBallPath(ballPoseTucked(0, score.dur)(clip))
    },
    dur: score.dur,
    ball: true
  };
}
const allowCarriedPose = {
  akimbo: false,
  propped: true,
  slack: false,
  well: false,
  shrugs: false,
  talks: true,
  waves: true,
  hail: true,
  muses: true,
  yawns: false
};
const underArmClip = createSparsePoseClip("ball:under", 1, [keyframe(0, ballPoseCarry), keyframe(1, ballPoseCarry)], {
  base: weightLeft
});
function ballPoseCarried(entry, second) {
  const record = recordingKeys.get(entry.name);
  const value = allowCarriedPose[entry.name];
  if (!record || value === undefined) {
    return null;
  }
  const apply = value2 => {
    const {
      R: value3,
      rw,
      rf,
      rc,
      ...value4
    } = value ? mirroredKeys(value2) : value2;
    return value4;
  };
  let result = null;
  return () => {
    if (result) {
      return result;
    }
    if (!getMotion()?.acts.has(record.id)) {
      return [ballPoseLook(second)];
    }
    const {
      dur
    } = record;
    const clip = recordedClip(`${entry.name} carried`, dur, retimeTake(record.id, [[record.from, 0], [record.to, dur]], value), {
      base: {
        lf: [30, 6],
        look: 1,
        ...ballPoseCarry
      },
      keys: record.keys.map(item => ({
        ...item,
        pose: apply(item.pose)
      })),
      over: {
        clip: underArmClip,
        mask: {
          R: 1
        }
      },
      mask: {
        legs: 0
      }
    });
    const touch = record.touch.filter(item => item.k === (value ? 1 : 0)).map(item => value ? {
      ...item,
      ...mirrorTouchTarget(item),
      on: previewBoneNames[item.on],
      k: 0
    } : item);
    return result = [{
      move: {
        clip,
        live: .2,
        planted: true,
        rise: 6,
        vary: {
          pose: .22,
          feet: .6,
          ball: .25
        },
        steps: stanceSteps(second.w, second.out),
        track: compileBallPath(ballPoseTucked(0, dur)(clip)),
        touch,
        face: record.more.face ?? "neutral"
      },
      dur,
      ball: true
    }];
  };
}
const ballPreviewPoses = Object.freeze(Object.defineProperty({
  __proto__: null,
  CARRY: ballPoseCarry,
  HOME: ballPoseHome,
  behind: ballPoseBehind,
  carried: ballPoseCarried,
  change: ballPoseChange,
  clap: ballPoseClap,
  drum: ballPoseDrum,
  ear: ballPoseEar,
  fake: ballPoseFake,
  form: ballPoseForm,
  gather: ballPoseGather,
  greet: ballPoseGreet,
  hitch: ballPoseHitch,
  lob: ballPoseLob,
  look: ballPoseLook,
  neck: ballPoseNeck,
  offer: ballPoseOffer,
  oneHanded: ballPoseOneHanded,
  palm: ballPosePalm,
  point: ballPosePoint,
  polish: ballPosePolish,
  read: ballPoseRead,
  release: ballPoseRelease,
  restHand: ballPoseRestHand,
  roll: ballPoseRoll,
  shoulder: ballPoseShoulder,
  sit: ballPoseSit,
  slam: ballPoseSlam,
  squeeze: ballPoseSqueeze,
  tall: ballPoseTall,
  through: ballPoseThrough,
  tip: ballPoseTip,
  toss: ballPoseToss,
  tucked: ballPoseTucked,
  waist: ballPoseWaist
}, Symbol.toStringTag, {
  value: "Module"
}));

export { ballPoseCarried, ballPoseOneHanded, ballPreviewPoses }
