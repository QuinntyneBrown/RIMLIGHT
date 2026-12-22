// Takeoff, finish and release pose recipes. See issues 068.

import { passes } from '../../catalog/moves.js'
import { createScriptedStep } from '../steps.js'
import { compileBallPath, createChannelClip } from '../poses.js'
import { motionSmoothstep } from '../../motion/decoder.js'

const passDefinitions = Object.fromEntries(passes.map(record => [record.id, record]));
const passBase = {
  hip: [0, -8, -1],
  pel: [12, 4, 0],
  sp: [9, -2, 0],
  hd: [0, 0, 0],
  L: [26, 28, -36, 112],
  R: [26, 28, -36, 112],
  lw: [30, -30, 0],
  rw: [30, -30, 0],
  lf: [14, -20],
  rf: [14, -20],
  lc: [0, -4],
  rc: [0, -4]
};
const passTail = .3;
const authoredReleaseAt = {
  chest: .13,
  bounce: .14,
  over: .17,
  shovel: .12,
  back: .18,
  nolook: .14,
  elbow: .26,
  lob: .17
};
const buildPassMove = (type, name, tracks, ball, options2 = {}) => {
  const {
    dur: duration,
    release
  } = passDefinitions[type];
  const tail = options2.tail ?? passTail;
  const referenceRelease = authoredReleaseAt[type];
  const warp = value => value < referenceRelease ? value * release / referenceRelease : value + release - referenceRelease;
  const channels = Object.fromEntries(Object.entries(tracks).map(([item, items]) => [item, items.map(([item2, ...item3]) => [warp(item2), ...item3])]));
  const steps = (options2.steps ?? [createScriptedStep("L", 0, .13, 8, 22, 0, 4), createScriptedStep("R", .4, .55, -9, 9, 0, 4)]).map(item => ({
    ...item,
    t0: warp(item.t0),
    t1: warp(item.t1)
  }));
  return {
    clip: {
      ...createChannelClip(name, duration + tail, channels, {
        base: passBase
      }),
      dur: duration
    },
    track: compileBallPath(ball.map(item => ({
      ...item,
      t: warp(item.t)
    }))),
    release,
    onTheRun: .6,
    face: "focus",
    tail,
    ...options2,
    steps
  };
};
const standingPass = context => 1 - motionSmoothstep(1.5, 3.2, context.speed);
const passGrip = {
  n: [-.6, 0, -.8],
  m: [.6, 0, -.8]
};

export { buildPassMove, passGrip, standingPass }
