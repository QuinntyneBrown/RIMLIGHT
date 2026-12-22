// venue or props. See issues 048.

import { scaleColor } from '../../presentation/focus.js'

function addRivets(layer, from, to, normal, options = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const count = Math.max(1, Math.round(length / (options.pitch ?? .14)));
  const radius = options.r ?? .018;
  const value = Math.abs(normal[1]) > .9 ? [1, 0, 0] : [-normal[2], 0, normal[0]];
  const items = [normal[1] * value[2] - normal[2] * value[1], normal[2] * value[0] - normal[0] * value[2], normal[0] * value[1] - normal[1] * value[0]];
  layer.begin({
    color: options.color ?? "#6a5a50"
  });
  for (let index = 0; index <= count; index++) {
    const ratio = index / count;
    const items2 = [from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio, from[2] + (to[2] - from[2]) * ratio];
    const value2 = layer.v(items2[0] + normal[0] * radius * .75, items2[1] + normal[1] * radius * .75, items2[2] + normal[2] * radius * .75, normal[0], normal[1], normal[2]);
    for (let index2 = 0; index2 < 6; index2++) {
      const value3 = Math.cos(index2 * 1.0472) * radius;
      const value4 = Math.sin(index2 * 1.0472) * radius;
      const value5 = value[0] * value3 + items[0] * value4;
      const value6 = value[1] * value3 + items[1] * value4;
      const value7 = value[2] * value3 + items[2] * value4;
      layer.v(items2[0] + value5, items2[1] + value6, items2[2] + value7, value5 / radius + normal[0] * .4, value6 / radius + normal[1] * .4, value7 / radius + normal[2] * .4);
    }
    for (let index3 = 0; index3 < 6; index3++) {
      layer.tri(value2, value2 + 1 + (index3 + 1) % 6, value2 + 1 + index3);
    }
  }
  layer.end();
}
// Align four corner chords with a three-dimensional span and alternate diagonal braces across equal bays on all four faces.
function addTruss(court, from, to, options = {}) {
  const metal = options.layer ?? court.std("metal");
  const height = options.h ?? .6;
  const width = options.w ?? .45;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const length = Math.hypot(dx, dy, dz);
  const bays = Math.max(1, Math.round(length / (options.bay ?? height)));
  const color = options.color ?? "#8d959c";
  const chordSize = options.chord ?? .05;
  const braceSize = options.brace ?? .028;
  court.b.group({
    at: from,
    rot: [-Math.asin(dy / length), Math.atan2(dx, dz), 0]
  }, () => {
    const apply = (x, y, z) => options.style === "angle" ? metal.beam(x, y, z, z * .5, {
      color,
      seg: 2
    }) : metal.pipe(x, y, z / 2, {
      color,
      sides: 6,
      cap: false,
      seg: 2
    });
    for (const item of [-width / 2, width / 2]) {
      for (const item2 of [-height / 2, height / 2]) {
        apply([item, item2, 0], [item, item2, length], chordSize);
      }
    }
    for (let index = 0; index <= bays; index++) {
      const value = index / bays * length;
      const value2 = (index + 1) / bays * length;
      for (const item3 of [-width / 2, width / 2]) {
        apply([item3, -height / 2, value], [item3, height / 2, value], braceSize);
        if (index < bays) {
          apply([item3, index % 2 ? -height / 2 : height / 2, value], [item3, index % 2 ? height / 2 : -height / 2, value2], braceSize);
        }
      }
      for (const item4 of [-height / 2, height / 2]) {
        apply([-width / 2, item4, value], [width / 2, item4, value], braceSize);
        if (index < bays) {
          apply([index % 2 ? -width / 2 : width / 2, item4, value], [index % 2 ? width / 2 : -width / 2, item4, value2], braceSize);
        }
      }
    }
  });
}
// Span the horizontal distance at the endpoints' mean height and place rivets on the front face, both faces or neither.
function addGirder(court, from, to, options = {}) {
  const metal = options.layer ?? court.std("metal");
  const height = options.h ?? .9;
  const width = options.w ?? .36;
  const color = options.color ?? "#3f5a52";
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const length = Math.hypot(dx, dz);
  const thickness = options.t ?? .05;
  const segmentLength = options.seg ?? 1;
  court.b.group({
    at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    ry: Math.atan2(-dz, dx)
  }, () => {
    metal.box(length, height - thickness, thickness * .6, {
      color,
      foot: .12,
      seg: segmentLength
    });
    for (const item of [1, -1]) {
      metal.box(length, thickness, width, {
        at: [0, item * (height - thickness) / 2, 0],
        color: scaleColor(color, item > 0 ? 1.05 : .95),
        bevel: segmentLength > 1.5 ? 0 : .008,
        seg: segmentLength
      });
      for (const item2 of [1, -1]) {
        metal.box(length, .09, .02, {
          at: [0, item * (height / 2 - thickness - .045), item2 * (thickness * .3 + .01)],
          color,
          seg: segmentLength * 1.4
        });
      }
    }
    const maxValue = Math.max(1, Math.round(length / (options.bay ?? 1.4)));
    const value = options.rivetR ?? .017;
    const value2 = options.rivet === "front" ? [1] : options.rivet === false ? [] : [1, -1];
    for (let index = 0; index <= maxValue; index++) {
      const value3 = -length / 2 + index / maxValue * length;
      for (const item3 of [1, -1]) {
        metal.box(.075, height - .12, width * .42, {
          at: [value3, 0, item3 * width * .23],
          color: scaleColor(color, .94),
          bevel: segmentLength > 1.5 ? 0 : .006,
          seg: segmentLength * 1.4
        });
        if (value2.includes(item3)) {
          addRivets(metal, [value3, -height / 2 + .14, item3 * (width * .44 + .002)], [value3, height / 2 - .14, item3 * (width * .44 + .002)], [0, 0, item3], {
            color: scaleColor(color, 1.15),
            pitch: value * 8,
            r: value
          });
        }
      }
    }
    for (const item4 of value2) {
      for (const item5 of [1, -1]) {
        addRivets(metal, [-length / 2 + .08, item5 * (height / 2 - thickness - .045), item4 * (thickness * .3 + .021)], [length / 2 - .08, item5 * (height / 2 - thickness - .045), item4 * (thickness * .3 + .021)], [0, 0, item4], {
          color: scaleColor(color, 1.15),
          pitch: value * 9.5,
          r: value
        });
      }
    }
  });
}
// Build a solid web or alternating diagonal lacing between the column faces, with optional paint band, rivets, braced foot and head brackets.
function addSteelColumn(court, options) {
  const metal = options.layer ?? court.std("metal");
  const width = options.w ?? .62;
  const depth = options.d ?? .5;
  const height = options.h;
  const color = options.color ?? "#3f5a52";
  const rivetColor = scaleColor(color, 1.2);
  const segmentLength = Math.max(.8, height / (options.rivet === false ? 4 : 6));
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    const value = options.band ? [[0, options.band.h, options.band.color], [options.band.h, height, color]] : [[0, height, color]];
    for (const [item, item2, color2] of value) {
      const ratio = (item + item2) / 2;
      const value2 = item2 - item;
      for (const item3 of [1, -1]) {
        metal.box(width, value2, .035, {
          at: [0, ratio, item3 * (depth / 2 - .018)],
          color: color2,
          bevel: .008,
          foot: item ? 0 : .4,
          seg: segmentLength
        });
      }
      if (!options.laced) {
        metal.box(.04, value2, depth - .06, {
          at: [0, ratio, 0],
          color: scaleColor(color2, .8),
          seg: segmentLength,
          foot: item ? 0 : .4
        });
      }
      for (const item4 of [1, -1]) {
        for (const item5 of [1, -1]) {
          metal.box(.02, value2, .1, {
            at: [item4 * (width / 2 - .012), ratio, item5 * (depth / 2 - .08)],
            color: scaleColor(color2, .9),
            seg: segmentLength
          });
        }
      }
    }
    if (options.laced) {
      const rounded = Math.round(height / (depth * .95));
      for (let index = 0; index < rounded; index++) {
        for (const item6 of [1, -1]) {
          const items = [item6 * (width / 2 - .02), index / rounded * height, (index % 2 ? 1 : -1) * (depth / 2 - .06)];
          const items2 = [item6 * (width / 2 - .02), (index + 1) / rounded * height, (index % 2 ? -1 : 1) * (depth / 2 - .06)];
          metal.beam(items, items2, .07, .016, {
            color: scaleColor(color, .92),
            roll: Math.PI / 2,
            seg: 2
          });
        }
      }
    }
    const value3 = Math.max(1, width / .62) ** .8;
    if (options.rivet !== false) {
      for (const item7 of [1, -1]) {
        for (const item8 of [1, -1]) {
          addRivets(metal, [item8 * (width / 2 - .05 * value3), .5, item7 * (depth / 2)], [item8 * (width / 2 - .05 * value3), height - .3, item7 * (depth / 2)], [0, 0, item7], {
            color: rivetColor,
            pitch: .17 * value3,
            r: .018 * value3
          });
        }
      }
    }
    if (options.foot !== false) {
      const value4 = options.band?.color ?? color;
      metal.box(width * 1.6, .05, depth * 1.7, {
        at: [0, .025, 0],
        color: scaleColor(value4, .75),
        bevel: .012
      });
      const items3 = [[0, 0], [.28, 0], [.28, .06], [.03, .62], [0, .62]];
      for (const item9 of [1, -1]) {
        for (const item10 of [-width * .32, width * .32]) {
          court.b.group({
            at: [item10, .05, item9 * depth / 2],
            ry: item9 > 0 ? -Math.PI / 2 : Math.PI / 2
          }, () => metal.prism(items3, .03, {
            color: scaleColor(value4, .9)
          }));
        }
        court.b.group({
          at: [item9 * width / 2, .05, 0],
          ry: item9 > 0 ? 0 : Math.PI
        }, () => metal.prism(items3, .03, {
          color: scaleColor(value4, .9)
        }));
        if (options.rivet !== false) {
          addRivets(metal, [-width * .7, .05, item9 * depth * .72], [width * .7, .05, item9 * depth * .72], [0, 1, 0], {
            color: rivetColor,
            pitch: .3,
            r: .03
          });
        }
      }
    }
    if (options.head !== false) {
      const items4 = [[0, 0], [0, -.95], [.05, -.95], [.85, -.08], [.85, 0]];
      for (const item11 of [1, -1]) {
        court.b.group({
          at: [item11 * width / 2, height, 0],
          ry: item11 > 0 ? 0 : Math.PI
        }, () => {
          metal.prism(items4, .05, {
            color,
            crease: 20,
            holes: [[[.09, -.12], [.6, -.12], [.09, -.68]]]
          });
          metal.beam([.02, -.96, 0], [.86, -.06, 0], depth * .55, .03, {
            color: scaleColor(color, .94)
          });
        });
      }
      metal.box(width * 1.25, .08, depth * 1.25, {
        at: [0, height - .04, 0],
        color,
        bevel: .012
      });
    }
  });
}

export { addGirder, addSteelColumn, addTruss }
