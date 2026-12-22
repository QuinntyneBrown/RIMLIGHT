// Takeoff, finish and release pose recipes. See issues 068.

import { hoopVelocity, standardLoad } from './variants.js'
import { motionLerp, motionSmoothstep } from '../../motion/decoder.js'
import { buildJumpShotMotion } from './compose.js'
import { shotRecordings, shotShowmanship } from './selection.js'
import { heronOverlay } from './overlays.js'

const fadeStyle = (style, overrides) => ({
  ...style,
  hands: "guard",
  load: standardLoad(style),
  low: style.low * .85 + 2,
  top: Math.max(style.top, .33),
  way: style.way === "hitch" ? "rest" : style.way,
  let: style.let === "two" || style.let === "wing" ? style.let : "back",
  lean: Math.min(style.lean, 0) * .5 - 26,
  arch: style.arch * .4,
  roll: style.roll * .4,
  from: [0, 4, -7, -4, 0],
  deep: [0, 0, -5, 3, 0],
  down: "back",
  legs: "shield",
  kick: 1,
  ...overrides
});
const spinningFade = style => fadeStyle(style, {
  hands: "drop",
  legs: "shield",
  lean: -22,
  turn: 16,
  roll: 5,
  from: [2, 3, 3, 100, -4],
  deep: [2, 0, 0, 72, -6],
  down: "turn",
  load: "chest",
  off: style.off || 44
});
const lateralFade = (style, side) => fadeStyle(style, {
  hands: side > 0 ? "wing" : "guard",
  legs: side > 0 ? "sweepR" : "sweepL",
  kick: 1.25,
  lean: -15,
  turn: style.turn + (side > 0 ? 0 : 14),
  roll: 15 * side,
  from: [-4 * side, 2, -3, 10 * side, -9 * side],
  deep: [4 * side, -1, -3, 3 * side, -4 * side],
  down: side > 0 ? "left" : "right"
});
const arcingFade = style => fadeStyle(style, {
  hands: "long",
  legs: "bow",
  kick: .95,
  lean: -13,
  arch: style.arch * .4 + 9,
  from: [1, 5, -8, -10, 2],
  deep: [0, 1, -6, 0, 0],
  down: "sink"
});
const swayingFade = style => fadeStyle(style, {
  hands: "own",
  legs: "sway",
  kick: 1.2,
  lean: -21,
  turn: Math.min(42, style.turn * .5 + 30),
  roll: 7,
  from: [-2, 3, -4, -16, 3],
  deep: [0, -1, -3, 14, 0],
  down: "sway"
});
function fadeShots(persona, style) {
  const apply = value2 => motionSmoothstep(.5, .9, Math.abs(value2.hoopSide));
  const apply2 = (first, second) => motionSmoothstep(.7, 2, second * hoopVelocity(first)[1]);
  const value = style.feet === "still" ? .5 : 1;
  const apply3 = (value2, value3, value4, value5, callback, value6 = {}, face = "focus") => {
    const value7 = value5 * motionLerp(.6, 1.4, persona.quirk(`fade ${value2}`));
    return buildJumpShotMotion("fade", value2 ? `fade ${value2}` : "fade", value3, shotRecordings(value4, {
      stay: 8,
      ...value6
    }), {
      suits: value8 => value7 * callback(value8, persona),
      face
    });
  };
  const apply4 = value2 => 1 - .7 * apply(value2);
  return [apply3("", fadeStyle(style, {}), ["spring", "square", "fall"], 1.2, apply4, {
    drop: "square",
    trunk: .8
  }), apply3("reel", fadeStyle(style, {
    hands: "long",
    legs: "scissor",
    lean: -28
  }), ["deep", "rhythm", "reel"], 1.2, apply4, {
    trunk: .85,
    hold: 1.2
  }, [[0, "focus"], [.7, "grit"]]), apply3("kick", fadeStyle(style, {
    hands: "long",
    legs: "vee",
    lean: -29,
    arch: 2
  }), ["leap", "walkin", "fall"], 1, apply4, {
    drop: "walkin",
    trunk: .85,
    legs: .6
  }, "grit"), apply3("arc", arcingFade(style), ["high", "square", "pullup"], value, apply4, {
    trunk: .8,
    legs: .7,
    hold: 1.1
  }), apply3("swing", swayingFade(style), ["snap", "rhythm", "reel"], value, apply4, {
    trunk: .75,
    legs: .7
  }), apply3("soft", fadeStyle(style, {
    hands: "own",
    legs: "knee",
    kick: .8,
    lean: -19
  }), ["rhythm", "walkin", "jumper"], 1, apply4, {
    trunk: .8,
    legs: .6
  }), apply3("heron", fadeStyle(style, {
    hands: "own",
    legs: "quiet",
    kick: 0,
    lean: -27
  }), ["spring", "walkin", "reel"], 10, value2 => .01 + apply4(value2) * shotShowmanship(value2) * motionSmoothstep(1.8, 1.1, value2.oppDist), {
    trunk: .85,
    hold: 1.4,
    trail: 1.2,
    grand: heronOverlay
  }, [[0, "grit"], [.7, "smug"]]), apply3("left", lateralFade(style, 1), ["jumper", "square", "aside"], 1, value2 => .3 + 2.2 * apply2(value2, 1), {
    drop: "rhythm",
    trunk: .8,
    legs: .6
  }), apply3("left on", lateralFade(style, 1), ["spring", "walkin", "jumper"], .9, value2 => .3 + 2.2 * apply2(value2, 1), {
    trunk: .8,
    legs: .6
  }), apply3("right", lateralFade(style, -1), ["jumper", "rhythm", "aside", true], 1, value2 => .3 + 2.2 * apply2(value2, -1), {
    drop: "square",
    trunk: .8,
    legs: .6
  }), apply3("right on", lateralFade(style, -1), ["deep", "square", "reel", true], .9, value2 => .3 + 2.2 * apply2(value2, -1), {
    drop: "walkin",
    trunk: .8,
    legs: .6
  }), apply3("spun", spinningFade(style), ["snap", "walkin", "whirl"], 1.6, value2 => .12 + 1.6 * apply(value2) + (value2.after ? 0 : .5 * value2.oppBack), {
    from: 1,
    drop: "walkin",
    trunk: .8,
    legs: .6
  }, [[0, "focus"], [.6, "smug"]]), apply3("spun fall", {
    ...spinningFade(style),
    hands: "guard",
    off: 0
  }, ["square", "square", "fall"], 1.6, value2 => .1 + 1.6 * apply(value2) + (value2.after ? 0 : .5 * value2.oppBack), {
    from: 1,
    drop: "square",
    trunk: .85,
    legs: .6
  })];
}

export { fadeShots }
