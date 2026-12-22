// Body motion, transfer, contact and reaction tracks. See issues 067.

import { standingBlock } from '../../catalog/moves.js'
import { armChannels, keyframe, leftArm, motionSmoothstep, poseSize, rightArm, sampleKeyframes, wristRoll, wristYaw } from '../../motion/decoder.js'
import { ballKey, compileBallPath, createChannelClip } from '../poses.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { buildHandReachWindow } from '../reach.js'
import blockMarkers from '../../data/animation/reactions/blocks/blockMarkers.json' with {type:'json'}

const blockTailSeconds = .5;
const blockTrackDuration = standingBlock.dur + blockTailSeconds;
const blockPreroll = .085;
const highBlockWeight = context => motionSmoothstep(2.3, 2.7, context.ballY);
const blockGatherKeys = [ballKey(.69, "RL", [-5, 72, 27], {
  n: [-.9, .1, -.2],
  m: [.9, .1, -.2]
}), ballKey(.78, "RL", [-8, 60, 23]), ballKey(.91, "RL", [-8, 54, 16])];
const gatherBothAt = .5;
const blockCatchBlend = .17;
const rightBlockTrack = [ballKey(.1, "R", [-13, 126, 10], {
  n: [-.1, -.85, -.5]
}), ballKey(.43, "R", [-13, 123, 13]), ballKey(gatherBothAt, "RL", [-11, 117, 16], {
  n: [-.8, -.35, -.3],
  m: [.9, .1, -.2]
}), ...blockGatherKeys];
const catchBlockTrack = [ballKey(.1, "RL", [-1, 122, 12], {
  n: [-.85, -.2, -.3],
  m: [.85, -.2, -.3]
}), ballKey(.48, "RL", [-1, 119, 15]), ...blockGatherKeys];
const blockArmClip = (name, tracks) => createChannelClip(name, blockTrackDuration, tracks, {
  lag: .5
});
const spikeArms = blockArmClip("arms:spike", {
  R: [[0, [18, 30, 0, 74]], [.1, [58, 34, 4, 82]], [.22, [132, 38, 14, 98]], [.32, [164, 26, 14, 70]], [.415, [176, 8, 6, 8], "whip"], [.51, [128, -10, -4, 8], "whip"], [.62, [66, -20, -14, 16]], [.76, [26, -10, -16, 34]], [.98, [10, 14, -8, 48]], [1.41, [14, 20, 0, 44]]]
});
const grabArms = blockArmClip("arms:grab", {
  R: [[0, [18, 30, 0, 74]], [.1, [56, 34, 0, 68]], [.21, [128, 28, 0, 48]], [.33, [167, 15, 0, 14]], [.435, [164, 16, 0, 16]], [.555, [112, 36, -16, 66], "whip"], [.68, [58, 50, -24, 100]], [.85, [34, 44, -22, 104]], [1.05, [22, 34, -16, 90]], [1.41, [16, 24, -8, 62]]],
  L: [[0, [22, 34, 0, 62]], [.12, [46, 40, 0, 58]], [.25, [120, 36, 0, 46]], [.375, [160, 20, 0, 20]], [.455, [158, 22, 0, 22]], [.59, [104, 40, -22, 72], "whip"], [.71, [54, 48, -32, 102]], [.87, [38, 34, -34, 102]], [1.07, [28, 26, -26, 88]], [1.41, [18, 22, -8, 58]]]
});
const tipArms = blockArmClip("arms:tip", {
  R: [[0, [18, 30, 0, 74]], [.1, [60, 30, 4, 74]], [.2, [136, 18, 4, 52]], [.3, [176, 6, 4, 10], "hit"], [.37, [168, 9, 4, 26]], [.435, [178, 5, 4, 6], "hit"], [.51, [164, 12, 4, 28]], [.63, [128, 26, 4, 52]], [.76, [72, 36, 2, 84]], [.94, [38, 34, 0, 82]], [1.41, [18, 24, 0, 54]]]
});
const blockArmPose = new Float64Array(poseSize);
// Align the recording to block liftoff, apex and landing, preserve wrist channels 5 and 6 of each arm during optional arm blending, then apply the variant shape and keep 0.50 s of recovery.
function buildRecordedBlockMove(variant, jumpMarkers, clipOptions, moveOverrides) {
  const jumpTake = retimeTake(jumpMarkers.id, [[jumpMarkers.up - blockPreroll, 0], [jumpMarkers.up, standingBlock.liftoff], [jumpMarkers.top, standingBlock.apex], [jumpMarkers.down, standingBlock.land], [jumpMarkers.to, blockTrackDuration]], jumpMarkers.mirror);
  const armOverlay = clipOptions.arms;
  const blockClip = recordedClip(`block:${variant}`, blockTrackDuration, jumpTake, {
    flight: [standingBlock.liftoff, standingBlock.land],
    own: [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll],
    ...clipOptions,
    shape: (first, second) => {
      if (armOverlay) {
        sampleKeyframes(armOverlay.clip, second, blockArmPose);
        for (let index = 0; index < armChannels; index++) {
          const value = leftArm + index;
          const value2 = rightArm + index;
          if (index !== wristYaw && index !== wristRoll) {
            first[value] += (blockArmPose[value] - first[value]) * (armOverlay.L ?? 0);
            first[value2] += (blockArmPose[value2] - first[value2]) * (armOverlay.R ?? 0);
          }
        }
      }
      clipOptions.shape?.(first, second);
    }
  });
  return {
    clip: Object.assign(blockClip, {
      dur: standingBlock.dur
    }),
    take: jumpTake,
    track: compileBallPath(catchBlockTrack),
    planted: true,
    sets: 8,
    rise: 7,
    tail: blockTailSeconds,
    live: .4,
    vary: {
      pose: .5,
      time: .4
    },
    face: "grit",
    ...moveOverrides
  };
}
const swatKeys = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -10, 0],
  rf: [16, -14],
  lf: [16, -14]
}), keyframe(.24, {
  rw: [0, -48, 0],
  lw: [0, -26, 0],
  rf: [2, -34],
  lf: [4, -30]
}), keyframe(.41, {
  rw: [0, -40, 0],
  lw: [0, -10, 0],
  rf: [2, -34],
  lf: [8, -26]
}), keyframe(.49, {
  rw: [0, 46, 0],
  lw: [0, 0, 0],
  rf: [8, -24],
  lf: [16, -18]
}, "hit"), keyframe(.67, {
  rw: [0, 18, 0],
  lw: [0, -8, 0],
  rf: [14, -16]
}), keyframe(.91, {
  rw: [0, -4, 0],
  lw: [0, -8, 0],
  rf: [18, -12],
  lf: [18, -12]
}), keyframe(blockTrackDuration, {
  rw: [0, -4, 0],
  lw: [0, -4, 0],
  rf: [20, -10],
  lf: [20, -10]
})];
const gateKeys = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -14, 0],
  rf: [14, -16],
  lf: [14, -16]
}), keyframe(.28, {
  rw: [0, -34, 0],
  lw: [0, -30, 0],
  rf: [2, -34],
  lf: [2, -34]
}), keyframe(.48, {
  rw: [0, -12, 0],
  lw: [0, -18, 0],
  rf: [6, -28],
  lf: [4, -30]
}), keyframe(.75, {
  rw: [0, -20, 0],
  lw: [0, -10, 0],
  rf: [6, -28],
  lf: [14, -18]
}), keyframe(blockTrackDuration, {
  rw: [0, -8, 0],
  lw: [0, -4, 0],
  rf: [18, -12],
  lf: [20, -10]
})];
const grabKeys = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -10, 0],
  rf: [16, -14],
  lf: [16, -14]
}), keyframe(.27, {
  rw: [0, -34, 0],
  lw: [0, -30, 0],
  rf: [2, -34],
  lf: [3, -32]
}), keyframe(.41, {
  rw: [0, -12, 0],
  lw: [0, -20, 0],
  rf: [22, -10],
  lf: [10, -22]
}, "hit"), keyframe(.54, {
  rw: [0, -4, 0],
  lw: [0, -8, 0],
  rf: [24, -8],
  lf: [24, -8]
}), keyframe(.91, {
  rw: [0, -14, 0],
  lw: [0, -16, 0],
  rf: [22, -10],
  lf: [20, -12]
}), keyframe(blockTrackDuration, {
  rw: [0, -6, 0],
  lw: [0, -4, 0],
  rf: [22, -8],
  lf: [22, -8]
})];
const tipKeys = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -10, 0],
  rf: [16, -14],
  lf: [16, -14]
}), keyframe(.24, {
  rw: [0, -48, 0],
  lw: [0, -20, 0],
  rf: [2, -32],
  lf: [8, -26]
}), keyframe(.31, {
  rw: [0, -4, 0]
}, "hit"), keyframe(.37, {
  rw: [0, -46, 0]
}), keyframe(.445, {
  rw: [0, 4, 0],
  lw: [0, -10, 0]
}, "hit"), keyframe(.65, {
  rw: [0, -20, 0],
  lw: [0, -8, 0],
  rf: [6, -26],
  lf: [14, -18]
}), keyframe(blockTrackDuration, {
  rw: [0, -4, 0],
  lw: [0, -4, 0],
  rf: [20, -10],
  lf: [20, -10]
})];
const mirroredBlock = clip => ({
  ...clip,
  mirror: true
});
const fastBlock = (context, low = 2, high = 3.8) => motionSmoothstep(low, high, context.speed);
const slowBlock = (context, low = 2.2, high = 4) => 1 - motionSmoothstep(low, high, context.speed);
const rightBallReach = buildHandReachWindow(1, .16, .565, "ball", .86);
const leftBallReach = buildHandReachWindow(0, .16, .565, "ball", .86);
const twoHandReach = [...buildHandReachWindow(1, .18, .545, "ball", .72), ...buildHandReachWindow(0, .2, .52, "ball", .62)];
const leftBlockTrack = [ballKey(.1, "L", [13, 126, 10], {
  m: [.1, -.85, -.5]
}), ballKey(.43, "L", [13, 123, 13]), ballKey(gatherBothAt, "RL", [11, 117, 16], {
  n: [-.9, .1, -.2],
  m: [.8, -.35, -.3]
}), ...blockGatherKeys];
const ballOnRight = context => motionSmoothstep(.08, .35, context.ballX);
const mirrorSwatKeys = keys => keys.map(item => ({
  ...item,
  pose: {
    ...item.pose,
    rw: item.pose.lw,
    lw: item.pose.rw,
    rf: item.pose.lf,
    lf: item.pose.rf
  }
}));
const blockStrike = {
  at: .425
};
const recordedBlocks = [buildRecordedBlockMove("real swat", blockMarkers.swat, {
  keys: swatKeys
}, {
  track: compileBallPath(rightBlockTrack, blockCatchBlend),
  reach: rightBallReach,
  strike: blockStrike,
  suits: value => 3.2 * slowBlock(value) * (1 - .75 * highBlockWeight(value)) * (1 - .8 * ballOnRight(value))
}), buildRecordedBlockMove("real swat left", mirroredBlock(blockMarkers.swat), {
  keys: mirrorSwatKeys(swatKeys)
}, {
  track: compileBallPath(leftBlockTrack, blockCatchBlend),
  reach: leftBallReach,
  strike: blockStrike,
  suits: value => 3.4 * slowBlock(value) * (1 - .75 * highBlockWeight(value)) * (.15 + ballOnRight(value))
}), buildRecordedBlockMove("real gate", blockMarkers.gate, {
  keys: gateKeys
}, {
  reach: twoHandReach,
  strike: blockStrike,
  suits: (first, second) => (1.4 + 1.2 * second.style.heavy) * slowBlock(first) * (1 - .5 * highBlockWeight(first))
}), buildRecordedBlockMove("real spike", blockMarkers.big, {
  keys: swatKeys,
  arms: {
    clip: spikeArms,
    R: 1
  }
}, {
  track: compileBallPath(rightBlockTrack, blockCatchBlend),
  reach: rightBallReach,
  strike: blockStrike,
  suits: value => 1.8 * slowBlock(value) * (1 - .8 * highBlockWeight(value))
}), buildRecordedBlockMove("real fly", blockMarkers.fly, {
  keys: swatKeys,
  arms: {
    clip: spikeArms,
    R: 1
  }
}, {
  track: compileBallPath(rightBlockTrack, blockCatchBlend),
  reach: rightBallReach,
  strike: blockStrike,
  suits: value => 3 * fastBlock(value, 1, 2.6) * (1 - .5 * highBlockWeight(value))
}), buildRecordedBlockMove("real over", blockMarkers.over, {
  keys: swatKeys,
  arms: {
    clip: spikeArms,
    R: 1
  }
}, {
  track: compileBallPath(rightBlockTrack, blockCatchBlend),
  reach: rightBallReach,
  strike: blockStrike,
  suits: (first, second) => 3.4 * fastBlock(first) * (1 - .6 * second.style.heavy) * (1 - .6 * highBlockWeight(first))
}), buildRecordedBlockMove("real leap", blockMarkers.leap, {
  keys: swatKeys,
  arms: {
    clip: spikeArms,
    R: 1
  }
}, {
  track: compileBallPath(rightBlockTrack, blockCatchBlend),
  reach: rightBallReach,
  strike: blockStrike,
  suits: value => 2.6 * fastBlock(value) * (1 - .5 * highBlockWeight(value))
}), buildRecordedBlockMove("real grab", blockMarkers.deep, {
  keys: grabKeys,
  arms: {
    clip: grabArms,
    L: 1,
    R: 1
  }
}, {
  reach: twoHandReach,
  suits: value => 2.6 * highBlockWeight(value) * slowBlock(value)
}), buildRecordedBlockMove("real grab high", blockMarkers.high, {
  keys: grabKeys,
  arms: {
    clip: grabArms,
    L: 1,
    R: 1
  }
}, {
  reach: twoHandReach,
  suits: value => 2.2 * highBlockWeight(value) * slowBlock(value)
}), buildRecordedBlockMove("real grab long", blockMarkers.long, {
  keys: grabKeys,
  arms: {
    clip: grabArms,
    L: 1,
    R: 1
  }
}, {
  reach: twoHandReach,
  suits: (first, second) => (1 + 1.6 * second.style.heavy) * highBlockWeight(first) * slowBlock(first)
}), buildRecordedBlockMove("real grab run", blockMarkers.fly, {
  keys: grabKeys,
  arms: {
    clip: grabArms,
    L: 1,
    R: 1
  }
}, {
  reach: twoHandReach,
  suits: value => 3 * highBlockWeight(value) * fastBlock(value, 1.2, 2.6)
}), buildRecordedBlockMove("real grab step", mirroredBlock(blockMarkers.up), {
  keys: grabKeys,
  arms: {
    clip: grabArms,
    L: 1,
    R: 1
  }
}, {
  reach: twoHandReach,
  suits: value => 2.4 * highBlockWeight(value) * motionSmoothstep(.5, 1.6, value.speed)
}), buildRecordedBlockMove("real tip", blockMarkers.twice, {
  keys: tipKeys,
  arms: {
    clip: tipArms,
    R: 1
  }
}, {
  track: compileBallPath(rightBlockTrack, blockCatchBlend),
  reach: rightBallReach,
  suits: (first, second) => 2.4 * highBlockWeight(first) * (1 - .6 * second.style.heavy) * (.6 + .8 * first.oppNear) * slowBlock(first, 2.6, 4.4)
})];

export { recordedBlocks }
