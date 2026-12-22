// Build, pin and suspend carried objects on the moving torso. See issues 077.

import { mixBodyValue, smoothBodyStep } from './fields.js'
import { paintAthleteNumber, shadeColor } from './atlas.js'
import { crewCrestPath } from './trim.js'
import { fabricIndex } from './weave.js'
import { SurfaceWeightSampler, extrudeOutline } from './attachments.js'
import { sampleCatmullRom } from './head.js'
import { addScaledPoint, crossPoints, normalizePoint } from './vectors.js'
import { buildOvalRing, fieldNormal, resamplePath, superellipseProfile, sweepProfile } from './sweep.js'
import { Matrix4 } from 'three'
import { singleBoneSampler } from './weights.js'
import { athleteBoneIndex } from './skeleton.js'
import { torsoLevel } from './fabric.js'

const propFullTurn = Math.PI * 2;
const propGold = "#e0a860";
const propInk = "#2b2733";
const propCream = "#fff6e2";
const leatherStrap = "#8a5230";
const arcOutline = (x, y, radius, start, end, segments) => Array.from({
  length: segments + 1
}, (first, second) => {
  const value = mixBodyValue(start, end, second / segments);
  return [x + Math.cos(value) * radius, y + Math.sin(value) * radius];
});
const chamferedRectangle = (halfWidth, halfHeight, cut) => [[halfWidth - cut, -halfHeight], [halfWidth, cut - halfHeight], [halfWidth, halfHeight - cut], [halfWidth - cut, halfHeight], [cut - halfWidth, halfHeight], [-halfWidth, halfHeight - cut], [-halfWidth, cut - halfHeight], [cut - halfWidth, -halfHeight]];
const keyOutline = (radius, length, segments) => [...arcOutline(0, 0, radius, -1.2, Math.PI + 1.2, segments), [-radius * .34, -length], [0, -length - radius * .3], [radius * .34, -length], [radius * .34, -length * .94], [radius * 1.05, -length * .94], [radius * 1.05, -length * .8], [radius * .34, -length * .8], [radius * .34, -length * .72], [radius * .85, -length * .72], [radius * .85, -length * .6], [radius * .34, -length * .6]];
// Pair each carry recipe with its hem angle in radians, length in scaled centimeters and optional strap and spring overrides.
const carryMountsByType = {
  keys: {
    an: -.86,
    len: 11
  },
  spanner: {
    an: -.88,
    len: 19,
    stiff: 42
  },
  counter: {
    an: -.86,
    len: 8
  },
  carabiner: {
    an: -.88,
    len: 15
  },
  float: {
    an: -.86,
    len: 12,
    strap: "#fff2d6"
  },
  chalk: {
    an: -2.3,
    len: 13,
    stiff: 80
  },
  joystick: {
    an: -.86,
    len: 9
  },
  postbag: {
    an: -.92,
    len: 13,
    stiff: 80,
    strap: "#224a84"
  },
  mallets: {
    an: -2.1,
    len: 26,
    stiff: 34,
    strap: "#224a84",
    near: .88,
    slack: .4
  },
  tickets: {
    an: -.86,
    len: 19,
    stiff: 40,
    parts: 3
  },
  notebook: {
    an: -.86,
    len: 12,
    stiff: 60
  },
  spoon: {
    an: -.86,
    len: 24,
    stiff: 46
  },
  mug: {
    an: -.86,
    len: 11,
    strap: "#ffb52e",
    near: .93
  },
  shears: {
    an: -.92,
    len: 15,
    stiff: 80,
    strap: leatherStrap
  },
  tag: {
    an: -.84,
    len: 13,
    stiff: 40,
    strap: "#ffc320"
  },
  lamp: {
    an: -.86,
    len: 11
  }
};
const paintPropNumber = (ctx, digits, x, y, height, width, color) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, -1);
  paintAthleteNumber(ctx, digits, 0, 0, height, width, {
    fill: color
  });
  ctx.restore();
};
const paintPropCrest = (ctx, crew, x, y, size) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, -1);
  ctx.beginPath();
  crewCrestPath(crew, 0, 0, size)(ctx);
  ctx.fill("evenodd");
  ctx.restore();
};
// Convert recipe centimeters to meters at the athlete's height relative to 1.93 m and apply the item scale to both shapes and atlas patches.
class AccessoryPropBuilder {
  constructor(outfit, scale = 1) {
    this.t = outfit;
    this.cm = .01 * (outfit.b.h / 1.93) * scale;
  }
  cm;
  v(x, y, z = 0) {
    const {
      cm
    } = this;
    return [x * cm, y * cm, z * cm];
  }
  steel(ink = .7) {
    this.t.dye("#dfe6ee", .92, .88, ink, fabricIndex.metal);
  }
  gloss(color, ink = .8) {
    this.t.dye(color, .35, .8, ink, fabricIndex.plain);
  }
  cloth(color, ink = .8) {
    this.t.dye(color, 0, .3, ink, fabricIndex.denim);
  }
  drawn(width, height, background, paint) {
    const {
      cm
    } = this;
    return drawing => {
      drawing.save();
      drawing.translate(0, height * cm);
      drawing.scale(cm, -cm);
      drawing.fillStyle = background;
      drawing.fillRect(-1, -1, width + 2, height + 2);
      paint(drawing);
      drawing.restore();
    };
  }
  face(width, height, background, paint) {
    const {
      cm,
      t: outfit
    } = this;
    return outfit.atlas.rect(width * cm, height * cm, outfit.detail > 1 ? 1300 : 700, this.drawn(width, height, background, paint));
  }
  lay(range, patch, originX, originY) {
    const {
      cm
    } = this;
    this.t.g.map(range, patch, (item26, index16, item27, item28, item29) => {
      item29[0] = index16 - originX * cm;
      item29[1] = item27 - originY * cm;
    });
  }
  tube(path, radiusAt, sides = 5, roundCaps = true) {
    return this.t.g.sweep(path, value4 => {
      const value5 = radiusAt(value4) * this.cm;
      return [value5, value5];
    }, this.t.n(sides, 4), {
      up: [0, 0, 1],
      round: roundCaps
    });
  }
  lathe(x, y, z, profile, sides = 8, aspect = 1) {
    return this.t.g.sweep(profile.map(([item26]) => this.v(x, y - item26, z)), (first, second) => {
      const value4 = Math.max(profile[second][1], 1e-5) * this.cm;
      return [value4, value4 * aspect];
    }, this.t.n(sides, 6), {
      up: [0, 0, 1]
    });
  }
  orb(x, y, z, radius, startAngle = 0, endAngle = Math.PI, sides = 8) {
    const rows = this.t.n(4, 3);
    return this.lathe(x, y, z, Array.from({
      length: rows + 1
    }, (first, second) => {
      const value4 = mixBodyValue(startAngle, endAngle, second / rows);
      return [-Math.cos(value4) * radius, Math.sin(value4) * radius];
    }), sides);
  }
  slab(x, y, z, outline, halfDepth, patch, rotation = 0, bevel = halfDepth * .7) {
    const {
      cm
    } = this;
    return extrudeOutline(this.t.g, this.v(x, y, z), [Math.cos(rotation), Math.sin(rotation), 0], [-Math.sin(rotation), Math.cos(rotation), 0], outline.map(([item26, item27]) => [item26 * cm, item27 * cm]), halfDepth * cm, bevel * cm, patch);
  }
  loop(path, radius, sides = 4, up = [0, 0, 1]) {
    const tubeRadius = radius * this.cm;
    return this.t.g.sweep(path, () => [tubeRadius, tubeRadius], this.t.n(sides, 4), {
      closed: true,
      up
    });
  }
  ring(x, y, z, radius, wireRadius, stretch = 1, yaw = 0) {
    const segments = this.t.n(9, 7);
    this.loop(Array.from({
      length: segments
    }, (first, second) => {
      const value4 = second / segments * propFullTurn;
      const value5 = Math.cos(value4) * radius;
      return this.v(x + value5 * Math.cos(yaw), y + Math.sin(value4) * radius * stretch, z + value5 * Math.sin(yaw));
    }), wireRadius, 3);
  }
  key(x, y, z, bowRadius, length, rotation, color) {
    const {
      t: outfit,
      cm
    } = this;
    outfit.dye(color, .9, .86, .7, fabricIndex.metal);
    this.slab(x, y, z, keyOutline(bowRadius, length, outfit.n(7, 5)), .16, undefined, rotation);
    outfit.dye(propInk, 0, .2, 0);
    outfit.g.disc(this.v(x - Math.sin(rotation) * bowRadius * .25, y + Math.cos(rotation) * bowRadius * .25, z + .18), [0, 0, 1], bowRadius * .36 * cm, bowRadius * .36 * cm, outfit.n(5, 5));
  }
  dot(x, y, z, radiusX, radiusY, color, sides = 6, normal = [0, 0, 1]) {
    this.t.dye(color, .1, .5, 0);
    this.t.g.disc(this.v(x, y, z), normal, radiusX * this.cm, radiusY * this.cm, this.t.n(sides, 6));
  }
}
// Build 16 local prop shapes by saved carry key, including the postbag used at the hem or on Ladeira's back.
const carryRecipesByType = {
  keys: value => {
    value.steel();
    value.ring(0, -2, .6, 1.9, .2);
    value.key(.7, -3.9, .9, 1.35, 6.6, .34, "#ffc94a");
    value.key(-.4, -4.1, 1.35, 1.25, 5.6, -.12, "#dfe6ee");
    value.key(-1.4, -3.6, .5, 1.45, 7, -.52, "#b9743a");
    value.gloss("#ff6426");
    value.slab(2.1, -2.9, 1.3, arcOutline(0, 0, 1.9, 0, propFullTurn * .93, value.t.n(9, 7)), .2, value.face(3.8, 3.8, "#ff6426", value2 => {
      value2.strokeStyle = propCream;
      value2.lineWidth = .28;
      value2.beginPath();
      value2.arc(1.9, 1.9, 1.45, 0, propFullTurn);
      value2.stroke();
      paintPropNumber(value2, "9", 1.9, 1.9, 1.7, 2, propCream);
    }));
  },
  spanner: value => {
    const value2 = value.t.n(5, 4);
    const value3 = -6.8;
    value.steel(1);
    value.slab(0, -8, .7, [...arcOutline(0, 6.6, 1.95, -1.1, Math.PI + 1.1, value.t.n(8, 6)), [-.95, 4.4], [-1.05, -4.2], ...arcOutline(0, value3, 2.7, 2.2, 4.25, value2), [-1.1, value3 - 1.4], [-.95, value3 + .2], [.2, value3 + .8], [1.2, value3 - .1], [1.25, value3 - 1.9], ...arcOutline(0, value3, 2.7, 5.35, 6.9, value2), [1.05, -4.2], [.95, 4.4]], .42, value.face(7, 22, "#dfe6ee", drawing => {
      drawing.fillStyle = shadeColor("#dfe6ee", .78);
      drawing.fillRect(2.95, 7.4, 1.1, 7.4);
      drawing.fillStyle = propInk;
      drawing.beginPath();
      drawing.arc(3.5, 17.6, .95, 0, propFullTurn);
      drawing.fill();
      drawing.fillStyle = "#ff6426";
      drawing.fillRect(2, 12.6, 3, 1.3);
      drawing.fillStyle = "#ffffff";
      drawing.fillRect(2.6, 7.4, .22, 7.4);
    }), 0, .16);
  },
  counter: value => {
    value.steel();
    value.ring(0, -.9, .9, .95, .16);
    value.lathe(1.55, -1.1, .95, [[-.2, 0], [-.2, .62], [.5, .62], [1, .4]], 5);
    value.slab(0, -4.7, .95, arcOutline(0, 0, 3, 0, propFullTurn * .94, value.t.n(12, 9)), .8, value.face(6, 6, "#dfe6ee", drawing => {
      drawing.strokeStyle = shadeColor("#dfe6ee", .6);
      drawing.lineWidth = .2;
      drawing.beginPath();
      drawing.arc(3, 3, 2.35, 0, propFullTurn);
      drawing.stroke();
      drawing.fillStyle = propInk;
      drawing.fillRect(.9, 2.45, 4.2, 1.75);
      for (let index = 0; index < 4; index++) {
        drawing.fillStyle = propCream;
        drawing.fillRect(1.04 + index, 2.6, .9, 1.45);
        paintPropNumber(drawing, "1114"[index], 1.49 + index, 3.33, 1.1, .8, propInk);
      }
      drawing.fillStyle = "#ee4f16";
      drawing.fillRect(1.6, 1.2, 2.8, .55);
    }), 0, .3);
    value.gloss("#ee4f16");
    value.orb(-1.7, -1.3, .95, .85, 0, Math.PI, 6);
  },
  carabiner: value => {
    const {
      t: value2
    } = value;
    value2.dye("#2edcb6", .8, .86, .9, fabricIndex.metal);
    value.loop(sampleCatmullRom([value.v(-1.7, -.9, .6), value.v(.4, -.3, .6), value.v(2.1, -1.5, .6), value.v(1.9, -4.4, .6), value.v(1.2, -7.6, .6), value.v(-.2, -8.4, .6), value.v(-1.5, -7.6, .6), value.v(-1.9, -4.4, .6)], value2.n(16, 11), true), .42);
    value.steel(.5);
    value.tube([value.v(-1.95, -3.2, .6), value.v(-1.8, -6.2, .6)], () => .5, 4);
    for (const [item, item2, item3, item4] of [[-1.2, 8.4, "#ff62a8", .9], [1.1, 7, "#f5f1ff", 1.2]]) {
      value2.dye(item3, 0, .3, .7, fabricIndex.rib);
      value.loop(sampleCatmullRom([value.v(0, -7.7, item4), value.v(item + 1.5, -10, item4 + .3), value.v(item + 1.1, -7.7 - item2, item4), value.v(item - 1.1, -7.8 - item2, item4), value.v(item - 1.6, -10, item4 - .3)], value2.n(12, 9), true), .36);
    }
  },
  float: value => {
    value.t.dye("#fff2d6", 0, .3, .6, fabricIndex.rib);
    value.tube([value.v(0, 0, 1), value.v(0, -3, 2.2)], () => .28, 4);
    for (const [item, item2, item3, item4] of [["#ff9a1f", 2.8, 0, 1.3], ["#fff8ea", 2.83, 1.3, 1.9], ["#ff9a1f", 2.8, 1.9, Math.PI]]) {
      value.gloss(item, 1);
      value.orb(0, -5.4, 2.7, item2, item3, item4);
    }
    value.steel();
    value.ring(.4, -8.7, 2.4, .9, .14);
    value.key(.7, -10, 2.5, 1.35, 5, .22, "#dfe6ee");
    value.gloss("#1f70e4");
    value.slab(.7, -9.9, 2.5, arcOutline(0, 0, 1.5, 0, propFullTurn * .92, value.t.n(7, 6)), .32, undefined, .22);
  },
  chalk: value => {
    const {
      t: value2,
      cm
    } = value;
    const length = value2.n(10, 8);
    value.cloth("#ff6350", 1);
    value.lay(value.lathe(0, -1.2, 4.4, [[0, 3.9], [1.6, 4.35], [6, 4.5], [9.4, 4.4], [10.8, 3.7], [11.2, 0]], 10), value.face(11, 14, "#ff6350", drawing => {
      drawing.fillStyle = "#ffc53d";
      drawing.fillRect(-1, 9.6, 13, 1.5);
      drawing.fillStyle = "#1f4ea6";
      drawing.fillRect(-1, 2, 13, 1.6);
      drawing.fillStyle = "rgba(255,255,255,.86)";
      for (const [item, item2, item3, item4] of [[4.6, 6.6, 1.3, .9], [3.4, 8.4, .42, 2.2], [4.4, 8.9, .42, 2.4], [5.4, 8.8, .42, 2.3], [6.3, 8.1, .4, 2], [6.5, 6.4, .42, 1.5]]) {
        drawing.beginPath();
        drawing.ellipse(item, item2, item3, item3 * item4, (item - 5) * -.16, 0, propFullTurn);
        drawing.fill();
      }
    }), -5.5, -13.4);
    value2.dye("#ffffff", 0, .2, .9, fabricIndex.terry);
    value.loop(Array.from({
      length
    }, (first, second) => {
      const value3 = second / length * propFullTurn;
      return value.v(Math.cos(value3) * 3.9, -1.1 + .5 * Math.sin(value3), 4.4 + Math.sin(value3) * 3.9);
    }), .85, 4, [0, 1, 0]);
    value2.dye("#d5dcea", 0, .2, 0);
    value2.g.disc(value.v(0, -1.5, 4.4), [0, 1, 0], 3.7 * cm, 3.7 * cm, length, [0, 0, 1]);
  },
  joystick: value => {
    value.steel();
    value.ring(0, -.9, .8, .95, .16);
    value.tube([value.v(0, -1.7, 2), value.v(0, -4.8, 2.3)], () => .48, 5);
    value.gloss(propInk, .9);
    value.lathe(0, -3.3, 2.2, [[0, 0], [0, 1.9], [.5, 2.1], [.8, 0]], 9);
    value.gloss("#ff3b30", 1);
    value.orb(0, -6.9, 2.5, 2.5);
    value.dot(-.9, -6, 4.72, .5, .34, "#ffffff", 5, normalizePoint([-.36, .36, .86]));
  },
  postbag: (first, second) => {
    const {
      t: first2,
      cm
    } = first;
    const value = first2.n(8, 8);
    const items = [0, 0, 1];
    for (const [item, item2, item3, item4, item5, item6] of [[1.1, -2.6, 1.2, -.13, "#ffb3cf", "#224a84"], [-.9, -3.1, 1.9, .1, propCream, "#f73c85"]]) {
      first2.dye(item5, 0, .3, .8);
      first.slab(item, item2, item3, chamferedRectangle(4.5, 3.6, .2), .12, first.face(9, 7.2, item5, drawing => {
        for (let index = 0; index < 16; index++) {
          drawing.fillStyle = index % 2 ? "#e6262f" : "#1b9fe4";
          for (const item7 of [0, 6.72]) {
            drawing.beginPath();
            drawing.moveTo(index * .6, item7);
            drawing.lineTo(index * .6 + .4, item7);
            drawing.lineTo(index * .6 + .6, item7 + .48);
            drawing.lineTo(index * .6 + .2, item7 + .48);
            drawing.fill();
          }
        }
        drawing.fillStyle = item6;
        drawing.fillRect(6.6, 4.2, 1.6, 2);
        drawing.fillStyle = propCream;
        drawing.beginPath();
        drawing.arc(7.4, 5.2, .5, 0, propFullTurn);
        drawing.fill();
        drawing.fillStyle = propInk;
        for (const item8 of [5.4, 4.6]) {
          drawing.fillRect(1, item8, 3.4, .22);
        }
      }), item4);
    }
    const apply = (value2, value3, value4, strokeStyle, value5) => first.face(value2, value3, value4, value6 => {
      value6.strokeStyle = strokeStyle;
      value6.lineWidth = .16;
      value6.setLineDash([.6, .35]);
      value6.strokeRect(.6, .6, value2 - 1.2, value3 + 2);
      value6.setLineDash([]);
      if (value5) {
        value6.fillStyle = "#ffd21f";
        paintPropCrest(value6, second, value2 / 2, value3 * .5, 1.5);
      }
    });
    first.cloth("#ffd21f", 1);
    first.lay(sweepProfile(first2.g, [first.v(0, -4.4, 1.9), first.v(0, -5.4, 1.9), first.v(0, -11.6, 2), first.v(0, -12.9, 1.8)], [items], value, (x, y, z) => {
      superellipseProfile((x > .9 ? 5.2 : 5.7) * cm, (x > .9 ? 1.3 : 1.8) * cm, 4)(y, z);
    }), apply(11.6, 9, "#ffd21f", "#a8780a", false), -5.8, -13.2);
    first.cloth("#224a84", 1);
    first.lay(sweepProfile(first2.g, [first.v(0, -4.7, .9), first.v(0, -4.5, 2.6), first.v(0, -6, 4), first.v(0, -9.4, 4.05)], [[0, .5, 1]], value, (x, y, z) => {
      superellipseProfile(5.95 * cm, .24 * cm, 5)(y, z);
    }), apply(12, 5.6, "#224a84", "#7fa8e0", true), -6, -9.8);
  },
  mallets: value => {
    const {
      t: value2
    } = value;
    for (const [item, item2, item3, item4, item5] of [[-.6, 2.6, 1.3, "#ffd21f", 24], [1, -2.9, 3, "#fff6e0", 22.5]]) {
      const apply = (first, second = 0) => value.v(mixBodyValue(item, item2, first), -.4 - (item5 - .4) * first, item3 - .6 + 2.2 * first + second);
      value2.dye(propGold, .2, .5, 1);
      value.tube([apply(0), apply(.5), apply(1)], value3 => mixBodyValue(.72, .6, value3));
      value2.dye("#224a84", .05, .4, 0, fabricIndex.rib);
      value.tube([apply(.02), apply(.27)], () => .8, 5, "end");
      value2.dye(item4, 0, .2, 1, fabricIndex.terry);
      value.orb(item2 * 1.05, -item5 - 1, item3 + 1.7, 3.1);
      value2.dye("#f73c85", .05, .4, 0, fabricIndex.rib);
      value.lathe(item2, 1.3 - item5, item3 + 1.6, [[0, .7], [.2, 1.4], [1, 1.75], [1.3, 1.5]], 6);
    }
  },
  tickets: value => {
    const {
      t: value2,
      cm
    } = value;
    const value3 = 4;
    const value4 = 4.6;
    const value5 = value3 * value4;
    const value6 = value2.n(9, 6);
    const rect = value.face(4.4, value5, "#ffbd33", drawing => {
      for (let index = 0; index < value3; index++) {
        const value7 = index * value4;
        const value8 = index % 2 ? "#d94f22" : "#63379a";
        drawing.fillStyle = index % 2 ? "#fff0cc" : "#ffbd33";
        drawing.fillRect(-1, value7, 7, value4);
        drawing.strokeStyle = value8;
        drawing.lineWidth = .2;
        drawing.strokeRect(.55, value7 + .6, 3.3, value4 - 1.2);
        paintPropNumber(drawing, "ADMIT", 2.2, value7 + 2.95, .72, 2.8, value8);
        paintPropNumber(drawing, "ONE", 2.2, value7 + 1.65, 1.2, 2.6, value8);
        drawing.fillStyle = propInk;
        for (const item of [0, 4.4]) {
          drawing.beginPath();
          drawing.arc(item, value7, .42, 0, propFullTurn);
          drawing.fill();
        }
        for (let index2 = .7; index2 < 3.9; index2 += .5) {
          drawing.fillRect(index2, value7 - .07, .24, .14);
        }
      }
    });
    value2.dye("#ffbd33", .05, .4, .9);
    sweepProfile(value2.g, Array.from({
      length: value6 + 1
    }, (first, second) => {
      const ratio = second / value6;
      return value.v(Math.sin(ratio * 2.6) * 1.1, .6 - value5 * .98 * ratio, .5 + 1.5 * Math.sin(ratio * 5.2) ** 2 + .6 * ratio);
    }), [[0, 0, 1]], value2.n(4, 5), (x, y, z) => {
      superellipseProfile(2.2 * cm, .09 * cm, 7)(y, z);
    }, {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = (2.2 + 2.15 * Math.cos(y * propFullTurn)) * cm;
          z[1] = value5 * cm * (1 - mixBodyValue(.004, .996, x));
        }
      }
    });
  },
  notebook: value => {
    const value2 = value.t.detail > 0 ? 5 : 3;
    value.t.dye("#fffaf0", 0, .3, .8);
    value.slab(.12, -6.6, 1, chamferedRectangle(3.7, 4.9, .5), .62, undefined, 0, .1);
    value.gloss("#f86c1c", 1);
    value.slab(0, -6.5, .25, chamferedRectangle(4, 5.2, .5), .2);
    value.slab(0, -6.5, 1.8, chamferedRectangle(4, 5.2, .5), .2, value.face(8, 10.4, "#f86c1c", drawing => {
      drawing.fillStyle = shadeColor("#f86c1c", .7);
      drawing.fillRect(-1, 9, 10, 2);
      drawing.fillStyle = "#f4fafc";
      drawing.fillRect(.9, 4.4, 5.2, 3.7);
      paintPropNumber(drawing, "MISSES", 3.5, 6.8, 1.05, 4.7, "#285084");
      drawing.fillStyle = "#285084";
      drawing.fillRect(1.5, 5.2, 2.2, .26);
      drawing.fillRect(6.5, -1, .75, 13);
    }));
    value.steel(.4);
    for (let index = 0; index < value2; index++) {
      value.ring(-2.8 + index * 5.6 / (value2 - 1), -1.3, 1, .95, .14, .9, Math.PI / 2);
    }
  },
  spoon: value => {
    const {
      t: value2,
      cm
    } = value;
    value2.dye("#e6262f", 0, .3, .7, fabricIndex.rib);
    value.ring(0, -.9, .8, 1, .24, 1.3);
    value2.dye(propGold, .12, .45);
    value.tube([value.v(0, -1.4, .8), value.v(.2, -8, .9), value.v(0, -15.4, 1)], value3 => mixBodyValue(.72, .62, value3));
    value2.g.tint(value.lathe(0, -14.8, 1.1, [[0, .62], [1.4, 1.5], [3.4, 2.75], [5.6, 3], [7.8, 2.4], [9, 1.2], [9.4, 0]], 9, .42), (first, second) => mixBodyValue(1, .62, smoothBodyStep(-21, -24, second / cm)));
    value.dot(0, -20, 2.42, 2.05, 2.9, shadeColor(propGold, .66), 9);
    value.dot(.3, -21.2, 2.47, 1.35, 1.5, "#d8322a", 8);
  },
  mug: value => {
    const {
      t: value2,
      cm
    } = value;
    const items = [-Math.cos(.5), 0, Math.sin(.5)];
    const up = [-items[2], 0, items[0]];
    const apply = (first, second) => addScaledPoint(value.v(0, second, 2.4), items, first * cm);
    const text = "#fbf6ea";
    const text2 = "#11a684";
    const items2 = [0, 3.2, 3.75, 3.85, 4.15, 3.6];
    const value3 = value2.n(11, 8);
    value.gloss(text, 1);
    const value4 = value2.g.sweep([-3.75, -3.7, -3.2, 3.4, 3.9, 3.95].map(item => apply(item, -7.1)), (first, second) => {
      const value5 = Math.max(1e-5, items2[second]) * cm;
      return [value5, value5];
    }, value3, {
      up: [0, 1, 0]
    });
    value2.g.map(value4, value.face(9, 9, text, drawing => {
      drawing.fillStyle = text2;
      drawing.fillRect(7.55, -1, 3, 11);
      drawing.save();
      drawing.translate(4, 4.9);
      drawing.rotate(.6);
      drawing.beginPath();
      drawing.moveTo(0, -2.1);
      drawing.bezierCurveTo(1.9, -.9, 1.5, 1.2, 0, 2.1);
      drawing.bezierCurveTo(-1.5, 1.2, -1.9, -.9, 0, -2.1);
      drawing.fill();
      drawing.strokeStyle = text;
      drawing.lineWidth = .22;
      drawing.beginPath();
      drawing.moveTo(0, -2.1);
      drawing.lineTo(0, 1.6);
      drawing.stroke();
      drawing.restore();
      drawing.fillStyle = propInk;
      for (const [item, item2, item3] of [[1.1, 1.9, .34], [6.6, 2.4, .28], [1.5, 7.1, .24]]) {
        drawing.beginPath();
        drawing.ellipse(item, item2, item3 * 1.5, item3, .5, 0, propFullTurn);
        drawing.fill();
      }
    }), (item, index, item2, item3, item4) => {
      item4[0] = index * items[0] + (item3 - 2.4 * cm) * items[2] + 4.2 * cm;
      item4[1] = item2 + 11.4 * cm;
    });
    value2.dye("#5e6580", 0, .3, 0);
    value2.g.disc(apply(3.86, -7.1), items, 3.55 * cm, 3.55 * cm, value3);
    value.gloss(text2, .9);
    value2.g.sweep(sampleCatmullRom([apply(-2.1, -3.5), apply(-2.2, -1.9), apply(-.6, -.9), apply(1.3, -1.6), apply(1.7, -3.4)], value2.n(8, 6)), () => [.55 * cm, .4 * cm], value2.n(4, 4), {
      up
    });
  },
  shears: (first, second) => {
    const {
      t: first2,
      cm
    } = first;
    for (const item of [1, -1]) {
      first2.dye("#ff3b30", .25, .7, 1, fabricIndex.rubber);
      first.tube(sampleCatmullRom([first.v(item * .3, -7.6, 1.4), first.v(item * 1.5, -5.4, 1.5), first.v(item * 2.2, -2.6, 1.5), first.v(item * 1.5, .3, 1.4)], first2.n(5, 4)), value => mixBodyValue(.6, .85, smoothBodyStep(0, .6, value)));
    }
    first.steel();
    first2.g.sweep([first.v(0, -7.4, .8), first.v(0, -7.4, 2.3)], () => [1.05 * cm, 1.05 * cm], first2.n(6, 6), {
      round: "end",
      up: [0, 1, 0]
    });
    first2.dye(leatherStrap, .2, .5, 1, fabricIndex.leather);
    first.lay(sweepProfile(first2.g, [first.v(0, -7.6, 1.5), first.v(0, -8.6, 1.5), first.v(0, -13.4, 1.4), first.v(0, -15.8, 1.2)], [[0, 0, 1]], first2.n(8, 8), (x, y, z) => {
      superellipseProfile(mixBodyValue(3.1, 1.7, smoothBodyStep(.1, 1, x)) * cm, mixBodyValue(1.6, .9, x) * cm, 3)(y, z);
    }), first.face(7, 9, leatherStrap, drawing => {
      drawing.fillStyle = shadeColor(leatherStrap, .7);
      drawing.fillRect(-1, 7.2, 9, 1);
      drawing.strokeStyle = "#ffe2b0";
      drawing.lineWidth = .18;
      drawing.setLineDash([.55, .35]);
      drawing.beginPath();
      drawing.moveTo(.9, 7);
      drawing.lineTo(2.1, .8);
      drawing.lineTo(4.9, .8);
      drawing.lineTo(6.1, 7);
      drawing.stroke();
      drawing.setLineDash([]);
      drawing.fillStyle = "#7df694";
      paintPropCrest(drawing, second, 3.5, 4.5, 1.4);
    }), -3.5, -16.2);
  },
  tag: value => {
    value.t.dye("#ffc320", .05, .4, .7, fabricIndex.nylon);
    value.ring(0, -1.2, .5, .9, .22, 1.5);
    value.t.dye("#fffaf0", .1, .5);
    value.slab(0, -8.2, .7, [[3.9, -6.1], [3.9, 4.6], [2.3, 6.1], [-2.3, 6.1], [-3.9, 4.6], [-3.9, -6.1]], .14, value.face(7.8, 12.2, "#fffaf0", drawing => {
      drawing.fillStyle = "#e6262f";
      drawing.fillRect(-1, 6.9, 10, 3);
      paintPropNumber(drawing, "STOP", 3.9, 8.4, 1.9, 6.2, "#fffaf0");
      paintPropNumber(drawing, "DO NOT", 3.9, 5.5, 1.35, 6.2, propInk);
      paintPropNumber(drawing, "MOVE", 3.9, 3.4, 1.9, 6.4, propInk);
      for (let index = -1; index < 7; index++) {
        drawing.fillStyle = index % 2 ? propInk : "#ffc320";
        drawing.beginPath();
        drawing.moveTo(index * 1.4, 0);
        drawing.lineTo(index * 1.4 + 1.4, 0);
        drawing.lineTo(index * 1.4 + 2.4, 1.5);
        drawing.lineTo(index * 1.4 + 1, 1.5);
        drawing.fill();
      }
      drawing.fillStyle = propInk;
      drawing.beginPath();
      drawing.arc(3.9, 11.1, .5, 0, propFullTurn);
      drawing.fill();
    }));
  },
  lamp: value => {
    const {
      t: value2,
      cm
    } = value;
    value.steel();
    value.ring(0, -.9, 1.4, .95, .16);
    value2.dye("#ffc94a", .92, .88, .9, fabricIndex.metal);
    value.lathe(0, -1.7, 2.6, [[0, 0], [0, .9], [.4, 1.5], [.8, 1.3], [1.2, 1.55], [1.6, 1.35], [2, 1.6], [2.6, 1.7]], 7);
    value.gloss("#ff3a28", 1);
    value2.g.tint(value.lathe(0, -4.2, 2.6, [[0, 1.6], [1, 2.1], [2.4, 2.85], [3.9, 2.95], [5.2, 2.3], [6, 1.2], [6.3, 0]], 9), (x, y, z) => {
      const value3 = smoothBodyStep(3.2, .4, Math.hypot(x, y + 7.4 * cm) / cm) * smoothBodyStep(2.6, 4.4, z / cm);
      return [mixBodyValue(.92, 1.05, value3), mixBodyValue(.7, 3.4, value3), mixBodyValue(.7, 2.2, value3)];
    });
  }
};
// Handle kitetail and chain separately, reserve Ladeira's postbag for the 2.35 scale chest attachment instead of the 1.2 scale hem mount, and apply leg labels after pins and signature items.
function* buildAthleteProps(outfit, coverage, athlete) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const {
    carry,
    pinned
  } = athlete.look;
  const prop = new AccessoryPropBuilder(outfit);
  const {
    cm
  } = prop;
  if (carry === "kitetail") {
    buildKiteTail(outfit, coverage, cm);
    yield;
  } else if (carry === "chain") {
    buildWaistChain(outfit, coverage, cm);
    yield;
  } else if (carry && carry !== "label" && athlete.id !== "ladeira") {
    const accessoryPropBuilder = new AccessoryPropBuilder(outfit, 1.2);
    mountCarryProp(outfit, coverage, carryMountsByType[carry], accessoryPropBuilder.cm, () => carryRecipesByType[carry](accessoryPropBuilder, athlete.crew));
    yield;
  }
  if (pinned) {
    buildPinnedProp(prop, coverage, pinned);
    yield;
  }
  const buildSignature = signaturePropsByAthlete[athlete.id];
  if (buildSignature) {
    buildSignature(prop, coverage);
    yield;
  }
  if (carry !== "label" || !outfit.legs) {
    return;
  }
  const labelStart = body.d.thigh * .72;
  const legWeights = new SurfaceWeightSampler(mesh, body.y(.33), body.y(.5));
  outfit.dye("#fffaf0", .1, .5, .7);
  outfit.patch(outfit.legs.at, [labelStart, labelStart - 9.5 * cm], [-.42, .58], {
    lift: .0022 * height,
    rows: 3,
    cols: 4,
    weigh: value => legWeights.lay(value, .02),
    size: [10.5 * cm, 9.5 * cm],
    dens: 900,
    paint: prop.drawn(10.5, 9.5, "#fffaf0", drawing => {
      drawing.fillStyle = "#f86c1c";
      drawing.fillRect(-1, 7.2, 13, 3);
      paintPropNumber(drawing, "EMPTY", 5.25, 8.4, 1.5, 8, "#fffaf0");
      drawing.fillStyle = propInk;
      for (let index = 0, index2 = .7; index2 < 6; index++) {
        const value = [.2, .4, .14, .32, .2][index % 5];
        drawing.fillRect(index2, 1, value, 3.2);
        index2 += value + .22;
      }
      for (const item of [5.9, 5]) {
        drawing.fillRect(.7, item, 5.2, .4);
      }
      for (const item2 of [7.3, 9]) {
        drawing.beginPath();
        drawing.moveTo(item2, 5.8);
        drawing.lineTo(item2 + .75, 4.2);
        drawing.lineTo(item2 + .25, 4.2);
        drawing.lineTo(item2 + .25, 1.4);
        drawing.lineTo(item2 - .25, 1.4);
        drawing.lineTo(item2 - .25, 4.2);
        drawing.lineTo(item2 - .75, 4.2);
        drawing.fill();
      }
      drawing.fillRect(6.4, .7, 3.5, .35);
    })
  });
}
const signaturePropsByAthlete = {
  lanes: (first, second) => {
    const {
      t: first2,
      cm
    } = first;
    const {
      g: first22,
      b: first23
    } = first2;
    const strapPoint = makeStrapPoint(first2, second);
    const value = 15;
    const value2 = 21.5;
    const value3 = first2.n(11, 8);
    const text = "#ee3e2c";
    const text2 = "#176694";
    const items = [-1, 0, 0];
    const items2 = [.655, .7, .745, .79].flatMap(value9 => [-.4, 0, .4].map(item2 => strapPoint(value9, Math.PI + item2, .4)));
    const value4 = normalizePoint([0, .05, -1]);
    const value5 = crossPoints(value4, items);
    const maxValue = Math.max(...items2.map(item2 => item2[1] * value4[1] + item2[2] * value4[2]));
    const items3 = [0, first23.y(.722), 0];
    const value6 = addScaledPoint(items3, value4, maxValue + 1.7 * cm - items3[1] * value4[1]);
    const value7 = value + .4;
    const apply = (value9, value10, value11, value12, value13) => arcOutline(value9, value10, value11, value12, value13, first2.n(4, 3));
    const value8 = first22.begin();
    first2.dye("#ffcf33", .05, .4, 1, fabricIndex.rubber);
    first.slab(0, 0, 0, [[1.6 - value, -value2], [value - 1.6, -value2], [value, 1.6 - value2], [value, -6.4], ...apply(value7, -3.6, 2.8, -1.7, -3.9), ...apply(value7, .8, 3.9, -2.6, -4), ...apply(value7, 5.6, 3.2, -2.5, -4.1), ...arcOutline(0, value2 - value, value, .2, Math.PI, value3), [-value, 1.6 - value2]], 1.5, first.face(30, 43, "#ffcf33", drawing => {
      drawing.fillStyle = text;
      for (const item2 of [0, 26]) {
        drawing.fillRect(item2, -1, 4, 46);
      }
      drawing.fillStyle = "#fffaf0";
      for (const item3 of [4, 25.1]) {
        drawing.fillRect(item3, -1, .9, 46);
      }
      for (let index = 0; index < 8; index++) {
        drawing.fillStyle = index % 2 ? "#fffaf0" : text;
        drawing.fillRect(index * 3.9 - .6, 3.6, 3.9, 3.4);
      }
      drawing.fillStyle = text2;
      drawing.fillRect(-1, 2.8, 34, .8);
      drawing.fillRect(-1, 7, 34, .8);
      paintPropNumber(drawing, "LANE", 14.4, 34, 4.6, 17, text2);
      paintPropNumber(drawing, "4", 14.4, 20, 19.5, 18, text2);
    }), 0, .5);
    first22.move(first22.end(value8), new Matrix4().set(items[0], value5[0], value4[0], value6[0], items[1], value5[1], value4[1], value6[1], items[2], value5[2], value4[2], value6[2], 0, 0, 0, 1));
    first22.weigh(value8, singleBoneSampler(athleteBoneIndex.chest));
    for (const item of [1, -1]) {
      buildShoulderStrap(first, [[.784, 2.86], [shoulderStrapAnchor, 2.3], [shoulderStrapAnchor, 1.62], [.784, .98], [.74, .76], [.69, .86], [.664, 1.3], [.655, 1.9], [.652, 2.7]].map(([item2, item3]) => strapPoint(item2, item3 * item, .45)), 1.35, text, "#fffaf0");
    }
  },
  ladeira: (first, second) => {
    const {
      t: first2
    } = first;
    const {
      g: first22,
      b: first23
    } = first2;
    const strapPoint = makeStrapPoint(first2, second);
    const accessoryPropBuilder = new AccessoryPropBuilder(first2, 2.35);
    const value = .2;
    const wall = normalizePoint([0, .12, -1]);
    const value2 = crossPoints(wall, [-1, 0, 0]);
    const items = [.63, .67, .71, .75].flatMap(value8 => [-.5, 0, .5].map(item => strapPoint(value8, Math.PI + item, .4)));
    const maxValue = Math.max(...items.map(item => item[1] * wall[1] + item[2] * wall[2]));
    const value3 = addScaledPoint(addScaledPoint([0, 0, 0], [-1, 0, 0], Math.cos(value)), value2, Math.sin(value));
    const value4 = crossPoints(wall, value3);
    const items2 = [0, first23.y(.775), 0];
    const value5 = addScaledPoint(items2, wall, maxValue - .4 * accessoryPropBuilder.cm - items2[1] * wall[1]);
    const value6 = first22.begin();
    carryRecipesByType.postbag(accessoryPropBuilder, "kite-club");
    first22.move(first22.end(value6), new Matrix4().set(value3[0], value4[0], wall[0], value5[0], value3[1], value4[1], wall[1], value5[1], value3[2], value4[2], wall[2], value5[2], 0, 0, 0, 1));
    const value7 = first2.skel.add("satchel", athleteBoneIndex.chest, value5);
    first2.springs.add([value7], addScaledPoint(value5, value4, -13 * accessoryPropBuilder.cm), {
      stiff: 170,
      drag: 8,
      air: .1,
      limit: .4,
      firm: 20,
      free: true,
      wall
    });
    first22.weigh(value6, singleBoneSampler(value7));
    buildShoulderStrap(first, [[.7, -2.95], [.755, -2.75], [shoulderStrapAnchor, -2.3], [shoulderStrapAnchor, -1.62], [.784, -.72], [.75, -.2], [.71, .32], [.675, .8], [.65, 1.35], [.645, 1.95], [.66, 2.7]].map(([item, item2]) => strapPoint(item, item2, .45)), 1.9, "#224a84", "#ffd21f");
  }
};
const shoulderStrapAnchor = -1;
function makeStrapPoint(outfit, coverage) {
  const {
    trunk: torso,
    b: body
  } = outfit;
  const scratch = new Float64Array(6);
  const cm = .01 * (body.h / 1.93);
  return (x, y, z) => {
    const value = x === shoulderStrapAnchor ? .878 : torsoLevel(x);
    torso.ray(value, y, scratch);
    const value2 = Math.max(torso.r(value, y), coverage.over(value, y)) + z * cm;
    return [scratch[0] + scratch[3] * value2, scratch[1] + scratch[4] * value2, scratch[2] + scratch[5] * value2];
  };
}
function buildShoulderStrap(prop, points, at, base, trim) {
  const {
    t: outfit,
    cm
  } = prop;
  const {
    g: mesh,
    b: body
  } = outfit;
  const items = resamplePath(sampleCatmullRom(points, 48), outfit.n(20, 14));
  const value = 60;
  const rect = prop.face(3, value, base, drawing => {
    drawing.fillStyle = trim;
    for (const item of [.25, 2.45]) {
      drawing.fillRect(item, -1, .3, value + 2);
    }
  });
  outfit.dye(base, .05, .35, .9, fabricIndex.nylon);
  mesh.weigh(sweepProfile(mesh, items, items.map(item => fieldNormal(body.drape, item)), outfit.n(4, 5), (x, y, z) => {
    superellipseProfile(at * cm, .24 * cm, 5)(y, z);
  }, {
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = (1.5 + 1.45 * Math.cos(y * propFullTurn)) * cm;
        z[1] = value * cm * (.01 + .98 * x);
      }
    }
  }), outfit.w.torso(1));
}
function buildPinnedProp(prop, coverage, type) {
  const {
    t: outfit,
    cm
  } = prop;
  const {
    g: outfit2,
    b: outfit3,
    trunk
  } = outfit;
  const float64Array = new Float64Array(6);
  const surfaceWeightSampler = new SurfaceWeightSampler(outfit2, outfit3.y(.6), outfit3.y(.84));
  const apply = (x, y, z) => {
    const apply4 = (first, second) => {
      trunk.ray(first, second, float64Array);
      const maxValue = Math.max(trunk.r(first, second), coverage.over(first, second));
      return [float64Array[0] + float64Array[3] * maxValue, float64Array[1] + float64Array[4] * maxValue, float64Array[2] + float64Array[5] * maxValue];
    };
    const value5 = normalizePoint(addScaledPoint(apply4(x, y + .06), apply4(x, y - .06), -1));
    const value6 = normalizePoint(crossPoints(value5, addScaledPoint(apply4(x + .03, y), apply4(x - .03, y), -1)));
    return {
      P: addScaledPoint(apply4(x, y), value6, z * cm),
      X: value5,
      Y: crossPoints(value6, value5),
      N: value6
    };
  };
  const apply2 = (value5, value6, value7, value8, callback) => {
    const {
      P: value9,
      X: value10,
      Y: value11,
      N: value12
    } = apply(value5, value6, value7);
    const cosine = Math.cos(value8);
    const sine = Math.sin(value8);
    const value13 = outfit2.begin();
    const items = [value10[0] * cosine + value11[0] * sine, value10[1] * cosine + value11[1] * sine, value10[2] * cosine + value11[2] * sine];
    const value14 = crossPoints(value12, items);
    callback();
    outfit2.move(outfit2.end(value13), new Matrix4().set(items[0], value14[0], value12[0], value9[0], items[1], value14[1], value12[1], value9[1], items[2], value14[2], value12[2], value9[2], 0, 0, 0, 1));
    surfaceWeightSampler.lay(value13, .03);
    return value13;
  };
  if (type === "pass") {
    const {
      P: value,
      N: wall
    } = apply(torsoLevel(.732), -.8, 2.6);
    const value2 = apply2(torsoLevel(.732), -.8, 2.6, -.04, () => {
      prop.steel();
      prop.slab(0, .2, 0, chamferedRectangle(.9, 1.1, .25), .34, undefined, 0, .14);
      outfit.dye("#fffaf0", .3, .8);
      prop.slab(0, -5.6, 0, chamferedRectangle(3.6, 4.9, .6), .16, prop.face(7.2, 9.8, "#fffaf0", drawing => {
        drawing.fillStyle = "#ff6426";
        drawing.fillRect(-1, 7.3, 10, 3);
        paintPropNumber(drawing, "NIGHTS", 3.6, 8.35, 1.15, 5.6, "#fffaf0");
        drawing.fillStyle = "#9fd6e8";
        drawing.fillRect(.8, 2.5, 3.3, 4.2);
        drawing.fillStyle = "#2b201c";
        drawing.beginPath();
        drawing.ellipse(2.45, 5, 1.15, 1.35, 0, 0, propFullTurn);
        drawing.fill();
        drawing.fillRect(1.3, 3, 2.3, 2);
        drawing.fillStyle = "#6a4630";
        drawing.beginPath();
        drawing.ellipse(2.45, 4.8, .72, .95, 0, 0, propFullTurn);
        drawing.fill();
        drawing.fillStyle = "#3d4887";
        drawing.fillRect(1, 2.5, 2.9, .9);
        drawing.fillStyle = propInk;
        for (const item of [6, 5.1, 4.2]) {
          drawing.fillRect(4.7, item, 1.8, .4);
        }
        for (let index = 0, index2 = .8; index2 < 6.3; index++) {
          const value5 = [.18, .36, .12, .28][index % 4];
          drawing.fillRect(index2, .7, value5, 1.3);
          index2 += value5 + .2;
        }
      }));
    });
    const value3 = outfit.skel.add("card", athleteBoneIndex.chest, value);
    outfit.springs.add([value3], addScaledPoint(value, [0, -9 * cm, 0]), {
      stiff: 90,
      drag: 3.2,
      air: .5,
      limit: .9,
      firm: 5,
      free: true,
      wall
    });
    outfit2.weigh(value2, singleBoneSampler(value3));
  } else if (type === "pins") {
    const apply3 = (value5, value6, value7, value8, value9, callback) => apply2(value5, value6, .9, value8, () => {
      prop.gloss(value9, .9);
      prop.slab(0, 0, 0, arcOutline(0, 0, value7, 0, propFullTurn * .94, outfit.n(10, 8)), .42, prop.face(value7 * 2, value7 * 2, value9, value10 => {
        value10.translate(value7, value7);
        callback(value10);
      }), 0, .3);
    });
    apply3(torsoLevel(.748), .66, 2.7, .06, "#d94f22", drawing => {
      drawing.fillStyle = "#ffbd33";
      drawing.beginPath();
      drawing.arc(0, .2, 1.15, 0, propFullTurn);
      drawing.fill();
      drawing.fillStyle = "#4a2a20";
      drawing.fillRect(-3, -3, 6, 2.6);
      drawing.fillStyle = "#fbe9cc";
      drawing.beginPath();
      drawing.moveTo(-.7, -3);
      drawing.lineTo(.7, -3);
      drawing.lineTo(.14, -.4);
      drawing.lineTo(-.14, -.4);
      drawing.fill();
    });
    apply3(torsoLevel(.757), 1.03, 2.4, -.12, "#fbe9cc", drawing => {
      paintPropNumber(drawing, "2M", 0, .25, 1.7, 3.2, "#a03418");
      drawing.fillStyle = "#a03418";
      drawing.fillRect(-1.3, -1.15, 2.6, .3);
    });
    apply3(torsoLevel(.781), .74, 2.2, .2, "#1fbdb4", drawing => {
      drawing.fillStyle = "#fffaf0";
      drawing.beginPath();
      for (let index = 0; index < 10; index++) {
        const value5 = index / 10 * propFullTurn + Math.PI / 2;
        const value6 = index % 2 ? .55 : 1.35;
        drawing.lineTo(Math.cos(value5) * value6, Math.sin(value5) * value6);
      }
      drawing.fill();
    });
    apply2(torsoLevel(.735), -.79, 1.2, -.09, () => {
      const text3 = "#3a3346";
      prop.gloss(text3, 1);
      prop.slab(0, 1.6, 0, chamferedRectangle(3.3, 5.2, .4), .6, prop.face(6.6, 10.4, text3, drawing => {
        drawing.fillStyle = "#fbe9cc";
        drawing.fillRect(.7, 1, 4.2, 8.4);
        for (const [item, item2] of ["#d94f22", "#ffbd33", "#1fbdb4"].entries()) {
          drawing.fillStyle = item2;
          drawing.fillRect(3.5 + item * .5, 1, .5, 8.4);
        }
        drawing.fillStyle = text3;
        drawing.fillRect(1.5, 2.7, 1.7, 5);
        for (const item3 of [3.5, 6.9]) {
          for (const [item4, item5] of [[.7, "#fbe9cc"], [.32, text3]]) {
            drawing.fillStyle = item5;
            drawing.beginPath();
            drawing.arc(2.35, item3, item4, 0, propFullTurn);
            drawing.fill();
          }
        }
      }), 0, .2);
    });
  } else if (type === "yarn") {
    const text = "#a9e5f3";
    apply2(torsoLevel(.702), .3, .6, 0, () => {
      for (const [item, item2, item3, item4] of [[-3, 4.4, 14, 1.6], [3, -4, 13, 2.6]]) {
        outfit.dye("#fff0cc", .2, .6, .9);
        prop.tube([prop.v(item, -1, item4), prop.v(item2, item3, item4)], () => .5, 4);
        prop.gloss("#f86c1c", 1);
        prop.orb(item2, item3 + .5, item4, 1.2);
      }
      outfit.dye(text, 0, .2, 1, fabricIndex.knit);
      prop.lay(prop.orb(0, 2.6, 2, 4.7), prop.face(10, 10, text, drawing => {
        for (const [item5, item6, item7] of [[.4, 5, 5], [-.75, 7, 6.6], [1.7, 3.2, 3.4]]) {
          drawing.save();
          drawing.translate(item6, item7);
          drawing.rotate(item5);
          drawing.fillStyle = text;
          drawing.beginPath();
          drawing.ellipse(0, 0, 2.6, 4.4, 0, 0, propFullTurn);
          drawing.fill();
          drawing.strokeStyle = shadeColor(text, .5);
          drawing.lineWidth = .26;
          for (let index = -2; index < 3; index++) {
            drawing.beginPath();
            drawing.ellipse(index * 1.05, 0, .6, 4.4, 0, -1.35, 1.35);
            drawing.stroke();
          }
          drawing.restore();
        }
      }), -5, -2.4);
    });
  } else {
    const value4 = outfit.detail > 0 ? 16 : 11;
    const text2 = "#ffcf33";
    apply2(torsoLevel(.758), .66, 1.1, .05, () => {
      for (const [item, item2] of [[1, "#176694"], [-1, "#14b4c2"]]) {
        outfit.dye(item2, .35, .6, 1, fabricIndex.satin);
        prop.slab(item * 1.5, -5.8, -.3, [[1.2, -4.4], [1.2, 4], [-1.2, 4], [-1.2, -4.4], [0, -3.3]], .12, undefined, item * .2);
      }
      outfit.dye(text2, .35, .6, 1, fabricIndex.satin);
      prop.slab(0, 0, .1, Array.from({
        length: value4 * 2
      }, (first, second) => {
        const value5 = second / (value4 * 2) * propFullTurn;
        const value6 = second % 2 ? 3.6 : 4.4;
        return [Math.cos(value5) * value6, Math.sin(value5) * value6];
      }), .3, prop.face(9, 9, text2, drawing => {
        drawing.strokeStyle = shadeColor(text2, .62);
        drawing.lineWidth = .22;
        for (let index = 0; index < value4; index++) {
          const value5 = (index + .5) / value4 * propFullTurn;
          drawing.beginPath();
          drawing.moveTo(4.5 + Math.cos(value5) * 2, 4.5 + Math.sin(value5) * 2);
          drawing.lineTo(4.5 + Math.cos(value5) * 3.7, 4.5 + Math.sin(value5) * 3.7);
          drawing.stroke();
        }
      }));
      prop.gloss("#fdf8f2", .7);
      prop.slab(0, 0, .5, arcOutline(0, 0, 2.4, 0, propFullTurn * .93, outfit.n(9, 8)), .3, prop.face(4.8, 4.8, "#fdf8f2", value5 => paintPropNumber(value5, "1", 2.4, 2.4, 2.9, 3, "#176694")));
    });
  }
}
function torsoMountSurface(outfit, coverage) {
  const {
    b: body,
    trunk
  } = outfit;
  const callback = outfit.outline();
  const out = (first, second) => Math.max(trunk.r(torsoLevel(first), second) + .0125 * body.h, callback(torsoLevel(first), second));
  return {
    out,
    at: (x, y, z) => {
      const value = out(x, y) + z;
      return [Math.sin(y) * value, body.y(x), Math.cos(y) * value];
    },
    hem: value => {
      let result = .6;
      for (; result > .37 && coverage.over(torsoLevel(result), value) > 0;) {
        result -= .004;
      }
      return Math.min(result + .004, .545);
    }
  };
}
// Sample five clearances below the hem to tilt the prop outward, then weight the strap to the hip chain root and the item to its segments.
function mountCarryProp(outfit, coverage, mount, cm, buildItem) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const {
    out: outerRadius,
    at: pointAt,
    hem: hemAt
  } = torsoMountSurface(outfit, coverage);
  const hemHeight = hemAt(mount.an);
  const height = body.h;
  const length = mount.len * cm;
  const cosAngle = Math.cos(mount.an);
  const sinAngle = Math.sin(mount.an);
  const strapHeight = .558;
  const radiusAt = value2 => outerRadius(value2, mount.an) * (mount.near ?? 1) + .003 * height;
  const hemRadius = radiusAt(hemHeight);
  let slope = 0;
  for (let index = 1; index <= 5; index++) {
    const value = index / 5 * length;
    slope = Math.max(slope, (radiusAt(hemHeight - value / height) - hemRadius) / value);
  }
  const pivot = [sinAngle * hemRadius, body.y(hemHeight), cosAngle * hemRadius];
  const strapAnchor = pointAt(strapHeight, mount.an, .002 * height);
  const start = mesh.begin();
  const cosTilt = 1 / Math.hypot(1, slope);
  const sinTilt = slope * cosTilt;
  buildItem();
  const item = mesh.end(start);
  mesh.move(item, new Matrix4().set(cosAngle, -sinAngle * sinTilt, sinAngle * cosTilt, pivot[0], 0, cosTilt, sinTilt, pivot[1], -sinAngle, -cosAngle * sinTilt, cosAngle * cosTilt, pivot[2], 0, 0, 0, 1));
  outfit.dye(mount.strap ?? propInk, .05, .35, .6, fabricIndex.nylon);
  const strap = mesh.sweep([...[[1, 0], [.45, 0], [.09, 1]].map(([item2, item3]) => {
    const value2 = mixBodyValue(hemHeight, strapHeight, item2);
    const value3 = outfit.trunk.r(torsoLevel(value2), mount.an) + .003 * height;
    const value4 = mixBodyValue(value3, Math.min(outerRadius(value2, mount.an) + .003 * height, Math.max((coverage.over(torsoLevel(value2), mount.an) || 9) - .009 * height, value3)), coverage.over(torsoLevel(value2), mount.an) ? item3 : 1);
    return [sinAngle * value4, body.y(value2), cosAngle * value4];
  }), addScaledPoint(pivot, [sinAngle * .4 * cm, -.5 * cm, cosAngle * .4 * cm])], () => [.75 * cm, .16 * cm], 4, {
    up: [sinAngle, 0, cosAngle]
  });
  const segments = mount.parts ?? 1;
  const joints = Array.from({
    length: segments + 1
  }, (first, second) => addScaledPoint(pivot, [sinAngle * sinTilt, -cosTilt, cosAngle * sinTilt], length * second / segments));
  const bones = [outfit.skel.add("story", athleteBoneIndex.hips, strapAnchor)];
  for (let index2 = 0; index2 < segments; index2++) {
    bones.push(outfit.skel.add("story", bones[index2], joints[index2]));
  }
  outfit.springs.add(bones, joints[segments], {
    stiff: mount.stiff ?? 55,
    root: 4,
    drag: 3.6,
    air: .2,
    limit: 1.15,
    firm: 7,
    free: true,
    radius: .002,
    wall: [sinAngle, 0, cosAngle],
    slack: mount.slack,
    over: Math.abs(mount.an) < 1.4 || !!mount.slack
  });
  mesh.weigh(strap, singleBoneSampler(bones[0]));
  mesh.weigh(item, segments > 1 ? chainWeightSampler(bones.slice(1), joints) : singleBoneSampler(bones[1]));
}
const chainWeightSampler = (bones, joints) => (x, y, z, w) => {
  let result = 0;
  for (; result < bones.length - 1 && y < joints[result + 1][1];) {
    result++;
  }
  const value = result ? smoothBodyStep(joints[result][1] - .02, joints[result][1], y) / 2 : 0;
  const value2 = result < bones.length - 1 ? smoothBodyStep(joints[result + 1][1] + .02, joints[result + 1][1], y) / 2 : 0;
  const maxValue = Math.max(value, value2);
  w.fill(0);
  w[0] = bones[result];
  w[1] = 1 - maxValue;
  w[2] = bones[value > value2 ? result - 1 : Math.min(bones.length - 1, result + 1)];
  w[3] = maxValue;
};
function buildKiteTail(outfit, coverage, cm) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const {
    at
  } = torsoMountSurface(outfit, coverage);
  const value = -2.05;
  const items = [.574, .526, .478, .43, .382, .335].map(item6 => at(item6, value, .006 * height));
  const items2 = [];
  const items3 = [Math.sin(value), 0, Math.cos(value)];
  const items4 = [items3[2], 0, -items3[0]];
  for (let index = 0; index < 5; index++) {
    items2.push(outfit.skel.add("tail", index ? items2[index - 1] : athleteBoneIndex.hips, items[index]));
  }
  outfit.springs.add(items2, items[5], {
    stiff: 24,
    drag: 1.8,
    air: 1.6,
    limit: 1.4,
    firm: 2,
    free: true,
    radius: .004 * height,
    wall: items3,
    slack: .5,
    over: true,
    wave: items3
  });
  outfit.dye("#fff9ea", 0, .3, .8, fabricIndex.rib);
  mesh.weigh(mesh.sweep(sampleCatmullRom(items, outfit.n(11, 6)), () => [.3 * cm, .3 * cm], 4, {
    up: items3
  }), chainWeightSampler(items2, items));
  for (const [item, item2, item3, item4] of [[1, .19, "#f73c85", 1], [2, .38, "#224a84", 1.12], [3, .46, "#ffd21f", 1.05], [4, .86, "#f73c85", 1.2]]) {
    const value2 = addScaledPoint(addScaledPoint(items[item], addScaledPoint(items[item + 1], items[item], -1), item2), items3, .3 * cm);
    const value3 = mesh.begin();
    const value4 = cm * item4;
    outfit.dye(item3, .1, .4, 1, fabricIndex.nylon);
    for (const item5 of [1, -1]) {
      extrudeOutline(mesh, value2, [items4[0] * item5, 0, items4[2] * item5], [0, 1, 0], [[.3, .5], [3.9, 2.1], [3.5, .1], [3.9, -2.1], [.3, -.5]].map(([item6, item7]) => [item6 * value4, item7 * value4]), .16 * value4, .1 * value4);
    }
    outfit.dye(shadeColor(item3, .7), .1, .4, .4, fabricIndex.nylon);
    mesh.sweep([addScaledPoint(value2, items4, -.45 * value4), addScaledPoint(value2, items4, .45 * value4)], () => [.75 * value4, .55 * value4], outfit.n(4, 4), {
      up: items3,
      round: true
    });
    mesh.weigh(mesh.end(value3), singleBoneSampler(items2[item]));
  }
}
function buildWaistChain(outfit, coverage, cm) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const {
    out,
    hem
  } = torsoMountSurface(outfit, coverage);
  const value = -.42;
  const value2 = -2.3;
  const value3 = Math.min(hem(value), hem(-1.3)) - .049;
  const value4 = outfit.n(17, 12);
  const value5 = Array.from({
    length: 25
  }, (first, second) => {
    const ratio = second / 24;
    const value16 = mixBodyValue(value, value2, ratio);
    const value17 = mixBodyValue(.545, value3, Math.sin(Math.PI * ratio) ** .62);
    const value18 = coverage.over(torsoLevel(value17), value16);
    const minValue = Math.min(Math.max(out(value17, value16), out(mixBodyValue(value17, value3, .5), value16)) + .005 * height, value18 ? value18 - .008 * height : 9);
    return [Math.sin(value16) * minValue, body.y(value17), Math.cos(value16) * minValue];
  });
  const value6 = value5[12];
  const value7 = normalizePoint([value6[0], 0, value6[2]]);
  const items = [value6[0], body.y(.55), value6[2]];
  const value8 = outfit.skel.add("story", athleteBoneIndex.hips, items);
  const value9 = mesh.begin();
  outfit.dye("#dfe6ee", .95, .9, .7, fabricIndex.metal);
  if (outfit.detail > 1) {
    const values = sampleCatmullRom(value5, value4 * 2);
    const rounded = Math.round(value4 * 1.9);
    for (let index = 0; index < rounded; index++) {
      const value10 = (index + .5) / rounded * (values.length - 1);
      const rounded2 = Math.floor(value10);
      const value11 = addScaledPoint(values[rounded2 + 1], values[rounded2], -1);
      const value12 = addScaledPoint(values[rounded2], value11, value10 - rounded2);
      const value13 = normalizePoint(value11);
      const value14 = normalizePoint([value12[0], 0, value12[2]]);
      const value15 = normalizePoint(crossPoints(value13, value14));
      buildOvalRing(mesh, value12, value13, index % 2 ? value15 : normalizePoint(addScaledPoint(value15, value14, 1.6)), 1.5 * cm, .8 * cm, .24 * cm, 1, outfit.n(3, 6), 4);
    }
  } else {
    mesh.sweep(sampleCatmullRom(value5, value4), (first, second) => second % 2 ? [.62 * cm, .26 * cm] : [.26 * cm, .62 * cm], 4, {
      up: value7
    });
  }
  mesh.weigh(mesh.end(value9), singleBoneSampler(athleteBoneIndex.hips));
  outfit.springs.add([value8], value6, {
    stiff: 150,
    drag: 6,
    air: .1,
    limit: .7,
    firm: 30,
    free: true,
    radius: .003,
    wall: value7
  });
  outfit.share(mesh, value9, value8, value16 => smoothBodyStep(items[1], items[1] - .05 * height, mesh.pos[value16 * 3 + 1]));
}

export { buildAthleteProps, keyOutline }
