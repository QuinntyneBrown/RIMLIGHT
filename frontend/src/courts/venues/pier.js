// venue or props. See issues 054.

import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, CustomBlending, CylinderGeometry, DoubleSide, Euler, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InstancedMesh, InterleavedBufferAttribute, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4 } from 'three'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { addNeon, addScoreboard, addSign, allocateSign, buildCourtFromSpec, distressPaint, environmentPaintText, paintHalftone, paintStarburst } from '../shared/environment.js'
import { addAwning, addSkyline } from '../props/city.js'
import { addFixture } from '../props/lights.js'
import { bakedLightScale, buildInstances, hangingCurve, smoothPath } from '../shared/primitives.js'
import { cssColor, latticeNoiseGLSL, latticeUniforms } from '../../render/geometry.js'
import { teamLights, teamOf } from '../../catalog/rules.js'
import { addBench, addCrate, addStool, addTable, addTrashBin, addUmbrella, fenceLayer } from '../props/props.js'
import { addBurst, addSmoke } from '../shared/hoops.js'
import { addBunting } from '../props/cloth.js'
import { addTerrain } from '../props/land.js'
import { addFlock } from '../props/nature.js'

const pierInk = "#2e1635";
const pierCream = "#f4e3c6";
const pierCoral = "#e8543f";
const pierGold = "#eea22e";
const seaGreen = "#1e8389";
const pierPlum = "#5b2c5c";
const pierLilac = "#a58bc9";
const driftwood = "#a08a72";
const railBrown = "#6b4a3a";
const pierShadow = "#33242c";
const bulbWhite = "#ffcf86";
const pierSkyColors = {
  zenith: "#3d4f9a",
  mid: "#c77e98",
  horizon: "#ffa866",
  away: "#a97cb0",
  haze: "#d98c80"
};
const seaLevel = -3.1;
const stallHalfWidth = 5.9;
const pierRearZ = -9.35;
const stallRearZ = -17.2;
const deckHalfWidth = 20;
const wheelCenter = new Vector3(0, 5.1, -36);
const wheelRadius = 7.6;
const wheelSpeed = .17;
const bulbRows = 12;
// Give each build fresh sun, wheel, wind and team cheer uniforms with all 12 light rows on, zero gust and the bulb chase at its starting phase.
const pierSunUniforms = () => ({
  uSun: {
    value: new Vector3(0, .07, -1).normalize()
  },
  uSunK: {
    value: .35
  },
  uTurn: {
    value: 0
  },
  uRow: {
    value: new Array(bulbRows).fill(1)
  },
  uGust: {
    value: 0
  },
  uRun: {
    value: 0
  },
  uCheer: {
    value: new Vector4(1, 1, 1, 0)
  },
  uCheerT: {
    value: 1e3
  }
});
const pierTimeUniforms = () => ({
  uTime: sharedSceneUniforms.uTime,
  uLightsOut: sharedSceneUniforms.uLightsOut,
  uLightsColor: sharedSceneUniforms.uLightsColor
});
const pierSkyGLSL = `
  uniform vec3 uZen, uMid, uHor, uAway, uSun;
  vec3 pSky( vec3 d ) {
    float e = asin( clamp( d.y, 0.0, 1.0 ) ) * 0.6366, s = dot( normalize( d.xz + vec2( 0.0, 1e-5 ) ), normalize( uSun.xz ) ) * 0.5 + 0.5;
    vec3 c = mix( mix( uAway, uHor, s * s * s ), uMid, smoothstep( 0.0, 0.28, e ) );
    return mix( c, uZen, smoothstep( 0.18, 0.85, e ) );
  }`;
const pierSkyUniforms = uniforms => ({
  uZen: {
    value: newColor(pierSkyColors.zenith)
  },
  uMid: {
    value: newColor(pierSkyColors.mid)
  },
  uHor: {
    value: newColor(pierSkyColors.horizon)
  },
  uAway: {
    value: newColor(pierSkyColors.away)
  },
  uSun: uniforms.uSun
});
function addPrizeEyes(layer, spacing, y, z, radius, sway) {
  for (const item of [-1, 1]) {
    layer.cyl(radius, radius, .012, {
      at: [item * spacing, y, z],
      rot: [Math.PI / 2, 0, 0],
      color: "#fff6e6",
      sides: 8,
      cap: "top",
      sway
    });
    layer.cyl(radius * .55, radius * .55, .012, {
      at: [item * (spacing - radius * .15), y - radius * .12, z + .012],
      rot: [Math.PI / 2, 0, 0],
      color: "#1a1018",
      sides: 6,
      cap: "top",
      sway
    });
  }
  return [spacing, y, z, radius];
}
const plushSquid = (layer, color, sway) => {
  layer.sphere(.17, {
    at: [0, .36, 0],
    color: scaleColor(color, .85),
    top: color,
    sides: 10,
    scale: [1, 1.15, .95],
    sway
  });
  for (let index = 0; index < 6; index++) {
    const value = index / 6 * Math.PI * 2 + .5;
    const apply = (first, second) => [Math.sin(value) * first, second, Math.cos(value) * first];
    layer.tube([apply(.09, .26), apply(.17, .12), apply(.22, .03), apply(.29, .07)], value2 => .05 - .028 * value2, {
      color: index % 2 ? color : scaleColor(color, .82),
      sides: 5,
      cap: false,
      seg: 9,
      sway
    });
  }
  return addPrizeEyes(layer, .062, .38, .155, .048, sway);
};
const plushShell = (layer, color, sway) => {
  layer.sphere(.2, {
    at: [0, .23, 0],
    color: scaleColor(pierCream, .95),
    top: color,
    sides: 11,
    sway
  });
  for (let index = 0; index < 14; index++) {
    const value = 1 - 2 * (index + .5) / 14;
    const value2 = index * 2.4;
    const magnitude = Math.sqrt(1 - value * value);
    const items = [Math.sin(value2) * magnitude, value, Math.cos(value2) * magnitude];
    if (!(items[2] > .75)) {
      layer.pipe([items[0] * .18, .23 + items[1] * .18, items[2] * .18], [items[0] * .275, .23 + items[1] * .275, items[2] * .275], .03, {
        r1: .002,
        color: scaleColor(pierGold, 1.05),
        sides: 4,
        cap: false,
        seg: 9,
        sway
      });
    }
  }
  layer.sphere(.035, {
    at: [0, .2, .2],
    color: pierCoral,
    sides: 6,
    scale: [1.3, .8, .7],
    sway
  });
  return addPrizeEyes(layer, .085, .28, .175, .055, sway);
};
const plushGull = (layer, color, sway) => {
  layer.lathe([[.03, 0], [.15, .05], [.185, .17], [.14, .31], [.1, .36]], {
    color: "#fff7ea",
    sides: 9,
    sway
  });
  layer.sphere(.115, {
    at: [0, .42, .01],
    color: "#fffaf0",
    sides: 9,
    sway
  });
  for (const item of [-1, 1]) {
    layer.sphere(.12, {
      at: [item * .17, .2, -.02],
      rot: [.25, 0, item * .22],
      scale: [.35, 1.15, .8],
      color: scaleColor(color, .9),
      sides: 7,
      sway
    });
  }
  layer.pipe([0, .41, .1], [0, .385, .215], .036, {
    r1: .006,
    color: "#ff9a2c",
    sides: 5,
    seg: 9,
    sway
  });
  return addPrizeEyes(layer, .055, .45, .095, .03, sway);
};
const plushCrab = (layer, color, sway) => {
  layer.sphere(.19, {
    at: [0, .17, 0],
    scale: [1.2, .72, .8],
    color: scaleColor(color, .8),
    top: color,
    sides: 11,
    sway
  });
  for (const item of [-1, 1]) {
    layer.tube([[item * .17, .17, .05], [item * .31, .21, .08], [item * .32, .31, .09]], .032, {
      color,
      sides: 5,
      cap: false,
      seg: 9,
      sway
    });
    layer.sphere(.085, {
      at: [item * .32, .375, .09],
      scale: [.8, 1.1, .6],
      color,
      sides: 7,
      sway
    });
    for (let index = 0; index < 2; index++) {
      layer.tube([[item * .15, .1, -.05 + index * .09], [item * .27, .08, -.08 + index * .13], [item * .3, .01, -.09 + index * .14]], .022, {
        color: scaleColor(color, .8),
        sides: 4,
        cap: false,
        seg: 9,
        sway
      });
    }
    layer.pipe([item * .06, .26, .08], [item * .065, .35, .1], .018, {
      color,
      sides: 4,
      cap: false,
      seg: 9,
      sway
    });
  }
  return addPrizeEyes(layer, .065, .375, .09, .045, sway);
};
const plushFish = (layer, color, sway) => {
  const items = [[-.34, .24, .035], [-.22, .2, .08], [-.05, .19, .165], [.1, .19, .19], [.22, .19, .16], [.29, .18, .06]];
  const length = 9;
  layer.loft(items.map(([item2, item3, item4]) => Array.from({
    length
  }, (first, second) => {
    const value = second / length * Math.PI * 2;
    return [item2, item3 + Math.cos(value) * item4 * .95, Math.sin(value) * item4];
  })), {
    color,
    ry: -.75,
    sway
  });
  for (const item of [-1, 1]) {
    layer.sphere(.1, {
      at: [-.29, .3, -.29 + item * .07 + .02],
      rot: [0, -.75, item * .5],
      scale: [.8, .3, 1.1],
      color: scaleColor(color, .85),
      sides: 7,
      sway
    });
  }
  return addPrizeEyes(layer, .1, .23, .2, .032, sway);
};
const plushJellyfish = (layer, color, sway) => {
  layer.lathe([[.2, .26], [.215, .31], [.18, .41], [.1, .48], [.001, .505]], {
    color,
    top: blendColors(color, "#ffffff", .4),
    sides: 11,
    sway
  });
  layer.lathe([[.001, .3], [.2, .26]], {
    color: scaleColor(color, .7),
    sides: 11,
    sway
  });
  for (let index = 0; index < 7; index++) {
    const value = index / 7 * Math.PI * 2;
    const apply = (first, second) => [Math.sin(value + second * 2) * first, second, Math.cos(value + second * 2) * first];
    layer.tube([apply(.13, .28), apply(.15, .18), apply(.11, .09), apply(.14, 0)], .018, {
      color: index % 2 ? pierCream : scaleColor(color, 1.1),
      sides: 4,
      cap: false,
      seg: 9,
      sway
    });
  }
  return addPrizeEyes(layer, .07, .345, .195, .04, sway);
};
const plushStar = (layer, color, sway) => {
  const value = Array.from({
    length: 10
  }, (first, second) => {
    const value2 = second / 10 * Math.PI * 2 + Math.PI / 2;
    const value3 = second % 2 ? .12 : .27;
    return [Math.cos(value2) * value3, .25 + Math.sin(value2) * value3];
  });
  layer.prism(value, .13, {
    color,
    bevel: .035,
    sway
  });
  return addPrizeEyes(layer, .055, .28, .066, .036, sway);
};
const plushCone = (layer, color, sway) => {
  layer.lathe([[.03, .62], [.09, .5], [.15, .3], [.13, .12], [.06, .02], [.001, 0]].reverse(), {
    color: scaleColor(pierCream, .95),
    top: color,
    sides: 9,
    squash: .9,
    sway
  });
  for (const item of [-1, 1]) {
    layer.prism([[0, 0], [item * .19, -.13], [item * .05, -.12]], .05, {
      at: [item * .1, .3, 0],
      color,
      sway
    });
  }
  layer.prism([[-.13, .7], [0, .6], [.13, .7], [0, .65]], .04, {
    color,
    sway
  });
  layer.box(.12, .03, .03, {
    at: [0, .095, .115],
    color: "#fffaf0",
    sway
  });
  return addPrizeEyes(layer, .07, .17, .125, .034, sway);
};
const prizePatterns = [[plushSquid, [pierCoral, pierLilac, "#ff8f7a"]], [plushShell, [pierGold, "#f7c65a"]], [plushGull, ["#8fa0b8"]], [plushCrab, [pierCoral, "#f0784a"]], [plushFish, [seaGreen, "#4f7fb0"]], [plushJellyfish, [pierLilac, "#e69ac0", "#7fc4c0"]], [plushStar, [pierGold, "#ff9b6a", "#e69ac0"]], [plushCone, ["#6f8fb5", "#8c7fb8"]]];
function addPrize(court, position, kind, color, sway, options = {}) {
  const [prizePattern, prizePattern2] = prizePatterns[(kind % prizePatterns.length + prizePatterns.length) % prizePatterns.length];
  const value = options.hang ? court.std("cloth") : court.std("matte");
  const value2 = newColor(court.rng.pick(prizePattern2));
  court.b.group({
    at: color,
    ry: (options.ry ?? 0) + court.rng.gauss() * .18,
    scale: sway
  }, () => {
    const [value3, value4, value5, value6] = prizePattern(value, value2, options.hang ? .35 : 0);
    const value7 = court.rng.next();
    for (const item of [-1, 1]) {
      position.eye([item * value3, value4, value5 + .04], value6 * sway * 1.1, value7);
    }
    if (options.hang) {
      value.pipe([0, .5, 0], [0, .85 / sway, 0], .006 / sway, {
        color: pierInk,
        sides: 3,
        cap: false,
        seg: 9
      });
    }
  });
}
const stallZ = -12.55;
const stallDepth = 2.7;
const stallStep = .34;
const counterHeight = 1.32;
const awningHeight = 3.25;
// Follow one parabolic arch for the sign outline, the painted decal with optional subtitle and the upper run of row 3 chase bulbs.
function stallFascia(court, lightBatch, position, width, height, sign) {
  const edgeDrop = height * .34;
  const archHeightAt = value2 => height - edgeDrop * (2 * value2 / width) ** 2;
  const archSegments = 14;
  const outline = [[-width / 2, 0], [width / 2, 0]];
  for (let index = 0; index <= archSegments; index++) {
    const value = width / 2 - index / archSegments * width;
    outline.push([value, archHeightAt(value)]);
  }
  const decal = allocateSign(court, {
    size: [width, height],
    kind: "decal",
    ppm: 165,
    draw(drawing, y, z) {
      const apply = value3 => {
        drawing.beginPath();
        drawing.moveTo(value3, z - value3);
        for (let index2 = 0; index2 <= 24; index2++) {
          const value4 = value3 + index2 / 24 * (y - 2 * value3);
          drawing.lineTo(value4, z - archHeightAt(value4 / 100 - width / 2) * 100 + value3);
        }
        drawing.lineTo(y - value3, z - value3);
        drawing.closePath();
      };
      apply(0);
      drawing.fillStyle = canvasColor(sign.edge);
      drawing.fill();
      apply(9);
      drawing.fillStyle = canvasColor(sign.bg);
      drawing.fill();
      drawing.save();
      apply(9);
      drawing.clip();
      drawing.globalAlpha = .16;
      paintStarburst(drawing, y / 2, z * 1.15, y * .8, 22, sign.fg);
      drawing.globalAlpha = 1;
      drawing.restore();
      const value2 = sign.sub ? z * .42 : z * .5;
      environmentPaintText(drawing, sign.text, y / 2, z * (sign.sub ? .45 : .53), y * .8, value2, {
        color: sign.fg,
        width: "condensed",
        shadow: {
          x: 4,
          y: 5,
          color: pierInk
        }
      });
      if (sign.sub) {
        environmentPaintText(drawing, sign.sub, y / 2, z * .755, y * .7, z * .115, {
          color: sign.edge,
          width: "expanded"
        });
      }
    }
  });
  court.b.group({
    at: position
  }, () => {
    court.std("satin").prism(outline, .1, {
      color: scaleColor(sign.edge, .55),
      bevel: .015
    });
    decal.layer.plane(width, height, {
      at: [0, height / 2, .062],
      rect: decal.rect
    });
    const rounded = Math.round(width / .27);
    for (let index2 = 0; index2 <= rounded; index2++) {
      const value2 = -width / 2 + .05 + index2 / rounded * (width - .1);
      lightBatch.bulb([value2, archHeightAt(value2) - .045, .12], .05, bulbWhite, 3, {
        chase: index2 / rounded * 3 % 1
      });
    }
    for (let index3 = 1; index3 < rounded; index3++) {
      lightBatch.bulb([-width / 2 + .05 + index3 / rounded * (width - .1), .045, .12], .05, bulbWhite, 3, {
        chase: index3 / rounded * 3 % 1
      });
    }
  });
}
const canvasColor = color => {
  const color2 = newColor(color).convertLinearToSRGB();
  return `rgb(${Math.round(color2.r * 255)},${Math.round(color2.g * 255)},${Math.round(color2.b * 255)})`;
};
function buildKiosk(court, bulbs, stall) {
  const value = court.std("wood");
  const value2 = court.std("satin");
  const value3 = court.std("cloth");
  const ratio = stall.w / 2;
  court.b.group({
    at: [stall.x, 0, stallZ]
  }, () => {
    value.box(stall.w + .3, stallStep, stallDepth + .3, {
      at: [0, stallStep / 2, -stallDepth / 2],
      color: scaleColor(railBrown, .9),
      bevel: .02
    });
    value.box(stall.w, awningHeight - stallStep, .08, {
      at: [0, (awningHeight + stallStep) / 2, -stallDepth],
      color: scaleColor(stall.wall, .8)
    });
    for (const item of [-1, 1]) {
      value.box(.08, awningHeight - stallStep, stallDepth, {
        at: [item * ratio, (awningHeight + stallStep) / 2, -stallDepth / 2],
        color: scaleColor(stall.wall, .95)
      });
      for (let index = 0; index < 9; index++) {
        value2.cyl(.095, .095, (awningHeight - stallStep) / 9, {
          at: [item * (ratio + .02), stallStep + (awningHeight - stallStep) * index / 9, .02],
          color: index % 2 ? pierCream : stall.trim,
          sides: 9,
          cap: "none"
        });
      }
      value2.sphere(.13, {
        at: [item * (ratio + .02), awningHeight + .08, .02],
        color: stall.trim,
        sides: 9
      });
    }
    value.box(stall.w, counterHeight - stallStep, .08, {
      at: [0, (counterHeight + stallStep) / 2, -.06],
      color: stall.wall
    });
    for (let index2 = 0; index2 < 4; index2++) {
      value2.box(stall.w / 4 - .22, .5, .03, {
        at: [-ratio + (index2 + .5) * (stall.w / 4), .84, 0],
        color: index2 % 2 ? stall.trim : pierCream,
        bevel: .012
      });
    }
    value2.box(stall.w + .1, .07, .5, {
      at: [0, counterHeight + .02, .02],
      color: scaleColor(pierCream, .95),
      bevel: .02
    });
    value2.box(stall.w + .24, .16, .14, {
      at: [0, awningHeight - .02, .02],
      color: stall.trim,
      bevel: .02
    });
    addAwning(court, {
      at: [0, awningHeight - .12, .08],
      w: stall.w + .1,
      d: 1,
      drop: .42,
      colors: [stall.stripes[0], stall.stripes[1]],
      stripes: Math.round(stall.w / .34) | 1
    });
    kioskRoof(stall, value3, value2);
    stallFascia(court, bulbs, [0, awningHeight + .12, .14], stall.w * .94, 1, stall.sign);
    for (const item2 of [-ratio * .55, ratio * .55]) {
      addFixture(court, [item2, awningHeight - .35, -.75], {
        color: "#ffc27a",
        power: 17,
        range: 6.5,
        angle: 80,
        beam: 0,
        halo: .7,
        haloK: .35,
        dir: [0, -1, -.35]
      });
    }
    const rounded = Math.round(stall.w / .5);
    for (let index3 = 0; index3 < rounded; index3++) {
      bulbs.bulb([-ratio + (index3 + .5) * (stall.w / rounded), awningHeight - .4, -.3], .055, bulbWhite, 3);
    }
    stall.goods(court, stall.w, bulbs);
  });
}
function kioskRoof(stall, roof, trim) {
  const value = stall.w / 2 + .12;
  const value2 = .1;
  const value3 = -stallDepth - .1;
  const ratio = (value2 + value3) / 2;
  if (stall.roof === "tent") {
    const items = [0, awningHeight + 2.15, ratio];
    const value4 = 5;
    const value5 = Math.round(stall.w / .42) | 1;
    const apply = (x, y, z) => {
      for (let index3 = 0; index3 < z; index3++) {
        const apply3 = (first, second) => {
          const value12 = second * second * .35 + second * .65;
          return [(x[0] + (y[0] - x[0]) * first) * (1 - second) + items[0] * second, awningHeight + (items[1] - awningHeight) * value12, (x[2] + (y[2] - x[2]) * first) * (1 - second) + items[2] * second];
        };
        for (let index4 = 0; index4 < value4; index4++) {
          roof.patch(apply3(index3 / z, index4 / value4), apply3((index3 + 1) / z, index4 / value4), apply3((index3 + 1) / z, (index4 + 1) / value4), apply3(index3 / z, (index4 + 1) / value4), {
            color: stall.stripes[index3 % 2],
            nu: 1,
            nv: 1
          });
        }
      }
    };
    apply([-value, 0, value2], [value, 0, value2], value5);
    apply([value, 0, value2], [value, 0, value3], 7);
    apply([-value, 0, value3], [-value, 0, value2], 7);
    trim.sphere(.12, {
      at: [0, items[1] + .05, ratio],
      color: pierGold,
      sides: 10
    });
    trim.pipe([0, items[1], ratio], [0, items[1] + .95, ratio], .018, {
      color: pierCream,
      sides: 5
    });
    roof.begin({
      color: stall.trim,
      sway: value12 => Math.min(1, Math.max(0, value12 * 1.3))
    }, 0, 1);
    const value6 = roof.v(.01, items[1] + .92, ratio, 0, 0, 1);
    const value7 = roof.v(.01, items[1] + .58, ratio, 0, 0, 1);
    const value8 = roof.v(.62, items[1] + .75, ratio, 0, 0, 1);
    roof.tri(value6, value7, value8);
    roof.end();
  } else if (stall.roof === "vault") {
    const apply2 = (first, second) => {
      const value12 = Math.PI * (1 - first / 12);
      return [Math.cos(value12) * value, awningHeight + Math.sin(value12) * 1.35, second];
    };
    for (let index = 0; index < 12; index++) {
      roof.patch(apply2(index, value2), apply2(index + 1, value2), apply2(index + 1, value3), apply2(index, value3), {
        color: stall.stripes[index % 2],
        nu: 1,
        nv: 2
      });
    }
    trim.prism([...Array.from({
      length: 13
    }, (first, second) => {
      const value12 = apply2(second, 0);
      return [value12[0] * .97, value12[1] - .04];
    })], .06, {
      at: [0, 0, value2 - .08],
      color: scaleColor(stall.wall, .9)
    });
  } else {
    const value9 = awningHeight + 1.35;
    for (const item of [-1, 1]) {
      for (let index2 = 0; index2 < 6; index2++) {
        const value10 = value2 + (value3 - value2) * index2 / 6;
        const value11 = value2 + (value3 - value2) * (index2 + 1) / 6;
        if (item > 0) {
          roof.patch([value, awningHeight, value10], [value, awningHeight, value11], [0, value9, value11], [0, value9, value10], {
            color: stall.stripes[index2 % 2],
            nu: 1,
            nv: 2
          });
        } else {
          roof.patch([-value, awningHeight, value11], [-value, awningHeight, value10], [0, value9, value10], [0, value9, value11], {
            color: stall.stripes[index2 % 2],
            nu: 1,
            nv: 2
          });
        }
      }
    }
    trim.prism([[-value * .98, awningHeight - .02], [value * .98, awningHeight - .02], [0, value9 - .04]], .06, {
      at: [0, 0, value2 - .08],
      color: stall.wall
    });
    trim.beam([-value - .05, awningHeight, value2], [0, value9 + .04, value2], .1, .1, {
      color: stall.trim
    });
    trim.beam([value + .05, awningHeight, value2], [0, value9 + .04, value2], .1, .1, {
      color: stall.trim
    });
  }
}
const paintMarquee = (text, color) => (x, y, z) => {
  const value = x.std("wood");
  const ratio = y / 2;
  let text2 = text;
  for (const [item, item2, item3] of [[1.42, 1, .5], [2.02, 1, .5], [2.6, .85, .44]]) {
    value.box(y - .2, .04, .4, {
      at: [0, item, -stallDepth + .26],
      color: scaleColor(pierCream, .75)
    });
    const rounded = Math.floor((y - .5) / item3);
    for (let index = 0; index < rounded; index++) {
      addPrize(x, z, text2++, [-(rounded - 1) * item3 * .5 + index * item3, item + .02, -stallDepth + .3], item2);
    }
  }
  const rounded2 = Math.floor((y - .3) / .62);
  for (let index2 = 0; index2 < rounded2; index2++) {
    addPrize(x, z, text2++ * 3, [-(rounded2 - 1) * .31 + index2 * .62, 2.02 + index2 % 2 * .1, .02], 1.05, {
      hang: true
    });
  }
  for (const item4 of [-1, 1]) {
    addPrize(x, z, color + (item4 > 0 ? 1 : 0), [item4 * (ratio - .55), counterHeight + .05, -.05], 1.75, {
      ry: -item4 * .25
    });
  }
};
function addCakeDisplay(court, width) {
  const value = court.std("gloss");
  const value2 = court.std("matte");
  const ratio = width / 2;
  for (let index = 0; index < 9; index++) {
    const value3 = -ratio + .45 + index * ((width - .9) / 8);
    const top = index % 3 === 1 ? "#bfe0e8" : index % 3 ? "#ff9fc0" : "#ffd0a8";
    value2.pipe([value3, 1.4, -.35], [value3, 1.78, -.35], .014, {
      color: pierCream,
      sides: 4
    });
    for (const [item, item2, item3] of [[0, 1.98, .17], [.09, 1.9, .13], [-.09, 1.91, .13], [.02, 2.12, .12]]) {
      value2.sphere(item3, {
        at: [value3 + item, item2, -.35],
        color: scaleColor(top, .85),
        top,
        sides: 7
      });
    }
  }
  for (const item4 of [-ratio * .5, ratio * .45]) {
    value.lathe([[.32, 0], [.42, .12], [.44, .34], [.4, .42], [.36, .4]], {
      at: [item4, 1.38, -1.4],
      color: "#c8703a",
      sides: 14
    });
    value2.sphere(.36, {
      at: [item4, 1.8, -1.4],
      color: "#ffb6cd",
      sides: 10,
      scale: [1, .75, 1]
    });
  }
  addSign(court, {
    at: [0, 2.25, -stallDepth + .06],
    size: [width - .5, 1.5],
    ppm: 130,
    draw(drawing, y, z) {
      drawing.fillStyle = canvasColor(scaleColor(pierPlum, .9));
      drawing.fillRect(0, 0, y, z);
      drawing.globalAlpha = .5;
      paintHalftone(drawing, 0, 0, y, z, "#a0486a", 12, .1, .8);
      drawing.globalAlpha = 1;
      [["FUNNEL CAKE", "4"], ["SEA FOAM", "3"], ["SALT TAFFY", "2"], ["BRAIN FREEZE", "5"]].forEach(([item5, item6], index2) => {
        environmentPaintText(drawing, item5, y * .36, z * (.16 + index2 * .225), y * .52, z * .13, {
          color: pierCream,
          width: "condensed"
        });
        environmentPaintText(drawing, item6, y * .86, z * (.16 + index2 * .225), y * .1, z * .14, {
          color: pierGold
        });
      });
    }
  });
}
function addArcadeCabinet(court, width) {
  const value = court.std("satin");
  const value2 = 4;
  const items = ["HIGH TIDE", "TILT!", "GULL RUN", "DEEP 9"];
  const items2 = [[pierCoral, pierGold], ["#3fd0c8", pierLilac], [pierGold, pierCoral], ["#ff7ab0", "#3fd0c8"]];
  for (let index = 0; index < value2; index++) {
    const value3 = -width / 2 + .72 + index * ((width - 1.44) / (value2 - 1));
    court.b.group({
      at: [value3, stallStep, -1.55]
    }, () => {
      for (const item of [-.3, .3]) {
        for (const item2 of [-.5, .55]) {
          value.pipe([item, 0, item2], [item * .95, .75, item2 * .96], .025, {
            color: "#b9a58c",
            sides: 5
          });
        }
      }
      value.prism([[.62, .7], [.62, .98], [-.62, 1.2], [-.62, .7]], .72, {
        ry: -Math.PI / 2,
        color: scaleColor(items2[index][0], .6),
        bevel: .02
      });
      value.box(.82, .86, .26, {
        at: [0, 1.68, -.62],
        color: pierInk,
        bevel: .02
      });
      addSign(court, {
        at: [0, 1.7, -.48],
        size: [.72, .72],
        kind: "light",
        ppm: 170,
        intensity: 1.9,
        survives: index === 1 ? .7 : .05,
        team: 1,
        fx: index === 1 ? "flicker" : "steady",
        draw(drawing, y, z) {
          const [value4, value5] = items2[index];
          const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
          linearGradient.addColorStop(0, canvasColor(blendColors(value4, pierInk, .1)));
          linearGradient.addColorStop(1, canvasColor(scaleColor(value5, .5)));
          drawing.fillStyle = linearGradient;
          drawing.fillRect(0, 0, y, z);
          drawing.globalAlpha = .4;
          paintStarburst(drawing, y / 2, z * .62, y, 14, value5, index);
          drawing.globalAlpha = 1;
          drawing.fillStyle = canvasColor(pierCream);
          drawing.beginPath();
          drawing.arc(y / 2, z * .62, y * .17, 0, 7);
          drawing.fill();
          drawing.fillStyle = canvasColor(pierInk);
          drawing.beginPath();
          drawing.arc(y / 2 - 6, z * .6, 4, 0, 7);
          drawing.arc(y / 2 + 6, z * .6, 4, 0, 7);
          drawing.fill();
          environmentPaintText(drawing, items[index], y / 2, z * .22, y * .84, z * .22, {
            color: pierCream,
            stroke: {
              color: pierInk,
              width: 3
            },
            width: "condensed"
          });
        }
      });
      court.lamps.push({
        at: court.b.world([0, 1.6, -.1]),
        color: items2[index][0],
        power: 5,
        range: 3.2
      });
    });
  }
  addNeon(court, {
    at: [0, 2.83, -stallDepth + .1],
    text: "INSERT COIN",
    size: .24,
    color: "#5fe0d8",
    intensity: 2,
    survives: .6,
    team: 1,
    flicker: [7],
    light: .6
  });
}
function addCarnivalGame(court, width) {
  const value = court.std("matte");
  const value2 = court.std("cloth");
  for (const item of [-1, 1]) {
    for (let index = 0; index < 4; index++) {
      const value3 = item * (width / 2 - .12 - index * .24);
      value2.patch([value3 - .13, stallStep + .9, -.2], [value3 + .13, stallStep + .9, -.2 + .05 * (index % 2)], [value3 + .13 - item * .1 * index, awningHeight - .2, -.2], [value3 - .13 - item * .1 * index, awningHeight - .2, -.2], {
        color: index % 2 ? pierPlum : scaleColor(pierPlum, 1.5),
        nv: 4,
        nu: 1,
        sway: (first, second) => Math.max(0, (awningHeight - .4 - second) * .16)
      });
    }
  }
  value.cyl(.52, .62, .08, {
    at: [0, counterHeight + .05, -.55],
    color: pierPlum,
    sides: 16
  });
  court.std("glow").sphere(.24, {
    at: [0, counterHeight + .4, -.45],
    color: newColor("#bfa0ff").multiplyScalar(1.5),
    top: newColor("#ffe6ff").multiplyScalar(1.6),
    sides: 14,
    fx: "twinkle",
    survives: .9,
    team: 1
  });
  value.lathe([[.2, 0], [.13, .08], [.15, .15]], {
    at: [0, counterHeight + .06, -.45],
    color: pierGold,
    sides: 10
  });
  court.lamps.push({
    at: court.b.world([0, counterHeight + .6, -.2]),
    color: "#c79bff",
    power: 9,
    range: 4
  });
  addSign(court, {
    at: [0, 2.35, -stallDepth + .06],
    size: [width - .4, 1.7],
    ppm: 110,
    draw(drawing, y, z) {
      drawing.fillStyle = canvasColor(scaleColor("#3a2358", 1));
      drawing.fillRect(0, 0, y, z);
      drawing.globalAlpha = .5;
      paintStarburst(drawing, y / 2, z / 2, y, 26, "#7a4aa0");
      drawing.globalAlpha = 1;
      drawing.strokeStyle = canvasColor(pierGold);
      drawing.lineWidth = 5;
      drawing.beginPath();
      drawing.moveTo(y * .2, z / 2);
      drawing.quadraticCurveTo(y / 2, z * .04, y * .8, z / 2);
      drawing.quadraticCurveTo(y / 2, z * .96, y * .2, z / 2);
      drawing.stroke();
      for (let index2 = 10; index2 < 46; index2 += 9) {
        drawing.beginPath();
        drawing.arc(y / 2, z / 2, index2, index2 * .2, index2 * .2 + 5);
        drawing.stroke();
      }
      for (let index3 = 0; index3 < 12; index3++) {
        const value4 = index3 / 12 * 6.283;
        drawing.beginPath();
        drawing.arc(y / 2 + Math.cos(value4) * y * .42, z / 2 + Math.sin(value4) * z * .42, 3.5, 0, 7);
        drawing.fillStyle = canvasColor(pierCream);
        drawing.fill();
      }
    }
  });
}
function addChipSign(court, width) {
  const value = court.std("satin");
  const value2 = court.std("matte");
  for (let index = 0; index < 6; index++) {
    const value3 = -width / 2 + .5 + index * ((width - 1) / 5);
    value2.lathe([[.01, 0], [.13, .34]], {
      at: [value3, counterHeight + .06, -.05],
      color: index % 2 ? pierCoral : pierCream,
      sides: 9
    });
    for (let index2 = 0; index2 < 6; index2++) {
      value2.box(.028, .2, .028, {
        at: [value3 + Math.cos(index2 * 1.05) * .06, counterHeight + .44, -.05 + Math.sin(index2 * 1.05) * .06],
        rot: [Math.sin(index2) * .25, 0, Math.cos(index2 * 2) * .25],
        color: "#ffce6a"
      });
    }
  }
  value.box(width * .7, .5, .7, {
    at: [0, counterHeight + .1, -1.7],
    color: "#b9b4ad",
    bevel: .03
  });
  addSign(court, {
    at: [0, 2.35, -stallDepth + .06],
    size: [width - .4, 1.3],
    ppm: 110,
    draw(drawing, y, z) {
      drawing.fillStyle = canvasColor(seaGreen);
      drawing.fillRect(0, 0, y, z);
      drawing.fillStyle = canvasColor(pierCream);
      drawing.globalAlpha = .12;
      for (let index3 = 0; index3 < 9; index3++) {
        drawing.fillRect(index3 * y / 9, 0, y / 18, z);
      }
      drawing.globalAlpha = 1;
      environmentPaintText(drawing, "CHIPS", y / 2, z * .32, y * .7, z * .4, {
        color: pierCream,
        shadow: {
          x: 4,
          y: 4,
          color: pierInk
        }
      });
      environmentPaintText(drawing, "GUARD THEM FROM ABOVE", y / 2, z * .76, y * .84, z * .14, {
        color: pierGold,
        width: "condensed"
      });
    }
  });
}
// Place three stalls on each side of the steps in a fixed order so each sign stays paired with its goods and the random prize colors repeat for the same seed.
function buildArcade(court, bulbs) {
  buildKiosk(court, bulbs, {
    x: 10.35,
    w: 4.5,
    wall: seaGreen,
    trim: pierCoral,
    stripes: [pierCoral, pierCream],
    roof: "tent",
    sign: {
      text: "LUCKY LIMPET",
      sub: "EVERY HOOP A PRIZE  ALMOST",
      bg: scaleColor(pierCoral, .85),
      fg: pierCream,
      edge: pierGold
    },
    goods: paintMarquee(0, 0)
  });
  buildKiosk(court, bulbs, {
    x: 14.75,
    w: 3.7,
    wall: "#c98aa8",
    trim: seaGreen,
    stripes: ["#e9a5bb", pierCream],
    roof: "vault",
    sign: {
      text: "SUGAR SQUALL",
      bg: scaleColor(pierPlum, 1.1),
      fg: "#ffd2dc",
      edge: "#ffb0c6"
    },
    goods: addCakeDisplay
  });
  buildKiosk(court, bulbs, {
    x: 18.35,
    w: 3.2,
    wall: pierGold,
    trim: pierPlum,
    stripes: [seaGreen, pierCream],
    roof: "gable",
    sign: {
      text: "KRAKEN KNOCKDOWN",
      bg: scaleColor(seaGreen, .8),
      fg: pierCream,
      edge: pierCoral
    },
    goods: paintMarquee(3, 3)
  });
  buildKiosk(court, bulbs, {
    x: -10.5,
    w: 5,
    wall: scaleColor(pierPlum, 1.15),
    trim: pierGold,
    stripes: [pierGold, pierCream],
    roof: "gable",
    sign: {
      text: "THE TILT ROOM",
      sub: "NINE BALLS  NO REFUNDS",
      bg: scaleColor(pierInk, 1.5),
      fg: pierGold,
      edge: pierCoral
    },
    goods: addArcadeCabinet
  });
  buildKiosk(court, bulbs, {
    x: -15.05,
    w: 3.4,
    wall: scaleColor(pierLilac, .8),
    trim: pierGold,
    stripes: [scaleColor(pierPlum, 1.5), pierLilac],
    roof: "tent",
    sign: {
      text: "MADAME UNDERTOW",
      sub: "KNOWS YOUR NEXT SHOT",
      bg: scaleColor(pierPlum, .9),
      fg: "#ffe2a8",
      edge: pierLilac
    },
    goods: addCarnivalGame
  });
  buildKiosk(court, bulbs, {
    x: -18.5,
    w: 2.9,
    wall: pierCream,
    trim: seaGreen,
    stripes: [seaGreen, pierCream],
    roof: "vault",
    sign: {
      text: "SALT & GRINNEGAR",
      bg: scaleColor(seaGreen, .85),
      fg: pierCream,
      edge: pierGold
    },
    goods: addChipSign
  });
}
const bulbTypes = {
  hang: 0,
  wheel: 1,
  cable: 2,
  eye: 3
};
const bulbStride = 16;
const bulbScale = 6;
// Pack 16 floats per bulb, cable segment or prize eye into one buffer and keep wheel bulbs relative to the hub so the shader can rotate them while gusts sway slack cables.
class PierBulbs {
  constructor(court, uniforms) {
    this.c = court;
    this.live = uniforms;
  }
  data = [];
  bulb(position, radius, color, rowIndex, options = {}) {
    const instancePosition = options.wheel ? position : this.c.b.world(position);
    const bulbColor = newColor(color);
    this.data.push(instancePosition[0], instancePosition[1], instancePosition[2], radius, 0, 0, 0, 0, bulbColor.r, bulbColor.g, bulbColor.b, rowIndex + .02 + this.c.rng.next() * .96, options.wheel ? bulbTypes.wheel : bulbTypes.hang, options.survives ?? 0, options.chase ?? -1, options.slack ?? 0);
  }
  eye(position, radius, blinkSeed) {
    const worldPosition = this.c.b.world(position);
    this.data.push(worldPosition[0], worldPosition[1], worldPosition[2], radius, 0, 0, 0, 0, 1, 1, 1, Math.min(.99, blinkSeed), bulbTypes.eye, 0, 0, 0);
  }
  cable(start, end, halfWidth, startSlack = 0, endSlack = 0, color = pierShadow) {
    const worldStart = this.c.b.world(start);
    const worldEnd = this.c.b.world(end);
    const cableColor = newColor(color);
    this.data.push(worldStart[0], worldStart[1], worldStart[2], halfWidth, worldEnd[0], worldEnd[1], worldEnd[2], endSlack, cableColor.r, cableColor.g, cableColor.b, 0, bulbTypes.cable, 0, 0, startSlack);
  }
  string(anchors, options) {
    const colors = options.colors ?? [bulbWhite];
    const bulbRadius = options.size ?? .062;
    const slack = options.slack ?? 1;
    let bulbIndex = 0;
    for (let index = 0; index < anchors.length - 1; index++) {
      const [items, items2] = [anchors[index], anchors[index + 1]];
      const distance = Math.hypot(items2[0] - items[0], items2[1] - items[1], items2[2] - items[2]);
      const values = hangingCurve(items, items2, options.sag ?? distance * .07, Math.max(6, Math.round(distance / .9)));
      const value = values.length - 1;
      const apply = value3 => slack * Math.sin(Math.PI * value3);
      for (let index2 = 0; index2 < value; index2++) {
        this.cable(values[index2], values[index2 + 1], options.cable ?? .011, apply(index2 / value), apply((index2 + 1) / value));
      }
      const maxValue = Math.max(1, Math.round(distance / (options.gap ?? .62)));
      for (let index3 = 0; index3 < maxValue; index3++) {
        const ratio = (index3 + .5) / maxValue;
        const minValue = Math.min(value - 1, Math.floor(ratio * value));
        const value2 = ratio * value - minValue;
        const items3 = [values[minValue][0] + (values[minValue + 1][0] - values[minValue][0]) * value2, values[minValue][1] + (values[minValue + 1][1] - values[minValue][1]) * value2 - bulbRadius * 1.5, values[minValue][2] + (values[minValue + 1][2] - values[minValue][2]) * value2];
        const color = colors[bulbIndex % colors.length];
        this.bulb(items3, bulbRadius, color, options.row, {
          slack: apply(ratio)
        });
        if (options.light && bulbIndex % options.light === 0) {
          this.c.lamps.push({
            at: this.c.b.world(items3),
            color,
            power: options.power ?? 3,
            range: 7,
            bounce: 0
          });
        }
        bulbIndex++;
      }
    }
  }
  finish() {
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const instanceBuffer = new InstancedInterleavedBuffer(new Float32Array(this.data), bulbStride);
    ["aA", "aB", "aC", "aD"].forEach((item, index) => geometry.setAttribute(item, new InterleavedBufferAttribute(instanceBuffer, 4, index * 4)));
    geometry.instanceCount = this.data.length / bulbStride;
    const material = new ShaderMaterial({
      name: "pier-bulbs",
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        ...latticeUniforms,
        ...pierTimeUniforms(),
        uRow: this.live.uRow,
        uTurn: this.live.uTurn,
        uGust: this.live.uGust,
        uRun: this.live.uRun,
        uCheer: this.live.uCheer,
        uCheerT: this.live.uCheerT,
        uHub: {
          value: wheelCenter
        },
        uFogC: {
          value: newColor(this.c.look.fog.color)
        }
      },
      vertexShader: `
        attribute vec4 aA, aB, aC, aD; uniform float uTime, uTurn, uGust, uRun, uCheerT, uLightsOut, uRow[ ${bulbRows} ]; uniform vec3 uHub, uLightsColor; uniform vec4 uCheer;
        varying vec3 vQ; varying vec4 vC; varying vec2 vK;
        ${latticeNoiseGLSL}
        vec3 pWind( vec3 p, float k ) {
          float t = uTime * 1.2; return k * ( 0.075 + 0.20 * uGust ) * vec3( sin( t + p.x * 0.35 + p.z * 0.2 ) * 0.7, 0.35 * sin( t * 1.9 + p.x * 0.9 ), cos( t * 0.83 + p.x * 0.21 + p.z * 0.3 ) );
        }
        void main() {
          float row = floor( aC.w ), seed = fract( aC.w ); vec3 a = aA.xyz + pWind( aA.xyz, aD.w );
          if ( aD.x > 2.5 ) {
            float open = smoothstep( seed * 0.6, seed * 0.6 + 0.3, uLightsOut ) * step( 0.004, uLightsOut ), lid = abs( fract( uTime * ( 0.10 + 0.07 * fract( seed * 9.7 ) ) + seed * 13.0 ) - 0.5 );
            vec4 v = viewMatrix * vec4( a, 1.0 ); float d = -v.z; v.xyz *= 1.0 - min( 0.1, 0.12 / d ); v.xy += position.xy * max( aA.w, d * 0.0015 ) * 3.0 * open;
            vQ = vec3( position.xy * 3.0, 3.0 ); vC = vec4( mix( uLightsColor, vec3( 1.0 ), 0.3 ) * open, 1.0 ); vK = vec2( smoothstep( 0.006, 0.016, lid ), d ); gl_Position = projectionMatrix * v; return;
          }
          if ( aD.x > 1.5 ) {
            // Cable: a ribbon that always faces the eye and never gets thinner than a pixel.
            vec3 b = aB.xyz + pWind( aB.xyz, aB.w ); float t = position.y * 0.5 + 0.5; vec4 va = viewMatrix * vec4( a, 1.0 ), vb = viewMatrix * vec4( b, 1.0 ), v = mix( va, vb, t );
            vec2 d = vb.xy / vb.z - va.xy / va.z; d = normalize( d + vec2( 1e-6, 0.0 ) ); float w = max( aA.w, -v.z * 0.00085 );
            v.xy += vec2( -d.y, d.x ) * position.x * w; vQ = vec3( position.x, 0.0, -1.0 ); vC = vec4( aC.rgb * mix( 1.0, 0.12, uLightsOut ), min( 1.0, aA.w / w * 1.6 ) ); vK = vec2( 0.0, -v.z );
            gl_Position = projectionMatrix * v; return;
          }
          float cheer = 0.0;
          if ( aD.x > 0.5 ) {
            float s = sin( uTurn ), k = cos( uTurn ), up = aA.x * s + aA.y * k; a = uHub + vec3( aA.x * k - aA.y * s, up, aA.z );
            // The colour of a team climbs both sides from the jetty and meets at the top.
            float e = uCheerT * 1.9 - 0.5 - up / ${(2 * wheelRadius).toFixed(1)}; cheer = uCheer.w * smoothstep( 0.0, 0.08, e ) * exp( -0.9 * max( e - 0.4, 0.0 ) );
          }
          float lvl = uRow[ int( row ) ] * ( 0.96 + 0.04 * sin( uTime * 31.0 + seed * 90.0 ) );
          if ( aD.z >= 0.0 ) lvl *= 0.30 + 0.80 * smoothstep( 0.45, 0.60, 1.0 - abs( fract( aD.z - uRun ) - 0.5 ) * 2.0 );
          vec4 v = viewMatrix * vec4( a, 1.0 ); float d = -v.z, r = max( aA.w, d * 0.0011 ) * ( 1.0 + 0.8 * cheer + 0.45 * clamp( lvl - 1.0, 0.0, 1.5 ) );
          // What survives is a spark: weak, uneven, in the owner's colour.
          float spark = aD.y * ( 0.25 + 0.75 * pow( kNoise( vec2( uTime * 2.3 + seed * 60.0, seed * 91.0 ) ), 2.0 ) );
          vec3 hot = mix( vec3( 1.0, 0.22, 0.04 ), aC.rgb, smoothstep( 0.0, 0.65, lvl ) );
          vC = vec4( mix( hot * lvl, uLightsColor * spark, aD.y > 0.0 ? uLightsOut : 0.0 ), 1.0 ); vK = vec2( mix( lvl, spark, aD.y > 0.0 ? uLightsOut : 0.0 ), d );
          // Alpha is free for bulbs: it takes the white out of the filament while the glass shows a team.
          float own = min( 1.0, cheer * 1.35 ); vC = vec4( mix( vC.rgb, uCheer.rgb * 1.45, own ), 1.0 - own ); vK.x = max( vK.x, own );
          v.xyz *= 1.0 - min( 0.12, 0.4 * r / d ); v.xy += position.xy * r * ${bulbScale.toFixed(1)}; vQ = vec3( position.xy * ${bulbScale.toFixed(1)}, 1.0 );
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        varying vec3 vQ; varying vec4 vC; varying vec2 vK; uniform float uLightsOut; uniform vec3 uFogC;
        void main() {
          float fog = smoothstep( 40.0, 190.0, vK.y ) * ( 1.0 - uLightsOut );
          if ( vQ.z < 0.0 ) { gl_FragColor = vec4( mix( vC.rgb, uFogC, fog ) * vC.a, vC.a ); return; }
          if ( vQ.z > 2.0 ) {
            float d = length( vQ.xy / vec2( 1.0, max( vK.x, 0.1 ) ) ), h = max( 0.0, 1.0 - length( vQ.xy ) / 3.0 );
            gl_FragColor = vec4( vC.rgb * ( smoothstep( 1.1, 0.75, d ) * ( 0.25 + 1.3 * smoothstep( 0.2, 0.55, d ) ) + h * h * h * 0.4 ), 0.0 ); return;
          }
          vec2 q = vQ.xy; float d = length( q ); if ( d > ${bulbScale.toFixed(1)} ) discard;
          float aa = max( fwidth( q.x ), fwidth( q.y ) );
          float glass = min( length( q + vec2( 0.0, 0.12 ) ) - 1.0, max( abs( q.x ) - 0.5, abs( q.y - 0.8 ) - 0.3 ) ), cap = max( abs( q.x ) - 0.55, abs( q.y - 1.42 ) - 0.42 );
          float mg = 1.0 - smoothstep( -aa * 0.5, aa * 0.5, glass ), mc = ( 1.0 - smoothstep( -aa * 0.5, aa * 0.5, cap ) ) * smoothstep( 1.2, 0.5, aa );
          float dim = mix( 1.0, 0.07, uLightsOut ), core = exp( -d * d * 1.3 );
          vec3 dead = mix( vec3( 0.30, 0.20, 0.22 ), vec3( 0.75, 0.55, 0.50 ), smoothstep( 0.5, 0.1, length( q - vec2( -0.35, 0.25 ) ) ) ) * dim;
          float own = 1.0 - vC.a;
          vec3 body = dead * max( 0.0, 1.0 - vK.x ) + vC.rgb * mix( 1.7, 1.2, own ) + ( vC.rgb * mix( 1.6, 0.8, own ) + vec3( 0.9, 0.8, 0.65 ) * vK.x * ( 1.0 - 0.9 * own ) ) * core;
          float halo = pow( 1.0 - d / ${bulbScale.toFixed(1)}, 3.0 );
          // A team's glow also covers what is behind it. Merely added to this sky, orange turns into lemon.
          vec3 col = mix( vC.rgb * halo * mix( 0.42, 0.95, own ), body, mg ); float al = max( mg, own * halo * 0.85 );
          col = mix( col, vec3( 0.045, 0.030, 0.038 ) * dim, mc ); al = max( al, mc );
          gl_FragColor = vec4( mix( col, uFogC * al, fog * 0.6 ), al );
        }`
    });
    const mesh = new Mesh(geometry, material);
    mesh.name = "bulbs";
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = 9;
    return this.c.add(mesh, {
      reflect: false
    });
  }
}
const bulbTints = [newColor(blendColors(teamLights.hot, "#ff3000", .2)), newColor(teamLights.cold)];
const bulbDelay = .09;
// Preserve stronger fading surges and team cheers, stagger the blackout by 170 ms per row and restore rows in reverse at 76.5 ms intervals while averaging the surge for the shared lamps.
class PierPower {
  constructor(uniforms) {
    this.live = uniforms;
  }
  cut = -1;
  back = -1;
  hit = -1e3;
  power = 0;
  cheered = -1e3;
  now = 0;
  glow = 0;
  static STEP = .17;
  surge(amount) {
    if (!(this.power * Math.exp((this.hit - this.now) * 3) > amount)) {
      this.hit = this.now;
      this.power = amount;
    }
  }
  cheer(team, strength) {
    const cheerColorAndStrength = this.live.uCheer.value;
    if (cheerColorAndStrength.w * Math.exp((this.cheered - this.now) * 1.7) > strength) {
      return;
    }
    const teamColor = bulbTints[team === 1 ? 1 : 0];
    cheerColorAndStrength.set(teamColor.r, teamColor.g, teamColor.b, strength);
    this.cheered = this.now;
  }
  off() {
    this.cut = this.now;
    this.back = -1;
  }
  on() {
    this.back = this.now;
    this.cut = -1;
  }
  update(frame) {
    this.now = frame.time;
    this.live.uRun.value = (this.live.uRun.value + frame.dt * (.22 + .3 * frame.hype)) % 1;
    this.live.uCheerT.value = frame.time - this.cheered;
    const rowLevels = this.live.uRow.value;
    const blackoutProgressRows = this.cut >= 0 ? (frame.time - this.cut - .15) / PierPower.STEP : frame.lightsOut * (bulbRows + 1.5);
    const restorationProgressRows = this.back >= 0 ? (frame.time - this.back) / (PierPower.STEP * .45) : 1e3;
    if (restorationProgressRows > bulbRows + 12) {
      this.back = -1;
    }
    let surgeSum = 0;
    for (let index = 0; index < bulbRows; index++) {
      let result;
      if (this.back >= 0) {
        const value = restorationProgressRows - (bulbRows - 1 - index);
        result = value <= 0 ? 0 : 1 + .9 * Math.exp(-value * .7) - Math.exp(-value * 3);
      } else {
        const value2 = blackoutProgressRows - index;
        result = value2 <= 0 ? 1 : value2 < .35 ? 1.7 : Math.exp(-(value2 - .35) * 1.5);
      }
      const value3 = frame.time - this.hit - (bulbRows - 1 - index) * .055;
      const value4 = value3 < 0 ? 0 : this.power * Math.exp(-value3 * 3);
      surgeSum += value4;
      rowLevels[index] = result < .004 ? 0 : result * (value3 >= 0 && value3 < bulbDelay ? 1 - Math.min(.92, this.power * 1.3) : 1 + value4);
    }
    this.glow = surgeSum / bulbRows;
  }
}
const rearRailZ = -8.86;
const sideRailX = 14.75;
const railHeight = .86;
const deckSections = [[pierRearZ, -10.5, -.36], [-10.5, -11.65, -.72], [-11.65, -12.8, -1.08], [-12.8, -14.8, -1.41]];
// Build four descending timber steps, pilings and rope barriers before adding the court fence, overhead light strings and outer rails.
function buildPlanks(court, bulbs) {
  court.part({
    at: [0, 0, 0]
  }, () => {
    const value = court.std("wood");
    const value2 = court.std("satin");
    let result = 0;
    for (const [deckSection, deckSection2, deckSection3] of deckSections) {
      value.box(stallHalfWidth * 2, result - deckSection3, .06, {
        at: [0, (result + deckSection3) / 2, deckSection - .03],
        color: scaleColor(railBrown, .75)
      });
      value.patch([-stallHalfWidth, deckSection3, deckSection], [-stallHalfWidth, deckSection3, deckSection2], [stallHalfWidth, deckSection3, deckSection2], [stallHalfWidth, deckSection3, deckSection], {
        color: scaleColor(driftwood, .86)
      });
      value.box(stallHalfWidth * 2, .05, .13, {
        at: [0, deckSection3 + .005, deckSection2 + .06],
        color: scaleColor(pierCream, .72)
      });
      result = deckSection3;
    }
    for (const item of [-1, 1]) {
      value.box(.16, 2.2, pierRearZ - stallRearZ, {
        at: [item * (stallHalfWidth + .06), -1.12, (pierRearZ + stallRearZ) / 2],
        color: scaleColor(railBrown, .8)
      });
      for (let index = pierRearZ - .4; index > stallRearZ; index -= 1.9) {
        value.cyl(.19, .22, 4.4, {
          at: [item * (stallHalfWidth + .12), seaLevel - 1.2, index],
          color: pierShadow,
          top: railBrown,
          sides: 8
        });
      }
    }
    value.box(stallHalfWidth * 2, .24, .2, {
      at: [0, deckSections[3][2] - .16, -14.8],
      color: scaleColor(railBrown, .8)
    });
    for (let index2 = -stallHalfWidth + .5; index2 <= stallHalfWidth; index2 += 1.8) {
      value.cyl(.17, .2, 2.9, {
        at: [index2, seaLevel - 1.2, -14.6],
        color: pierShadow,
        top: railBrown,
        sides: 8
      });
    }
    for (const item2 of [-1, 1]) {
      const value3 = deckSections[3][2];
      const items = [1.6, 3.7, 5.7];
      for (const item3 of items) {
        value2.cyl(.13, .15, .95, {
          at: [item2 * item3, value3, -14.6],
          color: scaleColor(pierCream, .8),
          sides: 9
        });
        value2.sphere(.15, {
          at: [item2 * item3, value3 + .98, -14.6],
          color: pierCoral,
          sides: 8
        });
      }
      for (let index3 = 0; index3 < 2; index3++) {
        value2.tube(hangingCurve([item2 * items[index3], value3 + .8, -14.6], [item2 * items[index3 + 1], value3 + .8, -14.6], .2, 8), .028, {
          color: scaleColor(pierCream, .7),
          sides: 5
        });
      }
    }
    for (const item4 of [-1, 1]) {
      value.box(.14, .7, 48, {
        at: [item4 * (deckHalfWidth + .02), -.38, 8],
        color: scaleColor(railBrown, .85)
      });
      for (let index4 = stallRearZ + .5; index4 < 30; index4 += 2.6) {
        value.cyl(.2, .24, 4.6, {
          at: [item4 * (deckHalfWidth - .15), seaLevel - 1.4, index4],
          color: pierShadow,
          top: railBrown,
          sides: 8
        });
      }
      value.box(deckHalfWidth - stallHalfWidth, .7, .14, {
        at: [item4 * (deckHalfWidth + stallHalfWidth) / 2, -.38, stallRearZ - .02],
        color: scaleColor(railBrown, .85)
      });
    }
  });
  pierRailings(court);
  addOverheadStrings(court, bulbs);
  addBoardwalkLights(court, bulbs);
}
const lampPosts = [-17.6, -11.8, -stallHalfWidth, stallHalfWidth, 11.8, 17.6];
// Run planks and sagging nets between the back and side posts, lower the central span and place the three rule decals across the back wall.
function pierRailings(court) {
  const woodLayer = court.std("wood");
  const satinLayer = court.std("satin");
  const netLayer = fenceLayer(court, {
    mesh: .15,
    gauge: .011
  });
  const netColor = scaleColor(seaGreen, .62);
  const ropeColor = scaleColor("#d9c39a", .85);
  const floatColors = [pierCoral, pierCream, pierGold, pierCream];
  let floatIndex = 0;
  const addNetSpan = (x, y, z) => {
    const distance = Math.hypot(y[0] - x[0], y[2] - x[2]);
    const values = hangingCurve(x, y, z, Math.max(6, Math.round(distance / .7)));
    satinLayer.tube(values, .03, {
      color: ropeColor,
      sides: 6,
      seg: 9
    });
    let result = 0;
    for (let index2 = 0; index2 < values.length - 1; index2++) {
      const [items2, items3] = [values[index2], values[index2 + 1]];
      const distance2 = Math.hypot(items3[0] - items2[0], items3[2] - items2[2]);
      const items4 = [-(items3[2] - items2[2]) / distance2, (items3[0] - items2[0]) / distance2];
      const apply = (x2, y2, z2) => netLayer.v(x2[0], y2, x2[2], items4[0], 0, items4[1], z2, y2 - railHeight);
      netLayer.begin({
        color: netColor
      });
      netLayer.quad(apply(items2, railHeight, result), apply(items3, railHeight, result + distance2), apply(items3, items3[1], result + distance2), apply(items2, items2[1], result));
      netLayer.end();
      result += distance2;
      if (index2 > 0 && index2 % 2 === 0) {
        satinLayer.sphere(.085, {
          at: [items2[0], items2[1] + .02, items2[2]],
          color: floatColors[floatIndex++ % 4],
          sides: 8,
          scale: [1, .8, 1]
        });
      }
    }
  };
  const addPlankWall = (first, second) => {
    for (let index2 = 0; index2 < 4; index2++) {
      woodLayer.beam([first[0], .13 + index2 * .215, first[2]], [second[0], .13 + index2 * .215, second[2]], .05, .2, {
        color: scaleColor(blendColors(pierPlum, pierInk, .35), .95 - index2 * .03),
        jitter: .12
      });
    }
    woodLayer.beam([first[0], railHeight + .02, first[2]], [second[0], railHeight + .02, second[2]], .14, .05, {
      color: scaleColor(pierCream, .62)
    });
  };
  const addFencePost = (x, y, z, w = .12) => {
    woodLayer.cyl(w * 1.12, w * .92, z, {
      at: [x, 0, y],
      color: scaleColor(railBrown, .9),
      top: scaleColor(driftwood, 1),
      sides: 10,
      foot: .4
    });
    satinLayer.cyl(w * 1.25, w * 1.25, .07, {
      at: [x, z - .22, y],
      color: pierInk,
      sides: 10
    });
    satinLayer.sphere(w * 1.25, {
      at: [x, z + .05, y],
      color: scaleColor(pierCream, .9),
      sides: 10
    });
    for (let index2 = 0; index2 < 4; index2++) {
      satinLayer.torus(w * 1.04, .016, {
        at: [x, z - .42 - index2 * .034, y],
        color: ropeColor,
        sides: 10,
        tube: 4
      });
    }
  };
  for (const lampPost of lampPosts) {
    addFencePost(lampPost, rearRailZ, 4.35);
  }
  for (let index = 0; index < lampPosts.length - 1; index++) {
    const matches = index === 2;
    addNetSpan([lampPosts[index], matches ? 3.5 : 3.95, rearRailZ], [lampPosts[index + 1], matches ? 3.5 : 3.95, rearRailZ], matches ? 1.9 : .5);
    addPlankWall([lampPosts[index] + .1, 0, rearRailZ], [lampPosts[index + 1] - .1, 0, rearRailZ]);
  }
  const decalWearRng = new SeededRandom("rules");
  [["NO RUNNING", -8.85], ["NO DIVING", 0], ["NO MERCY", 8.85]].forEach(([item2, item3]) => {
    const value = allocateSign(court, {
      size: [3.6, .5],
      kind: "decal",
      ppm: 110,
      draw(x, y, z) {
        environmentPaintText(x, item2, y / 2, z / 2, y * .96, z * .84, {
          color: scaleColor(pierCream, .34),
          width: "expanded"
        });
        distressPaint(x, y, z, .55, decalWearRng);
      }
    });
    value.layer.plane(3.6, .5, {
      at: [item3, .47, rearRailZ + .05],
      rect: value.rect
    });
  });
  for (const item of [-1, 1]) {
    const items = [rearRailZ, -4.4, 4.4, 9];
    addFencePost(item * sideRailX, -4.4, 4.35);
    addFencePost(item * sideRailX, 4.4, 4.35);
    addFencePost(item * sideRailX, 9, 1.5, .1);
    addNetSpan([item * sideRailX, 3.95, items[0]], [item * sideRailX, 3.95, items[1]], .35);
    addNetSpan([item * sideRailX, 3.95, items[1]], [item * sideRailX, 3.95, items[2]], .75);
    addNetSpan([item * sideRailX, 3.95, items[2]], [item * sideRailX, 1.25, items[3]], .2);
    addPlankWall([item * sideRailX, 0, rearRailZ + .1], [item * sideRailX, 0, 9]);
  }
}
function addOverheadStrings(court, bulbs) {
  const items = [[stallHalfWidth, 7], [11.8, 6.7], [17.6, 5.9]];
  court.part({
    at: [0, 0, 0],
    cast: false
  }, () => {
    const value = court.std("satin");
    const apply = (x, y, z, w) => {
      value.cyl(.055, .035, w - z, {
        at: [x, z, y],
        color: blendColors(seaGreen, pierInk, .35),
        sides: 7
      });
      value.sphere(.075, {
        at: [x, w + .04, y],
        color: pierGold,
        sides: 8
      });
    };
    for (const item2 of [-1, 1]) {
      items.forEach(([item3, item4], index) => {
        apply(item2 * item3, rearRailZ - .19, 3.2, item4);
        for (const item5 of [3.45, 3.95]) {
          value.box(.2, .07, .34, {
            at: [item2 * item3, item5, rearRailZ - .08],
            color: pierInk
          });
        }
        if (index) {
          apply(item2 * (item3 + .6), -11.2, 0, item4 + .4);
        }
      });
    }
  });
  for (const item of [-1, 1]) {
    bulbs.string([...items.map(([item2, item3]) => [item * item2, item3 - .06, rearRailZ - .19]), [item * (deckHalfWidth - .75), 4.2, -8.4]], {
      row: 6,
      sag: .62,
      gap: .6,
      light: 4
    });
    bulbs.string([item > 0 ? [7.4, 6.7, -12.8] : [-6.98, 6.55, -13.45], ...items.slice(1).map(([item2, item3]) => [item * (item2 + .6), item3 + .34, -11.2])], {
      row: 4,
      sag: .7,
      gap: .6,
      light: 4
    });
  }
}
function addBoardwalkLights(court, bulbs) {
  const value = court.std("wood");
  const value2 = court.std("satin");
  const color = scaleColor(pierCream, .82);
  const apply = (first, second) => {
    const distance = Math.hypot(second[0] - first[0], second[2] - first[2]);
    const maxValue = Math.max(1, Math.round(distance / 1.9));
    for (let index = 0; index <= maxValue; index++) {
      const ratio = index / maxValue;
      const [items, items2] = [first[0] + (second[0] - first[0]) * ratio, first[2] + (second[2] - first[2]) * ratio];
      value.box(.12, 1.12, .12, {
        at: [items, .56, items2],
        color,
        foot: .35
      });
      value2.sphere(.085, {
        at: [items, 1.17, items2],
        color: pierCoral,
        sides: 7
      });
    }
    for (const [item2, item3] of [[1.04, .09], [.7, .07], [.36, .07]]) {
      value.beam([first[0], item2, first[2]], [second[0], item2, second[2]], .05, item3, {
        color
      });
    }
  };
  for (const item of [-1, 1]) {
    apply([item * (deckHalfWidth - .2), 0, stallRearZ + .2], [item * (deckHalfWidth - .2), 0, 30]);
    apply([item * (stallHalfWidth + .15), 0, stallRearZ + .2], [item * (deckHalfWidth - .2), 0, stallRearZ + .2]);
  }
  const values = [-13.6, -10.2, -6.8, -3.4, 0, 3.4, 6.8, 10.2, 13.6];
  values.forEach((item2, index) => {
    value.cyl(.13, .11, .62, {
      at: [item2, 0, 9],
      color: scaleColor(railBrown, .8),
      sides: 9,
      foot: .4
    });
    value2.cyl(.15, .13, .06, {
      at: [item2, .62, 9],
      color: pierInk,
      sides: 9
    });
    if (index < values.length - 1) {
      bulbs.string([[item2, .6, 9], [values[index + 1], .6, 9]], {
        row: 9,
        sag: .22,
        gap: .42,
        size: .036,
        slack: .15,
        cable: .018
      });
    }
  });
}
function addPierLamp(court, bulbs, x, z, row) {
  const value = court.std("satin");
  const color = blendColors(seaGreen, pierInk, .45);
  value.lathe([[.2, 0], [.2, .08], [.13, .2], [.11, .9], [.14, .96], [.07, 1.05]], {
    at: [x, 0, z],
    color,
    sides: 10,
    foot: .4
  });
  value.cyl(.065, .045, 3, {
    at: [x, 1, z],
    color,
    sides: 8
  });
  value.torus(.09, .03, {
    at: [x, 3.2, z],
    color: pierGold,
    sides: 10,
    tube: 5
  });
  for (let index = 0; index < 4; index++) {
    const value2 = index / 4 * 6.283 + .4;
    const items = [x + Math.sin(value2) * .42, 3.72, z + Math.cos(value2) * .42];
    value.tube([[x, 3.45, z], [x + Math.sin(value2) * .3, 3.4, z + Math.cos(value2) * .3], [items[0], 3.55, items[2]]], .024, {
      color,
      sides: 5,
      cap: false
    });
    bulbs.bulb(items, .135, bulbWhite, row);
  }
  bulbs.bulb([x, 4.2, z], .16, bulbWhite, row);
  court.lamps.push({
    at: [x, 3.7, z],
    color: "#ffbf78",
    power: 9,
    range: 8
  });
  return [x, 4, z];
}
function addSurfRental(court, at, yaw) {
  const value = court.std("gloss");
  const value2 = court.std("wood");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    for (const item of [.45, 1.35]) {
      value2.beam([-2.1, item, 0], [2.1, item, 0], .08, .12, {
        color: railBrown
      });
    }
    for (const item2 of [-2.05, 0, 2.05]) {
      value2.beam([item2, 0, -.35], [item2, 1.6, .02], .09, .1, {
        color: railBrown
      });
    }
    [[pierCoral, pierCream], [pierCream, seaGreen], [pierGold, pierPlum], [seaGreen, pierCream], [pierLilac, pierCoral], [pierCream, pierCoral]].forEach(([color, color2], index) => {
      const value3 = 2.1 + index * 7 % 4 * .16;
      const value4 = 10;
      const apply = value5 => .27 * Math.pow(Math.sin(Math.PI * Math.min(1, .06 + value5 * .94)), .55);
      const items = [];
      for (let index2 = 0; index2 <= value4; index2++) {
        items.push([apply(index2 / value4), index2 / value4 * value3]);
      }
      for (let index3 = value4; index3 >= 0; index3--) {
        items.push([-apply(index3 / value4), index3 / value4 * value3]);
      }
      const options = {
        at: [-1.7 + index * .68, .06, .12],
        rot: [-.12, 0, (index % 2 ? 1 : -1) * .02]
      };
      value.prism(items, .07, {
        ...options,
        color,
        bevel: .025
      });
      value.prism(items.map(([item4, item5]) => [item4 * .3, .1 + item5 * .9]), .08, {
        ...options,
        color: color2,
        bevel: .004
      });
    });
    addSign(court, {
      at: [0, 2.72, -.02],
      size: [2.6, .5],
      depth: .05,
      edge: pierCoral,
      ppm: 150,
      draw(drawing, y, z) {
        drawing.fillStyle = cssColor(seaGreen);
        drawing.fillRect(0, 0, y, z);
        environmentPaintText(drawing, "RIPTIDE SURF RENTAL", y / 2, z / 2, y * .86, z * .5, {
          color: pierCream,
          width: "condensed"
        });
      }
    });
    for (const item3 of [-1.2, 1.2]) {
      value2.beam([item3, 1.4, -.05], [item3, 2.5, -.06], .06, .07, {
        color: railBrown
      });
    }
  });
}
const lifeguardStand = [18.2, 1.91, 5.4];
function addLifeguardStand(court, at, yaw) {
  const value = court.std("wood");
  const value2 = court.std("satin");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    for (const item of [-1, 1]) {
      for (const item2 of [-1, 1]) {
        value.beam([item * .75, 0, item2 * .75], [item * .42, 2.3, item2 * .36], .09, .09, {
          color: pierCream
        });
      }
    }
    for (let index = 0; index < 6; index++) {
      const value3 = .12 + index * .15;
      value.beam([-.75 + .33 * value3, 2.3 * value3, .75 - .39 * value3], [.75 - .33 * value3, 2.3 * value3, .75 - .39 * value3], .05, .07, {
        color: pierCream
      });
    }
    value.box(1.05, .08, .95, {
      at: [0, 2.32, 0],
      color: pierCream
    });
    value.box(1, .85, .07, {
      at: [0, 2.8, -.42],
      color: pierCoral,
      rot: [-.12, 0, 0]
    });
    for (const item3 of [-.5, .5]) {
      value.beam([item3, 2.68, -.42], [item3, 2.64, .4], .07, .05, {
        color: pierCream
      });
    }
    court.b.group({
      at: [0, 1.35, .66],
      rot: [Math.PI / 2 - .16, 0, 0]
    }, () => {
      for (let index2 = 0; index2 < 8; index2++) {
        value2.torus(.3, .075, {
          rot: [0, index2 / 8 * 6.2832, 0],
          arc: .7954,
          sides: 4,
          tube: 7,
          color: index2 % 2 ? pierCream : pierCoral
        });
      }
    });
  });
}
function addViewer(court, x, z, yaw) {
  const value = court.std("satin");
  court.b.group({
    at: [x, 0, z],
    ry: yaw
  }, () => {
    value.lathe([[.2, 0], [.18, .06], [.07, .14], [.06, 1.12]], {
      color: blendColors(seaGreen, pierInk, .3),
      sides: 10
    });
    value.box(.2, .16, .5, {
      at: [0, 1.26, 0],
      color: pierGold,
      bevel: .05
    });
    for (const item of [-1, 1]) {
      value.cyl(.06, .075, .24, {
        at: [item * .055, 1.27, .22],
        rot: [Math.PI / 2, 0, 0],
        color: pierInk,
        sides: 9
      });
    }
  });
}
function addPierSign(court, bulbs) {
  const value = court.std("satin");
  const value2 = court.std("wood");
  for (const item of [-1, 1]) {
    court.b.group({
      at: [item * 8.2, 0, 23]
    }, () => {
      value2.box(3, 5.2, 3, {
        at: [0, 2.6, 0],
        color: pierCream,
        bevel: .05,
        foot: .3
      });
      for (const item2 of [-1.5, 1.5]) {
        for (const item3 of [-1.5, 1.5]) {
          value.box(.24, 5.3, .24, {
            at: [item2, 2.65, item3],
            color: pierCoral,
            bevel: .03
          });
        }
      }
      value.box(3.5, .25, 3.5, {
        at: [0, 5.3, 0],
        color: pierCoral,
        bevel: .05
      });
      for (let index2 = 0; index2 < 12; index2++) {
        value.lathe([[1.6, 5.42], [1.75, 6], [1.35, 6.9], [.55, 7.7], [.12, 8.3], [.02, 9.3]], {
          rot: [0, index2 / 12 * 6.2832, 0],
          arc: .5246,
          sides: 1,
          color: index2 % 2 ? pierCream : seaGreen
        });
      }
      value.sphere(.16, {
        at: [0, 9.35, 0],
        color: pierGold,
        sides: 9
      });
      for (const item4 of [1.5, 3.6]) {
        value.box(1.1, 1.3, .08, {
          at: [0, item4 + .1, -1.52],
          color: scaleColor(seaGreen, .6),
          bevel: .02
        });
        value.box(1.4, .1, .14, {
          at: [0, item4 + .82, -1.54],
          color: pierCoral
        });
      }
    });
    for (let index = 0; index < 12; index++) {
      bulbs.bulb([item * 8.2 - 1.6 + index / 11 * 3.2, 5.15, 23 - 1.8], .075, bulbWhite, 10);
    }
  }
  const items = smoothPath([[-6.6, 4.6, 23], [-3.5, 6.2, 23], [0, 6.8, 23], [3.5, 6.2, 23], [6.6, 4.6, 23]], 24);
  const value3 = smoothPath([[-6.6, 3.5, 23], [-3.5, 4.9, 23], [0, 5.4, 23], [3.5, 4.9, 23], [6.6, 3.5, 23]], 24);
  value.prism([...items.map(item2 => [item2[0], item2[1]]), ...[...value3].reverse().map(item2 => [item2[0], item2[1]])], .35, {
    at: [0, 0, 23],
    color: pierPlum,
    bevel: .04
  });
  const value4 = allocateSign(court, {
    size: [9, 1.6],
    kind: "decal",
    ppm: 90,
    draw(x, y, z) {
      const values = "SALTWATER PIER";
      for (let index2 = 0; index2 < values.length; index2++) {
        const value5 = (index2 + .5) / values.length - .5;
        environmentPaintText(x, values[index2], y / 2 + value5 * y * .96, z * .42 + value5 * value5 * z * 1.5, 52, 74, {
          color: pierCream,
          shadow: {
            x: 4,
            y: 5,
            color: pierInk
          },
          rotate: value5 * .62
        });
      }
    }
  });
  value4.layer.plane(9, 1.6, {
    at: [0, 5.75, 23 - .2],
    ry: Math.PI,
    rect: value4.rect
  });
  items.forEach((item2, index2) => bulbs.bulb([item2[0], item2[1] + .08, 23 - .2], .08, bulbWhite, 10, {
    chase: index2 / 8 % 1
  }));
}
function addDeckChair(court, x, z, yaw, color) {
  const value = court.std("wood");
  const value2 = court.std("matte");
  court.b.group({
    at: [x, 0, z],
    ry: yaw
  }, () => {
    for (const item of [-1, 1]) {
      value.beam([item * .31, .02, .42], [item * .31, .94, -.44], .04, .05, {
        color: "#b98a5e"
      });
      value.beam([item * .27, .02, -.42], [item * .27, .46, .44], .04, .05, {
        color: "#b98a5e"
      });
    }
    value.beam([-.31, .92, -.42], [.31, .92, -.42], .05, .05, {
      color: "#b98a5e"
    });
    value.beam([-.29, .45, .43], [.29, .45, .43], .05, .05, {
      color: "#b98a5e"
    });
    const values = [[.9, -.41], [.66, -.27], [.42, -.1], [.27, .1], [.29, .28], [.44, .42]];
    for (let index = 0; index < 5; index++) {
      for (let index2 = 0; index2 < values.length - 1; index2++) {
        const value3 = -.265 + index * .106;
        const [items, items2] = [values[index2], values[index2 + 1]];
        const options = {
          color: index % 2 ? pierCream : color,
          nu: 1,
          nv: 1
        };
        value2.patch([value3, items2[0], items2[1]], [value3 + .106, items2[0], items2[1]], [value3 + .106, items[0], items[1]], [value3, items[0], items[1]], options);
        value2.patch([value3, items[0] - .012, items[1] - .008], [value3 + .106, items[0] - .012, items[1] - .008], [value3 + .106, items2[0] - .012, items2[1] - .008], [value3, items2[0] - .012, items2[1] - .008], options);
      }
    }
  });
}
function addBeachGear(court, at, yaw) {
  const value = court.std("wood");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    value.box(.72, .05, .5, {
      at: [0, .03, 0],
      color: railBrown
    });
    for (let index = 0; index < 7; index++) {
      const value2 = index / 6 * Math.PI;
      value.box(.7, .025, .055, {
        at: [0, .06 + Math.sin(value2) * .32, Math.cos(value2) * .24],
        rot: [Math.PI / 2 - value2, 0, 0],
        color: scaleColor("#b08a66", .8 + index % 3 * .12)
      });
    }
    for (const item of [-.33, 0, .33]) {
      court.std("satin").tube(Array.from({
        length: 8
      }, (first, second) => {
        const value3 = second / 7 * Math.PI;
        return [item, .05 + Math.sin(value3) * .345, Math.cos(value3) * .262];
      }), .016, {
        color: pierInk,
        sides: 4
      });
    }
  });
}
function addDistantBalloons(court) {
  const value = court.std("satin");
  const value2 = court.std("matte");
  const items = [[-13.4, 11.2, 3, pierCoral], [-12.3, 11.4, 3.3, seaGreen], [-8.2, 11.9, 2.9, pierGold], [-3.6, 11.3, 3.2, seaGreen], [-2.5, 11.6, 3.05, pierCoral], [4.4, 11.8, 3.3, pierLilac], [5.6, 11.4, 2.95, pierGold], [10.6, 11.3, 3.1, pierCoral], [11.7, 11.6, 3.35, seaGreen], [13.1, 11.2, 2.9, pierLilac]];
  for (const [item, item2, item3, item4] of items) {
    addDeckChair(court, item, item2, item3, item4);
  }
  for (const [item5, item6, item7, item8] of [[16.4, 0, 10.4, .3], [17.2, 0, 10.7, -.2], [16.8, .4, 10.55, .1], [-16.6, 0, 10.8, .5], [-17.4, 0, 10.4, -.1], [8.3, 0, 12.4, .9]]) {
    addBeachGear(court, [item5, item6, item7], item8);
  }
  for (const [item9, item10] of [[15.3, 11.6], [-15.4, 11.9], [1.2, 11.9]]) {
    for (let index = 0; index < 4; index++) {
      value.torus(.34 - index % 2 * .05, .045, {
        at: [item9 + Math.sin(index * 2) * .03, .05 + index * .085, item10],
        color: scaleColor("#dcc79c", .8 + index % 2 * .12),
        sides: 16,
        tube: 6
      });
    }
  }
  for (const [item11, item12, color, color2] of [[-11.2, 11.9, seaGreen, pierCream], [6.7, 11.9, pierCoral, pierCream], [-4.8, 12, pierGold, pierCream]]) {
    value2.box(.62, .34, .4, {
      at: [item11, .17, item12],
      color,
      bevel: .03
    });
    value2.box(.66, .08, .44, {
      at: [item11, .38, item12],
      color: color2,
      bevel: .025
    });
  }
  for (const [item13, item14, color3] of [[9.4, 11.8, seaGreen], [-6.9, 11.6, pierCoral]]) {
    value.lathe([[.13, 0], [.17, .3], [.18, .31], [.16, .29], [.12, .03]], {
      at: [item13, 0, item14],
      color: color3,
      sides: 12
    });
  }
}
const skylineZ = 112;
function amusementSkyline(court) {
  const value = court.std("matte");
  const value2 = court.std("glow");
  const value3 = 13.5;
  const value4 = 2.8;
  const apply = (x, y, z, w) => Array.from({
    length: w + 1
  }, (first, second) => {
    const value5 = y + (z - y) * second / w;
    return [Math.cos(value5) * x, value4 + Math.sin(value5) * x];
  });
  const apply2 = (first, second) => ({
    color: newColor(first).multiplyScalar(second * 1.35),
    survives: .3
  });
  court.b.group({
    at: [0, 0, skylineZ],
    ry: Math.PI
  }, () => {
    value.box(70, -seaLevel + .6, 16, {
      at: [0, (seaLevel - .6) / 2, -7.6],
      color: "#7a5a68",
      top: "#b08c84"
    });
    value.prism([...apply(value3, 0, Math.PI, 20), [-value3, 0], [value3, 0]], 13, {
      at: [0, 0, -7],
      color: scaleColor(seaGreen, .9)
    });
    value.prism([...apply(value3 + .7, 0, Math.PI, 20), [-value3 - .7, 0], [value3 + .7, 0]], .5, {
      at: [0, 0, -.4],
      color: pierCream
    });
    const value5 = 9;
    for (let index = 0; index < value5; index++) {
      const value6 = index / value5 * Math.PI + .03;
      const value7 = (index + 1) / value5 * Math.PI - .03;
      const value8 = 1 - Math.abs(index - 4) / 4;
      for (const [item, item2, item3] of [[4.6, 8.3, 1], [8.8, 12.6, .84]]) {
        value2.prism([...apply(item2, value6, value7, 4), ...apply(item, value6, value7, 3).reverse()], .1, {
          at: [0, 0, -.08],
          ...apply2(blendColors("#ff8f4a", "#ffd488", value8), item3 * (.95 + .35 * value8))
        });
      }
    }
    value2.prism(apply(3.9, .02, Math.PI - .02, 12), .1, {
      at: [0, 0, -.08],
      ...apply2("#fff0c4", 1.45)
    });
    for (let index2 = 0; index2 < 11; index2++) {
      value2.box(1.5, 1.9, .1, {
        at: [(index2 - 5) * 2.3, 1.15, -.08],
        ...apply2("#ffb86a", .9)
      });
    }
    for (const item4 of [-1, 1]) {
      value.box(3.6, 12.6, 3.6, {
        at: [item4 * 17, 6.3, -1.6],
        color: pierCream
      });
      value.box(4.2, .5, 4.2, {
        at: [item4 * 17, 12.8, -1.6],
        color: pierCoral
      });
      value.lathe([[1.9, 13], [2.15, 14], [1.6, 15.5], [.6, 16.8], [.12, 17.8], [.02, 20]], {
        at: [item4 * 17, 0, -1.6],
        color: seaGreen,
        sides: 10
      });
      value.box(15, 5.6, 9, {
        at: [item4 * 26.2, 2.8, -4.8],
        color: scaleColor(pierCream, .92)
      });
      value.box(15.8, .5, 9.8, {
        at: [item4 * 26.2, 5.8, -4.8],
        color: pierCoral
      });
      for (const item5 of [3.4, 7, 10.4]) {
        value2.box(1.2, 2, .1, {
          at: [item4 * 17, item5, .24],
          ...apply2("#ffb86a", .85)
        });
      }
      for (let index3 = 0; index3 < 6; index3++) {
        value2.box(1.3, 2.6, .1, {
          at: [item4 * (20.7 + index3 * 2.2), 2.6, -.26],
          ...apply2("#ffb86a", index3 % 3 === 1 ? .45 : .9)
        });
      }
    }
  });
}
function shoreFront(court, bulbs) {
  const value = court.std("wood");
  const value2 = court.std("satin");
  const values = [[pierCoral, pierCream], [seaGreen, pierCream], [pierGold, pierCream], [pierLilac, pierCream], ["#e9a5bb", pierCream]];
  for (const item of [-1, 1]) {
    for (let index = 0; index < 4; index++) {
      const [value3, color] = values[(index + (item > 0 ? 2 : 0)) % values.length];
      court.b.group({
        at: [item * (11.6 + index * 2.15), 0, 24.6 + index * .25],
        ry: Math.PI + item * .06
      }, () => {
        for (let index4 = 0; index4 < 6; index4++) {
          value.box(.31, 2.25, 1.9, {
            at: [-.775 + index4 * .31, 1.125, 0],
            color: index4 % 2 ? color : value3
          });
        }
        value2.prism([[-1.12, 2.2], [0, 3.05], [1.12, 2.2], [1, 2.16], [0, 2.9], [-1, 2.16]], 2.2, {
          color: scaleColor(value3, .8)
        });
        value2.prism([[-.92, 2.2], [0, 2.88], [.92, 2.2]], 1.86, {
          color
        });
        value2.box(.72, 1.7, .06, {
          at: [0, .88, .97],
          color: scaleColor(value3, .62),
          bevel: .015
        });
        value.box(1.7, .12, .6, {
          at: [0, .06, 1.2],
          color: railBrown
        });
      });
    }
  }
  value.box(12, .3, skylineZ - 32, {
    at: [0, -.11, (skylineZ + 32) / 2],
    color: "#8f7460",
    top: "#a88c74"
  });
  for (const item2 of [-1, 1]) {
    for (const item3 of [.55, 1.05]) {
      value.beam([item2 * 5.9, item3, 33], [item2 * 5.9, item3, skylineZ], .07, .09, {
        color: scaleColor(pierCream, .8)
      });
    }
    for (let index2 = 0; index2 < 27; index2++) {
      value.box(.13, 1.15, .13, {
        at: [item2 * 5.9, .57, 33.2 + index2 * 3],
        color: scaleColor(pierCream, .8)
      });
    }
    for (let index3 = 0; index3 < 7; index3++) {
      const value4 = 36 + index3 * 11;
      value2.cyl(.09, .05, 4, {
        at: [item2 * 5.6, 0, value4],
        color: blendColors(seaGreen, pierInk, .45),
        sides: 6
      });
      bulbs.bulb([item2 * 5.6, 4.2, value4], .2, bulbWhite, 10);
    }
  }
  amusementSkyline(court);
  addSkyline(court, {
    arc: [142, 218],
    radius: [132, 178],
    layers: 2,
    height: [6, 19],
    width: [7, 15],
    color: "#6a4c72",
    haze: {
      color: "#b98aa4",
      amount: .62
    },
    lit: .34,
    windows: ["#ffd08a", "#ffb870"],
    survives: .12,
    sun: [-.4, .3, -.8],
    seed: 4
  });
}
function addPierFurniture(court, bulbs) {
  addDistantBalloons(court);
  shoreFront(court, bulbs);
  const value = deckHalfWidth - .75;
  for (const item of [-1, 1]) {
    const items = [-8.4, -1, 6.4, 13.8].map(item7 => addPierLamp(court, bulbs, item * value, item7, 8));
    bulbs.string(items, {
      row: 8,
      gap: .6,
      light: 5
    });
  }
  addLifeguardStand(court, [lifeguardStand[0], 0, lifeguardStand[2]], -Math.PI / 2 - .25);
  addUmbrella(court, {
    at: [lifeguardStand[0] + .5, 1.9, lifeguardStand[2] + .1],
    r: 1.15,
    h: 2.5,
    tilt: .14,
    color: pierCoral,
    accent: pierCream
  });
  addViewer(court, 19.1, 1.4, Math.PI / 2 + .2);
  addViewer(court, -19.1, -3.2, -Math.PI / 2 - .3);
  addSurfRental(court, [-18.9, 0, 3.4], Math.PI / 2);
  for (const [item2, item3, color, accent] of [[18.2, -2.2, pierCoral, pierCream], [18.3, 9.6, seaGreen, pierCream], [-18.1, 9.4, pierGold, pierCream]]) {
    addUmbrella(court, {
      at: [item2, 0, item3],
      r: 1.35,
      h: 2.5,
      tilt: .1,
      color,
      accent
    });
    addTable(court, {
      at: [item2, 0, item3],
      w: .8,
      d: .8,
      color: pierCream
    });
    for (const [item4, item5] of [[-.8, .2], [.7, -.4]]) {
      addStool(court, {
        at: [item2 + item4, 0, item3 + item5],
        color: railBrown
      });
    }
  }
  addBench(court, {
    at: [-18.9, 0, -6.4],
    ry: Math.PI / 2,
    w: 1.8,
    back: true,
    color: railBrown
  });
  addTrashBin(court, {
    at: [-19, 0, -4.9],
    color: seaGreen
  });
  addCrate(court, {
    at: [18.9, 0, -7.6],
    ry: .3,
    color: railBrown
  });
  addCrate(court, {
    at: [18.95, .5, -7.55],
    ry: -.2,
    color: railBrown,
    size: [.5, .4, .4]
  });
  for (const item6 of [-12, -4.5, 4.5, 12]) {
    addBench(court, {
      at: [item6, 0, 17.8],
      ry: Math.PI,
      w: 2.2,
      back: true,
      color: railBrown
    });
  }
  addPierSign(court, bulbs);
}
const fillPierShape = (ctx, fill, path) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  path();
  ctx.fill();
};
function paintRing(ctx, x, y, radius, color, width) {
  ctx.beginPath();
  ctx.moveTo(x, width);
  ctx.lineTo(x, radius);
  for (let index = x; index < y; index += color) {
    ctx.bezierCurveTo(index + color * .3, radius - color * .02, index + color * .46, radius - color * .46, index + color * .86, radius - color * .4);
    ctx.bezierCurveTo(index + color * .66, radius - color * .32, index + color * .68, radius - color * .06, index + color, radius);
  }
  ctx.lineTo(y, width);
  ctx.closePath();
  ctx.fill();
}
function paintLine(ctx, from, to, color) {
  ctx.beginPath();
  ctx.moveTo(from - color, to - color * .12);
  ctx.quadraticCurveTo(from - color * .45, to - color * .62, from, to + color * .06);
  ctx.quadraticCurveTo(from + color * .45, to - color * .62, from + color, to - color * .12);
  ctx.quadraticCurveTo(from + color * .42, to - color * .34, from, to + color * .34);
  ctx.quadraticCurveTo(from - color * .42, to - color * .34, from - color, to - color * .12);
  ctx.fill();
}
function paintBoardwalk(ctx) {
  const random = new SeededRandom("pier-floor");
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 169, 0, 7);
  ctx.clip();
  ctx.fillStyle = cssColor(scaleColor(pierPlum, .95));
  ctx.fillRect(-170, -170, 340, 340);
  ctx.fillStyle = cssColor(blendColors(pierPlum, pierCoral, .35));
  for (let index = 0; index < 18; index += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.arc(0, 14, 260, Math.PI + index / 18 * Math.PI, Math.PI + (index + 1) / 18 * Math.PI);
    ctx.fill();
  }
  fillPierShape(ctx, cssColor(scaleColor(pierGold, .86)), () => ctx.arc(0, 14, 82, 0, 7));
  ctx.fillStyle = cssColor(scaleColor(pierCoral, .8));
  paintRing(ctx, -200, 220, 42, 84, 190);
  ctx.fillStyle = cssColor(scaleColor(pierCream, .7));
  paintRing(ctx, -236, 220, 71, 84, 190);
  ctx.fillStyle = cssColor(scaleColor(seaGreen, .85));
  paintRing(ctx, -236, 220, 78, 84, 190);
  ctx.fillStyle = cssColor(scaleColor(seaGreen, .5));
  paintRing(ctx, -210, 220, 118, 84, 190);
  ctx.fillStyle = cssColor(scaleColor(pierCream, .82));
  paintLine(ctx, 66, -84, 34);
  paintLine(ctx, 10, -118, 20);
  ctx.restore();
  for (const item of [-1, 1]) {
    ctx.save();
    ctx.translate(item * 1316, 0);
    ctx.rotate(item * Math.PI / 2);
    environmentPaintText(ctx, item > 0 ? "HIGH TIDE" : "LOW TIDE", 0, 0, 760, 92, {
      color: scaleColor(pierCream, .78),
      width: "expanded"
    });
    ctx.fillStyle = cssColor(scaleColor(pierCream, .72));
    paintLine(ctx, -520, 8, 46);
    paintLine(ctx, 520, 8, 46);
    ctx.restore();
  }
  for (const item2 of [-1, 1]) {
    environmentPaintText(ctx, "SALTWATER PIER", 0, item2 * 768, 640, 62, {
      color: scaleColor(pierCream, .76),
      width: "expanded"
    });
    for (const item3 of [-1, 1]) {
      for (let index2 = 0; index2 < 9; index2++) {
        ctx.save();
        ctx.translate(item3 * (460 + index2 * 92), item2 * 780);
        ctx.scale(item3, 1);
        ctx.fillStyle = cssColor(scaleColor(index2 % 2 ? pierGold : pierCream, .72));
        ctx.beginPath();
        ctx.moveTo(-40, 14);
        ctx.bezierCurveTo(-12, 14, 2, -34, 38, -28);
        ctx.bezierCurveTo(16, -18, 18, 8, 44, 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }
  for (const item4 of [-1, 1]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(item4 > 0 ? 712 : -1238, -217, 526, 434);
    ctx.clip();
    ctx.strokeStyle = cssColor(scaleColor(seaGreen, .55));
    ctx.lineWidth = 5;
    for (let index3 = 0; index3 < 11; index3++) {
      for (let index4 = -3; index4 <= 3; index4++) {
        const value = item4 * (1240 - index3 * 48);
        const value2 = index4 * 78 + index3 % 2 * 39;
        ctx.globalAlpha = .55 * (1 - index3 / 12);
        ctx.beginPath();
        ctx.arc(value, value2, 39, item4 > 0 ? Math.PI / 2 : -Math.PI / 2, item4 > 0 ? Math.PI * 1.5 : Math.PI / 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  distressPaint(ctx, 2720, 1680, .2, random, true);
}
// Define the 40 by 66 metre plank floor and tide mural, cut away the boards over the steps and water and use the shared sun direction and intensity for the glint.
const plankFloor = uniforms => ({
  surface: "wood",
  size: [deckHalfWidth * 2, 66],
  color: "#b8aaa6",
  layout: {
    kind: "planks",
    size: [3.4, .17],
    gap: .011,
    vary: .13,
    gapColor: "#3a2832"
  },
  reflect: 0,
  sheen: .4,
  wear: .34,
  lineWear: .2,
  scuffs: .35,
  stains: .35,
  chalk: .05,
  tone: .3,
  borderWidth: 1.25,
  paint: {
    key: {
      color: seaGreen,
      alpha: .92
    },
    inside: {
      color: blendColors(seaGreen, pierCream, .25),
      alpha: .2
    },
    border: {
      color: scaleColor(pierCoral, .82),
      alpha: .9
    },
    circle: pierPlum,
    lines: "#fff0d6",
    keyLines: "#fff0d6"
  },
  mural: {
    draw: paintBoardwalk,
    area: [27.2, 16.8],
    px: 4096,
    opacity: .94,
    wear: .15,
    edges: .75
  },
  glsl: {
    head: "uniform vec3 uSunG; uniform float uSunK;",
    uniforms: {
      uSunG: uniforms.uSun,
      uSunK: uniforms.uSunK
    },
    body: `
      if ( P.y < ${pierRearZ.toFixed(2)} && ( abs( P.x ) < ${stallHalfWidth.toFixed(2)} || P.y < ${stallRearZ.toFixed(2)} ) ) discard;
      {
        // The sun lies on the boards as it lies on the water: a soft lane toward the eye, strongest at a flat angle.
        vec3 v = normalize( cameraPosition - vRlWorld ); vec2 d = normalize( -v.xz ), s = normalize( uSunG.xz ); float off = atan( d.x * s.y - d.y * s.x, dot( d, s ) ), flat1 = pow( 1.0 - clamp( v.y, 0.0, 1.0 ), 7.0 );
        fEmit += vec3( 1.0, 0.56, 0.24 ) * uSunK * exp( -off * off / 0.045 ) * flat1 * 0.42 * ( 0.35 + h ) * ( 1.0 - fGap ) * smoothstep( -7.6, -4.6, P.y ) * lm.a;
      }`
  }
});
const gullPeriod = 13;
function gullGeometry() {
  const pos = [];
  const nrm = [];
  const col = [];
  const wing = [];
  const idx = [];
  const apply = (value27, value28, value29, value30, color, value31 = 0, value32 = 0) => {
    pos.push(value27, value28, value29);
    const value33 = Math.hypot(...value30) || 1;
    nrm.push(value30[0] / value33, value30[1] / value33, value30[2] / value33);
    col.push(color.r, color.g, color.b);
    wing.push(value31, value32);
    return pos.length / 3 - 1;
  };
  const value = newColor("#fdf6ea");
  const value2 = newColor("#8d9bb4");
  const value3 = newColor("#241c2a");
  const value4 = newColor("#ff9a2a");
  const values = [[-.42, .06, .015, .02], [-.26, .05, .075, .075], [-.02, 0, .125, .125], [.2, .03, .105, .11], [.3, .12, .062, .07], [.36, .2, .068, .07], [.44, .205, .04, .045], [.47, .2, .01, .01]];
  const value5 = 7;
  const ratio = pos.length / 3;
  for (const [value6, value7, value8, value9] of values) {
    for (let index = 0; index < value5; index++) {
      const value10 = index / value5 * Math.PI * 2;
      apply(value6, value7 + Math.cos(value10) * value8, Math.sin(value10) * value9, [.1, Math.cos(value10), Math.sin(value10)], value6 < -.1 && Math.cos(value10) > .3 ? value2 : value);
    }
  }
  for (let index2 = 0; index2 < values.length - 1; index2++) {
    for (let index3 = 0; index3 < value5; index3++) {
      const value11 = ratio + index2 * value5 + index3;
      const value12 = ratio + index2 * value5 + (index3 + 1) % value5;
      idx.push(value11, value12, value12 + value5, value11, value12 + value5, value11 + value5);
    }
  }
  const value13 = apply(.44, .225, .02, [0, 1, 1], value4);
  const value14 = apply(.44, .225, -.02, [0, 1, -1], value4);
  const value15 = apply(.44, .175, 0, [0, -1, 0], value4);
  const value16 = apply(.6, .165, 0, [1, 0, 0], value4);
  idx.push(value13, value16, value14, value13, value15, value16, value14, value16, value15);
  for (const item of [-1, 1]) {
    const value17 = apply(.4, .225, item * .066, [0, 0, item], value3);
    const value18 = apply(.375, .225, item * .069, [0, 0, item], value3);
    const value19 = apply(.388, .248, item * .064, [0, 0, item], value3);
    idx.push(value17, value18, value19, value17, value19, value18);
  }
  const value20 = apply(-.38, .06, .05, [0, 1, 0], value);
  const value21 = apply(-.38, .06, -.05, [0, 1, 0], value);
  const value22 = apply(-.62, .05, -.1, [0, 1, 0], value3);
  const value23 = apply(-.62, .05, .1, [0, 1, 0], value3);
  idx.push(value20, value21, value22, value20, value22, value23, value20, value22, value21, value20, value23, value22);
  for (const item2 of [-1, 1]) {
    const value24 = apply(.02, -.1, item2 * .05, [0, 0, item2], value4);
    const value25 = apply(.05, -.1, item2 * .05, [0, 0, item2], value4);
    const value26 = apply(.03, -.3, item2 * .055, [0, 0, item2], value4);
    idx.push(value24, value25, value26, value24, value26, value25);
  }
  for (const item3 of [-1, 1]) {
    const items = [[.22, .08, 0, value2], [-.16, .07, 0, value], [.27, .07, .42, value2], [-.1, .06, .42, value2], [.12, .06, .8, value2], [-.1, .05, .78, value2], [-.08, .05, 1.12, value3]];
    const ratio2 = pos.length / 3;
    for (const [item4, item5, item6, item7] of items) {
      apply(item4, item5, item3 * (.07 + item6 * .9), [0, 1, 0], item7, item3, item6);
    }
    const items2 = [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5], [4, 6, 5]];
    for (const [item8, item9, item10] of items2) {
      idx.push(ratio2 + item8, ratio2 + item9, ratio2 + item10, ratio2 + item8, ratio2 + item10, ratio2 + item9);
    }
  }
  return {
    pos,
    nrm,
    col,
    wing,
    idx
  };
}
// Seed one gull per perch and return a trigger that starts staggered flights out over the water and back only when more than 13 seconds have elapsed since the last launch.
function addGulls(court, uniforms) {
  const gullModel = gullGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(gullModel.pos), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(gullModel.nrm), 3));
  geometry.setAttribute("aCol", new BufferAttribute(new Float32Array(gullModel.col), 3));
  geometry.setAttribute("aWing", new BufferAttribute(new Float32Array(gullModel.wing), 2));
  geometry.setIndex(gullModel.idx);
  const positionsAndYaw = new Float32Array(uniforms.length * 4);
  const flightSeeds = new Float32Array(uniforms.length * 4);
  uniforms.forEach((item, index) => {
    positionsAndYaw.set([item[0], item[1], item[2], court.rng.next() * 6.283], index * 4);
    flightSeeds.set([court.rng.next(), court.rng.next(), court.rng.next(), court.rng.next()], index * 4);
  });
  geometry.setAttribute("aAt", new InstancedBufferAttribute(positionsAndYaw, 4));
  geometry.setAttribute("aRn", new InstancedBufferAttribute(flightSeeds, 4));
  geometry.instanceCount = uniforms.length;
  const {
    key: keyLight,
    hemi: hemisphereLight,
    fill: fillLight
  } = court.look;
  const flightStart = {
    value: -1e3
  };
  const material = new ShaderMaterial({
    name: "gulls",
    side: DoubleSide,
    uniforms: {
      ...pierTimeUniforms(),
      uStart: flightStart,
      uKeyD: {
        value: new Vector3(...keyLight.dir).normalize()
      },
      uKeyC: {
        value: newColor(keyLight.color).multiplyScalar(keyLight.intensity * .3)
      },
      uFillC: {
        value: newColor(fillLight?.color ?? "#ffffff").multiplyScalar((fillLight?.intensity ?? 0) * .3)
      },
      uFillD: {
        value: new Vector3(...(fillLight?.dir ?? [0, 1, 0])).normalize()
      },
      uUp: {
        value: newColor(hemisphereLight.sky).multiplyScalar(hemisphereLight.intensity * .3)
      },
      uDown: {
        value: newColor(hemisphereLight.ground).multiplyScalar(hemisphereLight.intensity * .3)
      }
    },
    vertexShader: `
      attribute vec3 aCol; attribute vec2 aWing; attribute vec4 aAt, aRn; varying vec3 vN, vC; uniform float uTime, uStart;
      ${latticeNoiseGLSL}
      // Where a bird is after the fraction w of its trip: up and out over the water, once around, and back.
      vec3 pTrip( float w ) {
        float a = w * 6.2832, R = 9.0 + 9.0 * aRn.x, side = aRn.y < 0.5 ? -1.0 : 1.0; vec2 out2 = normalize( vec2( aAt.x * 0.05 + ( aRn.z - 0.5 ) * 0.9, -1.0 ) ), lat = vec2( -out2.y, out2.x ) * side;
        vec2 d = out2 * R * ( 1.0 - cos( a ) ) + lat * R * 1.25 * sin( a ); float up = smoothstep( 0.0, 0.16, w ) * smoothstep( 1.0, 0.80, w );
        return vec3( d.x, up * ( 3.4 + 4.0 * aRn.w ) + sin( a * 3.0 + aRn.x * 9.0 ) * 0.4 * up, d.y );
      }
      void main() {
        float dur = ${gullPeriod.toFixed(1)} * ( 0.62 + 0.30 * aRn.z ), t0 = uTime - uStart - aRn.w * 0.45, w = clamp( t0 / dur, 0.0, 1.0 ), air = step( 0.0, t0 ) * step( w, 0.9999 );
        // Ease in and out, so that they leave the post and settle on it.
        float e = w * w * ( 3.0 - 2.0 * w ); e = mix( e, w, 0.55 ); vec3 q = position, n = normal; float size = 0.44;
        float up = air * smoothstep( 0.0, 0.03, w ) * smoothstep( 1.0, 0.965, w );
        // Wings: hard strokes at the start and the end, gliding in between; folded along the back when they sit.
        if ( aWing.x != 0.0 ) {
          float beat = uTime * ( 11.0 + 3.0 * aRn.x ) + aRn.y * 40.0, hard = max( smoothstep( 0.30, 0.0, w ), smoothstep( 0.82, 1.0, w ) ), amp = mix( 0.10 + 0.30 * smoothstep( 0.6, 0.8, sin( uTime * 0.9 + aRn.z * 20.0 ) ), 0.95, hard ) , t = aWing.y;
          float lift = min( t, 0.42 ) * sin( beat ) * amp + max( 0.0, t - 0.42 ) * sin( beat - 0.9 ) * amp * 1.1 + 0.10 * t;
          vec3 open = vec3( q.x - 0.10 * t * hard, q.y + lift, q.z * ( 1.0 - 0.10 * abs( sin( beat ) ) * amp ) ), shut = vec3( q.x - 0.36 * t, 0.085 - 0.05 * t, aWing.x * ( 0.115 - 0.05 * t ) );
          q = mix( shut, open, up ); n = normalize( mix( vec3( 0.0, 0.7, aWing.x * 0.7 ), vec3( -sin( beat ) * 0.2, 1.0, -aWing.x * lift ), up ) );
        }
        // Legs trail in flight. On the post: look around, now and then a hop of indignation.
        if ( q.y < -0.09 && aCol.b < 0.2 ) q = mix( q, vec3( q.x - 0.25 - ( -0.1 - q.y ), -0.08, q.z ), up );
        float idle = 1.0 - up, look = floor( uTime * 0.45 + aRn.x * 9.0 ), turn = ( mix( kHash( look + aRn.y * 50.0 ), kHash( look + 1.0 + aRn.y * 50.0 ), smoothstep( 0.86, 1.0, fract( uTime * 0.45 + aRn.x * 9.0 ) ) ) - 0.5 );
        if ( q.x > 0.27 && aWing.x == 0.0 ) { float a = turn * 2.2 * idle, s = sin( a ), k = cos( a ); q.xz = vec2( 0.3 + ( q.x - 0.3 ) * k - q.z * s, ( q.x - 0.3 ) * s + q.z * k ); }
        vec3 p0 = pTrip( e ), dir = normalize( pTrip( min( 1.0, e + 0.012 ) ) - pTrip( max( 0.0, e - 0.012 ) ) + vec3( 1e-4 ) );
        float yaw0 = aAt.w + turn * 0.5, yaw = atan( -dir.z, dir.x ); vec2 f0 = vec2( cos( yaw0 ), sin( yaw0 ) ), f1 = vec2( cos( yaw ), sin( yaw ) ), f = normalize( mix( f0, f1, smoothstep( 0.0, 0.06, w ) * smoothstep( 1.0, 0.95, w ) * air ) + 1e-4 );
        float pitch = clamp( dir.y, -0.5, 0.7 ) * up, bank = up * smoothstep( 0.05, 0.2, w ) * smoothstep( 1.0, 0.85, w ) * 0.55 * ( aRn.y < 0.5 ? -1.0 : 1.0 );
        q = vec3( q.x * cos( pitch ) - q.y * sin( pitch ), q.x * sin( pitch ) + q.y * cos( pitch ), q.z ); q = vec3( q.x, q.y * cos( bank ) - q.z * sin( bank ), q.y * sin( bank ) + q.z * cos( bank ) );
        mat3 Y = mat3( f.x, 0.0, -f.y, 0.0, 1.0, 0.0, f.y, 0.0, f.x );
        vec3 wpos = aAt.xyz + p0 * air + Y * q * size * ( 0.9 + 0.25 * aRn.x ) + vec3( 0.0, 0.3 * size, 0.0 );
        vN = Y * n; vC = aCol; gl_Position = projectionMatrix * viewMatrix * vec4( wpos, 1.0 );
      }`,
    fragmentShader: `
      varying vec3 vN, vC; uniform float uLightsOut; uniform vec3 uKeyD, uKeyC, uFillD, uFillC, uUp, uDown, uLightsColor;
      void main() {
        vec3 n = normalize( vN ); float k = dot( n, uKeyD );
        vec3 l = mix( uDown, uUp, n.y * 0.5 + 0.5 ) + uKeyC * ( smoothstep( -0.05, 0.25, k ) + 0.35 * smoothstep( 0.2, -0.8, k ) ) + uFillC * max( 0.0, dot( n, uFillD ) );
        gl_FragColor = vec4( vC * mix( l, uLightsColor * 0.10 + 0.012, uLightsOut ), 1.0 );
      }`
  });
  const gulls = new Mesh(geometry, material);
  gulls.name = "gulls";
  gulls.frustumCulled = false;
  gulls.matrixAutoUpdate = false;
  court.add(gulls, {
    reflect: false
  });
  let timeSeconds = 0;
  court.onFrame(value => {
    timeSeconds = value.time;
  });
  return () => {
    if (timeSeconds - flightStart.value > gullPeriod) {
      flightStart.value = timeSeconds;
    }
  };
}
const pierRimBrace = [13.62, 4.52, 0];
const pierPostX = 14.42;
function pierSupports(hoop) {
  const value = hoop.c.std("wood");
  const fixed = hoop.fixed;
  const arm = hoop.arm;
  const color = scaleColor("#dcc79c", .85);
  const color2 = scaleColor(pierInk, 1.3);
  value.cyl(.2, .145, 5.5, {
    at: [pierPostX, 0, 0],
    color: scaleColor(railBrown, .95),
    top: driftwood,
    sides: 14,
    foot: .45
  });
  fixed.box(.72, .07, .72, {
    at: [pierPostX, .035, 0],
    color: color2,
    bevel: .015
  });
  for (const [item, item2] of [[.16, .225], [2.02, .19], [3.82, .175], [5.2, .16]]) {
    fixed.cyl(item2, item2, .11, {
      at: [pierPostX, item, 0],
      color: color2,
      sides: 14,
      bevel: .012
    });
  }
  fixed.sphere(.17, {
    at: [pierPostX, 5.56, 0],
    color: pierGold,
    sides: 12
  });
  for (let index = 0; index < 8; index++) {
    hoop.c.std("matte").cyl(.235, .235, .2, {
      at: [pierPostX, .32 + index * .2, 0],
      color: index % 2 ? scaleColor(pierCream, .85) : scaleColor(pierCoral, .8),
      sides: 14,
      cap: index === 7 ? "both" : "none"
    });
  }
  arm.beam([pierPostX - .1, 3.98, 0], [11.74, 3.72, 0], .15, .19, {
    color: scaleColor(railBrown, 1.05),
    bevel: .02
  });
  arm.beam([pierPostX - .12, 2.28, 0], [12.35, 3.66, 0], .12, .13, {
    color: scaleColor(railBrown, .9),
    bevel: .015
  });
  for (const item3 of [12.42, 13.1, 13.8]) {
    arm.box(.07, .23, .18, {
      at: [item3, 3.79 + (item3 - 12.42) * .095, 0],
      color: color2,
      bevel: .01
    });
  }
  for (const item4 of [-.62, .62]) {
    arm.box(.06, 1, .09, {
      at: [11.6, 3.45, item4],
      color: scaleColor(railBrown, .9),
      bevel: .01
    });
  }
  for (const item5 of [3.16, 3.72]) {
    arm.box(.08, .1, 1.5, {
      at: [11.66, item5, 0],
      color: scaleColor(railBrown, 1),
      bevel: .012
    });
  }
  for (const item6 of [-.62, .62]) {
    arm.beam([11.7, 3.18, item6], [12.5, 3.68, 0], .055, .055, {
      color: color2
    });
  }
  for (const item7 of [-.78, .78]) {
    arm.tube(hangingCurve([pierPostX - .05, 5.24, item7 * .1], [11.62, 4, item7], .07, 7), .021, {
      color,
      sides: 5,
      seg: 9
    });
    arm.tube(hangingCurve([pierPostX + .02, 2.05, item7 * .14], [11.66, 3.02, item7], .05, 6), .017, {
      color,
      sides: 5,
      seg: 9
    });
  }
  for (let index2 = 0; index2 < 6; index2++) {
    fixed.torus(.16, .021, {
      at: [pierPostX, 5.02 + index2 * .036, 0],
      color,
      sides: 12,
      tube: 5
    });
  }
  for (let index3 = 0; index3 < 5; index3++) {
    arm.torus(.125, .02, {
      at: [12 + index3 * .045, 3.745, 0],
      rot: [0, 0, Math.PI / 2],
      color,
      sides: 10,
      tube: 5
    });
  }
  const [pierRimBrace2, pierRimBrace3] = pierRimBrace;
  fixed.tube([[pierPostX - .12, 4.98, 0], [pierRimBrace2 + .25, 5.08, 0], [pierRimBrace2, 4.98, 0], [pierRimBrace2, 4.84, 0]], .02, {
    color: color2,
    sides: 6
  });
  fixed.lathe([[.02, .32], [.12, .2], [.15, .17]].reverse(), {
    at: [pierRimBrace2, pierRimBrace3, 0],
    color: scaleColor(pierGold, .8),
    sides: 10
  });
  fixed.cyl(.13, .13, .05, {
    at: [pierRimBrace2, pierRimBrace3 - .22, 0],
    color: scaleColor(pierGold, .8),
    sides: 10
  });
  for (let index4 = 0; index4 < 5; index4++) {
    const value2 = index4 / 5 * 6.283;
    fixed.pipe([pierRimBrace2 + Math.sin(value2) * .118, pierRimBrace3 - .18, Math.cos(value2) * .118], [pierRimBrace2 + Math.sin(value2) * .13, pierRimBrace3 + .17, Math.cos(value2) * .13], .01, {
      color: color2,
      sides: 4
    });
  }
  return [pierPostX, 3.7, 0];
}
const pierHoops = {
  support: pierSupports,
  board: "wood",
  boardColor: "#f3dfbd",
  boardLines: pierCoral,
  steel: scaleColor(pierInk, 1.4),
  accent: seaGreen,
  ring: "#ff4d14",
  net: {
    kind: "nylon",
    color: "#fff3df",
    tip: pierCoral
  },
  decal(drawing, second) {
    drawing.save();
    drawing.beginPath();
    drawing.rect(-89, -52, 178, 104);
    drawing.clip();
    drawing.globalAlpha = .5;
    paintStarburst(drawing, 0, 26, 130, 24, blendColors(pierGold, pierCream, .45), .13);
    drawing.globalAlpha = 1;
    drawing.fillStyle = cssColor(blendColors(pierGold, pierCream, .38));
    drawing.beginPath();
    drawing.arc(0, 26, 17, 0, Math.PI * 2);
    drawing.fill();
    for (const item of [-1, 1]) {
      drawing.save();
      drawing.scale(item, 1);
      const apply = (value, value2, value3, value4, value5) => {
        drawing.fillStyle = cssColor(value5);
        drawing.beginPath();
        drawing.moveTo(-94, 58);
        drawing.lineTo(-94, value2 - value3 * .3);
        for (let index = 0, index2 = value; index < value4; index++, index2 += value3) {
          const value6 = value3 * (.62 - index * .12);
          drawing.bezierCurveTo(index2 + value3 * .2, value2 - value6 * .35, index2 + value3 * .34, value2 - value6 * 1.3, index2 + value3 * .82, value2 - value6 * .98);
          drawing.bezierCurveTo(index2 + value3 * .58, value2 - value6 * .86, index2 + value3 * .54, value2 - value6 * .12, index2 + value3, value2 + index * 3);
        }
        drawing.quadraticCurveTo(-26, 52, -14, 58);
        drawing.fill();
      };
      apply(-100, 27, 34, 2, scaleColor(seaGreen, .62));
      apply(-96, 34, 30, 2, pierCream);
      apply(-96, 38, 30, 2, seaGreen);
      drawing.restore();
    }
    drawing.restore();
    environmentPaintText(drawing, second ? "LOW TIDE" : "HIGH TIDE", 0, -44, 60, 9, {
      color: scaleColor(pierCoral, .9),
      width: "expanded"
    });
  }
};
function addEclipse(court, uniforms) {
  const shaderMaterial = new ShaderMaterial({
    name: "pier-eclipse",
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...latticeUniforms,
      ...pierTimeUniforms(),
      uSun: uniforms.uSun
    },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.999999, p.w ); }",
    fragmentShader: `
      varying vec3 vDir; uniform float uTime, uLightsOut; uniform vec3 uSun, uLightsColor;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      void main() {
        vec3 r = normalize( vDir ); float e = asin( clamp( r.y, -1.0, 1.0 ) ) * 0.6366, az = atan( r.x, -r.z );
        float brush = kFbm( vec2( az * 2.2 + uTime * 0.004, e * 15.0 ) );
        vec3 col = mix( vec3( 0.190, 0.058, 0.040 ), vec3( 0.050, 0.022, 0.080 ), smoothstep( 0.0, 0.085, e + ( brush - 0.5 ) * 0.03 ) );
        col = mix( col, vec3( 0.010, 0.013, 0.055 ), smoothstep( 0.04, 0.40, e ) ) * ( 0.72 + 0.6 * brush );
        float band = dot( r, normalize( vec3( 0.62, 0.42, 0.50 ) ) ); band = exp( -band * band * 16.0 ) * smoothstep( 0.35, 0.75, kFbm( vec2( az * 3.0, e * 9.0 ) + 7.0 ) );
        col += vec3( 0.030, 0.026, 0.060 ) * band;
        if ( e > 0.0 ) {
          // Cells of a degree and a half, fewer per row toward the zenith.
          vec2 p = vec2( az * 40.0 * cos( ( floor( e * 62.0 ) + 0.5 ) / 62.0 * 1.5708 ), e * 62.0 ), id = floor( p ), f = fract( p ) - 0.5; vec3 h = kHash3( id );
          float mag = pow( h.z, 6.0 ), aa = fwidth( e ) * 62.0, d = length( f - ( h.xy - 0.5 ) * 0.7 );
          col += mix( vec3( 1.0, 0.86, 0.72 ), vec3( 0.75, 0.86, 1.0 ), h.x ) * smoothstep( aa * 1.5 + 0.06 * mag, 0.0, d ) * ( 0.25 + 2.4 * mag ) * step( 0.42 - 0.3 * band, h.y )
            * ( 0.7 + 0.3 * sin( uTime * ( 1.0 + h.x * 3.0 ) + h.y * 40.0 ) ) * smoothstep( 0.03, 0.20, e );
        }
        col += uLightsColor * pow( max( 0.0, dot( r, uSun ) ), 26.0 ) * 0.10;
        gl_FragColor = vec4( col, uLightsOut * 0.93 );
      }`
  });
  const mesh = new Mesh(new SphereGeometry(10, 32, 20), shaderMaterial);
  mesh.name = "eclipse";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = -12;
  court.add(mesh, {
    reflect: false
  });
  court.onFrame(value => {
    mesh.visible = value.lightsOut > .002;
  });
}
const coasterPath = [[13.5, 5.2, -36], [17.5, 9.4, -36.4], [21.5, 14.2, -37], [24.4, 14.6, -37.6], [27.6, 9.6, -38.2], [31.5, 4.2, -38.6], [36.5, 3.6, -38.6], [41.5, 7.4, -38.4], [46.5, 11.2, -38.4], [51.5, 8.6, -39], [57, 5.2, -41], [61.5, 6.6, -45.5], [59, 8.4, -50.5], [52, 6.4, -52.2], [44, 9.6, -52], [37, 5.4, -51.6], [30, 8.8, -51.4], [22, 5.2, -50.6], [15, 6.8, -47.6], [11.2, 5.4, -42], [11.4, 4.6, -38]];
const coasterCars = 6;
const lapSeconds = 21;
// Use gravity-based segment travel times to move six cars around a 21-second loop, sharing each car transform with its riders and spacing the cars 2.5 metres apart along the track.
function addCoaster(court, bulbs) {
  const trackCurve = new CatmullRomCurve3(coasterPath.map(item3 => new Vector3(...item3)), true, "centripetal");
  const segmentCount = 260;
  const trackPoints = trackCurve.getSpacedPoints(segmentCount);
  const trackLength = trackCurve.getLength();
  const supportColor = blendColors(pierCream, pierSkyColors.haze, .25);
  const tieColor = blendColors(pierPlum, pierSkyColors.haze, .35);
  const horizontalNormal = new Vector3();
  const trackTangent = new Vector3();
  court.part({
    at: [0, 0, 0],
    cast: false
  }, () => {
    const value = court.std("matte");
    const apply = (value5, value6, value7, color, value8) => {
      const items4 = [];
      for (let index6 = 0; index6 < segmentCount; index6 += value8) {
        trackTangent.subVectors(trackPoints[(index6 + 1) % segmentCount], trackPoints[(index6 - 1 + segmentCount) % segmentCount]).normalize();
        horizontalNormal.set(-trackTangent.z, 0, trackTangent.x).normalize();
        items4.push([trackPoints[index6].x + horizontalNormal.x * value5, trackPoints[index6].y + value6, trackPoints[index6].z + horizontalNormal.z * value5]);
      }
      value.tube(items4, value7, {
        color,
        sides: 4,
        closed: true,
        seg: 99
      });
    };
    for (const item3 of [-1, 1]) {
      apply(item3 * .55, 0, .09, newColor(pierCoral), 2);
      apply(item3 * 1, .75, .045, scaleColor(supportColor, 1), 4);
      apply(item3 * .55, -.55, .08, scaleColor(supportColor, .9), 4);
    }
    const value2 = 5;
    let values = null;
    for (let index3 = 0; index3 < segmentCount; index3 += value2) {
      const point = trackPoints[index3];
      trackTangent.subVectors(trackPoints[(index3 + 1) % segmentCount], trackPoints[(index3 - 1 + segmentCount) % segmentCount]).normalize();
      horizontalNormal.set(-trackTangent.z, 0, trackTangent.x).normalize();
      const value3 = .95 + (point.y - seaLevel) * .07;
      const apply2 = (first, second) => {
        const value5 = .85 + (point.y - second) / (point.y - seaLevel) * value3;
        return [point.x + horizontalNormal.x * first * value5, second, point.z + horizontalNormal.z * first * value5];
      };
      const matches = point.z > -45;
      for (const item4 of [-1, 1]) {
        value.beam(apply2(item4, seaLevel - .5), apply2(item4, point.y + .8), .17, .17, {
          color: item4 > 0 || !matches ? supportColor : scaleColor(supportColor, .9),
          seg: 99
        });
      }
      const maxValue = Math.max(1, Math.floor((point.y - seaLevel) / 2.5));
      const items = [];
      for (let index4 = 0; index4 <= maxValue; index4++) {
        const value4 = seaLevel + .8 + index4 * 2.5;
        if (value4 > point.y - .4) {
          break;
        }
        value.beam(apply2(-1, value4), apply2(1, value4), .09, .14, {
          color: scaleColor(supportColor, .82),
          seg: 99
        });
        items.push([new Vector3(...apply2(-1, value4)), new Vector3(...apply2(1, value4))]);
      }
      if (values && matches) {
        for (let index5 = 0; index5 < Math.min(values.length, items.length); index5++) {
          const [items2, items3] = [values[index5], items[index5]];
          value.beam([items2[1].x, items2[1].y, items2[1].z], [items3[1].x, items3[1].y, items3[1].z], .08, .13, {
            color: scaleColor(supportColor, .9),
            seg: 99
          });
          if (index5 + 1 < items.length) {
            value.beam([items2[1].x, items2[1].y, items2[1].z], [items[index5 + 1][1].x, items[index5 + 1][1].y, items[index5 + 1][1].z], .05, .11, {
              color: scaleColor(supportColor, .82),
              seg: 99
            });
          }
          if (index5 + 1 < values.length) {
            value.beam([items3[1].x, items3[1].y, items3[1].z], [values[index5 + 1][1].x, values[index5 + 1][1].y, values[index5 + 1][1].z], .05, .11, {
              color: scaleColor(supportColor, .82),
              seg: 99
            });
          }
        }
      }
      value.beam([point.x - horizontalNormal.x * 1.05, point.y - .1, point.z - horizontalNormal.z * 1.05], [point.x + horizontalNormal.x * 1.05, point.y - .1, point.z + horizontalNormal.z * 1.05], .14, .1, {
        color: tieColor,
        seg: 99
      });
      values = items;
    }
  });
  for (let index = 0; index < segmentCount; index += 1) {
    if (!(trackPoints[index].z < -44 && index % 2)) {
      bulbs.bulb([trackPoints[index].x, trackPoints[index].y + .82, trackPoints[index].z + 1.02], .085, bulbWhite, 1);
    }
  }
  const cumulativeTravelTimes = new Float32Array(segmentCount + 1);
  const energyReferenceHeight = Math.max(...trackPoints.map(item3 => item3.y)) + 1.6;
  for (let index2 = 0; index2 < segmentCount; index2++) {
    cumulativeTravelTimes[index2 + 1] = cumulativeTravelTimes[index2] + trackLength / segmentCount / Math.sqrt(2 * 9.8 * (energyReferenceHeight - trackPoints[index2].y));
  }
  const totalTravelTime = cumulativeTravelTimes[segmentCount];
  const carBuilder = court.b.part();
  carBuilder.layer("car", court.surface({
    baked: false
  }), {
    baked: false,
    whole: true
  }).prism([[-1, .1], [.75, .1], [1.15, .55], [.6, .85], [-.9, .85], [-1.05, .5]], 1.25, {
    color: scaleColor("#ffffff", .85),
    top: "#ffffff",
    bevel: .06
  });
  const finishGeometry = value => {
    const group = new Group();
    value.finish(group, null, 0);
    return group.children[0].geometry;
  };
  const riderBuilder = court.b.part();
  const riderLayer = riderBuilder.layer("riders", court.surface({
    baked: false
  }), {
    baked: false,
    whole: true
  });
  const skinColors = ["#e0a27c", "#a86a48", "#f0bd98", "#c4825a"];
  const hairColors = ["#7a3f2c", "#4a2c3a", "#e0a850", "#8a3a4a"];
  const shirtColors = [pierCream, "#58b5b0", pierGold, pierLilac];
  [[.2, -.32], [.2, .32], [-.55, -.32], [-.55, .32]].forEach(([item3, item4], index3) => {
    const color = skinColors[index3];
    riderLayer.sphere(.175, {
      at: [item3, 1.36, item4],
      color,
      sides: 7
    });
    riderLayer.sphere(.19, {
      at: [item3 - .05, 1.42, item4],
      color: hairColors[index3],
      sides: 7,
      scale: [1, .85, 1]
    });
    riderLayer.lathe([[.24, .75], [.25, 1.05], [.09, 1.2]], {
      at: [item3, 0, item4],
      color: shirtColors[index3],
      sides: 7
    });
    if (index3 < 3) {
      for (const item5 of [-1, 1]) {
        riderLayer.pipe([item3, 1.1, item4 + item5 * .21], [item3 - .16, 1.66, item4 + item5 * .24], .045, {
          color,
          sides: 4,
          seg: 9
        });
      }
    }
  });
  const carInstances = Array.from({
    length: coasterCars
  }, (first, second) => ({
    color: second === 0 ? pierGold : second % 2 ? pierCoral : seaGreen
  }));
  const train = buildInstances(finishGeometry(carBuilder), court.surface({
    roughness: .4,
    paint: .15,
    baked: false,
    vertexColors: true
  }), carInstances, {
    cast: false,
    receive: false
  });
  const riders = buildInstances(finishGeometry(riderBuilder), court.surface({
    roughness: .9,
    baked: false,
    vertexColors: true
  }), carInstances.map(() => ({
    color: "#ffffff"
  })), {
    cast: false,
    receive: false
  });
  riders.instanceMatrix = train.instanceMatrix;
  for (const [item, item2] of [[train, "coaster:train"], [riders, "coaster:riders"]]) {
    item.name = item2;
    item.frustumCulled = false;
    court.add(item, {
      reflect: false
    });
  }
  const carTransform = new Matrix4();
  const carForward = new Vector3();
  const carUp = new Vector3();
  const carSide = new Vector3();
  const carPosition = new Vector3();
  const trackIndexAtTime = value => {
    let result = 0;
    let segmentCount2 = segmentCount;
    for (; segmentCount2 - result > 1;) {
      const value2 = result + segmentCount2 >> 1;
      if (cumulativeTravelTimes[value2] <= value) {
        result = value2;
      } else {
        segmentCount2 = value2;
      }
    }
    return result + (value - cumulativeTravelTimes[result]) / (cumulativeTravelTimes[result + 1] - cumulativeTravelTimes[result]);
  };
  court.onFrame(value => {
    const value2 = trackIndexAtTime((value.time / lapSeconds % 1 + 1) % 1 * totalTravelTime);
    for (let index3 = 0; index3 < coasterCars; index3++) {
      const value3 = (value2 - index3 * (2.5 * segmentCount / trackLength) + segmentCount) % segmentCount;
      const value4 = Math.floor(value3) % segmentCount;
      const trackPoint = trackPoints[value4];
      const trackPoint2 = trackPoints[(value4 + 1) % segmentCount];
      carPosition.copy(trackPoint).lerp(trackPoint2, value3 - Math.floor(value3));
      carForward.subVectors(trackPoints[(value4 + 2) % segmentCount], trackPoints[(value4 - 1 + segmentCount) % segmentCount]).normalize();
      carSide.crossVectors(carForward, carUp.set(0, 1, 0)).normalize();
      carUp.crossVectors(carSide, carForward);
      carTransform.makeBasis(carForward, carUp, carSide).setPosition(carPosition);
      train.setMatrixAt(index3, carTransform);
    }
    train.instanceMatrix.needsUpdate = true;
  });
}
function addTowerRide(court, bulbs) {
  const at = [-16.4, 0, -21.5];
  const value = 9.3;
  court.part({
    at,
    cast: false
  }, () => {
    const value3 = court.std("satin");
    const value4 = court.std("wood");
    const apply = value10 => 2 - value10 / value * 1.05;
    value4.cyl(2.9, 2.9, .3, {
      at: [0, -.3, 0],
      color: "#a78468",
      sides: 18
    });
    for (let index2 = 0; index2 < 8; index2++) {
      const value5 = index2 / 8 * 6.283;
      value4.cyl(.2, .24, 3.8, {
        at: [Math.sin(value5) * 2.5, seaLevel - .8, Math.cos(value5) * 2.5],
        color: pierShadow,
        sides: 7
      });
    }
    const value6 = 16;
    for (let index3 = 0; index3 < value6; index3++) {
      value3.lathe(Array.from({
        length: 6
      }, (first, second) => [apply(second / 5 * value), second / 5 * value]), {
        rot: [0, index3 / value6 * Math.PI * 2, 0],
        arc: Math.PI * 2 / value6 + .004,
        sides: 1,
        color: index3 % 2 ? scaleColor(pierCream, .95) : pierCoral
      });
    }
    const value7 = 3.1;
    const value8 = 84;
    const apply2 = (first, second) => Array.from({
      length: value8 + 1
    }, (first2, second2) => {
      const ratio = second2 / value8;
      const value10 = (1 - ratio) * (value - 1.1) + .35;
      const value11 = ratio * value7 * Math.PI * 2 + .9;
      const value12 = apply(value10) + first;
      return [Math.sin(value11) * value12, value10 + second, Math.cos(value11) * value12];
    });
    const [items, items2, items3] = [apply2(0, .05), apply2(.72, 0), apply2(.78, .34)];
    for (let index4 = 0; index4 < value8; index4++) {
      value3.patch(items2[index4], items2[index4 + 1], items[index4 + 1], items[index4], {
        color: pierGold,
        nu: 1,
        nv: 1
      });
      value3.patch(items[index4], items[index4 + 1], items2[index4 + 1], items2[index4], {
        color: scaleColor(pierGold, .55),
        nu: 1,
        nv: 1
      });
      value3.patch(items2[index4], items2[index4 + 1], items3[index4 + 1], items3[index4], {
        color: seaGreen,
        nu: 1,
        nv: 1
      });
      value3.patch(items3[index4], items3[index4 + 1], items2[index4 + 1], items2[index4], {
        color: scaleColor(seaGreen, .7),
        nu: 1,
        nv: 1
      });
      if (index4 % 2 === 0) {
        bulbs.bulb([items3[index4][0], items3[index4][1] + .06, items3[index4][2]], .07, bulbWhite, 2);
      }
    }
    value3.cyl(1.45, 1.45, .16, {
      at: [0, value, 0],
      color: seaGreen,
      sides: 18,
      bevel: .03
    });
    for (let index5 = 0; index5 < 9; index5++) {
      const value9 = index5 / 9 * 6.283;
      value3.cyl(.06, .06, 1.15, {
        at: [Math.sin(value9) * 1.2, value + .16, Math.cos(value9) * 1.2],
        color: pierCream,
        sides: 6
      });
    }
    value3.cyl(.78, .78, 1.15, {
      at: [0, value + .16, 0],
      color: scaleColor(pierPlum, 1.1),
      sides: 14,
      cap: "none"
    });
    for (let index6 = 0; index6 < 14; index6++) {
      value3.lathe([[1.62, value + 1.3], [.95, value + 1.78], [.4, value + 2.45], [.02, value + 3.1]], {
        rot: [0, index6 / 14 * Math.PI * 2, 0],
        arc: Math.PI * 2 / 14 + .004,
        sides: 1,
        color: index6 % 2 ? pierCream : pierCoral
      });
    }
    value3.sphere(.2, {
      at: [0, value + 3.15, 0],
      color: pierGold,
      sides: 10
    });
  });
  for (let index = 0; index < 18; index++) {
    const value2 = index / 18 * 6.283;
    bulbs.bulb([at[0] + Math.sin(value2) * 1.62, value + 1.26, at[2] + Math.cos(value2) * 1.62], .075, bulbWhite, 2);
  }
}
const highStrikerBase = [6.95, 0, -12.7];
const strikerHeight = 6.3;
const strikerLabels = ["PLANKTON", "SHRIMP", "MACKEREL", "MARLIN", "LEVIATHAN"];
// Animate the bouncing puck, accept only stronger hits until it lands and fire sparks once at the bell for strikes of at least 0.98 strength.
function addHighStriker(court, bulbs) {
  court.b.group({
    at: highStrikerBase
  }, () => {
    const value2 = court.std("wood");
    const value3 = court.std("satin");
    value2.box(1.25, .34, 1.1, {
      at: [0, .17, .05],
      color: scaleColor(pierPlum, 1.1),
      bevel: .03
    });
    value3.cyl(.24, .27, .14, {
      at: [0, .34, .32],
      color: pierCoral,
      sides: 14,
      bevel: .03
    });
    value2.box(.74, strikerHeight - .3, .14, {
      at: [0, strikerHeight / 2 + .2, -.12],
      color: pierCream,
      bevel: .02
    });
    for (const item2 of [-1, 1]) {
      value3.box(.07, strikerHeight - .2, .2, {
        at: [item2 * .41, strikerHeight / 2 + .22, -.1],
        color: pierCoral,
        bevel: .015
      });
      value3.beam([item2 * .42, 2.2, -.2], [item2 * .42, .1, -1], .07, .07, {
        color: pierShadow
      });
    }
    addSign(court, {
      at: [0, strikerHeight / 2 + .25, -.044],
      size: [.7, strikerHeight - .7],
      kind: "board",
      ppm: 150,
      draw(drawing, y, z) {
        const items = [scaleColor(seaGreen, .9), seaGreen, blendColors(seaGreen, pierGold, .6), pierGold, pierCoral];
        const ratio = z / 5;
        for (let index3 = 0; index3 < 5; index3++) {
          drawing.fillStyle = `#${newColor(items[index3]).getHexString()}`;
          drawing.fillRect(0, z - (index3 + 1) * ratio, y, ratio);
          environmentPaintText(drawing, strikerLabels[index3], y * .27, z - (index3 + .5) * ratio, ratio * .8, y * .26, {
            color: index3 > 1 ? pierInk : pierCream,
            rotate: -Math.PI / 2,
            width: "condensed"
          });
          drawing.fillStyle = "rgba(46,22,53,0.55)";
          for (let index4 = 0; index4 < 4; index4++) {
            drawing.fillRect(y * .86, z - index3 * ratio - index4 * ratio / 4 - 2, y * (index4 ? .08 : .14), 3);
          }
        }
        drawing.fillStyle = `#${newColor(pierInk).getHexString()}`;
        drawing.fillRect(y * .58, 0, y * .16, z);
      }
    });
    const value4 = Array.from({
      length: 24
    }, (first, second) => {
      const value5 = second / 24 * 6.283;
      const value6 = second % 2 ? .52 : .86;
      return [Math.cos(value5) * value6, Math.sin(value5) * value6];
    });
    value3.prism(value4, .08, {
      at: [0, strikerHeight + .55, -.12],
      color: pierGold,
      bevel: .015
    });
    value3.cyl(.42, .42, .06, {
      at: [0, strikerHeight + .55, -.07],
      rot: [Math.PI / 2, 0, 0],
      color: pierCoral,
      sides: 18
    });
    value3.lathe([[.27, 0], [.24, .06], [.17, .2], [.08, .27], [.01, .28]], {
      at: [.06, strikerHeight + .42, .1],
      color: "#ffcf5a",
      sides: 14
    });
    value3.pipe([.75, .05, .5], [.5, 1.25, .1], .026, {
      color: "#b98a5a",
      sides: 6
    });
    value3.cyl(.12, .12, .34, {
      at: [.78, .02, .38],
      rot: [Math.PI / 2, .4, 0],
      color: pierCoral,
      sides: 10,
      bevel: .02
    });
  });
  for (let index = 0; index < 15; index++) {
    for (const item of [-1, 1]) {
      bulbs.bulb([highStrikerBase[0] + item * .41, .75 + index * .4, highStrikerBase[2] + .06], .055, index > 11 ? "#ff8f6a" : bulbWhite, 3, {
        chase: 1 - index / 15
      });
    }
  }
  for (let index2 = 0; index2 < 12; index2++) {
    const value = index2 / 12 * 6.283;
    bulbs.bulb([highStrikerBase[0] + Math.cos(value) * .86, strikerHeight + .55 + Math.sin(value) * .86, highStrikerBase[2]], .055, bulbWhite, 3);
  }
  const puck = court.part({
    at: [highStrikerBase[0] + .11, .5, highStrikerBase[2] + .02],
    cast: false
  }, () => {
    court.std("satin").box(.24, .13, .12, {
      color: pierCoral,
      bevel: .03
    });
  });
  const bellSparks = addBurst(court, {
    kind: "sparks",
    from: [[highStrikerBase[0], strikerHeight + .55, highStrikerBase[2] + .2, .3, .1]],
    count: 70
  });
  const restHeight = .52;
  let verticalVelocity = 0;
  let puckHeight = restHeight;
  let suppressBellSparks = false;
  let peakStrike = 0;
  court.onFrame(value2 => {
    if (!(puckHeight <= restHeight && verticalVelocity <= 0)) {
      verticalVelocity -= 9.8 * value2.dt;
      puckHeight += verticalVelocity * value2.dt;
      if (puckHeight > strikerHeight + .18) {
        puckHeight = strikerHeight + .18;
        verticalVelocity = -Math.abs(verticalVelocity) * .25;
        if (!suppressBellSparks) {
          suppressBellSparks = true;
          bellSparks.fire();
        }
      }
      if (puckHeight < restHeight) {
        puckHeight = restHeight;
        verticalVelocity = verticalVelocity < -1.4 ? -verticalVelocity * .28 : 0;
        peakStrike = 0;
      }
      puck.position.y = puckHeight;
    }
  });
  return value2 => {
    if (!(value2 <= peakStrike)) {
      peakStrike = value2;
      suppressBellSparks = value2 < .98;
      verticalVelocity = Math.sqrt(2 * 9.8 * (strikerHeight - restHeight + .4) * Math.max(.05, value2)) * (value2 >= .98 ? 1.12 : 1);
      puckHeight = Math.max(puckHeight, restHeight + .001);
    }
  };
}
function hangPierFlags(court) {
  const colors = [pierCoral, pierCream, seaGreen, pierGold, pierLilac];
  court.part({
    at: [0, 0, 0],
    cast: false
  }, () => {
    addBunting(court, {
      path: [[5.9, 5.5, -9.05], [11.8, 5.4, -9.05], [17.6, 5.2, -9.05]],
      colors,
      gap: .34,
      size: [.2, .28],
      sag: .35,
      shape: "triangle",
      free: .8
    });
    addBunting(court, {
      path: [[-17.6, 5.2, -9.05], [-11.8, 5.4, -9.05], [-5.9, 5.5, -9.05]],
      colors,
      gap: .34,
      size: [.2, .28],
      sag: .35,
      shape: "triangle",
      free: .8
    });
  });
}
const wavesGLSL = `
  float pSwell( vec2 p ) {
    float t = uTime;
    return sin( p.y * 0.42 + p.x * 0.11 + t * 0.85 + sin( p.x * 0.13 ) ) * 0.5 + sin( p.y * 0.86 - p.x * 0.38 + t * 1.25 ) * 0.28 + sin( p.y * 0.55 + p.x * 0.63 + t * 1.05 ) * 0.22;
  }`;
function addSea(court, uniforms) {
  const matches = court.quality.detail > 0;
  const value = matches ? 128 : 72;
  const items = [];
  for (let index = 7; index < 90; index *= matches ? 1.075 : 1.14) {
    items.push(index);
  }
  items.push(130, 220, 420, 1200, 24e3);
  const float32Array = new Float32Array(items.length * (value + 1) * 3);
  const items2 = [];
  items.forEach((item, index2) => {
    for (let index3 = 0; index3 <= value; index3++) {
      const value2 = index3 / value * Math.PI * 2;
      const value3 = index3 + index2 * (value + 1);
      float32Array[value3 * 3] = Math.cos(value2) * item;
      float32Array[value3 * 3 + 2] = -Math.sin(value2) * item;
      if (index3 < value && index2 < items.length - 1) {
        items2.push(value3, value3 + value + 1, value3 + value + 2, value3, value3 + value + 2, value3 + 1);
      }
    }
  });
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new BufferAttribute(float32Array, 3));
  bufferGeometry.setIndex(items2);
  const shaderMaterial = new ShaderMaterial({
    name: "pier-sea",
    uniforms: {
      ...latticeUniforms,
      ...pierTimeUniforms(),
      ...pierSkyUniforms(uniforms),
      uSunK: uniforms.uSunK,
      uDeep: {
        value: newColor("#123c55")
      },
      uThin: {
        value: newColor("#2f8f8e")
      },
      uGold: {
        value: newColor("#ffbf62")
      },
      uHot: {
        value: newColor("#fff0c4")
      }
    },
    vertexShader: `
      varying vec3 vP; uniform float uTime; ${wavesGLSL}
      void main() {
        vec3 p = position; p.y = ${seaLevel.toFixed(2)} + pSwell( p.xz ) * 0.24 * ( 1.0 - smoothstep( 40.0, 90.0, length( p.xz ) ) ); vP = p;
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
        // The horizon lies far behind the far plane of the camera.
        gl_Position.z = min( gl_Position.z, gl_Position.w * 0.99999 );
      }`,
    fragmentShader: `
      varying vec3 vP; uniform float uTime, uLightsOut, uSunK; uniform vec3 uDeep, uThin, uGold, uHot, uLightsColor;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      ${pierSkyGLSL}
      ${wavesGLSL}
      float pRip( vec2 p ) { return kNoise( p + vec2( uTime * 0.21, uTime * 0.62 ) ) + 0.55 * kNoise( p * 2.13 + vec2( -uTime * 0.52, uTime * 0.71 ) ) + 0.3 * kNoise( p * 4.6 + vec2( uTime * 0.6, uTime * 0.9 ) ); }
      // Dashes that light up for a moment, each at its own time.
      float pGlint( vec2 q, float need ) {
        q.x += kHash( floor( q.y ) ) * 7.0; vec2 id = floor( q ), f = fract( q ) - 0.5; vec3 h = kHash3( id );
        float on = smoothstep( need, need + 0.22, 0.5 + 0.5 * sin( uTime * ( 1.4 + 2.4 * h.x ) + h.y * 40.0 ) ), len = 0.25 + 0.75 * h.z;
        return on * smoothstep( 0.5, 0.2, length( vec2( ( f.x - ( h.x - 0.5 ) * 0.2 ) / len, f.y ) ) );
      }
      void main() {
        vec3 V = cameraPosition - vP; float dist = length( V ); V /= dist; vec2 p = vP.xz, fw = max( fwidth( p ), vec2( 1e-4 ) ); float px = max( fw.x, fw.y );
        // The same place as an angle around the pier and an angle below the horizon: patterns drawn in these keep their size on the
        // screen all the way out, and still stay where they are when the camera moves.
        vec2 o = p - vec2( 0.0, 8.0 ), an = vec2( atan( o.x, -o.y ), 5.9 / length( o ) );
        float band = kNoise( vec2( an.x * 7.0, an.y * 62.0 - uTime * 0.06 ) ) * 0.6 + kNoise( vec2( an.x * 23.0 + uTime * 0.05, an.y * 170.0 + uTime * 0.11 ) ) * 0.4;
        // Slopes: the swell as it was modelled, ripples from noise, both gone before they are smaller than a pixel.
        float h0 = pSwell( p ), sx = pSwell( p + vec2( 0.4, 0.0 ) ) - h0, sz = pSwell( p + vec2( 0.0, 0.4 ) ) - h0; vec2 sl = vec2( sx, sz ) * 0.62 / ( 1.0 + px * 0.6 );
        float e = max( 0.05, px * 0.8 ), a = 0.085 / ( 1.0 + px * 2.2 ); vec2 q = p * vec2( 0.8, 1.5 );
        float r0 = pRip( q ); sl += vec2( pRip( q + vec2( e, 0.0 ) ) - r0, pRip( q + vec2( 0.0, e ) ) - r0 ) / e * a;
        vec3 N = normalize( vec3( -sl.x, 1.0, -sl.y ) );
        float nv = max( dot( N, V ), 0.0 ), fr = 0.03 + 0.62 * pow( 1.0 - nv, 3.5 );
        // A rough sea at a flat angle mirrors the sky well above the horizon, which is what makes it darker than the air behind it.
        vec3 R = reflect( -V, N ); R.y = abs( R.y ) + 0.22 + 0.42 * band; R = normalize( R );
        vec3 body = mix( uDeep, uThin, clamp( 0.10 + band * 0.42 + h0 * 0.24 + sl.y * 1.1, 0.0, 1.0 ) );
        vec3 col = mix( body, pSky( R ) * 0.78, fr * ( 0.62 + 0.5 * band ) );
        // The lane below the sun: as wide as the disc at the horizon, wider toward the pier, ragged at its edges.
        vec2 d = normalize( -V.xz ), s = normalize( uSun.xz ); float low = asin( clamp( V.y, 0.0, 1.0 ) ), off = atan( d.x * s.y - d.y * s.x, dot( d, s ) );
        float w = 0.085 + 0.42 * low, k = off / w + ( band - 0.5 ) * 0.9 + sl.x * 2.0, lane = exp( -k * k ), wide = exp( -off * off / ( 0.20 + low ) );
        vec2 g = an / vec2( 0.0105, 0.0019 );
        // They come in sets, where a swell happens to face the sun.
        float gl = ( pGlint( g, 0.50 ) + 0.7 * pGlint( g * vec2( 0.62, 0.66 ) + 13.7, 0.64 ) ) * smoothstep( 0.30, 0.62, band );
        col += uSunK * ( uGold * ( 0.05 * wide + lane * ( 0.16 + 0.55 * band * band ) ) + mix( uGold, uHot, lane ) * gl * ( 2.3 * lane + 0.24 * wide ) );
        // Air.
        col = mix( col, pSky( vec3( -V.x, 0.0, -V.z ) ) * 0.9, ( 1.0 - exp( -dist / 1100.0 ) ) * 0.72 );
        if ( uLightsOut > 0.003 ) {
          // Rings run outward from the pier, and only the crests answer.
          float r = length( p * vec2( 0.8, 1.0 ) ), ring = exp( -fract( uTime * 0.42 - r * 0.026 ) * 4.5 ), crest = smoothstep( 0.45, 0.95, r0 / 1.85 + h0 * 0.22 ), veins = smoothstep( 0.10, 0.0, abs( r0 / 1.85 - 0.52 ) ) * 0.4;
          vec3 dark = col * 0.035 + uLightsColor * ( ( crest + veins ) * ( 0.05 + 0.85 * ring ) * exp( -dist / 55.0 ) + lane * ( 0.06 + 1.1 * gl ) * 0.55 );
          col = mix( col, dark, uLightsOut );
        }
        gl_FragColor = vec4( col, 1.0 );
      }`
  });
  const mesh = new Mesh(bufferGeometry, shaderMaterial);
  mesh.name = "sea";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 880;
  return court.add(mesh, {
    reflect: false
  });
}
const coastalHaze = blendColors(pierSkyColors.horizon, pierSkyColors.away, .45);
const coastalRock = blendColors(pierCream, pierSkyColors.haze, .25);
const lighthousePoint = [-92, seaLevel + 18, -118];
function addCoast(court, uniforms) {
  addTerrain(court, {
    kind: "hills",
    at: [0, seaLevel - .5, 0],
    arc: [-96, -38],
    radius: [150, 250],
    layers: 2,
    height: [9, 24],
    span: 70,
    color: "#6d4a72",
    color2: "#54406c",
    haze: {
      color: coastalHaze,
      amount: .72
    },
    seed: 5
  });
  addTerrain(court, {
    kind: "hills",
    at: [0, seaLevel - .5, 0],
    arc: [66, 250],
    radius: [130, 260],
    layers: 3,
    height: [7, 30],
    span: 80,
    color: "#6a4c78",
    color2: "#4c3f6c",
    haze: {
      color: blendColors(coastalHaze, pierSkyColors.away, .4),
      amount: .7
    },
    seed: 9
  });
  addLighthouse(court, uniforms);
  addSailboats(court);
  addTrawlers(court, uniforms);
  addSteamer(court);
  addFlock(court, {
    at: [34, 17, -62],
    count: 9,
    radius: 16,
    speed: 4,
    size: .62,
    color: "#3f2f4a",
    glide: .6
  });
}
function addLighthouse(court, uniforms) {
  court.part({
    at: [lighthousePoint[0], seaLevel, lighthousePoint[2]],
    cast: false
  }, () => {
    const value2 = court.std("matte");
    const apply = value3 => blendColors(value3, coastalHaze, .5);
    value2.lathe([[14, -1], [9.5, 1.6], [6.5, 3.4], [2.2, 4.2], [.1, 4.3]], {
      color: apply("#4a3658"),
      top: apply("#7a5470"),
      sides: 9,
      squash: .6
    });
    for (let index = 0; index < 5; index++) {
      value2.cyl(1.75 - index * .16, 1.75 - (index + 1) * .16, 2.6, {
        at: [0, 4 + index * 2.6, 0],
        color: apply(index % 2 ? pierCream : pierCoral),
        sides: 12,
        cap: "none"
      });
    }
    value2.cyl(1.5, 1.5, .3, {
      at: [0, 17, 0],
      color: apply(pierInk),
      sides: 12
    });
    value2.cyl(.75, .75, 1.5, {
      at: [0, 17.3, 0],
      color: apply(pierCream),
      sides: 10
    });
    value2.lathe([[1.15, 0], [.5, .8], [.05, 1.4]], {
      at: [0, 18.8, 0],
      color: apply(pierCoral),
      sides: 10
    });
  });
  uniforms.bulb([lighthousePoint[0], lighthousePoint[1], lighthousePoint[2] + 1], .6, "#ffe2a0", 0, {
    survives: 1.3
  });
  const value = 190;
  const cylinderGeometry = new CylinderGeometry(5.5, .4, value, 20, 6, true);
  cylinderGeometry.translate(0, value / 2, 0);
  cylinderGeometry.rotateZ(-Math.PI / 2);
  const shaderMaterial = new ShaderMaterial({
    name: "pier-beam",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: {
      ...pierTimeUniforms(),
      uAt: {
        value: new Vector3(...lighthousePoint)
      },
      uWarm: {
        value: newColor("#ffdf9c")
      }
    },
    vertexShader: `
      varying vec3 vN, vV; varying float vS; uniform float uTime; uniform vec3 uAt;
      void main() {
        float a = uTime * 0.55 + float( gl_InstanceID ) * 3.14159, s = sin( a ), k = cos( a ); mat3 Y = mat3( k, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, k );
        vec3 p = uAt + Y * position; vS = position.x / ${value.toFixed(1)}; vN = Y * vec3( 0.0, normalize( position.yz + 1e-5 ) ); vV = normalize( cameraPosition - p ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      varying vec3 vN, vV; varying float vS; uniform float uLightsOut; uniform vec3 uWarm, uLightsColor;
      void main() {
        float edge = pow( abs( dot( normalize( vN ), normalize( vV ) ) ), 2.2 ), fall = ( 1.0 - vS ) * ( 0.25 + 0.75 * exp( -vS * 5.0 ) );
        gl_FragColor = vec4( mix( uWarm * 0.05, mix( uLightsColor, vec3( 1.0 ), 0.25 ) * 0.34, uLightsOut ) * edge * fall, 1.0 );
      }`
  });
  const instancedMesh = new InstancedMesh(cylinderGeometry, shaderMaterial, 2);
  instancedMesh.name = "lighthouse:beams";
  instancedMesh.frustumCulled = false;
  instancedMesh.matrixAutoUpdate = false;
  instancedMesh.renderOrder = -8;
  court.add(instancedMesh, {
    reflect: false
  });
}
function buildBoat(court, build) {
  const value = court.b.part();
  build(value.layer("boat", court.surface({
    baked: false
  }), {
    baked: false,
    whole: true
  }));
  const group = new Group();
  value.finish(group, null, 0);
  return group.children[0].geometry;
}
function addSailboats(court) {
  const boat = buildBoat(court, value => {
    value.prism([[-2.6, .7], [3.4, .9], [2.3, -.1], [-2.3, -.1]], 1.3, {
      color: scaleColor(pierPlum, .9),
      bevel: .1
    });
    value.pipe([.3, .7, 0], [.3, 8.6, 0], .06, {
      color: pierInk,
      sides: 4
    });
    value.prism([[.15, 1.4], [.15, 8.2], [-2.7, 1.5]], .05, {
      color: "#ffffff"
    });
    value.prism([[.5, 1.2], [.5, 7.2], [3.1, 1.1]], .05, {
      color: scaleColor("#ffffff", .85)
    });
  });
  const items = [[-52, -100, 30, 7, 1.1, pierCream], [58, -140, 60, 12, -1.3, "#ffb08a"], [128, -70, 34, 10, 1, pierCream], [20, -200, 90, 14, 1.5, pierCream], [-86, 24, 26, 9, -.9, "#ffb08a"], [-104, 6, 34, 8, 1.1, pierCream], [-74, -34, 20, 6, .8, pierCream]];
  const entry = buildInstances(boat, court.surface({
    baked: false,
    vertexColors: true,
    roughness: .9
  }), items.map(item => ({
    color: blendColors(item[5], coastalHaze, .25)
  })), {
    receive: false
  });
  entry.frustumCulled = false;
  entry.name = "sails";
  court.add(entry, {
    reflect: false
  });
  const matrix4 = new Matrix4();
  const euler = new Euler();
  court.onFrame(value => {
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      const value2 = item[2];
      const value3 = item[3];
      const value4 = item[4];
      const value5 = index * 1.9 + value.time * value4 / value2;
      const angle = Math.atan2(-Math.cos(value5) * value3 * value4, -Math.sin(value5) * value2 * value4);
      matrix4.makeRotationFromEuler(euler.set(Math.sin(value.time * .5 + index) * .03, angle, .05 + Math.sin(value.time * .7 + index * 2) * .05, "YXZ"));
      matrix4.setPosition(item[0] + Math.cos(value5) * value2, seaLevel + Math.sin(value.time * .8 + index * 1.7) * .18, item[1] + Math.sin(value5) * value3);
      entry.setMatrixAt(index, matrix4);
    }
    entry.instanceMatrix.needsUpdate = true;
  });
}
function addTrawlers(court, uniforms) {
  const apply = (first, second) => [[5.2, 0], [3.4, 1.15], [0, 1.6], [-3.6, 1.5], [-4.4, 1.1], [-4.4, -1.1], [-3.6, -1.5], [0, -1.6], [3.4, -1.15]].map(([item5, item6]) => [item5 * second, first + Math.max(0, item5) * .09, -item6 * second]);
  const boat = buildBoat(court, value2 => {
    value2.loft([apply(-1.3, .78), apply(.3, .92), apply(1.05, 1)], {
      color: "#ffffff",
      cap: "none"
    });
    value2.box(2.6, .14, 2.2, {
      at: [.95, 2.98, 0],
      color: "#ffffff",
      bevel: .03
    });
  });
  const boat2 = buildBoat(court, value2 => {
    const value3 = apply(1.25, 1.03);
    value2.loft([apply(1.05, 1), value3, value3], {
      colors: [pierCream, pierCream, "#9a7a62"],
      cap: "end"
    });
    value2.loft([apply(-.2, .93), apply(.16, .955)], {
      color: coastalRock,
      cap: "none"
    });
    value2.box(2.3, 1.7, 1.9, {
      at: [1, 2.05, 0],
      color: pierCream,
      bevel: .05
    });
    value2.box(.06, .6, 1.5, {
      at: [2.17, 2.35, 0],
      color: "#3a3f5c"
    });
    for (const item5 of [-1, 1]) {
      value2.box(1.5, .55, .06, {
        at: [1, 2.35, item5 * .96],
        color: "#3a3f5c"
      });
    }
    value2.pipe([-.6, 1.1, 0], [-.6, 7.6, 0], .09, {
      color: railBrown,
      sides: 6
    });
    for (const item6 of [-1, 1]) {
      value2.pipe([-.6, 2, 0], [-1.6, 5.6, item6 * 3.3], .06, {
        color: railBrown,
        sides: 5
      });
      value2.pipe([-.6, 7.4, 0], [-1.6, 5.6, item6 * 3.3], .02, {
        color: pierInk,
        sides: 3
      });
      value2.pipe([-.6, 7.4, 0], [item6 > 0 ? 5 : -4.2, 1.5, 0], .02, {
        color: pierInk,
        sides: 3
      });
    }
    for (let index = 0; index < 5; index++) {
      value2.torus(.26, .08, {
        at: [-3.4 + index * .05, 1.42 + index % 3 * .12, -.7 + index * .35],
        color: index % 2 ? pierCoral : "#ffe0b0",
        sides: 8,
        tube: 5
      });
    }
  });
  const items = [[52, 21, 2.6, pierCoral], [70, 9, 2.95, seaGreen], [-54, 20, .45, seaGreen], [-73, 5, .15, pierGold]];
  const value = court.surface({
    baked: false,
    vertexColors: true,
    roughness: .8,
    paint: .2
  });
  const instances = buildInstances(boat, value, items.map(item5 => ({
    color: scaleColor(item5[3], .95)
  })), {
    cast: false,
    receive: false
  });
  const instances2 = buildInstances(boat2, value, items.map(() => ({
    color: "#ffffff"
  })), {
    cast: false,
    receive: false
  });
  instances2.instanceMatrix = instances.instanceMatrix;
  for (const [item, item2] of [[instances, "trawlers"], [instances2, "trawlers:decks"]]) {
    item.frustumCulled = false;
    item.name = item2;
    court.add(item, {
      reflect: false
    });
  }
  for (const [item3, item4] of items) {
    uniforms.bulb([item3, seaLevel + 7.75, item4], .13, "#ffd9a0", 8, {
      survives: .7
    });
  }
  const matrix4 = new Matrix4();
  const euler = new Euler();
  court.onFrame(value2 => {
    for (let index = 0; index < items.length; index++) {
      matrix4.makeRotationFromEuler(euler.set(Math.sin(value2.time * .62 + index * 2.1) * .035, items[index][2], Math.sin(value2.time * .47 + index) * .02, "YXZ"));
      matrix4.setPosition(items[index][0], seaLevel + Math.sin(value2.time * .75 + index * 1.3) * .12, items[index][1]);
      instances.setMatrixAt(index, matrix4);
    }
    instances.instanceMatrix.needsUpdate = true;
  });
}
const steamerRange = 78;
const steamerCourse = [84, 128];
const steamerSpeed = 2.3;
function addSteamer(court) {
  const mesh = court.part({
    at: [steamerCourse[0], seaLevel, 0],
    cast: false,
    reflect: false
  }, () => {
    const value3 = court.std("matte");
    const value4 = court.std("glow");
    const apply = (first, second) => [[14, 0], [10.5, 1.7], [4, 2.7], [-7, 2.7], [-11.5, 2.1], [-13, 0], [-11.5, -2.1], [-7, -2.7], [4, -2.7], [10.5, -1.7]].map(([item3, item4]) => [item3 * first, second, -item4 * first]);
    value3.loft([apply(.9, -.6), apply(.96, .8), apply(1, 1.9)], {
      color: scaleColor(pierInk, 1.9)
    });
    value3.loft([apply(1, 1.9), apply(1.02, 2.3)], {
      color: pierCoral
    });
    value3.loft([apply(.95, -.1), apply(.965, .22)], {
      color: coastalRock,
      cap: "none"
    });
    value3.prism(apply(1, 0).map(([item3,, item4]) => [item3, -item4]), .12, {
      at: [0, 2.2, 0],
      rot: [-Math.PI / 2, 0, 0],
      color: "#c49a74"
    });
    value3.box(17.5, 1.9, 4, {
      at: [-.8, 3.2, 0],
      color: pierCream,
      bevel: .05
    });
    value3.box(19, .16, 4.9, {
      at: [-.8, 4.2, 0],
      color: "#c49a74"
    });
    value3.box(11.5, 1.7, 3.2, {
      at: [-1.2, 5.1, 0],
      color: pierCream,
      bevel: .05
    });
    value3.box(13, .14, 4.1, {
      at: [-1.2, 6, 0],
      color: seaGreen
    });
    value3.box(2.6, 1.5, 2.8, {
      at: [5, 5, 0],
      color: pierCream,
      bevel: .05
    });
    value3.box(3, .14, 3.2, {
      at: [5, 5.8, 0],
      color: pierCoral
    });
    value3.cyl(.72, .68, 3, {
      at: [-.5, 6, 0],
      color: pierCoral,
      sides: 14
    });
    value3.cyl(.74, .73, .5, {
      at: [-.5, 7.6, 0],
      color: pierGold,
      sides: 14
    });
    value3.cyl(.74, .76, .5, {
      at: [-.5, 8.7, 0],
      color: pierInk,
      sides: 14
    });
    for (const item of [-1, 1]) {
      value3.cyl(2.35, 2.35, 1.1, {
        at: [-1.5, 2.2, item * 3.15 - .55],
        rot: [Math.PI / 2, 0, 0],
        color: scaleColor(pierPlum, 1.2),
        sides: 22
      });
      for (let index = 0; index < 9; index++) {
        const value5 = index / 8 * Math.PI;
        value3.prism([[Math.cos(value5 - .09) * .8, Math.sin(value5 - .09) * .8], [Math.cos(value5 - .06) * 2.1, Math.sin(value5 - .06) * 2.1], [Math.cos(value5 + .06) * 2.1, Math.sin(value5 + .06) * 2.1], [Math.cos(value5 + .09) * .8, Math.sin(value5 + .09) * .8]], .06, {
          at: [-1.5, 2.2, item * 3.74],
          color: pierGold
        });
      }
      for (let index2 = 0; index2 < 15; index2++) {
        value4.box(.55, .72, .05, {
          at: [-8.4 + index2 * 1.12, 3.35, item * 2.02],
          color: newColor("#ffc46e").multiplyScalar(1.5),
          survives: .5,
          team: 1
        });
      }
      for (let index3 = 0; index3 < 9; index3++) {
        value4.box(.5, .62, .05, {
          at: [-5.8 + index3 * 1.15, 5.2, item * 1.62],
          color: newColor("#ffc46e").multiplyScalar(1.5),
          survives: .5,
          team: 1
        });
      }
    }
    const values = [[13.6, 2.6, 0], [8.5, 9.4, 0], [-.5, 9.3, 0], [-8.8, 9, 0], [-12.6, 2.6, 0]];
    for (const item2 of [8.5, -8.8]) {
      value3.pipe([item2, 2.3, 0], [item2, item2 > 0 ? 9.6 : 9.2, 0], .09, {
        color: railBrown,
        sides: 6
      });
    }
    for (let index4 = 0; index4 < values.length - 1; index4++) {
      const values2 = hangingCurve(values[index4], values[index4 + 1], .5, 9);
      for (let index5 = 0; index5 < values2.length - 1; index5++) {
        value3.pipe(values2[index5], values2[index5 + 1], .025, {
          color: pierShadow,
          sides: 3,
          seg: 99
        });
        value4.sphere(.13, {
          at: values2[index5],
          color: newColor("#ffd08a").multiplyScalar(2.2),
          sides: 5,
          survives: .7,
          team: 1
        });
      }
    }
    addSmoke(court, {
      at: [-.5, 9.3, 0],
      color: "#8a6480",
      count: 14,
      velocity: [-1.6, 1, .2],
      size: [.5, 3.2],
      life: 7,
      alpha: .3
    });
  });
  mesh.name = "steamer";
  const ratio = (steamerCourse[1] - steamerCourse[0]) / 2;
  const ratio2 = (steamerCourse[1] + steamerCourse[0]) / 2;
  const value = Math.PI * ratio;
  const value2 = 4 * steamerRange + 2 * value;
  court.onFrame(value3 => {
    let result = (value3.time * steamerSpeed + steamerRange * .55) % value2;
    let result2;
    let result3;
    let result4;
    if (result < 2 * steamerRange) {
      result2 = steamerCourse[0];
      result3 = steamerRange - result;
      result4 = Math.PI / 2;
    } else if ((result -= 2 * steamerRange) < value) {
      const ratio3 = result / ratio;
      result2 = ratio2 - Math.cos(ratio3) * ratio;
      result3 = -steamerRange - Math.sin(ratio3) * ratio;
      result4 = Math.PI / 2 - ratio3;
    } else if ((result -= value) < 2 * steamerRange) {
      result2 = steamerCourse[1];
      result3 = -steamerRange + result;
      result4 = -Math.PI / 2;
    } else {
      const ratio4 = (result - 2 * steamerRange) / ratio;
      result2 = ratio2 + Math.cos(ratio4) * ratio;
      result3 = steamerRange + Math.sin(ratio4) * ratio;
      result4 = -Math.PI / 2 - ratio4;
    }
    mesh.position.set(result2, seaLevel + Math.sin(value3.time * .6) * .1, result3);
    mesh.rotation.set(Math.sin(value3.time * .5) * .012, result4, Math.sin(value3.time * .41) * .008);
  });
}
const sprayJets = [[-3.9, -15.2, 1.7], [3.9, -15.2, 1.7], [-7.4, -17.7, 1.1], [7.4, -17.7, 1.1], [20.9, -4.5, .7], [20.9, 7.5, .7], [-20.9, 1.5, .7], [-20.9, 10, .7]];
// Seed foam and droplet instances at eight spray sites and return a trigger that can amplify the first four only after more than 3.4 seconds since the previous hit.
function addSeaSpray(court, uniforms) {
  const particleCount = Math.max(20, Math.round(84 * court.quality.density)) * sprayJets.length;
  const spraySites = new Float32Array(particleCount * 4);
  const particleSeeds = new Float32Array(particleCount * 4);
  for (let index = 0; index < particleCount; index++) {
    const value = index % sprayJets.length;
    spraySites.set([...sprayJets[value], value], index * 4);
    particleSeeds.set([court.rng.next(), court.rng.next(), court.rng.next(), court.rng.next()], index * 4);
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("aS", new InstancedBufferAttribute(spraySites, 4));
  geometry.setAttribute("aR", new InstancedBufferAttribute(particleSeeds, 4));
  geometry.instanceCount = particleCount;
  const hitTimeAndStrength = {
    value: new Vector2(-1e3, 0)
  };
  const material = new ShaderMaterial({
    name: "pier-spray",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      ...latticeUniforms,
      ...pierTimeUniforms(),
      uSun: uniforms.uSun,
      uHit: hitTimeAndStrength,
      uPale: {
        value: newColor("#c8b6dc")
      },
      uGold: {
        value: newColor("#ffdcae")
      }
    },
    vertexShader: `
      attribute vec4 aS, aR; varying vec2 vQ; varying vec4 vC; varying vec2 vD; uniform float uTime, uLightsOut; uniform vec2 uHit; uniform vec3 uSun, uPale, uGold, uLightsColor;
      ${latticeNoiseGLSL}
      void main() {
        float per = 6.0 + 4.0 * kHash( aS.w * 3.7 + 1.0 ), beat = uTime / per + aS.w * 0.37, k0 = floor( beat ), t = ( beat - k0 ) * per, amp = 0.20 + 0.42 * kHash( k0 * 1.7 + aS.w * 9.1 );
        float tb = uTime - uHit.x - 0.08 * aS.w, big = 0.0; if ( tb > -0.2 && tb < 3.4 && aS.w < 3.5 ) { t = tb; big = uHit.y; amp = big * ( 1.75 + 0.6 * kHash( aS.w * 5.1 ) ); }
        t -= aR.w * 0.30;
        // Half of it is foam thrown up in fingers that tear and fall back, half is drops that fly on.
        float drop = step( 0.46, aR.z ), life = mix( 1.45, 1.75, drop ) * ( 1.0 + 0.35 * big ), a = clamp( t / life, 0.0, 1.0 ), k = mix( 0.75, 0.3, drop ), e = ( 1.0 - exp( -k * t ) ) / k;
        float jet = floor( aR.y * 7.0 ), lean = ( jet + 0.5 ) / 7.0 - 0.5 + ( fract( aR.y * 7.0 ) - 0.5 ) * 0.05, reach = 0.62 + 0.38 * kHash( jet * 3.1 + aS.w * 1.7 + 5.0 );
        vec3 v = vec3( lean * 5.0, sqrt( 118.0 * amp ) * reach * mix( 0.45 + 0.75 * aR.x, 0.62 + 0.52 * aR.x, drop ), ( fract( aR.x * 7.3 ) - 0.4 ) * 1.6 );
        vec3 p = vec3( aS.x + lean * 1.7 * aS.z, ${(seaLevel + .1).toFixed(2)}, aS.y ) + v * e; p.y -= 9.8 / k * ( t - e );
        vec3 w = v * exp( -k * t ); w.y -= 9.8 / k * ( 1.0 - exp( -k * t ) );
        vec4 q = viewMatrix * vec4( p, 1.0 ); vec2 c = position.xy, ax = normalize( ( viewMatrix * vec4( w, 0.0 ) ).xy + 1e-5 ), side = vec2( -ax.y, ax.x );
        if ( drop > 0.5 ) { float r = max( 0.016 + 0.03 * aR.w, -q.z * 0.0009 ); q.xy += side * c.x * r + ax * c.y * r * ( 1.5 + 0.40 * length( w ) ); }
        else { float r = 0.17 + 0.10 * big + 0.62 * sqrt( a ) * ( 0.5 + 0.8 * aR.w ); q.xy += side * c.x * r + ax * c.y * r * mix( 2.6, 1.0, smoothstep( 0.0, 0.55, a ) ); }
        float al = mix( 0.74 * smoothstep( 0.0, 0.05, a ) * pow( 1.0 - a, 0.9 ), 1.0 - a * a, drop ) * smoothstep( 0.0, 0.25, amp );
        float gold = pow( max( 0.0, dot( normalize( p - cameraPosition ), uSun ) ), 5.0 );
        vec3 day = mix( uPale, uGold * mix( 1.12, 2.4, drop ), gold ), dark = uLightsColor * mix( 0.22, 0.9, drop );
        vC = vec4( mix( day, dark, uLightsOut ), al ); vQ = c; vD = vec2( drop, aR.w * 61.0 + aS.w * 7.0 ); gl_Position = projectionMatrix * q;
        if ( t <= 0.0 || a >= 1.0 || p.y < ${(seaLevel - .1).toFixed(2)} ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec4 vC; varying vec2 vD;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      void main() {
        if ( vD.x > 0.5 ) { float a = vC.a * ( 1.0 - abs( vQ.x ) ) * ( 1.0 - vQ.y * vQ.y ); gl_FragColor = vec4( vC.rgb * a, a ); return; }
        // Torn foam rather than fog: the edge is eaten away as the puff gets old.
        float n = kNoise( vQ * 1.9 + vD.y ) * 0.6 + kNoise( vQ * 5.1 - vD.y ) * 0.4, m = 1.0 - length( vQ ) - ( n - 0.35 ) * 1.25, a = vC.a * smoothstep( 0.0, 0.22, m );
        gl_FragColor = vec4( vC.rgb * mix( vec3( 0.62, 0.56, 0.74 ), vec3( 1.08 ), smoothstep( -0.1, 0.6, m + vQ.y * 0.3 ) ) * a, a );
      }`
  });
  const spray = new Mesh(geometry, material);
  spray.name = "spray";
  spray.frustumCulled = false;
  spray.matrixAutoUpdate = false;
  spray.renderOrder = 8;
  court.add(spray, {
    reflect: false
  });
  let timeSeconds = 0;
  court.onFrame(value2 => {
    timeSeconds = value2.time;
  });
  return value2 => {
    if (timeSeconds - hitTimeAndStrength.value.x > 3.4) {
      hitTimeAndStrength.value.set(timeSeconds, value2);
    }
  };
}
const sunSize = 5.6;
const sunElevation = 3.9;
const flareRadius = 5;
function addPierSun(court, uniforms) {
  const shaderMaterial = new ShaderMaterial({
    name: "pier-sun",
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      ...latticeUniforms,
      ...pierTimeUniforms(),
      uSun: uniforms.uSun,
      uSunK: uniforms.uSunK,
      uTop: {
        value: newColor("#fff0bd")
      },
      uLow: {
        value: newColor("#ff7a3d")
      },
      uGlow: {
        value: newColor("#ff9a45")
      }
    },
    vertexShader: `
      varying vec2 vQ; varying float vY; uniform vec3 uSun;
      void main() {
        vec3 r = normalize( cross( uSun, vec3( 0.0, 1.0, 0.0 ) ) ), u = cross( r, uSun ), d = uSun + ( r * position.x + u * position.y ) * ${(Math.tan(sunSize * .01745) * flareRadius).toFixed(5)};
        vQ = position.xy * ${flareRadius.toFixed(1)}; vY = d.y; gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * d * 50.0, 1.0 ); gl_Position.z = gl_Position.w * 0.999998;
      }`,
    fragmentShader: `
      varying vec2 vQ; varying float vY; uniform float uTime, uLightsOut, uSunK; uniform vec3 uTop, uLow, uGlow, uLightsColor;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      void main() {
        float d = length( vQ ), aa = fwidth( d ), disc = 1.0 - smoothstep( 1.0 - aa, 1.0 + aa, d );
        // Thin cloud drifts through the lower half and thickens toward the horizon.
        float y = vQ.y * 0.5 + 0.5, n = kNoise( vec2( vQ.x * 0.9 + uTime * 0.012, vQ.y * 7.0 ) ) * 0.65 + kNoise( vec2( vQ.x * 2.3 - uTime * 0.02, vQ.y * 16.0 ) ) * 0.35;
        float veil = smoothstep( 0.44, 0.60, n + ( 0.42 - y ) * 0.42 );
        vec3 face = mix( uLow * 1.55, uTop * 2.5, smoothstep( 0.12, 0.85, y ) ) * ( 1.0 - 0.18 * d * d );
        face = mix( face, uLow * 0.95, veil * 0.62 );
        float glow = pow( max( 0.0, 1.0 - d / ${flareRadius.toFixed(1)} ), 3.0 ), above = smoothstep( -0.02, 0.0, vY );
        vec4 day = vec4( face * disc * uSunK + uGlow * glow * 0.62 * ( 1.0 - disc ) * uSunK, disc );
        // Eclipse: corona with a few long streamers.
        float an = atan( vQ.y, vQ.x ), ray = kNoise( vec2( an * 5.0 + 9.0, uTime * 0.10 ) ) * kNoise( vec2( an * 11.0, 4.0 - uTime * 0.16 ) ), rim = exp( -abs( d - 1.0 ) * 26.0 ), fall = max( d - 1.0, 0.0 );
        vec3 fire = uLightsColor * ( rim * 2.2 + step( 1.0, d ) * ( exp( -fall * 3.4 ) * 0.55 + exp( -fall * 1.1 ) * ray * 0.62 ) * glow * 1.9 ) + vec3( 1.0 ) * rim * rim * 1.3;
        vec4 col = mix( day, vec4( fire, disc ), uLightsOut );
        gl_FragColor = col * above;
      }`
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), shaderMaterial);
  mesh.name = "sun";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = -10;
  court.add(mesh, {
    reflect: false
  });
  const sine = Math.sin(sunElevation * .01745);
  court.onFrame(value => {
    const dx = wheelCenter.x - value.camera.position.x;
    const minValue = Math.min(-8, wheelCenter.z - value.camera.position.z);
    const value2 = Math.atan2(dx, -minValue) * .62;
    uniforms.uSun.value.set(Math.sin(value2), sine, -Math.cos(value2)).normalize();
    uniforms.uSunK.value = 1;
  });
}
const tideBoardBase = [-6.98, 0, -13.4];
const tideDialY = 4.82;
const tideRadius = .8;
// Pair the flip scoreboard and NEXT TIDES sign with a swaying needle that eases toward a score difference capped at nine points in either direction.
function addTideBoard(court, bulbs) {
  court.b.group({
    at: tideBoardBase
  }, () => {
    const value2 = court.std("wood");
    const value3 = court.std("satin");
    value2.box(1.5, .34, 1.1, {
      at: [0, .17, 0],
      color: scaleColor(pierPlum, 1.1),
      bevel: .03
    });
    for (const item of [-1, 1]) {
      value2.box(.13, 4.6, .13, {
        at: [item * .68, 2.5, -.08],
        color: railBrown
      });
      value3.beam([item * .68, 2, -.12], [item * .68, .1, -.95], .07, .07, {
        color: pierShadow
      });
    }
    addScoreboard(court, {
      at: [0, 3.1, 0],
      size: [1.62, .9],
      style: "flip",
      case: scaleColor(pierCoral, .75),
      colors: ["#ff9a3c", "#58b8e8", "#ffd98a"]
    });
    value2.box(1.46, 1.5, .06, {
      at: [0, 1.36, -.04],
      color: scaleColor(seaGreen, .75),
      bevel: .02
    });
    addSign(court, {
      at: [0, 1.36, 0],
      size: [1.36, 1.4],
      kind: "board",
      ppm: 130,
      draw(drawing, y, z) {
        drawing.fillStyle = cssColor(scaleColor(seaGreen, .72));
        drawing.fillRect(0, 0, y, z);
        environmentPaintText(drawing, "NEXT TIDES", y / 2, z * .12, y * .8, z * .11, {
          color: pierGold,
          width: "condensed"
        });
        [["LOW", "TOO EARLY"], ["HIGH", "TONIGHT"], ["LOW", "IF YOU MISS"], ["HIGH", "ON A LOB"]].forEach(([item2, item3], index2) => {
          const value4 = z * (.31 + index2 * .18);
          drawing.fillStyle = "rgba(244,227,198,0.16)";
          drawing.fillRect(y * .07, value4 - z * .075, y * .86, z * .15);
          environmentPaintText(drawing, item2, y * .22, value4, y * .22, z * .095, {
            color: pierCream,
            width: "condensed"
          });
          environmentPaintText(drawing, item3, y * .64, value4, y * .5, z * .085, {
            color: pierCream,
            width: "condensed"
          });
        });
      }
    });
    value3.cyl(tideRadius + .12, tideRadius + .12, .2, {
      at: [0, tideDialY, -.14],
      rot: [Math.PI / 2, 0, 0],
      color: pierCoral,
      sides: 28,
      bevel: .03
    });
    value3.lathe([[1.06, 0], [.7, .3], [.32, .62], [.03, 1.05]], {
      at: [0, tideDialY + .72, -.05],
      color: seaGreen,
      sides: 8
    });
    value3.sphere(.09, {
      at: [0, tideDialY + 1.8, -.05],
      color: pierGold,
      sides: 8
    });
    addSign(court, {
      at: [0, tideDialY, .075],
      size: [tideRadius * 2, tideRadius * 2],
      kind: "decal",
      ppm: 200,
      draw(drawing, second) {
        const ratio = second / 2;
        drawing.save();
        drawing.beginPath();
        drawing.arc(ratio, ratio, ratio, 0, 7);
        drawing.clip();
        drawing.fillStyle = cssColor(pierCream);
        drawing.fillRect(0, 0, second, second);
        drawing.fillStyle = cssColor(blendColors(pierGold, pierCream, .35));
        drawing.beginPath();
        drawing.arc(ratio, ratio * 1.05, ratio * .44, 0, 7);
        drawing.fill();
        for (const [item2, item3] of [[1.08, .95], [1.3, .72], [1.55, .5]]) {
          drawing.fillStyle = cssColor(scaleColor(seaGreen, item3));
          drawing.beginPath();
          drawing.moveTo(0, second);
          drawing.lineTo(0, ratio * item2);
          for (let index2 = 0; index2 < second; index2 += second / 7) {
            drawing.quadraticCurveTo(index2 + second / 14, ratio * (item2 - .13), index2 + second / 7, ratio * item2);
          }
          drawing.lineTo(second, second);
          drawing.fill();
        }
        drawing.restore();
        drawing.strokeStyle = cssColor(pierInk);
        drawing.lineWidth = 3;
        for (let index3 = 0; index3 <= 12; index3++) {
          const value4 = Math.PI + index3 / 12 * Math.PI;
          const value5 = index3 % 3 ? .88 : .8;
          drawing.beginPath();
          drawing.moveTo(ratio + Math.cos(value4) * ratio * value5, ratio + Math.sin(value4) * ratio * value5);
          drawing.lineTo(ratio + Math.cos(value4) * ratio * .95, ratio + Math.sin(value4) * ratio * .95);
          drawing.stroke();
        }
        environmentPaintText(drawing, "LOW", ratio * .38, ratio * 1.3, ratio * .5, ratio * .22, {
          color: pierCream,
          width: "condensed"
        });
        environmentPaintText(drawing, "HIGH", ratio * 1.62, ratio * 1.3, ratio * .5, ratio * .22, {
          color: pierCream,
          width: "condensed"
        });
      }
    });
  });
  for (let index = 0; index < 16; index++) {
    const value = index / 16 * 6.283;
    bulbs.bulb([tideBoardBase[0] + Math.cos(value) * (tideRadius + .06), tideDialY + Math.sin(value) * (tideRadius + .06), tideBoardBase[2] + .02], .05, bulbWhite, 3, {
      chase: index / 16
    });
  }
  const needle = court.part({
    at: [tideBoardBase[0], tideDialY, tideBoardBase[2] + .13],
    cast: false,
    reflect: false
  }, () => {
    const value2 = court.std("satin");
    value2.prism([[-.05, -.16], [.05, -.16], [.035, .42], [.11, .42], [0, .68], [-.11, .42], [-.035, .42]], .03, {
      color: pierInk
    });
    value2.cyl(.09, .09, .06, {
      rot: [Math.PI / 2, 0, 0],
      color: pierGold,
      sides: 12
    });
  });
  let leadAngle = 0;
  court.onFrame(value2 => {
    const maxValue = Math.max(-1, Math.min(1, (value2.score[0] - value2.score[1]) / 9));
    leadAngle += (-maxValue * 1.45 - leadAngle) * Math.min(1, value2.dt * 1.5);
    needle.rotation.z = leadAngle + Math.sin(value2.time * .9) * .035 + Math.sin(value2.time * 2.7) * .012;
  });
}
const wheelSpokes = 18;
const wheelCars = 12;
const wheelHalfDepth = .95;
// Turn the wheel and its bulbs together at −0.17 radians per second and position 12 independently rocking tubs around the hub at [0, 5.1, -36] with greater sway during gusts.
function addFerrisWheel(court, bulbs, uniforms) {
  const wheelRadius2 = wheelRadius;
  const hubPosition = [wheelCenter.x, wheelCenter.y, wheelCenter.z];
  const frameColor = blendColors(pierCoral, pierInk, .25);
  const trimColor = scaleColor(pierCream, .8);
  const wheel = court.part({
    at: hubPosition,
    cast: false
  }, () => {
    const value3 = court.std("satin");
    const apply = (x, y, z) => [Math.cos(y) * x, Math.sin(y) * x, z];
    const rot = [Math.PI / 2, 0, 0];
    for (const item3 of [-wheelHalfDepth, wheelHalfDepth]) {
      value3.torus(wheelRadius2, .1, {
        at: [0, 0, item3],
        rot,
        color: frameColor,
        sides: 72,
        tube: 6
      });
      value3.torus(wheelRadius2 - .85, .055, {
        at: [0, 0, item3],
        rot,
        color: trimColor,
        sides: 72,
        tube: 5
      });
      value3.torus(wheelRadius2 * .46, .05, {
        at: [0, 0, item3],
        rot,
        color: frameColor,
        sides: 48,
        tube: 5
      });
      for (let index3 = 0; index3 < wheelSpokes; index3++) {
        const value4 = index3 / wheelSpokes * Math.PI * 2;
        const ratio = Math.PI / wheelSpokes;
        value3.pipe(apply(.62, value4, item3 * 1.25), apply(wheelRadius2, value4, item3), .045, {
          color: index3 % 2 ? trimColor : frameColor,
          sides: 5,
          cap: false,
          seg: 99
        });
        value3.pipe(apply(wheelRadius2 - .85, value4, item3), apply(wheelRadius2, value4 + ratio, item3), .03, {
          color: trimColor,
          sides: 4,
          cap: false,
          seg: 99
        });
        value3.pipe(apply(wheelRadius2, value4 + ratio, item3), apply(wheelRadius2 - .85, value4 + 2 * ratio, item3), .03, {
          color: trimColor,
          sides: 4,
          cap: false,
          seg: 99
        });
      }
    }
    for (let index4 = 0; index4 < wheelSpokes; index4++) {
      const value5 = (index4 + .5) / wheelSpokes * Math.PI * 2;
      value3.pipe(apply(wheelRadius2, value5, -wheelHalfDepth), apply(wheelRadius2, value5, wheelHalfDepth), .05, {
        color: frameColor,
        sides: 5,
        cap: false,
        seg: 99
      });
      value3.pipe(apply(wheelRadius2 * .46, value5, -wheelHalfDepth), apply(wheelRadius2 * .46, value5, wheelHalfDepth), .035, {
        color: trimColor,
        sides: 4,
        cap: false,
        seg: 99
      });
    }
    for (let index5 = 0; index5 < wheelCars; index5++) {
      const value6 = index5 / wheelCars * Math.PI * 2;
      value3.pipe(apply(wheelRadius2 + .02, value6, -wheelHalfDepth - .12), apply(wheelRadius2 + .02, value6, wheelHalfDepth + .12), .075, {
        color: pierInk,
        sides: 6,
        seg: 99
      });
    }
    value3.cyl(.62, .62, wheelHalfDepth * 2.9, {
      at: [0, 0, -wheelHalfDepth * 1.45],
      rot,
      color: pierPlum,
      sides: 20,
      bevel: .05
    });
    for (let index6 = 0; index6 < 16; index6++) {
      const value7 = index6 / 16 * Math.PI * 2;
      const value8 = index6 % 2 ? .85 : 1.55;
      const value9 = .16;
      value3.prism([[Math.cos(value7 + value9) * .42, Math.sin(value7 + value9) * .42], [Math.cos(value7) * value8, Math.sin(value7) * value8], [Math.cos(value7 - value9) * .42, Math.sin(value7 - value9) * .42]], .05, {
        at: [0, 0, wheelHalfDepth * 1.45 + .04],
        color: index6 % 2 ? pierGold : pierCream
      });
    }
    value3.sphere(.42, {
      at: [0, 0, wheelHalfDepth * 1.45],
      color: pierGold,
      sides: 14
    });
  });
  wheel.name = "wheel";
  const rimBulbCount = wheelSpokes * 4;
  for (let index = 0; index < rimBulbCount; index++) {
    const value = index / rimBulbCount * Math.PI * 2;
    uniforms.bulb([Math.cos(value) * (wheelRadius2 + .02), Math.sin(value) * (wheelRadius2 + .02), wheelHalfDepth + .16], .125, index % 4 === 0 ? "#ff8f6a" : bulbWhite, 0, {
      wheel: true,
      survives: .85,
      chase: index / rimBulbCount * 6 % 1
    });
  }
  for (let index2 = 0; index2 < wheelSpokes; index2++) {
    const value2 = index2 / wheelSpokes * Math.PI * 2;
    for (const [item, item2] of [[wheelRadius2 - .85, .1], [wheelRadius2 * .72, .09], [wheelRadius2 * .46, .1], [wheelRadius2 * .27, .085]]) {
      uniforms.bulb([Math.cos(value2) * item, Math.sin(value2) * item, wheelHalfDepth + .12], item2, bulbWhite, 0, {
        wheel: true,
        survives: .4
      });
    }
  }
  const tubGeometry = wheelCabin(court);
  const tubColors = [pierCoral, pierCream, seaGreen, pierGold];
  const tubMaterial = court.surface({
    roughness: .55,
    paint: .2,
    baked: false,
    vertexColors: true
  });
  const tubs = buildInstances(tubGeometry, tubMaterial, Array.from({
    length: wheelCars
  }, (first, second) => ({
    color: tubColors[second % tubColors.length]
  })), {
    cast: false,
    receive: false
  });
  tubs.frustumCulled = false;
  tubs.name = "wheel:tubs";
  court.add(tubs, {
    reflect: false
  });
  const tubTransform = new Matrix4();
  court.onFrame(value3 => {
    const value4 = -value3.time * wheelSpeed;
    bulbs.uTurn.value = value4;
    wheel.rotation.z = value4;
    for (let index3 = 0; index3 < wheelCars; index3++) {
      const value5 = value4 + index3 / wheelCars * Math.PI * 2;
      const value6 = Math.sin(value3.time * 1.1 + index3 * 2.3) * (.05 + .1 * bulbs.uGust.value) + Math.cos(value5) * .03;
      tubTransform.makeRotationZ(value6).setPosition(wheelCenter.x + Math.cos(value5) * wheelRadius2, wheelCenter.y + Math.sin(value5) * wheelRadius2, wheelCenter.z);
      tubs.setMatrixAt(index3, tubTransform);
    }
    tubs.instanceMatrix.needsUpdate = true;
  });
  buildWheelFrame(court);
}
function wheelCabin(court) {
  const value = court.b.part();
  const value2 = value.layer("tub", court.surface({
    baked: false
  }), {
    baked: false,
    whole: true
  });
  const top = "#ffffff";
  value2.lathe([[0, -2.02], [.42, -2], [.62, -1.82], [.72, -1.45], [.74, -1.36], [.68, -1.36]], {
    color: scaleColor(top, .72),
    top,
    sides: 14
  });
  value2.torus(.73, .045, {
    at: [0, -1.36, 0],
    color: scaleColor(pierCream, .9),
    sides: 14,
    tube: 5
  });
  for (const item of [-1, 1]) {
    value2.tube([[item * .66, -1.36, 0], [item * .62, -.7, 0], [item * .1, 0, 0]], .035, {
      color: "#6a4a50",
      sides: 5
    });
  }
  for (let index = 0; index < 12; index++) {
    value2.lathe([[.92, -.62], [.55, -.34], [.04, -.16]], {
      rot: [0, index / 12 * Math.PI * 2, 0],
      arc: Math.PI / 6 + .01,
      sides: 1,
      color: index % 2 ? scaleColor(pierCream, .95) : top
    });
  }
  for (const [item2, color] of [[-.24, "#7a5668"], [.26, "#4a3a5c"]]) {
    value2.sphere(.13, {
      at: [item2, -.98, .02],
      color: "#8a5a48",
      sides: 7
    });
    value2.lathe([[.2, -1.4], [.21, -1.2], [.08, -1.09]], {
      at: [item2, 0, 0],
      color,
      sides: 7
    });
  }
  const group = new Group();
  value.finish(group, null, 0);
  return group.children[0].geometry;
}
const wheelBaseOffset = -1.35;
function buildWheelFrame(court) {
  court.part({
    at: [wheelCenter.x, 0, wheelCenter.z],
    cast: false
  }, () => {
    const value = court.std("satin");
    const value2 = court.std("wood");
    const wheelBaseOffset2 = wheelBaseOffset;
    const color = blendColors(seaGreen, pierInk, .3);
    for (const item of [-1.55, 1.55]) {
      for (const item2 of [-1, 1]) {
        value.beam([item2 * 4.4, wheelBaseOffset2, item * 1.25], [item2 * .2, wheelCenter.y, item], .26, .26, {
          color,
          bevel: .03
        });
        value.beam([item2 * 1.9, wheelBaseOffset2, item * 1.25], [item2 * .1, wheelCenter.y, item], .16, .16, {
          color
        });
        for (const item3 of [.25, .5, .75]) {
          value.beam([item2 * (4.4 - 4.2 * item3), wheelBaseOffset2 + (wheelCenter.y - wheelBaseOffset2) * item3, item * (1.25 - .25 * item3)], [item2 * (1.9 - 1.8 * Math.min(1, item3 + .18)), wheelBaseOffset2 + (wheelCenter.y - wheelBaseOffset2) * Math.min(1, item3 + .18), item * (1.25 - .25 * item3)], .08, .08, {
            color
          });
        }
      }
      value.beam([-2.9, wheelBaseOffset2 + 2.3, item * 1.16], [2.9, wheelBaseOffset2 + 2.3, item * 1.16], .12, .14, {
        color
      });
      value.sphere(.4, {
        at: [0, wheelCenter.y, item * 1.05],
        color: pierGold,
        sides: 12
      });
    }
    value2.box(13.5, .22, 7.2, {
      at: [0, wheelBaseOffset2 - .11, .6],
      color: scaleColor(railBrown, 1.1),
      top: scaleColor("#a78468", 1),
      bevel: .03
    });
    for (let index = -6.3; index <= 6.4; index += 2.1) {
      for (const item4 of [-2.7, 3.9]) {
        value2.cyl(.17, .2, -seaLevel + wheelBaseOffset2 + .6, {
          at: [index, seaLevel - .6, item4],
          color: pierShadow,
          top: railBrown,
          sides: 7
        });
      }
    }
    for (const item5 of [.45, .95]) {
      for (const item6 of [4.05]) {
        value2.beam([-6.6, wheelBaseOffset2 + item5, item6], [6.6, wheelBaseOffset2 + item5, item6], .06, .07, {
          color: pierCream
        });
      }
    }
    for (let index2 = -6.6; index2 <= 6.7; index2 += 1.65) {
      value2.box(.09, 1.05, .09, {
        at: [index2, wheelBaseOffset2 + .52, 4.05],
        color: pierCream
      });
    }
    value2.box(2.6, 1.9, 2.2, {
      at: [-5, wheelBaseOffset2 + .95, 1.7],
      color: scaleColor(seaGreen, .8),
      bevel: .04
    });
    value.prism([[-1.55, 0], [0, .85], [1.55, 0]], 2.5, {
      at: [-5, wheelBaseOffset2 + 1.9, 1.7],
      color: pierCoral
    });
    value2.box(1.5, 2.1, 1.5, {
      at: [5.1, wheelBaseOffset2 + 1.05, 2.2],
      color: scaleColor(pierGold, .9),
      bevel: .04
    });
    value.lathe([[1.15, 0], [.7, .42], [.05, 1.05]], {
      at: [5.1, wheelBaseOffset2 + 2.1, 2.2],
      color: pierCream,
      sides: 8
    });
    const value3 = 4.2;
    const value4 = 21.6;
    value2.box(2.6, .16, value4 - value3, {
      at: [0, wheelBaseOffset2 - .06, (value3 + value4) / 2],
      color: scaleColor("#a78468", .9),
      top: "#a78468"
    });
    for (let index3 = value3 + 1; index3 < value4; index3 += 2.9) {
      for (const item7 of [-1.15, 1.15]) {
        value2.cyl(.12, .14, -seaLevel + wheelBaseOffset2 + .6, {
          at: [item7, seaLevel - .6, index3],
          color: pierShadow,
          sides: 6
        });
        value2.box(.08, 1, .08, {
          at: [item7, wheelBaseOffset2 + .5, index3],
          color: pierCream
        });
      }
    }
    for (const item8 of [-1.15, 1.15]) {
      for (const item9 of [.5, .97]) {
        value2.beam([item8, wheelBaseOffset2 + item9, value3], [item8, wheelBaseOffset2 + item9, value4], .05, .06, {
          color: pierCream
        });
      }
    }
  });
}
const pierLook = {
  key: {
    color: "#ffd9a8",
    intensity: 3,
    dir: [-.42, .36, -.83],
    shadow: .6
  },
  fill: {
    color: "#d9b8ff",
    intensity: 1.35,
    dir: [.3, .5, .8]
  },
  hemi: {
    sky: "#9f8fe0",
    ground: "#a8705c",
    intensity: 1.5
  },
  fog: {
    color: pierSkyColors.haze,
    near: 45,
    far: 190
  },
  envIntensity: .5,
  rim: {
    color: "#ffb066",
    intensity: 1
  },
  exposure: .95,
  bloom: {
    strength: .5,
    threshold: 1,
    radius: .7
  },
  grade: {
    ...neutralGrade,
    contrast: 1.06,
    shadowTint: "#3a2f6a",
    highlightTint: "#ffd6a0",
    split: .16
  }
};
const pierSky = {
  zenith: pierSkyColors.zenith,
  mid: pierSkyColors.mid,
  horizon: pierSkyColors.horizon,
  midAt: .14,
  nadir: "#5a4660",
  sun: {
    dir: [0, -.3, -1],
    color: "#ffd9a0",
    size: 1,
    intensity: 0,
    halo: 0
  },
  glow: {
    color: "#ff8a34",
    amount: .45,
    height: .26,
    dir: [0, 0, -1],
    spread: 2.4
  },
  clouds: [{
    kind: "wisp",
    color: "#f59c84",
    shade: "#8a68a2",
    rim: "#ffb868",
    rimK: .7,
    amount: .34,
    scale: 1.6,
    soft: .5,
    base: .03,
    opacity: .8
  }, {
    kind: "cumulus",
    color: "#f0a08c",
    shade: "#7f63a0",
    rim: "#ffbe70",
    rimK: .9,
    amount: .6,
    scale: .8,
    base: .012,
    height: .22,
    opacity: .85
  }]
};
const pierCrowd = {
  zones: [{
    kind: "lean",
    a: [-5.3, 0, -9.3],
    b: [5.3, 0, -9.3],
    rows: 1,
    spacing: .78,
    fill: .86
  }, {
    kind: "stand",
    a: [-5.3, -.72, -11.05],
    b: [5.3, -.72, -11.05],
    rows: 2,
    rowGap: 1.15,
    rise: -.36,
    spacing: .72,
    fill: .8
  }, {
    kind: "stand",
    a: [6.5, 0, -9.75],
    b: [19.2, 0, -9.75],
    rows: 2,
    rowGap: .8,
    spacing: .62
  }, {
    kind: "stand",
    a: [-19.2, 0, -9.75],
    b: [-6.5, 0, -9.75],
    rows: 2,
    rowGap: .8,
    spacing: .62
  }, {
    kind: "stand",
    a: [15.6, 0, -7.6],
    b: [15.6, 0, 7.4],
    rows: 2,
    spacing: .68
  }, {
    kind: "stand",
    a: [-15.6, 0, 7.4],
    b: [-15.6, 0, -7.6],
    rows: 2,
    spacing: .68
  }, {
    kind: "stand",
    a: [-3.2, wheelBaseOffset, -32.7],
    b: [3.9, wheelBaseOffset, -32.7],
    spacing: .75,
    fill: .7,
    detail: 2
  }, {
    kind: "stand",
    a: [.55, wheelBaseOffset, -16.4],
    b: [.55, wheelBaseOffset, -30.5],
    spacing: 1.5,
    fill: .8,
    detail: 2
  }, {
    kind: "seat",
    a: [lifeguardStand[0], lifeguardStand[1], lifeguardStand[2] + .2],
    b: [lifeguardStand[0], lifeguardStand[1], lifeguardStand[2] - .2],
    spacing: 1,
    fill: 1,
    detail: 1
  }, ...[[9.6, 11], [14.3, 15.4], [18, 18.9], [-15.3, -14.4], [-18.7, -17.9]].map(([item, item2]) => ({
    kind: "stand",
    a: [item, .34, -13.5],
    b: [item2, .34, -13.5],
    spacing: 1.3,
    fill: 1,
    detail: 1
  }))],
  tops: [pierCream, pierCoral, pierGold, seaGreen, "#a58bc9", "#38547c", "#f0b79a", "#fff4e4"],
  bottoms: ["#38405c", "#d8c39c", "#5b4a60", "#7c8ea6", "#2f3448"],
  accents: [pierCoral, pierGold, seaGreen, pierCream],
  headgear: {
    none: 5,
    cap: 2,
    backcap: 1,
    straw: .8,
    bucket: 1,
    visor: .8,
    headband: .6,
    durag: .5
  },
  garments: {
    tee: 4,
    tank: 2.4,
    shirt: 2,
    jersey: 1.6,
    dress: 1.6,
    hoodie: 1,
    track: .6,
    varsity: .4
  },
  legs: {
    shorts: 4,
    pants: 1,
    skirt: 1.4,
    baggy: .6
  },
  signs: ["RIDE THE/TIDE", "FEED/THE GULLS", "NO DIVING/JUST DUNKS", "SALT IN/YOUR EYES", "WAVE/GOODBYE", "HOOK LINE/AND BRICK", "EVEN THE/GULLS LEFT", "LOW TIDE/HIGH HOPS", "ONE MORE/GAME MA", "MY GULL/PASSES MORE", "THE SEA/WANTS YOU", "I CAME FOR/THE FRIES", "SALT/THE WOUND", "THROW/IT BACK", "DUNK OR/SWIM", "MORE FOAM", "PIER/PRESSURE", "SOFT AS/SAND", "WALK/THE PLANK", "TIDE TOOK/YOUR SHOT", "HANDS/LIKE EELS", "CRABS/GO LEFT", "COLD HANDS/COLD SEA", "SPLASH/ZONE", "NET GAIN", "REEL IT/IN", "SUNSET/CAN WAIT", "WHO ATE/MY FRIES", "DON'T ROCK/THE BOAT", "GULL/POWER"],
  kids: .1,
  phones: .6,
  level: .54,
  rim: {
    color: "#ffb066",
    amount: .75
  },
  rush: {
    wall: rearRailZ,
    high: value => Math.abs(value) < stallHalfWidth ? 1.6 + 1.9 * (value / stallHalfWidth) ** 2 : 3.95
  }
};
// Build Saltwater Pier with seed 7 and landmark [0, 5, -36], collect all attraction lights before batching them and route play events to gusts, light surges, the strength tester and victory fireworks.
const buildSaltwaterPier = context => {
  const uniforms = pierSunUniforms();
  const power = new PierPower(uniforms);
  return buildCourtFromSpec(context, {
    id: "pier",
    look: pierLook,
    seed: 7,
    landmark: [0, 5, -36],
    sky: pierSky,
    floor: plankFloor(uniforms),
    hoops: pierHoops,
    crowd: pierCrowd,
    build(court) {
      const lightBatch = new PierBulbs(court, uniforms);
      addSea(court, uniforms);
      addEclipse(court, uniforms);
      addPierSun(court, uniforms);
      const triggerSpray = addSeaSpray(court, uniforms);
      buildPlanks(court, lightBatch);
      addFerrisWheel(court, uniforms, lightBatch);
      addCoaster(court, lightBatch);
      addTowerRide(court, lightBatch);
      buildArcade(court, lightBatch);
      const triggerHighStriker = addHighStriker(court, lightBatch);
      addTideBoard(court, lightBatch);
      hangPierFlags(court);
      addPierFurniture(court, lightBatch);
      addCoast(court, lightBatch);
      for (const item of [-1, 1]) {
        lightBatch.bulb([pierRimBrace[0] * item, pierRimBrace[1] - .02, 0], .085, bulbWhite, 11, {
          survives: .9
        });
      }
      const gullPerches = [];
      for (const lampPost of lampPosts) {
        gullPerches.push([lampPost, 4.52, rearRailZ]);
      }
      gullPerches.push([-14.75, 4.52, -4.4], [14.75, 4.52, -4.4], [14.42, 5.73, 0], [-14.42, 5.73, 0], [2.9, .62, 9], [-10.35, 4.7, -14], [14.75, 4.65, -13.6]);
      const startGullFlight = addGulls(court, gullPerches);
      lightBatch.finish();
      const winConfetti = addBurst(court, {
        kind: "confetti",
        from: [[-9, 4.6, -8.9, 5, .2], [9, 4.6, -8.9, 5, .2]],
        colors: [pierCream, pierCoral, pierGold, seaGreen],
        velocity: [0, 5.5, 3.2],
        count: 300
      });
      const fireworkBursts = [[-15, 15, -52], [9, 18, -56], [24, 14, -50]].map(([item2, item3, item4]) => addBurst(court, {
        kind: "sparks",
        from: [[item2, item3, item4, .1, .1]],
        colors: ["#ffe2a0", "#ff8a5a", "#8fe0d8", "#fff2d0"],
        count: 150,
        size: .11,
        velocity: [0, 1.2, 0],
        spread: 6.5,
        life: 2.4
      }));
      let fireworkIndex = -1;
      let winningTeam = 0;
      const reactToPlay = (x, y, z) => {
        uniforms.uGust.value = Math.max(uniforms.uGust.value, y);
        power.surge(y);
        power.cheer(x, y);
        triggerHighStriker(z);
        if (y > .7) {
          triggerSpray(y);
          startGullFlight();
        }
      };
      const resolvePlayTeam = value => value.a >= 0 ? teamOf(value.a) : 1 - teamOf(value.b);
      court.on(["dunk", "oop", "poster"], value => reactToPlay(resolvePlayTeam(value), 1, 1));
      court.on("block", value => reactToPlay(resolvePlayTeam(value), .85, .8));
      court.on("ankles", value => reactToPlay(resolvePlayTeam(value), .65, .64));
      court.on("score", value => reactToPlay(value.k, .6, .52));
      court.on("win", value => {
        reactToPlay(value.k, 1, 1);
        winConfetti.fire();
        winningTeam = value.k;
        fireworkIndex = 0;
      });
      court.on("lightsOut", () => {
        power.off();
        startGullFlight();
        triggerSpray(.7);
      });
      court.on("lightsOn", () => power.on());
      let fireworkDelaySeconds = 0;
      court.onFrame(value => {
        power.update(value);
        uniforms.uGust.value *= Math.exp(-value.dt * 1.1);
        bakedLightScale.value = 1 + .5 * power.glow;
        if (fireworkIndex >= 0 && (fireworkDelaySeconds -= value.dt) <= 0) {
          fireworkBursts[fireworkIndex % 3].fire();
          power.cheer(winningTeam, 1);
          fireworkDelaySeconds = .85;
          fireworkIndex = fireworkIndex < 14 ? fireworkIndex + 1 : -1;
        }
      });
    }
  });
};

export { buildSaltwaterPier as build }
