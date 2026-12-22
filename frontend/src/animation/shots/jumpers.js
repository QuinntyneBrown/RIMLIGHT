// Takeoff, finish and release pose recipes. See issues 068.

import { motionLerp, motionSmoothstep } from '../../motion/decoder.js'
import { buildJumpShotMotion } from './compose.js'
import { shotRecordings, shotShowmanship } from './selection.js'
import { backShot, blazeShot, catchAndShoot, deepShot, floatShot, highRunner, hoopVelocity, hopShot, lateralShot, overShot, prayerShot, quickShot, runningShot, setShot, skidShot, slantShot, spentShot, stepShot, swayShot } from './variants.js'
import { bowOverlay, perchOverlay, seatedOverlay, stairsOverlay } from './overlays.js'

function skyShots(persona, style) {
  const apply = (value2, value3, value4, value5, callback, value6, face = [[0, "focus"], [.8, "smug"]]) => {
    const value7 = value5 * motionLerp(.5, 1.5, persona.quirk(`sky ${value2}`));
    return buildJumpShotMotion("sky", `sky ${value2}`, {
      ...value3,
      legs: "quiet",
      kick: 0
    }, shotRecordings(value4, {
      hold: 1.7,
      trail: 1.3,
      ...value6
    }), {
      suits: value8 => value7 * callback(value8, persona),
      face
    });
  };
  const value = setShot({
    ...style,
    feet: "two"
  });
  const apply2 = value2 => motionSmoothstep(1.9, 1.1, value2.oppDist);
  return [apply("bow", {
    ...deepShot(style),
    off: 58,
    hands: "own",
    arch: style.arch
  }, ["leap", "square", "whirl"], 2, value2 => .15 + motionSmoothstep(5.9, 6.6, value2.hoop), {
    depth: 1.1,
    drop: "walkin",
    grand: bowOverlay
  }), apply("perch", overShot(style), ["spring", "rhythm", "set"], 2, value2 => .15 + apply2(value2), {
    depth: 1,
    drop: "square",
    grand: perchOverlay
  }, [[0, "grit"], [.8, "grin"]]), apply("stairs", value, ["deep", "walkin", "rhythm"], 1.4 * (.6 + .4 * style.loose), () => 1, {
    drop: "walkin",
    grand: stairsOverlay
  }), apply("seated", value, ["leap", "rhythm", "square"], 1.2 * style.loose, value2 => .3 + .7 * (1 - apply2(value2)), {
    drop: "square",
    grand: seatedOverlay
  }, [[0, "focus"], [.75, "grin"]])];
}
function jumpersJumpShots(persona, style) {
  const value = .5 + .5 * Math.min(1, style.loose);
  const value2 = style.feet === "still" ? .5 : 1;
  const apply = value4 => motionSmoothstep(2.4, 1.2, value4.speed);
  const apply2 = value4 => motionSmoothstep(2.2, 1.1, value4.oppDist);
  const apply3 = value4 => apply(value4) * motionSmoothstep(.9, 1.6, value4.oppDist);
  const apply4 = value4 => motionSmoothstep(1.4, 2.6, hoopVelocity(value4)[0]) * motionSmoothstep(.6, 1.4, hoopVelocity(value4)[0] / (.3 + Math.abs(hoopVelocity(value4)[1])));
  const apply5 = value4 => motionSmoothstep(.8, 1.8, hoopVelocity(value4)[1]);
  const apply6 = value4 => motionSmoothstep(.8, 1.8, -hoopVelocity(value4)[1]);
  const apply7 = (value4, value5, value6, value7, callback, value8 = {}, face = "focus") => {
    const value9 = value7 * motionLerp(.6, 1.4, persona.quirk(`jumper ${value4}`));
    return buildJumpShotMotion("jumper", `jumper ${value4}`, value5, shotRecordings(value6, value8), {
      suits: value10 => value9 * callback(value10, persona),
      face
    });
  };
  const value3 = setShot({
    ...style,
    feet: style.feet === "still" ? "still" : "two"
  });
  return [apply7("drop", value3, ["square", "square", "walkin"], 1, value4 => .02 + apply(value4), {
    hold: .7
  }), apply7("settle", value3, ["rhythm", "rhythm", "square"], 1, apply, {
    hold: .85
  }), apply7("hold", value3, ["walkin", "walkin", "set"], .8, apply3, {
    hold: 1.35,
    trail: 1.15
  }), apply7("free", {
    ...value3,
    legs: "scissor",
    kick: .8
  }, ["square", "rhythm", "free"], .8, apply3, {
    hold: 1.1,
    trail: .9
  }), apply7("lean", {
    ...value3,
    roll: value3.roll + 5,
    legs: "sway",
    kick: .7
  }, ["jumper", "square", "rhythm"], .8 * value2, apply, {
    hold: .8
  }), apply7("quick", quickShot(style), ["walkin", "set", "pullup"], .8, value4 => apply(value4) * (catchAndShoot(value4) ? .6 + apply2(value4) : .25)), apply7("hop", hopShot(style), ["leap", "walkin", "pullup"], .9 * value * value2, value4 => motionSmoothstep(2.6, 1.6, value4.speed) * (catchAndShoot(value4) ? 1.2 : .6), {
    hold: .9
  }), apply7("step", {
    ...stepShot(style, 1),
    legs: style.legs,
    kick: style.kick * .7
  }, ["pullup", "walkin", "stepin"], .9, value4 => motionSmoothstep(-.5, .8, hoopVelocity(value4)[0]) * motionSmoothstep(3.4, 2.4, value4.speed), {
    hold: .9,
    from: .4
  }), apply7("step through", stepShot(style, 1), ["spring", "square", "walkin"], .7 * value * value2, value4 => motionSmoothstep(-.2, .9, hoopVelocity(value4)[0]) * motionSmoothstep(3.4, 2.4, value4.speed), {
    legs: .7,
    from: .4
  }), apply7("sway", swayShot(style), ["jumper", "rhythm", "jumper"], .7 * value, value4 => motionSmoothstep(2.8, 1.6, value4.speed), {
    legs: .7,
    trunk: .7
  }), apply7("float", floatShot(style), ["high", "walkin", "set"], .6 * value * value2, apply3, {
    legs: .7,
    hold: 1.2,
    trail: 1
  }), apply7("slant left", slantShot(style, 1), ["jumper", "square", "jumper"], value, value4 => apply(value4) * (.2 + 1.4 * apply2(value4) * motionSmoothstep(.25, -.5, value4.oppSide)), {
    legs: .6,
    trunk: .8,
    hold: .7
  }), apply7("slant right", slantShot(style, -1), ["jumper", "rhythm", "rhythm", true], value, value4 => apply(value4) * (.2 + 1.4 * apply2(value4) * motionSmoothstep(-.25, .5, value4.oppSide)), {
    legs: .6,
    trunk: .8,
    hold: .7
  }), apply7("pray left", prayerShot(style, 1), ["rhythm", "walkin", "jumper"], .4 * style.loose, value4 => apply(value4) * (.4 + .8 * motionSmoothstep(7.2, 8.6, value4.hoop)), {
    legs: .8
  }, [[0, "focus"], [.6, "grit"]]), apply7("pray right", prayerShot(style, -1), ["square", "square", "jumper", true], .4 * style.loose, value4 => apply(value4) * (.4 + .8 * motionSmoothstep(7.2, 8.6, value4.hoop)), {
    legs: .8
  }, [[0, "focus"], [.6, "grit"]]), apply7("over", overShot(style), ["spring", "jumper", "pullup"], 1.4, value4 => motionSmoothstep(2.6, 1.6, value4.speed) * motionSmoothstep(1.35, .8, value4.oppDist), {
    hold: .55,
    trail: 0
  }, "grit"), apply7("far", deepShot(style), ["leap", "rhythm", "stepin"], 2, value4 => motionSmoothstep(7.6, 9, value4.hoop) * apply(value4), {
    hold: 1.2,
    legs: .7,
    trail: 1
  }), apply7("spent", spentShot(style), ["pullup", "set", "pullup"], 3, value4 => value4.tired * apply(value4), {
    depth: .4,
    hold: .6,
    trail: 0
  }, "grit"), apply7("blaze", blazeShot(style, 1), ["rhythm", "rhythm", "walkin"], 1.6 * value, value4 => motionSmoothstep(.5, .9, value4.fire) * apply(value4), {
    trail: .95
  }, [[0, "focus"], [.62, "smug"]]), apply7("blaze back", blazeShot(style, -1), ["square", "walkin", "rhythm", true], 1.4 * value, value4 => motionSmoothstep(.5, .9, value4.fire) * apply(value4), {
    trail: .95
  }, [[0, "focus"], [.62, "grin"]]), apply7("bow", {
    ...deepShot(style),
    off: 58,
    hands: "own",
    arch: style.arch,
    legs: "quiet",
    kick: 0
  }, ["leap", "square", "whirl"], 14, value4 => shotShowmanship(value4) * motionSmoothstep(5.9, 6.6, value4.hoop) * motionSmoothstep(4, 2.6, value4.speed), {
    depth: 1.1,
    hold: 1.5,
    trail: 1.4,
    drop: "walkin",
    grand: bowOverlay
  }, [[0, "grit"], [.6, "smug"]]), apply7("perch", {
    ...overShot(style),
    legs: "quiet",
    kick: 0
  }, ["spring", "rhythm", "set"], 12, value4 => shotShowmanship(value4) * motionSmoothstep(1.7, 1.1, value4.oppDist) * motionSmoothstep(4, 2.6, value4.speed), {
    depth: 1,
    hold: 1.2,
    trail: 1.1,
    drop: "square",
    grand: perchOverlay
  }, [[0, "grit"], [.7, "grin"]]), apply7("run", runningShot(style, 1), ["pullup", "jumper", "pullup"], 1.5, apply4, {
    legs: .6,
    trail: .85
  }), apply7("run on", runningShot(style, -1), ["walkin", "walkin", "walkin"], 1.4, apply4, {
    legs: .7,
    hold: .7,
    trail: .7
  }), apply7("run high", highRunner(style), ["high", "square", "stepin"], 1.1 * value2, apply4, {
    legs: .5,
    trail: .95
  }), apply7("run kick", {
    ...runningShot(style, 1),
    legs: "kick",
    kick: .8
  }, ["spring", "rhythm", "rhythm"], value2, apply4, {
    legs: .7,
    hold: .8
  }), apply7("run drift", {
    ...runningShot(style, 1),
    roll: style.roll * .4 + 7,
    legs: "scissor",
    kick: .9
  }, ["jumper", "walkin", "square"], .9, apply4, {
    legs: .7,
    hold: .6,
    trail: .6
  }), apply7("left", lateralShot(style, 1), ["jumper", "jumper", "jumper"], 2.4, apply5, {
    legs: .5
  }), apply7("left off", lateralShot(style, 1), ["rhythm", "walkin", "rhythm"], 1.8, apply5, {
    legs: .6,
    hold: .6
  }), apply7("left skid", skidShot(style, 1), ["spring", "rhythm", "jumper"], 1.4 * value2, apply5, {
    legs: .6
  }), apply7("right", lateralShot(style, -1), ["jumper", "rhythm", "jumper", true], 2.4, apply6, {
    legs: .5
  }), apply7("right off", lateralShot(style, -1), ["square", "square", "rhythm", true], 1.8, apply6, {
    legs: .6,
    hold: .6
  }), apply7("right skid", skidShot(style, -1), ["spring", "walkin", "jumper", true], 1.4 * value2, apply6, {
    legs: .6
  }), apply7("back", backShot(style), ["snap", "square", "pullup"], 2.4, value4 => motionSmoothstep(-.5, -1.6, hoopVelocity(value4)[0]) + (value4.after.startsWith("stepback") ? .5 : 0), {
    hold: .9
  }), apply7("back hang", {
    ...backShot(style),
    legs: "hang",
    kick: .8
  }, ["deep", "walkin", "set"], 1.6, value4 => motionSmoothstep(-.5, -1.6, hoopVelocity(value4)[0]) + (value4.after.startsWith("stepback") ? .4 : 0), {
    hold: 1.2,
    trail: 1
  })];
}

export { jumpersJumpShots, skyShots }
