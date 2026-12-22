// venue or props. See issues 047.

import { addSpeaker, placeProp } from './props.js'
import { blendColors, scaleColor } from '../../presentation/focus.js'
import { addHalo } from '../shared/hoops.js'
import { addSign } from '../shared/environment.js'
import { smoothPath } from '../shared/primitives.js'
import carProfiles from '../../data/courts/props/vehicles/carProfiles.json' with {type:'json'}

function vehicleCrossSection(at, halfWidth, bottom, top, exponent = 5, taper = 1) {
  const points = [];
  const center = (bottom + top) / 2;
  const halfHeight = (top - bottom) / 2;
  for (let index = 0; index < 20; index++) {
    const value = index / 20 * Math.PI * 2 + Math.PI / 20;
    const cosine = Math.cos(value);
    const sine = Math.sin(value);
    const value2 = Math.sign(cosine) * Math.pow(Math.abs(cosine), 2 / exponent);
    const value3 = Math.sign(sine) * Math.pow(Math.abs(sine), 2 / exponent);
    points.push([at, center + value3 * halfHeight, value2 * halfWidth * (1 - (1 - taper) * (value3 * .5 + .5))]);
  }
  return points.reverse();
}
function addWheel(court, at, radius, width, side, color = "#b9bec4", spokes = 5) {
  court.b.group({
    at,
    rot: [side * Math.PI / 2, 0, 0]
  }, () => {
    court.std("matte").lathe([[radius * .94, -width / 2], [radius, -width * .34], [radius, width * .3], [radius * .92, width / 2], [radius * .64, width / 2]], {
      color: "#17171b",
      sides: 20
    });
    const value = court.std("metal");
    value.lathe([[radius * .66, width * .5], [radius * .6, width * .47], [radius * .58, width * .2]], {
      color,
      sides: 20
    });
    value.disc(radius * .6, {
      at: [0, width * .19, 0],
      color: "#26282d",
      sides: 16
    });
    value.cyl(radius * .16, radius * .12, width * .3, {
      at: [0, width * .18, 0],
      color,
      sides: 8,
      cap: "top"
    });
    for (let index = 0; index < spokes; index++) {
      const value2 = index / spokes * 6.2832;
      value.beam([Math.sin(value2) * radius * .1, width * .36, Math.cos(value2) * radius * .1], [Math.sin(value2) * radius * .6, width * .32, Math.cos(value2) * radius * .6], radius * .17, width * .14, {
        color
      });
    }
  });
}
function addFender(court, x, y, z, width, radius, clearance, color) {
  const value = Math.asin(Math.max(-1, Math.min(1, (clearance - y) / radius)));
  const items = Array.from({
    length: 15
  }, (first, second) => {
    const value2 = value + (Math.PI - 2 * value) * second / 14;
    return [x + Math.cos(value2) * radius, y + Math.sin(value2) * radius];
  });
  court.std("satin").prism(items, .012, {
    at: [0, 0, z - width * .026],
    color: "#0c0c0f"
  });
  court.std("gloss").tube(items.map(item => [item[0], item[1], z]), radius * .065, {
    color,
    sides: 5,
    seg: 9
  });
}
// Loft the selected car profile for The Underline, using glow for parking lights but adding halos and a directional lamp only for fully lit headlights.
function addCar(court, options = {}) {
  const profile = carProfiles[options.kind ?? "sedan"];
  const color = options.color ?? "#b5402c";
  const gloss = court.std("gloss");
  const satin = court.std("satin");
  const metal = court.std("metal");
  const glow = court.std("glow");
  placeProp(court, options, () => {
    gloss.loft(profile.body.map(item10 => vehicleCrossSection(item10[0], item10[1], item10[2], item10[3], 5.5, .94)), {
      color,
      foot: .45
    });
    const items = profile.cabin.map(item10 => vehicleCrossSection(item10[0], item10[1], item10[3] - .05, item10[4], 6, item10[2] / item10[1]));
    satin.loft(profile.cabin.map(item10 => vehicleCrossSection(item10[0], item10[1] * 1, item10[3] - .05, Math.min(item10[4], item10[3] + .06), 6, .98)), {
      color: "#141519"
    });
    gloss.loft(items, {
      color: options.glass ?? "#10151c"
    });
    if (profile.open) {
      for (const item of [-.55, -1.35]) {
        for (const item2 of [-.4, .4]) {
          satin.box(.5, .2, .62, {
            at: [item + .2, .95, item2],
            color: options.accent ?? "#e6dcc8",
            bevel: .06
          });
          satin.box(.16, .42, .62, {
            at: [item - .1, 1.1, item2],
            rot: [0, 0, .2],
            color: options.accent ?? "#e6dcc8",
            bevel: .06
          });
        }
      }
    } else {
      const items2 = profile.cabin.filter(item10 => item10[4] > item10[3] + .3);
      gloss.loft(items2.map((item10, index2) => vehicleCrossSection(item10[0] + (index2 === 0 ? -.02 : index2 === items2.length - 1 ? .02 : 0), item10[2] + .025, item10[4] - .06, item10[4] + .022, 4)), {
        color: options.accent ?? color
      });
    }
    for (const pillar of profile.pillars) {
      for (const item3 of [1, -1]) {
        const apply = (first, second) => {
          const maxValue2 = Math.max(1, profile.cabin.findIndex(item10 => item10[0] >= first));
          const value12 = profile.cabin[maxValue2 - 1];
          const value13 = profile.cabin[maxValue2];
          const ratio = (first - value12[0]) / (value13[0] - value12[0] || 1);
          const apply2 = value14 => value12[value14] + (value13[value14] - value12[value14]) * ratio;
          if (second) {
            return [first, apply2(4) - .03, item3 * (apply2(2) - .012)];
          }
          return [first, apply2(3), item3 * (apply2(1) - .005)];
        };
        gloss.beam(apply(pillar[0], false), apply(pillar[1], true), .05, .075, {
          color,
          roll: Math.PI / 2,
          bevel: .01
        });
      }
    }
    const value = profile.cabin[2][3] - .02;
    const maxValue = Math.max(...profile.body.map(item10 => item10[1]));
    for (const item4 of [1, -1]) {
      for (const door of profile.doors) {
        satin.box(.012, value - .42, .012, {
          at: [door, (value + .42) / 2, item4 * (maxValue - .012)],
          color: scaleColor(color, .25),
          seg: 9
        });
      }
      satin.box(profile.wheels[1] - profile.wheels[0] - profile.r * 2.5, .09, .05, {
        at: [(profile.wheels[0] + profile.wheels[1]) / 2, .3, item4 * (maxValue - .02)],
        color: "#1a1b1f",
        bevel: .015
      });
      for (const item5 of profile.doors.slice(0, -1)) {
        metal.box(.15, .028, .03, {
          at: [item5 + .18, value - .12, item4 * (maxValue - .002)],
          color: "#c5cad0",
          bevel: .008
        });
      }
      const value2 = profile.pillars[profile.pillars.length - 1][0] - .12;
      gloss.box(.1, .12, .19, {
        at: [value2, value + .08, item4 * (maxValue + .05)],
        color,
        bevel: .03
      });
      for (const wheel of profile.wheels) {
        addFender(court, wheel, profile.r * 1.02, item4 * (maxValue - .028), item4, profile.r * 1.24, .29, color);
        addWheel(court, [wheel, profile.r, item4 * (maxValue - .1)], profile.r, .22, item4, options.rim);
      }
      if (options.stripe) {
        gloss.box(profile.body[profile.body.length - 3][0] - profile.body[2][0], .09, .006, {
          at: [(profile.body[profile.body.length - 3][0] + profile.body[2][0]) / 2, value - .2, item4 * (maxValue + .003)],
          color: options.accent ?? "#f0e6d2",
          seg: 9
        });
      }
    }
    const value3 = profile.body[profile.body.length - 1][0];
    const value4 = profile.body[0][0];
    const value5 = (profile.body[profile.body.length - 2][2] + profile.body[profile.body.length - 2][3]) / 2 + .06;
    const value6 = (profile.body[1][2] + profile.body[1][3]) / 2 + .08;
    const value7 = profile.body[profile.body.length - 1][1];
    const value8 = options.lights === "on" ? 5 : options.lights === "park" ? 1.4 : 0;
    metal.box(.1, .13, value7 * 2.25, {
      at: [value3 - .02, value5 - .27, 0],
      color: "#b9bec4",
      bevel: .035
    });
    metal.box(.1, .13, value7 * 2.25, {
      at: [value4 + .02, value6 - .33, 0],
      color: "#b9bec4",
      bevel: .035
    });
    satin.box(.05, .15, value7 * 1.05, {
      at: [value3 + .004, value5 - .03, 0],
      color: "#0e0f12",
      bevel: .012
    });
    for (let index = 0; index < 3; index++) {
      metal.box(.02, .012, value7, {
        at: [value3 + .034, value5 - .075 + index * .045, 0],
        color: "#c5cad0",
        seg: 9
      });
    }
    satin.box(.02, .1, .42, {
      at: [value4 - .01, value6 - .12, 0],
      color: "#e8dfc8",
      seg: 9
    });
    for (const item6 of [1, -1]) {
      const value9 = value8 ? glow : gloss;
      value9.cyl(.095, .085, .05, {
        at: [value3 - .015, value5, item6 * value7 * .82],
        rot: [0, 0, -Math.PI / 2],
        color: value8 ? blendColors("#fff2d0", "#ffffff", .4).multiplyScalar(value8) : "#dfe6ea",
        sides: 14,
        survives: options.survives
      });
      metal.torus(.1, .014, {
        at: [value3 + .02, value5, item6 * value7 * .82],
        rot: [0, 0, -Math.PI / 2],
        color: "#c5cad0",
        sides: 14,
        tube: 4
      });
      value9.box(.03, .11, .26, {
        at: [value4 - .006, value6, item6 * value7 * .8],
        color: value8 ? scaleColor("#ff2a1a", value8 * .7) : "#8a1a14",
        bevel: .01,
        survives: options.survives
      });
      if (options.lights === "on") {
        addHalo(court, [value3 + .1, value5, item6 * value7 * .82], .7, "#ffe9c0", .8, {
          survives: options.survives
        });
        addHalo(court, [value4 - .1, value6, item6 * value7 * .8], .45, "#ff3020", .5, {
          survives: options.survives
        });
      }
    }
    if (options.lights === "on") {
      const at = court.b.world([value3 + .2, value5, 0]);
      const value10 = court.b.world([value3 + 1.2, value5 - .12, 0]);
      court.lamps.push({
        at,
        color: "#ffeccb",
        power: 16,
        range: 12,
        dir: [value10[0] - at[0], value10[1] - at[1], value10[2] - at[2]],
        angle: 32
      });
    }
    if (options.kind === "pickup") {
      satin.box(1.62, .04, 1.6, {
        at: [-1.5, .84, 0],
        color: "#1a1b1f"
      });
      for (const item7 of [1, -1]) {
        gloss.box(1.72, .3, .08, {
          at: [-1.52, 1.06, item7 * .86],
          color,
          bevel: .03
        });
      }
      gloss.box(.08, .3, 1.7, {
        at: [-2.33, 1.06, 0],
        color,
        bevel: .03
      });
      gloss.box(1.6, .03, 1.62, {
        at: [-1.5, 1.065, 0],
        color: "#15161a"
      });
    }
    if (options.roof === "rack") {
      const value11 = profile.cabin[2][4] + .09;
      for (const item8 of [-.5, .5]) {
        metal.pipe([-.9, value11, item8], [.2, value11, item8], .018, {
          color: "#2a2c31"
        });
      }
      for (const item9 of [-.8, -.35, .1]) {
        metal.pipe([item9, value11, -.62], [item9, value11, .62], .016, {
          color: "#2a2c31"
        });
      }
    }
  });
}
// Build the two-tone van and omit the positive Z decal when that side carries a speaker array as at The Underline or a serving hatch.
function addVan(court, options = {}) {
  const color = options.color ?? "#c8b48a";
  const accent = options.accent ?? "#7a3a28";
  const gloss = court.std("gloss");
  const satin = court.std("satin");
  const metal = court.std("metal");
  const glow = court.std("glow");
  const halfWidth = .95;
  placeProp(court, options, () => {
    const items = [[-2.42, .86, .5, 2.1], [-2.4, .92, .42, 2.2], [-2.25, halfWidth, .36, 2.26], [-.8, halfWidth, .34, 2.28], [1.05, halfWidth, .34, 2.26], [1.3, halfWidth, .34, 2.18], [1.72, halfWidth, .35, 1.36], [2.2, .92, .38, 1.18], [2.42, .84, .46, 1.04], [2.48, .72, .54, .92]];
    gloss.loft(items.map(item9 => vehicleCrossSection(item9[0], item9[1], item9[2], item9[3], 7, .955)), {
      color,
      foot: .4
    });
    gloss.loft(items.slice(2, 8).map(item9 => vehicleCrossSection(item9[0], item9[1] + .008, item9[2] + .02, .92, 9, 1)), {
      color: accent,
      cap: "none",
      foot: .4
    });
    gloss.patch([1.75, 1.4, .8], [1.75, 1.4, -.8], [1.345, 2.12, -.74], [1.345, 2.12, .74], {
      color: "#10151c",
      nu: 4,
      nv: 3
    });
    for (const item of [1, -1]) {
      gloss.prism([[.52, 1.36], [1.52, 1.36], [1.16, 2.06], [.52, 2.06]], .02, {
        at: [0, 0, item * (halfWidth - .018)],
        color: "#10151c",
        bevel: .006
      });
      satin.box(.014, 1.5, .012, {
        at: [.42, 1.2, item * (halfWidth + 0)],
        color: scaleColor(color, .3),
        seg: 9
      });
      satin.box(.014, .95, .012, {
        at: [1.6, .9, item * (halfWidth + .002)],
        color: scaleColor(color, .3),
        seg: 9
      });
      metal.box(.16, .03, .03, {
        at: [.62, 1.12, item * (halfWidth + .018)],
        color: "#c5cad0",
        bevel: .008
      });
      metal.box(3.4, .035, .02, {
        at: [-.6, .93, item * (halfWidth + .008)],
        color: "#c5cad0",
        seg: 9
      });
      satin.box(.09, .26, .14, {
        at: [1.55, 1.52, item * (halfWidth + .13)],
        color: "#1a1b1f",
        bevel: .025
      });
      metal.pipe([1.5, 1.42, item * halfWidth], [1.55, 1.5, item * (halfWidth + .1)], .012, {
        color: "#1a1b1f",
        sides: 5
      });
      for (const item2 of [-1.45, 1.55]) {
        addFender(court, item2, .37, item * (halfWidth - .002), item, .44, .38, accent);
        addWheel(court, [item2, .35, item * (halfWidth - .09)], .35, .22, item, "#c8c2b4", 6);
      }
      const value = options.lights === "on" ? 5 : options.lights === "park" ? 1.4 : 0;
      const value2 = value ? glow : gloss;
      value2.cyl(.11, .1, .05, {
        at: [2.44, .8, item * .6],
        rot: [0, 0, -Math.PI / 2],
        color: value ? scaleColor("#ffeccb", value) : "#dfe6ea",
        sides: 14,
        survives: options.survives
      });
      metal.torus(.115, .016, {
        at: [2.475, .8, item * .6],
        rot: [0, 0, -Math.PI / 2],
        color: "#c5cad0",
        sides: 14,
        tube: 4
      });
      value2.box(.03, .34, .1, {
        at: [-2.425, .95, item * .76],
        color: value ? scaleColor("#ff2a1a", value * .7) : "#8a1a14",
        bevel: .01,
        survives: options.survives
      });
      gloss.box(.02, .6, .55, {
        at: [-2.425, 1.72, item * .42],
        color: "#10151c",
        bevel: .01
      });
      if (options.art && !(item > 0 && (options.speakers || options.hatch))) {
        addSign(court, {
          at: [-.98, 1.52, item * (halfWidth - .004)],
          ry: item > 0 ? 0 : Math.PI,
          size: [2.6, 1.1],
          kind: "decal",
          draw: options.art
        });
      }
    }
    for (const item3 of [2.46, -2.44]) {
      metal.box(.1, .14, 1.75, {
        at: [item3, .42, 0],
        color: "#8d9298",
        bevel: .03
      });
    }
    satin.box(.04, .2, .86, {
      at: [2.46, .72, 0],
      color: "#0e0f12",
      bevel: .012
    });
    for (const item4 of [-.7, .7]) {
      metal.pipe([-2.1, 2.33, item4], [.9, 2.33, item4], .018, {
        color: "#2a2c31"
      });
    }
    for (const item5 of [-1.8, -.6, .6]) {
      metal.pipe([item5, 2.33, -.78], [item5, 2.33, .78], .016, {
        color: "#2a2c31"
      });
    }
    if (options.speakers) {
      glow.box(1.9, 1.42, .02, {
        at: [-.75, 1.3, halfWidth - .004],
        color: scaleColor(options.glow ?? "#ff7a2a", .42),
        top: scaleColor(options.glow ?? "#ff7a2a", 1),
        survives: .7,
        team: 1,
        fx: "beat",
        phase: 0,
        seg: 9
      });
      satin.box(2, .07, .1, {
        at: [-.75, 2.04, halfWidth],
        color: scaleColor(color, .6),
        bevel: .02
      });
      satin.box(2, .07, .1, {
        at: [-.75, .56, halfWidth],
        color: scaleColor(color, .6),
        bevel: .02
      });
      gloss.loft([vehicleCrossSection(-2.32, .03, .6, 2.02, 6), vehicleCrossSection(-1.78, .03, .6, 2.02, 6)].map(items2 => items2.map(item9 => [item9[0] - .02, item9[1], item9[2] + halfWidth + .05])), {
        color
      });
      for (const item6 of [-1.35, -.72, -.1]) {
        addSpeaker(court, {
          at: [item6, .6, halfWidth - .18],
          size: [.6, .92, .42],
          accent: options.glow ?? "#ffb060"
        });
      }
      for (const item7 of [-1.2, -.72, -.24]) {
        addSpeaker(court, {
          at: [item7, 1.53, halfWidth - .18],
          size: [.46, .46, .4],
          cones: 1,
          accent: options.glow ?? "#ffb060"
        });
      }
      court.lamps.push({
        at: court.b.world([-.75, 1.4, halfWidth + .7]),
        color: options.glow ?? "#ff7a2a",
        power: 4,
        range: 6
      });
    }
    if (options.hatch) {
      glow.plane(2.1, .86, {
        at: [-.85, 1.55, halfWidth + .004],
        color: scaleColor(options.hatch.light, .6),
        top: scaleColor(options.hatch.light, 1.5),
        survives: .25,
        seg: 9
      });
      satin.box(2.3, .05, .36, {
        at: [-.85, 1.08, halfWidth + .14],
        color: "#c8c2b4",
        bevel: .015
      });
      for (let index = 0; index < 7; index++) {
        satin.box(.12, .2 + index % 3 * .07, .1, {
          at: [-1.7 + index * .28, 1.2 + index % 3 * .035, halfWidth + .03],
          color: ["#c8442c", "#e8c23a", "#3c7a72", "#e9e2d2"][index % 4],
          seg: 9
        });
      }
      const value3 = court.std("cloth");
      const value4 = 10;
      for (let index2 = 0; index2 < value4; index2++) {
        const value5 = -1.95 + index2 / value4 * 2.2;
        const value6 = value5 + .22;
        value3.patch([value5, 1.96, halfWidth + .95], [value6, 1.96, halfWidth + .95], [value6, 2.12, halfWidth], [value5, 2.12, halfWidth], {
          color: options.hatch.canopy[index2 % 2],
          nu: 1,
          nv: 2
        });
        value3.patch([value5, 1.82, halfWidth + .96], [value6, 1.82, halfWidth + .96], [value6, 1.96, halfWidth + .95], [value5, 1.96, halfWidth + .95], {
          color: options.hatch.canopy[index2 % 2],
          nu: 1,
          nv: 1
        });
      }
      for (const item8 of [-1.9, .2]) {
        metal.pipe([item8, 1.3, halfWidth], [item8, 1.97, halfWidth + .9], .012, {
          color: "#8d9298",
          sides: 5
        });
      }
      court.lamps.push({
        at: court.b.world([-.85, 1.75, halfWidth + .6]),
        color: options.hatch.light,
        power: 7,
        range: 7
      });
    }
  });
}
// Place the scooters at Lantern Row with a default lean of 0.12 radians and fold yaw into the rotation once before adding the optional rear box.
function addScooter(court, options = {}) {
  const color = options.color ?? "#c23b2a";
  const gloss = court.std("gloss");
  const metal = court.std("metal");
  const satin = court.std("satin");
  placeProp(court, {
    ...options,
    rot: [options.rot?.[0] ?? .12, (options.rot?.[1] ?? 0) + (options.ry ?? 0), options.rot?.[2] ?? 0],
    ry: 0
  }, () => {
    for (const item of [-.58, .6]) {
      for (const item2 of [1, -1]) {
        addWheel(court, [item, .21, item2 * .02], .21, .1, item2, "#c5cad0", 4);
      }
    }
    gloss.loft([vehicleCrossSection(-.92, .07, .5, .62, 3), vehicleCrossSection(-.85, .13, .38, .7, 3), vehicleCrossSection(-.55, .18, .34, .74, 3.5), vehicleCrossSection(-.2, .17, .26, .7, 3.5), vehicleCrossSection(-.08, .14, .24, .5, 4), vehicleCrossSection(0, .14, .24, .3, 4)], {
      color,
      foot: .3
    });
    gloss.box(.46, .06, .3, {
      at: [.12, .26, 0],
      color,
      bevel: .02
    });
    gloss.tube(smoothPath([[.3, .27, 0], [.4, .4, 0], [.45, .72, 0], [.42, .92, 0]], 10), value => .12 - value * .03, {
      color,
      scale: [1, 1, 1.5],
      sides: 10
    });
    gloss.loft([vehicleCrossSection(.42, .05, .36, .44, 3), vehicleCrossSection(.55, .075, .38, .47, 3), vehicleCrossSection(.74, .07, .3, .42, 3), vehicleCrossSection(.82, .04, .24, .3, 3)], {
      color
    });
    metal.pipe([.6, .21, .07], [.44, .86, .03], .018, {
      color: "#b9bec4",
      sides: 6
    });
    satin.box(.66, .1, .27, {
      at: [-.5, .78, 0],
      color: options.seat ?? "#1b1b20",
      bevel: .045
    });
    gloss.sphere(.1, {
      at: [.45, .98, 0],
      scale: [1, 1, 1.2],
      color,
      sides: 12
    });
    metal.cyl(.062, .062, .02, {
      at: [.54, .98, 0],
      rot: [0, 0, -Math.PI / 2],
      color: "#e6ecef",
      sides: 12
    });
    metal.tube(smoothPath([[.36, 1, .34], [.42, 1.03, .16], [.44, 1.02, 0], [.42, 1.03, -.16], [.36, 1, -.34]], 12), .014, {
      color: "#b9bec4",
      sides: 6
    });
    for (const item3 of [-1, 1]) {
      satin.pipe([.36, 1, item3 * .34], [.33, .99, item3 * .43], .022, {
        color: "#1b1b20",
        sides: 7
      });
      metal.pipe([.42, 1.03, item3 * .18], [.36, 1.24, item3 * .26], .006, {
        color: "#b9bec4",
        sides: 4
      });
      satin.box(.02, .07, .1, {
        at: [.355, 1.27, item3 * .27],
        color: "#1b1b20",
        bevel: .01
      });
    }
    satin.cyl(.05, .05, .34, {
      at: [-.78, .26, .13],
      rot: [0, 0, Math.PI / 2 + .12],
      color: "#8d9298",
      sides: 9
    });
    metal.pipe([-.15, .24, .1], [-.12, 0, .2], .012, {
      color: "#6a6e74",
      sides: 5
    });
    if (options.box) {
      satin.box(.4, .38, .4, {
        at: [-.86, 1.02, 0],
        color: options.box,
        bevel: .03
      });
    }
  });
}

export { addCar, addScooter, addVan }
