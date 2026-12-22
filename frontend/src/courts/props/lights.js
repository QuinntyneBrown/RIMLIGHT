// venue or props. See issues 048.

import { addHalo, addLightCone } from '../shared/hoops.js'
import { blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { hangingCurve, smoothPath } from '../shared/primitives.js'

// Aim the lamp by transforming two points into world space and share a phase between the optional halo and beam even when lamp power is zero.
function addFixture(court, at, options) {
  const world = court.b.world(at);
  const direction = options.dir ?? [0, -1, 0];
  const magnitude = Math.hypot(direction[0], direction[1], direction[2]) || 1;
  const worldAimPoint = court.b.world([at[0] + direction[0] / magnitude, at[1] + direction[1] / magnitude, at[2] + direction[2] / magnitude]);
  const worldDirection = [worldAimPoint[0] - world[0], worldAimPoint[1] - world[1], worldAimPoint[2] - world[2]];
  const angleDegrees = options.angle ?? 62;
  if ((options.power ?? 12) > 0) {
    court.lamps.push({
      at: world,
      color: options.color,
      power: options.power ?? 12,
      range: options.range ?? 11,
      dir: worldDirection,
      angle: angleDegrees,
      soft: .7
    });
  }
  const phase = options.phase ?? court.rng.next();
  if ((options.halo ?? .9) > 0) {
    addHalo(court, at, options.halo ?? .9, options.color, options.haloK ?? .7, {
      fx: options.fx,
      phase,
      survives: options.survives,
      team: options.team
    });
  }
  const beamLength = options.beam ?? 3.2;
  if (beamLength > 0) {
    const ratio = beamLength / magnitude;
    addLightCone(court, {
      at,
      to: [at[0] + direction[0] * ratio, at[1] + direction[1] * ratio, at[2] + direction[2] * ratio],
      r0: options.r0 ?? .14,
      r: options.beamR ?? beamLength * Math.tan(Math.min(48, angleDegrees * .62) * .01745),
      color: options.color,
      intensity: options.beamK ?? .3,
      fx: options.fx,
      phase,
      survives: options.survives,
      team: options.team
    });
  }
}
const tintLamp = (color, intensity) => blendColors(color, "#ffffff", .35).multiplyScalar(intensity);
// Build a tube, cage, bulb or shade in the hanging fixture's transform and synchronize the glowing surface with the attached light.
function addPendantLamp(court, options) {
  const radius = options.r ?? .26;
  const metalColor = options.metal ?? "#2e3336";
  const metal = court.std("metal");
  const glow = court.std("glow");
  const glowEffects = {
    fx: options.fx,
    phase: options.phase ?? court.rng.next(),
    survives: options.survives,
    team: options.team
  };
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    const value = options.style === "tube" ? .1 : radius * .75;
    if (options.drop) {
      metal.pipe([0, value, 0], [0, value + options.drop, 0], options.style === "bulb" ? .007 : .018, {
        color: metalColor,
        sides: 6
      });
    }
    if (options.style === "tube") {
      metal.box(1.3, .07, .16, {
        at: [0, .07, 0],
        color: metalColor,
        bevel: .015
      });
      glow.box(1.2, .035, .05, {
        at: [0, .02, 0],
        color: tintLamp(options.color, 4),
        bevel: .012,
        ...glowEffects
      });
    } else if (options.style === "cage") {
      metal.lathe([[.05, .2], [.09, .16], [.1, .1]], {
        color: metalColor,
        sides: 12
      });
      glow.lathe([[.02, -.12], [.062, -.09], [.072, .02], [.07, .1]], {
        color: tintLamp(options.color, 5),
        sides: 12,
        ...glowEffects
      });
      for (let index = 0; index < 6; index++) {
        const value2 = index * 1.047;
        metal.tube([[Math.sin(value2) * .1, .1, Math.cos(value2) * .1], [Math.sin(value2) * .105, -.06, Math.cos(value2) * .105], [0, -.17, 0]], .005, {
          color: metalColor,
          sides: 4,
          cap: false
        });
      }
    } else {
      if (options.style === "bulb") {
        metal.cyl(.022, .022, .06, {
          at: [0, .05, 0],
          color: metalColor,
          sides: 8
        });
        glow.sphere(.055, {
          color: tintLamp(options.color, 6),
          sides: 10,
          ...glowEffects
        });
      } else {
        metal.lathe([[radius, 0], [radius * 1.03, .012], [radius * .8, radius * .22], [radius * .34, radius * .5], [radius * .24, radius * .82], [.02, radius * .86]], {
          color: metalColor,
          sides: 20
        });
        glow.lathe([[radius * .3, radius * .44], [radius * .78, radius * .2], [radius * .985, .004]], {
          color: tintLamp(options.color, .9),
          sides: 20,
          ...glowEffects
        });
        glow.sphere(radius * .3, {
          at: [0, radius * .2, 0],
          color: tintLamp(options.color, 7),
          sides: 10,
          ...glowEffects
        });
      }
    }
    addFixture(court, [0, options.style === "tube" ? 0 : radius * .1, 0], {
      r0: radius * .8,
      ...options,
      phase: glowEffects.phase
    });
  });
}
// Mount a globe, shade, floodlights or streetlight arms on a pole and use only the head at index floor(heads / 2) to light a flood bank.
function addStreetLamp(court, options) {
  const height = options.h ?? (options.style === "flood" ? 8 : options.style === "globe" ? 3.4 : 6);
  const metalColor = options.metal ?? "#33393d";
  const armLength = options.arm ?? 1.6;
  const metalLayer = court.std("metal");
  const glowLayer = court.std("glow");
  const glowEffects = {
    fx: options.fx,
    phase: options.phase ?? court.rng.next(),
    survives: options.survives,
    team: options.team
  };
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    metalLayer.lathe([[.17, 0], [.17, .04], [.12, .1], [.105, .7], [.085, .78], [.075, .8]], {
      color: metalColor,
      sides: 12,
      foot: .4
    });
    metalLayer.cyl(.07, .05, height - .8, {
      at: [0, .8, 0],
      color: metalColor,
      sides: 10
    });
    const apply = (x, y, z) => {
      metalLayer.tube(smoothPath([[0, y - .9, 0], [0, y - .25, x * .12], [0, y, x * .45], [0, y + .06, x]], 14), .035, {
        color: metalColor,
        sides: 7
      });
      metalLayer.box(.26, .11, .62, {
        at: [0, y + .05, x + z * .28],
        color: metalColor,
        bevel: .04
      });
      glowLayer.box(.18, .03, .42, {
        at: [0, y - .012, x + z * .3],
        color: tintLamp(options.color, 6),
        bevel: .01,
        ...glowEffects
      });
      addFixture(court, [0, y - .05, x + z * .3], {
        power: 20,
        range: 13,
        beam: y * .8,
        ...options,
        phase: glowEffects.phase
      });
    };
    if (options.style === "globe") {
      metalLayer.lathe([[.05, 0], [.13, .05], [.13, .1]], {
        at: [0, height, 0],
        color: metalColor,
        sides: 12
      });
      glowLayer.sphere(.2, {
        at: [0, height + .27, 0],
        color: tintLamp(options.color, 2.6),
        sides: 14,
        ...glowEffects
      });
      addFixture(court, [0, height + .27, 0], {
        power: 8,
        range: 9,
        angle: 170,
        beam: 0,
        halo: 1.3,
        ...options,
        phase: glowEffects.phase
      });
    } else if (options.style === "flood") {
      const value = options.heads ?? 3;
      metalLayer.box(.35 * value + .2, .09, .09, {
        at: [0, height, 0],
        color: metalColor,
        bevel: .01
      });
      for (let index = 0; index < value; index++) {
        const value2 = (index - (value - 1) / 2) * .42;
        court.b.group({
          at: [value2, height + .02, .1],
          rot: [.62, 0, 0]
        }, () => {
          metalLayer.box(.36, .28, .12, {
            color: metalColor,
            bevel: .025
          });
          glowLayer.box(.3, .22, .01, {
            at: [0, 0, .065],
            color: tintLamp(options.color, 7),
            ...glowEffects
          });
          if (index === value >> 1) {
            addFixture(court, [0, 0, .1], {
              power: 26,
              range: 20,
              dir: [0, 0, 1],
              angle: 50,
              halo: 1.7,
              beam: height * .9,
              beamK: .16,
              ...options,
              phase: glowEffects.phase
            });
          }
        });
      }
    } else {
      if (options.style === "shade") {
        metalLayer.tube(smoothPath([[0, height - .5, 0], [0, height + .1, .1], [0, height + .28, armLength * .5], [0, height, armLength]], 14), .026, {
          color: metalColor,
          sides: 7
        });
        addPendantLamp(court, {
          ...options,
          style: "shade",
          at: [0, height - .22, armLength],
          ry: 0,
          rot: undefined,
          scale: 1,
          drop: .02,
          r: .3,
          phase: glowEffects.phase
        });
      } else {
        apply(armLength, height, 1);
        if (options.style === "twin") {
          apply(-armLength, height, -1);
        }
      }
    }
  });
}
// Keep colors and chase phases continuous across sagging cable spans and optionally register a lamp at bulb indices 1, 4, 7 and so on.
function addStringLights(court, options) {
  const glow = court.std("glow");
  const metal = court.std("metal");
  const size = options.size ?? .045;
  let bulb = 0;
  for (let index = 0; index < options.path.length - 1; index++) {
    const value = options.path[index];
    const value2 = options.path[index + 1];
    const distance = Math.hypot(value2[0] - value[0], value2[1] - value[1], value2[2] - value[2]);
    const values = hangingCurve(value, value2, options.sag ?? distance * .06, Math.max(8, Math.round(distance / .7)));
    metal.tube(values, .008, {
      color: options.cable ?? "#1b1b20",
      sides: 4,
      cap: false,
      seg: 9
    });
    const maxValue = Math.max(1, Math.round(distance / (options.gap ?? .55)));
    for (let index2 = 0; index2 < maxValue; index2++) {
      const value3 = (index2 + .5) / maxValue * (values.length - 1);
      const rounded = Math.floor(value3);
      const value4 = value3 - rounded;
      const at = [values[rounded][0] + (values[rounded + 1][0] - values[rounded][0]) * value4, values[rounded][1] + (values[rounded + 1][1] - values[rounded][1]) * value4 - size * 1.6, values[rounded][2] + (values[rounded + 1][2] - values[rounded][2]) * value4];
      const color = options.colors[bulb % options.colors.length];
      const phase = options.fx === "chase" ? bulb / 6 % 1 : court.rng.next();
      const options2 = {
        fx: options.fx,
        phase,
        survives: options.survives,
        team: options.team
      };
      if (options.shape === "lantern") {
        glow.lathe([[size * .45, -size * 1], [size * .85, -size * .62], [size, 0], [size * .85, size * .62], [size * .45, size]], {
          at: [at[0], at[1] - size * .6, at[2]],
          color: tintLamp(color, .7),
          top: tintLamp(color, (options.intensity ?? 1) * 1.7),
          sides: 12,
          ...options2
        });
        metal.cyl(size * .47, size * .47, size * .12, {
          at: [at[0], at[1] + size * .38, at[2]],
          color: "#241a16",
          sides: 8
        });
        metal.cyl(size * .47, size * .47, size * .12, {
          at: [at[0], at[1] - size * 1.68, at[2]],
          color: "#241a16",
          sides: 8
        });
      } else {
        glow.sphere(size, {
          at,
          color: tintLamp(color, (options.intensity ?? 1) * 3.6),
          sides: 6,
          ...options2
        });
        metal.cyl(size * .5, size * .4, size * .9, {
          at: [at[0], at[1] + size * .8, at[2]],
          color: "#1b1b20",
          sides: 5
        });
      }
      if ((options.aura ?? 1) > 0) {
        addHalo(court, at, size * (options.shape === "lantern" ? 3.4 : 6), color, .35 * (options.aura ?? 1), {
          ...options2,
          core: .4
        });
      }
      if ((options.light ?? .7) > 0 && bulb % 3 === 1) {
        court.lamps.push({
          at: court.b.world(at),
          color,
          power: (options.light ?? .7) * 3,
          range: 6,
          bounce: 0
        });
      }
      bulb++;
    }
  }
}
// Repeat the chase effect every six units along the path and place optional lamps at 1.5-unit intervals starting 0.75 units into each segment.
function addLightStrip(court, path, options) {
  const glow = court.std("glow");
  let offset = 0;
  const points = options.closed ? [...path, path[0]] : path;
  for (let index = 0; index < points.length - 1; index++) {
    const point = points[index];
    const point2 = points[index + 1];
    const distance = Math.hypot(point2[0] - point[0], point2[1] - point[1], point2[2] - point[2]);
    const value = options.fx === "chase" ? Math.max(1, Math.round(distance / .35)) : 1;
    for (let index2 = 0; index2 < value; index2++) {
      const apply = value2 => [point[0] + (point2[0] - point[0]) * value2, point[1] + (point2[1] - point[1]) * value2, point[2] + (point2[2] - point[2]) * value2];
      glow.pipe(apply(index2 / value), apply((index2 + 1) / value), options.r ?? .015, {
        color: tintLamp(options.color, options.intensity ?? 2.4),
        sides: 5,
        cap: false,
        seg: 99,
        fx: options.fx,
        phase: options.fx === "chase" ? (offset + index2 / value * distance) / 6 % 1 : 0,
        survives: options.survives,
        team: options.team
      });
    }
    if (options.light) {
      for (let index3 = .75; index3 < distance; index3 += 1.5) {
        const ratio = index3 / distance;
        court.lamps.push({
          at: court.b.world([point[0] + (point2[0] - point[0]) * ratio, point[1] + (point2[1] - point[1]) * ratio, point[2] + (point2[2] - point[2]) * ratio]),
          color: options.color,
          power: options.light,
          range: 5,
          bounce: 0
        });
      }
    }
    offset += distance;
  }
}
// Pair an orange world-space lamp of range eight with a twinkling halo attached to the fire's local position.
const addFireGlow = (court, at, power = 9) => {
  court.lamps.push({
    at: court.b.world(at),
    color: "#ff7a2a",
    power,
    range: 8
  });
  addHalo(court, at, 1.6, scaleColor(newColor("#ff6a1f"), 1), .5, {
    fx: "twinkle",
    survives: .6,
    core: .3
  });
};

export { addFireGlow, addFixture, addLightStrip, addPendantLamp, addStreetLamp, addStringLights }
