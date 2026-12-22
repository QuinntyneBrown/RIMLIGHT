// Trick tracks, dribble variants and stage poses. See issues 069.

import { elbowBend, headPitch, hipX, hipY, hipZ, keyframe, leftArm, makePose, mirroredKeys, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, sampleKeyframes, shoulderSpread, spinePitch, spineRoll, spineYaw, toRadians, wristRoll, wristYaw } from '../motion/decoder.js'
import { finishesHelper150, finishesHelper151, finishesHelper152, finishesHelper153, finishesHelper154, finishesHelper155, finishesHelper156, finishesHelper157, finishesHelper158, finishesHelper159, finishesHelper160, finishesHelper50, finishesHelper51, finishesHelper52, finishesHelper53, finishesHelper59, finishesHelper81, finishesSettings46 } from './finishes.js'
import { ballArcKey, ballBounceKey, ballKey, ballRollKey, beardTarget, beltTargets, bothHands, bothSides, browTarget, chestTarget, chinTarget, claspTargets, closedHands, compileBallPath, createSparsePoseClip, fingertipKey, foldedHandTargets, glassesTarget, headbandTargets, heldBallKey, highHipTargets, kneeTargets, lapelTargets, lowHipTargets, mirrorTouchTarget, offeringTargets, pairedArms, pocketRoutine, recordingKeys, relaxedArms, relaxedPose, shirtTargets, signatureCelebration, stanceSteps, templeTargets, touchWindow, weightLeft, weightRight, wristTarget } from './poses.js'
import { createScriptedStep } from './steps.js'
import { alleyOops, brokenAnkles, diveWindow, dunkDecisionTime, dunks, emoteIndex, jumpShots, knockedDown, layups, pickupWindow, shoveWindow, skyBlock, standingBlock, stealWindow, trickIndex, tricks } from '../catalog/moves.js'
import { recordedClip, retimeTake } from './recorded.js'
import { buildContactMovePools } from './body.js'
import { athleteActions, ballModes, matchPhases } from '../catalog/rules.js'
import { buildAthleteGesturePools, createAthleteStyle } from './style.js'
import { hashText } from '../match/math.js'
import { getMotion } from '../motion/load.js'
import { createAnimationState } from './state.js'
import { createOpponent } from '../presentation/focus.js'
import { gestureRandom } from './gestures.js'
import dribbleSettings19 from '../data/animation/dribble/dribbleSettings19.json' with {type:'json'}
import dribbleSettings20 from '../data/animation/dribble/dribbleSettings20.json' with {type:'json'}

const dribbleHelper1 = (x, y, z, w) => motionLerp(motionLerp(y, z, motionSmoothstep(.8, 2.2, x.speed)), w, motionSmoothstep(2.5, 3.8, x.speed));
const dribbleHelper2 = value => 1 - motionSmoothstep(38, 60, value.def.stats.handle);
const dribbleHelper3 = value => motionSmoothstep(60, 88, value.def.stats.handle);
const dribbleHelper4 = value => motionSmoothstep(.8, 1.25, value.style.flair);
const dribbleHelper5 = (first, second) => motionLerp(.5, 1.7, first.quirk(second));
const dribbleHelper6 = value => Math.max(motionSmoothstep(1, 4, value.chain), value.fire);
const dribbleHelper7 = (first, second) => first.foot < 0 ? 0 : Math.cos((first.foot + second * motionLerp(1.25, 1.65, motionSmoothstep(2.5, 6.5, first.speed)) + .02) * Math.PI * 2);
const dribbleHelper8 = (x, y, z, w) => x.chain > 1 && x.after.startsWith(y) ? z : w;
// Use the exit sign for the lead foot and retime the authored right-to-left crossover to bounce at 0.102 seconds and reach the left hand at 0.170 seconds.
const buildCrossoverPose = exitSign => finishesHelper160("cross", exitSign, [keyframe(0, {
  hip: [-6 * exitSign, -13, -2],
  pel: [16, -14 * exitSign, -13 * exitSign],
  sp: [10, -16, -11 * exitSign],
  hd: [0, -6 * exitSign, 0],
  L: [34, 58, -14, 50],
  R: [36, 38, 0, 28],
  lc: [4, 0]
}), keyframe(.054, {
  R: [2, 31, 4, 75]
}), keyframe(.09, {
  hip: [0, -19, -3],
  pel: [21, 2 * exitSign, 1 * exitSign]
}), keyframe(.11, {
  sp: [15, 0, 0],
  hd: [-6, 8 * exitSign, 0],
  L: [26, 36, -10, 46],
  lc: [0, 4]
}), keyframe(.16, {
  L: [10, 14, -27, 83]
}), keyframe(.2, {
  hip: [9 * exitSign, -15, 1],
  pel: [14, 16 * exitSign, 24 * exitSign],
  ...finishesSettings46
}, "out"), keyframe(.225, {
  sp: [7, 21, 15 * exitSign],
  hd: [-2, 12 * exitSign, -6 * exitSign]
}, "out"), keyframe(.282, {
  L: [4, 63, -33, 106]
}), keyframe(.31, {
  hip: [6 * exitSign, -10, 2],
  pel: [15, 9 * exitSign, 12 * exitSign]
}), keyframe(.34, {
  sp: [9, 8, 7 * exitSign],
  hd: [0, 6 * exitSign, 0]
}), keyframe(.42, {
  hip: [1 * exitSign, -8, -1],
  pel: [16, 2 * exitSign, 2 * exitSign],
  sp: [11, 2, 1 * exitSign],
  hd: [0, 0, 0],
  R: [44, 28, -26, 70]
})], [ballKey(0, "R", [-25, 46.5, 12], {
  n: [-.35, 1, -.2]
}), ballKey(.036, "R", [-23, 37.5, 15], {
  n: [-.75, .75, -.2]
}), ballArcKey(.054, [-22.5, 31.5, 20.5]), ballBounceKey(.096, -6.5, 26), ballKey(.16, "L", [8, 34, 27], {
  m: [.8, .65, -.2]
}), ...finishesHelper159("L", .16, [16.5, 46, 19.5], [24, 50.5, 17], [26.5, 16.5])], {
  face: "focus",
  steps: [finishesHelper156(exitSign, .02, .17, 26, 5, 16, 5), finishesHelper157(exitSign, .165, .34, -10, -4, -8, 5)],
  suits: (first, second) => dribbleHelper1(first, 1.1, 1, .5) * (1 - .8 * dribbleHelper2(second))
});
const dribbleHelper9 = value => finishesHelper160("cross:snap", value, [keyframe(0, {
  hip: [-1 * value, -19, 1],
  pel: [15, -2 * value, -4 * value],
  sp: [11, -12, -5 * value],
  hd: [-8, -6 * value, 0],
  L: [36, 20, -24, 56],
  R: [42, 22, 0, 28],
  lc: [2, 6],
  rc: [0, 4]
}), keyframe(.052, {
  hip: [-2.5 * value, -24, 2],
  sp: [14, -26, -9 * value],
  hd: [-9, -4 * value, 0],
  R: [24, 42, -28, 56]
}, "out"), keyframe(.11, {
  hip: [1.5 * value, -26, 1],
  pel: [13, 4 * value, 4 * value]
}, "hit"), keyframe(.13, {
  sp: [13, 24, 7 * value],
  hd: [-9, 6 * value, 0],
  R: [56, 6, -34, 56],
  rf: [44, 0],
  rc: [-2, 10],
  lc: [2, -2]
}, "hit"), keyframe(.16, {
  L: [46, 40, -60, 77]
}), keyframe(.24, {
  hip: [3 * value, -21, 1],
  pel: [14, 8 * value, 9 * value],
  R: [66, 12, -52, 108],
  rw: [30, -14, 0],
  rf: [24, -8]
}), keyframe(.27, {
  sp: [10, 8, 6 * value],
  hd: [-5, 4 * value, 0],
  L: [10, 43, 0, 71]
}), keyframe(.282, {
  L: [22, 19, -18, 39]
}), keyframe(.42, {
  hip: [0, -12, 0],
  pel: [17, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [46, 28, -28, 74],
  rc: [0, 2],
  lc: [0, 0]
})], [ballKey(0, "R", [-20, 32.5, 17], {
  n: [-.5, .95, -.2]
}), ballKey(.034, "R", [-17.5, 27.5, 11.5], {
  n: [-.8, .65, -.15]
}), ballArcKey(.052, [-22.5, 26.5, 30.5]), ballBounceKey(.096, -6.5, 38), ballKey(.16, "L", [14.5, 32.5, 34.5], {
  m: [.8, .6, -.15]
}), ...finishesHelper159("L", .16, [20.5, 31.5, 22.5], [29.5, 39.5, 21.5], [28, 21.5])], {
  face: "grit",
  steps: [createScriptedStep("L", 0, .1, 19, 5, 24, 3), createScriptedStep("R", .012, .11, -18, 3, -26, 3), finishesHelper156(value, .18, .31, 21, 8, 14, 4), finishesHelper157(value, .172, .342, -12, -3, -10, 4)],
  suits: (first, second) => dribbleHelper5(second, "snap") * dribbleHelper3(second) * dribbleHelper1(first, 1.1, .7, .3) * (.7 + 1.1 * first.oppNear) * (first.chain > 2 ? .7 : 1.2)
});
const dribbleHelper10 = value => finishesHelper160("cross:skate", value, [keyframe(0, {
  hip: [-7 * value, -10, 0],
  pel: [16, -14 * value, -14 * value],
  sp: [10, -20, -13 * value],
  hd: [-2, -14 * value, -8 * value],
  L: [16, 66, -4, 32],
  R: [30, 48, 0, 20],
  lc: [5, 0]
}), keyframe(.052, {
  R: [14, 29, 12, 61]
}), keyframe(.09, {
  hip: [0, -16, -2],
  pel: [23, 0, 0],
  sp: [15, -4, 0],
  hd: [-2, 0, 0]
}), keyframe(.16, {
  L: [18, 3, -10, 86]
}), keyframe(.21, {
  hip: [10 * value, -17.5, -1],
  pel: [24, 14 * value, 21 * value],
  sp: [9, 22, 17 * value],
  hd: [-6, 2 * value, 13 * value],
  R: [-26, 60, 6, 26],
  rw: [34, -22, 0],
  rf: [8, -22],
  rc: [5, -10],
  lc: [0, 6]
}, "out"), keyframe(.31, {
  hip: [10.5 * value, -16, 0],
  pel: [22, 16 * value, 20 * value],
  sp: [7, 24, 17 * value],
  hd: [-7, 0, 13 * value],
  R: [-20, 66, 6, 20],
  L: [-9, 45, -1, 121]
}), keyframe(.42, {
  hip: [5 * value, -9, 0],
  pel: [18, 8 * value, 9 * value],
  sp: [10, 10, 7 * value],
  hd: [0, 0, 4 * value],
  R: [22, 40, -12, 52],
  rf: [16, -10],
  rc: [0, 0]
})], [ballKey(0, "R", [-27, 49, 11], {
  n: [-.5, .95, -.2]
}), ballKey(.034, "R", [-28.5, 40, 17], {
  n: [-.85, .6, -.2]
}), ballArcKey(.052, [-27, 35, 22.5]), ballBounceKey(.096, -1.5, 29), ballKey(.16, "L", [10, 34.5, 32], {
  m: [.75, .7, -.1]
}), ballKey(.23, "L", [15.5, 45.5, 21], {
  m: [.8, .6, .1]
}), ballKey(.283, "L", [19.5, 48, 19], {
  m: [.35, 1, -.05]
}), ballArcKey(.3, [26, 46.5, 14.5]), ballBounceKey(.377, 39, 15.5), ballKey(.5, "L", [22, 36, 15], {
  m: [.2, 1, -.1]
})], {
  face: [[0, "smug"]],
  steps: [finishesHelper156(value, 0, .17, 32, 5, 24, 6), finishesHelper157(value, .27, .43, -12, -5, -10, 6)],
  suits: (first, second) => dribbleHelper5(second, "skate") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, .9, 1.1, .5) * (.3 + .9 * dribbleHelper4(second) + 1.1 * dribbleHelper6(first)) * (1 - first.tired * .5)
});
const dribbleHelper11 = value => finishesHelper160("cross:split", value, [keyframe(0, {
  hip: [-1.5 * value, -10, 0],
  pel: [16, -6 * value, -4 * value],
  sp: [12, -10, -4 * value],
  L: [40, 36, -20, 64],
  R: [32, 32, 0, 42]
}), keyframe(.055, {
  R: [10, 17, 14, 49]
}), keyframe(.075, {
  hip: [0, -1.5, 1],
  pel: [8, 0, 0],
  sp: [3, -2, 0],
  hd: [-8, 0, 0],
  L: [22, 82, 0, 40],
  lc: [12, 0],
  lf: [8, -22]
}), keyframe(.105, {
  R: [24, 80, 4, 34],
  rw: [40, -14, 0],
  rf: [8, -22],
  rc: [11, 0]
}, "out"), keyframe(.165, {
  hip: [3 * value, -23, -1],
  pel: [23, 8 * value, 6 * value],
  L: [21, 24, -2, 71],
  lf: [16, -14]
}, "hit"), keyframe(.185, {
  sp: [19, 8, 4 * value],
  hd: [-16, 6 * value, 0],
  R: [38, 66, -6, 30],
  lc: [-4, 4],
  rc: [-3, 4]
}, "hit"), keyframe(.26, {
  hip: [7 * value, -14, 2],
  pel: [18, 15 * value, 18 * value],
  ...finishesSettings46,
  lc: [0, 2]
}, "out"), keyframe(.282, {
  sp: [9, 17, 11 * value],
  hd: [-2, 10 * value, 0],
  L: [7, 29, 1, 105]
}, "out"), keyframe(.42, {
  hip: [1 * value, -8, 0],
  pel: [17, 2 * value, 2 * value],
  sp: [12, 2, 1 * value],
  hd: [0, 0, 0],
  R: [46, 28, -28, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-23, 56, 13], {
  n: [-.35, 1, -.2]
}), ballKey(.037, "R", [-21.5, 55, 19], {
  n: [-.75, .7, -.2]
}), ballArcKey(.055, [-17.5, 49.5, 24]), ballBounceKey(.096, -2.5, 41), ballKey(.16, "L", [16, 26.5, 32], {
  m: [.8, .65, -.15]
}), ...finishesHelper159("L", .16, [22.5, 40, 17.5], [24, 49, 23], [36.5, 28.5])], {
  face: "focus",
  beats: [.165],
  steps: [createScriptedStep("L", 0, .155, 20, 5, 20, 13, 60), createScriptedStep("R", .012, .16, -19, 1, -20, 13, 60), finishesHelper156(value, .2, .34, 22, 13, 10, 5), finishesHelper157(value, .24, .4, -10, -2, -6, 5)],
  suits: (first, second) => dribbleHelper5(second, "split") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1, 1.3, .3) * (first.chain < 2 ? 1.3 : .7) * (.6 + .6 * second.style.bounce) * (1 - first.tired * .8)
});
const dribbleHelper12 = value => finishesHelper160("cross:flow", value, [keyframe(0, {
  hip: [-7 * value, -15, -3],
  pel: [19, -18 * value, -13 * value],
  sp: [14, -28, -9 * value],
  hd: [-4, -4 * value, -6 * value],
  L: [48, 50, -20, 40],
  R: [-6, 40, -4, 34],
  lc: [4, 6],
  rc: [0, -8]
}), keyframe(.052, {
  R: [3, 63, -18, 82]
}), keyframe(.1, {
  hip: [2 * value, -20, -1],
  pel: [28, 4 * value, 4 * value],
  sp: [20, 4, 4 * value],
  hd: [-6, 8 * value, 0],
  L: [14, 44, -6, 40],
  R: [50, 20, 0, 24],
  rc: [0, 8]
}), keyframe(.16, {
  L: [17, 17, -31, 103]
}), keyframe(.21, {
  hip: [8 * value, -17, 1],
  pel: [26, 18 * value, 18 * value],
  sp: [14, 24, 12 * value],
  hd: [-3, 12 * value, 9 * value],
  R: [66, 10, -46, 72],
  rw: [30, -10, 0],
  rf: [26, -8],
  lc: [0, 0]
}, "out"), keyframe(.282, {
  L: [6, 16, 8, 100]
}), keyframe(.32, {
  hip: [6 * value, -12, 1],
  pel: [21, 10 * value, 10 * value],
  sp: [12, 12, 6 * value]
}), keyframe(.42, {
  hip: [2 * value, -10, 0],
  pel: [18, 3 * value, 3 * value],
  sp: [12, 4, 2 * value],
  hd: [0, 0, 0],
  R: [46, 26, -28, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-23, 37, -1], {
  n: [-.8, .6, -.2]
}), ballKey(.034, "R", [-25, 27, 2], {
  n: [-.85, .55, -.2]
}), ballArcKey(.052, [-19.5, 27.5, 27]), ballBounceKey(.096, -2, 26), ballKey(.16, "L", [11, 38, 32], {
  m: [.8, .6, -.1]
}), ...finishesHelper159("L", .16, [21.5, 40.5, 23.5], [24, 44.5, 20.5], [32, 21])], {
  face: "focus",
  steps: [finishesHelper156(value, .01, .16, 27, 7, 18, 4), finishesHelper157(value, .172, .342, -11, -4, -8, 4)],
  suits: (first, second) => (1 - dribbleHelper2(second)) * dribbleHelper8(first, "back", 3, dribbleHelper8(first, "cross", .8, 0)) * dribbleHelper1(first, 1, 1, .5)
});
const dribbleHelper13 = value => finishesHelper160("cross:stride", value, [keyframe(0, {
  hip: [-3 * value, -8, 0],
  pel: [20, -8 * value, -9 * value],
  sp: [13, -14, -8 * value],
  hd: [-2, -8 * value, -5 * value],
  L: [30, 38, -10, 56],
  R: [48, 26, 0, 26],
  rc: [0, 9]
}), keyframe(.1, {
  hip: [2 * value, -12, 1],
  pel: [25, 6 * value, 7 * value],
  sp: [18, 10, 5 * value],
  hd: [-6, 6 * value, 0]
}), keyframe(.16, {
  L: [53, 7, -54, 53]
}), keyframe(.2, {
  hip: [6 * value, -9, 2],
  pel: [22, 14 * value, 18 * value],
  sp: [14, 20, 12 * value],
  hd: [-3, 10 * value, 8 * value],
  R: [-36, 26, -4, 82],
  rw: [16, 0, 0],
  rf: [40, 6],
  rc: [2, -10],
  L: [52, 26, -10, 34],
  lc: [0, 8]
}, "out"), keyframe(.283, {
  L: [21, 4, 11, 63]
}), keyframe(.31, {
  hip: [4 * value, -7, 1],
  pel: [20, 8 * value, 10 * value],
  sp: [13, 8, 6 * value]
}), keyframe(.42, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [20, 22, -14, 84],
  rc: [0, 0]
})], [ballKey(0, "R", [-15.5, 58, 13], {
  n: [-.4, .95, -.3]
}), ballKey(.034, "R", [-14, 52.5, 18], {
  n: [-.75, .6, -.4]
}), ballArcKey(.052, [-12, 47, 20]), ballBounceKey(.096, -1.5, 42.5), ballKey(.16, "L", [10.5, 36, 36], {
  m: [.75, .65, .2]
}), ballKey(.218, "L", [18.5, 50, 30.5], {
  m: [.45, .95, 0]
}), ballKey(.268, "L", [18.5, 42, 28], {
  m: [.25, 1, -.4]
}), ballArcKey(.283, [18.3, 37, 29]), ballBounceKey(.377, 18, 35), ballKey(.5, "L", [18, 44, 36], {
  m: [.15, 1, .1]
})], {
  onTheRun: .85,
  face: "focus",
  suits: (first, second) => dribbleHelper1(first, 0, .9, 3) * (1 - .6 * dribbleHelper2(second))
});
const dribbleHelper14 = value => finishesHelper160("cross:careful", value, [keyframe(0, {
  hip: [-3 * value, -4, -1],
  pel: [12, -6 * value, -5 * value],
  sp: [20, -9, -4 * value],
  hd: [22, -12, 0],
  L: [46, 40, -20, 58],
  R: [34, 30, 0, 34],
  look: .35
}), keyframe(.052, {
  R: [3, 35, 0, 80]
}), keyframe(.1, {
  hip: [0, -7, -1],
  pel: [17, 0, 0],
  sp: [26, 0, 0],
  hd: [26, 2, 0],
  rf: [4, -26],
  lf: [4, -26]
}), keyframe(.16, {
  L: [27, 19, -20, 72]
}), keyframe(.2, {
  hip: [4 * value, -5, 0],
  pel: [13, 8 * value, 10 * value],
  sp: [18, 11, 7 * value],
  hd: [18, 14, 0],
  R: [58, 34, -22, 50],
  rw: [30, -22, 0]
}, "out"), keyframe(.282, {
  L: [5, 33, -12, 60]
}), keyframe(.33, {
  hip: [2 * value, -4, 0],
  pel: [11, 4 * value, 4 * value],
  sp: [11, 5, 3 * value],
  hd: [2, 0, 0],
  look: 1,
  rf: [18, -10],
  lf: [16, -14]
}), keyframe(.42, {
  hip: [0, -6, -1],
  R: [40, 32, -18, 62]
})], [ballKey(0, "R", [-20.5, 59.5, 14], {
  n: [-.35, 1, -.2]
}), ballKey(.036, "R", [-20, 51.5, 16.5], {
  n: [-.7, .75, -.2]
}), ballArcKey(.052, [-19, 46, 19]), ballBounceKey(.096, -6, 34.5), ballKey(.16, "L", [13, 32.5, 28.5], {
  m: [.8, .65, -.15]
}), ...finishesHelper159("L", .16, [22, 47.5, 17], [23.5, 44.5, 16.5], [21, 18])], {
  face: "focus",
  steps: [finishesHelper156(value, .02, .18, 21, 4, 12, 4), finishesHelper157(value, .152, .332, -12, -2, -8, 4)],
  suits: (first, second) => 3.2 * dribbleHelper2(second) * dribbleHelper1(first, 1.2, 1, .6) * dribbleHelper5(second, "careful")
});
const dribbleHelper15 = value => finishesHelper160("cross:shove", value, [keyframe(0, {
  hip: [-6 * value, -9, 0],
  pel: [16, -10 * value, -14 * value],
  sp: [11, -20, -9 * value],
  hd: [-2, -4 * value, 0],
  L: [48, 62, -30, 78],
  R: [36, 40, 0, 34],
  lc: [8, 2]
}), keyframe(.052, {
  R: [4, 40, -4, 74]
}), keyframe(.1, {
  hip: [0, -15, 2],
  pel: [21, 0, 0]
}), keyframe(.16, {
  L: [17, 28, -17, 90]
}), keyframe(.185, {
  hip: [9 * value, -19, 3],
  pel: [17, 14 * value, 23 * value]
}, "hit"), keyframe(.2, {
  sp: [15, 26, 15 * value],
  hd: [-8, 8 * value, -6 * value],
  R: [64, 62, -62, 96],
  rw: [30, -6, 0],
  rf: [66, 18],
  rc: [6, 12],
  lc: [-3, 2]
}, "hit"), keyframe(.282, {
  L: [22, 63, -40, 98]
}), keyframe(.32, {
  hip: [6 * value, -11, 2],
  pel: [16, 8 * value, 11 * value],
  sp: [11, 12, 7 * value],
  hd: [0, 4 * value, 0]
}), keyframe(.42, {
  hip: [1 * value, -8, 0],
  pel: [16, 2 * value, 2 * value],
  sp: [12, 3, 1 * value],
  hd: [0, 0, 0],
  R: [48, 42, -34, 78],
  rf: [30, 0],
  rc: [0, 4],
  lc: [0, 0]
})], [ballKey(0, "R", [-24.5, 44, 12], {
  n: [-.35, 1, -.2]
}), ballKey(.036, "R", [-23, 35.5, 15], {
  n: [-.7, .75, -.2]
}), ballArcKey(.052, [-20.5, 33.5, 25.5]), ballBounceKey(.096, 1.5, 34), ballKey(.16, "L", [16.5, 34, 30.5], {
  m: [.8, .65, -.15]
}), ...finishesHelper159("L", .16, [20.5, 42.5, 21], [25, 46, 20.5], [31, 21])], {
  face: "grit",
  beats: [.185],
  steps: [finishesHelper156(value, .02, .17, 27, 6, 20, 9), finishesHelper157(value, .162, .352, -13, -3, -10, 5)],
  suits: (first, second) => 3 * dribbleHelper2(second) * dribbleHelper1(first, .8, 1.2, 1) * dribbleHelper5(second, "shove") * (.6 + .6 * second.style.heavy + .4 * first.oppNear)
});
const dribbleHelper16 = value => finishesHelper160("cross:sway", value, [keyframe(0, {
  hip: [-5 * value, -6, 0],
  pel: [5, -12 * value, -3 * value],
  sp: [4, -16, -10 * value],
  hd: [-4, 4 * value, 0],
  L: [16, 34, -6, 34],
  R: [34, 40, 0, 36],
  lc: [2, 0]
}), keyframe(.054, {
  R: [6, 34, 0, 62]
}), keyframe(.1, {
  hip: [5 * value, -9, 1],
  pel: [5, 4 * value, -14 * value]
}), keyframe(.14, {
  sp: [6, -10, -14 * value],
  hd: [-6, 10 * value, 6 * value]
}), keyframe(.16, {
  L: [11, 38, 6, 60]
}), keyframe(.22, {
  hip: [9 * value, -7, 3],
  pel: [6, 14 * value, 5 * value]
}, "out"), keyframe(.25, {
  R: [-26, 34, 4, 22],
  rw: [10, -20, 0],
  rf: [14, -16],
  rc: [-2, -8]
}, "out"), keyframe(.28, {
  sp: [2, 24, 17 * value],
  hd: [-8, 8 * value, 2 * value],
  L: [4, 40, -8, 60]
}, "out"), keyframe(.42, {
  hip: [2 * value, -6, 0],
  pel: [11, 3 * value, 3 * value],
  sp: [7, 6, 5 * value],
  hd: [-2, 2 * value, 0],
  R: [22, 28, -14, 52],
  rf: [16, -10],
  rc: [0, 0],
  lc: [0, 0]
})], [ballKey(0, "R", [-21.5, 59.5, 1], {
  n: [-.5, .95, -.2]
}), ballKey(.036, "R", [-20, 54.5, 8.5], {
  n: [-.75, .7, -.2]
}), ballArcKey(.054, [-16.5, 49, 13.5]), ballBounceKey(.096, 7, 31.5), ballKey(.16, "L", [24.5, 38.5, 25.5], {
  m: [.75, .65, -.15]
}), ballKey(.225, "L", [26.5, 56, 11], {
  m: [.7, .75, .1]
}), ballKey(.283, "L", [24.5, 48.5, 14], {
  m: [.3, 1, -.05]
}), ballArcKey(.298, [26.8, 39.5, 13.5]), ballBounceKey(.377, 34, 21), ballKey(.5, "L", [22, 38, 15], {
  m: [.2, 1, -.1]
})], {
  face: "smug",
  steps: [finishesHelper156(value, .03, .2, 22, 6, 18, 4), finishesHelper157(value, .172, .362, -9, 3, -8, 4)],
  suits: (first, second) => dribbleHelper5(second, "sway") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1.1, .7, 0) * (.5 + .8 * first.tired + (second.style.idle === "cool" || second.style.idle === "loose" ? .7 : 0)) * (1 - .7 * first.oppNear) * (first.chain > 1 ? .6 : 1)
});
const dribbleHelper17 = value => finishesHelper160("legs", value, [keyframe(0, {
  hip: [-3 * value, -13, -2],
  pel: [15, -30, -8 * value],
  sp: [10, -6, -6 * value],
  hd: [-4, 4, 0],
  L: [28, 50, -8, 44],
  lc: [4, 0]
}), keyframe(.066, {
  R: [29, 69, 41, 54]
}), keyframe(.1, {
  hip: [1 * value, -19, -4],
  pel: [21, -26, 2 * value],
  L: [-4, 48, -10, 40]
}), keyframe(.125, {
  sp: [17, 34, 2 * value],
  hd: [-12, 8 * value, 0],
  R: [36, 24, 0, 28]
}), keyframe(.19, {
  L: [-23, 39, 2, 88]
}), keyframe(.23, {
  hip: [8 * value, -14, 0],
  pel: [15, 16 * value, 20 * value],
  ...finishesSettings46
}, "out"), keyframe(.255, {
  sp: [8, 19, 13 * value],
  hd: [-2, 12 * value, -4 * value]
}, "out"), keyframe(.312, {
  L: [-27, 35, 25, 96]
}), keyframe(.34, {
  hip: [5 * value, -10, 1],
  pel: [16, 9 * value, 11 * value]
}), keyframe(.37, {
  sp: [10, 7, 6 * value],
  hd: [0, 6 * value, 0]
}), keyframe(.46, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0],
  R: [44, 28, -26, 72]
})], [ballKey(0, "R", [-20, 45, 19], {
  n: [-.5, .95, 0]
}), ballKey(.04, "R", [-18, 39, 27], {
  n: [-.65, .65, .4]
}), ballArcKey(.06, [-12, 31, 22]), ballBounceKey(.114, 0, -1), ballKey(.19, "L", [18, 32, -13], {
  m: [.8, .5, -.4]
}), ...finishesHelper159("L", .19, [24, 45, 1], [25, 43, 13], [26, 19], [.7, .75, -.15])], {
  face: "focus",
  steps: value > 0 ? [createScriptedStep("L", 0, .1, 15, 18, 20, 4), createScriptedStep("R", .02, .112, -15, -20, -34, 3, 34, 0, 0, 20), createScriptedStep("L", .18, .32, 25, 6, 12, 5), createScriptedStep("R", .24, .42, -10, -3, -8, 5)] : [createScriptedStep("R", 0, .09, -18, -19, -34, 4, 34, 0, 0, 20), createScriptedStep("L", .015, .105, 12, 19, 18, 4), createScriptedStep("R", .17, .31, -25, -4, -16, 5), createScriptedStep("L", .3, .45, 11, 5, 6, 5)],
  suits: (first, second) => dribbleHelper1(first, 1.1, 1, .3) * (1 - .5 * dribbleHelper2(second))
});
// Bounce the ball between the legs at 0.114 seconds, catch it with the left hand at 0.19 seconds and vary the landing steps with the exit direction.
const buildBetweenLegsHopPose = exitSign => finishesHelper160("legs:hop", exitSign, [keyframe(0, {
  hip: [0, -10, 0],
  pel: [17, -22, 0],
  sp: [12, -4, 0],
  L: [36, 42, -16, 62],
  lc: [2, 0]
}), keyframe(.06, {
  hip: [0, -1.5, 0],
  pel: [8, -24, 0],
  hd: [-8, 0, 0],
  L: [14, 84, -4, 36],
  lc: [12, 0],
  lf: [8, -22]
}), keyframe(.08, {
  sp: [4, 18, 0],
  rc: [8, 0]
}), keyframe(.14, {
  hip: [1 * exitSign, -22, -2],
  pel: [26, -22, 2 * exitSign],
  L: [-16, 52, -10, 34],
  lf: [16, -14],
  lc: [-3, -5]
}, "hit"), keyframe(.16, {
  sp: [20, 32, 2 * exitSign],
  hd: [-17, 0, 0],
  rc: [-3, 5]
}, "hit"), keyframe(.19, {
  L: [-27, 53, -5, 70]
}), keyframe(.21, {
  hip: [3 * exitSign, -6, 1],
  pel: [13, 8 * exitSign, 6 * exitSign],
  R: [38, 56, -12, 44],
  lc: [6, 0],
  rc: [7, 0]
}), keyframe(.235, {
  sp: [7, 8, 4 * exitSign],
  hd: [-5, 4 * exitSign, 0]
}), keyframe(.3, {
  hip: [7 * exitSign, -16, 1],
  pel: [19, 13 * exitSign, 17 * exitSign],
  ...finishesSettings46,
  lc: [0, 0],
  L: [-21, 66, 15, 118]
}, "hit"), keyframe(.32, {
  sp: [12, 13, 11 * exitSign],
  hd: [-3, 10 * exitSign, 0]
}, "hit"), keyframe(.46, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0],
  R: [44, 28, -26, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-20, 48, 17], {
  n: [-.5, .95, 0]
}), ballKey(.04, "R", [-18, 43, 25], {
  n: [-.65, .65, .4]
}), ballArcKey(.06, [-12, 34, 22]), ballBounceKey(.114, -1, 1), ballKey(.19, "L", [19, 35, -10], {
  m: [.8, .5, -.4]
}), ...finishesHelper159("L", .19, [24, 52, 1], [26, 48, 13], [26, 19], [.7, .75, -.15])], {
  face: "focus",
  beats: [.135],
  steps: exitSign > 0 ? [createScriptedStep("L", 0, .13, 14, 20, 20, 9), createScriptedStep("R", .012, .135, -15, -20, -34, 9, 34, 0, 0, 16), createScriptedStep("L", .165, .29, 23, 0, 14, 8), createScriptedStep("R", .175, .3, -11, 9, -8, 8)] : [createScriptedStep("L", 0, .13, 14, 20, 20, 9), createScriptedStep("R", .012, .135, -15, -20, -34, 9, 34, 0, 0, 16), createScriptedStep("R", .165, .29, -23, 6, -14, 8), createScriptedStep("L", .175, .3, 11, -5, 8, 8)],
  suits: (first, second) => dribbleHelper5(second, "hop") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1.1, 1.1, .2) * (.4 + .8 * second.style.bounce) * (1 - first.tired * .8) * (1 - second.style.heavy * .6)
});
const dribbleHelper18 = value => finishesHelper160("legs:knee", value, [keyframe(0, {
  hip: [-4, -5, -1],
  pel: [4, -8, -6],
  sp: [4, -10, 7],
  hd: [0, 2, -4],
  L: [22, 60, 0, 36],
  R: [30, 24, 0, 36],
  lc: [4, 0]
}), keyframe(.067, {
  R: [9, 8, 19, 42]
}), keyframe(.1, {
  hip: [-4, -1.5, -3],
  pel: [-10, 4, -10],
  L: [10, 98, 14, 22],
  lw: [30, -10, 0],
  lf: [6, -26],
  lc: [12, -2],
  look: .7
}), keyframe(.12, {
  sp: [9, 8, 15],
  hd: [10, 10, 0],
  R: [30, 62, 0, 20],
  rw: [40, -10, 0],
  rf: [8, -24],
  rc: [5, 0]
}, "out"), keyframe(.19, {
  L: [-6, 36, -22, 42]
}), keyframe(.21, {
  hip: [1 + 2 * value, -6, 0],
  pel: [6, 8, 3 * value],
  lc: [2, 0],
  lf: [16, -14]
}), keyframe(.23, {
  sp: [8, 14, 7],
  hd: [0, 8, 0],
  look: 1
}), keyframe(.31, {
  hip: [6 * value, -10, 2],
  pel: [14, 12 * value, 13 * value],
  ...finishesSettings46,
  lc: [0, 0],
  L: [2, 41, -32, 63]
}, "out"), keyframe(.33, {
  sp: [8, 9, 8 * value],
  hd: [-3, 6 * value, 0]
}, "out"), keyframe(.46, {
  hip: [0, -7, -1],
  pel: [14, 0, 0],
  sp: [9, 0, 0],
  hd: [0, 0, 0],
  R: [36, 28, -22, 66],
  rc: [0, 0]
})], [ballKey(0, "R", [-22, 49, 13.5], {
  n: [-.5, .95, 0]
}), ballKey(.046, "R", [-16.5, 42.5, 14], {
  n: [-.8, .6, 0]
}), ballArcKey(.067, [-13.5, 37, 15.5]), ballBounceKey(.114, -1, 10.5), ballKey(.19, "L", [22, 24.5, -6], {
  m: [.85, .5, -.1]
}), ...finishesHelper159("L", .19, [24.5, 44, 3], [27.5, 44.5, 14], [26, 17], [.75, .7, 0])], {
  face: "smug",
  steps: value > 0 ? [createScriptedStep("L", 0, .26, 20, 9, 10, 30), createScriptedStep("R", .28, .44, -10, -2, -8, 6)] : [createScriptedStep("L", 0, .24, 9, 11, 4, 30), createScriptedStep("R", .22, .38, -23, 4, -12, 6)],
  suits: (first, second) => dribbleHelper5(second, "knee") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1, .8, 0) * (.25 + .8 * dribbleHelper4(second) + 1.2 * dribbleHelper6(first)) * (1 - .7 * first.oppNear)
});
const dribbleHelper19 = value => finishesHelper160("legs:pull", value, [keyframe(0, {
  hip: [-1 * value, -12, -2],
  pel: [19, -30, -4 * value],
  sp: [13, -18, 0],
  hd: [-4, 14, 0],
  L: [40, 40, -20, 62],
  R: [20, 36, 0, 36]
}), keyframe(.066, {
  R: [48, 15, 13, 62]
}), keyframe(.1, {
  hip: [-1, -18, -5],
  pel: [27, -72, 0],
  L: [14, 70, 6, 30],
  lc: [8, -4],
  lf: [6, -24]
}, "out"), keyframe(.12, {
  sp: [20, -12, 7],
  hd: [-10, 40, 6],
  R: [26, 34, -6, 34]
}, "out"), keyframe(.19, {
  L: [-26, 27, -13, 43],
  lf: [16, -14]
}), keyframe(.23, {
  hip: [6 * value, -13, -1],
  pel: [18, -26 + 8 * value, 11 * value],
  R: [34, 52, -10, 46],
  rf: [18, -12]
}, "out"), keyframe(.25, {
  sp: [11, 14, 9 * value],
  hd: [-6, 20, 3]
}, "out"), keyframe(.312, {
  L: [-37, 53, -7, 96]
}), keyframe(.34, {
  hip: [5 * value, -10, 1],
  pel: [17, 2 + 6 * value, 10 * value],
  ...finishesSettings46,
  lc: [0, 0]
}), keyframe(.36, {
  sp: [10, 8, 6 * value],
  hd: [0, 6, 0]
}), keyframe(.46, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0],
  R: [44, 28, -26, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-30, 44.5, 11], {
  n: [-.6, .85, .1]
}), ballKey(.045, "R", [-32.5, 36, 7], {
  n: [-.8, .6, .2]
}), ballArcKey(.066, [-26, 25, 8.5]), ballBounceKey(.114, -7.5, 3), ballKey(.19, "L", [20, 32.5, 6.5], {
  m: [.85, .5, -.1]
}), ...finishesHelper159("L", .19, [23.5, 46.5, 3.5], [28, 45.5, 10.5], [29.5, 16.5], [.7, .75, 0])], {
  face: "smug",
  steps: value > 0 ? [createScriptedStep("L", 0, .1, 5, 19, -30, 4), createScriptedStep("R", .02, .112, -6, -16, -64, 4), createScriptedStep("L", .18, .33, 24, 6, 8, 5), createScriptedStep("R", .32, .47, -10, -3, -8, 5)] : [createScriptedStep("R", 0, .09, -11, -15, -60, 4), createScriptedStep("L", .015, .105, 4, 20, -30, 4), createScriptedStep("R", .17, .31, -24, -5, -30, 5), createScriptedStep("L", .3, .45, 11, 5, 4, 5)],
  suits: (first, second) => dribbleHelper5(second, "pull") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1.1, .8, 0) * (.6 + .7 * first.oppNear + .4 * first.oppBack)
});
const dribbleHelper20 = value => finishesHelper160("legs:weave", value, [keyframe(0, {
  hip: [-7 * value, -17, -1],
  pel: [19, -28, -16 * value],
  sp: [14, -8, -12 * value],
  hd: [-8, 0, 0],
  L: [30, 58, -10, 38],
  R: [34, 32, 0, 28],
  lc: [5, 2]
}), keyframe(.065, {
  R: [26, 79, 0, 56]
}), keyframe(.1, {
  hip: [2 * value, -24, -4],
  pel: [30, -24, 3 * value],
  L: [-16, 46, -14, 34],
  lc: [0, -8]
}), keyframe(.12, {
  sp: [22, 40, 1 * value],
  hd: [-18, 4 * value, 0]
}), keyframe(.19, {
  L: [-53, 22, 1, 57]
}), keyframe(.22, {
  hip: [10 * value, -18, 0],
  pel: [18, 18 * value, 24 * value],
  ...finishesSettings46
}, "out"), keyframe(.245, {
  sp: [9, 24, 17 * value],
  hd: [-6, 12 * value, -4 * value]
}, "out"), keyframe(.312, {
  L: [-30, 123, -63, 116]
}), keyframe(.33, {
  hip: [6 * value, -13, 1],
  pel: [19, 10 * value, 12 * value]
}), keyframe(.355, {
  sp: [11, 10, 8 * value]
}), keyframe(.46, {
  hip: [1 * value, -10, -1],
  pel: [17, 2 * value, 2 * value],
  sp: [12, 2, 0],
  hd: [0, 0, 0],
  R: [46, 28, -28, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-24, 40, 20], {
  n: [-.5, .9, 0]
}), ballKey(.04, "R", [-20, 32, 28], {
  n: [-.65, .65, .4]
}), ballArcKey(.059, [-13, 25, 22]), ballBounceKey(.114, 0, 0), ballKey(.19, "L", [17, 28, -14], {
  m: [.8, .5, -.45]
}), ...finishesHelper159("L", .19, [24, 39, -5], [29, 39, 11], [32, 20], [.7, .75, -.15])], {
  face: "focus",
  steps: value > 0 ? [createScriptedStep("L", 0, .095, 17, 18, 22, 3), createScriptedStep("R", .02, .108, -17, -20, -36, 3, 34, 0, 0, 22), createScriptedStep("L", .17, .31, 27, 7, 14, 4), createScriptedStep("R", .3, .46, -11, -3, -8, 4)] : [createScriptedStep("R", 0, .085, -20, -19, -36, 3, 34, 0, 0, 22), createScriptedStep("L", .015, .1, 12, 19, 18, 3), createScriptedStep("R", .16, .3, -27, -3, -18, 4), createScriptedStep("L", .29, .44, 11, 6, 6, 4)],
  suits: (first, second) => (1 - dribbleHelper2(second)) * dribbleHelper8(first, "cross", 3, 0) * dribbleHelper1(first, 1, 1, .3)
});
const dribbleHelper21 = (first, second) => finishesHelper160(second ? "legs:stride" : "legs:strideR", first, [keyframe(0, {
  hip: [-2 * first, -8, -1],
  pel: [20, second ? -8 : 6, -5 * first],
  sp: [14, second ? -14 : -24, -4 * first],
  hd: [-3, 0, 0],
  L: [30, 42, -10, 50],
  R: [34, 24, 0, 30]
}), keyframe(.066, {
  R: [24, 74, 0, 47]
}), keyframe(.1, {
  hip: [1 * first, -14, -2],
  pel: [27, 0, 2 * first],
  sp: [22, second ? 6 : 2, 2 * first],
  hd: [-10, 0, 0],
  L: [second ? -14 : 40, 40, -10, 40]
}), keyframe(.2, {
  hip: [5 * first, -10, 1],
  pel: [22, 12 * first, 14 * first],
  sp: [14, 18, 10 * first],
  hd: [-3, 8 * first, 6 * first],
  R: [-30, 26, -4, 80],
  rw: [16, 0, 0],
  rf: [38, 4],
  rc: [2, -8],
  L: [35, -1, -43, 93]
}, "out"), keyframe(.33, {
  hip: [3 * first, -7, 1],
  pel: [20, 6 * first, 8 * first],
  sp: [13, 6, 5 * first],
  L: [14, 16, 3, 52]
}), keyframe(.46, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [22, 22, -14, 84],
  rc: [0, 0]
})], second ? [ballKey(0, "R", [-17, 47.5, 15.5], {
  n: [-.5, .95, 0]
}), ballKey(.045, "R", [-18, 36, 20], {
  n: [-.8, .6, .2]
}), ballArcKey(.066, [-16.5, 26, 19]), ballBounceKey(.114, -6, -5.5), ballKey(.19, "L", [24, 41.5, -14.5], {
  m: [.75, .5, -.5]
}), ballKey(.255, "L", [25.5, 49.5, 6.5], {
  m: [.65, .6, -.5]
}), ballKey(.303, "L", [23, 40, 19], {
  m: [.25, 1, -.4]
}), ballArcKey(.318, [22, 34, 22.5]), ballBounceKey(.407, 19, 30), ballKey(.53, "L", [18, 43, 32], {
  m: [.15, 1, .1]
})] : [ballKey(0, "R", [-18.5, 47.5, -1.5], {
  n: [-.8, .65, 0]
}), ballKey(.045, "R", [-19.5, 37, -7.5], {
  n: [-.75, .4, -.55]
}), ballArcKey(.067, [-15, 30.5, -11.5]), ballBounceKey(.114, -4, -3.5), ballKey(.19, "L", [24.5, 43, 9.5], {
  m: [.75, .5, .4]
}), ballKey(.25, "L", [23.5, 48.5, 22.5], {
  m: [.45, .95, .1]
}), ballKey(.3, "L", [19, 42, 24.5], {
  m: [.25, 1, -.4]
}), ballArcKey(.315, [19, 37, 25.5]), ballBounceKey(.407, 18, 33), ballKey(.53, "L", [18, 43, 34], {
  m: [.15, 1, .1]
})], {
  onTheRun: .85,
  face: "focus",
  suits: (first2, second2) => dribbleHelper1(first2, 0, .7, 2.4) * (1 - .6 * dribbleHelper2(second2)) * Math.max(.05, .1 + 1.3 * dribbleHelper7(first2, .12) * (second ? 1 : -1))
});
const dribbleHelper22 = value => finishesHelper160("back", value, [keyframe(0, {
  hip: [-5 * value, -9, 3],
  pel: [9, 6 * value, -11 * value],
  sp: [3, -28, -9 * value],
  hd: [-2, 12 * value, 0],
  L: [66, 44, -34, 56],
  R: [-14, 28, -10, 40]
}), keyframe(.077, {
  R: [-29, 35, -10, 40]
}), keyframe(.1, {
  hip: [1 * value, -12, 6],
  pel: [1, 10 * value, 3 * value],
  L: [40, 60, -6, 38],
  R: [-44, 8, -50, 58],
  lc: [4, 6],
  rc: [2, -14]
}), keyframe(.12, {
  sp: [-4, -36, 4 * value],
  hd: [-3, 16 * value, 0]
}), keyframe(.21, {
  hip: [9 * value, -16, 2],
  pel: [12, 16 * value, 20 * value],
  R: [-28, 36, -10, 42],
  rf: [30, 0],
  rc: [0, -4],
  lc: [0, 0],
  L: [-53, 24, 21, 90]
}, "out"), keyframe(.24, {
  sp: [7, 22, 14 * value],
  hd: [-3, 10 * value, -3 * value]
}, "out"), keyframe(.34, {
  hip: [5 * value, -10, 2],
  pel: [16, 8 * value, 10 * value],
  R: [34, 28, -26, 70],
  rc: [0, 0],
  L: [-15, 33, 1, 99]
}), keyframe(.36, {
  sp: [10, 9, 7 * value],
  hd: [0, 4 * value, 0]
}), keyframe(.48, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-24, 50, 4], {
  n: [-.9, .5, .15]
}), ballKey(.05, "R", [-22, 44, -6], {
  n: [-.7, .4, -.6]
}), ballArcKey(.077, [-13, 38, -18]), ballBounceKey(.126, 3, -24), ballKey(.21, "L", [21, 40, -10], {
  m: [.8, .45, -.45]
}), ...finishesHelper159("L", .21, [25, 47, 3], [26, 44, 12], [25, 18], [.7, .7, -.35])], {
  face: "smug",
  steps: [finishesHelper156(value, .03, .19, 26, 8, 14, 5), finishesHelper157(value, .152, .342, -10, -3, -6, 5)],
  suits: (first, second) => dribbleHelper1(first, 1.1, 1, .4) * (1 - .5 * dribbleHelper2(second))
});
const dribbleHelper23 = value => finishesHelper160("back:sling", value, [keyframe(0, {
  hip: [-5 * value, -8, 0],
  pel: [12, -10 * value, -10 * value],
  sp: [6, -30, -10 * value],
  hd: [-2, 14 * value, -6 * value],
  L: [72, 36, -16, 34],
  R: [-18, 48, -6, 16],
  rc: [3, -8],
  lc: [2, 8],
  lf: [8, -20]
}), keyframe(.09, {
  hip: [2 * value, -12, 3],
  pel: [10, 6 * value, 4 * value],
  sp: [6, -38, 4 * value],
  hd: [-1, 18 * value, 2 * value],
  L: [62, 54, -8, 26],
  R: [-15, 48, -41, 34],
  rc: [0, -16]
}), keyframe(.21, {
  hip: [10.5 * value, -17, 1],
  pel: [20, 16 * value, 21 * value],
  sp: [9, 28, 16 * value],
  hd: [-4, 6 * value, 12 * value],
  R: [-40, 46, 4, 16],
  rw: [34, -24, 0],
  rf: [8, -22],
  rc: [4, -10],
  lc: [0, 4],
  L: [-66, 21, 22, 92]
}, "out"), keyframe(.32, {
  hip: [9 * value, -13, 1],
  pel: [20, 13 * value, 16 * value],
  sp: [9, 18, 13 * value],
  hd: [-3, 2 * value, 9 * value]
}), keyframe(.338, {
  L: [-12, 20, 33, 108]
}), keyframe(.48, {
  hip: [1 * value, -8, 0],
  pel: [17, 2 * value, 2 * value],
  sp: [11, 2, 1 * value],
  hd: [0, 0, 0],
  R: [34, 30, -22, 64],
  rf: [16, -10],
  rc: [0, 0],
  lc: [0, 0]
})], [ballKey(0, "R", [-28, 45, 4], {
  n: [-.8, .55, .15]
}), ballKey(.05, "R", [-26, 43, -5], {
  n: [-.65, .45, -.6]
}), ballArcKey(.08, [-14, 38, -21]), ballBounceKey(.126, 4, -27), ballKey(.21, "L", [20, 44, -14], {
  m: [.7, .5, -.5]
}), ballKey(.275, "L", [30, 48, -1], {
  m: [.8, .6, -.1]
}), ballKey(.322, "L", [29, 47, 10], {
  m: [.35, 1, -.1]
}), ballArcKey(.338, [28.5, 43, 12.5]), ballBounceKey(.427, 29, 17), ballKey(.55, "L", [21, 38, 16], {
  m: [.2, 1, -.1]
})], {
  face: "smug",
  steps: [finishesHelper156(value, 0, .19, 32, 7, 20, 6), finishesHelper157(value, .26, .43, -11, -4, -8, 5)],
  suits: (first, second) => dribbleHelper5(second, "sling") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, .9, 1.1, .4) * (.3 + .8 * dribbleHelper4(second) + dribbleHelper6(first)) * (1 - .4 * first.oppNear)
});
const dribbleHelper24 = value => finishesHelper160("back:tuck", value, [keyframe(0, {
  hip: [-2 * value, -4, 1],
  pel: [1, 4 * value, -4 * value],
  sp: [-5, -20, -3 * value],
  hd: [-6, 6 * value, 3],
  L: [14, 26, 0, 36],
  R: [-18, 18, -30, 62],
  lc: [2, -6]
}), keyframe(.08, {
  R: [-35, 29, -22, 40]
}), keyframe(.1, {
  hip: [1 * value, -2.5, 4],
  pel: [-6, 8 * value, 2 * value],
  R: [-46, 4, -60, 82],
  rc: [8, -16],
  L: [-4, 28, 6, 34],
  lc: [8, -12]
}), keyframe(.125, {
  sp: [-11, -24, 2 * value],
  hd: [-9, 14 * value, 5 * value]
}), keyframe(.21, {
  hip: [4 * value, -5, 2],
  pel: [1, 11 * value, 9 * value],
  R: [-10, 20, -8, 44],
  rf: [30, 0],
  rc: [3, -10],
  L: [-63, 21, 19, 92]
}, "out"), keyframe(.25, {
  sp: [-6, 14, 9 * value],
  hd: [-9, 6 * value, 6 * value]
}, "out"), keyframe(.332, {
  L: [-1, 8, 17, 55]
}), keyframe(.35, {
  hip: [3 * value, -5, 1],
  pel: [6, 5 * value, 5 * value],
  R: [16, 20, -10, 50],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(.37, {
  sp: [0, 6, 3 * value],
  hd: [-5, 0, 3 * value]
}), keyframe(.48, {
  hip: [0, -6, 0],
  pel: [11, 0, 0],
  sp: [7, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-20, 50, 3], {
  n: [-.85, .5, .1]
}), ballKey(.052, "R", [-19, 46, -7], {
  n: [-.6, .4, -.7]
}), ballArcKey(.08, [-9, 41, -18]), ballBounceKey(.126, 3, -21), ballKey(.21, "L", [17, 46, -12], {
  m: [.8, .5, -.4]
}), ...finishesHelper159("L", .21, [21, 50, 0], [22, 48, 10], [21, 17], [.7, .7, -.3])], {
  face: "smug",
  steps: [finishesHelper156(value, .02, .19, 20, 10, 10, 4), finishesHelper157(value, .152, .332, -9, 5, -6, 4)],
  suits: (first, second) => dribbleHelper5(second, "tuck") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1, 1, .4) * (.4 + .7 * dribbleHelper4(second) + (second.style.idle === "proud" || second.style.idle === "cool" ? .6 : 0)) * (1 - .5 * first.oppNear)
});
const dribbleHelper25 = value => finishesHelper160("back:dip", value, [keyframe(0, {
  hip: [-6 * value, -17, 2],
  pel: [18, 10 * value, -14 * value],
  sp: [13, -32, -10 * value],
  hd: [-8, 6 * value, 0],
  L: [40, 54, -16, 40],
  R: [-26, 28, -20, 34],
  lc: [4, 4],
  rc: [0, -12]
}), keyframe(.074, {
  R: [-38, 55, -15, 51]
}), keyframe(.1, {
  hip: [2 * value, -23, 5],
  pel: [16, 14 * value, 4 * value],
  R: [-50, 6, -50, 44],
  L: [16, 70, -4, 34]
}), keyframe(.12, {
  sp: [12, -34, 4 * value],
  hd: [-11, 12 * value, 0]
}), keyframe(.21, {
  hip: [10 * value, -19, 1],
  pel: [17, 18 * value, 24 * value],
  R: [-26, 42, -6, 36],
  rf: [24, -6],
  rc: [2, -4],
  lc: [0, 0],
  L: [-113, 56, -4, 104]
}, "out"), keyframe(.24, {
  sp: [8, 26, 17 * value],
  hd: [-6, 12 * value, -4 * value]
}, "out"), keyframe(.34, {
  hip: [6 * value, -13, 2],
  pel: [18, 10 * value, 12 * value],
  R: [40, 26, -28, 72],
  L: [21, 75, -40, 110]
}), keyframe(.36, {
  sp: [11, 11, 8 * value],
  hd: [0, 6 * value, 0]
}), keyframe(.48, {
  hip: [1 * value, -10, -1],
  pel: [17, 2 * value, 2 * value],
  sp: [12, 2, 0],
  hd: [0, 0, 0],
  rc: [0, 0]
})], [ballKey(0, "R", [-24, 42, 0], {
  n: [-.8, .5, -.35]
}), ballKey(.047, "R", [-24, 34, -8], {
  n: [-.6, .45, -.65]
}), ballArcKey(.074, [-15, 28, -19]), ballBounceKey(.126, 4, -26), ballKey(.21, "L", [22, 36, -12], {
  m: [.8, .5, -.3]
}), ...finishesHelper159("L", .21, [27, 42, 4], [28, 41, 14], [30, 20], [.7, .7, -.2])], {
  face: "focus",
  steps: [finishesHelper156(value, .01, .18, 28, 9, 16, 4), finishesHelper157(value, .152, .342, -11, -3, -8, 4)],
  suits: (first, second) => (1 - dribbleHelper2(second)) * dribbleHelper8(first, "legs", 3, 0) * dribbleHelper1(first, 1, 1, .3)
});
const dribbleHelper26 = value => finishesHelper160("back:stride", value, [keyframe(0, {
  hip: [-3 * value, -6, 2],
  pel: [14, 4 * value, -7 * value],
  sp: [6, -24, -6 * value],
  hd: [-3, 8 * value, 0],
  L: [56, 34, -24, 60],
  R: [-20, 26, -14, 50]
}), keyframe(.077, {
  R: [-21, 39, -15, 39]
}), keyframe(.1, {
  hip: [1 * value, -7, 4],
  pel: [12, 8 * value, 2 * value],
  sp: [6, -34, 2 * value],
  hd: [-4, 10 * value, 0],
  R: [-48, 6, -50, 62],
  rc: [3, -14],
  L: [40, 44, -10, 50]
}), keyframe(.21, {
  hip: [5 * value, -10, 2],
  pel: [20, 12 * value, 14 * value],
  sp: [15, 20, 10 * value],
  hd: [-6, 8 * value, 6 * value],
  R: [-20, 28, -6, 70],
  rf: [38, 4],
  rc: [0, -6],
  L: [-50, 32, 18, 91],
  lc: [0, 8]
}, "out"), keyframe(.34, {
  hip: [3 * value, -7, 1],
  pel: [19, 6 * value, 7 * value],
  sp: [13, 6, 4 * value],
  hd: [-2, 2 * value, 2 * value],
  R: [20, 22, -14, 80],
  L: [30, 24, -17, 42]
}), keyframe(.48, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  rc: [0, 0],
  lc: [0, 0]
})], [ballKey(0, "R", [-20, 50, 0], {
  n: [-.75, .7, 0]
}), ballKey(.05, "R", [-20, 46, -9], {
  n: [-.65, .35, -.65]
}), ballArcKey(.077, [-12, 41, -18]), ballBounceKey(.126, 4, -22), ballKey(.21, "L", [20, 44, -10], {
  m: [.65, .4, -.65]
}), ballKey(.27, "L", [24, 50, 8], {
  m: [.4, .7, -.6]
}), ballKey(.32, "L", [21, 45, 22], {
  m: [.25, 1, -.4]
}), ballArcKey(.335, [20.5, 41, 25]), ballBounceKey(.427, 19, 34), ballKey(.55, "L", [18, 44, 36], {
  m: [.15, 1, .1]
})], {
  onTheRun: .8,
  face: "smug",
  suits: (first, second) => dribbleHelper1(first, 0, .8, 2.6) * (1 - .6 * dribbleHelper2(second))
});
const dribbleTable1 = [buildCrossoverPose, dribbleHelper9, dribbleHelper10, dribbleHelper11, dribbleHelper12, dribbleHelper13, dribbleHelper14, dribbleHelper15, dribbleHelper16];
const dribbleTable2 = [dribbleHelper17, buildBetweenLegsHopPose, dribbleHelper18, dribbleHelper19, dribbleHelper20, value => dribbleHelper21(value, true), value => dribbleHelper21(value, false)];
const dribbleTable3 = [dribbleHelper22, dribbleHelper23, dribbleHelper24, dribbleHelper25, dribbleHelper26];
const dribbleResult1 = finishesHelper160("hesi", 1, [keyframe(0, {
  hip: [1, -11, 0],
  pel: [17, -6, 2],
  sp: [12, -10, 2],
  hd: [-6, 4, 0],
  L: [36, 32, -14, 58]
}), keyframe(.09, {
  hip: [1.5, -14.5, 0],
  pel: [21, -4, 3],
  sp: [15, -4, 2],
  hd: [-8, 2, 0],
  R: [-6, 23, 14, 72]
}), keyframe(.235, {
  R: [6, 14, 0, 29]
}), keyframe(.27, {
  hip: [-1.5, -1.5, 1],
  pel: [-3, -10, -4],
  sp: [-9, -13, -4],
  hd: [-7, 11, 5],
  L: [10, 38, 6, 28],
  lw: [26, -8, 0],
  lf: [8, -24],
  lc: [11, -2],
  rc: [12, 0]
}, "out"), keyframe(.36, {
  hip: [-2, -2.2, 1.5],
  pel: [-2, -11, -4],
  sp: [-10, -15, -5],
  hd: [-8, 14, 6],
  L: [6, 40, 8, 24]
}), keyframe(.4, {
  hip: [-1.5, -3, 1.5]
})], [ballKey(0, "R", [-20.5, 51.5, 13.5], {
  n: [-.3, 1, -.2]
}), ballKey(.075, "R", [-22, 40.5, 16]), ballArcKey(.1, [-23, 32, 17]), ballBounceKey(.165, -23, 18.5), ballKey(.235, "R", [-22, 40.5, 14], {
  n: [-.2, 1, -.1]
}), ballKey(.32, "R", [-24, 57.5, 13], {
  n: [-.5, .9, .1]
}), ballKey(.38, "R", [-24, 57, 13], {
  n: [-.5, .9, .1]
}), ballKey(.5, "R", [-22, 45, 15], {
  n: [-.3, 1, -.2]
})], {
  face: [[0, "focus"], [.2, "smug"]],
  out: undefined,
  steps: [createScriptedStep("R", .01, .11, -12, -5, -14, 3), createScriptedStep("L", .09, .2, 10, 8, 4, 3)],
  suits: (first, second) => dribbleHelper1(first, 1.1, 1, .5) * (1 - .3 * dribbleHelper2(second))
});
const dribbleResult2 = finishesHelper160("hesi:stutter", 1, [keyframe(0, {
  hip: [3, -14, 0],
  pel: [24, 5, 7],
  sp: [17, 6, 6],
  hd: [-10, -4, -3],
  L: [34, 58, -4, 62],
  R: [30, 36, 0, 40],
  lf: [6, -22],
  lc: [6, 0]
}), keyframe(.09, {
  hip: [-3, -16, .5],
  pel: [26, -6, -8],
  sp: [18, -9, -7],
  hd: [-12, 5, 4],
  L: [42, 50, -8, 68],
  lc: [0, 4]
}), keyframe(.18, {
  hip: [3, -14, 1],
  pel: [25, 6, 8],
  sp: [18, 9, 7],
  hd: [-11, -6, -4],
  L: [30, 62, -2, 58],
  lc: [7, 0]
}), keyframe(.225, {
  R: [-3, 36, 3, 58]
}), keyframe(.27, {
  hip: [-3, -16.5, 1.5],
  pel: [27, -5, -7],
  sp: [19, -8, -6],
  hd: [-12, 5, 3],
  L: [42, 52, -8, 68],
  lc: [1, 4]
}), keyframe(.35, {
  hip: [0, -13.5, 3],
  pel: [25, 0, 0],
  sp: [17, 0, 0],
  hd: [-10, 0, 0],
  L: [48, 42, -18, 66],
  lc: [2, 2]
}), keyframe(.4, {
  hip: [0, -13, 3]
})], [ballKey(0, "R", [-20.5, 49, 15.5], {
  n: [-.35, 1, -.2]
}), ballKey(.09, "R", [-30, 36.5, 17.5]), ballArcKey(.115, [-26.5, 26.5, 19.5]), ballBounceKey(.165, -21.5, 19), ballKey(.225, "R", [-26, 31, 18.5], {
  n: [-.3, 1, -.2]
}), ballKey(.35, "R", [-22.5, 38, 16], {
  n: [-.4, 1, -.1]
}), ballKey(.45, "R", [-21, 34, 17])], {
  face: "focus",
  out: undefined,
  beats: [.18],
  steps: [createScriptedStep("R", 0, .085, -15, -2, -16, 4), createScriptedStep("L", .075, .16, 13, 5, 12, 4), createScriptedStep("R", .15, .235, -14, 1, -14, 4), createScriptedStep("L", .225, .31, 14, 6, 12, 4), createScriptedStep("R", .3, .385, -13, -1, -12, 4)],
  suits: (first, second) => dribbleHelper5(second, "stutter") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1, 1.3, .4) * (.4 + .9 * second.style.bounce) * (1 - first.tired * .8) * (1 - second.style.heavy * .5)
});
const dribbleResult3 = finishesHelper160("hesi:rock", 1, [keyframe(0, {
  hip: [0, -9, 3],
  pel: [16, -10, 0],
  sp: [11, -10, 0],
  hd: [-3, 6, 0],
  L: [40, 34, -16, 56]
}), keyframe(.105, {
  R: [8, 23, -18, 53]
}), keyframe(.12, {
  hip: [-3, -10, -5],
  pel: [2, -20, -7],
  L: [48, 26, -20, 40]
}), keyframe(.14, {
  sp: [-2, -10, -4],
  hd: [-5, 18, 0]
}), keyframe(.235, {
  R: [15, 20, -13, 47]
}), keyframe(.26, {
  hip: [-6, -9, -12],
  pel: [-15, -28, -11],
  L: [62, 22, -18, 18],
  lw: [-60, -20, 0],
  lf: [10, -20],
  lc: [4, 8],
  rc: [6, -10],
  la: [-26, 0]
}, "out"), keyframe(.285, {
  sp: [-12, -12, -7],
  hd: [-2, 30, 4]
}, "out"), keyframe(.35, {
  hip: [-5.5, -9.5, -10.5],
  pel: [-12, -27, -10],
  sp: [-10, -13, -6],
  L: [58, 24, -18, 26]
}), keyframe(.4, {
  hip: [-3, -9, -4],
  la: [0, 0]
})], [ballKey(0, "R", [-21, 53, 16.5], {
  n: [-.3, 1, -.2]
}), ballKey(.08, "R", [-25.5, 48.5, 13]), ballArcKey(.105, [-23.5, 37.5, 9.5]), ballBounceKey(.165, -27.5, 12.5), ballKey(.235, "R", [-27, 38, 2], {
  n: [-.4, .95, .2]
}), ballKey(.33, "R", [-28, 52.5, -5], {
  n: [-.7, .75, .2]
}), ballKey(.39, "R", [-27, 51, -3], {
  n: [-.6, .8, .1]
}), ballKey(.5, "R", [-23, 42, 9], {
  n: [-.3, 1, -.2]
})], {
  face: "smug",
  out: undefined,
  steps: [createScriptedStep("R", 0, .115, -11, -19, -34, 5), createScriptedStep("L", .1, .21, 7, 12, -8, 3)],
  suits: (first, second) => dribbleHelper5(second, "rock") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1.2, .7, 0) * (.3 + .8 * dribbleHelper4(second) + .9 * dribbleHelper6(first))
});
const dribbleResult4 = finishesHelper160("hesi:gather", 1, [keyframe(0, {
  hip: [0, -13, 0],
  pel: [20, -8, 0],
  sp: [14, -8, 0],
  hd: [-6, 2, 0],
  L: [44, 24, -26, 72]
}), keyframe(.105, {
  R: [-9, 22, 12, 84]
}), keyframe(.12, {
  hip: [0, -15, 1],
  pel: [19, -6, 0],
  sp: [11, -4, 0],
  hd: [-12, 2, 0],
  L: [46, 18, -32, 74]
}), keyframe(.235, {
  R: [17, 4, 17, 36]
}), keyframe(.28, {
  hip: [0, -3, 2],
  pel: [4, -10, 0],
  sp: [-1, -8, 0],
  hd: [-20, 6, 0],
  L: [20, 4, -52, 62],
  lw: [10, -30, 0],
  lf: [18, -14],
  lc: [5, 4],
  rc: [6, 4]
}, "out"), keyframe(.35, {
  hip: [0, -3.5, 2],
  pel: [5, -10, 0],
  sp: [0, -8, 0],
  hd: [-20, 6, 0],
  L: [66, 18, -34, 84]
}), keyframe(.4, {
  hip: [0, -6, 2],
  pel: [10, -8, 0],
  hd: [-12, 4, 0]
})], [ballKey(0, "R", [-23.5, 46.5, 16.5], {
  n: [-.3, 1, -.2]
}), ballKey(.08, "R", [-21.5, 40, 19]), ballArcKey(.105, [-21, 33.5, 22]), ballBounceKey(.165, -19.5, 22.5), ballKey(.235, "R", [-14.5, 40.5, 22.5], {
  n: [-.6, .8, .1]
}), ballKey(.29, "RL", [-10, 56, 24], {
  n: [-.85, .3, -.4],
  m: [.9, .1, .35]
}), ballKey(.335, "RL", [-9.5, 60, 24], {
  n: [-.85, .35, -.4],
  m: [.9, .1, .35]
}), ballKey(.38, "R", [-12, 56, 23], {
  n: [-.7, .7, -.2]
}), ballKey(.5, "R", [-19, 42, 17], {
  n: [-.3, 1, -.2]
})], {
  face: "focus",
  out: undefined,
  steps: [createScriptedStep("R", 0, .1, -10, -2, -10, 4), createScriptedStep("L", .07, .18, 10, 6, 0, 4)],
  suits: (first, second) => dribbleHelper5(second, "gather") * dribbleHelper1(first, 1, 1.1, .3) * motionSmoothstep(11, 7, first.hoop) * (1.2 + .5 * dribbleHelper2(second))
});
const dribbleResult5 = finishesHelper160("hesi:coast", 1, [keyframe(0, {
  hip: [.5, -8, 1],
  pel: [18, -6, 2],
  sp: [12, -9, 2],
  hd: [-4, 3, 0],
  L: [30, 32, -10, 60]
}), keyframe(.1, {
  hip: [1, -9, 1],
  pel: [16, -4, 2],
  sp: [10, -6, 1],
  hd: [-6, 4, 0]
}), keyframe(.24, {
  R: [39, 2, 3, 35]
}), keyframe(.27, {
  hip: [-1.5, 1.5, 0],
  pel: [-10, -8, -4],
  sp: [-13, -14, -4],
  hd: [-5, 16, 6],
  L: [4, 42, 8, 22],
  lw: [30, -14, 0],
  lf: [6, -26],
  lc: [12, -4],
  rc: [13, 0]
}, "out"), keyframe(.36, {
  hip: [-2, 1, .5],
  pel: [-9, -9, -4],
  sp: [-13, -17, -5],
  hd: [-6, 20, 7],
  L: [-4, 44, 10, 18]
}), keyframe(.4, {
  hip: [-1, -1, 1],
  pel: [-4, -8, -2]
})], [ballKey(0, "R", [-16.5, 55.5, 18], {
  n: [-.3, 1, -.3]
}), ballKey(.075, "R", [-16, 48, 22], {
  n: [-.25, 1, -.4]
}), ballArcKey(.1, [-17, 41.5, 27]), ballBounceKey(.165, -20, 37), ballKey(.24, "R", [-21, 51, 23.5], {
  n: [-.25, .95, .3]
}), ballKey(.33, "R", [-22, 65.5, 22.5], {
  n: [-.5, .85, .2]
}), ballKey(.385, "R", [-21, 63, 22], {
  n: [-.45, .9, .1]
}), ballKey(.5, "R", [-20, 47, 26], {
  n: [-.3, 1, -.2]
})], {
  onTheRun: .8,
  out: undefined,
  face: [[0, "focus"], [.2, "smug"]],
  suits: value => dribbleHelper1(value, 0, .9, 3)
});
const dribbleHelper27 = value => finishesHelper160("inout", value, [keyframe(0, {
  hip: [2, -12, 0],
  pel: [16, 4, 7],
  sp: [11, 6, 6],
  hd: [0, 12, 0],
  L: [26, 58, -6, 38],
  lc: [2, 0]
}), keyframe(.085, {
  hip: [10, -18, 1],
  pel: [15, 16, 24],
  L: [20, 70, -2, 32],
  lc: [-2, 2]
}, "out"), keyframe(.1, {
  sp: [10, 20, 16],
  hd: [-3, 22, 0]
}, "out"), keyframe(.118, {
  R: [-1, 26, 6, 60]
}), keyframe(.21, {
  hip: [-7, -15, 3],
  pel: [18, -12, -20],
  L: [54, 38, -30, 54],
  lc: [4, 8]
}), keyframe(.225, {
  R: [-10, 58, 3, 118]
}), keyframe(.235, {
  sp: [12, -12, -14],
  hd: [-3, -10, 0]
}), keyframe(.3, {
  hip: [-5, -11, 4],
  pel: [18, -7, -11],
  L: [58, 28, -34, 72]
}), keyframe(.325, {
  sp: [11, -7, -8],
  hd: [0, -6, 0]
}), keyframe(.4, {
  hip: [-1, -9, 1],
  pel: [18, -1, -1],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 4]
})], [ballKey(0, "R", [-18.5, 53, 22], {
  n: [-.4, 1, -.2]
}), ballKey(.062, "R", [-5, 41.5, 23], {
  n: [-.75, .75, -.1]
}), ballKey(.1, "R", [-6, 35, 25], {
  n: [.45, .9, -.1]
}), ballArcKey(.118, [-11.5, 29, 25]), ballBounceKey(.155, -21.5, 21), ballKey(.225, "R", [-32.5, 34.5, 16], {
  n: [-.35, 1, -.2]
}), ballKey(.31, "R", [-27, 47, 13], {
  n: [-.55, .85, 0]
}), ballKey(.4, "R", [-24, 43, 14], {
  n: [-.35, 1, -.2]
}), ballKey(.5, "R", [-21, 36, 16])], {
  face: "focus",
  steps: [createScriptedStep("L", 0, .085, 19, 9, 16, 3), createScriptedStep("R", .12, .26, -20, 14, -14, 5), createScriptedStep("L", .27, .4, 8, 6, 4, 5)],
  suits: (first, second) => dribbleHelper1(first, 1.1, 1, .3) * (1 - .4 * dribbleHelper2(second))
});
const dribbleHelper28 = value => finishesHelper160("inout:skip", value, [keyframe(0, {
  hip: [1, -10, 0],
  pel: [14, 4, 4],
  sp: [10, 8, 5],
  hd: [-3, 8, 0],
  L: [36, 52, -10, 56],
  lc: [3, 0]
}), keyframe(.075, {
  hip: [6, -1, 1],
  pel: [6, 12, 10],
  L: [24, 88, 6, 34],
  lf: [8, -22],
  lc: [13, 0],
  rc: [6, 0]
}, "out"), keyframe(.09, {
  sp: [3, 16, 9],
  hd: [-7, 16, 0]
}, "out"), keyframe(.119, {
  R: [11, 26, 12, 42]
}), keyframe(.17, {
  hip: [1, -22, 1],
  pel: [22, 0, 0],
  L: [40, 66, -10, 44],
  lf: [16, -14],
  lc: [-3, 4],
  rc: [-3, 4]
}, "hit"), keyframe(.185, {
  sp: [18, -2, 0],
  hd: [-15, 0, 0]
}, "hit"), keyframe(.225, {
  R: [-25, 71, -4, 81]
}), keyframe(.27, {
  hip: [-7, -13, 3],
  pel: [16, -12, -18],
  L: [56, 34, -30, 62],
  lc: [2, 6]
}, "out"), keyframe(.29, {
  sp: [11, -12, -12],
  hd: [-3, -8, 0]
}, "out"), keyframe(.4, {
  hip: [-1, -8, 1],
  pel: [17, -2, -1],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 2]
})], [ballKey(0, "R", [-20, 55, 24], {
  n: [-.4, 1, -.2]
}), ballKey(.062, "R", [-4.5, 58, 29.5], {
  n: [-.75, .75, -.1]
}), ballKey(.101, "R", [-9, 51, 33], {
  n: [.45, .9, -.1]
}), ballArcKey(.119, [-17.5, 40.5, 30.5]), ballBounceKey(.155, -20.5, 27), ballKey(.225, "R", [-31.5, 30.5, 17.5], {
  n: [-.35, 1, -.2]
}), ballKey(.32, "R", [-26, 46.5, 14], {
  n: [-.5, .9, 0]
}), ballKey(.4, "R", [-24.5, 43, 15], {
  n: [-.35, 1, -.2]
}), ballKey(.5, "R", [-21, 36, 16])], {
  onTheRun: .6,
  beats: [.17],
  face: "focus",
  steps: [createScriptedStep("L", 0, .165, 17, 9, 16, 13, 56), createScriptedStep("R", .015, .17, -16, 6, -16, 13, 56), createScriptedStep("R", .19, .32, -20, 15, -10, 5), createScriptedStep("L", .31, .43, 9, 6, 4, 4)],
  suits: (first, second) => dribbleHelper5(second, "skip") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, .9, 1.4, .6) * (.3 + .9 * second.style.bounce) * (1 - first.tired * .8)
});
const dribbleHelper29 = value => finishesHelper160("inout:pinch", value, [keyframe(0, {
  hip: [0, -19, 1],
  pel: [16, -4, 0],
  sp: [12, -10, -2],
  hd: [-10, 2, 0],
  L: [52, 24, -36, 72],
  R: [44, 24, 0, 22],
  lc: [2, 8]
}), keyframe(.07, {
  hip: [2.5, -24, 2],
  pel: [15, 6, 6]
}, "hit"), keyframe(.085, {
  sp: [13, 26, 11],
  hd: [-11, -2, 0],
  L: [44, 30, -30, 74],
  lc: [-4, 2],
  rc: [0, 13]
}, "hit"), keyframe(.119, {
  R: [5, 26, 21, 33]
}), keyframe(.19, {
  hip: [-3.5, -23, 2],
  pel: [15, -8, -7]
}, "hit"), keyframe(.205, {
  sp: [13, -26, -10],
  hd: [-11, 4, 0],
  L: [66, 14, -46, 72],
  lc: [8, 13],
  rc: [0, -4],
  R: [20, 23, 12, 67]
}, "hit"), keyframe(.3, {
  hip: [-3, -16, 3],
  pel: [16, -6, -5],
  L: [58, 24, -38, 78]
}), keyframe(.32, {
  sp: [12, -10, -5],
  hd: [-7, 0, 0]
}), keyframe(.4, {
  hip: [0, -12, 1],
  pel: [18, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 4],
  rc: [0, 0]
})], [ballKey(0, "R", [-18.5, 44.5, 25], {
  n: [-.4, 1, -.2]
}), ballKey(.06, "R", [-10.5, 33, 30.5], {
  n: [-.75, .75, -.1]
}), ballKey(.1, "R", [-9.5, 25.5, 31], {
  n: [.45, .9, -.1]
}), ballArcKey(.119, [-12.5, 20.5, 29.5]), ballBounceKey(.155, -19.5, 24), ballKey(.215, "R", [-28, 23.5, 18], {
  n: [-.35, 1, -.2]
}), ballKey(.32, "R", [-24.5, 37.5, 16], {
  n: [-.45, .95, 0]
}), ballKey(.4, "R", [-21.5, 39, 13.5], {
  n: [-.35, 1, -.2]
}), ballKey(.5, "R", [-21, 30, 17])], {
  face: "grit",
  steps: [createScriptedStep("L", 0, .08, 18, 11, 20, 3), createScriptedStep("R", .09, .2, -19, 10, -22, 3), createScriptedStep("L", .26, .38, 9, 7, 4, 4)],
  suits: (first, second) => dribbleHelper5(second, "pinch") * (.3 + .8 * dribbleHelper3(second)) * dribbleHelper1(first, 1.1, .8, .3) * (.4 + 1.3 * first.oppNear) * dribbleHelper8(first, "cross", 1.6, 1)
});
const dribbleHelper30 = value => finishesHelper160("inout:stride", value, [keyframe(0, {
  hip: [1, -8, 0],
  pel: [19, 2, 4],
  sp: [13, 4, 4],
  hd: [-2, 8, 3],
  L: [18, 44, -6, 60]
}), keyframe(.085, {
  hip: [5, -11, 1],
  pel: [22, 10, 12],
  sp: [16, 16, 11],
  hd: [-4, 14, 8],
  L: [-16, 46, 0, 60],
  lc: [2, -6],
  rc: [0, 10]
}, "out"), keyframe(.119, {
  R: [32, 32, 0, 83]
}), keyframe(.21, {
  hip: [-5, -9, 2],
  pel: [22, -10, -13],
  sp: [15, -16, -11],
  hd: [-4, -10, -8],
  L: [52, 30, -20, 60],
  lc: [3, 10],
  rc: [0, -4]
}, "out"), keyframe(.23, {
  R: [52, -4, -3, 85]
}), keyframe(.31, {
  hip: [-4, -7, 1],
  pel: [20, -6, -8],
  sp: [13, -8, -6],
  hd: [-2, -4, -4],
  L: [30, 32, -14, 72]
}), keyframe(.4, {
  hip: [-.5, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [14, 30, -10, 70],
  lc: [0, 0],
  rc: [0, 0]
})], [ballKey(0, "R", [-18, 43, 31], {
  n: [-.4, .95, -.3]
}), ballKey(.062, "R", [-2, 40, 40], {
  n: [-.8, .6, -.3]
}), ballKey(.102, "R", [-5, 33, 42], {
  n: [.45, .85, -.35]
}), ballArcKey(.119, [-10, 27, 42]), ballBounceKey(.155, -20, 42), ballKey(.23, "R", [-25, 40, 36], {
  n: [-.3, .95, .2]
}), ballKey(.315, "R", [-25, 50, 29], {
  n: [-.5, .9, .1]
}), ballKey(.4, "R", [-21, 44, 26], {
  n: [-.3, 1, -.3]
}), ballKey(.5, "R", [-19, 37, 29])], {
  onTheRun: .9,
  face: "focus",
  suits: (first, second) => dribbleHelper1(first, 0, .8, 2.8) * (1 - .5 * dribbleHelper2(second))
});
const dribbleResult6 = finishesHelper160("stepback", 1, [keyframe(0, {
  hip: [1, -12, 5],
  pel: [24, -14, 3],
  sp: [16, -12, 2],
  hd: [-3, 8, 0],
  L: [64, 26, -40, 74],
  lf: [44, 6],
  lc: [3, 10]
}), keyframe(.07, {
  hip: [1, -16, 8],
  pel: [29, -20, 5],
  L: [66, 28, -42, 68],
  lc: [5, 14]
}, "hit"), keyframe(.085, {
  sp: [21, -18, 4],
  hd: [-10, 12, 0]
}, "hit"), keyframe(.122, {
  R: [-16, 29, 9, 84]
}), keyframe(.23, {
  hip: [0, -3, -6],
  pel: [-3, 2, -3],
  L: [76, 28, -14, 18],
  lw: [-40, -36, 0],
  lf: [6, -26],
  lc: [9, 9],
  R: [-4, 26, 24, 44]
}, "out"), keyframe(.25, {
  sp: [-6, 8, 0],
  hd: [-2, 0, 0]
}, "out"), keyframe(.33, {
  hip: [0, -17, -6],
  pel: [17, -4, 0],
  L: [46, 48, -8, 34],
  lw: [0, -20, 0],
  lc: [0, 2]
}, "hit"), keyframe(.35, {
  sp: [10, 0, 0],
  hd: [-7, 2, 0]
}, "hit"), keyframe(.43, {
  hip: [0, -9, -3],
  pel: [12, -5, 0],
  L: [34, 36, -10, 54],
  lw: [16, -12, 0]
}), keyframe(.45, {
  sp: [6, -2, 0]
}), keyframe(.5, {
  hip: [0, -7, -1],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-21.5, 41.5, 15], {
  n: [-.4, 1, -.1]
}), ballKey(.095, "R", [-27, 41, 11], {
  n: [-.4, 1, -.2]
}), ballArcKey(.122, [-25.5, 35, 10.5]), ballBounceKey(.17, -24, 12), ballKey(.24, "R", [-25, 38.5, 9], {
  n: [-.3, .95, .2]
}), ballKey(.37, "R", [-20, 46, 11], {
  n: [-.45, .9, 0]
}), ...finishesHelper159("R", .37, [21, 47, 12], [22, 41, 14], [20.5, 16])], {
  planted: true,
  face: [[0, "grit"], [.24, "smug"]],
  suits: value => .8 + .8 * value.oppNear,
  steps: [createScriptedStep("L", 0, .065, 8, 18, 4, 3), createScriptedStep("R", 0, .06, -10, -8, -14, 2), createScriptedStep("R", .1, .28, -13, -8, -10, 8, 20), createScriptedStep("L", .115, .31, 11, 3, 6, 9, 20)]
});
const dribbleResult7 = finishesHelper160("stepback:spring", 1, [keyframe(0, {
  hip: [0, -15, 3],
  pel: [28, -8, 0],
  sp: [20, -8, 0],
  hd: [-8, 4, 0],
  L: [40, 40, -16, 62],
  lc: [0, 6]
}), keyframe(.07, {
  hip: [0, -19, 3],
  pel: [32, -6, 0],
  sp: [22, -5, 0],
  hd: [-11, 2, 0]
}, "hit"), keyframe(.118, {
  R: [-6, 27, 17, 60]
}), keyframe(.2, {
  hip: [0, 1, -5],
  pel: [-6, -14, 0],
  sp: [-9, -12, 0],
  hd: [2, 14, 0],
  L: [44, 78, 10, 24],
  lw: [30, -20, 0],
  lf: [4, -28],
  lc: [12, 0],
  rc: [8, -6]
}, "out"), keyframe(.24, {
  R: [8, 26, 5, 35]
}), keyframe(.315, {
  hip: [0, -20, -4],
  pel: [24, -10, 0],
  sp: [15, -8, 0],
  hd: [-12, 8, 0],
  L: [52, 58, -4, 38],
  lc: [-2, 4],
  rc: [-2, 0]
}, "hit"), keyframe(.42, {
  hip: [0, -11, -2],
  pel: [16, -8, 0],
  sp: [9, -6, 0],
  hd: [-4, 4, 0],
  L: [44, 38, -14, 58],
  lc: [0, 2]
}, "out"), keyframe(.5, {
  hip: [0, -9, -1],
  pel: [15, -6, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-20, 34, 14], {
  n: [-.4, 1, -.1]
}), ballKey(.09, "R", [-23, 38, 8], {
  n: [-.45, .95, 0]
}), ballArcKey(.118, [-25.5, 32, 6]), ballBounceKey(.17, -26, 2), ballKey(.24, "R", [-27, 39, 0], {
  n: [-.35, .95, .2]
}), ballKey(.345, "R", [-27, 40, 0], {
  n: [-.55, .85, .1]
}), ballKey(.37, "R", [-26.5, 42, 2], {
  n: [-.5, .9, 0]
}), ...finishesHelper159("R", .37, [25, 44, 6], [23.5, 38, 11], [21, 15])], {
  planted: true,
  beats: [.315],
  face: [[0, "focus"], [.3, "smug"]],
  steps: [createScriptedStep("L", .075, .31, 14, 4, 6, 13, 24), createScriptedStep("R", .085, .315, -15, -5, -16, 13, 24)],
  suits: (first, second) => dribbleHelper5(second, "spring") * (1.1 - dribbleHelper2(second) * .6) * (.5 + .6 * second.style.bounce) * (1 - second.style.heavy * .5)
});
const dribbleResult8 = finishesHelper160("stepback:drag", 1, [keyframe(0, {
  hip: [2, -10, 4],
  pel: [18, -16, 4],
  sp: [12, -14, 4],
  hd: [-2, 10, 0],
  L: [50, 32, -30, 62],
  lc: [2, 8]
}), keyframe(.08, {
  hip: [1, -12, 2],
  pel: [12, -20, 1],
  R: [15, 16, 24, 77]
}), keyframe(.1, {
  sp: [5, -12, 2]
}), keyframe(.22, {
  hip: [-5, -14, -12],
  pel: [-13, -32, -10],
  L: [40, 62, 6, 12],
  lw: [34, -18, 0],
  lf: [6, -26],
  lc: [6, 2],
  rc: [6, -10]
}, "out"), keyframe(.245, {
  sp: [-16, -14, -9],
  hd: [10, 30, 2],
  R: [44, 10, -4, 51]
}, "out"), keyframe(.34, {
  hip: [-5, -15, -9],
  pel: [-5, -32, -10],
  L: [44, 54, 2, 18]
}), keyframe(.36, {
  sp: [-11, -14, -7],
  hd: [4, 28, 2]
}), keyframe(.43, {
  hip: [-1, -9, -3],
  pel: [6, -16, -3],
  L: [36, 34, -10, 48]
}), keyframe(.45, {
  sp: [0, -6, -2],
  hd: [0, 14, 0]
}), keyframe(.5, {
  hip: [0, -7, -1],
  pel: [10, -10, 0],
  hd: [0, 6, 0]
})], [ballKey(0, "R", [-21, 41, 14], {
  n: [-.4, 1, -.1]
}), ballKey(.09, "R", [-25, 42, 11], {
  n: [-.45, .95, 0]
}), ballArcKey(.118, [-26.5, 37.5, 10]), ballBounceKey(.17, -30, 8), ballKey(.245, "R", [-32, 43, 5], {
  n: [-.35, .95, .1]
}), ballKey(.34, "R", [-31, 55, 1], {
  n: [-.65, .8, .15]
}), ballKey(.39, "R", [-29, 54, 4], {
  n: [-.6, .85, .1]
}), ...finishesHelper159("R", .37, [26, 49, 8], [24, 42, 12], [21, 15]).slice(1)], {
  planted: true,
  face: "smug",
  steps: [createScriptedStep("R", .02, .2, -13, -20, -36, 7, 20), createScriptedStep("L", .1, .37, 6, 17, -6, 1.5, 40)],
  suits: (first, second) => dribbleHelper5(second, "drag") * (1 - dribbleHelper2(second)) * (.3 + .9 * dribbleHelper4(second) + .7 * dribbleHelper6(first)) * (first.oppNear > .5 ? .8 : 1.1)
});
const dribbleResult9 = finishesHelper160("stepback:wave", 1, [keyframe(0, {
  hip: [0, -8, 3],
  pel: [14, -10, 2],
  sp: [8, -10, 2],
  hd: [-4, 6, 2],
  L: [54, 26, -26, 64],
  lc: [2, 6]
}), keyframe(.12, {
  hip: [-2, -7, -1],
  pel: [4, -14, -4],
  sp: [0, -10, 0],
  hd: [-8, 12, 5],
  L: [78, 20, -20, 60],
  lw: [-20, -30, 0],
  lf: [8, -20],
  lc: [8, 6],
  R: [6, 14, 11, 56]
}), keyframe(.22, {
  hip: [2, -6, -3],
  pel: [0, -10, 4],
  sp: [-4, -8, 3],
  hd: [-10, 10, 7],
  L: [84, 26, -10, 24],
  lw: [-30, 34, 0],
  lc: [8, 8]
}, "out"), keyframe(.24, {
  R: [6, 26, 2, 56]
}), keyframe(.31, {
  hip: [-2, -7, -3],
  pel: [1, -14, -4],
  sp: [-4, -10, 0],
  hd: [-10, 14, 8],
  L: [84, 20, -14, 44],
  lw: [-30, -34, 0]
}), keyframe(.4, {
  hip: [0, -6, -2],
  pel: [3, -10, 0],
  sp: [-1, -6, 0],
  hd: [-7, 10, 4],
  L: [76, 30, -10, 26],
  lw: [-24, 28, 0]
}), keyframe(.5, {
  hip: [0, -6, -1],
  pel: [8, -6, 0],
  sp: [4, -2, 0],
  hd: [-2, 4, 0],
  L: [48, 32, -14, 50],
  lw: [6, 0, 0],
  lc: [2, 2]
})], [ballKey(0, "R", [-22, 51.5, 14.5], {
  n: [-.4, 1, -.1]
}), ballKey(.09, "R", [-21.5, 43, 13.5], {
  n: [-.35, 1, -.2]
}), ballArcKey(.118, [-21.5, 36.5, 13.5]), ballBounceKey(.17, -22.5, 14), ballKey(.24, "R", [-21.5, 41, 12], {
  n: [-.3, 1, 0]
}), ballKey(.35, "R", [-22, 54, 10], {
  n: [-.45, .95, 0]
}), ballKey(.4, "R", [-22, 53, 11], {
  n: [-.4, 1, 0]
}), ...finishesHelper159("R", .37, [22, 50, 12], [21.5, 43, 14], [20.5, 16]).slice(1)], {
  planted: true,
  face: [[0, "smug"], [.2, "grin"]],
  steps: [createScriptedStep("R", 0, .12, -11, -10, -16, 5, 26), createScriptedStep("L", .1, .23, 9, -6, 2, 5, 26), createScriptedStep("R", .21, .34, -11, -7, -14, 5, 26), createScriptedStep("L", .32, .45, 10, 4, 2, 5, 26)],
  suits: (first, second) => dribbleHelper5(second, "waveOff") * (.15 + .8 * dribbleHelper4(second) + 1.3 * dribbleHelper6(first) + .7 * dribbleHelper2(second)) * (1 - .6 * first.oppNear)
});
const dribbleTable4 = [dribbleResult1, dribbleResult2, dribbleResult3, dribbleResult4, dribbleResult5];
const dribbleTable5 = [dribbleHelper27, dribbleHelper28, dribbleHelper29, dribbleHelper30];
const dribbleTable6 = [dribbleResult6, dribbleResult7, dribbleResult8, dribbleResult9];
const dribbleHelper31 = value => finishesHelper160("leash", value, [keyframe(0, {
  hip: [-5, -12, 0],
  pel: [18, -12, -11],
  sp: [12, -20, -9],
  hd: [-2, -10, -4],
  R: [44, 50, 0, 32],
  L: [30, 50, -6, 48]
}), keyframe(.15, {
  hip: [-11, -17, 2],
  pel: [20, -20, -20],
  sp: [12, -24, -15],
  hd: [-2, -20, -8],
  R: [60, 62, 0, 8],
  L: [4, 74, 22, 38],
  rw: [40, 10, 0],
  rf: [4, -28],
  rc: [4, 14],
  lc: [6, 0]
}, "out"), keyframe(.165, {
  R: [54, 21, -31, 73]
}), keyframe(.27, {
  hip: [-11.5, -17.5, 2],
  pel: [20, -21, -21],
  sp: [12, -25, -16],
  R: [62, 58, 0, 12],
  rw: [40, -30, 0],
  rf: [24, -12]
}, "hold"), keyframe(.4, {
  hip: [3 * value, -15, 0],
  pel: [24, 10, 9 * value],
  sp: [15, 14, 7],
  hd: [-3, 8, 3],
  R: [30, 34, -14, 82],
  L: [28, 34, 0, 40],
  rw: [30, 20, 0],
  rf: [60, 14],
  rc: [0, 0],
  lc: [0, 2]
}), keyframe(.44, {
  L: [26, 16, 0, 103]
}), keyframe(.54, {
  hip: [2 * value, -11, 1],
  pel: [21, 6, 5 * value],
  sp: [13, 6, 4],
  hd: [0, 0, 0],
  R: [42, 30, -22, 72],
  rf: [26, -4]
}), keyframe(.562, {
  L: [10, 37, -4, 57]
}), keyframe(.72, {
  hip: [0, -9, -1],
  pel: [18, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-24.5, 48, 18.5], {
  n: [-.1, 1, -.4]
}), ballKey(.12, "R", [-40.5, 38.5, 25.5], {
  n: [.55, .55, -.6]
}), ballArcKey(.165, [-46, 34.5, 30]), ballBounceKey(.264, -59.5, 38), ballKey(.44, "L", [15.5, 43.5, 24.5], {
  m: [.85, .55, -.1]
}), ...finishesHelper159("L", .44, [22.5, 42, 13.5], [26, 42.5, 17], [23.5, 17])], {
  face: [[0, "smug"], [.4, "grin"]],
  steps: [createScriptedStep("R", .01, .14, -25, 9, -26, 4), createScriptedStep("L", .27, .42, 16, 4, 10, 4), createScriptedStep("R", .4, .56, -11, -3, -8, 5)]
});
const dribbleHelper32 = value => finishesHelper160("leash:tug", value, [keyframe(0, {
  hip: [-2, -12, -2],
  pel: [16, 12, -4],
  sp: [11, 16, -4],
  hd: [-4, -4, 0],
  R: [14, 34, 0, 40],
  L: [40, 44, -12, 52],
  rc: [0, -6]
}), keyframe(.15, {
  hip: [-3, -22, 10],
  pel: [32, 16, -4],
  sp: [24, 22, -4],
  hd: [-19, -8, 0],
  R: [84, 12, 0, 6],
  L: [-24, 62, 12, 36],
  rw: [50, 6, 0],
  rf: [4, -28],
  lf: [8, -22],
  rc: [4, 18],
  lc: [2, -6]
}, "out"), keyframe(.165, {
  R: [19, 38, 68, 113]
}), keyframe(.27, {
  hip: [-3, -22.5, 10],
  R: [82, 14, 0, 12],
  rw: [44, -24, 0],
  rf: [26, -10]
}, "hold"), keyframe(.42, {
  hip: [1, -12, -5],
  pel: [12, -16, 3 * value],
  sp: [4, -22, 3 * value],
  hd: [-4, 10, 4],
  R: [-14, 34, -10, 100],
  L: [34, 36, -4, 40],
  rw: [20, 20, 0],
  rf: [66, 18],
  rc: [4, -10],
  lc: [2, 6]
}, "out"), keyframe(.44, {
  L: [1, 48, -11, 25]
}), keyframe(.56, {
  hip: [1 * value, -10, -2],
  pel: [16, -4, 3 * value],
  sp: [10, -4, 2 * value],
  hd: [-2, 2, 0],
  R: [30, 30, -18, 74],
  rf: [28, -2],
  rc: [0, 0],
  lc: [0, 2],
  L: [6, 36, -22, 48]
}), keyframe(.72, {
  hip: [0, -9, -1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-24, 42, 8], {
  n: [-.2, .9, -.5]
}), ballKey(.12, "R", [-15.5, 41, 47], {
  n: [.05, .6, -.8]
}), ballArcKey(.165, [-13, 36, 56]), ballBounceKey(.264, -8, 74), ballKey(.44, "L", [19.5, 35, 20], {
  m: [.7, .4, .55]
}), ...finishesHelper159("L", .44, [22.5, 43, 12], [22.5, 36, 15], [21, 16])], {
  face: [[0, "focus"], [.4, "grin"]],
  suits: (first, second) => dribbleHelper5(second, "tug") * (.7 + .5 * first.oppNear),
  steps: [createScriptedStep("R", .01, .15, -11, 34, -6, 5), createScriptedStep("R", .29, .44, -13, -4, -14, 6, 24), createScriptedStep("L", .42, .57, 10, 3, 6, 4)]
});
const dribbleSettings1 = {
  L: [-30, 60, 0, 24],
  R: [-34, 58, 0, 26],
  lw: [30, 0, 0],
  rw: [30, 0, 0],
  lc: [6, -10],
  rc: [6, -10]
};
const dribbleResult10 = finishesHelper160("rainbow", 1, [keyframe(0, {
  hip: [0, -12, 1],
  pel: [28, 0, 0],
  sp: [24, 0, 0],
  hd: [12, 0, 0],
  R: [40, 8, -10, 16],
  L: [26, 36, 0, 40],
  look: .2
}), keyframe(.08, {
  R: [48, 28, -42, 37]
}), keyframe(.15, {
  hip: [0, -11, 5],
  pel: [27, 0, 0],
  sp: [20, 0, 0],
  hd: [8, 0, 0],
  L: [-8, 50, 0, 34],
  R: [-4, 48, 0, 36],
  rf: [10, -20],
  lf: [10, -20]
}), keyframe(.32, {
  hip: [0, -4, 9],
  pel: [22, 4, 0],
  sp: [12, -6, 0],
  hd: [-20, 0, 0],
  ...dribbleSettings1
}, "out"), keyframe(.48, {
  hip: [0, -8, 7],
  pel: [25, 0, 0],
  sp: [14, 0, 0],
  hd: [-36, -4, 0],
  L: [10, 46, 0, 48],
  R: [30, 34, 0, 56],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(.6, {
  hip: [0, -5, 3],
  pel: [8, 4, 0],
  sp: [0, 8, 3],
  hd: [-28, -6, 0],
  R: [112, 26, -6, 48],
  L: [34, 48, -12, 50],
  rw: [50, -30, 0],
  rc: [6, 4]
}), keyframe(.69, {
  R: [111, 47, 54, 35],
  rc: [12, 4]
}, "out"), keyframe(.8, {
  hip: [0, -9, 1],
  pel: [15, 0, 0],
  sp: [9, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  R: [84, 30, 0, 44]
}), keyframe(.87, {
  R: [38, 30, 0, 48],
  rc: [0, 0]
}), keyframe(.96, {
  hip: [0, -8, 1]
})], [ballKey(0, "R", [-16, 38, 21], {
  n: [-.1, 1, -.2]
}), ballKey(.055, "R", [-13, 27, 24], {
  n: [-.1, 1, .2]
}), ballArcKey(.08, [-7, 10, 24], .2), ballBounceKey(.14, -4.5, -4, .1), ballArcKey(.24, [-6, 8, -13.5], .1), ballArcKey(.32, [3, 24, -18.5], 66), ballKey(.69, "R", [-9, 84.5, 35], {
  n: [-.35, .45, .8]
}), ballKey(.78, "R", [-18, 67, 34.5], {
  n: [-.4, .8, .4]
}), ballKey(.87, "R", [-21, 49, 25], {
  n: [-.3, 1, -.2]
}), ballKey(.96, "R", [-21, 42, 17]), ballKey(1.1, "R", [-21, 40, 16])], {
  planted: true,
  onTheRun: 0,
  face: [[0, "focus"], [.34, "grin"]],
  steps: [createScriptedStep("L", 0, .1, 6, 10, 6, 3), createScriptedStep("R", .01, .12, -4, -19, -4, 3, 60), createScriptedStep("R", .17, .43, -8, 26, -4, 20, 100, -22), createScriptedStep("L", .2, .33, 7, 24, 4, 7), createScriptedStep("L", .43, .58, 8, 26, 4, 7), createScriptedStep("R", .58, .74, -8, 22, -4, 7), createScriptedStep("L", .75, .91, 8, 14, 4, 6)]
});
const dribbleResult11 = finishesHelper160("rainbow:donkey", 1, [keyframe(0, {
  hip: [0, -14, 2],
  pel: [30, -4, 0],
  sp: [26, -4, 0],
  hd: [10, 0, 0],
  R: [40, 8, -10, 18],
  L: [34, 44, 0, 40],
  look: .2
}), keyframe(.08, {
  R: [21, 27, -25, 55]
}), keyframe(.15, {
  hip: [0, -17, 4],
  pel: [34, 0, 0],
  sp: [26, 0, 0],
  hd: [2, 0, 0],
  L: [20, 56, 0, 44],
  R: [16, 54, 0, 44],
  rf: [10, -20],
  lf: [10, -20],
  lc: [-2, 6],
  rc: [-2, 6]
}), keyframe(.3, {
  hip: [0, 6, 6],
  pel: [20, 0, 0],
  sp: [4, 0, 0],
  hd: [-16, 0, 0],
  L: [-10, 92, 10, 20],
  R: [-10, 90, 10, 20],
  lc: [10, -8],
  rc: [10, -8],
  lw: [30, -12, 0],
  rw: [30, -12, 0]
}, "out"), keyframe(.45, {
  hip: [0, -13, 6],
  pel: [27, 0, 0],
  sp: [16, 0, 0],
  hd: [-36, 0, 0],
  L: [26, 60, 0, 48],
  R: [34, 50, 0, 52],
  lc: [0, 0],
  rc: [0, 0]
}, "hit"), keyframe(.6, {
  hip: [0, -6, 4],
  pel: [10, 4, 0],
  sp: [2, 8, 3],
  hd: [-28, -6, 0],
  R: [110, 28, -6, 50],
  L: [36, 54, -8, 46],
  rw: [50, -30, 0],
  rc: [6, 4]
}), keyframe(.69, {
  R: [110, 27, 34, 70],
  rc: [12, 4]
}, "out"), keyframe(.8, {
  hip: [0, -9, 2],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  R: [84, 30, 0, 44]
}), keyframe(.87, {
  R: [38, 30, 0, 48],
  rc: [0, 0]
}), keyframe(.96, {
  hip: [0, -8, 1]
})], [ballKey(0, "R", [-13, 37, 23], {
  n: [-.1, 1, -.2]
}), ballKey(.055, "R", [-14, 24, 23], {
  n: [-.1, 1, .2]
}), ballArcKey(.08, [-8, 9, 15], .2), ballBounceKey(.14, -1.5, -15, .1), ballArcKey(.215, [1, 8, -12], .1), ballArcKey(.3, [1.5, 31, -24], 66), ballKey(.69, "R", [-6.5, 87.5, 29.5], {
  n: [-.35, .45, .8]
}), ballKey(.78, "R", [-15.5, 69, 36], {
  n: [-.4, .8, .4]
}), ballKey(.87, "R", [-21, 49, 25], {
  n: [-.3, 1, -.2]
}), ballKey(.96, "R", [-21, 43, 17]), ballKey(1.1, "R", [-21, 40, 16])], {
  planted: true,
  onTheRun: 0,
  beats: [.45],
  face: [[0, "focus"], [.3, "shout"]],
  suits: (first, second) => dribbleHelper5(second, "donkey") * (.4 + .7 * second.style.bounce),
  steps: [createScriptedStep("L", 0, .1, 9, -4, 6, 4), createScriptedStep("R", .01, .12, -9, -5, -6, 4), createScriptedStep("L", .165, .44, 9, 16, 4, 26, 90), createScriptedStep("R", .17, .45, -9, 12, -4, 26, 90), createScriptedStep("L", .5, .65, 8, 26, 4, 7), createScriptedStep("R", .64, .8, -8, 20, -4, 7), createScriptedStep("L", .8, .95, 8, 8, 4, 5)]
});
const dribbleHelper33 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("halo", value, [keyframe(0, {
    hip: [-2 * value, -11, 0],
    pel: [16, apply(-6), -4 * value],
    sp: [8, 6 * value, 0],
    hd: [-3, 0, 0],
    L: [46, 42, -16, 56],
    R: [30, 34, 0, 56]
  }), keyframe(.1, {
    hip: [-1 * value, -7, 1],
    pel: [8, apply(26), -3 * value],
    sp: [0, 8 * value, 2],
    hd: [-8, 0, 0],
    L: [40, 66, 0, 46],
    R: [60, 48, 16, 74]
  }), keyframe(.24, {
    hip: [0, -3, 1],
    pel: [2, apply(132), 2],
    sp: [-6, -8 * value, 5],
    hd: [-12, 0, 0],
    L: [76, 82, 24, 70],
    R: [126, 66, 20, 76],
    lf: [12, -20],
    rc: [12, 0]
  }), keyframe(.305, {
    R: [141, 45, 44, 102]
  }), keyframe(.34, {
    hip: [0, -2.5, 1],
    pel: [2, apply(206), -1],
    sp: [-7, 0, 0],
    hd: [-6, 0, 0],
    lc: [12, 0]
  }), keyframe(.305, {
    R: [136, 66, 20, 84]
  }), keyframe(.38, {
    L: [132, 41, 43, 100]
  }), keyframe(.45, {
    hip: [1 * value, -4, 1],
    pel: [5, apply(288), -3],
    sp: [-4, 0, -5],
    hd: [-8, 0, 0],
    L: [112, 62, 18, 70],
    R: [128, 98, 4, 50],
    rw: [30, -16, 0],
    rf: [8, -24]
  }), keyframe(.52, {
    R: [78, 96, 6, 26],
    rc: [8, 0]
  }), keyframe(.57, {
    hip: [2 * value, -10, 1],
    pel: [16, apply(354), 6 * value],
    sp: [9, 0, 4 * value],
    hd: [0, 0, 0],
    L: [40, 34, 0, 48],
    lc: [0, 0]
  }, "out"), keyframe(.62, {
    R: [48, 52, -12, 56],
    rf: [16, -14],
    rc: [0, 0]
  }), keyframe(.66, {
    hip: [1 * value, -10, 1],
    pel: [19, apply(360), 3 * value]
  }), keyframe(.68, {
    L: [6, 34, -18, 53]
  }), keyframe(.84, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    R: [44, 32, -22, 70]
  })], [ballKey(0, "R", [-23, 65.5, 14], {
    n: [-.7, .7, 0]
  }), finishesHelper158(apply(26), ballKey(.1, "R", [-24.5, 62, 15.5], {
    n: [-.9, .1, .35]
  })), finishesHelper158(apply(96), ballKey(.19, "R", [-23, 84, 11], {
    n: [-.85, 0, .45]
  })), finishesHelper158(apply(150), ballKey(.265, "R", [-13.5, 100.5, 0], {
    n: [-.7, 0, -.65]
  })), finishesHelper158(apply(180), ballArcKey(.305, [-7, 105.5, -5.5], 1.2)), finishesHelper158(apply(240), ballKey(.38, "L", [9.5, 103.5, -3.5], {
    m: [.72, 0, -.65]
  })), finishesHelper158(apply(314), ballKey(.48, "L", [23.5, 83.5, 11], {
    m: [.85, 0, .45]
  })), finishesHelper158(apply(346), ballKey(.54, "L", [27, 59.5, 15], {
    m: [.8, .5, .2]
  })), ballKey(.6, "L", [23, 45, 15], {
    m: [.4, 1, -.1]
  }), ballKey(.665, "L", [21.5, 37.5, 16], {
    m: [.25, 1, -.2]
  }), ballArcKey(.68, [24.5, 32.5, 19]), ballBounceKey(.777, 21, 17), ballKey(.9, "L", [21, 40, 14], {
    m: [.3, 1, -.1]
  })], {
    planted: true,
    onTheRun: 0,
    face: "grin",
    steps: value > 0 ? [createScriptedStep("L", 0, .1, 7, 9, -60, 4), createScriptedStep("R", .1, .27, 12, 3, -160, 6, 40, 0, -1), createScriptedStep("L", .27, .43, 5, -10, -280, 6, 40, 0, -1), createScriptedStep("R", .43, .58, -8, 6, -356, 5, 34, 0, -1), createScriptedStep("L", .58, .72, 11, 5, -354, 4)] : [createScriptedStep("R", 0, .1, -7, 9, 60, 4), createScriptedStep("L", .1, .27, -12, 3, 160, 6, 40, 0, 1), createScriptedStep("R", .27, .43, -5, -10, 280, 6, 40, 0, 1), createScriptedStep("L", .43, .58, 8, 6, 356, 5, 34, 0, 1), createScriptedStep("R", .58, .72, -11, 5, 354, 4)]
  });
};
const dribbleHelper34 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("halo:tray", value, [keyframe(0, {
    hip: [-3 * value, -13, 0],
    pel: [20, apply(-10), -7 * value],
    sp: [12, -8 * value, -4 * value],
    hd: [-3, 0, 0],
    L: [40, 48, -12, 50],
    R: [30, 36, 0, 60],
    rw: [-40, -30, 0]
  }), keyframe(.11, {
    hip: [-2 * value, -10, 1],
    pel: [11, apply(20), -5 * value],
    sp: [4, 12 * value, 3],
    hd: [-10, 0, 0],
    R: [66, 40, 10, 66],
    rw: [-60, -50, 0],
    L: [34, 70, 4, 34],
    rc: [6, 4]
  }), keyframe(.25, {
    hip: [0, -.5, 0],
    pel: [-2, apply(124), 4],
    sp: [-7, -6 * value, 9],
    hd: [-17, 0, -6],
    R: [158, 22, 0, 18],
    L: [6, 84, 16, 16],
    lf: [6, -26],
    rc: [18, 0],
    lc: [4, 0]
  }, "out"), keyframe(.36, {
    hip: [0, 0, 0],
    pel: [-2, apply(216), 4],
    sp: [-7, 0, 8],
    hd: [-18, 0, -4],
    R: [160, 20, 0, 16],
    L: [50, 80, 10, 40]
  }), keyframe(.385, {
    R: [94, 47, 15, 92]
  }), keyframe(.4, {
    L: [92, 62, -14, 66]
  }), keyframe(.45, {
    L: [81, 54, 31, 74]
  }), keyframe(.47, {
    hip: [1 * value, -5, 1],
    pel: [6, apply(304), -2],
    sp: [-1, 4 * value, -4],
    hd: [-10, 0, 0],
    R: [114, 56, 0, 36],
    rc: [6, 4],
    lc: [6, 2]
  }), keyframe(.55, {
    R: [70, 72, -10, 44],
    rw: [0, -20, 0],
    rc: [6, 2]
  }), keyframe(.58, {
    hip: [3 * value, -12, 1],
    pel: [17, apply(355), 9 * value],
    sp: [10, 0, 6 * value],
    hd: [-3, 0, 1 * value],
    L: [40, 34, 0, 46],
    lc: [0, 0]
  }, "out"), keyframe(.64, {
    R: [48, 50, -12, 56],
    rw: [30, -10, 0],
    rc: [0, 0]
  }), keyframe(.68, {
    hip: [1 * value, -10, 1],
    pel: [19, apply(360), 3 * value],
    L: [4, 34, -18, 58]
  }), keyframe(.84, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    hd: [0, 0, 0],
    R: [44, 32, -22, 70]
  })], [ballKey(0, "R", [-22.5, 57, 16], {
    n: [-.7, .6, .1]
  }), finishesHelper158(apply(16), ballKey(.1, "R", [-21.5, 60.5, 17.5], {
    n: [-.6, -.7, -.1]
  })), finishesHelper158(apply(80), ballKey(.175, "R", [-18, 84.5, 16], {
    n: [-.25, -.95, -.2]
  })), finishesHelper158(apply(124), ballKey(.25, "R", [-13, 115, 6.5], {
    n: [0, -1, -.1]
  })), finishesHelper158(apply(200), ballKey(.34, "R", [-8, 118, 5], {
    n: [0, -1, -.1]
  })), finishesHelper158(apply(240), ballArcKey(.385, [-3, 112, 12], 1)), finishesHelper158(apply(290), ballKey(.45, "L", [13, 88, 19], {
    m: [.78, .5, .3]
  })), finishesHelper158(apply(346), ballKey(.54, "L", [23.5, 60, 18.5], {
    m: [.65, .8, .1]
  })), ballKey(.6, "L", [23, 45.5, 16], {
    m: [.4, 1, -.1]
  }), ballKey(.665, "L", [21, 36.5, 15.5], {
    m: [.25, 1, -.2]
  }), ballArcKey(.68, [24, 32, 17]), ballBounceKey(.777, 25, 18), ballKey(.9, "L", [21, 40, 14], {
    m: [.3, 1, -.1]
  })], {
    planted: true,
    onTheRun: 0,
    face: [[0, "smug"], [.35, "grin"]],
    suits: (first, second) => dribbleHelper5(second, "tray") * (.4 + .7 * dribbleHelper4(second) + .5 * dribbleHelper6(first)),
    steps: value > 0 ? [createScriptedStep("L", 0, .1, 6, 9, -50, 4), createScriptedStep("R", .1, .4, 9, 6, -230, 19, 40, 0, -1), createScriptedStep("L", .4, .55, 13, 1, -338, 6, 40, 0, -1), createScriptedStep("R", .54, .7, -10, 2, -360, 5)] : [createScriptedStep("R", 0, .1, -6, 9, 50, 4), createScriptedStep("L", .1, .4, -9, 6, 230, 19, 40, 0, 1), createScriptedStep("R", .4, .55, -13, 1, 338, 6, 40, 0, 1), createScriptedStep("L", .54, .7, 10, 2, 360, 5)]
  });
};
const dribbleHelper35 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("roulette", value, [keyframe(0, {
    hip: [-3 * value, -13, 1],
    pel: [22, apply(0), -8 * value],
    sp: [15, 6 * value, -6 * value],
    hd: [-6, 0, 0],
    L: [38, 52, -8, 46],
    R: [28, 50, 0, 22]
  }), keyframe(.12, {
    hip: [-1, -20, 0],
    pel: [25, apply(34), -10],
    sp: [17, 10 * value, -11],
    hd: [-8, 0, 0],
    L: [20, 80, 18, 32],
    R: [22, 64, 0, 8],
    rf: [12, -20],
    rc: [2, 6]
  }), keyframe(.27, {
    hip: [2, -23, -1],
    pel: [22, apply(136), -15],
    sp: [14, -6 * value, -15],
    hd: [-10, 0, 6],
    L: [28, 100, 28, 24],
    R: [8, 68, 0, 6],
    lf: [8, -26],
    lc: [8, 0]
  }), keyframe(.4, {
    hip: [1, -21, 0],
    pel: [21, apply(226), -7],
    sp: [14, -12 * value, -6],
    L: [30, 80, 10, 44],
    R: [0, 76, 8, 22]
  }), keyframe(.54, {
    hip: [2 * value, -16, 1],
    pel: [23, apply(320), 6 * value],
    sp: [15, -6 * value, 5 * value],
    hd: [-4, 0, 0],
    L: [26, 38, 0, 40],
    R: [30, 62, 0, 52],
    lc: [0, 0]
  }), keyframe(.59, {
    L: [-20, 63, 15, 84]
  }), keyframe(.64, {
    hip: [4 * value, -13, 2],
    pel: [22, apply(358), 8 * value],
    sp: [14, 0, 6 * value],
    R: [46, 34, -24, 70],
    rf: [22, -8],
    rc: [0, 2]
  }, "out"), keyframe(.722, {
    L: [2, 14, 15, 58]
  }), keyframe(.88, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    sp: [12, 0, 0],
    hd: [0, 0, 0]
  })], [ballKey(0, "R", [-29.5, 51.5, 8], {
    n: [-.4, .9, -.3]
  }), finishesHelper158(apply(34), ballKey(.11, "R", [-36.5, 30, 9.5], {
    n: [-.7, .65, .3]
  })), finishesHelper158(apply(90), ballKey(.2, "R", [-43.5, 25, 5.5], {
    n: [-.7, .65, .3]
  })), finishesHelper158(apply(148), ballKey(.29, "R", [-41.5, 23.5, 1.5], {
    n: [-.6, .8, .1]
  })), finishesHelper158(apply(166), ballArcKey(.31, [-41.5, 20, 1])), finishesHelper158(apply(200), ballBounceKey(.36, -42, 1.5)), finishesHelper158(apply(346), ballKey(.59, "L", [33.5, 39.5, 21], {
    m: [.5, .85, 0]
  })), ...finishesHelper159("L", .6, [23.5, 43, 15], [22, 38.5, 16.5], [21, 17])], {
    planted: true,
    onTheRun: 0,
    face: [[0, "grit"], [.5, "smug"]],
    steps: value > 0 ? [createScriptedStep("L", 0, .11, 8, 14, -58, 3), createScriptedStep("L", .15, .31, -8, -8, -190, 1.4, 26, 0, -1), createScriptedStep("R", .11, .35, 18, 0, -205, 5, 46, 0, -1), createScriptedStep("L", .34, .55, 16, 5, -326, 6, 40, 0, -1), createScriptedStep("R", .55, .73, -11, 2, -360, 5)] : [createScriptedStep("R", 0, .11, -8, 14, 58, 3), createScriptedStep("R", .15, .31, 8, -8, 190, 1.4, 26, 0, 1), createScriptedStep("L", .11, .35, -18, 0, 205, 5, 46, 0, 1), createScriptedStep("R", .34, .55, -16, 5, 326, 6, 40, 0, 1), createScriptedStep("L", .55, .73, 11, 2, 360, 5)]
  });
};
const dribbleHelper36 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("roulette:scale", value, [keyframe(0, {
    hip: [-3 * value, -11, 1],
    pel: [20, apply(-4), -7 * value],
    sp: [13, 4 * value, -5 * value],
    hd: [-5, 0, 0],
    L: [44, 50, -10, 46],
    R: [28, 46, 0, 24]
  }), keyframe(.12, {
    hip: [-1, -13, 1],
    pel: [30, apply(36), -9],
    sp: [17, 12 * value, -10],
    hd: [-12, 0, 0],
    L: [20, 84, 16, 24],
    R: [30, 56, 0, 8],
    rf: [10, -20],
    rc: [0, 8]
  }), keyframe(.27, {
    hip: [0, -8, 2],
    pel: [44, apply(140), -12],
    sp: [16, -4 * value, -13],
    hd: [-26, 0, 6],
    L: [16, 104, 20, 10],
    R: [44, 60, 0, 6],
    lf: [6, -28],
    lc: [8, -4]
  }, "out"), keyframe(.39, {
    hip: [0, -8, 2],
    pel: [40, apply(224), -7],
    sp: [15, -8 * value, -6],
    hd: [-22, 0, 3],
    L: [18, 96, 14, 18],
    R: [18, 72, 6, 18]
  }), keyframe(.53, {
    hip: [2 * value, -14, 2],
    pel: [26, apply(318), 5 * value],
    sp: [14, -6 * value, 5 * value],
    hd: [-7, 0, 0],
    L: [28, 42, 0, 40],
    R: [26, 64, 0, 44],
    lc: [0, 0]
  }), keyframe(.59, {
    L: [-31, 65, 21, 85]
  }), keyframe(.64, {
    hip: [5 * value, -13, 2],
    pel: [22, apply(358), 10 * value],
    sp: [14, 0, 7 * value],
    hd: [-3, 0, 4 * value],
    R: [40, 40, -18, 62],
    rf: [18, -12],
    rc: [0, 0]
  }, "out"), keyframe(.722, {
    L: [-6, 26, 5, 69]
  }), keyframe(.88, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    sp: [12, 0, 0],
    hd: [0, 0, 0]
  })], [ballKey(0, "R", [-29.5, 51, 11.5], {
    n: [-.4, .9, -.3]
  }), finishesHelper158(apply(34), ballKey(.11, "R", [-37, 31, 16.5], {
    n: [-.6, .8, .1]
  })), finishesHelper158(apply(90), ballKey(.2, "R", [-39.5, 30.5, 18], {
    n: [-.5, .85, .1]
  })), finishesHelper158(apply(150), ballKey(.29, "R", [-35.5, 27.5, 16], {
    n: [-.45, .9, 0]
  })), finishesHelper158(apply(170), ballArcKey(.31, [-35.5, 22.5, 15.5])), finishesHelper158(apply(202), ballBounceKey(.36, -38.5, 14)), finishesHelper158(apply(344), ballKey(.59, "L", [34, 43.5, 20], {
    m: [.5, .85, 0]
  })), ...finishesHelper159("L", .6, [24, 44, 15.5], [23, 40.5, 19], [22, 18])], {
    planted: true,
    onTheRun: 0,
    face: [[0, "focus"], [.5, "grin"]],
    suits: (first, second) => dribbleHelper5(second, "scale") * (1.1 - second.style.heavy * .7) * (.5 + .6 * dribbleHelper4(second) + .3 * dribbleHelper6(first)),
    steps: value > 0 ? [createScriptedStep("L", 0, .11, 6, 12, -64, 3), createScriptedStep("L", .15, .31, -10, -9, -186, 1.4, 26, 0, -1), createScriptedStep("R", .1, .46, 13, 4, -262, 34, 60, 0, -1), createScriptedStep("L", .44, .59, 17, 5, -340, 6, 40, 0, -1), createScriptedStep("R", .58, .75, -11, 2, -360, 5)] : [createScriptedStep("R", 0, .11, -6, 12, 64, 3), createScriptedStep("R", .15, .31, 10, -9, 186, 1.4, 26, 0, 1), createScriptedStep("L", .1, .46, -13, 4, 262, 34, 60, 0, 1), createScriptedStep("R", .44, .59, -17, 5, 340, 6, 40, 0, 1), createScriptedStep("L", .58, .75, 11, 2, 360, 5)]
  });
};
const dribbleHelper37 = value => finishesHelper160("pendulum", value, [keyframe(0, {
  hip: [-1, -13, 2],
  pel: [16, -6, -3],
  sp: [8, -10, -3],
  hd: [-6, 0, 0],
  L: [20, 50, -6, 44],
  R: [48, 22, 0, 36]
}), keyframe(.1, {
  hip: [0, -18, 3],
  pel: [20, 6, 0],
  L: [-16, 46, -10, 34],
  R: [44, 8, -8, 18]
}), keyframe(.12, {
  sp: [14, 14, 2],
  hd: [-8, 6, 0]
}), keyframe(.158, {
  R: [11, 14, -27, 65]
}), keyframe(.23, {
  hip: [3, -22, -3],
  pel: [30, 26, 4],
  L: [-1, 31, -28, 38],
  R: [40, 40, -6, 30],
  lc: [-2, -14],
  rc: [2, 8],
  rf: [10, -22]
}, "out"), keyframe(.25, {
  sp: [22, 26, 6],
  hd: [-16, 26, 0]
}, "out"), keyframe(.29, {
  hip: [3, -21.5, -3],
  L: [-2, 34, -13, 29]
}), keyframe(.33, {
  R: [44, 26, -10, 40],
  rf: [16, -14]
}), keyframe(.42, {
  hip: [-3, -12, 4],
  pel: [10, -8, -8],
  L: [10, 66, 8, 36],
  R: [38, 18, -60, 52],
  lf: [8, -24],
  lc: [4, 0],
  rc: [2, 0]
}, "out"), keyframe(.445, {
  sp: [2, -14, -7],
  hd: [-4, 0, 0]
}, "out"), keyframe(.55, {
  hip: [4 * value, -9, 3],
  pel: [14, 4 * value, 9 * value],
  L: [50, 38, -26, 62],
  lf: [16, -14],
  lc: [0, 4],
  rc: [0, 0]
}, "out"), keyframe(.575, {
  sp: [7, -4, 7 * value],
  hd: [0, 6 * value, 0]
}), keyframe(.652, {
  R: [-3, 24, 11, 59]
}), keyframe(.72, {
  hip: [0, -9, 0],
  pel: [17, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0]
}), keyframe(.87, {
  R: [0, 24, 5, 65]
}), keyframe(.92, {})], [ballKey(0, "R", [-22, 52.5, 20.5], {
  n: [-.4, .9, .2]
}), ballKey(.075, "R", [-8.5, 37, 30], {
  n: [-.3, .5, .8]
}), ballKey(.135, "R", [0, 24, 19], {
  n: [-.1, .5, .85]
}), ballArcKey(.158, [.5, 18.5, 9]), ballKey(.23, "L", [9.5, 27, -18.5], {
  m: [.5, .3, -.85]
}), ballKey(.262, "L", [12.5, 32.5, -20], {
  m: [.45, .2, -.9]
}), ballArcKey(.29, [14.5, 28, -19.5]), ballBounceKey(.33, -4.5, -25), ballKey(.41, "R", [-6.5, 32.5, 18], {
  n: [-.5, .6, .65]
}), ballKey(.53, "R", [-25, 50.5, 13.5], {
  n: [-.4, 1, 0]
}), ...finishesHelper159("R", .53, [23, 45, 15.5], [24, 43, 18.5], [23, 18]), ballKey(1.05, "R", [-21, 41, 14])], {
  onTheRun: 0,
  face: [[0, "smug"], [.45, "grin"]],
  steps: [createScriptedStep("L", 0, .11, 21, 9, 16, 4), createScriptedStep("R", .02, .13, -20, -4, -24, 4), finishesHelper156(value, .5, .64, 13, 10, 8, 5), finishesHelper157(value, .64, .8, -10, -2, -8, 5)]
});
const dribbleHelper38 = value => finishesHelper160("pendulum:bell", value, [keyframe(0, {
  hip: [-5, -9, 0],
  pel: [16, -10, -10],
  sp: [10, -14, -8],
  hd: [-2, 0, -4],
  L: [22, 58, 0, 34],
  R: [20, 56, 0, 14]
}), keyframe(.15, {
  hip: [4, -16, 0],
  pel: [26, 10, 9],
  sp: [20, 14, 8],
  hd: [-8, 0, 3],
  L: [-6, 60, 6, 28],
  R: [36, 14, 0, 12],
  rc: [0, 10],
  lc: [2, -4]
}), keyframe(.245, {
  hip: [9, -13, 0],
  pel: [21, 20, 18],
  sp: [13, 24, 15],
  hd: [-5, 6, 10],
  L: [-14, 74, 12, 16],
  R: [44, 2, 0, 16],
  lf: [6, -26],
  lc: [6, -6]
}, "out"), keyframe(.29, {
  R: [13, 3, -1, 83]
}), keyframe(.42, {
  hip: [-6, -15, 2],
  pel: [25, -12, -14],
  sp: [17, -16, -12],
  hd: [-7, 0, -8],
  L: [30, 62, 0, 28],
  R: [53, 20, -37, 74],
  lc: [4, 4],
  rc: [0, 0]
}), keyframe(.55, {
  hip: [-7, -9, 2],
  pel: [16, -14, -14],
  sp: [9, -16, -10],
  hd: [-3, 0, -9],
  L: [48, 52, -10, 36]
}), keyframe(.66, {
  R: [1, 43, -13, 52]
}), keyframe(.72, {
  hip: [2 * value, -10, 2],
  pel: [19, 3 * value, 5 * value],
  sp: [12, 2 * value, 3 * value],
  hd: [0, 0, 0],
  L: [46, 36, -20, 64],
  lf: [16, -14],
  lc: [0, 2]
}), keyframe(.87, {
  R: [-11, 54, -17, 87]
}), keyframe(.92, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-35.5, 59, 11], {
  n: [-.55, .8, .1]
}), ballKey(.075, "R", [-20.5, 41, 22], {
  n: [-.85, .35, -.3]
}), ballKey(.15, "R", [-.5, 26.5, 32], {
  n: [-.8, .45, -.4]
}), ballKey(.215, "R", [17.5, 33, 29], {
  n: [-.2, .9, -.4]
}), ballKey(.25, "R", [18.5, 35.5, 29.5], {
  n: [.55, .75, -.3]
}), ballArcKey(.29, [9.5, 28.5, 31]), ballBounceKey(.33, 1, 32), ballKey(.42, "R", [-22, 27, 32], {
  n: [-.6, .8, -.1]
}), ballKey(.53, "R", [-35, 47, 13], {
  n: [-.8, .6, .1]
}), ballKey(.6, "R", [-32, 45, 13], {
  n: [-.5, .95, 0]
}), ballKey(.645, "R", [-27.5, 36, 14.5], {
  n: [-.3, 1, -.2]
}), ballArcKey(.66, [-29.5, 32, 17]), ballBounceKey(.747, -23, 18), ballKey(.87, "R", [-24, 40, 15], {
  n: [-.3, 1, -.1]
}), ballKey(1.05, "R", [-21, 41, 14])], {
  onTheRun: 0,
  face: [[0, "smug"], [.5, "grin"]],
  suits: (first, second) => dribbleHelper5(second, "bell") * (.7 + .5 * dribbleHelper4(second) + .3 * dribbleHelper6(first)),
  steps: [createScriptedStep("L", .02, .17, 24, 4, 16, 5), createScriptedStep("R", .29, .44, -25, 5, -18, 5), finishesHelper156(value, .52, .66, 14, 10, 8, 5), finishesHelper157(value, .66, .82, -10, -2, -8, 5)]
});
const dribbleSettings2 = {
  L: [-4, 92, 60, 10],
  R: [-4, 92, 60, 10],
  lw: [-104, 0, 0],
  rw: [-104, 0, 0],
  lf: [14, -20],
  rf: [14, -20]
};
const dribbleHelper39 = value => finishesHelper160("shoulders", value, [keyframe(0, {
  hip: [2, -9, 0],
  pel: [12, -6, 4],
  sp: [6, -8, 4],
  hd: [0, 0, 0],
  L: [26, 62, 20, 44],
  R: [40, 46, 20, 70],
  rw: [-60, -30, 0]
}), keyframe(.14, {
  hip: [4, -8, 2],
  pel: [10, -8, 6],
  sp: [6, -4, 14],
  hd: [6, -14, 10],
  ...dribbleSettings2,
  R: [4, 104, 60, 20],
  lc: [-4, 0],
  rc: [8, 0]
}, "out"), keyframe(.3, {
  hip: [2, -11, 2],
  pel: [14, 0, 3],
  sp: [16, 0, 9],
  hd: [22, 0, 4],
  R: [-6, 97, 60, 6],
  L: [-6, 84, 60, 12],
  rc: [6, -4]
}), keyframe(.44, {
  hip: [-3, -12, 2],
  pel: [14, 4, -3],
  sp: [17, 2, 6],
  hd: [20, 8, -4],
  R: [-6, 94, 60, 12],
  L: [-6, 82, 60, 8],
  lc: [0, -4]
}), keyframe(.58, {
  hip: [-4, -9, 2],
  pel: [10, 10, -5],
  sp: [6, 8, 10],
  hd: [2, 16, -8],
  L: [15, 82, 6, 30],
  R: [-4, 96, 50, 26],
  rc: [2, 0],
  lc: [2, 0]
}), keyframe(.7, {
  hip: [2 * value, -11, 1],
  pel: [18, 6, 5 * value],
  sp: [12, 8, 4],
  hd: [0, 6, 0],
  L: [34, 40, 0, 54],
  R: [36, 62, 0, 52],
  lw: [50, -12, 0],
  rw: [20, -10, 0]
}, "out"), keyframe(.735, {
  L: [37, 12, -4, 59]
}), keyframe(.86, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [44, 32, -22, 70]
})], [ballKey(0, "R", [-30.5, 64.5, 12.5], {
  n: [-.5, -.4, .6]
}), heldBallKey(.05, "r"), ballRollKey(.15, 0), ballRollKey(.27, .24), ballRollKey(.38, .5), ballRollKey(.49, .76), ballRollKey(.58, 1), heldBallKey(.585, "l"), ballKey(.68, "L", [35, 66, 6.5], {
  m: [.4, .9, .2]
}), ballKey(.72, "L", [26.5, 51, 16], {
  m: [.25, 1, -.2]
}), ballArcKey(.735, [23.5, 43.5, 18]), ballBounceKey(.817, 21, 19), ballKey(.94, "L", [21, 38, 15], {
  m: [.3, 1, -.1]
})], {
  onTheRun: 0,
  face: [[0, "smug"], [.5, "grin"]],
  steps: [createScriptedStep("L", .02, .17, 14, 8, 12, 4), createScriptedStep("R", .2, .36, -12, 10, -14, 4), finishesHelper156(value, .4, .56, 14, 8, 10, 4), finishesHelper157(value, .6, .76, -11, 0, -8, 5)]
});
const dribbleHelper40 = value => finishesHelper160("shoulders:shrug", value, [keyframe(0, {
  hip: [3, -11, 0],
  pel: [16, -8, 6],
  sp: [9, -10, 5],
  hd: [0, 0, 0],
  L: [20, 66, 24, 36],
  R: [40, 48, 20, 66],
  rw: [-60, -30, 0]
}), keyframe(.12, {
  hip: [5, -12, 2],
  pel: [15, -8, 8],
  sp: [13, -4, 16],
  hd: [12, -12, 12],
  ...dribbleSettings2,
  R: [2, 108, 60, 14],
  rc: [10, 0],
  lc: [-6, 0]
}, "out"), keyframe(.26, {
  hip: [2, -18, 3],
  pel: [30, 0, 2],
  sp: [30, 0, 2],
  hd: [34, 0, 0],
  R: [-12, 88, 60, 12],
  L: [-12, 88, 60, 12],
  rc: [2, -6],
  lc: [0, -6]
}), keyframe(.42, {
  hip: [0, -19.5, 3],
  pel: [31, 0, -2],
  sp: [31, 0, -1],
  hd: [35, 14, -4],
  R: [-20, 74, 40, 30],
  L: [-20, 80, 50, 24],
  lw: [-90, 0, 0],
  rw: [-90, 0, 0]
}), keyframe(.53, {
  hip: [-3, -11, 3],
  pel: [16, 8, -7],
  sp: [12, 6, -2],
  hd: [10, 18, -10],
  R: [-8, 90, 40, 20],
  L: [2, 84, 60, 16],
  rc: [12, 0],
  lc: [2, 0]
}, "out"), keyframe(.58, {
  L: [15, 70, 41, 33]
}), keyframe(.66, {
  hip: [-1 + 2 * value, -12, 1],
  pel: [19, 8, 4 * value],
  sp: [13, 10, 5],
  hd: [0, 8, 0],
  L: [36, 42, 0, 46],
  R: [34, 64, 0, 46],
  lw: [50, -12, 0],
  rw: [20, -10, 0],
  rc: [0, 0],
  lc: [0, 0]
}), keyframe(.86, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [44, 32, -22, 70]
})], [ballKey(0, "R", [-26, 57, 16.5], {
  n: [-.5, -.4, .6]
}), heldBallKey(.045, "r"), ballRollKey(.13, 0), ballRollKey(.24, .4), ballRollKey(.32, .52), ballRollKey(.43, .5), ballRollKey(.51, .74), ballRollKey(.575, 1), heldBallKey(.58, "l"), ballKey(.68, "L", [25, 49, 16], {
  m: [.4, .9, .2]
}), ballKey(.72, "L", [23.5, 37.5, 17], {
  m: [.25, 1, -.2]
}), ballArcKey(.735, [23.5, 32.5, 18]), ballBounceKey(.817, 21, 18), ballKey(.94, "L", [21, 38, 15], {
  m: [.3, 1, -.1]
})], {
  onTheRun: 0,
  face: [[0, "focus"], [.3, "smug"], [.52, "grin"]],
  suits: (first, second) => dribbleHelper5(second, "shrug") * (.6 + .5 * dribbleHelper4(second) + .5 * dribbleHelper6(first)) * (1 - .6 * first.oppNear),
  steps: [createScriptedStep("L", .02, .15, 17, 9, 14, 4), createScriptedStep("R", .12, .26, -17, 7, -16, 4), finishesHelper156(value, .46, .6, 14, 9, 10, 4), finishesHelper157(value, .6, .76, -11, 0, -8, 5)]
});
const dribbleTable7 = [dribbleHelper31, dribbleHelper32];
const dribbleTable8 = [dribbleResult10, dribbleResult11];
const dribbleTable9 = [dribbleHelper33, dribbleHelper34];
const dribbleTable10 = [dribbleHelper35, dribbleHelper36];
const dribbleTable11 = [dribbleHelper37, dribbleHelper38];
const dribbleTable12 = [dribbleHelper39, dribbleHelper40];
const dribbleHelper41 = (first, second = 6) => first > 0 ? [createScriptedStep("L", 0, .08, 7, 13, -46, 3), createScriptedStep("R", .075, .29, 15, 6, -205, second, 40, 0, -1), createScriptedStep("L", .27, .46, 16, 3, -338, second - 1, 34, 0, -1), createScriptedStep("R", .45, .62, -11, 2, -360, 5, 34, 0, -1)] : [createScriptedStep("R", 0, .08, -7, 13, 46, 3), createScriptedStep("L", .075, .29, -15, 6, 205, second, 40, 0, 1), createScriptedStep("R", .27, .46, -16, 3, 338, second - 1, 34, 0, 1), createScriptedStep("L", .45, .62, 11, 2, 360, 5, 34, 0, 1)];
const dribbleHelper42 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("spin", value, [keyframe(0, {
    hip: [-3 * value, -12, 1],
    pel: [20, apply(4), -8 * value],
    sp: [13, 8 * value, -5 * value],
    hd: [-4, 0, 0],
    L: [54, 32, -32, 78],
    R: [22, 34, 0, 26]
  }), keyframe(.07, {
    hip: [-2 * value, -16, 0],
    pel: [23, apply(20), -6 * value],
    sp: [15, 16 * value, -3 * value],
    lc: [3, 8]
  }), keyframe(.153, {
    R: [-22, 38, -1, 64]
  }), keyframe(.2, {
    hip: [1 * value, -17, -2],
    pel: [17, apply(120), 4],
    sp: [11, -18 * value, 4],
    hd: [-6, 0, 0],
    L: [30, 54, -16, 84],
    R: [-12, 42, -8, 40],
    lf: [40, 6]
  }), keyframe(.34, {
    hip: [2 * value, -15, -1],
    pel: [18, apply(243), 6],
    sp: [12, -16 * value, 5],
    L: [-28, 41, 7, 90],
    R: [16, 62, 8, 58]
  }), keyframe(.46, {
    hip: [5 * value, -14, 2],
    pel: [24, apply(340), 11 * value],
    sp: [15, -5 * value, 8 * value],
    hd: [-3, 0, 3 * value],
    R: [44, 28, -28, 74],
    rw: [30, -10, 0],
    rf: [30, -2],
    lc: [0, 2],
    L: [-22, 34, 9, 78]
  }, "out"), keyframe(.55, {
    hip: [4 * value, -11, 2],
    pel: [22, apply(358), 7 * value],
    sp: [14, 0, 5 * value]
  }), keyframe(.62, {
    hip: [0, -9, -1],
    pel: [18, apply(360), 0],
    sp: [12, 0, 0],
    hd: [0, 0, 0],
    lc: [0, 0]
  })], [ballKey(0, "R", [-28.5, 44, 17.5], {
    n: [-.6, .85, 0]
  }), finishesHelper158(apply(40), ballKey(.11, "R", [-28, 46.5, 19.5], {
    n: [-.85, .5, .25]
  })), finishesHelper158(apply(76), ballArcKey(.153, [-26, 28, 1.5])), finishesHelper158(apply(120), ballBounceKey(.204, -22.5, 7)), finishesHelper158(apply(243), ballKey(.34, "L", [22.5, 36.5, 10.5], {
    m: [.7, .75, .1]
  })), finishesHelper158(apply(313), ballKey(.41, "L", [23, 40, 11], {
    m: [.45, .95, 0]
  })), finishesHelper158(apply(338), ballArcKey(.462, [27, 35, 13])), ballBounceKey(.557, 21, 15), ballKey(.68, "L", [21, 38, 13], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: "grit",
    suits: (first, second) => 1 + .6 * first.oppNear + .4 * dribbleHelper2(second),
    steps: dribbleHelper41(value)
  }, .1);
};
const dribbleHelper43 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("spin:tall", value, [keyframe(0, {
    hip: [-3 * value, -9, 1],
    pel: [15, apply(-6), -8 * value],
    sp: [9, -4 * value, -6 * value],
    hd: [-4, 6 * value, 0],
    L: [48, 60, -6, 40],
    R: [26, 38, 0, 30]
  }), keyframe(.08, {
    hip: [-1 * value, -12, 0],
    pel: [17, apply(22), -4 * value],
    sp: [10, 18 * value, 0],
    L: [30, 78, 6, 28],
    lc: [5, 4]
  }), keyframe(.2, {
    hip: [0, -6, 0],
    pel: [4, apply(118), 3],
    sp: [-3, -14 * value, 3],
    hd: [-5, 0, 0],
    L: [34, 60, 0, 64],
    R: [-8, 52, 0, 20],
    lc: [6, 0],
    rc: [6, 0]
  }), keyframe(.33, {
    hip: [1 * value, -2.5, 1],
    pel: [-3, apply(236), 0],
    sp: [-9, -20 * value, 0],
    hd: [-7, -8 * value, 4],
    R: [22, 88, 14, 22],
    rw: [30, -16, 0],
    rf: [8, -26],
    L: [-3, 34, 5, 45],
    lc: [9, 2],
    rc: [7, 0]
  }, "out"), keyframe(.45, {
    hip: [4 * value, -7, 2],
    pel: [8, apply(336), 9 * value],
    sp: [-1, -8 * value, 8 * value],
    hd: [-6, 4 * value, 7 * value],
    R: [34, 64, 0, 34],
    lc: [3, 2],
    rc: [3, 0]
  }), keyframe(.49, {
    L: [-30, 39, 12, 102]
  }), keyframe(.54, {
    hip: [4 * value, -10, 2],
    pel: [17, apply(357), 8 * value],
    sp: [9, 0, 5 * value],
    hd: [-3, 0, 3 * value],
    R: [38, 40, -16, 56]
  }), keyframe(.62, {
    hip: [0, -8, 0],
    pel: [16, apply(360), 0],
    sp: [10, 0, 0],
    hd: [0, 0, 0],
    rf: [16, -14],
    lc: [0, 0],
    rc: [0, 0]
  })], [ballKey(0, "R", [-29, 54.5, 13], {
    n: [-.6, .85, 0]
  }), finishesHelper158(apply(40), ballKey(.105, "R", [-29.5, 46.5, 14.5], {
    n: [-.8, .6, .2]
  })), finishesHelper158(apply(74), ballArcKey(.15, [-25, 35, 7.5])), finishesHelper158(apply(118), ballBounceKey(.204, -23.5, 8.5)), finishesHelper158(apply(236), ballKey(.335, "L", [23.5, 44.5, 10.5], {
    m: [.75, .6, .1]
  })), finishesHelper158(apply(310), ballKey(.415, "L", [20.5, 56, 13.5], {
    m: [.75, .65, .15]
  })), finishesHelper158(apply(346), ballKey(.475, "L", [24.5, 48.5, 14], {
    m: [.35, 1, -.1]
  })), finishesHelper158(apply(352), ballArcKey(.49, [25.5, 42, 15.5])), ballBounceKey(.557, 23.5, 17.5), ballKey(.68, "L", [21, 40, 14], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: [[0, "focus"], [.3, "smug"]],
    steps: dribbleHelper41(value, 17),
    suits: (first, second) => dribbleHelper5(second, "tall spin") * (1 - .8 * dribbleHelper2(second)) * (.4 + .9 * dribbleHelper4(second) + .6 * dribbleHelper6(first)) * (1 - .6 * first.oppNear)
  }, .1);
};
const dribbleHelper44 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("spin:kite", value, [keyframe(0, {
    hip: [-5 * value, -14, 2],
    pel: [23, apply(-4), -13 * value],
    sp: [15, -8 * value, -9 * value],
    hd: [-6, 6 * value, -4 * value],
    L: [50, 46, -24, 66],
    R: [20, 46, 0, 16],
    lc: [2, 6]
  }), keyframe(.08, {
    hip: [-3 * value, -19, 2],
    pel: [25, apply(24), -10 * value],
    sp: [17, 22 * value, -8 * value],
    hd: [-10, 0, 0],
    L: [22, 64, -4, 54]
  }), keyframe(.148, {
    R: [-11, 56, -7, 42]
  }), keyframe(.2, {
    hip: [0, -20, -2],
    pel: [22, apply(130), -5],
    sp: [14, 16 * value, -6],
    hd: [-12, 0, 0],
    L: [-8, 54, 0, 60],
    R: [12, 58, -8, 52],
    rc: [4, 6],
    rf: [10, -20]
  }), keyframe(.3, {
    R: [-4, 70, 0, 52]
  }), keyframe(.34, {
    hip: [3 * value, -18, 0],
    pel: [20, apply(256), 4],
    sp: [12, -22 * value, 4],
    hd: [-8, 0, 0],
    L: [-16, 44, -19, 72]
  }), keyframe(.42, {
    R: [-22, 82, 6, 16],
    rw: [34, -24, 0],
    rf: [6, -26],
    rc: [6, -6]
  }, "out"), keyframe(.46, {
    hip: [9 * value, -17, 3],
    pel: [18, apply(344), 20 * value],
    sp: [10, -6 * value, 15 * value],
    hd: [-8, 0, 2 * value],
    lc: [0, 4],
    L: [-28, 59, 1, 97]
  }, "out"), keyframe(.55, {
    hip: [6 * value, -13, 3],
    pel: [18, apply(359), 12 * value],
    sp: [12, 0, 8 * value],
    hd: [-4, 0, 2 * value],
    R: [22, 40, -14, 56],
    rf: [14, -14],
    rc: [0, 0]
  }), keyframe(.62, {
    hip: [1 * value, -10, 0],
    pel: [19, apply(360), 1 * value],
    sp: [13, 0, 0],
    hd: [0, 0, 0]
  })], [ballKey(0, "R", [-30, 49, 7], {
    n: [-.6, .85, 0]
  }), finishesHelper158(apply(30), ballKey(.1, "R", [-29.5, 32.5, 7], {
    n: [-.8, .6, .2]
  })), finishesHelper158(apply(64), ballArcKey(.148, [-29, 26, 8])), finishesHelper158(apply(104), ballBounceKey(.204, -27.5, 12)), finishesHelper158(apply(262), ballKey(.34, "L", [19.5, 30, 10.5], {
    m: [.7, .75, .1]
  })), finishesHelper158(apply(328), ballKey(.41, "L", [24, 41.5, 11], {
    m: [.6, .85, 0]
  })), finishesHelper158(apply(348), ballArcKey(.462, [28, 41.5, 19.5])), ballBounceKey(.557, 27.5, 19), ballKey(.68, "L", [21, 36, 15], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: "grit",
    steps: dribbleHelper41(value, 5),
    suits: (first, second) => dribbleHelper5(second, "kite spin") * (.4 + .8 * dribbleHelper3(second)) * (.7 + .5 * motionSmoothstep(2, 5, first.speed))
  }, .1);
};
const dribbleHelper45 = value => {
  const apply = value2 => -value2 * value;
  return finishesHelper160("spin:sweep", value, [keyframe(0, {
    hip: [-4 * value, -13, 1],
    pel: [26, apply(-4), -10 * value],
    sp: [17, -6 * value, -8 * value],
    hd: [-10, 4 * value, 0],
    L: [48, 40, -20, 60],
    R: [22, 38, 0, 24],
    lc: [0, 6]
  }), keyframe(.09, {
    hip: [-2 * value, -21, 0],
    pel: [33, apply(26), -6 * value],
    sp: [21, 18 * value, -5 * value],
    hd: [-16, 0, 0],
    L: [30, 50, -6, 50]
  }), keyframe(.15, {
    R: [-6, 50, -4, 46]
  }), keyframe(.2, {
    hip: [1 * value, -26, -2],
    pel: [36, apply(126), 0],
    sp: [24, 8 * value, -4],
    hd: [-20, 0, 0],
    L: [10, 58, 0, 52],
    R: [38, 40, 0, 10],
    rw: [20, -50, 0],
    rf: [4, -24]
  }), keyframe(.31, {
    R: [40, 48, 0, 8]
  }), keyframe(.34, {
    hip: [2 * value, -25, 0],
    pel: [34, apply(250), 2],
    sp: [22, -16 * value, 2],
    hd: [-18, 0, 0],
    L: [-8, 44, -10, 70]
  }), keyframe(.46, {
    hip: [6 * value, -19, 3],
    pel: [27, apply(342), 14 * value],
    sp: [17, -4 * value, 10 * value],
    hd: [-10, 0, 3 * value],
    R: [26, 74, 0, 18],
    rw: [30, -12, 0],
    rf: [16, -14],
    L: [-24, 48, 4, 88],
    lc: [0, 2]
  }, "out"), keyframe(.55, {
    hip: [4 * value, -13, 2],
    pel: [22, apply(358), 9 * value],
    sp: [14, 0, 6 * value],
    R: [40, 40, -18, 60]
  }), keyframe(.62, {
    hip: [0, -10, -1],
    pel: [19, apply(360), 0],
    sp: [13, 0, 0],
    hd: [0, 0, 0],
    lc: [0, 0]
  })], [ballKey(0, "R", [-32.5, 54.5, 9], {
    n: [-.6, .85, 0]
  }), finishesHelper158(apply(30), ballKey(.1, "R", [-32, 32.5, 8], {
    n: [-.8, .6, .2]
  })), finishesHelper158(apply(64), ballArcKey(.148, [-29, 22, 8])), finishesHelper158(apply(104), ballBounceKey(.204, -25, 11.5)), finishesHelper158(apply(262), ballKey(.34, "L", [20.5, 26.5, 11], {
    m: [.7, .75, .1]
  })), finishesHelper158(apply(328), ballKey(.41, "L", [24.5, 36.5, 12.5], {
    m: [.6, .85, 0]
  })), finishesHelper158(apply(348), ballArcKey(.462, [28, 34.5, 17])), ballBounceKey(.557, 27, 18), ballKey(.68, "L", [21, 35, 15], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: "grit",
    steps: dribbleHelper41(value, 3),
    suits: (first, second) => dribbleHelper5(second, "sweep spin") * (.3 + .8 * dribbleHelper3(second)) * (1 - .6 * second.style.heavy) * (.7 + .6 * first.oppNear) * motionSmoothstep(2.02, 1.88, second.def.body.height)
  }, .1);
};
// Send the ball from right to left and back to the right at 0.355 seconds after retiming, keeping the original hand in control for the exit steps.
const buildDoubleCrossPose = exitSign => finishesHelper160("double", exitSign, [keyframe(0, {
  hip: [-5, -13, -2],
  pel: [17, -10, -13],
  sp: [11, -14, -10],
  hd: [-4, -8, 0],
  L: [30, 44, -14, 50]
}), keyframe(.045, {
  R: [13, 55, -28, 62]
}), keyframe(.1, {
  L: [30, 24, -26, 62]
}), keyframe(.14, {
  hip: [8, -19, -1],
  pel: [18, 15, 20],
  L: [26, 15, -37, 59]
}), keyframe(.15, {
  L: [26, 7, -42, 78],
  R: [28, 52, -6, 34],
  rf: [12, -18],
  lc: [0, 4]
}), keyframe(.165, {
  sp: [10, 18, 14],
  hd: [-6, 12, 0]
}), keyframe(.24, {
  L: [-1, 22, 5, 75]
}), keyframe(.29, {
  R: [34, 40, -16, 52]
}), keyframe(.33, {
  hip: [-9, -19, -1],
  pel: [18, -15, -21],
  L: [26, 60, -6, 32],
  lf: [10, -20],
  rc: [0, 4]
}), keyframe(.35, {
  sp: [10, -19, -15],
  hd: [-6, -12, 0],
  R: [35, 18, -34, 72]
}), keyframe(.49, {
  hip: [7 * exitSign, -13, 3],
  pel: [18, 12 * exitSign, 18 * exitSign],
  L: [54, 34, -28, 66],
  lf: [16, -14],
  lc: [2, 8],
  rc: [0, 0]
}, "out"), keyframe(.515, {
  sp: [11, 2, 11 * exitSign],
  hd: [-3, 8 * exitSign, 0]
}, "out"), keyframe(.602, {
  R: [13, 36, -12, 60]
}), keyframe(.66, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 72],
  lc: [0, 2]
})], [ballKey(0, "R", [-23.5, 53.5, 13], {
  n: [-.5, .95, -.2]
}), ballKey(.03, "R", [-18.5, 47.5, 11], {
  n: [-.8, .7, -.2]
}), ballArcKey(.045, [-21, 34, 32.5]), ballBounceKey(.09, -13.5, 38), ballKey(.15, "L", [14, 26, 27], {
  m: [.8, .65, -.2]
}), ballKey(.19, "L", [21, 33.5, 19], {
  m: [.65, .85, -.2]
}), ballKey(.225, "L", [21, 34, 20.5], {
  m: [.8, .7, -.2]
}), ballArcKey(.24, [19.5, 29, 23]), ballBounceKey(.28, 6, 33.5), ballKey(.35, "R", [-18, 29, 24.5], {
  n: [-.8, .65, -.2]
}), ballKey(.42, "R", [-27, 40, 15], {
  n: [-.6, .85, -.1]
}), ballKey(.48, "R", [-25.5, 45.5, 13], {
  n: [-.35, 1, -.1]
}), ...finishesHelper159("R", .48, [24.5, 43.5, 13.5], [26.5, 42, 16.5], [20.5, 18])], {
  face: [[0, "focus"], [.4, "grit"]],
  suits: value => dribbleHelper1(value, 1.1, 1, .8),
  steps: [createScriptedStep("L", .02, .15, 23, 3, 14, 4), createScriptedStep("R", .18, .32, -22, 2, -14, 4), finishesHelper156(exitSign, .37, .51, 21, 9, 12, 5), finishesHelper157(exitSign, .51, .66, -10, -2, -6, 5)]
});
const dribbleHelper46 = value => finishesHelper160("double:sew", value, [keyframe(0, {
  hip: [-1, -19, 0],
  pel: [17, -4, -4],
  sp: [13, -11, -4],
  hd: [-10, 0, 0],
  L: [42, 28, -18, 52],
  R: [40, 22, 0, 26],
  lc: [0, 4],
  rc: [0, 6]
}), keyframe(.047, {
  R: [9, 37, 27, 83]
}), keyframe(.12, {
  hip: [3, -26, 2],
  pel: [16, 6, 7]
}, "hit"), keyframe(.135, {
  sp: [14, 22, 8],
  hd: [-12, 0, 0],
  lc: [-3, -2],
  rc: [2, 10],
  L: [15, -4, -39, 64]
}, "hit"), keyframe(.147, {
  L: [33, -4, -56, 50]
}), keyframe(.241, {
  L: [42, 20, -52, 82]
}), keyframe(.3, {
  hip: [-3, -26, 2],
  pel: [16, -7, -7]
}, "hit"), keyframe(.315, {
  sp: [14, -22, -8],
  hd: [-12, 0, 0],
  lc: [2, 10],
  rc: [-3, -2]
}, "hit"), keyframe(.337, {
  R: [40, -3, -14, 65]
}), keyframe(.45, {
  hip: [6 * value, -16, 5],
  pel: [19, 12 * value, 16 * value],
  L: [58, 32, -30, 60],
  lc: [3, 9],
  rc: [0, 0]
}, "whip"), keyframe(.475, {
  sp: [12, 6 * value, 11 * value],
  hd: [-7, 6 * value, 0]
}, "whip"), keyframe(.602, {
  R: [10, 40, 0, 76]
}), keyframe(.66, {
  hip: [0, -11, 1],
  pel: [18, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 72],
  lc: [0, 2]
})], [ballKey(0, "R", [-19, 39.5, 21], {
  n: [-.5, .95, -.2]
}), ballKey(.032, "R", [-20, 28.5, 18], {
  n: [-.8, .65, -.2]
}), ballArcKey(.047, [-18, 33, 49]), ballBounceKey(.09, -13.5, 49.5), ballKey(.147, "L", [9, 28, 33], {
  m: [.8, .6, -.2]
}), ballKey(.19, "L", [13.5, 38, 34], {
  m: [.65, .85, -.2]
}), ballKey(.225, "L", [10.5, 33.5, 34.5], {
  m: [.8, .65, -.2]
}), ballArcKey(.241, [6.5, 28, 34.5]), ballBounceKey(.28, 0, 38), ballKey(.337, "R", [-11.5, 27.5, 32], {
  n: [-.8, .6, -.2]
}), ballKey(.42, "R", [-27, 38, 25], {
  n: [-.6, .85, -.1]
}), ballKey(.48, "R", [-24, 39.5, 18], {
  n: [-.35, 1, -.2]
}), ...finishesHelper159("R", .48, [25, 40, 17], [24.5, 41, 20.5], [20, 20])], {
  face: "grit",
  beats: [.13, .31],
  steps: [createScriptedStep("L", 0, .1, 15, 5, 14, 4), createScriptedStep("R", .08, .18, -15, 3, -14, 4), createScriptedStep("L", .17, .27, 16, 6, 14, 4), createScriptedStep("R", .25, .35, -15, 4, -14, 4), finishesHelper156(value, .35, .49, 21, 12, 10, 5), finishesHelper157(value, .49, .64, -10, 0, -6, 5)],
  suits: (first, second) => dribbleHelper5(second, "sew") * (.2 + dribbleHelper3(second)) * dribbleHelper1(first, 1, 1, .7) * (.6 + first.oppNear) * (1 - second.style.heavy * .5)
});
const dribbleHelper47 = value => finishesHelper160("double:loop", value, [keyframe(0, {
  hip: [-5, -12, -1],
  pel: [15, -8, -13],
  sp: [10, -13, -10],
  hd: [-4, -8, 0],
  L: [30, 44, -14, 50]
}), keyframe(.046, {
  R: [0, 61, -11, 68]
}), keyframe(.1, {
  L: [28, 24, -20, 66]
}), keyframe(.14, {
  hip: [7, -17, -2],
  pel: [16, 18, 18],
  L: [21, 16, -26, 70]
}), keyframe(.15, {
  L: [21, 5, -31, 82],
  R: [24, 60, -4, 30],
  rf: [10, -22],
  rc: [4, 0]
}), keyframe(.165, {
  sp: [10, 19, 12],
  hd: [-7, 8, 0]
}), keyframe(.241, {
  L: [-20, 33, 4, 88]
}), keyframe(.28, {
  hip: [-1, -21, -4],
  pel: [26, -10, -2],
  R: [-2, 48, -8, 40],
  rc: [2, -4]
}), keyframe(.3, {
  sp: [19, -10, -2],
  hd: [-12, -6, 0],
  L: [16, 40, 0, 44]
}), keyframe(.352, {
  R: [-20, 37, -2, 65]
}), keyframe(.42, {
  hip: [-7, -14, 0],
  pel: [16, -16, -18],
  L: [56, 34, -34, 60],
  lc: [2, 9],
  rc: [0, 0]
}, "out"), keyframe(.445, {
  sp: [8, -18, -11],
  hd: [-3, -8, 0]
}, "out"), keyframe(.53, {
  hip: [5 * value, -11, 3],
  pel: [17, 6 * value, 12 * value]
}), keyframe(.555, {
  sp: [11, 0, 7 * value],
  hd: [0, 4 * value, 0]
}), keyframe(.602, {
  R: [-3, 34, 11, 87]
}), keyframe(.66, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 72],
  lc: [0, 2]
})], [ballKey(0, "R", [-23.5, 57.5, 10.5], {
  n: [-.5, .95, -.2]
}), ballKey(.031, "R", [-18.5, 50.5, 9.5], {
  n: [-.8, .7, -.2]
}), ballArcKey(.046, [-20, 35, 33.5]), ballBounceKey(.09, -10.5, 36.5), ballKey(.15, "L", [17.5, 28.5, 25.5], {
  m: [.8, .65, -.2]
}), ballKey(.19, "L", [25.5, 34.5, 19.5], {
  m: [.75, .75, 0]
}), ballKey(.226, "L", [18, 35, 17.5], {
  m: [.85, .55, .15]
}), ballArcKey(.241, [7.5, 29.5, 12.5]), ballBounceKey(.28, -15, -4.5), ballKey(.352, "R", [-23, 26, -7], {
  n: [-.8, .5, -.4]
}), ballKey(.42, "R", [-27, 39, 4], {
  n: [-.7, .75, -.1]
}), ballKey(.48, "R", [-25.5, 43, 11], {
  n: [-.35, 1, -.1]
}), ...finishesHelper159("R", .48, [24, 43.5, 13.5], [26, 42, 17.5], [20.5, 18])], {
  face: "smug",
  steps: [createScriptedStep("L", .02, .14, 21, 1, 14, 4), createScriptedStep("R", .13, .25, -11, 15, -8, 4), createScriptedStep("L", .16, .275, 13, -11, 20, 4), createScriptedStep("R", .35, .47, value > 0 ? -12 : -22, 8, -8, 5), createScriptedStep("L", .47, .62, value > 0 ? 19 : 10, 6, 8, 5)],
  suits: (first, second) => dribbleHelper5(second, "loop") * (1 - dribbleHelper2(second)) * dribbleHelper1(first, 1.1, 1, .5) * (.5 + .6 * dribbleHelper4(second) + .5 * dribbleHelper6(first))
});
const dribbleHelper48 = value => finishesHelper160("keyhole", value, [keyframe(0, {
  hip: [-3, -13, 2],
  pel: [26, -14, -7],
  sp: [17, -17, -6],
  hd: [-8, 0, 0],
  R: [2, 40, 0, 40],
  L: [44, 42, -18, 58]
}), keyframe(.13, {
  hip: [0, -20, 6],
  pel: [34, 14, 5],
  sp: [23, 18, 7],
  hd: [-17, 0, 0],
  R: [-7, 42, -7, 62],
  L: [-10, 54, -8, 48],
  rf: [10, -20],
  rc: [0, 14]
}, "out"), keyframe(.3, {
  hip: [5 * value, -10, 5],
  pel: [23, -12, 14 * value],
  sp: [11, -22, 11 * value],
  hd: [-6, 6, 0],
  L: [128, 36, -20, 56],
  R: [8, 36, 0, 44],
  lf: [26, -4],
  lc: [9, 6],
  rc: [0, -4]
}), keyframe(.43, {
  R: [-35, 43, 11, 99]
}), keyframe(.45, {
  hip: [2 * value, -9, 5],
  pel: [25, 8, 4 * value],
  sp: [16, 12, 3 * value],
  hd: [-3, 0, 0],
  L: [44, 38, -20, 62],
  lc: [0, 2],
  rc: [0, 6]
}), keyframe(.552, {
  R: [1, 42, -8, 69]
}), keyframe(.58, {
  hip: [0, -8, 3],
  pel: [22, 0, 0],
  sp: [14, 0, 0],
  hd: [0, 0, 0],
  rc: [0, 0]
}), keyframe(.72, {})], [ballKey(0, "R", [-22.5, 47, 9], {
  n: [-.7, .75, -.3]
}), ballKey(.09, "R", [-18.5, 29, 24], {
  n: [-.6, .4, -.8]
}), ballArcKey(.13, [-15, 23.5, 35]), ballBounceKey(.23, 0, 44), ballArcKey(.33, [-6, 32.5, 45.5]), ballKey(.43, "R", [-21, 43, 33.5], {
  n: [-.3, .95, -.4]
}), ...finishesHelper159("R", .43, [19.5, 48, 24], [20, 41, 24], [18.5, 30])], {
  face: [[0, "focus"], [.25, "shout"], [.5, "grin"]],
  suits: value2 => dribbleHelper1(value2, 1.2, 1.1, .7),
  steps: [createScriptedStep("L", 0, .12, 9, 24, 4, 4), createScriptedStep("R", .13, .29, -9, 26, -4, 7), createScriptedStep("L", .3, .45, 8, 20, 4, 7), createScriptedStep("R", .46, .6, -9, 12, -4, 6)]
});
const dribbleHelper49 = value => finishesHelper160("keyhole:stroll", value, [keyframe(0, {
  hip: [0, -9, 1],
  pel: [14, 6, 3],
  sp: [8, 12, 4],
  hd: [-3, 0, 0],
  R: [-34, 26, 0, 14],
  L: [30, 40, -8, 44],
  rc: [0, -12]
}), keyframe(.14, {
  hip: [-2, -15, 5],
  pel: [24, -14, -5],
  sp: [16, -22, -6],
  hd: [-8, 0, 0],
  R: [43, -4, -10, 20],
  rw: [-50, -10, 0],
  rf: [8, -22],
  L: [-22, 48, 0, 30],
  rc: [2, 14]
}, "out"), keyframe(.32, {
  hip: [3 * value, -3, 2],
  pel: [-6, 26 * -value, 6 * value],
  sp: [-9, 18 * -value, 5 * value],
  hd: [-3, 46 * -value, 6 * value],
  look: -.6,
  R: [24, 62, 6, 26],
  L: [18, 66, 8, 26],
  rw: [-60, -10, 0],
  lw: [-60, -10, 0],
  lf: [6, -24],
  lc: [9, 0],
  rc: [9, 0]
}), keyframe(.43, {
  R: [2, 35, -11, 72]
}), keyframe(.45, {
  hip: [2 * value, -4, 2],
  pel: [-2, 14 * -value, 4 * value],
  sp: [-5, 10 * -value, 3 * value],
  hd: [-3, 40 * -value, 5 * value],
  L: [14, 50, 4, 30],
  R: [34, 36, 0, 36],
  rw: [40, -12, 0],
  lw: [-20, 0, 0],
  lc: [4, 0],
  rc: [3, 2]
}), keyframe(.552, {
  R: [9, 36, -15, 53]
}), keyframe(.6, {
  hip: [0, -6, 2],
  pel: [12, 0, 0],
  sp: [6, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  L: [30, 36, -10, 56],
  lw: [16, -10, 0],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(.72, {
  hip: [0, -7, 2],
  pel: [16, 0, 0],
  sp: [10, 0, 0]
})], [ballKey(0, "R", [-21, 53.5, -8], {
  n: [-.5, .3, -.8]
}), ballKey(.085, "R", [-20.5, 31.5, 12.5], {
  n: [-.35, -.3, -.9]
}), ballArcKey(.13, [-19, 26.5, 26], .4), ballBounceKey(.23, -1.5, 43, .6), ballArcKey(.33, [-7, 29, 45.5]), ballKey(.43, "R", [-18, 47.5, 27.5], {
  n: [-.3, .95, -.4]
}), ...finishesHelper159("R", .43, [21, 54.5, 24.5], [21, 47.5, 21.5], [20.5, 30])], {
  face: [[0, "smug"], [.3, "grin"]],
  steps: [createScriptedStep("L", 0, .13, 9, 22, 4, 4), createScriptedStep("R", .14, .3, -9, 25, -4, 6), createScriptedStep("L", .31, .46, 8, 19, 4, 6), createScriptedStep("R", .47, .61, -9, 11, -4, 5)],
  suits: (first, second) => dribbleHelper5(second, "stroll") * dribbleHelper1(first, 1.1, 1.2, 1) * (.3 + .9 * dribbleHelper4(second) + .8 * dribbleHelper6(first))
});
const dribbleHelper50 = value => finishesHelper160("keyhole:race", value, [keyframe(0, {
  hip: [0, -7, 1],
  pel: [18, -10, -4],
  sp: [13, -14, -4],
  hd: [-5, 0, 0],
  R: [8, 30, 0, 34],
  L: [26, 34, -8, 50]
}), keyframe(.13, {
  hip: [2 * value, -13, 3],
  pel: [27, 12, 8 * value],
  sp: [24, 20, 9 * value],
  hd: [-15, 0, 0],
  R: [17, 38, 30, 65],
  rf: [8, -22],
  L: [-34, 30, 0, 66],
  rc: [2, 16],
  lc: [0, -8]
}, "out"), keyframe(.28, {
  hip: [4 * value, -12, 3],
  pel: [28, -8, 13 * value],
  sp: [24, -18, 12 * value],
  hd: [-17, 0, -4 * value],
  R: [-30, 28, 0, 80],
  L: [48, 26, -10, 70],
  rf: [36, 0],
  rc: [0, -8],
  lc: [2, 10]
}), keyframe(.42, {
  hip: [1 * value, -8, 2],
  pel: [22, 8, 4 * value],
  sp: [17, 12, 3 * value],
  hd: [-8, 0, 0],
  R: [-6, 52, 19, 85],
  L: [-14, 28, -4, 72],
  rf: [14, -16],
  rc: [0, 8],
  lc: [0, -4]
}), keyframe(.56, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [20, 30, -10, 66],
  rc: [0, 0],
  lc: [0, 0],
  R: [17, 19, 14, 63]
}), keyframe(.72, {})], [ballKey(0, "R", [-19.5, 55, 17.5], {
  n: [-.5, .85, -.4]
}), ballKey(.085, "R", [-14, 37.5, 35.5], {
  n: [-.4, .5, -.8]
}), ballArcKey(.125, [-9, 28, 45.5]), ballBounceKey(.23, 0, 58), ballArcKey(.33, [-7, 34.5, 55]), ballKey(.43, "R", [-16.5, 45, 42], {
  n: [-.25, .95, -.3]
}), ...finishesHelper159("R", .43, [18, 51, 33], [18, 43.5, 27], [17.5, 37])], {
  onTheRun: .85,
  face: [[0, "grit"], [.45, "shout"]],
  suits: value2 => dribbleHelper1(value2, 0, .5, 2.6)
});
const dribbleHelper51 = value => finishesHelper160("keyhole:waiter", value, [keyframe(0, {
  hip: [-2, -12, 2],
  pel: [24, -12, -6],
  sp: [16, -16, -4],
  hd: [-8, 0, 0],
  R: [4, 38, 0, 40],
  L: [40, 44, -14, 54]
}), keyframe(.13, {
  hip: [0, -17, 5],
  pel: [30, 12, 4],
  sp: [21, 18, 6],
  hd: [-16, 0, 0],
  R: [-7, 42, -7, 62],
  L: [-22, 46, 0, 50],
  rf: [10, -20],
  rc: [0, 14]
}, "out"), keyframe(.3, {
  hip: [4 * value, -5, 5],
  pel: [8, -8, 9 * value],
  sp: [-3, -14, 7 * value],
  hd: [-10, 4, 0],
  L: [24, 80, 8, 24],
  R: [70, 30, 0, 50],
  rw: [20, 20, 0],
  rc: [5, 4],
  lc: [4, 0]
}), keyframe(.45, {
  hip: [2 * value, -1, 4],
  pel: [-3, -8, 3 * value],
  sp: [-10, -12, 2 * value],
  hd: [-9, 10, 5 * value],
  R: [128, 34, 0, 62],
  L: [10, 64, 12, 20],
  rw: [20, 40, 0],
  rc: [10, 2],
  lc: [6, 0]
}, "out"), keyframe(.52, {
  R: [104, 32, 0, 52],
  rw: [50, -4, 0]
}), keyframe(.6, {
  hip: [0, -6, 3],
  pel: [13, 0, 0],
  sp: [7, 0, 0],
  hd: [0, 0, 0],
  L: [34, 42, -10, 50],
  R: [44, 28, 0, 34],
  rc: [0, 0],
  lc: [0, 0]
}), keyframe(.72, {
  hip: [0, -8, 2],
  pel: [18, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-22.5, 48, 9], {
  n: [-.7, .75, -.3]
}), ballKey(.09, "R", [-18.5, 31, 24], {
  n: [-.6, .4, -.8]
}), ballArcKey(.13, [-15, 25, 35]), ballBounceKey(.23, 0, 44), ballArcKey(.33, [-10, 47, 42]), ballKey(.4, "R", [-20, 68, 31], {
  n: [-.2, -.3, -.95]
}), ballKey(.455, "R", [-24, 82, 24], {
  n: [-.35, .2, -.9]
}), ballKey(.51, "R", [-23, 71, 26], {
  n: [-.25, .95, -.25]
}), ballArcKey(.525, [-22.5, 62, 27.5]), ballBounceKey(.647, -19.5, 31), ballKey(.77, "R", [-19, 38, 28], {
  n: [-.2, 1, -.1]
})], {
  face: [[0, "focus"], [.3, "smug"]],
  steps: [createScriptedStep("L", 0, .12, 9, 24, 4, 4), createScriptedStep("R", .13, .29, -9, 26, -4, 7), createScriptedStep("L", .3, .46, 8, 19, 4, 6, 40), createScriptedStep("R", .47, .61, -9, 12, -4, 6)],
  suits: (first, second) => dribbleHelper5(second, "waiter") * (1 - .6 * dribbleHelper2(second)) * dribbleHelper1(first, 1, 1.2, .8) * (.4 + .9 * dribbleHelper4(second) + .6 * dribbleHelper6(first))
});
const dribbleHelper52 = value => finishesHelper160("keyhole:door", value, [keyframe(0, {
  hip: [-2, -13, 2],
  pel: [26, -10, -6],
  sp: [17, -14, -5],
  hd: [-8, 0, 0],
  R: [2, 40, 0, 40],
  L: [44, 40, -18, 60]
}), keyframe(.13, {
  hip: [2 * value, -19, 5],
  pel: [31, 22 * value, 6 * value],
  sp: [21, 14, 6 * value],
  hd: [-16, 0, 0],
  R: [-7, 42, -7, 62],
  L: [-6, 50, -8, 48],
  rf: [10, -20],
  rc: [0, 14]
}, "out"), keyframe(.3, {
  hip: [5 * value, -14, 3],
  pel: [23, 62 * value, 10 * value],
  sp: [14, 6 * value, 7 * value],
  hd: [-10, -26 * value, 0],
  L: value > 0 ? [-26, 62, 0, 22] : [72, 40, -30, 50],
  R: value > 0 ? [36, 34, 0, 40] : [-10, 50, 0, 40],
  lf: [8, -22],
  lc: [3, 0],
  rc: [0, -2]
}), keyframe(.42, {
  hip: [4 * value, -12, 3],
  pel: [21, 78 * value, 7 * value],
  sp: [13, 4 * value, 5 * value],
  hd: [-8, -40 * value, 0],
  L: value > 0 ? [-34, 58, 0, 18] : [80, 34, -34, 44]
}, "out"), keyframe(.56, {
  hip: [1 * value, -9, 3],
  pel: [20, 32 * value, 3 * value],
  sp: [13, 0, 2 * value],
  hd: [-3, -12 * value, 0],
  L: [34, 42, -12, 54],
  rc: [0, 0],
  lc: [0, 2]
}), keyframe(.68, {
  hip: [0, -8, 2],
  pel: [20, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0]
}), keyframe(.72, {})], [ballKey(0, "R", [-21.5, 55, 6], {
  n: [-.7, .75, -.3]
}), ballKey(.09, "R", [-16.5, 39.5, 21.5], {
  n: [-.6, .4, -.8]
}), ballArcKey(.13, [-12.5, 26, 35]), ballBounceKey(.23, -2, 45), finishesHelper158(60 * value, ballArcKey(.33, value > 0 ? [-22.5, 32, 27] : [-12.5, 32, 35])), finishesHelper158(76 * value, ballKey(.43, "R", [-28, 44, 17.5], {
  n: [-.45, .9, -.2]
})), finishesHelper158(58 * value, ballKey(.488, "R", [-24, 47.5, 16], {
  n: [-.5, .85, -.1]
})), finishesHelper158(38 * value, ballKey(.538, "R", [-24, 41.5, 19], {
  n: [-.3, 1, -.2]
})), finishesHelper158(34 * value, ballArcKey(.552, [-23.5, 37.5, 20])), ballBounceKey(.647, -19.5, 27), ballKey(.77, "R", [-19, 36, 26], {
  n: [-.2, 1, -.1]
})], {
  face: [[0, "focus"], [.25, "grit"], [.5, "smug"]],
  steps: value > 0 ? [createScriptedStep("L", 0, .12, 8, 24, 20, 4), createScriptedStep("R", .13, .29, 0, 27, 66, 7), createScriptedStep("L", .3, .45, 13, 8, 74, 6), createScriptedStep("R", .46, .61, -9, 13, 4, 6)] : [createScriptedStep("L", 0, .12, 6, 24, -20, 4), createScriptedStep("R", .13, .29, -12, 20, -62, 7), createScriptedStep("L", .3, .45, -3, 24, -74, 6), createScriptedStep("R", .46, .61, -10, 8, -10, 6)],
  suits: (first, second) => dribbleHelper5(second, "door") * (.35 + 1.1 * first.oppNear) * dribbleHelper1(first, 1.2, 1.1, .5) * (1 - .4 * dribbleHelper2(second))
});
const dribbleResult12 = finishesHelper160("orbit", 1, [keyframe(0, {
  hip: [3, -8, 1],
  pel: [11, -8, 5],
  sp: [5, -20, -2],
  hd: [-2, 6, 0],
  L: [36, 40, -8, 48],
  R: [-8, 28, 0, 40]
}), keyframe(.06, {
  L: [4, 52, -10, 42]
}), keyframe(.11, {
  hip: [6, -5, 5],
  pel: [-2, -12, 8],
  lc: [4, -12],
  rc: [4, -12],
  R: [-24, 44, -27, 39]
}), keyframe(.118, {
  R: [-42, 8, -44, 46]
}), keyframe(.13, {
  sp: [-6, -34, 3],
  hd: [-5, 14, 0],
  L: [-24, 34, -28, 44]
}), keyframe(.19, {
  L: [-40, 40, -47, 49]
}), keyframe(.2, {
  hip: [-3, -5, 5],
  pel: [-1, 6, -6],
  lc: [0, 0],
  R: [-38, 32, -30, 30]
}), keyframe(.22, {
  sp: [-3, 14, -4],
  hd: [-4, 0, 0],
  rc: [2, -6]
}), keyframe(.24, {
  L: [-14, 36, -14, 46]
}), keyframe(.27, {
  R: [-2, 50, -14, 42]
}), keyframe(.31, {
  hip: [-6, -9, 0],
  pel: [11, 12, -9],
  lc: [0, 4],
  rc: [0, 2]
}), keyframe(.325, {
  L: [55, 14, -45, 45]
}), keyframe(.335, {
  sp: [8, 20, -5],
  hd: [-2, -6, 0]
}), keyframe(.375, {
  R: [15, 66, -33, 77]
}), keyframe(.43, {
  hip: [1, -10, 1],
  pel: [17, -6, 2],
  L: [46, 34, -24, 68]
}), keyframe(.455, {
  sp: [12, -8, 0],
  hd: [0, 0, 0]
}), keyframe(.542, {
  R: [2, 40, -28, 58]
}), keyframe(.64, {
  hip: [0, -8, 1],
  pel: [17, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-18.5, 75, -2.5], {
  n: [-.95, .35, .1]
}), ballKey(.065, "R", [-15.5, 67.5, -6], {
  n: [-.85, .15, -.5]
}), ballArcKey(.118, [-9, 54, -16], 1), ballKey(.19, "L", [11.5, 51, -14], {
  m: [.7, 0, -.7]
}), ballKey(.24, "L", [19.5, 52.5, -4.5], {
  m: [.9, .1, -.4]
}), ballKey(.295, "L", [17, 47.5, 13.5], {
  m: [.8, .1, .6]
}), ballArcKey(.325, [9, 47.5, 24.5], 1), ballKey(.375, "R", [-10.5, 43, 26.5], {
  n: [-.75, .5, .45]
}), ballKey(.42, "R", [-20.5, 45.5, 20], {
  n: [-.4, 1, -.1]
}), ...finishesHelper159("R", .42, [22.5, 44.5, 15.5], [22.5, 39, 17], [19.5, 24])], {
  onTheRun: .5,
  face: "grin",
  suits: value => dribbleHelper1(value, 1, 1.1, 1),
  steps: [createScriptedStep("L", .02, .15, 9, 18, 4, 6), createScriptedStep("R", .17, .32, -9, 19, -4, 6), createScriptedStep("L", .34, .49, 8, 16, 4, 6), createScriptedStep("R", .5, .63, -9, 6, -6, 5)]
}, .085);
const dribbleResult13 = finishesHelper160("orbit:hem", 1, [keyframe(0, {
  hip: [1, -14, -1],
  pel: [28, -8, 2],
  sp: [22, -16, 0],
  hd: [2, 6, 0],
  look: .5,
  L: [40, 38, -10, 50],
  R: [6, 30, 0, 30]
}), keyframe(.06, {
  L: [12, 50, -8, 40]
}), keyframe(.12, {
  hip: [3, -21, -4],
  pel: [42, -10, 4],
  sp: [34, -22, 2],
  hd: [4, 8, 0],
  R: [3, 36, -60, 33],
  lc: [0, -4],
  rc: [0, -4]
}), keyframe(.13, {
  L: [-4, 34, -24, 36]
}), keyframe(.19, {
  L: [-10, 26, -9, 36]
}), keyframe(.2, {
  R: [-14, 30, -24, 28]
}), keyframe(.22, {
  hip: [-3, -21, -4],
  pel: [42, 8, -4],
  sp: [34, 20, -2],
  hd: [3, -6, 0],
  lc: [0, 2]
}), keyframe(.24, {
  L: [6, 34, -10, 30]
}), keyframe(.27, {
  R: [10, 46, -6, 38]
}), keyframe(.325, {
  L: [70, 26, -57, 57]
}), keyframe(.33, {
  hip: [-3, -16, 0],
  pel: [29, 8, -4],
  sp: [21, 14, -2],
  hd: [-6, 0, 0],
  look: 1,
  rc: [0, 4]
}), keyframe(.375, {
  R: [21, 51, -16, 72]
}), keyframe(.44, {
  hip: [1, -9, 2],
  pel: [15, -4, 1],
  sp: [8, -8, 0],
  hd: [-4, 0, 0],
  L: [48, 34, -24, 66],
  lc: [2, 4],
  rc: [0, 0]
}, "out"), keyframe(.542, {
  R: [13, 28, -19, 32]
}), keyframe(.64, {
  hip: [0, -8, 1],
  pel: [17, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 2]
})], [ballKey(0, "R", [-19.5, 64, 2], {
  n: [-.8, .6, .1]
}), ballKey(.065, "R", [-20.5, 48, -3], {
  n: [-.85, .35, -.4]
}), ballArcKey(.12, [-12, 36.5, -15], .6), ballKey(.19, "L", [13, 35.5, -14.5], {
  m: [.7, .1, -.7]
}), ballKey(.24, "L", [24.5, 31, -2.5], {
  m: [.9, .3, -.2]
}), ballKey(.295, "L", [21, 29.5, 20], {
  m: [.75, .3, .6]
}), ballArcKey(.325, [10, 33, 29.5], 1), ballKey(.375, "R", [-11.5, 38, 27.5], {
  n: [-.7, .6, .4]
}), ballKey(.42, "R", [-22, 42.5, 23], {
  n: [-.4, 1, -.1]
}), ...finishesHelper159("R", .42, [22, 42, 17], [23, 39.5, 18], [19.5, 24])], {
  face: [[0, "focus"], [.34, "grin"]],
  suits: (first, second) => dribbleHelper5(second, "hem") * dribbleHelper1(first, 1.2, .8, 0) * (1 - second.style.heavy * .6),
  steps: [createScriptedStep("L", .01, .12, 12, 12, 8, 4), createScriptedStep("R", .17, .32, -11, 18, -8, 5), createScriptedStep("L", .34, .49, 8, 17, 4, 6), createScriptedStep("R", .5, .63, -9, 6, -6, 5)]
}, .085);
const dribbleResult14 = finishesHelper160("orbit:over", 1, [keyframe(0, {
  hip: [2, -8, 1],
  pel: [16, -10, 4],
  sp: [9, -18, -3],
  hd: [-2, 6, 0],
  L: [34, 44, -8, 50],
  R: [-6, 32, 0, 40]
}), keyframe(.1, {
  hip: [5, -11, 3],
  pel: [18, -16, 7],
  L: [30, 66, 2, 40]
}), keyframe(.12, {
  sp: [13, -36, -8],
  hd: [-4, 20, 0],
  R: [-44, 12, -46, 46],
  rc: [0, -14],
  lc: [4, 4]
}), keyframe(.165, {
  R: [-35, 37, -34, 43]
}), keyframe(.2, {
  hip: [0, -7, 1],
  pel: [16, 0, -4],
  sp: [12, -12, -12],
  hd: [-12, 26, -6],
  R: [-32, 26, -40, 92],
  rf: [8, -22],
  rc: [8, -10],
  lc: [-5, 0],
  L: [38, 82, 6, 30]
}, "out"), keyframe(.3, {
  hip: [-3, -6, 3],
  pel: [10, 10, -4],
  sp: [0, 12, -2],
  hd: [-26, 10, 4],
  R: [44, 38, 0, 58],
  L: [30, 66, 0, 40],
  lc: [2, 0],
  rc: [2, 4],
  rw: [40, -20, 0]
}), keyframe(.385, {
  R: [41, 49, 13, 116]
}), keyframe(.43, {
  hip: [-1, -9, 2],
  pel: [17, 2, -2],
  sp: [9, 4, 0],
  hd: [-10, 0, 2],
  L: [40, 40, -16, 60],
  lc: [0, 2],
  rc: [0, 2]
}), keyframe(.542, {
  R: [13, 26, 2, 41]
}), keyframe(.64, {
  hip: [0, -8, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-19.5, 62, 1], {
  n: [-.8, .6, .1]
}), ballKey(.06, "R", [-20.5, 55, -6], {
  n: [-.8, .1, -.6]
}), ballKey(.115, "R", [-13, 53, -19], {
  n: [-.45, -.4, -.8]
}), ballKey(.145, "R", [-9, 57, -23.5], {
  n: [-.25, -.85, -.4]
}), ballArcKey(.165, [-7, 63, -25.5], .6), ballArcKey(.265, [13, 106, -7], .6), ballKey(.385, "R", [-5, 74, 25], {
  n: [-.5, .45, .75]
}), ballKey(.42, "R", [-14, 63, 26.5], {
  n: [-.5, .8, .4]
}), ...finishesHelper159("R", .42, [18.5, 46.5, 27], [21, 41, 22.5], [20, 24])], {
  onTheRun: .7,
  face: [[0, "smug"], [.3, "grin"]],
  suits: (first, second) => dribbleHelper5(second, "over") * dribbleHelper1(first, .9, 1.1, 1.5) * (.2 + dribbleHelper3(second) * .6 + dribbleHelper4(second) * .6),
  steps: [createScriptedStep("L", .02, .15, 9, 18, 4, 6), createScriptedStep("R", .17, .32, -9, 19, -4, 6), createScriptedStep("L", .34, .49, 8, 16, 4, 6), createScriptedStep("R", .5, .63, -9, 6, -6, 5)]
});
const dribbleHelper53 = value => finishesHelper160("snatch", value, [keyframe(0, {
  hip: [0, -14, 8],
  pel: [32, -12, -4],
  sp: [19, -10, 0],
  hd: [-10, 0, 0],
  L: [22, 46, 0, 44],
  R: [58, 20, 0, 22]
}), keyframe(.062, {
  R: [42, 12, 0, 85]
}), keyframe(.09, {
  hip: [0, -17, 7],
  pel: [34, -8, -2],
  sp: [21, -4, 0],
  hd: [-14, 0, 0],
  R: [40, 24, 0, 28]
}, "hit"), keyframe(.23, {
  hip: [3 * value, -16, -10],
  pel: [31, 18, 5 * value],
  sp: [17, 20, 4],
  hd: [-15, -8, 0],
  L: [-15, 43, 1, 80],
  R: [58, 42, -8, 36],
  rw: [40, -20, 0],
  rf: [8, -24],
  lc: [0, -6],
  rc: [2, 6]
}, "out"), keyframe(.36, {
  hip: [1 * value, -12, -7],
  pel: [19, 10, 2],
  sp: [10, 8, 0],
  hd: [-5, 0, 0],
  L: [16, 34, 0, 44],
  R: [40, 32, -20, 62],
  lc: [0, 0],
  rc: [0, 2]
}, "out"), keyframe(.5, {
  hip: [0, -7, -2],
  pel: [12, 4, 0],
  sp: [8, 2, 0],
  hd: [0, 0, 0]
}), keyframe(.54, {
  L: [1, 54, -27, 96]
}), keyframe(.62, {})], [ballKey(0, "R", [-16.5, 46, 30.5], {
  n: [-.35, .8, .5]
}), ballArcKey(.062, [-5.5, 34.5, 38]), ballBounceKey(.132, 22, 1.5), ballKey(.22, "L", [29, 39, -6], {
  m: [.7, .45, -.55]
}), ballKey(.29, "L", [24.5, 42.5, -.5], {
  m: [.7, .7, -.1]
}), ballKey(.345, "L", [23, 36, 12], {
  m: [.3, 1, -.2]
}), ballArcKey(.36, [24, 32, 14]), ballBounceKey(.437, 23, 16), ballKey(.54, "L", [22, 41.5, 12], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 39, 13])], {
  planted: true,
  face: [[0, "grit"], [.24, "smug"]],
  suits: value2 => .7 + .7 * value2.oppNear,
  steps: [createScriptedStep("L", 0, .065, 9, 22, 4, 3), createScriptedStep("R", 0, .05, -11, -10, -18, 2), createScriptedStep("R", .1, .28, -13, -24, -14, 8, 20), createScriptedStep("L", .12, .32, 12, -12, 8, 9, 20), createScriptedStep("R", .36, .5, -12, -6, -10, 4), createScriptedStep("L", .42, .57, 10, 6, 6, 4)]
});
const dribbleHelper54 = value => finishesHelper160("snatch:drawer", value, [keyframe(0, {
  hip: [-2, -11, 7],
  pel: [24, 14, -6],
  sp: [15, 18, -6],
  hd: [-7, -6, 0],
  L: [20, 54, 0, 40],
  R: [50, 34, 0, 14],
  rc: [0, 12]
}), keyframe(.085, {
  hip: [0, -12, 5],
  pel: [18, 8, -2],
  sp: [9, -14, -2],
  hd: [-7, 0, 0],
  L: [36, 60, 0, 34],
  R: [-9, 55, -54, 48],
  rc: [0, -12]
}), keyframe(.21, {
  hip: [4 * value, -8, -9],
  pel: [2, 12, 7 * value],
  sp: [-5, 14, 6 * value],
  hd: [-3, 6, 4 * value],
  L: [-20, 19, 15, 68],
  R: [-34, 26, -24, 56],
  rf: [30, 0],
  lc: [6, -4],
  rc: [6, -8]
}, "out"), keyframe(.34, {
  hip: [2 * value, -14, -7],
  pel: [17, 8, 4 * value],
  sp: [9, 6, 3 * value],
  hd: [-6, 4, 2 * value],
  L: [22, 34, 0, 44],
  R: [24, 38, -8, 54],
  lc: [0, 0],
  rc: [0, 0]
}, "hit"), keyframe(.5, {
  hip: [0, -7, -2],
  pel: [11, 2, 0],
  sp: [7, 0, 0],
  hd: [0, 0, 0],
  R: [34, 30, -18, 62]
}), keyframe(.54, {
  L: [-6, 36, -3, 96]
}), keyframe(.62, {})], [ballKey(0, "R", [-24, 42, 26.5], {
  n: [-.5, .8, .3]
}), ballKey(.05, "R", [-28.5, 39, 16.5], {
  n: [-.65, .35, .65]
}), ballArcKey(.082, [-20, 35, -16]), ballBounceKey(.132, -2, -26.5), ballKey(.22, "L", [20, 43, -17.5], {
  m: [.75, .45, -.5]
}), ballKey(.29, "L", [27, 47, 3], {
  m: [.75, .65, 0]
}), ballKey(.345, "L", [24, 38, 11], {
  m: [.3, 1, -.2]
}), ballArcKey(.36, [24.5, 33, 12]), ballBounceKey(.437, 25.5, 14), ballKey(.54, "L", [22.5, 43, 12], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 40, 13])], {
  planted: true,
  face: [[0, "smug"], [.24, "grin"]],
  steps: [createScriptedStep("L", 0, .065, 9, 20, 4, 3), createScriptedStep("R", 0, .05, -11, -8, -18, 2), createScriptedStep("R", .1, .27, -14, -22, -20, 9, 20), createScriptedStep("L", .13, .33, 14, -9, 8, 10, 20), createScriptedStep("R", .37, .51, -12, -5, -10, 4), createScriptedStep("L", .43, .58, 10, 6, 6, 4)],
  suits: (first, second) => dribbleHelper5(second, "drawer") * (1 - .7 * dribbleHelper2(second)) * (.5 + .7 * dribbleHelper4(second) + .5 * dribbleHelper6(first))
});
const dribbleHelper55 = value => finishesHelper160("snatch:bull", value, [keyframe(0, {
  hip: [-2 * value, -8, 6],
  pel: [15, -16, -5 * value],
  sp: [7, -14, -4 * value],
  hd: [-4, 8, 0],
  L: [30, 62, 0, 30],
  R: [46, 30, 0, 26]
}), keyframe(.062, {
  R: [36, 20, 0, 56]
}), keyframe(.1, {
  hip: [1 * value, -9, 4],
  pel: [8, -4, 2 * value],
  sp: [0, 6, 2 * value],
  hd: [-6, 0, 0],
  R: [60, 60, 0, 14]
}), keyframe(.22, {
  hip: [5 * value, 0, -4],
  pel: [-9, 20, 8 * value],
  sp: [-13, 18, 5 * value],
  hd: [6, -16, -4 * value],
  L: [-16, 48, 8, 34],
  R: [116, 56, 8, 18],
  rw: [40, -24, 0],
  rf: [6, -26],
  rc: [12, -4],
  lc: [5, -6]
}, "out"), keyframe(.36, {
  hip: [4 * value, -3, -5],
  pel: [-3, 22, 6 * value],
  sp: [-9, 14, 4 * value],
  hd: [4, -14, -2 * value],
  L: [0, 38, 0, 40],
  R: [88, 80, 8, 20],
  rc: [8, -2]
}), keyframe(.5, {
  hip: [1 * value, -6, -2],
  pel: [8, 8, 2 * value],
  sp: [2, 4, 0],
  hd: [0, 0, 0],
  R: [44, 40, -12, 54],
  rw: [30, -10, 0],
  rf: [16, -14],
  rc: [0, 2],
  lc: [0, 0]
}), keyframe(.54, {
  L: [4, 36, -12, 76]
}), keyframe(.62, {})], [ballKey(0, "R", [-22.5, 60, 28], {
  n: [-.4, .9, .2]
}), ballArcKey(.062, [-19, 52, 35.5]), ballBounceKey(.132, 12.5, 21), ballKey(.22, "L", [26.5, 52.5, -3], {
  m: [.7, .6, -.4]
}), ballKey(.29, "L", [27.5, 58.5, -10], {
  m: [.75, .6, -.2]
}), ballKey(.345, "L", [25.5, 51, 0], {
  m: [.4, .95, -.2]
}), ballArcKey(.36, [25.5, 44.5, 3.5]), ballBounceKey(.437, 25, 14), ballKey(.54, "L", [23, 45.5, 12], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 42, 13])], {
  planted: true,
  face: [[0, "focus"], [.16, "smug"]],
  steps: [createScriptedStep("L", 0, .065, 8, 17, 4, 3), createScriptedStep("R", 0, .05, -9, -6, -14, 2), createScriptedStep("R", .1, .27, -7, -14, -18, 7, 40), createScriptedStep("L", .13, .33, 8, -8, 6, 8, 40), createScriptedStep("R", .37, .51, -10, -5, -10, 4), createScriptedStep("L", .43, .58, 10, 5, 6, 4)],
  suits: (first, second) => dribbleHelper5(second, "bull") * (1 - .6 * dribbleHelper2(second)) * (.4 + .9 * dribbleHelper4(second) + .6 * dribbleHelper6(first))
});
const dribbleHelper56 = value => finishesHelper160("snatch:cat", value, [keyframe(0, {
  hip: [0, -15, 7],
  pel: [33, 0, 0],
  sp: [20, -6, 0],
  hd: [-12, 0, 0],
  L: [36, 40, 0, 54],
  R: [54, 24, 0, 26]
}), keyframe(.06, {
  R: [40, 14, 0, 66]
}), keyframe(.095, {
  hip: [0, -21, 5],
  pel: [37, 4, 0],
  sp: [24, 4, 0],
  hd: [-18, 0, 0],
  R: [34, 44, 0, 24],
  L: [20, 52, 0, 40],
  lc: [-3, 4],
  rc: [-3, 4]
}, "hit"), keyframe(.2, {
  hip: [1 * value, -2, -9],
  pel: [16, 8, 3 * value],
  sp: [6, 10, 0],
  hd: [-8, 0, 0],
  L: [-4, 62, 0, 42],
  R: [54, 92, 12, 14],
  rw: [30, -20, 0],
  rf: [6, -26],
  lc: [8, -2],
  rc: [10, 2]
}, "out"), keyframe(.31, {
  hip: [2 * value, -22, -8],
  pel: [34, 12, 4 * value],
  sp: [20, 10, 0],
  hd: [-18, 0, 0],
  L: [-10, 48, 0, 56],
  R: [52, 62, -4, 22],
  lc: [-3, 2],
  rc: [-3, 4]
}, "hit"), keyframe(.42, {
  hip: [1 * value, -14, -5],
  pel: [22, 8, 2 * value],
  sp: [12, 6, 0],
  hd: [-6, 0, 0],
  L: [14, 36, 0, 50],
  R: [42, 34, -16, 60],
  lc: [0, 0],
  rc: [0, 2]
}, "out"), keyframe(.54, {
  hip: [0, -8, -2],
  pel: [14, 3, 0],
  sp: [9, 2, 0],
  hd: [0, 0, 0],
  L: [2, 44, -14, 84]
}), keyframe(.62, {})], [ballKey(0, "R", [-19, 50, 31], {
  n: [-.35, .85, .4]
}), ballArcKey(.06, [-12.5, 37, 37]), ballBounceKey(.132, 7, 29), ballKey(.22, "L", [21, 45, 32], {
  m: [.7, .4, .6]
}), ballKey(.255, "L", [31, 47, 23], {
  m: [.8, .45, .4]
}), ballKey(.3, "L", [34, 46, 12], {
  m: [.85, .5, .1]
}), ballKey(.345, "L", [32, 40, 9], {
  m: [.4, .95, -.1]
}), ballArcKey(.36, [31.5, 35, 10]), ballBounceKey(.437, 29, 14), ballKey(.54, "L", [23, 40, 13], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 39, 13])], {
  planted: true,
  beats: [.31],
  face: [[0, "grit"], [.32, "grin"]],
  steps: [createScriptedStep("L", 0, .06, 11, 14, 8, 3), createScriptedStep("R", 0, .055, -11, 8, -10, 3), createScriptedStep("L", .105, .3, 16, -10, 12, 15, 22), createScriptedStep("R", .11, .31, -16, -15, -16, 15, 22), createScriptedStep("R", .38, .51, -12, -6, -10, 4), createScriptedStep("L", .44, .58, 10, 5, 6, 4)],
  suits: (first, second) => dribbleHelper5(second, "cat") * (.35 + .9 * second.style.bounce) * (1 - .6 * second.style.heavy) * (1 - .6 * first.tired) * (.8 + .4 * first.oppNear)
});
const dribbleTable13 = [dribbleHelper42, dribbleHelper43, dribbleHelper44, dribbleHelper45];
const dribbleTable14 = [buildDoubleCrossPose, dribbleHelper46, dribbleHelper47];
const dribbleTable15 = [dribbleHelper48, dribbleHelper49, dribbleHelper50, dribbleHelper51, dribbleHelper52];
const dribbleTable16 = [dribbleResult12, dribbleResult13, dribbleResult14];
const dribbleTable17 = [dribbleHelper53, dribbleHelper54, dribbleHelper55, dribbleHelper56];
const dribbleResult15 = Object.fromEntries(tricks.map(record => [record.id, record]));
const dribbleTable18 = [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll];
const dribbleHelper57 = value => motionClamp(value * .42, .066, .1);
const dribbleHelper58 = (record, second) => ({
  ...retimeTake(record.id, second, !!record.flip),
  wide: record.wide
});
const dribbleHelper59 = (value, value2, value3, value4, value5) => {
  const value6 = value === "L" ? 1 : -1;
  const apply = (x, y, z) => value === "L" ? {
    m: [x, y, z]
  } : {
    n: [-x, y, z]
  };
  return [ballKey(value2, value, value3, apply(.6, .8, -.15)), ballKey(value2 + .05, value, [value3[0] + (value4[0] - value3[0]) * .4 + value6, value3[1] + 2, value3[2] + (value4[2] - value3[2]) * .4], apply(.4, .95, -.1)), ballKey(value2 + .104, value, value4, apply(.2, 1, -.1)), ballArcKey(value2 + .12, [value4[0], value4[1] - 4, value4[2]]), ballBounceKey(value2 + .217, value5[0], value5[1]), ballKey(value2 + .34, value, [value5[0], value4[1] + 2, value5[1] - 1], apply(.2, 1, -.1))];
};
function dribbleHelper60(value, value2, entry, take, value3, value4) {
  const value5 = dribbleResult15[value];
  const value6 = value2 < 0 ? entry.away ?? 1 : 1;
  const {
    was
  } = finishesHelper154(value);
  const {
    shape
  } = entry;
  return {
    clip: recordedClip(`${value}${value2 < 0 ? "-" : ""}:${entry.name}`, value5.dur, take, {
      own: dribbleTable18,
      shape: shape && ((first, second) => shape(first, was(second))),
      over: entry.over,
      base: {
        rf: [18, -14],
        lf: [18, -16],
        look: .8
      },
      keys: entry.keys ?? value4
    }),
    take,
    track: compileBallPath(value3, entry.early ?? .12),
    live: .3,
    rise: 8,
    vary: {
      pose: .25,
      time: .4,
      ball: .4
    },
    face: "focus",
    suits: (first, second) => value6 * entry.suits(first, second),
    ...entry.o
  };
}
// Align the recording's release and catch with a bounce at 60% of swapAt and a left-hand catch at swapAt, clamping the default lead-in and follow-through rates to 0.9–1.3.
function buildHandSwapTrickFromTake(trickId, exitSign, variant) {
  const trick = dribbleResult15[trickId];
  const swapSeconds = trick.swapAt;
  const bounceSeconds = swapSeconds * .6;
  const releaseSeconds = bounceSeconds - dribbleHelper57(bounceSeconds);
  const durationSeconds = trick.dur;
  const transferRate = (variant.have - variant.go) / (swapSeconds - releaseSeconds);
  const leadInRate = variant.pre ?? motionClamp(transferRate, .9, 1.3);
  const followThroughRate = variant.post ?? motionClamp(transferRate, .9, 1.3);
  return dribbleHelper60(trickId, exitSign, variant, dribbleHelper58(variant, [[variant.go - releaseSeconds * leadInRate, 0], [variant.go, releaseSeconds], [variant.have, swapSeconds], [variant.have + (durationSeconds - swapSeconds) * followThroughRate, durationSeconds]]), [...(variant.via ? variant.via.map(([item, item2]) => ballKey(finishesHelper154(trickId)(item), "R", item2, {
    n: [-.7, .7, 0]
  })) : [heldBallKey(0, "r")]), ballArcKey(releaseSeconds, variant.out), ballBounceKey(bounceSeconds, variant.floor[0], variant.floor[1]), ...dribbleHelper59("L", swapSeconds, variant.in, variant.push, variant.next)], [keyframe(0, {
    rw: [0, -14, 0],
    lw: [0, 6, 0]
  }), keyframe(releaseSeconds, {
    rw: [0, 26, 0],
    rf: [26, -6]
  }, "out"), keyframe(swapSeconds - .03, {
    lw: [0, -22, 0],
    lf: [12, -20]
  }), keyframe(swapSeconds + .02, {
    rw: [0, 34, 0]
  }), keyframe(swapSeconds + .05, {
    lw: [0, -24, 0]
  }), keyframe(swapSeconds + .12, {
    lw: [0, 22, 0],
    lf: [24, -10]
  }, "out"), keyframe(Math.max(durationSeconds, swapSeconds + .13), {
    rw: [0, 8, 0],
    lw: [0, 0, 0]
  })]);
}
function dribbleHelper61(x, y, items) {
  const dur = dribbleResult15[x].dur;
  const [value, value2] = finishesHelper153(x);
  const value3 = value - dribbleHelper57(value);
  const [at, at2, at3, at4] = items.at;
  const value4 = motionClamp((at2[0] - at[0]) / (at2[1] - at[1]), .9, 1.15);
  const value5 = motionClamp((at4[0] - at3[0]) / (at4[1] - at3[1]), .95, 1.1);
  return dribbleHelper60(x, y, items, dribbleHelper58(items, [[at2[0] - value3 * value4, 0], [at2[0], value3], [at3[0], value2], [at3[0] + (dur - value2) * value5, dur]]), [heldBallKey(0, "r"), ballArcKey(value3, items.out), ballBounceKey(value, items.floor[0], items.floor[1]), ...dribbleHelper59("R", value2, items.in, items.push, items.next)], [keyframe(0, {
    rw: [0, -22, 0],
    lw: [0, 0, 0]
  }), keyframe(value3 - .04, {
    rw: [0, -14, 0]
  }), keyframe(value3 + .01, {
    rw: [0, 28, 0],
    rf: [26, -6]
  }, "out"), keyframe(value2 - .03, {
    rw: [0, -22, 0],
    rf: [14, -18]
  }), keyframe(value2 + .05, {
    rw: [0, -20, 0]
  }), keyframe(value2 + .12, {
    rw: [0, 24, 0]
  }, "out"), keyframe(Math.max(dur, value2 + .13), {
    rw: [0, 0, 0]
  })]);
}
const dribbleHelper62 = (x, y, values, w) => {
  const callback = finishesHelper154(x);
  const value = values.length - 1;
  const [value2, value3] = values[value - 1];
  const [value4, value5] = values[value];
  return retimeTake(y, values.map(([item, item2], index) => index < value ? [item, callback(item2)] : [value2 + (callback(value5) - callback(value3)) * motionClamp((value4 - value2) / (value5 - value3), .95, 1.1), callback(value5)]), !!w);
};
// Retime the recorded double cross, its two releases and the wrist keys together so the right hand recovers the ball at 0.350 seconds before the next dribble.
function buildDoubleCrossFromTake(trickId, exitSign, variant) {
  const toActionSeconds = finishesHelper154(trickId);
  return dribbleHelper60(trickId, exitSign, variant, {
    ...dribbleHelper62(trickId, variant.id, variant.at, variant.flip),
    wide: variant.wide
  }, finishesHelper155(trickId, [heldBallKey(0, "r"), ballArcKey(.034, variant.out), ballBounceKey(.09, variant.floor[0], variant.floor[1]), ballKey(.15, "L", variant.in, {
    m: [.8, .6, -.2]
  }), ballKey(.195, "L", variant.push, {
    m: [.7, .8, -.1]
  }), ballArcKey(.224, [variant.push[0] - 2, variant.push[1] - 4, variant.push[2]]), ballBounceKey(.28, variant.next[0], variant.next[1]), ballKey(.28 + .065, "R", variant.home, {
    n: [-.8, .6, -.2]
  }), ...dribbleHelper59("R", .48, variant.last, [variant.last[0], variant.last[1] + 1, variant.last[2]], variant.then)]), [keyframe(0, {
    rw: [0, -14, 0],
    lw: [0, 4, 0]
  }), keyframe(.034, {
    rw: [0, 26, 0],
    rf: [26, -6]
  }, "out"), keyframe(.13, {
    lw: [0, -22, 0],
    lf: [12, -20]
  }), keyframe(.17, {
    rw: [0, 24, 0],
    lw: [0, -20, 0]
  }), keyframe(.224 + .01, {
    lw: [0, 28, 0],
    lf: [26, -8]
  }, "out"), keyframe(.28 + .03, {
    rw: [0, -22, 0],
    rf: [14, -18]
  }), keyframe(.48 + .05, {
    rw: [0, -20, 0],
    lw: [0, 8, 0]
  }), keyframe(.48 + .12, {
    rw: [0, 24, 0]
  }, "out"), keyframe(.66, {
    rw: [0, 4, 0],
    lw: [0, 0, 0]
  })].map(item => ({
    ...item,
    t: toActionSeconds(item.t)
  })));
}
// Layer authored arms over a recording for moves such as Halo, retime the ball keys and convert action seconds back to authored time for pose adjustments.
function buildTrickWithAuthoredArms(trickId, exitSign, variant) {
  const take = {
    ...dribbleHelper62(trickId, variant.id, variant.at, variant.flip),
    wide: variant.wide
  };
  const directionWeight = exitSign < 0 ? variant.away ?? 1 : 1;
  const {
    was: toAuthoredSeconds
  } = finishesHelper154(trickId);
  const {
    shape: shapePose
  } = variant;
  return {
    clip: recordedClip(`${trickId}${exitSign < 0 ? "-" : ""}:${variant.name}`, dribbleResult15[trickId].dur, take, {
      base: {
        look: .8
      },
      over: {
        clip: variant.arms.clip,
        mask: {
          L: 1,
          R: 1
        }
      },
      shape: shapePose && ((first, second) => shapePose(first, toAuthoredSeconds(second)))
    }),
    take,
    track: compileBallPath(finishesHelper155(trickId, variant.ball), variant.early ?? .085),
    live: .3,
    rise: 8,
    vary: {
      pose: .25,
      time: .4,
      ball: .4
    },
    face: "grin",
    suits: (first, second) => directionWeight * variant.suits(first, second),
    ...variant.o
  };
}
const dribbleHelper63 = value => (first, second) => {
  const value2 = motionSmoothstep(value.when[0], value.when[1], second) * (1 - motionSmoothstep(value.when[2], value.when[3], second));
  const ratio = (value.when[1] + value.when[2]) / 2;
  const value3 = motionSmoothstep(ratio - .07, ratio + .07, second) * 2 - 1;
  first[hipY] -= value.low * value2;
  if (value.bow) {
    first[pelvisPitch] += value.bow * .55 * value2;
    first[spinePitch] += value.bow * .45 * value2;
    first[headPitch] -= value.bow * .85 * value2;
  }
  if (value.tilt) {
    first[pelvisRoll] += value.tilt * .6 * value3 * value2;
    first[spineRoll] += value.tilt * .4 * value3 * value2;
  }
  if (value.turn) {
    first[spineYaw] *= 1 + value.turn * value2;
  }
  if (value.fling) {
    first[leftArm + shoulderSpread] += value.fling * value2 * (1 - motionSmoothstep(ratio - .1, ratio, second));
    first[rightArm + shoulderSpread] += value.fling * value2 * motionSmoothstep(ratio, ratio + .12, second);
    first[rightArm + elbowBend] *= 1 - .5 * value2 * motionSmoothstep(ratio, ratio + .12, second);
  }
};
const dribbleHelper64 = value => 1 - motionSmoothstep(1.8, 3.4, value.speed);
const dribbleHelper65 = value => motionSmoothstep(1.4, 3, value.speed);
const dribbleHelper66 = value => 1 - .7 * motionSmoothstep(3, 4.8, value.speed);
const dribbleHelper67 = value => motionSmoothstep(45, 80, value.def.stats.handle);
const dribbleLimit1 = 7;
const dribbleHelper68 = value => Math.max(motionSmoothstep(2.2, 3.8, value.chain), motionSmoothstep(.75, .95, value.fire));
const dribbleHelper69 = (first, second = 1) => (first2, second2) => dribbleLimit1 * 5 * second * dribbleHelper5(second2, first) * dribbleHelper68(first2);
const dribbleHelper70 = (first, second = 1) => (first2, second2) => dribbleLimit1 * second * dribbleHelper5(second2, first) * (.06 + .94 * dribbleHelper64(first2));
const dribbleHelper71 = (first, second = 1) => (first2, second2) => dribbleLimit1 * second * dribbleHelper5(second2, first) * (.12 + .88 * dribbleHelper65(first2));
const dribbleHelper72 = (first, second) => {
  const value = motionSmoothstep(0, .2, second) * (1 - motionSmoothstep(.46, .8, second));
  const value2 = motionSmoothstep(0, .14, second) * (1 - motionSmoothstep(.3, .42, second));
  first[hipY] -= 13 * value;
  first[pelvisPitch] += 7 * value;
  first[spinePitch] += 5 * value;
  first[headPitch] -= 12 * value;
  first[leftArm + shoulderSpread] += 34 * value * (1 - motionSmoothstep(.42, .56, second));
  first[leftArm + elbowBend] *= 1 - .6 * value * (1 - motionSmoothstep(.42, .56, second));
  first[rightArm + shoulderSpread] += 26 * value2;
  first[rightArm + elbowBend] *= 1 - .75 * value2;
};
const dribbleSettings3 = {
  cross: [{
    name: "realSnap",
    id: "h_snap",
    go: 37.83,
    have: 37.95,
    out: [-18, 36.3, 12.6],
    floor: [1.3, 33.3],
    in: [20.7, 28, 21],
    push: [21.9, 31, 22.2],
    next: [24, 23],
    suits: dribbleHelper70("c snap")
  }, {
    name: "realQuick",
    id: "h_quick",
    go: 39.57,
    have: 39.69,
    out: [-24.5, 35.5, 16],
    floor: [1, 28],
    in: [18.5, 23.3, 30.2],
    push: [23.5, 31, 20.5],
    next: [24.1, 27.7],
    suits: (first, second) => dribbleHelper70("c quick")(first, second) * (.4 + dribbleHelper67(second))
  }, {
    name: "realLow",
    id: "h_low",
    go: 10.96,
    have: 11.08,
    out: [-21, 35.2, 15.8],
    floor: [-14.3, 37],
    in: [5, 32, 33.8],
    push: [13, 32, 29],
    next: [19.3, 27],
    suits: dribbleHelper70("c low")
  }, {
    name: "realFlow",
    id: "h_flow",
    go: 7.62,
    have: 7.76,
    flip: true,
    out: [-19.5, 38.3, 15.8],
    floor: [-12.2, 31],
    in: [9.5, 29, 29],
    push: [14.3, 33, 32.3],
    next: [27, 28.5],
    suits: dribbleHelper70("c flow")
  }, {
    name: "realWide",
    id: "h_wide",
    go: 13.36,
    have: 13.52,
    flip: true,
    out: [-20.5, 34, 15],
    floor: [1.8, 36.3],
    in: [17.8, 36, 35],
    push: [26, 35, 31],
    next: [28, 29],
    suits: dribbleHelper70("c wide")
  }, {
    name: "realCarve",
    id: "h_carve",
    go: .54,
    have: .67,
    out: [-15, 36, 20],
    floor: [4, 28.2],
    in: [22, 30, 19],
    push: [29, 33, 13],
    next: [31, 20.5],
    suits: dribbleHelper71("c carve"),
    away: .3
  }, {
    name: "realHang",
    id: "h_hang",
    go: .64,
    have: .78,
    out: [-13.4, 33, 18.7],
    floor: [9.7, 21.5],
    in: [26, 28.5, 17.5],
    push: [29.5, 31, 6.5],
    next: [28, 18.7],
    suits: dribbleHelper71("c hang"),
    away: .3
  }, {
    name: "realDart",
    id: "h_dart",
    go: .51,
    have: .65,
    flip: true,
    out: [-16, 35, 18],
    floor: [4, 22],
    in: [24, 28.5, 12.5],
    push: [33, 29.2, 11],
    next: [30, 19.8],
    suits: dribbleHelper71("c dart"),
    away: .3
  }, {
    name: "realSlash",
    id: "h_slash",
    go: .13,
    have: .27,
    flip: true,
    out: [-24, 36, 14],
    floor: [0, 18],
    in: [26, 38, 20],
    push: [24, 33, 24],
    next: [26, 23],
    suits: dribbleHelper71("c slash"),
    away: .6
  }],
  legs: [{
    name: "realUnder",
    id: "h_under",
    go: 8.93,
    have: 9.08,
    out: [-17.6, 40.8, 17],
    floor: [4.5, 12.2],
    in: [13.8, 26.1, -4.4],
    push: [31.7, 38.7, -6.7],
    next: [23.5, 16.3],
    suits: value => dribbleLimit1 * dribbleHelper66(value)
  }, {
    name: "realSplit",
    id: "h_split",
    go: 12.72,
    have: 12.9,
    out: [-20.3, 47.2, 8.2],
    floor: [7, 13],
    in: [18.5, 32.4, -6.4],
    push: [21.3, 28, -11.5],
    next: [11.4, 21.6],
    suits: value => dribbleLimit1 * dribbleHelper66(value)
  }, {
    name: "realThread",
    id: "h_thread",
    go: 5.74,
    have: 5.91,
    out: [-11.4, 38.6, 8.7],
    floor: [1.3, 3.2],
    in: [18.7, 38.1, -9.8],
    push: [28.5, 36.5, -17.4],
    next: [17.3, 11.7],
    suits: value => dribbleLimit1 * dribbleHelper66(value)
  }, {
    name: "realStep",
    id: "h_step",
    go: 27.98,
    have: 28.14,
    out: [-25, 35, 13.7],
    floor: [16.2, 8.7],
    in: [22, 31, -6],
    push: [23, 35, -8],
    next: [28, 12],
    suits: value => dribbleLimit1 * dribbleHelper66(value)
  }],
  back: [{
    name: "realTuck",
    id: "h_tuck",
    go: 22.87,
    have: 22.99,
    out: [-19, 40, -8],
    floor: [2, -20],
    in: [20, 29, -15],
    push: [30, 34, -4],
    next: [27, 12],
    via: [[0, [-24, 38, 8]], [.045, [-22, 38, 0]]],
    suits: value => dribbleLimit1 * dribbleHelper66(value),
    early: .1
  }, {
    name: "realWrap",
    id: "h_wrap",
    go: 20.6,
    have: 20.75,
    via: [[0, [-24, 38, 8]], [.045, [-21.5, 38, 0]]],
    out: [-22, 37.2, -7.2],
    floor: [2.4, -21.3],
    in: [27.6, 36.9, -14],
    push: [32, 34, -10],
    next: [28.3, 10.5],
    suits: value => dribbleLimit1 * dribbleHelper66(value),
    early: .1
  }],
  spin: [{
    name: "realA",
    id: "h_spinA",
    go: .33,
    have: .6,
    pre: 1.12,
    post: 1.12,
    out: [12, 36, -25],
    floor: [12, -28],
    in: [11.8, 35, -29.2],
    push: [28, 46, -18],
    next: [35, 11],
    suits: () => .7 * dribbleLimit1
  }, {
    name: "realB",
    id: "h_spinB",
    go: .4,
    have: .66,
    pre: 1.12,
    post: 1.12,
    out: [26, 44, 0],
    floor: [18, -4.5],
    in: [19.8, 47.4, .8],
    push: [30, 46, 6],
    next: [24.5, 17],
    suits: () => dribbleLimit1
  }, {
    name: "realC",
    id: "h_spinC",
    go: .42,
    have: .7,
    flip: true,
    pre: 1.12,
    post: 1.12,
    out: [24, 58, -20],
    floor: [20, -20],
    in: [17.8, 44, -22],
    push: [20, 40, 0],
    next: [22, 12],
    suits: () => dribbleLimit1
  }, {
    name: "realDeep",
    id: "h_spinB",
    go: .4,
    have: .66,
    pre: 1.12,
    post: 1.02,
    wide: 1.15,
    out: [27, 37, 0],
    floor: [20, -4],
    in: [21, 40, 2],
    push: [31, 40, 8],
    next: [28, 17],
    shape: dribbleHelper63({
      low: 6,
      bow: 6,
      fling: 26,
      when: [0, .14, .42, .62]
    }),
    suits: () => dribbleLimit1
  }, {
    name: "realTall",
    id: "h_spinC",
    go: .42,
    have: .7,
    flip: true,
    pre: 1.08,
    post: .98,
    out: [24, 60, -20],
    floor: [20, -20],
    in: [18, 48, -20],
    push: [21, 45, 0],
    next: [24, 13],
    shape: dribbleHelper63({
      low: -4,
      bow: -7,
      fling: 14,
      when: [0, .14, .42, .62]
    }),
    suits: (first, second) => dribbleLimit1 * (.5 + .6 * motionSmoothstep(.8, 1.2, second.style.flair)) * (1 - .5 * first.oppNear)
  }],
  roulette: [{
    name: "realA",
    id: "h_spinA",
    go: .33,
    have: .6,
    pre: .95,
    post: 1.05,
    wide: 1.25,
    out: [17.5, 22, -26.7],
    floor: [18, -29],
    in: [18.8, 24, -27.2],
    push: [38, 50, -20],
    next: [40, 6],
    shape: dribbleHelper72,
    suits: () => dribbleLimit1
  }, {
    name: "realB",
    id: "h_spinB",
    go: .4,
    have: .66,
    pre: .95,
    post: 1.05,
    wide: 1.25,
    out: [40.8, 34.5, 0],
    floor: [31, 2],
    in: [26, 33, 7],
    push: [32, 44, 18],
    next: [28, 24],
    shape: dribbleHelper72,
    suits: () => dribbleLimit1
  }, {
    name: "realC",
    id: "h_spinC",
    go: .42,
    have: .7,
    flip: true,
    pre: .95,
    post: 1.05,
    wide: 1.25,
    out: [26.7, 41, -32],
    floor: [24, -28],
    in: [18, 33, -22],
    push: [19, 35, 0],
    next: [21, 16],
    shape: dribbleHelper72,
    suits: () => dribbleLimit1
  }],
  snatch: [{
    name: "realLunge",
    id: "h_lunge",
    go: 30.53,
    have: 30.74,
    out: [-12.5, 29.3, 19],
    floor: [-.5, 27],
    in: [25.5, 35.5, 38],
    push: [21, 45, 30],
    next: [22, 22],
    suits: () => dribbleLimit1
  }, {
    name: "realDraw",
    id: "h_draw",
    go: 14.4,
    have: 14.62,
    out: [-18.5, 33.8, 18],
    floor: [-8, 29],
    in: [3, 36, 38],
    push: [9, 45, 36],
    next: [15, 27],
    suits: () => dribbleLimit1
  }]
};
const dribbleSettings4 = {
  stepback: [{
    name: "realPull",
    id: "h_lunge",
    at: [[30.36, 0], [30.5, .114], [30.8, .37], [30.97, .5]],
    out: [-25, 34, 11],
    floor: [-26, 10],
    in: [-25, 44, 8],
    push: [-24, 40, 10],
    next: [-22, 15],
    suits: () => dribbleLimit1
  }, {
    name: "realHaul",
    id: "h_draw",
    at: [[14.26, 0], [14.4, .114], [14.72, .37], [14.9, .5]],
    out: [-25, 34, 11],
    floor: [-26, 10],
    in: [-25, 44, 8],
    push: [-24, 40, 10],
    next: [-22, 15],
    suits: () => dribbleLimit1
  }],
  inout: [{
    name: "realStutter",
    id: "h_stutter",
    at: [[.6, 0], [.71, .099], [1.03, .355], [1.1, .4]],
    out: [-16, 34, 20],
    floor: [-24, 24],
    in: [-22, 40, 24],
    push: [-22, 36, 22],
    next: [-21, 24],
    suits: dribbleHelper71("i stutter")
  }, {
    name: "realSit",
    id: "h_sit",
    at: [[15.98, 0], [16.12, .1], [16.42, .355], [16.48, .4]],
    out: [-11, 31, 24],
    floor: [-20, 26],
    in: [-20, 38, 24],
    push: [-20, 36, 24],
    next: [-21, 24],
    suits: dribbleHelper70("i sit")
  }, {
    name: "realLunge",
    id: "h_lunge",
    at: [[29.4, 0], [29.53, .1], [29.78, .355], [29.83, .4]],
    out: [-15, 32, 33],
    floor: [-22, 30],
    in: [-19, 34, 32],
    push: [-20, 34, 30],
    next: [-21, 28],
    suits: dribbleHelper70("i lunge")
  }],
  hesi: [{
    name: "realGo",
    id: "h_go",
    at: [[.79, 0], [.93, .109], [1.25, .365], [1.3, .4]],
    out: [-20, 34, 20],
    floor: [-24, 24],
    in: [-22, 46, 24],
    push: [-22, 38, 22],
    next: [-21, 24],
    suits: dribbleHelper71("h go")
  }, {
    name: "realBrake",
    id: "h_brake",
    at: [[1.22, 0], [1.33, .109], [1.62, .365], [1.66, .4]],
    out: [-26, 32, -1],
    floor: [-35.5, -3.7],
    in: [-27.5, 42.3, -1.5],
    push: [-22.5, 34.8, -1],
    next: [-27, 0],
    suits: dribbleHelper71("h brake")
  }, {
    name: "realStall",
    id: "h_stall",
    at: [[.86, 0], [1, .109], [1.3, .365], [1.34, .4]],
    out: [-32, 35, 5],
    floor: [-32, 1],
    in: [-27.3, 47, -4.2],
    push: [-26.2, 35.8, -3.8],
    next: [-28, -3],
    suits: dribbleHelper71("h stall")
  }, {
    name: "realEasy",
    id: "h_easy",
    at: [[2.28, 0], [2.4, .11], [2.7, .365], [2.74, .4]],
    out: [-22.3, 34.2, 17.5],
    floor: [-25, 19],
    in: [-29.5, 43, 15],
    push: [-26, 40, 16],
    next: [-24, 19],
    suits: dribbleHelper70("h easy")
  }],
  keyhole: [{
    name: "realBurst",
    id: "h_burst",
    at: [[.28, 0], [.45, .174], [.74, .43], [1.1, .72]],
    out: [-8.3, 28, 24],
    floor: [0, 44],
    in: [-19, 43, 26],
    push: [-18, 42, 29],
    next: [-18, 32],
    suits: () => dribbleLimit1
  }, {
    name: "realRush",
    id: "h_rush",
    at: [[.68, 0], [.85, .174], [1.26, .43], [1.66, .72]],
    out: [-6, 23, 28],
    floor: [0, 47],
    in: [-17, 47, 30],
    push: [-8, 46, 32],
    next: [-10, 35],
    suits: () => dribbleLimit1
  }, {
    name: "realScoot",
    id: "h_scoot",
    at: [[.72, 0], [.87, .174], [1.28, .43], [1.65, .72]],
    out: [-14, 33, 32],
    floor: [-3, 50],
    in: [-27, 37, 8],
    push: [-30, 37, 24],
    next: [-26, 28],
    suits: () => dribbleLimit1
  }, {
    name: "realSurge",
    id: "h_surge",
    flip: true,
    at: [[3.04, 0], [3.2, .174], [3.62, .43], [3.98, .72]],
    out: [-11, 27, 23],
    floor: [-1, 46],
    in: [-28, 57, 22],
    push: [-17, 56, 26],
    next: [-15, 31],
    suits: () => dribbleLimit1
  }, {
    name: "realChase",
    id: "h_chase",
    at: [[1.05, 0], [1.28, .174], [1.55, .43], [1.88, .72]],
    out: [-10.9, 29, 28],
    floor: [-2, 46],
    in: [-26, 42, 24],
    push: [-24, 42, 26],
    next: [-21, 32],
    suits: () => dribbleLimit1
  }]
};
const dribbleSettings5 = {
  double: [{
    name: "realScram",
    id: "h_scram",
    at: [[23.14, 0], [23.2, .034], [23.32, .15], [23.4, .224], [23.52, .345], [23.9, .66]],
    out: [-18.7, 40.8, 7],
    floor: [-5.4, 32.9],
    in: [18.7, 28.5, 20.8],
    push: [20, 32.7, 13.2],
    next: [-1.5, 21],
    home: [-6, 32, 24],
    last: [-10, 30, 26],
    then: [-19, 25],
    suits: value => dribbleLimit1 * (1 - .4 * dribbleHelper65(value))
  }]
};
const dribbleHelper73 = (x, y, z, w = 21) => [ballKey(0, "R", [-w, x + 6, 6], {
  n: [-.8, .55, .2]
}), ballKey(.06, "R", [-w - 1, x + 2, -4], {
  n: [-.85, .2, -.45]
}), ballArcKey(.118, [-9, x, y], .8), ballKey(.19, "L", [11, x, y + 1], {
  m: [.7, 0, -.7]
}), ballKey(.24, "L", [w, x - 1, -2], {
  m: [.9, .1, -.4]
}), ballKey(.295, "L", [17, x - 5, z - 9], {
  m: [.8, .1, .6]
}), ballArcKey(.325, [9, x - 6, z], .8), ballKey(.375, "R", [-9, x - 8, z + 2], {
  n: [-.75, .5, .45]
}), ballKey(.42, "R", [-19, x - 5, z - 2], {
  n: [-.4, 1, -.1]
}), ...dribbleHelper59("R", .42, [-20, x - 5, z - 2], [-21, x - 9, z - 3], [-20, z + 3]).slice(1)];
const dribbleHelper74 = value => [ballKey(0, "R", [-20, 45, value + 9], {
  n: [-.3, .9, .2]
}), ballArcKey(.058, [-13, 35, value + 8]), ballBounceKey(.114, 6, value), ballKey(.19, "L", [23, 36, value - 12], {
  m: [.55, .4, -.7]
}), ...dribbleHelper59("L", .19, [23, 36, value - 12], [27, 42, value - 4], [27, value + 16]).slice(1)];
const dribbleHelper75 = (first, second) => [ballKey(0, "R", [-23, first + 4, 5], {
  n: [-.9, .5, .15]
}), ballKey(.045, "R", [-22, first, -6], {
  n: [-.7, .4, -.6]
}), ballArcKey(.074, [-13, first - 6, second]), ballBounceKey(.126, 4, second - 4), ballKey(.21, "L", [23, first - 6, second + 8], {
  m: [.8, .45, -.45]
}), ...dribbleHelper59("L", .21, [23, first - 6, second + 8], [29, first - 2, 6], [28, 20]).slice(1)];
const dribbleHelper76 = value => [ballKey(0, "R", [-23, 58, 15], {
  n: [-.7, .7, 0]
}), finishesHelper158(value[0], ballKey(.1, "R", [-25, 62, 15.5], {
  n: [-.9, .1, .35]
})), finishesHelper158(value[1], ballKey(.19, "R", [-24, 82, 11], {
  n: [-.85, 0, .45]
})), finishesHelper158(value[2], ballKey(.265, "R", [-14, 99, 2], {
  n: [-.7, 0, -.65]
})), finishesHelper158(value[3], ballArcKey(.305, [-7, 104, -2], 1.2)), finishesHelper158(value[4], ballKey(.38, "L", [10, 102, 0], {
  m: [.72, 0, -.65]
})), finishesHelper158(value[5], ballKey(.48, "L", [24, 82, 11], {
  m: [.85, 0, .45]
})), finishesHelper158(value[6], ballKey(.54, "L", [27, 59.5, 15], {
  m: [.8, .5, .2]
})), ballKey(.6, "L", [24, 45, 15], {
  m: [.4, 1, -.1]
}), ballKey(.665, "L", [22.5, 37.5, 16], {
  m: [.25, 1, -.2]
}), ballArcKey(.68, [24.5, 32.5, 19]), ballBounceKey(.777, 23, 17), ballKey(.9, "L", [23, 40, 14], {
  m: [.3, 1, -.1]
})];
const dribbleHelper77 = (first, second) => {
  const value = motionSmoothstep(.08, .26, second) * (1 - motionSmoothstep(.42, .58, second));
  first[hipY] += (-2 - first[hipY]) * .75 * value;
  first[pelvisPitch] += (3 - first[pelvisPitch]) * .7 * value;
  first[spinePitch] += (-7 - first[spinePitch]) * .8 * value;
  first[spineRoll] *= 1 - .5 * value;
  first[headPitch] += (-14 - first[headPitch]) * .8 * value;
};
const dribbleTable19 = [ballKey(0, "R", [-23, 47, 16], {
  n: [-.5, .95, -.2]
}), ballKey(.026, "R", [-20, 41, 19], {
  n: [-.8, .7, -.2]
}), ballArcKey(.042, [-18, 34, 27]), ballBounceKey(.09, -8, 34), ballKey(.15, "L", [13, 27, 28], {
  m: [.8, .65, -.2]
}), ballKey(.19, "L", [20, 33, 24], {
  m: [.65, .85, -.2]
}), ballKey(.222, "L", [19, 32, 24], {
  m: [.8, .7, -.2]
}), ballArcKey(.236, [16, 27, 25]), ballBounceKey(.28, 3, 32), ballKey(.35, "R", [-17, 29, 26], {
  n: [-.8, .65, -.2]
}), ballKey(.42, "R", [-26, 38, 20], {
  n: [-.6, .85, -.1]
}), ...dribbleHelper59("R", .48, [-26, 41, 18], [-25, 38, 22], [-22, 25])];
const dribbleSettings6 = {
  halo: [{
    name: "realCrown",
    id: "h_spinC",
    flip: true,
    at: [[.098, 0], [.49, .3], [.79, .54], [1.1, .84]],
    arms: dribbleTable9[0](1),
    ball: dribbleHelper76([-59, -104, -155, -183, -244, -306, -320]),
    shape: dribbleHelper77,
    suits: () => dribbleLimit1
  }, {
    name: "realServe",
    id: "h_spinB",
    at: [[.078, 0], [.445, .3], [.75, .54], [1.07, .84]],
    arms: dribbleTable9[0](1),
    ball: dribbleHelper76([-49, -92, -152, -187, -251, -307, -331]),
    shape: dribbleHelper77,
    suits: () => dribbleLimit1
  }],
  double: [{
    name: "realShake",
    id: "h_carve",
    at: [[.4, 0], [.7, .28], [1.14, .66]],
    arms: dribbleTable14[0](1),
    ball: dribbleTable19,
    suits: dribbleHelper71("d shake"),
    o: {
      face: "focus"
    }
  }, {
    name: "realRattle",
    id: "h_launch",
    at: [[.8, 0], [1.1, .28], [1.54, .66]],
    arms: dribbleTable14[0](1),
    ball: dribbleTable19,
    suits: dribbleHelper71("d rattle"),
    o: {
      face: "grit"
    }
  }],
  legs: [{
    name: "realGallop",
    id: "h_scoot",
    at: [[.84, 0], [.97, .114], [1.38, .46]],
    arms: dribbleTable2[0](1),
    ball: dribbleHelper74(5),
    suits: dribbleHelper71("l gallop"),
    o: {
      face: "focus"
    }
  }, {
    name: "realStride",
    id: "h_launch",
    at: [[.87, 0], [1, .114], [1.42, .46]],
    arms: dribbleTable2[0](1),
    ball: dribbleHelper74(5),
    suits: dribbleHelper71("l stride"),
    o: {
      face: "focus"
    }
  }],
  back: [{
    name: "realCut",
    id: "h_hang",
    at: [[.52, 0], [.66, .126], [1.07, .48]],
    arms: dribbleTable3[0](1),
    ball: dribbleHelper75(46, -17),
    suits: dribbleHelper71("b cut"),
    away: .4,
    o: {
      face: "smug"
    }
  }, {
    name: "realVeer",
    id: "h_dart",
    flip: true,
    at: [[.4, 0], [.54, .126], [.96, .48]],
    arms: dribbleTable3[0](1),
    ball: dribbleHelper75(46, -17),
    suits: dribbleHelper71("b veer"),
    away: .4,
    o: {
      face: "smug"
    }
  }],
  orbit: [{
    name: "realLaunch",
    id: "h_launch",
    at: [[.72, 0], [.98, .22], [1.22, .42], [1.48, .64]],
    arms: dribbleTable16[0],
    ball: dribbleHelper73(48, -17, 27),
    suits: () => dribbleLimit1
  }, {
    name: "realScoot",
    id: "h_scoot",
    at: [[.7, 0], [.95, .22], [1.2, .42], [1.47, .64]],
    arms: dribbleTable16[0],
    ball: dribbleHelper73(46, -17, 30),
    suits: () => dribbleLimit1
  }, {
    name: "realGo",
    id: "h_go",
    at: [[.98, 0], [1.22, .22], [1.45, .42], [1.72, .64]],
    arms: dribbleTable16[0],
    ball: dribbleHelper73(48, -17, 28),
    suits: () => dribbleLimit1
  }]
};
const dribbleHelper78 = (x, y, name, w) => ({
  ...x.find(entry => entry.name === y),
  name,
  ...w
});
const dribbleHelper79 = (first, second) => {
  const value = motionSmoothstep(.12, .3, second);
  first[hipY] = first[hipY] * (1 - .8 * value) + 1.5 * value;
  first[pelvisPitch] *= 1 - .75 * value;
  first[spinePitch] -= (first[spinePitch] + 7) * .9 * value;
  first[headPitch] -= 7 * value;
  first[spineRoll] += 8 * value;
  first[leftArm] += (58 - first[leftArm]) * value;
  first[leftArm + shoulderSpread] += (34 - first[leftArm + shoulderSpread]) * value;
  first[leftArm + elbowBend] += (16 - first[leftArm + elbowBend]) * value;
};
const dribbleSettings7 = {
  swap: {
    cross: [dribbleHelper78(dribbleSettings3.cross, "realWide", "grandWide", {
      wide: 1.22,
      out: [-29, 32, 15],
      floor: [3, 42],
      in: [29, 27, 31],
      push: [33, 33, 22],
      next: [31, 26],
      shape: dribbleHelper63({
        low: 8,
        bow: 9,
        fling: 30,
        tilt: 12,
        turn: .35,
        when: [0, .1, .36, .52]
      }),
      suits: dribbleHelper69("g wide")
    }), dribbleHelper78(dribbleSettings3.cross, "realDart", "grandDart", {
      wide: 1.1,
      out: [-24, 32, 18],
      floor: [4, 27],
      in: [31, 26, 14],
      push: [38, 29, 10],
      next: [34, 20],
      shape: dribbleHelper63({
        low: 7,
        bow: 8,
        fling: 34,
        tilt: 14,
        turn: .3,
        when: [0, .1, .36, .52]
      }),
      suits: dribbleHelper69("g dart"),
      away: .4
    }), dribbleHelper78(dribbleSettings3.cross, "realHang", "grandHang", {
      wide: 1.1,
      out: [-22, 31, 19],
      floor: [8, 26],
      in: [32, 27, 18],
      push: [37, 31, 8],
      next: [33, 20],
      shape: dribbleHelper63({
        low: 7,
        bow: 10,
        fling: 34,
        tilt: 14,
        turn: .3,
        when: [0, .1, .36, .52]
      }),
      suits: dribbleHelper69("g hang"),
      away: .4
    })],
    legs: [dribbleHelper78(dribbleSettings3.legs, "realSplit", "grandSplit", {
      wide: 1.12,
      shape: dribbleHelper63({
        low: 9,
        bow: 7,
        fling: 34,
        tilt: 8,
        when: [0, .12, .4, .56]
      }),
      suits: dribbleHelper69("g split")
    }), dribbleHelper78(dribbleSettings3.legs, "realStep", "grandStep", {
      wide: 1.3,
      in: [26, 34, -8],
      push: [27, 37, -8],
      next: [31, 14],
      shape: dribbleHelper63({
        low: 9,
        bow: 8,
        fling: 32,
        tilt: 10,
        when: [0, .12, .4, .56]
      }),
      suits: dribbleHelper69("g step", .5)
    })],
    back: [dribbleHelper78(dribbleSettings3.back, "realTuck", "grandTuck", {
      wide: 1.3,
      shape: dribbleHelper63({
        low: 5,
        fling: 36,
        tilt: 10,
        when: [.02, .14, .4, .58]
      }),
      suits: dribbleHelper69("g tuck")
    })],
    spin: [dribbleHelper78(dribbleSettings3.spin, "realA", "grandA", {
      wide: 1.3,
      shape: dribbleHelper63({
        low: 10,
        bow: 8,
        fling: 36,
        when: [0, .14, .44, .66]
      }),
      suits: dribbleHelper69("g spin")
    }), dribbleHelper78(dribbleSettings3.spin, "realC", "grandC", {
      wide: 1.3,
      shape: dribbleHelper63({
        low: 10,
        bow: 8,
        fling: 36,
        when: [0, .14, .44, .66]
      }),
      suits: dribbleHelper69("g spin c")
    })]
  },
  keep: {
    keyhole: [dribbleHelper78(dribbleSettings4.keyhole, "realRush", "grandRush", {
      wide: 1.25,
      shape: dribbleHelper63({
        low: 8,
        bow: 10,
        fling: 34,
        when: [0, .14, .4, .66]
      }),
      suits: dribbleHelper69("g rush")
    }), dribbleHelper78(dribbleSettings4.keyhole, "realScoot", "grandScoot", {
      wide: 1.08,
      shape: dribbleHelper63({
        low: 7,
        bow: 12,
        fling: 34,
        when: [0, .14, .4, .66]
      }),
      suits: dribbleHelper69("g scoot")
    })],
    inout: [dribbleHelper78(dribbleSettings4.inout, "realLunge", "grandLunge", {
      wide: 1.35,
      shape: dribbleHelper63({
        low: 6,
        bow: 6,
        fling: 34,
        tilt: -14,
        turn: .3,
        when: [0, .1, .34, .5]
      }),
      suits: dribbleHelper69("g lunge")
    })],
    hesi: [dribbleHelper78(dribbleSettings4.hesi, "realEasy", "grandDare", {
      in: [-29, 62, 12],
      push: [-27, 55, 14],
      next: [-24, 20],
      shape: dribbleHelper79,
      suits: (first, second) => dribbleHelper69("g dare")(first, second) * dribbleHelper64(first)
    }), dribbleHelper78(dribbleSettings4.hesi, "realGo", "grandRise", {
      in: [-27, 60, 18],
      push: [-26, 50, 20],
      next: [-24, 24],
      shape: dribbleHelper63({
        low: -3,
        bow: -9,
        fling: 26,
        when: [.1, .24, .36, .5]
      }),
      suits: (first, second) => dribbleHelper69("g rise")(first, second) * dribbleHelper65(first)
    })]
  }
};
const dribbleTable20 = [...Object.entries(dribbleSettings7.swap).map(([item, items]) => [item, items.map(item2 => value => buildHandSwapTrickFromTake(item, value, item2))]), ...Object.entries(dribbleSettings7.keep).map(([item, items]) => [item, items.map(item2 => value => dribbleHelper61(item, value, item2))]), ...Object.entries(dribbleSettings5).map(([item, items]) => [item, items.map(item2 => value => buildDoubleCrossFromTake(item, value, item2))]), ...Object.entries(dribbleSettings3).map(([item, items]) => [item, items.map(item2 => value => buildHandSwapTrickFromTake(item, value, item2))]), ...Object.entries(dribbleSettings4).map(([item, items]) => [item, items.map(item2 => value => dribbleHelper61(item, value, item2))]), ...Object.entries(dribbleSettings6).map(([item, items]) => [item, items.map(item2 => value => buildTrickWithAuthoredArms(item, value, item2))])];
const dribbleSettings8 = {};
for (const [item9, item10] of dribbleTable20) {
  dribbleSettings8[item9] = [...(dribbleSettings8[item9] ?? []), ...item10];
}
const dribbleSettings9 = {
  cross: dribbleTable1,
  legs: dribbleTable2,
  back: dribbleTable3,
  inout: dribbleTable5,
  spin: dribbleTable13,
  double: dribbleTable14,
  keyhole: dribbleTable15,
  snatch: dribbleTable17,
  leash: dribbleTable7,
  halo: dribbleTable9,
  roulette: dribbleTable10,
  pendulum: dribbleTable11,
  shoulders: dribbleTable12
};
const dribbleSettings10 = {
  hesi: dribbleTable4,
  stepback: dribbleTable6,
  orbit: dribbleTable16,
  rainbow: dribbleTable8
};
const dribbleHelper80 = value => ({
  ...value,
  suits: (first, second) => .4 * (value.suits ? value.suits(first, second) : 1)
});
// Build exit lists in sign order (+1, -1) with recordings first, scale authored weights to 40% when a recorded variant exists and share the list for tricks with no directional split.
const trickVariantsByIndexAndDirection = tricks.map(({
  id: item
}) => {
  const items = dribbleSettings9[item];
  const values = dribbleSettings8[item] ?? [];
  const callback = values.length ? dribbleHelper80 : value => value;
  if (items) {
    return [[...values.map(callback2 => callback2(1)), ...items.map(callback2 => callback(callback2(1)))], [...values.map(callback2 => callback2(-1)), ...items.map(callback2 => callback(callback2(-1)))]];
  }
  const items2 = [...values.map(callback2 => callback2(1)), ...dribbleSettings10[item].map(callback)];
  return [items2, items2];
});
const dribbleHelper81 = value => trickVariantsByIndexAndDirection;
const dribbleHelper82 = (items, ...value) => items.map(item => ({
  ...item,
  beats: [...(item.beats ?? []), ...value]
}));
const dribbleSettings11 = {
  tricks: dribbleHelper81,
  pump: finishesHelper151,
  passes: finishesHelper81,
  emotes: finishesHelper59,
  dunkMisses: finishesHelper52,
  oopMisses: finishesHelper53,
  shots: value => finishesHelper150(value).map((item, index) => dribbleHelper82(item, jumpShots[index].liftoff, jumpShots[index].dur - .07)),
  layups: value => finishesHelper152(value).map(([item, item2], index) => [dribbleHelper82(item, layups[index].liftoff), dribbleHelper82(item2, layups[index].liftoff)]),
  dunks: value => finishesHelper50(value).map((item, index) => dribbleHelper82(item, dunks[index].liftoff)),
  oops: value => finishesHelper51(value).map((item, index) => dribbleHelper82(item, .1, alleyOops[index].catchAt)),
  body: value => {
    const contactMovePools = buildContactMovePools(value);
    return {
      ...contactMovePools,
      steal: dribbleHelper82(contactMovePools.steal, ...stealWindow.active),
      shove: dribbleHelper82(contactMovePools.shove, ...shoveWindow.active),
      block: dribbleHelper82(contactMovePools.block, standingBlock.liftoff, standingBlock.apex, standingBlock.land),
      skyblock: dribbleHelper82(contactMovePools.skyblock, skyBlock.liftoff, skyBlock.apex, skyBlock.land),
      pickup: dribbleHelper82(contactMovePools.pickup, pickupWindow.grabAt),
      ankles: dribbleHelper82(contactMovePools.ankles, brokenAnkles.downAt, brokenAnkles.getUpAt),
      knocked: dribbleHelper82(contactMovePools.knocked, knockedDown.downAt, knockedDown.getUpAt),
      dive: dribbleHelper82(contactMovePools.dive, diveWindow.grabAt, diveWindow.getUpAt)
    };
  }
};
const dribbleResult16 = Object.keys(dribbleSettings11);
let dribbleLimit2 = -1;
// Cache groups on demand for each athlete and use a shared timestamp to limit warmup to one group across athletes on successive calls at the same time.
class AthleteMoveCache {
  constructor(persona) {
    this.p = persona;
  }
  made = {};
  known = 0;
  get(groupName) {
    return this.made[groupName] ??= dribbleSettings11[groupName](this.p);
  }
  learn(timeSeconds) {
    if (!(this.known === dribbleResult16.length || timeSeconds === dribbleLimit2)) {
      dribbleLimit2 = timeSeconds;
      this.get(dribbleResult16[this.known++]);
    }
  }
}
const dribbleSettings12 = {
  [athleteActions.Catch]: "catch",
  [athleteActions.Steal]: "steal",
  [athleteActions.Shove]: "shove",
  [athleteActions.Block]: "block",
  [athleteActions.Pickup]: "pickup",
  [athleteActions.Land]: "land",
  [athleteActions.Stumble]: "stumble",
  [athleteActions.Ankles]: "ankles",
  [athleteActions.Knocked]: "knocked",
  [athleteActions.Fumble]: "fumble",
  [athleteActions.Stuffed]: "stuffed",
  [athleteActions.Dive]: "dive"
};
const dribbleResult17 = dunks.findIndex(item => item.tier === 3);
// Look up candidates by action and variant, using the hand at action start for directional lists and the first trick list when no direction was supplied.
function getActionPoseVariants(moveCache, athleteState, startHand) {
  const variantIndex = athleteState.actVar;
  const directionIndex = athleteState.actDir === startHand ? 1 : 0;
  switch (athleteState.act) {
    case athleteActions.Trick:
      return moveCache.get("tricks")[variantIndex][athleteState.actDir !== 0 ? directionIndex : 0];
    case athleteActions.Shot:
      return moveCache.get("shots")[variantIndex];
    case athleteActions.Pump:
      return moveCache.get("pump");
    case athleteActions.Layup:
      return moveCache.get("layups")[variantIndex][directionIndex];
    case athleteActions.Dunk:
      if (variantIndex === 0 && (athleteState.big ?? 0) > .5 && athleteState.actT < dunkDecisionTime) {
        return moveCache.get("dunks")[dribbleResult17];
      }
      return (athleteState.actK < 0 && athleteState.actT >= dunks[variantIndex].contact ? moveCache.get("dunkMisses") : moveCache.get("dunks"))[variantIndex];
    case athleteActions.Oop:
      return (athleteState.actK <= 0 && athleteState.actT > alleyOops[variantIndex].contact + .02 ? moveCache.get("oopMisses") : moveCache.get("oops"))[variantIndex];
    case athleteActions.Pass:
      return moveCache.get("passes")[variantIndex][directionIndex];
    case athleteActions.Emote:
      return moveCache.get("emotes")[variantIndex];
  }
  if (athleteState.act === athleteActions.Block && variantIndex === 1) {
    return moveCache.get("body").skyblock;
  }
  const bodyMoveKey = dribbleSettings12[athleteState.act];
  if (bodyMoveKey) {
    return moveCache.get("body")[bodyMoveKey];
  }
  return null;
}
const dribbleSettings13 = {
  loose: 1.3,
  cool: 1.15,
  bounce: 1.1,
  proud: 1,
  heavy: .95,
  stoic: .75
};
const dribbleHelper83 = def => {
  const style = createAthleteStyle(def);
  const quirk = value => hashText(`${def.id}/${value}`) % 10007 / 10007;
  return {
    def,
    style,
    quirk,
    late: .8 + .55 * style.heavy + .1 * (quirk("late") - .5),
    loose: dribbleSettings13[style.idle] * (.92 + .16 * quirk("loose"))
  };
};
const dribbleHelper84 = (first, lf = [30, 6]) => ({
  L: first,
  lw: [24, 8, 0],
  lf,
  lc: [0, 0]
});
const ballPoseHome = {
  bounce: {
    a: {
      hip: [2.6, -4, 0],
      pel: [6, -8, -4.8],
      sp: [5, 4, 4.7],
      hd: [-4, 4, 1]
    },
    b: {
      hip: [-2.8, -4.4, 0],
      pel: [6, 6, 4.8],
      sp: [5, -4, -4.7],
      hd: [-4, -4, -1]
    },
    free: dribbleHelper84([18, 20, -8, 66], [44, 12]),
    spot: highHipTargets[0],
    rest: {
      L: [-22, 42, 8, 92],
      lw: [-8, -42, 10],
      lf: [36, -10]
    },
    w: 9,
    out: 16
  },
  heavy: {
    a: {
      hip: [-4, -2, 1],
      pel: [-2, 5, 6.4],
      sp: [2, -5, -7.8],
      hd: [-3, 4, 3]
    },
    b: {
      hip: [3, -2, 1.4],
      pel: [-3, -5, -5.6],
      sp: [3, 4, 6.8],
      hd: [-4, -6, -3]
    },
    free: dribbleHelper84([2, 22, 4, 30]),
    spot: claspTargets[0],
    rest: {
      L: [26, 24, -40, 80],
      lf: [16, -4]
    },
    w: 11,
    out: 20
  },
  cool: {
    a: {
      hip: [5.5, -2, 0],
      pel: [1, -8, -10.6],
      sp: [0, 8, 12.4],
      hd: [-3, -4, -4]
    },
    b: {
      hip: [-5, -2, 0],
      pel: [1, 6, 10],
      sp: [0, -8, -12],
      hd: [-3, -6, 4]
    },
    free: dribbleHelper84([-4, 13, 8, 22]),
    spot: lowHipTargets[0],
    rest: {
      L: [-10, 16, 6, 40],
      lc: [4, 0]
    },
    w: 8.5,
    out: 14
  },
  stoic: {
    a: {
      hip: [1.6, -1.5, 0],
      pel: [1, -3, -2.6],
      sp: [0, 3, 3],
      hd: [1, 0, 1]
    },
    b: {
      hip: [-1.8, -1.6, 0],
      pel: [1, 3, 2.6],
      sp: [0, -3, -3],
      hd: [1, 0, -1]
    },
    free: dribbleHelper84([-4, 14, 4, 16]),
    spot: foldedHandTargets[0],
    rest: {
      L: [-20, 22, -30, 60],
      lc: [0, -8]
    },
    w: 10,
    out: 12
  },
  loose: {
    a: {
      hip: [4.9, -2.6, 1.2],
      pel: [-3, -6, -10],
      sp: [6, 6, 14],
      hd: [-3, -4, -7]
    },
    b: {
      hip: [-4.4, -2.8, 1.2],
      pel: [-3, 5, 9.6],
      sp: [5, -6, -12.4],
      hd: [-3, 6, 5]
    },
    free: dribbleHelper84([6, 10, 4, 24]),
    spot: templeTargets[0],
    rest: {
      L: [30, 110, 80, 128],
      lf: [20, -10],
      lc: [6, 0]
    },
    w: 9.5,
    out: 16
  },
  proud: {
    a: {
      hip: [-4.3, -1.6, .6],
      pel: [-2, 7, 8],
      sp: [-4, -8, -9.3],
      hd: [-5, 2, 3]
    },
    b: {
      hip: [4, -1.6, .6],
      pel: [-2, -6, -7.6],
      sp: [-5, 7, 9],
      hd: [-6, 0, -3]
    },
    free: dribbleHelper84([0, 20, 8, 30]),
    spot: beltTargets[0],
    rest: {
      L: [-20, 44, 8, 92],
      lf: [76, 26],
      lc: [2, -6]
    },
    w: 9.5,
    out: 18
  }
};
const ballPoseCarry = {
  R: [-10, 32, 6, 78],
  rw: [24, 8, 0],
  rf: [20, -12],
  rc: [2, -2]
};
const dribbleHelper85 = value => ({
  ...weightLeft,
  ...value.a,
  ...value.free,
  ...ballPoseCarry,
  lc: [0, 0]
});
const dribbleHelper86 = value => ({
  ...value.b,
  ...value.free,
  ...ballPoseCarry,
  lc: [0, 0]
});
const dribbleHelper87 = (x, y, z, w) => [x[0] + y, x[1] + z, x[2] + w];
const dribbleResult18 = makePose({});
const dribbleTable21 = [0, 0, 0];
function dribbleHelper88(value, value2, value3, value4, value5, value6) {
  const cosine = Math.cos(value6 * toRadians);
  const sine = Math.sin(value6 * toRadians);
  const cosine2 = Math.cos(value4 * toRadians);
  const sine2 = Math.sin(value4 * toRadians);
  const cosine3 = Math.cos(value5 * toRadians);
  const sine3 = Math.sin(value5 * toRadians);
  const value7 = value * cosine + value2 * sine;
  const value8 = value2 * cosine - value * sine;
  const value9 = value8 * cosine2 - value3 * sine2;
  const value10 = value3 * cosine2 + value8 * sine2;
  dribbleTable21[0] += value7 * cosine3 + value10 * sine3;
  dribbleTable21[1] += value9;
  dribbleTable21[2] += value10 * cosine3 - value7 * sine3;
}
const dribbleHelper89 = (value, value2, value3, value4, value5, value6) => value7 => {
  const maxValue = Math.max(1, Math.ceil((value2 - value) / .18));
  return Array.from({
    length: maxValue + 1
  }, (first, second) => {
    const value8 = value + (value2 - value) * second / maxValue;
    sampleKeyframes(value7, value8, dribbleResult18);
    dribbleTable21[0] = dribbleResult18[hipX];
    dribbleTable21[1] = dribbleResult18[hipY] + 52.5;
    dribbleTable21[2] = dribbleResult18[hipZ];
    if (value5) {
      dribbleHelper88(0, 9, 0, dribbleResult18[pelvisPitch], dribbleResult18[pelvisYaw], dribbleResult18[pelvisRoll]);
      dribbleHelper88(0, 10.5, 0, dribbleResult18[pelvisPitch] + dribbleResult18[spinePitch] / 2, dribbleResult18[pelvisYaw] + dribbleResult18[spineYaw] / 2, dribbleResult18[pelvisRoll] + dribbleResult18[spineRoll] / 2);
      dribbleHelper88(value4[0], value4[1] + 9, value4[2], dribbleResult18[pelvisPitch] + dribbleResult18[spinePitch], dribbleResult18[pelvisYaw] + dribbleResult18[spineYaw], dribbleResult18[pelvisRoll] + dribbleResult18[spineRoll]);
    } else {
      dribbleHelper88(value4[0], value4[1], value4[2], dribbleResult18[pelvisPitch], dribbleResult18[pelvisYaw], dribbleResult18[pelvisRoll]);
    }
    return ballKey(value8, value3, [dribbleTable21[0], dribbleTable21[1], dribbleTable21[2]], value6);
  });
};
const ballPoseTucked = (x, y, z = 1, w = 0) => z > 0 ? dribbleHelper89(x, y, "R", [-15.4, 6.6 + w, 1.4], false, {
  n: [-.72, -.35, .6],
  f: [.45, -.5, .75]
}) : dribbleHelper89(x, y, "L", [15.4, 6.6 + w, 1.4], false, {
  m: [.72, -.35, .6],
  g: [-.45, -.5, .75]
});
const dribbleHelper90 = (first, second) => ballKey(first, "R", second, {
  n: [-.2, -.95, .1],
  f: [.2, .1, 1]
});
const dribbleHelper91 = (first, second) => ballKey(first, "L", second, {
  m: [.2, -.95, .1],
  g: [-.2, .1, 1]
});
const dribbleHelper92 = (value, value2, value3, value4 = 0, value5 = 0) => ballKey(value, "RL", [value5, value2, value3], {
  n: [-.92, -.2 + value4, .1],
  m: [.92, -.2 - value4, .1],
  f: [.1, -.7, .7],
  g: [-.1, -.7, .7]
});
const dribbleHelper93 = (x, y, z, w = 0) => ballKey(x, "RL", [w, y, z], {
  n: [-.9, -.1, -.2],
  m: [.9, -.1, -.2],
  f: [.2, .4, .9],
  g: [-.2, .4, .9]
});
const dribbleHelper94 = (x, y, z) => ballKey(x, "RL", [0, y, z], {
  n: [-.9, -.1, -.3],
  m: [.9, -.1, -.3],
  f: [.2, .9, .2],
  g: [-.2, .9, .2]
});
const dribbleHelper95 = (x, y = 0, z = 87) => ballKey(x, "RL", [y, z, -14.6], {
  n: [-.85, -.1, -.45],
  m: [.85, -.1, -.45],
  f: [.3, .8, -.5],
  g: [-.3, .8, -.5]
});
const dribbleHelper96 = value => value.flatMap((first, second) => {
  const value2 = value[second + 1];
  const value3 = value2 ? value2.t - first.t : 0;
  if (first.by !== "RL" || !value2 || value2.by !== "R" && value2.by !== "L" || value3 < .15) {
    return [first];
  }
  const ratio = Math.min(.12, value3 * .4) / value3;
  const value4 = ratio * ratio * (3 - 2 * ratio);
  const apply = value5 => first.p[value5] + (value2.p[value5] - first.p[value5]) * value4;
  return [first, {
    ...first,
    t: first.t + ratio * value3,
    by: value2.by,
    p: [apply(0), apply(1), apply(2)]
  }];
});
const dribbleHelper97 = (value, value2, dur, value3, value4, value5 = {}) => {
  const {
    scene,
    ...value52
  } = value5;
  const clip = createSparsePoseClip(`ball:${value2}`, dur, value3, {
    base: weightLeft
  });
  return {
    move: {
      clip,
      live: .7,
      planted: true,
      rise: 6,
      vary: {
        pose: .7,
        feet: .6,
        ball: .25
      },
      steps: stanceSteps(value.w, value.out),
      track: compileBallPath(dribbleHelper96(value4.flatMap(callback => typeof callback == "function" ? callback(clip) : [callback]))),
      face: "smug",
      ...value52
    },
    dur,
    ball: true,
    ...scene
  };
};
const ballPoseLook = value => dribbleHelper97(value, "look", 3.1, [keyframe(0, dribbleHelper85(value)), keyframe(.8, {
  hd: dribbleHelper87(value.a.hd, -2, 20, -1),
  hip: dribbleHelper87(value.a.hip, .8, -.4, 0)
}), keyframe(1.3, {
  hd: dribbleHelper87(value.a.hd, 1, 7, 0)
}), keyframe(1.8, {
  ...value.b,
  hd: dribbleHelper87(value.b.hd, 3, 0, 0)
}), keyframe(2.4, {
  hd: dribbleHelper87(value.b.hd, -4, -21, 1),
  hip: dribbleHelper87(value.b.hip, -.8, .3, 0)
}), keyframe(3.1, {
  hd: dribbleHelper87(value.b.hd, -1, -8, 0)
})], [ballPoseTucked(0, 3.1)], {
  face: [[0, "neutral"], [2.2, "smug"]]
});
const ballPoseHitch = value => dribbleHelper97(value, "hitch", 2.9, [keyframe(0, dribbleHelper85(value)), keyframe(.7, {
  ...value.b,
  hip: dribbleHelper87(value.b.hip, 0, -1.4, 0),
  hd: dribbleHelper87(value.b.hd, 4, -8, 0)
}), keyframe(.95, {
  hip: dribbleHelper87(value.b.hip, -1.6, .8, 0),
  pel: dribbleHelper87(value.b.pel, 0, 0, 3),
  rc: [9, -2],
  hd: dribbleHelper87(value.b.hd, -4, 0, 0)
}, "out"), keyframe(1.3, {
  hip: dribbleHelper87(value.b.hip, 0, -.8, 0),
  pel: value.b.pel,
  rc: [2, -2]
}), keyframe(2, {
  hd: dribbleHelper87(value.b.hd, -3, 12, 1)
}), keyframe(2.9, {
  hd: dribbleHelper87(value.b.hd, 0, 6, 0)
})], [ballPoseTucked(0, .78), ballPoseTucked(.96, 1.02, 1, 3.6), ballPoseTucked(1.24, 2.9)], {
  face: "neutral"
});
const ballPoseRestHand = value => dribbleHelper97(value, "hand", 3.9, [keyframe(0, dribbleHelper85(value)), keyframe(.7, {
  ...value.rest,
  hd: dribbleHelper87(value.a.hd, 2, -4, 0)
}), keyframe(1.4, {
  hd: dribbleHelper87(value.a.hd, -4, -20, -1)
}), keyframe(2, {
  ...value.b,
  hd: dribbleHelper87(value.b.hd, 1, 4, 0)
}), keyframe(2.7, {
  hd: dribbleHelper87(value.b.hd, -4, 20, 1),
  hip: dribbleHelper87(value.b.hip, value.b.hip[0] * .2, 0, 0)
}), keyframe(3.2, {
  ...value.rest
}), keyframe(3.9, {
  ...value.free,
  hd: dribbleHelper87(value.b.hd, -1, 8, 0)
})], [ballPoseTucked(0, 3.9)], {
  touch: [touchWindow(0, .68, 3.2, value.spot, .42)]
});
const ballPoseChange = value => {
  const options2 = {
    n: [-.75, -.3, -.6],
    m: [.75, -.3, -.6],
    f: [.5, -.75, -.2],
    g: [-.5, -.75, -.2]
  };
  return dribbleHelper97(value, "change", 2.7, [keyframe(0, dribbleHelper85(value)), keyframe(.42, {
    hip: [-3.6, -4, 2],
    pel: [-2, -12, 5],
    sp: [2, -10, -6],
    R: [-26, 32, -10, 54],
    L: [-6, 40, 0, 40],
    hd: [2, -16, -2]
  }), keyframe(.72, {
    hip: [0, -3, 3.4],
    pel: [-5, 0, 0],
    sp: [-3, 0, 0],
    hd: [-3, 4, 0],
    ...pairedArms([-32, 20, -30, 54], [24, 8, 0], [16, -10], [0, -8])
  }), keyframe(1.05, {
    hip: [3.6, -3.4, 2],
    pel: [-2, 12, -5],
    sp: [1, 12, 6],
    hd: [-2, 20, 3],
    L: [-26, 32, -10, 54],
    R: [-6, 44, 10, 36],
    lc: [0, 0],
    rc: [0, 0]
  }), keyframe(1.6, {
    ...mirroredKeys(dribbleHelper85(value))
  }, "out"), keyframe(2.7, {
    hd: [value.a.hd[0] - 3, -value.a.hd[1] + 10, -value.a.hd[2]]
  })], [ballPoseTucked(0, .14), ballKey(.44, "R", [-17, 50, -7], {
    n: [-.85, -.2, -.4],
    f: [.4, -.5, -.7]
  }), ballKey(.72, "RL", [0, 48, -16.5], options2), ballKey(1.02, "L", [17, 50, -7], {
    m: [.85, -.2, -.4],
    g: [-.4, -.5, -.7]
  }), ballPoseTucked(1.46, 2.7, -1)], {
    live: .4,
    face: [[0, "neutral"], [1, "smug"]],
    steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", .8, 1.06, value.w + 1, -3, value.out + 4, 4)],
    scene: {
      swaps: true
    }
  });
};
const ballPoseThrough = value => dribbleHelper97(value, "through", 3, [keyframe(0, dribbleHelper85(value)), keyframe(.46, {
  hip: [-1, -7, -1],
  pel: [16, -8, 0],
  sp: [12, -6, 0],
  hd: [-4, -4, 0],
  R: [22, 28, -10, 58],
  rw: [56, 0, 0],
  rf: [14, -16],
  L: [24, 44, 0, 50]
}), keyframe(.68, {
  hip: [0, -13, -2],
  pel: [24, 6, 0],
  sp: [18, 8, 0],
  hd: [-8, 0, 0],
  R: [34, 12, -24, 26],
  rw: [40, 24, 0]
}, "hit"), keyframe(.98, {
  hip: [2, -10, -1],
  pel: [18, 12, 0],
  sp: [14, 10, 0],
  L: [4, 34, 0, 44],
  lw: [40, 0, 0],
  lf: [14, -16],
  R: [30, 40, 0, 46],
  hd: [-4, 8, 0]
}), keyframe(1.4, {
  hip: [2, -3, .6],
  pel: [2, 6, -3],
  sp: [2, 6, 4],
  hd: [-6, 10, 0],
  L: [20, 30, -10, 84]
}), keyframe(1.9, {
  ...mirroredKeys(dribbleHelper85(value))
}, "out"), keyframe(3, {
  hd: [value.a.hd[0] - 4, -value.a.hd[1] - 12, -value.a.hd[2]]
})], [ballPoseTucked(0, .14), ballKey(.46, "R", [-19, 45, 13], {
  n: [-.4, .9, .1],
  f: [.2, -.2, .95]
}), ballKey(.66, "R", [-9, 29, 13], {
  n: [-.35, .8, .45],
  f: [.2, -.7, .6]
}), ballArcKey(.7, [-7, 25, 11.5]), ballBounceKey(.8, 0, 2), ballKey(.98, "L", [14, 33, -7], {
  m: [.55, .3, -.75],
  g: [-.2, -.9, .3]
}), ballKey(1.36, "L", [18.5, 52, 4], {
  m: [.85, -.3, .2],
  g: [-.3, -.5, .8]
}), ballPoseTucked(1.78, 3, -1)], {
  live: .3,
  face: [[0, "neutral"], [1.2, "smug"]],
  beats: [.8],
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", .3, .52, 14, 12, 12, 5), createScriptedStep("R", .36, .6, -13, -9, -26, 4), createScriptedStep("L", 1.36, 1.6, value.w, 3, value.out, 4), createScriptedStep("R", 1.56, 1.8, -value.w, -2, -value.out - 4, 4)],
  scene: {
    swaps: true
  }
});
const ballPoseGreet = value => dribbleHelper97(value, "greet", 3.9, [keyframe(0, dribbleHelper85(value)), keyframe(.7, {
  hd: dribbleHelper87(value.a.hd, 3, 8, 0),
  L: [8, 18, 0, 44]
}), keyframe(1.2, {
  hd: [-8, 10, -5],
  L: [56, 40, 10, 122],
  lw: [30, -10, 0],
  lf: [58, -20],
  lc: [8, 2],
  sp: dribbleHelper87(value.a.sp, -3, -2, 0)
}, "out"), keyframe(1.5, {
  hd: [-14, 14, -6]
}), keyframe(1.72, {
  L: [72, 48, 20, 58],
  lw: [20, -20, 0],
  hd: [-7, 14, -4]
}, "whip"), keyframe(2.2, {
  L: [66, 46, 18, 52],
  hd: [-9, 14, -5]
}), keyframe(2.9, {
  ...value.b,
  ...value.free,
  hd: dribbleHelper87(value.b.hd, 0, 10, 0)
}), keyframe(3.9, {
  hd: dribbleHelper87(value.b.hd, -2, -6, 0)
})], [ballPoseTucked(0, 3.9)], {
  face: [[0, "smug"], [1.4, "grin"], [3, "smug"]]
});
// Keep the ball tucked on the right during the 4.9-second point and bring the left hand to the chest from 2.68 to 3.5 seconds.
const ballPosePoint = idleStance => dribbleHelper97(idleStance, "point", 4.9, [keyframe(0, dribbleHelper85(idleStance)), keyframe(.8, {
  hd: dribbleHelper87(idleStance.a.hd, 1, 12, 0),
  L: [30, 34, 0, 90],
  lf: [50, 0],
  sp: dribbleHelper87(idleStance.a.sp, 0, 8, 0)
}), keyframe(1.05, {
  hip: [-2, -3, 1.6],
  pel: [2, -8, 4.8],
  sp: [0, -18, -6.2],
  hd: [-4, 16, 4],
  L: [92, 30, 0, 6],
  lw: [40, 0, 0],
  lf: [60, 26],
  lc: [6, 11]
}, "hit"), keyframe(1.7, {
  hd: [-7, 12, 5],
  L: [90, 32, 0, 12]
}), keyframe(2.4, {
  ...idleStance.b,
  hd: dribbleHelper87(idleStance.b.hd, 3, 0, 0),
  L: [44, 36, -30, 96],
  lf: [70, 24]
}), keyframe(2.7, {
  sp: dribbleHelper87(idleStance.b.sp, 4, 0, 0),
  L: [40, 26, -50, 112],
  lc: [2, 4]
}, "hit"), keyframe(3.3, {
  hd: dribbleHelper87(idleStance.b.hd, -6, 2, 0),
  sp: dribbleHelper87(idleStance.b.sp, -4, 0, 0)
}), keyframe(4.1, {
  ...idleStance.free
}), keyframe(4.9, {
  hd: dribbleHelper87(idleStance.b.hd, -1, 8, 0)
})], [ballPoseTucked(0, 4.9)], {
  face: [[0, "smug"], [.9, "grin"], [2.5, "smug"]],
  touch: [touchWindow(0, 2.68, 3.5, mirrorTouchTarget(chestTarget), .24)],
  steps: [...stanceSteps(idleStance.w, idleStance.out), createScriptedStep("L", .92, 1.08, idleStance.w - 1, 10, 8, 4), createScriptedStep("L", 2, 2.24, idleStance.w, 2, idleStance.out, 4)]
});
const ballPoseLob = ({
  a: value,
  b: value2,
  ...value3
}) => dribbleHelper97({
  ...value3
}, "lob", 4.4, [keyframe(0, dribbleHelper85({
  a: value,
  ...value3
})), keyframe(.98, {
  hip: dribbleHelper87(value.hip, 0, -2.6, 0),
  sp: dribbleHelper87(value.sp, 4, 0, 0),
  hd: [8, -12, 0],
  R: [22, 22, -4, 74],
  rw: [-80, 0, 0],
  rf: [14, -14],
  rc: [-2, 0]
}), keyframe(1.22, {
  hip: dribbleHelper87(value.hip, 0, .8, 0),
  sp: dribbleHelper87(value.sp, -2, 0, 0),
  hd: [-8, -10, 0],
  R: [40, 20, -4, 74]
}, "out"), keyframe(1.62, {
  hip: dribbleHelper87(value.hip, 0, -2.2, 0),
  hd: [5, -10, 0],
  R: [24, 22, -4, 74]
}), keyframe(1.9, {
  hip: dribbleHelper87(value.hip, 0, -4.4, -.6),
  sp: dribbleHelper87(value.sp, 7, 0, 0),
  hd: [9, -10, 0],
  R: [14, 22, -4, 78]
}), keyframe(2.12, {
  hip: dribbleHelper87(value.hip, 0, 1.4, 1),
  sp: dribbleHelper87(value.sp, -6, 0, 0),
  hd: [-16, -8, 0],
  R: [60, 18, -4, 62],
  rc: [6, 2],
  L: [10, 38, 10, 34],
  lf: [8, -14]
}, "out"), keyframe(2.5, {
  hd: [-30, -4, 0],
  hip: dribbleHelper87(value.hip, 0, -.4, .6),
  R: [44, 20, -4, 72]
}), keyframe(2.9, {
  hd: [-8, -10, 0],
  R: [40, 20, -4, 74]
}), keyframe(3.1, {
  hip: dribbleHelper87(value.hip, 0, -3.6, 0),
  sp: dribbleHelper87(value.sp, 6, 0, 0),
  hd: [8, -10, 0],
  R: [20, 22, -4, 76],
  rc: [-2, 0]
}), keyframe(3.7, dribbleHelper86({
  b: value2,
  ...value3
})), keyframe(4.4, {
  hd: dribbleHelper87(value2.hd, -3, 8, 0)
})], [ballPoseTucked(0, .6), dribbleHelper90(.98, [-18, 54, 14]), dribbleHelper90(1.1, [-18, 53, 14]), ballArcKey(1.24, [-17.5, 61, 15]), dribbleHelper90(1.6, [-17.5, 59, 15]), dribbleHelper90(1.74, [-18, 54, 14]), dribbleHelper90(1.94, [-18, 51, 13]), ballArcKey(2.12, [-17, 64, 16]), dribbleHelper90(2.9, [-17, 63, 15.5]), dribbleHelper90(3.08, [-18, 54, 14]), ballPoseTucked(3.6, 4.4)], {
  face: [[0, "smug"], [2.1, "grin"], [3.6, "smug"]]
});
const ballPoseToss = value => dribbleHelper97(value, "toss", 5.2, [keyframe(0, dribbleHelper85(value)), keyframe(.9, {
  hip: [-2.8, -5.4, 0],
  pel: [8, -10, 5],
  sp: [7, -6, -6.2],
  hd: [4, 10, 0],
  L: [40, 22, -10, 66],
  lw: [-60, 0, 0],
  lf: [12, -20],
  R: [16, 24, -4, 74]
}), keyframe(1.14, {
  hip: [3.2, -2.4, 0],
  pel: [4, 8, -6.4],
  sp: [2, 9, 6.2],
  hd: [-6, 10, 0],
  R: [40, 26, 0, 50],
  rf: [8, -16],
  L: [34, 24, -10, 74]
}, "out"), keyframe(1.7, mirroredKeys(dribbleHelper85(value))), keyframe(2.4, {
  hd: dribbleHelper87(value.b.hd, -4, 14, 0)
}), keyframe(3.2, {
  hip: [2.8, -5.4, 0],
  pel: [8, 10, -5],
  sp: [7, 6, 6.2],
  hd: [4, -10, 0],
  R: [40, 22, -10, 66],
  rw: [-60, 0, 0],
  rf: [12, -20],
  L: [16, 24, -4, 74]
}), keyframe(3.44, {
  hip: [-3.2, -2.4, 0],
  pel: [4, -8, 6.4],
  sp: [2, -9, -6.2],
  hd: [-6, -10, 0],
  L: [40, 26, 0, 50],
  lf: [8, -16],
  R: [34, 24, -10, 74]
}, "out"), keyframe(4, dribbleHelper85(value)), keyframe(5.2, dribbleHelper86(value))], [ballPoseTucked(0, .56), dribbleHelper90(.9, [-15.5, 54, 15]), ballArcKey(1.08, [-11, 64, 17]), dribbleHelper91(1.46, [13, 61, 15]), ballPoseTucked(1.84, 2.8, -1), dribbleHelper91(3.2, [15.5, 54, 15]), ballArcKey(3.38, [11, 64, 17]), dribbleHelper90(3.76, [-13, 61, 15]), ballPoseTucked(4.14, 5.2)], {
  live: .9,
  face: "grin",
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", 1.04, 1.24, value.w + 1, -3, value.out + 4, 5), createScriptedStep("R", 3.34, 3.54, -value.w - 1, -3, -value.out - 6, 5)]
});
const ballPoseClap = value => {
  const value2 = pairedArms([54, 30, -8, 58], [0, -10, 0], [6, -10]);
  const value3 = pairedArms([58, 0, -30, 60], [0, -10, 0], [6, -4], [0, 6]);
  const apply = value4 => ({
    on: "chest",
    at: [[value4 * 1.4, -1, 20]],
    n: [value4, 0, 0],
    f: [-value4 * .15, .3, .95],
    e: [value4, -.35, -.2]
  });
  return dribbleHelper97(value, "clap", 4.2, [keyframe(0, dribbleHelper85(value)), keyframe(.62, {
    hip: [0, -5, -1],
    pel: [12, 0, 0],
    sp: [10, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([24, 16, -24, 60])
  }), keyframe(.9, {
    hip: [0, -9, -2],
    pel: [16, 0, 0],
    sp: [14, 0, 0],
    hd: [-8, 0, 0],
    ...pairedArms([22, 16, -24, 52])
  }), keyframe(1.12, {
    hip: [0, 1.4, 1],
    pel: [-2, 0, 0],
    sp: [-8, 0, 0],
    hd: [-18, 0, 0],
    ...pairedArms([96, 12, -10, 34], [-40, -10, 0], [10, -14], [8, 4])
  }, "out"), keyframe(1.3, value2), keyframe(1.42, {
    ...value3,
    hd: [-24, 0, 0]
  }, "hit"), keyframe(1.54, value2), keyframe(1.66, value3, "hit"), keyframe(1.86, {
    ...pairedArms([92, 14, -10, 46], [-20, -20, 0], [10, -16], [6, 4]),
    hip: [0, -1, 0],
    hd: [-14, 0, 0]
  }, "out"), keyframe(2.14, {
    hip: [0, -5, -1],
    pel: [8, 0, 0],
    sp: [8, 0, 0],
    hd: [0, 0, 0],
    ...pairedArms([40, 14, -24, 80])
  }), keyframe(2.8, {
    ...dribbleHelper86(value),
    hd: dribbleHelper87(value.b.hd, -5, 6, 2)
  }), keyframe(4.2, {
    hd: dribbleHelper87(value.b.hd, -2, -4, 0)
  })], [ballPoseTucked(0, .3), dribbleHelper92(.62, 54, 20), dribbleHelper92(.92, 45, 21), ballArcKey(1.12, [0, 78, 25]), dribbleHelper93(1.9, 82, 26), dribbleHelper92(2.16, 58, 20), ballPoseTucked(2.75, 4.2)], {
    face: [[0, "smug"], [1.1, "shout"], [2.4, "grin"]],
    beats: [1.42, 1.66],
    touch: [1.42, 1.66].flatMap(value4 => [touchWindow(0, value4 - .01, value4 + .03, apply(1), .08), touchWindow(1, value4 - .01, value4 + .03, apply(-1), .08)])
  });
};
const ballPoseSlam = value => dribbleHelper97(value, "slam", 5, [keyframe(0, dribbleHelper85(value)), keyframe(.5, {
  R: [20, 34, 0, 62],
  rw: [60, 0, 0],
  rf: [14, -16],
  hd: [4, -8, 0]
}), keyframe(.76, {
  hip: [-1, -6, 0],
  sp: [10, -6, -4],
  R: [16, 30, 0, 34],
  rw: [60, 26, 0]
}), keyframe(1.02, {
  hip: [0, -4, 0],
  sp: [6, -4, -4],
  R: [18, 32, 0, 60],
  rw: [60, -10, 0]
}), keyframe(1.28, {
  hip: [-1, -6, 0],
  sp: [10, -6, -4],
  R: [16, 30, 0, 34],
  rw: [60, 26, 0]
}), keyframe(1.6, {
  hip: [0, .6, 0],
  pel: [0, -6, 0],
  sp: [-6, -8, 0],
  hd: [-2, -4, 0],
  ...pairedArms([66, 24, -20, 96], [40, -20, 0], [12, -14], [8, 0])
}), keyframe(1.94, {
  hip: [0, -12, -3],
  pel: [22, 0, 0],
  sp: [24, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([30, 24, -10, 16], [50, 20, 0], [10, -14], [-4, 6])
}, "hit"), keyframe(2.3, {
  hip: [0, -4, 0],
  pel: [4, 0, 0],
  sp: [-2, 0, 0],
  hd: [-22, 0, 0],
  ...pairedArms([14, 34, 0, 40], [30, 0, 0], [14, -8])
}), keyframe(2.7, {
  hd: [-30, 0, 0],
  hip: [0, -2, 0],
  ...value.free
}), keyframe(3, {
  ...pairedArms([82, 14, -14, 62], [-10, -20, 0], [10, -14], [4, 4]),
  hd: [-20, 0, 0]
}), keyframe(3.3, {
  hip: [0, -4.4, 0],
  sp: [8, 0, 0],
  pel: [6, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([40, 14, -24, 82], [24, 8, 0], [14, -12], [0, 0])
}), keyframe(4, dribbleHelper86(value)), keyframe(5, {
  hd: dribbleHelper87(value.b.hd, -4, 10, 1)
})], [ballPoseTucked(0, .2), ballKey(.5, "R", [-20, 50, 14], {
  n: [-.25, 1, -.1],
  f: [.1, -.2, 1]
}), ballKey(.64, "R", [-20.5, 42, 15]), ballArcKey(.68, [-20.5, 38, 15.5]), ballBounceKey(.79, -20.5, 16), ballKey(.95, "R", [-20.5, 42, 15]), ballKey(1.05, "R", [-20, 49, 14]), ballKey(1.17, "R", [-20.5, 42, 15]), ballArcKey(1.21, [-20, 38, 16]), ballBounceKey(1.32, -16, 18), ballKey(1.47, "R", [-10, 46, 19], {
  n: [-.8, .5, .1],
  f: [.2, .2, 1]
}), ballKey(1.64, "RL", [0, 74, 22], {
  n: [-.85, .5, -.1],
  m: [.85, .5, -.1],
  f: [.2, .1, 1],
  g: [-.2, .1, 1]
}), ballKey(1.88, "RL", [0, 46, 27], {
  n: [-.75, .65, -.1],
  m: [.75, .65, -.1]
}), ballArcKey(1.94, [0, 36, 27]), ballBounceKey(2.02, 0, 27), dribbleHelper93(3, 76, 25), dribbleHelper92(3.3, 58, 19), ballPoseTucked(3.95, 5)], {
  face: [[0, "smug"], [1.6, "grit"], [2.4, "grin"], [4, "smug"]],
  beats: [.79, 1.32, 2.02]
});
const ballPoseFake = value => dribbleHelper97(value, "fake", 4, [keyframe(0, dribbleHelper85(value)), keyframe(.6, {
  hip: [-1, -3, -1.5],
  pel: [6, 0, 0],
  sp: [8, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([30, 34, -20, 116], [20, -20, 0], [16, -10], [0, -4])
}), keyframe(1, {
  hd: [-2, 20, 0],
  hip: [-1.6, -2.6, -1.5]
}), keyframe(1.36, {
  hip: [-.6, -5, -2.4],
  pel: [4, 0, 0],
  sp: [6, 0, 0],
  hd: [0, 14, 0]
}), keyframe(1.52, {
  hip: [0, -6, 5],
  pel: [13, 0, 0],
  sp: [7, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([82, 10, -24, 22], [30, -10, 0], [10, -14], [0, 12])
}, "hit"), keyframe(1.78, {
  hip: [0, -3, -2],
  pel: [2, 0, 0],
  sp: [2, 0, 0],
  hd: [-8, 0, 4],
  ...pairedArms([34, 30, -20, 114], [20, -20, 0], [16, -10], [2, -6])
}, "out"), keyframe(2.2, {
  hd: [-13, 6, 7],
  lc: [10, -4],
  rc: [10, -4],
  sp: [-4, 0, 0]
}), keyframe(2.6, {
  lc: [0, -2],
  rc: [0, -2],
  hd: [-6, 4, 5]
}), keyframe(3.2, dribbleHelper86(value)), keyframe(4, {
  hd: dribbleHelper87(value.b.hd, -2, 8, 0)
})], [ballPoseTucked(0, .24), ballKey(.6, "RL", [0, 70, 17], {
  n: [-.85, -.1, -.5],
  m: [.85, -.1, -.5],
  f: [.3, .8, .5],
  g: [-.3, .8, .5]
}), ballKey(1.3, "RL", [0, 69, 15.5]), ballKey(1.52, "RL", [0, 75, 42]), ballKey(1.8, "RL", [0, 70, 16.5]), ballKey(2.5, "RL", [0, 69, 16.5]), ballPoseTucked(3.15, 4)], {
  face: [[0, "neutral"], [1.4, "shout"], [1.8, "grin"]],
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", 1.36, 1.54, value.w, 13, 10, 5), createScriptedStep("L", 1.8, 2.04, value.w, 2, value.out, 4)]
});
const ballPoseForm = value => dribbleHelper97(value, "form", 4.6, [keyframe(0, dribbleHelper85(value)), keyframe(.64, {
  hip: [-1, -5, -1],
  pel: [9, -4, 0],
  sp: [8, -2, 0],
  hd: [-2, 0, 0],
  R: [30, 14, -14, 104],
  L: [36, 12, -22, 90],
  rw: [0, -30, 0],
  lf: [12, -12],
  rf: [12, -16]
}), keyframe(.98, {
  hip: [-1, -9, -1.6],
  pel: [14, -4, 0]
}), keyframe(1.3, {
  hip: [0, 1.6, 1],
  pel: [0, -6, 0],
  sp: [-5, -4, 0],
  hd: [-16, 0, 0],
  R: [148, 10, 0, 18],
  rw: [20, 30, 0],
  rc: [14, 0],
  L: [124, 8, -10, 46],
  lf: [8, -12]
}, "out"), keyframe(1.44, {
  R: [152, 8, 0, 6],
  rw: [20, 70, 0],
  rf: [34, -4],
  hd: [-24, 0, 0]
}, "hit"), keyframe(1.78, {
  L: [92, 20, 0, 46],
  hd: [-26, 0, 0]
}), keyframe(2, {
  ...pairedArms([88, 14, -14, 66], [-10, -20, 0], [10, -14], [4, 2]),
  hd: [-14, 0, 0],
  hip: [0, -1.4, 0]
}), keyframe(2.3, {
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  pel: [5, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([42, 14, -24, 84])
}), keyframe(2.8, {
  hd: [-8, 6, 2],
  hip: [0, -2, 0]
}), keyframe(3.5, dribbleHelper86(value)), keyframe(4.6, {
  hd: dribbleHelper87(value.b.hd, -2, -10, 0)
})], [ballPoseTucked(0, .26), ballKey(.66, "RL", [-5, 61, 21], {
  n: [-.5, -.75, -.4],
  m: [.9, .1, .2],
  f: [.3, .3, .9],
  g: [-.2, .7, .7]
}), ballKey(.98, "RL", [-5, 57, 21]), ballKey(1.1, "RL", [-7, 71, 24]), ballKey(1.2, "RL", [-9, 90, 20], {
  n: [-.1, -.7, -.7],
  m: [.95, -.1, .1],
  f: [.1, .75, -.6],
  g: [-.2, .9, .3]
}), ballKey(1.34, "R", [-11, 111, 17], {
  n: [0, -.7, -.6]
}), ballArcKey(1.4, [-11, 118, 17]), dribbleHelper93(2.04, 84, 25), dribbleHelper92(2.32, 62, 19), dribbleHelper92(2.9, 60, 18), ballPoseTucked(3.45, 4.6)], {
  face: [[0, "focus"], [1.9, "smug"]]
});
const ballPoseWaist = value => {
  const items = [keyframe(0, dribbleHelper85(value))];
  const items2 = [ballPoseTucked(0, .2)];
  const options2 = {
    hip: [0, -4.6, -3.4],
    pel: [11, 0, 0],
    sp: [8, -6, 0],
    L: [34, 20, -16, 60],
    R: [36, 14, -20, 56]
  };
  const options3 = {
    hip: [-4.4, -3.8, 0],
    pel: [3, 9, 7],
    sp: [3, 14, -6],
    L: [4, 38, 0, 44],
    R: [2, 46, 12, 42]
  };
  const options4 = {
    hip: [0, -3.2, 3.8],
    pel: [-6, 0, 0],
    sp: [-2, 0, 0],
    L: [-34, 22, -30, 58],
    R: [-34, 22, -30, 58]
  };
  let result = .5;
  for (const item of [1.1, .92, .82]) {
    const ratio = item / 4;
    items.push(keyframe(result, options2), keyframe(result + ratio, options3), keyframe(result + ratio * 2, options4), keyframe(result + ratio * 3, mirroredKeys(options3)));
    items2.push(ballKey(result, "RL", [0, 53, 18], {
      n: [-.85, -.15, .4],
      m: [.85, -.15, .4],
      f: [.4, -.2, .85],
      g: [-.4, -.2, .85]
    }), ballKey(result + ratio, "L", [17, 53, 1], {
      m: [.9, -.1, -.1],
      g: [-.2, -.3, .2]
    }), ballKey(result + ratio * 2, "RL", [0, 52, -15], {
      n: [-.7, -.1, -.7],
      m: [.7, -.1, -.7],
      f: [.7, -.35, -.4],
      g: [-.7, -.35, -.4]
    }), ballKey(result + ratio * 3, "R", [-17, 53, 1], {
      n: [-.9, -.1, -.1],
      f: [.2, -.3, .2]
    }));
    result += item;
  }
  items.push(keyframe(.5 + .1, {
    hd: [-4, 6, 0]
  }), keyframe(result, {
    ...options2,
    hd: [-6, 0, 0]
  }), keyframe(result + .4, {
    ...dribbleHelper85(value),
    hd: dribbleHelper87(value.a.hd, -6, -6, 2)
  }, "out"), keyframe(result + 1.5, dribbleHelper86(value)));
  items2.push(ballKey(result, "RL", [0, 54, 18], {
    n: [-.85, -.15, .4],
    m: [.85, -.15, .4],
    f: [.4, -.2, .85],
    g: [-.4, -.2, .85]
  }), ballPoseTucked(result + .36, result + 1.5));
  return dribbleHelper97(value, "waist", result + 1.5, items.sort((left, right) => left.t - right.t), items2, {
    live: .3,
    face: [[0, "smug"], [1.4, "grin"]],
    vary: {
      pose: .4,
      feet: .6
    },
    steps: stanceSteps(value.w + 3.5, value.out + 4, 1, -1)
  });
};
const ballPoseNeck = value => {
  const value2 = pairedArms([30, 110, 80, 128], [24, 8, 0], [20, -10], [6, 0]);
  return dribbleHelper97(value, "neck", 6.4, [keyframe(0, dribbleHelper85(value)), keyframe(.7, {
    hip: [0, -4, 0],
    pel: [6, 0, 0],
    sp: [8, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([44, 22, -20, 88])
  }), keyframe(1.2, {
    hip: [0, -1.4, .6],
    pel: [0, 0, 0],
    sp: [-4, 0, 0],
    hd: [6, 0, 0],
    ...pairedArms([120, 40, 20, 90], [0, 0, 0], [14, -12], [12, 0])
  }, "out"), keyframe(1.7, {
    ...value2,
    hip: [4.6, -2.4, 1],
    pel: [-3, -6, -9.6],
    sp: [0, 6, 14],
    hd: [6, -8, -6]
  }), keyframe(2.7, {
    hip: [-4.4, -2.6, 1],
    pel: [-3, 5, 9.6],
    sp: [0, -6, -13],
    hd: [5, 8, 5]
  }), keyframe(3.6, {
    hip: [4.6, -2.4, 1],
    pel: [-3, -6, -9.6],
    sp: [0, 6, 13],
    hd: [3, -10, -5]
  }), keyframe(4.3, {
    hip: [0, -2, 1.6],
    pel: [-4, 0, 0],
    sp: [-9, 0, 0],
    hd: [-10, 0, 0]
  }), keyframe(4.7, {
    hip: [0, -3.6, 0],
    pel: [4, 0, 0],
    sp: [4, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([112, 40, 10, 84], [0, 0, 0], [14, -12], [8, 0])
  }), keyframe(5.1, {
    sp: [8, 0, 0],
    ...pairedArms([40, 22, -20, 90])
  }, "out"), keyframe(5.7, dribbleHelper85(value)), keyframe(6.4, {
    ...value.b
  })], [ballPoseTucked(0, .3), dribbleHelper93(.7, 66, 22), dribbleHelper94(1.2, 107, 4), dribbleHelper95(1.7, 2), dribbleHelper95(2.7, -2), dribbleHelper95(3.6, 2), dribbleHelper95(4.3, 0, 88), dribbleHelper94(4.72, 107, 3), dribbleHelper93(5.1, 70, 24), ballPoseTucked(5.65, 6.4)], {
    live: .5,
    face: [[0, "smug"], [2.2, "grin"], [5.2, "smug"]]
  });
};
const ballPoseBehind = value => {
  const options2 = {
    n: [-.75, -.3, -.6],
    m: [.75, -.3, -.6],
    f: [.5, -.75, -.2],
    g: [-.5, -.75, -.2]
  };
  const value2 = pairedArms([-32, 20, -30, 56], [24, 8, 0], [16, -10], [0, -8]);
  return dribbleHelper97(value, "behind", 5.2, [keyframe(0, dribbleHelper85(value)), keyframe(.45, {
    hip: dribbleHelper87(value.a.hip, 0, -1, 1),
    R: [-26, 32, -10, 54],
    hd: [-2, -8, 0]
  }), keyframe(.9, {
    hip: [0, -1.6, 2.4],
    pel: [-4, 0, 0],
    sp: [-4, 0, 0],
    hd: [-8, 0, 0],
    ...value2
  }), keyframe(1.6, {
    hip: [4, -1.8, 2],
    pel: [-4, -6, -7],
    sp: [-4, 8, 9],
    hd: [-14, 20, -7]
  }), keyframe(2.5, {
    hip: [-4, -1.8, 2],
    pel: [-4, 6, 7],
    sp: [-4, -8, -9],
    hd: [-14, -20, 7]
  }), keyframe(2.95, {
    hip: [1, -7, 1],
    pel: [12, 4, 0],
    sp: [14, 10, 0],
    hd: [4, 14, -4],
    ...value2,
    L: [-34, 24, -20, 44]
  }), keyframe(3.24, {
    hip: [0, .6, 2.4],
    pel: [-3, 0, 0],
    sp: [-8, 0, -8],
    hd: [-14, 20, -14],
    L: [-52, 26, -16, 26],
    R: [8, 26, 0, 50],
    lc: [6, -8]
  }, "out"), keyframe(3.5, {
    hd: [-20, 14, -10],
    L: [40, 36, -10, 66],
    R: [44, 20, -20, 76]
  }), keyframe(3.94, {
    ...pairedArms([56, 16, -20, 74], [0, -20, 0], [10, -14]),
    hd: [-8, 4, 0],
    sp: [2, 0, 0],
    hip: [0, -2, 0]
  }), keyframe(4.16, {
    hip: [0, -4.4, 0],
    pel: [6, 0, 0],
    sp: [8, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([40, 14, -24, 84])
  }), keyframe(4.7, {
    ...dribbleHelper86(value),
    hd: dribbleHelper87(value.b.hd, -6, 6, 3)
  }), keyframe(5.2, {})], [ballPoseTucked(0, .16), ballKey(.5, "R", [-17.5, 51, -7], {
    n: [-.85, -.2, -.4],
    f: [.4, -.5, -.7]
  }), ballKey(.86, "RL", [0, 47.5, -15.5], options2), ballKey(1.6, "RL", [3.4, 47.5, -15.5], options2), ballKey(2.5, "RL", [-3.4, 47.5, -15.5], options2), ballKey(2.72, "RL", [0, 45, -20], options2), ballKey(2.9, "RL", [5, 42, -22], options2), ballKey(3.1, "L", [11, 46.5, -22.5], {
    m: [.35, -.8, -.5],
    g: [-.35, -.2, -.9]
  }), ballArcKey(3.25, [14, 61, -19.5]), dribbleHelper93(3.94, 70, 25, 5), dribbleHelper92(4.18, 59, 19, 0, 1), ballPoseTucked(4.64, 5.2)], {
    face: [[0, "neutral"], [1.2, "smug"], [3.2, "grin"], [4.6, "smug"]],
    live: .5
  });
};
const ballPoseRoll = value => {
  const value2 = pairedArms([-4, 92, 60, 10], [-104, 0, 0], [14, -20]);
  return dribbleHelper97(value, "roll", 5.4, [keyframe(0, dribbleHelper85(value)), keyframe(.6, {
    hip: [-1, -4, 0],
    sp: [4, -6, -4],
    hd: [2, -14, 0],
    R: [16, 44, 0, 52],
    rw: [-80, 0, 0],
    rf: [14, -20],
    L: [10, 50, 20, 40]
  }), keyframe(1.05, {
    ...value2,
    R: [4, 106, 60, 10],
    L: [-4, 84, 60, 12],
    hip: [-4, -3.4, 0],
    pel: [4, 0, 4],
    sp: [6, 0, 9],
    hd: [6, -14, 8]
  }), keyframe(1.45, {
    hip: [-1, -5.4, 2],
    pel: [10, 0, 0],
    sp: [16, 0, 3],
    hd: [22, 0, 3]
  }), keyframe(1.85, {
    sp: [15, 0, -4],
    hd: [20, 6, -3],
    hip: [2, -5, 2]
  }), keyframe(2.25, {
    L: [4, 98, 60, 14],
    R: [-4, 88, 60, 12],
    hip: [4, -3.2, 0],
    pel: [4, 0, -4],
    sp: [5, 0, -6],
    hd: [0, 18, -6]
  }), keyframe(2.7, {
    L: [4, 108, 60, 12],
    sp: [4, 0, -10],
    hd: [2, 14, -6]
  }), keyframe(3.1, {
    hip: [1, -5.4, 2],
    pel: [10, 0, 0],
    sp: [16, 0, -3],
    hd: [22, 0, -3]
  }), keyframe(3.5, {
    sp: [15, 0, 4],
    hd: [20, -6, 3],
    hip: [-2, -5, 2]
  }), keyframe(3.95, {
    ...value2,
    R: [4, 98, 60, 14],
    hip: [-4, -3, 0],
    pel: [3, 0, 4],
    sp: [2, 0, 7],
    hd: [-4, -16, 5]
  }), keyframe(4.3, {
    R: [26, 44, 0, 64],
    rw: [-80, 0, 0],
    L: [10, 40, 10, 40],
    lw: [0, 0, 0],
    sp: [2, -4, 0],
    hd: [-6, -8, 2]
  }), keyframe(4.8, dribbleHelper86(value)), keyframe(5.4, {
    hd: dribbleHelper87(value.b.hd, -4, 8, 1)
  })], [ballPoseTucked(0, .22), dribbleHelper90(.62, [-24, 62, 12]), heldBallKey(.8, "r"), ballRollKey(1.05, 0), ballRollKey(1.3, .24), ballRollKey(1.56, .5), ballRollKey(1.84, .76), ballRollKey(2.12, 1), ballRollKey(2.2, 1), heldBallKey(2.2001, "l"), heldBallKey(2.6, "l"), ballRollKey(2.7, 1), ballRollKey(2.96, .76), ballRollKey(3.22, .5), ballRollKey(3.5, .24), ballRollKey(3.8, 0), ballRollKey(3.86, 0), heldBallKey(3.8601, "r"), heldBallKey(4.2, "r"), dribbleHelper90(4.36, [-20, 60, 14]), ballPoseTucked(4.76, 5.4)], {
    live: .2,
    vary: {
      pose: .25,
      feet: .5
    },
    face: [[0, "focus"], [2.2, "grin"], [4.4, "smug"]]
  });
};
const ballPosePalm = value => dribbleHelper97(value, "palm", 5, [keyframe(0, dribbleHelper85(value)), keyframe(.7, {
  R: [22, 22, -4, 74],
  rw: [-82, 0, 0],
  rf: [14, -16],
  hd: [6, -8, 0]
}), keyframe(1.35, {
  ...value.a,
  sp: dribbleHelper87(value.a.sp, -6, 6, 2),
  R: [80, 22, 0, 30],
  rw: [-88, 0, 0],
  rc: [5, 9],
  hd: [-5, -14, -7],
  look: .2,
  ...value.rest
}, "out"), keyframe(2.2, {
  R: [84, 14, 0, 38],
  hd: [-1, -12, 9],
  hip: dribbleHelper87(value.a.hip, 0, .6, 0)
}), keyframe(2.8, {
  R: [80, 20, 0, 30],
  hd: [-7, -16, -4]
}), keyframe(3.1, {
  hd: [5, -14, -2]
}), keyframe(3.35, {
  hd: [-5, -12, -3]
}), keyframe(3.8, {
  ...value.b,
  R: [36, 24, 0, 66],
  look: 1,
  hd: dribbleHelper87(value.b.hd, 0, -4, 0)
}), keyframe(4.3, dribbleHelper86(value)), keyframe(5, {
  hd: dribbleHelper87(value.b.hd, -3, 8, 1)
})], [ballPoseTucked(0, .34), dribbleHelper90(.68, [-18, 55, 14]), heldBallKey(.84, "r"), heldBallKey(3.76, "r"), dribbleHelper90(3.92, [-18, 57, 15]), ballPoseTucked(4.26, 5)], {
  face: [[0, "neutral"], [1.2, "focus"], [3.2, "smug"]],
  touch: [touchWindow(0, 1.2, 3.6, value.spot, .42)]
});
const ballPoseOffer = value => dribbleHelper97(value, "offer", 4.6, [keyframe(0, dribbleHelper85(value)), keyframe(.6, {
  R: [14, 24, -4, 84],
  rw: [-82, 0, 0],
  rf: [14, -16],
  hip: [-3, -4, -1],
  sp: [6, -14, -6],
  hd: [-2, 12, 0]
}), keyframe(.98, {
  hip: [1, -4, 4],
  pel: [6, 10, -3],
  sp: [4, 18, 4],
  R: [80, 2, 0, 6],
  rw: [-88, -8, 0],
  rc: [2, 13],
  hd: [-10, -20, -5]
}, "out"), keyframe(1.5, {
  hd: [-14, -18, -8]
}), keyframe(1.8, {
  hd: [-6, -18, -4],
  R: [76, 4, 0, 12]
}), keyframe(2.1, {
  hd: [-14, -18, -8],
  R: [80, 2, 0, 6]
}), keyframe(2.4, {
  hip: [1.4, -4.4, 4.4]
}), keyframe(2.66, {
  ...value.a,
  hip: dribbleHelper87(value.a.hip, -1, -1, -2),
  sp: dribbleHelper87(value.a.sp, -4, -14, 0),
  hd: [-6, 14, 4],
  ...ballPoseCarry,
  rc: [6, -6]
}, "hit"), keyframe(3.2, {
  hd: [-10, 22, 7],
  rc: [2, -2]
}), keyframe(3.6, {
  hd: [-6, 4, 2]
}), keyframe(4.6, dribbleHelper86(value))], [ballPoseTucked(0, .26), dribbleHelper90(.6, [-16, 54, 12]), heldBallKey(.74, "r"), heldBallKey(2.42, "r"), ballPoseTucked(2.68, 4.6)], {
  face: [[0, "smug"], [2.5, "grin"], [3.8, "smug"]],
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("R", .72, .94, -value.w, 11, -8, 5), createScriptedStep("R", 2.44, 2.68, -value.w, -3, -value.out - 4, 5)]
});
const ballPoseSqueeze = value => dribbleHelper97(value, "squeeze", 5, [keyframe(0, dribbleHelper85(value)), keyframe(.7, {
  ...value.a,
  hd: [6, 0, 0],
  ...pairedArms([22, 14, -24, 52], [24, 8, 0], [16, -14])
}), keyframe(1.3, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-3, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([48, 44, -30, 108], [24, -10, 0], [10, -12], [5, 0])
}), keyframe(1.7, {
  sp: [-7, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([46, 54, -30, 110], [24, -10, 0], [8, -12], [10, 4]),
  hip: [0, -.4, .6]
}), keyframe(2.3, {
  hd: [2, 16, 0],
  hip: [1.4, -.8, .6]
}), keyframe(2.9, {
  hd: [3, -14, 0],
  hip: [-1.4, -.8, .6]
}), keyframe(3.4, {
  sp: [4, 0, 0],
  hd: [9, 0, 0],
  hip: [0, -2.4, 0],
  ...pairedArms([24, 14, -24, 54], [24, 8, 0], [16, -14], [-2, 2])
}), keyframe(4.1, dribbleHelper86(value)), keyframe(5, {
  hd: dribbleHelper87(value.b.hd, -3, 6, 0)
})], [ballPoseTucked(0, .3), dribbleHelper92(.72, 51, 17), ...[1.3, 1.7, 2.3, 2.9].map((item, index) => ballKey(item, "RL", [0, 69, 19 - (index === 1 ? 1 : 0)], {
  n: [-1, 0, .05],
  m: [1, 0, .05],
  f: [.05, .75, .65],
  g: [-.05, .75, .65]
})), dribbleHelper92(3.4, 52, 16), ballPoseTucked(4.05, 5)], {
  live: .4,
  face: [[0, "neutral"], [1.3, "focus"], [3.8, "neutral"]]
});
const ballPoseRead = value => {
  const apply = value2 => ({
    n: [-.85, .5 * value2, .1],
    m: [.85, -.5 * value2, .1],
    f: [.2, .55, .8],
    g: [-.2, .55, .8]
  });
  return dribbleHelper97(value, "read", 5.4, [keyframe(0, dribbleHelper85(value)), keyframe(.8, {
    ...value.a,
    hd: [16, 0, -4],
    look: .2,
    sp: dribbleHelper87(value.a.sp, 5, 0, 0),
    ...pairedArms([44, 20, -20, 88], [0, -10, 0], [14, -14], [2, 2])
  }), keyframe(1.4, {
    hd: [18, 4, 6],
    L: [52, 18, -20, 88],
    R: [38, 22, -20, 90]
  }), keyframe(2, {
    hd: [17, -4, -6],
    L: [38, 22, -20, 90],
    R: [52, 18, -20, 88]
  }), keyframe(2.5, {
    hd: [15, 2, 5],
    L: [50, 18, -20, 90],
    R: [40, 22, -20, 90]
  }), keyframe(3, {
    ...value.b,
    hd: [6, 0, 0],
    sp: dribbleHelper87(value.b.sp, 3, 0, 0),
    L: [40, 20, -30, 84],
    lw: [-40, 0, 0],
    R: [66, 30, -10, 100],
    rw: [60, -20, 0],
    rf: [8, -14]
  }), keyframe(3.22, {
    R: [54, 20, -20, 84],
    hd: [10, 0, 0]
  }, "hit"), keyframe(3.4, {
    R: [64, 28, -10, 96]
  }), keyframe(3.6, {
    R: [54, 20, -20, 84],
    hd: [2, 0, 0]
  }, "hit"), keyframe(4.2, {
    ...dribbleHelper86(value),
    look: 1
  }), keyframe(5.4, {
    hd: dribbleHelper87(value.b.hd, -2, 10, 0)
  })], [ballPoseTucked(0, .34), ballKey(.8, "RL", [0, 66, 22], apply(.2)), ballKey(1.4, "RL", [.6, 67, 22], apply(1.2)), ballKey(2, "RL", [-.6, 67, 22], apply(-1.2)), ballKey(2.5, "RL", [0, 67, 22], apply(1)), ballKey(2.76, "L", [1, 64, 21], {
    m: [.5, -.85, .1],
    g: [-.5, .1, .85]
  }), ballKey(3.64, "L", [1, 63, 21], {
    m: [.5, -.85, .1],
    g: [-.5, .1, .85]
  }), ballKey(3.84, "R", [-6, 61, 19], {
    n: [-.8, -.2, .4],
    f: [.4, 0, .9]
  }), ballPoseTucked(4.2, 5.4)], {
    face: [[0, "focus"], [2.8, "smug"]],
    beats: [3.22, 3.6],
    live: .5
  });
};
const ballPosePolish = value => {
  const apply = value2 => ({
    n: [-.9, value2, .15],
    m: [.9, -value2, .15],
    f: [.35, .1, .9],
    g: [-.35, .1, .9]
  });
  const items = [0, 1, 2, 3, 4].map(item => .8 + item * .24);
  return dribbleHelper97(value, "polish", 5.2, [keyframe(0, dribbleHelper85(value)), keyframe(.76, {
    ...value.a,
    hd: [16, 0, 0],
    look: .3,
    sp: dribbleHelper87(value.a.sp, 8, 0, 0),
    ...pairedArms([20, 22, -34, 78], [0, 0, 0], [12, -12])
  }), ...items.map((item, index) => keyframe(item + .12, {
    sp: dribbleHelper87(value.a.sp, 8, index % 2 ? 5 : -5, 0),
    hip: dribbleHelper87(value.a.hip, index % 2 ? .8 : -.8, -1, 0),
    L: [index % 2 ? 26 : 14, 22, -34, 78],
    R: [index % 2 ? 14 : 26, 22, -34, 78]
  })), keyframe(2.4, {
    hip: [0, -1, .6],
    pel: [-1, 0, 0],
    sp: [-6, 0, 0],
    hd: [-8, 0, 6],
    ...pairedArms([78, 16, -14, 66], [-20, -20, 0], [12, -14], [6, 4])
  }, "out"), keyframe(3, {
    hd: [-10, 0, -8],
    sp: [-7, 4, 0]
  }), keyframe(3.5, {
    hd: [-4, 0, 0],
    look: 1
  }), keyframe(4.1, {
    ...dribbleHelper86(value),
    hd: dribbleHelper87(value.b.hd, 4, 0, 0)
  }), keyframe(5.2, {
    hd: dribbleHelper87(value.b.hd, -3, 8, 0)
  })], [ballPoseTucked(0, .3), ballKey(.76, "RL", [0, 58, 17.5], apply(0)), ...items.map((item, index) => ballKey(item + .12, "RL", [index % 2 ? 2.4 : -2.4, 58.5, 16.5], apply(index % 2 ? .55 : -.55))), ballKey(2.4, "RL", [0, 85, 26], apply(.1)), ballKey(3, "RL", [0, 86, 26], apply(-.7)), ballKey(3.5, "RL", [0, 82, 25], apply(.2)), ballPoseTucked(4.1, 5.2)], {
    face: [[0, "focus"], [2.3, "grin"], [3.9, "smug"]],
    live: .5
  });
};
const ballPoseDrum = value => {
  const beats = [.9, 1.3, 1.5, 1.7, 2.1, 2.3, 2.5, 2.9, 3.1, 3.3, 3.5];
  const options2 = {
    n: [-.3, -.85, .4],
    f: [.95, .05, .3]
  };
  return dribbleHelper97(value, "drum", 4.8, [keyframe(0, dribbleHelper85(value)), keyframe(.6, {
    R: [16, 20, -50, 86],
    rw: [-50, 0, 0],
    L: [44, 26, -30, 84],
    lw: [60, -20, 0],
    lf: [6, -10],
    hd: [4, 0, 0]
  }), ...beats.flatMap((first, second) => {
    const value2 = second % 2 ? -1 : 1;
    return [keyframe(first, {
      hip: [3 * value2, -4.6, 0],
      pel: [4, -4 * value2, -6 * value2],
      sp: [8, 5 * value2, 7 * value2],
      hd: [9, 4 * value2, -4 * value2],
      L: [38, 18, -30, 74],
      lc: [-2, 4]
    }, "hit"), ...(second < beats.length - 1 && beats[second + 1] - first > .3 ? [keyframe(first + .22, {
      hip: [0, -2, 0],
      hd: [-3, 0, 0],
      L: [54, 30, -20, 84],
      lc: [6, 2]
    })] : [])];
  }), keyframe(3.9, {
    hip: [0, -2, 0],
    hd: [-10, 8, 4],
    L: [60, 60, 10, 60],
    lw: [0, -20, 0],
    sp: [-4, 0, 0],
    pel: [0, 0, 0]
  }, "out"), keyframe(4.4, dribbleHelper86(value)), keyframe(4.8, {})], [ballPoseTucked(0, .24), dribbleHelper89(.6, 3.86, "R", [-5.5, 8.5, 17.5], false, options2), ballPoseTucked(4.3, 4.8)], {
    live: .3,
    face: "grin",
    beats,
    vary: {
      pose: .3,
      feet: .5
    },
    touch: beats.map(item => touchWindow(0, item - .015, item + .03, {
      on: "hips",
      at: [[-3.4, 16, 17.5]],
      n: [.15, 1, .05],
      f: [-.65, -.1, .75]
    }, .085))
  });
};
const ballPoseEar = value => dribbleHelper97(value, "ear", 5, [keyframe(0, dribbleHelper85(value)), keyframe(.6, {
  R: [40, 34, 10, 96],
  hd: [2, -8, 0]
}), keyframe(1.1, {
  ...value.b,
  R: [74, 66, 60, 138],
  rw: [-20, -30, 0],
  rf: [8, -20],
  rc: [9, 2],
  hd: [4, 10, -13],
  look: .2,
  L: [62, 10, -40, 110],
  lw: [40, -20, 0],
  lf: [66, 20]
}), keyframe(1.5, {
  L: [70, -4, -50, 96]
}), ...[1.66, 1.86, 2.16].flatMap(value2 => [keyframe(value2, {
  L: [76, -18, -50, 86],
  lw: [40, 20, 0]
}, "hit"), keyframe(value2 + .1, {
  L: [68, -6, -50, 98],
  lw: [40, -20, 0]
})]), keyframe(2.7, {
  hd: [6, 14, -17],
  L: [50, 14, -30, 100],
  hip: dribbleHelper87(value.b.hip, -1, -.6, 0)
}), keyframe(3.3, {
  hd: [2, 4, -9],
  look: 1
}), keyframe(3.6, {
  hd: [-6, 0, 6],
  lc: [11, 0],
  L: [20, 40, 40, 90],
  lw: [-70, -10, 0],
  lf: [10, -16]
}, "out"), keyframe(4, {
  R: [30, 34, 0, 88],
  lc: [2, 0]
}), keyframe(4.5, {
  ...dribbleHelper86(value)
}), keyframe(5, {})], [ballPoseTucked(0, .26), ballKey(.64, "R", [-18, 66, 14], {
  n: [-.5, -.8, .2],
  f: [.2, .3, .95]
}), dribbleHelper89(1.1, 3.4, "R", [-15.5, 15, 2.5], true, {
  n: [-.85, -.45, .2],
  f: [.15, .9, -.2]
}), ballKey(3.95, "R", [-19, 64, 13], {
  n: [-.5, -.8, .2],
  f: [.2, .3, .95]
}), ballPoseTucked(4.4, 5)], {
  face: [[0, "neutral"], [1.2, "focus"], [3.5, "grin"], [4.4, "smug"]],
  beats: [1.66, 1.86, 2.16],
  live: .4
});
const ballPoseShoulder = value => dribbleHelper97(value, "shoulder", 5.6, [keyframe(0, dribbleHelper85(value)), keyframe(.62, {
  R: [44, 36, 10, 96],
  hd: [2, -8, 0],
  hip: dribbleHelper87(value.a.hip, 0, -2, 0)
}), keyframe(1.1, {
  ...value.b,
  sp: dribbleHelper87(value.b.sp, -3, 0, 0),
  R: [70, 50, 60, 146],
  rw: [-60, -50, 0],
  rf: [10, -20],
  rc: [8, 2],
  hd: dribbleHelper87(value.b.hd, -3, 6, 8),
  ...value.rest
}, "out"), keyframe(2, {
  hd: dribbleHelper87(value.b.hd, -5, 22, 8)
}), keyframe(2.8, {
  hd: dribbleHelper87(value.b.hd, -2, 6, 7)
}), keyframe(3.5, {
  ...value.a,
  sp: dribbleHelper87(value.a.sp, -3, 0, 0),
  hd: dribbleHelper87(value.a.hd, -4, -6, 9)
}), keyframe(4.2, {
  hd: dribbleHelper87(value.a.hd, 3, -8, 2)
}), keyframe(4.6, {
  R: [40, 36, 10, 92],
  hip: dribbleHelper87(value.a.hip, 0, -2, 0),
  rc: [0, 0]
}), keyframe(5.1, {
  ...dribbleHelper85(value)
}), keyframe(5.6, {})], [ballPoseTucked(0, .26), ballKey(.66, "R", [-18, 66, 14], {
  n: [-.45, -.85, .2],
  f: [.2, .2, .95]
}), dribbleHelper89(1.12, 4.24, "R", [-15.5, 14, .5], true, {
  n: [-.3, -.3, .9],
  f: [.1, .85, -.5]
}), ballKey(4.62, "R", [-18, 65, 14], {
  n: [-.45, -.85, .2],
  f: [.2, .2, .95]
}), ballPoseTucked(5.05, 5.6)], {
  touch: [touchWindow(0, 1.1, 4.3, value.spot, .42)],
  live: .5
});
const ballPoseTall = value => dribbleHelper97(value, "tall", 5, [keyframe(0, dribbleHelper85(value)), keyframe(.62, {
  hip: [0, -4, 0],
  pel: [6, 0, 0],
  sp: [10, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([40, 18, -24, 80])
}), keyframe(1.2, {
  ...pairedArms([166, 2, -10, 16], [40, -40, 0], [12, -10], [16, 0]),
  hip: [0, 1.4, .6],
  pel: [-1, 0, 0],
  sp: [-8, 0, 0],
  hd: [-14, 0, 0]
}, "out"), keyframe(1.8, {
  hip: [-5, .4, .6],
  pel: [-1, 0, 8],
  sp: [-3, 0, 20],
  hd: [-6, 0, 8]
}), keyframe(2.6, {
  hip: [5, .4, .6],
  pel: [-1, 0, -8],
  sp: [-3, 0, -20],
  hd: [-6, 0, -8]
}), keyframe(3.1, {
  hip: [0, 1.8, .6],
  pel: [-2, 0, 0],
  sp: [-12, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(3.64, {
  hip: [0, -4.4, 0],
  pel: [6, 0, 0],
  sp: [10, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms([54, 18, -20, 74], [24, 8, 0], [14, -12], [-2, 4])
}, "out"), keyframe(4.24, dribbleHelper86(value)), keyframe(5, {
  hd: dribbleHelper87(value.b.hd, -2, 8, 0)
})], [ballPoseTucked(0, .3), dribbleHelper92(.64, 60, 21), heldBallKey(.8, "r2"), heldBallKey(3.3, "r2"), dribbleHelper92(3.66, 62, 22), ballPoseTucked(4.24, 5)], {
  live: .4,
  face: [[0, "neutral"], [1.2, "focus"], [3.5, "smug"]]
});
const ballPoseSit = value => dribbleHelper97(value, "sit", 7.6, [keyframe(0, dribbleHelper85(value)), keyframe(.5, {
  hip: [0, -6, 1],
  pel: [14, 0, 0],
  sp: [10, 0, 0],
  hd: [2, -10, 0],
  R: [-20, 34, 0, 40],
  ...value.free
}), keyframe(1, {
  hip: [0, -26, -5],
  pel: [30, 0, 0],
  sp: [22, 0, 0],
  hd: [-12, 0, 0],
  R: [-24, 26, -10, 26],
  L: [40, 30, 0, 40]
}), keyframe(1.5, {
  hip: [0, -32.4, -12],
  pel: [8, 0, 0],
  sp: [30, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([60, 12, -44, 56], [16, 12, 0], [36, 4], [0, 8])
}, "out"), keyframe(1.75, {
  hip: [0, -31.4, -12]
}), keyframe(2.6, {
  hd: [-14, 28, 2],
  sp: [28, 10, 4],
  hip: [1, -31.8, -12]
}), keyframe(3.4, {
  hd: [-18, -24, -3],
  sp: [28, -10, -4],
  hip: [-1, -31.8, -12]
}), keyframe(4, {
  hd: [4, 0, 0],
  sp: [38, 0, 0]
}), keyframe(4.6, {
  hd: [-20, 6, 0],
  sp: [10, 0, 0],
  pel: [2, 0, 0],
  ...pairedArms([34, 50, 24, 74], [-50, -6, 0], [12, -16], [8, 0])
}, "out"), keyframe(5.1, {
  hd: [-14, -6, 0],
  sp: [16, 0, 0]
}), keyframe(5.7, {
  hip: [0, -26, -3],
  pel: [34, 0, 0],
  sp: [18, 0, 0],
  hd: [-14, 0, 0],
  R: [-26, 24, -10, 24],
  rw: [24, 8, 0],
  L: [40, 26, 0, 36],
  lw: [24, 8, 0],
  lf: [30, 6],
  rf: [30, 6],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(6.2, {
  hip: [0, -5, .6],
  pel: [10, 0, 0],
  sp: [8, 0, 0],
  hd: [-4, -6, 0],
  R: [-14, 32, 0, 56],
  ...value.free
}), keyframe(6.8, dribbleHelper86(value)), keyframe(7.6, {
  hd: dribbleHelper87(value.b.hd, -4, 8, 1)
})], [ballPoseTucked(0, .3), ballKey(.6, "R", [-17, 44, -7], {
  n: [-.7, .5, -.4],
  f: [.1, -.9, .2]
}), ballKey(.96, "R", [-6, 18, -13], {
  n: [-.8, .5, 0],
  f: [.3, -.85, -.2]
}), ballBounceKey(1.1, -1, -13, 0), ballBounceKey(5.64, -1, -13, 0), ballKey(5.76, "R", [-6, 13, -13], {
  n: [-.8, .5, 0],
  f: [.3, -.85, -.2]
}), ballKey(6.18, "R", [-17.5, 48, -3], {
  n: [-.8, .1, -.3],
  f: [.2, -.8, .4]
}), ballPoseTucked(6.7, 7.6)], {
  live: .6,
  face: [[0, "neutral"], [1.5, "smug"], [4.4, "grin"], [6.2, "smug"]],
  vary: {
    pose: .4,
    feet: .3
  },
  touch: bothHands(1.5, 4.2, offeringTargets, .36),
  steps: [createScriptedStep("L", .1, .36, 14, 13, 30, 5), createScriptedStep("R", .26, .52, -14, 11, -32, 5), createScriptedStep("L", 6.2, 6.44, value.w, 2, value.out, 4), createScriptedStep("R", 6.4, 6.66, -value.w, -3, -value.out - 4, 4)]
});
const dribbleSettings14 = {
  R: [54, 24, 10, 98],
  rw: [20, -34, 0],
  rf: [2, 30],
  rc: [4, 2]
};
const ballPoseTip = value => dribbleHelper97(value, "tip", 6, [keyframe(0, dribbleHelper85(value)), keyframe(.6, {
  ...value.a,
  hd: [6, -6, 0],
  ...pairedArms([48, 18, -20, 92], [0, -20, 0], [12, -14])
}), keyframe(.82, {
  sp: dribbleHelper87(value.a.sp, 2, 10, 0),
  L: [52, 6, -30, 88],
  R: [42, 34, 0, 92]
}), keyframe(1, {
  sp: dribbleHelper87(value.a.sp, -2, -10, 0),
  L: [58, 40, 0, 70],
  ...dribbleSettings14,
  R: [50, 14, 0, 96],
  hd: [-6, -16, -4],
  look: .4
}, "hit"), keyframe(1.4, {
  ...dribbleSettings14,
  ...value.free
}), keyframe(2.2, {
  hd: [-10, -20, -5],
  R: [58, 26, 10, 96]
}), keyframe(2.9, {
  hd: [-5, 6, 2],
  look: 1
}), keyframe(3.4, {
  hd: [-10, -18, -3],
  look: .4,
  L: [100, 14, -30, 62],
  lw: [-6, 0, 0],
  lf: [8, -10],
  lc: [8, 8]
}), keyframe(3.6, {
  L: [116, -30, -24, 34],
  lw: [0, 24, 0],
  lc: [10, 13]
}, "out"), keyframe(3.8, {
  L: [100, 14, -10, 48],
  lc: [6, 5]
}), keyframe(4.3, {
  ...value.free,
  ...value.b,
  hd: [-8, -16, 0]
}), keyframe(4.64, {
  ...dribbleSettings14,
  R: [58, 26, 10, 96],
  hd: [-2, 0, 0],
  look: 1,
  L: [40, 26, -10, 84]
}), keyframe(5.02, {
  ...pairedArms([46, 18, -20, 90], [24, 8, 0], [14, -14], [0, 0])
}, "out"), keyframe(5.56, dribbleHelper86(value)), keyframe(6, {})], [ballPoseTucked(0, .24), dribbleHelper93(.6, 72, 22, -3), ballKey(.84, "RL", [-5, 74, 22], {
  n: [-.7, -.1, .65],
  m: [.7, -.1, -.65],
  f: [.3, .5, .8],
  g: [-.3, .5, .8]
}), ballKey(1, "RL", [-9, 82, 22], {
  n: [-.7, -.5, -.5],
  m: [.7, -.1, .65]
}), fingertipKey(1.1), fingertipKey(4.66), dribbleHelper92(5.04, 63, 21, 0, -4), ballPoseTucked(5.58, 6)], {
  live: .5,
  face: [[0, "focus"], [2.6, "smug"], [3.5, "focus"], [4.4, "smug"]],
  vary: {
    pose: .35,
    feet: .6
  }
});
const ballPoseRelease = value => dribbleHelper97(value, "release", .55, [keyframe(0, dribbleHelper85(value)), keyframe(.55, {
  hip: [0, -8, 0],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [-6, 0, 0],
  R: [30, 30, -16, 66],
  rw: [50, 0, 0],
  rf: [14, -16],
  L: [30, 40, -8, 60]
})], [ballPoseTucked(0, .16), ballKey(.55, "R", [-21, 46, 14], {
  n: [-.25, 1, -.1],
  f: [.1, -.2, 1]
})], {
  live: .3,
  steps: [createScriptedStep("L", .05, .3, 13, 7, 14, 4), createScriptedStep("R", .25, .5, -13, -3, -22, 4)]
});
const ballPoseGather = value => dribbleHelper97(value, "gather", 1.9, [keyframe(0, {
  ...weightLeft,
  hip: [0, -8, 0],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [-6, 0, 0],
  R: [34, 30, -16, 70],
  rw: [50, 0, 0],
  rf: [14, -16],
  L: [30, 40, -8, 60]
}), keyframe(.34, {
  hip: [0, -6, 0],
  pel: [10, 0, 0],
  sp: [10, 4, 0],
  ...pairedArms([36, 16, -24, 76], [24, 8, 0], [14, -14])
}), keyframe(.9, {
  ...dribbleHelper85(value),
  hd: dribbleHelper87(value.a.hd, -5, 0, 0)
}, "out"), keyframe(1.9, {
  hd: dribbleHelper87(value.a.hd, -2, 10, 0)
})], [ballKey(0, "R", [-21, 46, 14], {
  n: [-.25, 1, -.1],
  f: [.1, -.2, 1]
}), ballKey(.14, "R", [-17, 49, 17], {
  n: [-.7, .3, .6]
}), dribbleHelper92(.36, 57, 20, 0, -2), ballPoseTucked(.86, 1.9)], {
  live: .4
});
const dribbleSettings15 = {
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
        on: dribbleSettings15[item.on],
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
const dribbleSettings16 = {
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
const dribbleResult19 = createSparsePoseClip("ball:under", 1, [keyframe(0, ballPoseCarry), keyframe(1, ballPoseCarry)], {
  base: weightLeft
});
function ballPoseCarried(entry, second) {
  const record = recordingKeys.get(entry.name);
  const value = dribbleSettings16[entry.name];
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
        clip: dribbleResult19,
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
      on: dribbleSettings15[item.on],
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
const dribbleResult20 = Object.freeze(Object.defineProperty({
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
const stancePoseTurn = (value, dur, value2, value3 = {}, value4 = {}) => {
  const {
    ball,
    mask,
    base = weightLeft,
    ...value32
  } = value3;
  return {
    move: {
      clip: createSparsePoseClip(value, dur, value2, {
        base,
        mask
      }),
      live: .75,
      planted: true,
      rise: 6,
      vary: {
        pose: .8,
        feet: .6,
        ball: .4
      },
      track: ball && compileBallPath(ball),
      ...value32
    },
    dur,
    ball: !!ball,
    ...value4
  };
};
const dribbleResult21 = bothSides(value => ({
  on: "chest",
  at: [[value * 1.2, -4, 20]],
  n: [value, 0, 0],
  f: [-value * .2, .55, .8],
  e: [value, -.5, -.1]
}));
const dribbleTable22 = [-1, 99];
const stancePoseRubs = stancePoseTurn("stage:rub", 5.2, [keyframe(0, {
  ...weightLeft,
  hip: [3.4, -4.4, .4],
  pel: [7, -6, -4.8],
  sp: [9, 5, 6.2],
  hd: [-7, 0, -3],
  ...pairedArms([34, 24, -30, 84])
}), keyframe(.5, {
  hip: [-3.2, -5, .6],
  pel: [7, 6, 4.8],
  sp: [11, -6, -6.2],
  hd: [-8, 6, 4]
}), keyframe(1, {
  hip: [3.4, -4.4, .4],
  pel: [7, -6, -4.8],
  sp: [8, 6, 6.2],
  hd: [-7, -6, -4]
}), keyframe(1.5, {
  hip: [-3.2, -5.4, .8],
  pel: [8, 6, 4.8],
  sp: [12, -5, -6.2],
  hd: [-9, 4, 4]
}), keyframe(2, {
  hip: [0, -3, 0],
  pel: [3, 0, 0],
  sp: [-1, 0, 0],
  hd: [-5, 0, 0],
  ...pairedArms([36, 44, 6, 66], [-6, 0, 0], [6, -14], [4, -5])
}), keyframe(2.24, {
  sp: [9, 0, 0],
  ...pairedArms([44, 12, -40, 82], [10, 6, 0], [8, -10], [0, 7]),
  hip: [0, -5, .6]
}, "hit"), keyframe(2.5, {
  ...pairedArms([36, 40, 4, 66]),
  sp: [2, 0, 0]
}), keyframe(2.72, {
  sp: [11, 0, 0],
  ...pairedArms([44, 12, -40, 82], [10, 6, 0], [8, -10], [0, 7]),
  hip: [0, -6, .8]
}, "hit"), keyframe(3.2, {
  ...pairedArms([8, 62, 40, 36], [-60, -6, 0], [8, -20], [8, -6]),
  hip: [-3.4, -1.8, .6],
  pel: [-1, 6, 6.4],
  sp: [-7, -4, -7.8],
  hd: [-12, -8, 5]
}, "out"), keyframe(3.9, {
  hd: [-12, 12, 3],
  hip: [-4.4, -2, .8]
}), keyframe(4.5, {
  ...pairedArms([10, 26, 4, 44], [20, 0, 0], [24, -4]),
  hip: [0, -3.6, .4],
  pel: [4, 0, 0],
  sp: [4, 0, 0],
  hd: [-6, 4, 0]
}), keyframe(5.2, {
  hip: [3.4, -3, .4],
  pel: [4, -6, -4.8],
  sp: [4, 5, 6.2],
  hd: [-5, 6, -2]
})], {
  live: 1,
  face: "grin",
  touch: [...bothHands(.06, 1.8, pocketRoutine, .3), ...bothHands(2.22, 2.28, dribbleResult21, .12), ...bothHands(2.7, 2.76, dribbleResult21, .12)],
  steps: [...stanceSteps(9, 14), createScriptedStep("R", 2.86, 3.1, -13, 2, -22, 4), createScriptedStep("L", 4, 4.26, 9, 3, 16, 4)]
});
const dribbleSettings17 = {
  hip: [1.6, -3.2, 0],
  pel: [6, 5, -3],
  sp: [8, 8, 3],
  L: [14, 46, 24, 30],
  R: [16, 18, -22, 58],
  lw: [-20, -34, 0],
  rw: [40, 36, 0]
};
const stancePoseLoosen = stancePoseTurn("stage:loosen", 5, [keyframe(0, {
  ...weightLeft,
  hip: [4.6, -3.6, .3],
  pel: [4, -9, -8.8],
  sp: [5, 9, 11],
  hd: [-5, 6, -5],
  L: [14, 20, -6, 44],
  R: [2, 22, 6, 40]
}), keyframe(1.1, {
  hip: [3, -4, .3],
  hd: [-5, 16, -4]
}), keyframe(1.5, {
  hip: [0, -5.4, 0],
  pel: [7, 0, 0],
  sp: [10, 0, 0],
  hd: [8, 0, 0],
  ...pairedArms([8, 22, -4, 40], [10, 0, 0], [6, -14])
}), ...[0, 1, 2, 3, 4, 5].map(item => keyframe(1.68 + item * .16, item % 2 ? mirroredKeys(dribbleSettings17) : dribbleSettings17)), keyframe(2.9, {
  hip: [-3.2, -3.2, 0],
  pel: [4, 6, 6.8],
  sp: [4, -5, -8.4],
  hd: [12, 0, 22],
  ...pairedArms([4, 22, 6, 28], [24, 8, 0], [20, -4], [-3, 0])
}), keyframe(3.3, {
  hd: [21, 0, 0]
}), keyframe(3.7, {
  hd: [11, 0, -22]
}), keyframe(4.1, {
  hd: [-14, 0, -6],
  sp: [-4, -5, -8.4],
  hip: [-2, -1.6, .6],
  lc: [8, -5],
  rc: [8, -5]
}), keyframe(5, {
  hd: [-4, -8, 3],
  sp: [3, -4, -7],
  hip: [-4, -2.4, 0],
  lc: [0, 0],
  rc: [0, 0]
})], {
  live: 1,
  face: "focus",
  steps: [...stanceSteps(9.5, 15), createScriptedStep("R", 1.6, 1.74, -11, -3, -18, 3), createScriptedStep("L", 1.78, 1.92, 11, 2, 16, 3), createScriptedStep("R", 1.96, 2.1, -9, -3, -18, 3), createScriptedStep("L", 2.12, 2.26, 9, 2, 16, 3)]
});
const stancePoseFolded = stancePoseTurn("stage:folded", 6.7, [keyframe(0, {
  ...relaxedPose,
  hip: [-3.6, -1.8, 1],
  pel: [-3, 5, 6],
  sp: [1, -5, -8],
  hd: [0, 2, 2],
  L: [34, 34, -20, 76],
  R: [40, 36, -20, 72],
  lc: [2, 4],
  rc: [4, 6]
}), keyframe(.4, {
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96],
  lc: [2, 6],
  rc: [4, 8]
}), keyframe(1, {
  hd: [-3, -26, 3],
  sp: [-1, -12, -8]
}), keyframe(1.5, {
  hip: [0, -3, 1],
  pel: [-1, 4, 0],
  sp: [2, 0, 0],
  hd: [1, -10, 0]
}), keyframe(2, {
  hip: [5.4, -2, 1],
  pel: [-3, -6, -9],
  sp: [0, 8, 12],
  hd: [-3, 8, -5]
}), keyframe(2.5, {
  sp: [3, 4, 11],
  hd: [3, 0, -3],
  rc: [0, 2],
  L: [32, 20, -50, 100]
}), keyframe(2.9, {
  sp: [-5, 4, 11],
  hd: [-9, -4, -8],
  L: [24, 36, 14, 78],
  R: [30, 46, 26, 70],
  lw: [-60, -6, 0],
  rw: [-70, -10, 0],
  lf: [10, -18],
  rf: [8, -20],
  lc: [14, 2],
  rc: [15, 2]
}, "out"), keyframe(3.6, {
  hd: [-8, 8, -10],
  lc: [12, 0],
  rc: [13, 0],
  hip: [6.2, -2.2, 1]
}), keyframe(4.4, {
  hip: [1, -3, 1],
  pel: [-2, 0, -1],
  sp: [3, 0, 2],
  hd: [2, 0, 0],
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96],
  lw: weightLeft.lw,
  rw: weightLeft.rw,
  lf: weightLeft.lf,
  rf: weightLeft.rf,
  lc: [2, 6],
  rc: [4, 8]
}), keyframe(5, {
  hip: [-4.6, -1.8, 1],
  pel: [-3, 6, 8],
  sp: [-3, -6, -10],
  hd: [-10, -4, 5]
}), keyframe(5.4, {
  hd: [3, -6, 3]
}), keyframe(5.7, {
  hd: [-7, -5, 4]
}), keyframe(6.1, {
  L: [34, 30, -24, 78],
  R: [40, 32, -24, 74]
}), keyframe(6.7, {
  hd: [-3, 4, 3],
  hip: [-4, -2, 1],
  L: [8, 22, 0, 34],
  R: [10, 22, 0, 36],
  lc: [0, 0],
  rc: [0, 0]
})], {
  live: .9,
  face: [[0, "neutral"], [2.8, "smug"]],
  touch: [...bothHands(.42, 2.3, shirtTargets, .36), ...bothHands(4.5, 5.9, shirtTargets, .45)],
  steps: [...stanceSteps(10.5, 20, 1, -1), createScriptedStep("L", 1.5, 1.8, 15, 3, 26, 5), createScriptedStep("R", 4.2, 4.5, -8, 2, -22, 5)]
});
const stancePoseBelly = stancePoseTurn("stage:belly", 5.8, [keyframe(0, {
  ...relaxedPose,
  hip: [3.3, -2, 1.4],
  pel: [-3, -5, -6.4],
  sp: [3, 5, 7.8],
  hd: [-2, 0, -2],
  L: [2, 22, 4, 28],
  R: [4, 22, 4, 30]
}), keyframe(1.3, {
  hip: [4.2, -2.4, 1.4],
  hd: [-3, 16, -4]
}), keyframe(1.9, {
  hip: [0, -2.6, 1.6],
  sp: [4, 0, 0],
  ...pairedArms([20, 30, -20, 60])
}), keyframe(2.5, {
  hip: [0, -2.2, 2.6],
  pel: [-7, 0, 0],
  sp: [-2, 0, 0],
  hd: [-4, 4, 0],
  ...pairedArms([26, 24, -40, 80])
}), keyframe(3.5, {
  hip: [0, -1.6, 3],
  sp: [-7, 0, 0],
  hd: [-13, -4, 0],
  lc: [6, 0],
  rc: [6, 0]
}), keyframe(4.2, {
  sp: [2, 0, 0],
  hd: [2, 0, 0],
  hip: [-1, -2.6, 1.6],
  lc: [-2, 0],
  rc: [-2, 0]
}), keyframe(5, {
  hip: [-3.4, -2, 1.4],
  pel: [-3, 4, 6.4],
  sp: [3, -5, -6.2],
  hd: [-3, -10, 3],
  L: [2, 24, 4, 28],
  R: [4, 24, 4, 30],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(5.8, {
  hd: [-2, -4, 2]
})], {
  live: 1,
  face: "grin",
  touch: bothHands(2.5, 4.1, claspTargets, .45),
  steps: stanceSteps(11, 20)
});
const stancePosePockets = stancePoseTurn("stage:pockets", 6.4, [keyframe(0, {
  ...weightLeft,
  hip: [5.8, -2, .6],
  pel: [-1, -8, -11.2],
  sp: [2, 8, 14],
  hd: [-5, 0, -5],
  L: [-10, 16, 6, 40],
  R: [-10, 18, 6, 40],
  lc: [4, 0],
  rc: [4, 0]
}), keyframe(.9, {
  hd: [-4, 22, -4],
  hip: [6.4, -2.2, .6]
}), keyframe(1.5, {
  hd: [-7, 6, -10],
  sp: [-4, 6, 13],
  lc: [15, 3],
  rc: [15, 3],
  L: [-8, 26, 10, 50],
  R: [-8, 28, 10, 50]
}), keyframe(2.1, {
  hd: [-2, 2, -4],
  sp: [4, 6, 10],
  lc: [2, 0],
  rc: [2, 0],
  L: [-10, 16, 6, 40],
  R: [-10, 18, 6, 40]
}), keyframe(2.6, {
  hip: [-5, -3, -1],
  pel: [0, 14, 9.6],
  sp: [8, -12, -12],
  hd: [14, 16, 4]
}), keyframe(2.92, {
  hip: [-5.6, -2.4, 0],
  pel: [-7, -14, 9.6],
  sp: [13, 10, -12],
  hd: [8, 0, 5]
}, "hit"), keyframe(3.4, {
  hd: [-3, 14, 3],
  pel: [-2, -4, 10],
  sp: [2, 2, -12.6],
  hip: [-5.8, -2, .6]
}), keyframe(4.1, {
  hd: [-7, 34, 0],
  sp: [-2, 10, -11]
}), keyframe(4.7, {
  hip: [-1, -3, 0],
  pel: [2, 0, 1],
  sp: [6, 0, -1],
  hd: [2, 14, 0]
}), keyframe(5.3, {
  hip: [4.6, -2, 1.4],
  pel: [-3, -14, -9.6],
  sp: [-4, -4, 12],
  hd: [-8, 18, -8],
  lc: [7, -2],
  rc: [7, -2]
}), keyframe(6.4, {
  hip: [5.4, -2.2, .8],
  hd: [-5, 10, -6],
  sp: [0, 2, 13],
  lc: [4, 0],
  rc: [4, 0]
})], {
  live: .9,
  face: [[0, "smug"], [2.4, "neutral"], [3.6, "smug"]],
  touch: bothHands(...dribbleTable22, lowHipTargets),
  steps: [...stanceSteps(8, 16, 3, -3), createScriptedStep("L", 2.62, 2.94, 9, 21, 10, 5, 8), createScriptedStep("L", 3.3, 3.7, 9, 0, 22, 5), createScriptedStep("R", 4.5, 4.8, -9, 5, -24, 4)]
});
const stancePoseShades = stancePoseTurn("stage:shades", 5.4, [keyframe(0, {
  ...weightLeft,
  hip: [-5.9, -2, .5],
  pel: [1, 8, 12.8],
  sp: [1, -10, -15.5],
  hd: [-3, 4, 5],
  L: [-22, 42, 8, 92],
  R: [2, 14, 4, 22]
}), keyframe(1.6, {
  hd: [-4, -4, 6],
  hip: [-5.2, -2.2, .5]
}), keyframe(2.4, {
  hd: [7, -4, 2],
  sp: [4, -8, -14],
  R: [66, 34, 10, 110],
  rw: [30, 0, 0],
  rf: [30, -10]
}), keyframe(2.9, {
  hd: [2, 0, 3]
}), keyframe(3.35, {
  hd: [-11, 6, 6],
  R: [50, 48, 34, 44],
  rw: [10, -30, 0],
  rf: [6, -24],
  sp: [-3, -7, -17.1],
  hip: [-6.4, -1.6, .8]
}, "out"), keyframe(4.3, {
  R: [2, 16, 4, 24],
  rw: [24, 8, 0],
  rf: [30, 6],
  hd: [-4, 16, 6],
  sp: [0, -10, -15]
}), keyframe(5.4, {
  hd: [-3, 20, 4],
  hip: [-5, -2, .5]
})], {
  live: .8,
  face: "smug",
  touch: [touchWindow(0, ...dribbleTable22, highHipTargets[0]), touchWindow(1, 2.4, 2.96, glassesTarget, .36)],
  steps: stanceSteps(8.5, 14, -3, 3)
});
const stancePoseAtEase = stancePoseTurn("stage:ease", 7, [keyframe(0, {
  ...relaxedPose,
  hip: [0, -1.4, 0],
  pel: [0, 0, 0],
  sp: [-1, 0, 0],
  hd: [1, 0, 0],
  ...pairedArms([-4, 30, 6, 34], [24, 8, 0], [30, 6])
}), keyframe(.62, {
  ...pairedArms([-20, 22, -30, 60], [24, 8, 0], [30, 6], [0, -8]),
  sp: [-4, 0, 0]
}), keyframe(.86, {
  hd: [0, 24, -1],
  sp: [-3, 6, 0]
}), keyframe(1.2, {
  hip: [5, -3, .6],
  pel: [1, 16, -4],
  sp: [-1, 4, 5],
  hd: [1, 14, 0]
}), keyframe(1.7, {
  hip: [11, -2, .6],
  pel: [0, 22, 3],
  sp: [-3, 2, -4],
  hd: [0, 4, 0]
}), keyframe(2.1, {
  hip: [12, -1.4, 0],
  pel: [0, 12, 0],
  sp: [-6, 6, 0],
  hd: [-2, 20, 0]
}), keyframe(3.1, {
  hd: [-1, 30, -2]
}), keyframe(3.7, {
  hd: [2, -14, 1],
  sp: [-3, -8, 0],
  hip: [9, -2, 0]
}), keyframe(4.2, {
  hip: [3, -3, .6],
  pel: [1, -18, 4],
  sp: [-1, -4, -5],
  hd: [1, -16, 0]
}), keyframe(4.7, {
  hip: [-4, -2, .6],
  pel: [0, -20, -3],
  sp: [-3, -2, 4],
  hd: [0, -6, 0]
}), keyframe(5.2, {
  hip: [-6, -1.4, 0],
  pel: [0, -6, 0],
  sp: [-6, 0, 0],
  hd: [-3, 4, 0]
}), keyframe(5.7, {
  hd: [7, 0, 0]
}), keyframe(6.1, {
  hd: [-4, 0, 0]
}), keyframe(6.5, {
  ...pairedArms([-14, 32, -6, 44], [24, 8, 0], [24, 0], [0, -4])
}), keyframe(7, {
  hd: [0, -10, 0],
  sp: [-1, -3, 0],
  ...pairedArms([4, 24, 0, 28], [24, 8, 0], [22, 0])
})], {
  live: .8,
  face: "neutral",
  touch: bothHands(.62, 6.1, foldedHandTargets, .4),
  steps: [...stanceSteps(8, 12, 0, 0), createScriptedStep("L", .9, 1.25, 23, 1, 26, 6), createScriptedStep("R", 1.4, 1.8, 4, 0, -8, 6), createScriptedStep("R", 3.85, 4.2, -14, 1, -26, 6), createScriptedStep("L", 4.4, 4.8, 3, 0, 10, 6)]
});
const stancePoseBehindHead = stancePoseTurn("stage:nape", 5.8, [keyframe(0, {
  ...weightLeft,
  hip: [4.9, -2.4, 1.4],
  pel: [-3, -8, -11.2],
  sp: [7, 9, 14],
  hd: [-3, -4, -7],
  L: [6, 10, 4, 24],
  R: [-4, 13, 6, 18],
  lc: [-3, 3],
  rc: [-4, 4]
}), keyframe(1.6, {
  hip: [5.8, -2.6, 1.4],
  hd: [-3, 5, -8]
}), keyframe(2.3, {
  hip: [0, -3, .6],
  pel: [0, 0, 0],
  sp: [4, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([40, 88, 66, 120], [24, 8, 0], [30, 6], [6, 0])
}), keyframe(2.9, {
  hip: [-4.6, -1.8, 1.8],
  pel: [-5, 5, 9.6],
  sp: [-7, -5, -14],
  hd: [-3, 2, 4],
  ...pairedArms([30, 116, 84, 130])
}), keyframe(3.9, {
  hip: [-5.2, -1.6, 2.2],
  sp: [-11, -5, -17],
  hd: [-8, -10, 6]
}), keyframe(4.3, {
  sp: [-6, -4, -12]
}), keyframe(4.8, {
  hip: [0, -3, 1],
  pel: [0, 0, 0],
  sp: [4, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([30, 78, 50, 80], [0, 0, 0], [12, -8])
}), keyframe(5.5, {
  L: [6, 14, 4, 26],
  R: [-4, 17, 6, 22],
  lc: [-3, 3],
  rc: [-4, 4]
}), keyframe(5.8, {
  hip: [3.3, -2.6, 1.2],
  pel: [-2, -6, -8],
  sp: [7, 6, 9.3],
  hd: [-2, -4, -4]
})], {
  live: 1,
  face: [[0, "smug"], [2.8, "grin"], [4.9, "smug"]],
  touch: bothHands(2.9, 4.3, templeTargets, .5),
  steps: stanceSteps(9, 18, 2, -2)
});
const stancePoseBeat = (() => {
  const options2 = {
    hip: [4.8, -3, .6],
    pel: [3, -9, -9.6],
    sp: [6, 14, 14],
    hd: [-2, -4, -6],
    L: [34, 26, -10, 80],
    R: [6, 24, 4, 46],
    lc: [10, 5],
    rc: [-3, -4]
  };
  const value = mirroredKeys(options2);
  const options3 = {
    hip: [1.6, -5.8, .6],
    hd: [6, 0, -3],
    sp: [9, 4, 5]
  };
  const value2 = .52;
  return stancePoseTurn("stage:beat", value2 * 8, [keyframe(0, {
    ...weightLeft,
    ...options2
  }), keyframe(value2 * .5, options3), keyframe(value2, value), keyframe(value2 * 1.5, mirroredKeys(options3)), keyframe(value2 * 2, options2), keyframe(value2 * 2.5, options3), keyframe(value2 * 3, {
    ...value,
    R: [54, 40, 0, 96],
    rf: [56, 20]
  }), keyframe(value2 * 3.5, {
    ...mirroredKeys(options3),
    rf: [16, -10]
  }), keyframe(value2 * 4, {
    ...options2,
    hip: [6, -5, 0],
    sp: [2, 22, 12],
    hd: [-6, 12, -8]
  }), keyframe(value2 * 4.5, {
    hip: [6.4, -8, 0],
    hd: [2, 14, -4]
  }), keyframe(value2 * 5, {
    hip: [6, -4, 0],
    sp: [2, 10, 16],
    hd: [-7, 14, -8]
  }), keyframe(value2 * 5.5, options3), keyframe(value2 * 6, {
    ...value,
    L: [20, 62, 10, 40],
    lw: [-40, 0, 0],
    lf: [8, -14]
  }), keyframe(value2 * 6.5, {
    ...mirroredKeys(options3)
  }), keyframe(value2 * 7, options2), keyframe(value2 * 8, {
    ...weightLeft,
    hd: [-4, 8, -3]
  })], {
    live: .5,
    face: "grin",
    steps: [...stanceSteps(10, 18), createScriptedStep("L", value2 * 3.5, value2 * 4, 14, 3, 24, 4), createScriptedStep("L", value2 * 5.5, value2 * 6, 10, 2, 18, 4)]
  });
})();
const stancePoseHero = stancePoseTurn("stage:hero", 6.2, [keyframe(0, {
  ...relaxedPose,
  hip: [-3.6, -1.4, 1],
  pel: [-4, 7, 7],
  sp: [-6, -8, -9],
  hd: [-4, 3, 3],
  ...pairedArms([-20, 44, 8, 92], [24, 8, 0], [76, 26], [2, -6])
}), keyframe(1.2, {
  hd: [-7, -6, 3],
  sp: [-11, -8, -9],
  lc: [8, -9],
  rc: [8, -9]
}), keyframe(1.9, {
  hd: [-4, -14, 2],
  sp: [-4, -8, -8],
  lc: [1, -5],
  rc: [1, -5]
}), keyframe(2.4, {
  hip: [0, -3.4, 1],
  pel: [2, -4, 0],
  sp: [2, 0, 0],
  hd: [2, -6, 0],
  R: [34, 44, -10, 96],
  rf: [20, -4],
  rw: [24, 0, 0]
}), keyframe(2.9, {
  hip: [5.4, -3, 4],
  pel: [2, -24, -6],
  sp: [-2, -14, 9],
  hd: [-5, -14, -3],
  look: .2,
  R: [76, 66, 0, 122],
  rw: [40, 10, 0],
  rf: [6, 6],
  rc: [10, 4]
}, "out"), keyframe(3.8, {
  hd: [-7, 12, -2],
  sp: [-3, -2, 9],
  hip: [6, -3, 4.4]
}), keyframe(4.2, {
  hd: [-6, 4, -2]
}), keyframe(4.7, {
  hip: [2, -2.6, 2],
  pel: [-2, 0, -2],
  sp: [-2, 4, 3],
  hd: [-3, 10, 0],
  look: 1,
  R: [-10, 50, 8, 90],
  rf: [60, 20],
  rw: [24, 8, 0],
  rc: [2, -6]
}), keyframe(5.2, {
  hip: [4.6, -1.4, 1],
  pel: [-4, -7, -8],
  sp: [-9, 8, 10],
  hd: [-9, 0, -4],
  R: [-20, 44, 8, 92],
  rf: [76, 26]
}), keyframe(6.2, {
  hd: [-5, 10, -3],
  sp: [-6, 9, 10]
})], {
  live: .8,
  face: "smug",
  touch: [touchWindow(0, ...dribbleTable22, beltTargets[0]), touchWindow(1, -1, 2, beltTargets[1], .36), touchWindow(1, 2.9, 4.1, browTarget, .4), touchWindow(1, 5, 99, beltTargets[1], .4)],
  steps: [...stanceSteps(11, 24, 0, 0), createScriptedStep("L", 2.4, 2.76, 12, 16, 22, 6), createScriptedStep("L", 4.3, 4.64, 12, 1, 24, 6)]
});
const stancePoseHeart = stancePoseTurn("stage:heart", 5.2, [keyframe(0, {
  ...relaxedPose,
  hip: [3.4, -1.6, .8],
  pel: [-3, -7, -7],
  sp: [-5, 8, 9],
  hd: [-4, 0, -3],
  L: [-20, 44, 8, 92],
  lf: [76, 26],
  R: [0, 18, 8, 28]
}), keyframe(.6, {
  hd: [-3, 14, -3],
  hip: [2.4, -2.4, .4]
}), keyframe(1, {
  R: [66, 54, -4, 90],
  rf: [76, 26],
  hd: [-5, 2, -2],
  rc: [9, -6],
  sp: [-9, 2, 9]
}, "out"), keyframe(1.26, {
  sp: [3, 11, 8],
  R: [46, 30, -50, 112],
  rc: [0, 6],
  hip: [2, -3.4, 1]
}, "hit"), keyframe(1.56, {
  sp: [-8, 5, 9],
  R: [60, 48, -20, 90],
  rc: [6, -3]
}), keyframe(1.8, {
  sp: [3, 11, 8],
  R: [46, 30, -50, 112],
  rc: [0, 6],
  hd: [2, 0, -2]
}, "hit"), keyframe(2.3, {
  sp: [-7, 8, 9],
  hd: [-11, 0, -5],
  hip: [4.8, -1.2, 1]
}), keyframe(2.8, {
  hd: [-11, 6, -6]
}), keyframe(3.3, {
  R: [80, 40, 10, 34],
  rw: [40, -10, 0],
  rf: [70, 26],
  rc: [8, 6],
  sp: [0, 14, 6],
  hip: [2, -3, 2.4],
  pel: [2, -2, -3],
  hd: [-5, 0, -2]
}, "out"), keyframe(3.9, {
  R: [84, 34, 10, 24],
  hd: [-9, 0, -5]
}), keyframe(4.5, {
  R: [4, 24, 8, 34],
  rw: [24, 8, 0],
  rf: [30, 6],
  rc: [0, 0],
  sp: [-3, 6, 9],
  pel: [-3, -7, -7],
  hip: [4, -1.8, .8],
  hd: [-4, -10, -2]
}), keyframe(5.2, {
  hd: [-5, -6, -2],
  R: [0, 20, 8, 28]
})], {
  live: .7,
  face: [[0, "smug"], [1, "focus"], [2.3, "smug"]],
  touch: [touchWindow(0, ...dribbleTable22, beltTargets[0]), touchWindow(1, 1.24, 1.32, chestTarget, .16), touchWindow(1, 1.78, 2.8, chestTarget, .14)],
  steps: [...stanceSteps(10, 20, 2, -2), createScriptedStep("R", 3, 3.3, -9, 9, -16, 5), createScriptedStep("R", 4.2, 4.5, -10, -2, -24, 5)]
});
const stancePoseLean = stancePoseTurn("stage:lean", 4.8, [keyframe(0, {
  ...relaxedPose,
  hip: [2, -2.4, 0],
  sp: [4, 4, 2],
  hd: [-4, 0, 0],
  ...relaxedArms
}), keyframe(.5, {
  hip: [0, -6, -3],
  pel: [22, 0, 0],
  sp: [14, 0, 0],
  hd: [-16, 0, 0],
  ...pairedArms([34, 16, 0, 26])
}), keyframe(1, {
  hip: [0, -10, -8],
  pel: [38, 0, 2],
  sp: [22, 0, 2],
  hd: [-34, 0, 2],
  ...pairedArms([24, 12, 4, 18], [24, 8, 0], [16, 4], [8, 0])
}), keyframe(1.9, {
  hip: [2.6, -10.6, -8],
  pel: [38, -4, -4],
  sp: [20, -6, -3],
  hd: [-36, 14, 4]
}), keyframe(2.8, {
  hip: [-2.6, -10.6, -8],
  pel: [38, 4, 4],
  sp: [20, 6, 3],
  hd: [-36, -14, -4]
}), keyframe(3.3, {
  sp: [26, 0, 0],
  hd: [-26, 0, 0]
}), keyframe(3.6, {
  hip: [0, -9, -7],
  sp: [14, 0, 0],
  hd: [-34, 0, 0],
  lc: [12, 0],
  rc: [12, 0]
}), keyframe(4.2, {
  hip: [1, -3, 0],
  pel: [4, 0, -2],
  sp: [-3, 0, 3],
  hd: [-8, 0, 0],
  ...pairedArms([10, 26, 4, 36], [24, 8, 0], [20, 0], [2, 0])
}, "out"), keyframe(4.8, {
  hip: [3, -2.4, 0],
  hd: [-4, 6, -2],
  sp: [0, 4, 5]
})], {
  live: 1,
  base: relaxedPose,
  face: [[0, "focus"], [1, "smug"], [3.4, "grin"]],
  touch: bothHands(.9, 3.66, kneeTargets, .34),
  steps: stanceSteps(12, 22, 1, -1)
});
const stancePosePonder = stancePoseTurn("stage:ponder", 5.4, [keyframe(0, {
  ...weightLeft,
  hip: [4.4, -2, 0],
  hd: [-3, 6, -4],
  ...relaxedArms
}), keyframe(.7, {
  hip: [2, -2.6, .4],
  sp: [3, 2, 4],
  L: [40, 18, -44, 80],
  R: [46, 26, -20, 90]
}), keyframe(1.2, {
  hip: [-4.6, -2, .8],
  pel: [-1, 8, 9],
  sp: [2, -9, -11],
  hd: [3, 6, 8],
  L: [44, 8, -58, 92],
  R: [58, 14, -20, 128],
  rf: [30, -6],
  lf: [20, 0],
  lc: [2, 6],
  rc: [4, 4]
}, "out"), keyframe(2.2, {
  hd: [0, 14, 10],
  hip: [-5.2, -2.2, .8]
}), keyframe(3, {
  hd: [2, -12, 3],
  sp: [4, -5, -10]
}), keyframe(3.7, {
  hd: [-7, -4, 6],
  hip: [-4.6, -1.8, 1]
}), keyframe(4.1, {
  hd: [5, -2, 6]
}), keyframe(4.7, {
  R: [44, 30, 0, 70],
  L: [24, 22, -20, 50],
  rf: [16, -10],
  hd: [-6, 0, 4],
  sp: [0, -6, -8]
}, "out"), keyframe(5.4, {
  ...relaxedArms,
  hip: [-4, -2, 0],
  hd: [-4, 6, 3]
})], {
  live: .8,
  face: [[0, "neutral"], [1, "focus"], [3.6, "smug"]],
  touch: [touchWindow(0, 1.1, 4.2, {
    ...wristTarget,
    at: [[2, -14.5, 16.5]]
  }, .34), touchWindow(1, 1.14, 4.24, {
    ...beardTarget,
    at: [[-1, .2, 9.6]]
  }, .34)],
  steps: stanceSteps(8.5, 16, 3, -2)
});
const stancePoseShy = stancePoseTurn("stage:shy", 5.6, [keyframe(0, {
  ...weightLeft,
  hip: [5, -1.8, .8],
  pel: [-2, -14, -8],
  sp: [-1, 12, 11],
  hd: [2, 6, 6],
  L: [-2, 16, 6, 16],
  R: [-8, 34, 0, 38],
  rw: [30, 0, 0],
  rf: [30, 0],
  rc: [0, -2],
  lc: [0, -2]
}), keyframe(.55, {
  L: [-6, 13, 6, 10],
  R: [-34, 12, -34, 74],
  rw: [40, 0, 0],
  rf: [44, 10],
  rc: [0, -8],
  lc: [2, -6]
}), keyframe(.8, {
  pel: [-2, 16, -8],
  sp: [-1, -4, 12],
  hd: [5, 10, 8],
  hip: [5.6, -2.2, .6]
}), keyframe(1.5, {
  pel: [-2, -18, -8],
  sp: [-2, 16, 12],
  hd: [0, -8, 9]
}), keyframe(2.2, {
  pel: [-2, 14, -8],
  sp: [-3, -2, 12],
  hd: [-2, 4, 10],
  hip: [5.6, -1.8, .8]
}), keyframe(2.8, {
  hd: [-5, 6, 12],
  lc: [9, 0],
  rc: [6, -6],
  sp: [-5, 4, 13]
}), keyframe(3.3, {
  hd: [6, -14, 4],
  lc: [1, -6],
  rc: [0, -8],
  sp: [2, 2, 9]
}), keyframe(3.8, {
  hip: [1, -3, .4],
  pel: [0, 0, 0],
  sp: [1, 0, 0],
  hd: [2, -6, 0]
}), keyframe(4.4, {
  hip: [-5, -1.8, .8],
  pel: [-2, 16, 9],
  sp: [-1, -14, -12],
  hd: [0, -8, -6]
}), keyframe(5, {
  pel: [-2, -8, 9],
  sp: [-2, 4, -12],
  hd: [-3, 4, -8],
  R: [-28, 30, -14, 54]
}), keyframe(5.6, {
  hd: [-2, 0, -7],
  pel: [-2, 0, 9],
  sp: [-2, -2, -12],
  R: [2, 24, 0, 30],
  rw: weightLeft.rw,
  rf: [22, 0],
  rc: [0, 0],
  lc: [0, 0]
})], {
  live: .9,
  face: [[0, "neutral"], [2.4, "grin"]],
  touch: [touchWindow(1, .55, 4.7, {
    on: "armL",
    at: [[-3.6, -17, -3.6]],
    n: [-.5, 0, -.85],
    f: [.85, .3, -.3],
    e: [-.6, -.4, -.7]
  }, .4)],
  steps: [createScriptedStep("L", 0, .22, 6, 1, 10, 3), createScriptedStep("R", .12, .44, -10, 9, -8, 3), createScriptedStep("R", .5, .95, -15, 6, -44, 1.6, 26), createScriptedStep("R", 1.15, 1.6, -7, 12, 4, 1.6, 26), createScriptedStep("R", 1.8, 2.25, -14, 7, -40, 1.6, 26), createScriptedStep("R", 3.2, 3.55, -6.5, 1, -12, 3), createScriptedStep("L", 3.8, 4.15, 9, 9, 6, 3), createScriptedStep("L", 4.4, 4.9, 14, 6, 40, 1.6, 26)]
});
const stancePoseCircles = (() => {
  const apply = (first, second = 1) => {
    const value = Math.sin(first) * second;
    const value2 = Math.cos(first) * second;
    return {
      hip: [9.6 * value, -4 - 1.2 * value2, 6.4 * value2],
      pel: [-12 * value2, 4 * value, -11 * value],
      sp: [12 * value2, -5 * value, 13 * value],
      hd: [-5 - 4 * value2, 0, -3 * value]
    };
  };
  const apply2 = (x, y, length, w) => Array.from({
    length
  }, (first, second) => keyframe(x + second * w, apply(y * (second + 1) * (Math.PI / 4))));
  return stancePoseTurn("stage:circles", 5.6, [keyframe(0, {
    ...weightLeft,
    ...pairedArms([-22, 42, 8, 92], [-8, -42, 10], [36, -10]),
    hip: [3, -2, 0],
    hd: [-4, 4, -2]
  }), keyframe(.5, apply(0, .8)), ...apply2(.75, 1, 8, .24), keyframe(2.86, apply(0, .6)), ...apply2(3.06, -1, 7, .21), keyframe(4.7, {
    hip: [-4.6, -1.8, .6],
    pel: [1, 7, 8],
    sp: [-3, -8, -10],
    hd: [-7, 6, 5]
  }, "out"), keyframe(5.6, {
    hd: [-5, -4, 5],
    hip: [-5, -2, .4]
  })], {
    live: .6,
    face: [[0, "neutral"], [3, "grin"]],
    touch: bothHands(...dribbleTable22, highHipTargets),
    steps: stanceSteps(12, 20, 0, 0)
  });
})();
// Lower the athlete into a crouch without the ball, start the two hand contacts 0.05 seconds apart and switch to a grin at 4.6 seconds as the athlete rises.
const stancePosePerch = stancePoseTurn("stage:perch", 6, [keyframe(0, {
  ...relaxedPose,
  hd: [-4, 0, 0]
}), keyframe(.35, {
  hip: [0, -8, -2],
  pel: [18, 0, 0],
  sp: [10, 0, 0],
  ...pairedArms([30, 24, -10, 50])
}), keyframe(.9, {
  hip: [0, -32.6, -7],
  pel: [17, 0, 0],
  sp: [37, 0, 0],
  hd: [-26, 0, 0],
  ...pairedArms([66, 12, -44, 58], [16, 12, 0], [36, 4], [0, 10])
}, "out"), keyframe(1.1, {
  hip: [0, -31.6, -7]
}), keyframe(2, {
  hip: [2, -32.2, -7],
  hd: [-26, 26, 2],
  sp: [36, 9, 5]
}), keyframe(3, {
  hip: [-2, -32.2, -7],
  hd: [-28, -26, -2],
  sp: [37, -9, -5]
}), keyframe(3.5, {
  hd: [-8, -6, 0],
  sp: [42, 0, 0]
}), keyframe(4.1, {
  hd: [-32, 0, 0],
  sp: [31, 0, 0],
  hip: [0, -31.6, -6.6]
}), keyframe(4.5, {
  hip: [0, -33.6, -6.8],
  sp: [37, 0, 0]
}), keyframe(5.1, {
  hip: [0, -4, 0],
  pel: [8, 0, 0],
  sp: [4, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([16, 30, 0, 30], [24, 8, 0], [10, -6], [0, 0])
}), keyframe(5.35, {
  hip: [.6, 0, .6],
  pel: [-1, 0, 0],
  sp: [-5, 0, 0],
  hd: [-9, 0, 0],
  ...pairedArms([-6, 30, 10, 20], [10, 0, 0], [10, -10], [3, -4])
}), keyframe(6, {
  hip: [3, -2, 0],
  pel: [2, -5, -5],
  sp: [0, 5, 6],
  hd: [-4, 4, -2],
  ...relaxedArms
})], {
  base: relaxedPose,
  live: .9,
  face: [[0, "neutral"], [.9, "smug"], [4.6, "grin"]],
  steps: [createScriptedStep("L", .02, .24, 13, 1, 30, 4), createScriptedStep("R", .14, .36, -13, -1, -30, 4), createScriptedStep("L", 5.1, 5.34, 8.5, 2, 16, 3), createScriptedStep("R", 5.3, 5.54, -8.5, -3, -20, 3)],
  touch: bothHands(.9, 4.6, offeringTargets, .4)
});
const stancePoseSleeve = stancePoseTurn("stage:sleeve", 6, [keyframe(0, {
  ...weightLeft,
  hip: [2, -2.2, 0],
  pel: [1, 36, -5],
  sp: [-1, 14, 6],
  hd: [-4, -44, -6],
  look: .4,
  L: [-16, 16, 6, 40],
  R: [4, 12, 4, 18]
}), keyframe(.9, {
  hd: [-7, -50, -8],
  sp: [-4, 16, 8],
  hip: [3, -1.8, .4]
}), keyframe(1.4, {
  hd: [3, -10, 0],
  sp: [4, 2, 3],
  pel: [4, 24, -2],
  hip: [0, -3.4, .6]
}), keyframe(1.9, {
  pel: [3, -6, 4],
  sp: [2, -10, -4],
  hd: [0, 12, 0],
  hip: [-3.6, -3, 1],
  R: [16, 20, 0, 40]
}), keyframe(2.5, {
  pel: [0, -36, 6],
  sp: [-3, -16, -8],
  hd: [-6, 44, 6],
  hip: [-3.4, -1.8, .4],
  R: [66, 26, -40, 112],
  rw: [20, 0, 0],
  rf: [30, 10],
  rc: [6, 4]
}, "out"), keyframe(3, {
  R: [60, 40, -20, 104],
  hd: [-9, 48, 9],
  sp: [-6, -18, -9]
}), keyframe(3.7, {
  hd: [-7, 46, 7],
  R: [2, 14, 4, 22],
  rw: [24, 8, 0],
  rf: [30, 6],
  rc: [0, 0],
  sp: [-2, -15, -8]
}), keyframe(4.4, {
  hd: [2, 14, 0],
  sp: [4, -4, 0],
  pel: [4, -16, 1],
  hip: [0, -3.2, .6]
}), keyframe(5, {
  pel: [0, 10, -8],
  sp: [-3, 8, 11],
  hd: [-6, -8, -5],
  hip: [5, -1.8, .4]
}, "out"), keyframe(6, {
  hd: [-4, 4, -4],
  hip: [5.6, -2, .4]
})], {
  live: .8,
  face: [[0, "neutral"], [2.6, "smug"]],
  touch: [touchWindow(0, ...dribbleTable22, lowHipTargets[0]), touchWindow(1, 2.4, 3, lapelTargets[1], .32)],
  steps: [createScriptedStep("L", 0, .24, 4, -4, 58, 4), createScriptedStep("R", .16, .44, -6, 5, 22, 4), createScriptedStep("R", 1.3, 1.62, -8, -2, -38, 5), createScriptedStep("L", 1.66, 2.02, 6, 6, -16, 5), createScriptedStep("L", 4.2, 4.54, 8, 2, 20, 5), createScriptedStep("R", 4.6, 4.9, -8.5, -2, -16, 4)]
});
const dribbleSettings18 = {
  hips: 0,
  legs: 0,
  torso: .4,
  head: .8
};
const dribbleResult22 = pairedArms([14, 64, 50, 34], [-70, -10, 0], [8, -22], [-2, -6]);
const dribbleResult23 = pairedArms([20, 44, 40, 50], [-80, -16, 0], [6, -22]);
const dribbleResult24 = pairedArms([54, 76, 54, 84], [-80, -16, 0], [6, -22], [10, 0]);
const stancePoseWalk = (value, value2, speed, value3, value4 = {}, value5 = {}) => {
  const {
    over,
    ...value42
  } = value4;
  return stancePoseTurn(value, value2, value3, {
    mask: {
      ...dribbleSettings18,
      ...over
    },
    base: relaxedPose,
    live: 0,
    planted: false,
    into: .3,
    out: value2 - .35,
    rise: 9,
    ...value42
  }, {
    speed,
    ...value5
  });
};
const stancePoseStrut = (value, value2, face, value3, value4 = {}) => stancePoseWalk("stage:strut", value, value2, [keyframe(0, {
  hd: [value3, 4, -2]
}), keyframe(value * .35, {
  hd: [value3, 22, -3]
}), keyframe(value * .55, {
  hd: [value3 - 3, 14, -2]
}), keyframe(value * .85, {
  hd: [value3, -12, 3]
})], {
  over: {
    torso: 0,
    L: 0,
    R: 0
  },
  face
}, value4);
const stancePoseWave = (first, second = {}) => stancePoseWalk("stage:wave", 2, first, [keyframe(0, {
  L: [60, 30, 0, 90],
  hd: [-4, 14, 0],
  sp: [2, 0, 0]
}), keyframe(.34, {
  L: [146, 30, 10, 40],
  lw: [60, -20, 0],
  lf: [4, -26],
  hd: [-8, 24, 2],
  sp: [-2, 8, 4],
  lc: [14, 0]
}, "out"), keyframe(.6, {
  L: [148, 46, 10, 26]
}), keyframe(.86, {
  L: [148, 24, 10, 42]
}), keyframe(1.1, {
  L: [146, 44, 10, 28]
}), keyframe(1.5, {
  L: [120, 34, 10, 60],
  hd: [-6, 16, 2],
  lc: [4, 0]
}), keyframe(2, {
  L: [40, 24, 0, 60]
})], {
  over: {
    R: 0
  },
  face: "grin"
}, second);
const stancePoseNoise = value => stancePoseWalk("stage:noise", 2.2, value, [keyframe(0, {
  ...dribbleResult23,
  hd: [-6, 6, 0],
  sp: [-2, 0, 0]
}), keyframe(.36, {
  ...dribbleResult24,
  hd: [-12, 14, 0],
  sp: [-7, 4, 0]
}, "out"), keyframe(.72, {
  ...dribbleResult23,
  hd: [-6, 0, 0],
  sp: [2, 0, 0]
}), keyframe(1.08, {
  ...dribbleResult24,
  hd: [-12, -16, 0],
  sp: [-7, -4, 0]
}, "out"), keyframe(1.44, {
  ...dribbleResult23,
  hd: [-6, -8, 0],
  sp: [2, 0, 0]
}), keyframe(1.8, {
  ...dribbleResult24,
  hd: [-14, 0, 0],
  sp: [-9, 0, 0]
}, "out"), keyframe(2.2, {
  hd: [-10, 0, 0]
})], {
  over: {
    L: .9,
    R: .9
  },
  face: "shout"
});
const stancePoseWide = value => stancePoseWalk("stage:open", 2.4, value, [keyframe(0, {
  ...dribbleResult22,
  ...pairedArms([10, 40, 30, 44], [-40, 0, 0], [16, -10]),
  hd: [-8, 6, 0],
  sp: [-5, 0, 0]
}), keyframe(.4, {
  ...dribbleResult22,
  hd: [-13, 10, 0],
  sp: [-10, 0, 0]
}, "out"), keyframe(1.6, {
  ...pairedArms([10, 72, 54, 26], [-76, -12, 0], [8, -22], [0, -8]),
  hd: [-14, -16, 0],
  sp: [-11, 0, 0]
}), keyframe(2.4, {
  hd: [-8, -4, 0],
  sp: [-4, 0, 0]
})], {
  over: {
    torso: .8,
    L: .9,
    R: .9
  },
  face: "grin"
});
const stancePosePocket = value => stancePoseWalk("stage:pocket", 4.4, value, [keyframe(0, {
  L: [-10, 16, 6, 40],
  hd: [-4, 6, -3]
}), keyframe(1.5, {
  hd: [-4, 24, -2]
}), keyframe(2.3, {
  hd: [-12, 18, -6]
}), keyframe(3, {
  hd: [-4, -2, 0]
}), keyframe(4, {
  hd: [-5, -18, 3]
})], {
  over: {
    R: 0,
    torso: 0
  },
  touch: [touchWindow(0, ...dribbleTable22, lowHipTargets[0])],
  face: "smug"
});
const stancePoseJump = (() => {
  const options2 = {
    hip: [0, -17, -2],
    pel: [26, 0, 0],
    sp: [16, 0, 0],
    hd: [-14, 0, 0],
    ...pairedArms([-26, 26, 0, 46], [24, 8, 0], [70, 20]),
    ll: [30, 6, 4, 50],
    rl: [30, 6, 4, 50]
  };
  const options3 = {
    hip: [0, 2, 1],
    pel: [2, -8, -4],
    sp: [-6, 6, 6],
    hd: [-16, 0, 0],
    R: [160, 14, 0, 26],
    L: [30, 48, 0, 88],
    rc: [12, 0],
    lc: [0, 0],
    ll: [14, 6, 4, 60],
    rl: [66, 8, 4, 104],
    la: [30, 0],
    ra: [34, 0]
  };
  const options4 = {
    ...options3,
    R: [168, 14, 0, 18],
    ll: [6, 6, 4, 34],
    rl: [40, 8, 4, 76]
  };
  return stancePoseTurn("win:jump", 3.5, [keyframe(0, {
    ...weightLeft,
    ...closedHands,
    hip: [0, -5, 0],
    pel: [10, 0, 0],
    sp: [8, 0, 0],
    ...pairedArms([20, 24, 0, 70], [24, 8, 0], [76, 26])
  }), keyframe(.2, options2), keyframe(.38, options3, "out"), keyframe(.66, options4), keyframe(.92, options2), keyframe(1.12, mirroredKeys(options3), "out"), keyframe(1.4, mirroredKeys(options4)), keyframe(1.72, {
    hip: [0, -11, 0],
    pel: [14, 0, 0],
    sp: [4, 0, 0],
    hd: [-10, 0, 0],
    ...pairedArms([10, 56, 30, 70], [0, 0, 0], [76, 26], [0, -6]),
    ll: [20, 6, 4, 30],
    rl: [20, 6, 4, 30]
  }, "out"), keyframe(2, {
    hip: [0, -7, 2],
    pel: [-2, 0, 0],
    sp: [-14, 0, 0],
    hd: [-24, 0, 0],
    ...pairedArms([-6, 66, 50, 48], [-50, 0, 0], [60, 10], [6, -8])
  }), keyframe(2.7, {
    hip: [1, -6, 2],
    hd: [-26, 10, 0],
    ...pairedArms([-8, 72, 50, 40], [-50, 0, 0], [40, 0], [6, -10])
  }), keyframe(3.5, {
    hip: [2, -4, 0],
    pel: [6, 0, 0],
    sp: [2, 0, 3],
    hd: [-8, 0, 0],
    ...pairedArms([14, 28, 0, 50])
  })], {
    live: .3,
    face: [[0, "shout"], [2.8, "grin"]],
    steps: stanceSteps(11, 18, 1, -1),
    beats: [.3, .82, 1.04, 1.56],
    vary: {
      pose: .6,
      time: .4
    }
  }, {
    hops: [[.3, .82, .33], [1.04, 1.56, .33]]
  });
})();
const stancePoseRoar = (() => {
  const sp = [10, 12, 0];
  const sp2 = [10, -12, 0];
  const items = [40, 44, -30, 96];
  const items2 = [46, 30, -50, 112];
  return stancePoseTurn("win:roar", 4, [keyframe(0, {
    ...relaxedPose,
    ...closedHands,
    hip: [0, -5, 0],
    pel: [8, 0, 0],
    sp: [8, 0, 0],
    hd: [-6, 0, 0],
    L: [...items2],
    R: [...items2]
  }), keyframe(.3, {
    sp: [4, 12, 0],
    L: [...items],
    hip: [2, -6, 0]
  }), keyframe(.55, {
    sp: sp2,
    L: [...items2],
    R: [...items],
    hip: [-2, -7, 0]
  }, "hit"), keyframe(.8, {
    sp,
    R: [...items2],
    L: [...items],
    hip: [2, -7, 0]
  }, "hit"), keyframe(1.05, {
    sp: sp2,
    L: [...items2],
    R: [...items],
    hip: [-2, -7, 0]
  }, "hit"), keyframe(1.4, {
    hip: [0, -14, -1],
    pel: [24, 0, 0],
    sp: [24, 0, 0],
    hd: [-20, 0, 0],
    ...pairedArms([40, 20, -40, 90], [24, 8, 0], [76, 26])
  }), keyframe(1.72, {
    hip: [0, -4, 3],
    pel: [-5, 0, 0],
    sp: [-17, 0, 0],
    hd: [-20, 0, 0],
    ...pairedArms([10, 104, 62, 34], [-60, -16, 0], [10, -24], [4, -8])
  }, "hit"), keyframe(2.2, {
    hd: [-22, -14, 0],
    hip: [-1.6, -5, 3]
  }), keyframe(2.8, {
    hip: [1.6, -5, 3],
    hd: [-20, 16, 0],
    ...pairedArms([8, 110, 62, 26], [-60, -16, 0], [10, -24], [6, -8])
  }), keyframe(3.5, {
    hip: [1, -4, 0],
    pel: [4, 0, 0],
    sp: [4, 0, 0],
    hd: [-8, 0, 0],
    ...pairedArms([22, 40, 0, 60], [10, 0, 0], [60, 16])
  }), keyframe(4, {
    hip: [3, -2.4, 0],
    sp: [-2, 3, 5],
    hd: [-6, 4, -2],
    ...pairedArms([4, 24, 6, 34], [24, 8, 0], [50, 12])
  })], {
    live: .3,
    face: [[0, "grit"], [1.6, "shout"], [3.2, "grin"]],
    steps: stanceSteps(14, 24, 1, -1),
    touch: [touchWindow(1, .1, .2, chestTarget, .1), touchWindow(0, .55, .62, mirrorTouchTarget(chestTarget), .16), touchWindow(1, .8, .87, chestTarget, .16), touchWindow(0, 1.05, 1.12, mirrorTouchTarget(chestTarget), .16)]
  });
})();
const stancePoseOne = stancePoseTurn("win:one", 4.6, [keyframe(0, {
  ...weightLeft,
  hd: [-4, 0, -2],
  R: [4, 17, 6, 28]
}), keyframe(.6, {
  R: [70, 26, 0, 96],
  hd: [2, 0, -2],
  hip: [3, -3, 0]
}), keyframe(1, {
  hip: [6, -1.4, 0],
  pel: [0, -8, -11.2],
  sp: [-5, 10, 15.5],
  hd: [-9, -4, -6],
  R: [168, 14, 0, 10],
  rw: [50, 0, 0],
  rf: [66, 30],
  rc: [14, 0]
}, "out"), keyframe(1.8, {
  hd: [-11, 12, -7],
  sp: [-6, 6, 16]
}), keyframe(2.4, {
  R: [166, 18, 0, 16],
  hd: [-10, -8, -6]
}), keyframe(2.9, {
  hd: [7, 4, -2],
  sp: [2, 6, 9.3]
}), keyframe(3.2, {
  hd: [-6, 4, -4]
}), keyframe(3.8, {
  R: [20, 24, 6, 50],
  rw: [24, 8, 0],
  rf: [30, 6],
  rc: [0, 0],
  hd: [-4, 6, -3],
  sp: [0, 8, 10.8],
  pel: [2, -8, -9.6]
}), keyframe(4.6, {
  R: [4, 17, 6, 28],
  hd: [-5, 0, -3]
})], {
  live: .8,
  face: "smug",
  touch: [touchWindow(0, ...dribbleTable22, highHipTargets[0])],
  steps: stanceSteps(9, 14, 2, -3)
});
const stancePoseWings = stancePoseTurn("win:wings", 4, [keyframe(0, {
  ...relaxedPose,
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  ...pairedArms([10, 40, 20, 40])
}), keyframe(.4, {
  hip: [6, -7, 1],
  pel: [6, 14, -9],
  sp: [4, 22, 20],
  hd: [-14, 10, -12],
  look: .3,
  L: [0, 56, 30, 4],
  R: [0, 118, 60, 4],
  lw: [30, 0, 0],
  rw: [30, 0, 0],
  lf: [4, -18],
  rf: [4, -18]
}, "out"), keyframe(.8, {
  hip: [4, -9, 1],
  sp: [6, 14, 18]
}), keyframe(1.4, {
  hip: [-6, -7, 1],
  pel: [6, -14, 9],
  sp: [4, -22, -20],
  hd: [-14, -10, 12],
  L: [0, 118, 60, 4],
  R: [0, 56, 30, 4]
}), keyframe(1.8, {
  hip: [-4, -9, 1],
  sp: [6, -14, -18]
}), keyframe(2.4, {
  hip: [6, -7, 1],
  pel: [6, 14, -9],
  sp: [2, 22, 20],
  hd: [-16, 14, -12],
  L: [0, 60, 30, 4],
  R: [0, 122, 60, 4]
}), keyframe(2.9, {
  hip: [0, -3, 1],
  pel: [-2, 0, 0],
  sp: [-10, 0, 0],
  hd: [-18, 0, 0],
  look: 1,
  ...pairedArms([20, 88, 50, 20], [-60, 0, 0], [8, -20], [6, -6])
}), keyframe(3.4, {
  ...pairedArms([12, 60, 40, 30], [-40, 0, 0], [12, -10])
}), keyframe(4, {
  hip: [3, -2.4, 0],
  sp: [0, 3, 5],
  hd: [-5, 6, -2],
  ...relaxedArms
})], {
  live: .4,
  face: [[0, "grin"], [2.8, "shout"], [3.4, "grin"]],
  steps: [createScriptedStep("L", 0, .24, 15, 2, 28, 4), createScriptedStep("R", .1, .34, -13, 0, -22, 4), createScriptedStep("L", 2.9, 3.14, 8.5, 2, 16, 3), createScriptedStep("R", 3.1, 3.34, -8.5, -3, -20, 3)]
});
const dribbleLimit3 = .47;
const stancePoseRock = (() => {
  const options2 = {
    hip: [5.4, -5, .4],
    pel: [5, -8, -9],
    sp: [5, 16, 13],
    hd: [-5, -6, -7],
    L: [44, 24, -24, 92],
    R: [2, 26, -4, 72],
    lc: [11, 6],
    rc: [-3, -4]
  };
  const options3 = {
    hip: [2.4, -10, .2],
    pel: [9, -2, -3],
    sp: [11, 5, 4],
    hd: [9, 0, -2],
    ...pairedArms([26, 24, -14, 88])
  };
  return stancePoseTurn("win:rock", dribbleLimit3 * 4, [keyframe(0, {
    ...weightLeft,
    ...closedHands,
    ...options2
  }), keyframe(dribbleLimit3 * .5, options3), keyframe(dribbleLimit3, mirroredKeys(options2)), keyframe(dribbleLimit3 * 1.5, mirroredKeys(options3)), keyframe(dribbleLimit3 * 2, {
    ...options2,
    hip: [6.4, -6.5, .4]
  }), keyframe(dribbleLimit3 * 2.5, {
    ...options3,
    hip: [2.6, -12.5, 0]
  }), keyframe(dribbleLimit3 * 3, {
    ...mirroredKeys(options2),
    hd: [-12, 10, 7]
  }), keyframe(dribbleLimit3 * 3.5, mirroredKeys(options3)), keyframe(dribbleLimit3 * 4, {
    ...options2,
    hip: [3.4, -4, .3]
  })], {
    live: .4,
    face: "grin",
    vary: {
      pose: .7,
      feet: .5
    },
    steps: [...stanceSteps(11, 20), createScriptedStep("L", dribbleLimit3 * 1.55, dribbleLimit3 * 2, 14, 4, 26, 4), createScriptedStep("R", dribbleLimit3 * 2.55, dribbleLimit3 * 3, -13, 1, -24, 4)]
  });
})();
const stancePoseRoof = (() => {
  const options2 = {
    hip: [0, -11, -1],
    pel: [12, 0, 0],
    sp: [12, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([58, 48, 10, 124], [-64, 0, 0], [6, -14], [2, 2])
  };
  const apply = (first, second) => ({
    hip: [2.4 * first, -3, 1],
    pel: [1, -5 * first, -4 * first],
    sp: [-7, 9 * first, 7 * first],
    hd: [-15, -5 * first, -4 * first],
    ...pairedArms([118 + second, 30, 6, 54 - second], [-70, 0, 0], [4, -18], [13, 0])
  });
  return stancePoseTurn("win:roof", dribbleLimit3 * 4, [keyframe(0, {
    ...relaxedPose,
    ...options2
  }), keyframe(dribbleLimit3 * .5, apply(1, 0)), keyframe(dribbleLimit3, options2), keyframe(dribbleLimit3 * 1.5, apply(-1, 8)), keyframe(dribbleLimit3 * 2, {
    ...options2,
    hip: [0, -13, -1]
  }), keyframe(dribbleLimit3 * 2.5, apply(1, 18)), keyframe(dribbleLimit3 * 3, options2), keyframe(dribbleLimit3 * 3.5, apply(-1, 30)), keyframe(dribbleLimit3 * 4, {
    ...options2,
    hip: [1, -6, 0],
    pel: [6, 0, 0],
    sp: [4, 0, 0],
    ...pairedArms([34, 34, 0, 92], [0, 0, 0], [20, -4])
  })], {
    live: .35,
    face: [[0, "grin"], [dribbleLimit3 * 2, "shout"], [dribbleLimit3 * 3.8, "grin"]],
    vary: {
      pose: .6,
      feet: .5
    },
    steps: stanceSteps(12, 20, 1, -1)
  });
})();
const stancePoseSway = (() => {
  const apply = (first, second) => ({
    hip: [5 * first, -3 - second, .6],
    pel: [2, -6 * first, -8 * first],
    sp: [-3, 8 * first, -12 * first],
    hd: [-10, -4 * first, 7 * first],
    R: [152, 24 - 24 * first, 0, 22],
    rw: [16, 14 * first, 0],
    rf: [6, -16],
    rc: [13, 0]
  });
  return stancePoseTurn("win:sway", dribbleLimit3 * 4, [keyframe(0, {
    ...weightLeft,
    L: [24, 26, -16, 84],
    lf: [60, 16],
    ...apply(1, 1)
  }), keyframe(dribbleLimit3 * .5, {
    hip: [0, -7, .4],
    hd: [-4, 0, 0]
  }), keyframe(dribbleLimit3, apply(-1, 1)), keyframe(dribbleLimit3 * 1.5, {
    hip: [0, -7, .4],
    hd: [-4, 0, 0]
  }), keyframe(dribbleLimit3 * 2, apply(1, 2)), keyframe(dribbleLimit3 * 2.5, {
    hip: [0, -9, .4],
    hd: [-3, 0, 0]
  }), keyframe(dribbleLimit3 * 3, apply(-1, 2)), keyframe(dribbleLimit3 * 3.5, {
    hip: [0, -6, .4],
    R: [96, 20, -4, 70]
  }), keyframe(dribbleLimit3 * 4, {
    hip: [3.4, -4, .3],
    pel: [3, -6, -6],
    sp: [3, 8, 8],
    hd: [-5, -2, -3],
    R: [22, 24, -8, 78],
    rw: [20, 6, 0],
    rf: [40, 6],
    rc: [0, 0]
  })], {
    live: .45,
    face: "grin",
    vary: {
      pose: .7,
      feet: .5
    },
    steps: [...stanceSteps(11, 18), createScriptedStep("L", dribbleLimit3 * 1.5, dribbleLimit3 * 2, 13, 3, 24, 4)]
  });
})();
const stancePoseSpent = stancePoseTurn("lose:spent", 5.8, [keyframe(0, {
  ...weightLeft,
  hip: [3.3, -2.6, 1],
  pel: [-2, -5, -6.4],
  sp: [-4, 5, 7.8],
  hd: [-12, 0, -4],
  look: .2,
  ...pairedArms([30, 116, 84, 130])
}), keyframe(1, {
  hd: [-15, 16, -3],
  sp: [-6, 7, 7.8]
}), keyframe(1.9, {
  hd: [-9, -14, -4],
  hip: [4.4, -3, 1]
}), keyframe(2.4, {
  hip: [0, -5, -2],
  pel: [16, 0, 0],
  sp: [14, 0, 0],
  hd: [16, 0, 0],
  ...pairedArms([50, 40, 0, 40])
}), keyframe(2.9, {
  hip: [0, -10, -7],
  pel: [38, 0, 3.2],
  sp: [28, 0, 3.1],
  hd: [24, 0, 0],
  ...pairedArms([24, 12, 4, 20])
}), keyframe(3.4, {
  hd: [24, 18, 0],
  sp: [24, 0, 3]
}), keyframe(3.8, {
  hd: [24, -18, 0],
  sp: [30, 0, 3]
}), keyframe(4.2, {
  hd: [22, 14, 0],
  sp: [24, 0, 3.1]
}), keyframe(4.7, {
  hd: [6, 0, 0],
  sp: [22, 0, 0]
}), keyframe(5.3, {
  hip: [1.6, -4, 0],
  pel: [6, -2, -3.2],
  sp: [6, 2, 3.1],
  hd: [4, 0, 0],
  ...pairedArms([10, 22, 4, 30])
}), keyframe(5.8, {
  hip: [3.6, -2.6, 0],
  hd: [8, -6, -3]
})], {
  live: 1.2,
  face: "pain",
  touch: [...bothHands(-1, 1.9, headbandTargets, .3), ...bothHands(2.86, 4.5, kneeTargets, .36)],
  steps: stanceSteps(12, 18, 1, -1)
});
const stancePoseKick = stancePoseTurn("lose:kick", 6, [keyframe(0, {
  ...weightRight,
  sp: [10, -8, -10.8],
  hd: [20, 6, 4],
  look: .1,
  L: [-18, 40, 8, 92],
  R: [-20, 40, 8, 94],
  lc: [-4, 4],
  rc: [-4, 4]
}), keyframe(.9, {
  hd: [21, 20, 3],
  hip: [-5.8, -2.4, -.6]
}), keyframe(1.4, {
  hd: [22, -12, 5]
}), keyframe(1.8, {
  hip: [-6, -4.4, -2],
  pel: [12, 24, 9.6],
  sp: [12, -22, -12],
  hd: [14, 8, 4],
  L: [30, 40, 0, 60],
  R: [-34, 30, 0, 50],
  lf: [60, 16],
  rf: [60, 16]
}), keyframe(2.12, {
  hip: [-6, -3, 1],
  pel: [-10, -22, 9.6],
  sp: [22, 22, -12],
  hd: [8, 0, 4],
  L: [-34, 34, 0, 40],
  R: [40, 34, -10, 64]
}, "hit"), keyframe(2.6, {
  hip: [-6, -3.4, 0],
  pel: [-2, -4, 9],
  sp: [6, 4, -11],
  hd: [0, 6, 4],
  L: [-10, 30, 0, 40],
  R: [10, 26, 0, 44]
}), keyframe(3.1, {
  hip: [-1, -4, 0],
  pel: [4, 14, 0],
  sp: [4, 4, 0],
  hd: [-4, 10, 0],
  ...pairedArms([60, 60, 20, 90], [24, 8, 0], [20, 0])
}), keyframe(3.6, {
  hip: [4.4, -2, 1.4],
  pel: [-3, 34, -8],
  sp: [-9, 8, 9.6],
  hd: [-14, 6, -4],
  ...pairedArms([30, 116, 84, 130], [24, 8, 0], [20, 0], [6, 0])
}, "out"), keyframe(4.4, {
  hd: [-10, -16, -4],
  sp: [-4, 4, 9]
}), keyframe(5, {
  hd: [16, -6, -2],
  sp: [8, 0, 8]
}), keyframe(5.5, {
  ...pairedArms([14, 22, 0, 30], [24, 8, 0], [24, 0], [-5, 4]),
  pel: [1, 26, -8]
}), keyframe(6, {
  hd: [14, 6, -3],
  sp: [10, 6, 10],
  hip: [5, -2.4, 0],
  ...pairedArms([4, 14, 4, 22], [24, 8, 0], [30, 6], [-4, 4])
})], {
  live: .9,
  face: "pain",
  touch: [...bothHands(-1, 1.4, highHipTargets, .36), ...bothHands(3.6, 5, headbandTargets, .4)],
  steps: [...stanceSteps(9, 14, -2, 2), createScriptedStep("L", 1.46, 1.8, 10, -16, 20, 9), createScriptedStep("L", 1.84, 2.16, 7, 24, 4, 9, 6), createScriptedStep("L", 2.4, 2.8, 11, 2, 40, 6), createScriptedStep("R", 2.96, 3.3, -6, 2, 12, 5)]
});
const stancePoseAloof = stancePoseTurn("lose:aloof", 6.4, [keyframe(0, {
  ...weightLeft,
  pel: [2, 30, -9.6],
  hd: [2, 26, 0],
  look: .2,
  L: [34, 34, -20, 76],
  R: [40, 36, -20, 72],
  lc: [2, 4],
  rc: [4, 6],
  sp: [2, 14, 10.8]
}), keyframe(.4, {
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96],
  lc: [2, 6],
  rc: [4, 8]
}), keyframe(1.1, {
  hd: [0, 40, -2],
  sp: [0, 18, 11]
}), keyframe(1.7, {
  hd: [12, 6, 0],
  sp: [8, 4, 6],
  pel: [6, 10, -4],
  hip: [2, -3.4, 0],
  L: [4, 16, 4, 30],
  R: [70, 26, -10, 124]
}), keyframe(2.1, {
  hd: [22, 0, 4],
  sp: [14, -4, -4],
  pel: [6, -8, 4],
  hip: [-2.6, -3, 0]
}), keyframe(2.8, {
  hd: [22, 14, 4]
}), keyframe(3.3, {
  hd: [22, -12, 4],
  hip: [-3.6, -2.8, 0]
}), keyframe(3.9, {
  hd: [12, -6, 2],
  sp: [8, -8, -6],
  R: [40, 30, -20, 90]
}), keyframe(4.6, {
  hd: [2, -24, 0],
  sp: [0, -14, -10.8],
  pel: [2, -32, 9.6],
  hip: [-5, -2, 0],
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96]
}), keyframe(5.4, {
  hd: [-4, -38, 3],
  sp: [-2, -17, -11]
}), keyframe(6.4, {
  hd: [0, -30, 2],
  hip: [-5.4, -2.2, 0]
})], {
  live: .8,
  face: [[0, "neutral"], [1.8, "pain"], [4.6, "neutral"]],
  steps: [createScriptedStep("L", 0, .24, 8, -3, 50, 4), createScriptedStep("R", .14, .42, -7, 5, 14, 4), createScriptedStep("L", 1.5, 1.8, 9, 3, 12, 4), createScriptedStep("R", 4, 4.3, -8, -4, -50, 5), createScriptedStep("L", 4.36, 4.7, 7, 5, -14, 5)],
  touch: [...bothHands(.42, 1.4, shirtTargets, .36), touchWindow(1, 2.1, 3.7, chinTarget, .34), ...bothHands(4.7, 99, shirtTargets, .45)]
});
const stancePoseSink = stancePoseTurn("lose:sink", 6, [keyframe(0, {
  ...relaxedPose,
  hip: [0, -3, 0],
  sp: [8, 0, 0],
  hd: [12, 0, 0],
  look: .1,
  ...pairedArms([4, 12, 0, 12], [24, 8, 0], [16, 0], [-5, 4])
}), keyframe(.7, {
  sp: [-3, 0, 0],
  hd: [-22, 6, 0],
  lc: [6, -3],
  rc: [6, -3]
}), keyframe(1.3, {
  hip: [0, -9, -3],
  pel: [22, 0, 0],
  sp: [24, 0, 0],
  hd: [26, 0, 0],
  ...pairedArms([34, 14, -10, 30], [24, 8, 0], [16, 0], [-6, 8])
}), keyframe(1.9, {
  hip: [0, -32, -8],
  pel: [18, 0, 0],
  sp: [44, 0, 0],
  hd: [24, 0, 0],
  ...pairedArms([60, 12, -30, 70], [20, 20, 0], [30, 0], [0, 10])
}, "out"), keyframe(2.7, {
  hd: [28, 12, 0],
  sp: [47, 0, 2]
}), keyframe(3.6, {
  hd: [26, -14, 0],
  sp: [43, 0, -2]
}), keyframe(4.3, {
  hd: [-6, 0, 0],
  sp: [38, 0, 0]
}), keyframe(5, {
  hip: [0, -8, -2],
  pel: [16, 0, 0],
  sp: [18, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([30, 18, 0, 24], [24, 8, 0], [20, 0], [-3, 4])
}), keyframe(6, {
  hip: [-3.6, -2.6, 0],
  pel: [2, 5, 6],
  sp: [8, -5, -7],
  hd: [14, 6, 3],
  ...relaxedArms,
  lc: [-5, 3],
  rc: [-5, 3]
})], {
  base: relaxedPose,
  live: 1,
  face: "pain",
  steps: [createScriptedStep("L", .9, 1.14, 13, 1, 30, 4), createScriptedStep("R", 1.04, 1.28, -13, -1, -30, 4), createScriptedStep("L", 5, 5.24, 8.5, 2, 16, 3), createScriptedStep("R", 5.2, 5.44, -8.5, -3, -20, 3)],
  touch: bothHands(1.96, 4.4, bothSides(value => ({
    on: "head",
    at: [[value * 6, 9, 4]],
    n: [value * .6, .65, .4],
    f: [-value * .35, .75, -.5],
    e: [value * .8, -.5, .4]
  })), .34)
});
const dribbleResult25 = Object.freeze(Object.defineProperty({
  __proto__: null,
  aloof: stancePoseAloof,
  atEase: stancePoseAtEase,
  beat: stancePoseBeat,
  behindHead: stancePoseBehindHead,
  belly: stancePoseBelly,
  circles: stancePoseCircles,
  folded: stancePoseFolded,
  heart: stancePoseHeart,
  hero: stancePoseHero,
  jump: stancePoseJump,
  kick: stancePoseKick,
  lean: stancePoseLean,
  loosen: stancePoseLoosen,
  noise: stancePoseNoise,
  one: stancePoseOne,
  perch: stancePosePerch,
  pocket: stancePosePocket,
  pockets: stancePosePockets,
  ponder: stancePosePonder,
  roar: stancePoseRoar,
  rock: stancePoseRock,
  roof: stancePoseRoof,
  rubs: stancePoseRubs,
  shades: stancePoseShades,
  shy: stancePoseShy,
  sink: stancePoseSink,
  sleeve: stancePoseSleeve,
  spent: stancePoseSpent,
  strut: stancePoseStrut,
  sway: stancePoseSway,
  turn: stancePoseTurn,
  walk: stancePoseWalk,
  wave: stancePoseWave,
  wide: stancePoseWide,
  wings: stancePoseWings
}, Symbol.toStringTag, {
  value: "Module"
}));
const dribbleHelper98 = callback => {
  let result;
  return () => result ??= callback();
};
const dribbleHelper99 = (first, second) => ({
  w: first,
  row: dribbleHelper98(second)
});
const dribbleObject1 = new Set(["akimbo", "propped", "slack", "shrugs", "muses"]);
// List preferred poses for the selected set (0 with the ball, 1 without), then append idle-style choices missing from that list with stable per-pose weights.
function listWeightedPreviewPoses(persona, setIndex) {
  const preferredNames = dribbleSettings20[persona.def.id]?.split("|")[setIndex].split(" ") ?? [];
  const styleNames = dribbleSettings19[persona.style.idle][setIndex];
  return [...preferredNames.map((name, index) => ({
    name,
    w: 2.3 - index * .3
  })), ...styleNames.filter(item => !preferredNames.includes(item)).map(name => ({
    name,
    w: .7 + .6 * persona.quirk(`show/${name}`)
  }))];
}
const dribbleSettings21 = {
  bounce: 1.08,
  heavy: .92,
  cool: .97,
  stoic: .92,
  loose: .95,
  proud: 1
};
const dribbleSettings22 = {
  bounce: 1.65,
  heavy: 1.35,
  cool: 1.3,
  stoic: 1.4,
  loose: 1.4,
  proud: 1.4
};
const dribbleLimit4 = 1.85;
const dribbleHelper100 = value => ({
  move: null,
  dur: (value - .4) / dribbleLimit4,
  ball: true,
  dribble: dribbleLimit4
});
const dribbleHelper101 = value => ({
  move: null,
  dur: (value - .4) / 2.5,
  ball: true,
  dribble: 2.5,
  low: true
});
const dribbleHelper102 = trick => ({
  move: null,
  dur: tricks[trick].dur,
  ball: true,
  dribble: dribbleLimit4,
  trick
});
// Lead with the athlete's signature index exactly once, then include other tricks in catalog order when their seeded draw falls below the flair threshold.
function listPreviewTrickIndices(persona) {
  const signatureIndex = trickIndex(persona.def.sigTrick);
  return [signatureIndex, ...tricks.map((item, index) => index).filter(item => item !== signatureIndex && persona.quirk(`trick/${tricks[item].id}`) < .3 + .35 * persona.style.flair)];
}
const dribbleSettings23 = {
  R: [54, 24, 10, 98],
  rw: [20, -34, 0],
  rf: [2, 30],
  rc: [4, 2]
};
const dribbleTable23 = [-13.5, 86, 21];
const dribbleHelper103 = (x, y, z) => z ? [touchWindow(0, -1, z[0], y.spot, .4), touchWindow(0, z[1], 99, y.spot, .5)] : [touchWindow(0, -1, x + 9, y.spot, .5)];
const dribbleHelper104 = (value, value2, value3, value4, value5 = {}, value6 = {}) => stancePoseTurn(`spin:${value2}`, value3, [keyframe(0, {
  ...weightLeft,
  ...value.a,
  ...value.rest,
  ...dribbleSettings23,
  hd: [-9, -18, -4],
  look: .4
}), ...value4], {
  ball: value5.ball ?? [fingertipKey(0), fingertipKey(value3)],
  touch: dribbleHelper103(value3, value, value5.busy),
  face: value5.face ?? "smug",
  steps: value5.steps ?? stanceSteps(value.w, value.out),
  vary: {
    pose: .35,
    feet: .6
  },
  live: .5
}, value6);
const dribbleSettings24 = {
  watch: value => dribbleHelper104(value, "watch", 4.8, [keyframe(.8, {
    hd: [-13, -22, -7],
    R: [66, 34, 10, 84],
    hip: [value.a.hip[0] * 1.3, -2, .6],
    sp: [value.a.sp[0] - 4, value.a.sp[1] - 6, value.a.sp[2]]
  }), keyframe(1.5, {
    hd: [-4, 2, 3],
    look: 1,
    R: [52, 24, 10, 98]
  }), keyframe(2.1, {
    ...value.b,
    hd: [-3, 12, 4],
    hip: [0, -3.4, .6]
  }), keyframe(2.7, {
    ...value.b,
    hip: [value.b.hip[0] * 1.3, -1.8, .4],
    hd: [-8, 4, 6],
    R: [50, 14, 6, 104]
  }), keyframe(3.4, {
    hd: [-10, -16, -2],
    look: .5,
    R: [62, 24, 10, 90],
    sp: [value.b.sp[0] - 4, value.b.sp[1] + 6, value.b.sp[2]]
  }), keyframe(4.1, {
    hd: [-6, 0, 3],
    look: 1
  }), keyframe(4.8, {
    hd: [-8, -12, 0],
    look: .6,
    R: dribbleSettings23.R
  })]),
  slap: value => dribbleHelper104(value, "slap", 4, [keyframe(.34, {
    L: [24, 66, 30, 84],
    lw: [0, 0, 0],
    lf: [12, -8]
  }), keyframe(.74, {
    L: [92, 20, -30, 66],
    lw: [-6, -10, 0],
    lf: [8, -10],
    lc: [6, 8],
    hd: [-8, -16, -2]
  }), keyframe(.96, {
    L: [116, -30, -24, 34],
    lw: [0, 24, 0],
    lc: [10, 13],
    sp: [value.a.sp[0], value.a.sp[1] - 8, value.a.sp[2]]
  }, "out"), keyframe(1.12, {
    L: [96, 24, -14, 58],
    lc: [6, 6]
  }), keyframe(1.3, {
    L: [116, -30, -24, 34],
    lc: [10, 13]
  }, "out"), keyframe(1.62, {
    L: [80, 56, 10, 44],
    lw: [-30, -20, 0],
    lc: [4, 0],
    sp: [value.a.sp[0] - 3, value.a.sp[1] + 6, value.a.sp[2]],
    hd: [-13, -10, 3]
  }, "out"), keyframe(2.4, {
    ...value.rest,
    ...value.b,
    hd: [-10, -16, -3]
  }), keyframe(3.1, {
    hd: [-3, 4, 2],
    look: 1
  }), keyframe(4, {
    hd: [-8, -12, 0],
    look: .6
  })], {
    busy: [.2, 2.3],
    face: [[0, "focus"], [1.6, "grin"], [3, "smug"]]
  }),
  hop: value => dribbleHelper104(value, "hop", 3.8, [keyframe(.7, {
    hip: [0, -7, 0],
    pel: [6, 0, 0],
    sp: [8, -6, 0],
    hd: [-6, -16, 0],
    R: [40, 28, 6, 112]
  }), keyframe(.94, {
    hip: [0, .6, .6],
    pel: [-2, 0, 0],
    sp: [-6, 2, 0],
    hd: [-22, -10, 0],
    R: [84, 22, 6, 62],
    rw: [0, -44, 0],
    rf: [10, -10],
    rc: [10, 4]
  }, "out"), keyframe(1.2, {
    hd: [-26, -8, 0],
    hip: [0, -1, .6],
    R: [70, 22, 8, 80]
  }), keyframe(1.48, {
    R: [68, 24, 10, 82],
    rw: dribbleSettings23.rw,
    rf: dribbleSettings23.rf,
    hd: [-14, -14, 0]
  }), keyframe(1.68, {
    hip: [0, -8, 0],
    sp: [9, 0, 0],
    pel: [6, 0, 0],
    R: [44, 26, 10, 108],
    hd: [-4, -14, 0],
    rc: [0, 0]
  }), keyframe(2.2, {
    ...value.b,
    R: dribbleSettings23.R,
    rc: dribbleSettings23.rc,
    hd: [-10, -14, -4]
  }), keyframe(3, {
    hd: [-4, 6, 3],
    look: 1
  }), keyframe(3.8, {
    hd: [-8, -12, 0],
    look: .6
  })], {
    ball: [fingertipKey(0), fingertipKey(.9), ballArcKey(.95, [-14, 97, 22]), fingertipKey(1.5), fingertipKey(3.8)],
    face: [[0, "focus"], [1.6, "grin"], [3, "smug"]]
  }),
  high: value => dribbleHelper104(value, "high", 4.6, [keyframe(.6, {
    hip: [value.a.hip[0], -5, 0],
    sp: [6, value.a.sp[1], value.a.sp[2]],
    R: [46, 28, 8, 108]
  }), keyframe(1.2, {
    hip: [-3, 1, .6],
    pel: [-1, 4, 5],
    sp: [-5, -6, -9],
    hd: [-22, -16, 5],
    R: [134, 30, 24, 48],
    rw: [10, -34, 0],
    rc: [14, 0],
    look: .2
  }, "out"), keyframe(2.1, {
    hd: [-26, -8, 8],
    hip: [-4, 1.2, .6],
    sp: [-7, -4, -12],
    R: [140, 26, 24, 40]
  }), keyframe(2.6, {
    hd: [-4, 8, 2],
    look: 1
  }), keyframe(3.3, {
    ...value.b,
    hip: [value.b.hip[0], -4.6, 0],
    R: [56, 26, 10, 98],
    rw: dribbleSettings23.rw,
    rc: dribbleSettings23.rc,
    hd: [-8, -12, 0]
  }, "out"), keyframe(4.6, {
    ...value.b,
    R: dribbleSettings23.R,
    hd: [-6, -10, -2]
  })], {
    face: [[0, "focus"], [1.4, "smug"]]
  }),
  arc: value => dribbleHelper104(value, "arc", 4.8, [keyframe(.8, {
    hip: [-4, -3, 0],
    pel: [2, -10, 5],
    sp: [2, -22, -6],
    hd: [-6, -30, -4],
    R: [30, 78, 20, 40],
    rw: [-50, 20, 0],
    rc: [2, -6]
  }), keyframe(1.6, {
    hip: [0, -4.4, 1.6],
    pel: [4, 4, 0],
    sp: [2, 4, 0],
    hd: [-6, -10, 0],
    R: [78, 26, 6, 34],
    rw: [-76, 44, 0],
    rc: [2, 9]
  }), keyframe(2.4, {
    hip: [4.4, -3, 1],
    pel: [2, 14, -6],
    sp: [2, 26, 8],
    hd: [-6, 18, 4],
    R: [82, -14, -4, 40],
    rc: [2, 13]
  }), keyframe(3.1, {
    hip: [1, -4, 1.6],
    pel: [3, 2, 0],
    sp: [2, 2, 0],
    hd: [-6, -8, 0],
    R: [74, 18, 6, 52],
    rw: [-30, 0, 0]
  }), keyframe(3.8, {
    ...value.a,
    R: dribbleSettings23.R,
    rw: dribbleSettings23.rw,
    rc: dribbleSettings23.rc,
    hd: [-9, -16, -4]
  }), keyframe(4.8, {
    hd: [-3, 2, 1],
    look: 1
  })], {
    steps: stanceSteps(value.w + 2.5, value.out, 2, -2)
  }),
  bored: value => dribbleHelper104(value, "bored", 4.8, [keyframe(.36, {
    L: [26, 60, 20, 100],
    lw: [10, 0, 0],
    lf: [40, 0]
  }), keyframe(.8, {
    hd: [8, 14, 4],
    look: .2,
    L: [42, 30, -30, 116],
    lw: [10, 24, 0],
    lf: [52, 0],
    lc: [2, 4]
  }), keyframe(1.05, {
    L: [38, 36, -20, 108],
    hd: [10, 16, 5]
  }), keyframe(1.3, {
    L: [48, 28, -34, 118]
  }), keyframe(1.55, {
    L: [38, 36, -20, 108]
  }), keyframe(2.1, {
    L: [58, 46, 26, 96],
    lw: [-70, 10, 0],
    lf: [34, -10],
    hd: [-2, 34, -6],
    sp: [value.a.sp[0] - 3, value.a.sp[1] + 10, value.a.sp[2]],
    lc: [2, -4]
  }, "out"), keyframe(2.8, {
    L: [54, 50, 30, 90],
    hd: [0, 30, -10]
  }), keyframe(3.5, {
    ...value.rest,
    ...value.b,
    hd: [-3, 4, 4],
    look: 1
  }), keyframe(4.8, {
    hd: [-8, -14, -2],
    look: .5
  })], {
    busy: [.2, 3.3],
    face: [[0, "neutral"], [2.2, "smug"]]
  }),
  sway: value => {
    const options2 = {
      hip: [4.8, -3, .6],
      pel: [3, -8, -9],
      sp: [2, 10, 12],
      hd: [-6, -10, -6]
    };
    const options3 = {
      ...mirroredKeys(options2),
      hd: [-6, -8, 6]
    };
    return dribbleHelper104(value, "sway", .54 * 8, [1, 2, 3, 4, 5, 6, 7].flatMap(value2 => [keyframe(.54 * (value2 - .5), {
      hip: [0, -5.6, .6]
    }), keyframe(.54 * value2, {
      ...(value2 % 2 ? options3 : options2),
      R: [54 + (value2 % 2 ? 8 : -4), 26, 10, 96]
    })]).concat(keyframe(.54 * 8, {
      ...value.a,
      R: dribbleSettings23.R,
      hd: [-7, -12, -2]
    })), {
      face: "grin",
      steps: stanceSteps(value.w + 1, value.out + 2)
    });
  },
  dip: value => dribbleHelper104(value, "dip", 4.4, [keyframe(1, {
    hip: [0, -22, -4],
    pel: [16, 6, 0],
    sp: [12, 8, 0],
    hd: [-14, -18, -4],
    R: [40, 44, 6, 84],
    rw: [0, -20, 0]
  }, "out"), keyframe(1.5, {
    hip: [2, -23, -4],
    hd: [-12, 6, 3],
    look: 1
  }), keyframe(2.2, {
    hip: [0, -20, -3],
    hd: [-14, -16, 0],
    look: .4
  }), keyframe(3, {
    hip: [0, .4, .8],
    pel: [-2, 0, 0],
    sp: [-7, 0, 0],
    hd: [-18, -12, 0],
    R: [90, 28, 14, 70],
    rw: dribbleSettings23.rw,
    rc: [10, 2]
  }, "out"), keyframe(3.7, {
    ...value.b,
    R: dribbleSettings23.R,
    rc: dribbleSettings23.rc,
    hd: [-6, -8, 0]
  }), keyframe(4.4, {
    hd: [-4, 4, 1],
    look: 1
  })], {
    steps: stanceSteps(value.w + 5, value.out + 8, 2, -2)
  }),
  over: value => {
    const value2 = mirroredKeys({
      ...weightLeft,
      ...value.a,
      ...value.free,
      ...dribbleSettings23,
      hd: [-9, -18, -4]
    });
    return dribbleHelper104(value, "over", 2.2, [keyframe(.7, {
      hip: [-4, -7, 0],
      pel: [6, -8, 6],
      sp: [8, -14, -7],
      hd: [-4, -20, -3],
      R: [38, 36, 6, 108]
    }), keyframe(.96, {
      hip: [2, .6, .6],
      pel: [-2, 4, -3],
      sp: [-6, 8, 4],
      hd: [-20, -14, 0],
      R: [94, 20, 0, 52],
      rw: [0, -44, 0],
      rf: [10, -10],
      rc: [10, 4],
      ...value.free
    }, "out"), keyframe(1.26, {
      hd: [-24, 6, 0],
      hip: [4, -2, 0],
      R: [60, 40, 0, 50],
      L: [66, 26, 10, 84],
      lw: [20, -34, 0],
      lf: [2, 30]
    }), keyframe(1.58, {
      ...value2,
      look: .4,
      L: [66, 24, 10, 86]
    }), keyframe(1.84, {
      ...value2,
      hip: [-value.a.hip[0], -6.6, 0],
      L: [46, 26, 10, 106]
    }), keyframe(2.2, value2)], {
      busy: [.6, 99],
      ball: [fingertipKey(0), fingertipKey(.92), ballArcKey(.97, [-12, 95, 22]), ballArcKey(1.58, [13.5, dribbleTable23[1] + 1, dribbleTable23[2]]), ballKey(1.84, "L", [13.5, dribbleTable23[1] - 4, dribbleTable23[2]], {
        m: [0, -1, 0],
        g: [0, .5, .8]
      }), ballKey(2.2, "L", [13.5, dribbleTable23[1], dribbleTable23[2]])],
      face: [[0, "focus"], [1.5, "grin"]]
    }, {
      swaps: true
    });
  }
};
const dribbleSettings25 = {
  bounce: "slap hop sway dip over watch",
  heavy: "watch high arc slap bored hop",
  cool: "bored watch over arc sway slap",
  stoic: "watch high bored slap arc",
  loose: "sway arc over bored dip watch",
  proud: "high watch arc hop slap over"
};
const dribbleHelper105 = (first, second) => {
  const apply = value => value && [-value[0], value[1], value[2]];
  return {
    ...first,
    t: first.t + second,
    by: first.by === "R" ? "L" : first.by === "L" ? "R" : first.by,
    p: first.p && apply(first.p),
    n: apply(first.m),
    m: apply(first.n),
    f: apply(first.g),
    g: apply(first.f)
  };
};
const dribbleHelper106 = (first, second) => {
  const items = [{
    hip: [-3, -15, -4],
    pel: [26, 8, 4],
    sp: [18, 10, 5],
    hd: [-14, -6, 0],
    R: [40, 24, -8, 40],
    L: [30, 48, 0, 56]
  }, {
    hip: [0, -18, -5],
    pel: [30, 5, 0],
    sp: [21, 12, 0],
    hd: [-18, -12, 0],
    R: [50, 4, -14, 26],
    L: [-10, 36, -20, 36]
  }, {
    hip: [3, -16, -4],
    pel: [25, 10, -4],
    sp: [17, 24, 3],
    hd: [-14, -22, 0],
    R: [44, 30, 0, 50],
    L: [-26, 24, -20, 30]
  }, {
    hip: [5, -14, -3],
    pel: [25, -2, -6],
    sp: [17, 4, -5],
    hd: [-13, -2, 0],
    R: [36, 48, 0, 60],
    L: [6, 34, 0, 30]
  }];
  const items2 = [0, .21, .45, .71].map(item => item * second);
  const value = ballKey(0, "R", [-18, 37, 17], {
    n: [-.45, .85, .1]
  });
  const items3 = [value, ballKey(.12 * second, "R", [-11, 34, 22], {
    n: [-.35, .65, .65]
  }), ballKey(.2 * second, "R", [-4, 25, 16], {
    n: [-.15, .45, .85]
  }), ballArcKey(.22 * second, [-2.5, 22, 12]), ballBounceKey(.3 * second, 1.5, -1), ballKey(.42 * second, "L", [13, 25, -12], {
    m: [.3, .3, -.9]
  }), ballKey(.54 * second, "L", [24, 31, -8], {
    m: [.8, .35, -.5]
  }), ballKey(.72 * second, "L", [27, 38, 5], {
    m: [.75, .65, -.05]
  })];
  const length = first * 2;
  const value2 = length * second;
  return stancePoseTurn("stage:eight", value2, [...Array.from({
    length
  }, (first2, second2) => items2.map((item, index) => keyframe(item + second2 * second, {
    ...(second2 || index ? {} : weightLeft),
    ...(second2 % 2 ? mirroredKeys(items[index]) : items[index])
  }))).flat(), keyframe(value2, items[0])], {
    live: .4,
    face: [[0, "smug"], [second * 2, "grin"]],
    vary: {
      pose: .3,
      feet: .3
    },
    steps: [createScriptedStep("L", 0, .2, 22, 4, 24, 4), createScriptedStep("R", .1, .3, -22, 4, -24, 4)],
    ball: [...Array.from({
      length
    }, (first2, second2) => items3.map(item => second2 % 2 ? dribbleHelper105(item, second2 * second) : {
      ...item,
      t: item.t + second2 * second
    })).flat(), {
      ...value,
      t: value2
    }]
  });
};
const dribbleSettings26 = {
  bounce: [stancePoseJump, stancePoseWings, stancePoseOne],
  heavy: [stancePoseRoar, stancePoseJump, stancePoseOne],
  cool: [stancePoseOne, stancePoseRoar],
  stoic: [stancePoseOne],
  loose: [stancePoseJump, stancePoseWings],
  proud: [stancePoseRoar, stancePoseOne, stancePoseJump]
};
const dribbleSettings27 = {
  bounce: [stancePoseRock, stancePoseRoof],
  heavy: [stancePoseRoof, stancePoseSway, stancePoseRock],
  cool: [stancePoseRock, stancePoseSway],
  stoic: [stancePoseRock],
  loose: [stancePoseSway, stancePoseRock],
  proud: [stancePoseRoof, stancePoseRock, stancePoseSway]
};
const dribbleSettings28 = {
  bounce: [stancePoseSpent, stancePoseSink, stancePoseKick],
  heavy: [stancePoseSpent, stancePoseKick, stancePoseSink],
  cool: [stancePoseAloof, stancePoseKick],
  stoic: [stancePoseAloof, stancePoseSpent],
  loose: [stancePoseKick, stancePoseSink, stancePoseSpent],
  proud: [stancePoseKick, stancePoseAloof, stancePoseSpent]
};
const dribbleSettings29 = {};
const dribbleResult26 = [1.7, 2.5, 3.6].map(dur => () => [{
  move: null,
  dur
}]);
// Build openings, weighted sequences and rests for each showcase mode, giving the athlete's personal gesture priority over ranked taunts on selection and victory.
function buildAthleteShowcasePlan(mode, persona, athleteState, context) {
  const {
    def: athleteDef,
    style
  } = persona;
  const idleStyle = style.idle;
  const idleStance = ballPoseHome[idleStyle];
  const tempo = dribbleSettings21[idleStyle] * (.95 + .1 * persona.quirk("tempo"));
  const neutralMotion = createAnimationState();
  const gestures = buildAthleteGesturePools(persona);
  const tauntSuitability = value9 => value9.suits?.(dribbleSettings29, persona) ?? 1;
  const tauntOpenings = [...finishesHelper59()[emoteIndex(athleteDef.taunt)]].sort((left, right) => tauntSuitability(right) - tauntSuitability(left)).map(move => dribbleHelper98(() => [{
    move,
    dur: move.clip.dur + (move.tail ?? 0)
  }]));
  const toGestureStep = ({
    bit: value9
  }) => ({
    move: {
      ...value9.move,
      into: undefined,
      rise: 7
    },
    dur: value9.score.dur,
    side: value9.side === "L" || value9.side === "R" || value9.side === "any" ? value9.side : undefined
  });
  const weightGestureRows = (items4, second) => items4.map(item => ({
    w: item.w * second,
    row: dribbleHelper98(() => [toGestureStep(item)])
  }));
  const eligibleHabits = gestures.habits.filter(item => item.bit.when(neutralMotion, context, athleteState) > .2);
  const personalGesture = signatureCelebration[athleteDef.id];
  const personalOpening = personalGesture && dribbleHelper98(() => [toGestureStep({
    bit: personalGesture
  })]);
  const otherHighlightGestures = gestures.great.filter(item => item.bit !== personalGesture);
  const withWalkoutSpeed = value9 => ({
    ...value9,
    speed: dribbleSettings22[idleStyle]
  });
  switch (mode) {
    case "idle_ready":
    case "picked":
      {
        const value = listWeightedPreviewPoses(persona, 0);
        const values = listPreviewTrickIndices(persona);
        const apply = value9 => [ballPoseRelease(idleStance), dribbleHelper100(3 + value9 % 2), dribbleHelper102(values[value9 % values.length]), dribbleHelper100(2), ...(value9 % 2 ? [dribbleHelper102(values[(value9 + 1) % values.length]), dribbleHelper100(2)] : []), ballPoseGather(idleStance)];
        const value2 = value.flatMap(({
          name: value9,
          w: value10
        }) => value9 === "live" ? values.slice(0, 4).map((item, index) => dribbleHelper99(value10 * .4, () => apply(index))) : [dribbleHelper99(value10, () => [dribbleResult20[value9](idleStance)])]);
        const items = [];
        const value3 = eligibleHabits.flatMap(value9 => {
          const row = ballPoseCarried(value9.bit, idleStance);
          if (row && mode !== "picked" && dribbleObject1.has(value9.bit.name)) {
            items.push(row);
            return [];
          }
          if (row) {
            return [{
              w: value9.w * (mode === "picked" ? 1.2 : 3),
              row
            }];
          }
          const value10 = ballPoseOneHanded(value9.bit);
          if (value10) {
            return [dribbleHelper99(value9.w * .55, () => [value10])];
          }
          return [];
        });
        return {
          openings: mode === "picked" ? personalOpening ? [personalOpening, ...tauntOpenings] : tauntOpenings : [value2[0].row],
          bag: [...value2, ...value3],
          rests: [...items, ...(items.length > 2 ? [ballPoseChange] : [ballPoseLook, ballPoseChange, ballPoseRestHand, ballPoseThrough, ballPoseHitch]).map(callback => dribbleHelper98(() => [callback(idleStance)]))],
          often: items.length > 2 ? .9 : .55,
          tempo
        };
      }
    case "idle_cool":
      {
        const bag = [...listWeightedPreviewPoses(persona, 1).map(entry => dribbleHelper99(entry.w * .55, () => [{
          ...dribbleResult25[entry.name],
          side: "any"
        }])), ...eligibleHabits.map(item => ({
          w: item.w * (item.bit.needs ? 1.7 : .55),
          row: dribbleHelper98(() => [toGestureStep(item)])
        }))];
        return {
          openings: [bag[0].row],
          bag,
          rests: dribbleResult26,
          often: .62,
          tempo
        };
      }
    case "idle_spin":
      {
        const items2 = dribbleSettings25[idleStyle].split(" ");
        return {
          openings: [dribbleHelper98(() => [dribbleSettings24.watch(idleStance)])],
          bag: items2.map((item, index) => dribbleHelper99(1.6 - index * .14, () => [dribbleSettings24[item](idleStance)])),
          rests: [],
          often: 0,
          tempo
        };
      }
    case "dribble_show":
      {
        const items3 = listPreviewTrickIndices(persona);
        return {
          openings: [() => [dribbleHelper100(3)]],
          rests: [() => [dribbleHelper100(3)], () => [dribbleHelper101(5)]],
          often: .35,
          tempo: 1,
          bag: [...items3.map((item, index) => dribbleHelper99(index ? 1 : 2.6, () => index % 2 ? [dribbleHelper101(4), dribbleHelper102(item), dribbleHelper100(2)] : [dribbleHelper102(item), dribbleHelper100(2 + index % 3)])), dribbleHelper99(1.6, () => [dribbleHelper106(2, 1.1), dribbleHelper100(2)]), dribbleHelper99(1, () => [dribbleHelper106(3, .92), dribbleHelper100(3)])]
        };
      }
    case "win":
      return {
        openings: personalOpening ? [personalOpening, ...tauntOpenings] : tauntOpenings,
        bag: [...dribbleSettings26[idleStyle].map((item, index) => dribbleHelper99(1.2 - index * .3, () => [item])), ...weightGestureRows(gestures.joy, .45), ...tauntOpenings.map(row => ({
          w: .9,
          row
        })), ...(personalOpening ? [{
          w: 1.8,
          row: personalOpening
        }] : []), ...weightGestureRows(otherHighlightGestures, .7)],
        rests: dribbleSettings27[idleStyle].map(item => () => [item]),
        often: .6,
        tempo,
        mood: "hype"
      };
    case "lose":
      return {
        openings: [() => [dribbleSettings28[idleStyle][0]]],
        bag: [...dribbleSettings28[idleStyle].map((item, index) => dribbleHelper99(1.6 - index * .3, () => [item])), ...weightGestureRows([...gestures.grief, ...gestures.shame], .8)],
        rests: dribbleResult26,
        often: .6,
        tempo,
        mood: "down"
      };
    case "walkout":
      {
        const value4 = dribbleSettings22[idleStyle];
        const value5 = stancePoseWalk("stage:carry", 4.4, value4, [keyframe(0, {
          ...ballPoseCarry,
          hd: [2, 0, 0]
        }), keyframe(1.6, {
          hd: [1, 18, 0]
        }), keyframe(3.2, {
          hd: [3, -10, 0]
        })], {
          over: {
            L: 0,
            torso: 0
          },
          ball: [ballKey(0, "R", [-16, 58, 2], {
            n: [-.72, -.35, .6],
            f: [.45, -.5, .75]
          }), ballKey(4.4, "R", [-16, 58, 2])],
          face: "focus"
        });
        const value6 = stancePoseWalk("stage:spin", 4.6, value4, [keyframe(0, {
          ...dribbleSettings23,
          hd: [-6, -16, -3]
        }), keyframe(1.6, {
          hd: [-6, 4, -2],
          look: 1
        }), keyframe(3, {
          hd: [-10, -20, -4],
          look: .4
        })], {
          over: {
            L: 0,
            torso: 0
          },
          ball: [fingertipKey(0), fingertipKey(4.6)],
          face: "smug"
        });
        const options2 = {
          bounce: [stancePoseWave(value4, {
            ball: true,
            dribble: dribbleLimit4
          }), stancePoseWave(value4), stancePoseNoise(value4)],
          heavy: [stancePoseNoise(value4), stancePoseWave(value4), stancePoseWide(value4)],
          cool: [stancePosePocket(value4), value6, stancePoseWave(value4)],
          stoic: [value5, stancePosePocket(value4)],
          loose: [value6, stancePosePocket(value4), stancePoseWide(value4)],
          proud: [stancePoseWide(value4), stancePoseNoise(value4), value5]
        };
        const value7 = stancePoseStrut(2.6, value4, idleStyle === "stoic" ? "focus" : "smug", idleStyle === "proud" ? -7 : -3);
        const value8 = gestures.habits.flatMap(value9 => value9.bit.run ? [{
          w: value9.w * .4,
          row: () => [withWalkoutSpeed({
            ...toGestureStep(value9),
            move: value9.bit.run
          })]
        }] : []);
        return {
          openings: [() => [options2[idleStyle][0]]],
          bag: [...options2[idleStyle].map((item, index) => dribbleHelper99(1.8 - index * .3, () => [item])), ...value8],
          rests: [() => [value7]],
          often: .8,
          tempo: 1
        };
      }
  }
}
const dribbleLimit5 = .42;
const dribbleLimit6 = .5;
const dribbleLimit7 = .62;
// Advance staged poses and live dribbles on a private athlete state, restoring the strong hand on restart while preserving opening visits and recent draws per mode.
class AthleteShowcase {
  constructor(persona) {
    this.p = persona;
    this.strong = this.hand = this.state.hand = persona.def.hand === "L" ? 1 : -1;
    this.seed = hashText(persona.def.id) & 65535;
  }
  active = false;
  move = null;
  t = 0;
  ball = false;
  playing = false;
  state = {
    id: 0,
    x: 0,
    y: 0,
    z: -12,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    turbo: 1,
    sprinting: false,
    stance: false,
    act: athleteActions.None,
    actT: 0,
    actDur: 0,
    actVar: 0,
    actDir: 0,
    actK: 0,
    actSeq: 0,
    hand: -1,
    dribble: 0,
    sx: 0,
    sy: 0,
    sz: 0,
    tx: 0,
    ty: 0,
    tz: 0,
    stun: 0,
    cdSteal: 0,
    cdShove: 0,
    cdTrick: 0,
    sinceCatch: 9,
    chain: 0,
    lastTrick: -1,
    heat: 0,
    slot: -1,
    ai: []
  };
  ctx = {
    dt: 0,
    time: 0,
    ball: {
      x: 0,
      y: 1.5,
      z: 5,
      mode: ballModes.Dead,
      owner: -1,
      to: -1,
      from: -1
    },
    hoopX: 1.6,
    phase: matchPhases.Intro,
    teamHasBall: false,
    opp: {
      ...createOpponent(),
      z: 4,
      dist: 4
    },
    contest: 0,
    mood: "neutral",
    lights: 0
  };
  clip = null;
  plans = new Map();
  row = [];
  at = 0;
  strong;
  hand;
  since = 9;
  bx = 0;
  by = 0;
  bz = 0;
  seed;
  stop() {
    this.active = false;
    this.clip = null;
    this.since = 9;
  }
  rewind() {
    this.clip = null;
  }
  play(mode, deltaSeconds) {
    let plan = this.plans.get(mode);
    if (!plan) {
      this.plans.set(mode, plan = {
        show: buildAthleteShowcasePlan(mode, this.p, this.state, this.ctx),
        visits: 0,
        n: 0,
        rested: true,
        past: []
      });
    }
    const athleteState = this.state;
    const context = this.ctx;
    const {
      show
    } = plan;
    const wasInactive = !this.active;
    const isRestart = !this.clip;
    const hadBall = this.ball;
    if (this.clip !== mode) {
      this.clip = mode;
      this.active = true;
      if (isRestart) {
        this.hand = this.strong;
        athleteState.dribble = 0;
      }
      const opening = show.openings[plan.visits++ % show.openings.length];
      const index16 = show.bag.findIndex(item28 => item28.row === opening);
      if (index16 >= 0) {
        plan.past.push(index16);
      }
      this.enter(plan, opening(), 1);
      if (show.openings.length === 1) {
        this.t = this.p.style.seed * .7;
      }
    } else {
      this.t += this.playing ? deltaSeconds : deltaSeconds * show.tempo;
    }
    let step = this.row[this.at];
    if (this.t >= step.dur && (!step.dribble || step.trick !== undefined || athleteState.dribble + step.dribble * deltaSeconds >= 1)) {
      const minValue = Math.min(this.t - step.dur, deltaSeconds);
      if (step.swaps || step.trick !== undefined && tricks[step.trick].swap) {
        this.hand = -this.hand;
      }
      if (this.at + 1 < this.row.length) {
        this.cut(this.at + 1);
      } else {
        this.enter(plan, this.draw(plan));
      }
      step = this.row[this.at];
      this.t = minValue;
    }
    this.ball = !!step.ball;
    this.playing = !!step.dribble;
    this.since = wasInactive || hadBall === this.ball ? this.since + deltaSeconds : 0;
    const targetSpeed2 = step.speed ?? 0;
    athleteState.vz = isRestart ? targetSpeed2 : athleteState.vz + (targetSpeed2 - athleteState.vz) * (1 - Math.exp(-9 * deltaSeconds));
    athleteState.z += athleteState.vz * deltaSeconds;
    if (step.trick !== undefined) {
      this.trick(step.trick);
    } else {
      if (step.dribble) {
        athleteState.dribble = (athleteState.dribble + step.dribble * deltaSeconds) % 1;
      } else {
        athleteState.dribble = 0;
      }
    }
    athleteState.stance = !!step.low;
    athleteState.y = 0;
    if (step.hops) {
      for (const [hop, hop2, hop3] of step.hops) {
        if (this.t > hop && this.t < hop2) {
          const ratio = (this.t - hop) / (hop2 - hop);
          athleteState.y = 4 * hop3 * ratio * (1 - ratio);
        }
      }
    }
    context.dt = deltaSeconds;
    context.time += deltaSeconds;
    context.mood = step.move ? "neutral" : show.mood ?? "neutral";
    context.phase = this.playing ? matchPhases.Live : matchPhases.Intro;
    context.ball.z = athleteState.z + 5;
    context.opp.z = athleteState.z + 4;
  }
  draw(plan) {
    const {
      bag,
      rests,
      often: restProbability
    } = plan.show;
    const drawNumber = ++plan.n;
    const restRoll = gestureRandom(this.seed, drawNumber * 2);
    const choiceRoll = gestureRandom(this.seed, drawNumber * 2 + 1);
    if (!plan.rested && restRoll < restProbability) {
      plan.rested = true;
      return rests[Math.floor(choiceRoll * rests.length)]();
    }
    plan.rested = false;
    let availableWeight = 0;
    let chosenIndex = 0;
    for (let index16 = 0; index16 < bag.length; index16++) {
      if (!plan.past.includes(index16)) {
        availableWeight += bag[index16].w;
      }
    }
    let remainingWeight = choiceRoll * availableWeight;
    for (let index17 = 0; index17 < bag.length && !(!plan.past.includes(index17) && (chosenIndex = index17, remainingWeight -= bag[index17].w, remainingWeight <= 0)); index17++) {
      ;
    }
    for (plan.past.push(chosenIndex); plan.past.length > (bag.length - 1) * dribbleLimit7;) {
      plan.past.shift();
    }
    return bag[chosenIndex].row();
  }
  enter(plan, sequence, sideRoll = gestureRandom(this.seed + 7, plan.n)) {
    this.row = sequence;
    this.t = 0;
    this.cut(0, sideRoll);
  }
  cut(stepIndex, sideRoll = .5) {
    const athleteState = this.state;
    const step = this.row[stepIndex];
    this.at = stepIndex;
    athleteState.actSeq++;
    this.move = step.move;
    const useWeakHand = step.side === "L" ? this.strong < 0 : step.side === "R" ? this.strong > 0 : step.side === "any" && sideRoll < .45;
    athleteState.hand = step.ball ? this.hand : useWeakHand ? -this.strong : this.strong;
    if (!step.ball) {
      this.hand = this.strong;
    }
    if (step.trick === undefined) {
      athleteState.act = athleteActions.None;
      athleteState.actT = athleteState.actDur = athleteState.actVar = athleteState.actDir = 0;
      return;
    }
    const trickIndex2 = step.trick;
    const directionLists = dribbleHelper81(this.p)[trickIndex2];
    athleteState.act = athleteActions.Trick;
    athleteState.actVar = trickIndex2;
    athleteState.actDur = tricks[trickIndex2].dur;
    athleteState.actDir = gestureRandom(this.seed, athleteState.actSeq) < .8 ? -athleteState.hand : athleteState.hand;
    athleteState.lastTrick = trickIndex2;
    const variants = directionLists[athleteState.actDir === athleteState.hand ? 1 : 0];
    this.move = variants[Math.floor(gestureRandom(this.seed + 3, athleteState.actSeq) * variants.length)];
  }
  trick(trickIndex2) {
    const trick = tricks[trickIndex2];
    const athleteState = this.state;
    const elapsedSeconds = athleteState.actT = this.t;
    if (trick.swap && elapsedSeconds >= trick.swapAt) {
      athleteState.hand = -this.hand;
    }
    const dribbleMidpointSeconds = trick.swap ? trick.swapAt * .6 : (trick.evade[0] + trick.breakAt) * .5 + .04;
    const dribbleRestartSeconds = trick.swap ? trick.swapAt : dribbleMidpointSeconds + .2;
    athleteState.dribble = elapsedSeconds < dribbleMidpointSeconds ? .5 * elapsedSeconds / dribbleMidpointSeconds : elapsedSeconds < dribbleRestartSeconds ? .5 + .5 * (elapsedSeconds - dribbleMidpointSeconds) / (dribbleRestartSeconds - dribbleMidpointSeconds) : (elapsedSeconds - dribbleRestartSeconds) * 2.3 % 1;
  }
  wings(ballPosition) {
    const strongHand = this.strong;
    const secondsSinceBallChange = this.since;
    if (this.ball) {
      if (secondsSinceBallChange < dribbleLimit5) {
        const ratio = secondsSinceBallChange / dribbleLimit5;
        const value4 = 1 - ratio;
        ballPosition.x += strongHand * 2.7 * value4;
        ballPosition.y += value4 * (.35 + 2.2 * ratio);
        ballPosition.z += .8 * value4;
      }
      this.bx = ballPosition.x;
      this.by = ballPosition.y;
      this.bz = ballPosition.z;
      return true;
    }
    if (secondsSinceBallChange >= dribbleLimit6) {
      return false;
    }
    ballPosition.set(this.bx + strongHand * 6 * secondsSinceBallChange, this.by + 3.4 * secondsSinceBallChange - 4.9 * secondsSinceBallChange * secondsSinceBallChange, this.bz + 1.6 * secondsSinceBallChange);
    return true;
  }
}

export { AthleteMoveCache, AthleteShowcase, dribbleHelper83, getActionPoseVariants }
