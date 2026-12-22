// venue or props. See issues 048.

import { scaleColor } from '../../presentation/focus.js'
import { varyColor } from '../../render/geometry.js'
import { placeProp } from './props.js'
import { smoothPath } from '../shared/primitives.js'

const leafTurn = Math.PI * 2;
const normalizeLeafVector = vector => {
  const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
  return [vector[0] / length, vector[1] / length, vector[2] / length];
};
const crossLeafVectors = (left, right) => [left[1] * right[2] - left[2] * right[1], left[2] * right[0] - left[0] * right[2], left[0] * right[1] - left[1] * right[0]];
function drawLeaf(layer, at, along, up, length, width, normal, sway, curl = .15) {
  const side = normalizeLeafVector(crossLeafVectors(along, up));
  const shoulder = .42;
  const point = (x, y, z) => [at[0] + along[0] * x + side[0] * y + up[0] * z, at[1] + along[1] * x + side[1] * y + up[1] * z, at[2] + along[2] * x + side[2] * y + up[2] * z];
  const value = point(0, 0, 0);
  const value2 = point(length * shoulder, width / 2, width * .16);
  const value3 = point(length, 0, -length * curl);
  const value4 = point(length * shoulder, -width / 2, width * .16);
  const value5 = layer.v(value[0], value[1], value[2], normal[0], normal[1], normal[2], 0, 0, sway * .72);
  layer.v(value2[0], value2[1], value2[2], normal[0] + side[0] * .35, normal[1] + side[1] * .35, normal[2] + side[2] * .35, 0, 0, sway);
  layer.v(value3[0], value3[1], value3[2], normal[0], normal[1], normal[2], 0, 0, sway * 1.12);
  layer.v(value4[0], value4[1], value4[2], normal[0] - side[0] * .35, normal[1] - side[1] * .35, normal[2] - side[2] * .35, 0, 0, sway * .92);
  layer.quad(value5, value5 + 1, value5 + 2, value5 + 3);
}
function drawCanopy(layer, options, sway, seed) {
  layer.begin({
    at: options.at,
    color: scaleColor(options.colors[0], .55),
    sway
  });
  const vertexCount = layer.vertexCount;
  for (let index = 0; index <= 7; index++) {
    for (let index2 = 0; index2 <= 12; index2++) {
      const value = -Math.PI / 2 + index / 7 * Math.PI;
      const value2 = index2 % 12 / 12 * leafTurn;
      const value3 = Math.sin(value2) * Math.cos(value);
      const sine = Math.sin(value);
      const value4 = Math.cos(value2) * Math.cos(value);
      const value5 = Math.sin(value3 * 5 + seed) * Math.sin(sine * 4.3 + seed * 2) * Math.sin(value4 * 5.2 + seed * 3);
      const value6 = .84 + value5 * .13;
      layer.v(value3 * options.r[0] * value6, sine * options.r[1] * value6, value4 * options.r[2] * value6, value3 / options.r[0], sine / options.r[1] + .2, value4 / options.r[2], 0, 0, (.6 + .4 * (sine * .5 + .5)) * (1 + value5 * .6));
    }
  }
  for (let index3 = 0; index3 < 7; index3++) {
    for (let index4 = 0; index4 < 12; index4++) {
      const value7 = vertexCount + index4 + index3 * 13;
      if (index3 < 6) {
        layer.tri(value7, value7 + 12 + 2, value7 + 12 + 1);
      }
      if (index3 > 0) {
        layer.tri(value7, value7 + 1, value7 + 12 + 2);
      }
    }
  }
  layer.end();
}
// Scatter swaying leaves and optional blossoms over a shaded ellipsoid, multiplying even an explicit leaf count by (1 + density) / 2.
function addFoliage(court, options) {
  const leaves = court.std("leaf");
  const random = court.rng;
  const [radiusX, radiusY, radiusZ] = options.r;
  const leafSize = options.leaf ?? .32;
  const densityFactor = court.quality.density * .5 + .5;
  const leafCount = Math.round((options.n ?? Math.pow(radiusX * radiusY * radiusZ, 2 / 3) * 19 / (leafSize * leafSize)) * densityFactor);
  const sway = options.sway ?? .5;
  drawCanopy(leaves, options, sway * .8, random.next() * 9);
  for (let index = 0; index < leafCount; index++) {
    const value = 1 - (index + .5) / leafCount * (2 - (options.dome ?? 0));
    const value2 = index * 2.399963 + random.next() * .6;
    const magnitude = Math.sqrt(Math.max(0, 1 - value * value));
    const items = [Math.cos(value2) * magnitude, value, Math.sin(value2) * magnitude];
    const value3 = random.next();
    const value4 = .84 + value3 * .14;
    const items2 = [options.at[0] + items[0] * radiusX * value4, options.at[1] + items[1] * radiusY * value4, options.at[2] + items[2] * radiusZ * value4];
    const value5 = normalizeLeafVector([items[0] / radiusX, items[1] / radiusY, items[2] / radiusZ]);
    const value6 = Math.abs(value5[1]) > .93 ? [Math.cos(value2), 0, Math.sin(value2)] : normalizeLeafVector([value5[0] * value5[1], value5[1] * value5[1] - 1, value5[2] * value5[1]]);
    const value7 = crossLeafVectors(value5, value6);
    const value8 = random.gauss() * .75;
    const value9 = .3 + random.next() * .4;
    const value10 = normalizeLeafVector([value6[0] * Math.cos(value8) + value7[0] * Math.sin(value8) + value5[0] * value9, value6[1] * Math.cos(value8) + value7[1] * Math.sin(value8) + value5[1] * value9, value6[2] * Math.cos(value8) + value7[2] * Math.sin(value8) + value5[2] * value9]);
    const value11 = value5[0] * value10[0] + value5[1] * value10[1] + value5[2] * value10[2];
    const value12 = normalizeLeafVector([value5[0] - value10[0] * value11, value5[1] - value10[1] * value11, value5[2] - value10[2] * value11]);
    const value13 = options.bloom && random.chance(options.bloom.amount);
    leaves.begin({
      color: value13 ? varyColor(options.bloom.color, random, .01, .05, .03) : varyColor(random.pick(options.colors), random, .012, .05, .03),
      sway: sway + random.next() * .25
    });
    drawLeaf(leaves, items2, value10, value12, leafSize * (.8 + random.next() * .55), leafSize * .66, normalizeLeafVector([value5[0], value5[1] + .25, value5[2]]), (.5 + .5 * (items[1] * .5 + .5)) * (.72 + .34 * value3));
    leaves.end();
  }
}
// Place narrowing tiers of foliage on a pine or branch from a curved trunk to seeded canopy clusters for round, umbrella and column trees.
function addTree(court, options = {}) {
  const height = options.h ?? 5;
  const radius = options.r ?? height * .34;
  const random = court.rng;
  const colors = options.colors ?? ["#3f6b35", "#54803a", "#2f5a34"];
  const trunk = options.trunk ?? "#4a3527";
  placeProp(court, options, () => {
    const value = court.std("matte");
    if (options.style === "pine") {
      value.tube([[0, 0, 0], [0, height * .95, 0]], value9 => .035 * height * (1 - value9 * .85), {
        color: trunk,
        sides: 7
      });
      const value2 = options.blobs ?? 5;
      for (let index = 0; index < value2; index++) {
        const ratio = index / (value2 - 1 || 1);
        addFoliage(court, {
          at: [0, height * (.3 + .62 * ratio), 0],
          r: [radius * (1 - ratio * .78), height * .13, radius * (1 - ratio * .78)],
          colors,
          leaf: options.leaf ?? .26,
          sway: .15 + ratio * .3,
          bloom: options.bloom
        });
      }
      return;
    }
    const value3 = height - radius * (options.style === "umbrella" ? .6 : options.style === "column" ? 2 : 1.15);
    const value4 = random.gauss() * .05 * height;
    value.tube(smoothPath([[0, -.05, 0], [value4 * .2, value3 * .4, random.gauss() * .04 * height], [value4, value3, 0]], 8), value9 => .04 * height * (1.25 - value9 * .6 + .6 * Math.exp(-value9 * 12)), {
      color: trunk,
      top: scaleColor(trunk, 1.2),
      sides: 9
    });
    const value5 = options.blobs ?? (options.style === "umbrella" ? 6 : 5);
    for (let index2 = 0; index2 < value5; index2++) {
      const value6 = index2 / value5 * leafTurn + random.next();
      const value7 = index2 === 0 ? 0 : radius * .55;
      const at = options.style === "umbrella" ? [value4 + Math.cos(value6) * value7 * 1.3, value3 + radius * .35 + random.gauss() * .08 * radius, Math.sin(value6) * value7 * 1.3] : options.style === "column" ? [value4 + random.gauss() * .1 * radius, value3 + (index2 + .5) / value5 * radius * 2, random.gauss() * .1 * radius] : [value4 + Math.cos(value6) * value7, value3 + radius * (index2 === 0 ? .75 : .25 + random.next() * .35), Math.sin(value6) * value7];
      value.pipe([value4 * .8, value3 * .86, 0], at, .018 * height, {
        r1: .008 * height,
        color: trunk,
        sides: 5,
        cap: false
      });
      const value8 = radius * (options.style === "column" ? .5 : index2 === 0 ? .66 : .52) * random.range(.9, 1.12);
      addFoliage(court, {
        at,
        r: [value8, value8 * (options.style === "umbrella" ? .42 : .8), value8],
        colors,
        leaf: options.leaf,
        bloom: options.bloom,
        sway: .45
      });
    }
  });
}
function drawLeaflets(layer, path, width, color, options) {
  const segments = path.length - 1;
  let result = 0;
  layer.begin({
    color,
    sway: () => options.sway(result)
  });
  for (let index = 0; index < options.pairs; index++) {
    result = (index + 1) / (options.pairs + 1);
    const value = result * segments;
    const minValue = Math.min(segments - 1, Math.floor(value));
    const value2 = path[minValue];
    const value3 = path[minValue + 1];
    const value4 = value - minValue;
    const items = [value2[0] + (value3[0] - value2[0]) * value4, value2[1] + (value3[1] - value2[1]) * value4, value2[2] + (value3[2] - value2[2]) * value4];
    const value5 = normalizeLeafVector([value3[0] - value2[0], value3[1] - value2[1], value3[2] - value2[2]]);
    const value6 = normalizeLeafVector(crossLeafVectors(value5, [0, 1, 0]));
    const value7 = width * Math.sin(Math.PI * Math.pow(result, .6) * .92 + .1);
    for (const item of [1, -1]) {
      const value8 = normalizeLeafVector([value6[0] * item + value5[0] * .75, value6[1] * item + value5[1] * .75 + options.lift, value6[2] * item + value5[2] * .75]);
      drawLeaf(layer, items, value8, normalizeLeafVector([value5[0] * -.2, 1, value5[2] * -.2]), value7, width * .2, normalizeLeafVector([value6[0] * item * .3, 1, value6[2] * item * .3]), .72 + .32 * result, options.hang);
    }
  }
  layer.end();
  layer.tube(path, value9 => width * .03 * (1 - value9 * .8), {
    color: scaleColor(color, 1.15),
    sides: 4,
    cap: false,
    sway: () => options.sway(result),
    seg: 9
  });
}
// Fan alternating high and low fronds from the leaning trunk with fifteen leaflet pairs per frond and increasing sway toward the tips.
function addPalm(court, options = {}) {
  const height = options.h ?? 6;
  const lean = options.lean ?? .8;
  const radius = options.r ?? 2.1;
  const fronds = options.fronds ?? 13;
  const colors = options.colors ?? ["#4f7a35", "#3c6a33", "#6a8a3c"];
  const rng = court.rng;
  placeProp(court, options, () => {
    const value = court.std("matte");
    const color = options.trunk ?? "#7a624a";
    const value2 = smoothPath([[0, -.05, 0], [lean * .15, height * .35, .05], [lean * .6, height * .75, 0], [lean, height, 0]], 18);
    value.tube(value2, value7 => (.13 + .09 * Math.exp(-value7 * 14)) * (1 - value7 * .35) * (1 + Math.round(value7 * 40) % 2 * .09), {
      color,
      top: scaleColor(color, 1.2),
      sides: 9,
      seg: .16
    });
    value.sphere(.2, {
      at: [lean, height - .05, 0],
      color: scaleColor(color, .7),
      sides: 8
    });
    const value3 = court.std("leaf");
    for (let index = 0; index < fronds; index++) {
      const value4 = index / fronds * leafTurn + rng.gauss() * .12;
      const value5 = index % 2 ? .5 : .12;
      const value6 = radius * rng.range(.88, 1.12);
      const apply = (first, second) => [lean + Math.cos(value4) * value6 * first, height + second * value6, Math.sin(value4) * value6 * first];
      drawLeaflets(value3, smoothPath([apply(0, 0), apply(.35, value5 * .62), apply(.72, value5 * .5 - .1), apply(1, value5 * .1 - .5)], 9), radius * .34, varyColor(rng.pick(colors), rng), {
        pairs: 15,
        lift: -.1,
        hang: .35,
        sway: value7 => .35 + value7 * .9
      });
    }
  });
}
// Spiral curved fronds around the base with seeded variation in length and lift, placing eleven opposing leaflet pairs along each curve.
function addFern(court, options = {}) {
  const radius = options.r ?? .8;
  const fronds = options.fronds ?? 11;
  const random = court.rng;
  const colors = options.colors ?? ["#4f8a3c", "#3a7038", "#68a048"];
  placeProp(court, options, () => {
    const value = court.std("leaf");
    for (let index = 0; index < fronds; index++) {
      const value2 = index * 2.399 + random.gauss() * .1;
      const value3 = radius * random.range(.7, 1.15);
      const value4 = (options.lift ?? .75) * random.range(.7, 1.15);
      const apply = (first, second) => [Math.cos(value2) * value3 * first, second * value3, Math.sin(value2) * value3 * first];
      drawLeaflets(value, smoothPath([apply(.02, 0), apply(.3, value4 * .75), apply(.7, value4 * .8), apply(1, value4 * .35)], 7), radius * .3, varyColor(random.pick(colors), random), {
        pairs: 11,
        lift: .1,
        hang: .25,
        sway: value5 => value5 * .5
      });
    }
  });
}
// Grow curved stems at staggered heights and form each leaf from two strips with either smooth paddle edges or alternating notches.
function addTropicalPlant(court, options = {}) {
  const height = options.h ?? 1.6;
  const count = options.n ?? 9;
  const leafSize = options.leaf ?? height * .36;
  const random = court.rng;
  const colors = options.colors ?? ["#2f6b3c", "#3f8048", "#245a38"];
  placeProp(court, options, () => {
    const value = court.std("leaf");
    for (let index = 0; index < count; index++) {
      const value2 = index * 2.399 + random.gauss() * .2;
      const value3 = height * (.35 + .65 * ((index + .5) / count));
      const value4 = height * (.16 + .34 * (1 - value3 / height) + .08);
      const items = [Math.cos(value2) * value4, value3, Math.sin(value2) * value4];
      value.tube(smoothPath([[0, 0, 0], [items[0] * .35, value3 * .7, items[2] * .35], items], 6), .018, {
        color: scaleColor(colors[0], 1.2),
        sides: 5,
        cap: false,
        sway: (first, second) => second / height * .4,
        seg: 9
      });
      const color = varyColor(random.pick(colors), random);
      const value5 = normalizeLeafVector([Math.cos(value2), options.style === "paddle" ? .5 : -.35, Math.sin(value2)]);
      const value6 = normalizeLeafVector(crossLeafVectors(value5, [0, 1, 0]));
      const value7 = normalizeLeafVector(crossLeafVectors(value6, value5));
      const value8 = leafSize * (options.style === "paddle" ? 2.3 : 1.25) * random.range(.8, 1.15);
      const value9 = leafSize * (options.style === "paddle" ? .34 : .62);
      value.begin({
        color,
        sway: .45
      });
      const apply = (x, y, z, w) => value.v(items[0] + value5[0] * value8 * x + value6[0] * value9 * y + value7[0] * z, items[1] + value5[1] * value8 * x + value6[1] * value9 * y + value7[1] * z, items[2] + value5[2] * value8 * x + value6[2] * value9 * y + value7[2] * z, value7[0] + value6[0] * y * .4, value7[1] + value6[1] * y * .4, value7[2] + value6[2] * y * .4, 0, 0, w);
      const value10 = 8;
      for (const item of [1, -1]) {
        let result = apply(0, 0, 0, .7);
        let result2 = apply(options.style === "paddle" ? 0 : -.16, item * .3, 0, .8);
        for (let index2 = 1; index2 <= value10; index2++) {
          const ratio = index2 / value10;
          const value11 = options.style === "paddle" ? Math.pow(Math.sin(Math.PI * Math.min(1, ratio * .92 + .06)), .55) : Math.pow(Math.max(0, 1 - ratio), .6) * (.75 + .5 * Math.sin(ratio * 2.6));
          const value12 = options.style === "paddle" || index2 % 2 ? 1 : .72;
          const value13 = -ratio * ratio * value8 * .22;
          const value14 = apply(ratio, 0, value13, .78 + .2 * ratio);
          const value15 = apply(Math.min(1, ratio + .05), item * value11 * value12, value13 - .05 * value9, 1.05);
          if (item > 0) {
            value.quad(result, value14, value15, result2);
          } else {
            value.quad(result, result2, value15, value14);
          }
          result = value14;
          result2 = value15;
        }
      }
      value.end();
    }
  });
}
// Use the shared prop transform to position a single domed foliage cluster with its center at 46 percent of the shrub height.
function addShrub(court, options = {}) {
  const [width, height, depth] = options.size ?? [1.2, .9, 1];
  placeProp(court, options, () => addFoliage(court, {
    at: [0, height * .46, 0],
    r: [width / 2, height * .55, depth / 2],
    colors: options.colors ?? ["#4a7038", "#5c8440", "#38603a"],
    leaf: options.leaf ?? .17,
    bloom: options.bloom,
    dome: .5,
    sway: .25
  }));
}
// Scale tuft count by quality before applying the local mask, then emit four triangular blades per accepted tuft with zero sway at the roots.
function addGrass(court, options) {
  const count = Math.round((options.n ?? options.w * options.d * 26) * (.3 + .7 * court.quality.density));
  const bladeHeight = options.h ?? .22;
  const rng = court.rng;
  const bladeColors = options.colors ?? ["#6a8a3c", "#4f7034", "#8a9a48"];
  placeProp(court, options, () => {
    const value = court.std("leaf");
    for (let index = 0; index < count; index++) {
      const value2 = rng.range(-options.w / 2, options.w / 2);
      const value3 = rng.range(-options.d / 2, options.d / 2);
      if (!(options.mask && !options.mask(value2, value3))) {
        value.begin({
          color: varyColor(rng.pick(bladeColors), rng),
          sway: (first, second) => second > .03 ? .35 + bladeHeight * .4 : 0
        });
        for (let index2 = 0; index2 < 4; index2++) {
          const value4 = rng.next() * leafTurn;
          const value5 = bladeHeight * rng.range(.6, 1.3);
          const value6 = (options.blade ?? .018) * rng.range(.8, 1.4);
          const value7 = value2 + rng.gauss() * .05;
          const value8 = value3 + rng.gauss() * .05;
          const value9 = Math.cos(value4) * value5 * .35;
          const value10 = Math.sin(value4) * value5 * .35;
          const value11 = value.v(value7 - Math.sin(value4) * value6, 0, value8 + Math.cos(value4) * value6, value9, 1, value10, 0, 0, .45);
          value.v(value7 + Math.sin(value4) * value6, 0, value8 - Math.cos(value4) * value6, value9, 1, value10, 0, 0, .45);
          value.v(value7 + value9, value5, value8 + value10, value9, 1, value10, 0, 0, 1.15);
          value.tri(value11, value11 + 1, value11 + 2);
        }
        value.end();
      }
    }
  });
}

export { addFern, addFoliage, addGrass, addPalm, addShrub, addTree, addTropicalPlant }
