// Takeoff, finish and release pose recipes. See issues 068.

import { motionClamp, motionSmoothstep, rightArm } from '../../motion/decoder.js'
import { buildPassArms, buildRecordedPass, lobWristKeys, overheadWristKeys, passClocks, pushArmClip, underhandWristKeys } from './recordings.js'
import { heldBallKey } from '../poses.js'

const releasePalm = [.62, .05, -.78];
const gatherPalm = [.9, .05, .1];
const pushDuration = 1.6;
const uncontestedPass = context => 1 - .7 * context.oppNear;
const defenderOnSide = (context, side) => motionClamp(context.oppSide * side, 0, 1) * context.oppNear;
const recordedPasses = persona => {
  const items = [false, true];
  const apply = value => value ? "~" : "";
  const release = passClocks.chest.release;
  const chest = [];
  const apply2 = value => [heldBallKey(0, "r2", {
    m: gatherPalm
  }), heldBallKey(value * .5, "r2", {
    m: releasePalm
  }), heldBallKey(value, "r2", {
    m: releasePalm
  })];
  for (const item of items) {
    chest.push(buildRecordedPass("chest", `chest:two${apply(item)}`, "two", {
      arms: buildPassArms("two", release, {
        mirror: item
      }),
      turn: .7,
      bow: 8,
      sink: 2,
      flip: item,
      ball: apply2(release),
      suits: () => 2.4
    }));
    chest.push(buildRecordedPass("chest", `chest:wide${apply(item)}`, "wide", {
      arms: buildPassArms("wide", release, {
        mirror: item,
        hold: .1
      }),
      turn: .7,
      bow: 7,
      sink: 1,
      flip: item,
      ball: apply2(release),
      suits: () => 2.2
    }));
    for (const [item2, item3, item4, bow, hold, sink] of [["walk", "two", 2.4, 10, .1, 1], ["step", "wide", .9, 14, .12, 5], ["long", "two", .9, 14, .16, 5], ["low", "wide", 1.2, 8, .12, 0]]) {
      chest.push(buildRecordedPass("chest", `chest:${item2}${apply(item)}`, item2, {
        arms: buildPassArms(item3, release, {
          mirror: item !== (item2 === "long"),
          hold
        }),
        turn: .45,
        bow,
        sink,
        flip: item,
        ball: apply2(release),
        suits: () => item4
      }));
    }
    for (const item5 of ["two", "wide"]) {
      chest.push(buildRecordedPass("chest", `chest:${item5}>${apply(item)}`, item5, {
        arms: buildPassArms(item5, release, {
          mirror: item,
          hold: item5 === "two" ? .12 : .05
        }),
        turn: .6,
        bow: 10,
        flip: item,
        run: true,
        ball: apply2(release),
        suits: () => 2.6
      }));
    }
  }
  const arms = {
    clip: pushArmClip(release, pushDuration),
    of: [rightArm],
    home: [release + .15, release + .5]
  };
  for (const item6 of ["step", "whip"]) {
    chest.push(buildRecordedPass("chest", `chest:push:${item6}`, item6, {
      arms,
      turn: .8,
      ball: [heldBallKey(0, "r2", {
        m: gatherPalm
      }), heldBallKey(release * .6, "r"), heldBallKey(release, "r")],
      suits: (first, second) => (.8 + .8 * second.quirk("push")) * (1 + defenderOnSide(first, 1))
    }));
  }
  const release2 = passClocks.bounce.release;
  const bounce = [];
  for (const item7 of items) {
    for (const [item8, item9, item10, bow2, hold2, sink2] of [["two", "two", 1.6, 18, .12, 5], ["wide", "wide", 1.8, 16, .12, 4], ["walk", "two", 1.8, 18, .12, 4], ["low", "wide", 2.2, 6, .16, 0]]) {
      bounce.push(buildRecordedPass("bounce", `bounce:${item8}${apply(item7)}`, item8, {
        arms: buildPassArms(item9, release2, {
          mirror: item7,
          hold: hold2,
          down: 34
        }),
        turn: .5,
        bow: bow2,
        sink: sink2,
        flip: item7,
        ball: apply2(release2),
        suits: () => item10
      }));
    }
    for (const item11 of ["two", "wide"]) {
      bounce.push(buildRecordedPass("bounce", `bounce:${item11}>${apply(item7)}`, item11, {
        arms: buildPassArms(item11, release2, {
          mirror: item7,
          hold: .08,
          down: 34
        }),
        turn: .6,
        bow: 16,
        flip: item7,
        run: true,
        ball: apply2(release2),
        suits: () => 2.4
      }));
    }
  }
  const release3 = passClocks.over.release;
  const over = [];
  for (const [item12, item13] of [["long", 1.2], ["whip", 1], ["over", 1], ["step", 1], ["arm", 1]]) {
    for (const run of items) {
      over.push(buildRecordedPass("over", `over:${item12}${run ? ">" : ""}`, item12, {
        score: overheadWristKeys(release3, pushDuration),
        run,
        ball: [heldBallKey(0, "r2", {
          m: gatherPalm
        }), heldBallKey(release3 * .4, "r"), heldBallKey(release3, "r")],
        suits: () => 2 * item13
      }));
    }
  }
  for (const [item14, fold, sink3] of [["long", 46, 6], ["whip", 38, 6], ["step", 50, 6]]) {
    for (const run2 of items) {
      over.push(buildRecordedPass("over", `over:heave:${item14}${run2 ? ">" : ""}`, item14, {
        run: run2,
        score: overheadWristKeys(release3, pushDuration),
        bow: -6,
        fold,
        sink: sink3,
        turn: 1.25,
        ball: [heldBallKey(0, "r2", {
          m: gatherPalm
        }), heldBallKey(release3 * .4, "r"), heldBallKey(release3, "r")],
        suits: value => 9 * motionSmoothstep(11.5, 14, value.hoop) * motionSmoothstep(7.6, 9, value.to),
        more: {
          face: [[0, "grit"], [.5, "focus"]]
        }
      }));
    }
  }
  const release4 = passClocks.shovel.release;
  const shovel = [];
  for (const item15 of items) {
    for (const [item16, item17, item18, bow3, bend, down] of [["two", "two", 1.4, 8, 44, 24], ["wide", "wide", 1.4, 8, 48, 18], ["walk", "two", 1.6, 8, 40, 28], ["low", "wide", .6, 4, 40, 26]]) {
      shovel.push(buildRecordedPass("shovel", `shovel:${item16}${apply(item15)}`, item16, {
        arms: buildPassArms(item17, release4, {
          mirror: item15,
          hold: .02,
          bend,
          down
        }),
        turn: .6,
        bow: bow3,
        sink: 2,
        flip: item15,
        ball: apply2(release4),
        suits: () => item18
      }));
    }
    for (const item19 of ["two", "wide"]) {
      shovel.push(buildRecordedPass("shovel", `shovel:${item19}>${apply(item15)}`, item19, {
        arms: buildPassArms(item19, release4, {
          mirror: item15,
          hold: .02,
          bend: 44,
          down: 24
        }),
        turn: .7,
        bow: 8,
        flip: item15,
        run: true,
        ball: apply2(release4),
        suits: () => 1.2
      }));
    }
  }
  for (const run3 of items) {
    shovel.push(buildRecordedPass("shovel", `shovel:under${run3 ? ">" : ""}`, "under", {
      score: underhandWristKeys(release4, pushDuration),
      run: run3,
      ball: [heldBallKey(0, "r2", {
        m: gatherPalm
      }), heldBallKey(release4 * .4, "r"), heldBallKey(release4, "r")],
      suits: (first, second) => (3 + 2 * second.quirk("under")) * (1 - .8 * second.style.heavy)
    }));
  }
  const release5 = passClocks.lob.release;
  const lob = [];
  for (const run4 of items) {
    lob.push(buildRecordedPass("lob", `lob:under${run4 ? ">" : ""}`, "under", {
      score: underhandWristKeys(release5, pushDuration),
      run: run4,
      ball: [heldBallKey(0, "r2", {
        m: gatherPalm
      }), heldBallKey(release5 * .4, "r"), heldBallKey(release5, "r")],
      suits: (first, second) => 1.4 * uncontestedPass(first) * (1 - .8 * second.style.heavy)
    }));
  }
  for (const [item20, item21, lift] of [["set", 1.6, 16], ["free", 1.2, 18], ["square", 1.6, 14], ["rhythm", 1.6, 14], ["walkin", 1.6, 14]]) {
    for (const run5 of items) {
      lob.push(buildRecordedPass("lob", `lob:${item20}${run5 ? ">" : ""}`, item20, {
        score: lobWristKeys(release5, pushDuration),
        run: run5,
        lift,
        ball: [heldBallKey(0, "r2", {
          m: gatherPalm
        }), heldBallKey(release5 * .8, "r2", {
          m: gatherPalm
        }), heldBallKey(release5, "r")],
        suits: () => item21,
        more: {
          face: "grin"
        }
      }));
    }
  }
  return {
    chest,
    bounce,
    over,
    shovel,
    lob
  };
};

export { recordedPasses }
