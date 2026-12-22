// Takeoff, finish and release pose recipes. See issues 068.

import { createScriptedStep } from '../steps.js'
import { ballArcKey, ballBounceKey, ballKey, compileBallPath } from '../poses.js'
import { remapTrickBallKeys, trickDefinitions, trickTimeMap } from './timing.js'
import { bounceLoop } from '../dribbling/patterns.js'
import { keyframe, motionLerp, motionSmoothstep } from '../../motion/decoder.js'

const trickBase = {
  hip: [0, -11, -2],
  pel: [20, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 74],
  R: [30, 26, 0, 48],
  lw: [20, -10, 0],
  rw: [58, -12, 0],
  lf: [16, -14],
  rf: [16, -14],
  lc: [0, 2],
  rc: [0, 0]
};
const crossingArm = {
  R: [60, 16, -44, 82],
  rw: [30, -10, 0],
  rf: [30, -4],
  rc: [0, 10]
};
const leadTrickStep = (side, from, to, x, z, yaw = 0, lift = 5) => createScriptedStep(side > 0 ? "L" : "R", from, to, x * side, z, yaw * side, lift);
const trailTrickStep = (side, from, to, x, z, yaw = 0, lift = 5) => createScriptedStep(side > 0 ? "R" : "L", from, to, x * side, z, yaw * side, lift);
function rotateBallKey(yaw, key) {
  const angle = yaw * Math.PI / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const rotate = value => value ? [value[0] * cosine + value[2] * sine, value[1], -value[0] * sine + value[2] * cosine] : undefined;
  return {
    ...key,
    p: key.p ? rotate(key.p) : null,
    n: rotate(key.n),
    m: rotate(key.m)
  };
}
function dribbleExit(hand, start, catchPoint2, releasePoint, bounce, normal = [.6, .8, -.1]) {
  const value = hand === "L" ? 1 : -1;
  const apply = value2 => [value2[0] * value, value2[1], value2[2]];
  const apply2 = value2 => hand === "L" ? {
    m: value2
  } : {
    n: apply(value2)
  };
  return [ballKey(start + .058, hand, apply(catchPoint2), apply2(normal)), ballKey(start + .108, hand, apply(releasePoint), apply2([.3, 1, -.2])), ballArcKey(start + .122, apply([releasePoint[0] - .4, releasePoint[1] - 4, releasePoint[2] + 1.2])), ballBounceKey(start + .217, bounce[0] * value, bounce[1]), ballKey(start + .34, hand, apply([bounce[0], 36, bounce[1] - 1]), apply2([.2, 1, -.1]))];
}
function buildTrick(name, side, keys, ball, options2 = {}, early = .15) {
  const [id, variant] = name.split(":");
  const definition = trickDefinitions[id];
  const warp = trickTimeMap(id);
  return {
    clip: bounceLoop(`${id}${side < 0 ? "-" : ""}${variant ? `:${variant}` : ""}`, definition.dur, [keyframe(0, trickBase), ...keys.map(item => ({
      ...item,
      t: warp(item.t)
    }))]),
    track: compileBallPath(remapTrickBallKeys(id, ball), early),
    out: definition.chainAt,
    onTheRun: .6,
    ...options2,
    ...(options2.steps && {
      steps: options2.steps.map(item => ({
        ...item,
        t0: warp(item.t0),
        t1: warp(item.t1)
      }))
    }),
    ...(options2.beats && {
      beats: options2.beats.map(warp)
    }),
    ...(options2.face && typeof options2.face != "string" && {
      face: options2.face.map(([item, item2]) => [warp(item), item2])
    })
  };
}
const speedPreference = (context, slow, moderate, fast) => motionLerp(motionLerp(slow, moderate, motionSmoothstep(.8, 2.2, context.speed)), fast, motionSmoothstep(2.5, 3.8, context.speed));
const beginnerHandle = persona => 1 - motionSmoothstep(38, 60, persona.def.stats.handle);
const expertHandle = persona => motionSmoothstep(60, 88, persona.def.stats.handle);
const flairWeight = persona => motionSmoothstep(.8, 1.25, persona.style.flair);
const trickPreference = (persona, key) => motionLerp(.5, 1.7, persona.quirk(key));
const comboIntensity = context => Math.max(motionSmoothstep(1, 4, context.chain), context.fire);
const projectedFoot = (context, elapsed) => context.foot < 0 ? 0 : Math.cos((context.foot + elapsed * motionLerp(1.25, 1.65, motionSmoothstep(2.5, 6.5, context.speed)) + .02) * Math.PI * 2);
const afterTrick = (context, name, yes, no) => context.chain > 1 && context.after.startsWith(name) ? yes : no;

export { afterTrick, beginnerHandle, buildTrick, comboIntensity, crossingArm, dribbleExit, expertHandle, flairWeight, leadTrickStep, projectedFoot, rotateBallKey, speedPreference, trailTrickStep, trickPreference }
