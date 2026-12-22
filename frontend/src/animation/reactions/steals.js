// Body motion, transfer, contact and reaction tracks. See issues 067.

import { ballKey, compileBallPath } from '../poses.js'
import { headPitch, keyframe, motionSmoothstep, pelvisYaw, rightArm, spinePitch, spineRoll, spineYaw, wristRoll, wristYaw } from '../../motion/decoder.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { stealWindow } from '../../catalog/moves.js'
import { buildHandReachWindow } from '../reach.js'
import stealMarkers from '../../data/animation/reactions/steals/stealMarkers.json' with {type:'json'}

const stealReachAt = .12;
const stealReleaseAt = .22;
const stealTrackDuration = .74;
const stealBallKeys = [ballKey(.08, "R", [-6, 44, 44], {
  n: [-.3, .8, .3]
}), ballKey(.17, "R", [-9, 43, 40]), ballKey(.27, "R", [-18, 44, 24], {
  n: [-.35, .9, 0]
}), ballKey(.42, "R", [-19, 46, 15])];
const stealHandKeys = (wrist, sweep, fingers = [18, -12]) => [keyframe(0, {
  rf: [12, -18],
  lf: [18, -12],
  rw: [wrist[0] * .5, -10, 0]
}), keyframe(.07, {
  rf: [2, -30],
  rw: [wrist[0], wrist[1] - sweep * .5, wrist[2]]
}), keyframe(.135, {
  rf: [26, -6],
  rw: [wrist[0], wrist[1] + sweep, wrist[2]]
}), keyframe(.24, {
  rf: [34, 0],
  lf: fingers,
  rw: [wrist[0] * .6, wrist[1] + sweep * .4, 0]
}), keyframe(.5, {
  rf: [20, -10],
  rw: [10, 0, 0]
})];
// Blend the reach over moving legs from 0 to 0.10 s, mark contact at 0.12 s and the switch to dribbling if possession was gained at 0.28 s, then fade out from 0.30 to 0.74 s even on a miss.
function buildStealReachMove(variant, reachMarkers, handKeys, overrides) {
  let initialPelvisYaw = 0;
  let initialSpineYaw = 0;
  const [spinePitchOffset, spineYawOffset, spineRollOffset] = reachMarkers.bow;
  return {
    clip: recordedClip(`steal:${variant}`, stealTrackDuration, retimeTake(reachMarkers.id, [[reachMarkers.from, 0], [reachMarkers.there, stealReachAt], [reachMarkers.off, stealReleaseAt], [reachMarkers.over, stealWindow.dur], [reachMarkers.to, stealTrackDuration]], reachMarkers.mirror), {
      keys: handKeys,
      own: [rightArm + wristYaw, rightArm + wristRoll],
      mask: {
        legs: 0,
        hips: .5,
        torso: .35,
        head: .25,
        L: reachMarkers.both ? 1 : .4
      },
      shape: (first, second) => {
        if (second <= 0) {
          initialPelvisYaw = first[pelvisYaw];
          initialSpineYaw = first[spineYaw];
        }
        const value = reachMarkers.turn ?? 1;
        const value2 = motionSmoothstep(-.01, .17, second) * (1 - motionSmoothstep(.19, .62, second));
        first[pelvisYaw] = initialPelvisYaw + (first[pelvisYaw] - initialPelvisYaw) * value;
        first[spineYaw] = initialSpineYaw + (first[spineYaw] - initialSpineYaw) * Math.min(1, value * 1.5);
        first[spinePitch] += spinePitchOffset * value2;
        first[spineYaw] += spineYawOffset * value2;
        first[spineRoll] += spineRollOffset * value2;
        first[headPitch] -= .4 * spinePitchOffset * value2;
      }
    }),
    passing: 0,
    into: .1,
    out: .3,
    tail: .001,
    trails: true,
    onTheRun: .4,
    live: .3,
    vary: {
      pose: .6,
      time: .4
    },
    beats: [stealReachAt],
    track: compileBallPath(stealBallKeys),
    handover: .28,
    face: "grit",
    reach: buildHandReachWindow(1, 0, .32, "ball", .92, .14, .125),
    rise: 10,
    ...overrides
  };
}
const movingSteal = context => motionSmoothstep(2, 4, context.speed);
const lowSteal = context => motionSmoothstep(.95, .6, context.ballY);
const wideSteal = context => motionSmoothstep(.2, .5, Math.abs(context.ballX));
const stealMoves = [buildStealReachMove("poke", stealMarkers.poke, stealHandKeys([-20, 4, 0], 18), {
  suits: value => 1.3 - .7 * movingSteal(value)
}), buildStealReachMove("hook", stealMarkers.hook, stealHandKeys([10, 6, 0], 30), {
  suits: value => .9 + .7 * wideSteal(value)
}), buildStealReachMove("dig", stealMarkers.dig, stealHandKeys([60, 0, 0], 24), {
  suits: value => .5 + .9 * movingSteal(value) + .6 * lowSteal(value)
}), buildStealReachMove("low", stealMarkers.low, stealHandKeys([-50, 0, 0], 22), {
  suits: value => .6 + .6 * movingSteal(value) + .6 * lowSteal(value)
}), buildStealReachMove("chop", stealMarkers.chop, stealHandKeys([70, -8, 0], 34), {
  suits: value => .9 * motionSmoothstep(.65, .95, value.ballY) + .2
}), buildStealReachMove("wide", stealMarkers.wide, stealHandKeys([10, 0, 0], 26), {
  suits: value => .2 + 1.5 * wideSteal(value)
}), buildStealReachMove("rob", stealMarkers.rob, [keyframe(0, {
  rf: [10, -22],
  lf: [10, -22]
}), keyframe(.08, {
  rf: [2, -30],
  lf: [2, -30]
}), keyframe(.16, {
  rf: [32, 0],
  lf: [32, 0]
}), keyframe(.5, {
  rf: [20, -10],
  lf: [20, -10]
})], {
  reach: [...buildHandReachWindow(1, 0, .32, "ball", .88, .14, .125), ...buildHandReachWindow(0, .01, .3, "ball", .82, .14, .13)],
  suits: value => 1.5 * motionSmoothstep(.9, 1.2, value.ballY) * motionSmoothstep(-.1, .3, value.ballZ) * (1 - .6 * wideSteal(value))
})];

export { movingSteal, stealMoves }
