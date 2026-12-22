// Body motion, transfer, contact and reaction tracks. See issues 067.

import { measureAthlete } from '../../match/state.js'
import { keyframe, motionClamp, motionSmoothstep, unchangedChannel } from '../../motion/decoder.js'
import { tuningAir } from '../../match/attributes.js'
import { courtDimensions, gravityMetersPerSecondSquared } from '../../catalog/rules.js'
import { createScriptedStep } from '../steps.js'
import { finishStyle } from './style.js'
import { bounceLoop } from '../dribbling/patterns.js'

function measureMissTime(persona, finish) {
  const dims = measureAthlete(persona.def.body);
  const armLength = dims.upperArm + dims.foreArm + dims.palm;
  const standOff = motionClamp(tuningAir.stand * armLength, tuningAir.standMin, tuningAir.standMax);
  const height = Math.max(tuningAir.least, courtDimensions.rimY + tuningAir.above - dims.shoulderY - Math.sqrt(Math.max(.01, (tuningAir.extend * armLength) ** 2 - standOff * standOff))) + finish.over;
  const diveTime = Math.min((finish.contact - (finish.liftoff ?? tuningAir.oopLift)) * tuningAir.diveMost, Math.sqrt(2 * finish.rise / (gravityMetersPerSecondSquared * tuningAir.dive)));
  const speed = 2 * finish.rise / diveTime;
  return (Math.sqrt(speed * speed + 2 * gravityMetersPerSecondSquared * height) - speed) / gravityMetersPerSecondSquared;
}
const missHandKeys = (timing, time, pose, delay = .015) => timing.two ? [keyframe(time, pose), keyframe(time + delay, {
  L: pose.R,
  lw: pose.rw,
  lf: pose.rf,
  lc: pose.rc
})] : [keyframe(time, pose)];
const oneHandKeys = (timing, keys) => timing.two ? [] : keys;
const missStart = timing => [keyframe(0, {
  hip: [0, 0, -9],
  pel: [10, 6, 0],
  sp: [18, 10, 3],
  hd: [0, 0, 0],
  ll: [44, 16, 6, 62],
  rl: [40, 16, 6, 58],
  la: [16, 0],
  ra: [16, 0]
}), ...missHandKeys(timing, 0, {
  R: [146, 8, 0, 14],
  rw: [50, 26, 0],
  rf: [14, -20],
  rc: [10, 6]
}, 0), ...oneHandKeys(timing, [keyframe(0, {
  L: [-18, 52, 0, 36],
  lf: [60, 18]
})])];
const archedMiss = {
  keys: value => [...missStart(value), keyframe(value.u(.12), {
    pel: [2, unchangedChannel, 0]
  }), keyframe(value.u(.42), {
    hip: [0, 1, -4],
    pel: [-22, 2, -5],
    sp: [-24, -8, -5],
    hd: [-14, 0, 0]
  }, "out"), keyframe(value.u(.8), {
    pel: [-6, 0, -3],
    sp: [2, -4, -3],
    hd: [-2, 0, 0]
  }), keyframe(value.L, {
    hip: [0, -6, -4],
    pel: [8, -4, -3],
    sp: [22, 4, 0],
    hd: [2, 0, 0]
  }), keyframe(value.L + .12, {
    hip: [0, -9, -5],
    pel: [18, -4, 0],
    sp: [32, 6, 2],
    hd: [-10, 0, 0]
  }), keyframe(value.L + .36, {
    hip: [0, -3, -1],
    pel: [10, 0, 0],
    sp: [10, 0, 0],
    hd: [-8, 0, 0]
  }), ...missHandKeys(value, value.u(.14), {
    R: [170, 16, 8, 36],
    rw: [84, -44, 0],
    rf: [6, -28]
  }), keyframe(value.u(.42), {
    R: [212, 36, 16, 42],
    rc: [14, -14]
  }, "out"), keyframe(value.u(.78), {
    R: [166, 84, 20, 22],
    rw: [40, -20, 0]
  }), keyframe(value.L + .02, {
    R: [112, 86, 0, 18],
    rc: [6, 0]
  }), keyframe(value.L + .15, {
    R: [72, 52, 0, 22],
    rw: [40, -10, 0],
    rc: [2, 10]
  }), keyframe(value.L + .38, {
    R: [34, 34, 0, 58],
    rf: [24, 0],
    rc: [0, 0]
  }), ...(value.two ? [keyframe(value.u(.47), {
    L: [204, 42, 16, 52],
    lc: [12, -12]
  }, "out"), keyframe(value.u(.74), {
    L: [160, 92, 20, 26],
    lw: [40, -20, 0]
  })] : [keyframe(value.u(.4), {
    L: [26, 106, 10, 12],
    lw: [30, -20, 0],
    lf: [6, -24],
    lc: [6, -8]
  }, "out"), keyframe(value.u(.8), {
    L: [66, 98, 0, 20]
  })]), keyframe(value.L, {
    L: [92, 78, 0, 20]
  }), keyframe(value.L + .13, {
    L: [56, 60, 0, 24],
    lw: [40, -10, 0],
    lc: [2, 8]
  }), keyframe(value.L + .36, {
    L: [26, 36, 0, 54],
    lf: [24, 0],
    lc: [0, 0]
  }), keyframe(value.u(.2), {
    ll: [62, 16, 6, 48],
    rl: [52, 18, 6, 54]
  }), keyframe(value.u(.5), {
    ll: [84, 16, 6, 14],
    la: [-4, 0]
  }, "out"), keyframe(value.u(.57), {
    rl: [64, 20, 6, 26],
    ra: [-4, 0]
  }, "out"), keyframe(value.u(.9), {
    ll: [36, 12, 8, 18],
    la: [-6, 0]
  }), keyframe(value.u(.94), {
    rl: [26, 14, 8, 40],
    ra: [6, 0]
  }), keyframe(value.L + .1, {
    ll: [48, 13, 8, 60]
  }), keyframe(value.L + .14, {
    rl: [16, 14, 8, 48],
    ra: [8, 0]
  }), keyframe(value.L + .38, {
    ll: [22, 10, 8, 32],
    rl: [22, 10, 8, 34]
  })],
  steps: value => [createScriptedStep("R", value.L - .02, value.L + .15, -7, -22, -6, 6, 40), createScriptedStep("L", value.L + .17, value.L + .34, 8, -14, 6, 5, 34)],
  face: [[0, "shock"], [.24, "pain"]],
  rest: .4
};
const foldedMiss = {
  keys: value => [...missStart(value), keyframe(value.u(.28), {
    hip: [0, 0, -6],
    pel: [26, 12, 3],
    sp: [36, 20, 5],
    hd: [4, 0, 0]
  }), keyframe(value.u(.6), {
    pel: [20, 22, 5],
    sp: [24, 26, 8],
    hd: [8, 32, 6],
    look: .1
  }), keyframe(value.L, {
    hip: [1, -6, -1],
    pel: [13, 26, 4],
    sp: [16, 18, 5],
    hd: [6, 40, 4],
    look: 0
  }), keyframe(value.L + .12, {
    hip: [2, -9, -1],
    pel: [18, 30, 5],
    sp: [20, 16, 5]
  }), keyframe(value.L + .38, {
    hip: [0, -1, 0],
    pel: [2, 34, 0],
    sp: [-2, 6, -3],
    hd: [2, 8, 6],
    look: .7
  }), ...missHandKeys(value, value.u(.16), {
    R: [112, 10, -6, 14],
    rw: [30, 50, 0],
    rf: [24, 0]
  }), ...missHandKeys(value, value.u(.42), {
    R: [44, 18, -10, 20],
    rw: [10, 30, 0],
    rc: [0, 8]
  }, .03), keyframe(value.u(.76), {
    R: [-10, 36, -8, 40],
    rw: [-20, 0, 0],
    rf: [16, -14],
    rc: [0, -5]
  }), keyframe(value.L + .08, {
    R: [24, 62, 10, 34]
  }), keyframe(value.L + .36, {
    R: [32, 40, 40, 80],
    rw: [-70, -10, 0],
    rf: [12, -20],
    rc: [8, 0]
  }), ...oneHandKeys(value, [keyframe(value.u(.4), {
    L: [-34, 58, 0, 28],
    lf: [30, 0]
  })]), keyframe(value.u(.8), {
    L: [26, 84, 0, 24],
    lf: [10, -20],
    lw: [20, -10, 0],
    lc: [4, 0]
  }), keyframe(value.L + .1, {
    L: [58, 66, 0, 26]
  }), keyframe(value.L + .4, {
    L: [28, 46, 40, 82],
    lw: [-70, -10, 0],
    lf: [12, -20],
    lc: [8, 0]
  }), keyframe(value.u(.32), {
    ll: [8, 14, 6, 84],
    la: [36, 0]
  }), keyframe(value.u(.4), {
    rl: [0, 14, 6, 94],
    ra: [36, 0]
  }), keyframe(value.u(.68), {
    ll: [30, 12, 6, 58],
    rl: [-12, 12, 8, 60]
  }), keyframe(value.u(.93), {
    ll: [32, 12, 8, 22],
    la: [2, 0],
    rl: [-2, 12, 8, 28],
    ra: [12, 0]
  }), keyframe(value.L + .12, {
    ll: [48, 16, 10, 68],
    rl: [26, 16, 12, 62]
  }), keyframe(value.L + .38, {
    ll: [10, 9, 8, 16],
    rl: [8, 10, 8, 16]
  })],
  steps: value => [createScriptedStep("L", value.L + .12, value.L + .31, 9, 4, 40, 6, 34), createScriptedStep("R", value.L + .26, value.L + .43, -9, -8, 28, 4, 34)],
  face: [[0, "grit"], [.12, "shock"]],
  rest: .45
};
const uprightMiss = {
  keys: value => [...missStart(value), keyframe(value.u(.22), {
    pel: [8, 8, 0],
    sp: [10, 8, 2]
  }), keyframe(value.u(.56), {
    hip: [0, 0, -2],
    pel: [-16, 12, -2],
    sp: [6, 6, 0],
    hd: [-8, 0, 0]
  }), keyframe(value.u(.96), {
    pel: [-2, 8, 3],
    sp: [-6, 6, 2],
    hd: [-14, 0, 0]
  }), keyframe(value.L + .11, {
    hip: [2, -6, 1],
    pel: [9, 6, 6],
    sp: [7, 0, -5],
    hd: [-10, 0, 0],
    look: 1
  }), keyframe(value.L + .42, {
    hip: [0, -1, 0],
    pel: [2, 4, 0],
    sp: [12, 0, 0],
    hd: [24, 0, 0],
    look: .1
  }), ...missHandKeys(value, value.u(.26), {
    R: [164, 8, 0, 6],
    rw: [70, -30, 0],
    rf: [40, -6],
    rc: [14, 0]
  }, 0), ...missHandKeys(value, value.u(.62), {
    R: [178, 9, 2, 6],
    rf: [16, -20],
    rc: [18, 0]
  }, .02), ...missHandKeys(value, value.L, {
    R: [168, 14, 4, 16]
  }, .02), keyframe(value.L + .14, {
    R: [146, 28, 6, 48],
    rw: [60, 20, 0]
  }), keyframe(value.L + .42, {
    R: [18, 22, 0, 36],
    rf: [40, 10],
    rc: [0, 0],
    rw: [30, 0, 0]
  }), ...oneHandKeys(value, [keyframe(value.u(.5), {
    L: [18, 86, 0, 22],
    lf: [10, -20],
    lw: [20, -14, 0]
  }), keyframe(value.L, {
    L: [58, 62, 0, 28]
  })]), keyframe(value.L + .18, {
    L: value.two ? [120, 34, 0, 64] : [30, 48, 0, 40]
  }), keyframe(value.L + .45, {
    L: [10, 18, 0, 28],
    lw: [30, 0, 0],
    lf: [40, 10],
    lc: [0, 0]
  }), keyframe(value.u(.32), {
    ll: [62, 12, 6, 40],
    rl: [30, 12, 6, 70]
  }), keyframe(value.u(.6), {
    ll: [72, 10, 4, 18],
    la: [-4, 0],
    rl: [16, 12, 6, 88],
    ra: [34, 0]
  }), keyframe(value.u(.93), {
    ll: [18, 8, 6, 14],
    la: [16, 0],
    rl: [34, 12, 8, 66]
  }), keyframe(value.L + .1, {
    ll: [22, 7, 8, 38],
    la: [0, 0],
    rl: [58, 12, 8, 80],
    ra: [8, 0]
  }), keyframe(value.L + .32, {
    ll: [12, 9, 8, 20],
    rl: [24, 10, 8, 34]
  }), keyframe(value.L + .45, {
    ll: [6, 9, 8, 12],
    rl: [8, 10, 8, 14]
  })],
  steps: value => [createScriptedStep("R", value.L - .02, value.L + .3, -9, 8, -10, 12, 30)],
  face: [[0, "shout"], [.16, "shock"], [.5, "pain"]],
  rest: .5
};
function createMissFactory(persona) {
  const lookup = new Map();
  const matches = finishStyle(persona) === "mass";
  return (first, values) => values.flatMap(([value, value2]) => {
    const ratio = Math.round(measureMissTime(persona, first) * 50) / 50;
    const options2 = {
      L: ratio,
      u: value5 => ratio * value5,
      two: first.hands === 2
    };
    const value3 = (value % 360 + 360) % 360;
    const value4 = 360 * Math.round((value3 + 80) / 360);
    const apply = value5 => motionSmoothstep(0, ratio + .1, value5);
    return (value3 > 135 && value3 < 225 ? [foldedMiss, uprightMiss] : [archedMiss, foldedMiss, uprightMiss]).map((item, index) => {
      const text = `${value3}|${ratio}|${first.hands}|${index}`;
      const tail = ratio + item.rest - (first.dur - first.contact);
      let clip = lookup.get(text);
      if (!clip) {
        lookup.set(text, clip = bounceLoop("miss", ratio + item.rest, item.keys(options2).map(item2 => item2.pose.pel ? {
          ...item2,
          pose: {
            ...item2.pose,
            pel: [item2.pose.pel[0], item2.pose.pel[1] + value3 + (value4 - value3) * apply(item2.t), item2.pose.pel[2]]
          }
        } : item2)));
      }
      return {
        from: first.contact,
        clip,
        steps: item.steps(options2),
        planted: true,
        face: item.face,
        beats: [ratio],
        rise: 9,
        ...(tail > 0 ? {
          tail
        } : {}),
        suits: value5 => (values.length > 1 && !value2.includes(value5.after) ? 0 : 1) * (item === archedMiss ? matches ? 1.6 : 1 : item === foldedMiss ? .7 + 1.6 * value5.oppNear : 1)
      };
    });
  });
}

export { createMissFactory }
