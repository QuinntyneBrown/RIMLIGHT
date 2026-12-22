// venue or props. See issues 047.

import { hangingCurve } from '../shared/primitives.js'
import { varyColor } from '../../render/geometry.js'
import { placeProp } from './props.js'
import { addSign } from '../shared/environment.js'
import { blendColors, scaleColor } from '../../presentation/focus.js'

// Draw an uncapped metal tube and return its sagging path so The Underline can suspend shoes from the same samples.
function addClothesline(court, from, to, options = {}) {
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const cablePoints = hangingCurve(from, to, options.sag ?? distance * .05, options.n ?? Math.max(8, Math.round(distance / .9)));
  court.std("metal").tube(cablePoints, options.r ?? .012, {
    color: options.color ?? "#17171b",
    sides: 5,
    cap: false,
    seg: 9
  });
  return cablePoints;
}
const sampleRope = (path, progress) => {
  const position = Math.max(0, Math.min(.9999, progress)) * (path.length - 1);
  const index = Math.floor(position);
  const fraction = position - index;
  const value = path[index];
  const value2 = path[index + 1];
  return [value[0] + (value2[0] - value[0]) * fraction, value[1] + (value2[1] - value[1]) * fraction, value[2] + (value2[2] - value[2]) * fraction];
};
// Space flags along each sagging span at The Deep End, continuing the color cycle across spans and weighting sway by the drop from the higher attachment.
function addBunting(court, options) {
  const fabric = court.std("cloth");
  const [width, height] = options.size ?? [.26, .34];
  const gap = options.gap ?? width * 1.25;
  const swayScale = options.free ?? .9;
  let colorIndex = 0;
  for (let index = 0; index < options.path.length - 1; index++) {
    const value = options.path[index];
    const value2 = options.path[index + 1];
    const distance = Math.hypot(value2[0] - value[0], value2[1] - value[1], value2[2] - value[2]);
    const value3 = addClothesline(court, value, value2, {
      sag: options.sag ?? distance * .05,
      r: .006
    });
    const maxValue = Math.max(1, Math.round(distance / gap));
    for (let index2 = 0; index2 < maxValue; index2++) {
      const value4 = sampleRope(value3, (index2 + .5 - width / gap * .5) / maxValue);
      const value5 = sampleRope(value3, (index2 + .5 + width / gap * .5) / maxValue);
      const value6 = value5[0] - value4[0];
      const value7 = value5[2] - value4[2];
      const value8 = Math.hypot(value6, value7) || 1;
      const ratio = -value7 / value8;
      const ratio2 = value6 / value8;
      const apply = (first, second) => [value4[0] + (value5[0] - value4[0]) * first, value4[1] + (value5[1] - value4[1]) * first - second * height, value4[2] + (value5[2] - value4[2]) * first];
      const color = varyColor(options.colors[colorIndex++ % options.colors.length], court.rng, .004, .02, .015);
      const maxValue2 = Math.max(value4[1], value5[1]);
      fabric.begin({
        color,
        sway: (first, second) => Math.max(0, (maxValue2 - second) / .5) * swayScale
      });
      const apply2 = (first, second) => {
        const value27 = apply(first, second);
        return fabric.v(value27[0], value27[1], value27[2], ratio, .15, ratio2, 0, 0, 1 - second * .12);
      };
      if (options.shape === "square" || options.shape === "ribbon") {
        const value9 = options.fringe ? 5 : 1;
        const value10 = options.fringe ? .8 : 1;
        const value11 = apply2(0, 0);
        const value12 = apply2(1, 0);
        const value13 = apply2(1, value10 * .5);
        const value14 = apply2(0, value10 * .5);
        const value15 = apply2(1, value10);
        const value16 = apply2(0, value10);
        fabric.quad(value14, value13, value12, value11);
        fabric.quad(value16, value15, value13, value14);
        if (options.fringe) {
          for (let index3 = 0; index3 < value9; index3++) {
            fabric.tri(apply2(index3 / value9, value10), apply2((index3 + .5) / value9, 1), apply2((index3 + 1) / value9, value10));
          }
        }
      } else if (options.shape === "swallow") {
        const value17 = apply2(0, 0);
        const value18 = apply2(1, 0);
        const value19 = apply2(1, 1);
        const value20 = apply2(.5, .72);
        const value21 = apply2(0, 1);
        fabric.tri(value17, value20, value18);
        fabric.tri(value18, value20, value19);
        fabric.tri(value17, value21, value20);
      } else {
        const value22 = apply2(0, 0);
        const value23 = apply2(1, 0);
        const value24 = apply2(.25, .5);
        const value25 = apply2(.75, .5);
        const value26 = apply2(.5, 1);
        fabric.quad(value22, value24, value25, value23);
        fabric.tri(value24, value26, value25);
      }
      fabric.end();
    }
  }
}
// Mount a flag on an optional pole with left-anchored artwork or horizontal stripes whose sway increases toward the right, as used by The Icebox.
function addFlag(court, options) {
  const height = options.h ?? 5;
  const [width, flagHeight] = options.size;
  placeProp(court, options, () => {
    if (height > 0) {
      court.std("metal").cyl(.04, .028, height, {
        color: options.pole ?? "#b9bec4",
        sides: 8
      });
      court.std("metal").sphere(.06, {
        at: [0, height + .03, 0],
        color: "#d9a441",
        sides: 8
      });
    }
    const at = [width / 2 + .03, height - flagHeight / 2 - .08, 0];
    if (options.draw) {
      addSign(court, {
        at,
        size: options.size,
        kind: "cloth",
        hang: "left",
        free: options.free ?? 1.2,
        draw: options.draw
      });
    } else {
      const value = court.std("cloth");
      const values = options.colors ?? ["#c8442c", "#f0e6d2"];
      const length = values.length;
      values.forEach((color, index) => value.plane(width, flagHeight / length, {
        at: [at[0], at[1] + flagHeight / 2 - (index + .5) * (flagHeight / length), 0],
        color,
        seg: .24,
        sway: value2 => (value2 + width / 2) / 1.2 * (options.free ?? 1.2)
      }));
    }
  });
}
const shirtOutline = [[-.2, 0], [-.08, .02], [0, -.03], [.08, .02], [.2, 0], [.4, -.16], [.32, -.3], [.21, -.22], [.22, -.7], [-.22, -.7], [-.21, -.22], [-.32, -.3], [-.4, -.16]];
const trouserOutline = [[-.19, 0], [.19, 0], [.22, -.9], [.06, -.92], [0, -.28], [-.06, -.92], [-.22, -.9]];
// Hang laundry at Morro Alto with seeded position jitter, color and garment selection, then add two pegs at each sampled position.
function addLaundry(court, options) {
  const distance = Math.hypot(options.to[0] - options.from[0], options.to[1] - options.from[1], options.to[2] - options.from[2]);
  const cablePoints = addClothesline(court, options.from, options.to, {
    sag: options.sag,
    r: .006,
    color: "#d9d2c4"
  });
  const lineYaw = Math.atan2(-(options.to[2] - options.from[2]), options.to[0] - options.from[0]);
  const cloth = court.std("cloth");
  const rng = court.rng;
  const palette = options.colors ?? ["#e9e2d2", "#c8442c", "#3c6a8a", "#e8c23a", "#7a8a6a", "#d98a6a", "#f0e8da"];
  const itemCount = options.n ?? Math.floor(distance / .95);
  const swayScale = options.free ?? .9;
  for (let index = 0; index < itemCount; index++) {
    const at = sampleRope(cablePoints, (index + .5 + rng.gauss() * .08) / itemCount);
    const color = varyColor(rng.pick(palette), rng);
    const value = rng.next();
    court.b.group({
      at,
      ry: lineYaw
    }, () => {
      const sway = (first, second) => Math.max(0, -second / 1.1) * swayScale;
      if (value < .45) {
        cloth.prism(shirtOutline, .03, {
          color,
          top: scaleColor(color, 1.12),
          sway,
          scale: rng.range(.85, 1.15),
          crease: 90
        });
      } else if (value < .65) {
        cloth.prism(trouserOutline, .04, {
          color: blendColors(color, "#2c3a52", .6),
          sway,
          crease: 90
        });
      } else if (value < .9) {
        const value2 = rng.range(.8, 1.3);
        const value3 = rng.range(.9, 1.5);
        cloth.plane(value2, value3, {
          at: [0, -value3 / 2, 0],
          color: blendColors(color, "#f4efe6", .55),
          seg: .25,
          bend: .05,
          sway: (first, second) => Math.max(0, (value3 / 2 - second) / 1.1) * swayScale
        });
      } else {
        for (const item of [-.12, .02, .17]) {
          cloth.box(.07, .24, .02, {
            at: [item, -.13, 0],
            color,
            sway: .15,
            bevel: .008
          });
        }
      }
      for (const item2 of [-.15, .15]) {
        court.std("satin").box(.018, .07, .03, {
          at: [item2, 0, 0],
          color: "#c9a06a",
          seg: 9
        });
      }
    });
  }
}
// Suspend pairs of shoes at the given fractions along the cable at The Underline, using unequal lace lengths and one color per pair.
function hangSneakers(court, path, positions, colors = ["#f0e8da", "#c8442c", "#2c2c33"]) {
  const fabric = court.std("cloth");
  positions.forEach((item, index) => {
    const value = sampleRope(path, item);
    const color = colors[index % colors.length];
    for (const item2 of [0, 1]) {
      const value2 = .42 + item2 * .16;
      const value3 = .55;
      fabric.pipe(value, [value[0] + item2 * .05, value[1] - value2, value[2] + (item2 ? .05 : -.05)], .005, {
        color: "#f4efe6",
        sides: 3,
        cap: false,
        sway: (first, second) => Math.max(0, value[1] - second) * value3
      });
      court.b.group({
        at: [value[0] + item2 * .05, value[1] - value2 - .14, value[2] + (item2 ? .05 : -.05)],
        ry: item2 * 1.9 + index,
        rot: [.5 + item2 * .3, 0, 0]
      }, () => {
        fabric.prism([[-.05, .12], [.045, .1], [.05, .02], [.2, -.02], [.23, -.07], [-.07, -.07]], .1, {
          color,
          bevel: .02,
          sway: .68,
          crease: 60
        });
        fabric.box(.31, .035, .11, {
          at: [.08, -.085, 0],
          color: "#f4efe6",
          bevel: .012,
          sway: .68
        });
      });
    }
  });
}

export { addBunting, addClothesline, addFlag, addLaundry, hangSneakers }
