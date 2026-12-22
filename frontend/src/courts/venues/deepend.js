// venue or props. See issues 052.

import { roundedRectangle, smoothPath } from '../shared/primitives.js'
import { SeededRandom, newColor, scaleColor } from '../../presentation/focus.js'
import { appendChunk, latticeNoiseGLSL, latticeUniforms, makeCanvasTexture, modifyShader, prependChunk, varyColor } from '../../render/geometry.js'
import { addBurst, addCaustics, addHalo } from '../shared/hoops.js'
import { addScoreboard, addSign, buildCourtFromSpec, environmentPaintText, skyPresets } from '../shared/environment.js'
import { addRailing, addUmbrella, addWall, patternLayer } from '../props/props.js'
import { addLightStrip } from '../props/lights.js'
import { addBunting, addFlag } from '../props/cloth.js'
import { addAwning, addBuilding, addSkyline } from '../props/city.js'
import { addFoliage, addShrub, addTree } from '../props/plants.js'
import { AdditiveBlending, BufferAttribute, CapsuleGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshDepthMaterial, Object3D, ShaderMaterial, Vector3 } from 'three'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { courtDimensions } from '../../catalog/rules.js'
import { addFlock } from '../props/nature.js'

const poolSize = [28, 17];
const mosaicTile = 5;
const octopusPalette = {
  arm: "#58aab1",
  edge: "#2f8494",
  cup: "#b4e2da",
  sea: "#3792a0",
  deep: "#175a6b",
  wave: "#bfe6de",
  red: "#d4584a",
  cream: "#eef3e8"
};
const tentaclePaths = [{
  w: 84,
  pts: [[80, -95], [250, -330], [455, -520], [690, -575], [868, -490], [893, -362], [800, -300], [716, -350], [745, -422]]
}, {
  w: 84,
  pts: [[95, 85], [240, 320], [430, 495], [650, 590], [860, 560], [985, 435], [950, 318], [845, 318], [822, 402], [882, 440]]
}, {
  w: 74,
  pts: [[120, -20], [300, -140], [470, -95], [590, 40], [560, 168], [452, 178], [418, 96], [476, 58]]
}, {
  w: 70,
  pts: [[20, -120], [-62, -330], [-10, -520], [120, -612], [222, -540], [196, -450], [118, -462]]
}];
function paintTentacle(ctx, arm) {
  const points = smoothPath(arm.pts.map(item2 => [item2[0], item2[1], 0]), 90);
  const sides = [[], []];
  const radius = value3 => arm.w * (1 - value3) ** .85 * .5 + 5;
  const apply = value3 => {
    const point = points[Math.max(0, value3 - 1)];
    const point2 = points[Math.min(points.length - 1, value3 + 1)];
    const value4 = Math.hypot(point2[0] - point[0], point2[1] - point[1]) || 1;
    return [-(point2[1] - point[1]) / value4, (point2[0] - point[0]) / value4];
  };
  points.forEach((item2, index2) => {
    const value3 = apply(index2);
    const value4 = radius(index2 / (points.length - 1));
    sides[0].push([item2[0] + value3[0] * value4, item2[1] + value3[1] * value4]);
    sides[1].push([item2[0] - value3[0] * value4, item2[1] - value3[1] * value4]);
  });
  ctx.beginPath();
  for (const item of [...sides[0], ...sides[1].reverse()]) {
    ctx.lineTo(item[0], item[1]);
  }
  ctx.closePath();
  ctx.fillStyle = octopusPalette.arm;
  ctx.strokeStyle = octopusPalette.edge;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = octopusPalette.cup;
  let result = 40;
  let result2 = 0;
  for (let index = 1; index < points.length; index++) {
    result2 += Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]);
    if (result2 < result) {
      continue;
    }
    const value = radius(index / (points.length - 1));
    const value2 = apply(index);
    ctx.beginPath();
    ctx.arc(points[index][0] - value2[0] * value * .42, points[index][1] - value2[1] * value * .42, Math.max(3.4, value * .34), 0, 7);
    ctx.fill();
    result = result2 + Math.max(13, value * 1.02);
  }
}
function paintOctopus(ctx) {
  for (const item of [0, Math.PI]) {
    ctx.save();
    ctx.rotate(item);
    tentaclePaths.forEach(item3 => paintTentacle(ctx, item3));
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 172, 0, 7);
  ctx.fillStyle = octopusPalette.cream;
  ctx.fill();
  ctx.fillStyle = octopusPalette.red;
  for (let index = 0; index < 4; index++) {
    const value = index * (Math.PI / 2) + Math.PI / 4 - .4;
    ctx.beginPath();
    ctx.arc(0, 0, 172, value, value + .8);
    ctx.arc(0, 0, 118, value + .8, value, true);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, 7);
  ctx.fillStyle = octopusPalette.sea;
  ctx.fill();
  ctx.strokeStyle = octopusPalette.edge;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-62, 74);
  ctx.bezierCurveTo(-54, 38, -92, 14, -84, -34);
  ctx.bezierCurveTo(-76, -92, 76, -92, 84, -34);
  ctx.bezierCurveTo(92, 14, 54, 38, 62, 74);
  ctx.bezierCurveTo(34, 92, -34, 92, -62, 74);
  ctx.fillStyle = "#86cbc7";
  ctx.fill();
  ctx.strokeStyle = octopusPalette.deep;
  ctx.lineWidth = 8;
  ctx.stroke();
  for (const item2 of [-1, 1]) {
    ctx.fillStyle = octopusPalette.cream;
    ctx.beginPath();
    ctx.ellipse(item2 * 33, 6, 23, 20, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = octopusPalette.deep;
    ctx.beginPath();
    ctx.ellipse(item2 * 30, 10, 11, 12, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#5fa9ad";
    ctx.beginPath();
    ctx.ellipse(item2 * 33, -7, 27, 13, item2 * .16, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = octopusPalette.deep;
  ctx.beginPath();
  ctx.arc(0, 52, 9, 0, 7);
  ctx.fill();
}
function paintMask(ctx) {
  ctx.fillStyle = octopusPalette.sea;
  ctx.beginPath();
  ctx.rect(-1340, -800, 2 * 1240 + 200, 2 * 700 + 200);
  ctx.rect(-1266, -726, 2 * 1240 + 52, 2 * 700 + 52);
  ctx.fill("evenodd");
  const apply = (x, y, z, w) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(z);
    ctx.scale(w, 1);
    ctx.beginPath();
    ctx.moveTo(-32, 26);
    ctx.bezierCurveTo(-18, 24, -16, -20, 8, -20);
    ctx.bezierCurveTo(26, -20, 28, 4, 12, 6);
    ctx.bezierCurveTo(4, 7, 2, -2, 8, -5);
    ctx.bezierCurveTo(-6, -8, -6, 24, 32, 26);
    ctx.closePath();
    ctx.fillStyle = octopusPalette.wave;
    ctx.fill();
    ctx.restore();
  };
  for (let index = -1272; index < 1300; index += 64) {
    apply(index, -762, 0, 1);
    apply(index, 762, Math.PI, 1);
  }
  for (let index2 = -680; index2 < 700; index2 += 64) {
    apply(-1302, index2, -Math.PI / 2, 1);
    apply(1302, index2, Math.PI / 2, 1);
  }
}
function paintMosaic(ctx, scale) {
  const [width, height] = [poolSize[0] * 100, poolSize[1] * 100];
  const columns = width / mosaicTile;
  const rows = height / mosaicTile;
  const random = new SeededRandom("stones");
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", {
    willReadFrequently: true
  });
  context.setTransform(1 / mosaicTile, 0, 0, 1 / mosaicTile, columns / 2, rows / 2);
  context.lineJoin = context.lineCap = "round";
  scale(context);
  const imageData = context.getImageData(0, 0, columns, rows);
  for (let index = 0; index < imageData.data.length; index += 4) {
    if (imageData.data[index + 3] < 128) {
      imageData.data[index + 3] = 0;
      continue;
    }
    const value = 1 + (random.next() - .5) * .13;
    imageData.data[index] *= value;
    imageData.data[index + 1] *= value;
    imageData.data[index + 2] *= value;
    imageData.data[index + 3] = 255;
  }
  context.putImageData(imageData, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, -width / 2, -height / 2, width, height);
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = .5;
  ctx.lineWidth = .7;
  ctx.beginPath();
  for (let index2 = -width / 2; index2 <= width / 2; index2 += mosaicTile) {
    ctx.moveTo(index2, -height / 2);
    ctx.lineTo(index2, height / 2);
  }
  for (let index3 = -height / 2; index3 <= height / 2; index3 += mosaicTile) {
    ctx.moveTo(-width / 2, index3);
    ctx.lineTo(width / 2, index3);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}
const poolPuddles = [[-8.3, -7.75, 2.2, .62], [2.4, -7.8, 2.4, .56], [11.6, -7.6, 1.9, .72], [13.15, 5.2, .62, 1.9], [-13.15, -3.6, .6, 1.8], [-4.2, 7.75, 2, .5], [6.9, 7.8, 2.3, .48]];
const poolFloat = value => value.toFixed(3);
const poolCausticsGLSL = `
  float dCaust( vec2 q, float t ) {
    vec2 p = q + vec2( kNoise( q * 0.9 + t * 0.5 ), kNoise( q * 0.9 + 7.0 - t * 0.43 ) ) * 1.1 + vec2( kNoise( q * 2.3 - t * 0.7 ), kNoise( q * 2.3 + 5.0 + t * 0.6 ) ) * 0.28;
    float d = kVoroEdge( p, vec2( 1e5 ), 0.95 );
    return ( exp( -d * 12.0 ) + 0.2 * exp( -d * 3.4 ) ) * ( 0.4 + 1.2 * kNoise( q * 0.55 + vec2( t * 0.12, -t * 0.2 ) ) );
  }`;
// Weave swim lanes through the court markings over a tiled mosaic, animate caustics in puddles and add lane pulses and a glow tied to the water level during Lights Out.
const tileFloor = level => ({
  surface: "tile",
  color: "#86cbc9",
  size: [64, 52],
  layout: {
    size: [.2, .2],
    gap: .009,
    vary: .06,
    gapColor: "#5faaae"
  },
  paint: {
    key: {
      color: "#3f9dac",
      alpha: .92
    },
    inside: {
      color: "#74bfc1",
      alpha: .55
    },
    lines: "#f6faf3"
  },
  lineWidth: .065,
  wear: .16,
  lineWear: .1,
  stains: .22,
  scuffs: .3,
  chalk: 0,
  tone: .22,
  reflect: .55,
  blur: .4,
  fresnel: 1.7,
  sheen: .3,
  mural: {
    area: poolSize,
    wear: .1,
    edges: .55,
    draw: value => paintMosaic(value, value2 => {
      paintMask(value2);
      paintOctopus(value2);
    })
  },
  glsl: {
    uniforms: {
      uLane: {
        value: newColor("#1c6072")
      },
      uLevel: level
    },
    head: `uniform vec3 uLane; uniform float uLevel; ${poolCausticsGLSL}`,
    body: `
      {
        // Lane lines. At every second crossing they run over the line of the court, otherwise under it, with a thin gap on both sides: woven.
        float q = clamp( floor( ( az - 1.16667 ) / 2.33333 + 0.5 ), 0.0, 2.0 ), dz = az - ( 1.16667 + q * 2.33333 ), E = HL - 1.5, W = LW + 0.12;
        float inL = kStep( E + 0.125 - ax, fw.x ), st = max( kLine( dz, 0.25, fw.y ) * inL, kLine( ax - E, 0.25, fw.x ) * kStep( 0.5 - abs( dz ), fw.y ) );
        float over = mod( q + step( 0.0, P.y ) + step( 0.0, P.x ), 2.0 );
        float beside = max( max( kLine( P.x, W, fw.x ), kLine( rC - CR, W, aC ) ), kLine( rH - AR + hw, W, aArc ) );
        beside = max( beside, max( kLine( ax - FT, W, fw.x ) * kStep( KW - az, fw.y ), kLine( rF - FR, W, aFt ) * kStep( FT - ax, fw.x ) ) );
        vec3 under = mix( bare, pt.rgb / max( pt.a, 1e-3 ) * gt, pt.a * keepA * ( 1.0 - fGap ) );
        float disc = kStep( CR - rC, aC );
        diffuseColor.rgb = mix( diffuseColor.rgb, under, covL * over * beside * kLine( dz, 0.36, fw.y ) * inL );
        diffuseColor.rgb = mix( diffuseColor.rgb, uLane * gt, st * ( 1.0 - beside * ( 1.0 - over ) ) * ( 1.0 - fGap * 0.6 ) * 0.8 * ( 1.0 - disc ) );
        float wet = 0.0, wob = ( kNoise( P * 1.7 ) - 0.5 ) * 0.5 + ( kNoise( P * 5.1 ) - 0.5 ) * 0.16;
        ${poolPuddles.map(([item, item2, item3, item4]) => `wet = max( wet, 1.0 - length( ( P - vec2( ${poolFloat(item)}, ${poolFloat(item2)} ) ) / vec2( ${poolFloat(item3)}, ${poolFloat(item4)} ) ) + wob );`).join(`
        `)}
        float shore1 = max( 0.05, fwidth( wet ) * 1.5 ), pool = smoothstep( 0.0, shore1, wet ), rimW = smoothstep( -0.34, 0.0, wet );
        diffuseColor.rgb *= ( 1.0 - 0.26 * rimW ) * mix( vec3( 1.0 ), vec3( 0.42, 0.78, 0.86 ), pool );
        // The sun draws its net on the bottom, and a bright line where the water ends.
        float sunNet = pool > 0.0 ? dCaust( P * 3.2, uTime * 0.8 ) : 0.0;
        diffuseColor.rgb += vec3( 0.62, 0.8, 0.76 ) * pool * ( sunNet * 1.05 + 0.4 * ( 1.0 - smoothstep( 0.0, shore1 * 1.6 + 0.05, wet ) ) );
        fPud = pool; fRough = mix( mix( fRough, 0.12, rimW * 0.7 ), 0.02, pool );
        vec2 rip = vec2( kNoise( P * 3.1 + uTime * 0.5 ), kNoise( P * 3.1 + 31.0 - uTime * 0.43 ) ) - 0.5;
        fN = normalize( mix( fN, vec3( rip.x * 0.035, 1.0, rip.y * 0.035 ), pool ) );
        if ( uLightsOut > 0.003 ) {
          // The pool fills with light again: caustics over the whole floor, thinner where people play, and pulses down the lanes.
          float net = dCaust( P * 1.1, uTime * 0.85 ), full = clamp( uLevel * 1.6, 0.0, 1.0 ), edge1 = smoothstep( 0.45, 1.05, max( ax / 14.0, az / 8.5 ) );
          fGlow += uLightsColor * full * ( net * ( 0.08 + 0.41 * edge1 ) + 0.007 + 0.027 * edge1 );
          fGlow += mix( uLightsColor, vec3( 1.0 ), 0.1 ) * st * uLightsOut * ( 0.07 + 0.6 * pow( fract( ax * 0.11 + q * 0.31 - uTime * 0.42 ), 7.0 ) );
        }
      }`
  }
});
const poolDepth = 2.3;
const terraceHeight = 4;
const poolWallZ = -8.5;
const poolHalfWidth = 14;
const wallBaseHeight = .7;
const deckEdgeX = 18.6;
const deependTerraceZ = -12.7;
const laneOffsets = [7 / 6, 3.5, 35 / 6];
const poolPalette = {
  foot: "#175d6c",
  navy: "#0e4557",
  white: "#d9e9e4",
  shallow: "#86c6c6",
  coping: "#e6dcc8",
  deck: "#c9bca2",
  terrace: "#d6c8ac",
  grass: "#6f9a45",
  cream: "#efe3c8",
  trim: "#2f9c98",
  concrete: "#e9e5da",
  concreteShade: "#c9c8bf",
  red: "#d9342b",
  paper: "#f4efe4",
  yellow: "#ffc93a",
  aqua: "#35c3c9",
  orange: "#f28a2e",
  pink: "#ee6f86",
  steel: "#cfd8da",
  ink: "#07394a"
};
const horizontalPrism = (outline, height, depth) => [outline.map(item => [item[0], -item[1]]), depth, {
  at: [0, height - depth / 2, 0],
  rot: [-Math.PI / 2, 0, 0]
}];
function ribbonOutline(path, width, steps = 9) {
  const length = path.length;
  const items = [];
  const items2 = [];
  let result = 1;
  let result2 = 0;
  for (let index = 0; index < length; index++) {
    const value = path[Math.max(0, index - 1)];
    const value2 = path[Math.min(length - 1, index + 1)];
    const value3 = Math.hypot(value2[0] - value[0], value2[2] - value[2]) || 1;
    result = (value2[0] - value[0]) / value3;
    result2 = (value2[2] - value[2]) / value3;
    const ratio = width(index / (length - 1)) / 2;
    items.push([path[index][0] + result2 * ratio, path[index][2] - result * ratio]);
    items2.push([path[index][0] - result2 * ratio, path[index][2] + result * ratio]);
  }
  const value4 = path[length - 1];
  const ratio2 = width(1) / 2;
  const items3 = [];
  for (let index2 = 1; index2 < steps; index2++) {
    const value5 = index2 / steps * Math.PI;
    const value6 = Math.sin(value5) * ratio2;
    const value7 = Math.cos(value5) * ratio2;
    items3.push([value4[0] + result * value6 + result2 * value7, value4[2] + result2 * value6 - result * value7]);
  }
  return [...items, ...items3, ...items2.reverse()];
}
// Carry the floor caustics across the tiled steps and walls with world coordinates and draw a rippling waterline once the shared level exceeds 0.01 m.
function poolTileLayer(court, level) {
  return court.b.layer("pool", () => modifyShader(court.surface({
    roughness: .24,
    paint: .2,
    pattern: {
      kind: "tile",
      size: [.15, .15],
      gap: .007,
      gapColor: "#86aeae",
      vary: .09,
      bump: .8
    }
  }), "pool", material => {
    material.uniforms.uLevel = level;
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", `uniform float uLevel; float kNoise( vec2 p ); float kVoroEdge( vec2 p, vec2 per, float jit ); ${poolCausticsGLSL}`)).replace(...prependChunk("opaque_fragment", `
        if ( uLevel > 0.01 ) {
          // Unfolded from the floor outward: the net runs on over the steps (their fronts stay dark) and up the walls.
          vec2 q = vRlWorld.xz; float run = q.x;
          if ( abs( kN0.x ) > 0.5 ) { run = q.y; q.x -= sign( kN0.x ) * vRlWorld.y; } else q.y -= ( kN0.z > 0.5 ? 1.0 : -1.0 ) * vRlWorld.y;
          float d = uLevel + 0.035 * sin( run * 1.3 + uTime * 1.7 ) + 0.02 * sin( run * 3.1 - uTime * 2.3 ) - vRlWorld.y;
          // Bright under the surface, dim further down, where the athletes stand in front of it.
          float net = dCaust( q * 1.1, uTime * 0.85 ) * ( kN0.z < -0.5 && vRlWorld.z < 12.0 ? 0.25 : 1.0 ), lip = exp( -abs( d ) * 24.0 ) * step( abs( kN0.y ), 0.7 );
          outgoingLight += uLightsColor * ( smoothstep( 0.0, 0.04, d ) * ( net * 0.6 + 0.03 ) * ( 0.36 + 0.9 * exp( -d * 1.3 ) ) ) + mix( uLightsColor, vec3( 1.0 ), 0.2 ) * lip * 1.5;
        }`));
  }), {
    cast: true,
    seg: 1.2
  });
}
// Clip the colored wall bands to the local floor height before adding the navy stripe, recessed gutter and individual coping stones along the span.
function tilePoolWall(court, tiles, width, bottom) {
  const addWallBand = (x, y, color, top) => {
    if (y <= bottom) {
      return;
    }
    const maxValue = Math.max(bottom, x);
    tiles.patch([0, maxValue, 0], [width, maxValue, 0], [width, y, 0], [0, y, 0], {
      color,
      top
    });
  };
  addWallBand(0, .15, poolPalette.foot);
  addWallBand(.15, 1.35, "#2b8390", "#3695a1");
  addWallBand(1.5, 2.1, poolPalette.white, "#cfe0da");
  tiles.box(width, .15, .03, {
    at: [width / 2, 1.425, .005],
    color: poolPalette.navy,
    bevel: .01,
    skip: "-z"
  });
  tiles.patch([0, 2.1, -.16], [width, 2.1, -.16], [width, 2.2, -.16], [0, 2.2, -.16], {
    color: "#123e49"
  });
  tiles.patch([0, 2.1, 0], [width, 2.1, 0], [width, 2.1, -.16], [0, 2.1, -.16], {
    color: "#5f8f92"
  });
  const matte = court.std("matte");
  const copingCount = Math.round(width / 1.05);
  for (let index = 0; index < copingCount; index++) {
    matte.box(width / copingCount - .012, .11, .7, {
      at: [(index + .5) * width / copingCount, poolDepth - .055, -.27],
      color: poolPalette.coping,
      jitter: .07,
      bevel: .032,
      seg: 9
    });
  }
}
function addPoolLight(court, at, yaw) {
  court.b.group({
    at,
    ry: yaw
  }, () => {
    const value = court.std("metal");
    court.b.group({
      rot: [Math.PI / 2, 0, 0]
    }, () => {
      value.torus(.17, .026, {
        color: poolPalette.steel,
        sides: 28,
        tube: 8
      });
      court.std("glow").cyl(.155, .15, .012, {
        color: newColor("#cdeee8").multiplyScalar(.34),
        sides: 22,
        cap: "top",
        survives: 14,
        team: 1
      });
    });
    for (let index = 0; index < 6; index++) {
      const value2 = index * 1.047 + .3;
      value.sphere(.014, {
        at: [Math.sin(value2) * .172, Math.cos(value2) * .172, .026],
        color: "#8d999c",
        sides: 6
      });
    }
    addHalo(court, [0, 0, .12], 1.5, "#dffcf6", .012, {
      survives: 60,
      team: 1,
      core: .4
    });
  });
}
function addPoolLadder(court, x) {
  const value = court.std("metal");
  court.b.group({
    at: [x, 0, poolWallZ]
  }, () => {
    for (const item of [-.25, .25]) {
      value.tube(smoothPath([[item, poolDepth, -.62], [item, poolDepth + .62, -.58], [item, poolDepth + .84, -.3], [item, poolDepth + .74, .04], [item, poolDepth + .1, .12], [item, 1.3, .12], [item, .66, .12], [item, .58, .02]], 30), .021, {
        color: poolPalette.steel,
        sides: 8,
        seg: 9
      });
    }
    for (const item2 of [.8, 1.15, 1.5, 1.85]) {
      value.box(.5, .035, .09, {
        at: [0, item2, .1],
        color: "#b9c4c7",
        bevel: .01,
        seg: 9
      });
    }
  });
}
// Center the depth, end and safety labels in navy within 94 percent of the decal width and 84 percent of its height.
const laneLabel = text => (x, y, z) => {
  environmentPaintText(x, text, y / 2, z / 2, y * .94, z * .84, {
    color: poolPalette.navy,
    width: "expanded"
  });
};
function paintDrain(ctx, width, height) {
  ctx.translate(width / 2, height / 2);
  ctx.scale(width / 50, height / 50);
  ctx.fillStyle = "#eaf2ee";
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, 7);
  ctx.fill();
  ctx.fillStyle = poolPalette.navy;
  ctx.beginPath();
  ctx.arc(-3.5, 1.5, 3.6, 0, 7);
  ctx.fill();
  ctx.strokeStyle = poolPalette.navy;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(10, -13);
  ctx.lineTo(3, -4);
  ctx.lineTo(-9, 6);
  ctx.moveTo(3, -4);
  ctx.lineTo(12, -4);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-15, 12);
  ctx.quadraticCurveTo(-10, 8, -5, 12);
  ctx.quadraticCurveTo(0, 16, 5, 12);
  ctx.quadraticCurveTo(10, 8, 15, 12);
  ctx.stroke();
  ctx.strokeStyle = poolPalette.red;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, 7);
  ctx.moveTo(-14.5, -14.5);
  ctx.lineTo(14.5, 14.5);
  ctx.stroke();
}
// Draw 18 depth ticks at 0.1 m intervals from the bottom of the decal and label every fifth tick to one decimal place.
function paintDepthGauge(ctx, width, height) {
  ctx.fillStyle = "#cfe3df";
  for (let index = 1; index <= 18; index++) {
    const value = height - index * 10;
    const matches = index % 5 === 0;
    ctx.fillRect(0, value - (matches ? 1.4 : .8), matches ? width * .42 : width * .24, matches ? 2.8 : 1.6);
    if (matches) {
      environmentPaintText(ctx, (index / 10).toFixed(1), width * .74, value, width * .46, 12, {
        color: "#cfe3df",
        width: "semi-expanded"
      });
    }
  }
}
// Enclose the basin with four walls, number the lanes in opposite directions at the two ends and add shallow steps, depth signs, lights, ladders, drains and scattered leaves.
function buildPoolShell(court, level) {
  const tiles = poolTileLayer(court, level);
  const width = poolHalfWidth * 2;
  court.b.group({
    at: [-poolHalfWidth, 0, poolWallZ]
  }, () => tilePoolWall(court, tiles, width, 0));
  const spanZ = deckEdgeX - poolWallZ;
  court.b.group({
    at: [poolHalfWidth, 0, poolWallZ],
    ry: -Math.PI / 2
  }, () => tilePoolWall(court, tiles, spanZ, 0));
  court.b.group({
    at: [-poolHalfWidth, 0, deckEdgeX],
    ry: Math.PI / 2
  }, () => tilePoolWall(court, tiles, spanZ, 0));
  court.b.group({
    at: [poolHalfWidth, 0, deckEdgeX],
    ry: Math.PI
  }, () => tilePoolWall(court, tiles, width, wallBaseHeight));
  for (const item of [-1, 1]) {
    for (const [item2, item3] of [[poolWallZ, -1], [deckEdgeX, 1]]) {
      court.std("matte").box(.7, .11, .7, {
        at: [item * (poolHalfWidth + .27), poolDepth - .055, item2 + item3 * .27],
        color: poolPalette.coping,
        jitter: .05,
        bevel: .032
      });
      tiles.box(.34, .12, .34, {
        at: [item * (poolHalfWidth + .16), 2.15, item2 + item3 * .16],
        color: "#123e49"
      });
    }
  }
  for (const item4 of [-1, 1]) {
    laneOffsets.flatMap(value10 => [value10, -value10]).sort((left, right) => (left - right) * item4).forEach((item17, index3) => {
      court.b.group({
        at: [item4 * poolHalfWidth, 0, item17],
        ry: -item4 * Math.PI / 2
      }, () => {
        tiles.box(.26, 1.3, .024, {
          at: [0, .7, .002],
          color: poolPalette.navy,
          bevel: .006,
          skip: "-z"
        });
        court.b.group({
          at: [0, .98, .012],
          rot: [Math.PI / 2, 0, 0]
        }, () => court.std("satin").cyl(.27, .262, .022, {
          color: "#e9f1ec",
          sides: 26,
          cap: "top"
        }));
        addSign(court, {
          kind: "decal",
          at: [0, .98, .036],
          size: [.44, .44],
          ppm: 130,
          draw: (x, y, z) => {
            x.strokeStyle = poolPalette.red;
            x.lineWidth = 2.6;
            x.beginPath();
            x.arc(y / 2, z / 2, y * .46, 0, 7);
            x.stroke();
            environmentPaintText(x, String(index3 + 1), y / 2, z / 2, y * .6, z * .62, {
              color: poolPalette.navy
            });
          }
        });
      });
    });
  }
  const firstStepZ = -poolWallZ;
  [[0, .35, firstStepZ], [.35, wallBaseHeight, firstStepZ + .62]].forEach(([item17, item18, item19], index3) => {
    tiles.patch([poolHalfWidth, item17, item19], [-poolHalfWidth, item17, item19], [-poolHalfWidth, item18 - .06, item19], [poolHalfWidth, item18 - .06, item19], {
      color: "#c4dcd8"
    });
    tiles.box(width, .06, .09, {
      at: [0, item18 - .03, item19 + .035],
      color: poolPalette.navy,
      bevel: .012,
      skip: "-y"
    });
    const value10 = index3 ? deckEdgeX - item19 - .08 : .55;
    tiles.ground(width, value10, {
      at: [0, item18 - .001, item19 + .08 + value10 / 2],
      color: poolPalette.shallow,
      top: poolPalette.shallow,
      seg: 2.4
    });
  });
  addSign(court, {
    kind: "decal",
    at: [0, wallBaseHeight + .003, 13.6],
    rot: [-Math.PI / 2, 0, Math.PI],
    size: [9.2, 1.5],
    ppm: 46,
    tint: "#8fb9bd",
    draw: (x, y, z) => environmentPaintText(x, "SHALLOW END", y / 2, z / 2, y * .98, z * .94, {
      color: poolPalette.navy,
      width: "expanded"
    })
  });
  for (const item5 of [-9.3, -5.6, 5.6, 9.3]) {
    tiles.ground(.3, 7.4, {
      at: [item5, wallBaseHeight + .002, 13.8],
      color: "#2c7486"
    });
  }
  for (const item6 of [-10.6, -5.3, 0, 5.3, 10.6]) {
    addPoolLight(court, [item6, .86, poolWallZ + .004], 0);
  }
  for (const item7 of [-1, 1]) {
    for (const item8 of [-4.67, 0, 4.67]) {
      addPoolLight(court, [item7 * (poolHalfWidth - .004), .86, item8], -item7 * Math.PI / 2);
    }
  }
  for (const item9 of [-7.95, 7.95]) {
    addPoolLadder(court, item9);
  }
  const addFarWallSign = (x, y, z) => addSign(court, {
    kind: "decal",
    at: [x, 1.8, poolWallZ + .004],
    size: [z, .36],
    draw: laneLabel(y),
    ppm: 150
  });
  addFarWallSign(-10.2, "2.1 M", 1.15);
  addFarWallSign(-3.65, "DEEP END", 2.1);
  addFarWallSign(5.9, "2.1 M", 1.15);
  for (const item10 of [1.15, 9.05]) {
    addSign(court, {
      kind: "decal",
      at: [item10, 1.8, poolWallZ + .004],
      size: [.5, .5],
      draw: paintDrain,
      ppm: 220
    });
  }
  for (const item11 of [-7.35, 8.55]) {
    addSign(court, {
      kind: "decal",
      at: [item11, .95 - .02, poolWallZ + .004],
      size: [.46, 1.86],
      draw: paintDepthGauge,
      ppm: 150,
      tint: "#a9c6c6"
    });
  }
  for (const item12 of [-1, 1]) {
    addSign(court, {
      kind: "decal",
      at: [item12 * (poolHalfWidth - .004), 1.8, 0],
      ry: -item12 * Math.PI / 2,
      size: [2.3, .36],
      draw: laneLabel(item12 < 0 ? "DEEP END" : "NO RUNNING"),
      ppm: 150
    });
  }
  for (const [poolPuddle, poolPuddle2, poolPuddle3, poolPuddle4] of poolPuddles) {
    const options = {
      color: "#dffcf2",
      intensity: .27,
      scale: .42,
      team: .2
    };
    if (poolPuddle2 < -7) {
      addCaustics(court, {
        ...options,
        at: [poolPuddle + .4, .5, poolWallZ + .02],
        size: [poolPuddle3 * 2.1, 1.25]
      });
    } else {
      if (Math.abs(poolPuddle) > 13) {
        addCaustics(court, {
          ...options,
          at: [Math.sign(poolPuddle) * (poolHalfWidth - .02), .5, poolPuddle2],
          ry: -Math.sign(poolPuddle) * Math.PI / 2,
          size: [poolPuddle4 * 2, 1.25]
        });
      }
    }
  }
  for (const item13 of [-6.2, 6.2]) {
    court.std("metal").box(.62, .02, .36, {
      at: [item13, .006, poolWallZ + .42],
      color: "#5d7376",
      bevel: .006,
      seg: 9
    });
    for (let index = 0; index < 8; index++) {
      court.std("matte").box(.035, .006, .28, {
        at: [item13 - .245 + index * .07, .018, poolWallZ + .42],
        color: "#0e2a31",
        seg: 9
      });
    }
  }
  const leafLayer = court.std("matte");
  for (let index2 = 0; index2 < Math.round(190 * (.4 + .6 * court.quality.density)); index2++) {
    const value = court.rng.chance(.45);
    const value2 = .06 + court.rng.next() ** 2 * .75;
    const value3 = court.rng.chance(.4);
    const value4 = court.rng.sign();
    const value5 = value ? court.rng.next() ** 1.7 * 3.2 : court.rng.range(0, value3 ? 14 : 26);
    const value6 = value3 ? value4 * (poolHalfWidth - value2) : value4 * (poolHalfWidth - .05 - value5);
    const value7 = value3 ? poolWallZ + .05 + value5 : poolWallZ + value2;
    const value8 = court.rng.range(.045, .085);
    const value9 = value8 * court.rng.range(.38, .6);
    court.b.group({
      at: [value6, .006 + court.rng.next() * .012, value7],
      ry: court.rng.range(0, 6.3),
      rot: [court.rng.gauss() * .12, court.rng.range(0, 6.3), court.rng.gauss() * .16]
    }, () => {
      leafLayer.patch([0, 0, value8], [value9, .008, 0], [0, 0, -value8], [-value9, .008, 0], {
        color: court.rng.pick(["#b98a3c", "#a3642f", "#cfa950", "#8b8a3f", "#7d4b2a"]),
        seg: 9
      });
    });
  }
  for (const item14 of [-1, 1]) {
    for (const [item15, item16, color] of [[0, .15, poolPalette.foot], [.15, 1.35, "#318b97"], [1.35, 1.5, poolPalette.navy], [1.5, 2.1, "#d4e4de"]]) {
      tiles.cyl(.12, .12, item16 - item15, {
        at: [item14 * poolHalfWidth, item15, poolWallZ],
        sides: 10,
        color,
        cap: "none"
      });
    }
  }
}
const poolTextDensity = 145;
const poolSigns = {
  EASTMOOR: {
    w: 6.9,
    h: .8,
    x: 0,
    y: 0,
    color: "#14787c"
  },
  BATHS: {
    w: 3.1,
    h: .8,
    x: 0,
    y: .84,
    color: "#14787c"
  },
  D: {
    w: .72,
    h: .72,
    x: 3.2,
    y: .86,
    color: poolPalette.red
  },
  E: {
    w: .72,
    h: .72,
    x: 3.96,
    y: .86,
    color: poolPalette.red
  },
  P: {
    w: .72,
    h: .72,
    x: 4.72,
    y: .86,
    color: poolPalette.red
  },
  N: {
    w: .72,
    h: .72,
    x: 5.48,
    y: .86,
    color: poolPalette.red
  }
};
const poolAtlasWidth = 6.94;
const poolAtlasHeight = 1.66;
function poolLetters(court, label, at, options = {}) {
  const value = court.b.layer("lettering", () => {
    const map = court.own(makeCanvasTexture(Math.round(poolAtlasWidth * poolTextDensity), Math.round(poolAtlasHeight * poolTextDensity), value4 => {
      for (const [item, item2] of Object.entries(poolSigns)) {
        environmentPaintText(value4, item, (item2.x + item2.w / 2) * poolTextDensity, (item2.y + item2.h / 2) * poolTextDensity, item2.w * .97 * poolTextDensity, item2.h * .94 * poolTextDensity, {
          color: item2.color,
          width: "expanded"
        });
      }
    }));
    const value3 = modifyShader(court.surface({
      map,
      transparent: true,
      roughness: .6,
      paint: .2,
      cover: undefined
    }), "lettering", value4 => {
      value4.fragmentShader = value4.fragmentShader.replace(...prependChunk("opaque_fragment", "outgoingLight += mix( uLightsColor, vec3( 1.0 ), 0.18 ) * uLightsOut * 2.3;"));
    });
    value3.depthWrite = false;
    value3.polygonOffset = true;
    value3.polygonOffsetFactor = value3.polygonOffsetUnits = -2;
    return value3;
  }, {
    uv: true,
    renderOrder: 1,
    occlude: false,
    cast: false
  });
  const point = poolSigns[label];
  const value2 = options.size ?? 1;
  value.plane(point.w * value2, point.h * value2, {
    at,
    ry: options.ry,
    seg: 2,
    rect: [point.x / poolAtlasWidth, 1 - (point.y + point.h) / poolAtlasHeight, (point.x + point.w) / poolAtlasWidth, 1 - point.y / poolAtlasHeight]
  });
}
const quarterTurn = Math.PI / 2;
const terraceRise = .38;
function extrudePoolSlab(layer, outline, bottom, top, options) {
  const [value, value2, value3] = horizontalPrism(outline, top, top - bottom);
  layer.prism(value, value2, {
    ...value3,
    ...options
  });
}
const offsetContour = (outline, dx, dz) => outline.map(item => [item[0] + dx, item[1] + dz]);
function buildPoolDeck(court) {
  const value = patternLayer(court, {
    kind: "tile",
    size: [.6, .6],
    gap: .014,
    gapColor: "#a59a83",
    vary: .12,
    bump: .5
  }, {
    roughness: .8
  });
  const value2 = poolDepth - .012;
  const value3 = poolHalfWidth + .6;
  const apply = (value4, value5, value6, value7, value8 = value2, value9 = poolPalette.deck) => value.ground(value5 - value4, value7 - value6, {
    at: [(value4 + value5) / 2, value8, (value6 + value7) / 2],
    color: value9,
    top: value9,
    seg: 2
  });
  apply(-34, 34, deependTerraceZ, poolWallZ - .6);
  apply(value3, 34, poolWallZ - .6, 27);
  apply(-34, -value3, poolWallZ - .6, 27);
  apply(-value3, value3, deckEdgeX + .6, 27);
  apply(-26, 26, -23, deependTerraceZ - .3, terraceHeight - .012, poolPalette.terrace);
  const pattern = {
    kind: "tile",
    size: [.15, .15],
    gap: .008,
    gapColor: "#8fb9b5",
    vary: .16
  };
  addWall(court, {
    from: [-26, poolDepth, deependTerraceZ - .15],
    to: [26, poolDepth, deependTerraceZ - .15],
    h: terraceHeight - poolDepth - .05,
    color: "#5fa9a8",
    pattern,
    cap: poolPalette.coping
  });
  for (const [item, item2] of [[-11.95, -1.4], [.4, 14.2]]) {
    addWall(court, {
      from: [item, poolDepth, -11.02],
      to: [item2, poolDepth, -11.02],
      h: terraceRise - .09,
      d: .84,
      color: "#c4ddd6",
      foot: .1,
      pattern,
      cap: poolPalette.coping
    });
  }
  court.std("matte").ground(120, 60, {
    at: [0, .4, -52],
    color: poolPalette.grass,
    top: poolPalette.grass,
    seg: 12
  });
  for (const item3 of [-1, 1]) {
    court.std("matte").ground(40, 90, {
      at: [item3 * 46, poolDepth - .4, 0],
      color: poolPalette.grass,
      top: poolPalette.grass,
      seg: 12
    });
    addWall(court, {
      from: item3 > 0 ? [23.5, poolDepth, -13] : [-23.5, poolDepth, 27],
      to: item3 > 0 ? [23.5, poolDepth, 27] : [-23.5, poolDepth, -13],
      h: 2.3,
      color: "#e8e2d2",
      cap: "#d6cdb8"
    });
    court.std("satin").box(.04, .34, 40, {
      at: [item3 * 23.32, poolDepth + 1.5, 7],
      color: poolPalette.trim
    });
  }
  addWall(court, {
    from: [23.5, poolDepth, 27],
    to: [-23.5, poolDepth, 27],
    h: 2.3,
    color: "#e8e2d2",
    cap: "#d6cdb8"
  });
  addRailing(court, {
    path: [[-20, terraceHeight, deependTerraceZ - .32], [16.5, terraceHeight, deependTerraceZ - .32]],
    h: 1,
    color: "#f2f4f0",
    style: "lines",
    spacing: 2.2,
    r: .026
  });
}
function paintPoolClock(ctx, size) {
  const ratio = size / 2;
  ctx.translate(ratio, ratio);
  ctx.fillStyle = "#fbf8ee";
  ctx.beginPath();
  ctx.arc(0, 0, ratio * .98, 0, 7);
  ctx.fill();
  ctx.strokeStyle = poolPalette.trim;
  ctx.lineWidth = ratio * .1;
  ctx.beginPath();
  ctx.arc(0, 0, ratio * .9, 0, 7);
  ctx.stroke();
  ctx.fillStyle = poolPalette.ink;
  for (let index = 0; index < 12; index++) {
    ctx.save();
    ctx.rotate(index * Math.PI / 6);
    ctx.fillRect(-ratio * (index % 3 ? .025 : .05), -ratio * .8, ratio * (index % 3 ? .05 : .1), ratio * (index % 3 ? .13 : .2));
    ctx.restore();
  }
}
function paintSunLogo(ctx, width, height) {
  ctx.fillStyle = poolPalette.paper;
  ctx.fillRect(-2, -2, width + 4, height + 4);
  ctx.fillStyle = poolPalette.orange;
  ctx.beginPath();
  ctx.arc(width * .5, height * .52, height * .3, 0, 7);
  ctx.fill();
  [[.56, poolPalette.aqua], [.76, poolPalette.trim]].forEach(([item, fillStyle], index) => {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(-2, height + 2);
    for (let index2 = 0; index2 <= 24; index2++) {
      ctx.lineTo(index2 / 24 * (width + 4) - 2, height * (item + .055 * Math.sin(index2 * .98 + index * 1.6)));
    }
    ctx.lineTo(width + 2, height + 2);
    ctx.fill();
  });
}
function buildBaths(court) {
  const value = court.std("matte");
  const value2 = court.std("satin");
  const value3 = -19.4;
  const value4 = -9.9;
  const value5 = 6.4;
  const value6 = value5 - value4;
  const ratio = (value4 + value5) / 2;
  const value7 = value3 + 2.6;
  const apply = value12 => offsetContour(roundedRectangle(value6 + value12 * 2, 5.2 + value12 * 2, 2.2 + value12, 7), ratio, value3);
  extrudePoolSlab(value, apply(0), terraceHeight, 8, {
    color: poolPalette.cream,
    foot: .25,
    seg: 1.4
  });
  extrudePoolSlab(value2, apply(.03), terraceHeight, terraceHeight + .55, {
    color: "#2c7f86"
  });
  extrudePoolSlab(value, apply(.16), 7.96, 8.14, {
    color: "#f7efdc",
    bevel: .03
  });
  for (const item of [6.72, 6.86]) {
    extrudePoolSlab(value2, apply(.035), item, item + .07, {
      color: poolPalette.trim
    });
  }
  extrudePoolSlab(value, apply(.1), 6.56, 6.64, {
    color: "#fff6e2",
    bevel: .02
  });
  extrudePoolSlab(value, offsetContour(roundedRectangle(value6 - 5, 3.6, 1.6, 6), ratio - .6, value3 - .6), 8.14, 9.5, {
    color: "#fbf3e0",
    foot: 0
  });
  extrudePoolSlab(value2, offsetContour(roundedRectangle(value6 - 4.7, 3.9, 1.75, 6), ratio - .6, value3 - .6), 9.42, 9.56, {
    color: poolPalette.trim
  });
  const value8 = court.std("gloss");
  for (let index = 0; index < 9; index++) {
    const value9 = value4 + 2.3 + index * 1.6;
    if (!(Math.abs(value9 - 1.2) < 1.7)) {
      value.box(1.44, 1.14, .08, {
        at: [value9, 5.88, value7 + .02],
        color: "#fff8e8",
        bevel: .02
      });
      value8.plane(1.3, 1, {
        at: [value9, 5.88, value7 + .064],
        color: varyColor("#2f6470", court.rng, .02, .05, .05),
        seg: 9
      });
      value.box(.045, 1, .03, {
        at: [value9, 5.88, value7 + .07],
        color: "#fff8e8"
      });
    }
  }
  for (const item2 of [-6.4, -4.8]) {
    value8.plane(1.2, 2.1, {
      at: [item2, terraceHeight + 1.08, value7 + .05],
      color: "#1f4a55",
      seg: 9
    });
  }
  extrudePoolSlab(value, offsetContour(roundedRectangle(4.6, 2.6, 1.1, 6), -5.6, value7 + .6), 6.36, 6.52, {
    color: "#fff6e2",
    bevel: .03
  });
  const value10 = 1.2;
  const value11 = -16.9;
  extrudePoolSlab(value, offsetContour(roundedRectangle(2.7, 2.6, .7, 6), value10, value11), terraceHeight, 11.2, {
    color: "#f5ead2",
    foot: .2,
    seg: 1.4
  });
  extrudePoolSlab(value2, offsetContour(roundedRectangle(2.9, 2.8, .8, 6), value10, value11), 11.1, 11.28, {
    color: poolPalette.trim,
    bevel: .03
  });
  for (const item3 of [-.52, 0, .52]) {
    value.box(.16, 6.4 - Math.abs(item3), .3, {
      at: [value10 + item3, 9.2 + (6.4 - Math.abs(item3)) / 2 + .35, value11 + 1.3],
      color: "#fff6e2",
      bevel: .03
    });
  }
  for (const item4 of [-.52, 0, .52]) {
    value.box(.16, 3, .16, {
      at: [value10 + item4, 5.9, value11 + 1.34],
      color: "#fff6e2",
      bevel: .03
    });
  }
  const at = [value10, 8.42, value11 + 1.36];
  court.b.group({
    at,
    rot: [quarterTurn, 0, 0]
  }, () => {
    value2.cyl(.95, .92, .14, {
      color: poolPalette.trim,
      sides: 40,
      cap: "top",
      bevel: .03
    });
  });
  addSign(court, {
    kind: "decal",
    at: [at[0], at[1], at[2] + .142],
    size: [1.7, 1.7],
    draw: (first, second) => paintPoolClock(first, second),
    ppm: 150
  });
  for (const [item5, item6] of [[.44, .085], [.64, .055]]) {
    value2.box(item6, item5, .018, {
      at: [at[0], at[1] + item5 / 2 - .05, at[2] + .18],
      color: poolPalette.ink
    });
  }
  addLightStrip(court, Array.from({
    length: 41
  }, (first, second) => [at[0] + Math.sin(second * .15708) * .93, at[1] + Math.cos(second * .15708) * .93, at[2] + .16]), {
    color: "#d8cfbc",
    r: .028,
    intensity: .1,
    survives: 34,
    team: 1,
    light: 0
  });
  poolLetters(court, "EASTMOOR", [-4.55, 7.42, value7 + .012]);
  poolLetters(court, "BATHS", [4.35, 7.42, value7 + .012], {
    size: .96
  });
  for (const item7 of [-7.9, -5.9]) {
    addFlag(court, {
      at: [item7, 9.5, value3 + .8],
      ry: .2,
      h: 2.7,
      size: [1.5, .95],
      draw: paintSunLogo
    });
  }
}
function addChangingHut(court, x, z, yaw, color, y = terraceHeight) {
  const value = court.std("satin");
  court.b.group({
    at: [x, y, z],
    ry: yaw
  }, () => {
    value.box(1.6, 2.2, 1.6, {
      at: [0, 1.1, 0],
      color: scaleColor(color, .9),
      skip: "-y",
      foot: .25
    });
    for (let index = 0; index < 8; index++) {
      if (index % 2) {
        value.box(.2, 2.2, .02, {
          at: [-.7 + index * .2, 1.1, .805],
          color: poolPalette.paper
        });
      }
    }
    value.prism([[-.8, 2.2], [.8, 2.2], [0, 2.95]], 1.6, {
      color: poolPalette.paper
    });
    for (const item of [-1, 1]) {
      value.box(1.24, .06, 1.86, {
        at: [item * .46, 2.56, .04],
        rot: [0, 0, -item * .753],
        color: scaleColor(color, .72),
        bevel: .01
      });
    }
    value.box(.66, 1.75, .05, {
      at: [0, .88, .83],
      color,
      bevel: .012
    });
    court.b.group({
      at: [0, 1.32, .86],
      rot: [quarterTurn, 0, 0]
    }, () => {
      value.torus(.13, .025, {
        color: poolPalette.paper,
        sides: 16,
        tube: 6
      });
      court.std("gloss").disc(.12, {
        color: "#1f4a55"
      });
    });
  });
}
function addLounger(court, x, z, yaw, color, y) {
  const value = court.std("satin");
  court.b.group({
    at: [x, y, z],
    ry: yaw
  }, () => {
    for (const item of [-.3, .3]) {
      value.box(.05, .05, 1.35, {
        at: [item, .32, .22],
        color: "#f4f1e8"
      });
    }
    for (const [item2, item3] of [[-.3, .8], [.3, .8], [-.3, -.4], [.3, -.4]]) {
      value.box(.045, .32, .045, {
        at: [item2, .16, item3],
        color: "#e4e0d4"
      });
    }
    court.b.group({
      at: [0, .36, .22]
    }, () => value.box(.62, .05, 1.32, {
      color,
      bevel: .02
    }));
    court.b.group({
      at: [0, .36, -.44],
      rot: [.75, 0, 0]
    }, () => {
      value.box(.62, .05, .78, {
        at: [0, 0, -.38],
        color,
        bevel: .02
      });
      value.box(.5, .09, .2, {
        at: [0, .06, -.62],
        color: poolPalette.paper,
        bevel: .03
      });
    });
  });
}
function addTowel(court, x, height, color, stripe) {
  const value = court.std("cloth");
  const value2 = .74;
  const value3 = 11;
  const value4 = court.rng.range(0, 6);
  const apply = (first, second) => {
    const value5 = x + (first - .5) * value2;
    if (second <= 0) {
      return [value5, poolDepth + .014, poolWallZ + .105 + second * .62];
    }
    const minValue = Math.min(1, second);
    const value6 = minValue * height * (1 + .05 * Math.sin(first * 7 + value4));
    return [value5 * 1 - (first - .5) * .09 * minValue, poolDepth + .012 - value6, poolWallZ + .11 + .028 * minValue * Math.sin(first * 13 + value4) + .012 * minValue];
  };
  const values = [-1, 0, .08, .5, .86, .93, 1];
  for (let index = 0; index < value3; index++) {
    for (let index2 = 0; index2 < values.length - 1; index2++) {
      const matches = index2 === 4;
      value.patch(apply((index + 1) / value3, values[index2]), apply(index / value3, values[index2]), apply(index / value3, values[index2 + 1]), apply((index + 1) / value3, values[index2 + 1]), {
        color: matches || index % 4 === 1 || index % 4 === 2 ? stripe : color,
        seg: 9,
        jitter: .03
      });
    }
  }
}
const lifeguardPosition = [-.55, poolDepth, -10.15];
function addLifeguardChair(court) {
  const value = court.std("satin");
  const color = "#f7f4ea";
  court.b.group({
    at: lifeguardPosition
  }, () => {
    for (const item of [-1, 1]) {
      value.beam([item * .62, 0, .75], [item * .36, 2, .22], .09, .09, {
        color,
        bevel: .012
      });
      value.beam([item * .62, 0, -.75], [item * .36, 2.95, -.32], .09, .09, {
        color,
        bevel: .012
      });
      value.beam([item * .37, 2.32, -.34], [item * .4, 2.32, .34], .1, .05, {
        color: poolPalette.red,
        bevel: .012
      });
      value.box(.05, .34, .05, {
        at: [item * .39, 2.15, .28],
        color
      });
      value.beam([item * .56, .5, .62], [item * .56, .5, -.66], .06, .05, {
        color
      });
      value.beam([item * .47, 1.15, .45], [item * .47, 1.15, -.56], .06, .05, {
        color
      });
    }
    for (let index = 0; index < 5; index++) {
      const ratio = index / 5;
      value.beam([-.6 + ratio * .22, .32 + index * .36, .68 - ratio * .46], [.6 - ratio * .22, .32 + index * .36, .68 - ratio * .46], .09, .05, {
        color: index % 2 ? color : poolPalette.red,
        bevel: .01
      });
    }
    value.box(.86, .07, .66, {
      at: [0, 2, 0],
      color: poolPalette.red,
      bevel: .015
    });
    for (const item2 of [2.4, 2.62, 2.84]) {
      value.box(.8, .16, .04, {
        at: [0, item2, -.32],
        rot: [-.08, 0, 0],
        color: item2 > 2.5 && item2 < 2.7 ? color : poolPalette.red,
        bevel: .01
      });
    }
    court.b.group({
      at: [.47, 1.62, .36],
      rot: [quarterTurn - .3, 0, 0]
    }, () => {
      for (let index2 = 0; index2 < 8; index2++) {
        value.torus(.24, .065, {
          color: index2 % 2 ? color : poolPalette.orange,
          ry: index2 * .7854,
          arc: .7854,
          sides: 5,
          tube: 8
        });
      }
    });
  });
  addUmbrella(court, {
    at: [lifeguardPosition[0] - .77, poolDepth, lifeguardPosition[2] - .15],
    r: 1.3,
    h: 3.72,
    tilt: .16,
    color: poolPalette.red,
    accent: poolPalette.paper
  });
}
const startingBlockX = poolHalfWidth + .95;
function addStartingBlocks(court) {
  const value = court.std("satin");
  laneOffsets.flatMap(value2 => [value2, -value2]).sort((left, right) => left - right).forEach((item, index) => {
    court.b.group({
      at: [startingBlockX, poolDepth, item],
      ry: -quarterTurn
    }, () => {
      value.prism([[-.3, 0], [.3, 0], [.3, .6], [-.3, .42]], .56, {
        ry: quarterTurn,
        color: poolPalette.paper,
        bevel: .02
      });
      value.box(.52, .03, .56, {
        at: [0, .525, 0],
        rot: [.291, 0, 0],
        color: poolPalette.aqua,
        bevel: .008
      });
      addSign(court, {
        kind: "decal",
        at: [0, .22, .304],
        size: [.34, .34],
        ppm: 160,
        draw: (x, y, z) => environmentPaintText(x, String(index + 1), y / 2, z / 2, y * .9, z * .96, {
          color: poolPalette.red
        })
      });
    });
  });
}
function addPumpRoom(court, x, z, yaw) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const color = "#1d6070";
  court.b.group({
    at: [x, poolDepth, z],
    ry: yaw
  }, () => {
    value.box(4.2, 2.6, 2.6, {
      at: [0, 1.3, 0],
      color,
      skip: "-y",
      foot: .3
    });
    for (let index = 0; index < 14; index++) {
      value.box(.035, 2.5, .03, {
        at: [-1.95 + index * .3, 1.27, 1.305],
        color: "#174f5d",
        seg: 9
      });
    }
    value.box(4.5, .18, 2.9, {
      at: [0, 2.68, 0],
      color: "#e8e2d2",
      bevel: .03
    });
    value.box(1.5, 2.05, .05, {
      at: [-.85, 1.02, 1.32],
      color: "#0c2830"
    });
    court.b.group({
      at: [-1.6, 1.02, 1.34],
      ry: -1.1
    }, () => value.box(.74, 2, .05, {
      at: [.37, 0, 0],
      color: "#2c7f8c",
      bevel: .012
    }));
    value.box(.74, 2, .05, {
      at: [-.47, 1.02, 1.36],
      color: "#2c7f8c",
      bevel: .012
    });
    value2.tube(smoothPath([[1.2, .02, 1.75], [1.2, 1.1, 1.75], [1.2, 1.5, 1.62], [1.2, 1.62, 1.2]], 14), .15, {
      color: poolPalette.aqua,
      sides: 14,
      seg: 9
    });
    for (const item of [.35, 1.02]) {
      value2.cyl(.21, .21, .07, {
        at: [1.2, item, 1.75],
        color: "#2a9aa2",
        sides: 14,
        bevel: .01
      });
    }
    court.b.group({
      at: [1.2, .72, 1.97],
      rot: [quarterTurn, 0, 0]
    }, () => {
      value2.torus(.24, .028, {
        color: poolPalette.red,
        sides: 22,
        tube: 6
      });
      for (let index2 = 0; index2 < 3; index2++) {
        value2.pipe([Math.sin(index2 * 1.047) * .24, 0, Math.cos(index2 * 1.047) * .24], [-Math.sin(index2 * 1.047) * .24, 0, -Math.cos(index2 * 1.047) * .24], .016, {
          color: poolPalette.red,
          sides: 6
        });
      }
    });
    addSign(court, {
      kind: "decal",
      at: [-.8, 2.3, 1.325],
      size: [1.9, .36],
      ppm: 120,
      draw: (x2, y, z2) => environmentPaintText(x2, "PUMP ROOM", y / 2, z2 / 2, y * .96, z2 * .86, {
        color: poolPalette.paper,
        width: "expanded"
      })
    });
    addSign(court, {
      kind: "board",
      at: [-.47, 1.35, 1.4],
      rot: [0, 0, .09],
      size: [.6, .42],
      ppm: 150,
      draw: (drawing, y, z2) => {
        drawing.fillStyle = "#c9a26a";
        drawing.fillRect(0, 0, y, z2);
        environmentPaintText(drawing, "BACK IN", y / 2, z2 * .32, y * .8, z2 * .3, {
          color: "#2b2018"
        });
        environmentPaintText(drawing, "5 MIN", y / 2, z2 * .68, y * .7, z2 * .34, {
          color: poolPalette.red
        });
      }
    });
  });
}
function addIcePopStand(court, x, z, yaw) {
  const value = court.std("matte");
  const value2 = court.std("satin");
  court.b.group({
    at: [x, poolDepth, z],
    ry: yaw
  }, () => {
    value.box(4.2, 2.7, 2.4, {
      at: [0, 1.35, 0],
      color: poolPalette.cream,
      skip: "-y",
      foot: .25,
      bevel: .04
    });
    value2.box(4.4, .16, 2.6, {
      at: [0, 2.78, 0],
      color: poolPalette.trim,
      bevel: .03
    });
    court.std("gloss").plane(3, 1, {
      at: [0, 1.62, 1.205],
      color: "#1c3f49",
      seg: 9
    });
    value2.box(3.3, .08, .5, {
      at: [0, 1.08, 1.4],
      color: poolPalette.paper,
      bevel: .015
    });
    [poolPalette.red, poolPalette.yellow, poolPalette.aqua, poolPalette.pink].forEach((color, index) => {
      value2.box(.11, .26, .05, {
        at: [-1.05 + index * .28, 1.3, 1.36],
        color,
        bevel: .02
      });
      value2.box(.03, .12, .02, {
        at: [-1.05 + index * .28, 1.13, 1.36],
        color: "#d9b982"
      });
    });
    addAwning(court, {
      at: [0, 2.5, 1.2],
      w: 3.6,
      d: 1.2,
      colors: [poolPalette.red, poolPalette.paper]
    });
    addSign(court, {
      kind: "board",
      at: [0, 3.2, .9],
      size: [2.6, .62],
      depth: .06,
      edge: poolPalette.trim,
      ppm: 110,
      draw: (drawing, y, z2) => {
        drawing.fillStyle = poolPalette.paper;
        drawing.fillRect(0, 0, y, z2);
        environmentPaintText(drawing, "ICE POPS", y / 2, z2 / 2, y * .9, z2 * .62, {
          color: poolPalette.red,
          width: "expanded"
        });
      }
    });
  });
}
// Place the bathhouse, lifeguard chair, starting blocks, huts, scoreboard and skyline around the deck, skipping alternate trees at detail zero.
function buildPoolFurniture(court) {
  const includeAllTrees = court.quality.detail > 0;
  buildPoolDeck(court);
  buildBaths(court);
  addLifeguardChair(court);
  addStartingBlocks(court);
  const hutAndLoungerColors = [poolPalette.red, poolPalette.aqua, poolPalette.yellow, "#3f7fc0", poolPalette.orange, poolPalette.pink];
  [-11.5, -13.4, -15.3, -17.2].forEach((item9, index4) => addChangingHut(court, item9, -16.5 + index4 * .2, .1 + index4 * .04, hutAndLoungerColors[[1, 5, 2, 3][index4]]));
  [8.3, 10.2].forEach((item9, index4) => addChangingHut(court, item9, -18.6, -.1, hutAndLoungerColors[(index4 * 2 + 2) % 6]));
  for (const item of [-1, 1]) {
    for (let index = 0; index < 4; index++) {
      addChangingHut(court, item * 21.9, 15.5 - index * 2.15, -item * quarterTurn, hutAndLoungerColors[(index + (item > 0 ? 3 : 0)) % 6], poolDepth);
    }
  }
  addPumpRoom(court, 19.2, -9.4, -.62);
  addIcePopStand(court, 5.2, 24.4, Math.PI);
  for (let index2 = 0; index2 < 5; index2++) {
    addChangingHut(court, -4.6 - index2 * 2.05, 24.9, Math.PI, hutAndLoungerColors[(index2 + 1) % 6], poolDepth);
  }
  addBunting(court, {
    path: [[-14.6, 5.6, 20.4], [0, 5.3, 20.2], [14.6, 5.6, 20.4]],
    colors: [poolPalette.red, poolPalette.paper, poolPalette.yellow, poolPalette.aqua, poolPalette.paper, poolPalette.orange],
    gap: .5,
    sag: .7
  });
  for (const item2 of [-14.6, 0, 14.6]) {
    court.std("metal").pipe([item2, poolDepth, 20.3], [item2, 5.6, 20.3], .05, {
      color: "#f2f4f0",
      sides: 8
    });
  }
  [[-9.6, terraceHeight, -14.6, poolPalette.yellow, poolPalette.paper], [-3.2, terraceHeight, -14.9, poolPalette.aqua, poolPalette.paper], [4.9, terraceHeight, -14.5, poolPalette.red, poolPalette.paper], [18.4, poolDepth, 3.2, poolPalette.yellow, poolPalette.paper], [18.9, poolDepth, 9.6, poolPalette.red, poolPalette.paper], [18.6, poolDepth, -4.6, poolPalette.aqua, poolPalette.paper], [-19.4, poolDepth, 3.4, poolPalette.aqua, poolPalette.paper], [-18.8, poolDepth, 9.8, poolPalette.yellow, poolPalette.paper], [-9, poolDepth, 21.9, poolPalette.red, poolPalette.paper], [.4, poolDepth, 22.2, poolPalette.aqua, poolPalette.paper], [11.5, poolDepth, 22.4, poolPalette.yellow, poolPalette.paper]].forEach(([item9, item10, item11, color, accent], index4) => {
    addUmbrella(court, {
      at: [item9, item10, item11],
      ry: index4 * .7,
      r: 1.55,
      h: 2.75,
      tilt: .1,
      color,
      accent
    });
    if (Math.abs(item9) > 12) {
      for (const item12 of [-.85, .85]) {
        addLounger(court, item9 + Math.sign(item9) * .4, item11 + item12, -Math.sign(item9) * quarterTurn, hutAndLoungerColors[(index4 + (item12 > 0 ? 1 : 3)) % 6], item10);
      }
    }
  });
  [[-6.75, .62, poolPalette.red, poolPalette.paper], [2.55, .5, poolPalette.yellow, "#f7e7b4"], [7.18, .66, "#3f7fc0", poolPalette.paper], [11.75, .56, poolPalette.pink, "#fbe3df"]].forEach(item9 => addTowel(court, ...item9));
  for (const item3 of [6.25, 9.35]) {
    court.std("metal").pipe([item3, terraceHeight, deependTerraceZ - .75], [item3, 7.6, deependTerraceZ - .75], .07, {
      color: "#f2f4f0",
      sides: 10
    });
  }
  addScoreboard(court, {
    at: [7.8, 6.72, deependTerraceZ - .62],
    size: [3.3, 1.5],
    colors: ["#ffb14a", "#7fd4ff", "#ff6a4a"],
    case: "#123e49",
    intensity: 1.5
  });
  court.std("satin").box(3.6, .4, .16, {
    at: [7.8, 7.74, deependTerraceZ - .7],
    color: poolPalette.trim,
    bevel: .03
  });
  addSign(court, {
    kind: "decal",
    at: [7.8, 7.74, deependTerraceZ - .614],
    size: [3.2, .3],
    ppm: 120,
    draw: (x, y, z) => environmentPaintText(x, "LOSERS SHOWER FIRST", y / 2, z / 2, y, z * .9, {
      color: poolPalette.paper,
      width: "semi-expanded"
    })
  });
  const pennantColors = [poolPalette.red, poolPalette.paper, poolPalette.yellow, poolPalette.aqua, poolPalette.paper, poolPalette.orange];
  addBunting(court, {
    path: [[-9.64, 6, -9.92], [6.25, 6.15, deependTerraceZ - .75]],
    colors: pennantColors,
    gap: .42,
    sag: .35
  });
  addBunting(court, {
    path: [[9.4, 7.4, deependTerraceZ - .7], [15.5, 6.4, -10.4], [22.8, 6.3, -6]],
    colors: pennantColors,
    gap: .42,
    sag: .6
  });
  for (const [item4, item5, item6] of [[15.5, 6.5, -10.4], [22.8, 6.4, -6]]) {
    court.std("metal").pipe([item4, poolDepth, item6], [item4, item5, item6], .05, {
      color: "#f2f4f0",
      sides: 8
    });
  }
  const foliagePalettes = [["#5f8f3f", "#79a84a", "#4b7a3c"], ["#6f9a45", "#8db556", "#557f3a"], ["#4f8450", "#6aa05c", "#3f6e46"]];
  [[-21.5, -22, 9, 3.2, "round"], [-14.6, -25, 9.6, 3.3, "round"], [-6.5, -27, 11.5, 3.2, "round"], [9.6, -24.5, 10.2, 3.2, "round"], [13.6, -26, 8.2, 2.7, "round"], [18.4, -25, 10.4, 3.4, "round"], [24.5, -20, 11.6, 3.4, "round"], [28, -9, 10, 3.2, "round"], [-27, -10, 10.5, 3.3, "round"], [27.5, 3, 11.5, 1.5, "poplar"], [27.5, 7, 12.2, 1.5, "poplar"], [28, 12, 10, 3.2, "round"], [-27.5, 2, 12, 1.5, "poplar"], [-27.8, 6.5, 11.2, 1.5, "poplar"], [-28, 12, 10, 3.2, "round"], [-12, 31, 9.5, 3.3, "round"], [-1, 32, 10.5, 3.3, "round"], [11, 31, 9, 3.2, "round"]].forEach(([item9, item10, item11, item12, item13], ry) => {
    if (!includeAllTrees && ry % 2) {
      return;
    }
    const colors = foliagePalettes[ry % 3];
    if (item13 === "round") {
      addTree(court, {
        at: [item9, poolDepth - .5, item10],
        h: item11,
        r: item12,
        colors,
        trunk: "#8d6e52",
        ry,
        blobs: 5,
        leaf: .46
      });
      return;
    }
    court.std("matte").cyl(.2, .12, 2, {
      at: [item9, poolDepth - .5, item10],
      color: "#8d6e52",
      sides: 8
    });
    addFoliage(court, {
      at: [item9, poolDepth + .6 + item11 * .46, item10],
      r: [item12 * .72, item11 * .46, item12 * .72],
      colors,
      leaf: .4,
      sway: .25
    });
    addFoliage(court, {
      at: [item9 + .1, poolDepth + item11 * .34, item10],
      r: [item12 * .95, item11 * .24, item12 * .95],
      colors,
      leaf: .4,
      sway: .15
    });
  });
  for (const [item7, item8] of [[-10.4, 2.2], [3.4, 2.6], [5.9, 1.8], [-1.4, 2]]) {
    addShrub(court, {
      at: [item7, terraceHeight, -16],
      size: [item8, .9, .9],
      colors: foliagePalettes[1],
      bloom: {
        color: poolPalette.pink,
        amount: .25
      }
    });
  }
  for (let index3 = 0; index3 < 9; index3++) {
    addShrub(court, {
      at: [-24 + index3 * 6, poolDepth, -23.6],
      size: [6.4, 3.6, 1.8],
      colors: foliagePalettes[index3 % 2 ? 1 : 0],
      leaf: .62
    });
  }
  const buildingColors = ["#b0684c", "#a85c48", "#c08a62", "#9c6a58"];
  [[-25, 9.5, 8], [-15.5, 8.4, 9], [12.6, 9.8, 8.5], [21.5, 8.6, 8], [30.5, 10.2, 9.5]].forEach(([item9, item10, item11], index4) => {
    addBuilding(court, {
      at: [item9, .4, -33 - index4 % 2 * 2],
      w: item11,
      h: item10,
      d: 7,
      color: buildingColors[index4 % 4],
      lit: 0,
      roof: index4 % 2 ? "none" : "box",
      cornice: "#e2d6c0",
      frame: "#efe6d4",
      bay: 2.1,
      clutter: .2
    });
  });
  addSkyline(court, {
    radius: [75, 170],
    layers: 3,
    arc: [-125, 125],
    height: [7, 22],
    width: [8, 19],
    color: "#c9b9a4",
    haze: {
      color: "#c4e4ee",
      amount: .82
    },
    lit: 0,
    beacons: false,
    seed: 12
  });
}
const plumeX = 13.45;
const plumeLanes = [-5, -2.9, 2.9, 5];
// Keep the mesh for eight jets and the bucket stream visible until all active groups expire, allowing 2.1 s per jet group and 1.7 s from the delayed start of a pour.
function addPlumes(court, level) {
  const plumeInstances = [];
  for (const item of [0, 1]) {
    for (const plumeLane of plumeLanes) {
      plumeInstances.push([item ? -plumeX : plumeX, .02, plumeLane, 3.7, .05, .34, Math.abs(plumeLane) > 4 ? .16 : 0, item]);
    }
  }
  plumeInstances.push([level[0], level[1], level[2], -3.1, .52, .8, 0, 2]);
  const cylinder = court.own(new CylinderGeometry(1, 1, 1, 12, 14, true));
  const geometry = court.own(new InstancedBufferGeometry());
  geometry.setAttribute("position", cylinder.getAttribute("position"));
  geometry.setAttribute("uv", cylinder.getAttribute("uv"));
  geometry.setIndex(cylinder.getIndex());
  geometry.setAttribute("aAt", new InstancedBufferAttribute(new Float32Array(plumeInstances.flatMap(values => values.slice(0, 4))), 4));
  geometry.setAttribute("aHow", new InstancedBufferAttribute(new Float32Array(plumeInstances.flatMap(values => values.slice(4))), 4));
  geometry.instanceCount = plumeInstances.length;
  const startTimesUniform = {
    value: new Vector3(-99, -99, -99)
  };
  const amplitudesUniform = {
    value: new Vector3(0, 0, 0)
  };
  const plumeMaterial = court.own(new ShaderMaterial({
    name: "plumes",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uStart: startTimesUniform,
      uAmp: amplitudesUniform
    },
    vertexShader: `
      #define K_LATTICE
      attribute vec4 aAt, aHow; uniform float uTime; uniform vec3 uStart, uAmp; varying vec3 vQ; varying float vK;
      ${latticeNoiseGLSL}
      void main() {
        float g = aHow.w, k = g < 0.5 ? uAmp.x : g < 1.5 ? uAmp.y : uAmp.z, t = uTime - ( g < 0.5 ? uStart.x : g < 1.5 ? uStart.y : uStart.z ) - aHow.z;
        float y = position.y + 0.5, h, r; vec3 p = aAt.xyz;
        vec2 round1 = position.xz;
        if ( aAt.w > 0.0 ) {
          // Up fast, pumping a little, down when the pressure goes.
          h = aAt.w * k * smoothstep( 0.0, 0.26, t ) * ( 1.0 - smoothstep( 1.05, 1.75, t ) ) * ( 1.0 + 0.07 * sin( t * 21.0 + aAt.z ) );
          r = mix( aHow.x, aHow.y, y * y ) * ( 0.8 + 0.5 * kNoise( vec2( atan( round1.y, round1.x ) * 1.6 + aAt.z, y * 3.0 - uTime * 6.0 ) ) );
          // The crown falls outward.
          float crown = smoothstep( 0.72, 1.0, y ); r *= 1.0 + 0.9 * crown; p.y += h * ( y - 0.3 * crown * crown );
          vK = step( 0.02, h );
        } else {
          float a = clamp( t * t * 4.9 / -aAt.w, 0.0, 1.0 ), late = max( 0.0, t - 0.5 ), b = clamp( late * late * 4.9 / -aAt.w, 0.0, 1.0 );
          float q = mix( b, a, 1.0 - y ); h = aAt.w; p.y += h * q; p.z += 0.75 * sqrt( q );
          r = mix( aHow.x, aHow.y, q ) * ( 0.75 + 0.5 * kNoise( vec2( atan( round1.y, round1.x ) * 1.6, q * 4.0 - uTime * 5.0 ) ) ); round1.y *= 0.42;
          vK = step( 0.0, t ) * step( b, 0.995 ); y = q;
        }
        p.xz += round1 * r; vQ = vec3( uv.x, y, h );
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      #define K_LATTICE
      uniform float uTime, uLightsOut; uniform vec3 uLightsColor; varying vec3 vQ; varying float vK;
      ${latticeNoiseGLSL}
      void main() {
        if ( vK < 0.5 ) discard;
        float run = vQ.y * abs( vQ.z ) * 1.5 - uTime * 7.0;
        float s = kNoise( vec2( vQ.x * 15.0, run ) ) * 0.62 + kNoise( vec2( vQ.x * 34.0 + 7.0, run * 2.1 ) ) * 0.38;
        // Solid at the source, torn to threads at the end.
        float edge = mix( 0.12, 0.62, vQ.y ), a = smoothstep( edge, edge + 0.1, s ), foam = smoothstep( edge + 0.06, edge + 0.32, s );
        vec3 col = mix( vec3( 0.42, 0.78, 0.86 ), vec3( 0.98, 1.0, 1.0 ), 0.35 + 0.65 * foam );
        col = mix( col, mix( uLightsColor, vec3( 1.0 ), 0.25 ) * ( 0.33 + 0.87 * foam ), uLightsOut );
        gl_FragColor = vec4( col, a * mix( 0.86, 0.6, vQ.y ) );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const plumeMesh = new Mesh(geometry, plumeMaterial);
  plumeMesh.name = "plumes";
  plumeMesh.frustumCulled = false;
  plumeMesh.visible = false;
  plumeMesh.renderOrder = 6;
  court.add(plumeMesh, {
    reflect: false
  });
  let visibleUntil = 0;
  const startPlumeGroup = (x, y, z, w) => {
    startTimesUniform.value[x] = sharedSceneUniforms.uTime.value + z;
    amplitudesUniform.value[x] = y;
    visibleUntil = Math.max(visibleUntil, sharedSceneUniforms.uTime.value + z + w);
    plumeMesh.visible = true;
  };
  court.onFrame(() => {
    if (plumeMesh.visible && sharedSceneUniforms.uTime.value > visibleUntil) {
      plumeMesh.visible = false;
    }
  });
  return {
    jet: (first, second) => startPlumeGroup(first ? "y" : "x", second, 0, 2.1),
    pour: value => startPlumeGroup("z", 1, value, 1.7)
  };
}
const beachBallBands = 13;
const ballOrigin = [1.55, poolDepth + .45, -9.45];
// Launch the idle beach ball in the event's direction along 13 seeded arcs, cueing the crowd at intermediate stops before returning the ball to its starting position.
function addBeachBall(court) {
  const beachBall = court.part({
    at: [...ballOrigin],
    reflect: false
  }, () => {
    const value = court.std("satin");
    const items = [poolPalette.red, poolPalette.paper, poolPalette.yellow, poolPalette.paper, poolPalette.aqua, poolPalette.paper];
    const length = 11;
    const value2 = Array.from({
      length
    }, (first, second) => {
      const value3 = (second / (length - 1) - .5) * Math.PI;
      return [Math.cos(value3) * .45, Math.sin(value3) * .45];
    });
    items.forEach((color, index) => value.lathe(value2, {
      color,
      ry: index * 1.0472,
      arc: 1.0472,
      sides: 4
    }));
    for (const item of [-1, 1]) {
      value.cyl(.07, .07, .012, {
        at: [0, item * .45, 0],
        rot: [item > 0 ? 0 : Math.PI, 0, 0],
        color: poolPalette.paper,
        sides: 12
      });
    }
  });
  const pathRng = new SeededRandom("beachball");
  const waypoints = new Float32Array((beachBallBands + 1) * 3);
  const planPath = value => {
    for (let index = 0; index <= beachBallBands; index++) {
      const ratio = index / beachBallBands;
      const value2 = index === 0 || index === beachBallBands;
      waypoints[index * 3] = value2 ? ballOrigin[0] : Math.max(-12.4, Math.min(12.4, ballOrigin[0] + value * 12.5 * Math.sin(ratio * Math.PI * 2) + pathRng.range(-.8, .8)));
      waypoints[index * 3 + 1] = value2 ? ballOrigin[1] : 4.35;
      waypoints[index * 3 + 2] = value2 ? ballOrigin[2] : pathRng.range(-9.5, -9);
    }
  };
  let segmentIndex = -1;
  const flightState = new Float64Array(3);
  const launchIfIdle = value => {
    if (!(segmentIndex >= 0)) {
      planPath(value >= 0 ? 1 : -1);
      segmentIndex = 0;
      flightState[0] = 0;
      flightState[1] = .95;
      flightState[2] = 3.2;
    }
  };
  court.on(["dunk", "oop", "poster", "ankles", "win"], value => launchIfIdle(value.x));
  court.onFrame(value => {
    if (segmentIndex < 0) {
      return;
    }
    for (flightState[0] += value.dt / flightState[1]; flightState[0] >= 1;) {
      flightState[0] -= 1;
      segmentIndex++;
      if (segmentIndex >= beachBallBands) {
        segmentIndex = -1;
        beachBall.position.set(ballOrigin[0], ballOrigin[1], ballOrigin[2]);
        return;
      }
      const value2 = waypoints[segmentIndex * 3 + 3] - waypoints[segmentIndex * 3];
      flightState[1] = .85 + .07 * Math.abs(value2);
      flightState[2] = -value2 * .9;
      court.crowd?.burst(waypoints[segmentIndex * 3], waypoints[segmentIndex * 3 + 2], .3);
    }
    const value3 = segmentIndex * 3;
    const value4 = flightState[0];
    const waypoint = waypoints[value3 + 1];
    const waypoint2 = waypoints[value3 + 4];
    const value5 = 1 + .5 * flightState[1];
    beachBall.position.set(waypoints[value3] + (waypoints[value3 + 3] - waypoints[value3]) * value4, waypoint + (waypoint2 - waypoint) * value4 + value5 * (1 - (2 * value4 - 1) ** 2), waypoints[value3 + 2] + (waypoints[value3 + 5] - waypoints[value3 + 2]) * value4);
    beachBall.rotation.z += flightState[2] * value.dt;
    beachBall.rotation.x += .9 * value.dt;
  });
}
function addCrowdShadows(court) {
  const values = (court.crowd?.folk ?? []).filter(point => Math.abs(point.x) < 17 && point.z < 9 && point.z > -12);
  if (!values.length || court.quality.detail === 0) {
    return;
  }
  const capsuleGeometry = new CapsuleGeometry(.19, 1, 1, 6);
  capsuleGeometry.translate(0, .86, 0);
  const meshBasicMaterial = new MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false
  });
  const entry = court.own(new InstancedMesh(court.own(capsuleGeometry), court.own(meshBasicMaterial), values.length));
  const object3D = new Object3D();
  values.forEach((point, index) => {
    const value = point.pose === 3 || point.pose === 1;
    object3D.position.set(point.x, point.y - (point.pose === 3 ? .08 : 0), point.z);
    object3D.rotation.set(0, point.yaw, 0);
    object3D.scale.set(point.scale * 1.12, point.scale * (value ? .62 : 1.08), point.scale);
    object3D.updateMatrix();
    entry.setMatrixAt(index, object3D.matrix);
  });
  entry.castShadow = true;
  entry.customDepthMaterial = court.own(new MeshDepthMaterial());
  entry.frustumCulled = false;
  entry.name = "folk-shadows";
  court.add(entry, {
    reflect: false
  });
}
// Scale the bubble count with quality density, use the shared water level for rise distance and show the mesh only when lightsOut exceeds 0.01.
function addBubbles(court, level) {
  const bubbleCount = Math.round(150 * (.4 + .6 * court.quality.density));
  const geometry = court.own(new InstancedBufferGeometry());
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const bubbleAttributes = new Float32Array(bubbleCount * 4);
  const bubbleRng = new SeededRandom("bubbles");
  for (let index = 0; index < bubbleCount; index++) {
    const value = bubbleRng.chance(.22);
    const value2 = bubbleRng.chance(.4);
    const value3 = bubbleRng.sign();
    const value4 = Math.round(bubbleRng.range(-6, 6)) * (value2 ? 1.25 : 2.1);
    bubbleAttributes[index * 4] = value ? bubbleRng.range(-12, 12) : value2 ? value3 * (poolHalfWidth - .35) : value4 + bubbleRng.gauss() * .12;
    bubbleAttributes[index * 4 + 1] = value ? bubbleRng.range(-7.5, 3) : value2 ? value4 * .95 + bubbleRng.gauss() * .12 : poolWallZ + .3;
    bubbleAttributes[index * 4 + 2] = bubbleRng.next();
    bubbleAttributes[index * 4 + 3] = bubbleRng.range(.018, .06) * (value ? .75 : 1);
  }
  geometry.setAttribute("aB", new InstancedBufferAttribute(bubbleAttributes, 4));
  geometry.instanceCount = bubbleCount;
  const bubbleMaterial = court.own(new ShaderMaterial({
    name: "bubbles",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uLevel: level
    },
    vertexShader: `
      attribute vec4 aB; uniform float uTime, uLevel; varying vec2 vQ; varying float vA;
      void main() {
        float s = 0.5 + 9.0 * aB.w, k = fract( aB.z + uTime * s * 0.42 ), y = k * max( uLevel, 0.01 );
        vec3 p = vec3( aB.x + sin( y * 5.0 + aB.z * 40.0 ) * 0.06, y, aB.y + cos( y * 4.3 + aB.z * 23.0 ) * 0.05 );
        vA = smoothstep( 0.0, 0.08, k ) * ( 1.0 - smoothstep( 0.93, 1.0, k ) ); vQ = position.xy;
        vec4 v = viewMatrix * vec4( p, 1.0 ); v.xy += position.xy * aB.w * ( 0.75 + 0.5 * k );
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      uniform float uLightsOut; uniform vec3 uLightsColor; varying vec2 vQ; varying float vA;
      void main() {
        float r = length( vQ ), e = fwidth( r ) + 0.02, ring = smoothstep( 1.0, 1.0 - e, r ) * ( 0.16 + smoothstep( 0.62, 0.95, r ) ), spot = smoothstep( 0.3, 0.12, length( vQ - vec2( -0.38, 0.42 ) ) );
        gl_FragColor = vec4( ( mix( uLightsColor, vec3( 1.0 ), 0.25 ) * ring * 1.1 + spot * 1.4 ) * vA * uLightsOut, 1.0 );
      }`
  }));
  const bubbleMesh = new Mesh(geometry, bubbleMaterial);
  bubbleMesh.frustumCulled = false;
  bubbleMesh.visible = false;
  bubbleMesh.name = "bubbles";
  bubbleMesh.renderOrder = 8;
  court.add(bubbleMesh, {
    reflect: false
  });
  court.onFrame(value5 => {
    bubbleMesh.visible = value5.lightsOut > .01;
  });
}
// Send five groups of fish in alternating directions around three walls, fading each fish near the path ends and as the shared water level drops past it.
function addShoal(court, level) {
  const stripPositions = [];
  const stripIndices = [];
  for (let index = 0; index <= 12; index++) {
    if (stripPositions.push(index / 12, 1, 0, index / 12, -1, 0), index < 12) {
      const value = index * 2;
      stripIndices.push(value, value + 1, value + 2, value + 1, value + 3, value + 2);
    }
  }
  const fishCount = Math.round(34 * (.5 + .5 * court.quality.density));
  const fishPathAttributes = new Float32Array(fishCount * 4);
  const directionAndPhase = new Float32Array(fishCount * 2);
  const shoalRng = new SeededRandom("shoal");
  const cornerRadius = 1.7;
  const endWallRun = 11;
  const pathLength = 2 * endWallRun + Math.PI * cornerRadius + 2 * (poolHalfWidth - cornerRadius);
  for (let index2 = 0; index2 < fishCount; index2++) {
    const value2 = index2 % 5;
    const rounded = Math.floor(index2 / 5);
    fishPathAttributes[index2 * 4] = value2 * .2 + ((rounded - 3) * .48 + shoalRng.range(-.08, .08)) / pathLength;
    fishPathAttributes[index2 * 4 + 1] = (value2 % 2 ? .6 : 1.22) + [0, .2, -.2][rounded % 3] + shoalRng.range(-.025, .025);
    fishPathAttributes[index2 * 4 + 2] = .3 + shoalRng.next() * .3;
    fishPathAttributes[index2 * 4 + 3] = shoalRng.range(.34, .6);
    directionAndPhase[index2 * 2] = value2 % 2 ? -1 : 1;
    directionAndPhase[index2 * 2 + 1] = value2 * .37 + rounded * .02;
  }
  const geometry = court.own(new InstancedBufferGeometry());
  geometry.setAttribute("position", new Float32BufferAttribute(stripPositions, 3));
  geometry.setIndex(stripIndices);
  geometry.setAttribute("aA", new InstancedBufferAttribute(fishPathAttributes, 4));
  geometry.setAttribute("aB", new InstancedBufferAttribute(directionAndPhase, 2));
  geometry.instanceCount = fishCount;
  const shoalMaterial = court.own(new ShaderMaterial({
    name: "shoal",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uLevel: level
    },
    vertexShader: `
      attribute vec4 aA; attribute vec2 aB; uniform float uTime, uLevel; varying vec2 vQ; varying float vA;
      const float X = ${poolHalfWidth.toFixed(1)}, Z = ${poolWallZ.toFixed(1)}, R = ${cornerRadius.toFixed(1)}, S = ${endWallRun.toFixed(1)}, ALL = ${pathLength.toFixed(3)};
      // Along one end, the far wall and the other end, round at the corners. off = distance from the wall.
      vec2 way( float s, float off ) {
        float r = R - off, q = 1.5708 * R, L = 2.0 * ( X - R );
        if ( s < S ) return vec2( X - off, Z + R + S - s );
        s -= S; if ( s < q ) { float w = s / R; return vec2( X - R + cos( w ) * r, Z + R - sin( w ) * r ); }
        s -= q; if ( s < L ) return vec2( X - R - s, Z + off );
        s -= L; if ( s < q ) { float w = s / R; return vec2( -X + R - sin( w ) * r, Z + R - cos( w ) * r ); }
        return vec2( -X + off, Z + R + s - q );
      }
      void main() {
        float k = fract( aA.x + aB.x * uTime * 0.026 ), u = position.x, s = k * ALL - aB.x * ( u - 0.5 ) * aA.w;
        vec2 p = way( s, aA.z ), t = normalize( way( s + 0.05, aA.z ) - way( s - 0.05, aA.z ) );
        // Slim body, narrow waist, forked tail; the wave grows toward the tail.
        float h = 0.15 * pow( max( 0.0, sin( 3.1416 * pow( min( u / 0.8, 1.0 ), 0.6 ) ) ), 0.8 ) + 0.018 + 0.24 * smoothstep( 0.76, 1.0, u );
        p += vec2( -t.y, t.x ) * ( 0.02 + 0.12 * u * u ) * aA.w * 1.6 * sin( u * 5.5 - uTime * 7.0 - aA.w * 70.0 );
        float y = aA.y + 0.09 * sin( uTime * 0.7 + aB.y * 30.0 ) + position.y * h * aA.w;
        vQ = vec2( u, position.y );
        vA = smoothstep( 0.0, 0.07, k ) * ( 1.0 - smoothstep( 0.93, 1.0, k ) ) * smoothstep( 0.02, 0.2, uLevel - y );
        gl_Position = projectionMatrix * viewMatrix * vec4( p.x, y, p.y, 1.0 );
      }`,
    fragmentShader: `
      uniform float uLightsOut; uniform vec3 uLightsColor; varying vec2 vQ; varying float vA;
      void main() {
        float e = abs( vQ.y ), rim = smoothstep( 0.5, 0.95, e ), eye = smoothstep( 0.05, 0.03, length( ( vQ - vec2( 0.16, 0.22 ) ) * vec2( 1.0, 0.17 ) ) );
        float ribs = smoothstep( 0.3, 0.9, sin( vQ.x * 60.0 ) ) * smoothstep( 0.25, 0.35, vQ.x ) * ( 1.0 - smoothstep( 0.7, 0.8, vQ.x ) ) * 0.25;
        gl_FragColor = vec4( mix( uLightsColor, vec3( 1.0 ), 0.35 + 0.4 * rim ) * ( 0.3 + 1.5 * rim + 1.6 * eye + ribs ) * vA * uLightsOut, 1.0 );
      }`
  }));
  const shoalMesh = new Mesh(geometry, shoalMaterial);
  shoalMesh.name = "shoal";
  shoalMesh.frustumCulled = false;
  shoalMesh.visible = false;
  shoalMesh.renderOrder = 7;
  court.add(shoalMesh, {
    reflect: false
  });
  court.onFrame(value3 => {
    shoalMesh.visible = value3.lightsOut > .01;
  });
}
// Select the jets by the sign of the event x coordinate and square their strength for the splash count, skipping scores below two points and firing both ends with confetti on a win.
function addPoolBursts(court, level) {
  const splashByEnd = [1, -1].map(item2 => addBurst(court, {
    kind: "splash",
    from: plumeLanes.map(item3 => [item2 * plumeX, .3, item3, .1, .1]),
    count: 260,
    size: .016,
    velocity: [-item2 * .4, 7.2, 0],
    spread: 1,
    life: 1.6,
    colors: ["#e6f8f8", "#a9dfe6"]
  }));
  const metal = court.std("metal");
  for (const item of [-1, 1]) {
    for (const plumeLane of plumeLanes) {
      metal.cyl(.1, .085, .025, {
        at: [item * plumeX, 0, plumeLane],
        color: poolPalette.steel,
        sides: 14,
        bevel: .008
      });
    }
  }
  const fireJetsAtX = (first, second) => {
    const value = first >= 0 ? 0 : 1;
    level.jet(value, second);
    splashByEnd[value].fire(second * second);
  };
  court.on(["dunk", "oop", "poster"], value => fireJetsAtX(value.x, 1));
  court.on("block", value => fireJetsAtX(value.x, .5));
  court.on("score", value => {
    if (value.v >= 2) {
      fireJetsAtX(value.x, .6);
    }
  });
  const confetti = addBurst(court, {
    kind: "confetti",
    from: [[-9, poolDepth, -9.4, 3, .4], [9, poolDepth, -9.4, 3, .4], [-14.4, poolDepth, 2, .3, 4], [14.4, poolDepth, 2, .3, 4]],
    colors: [poolPalette.red, poolPalette.paper, poolPalette.yellow, poolPalette.aqua, poolPalette.orange],
    count: 420
  });
  court.on("win", () => {
    confetti.fire();
    fireJetsAtX(1, 1);
    fireJetsAtX(-1, 1);
  });
}
function addPoolEffects(court, level, plumes) {
  addBeachBall(court);
  addCrowdShadows(court);
  addBubbles(court, level);
  addShoal(court, level);
  addPoolBursts(court, plumes);
}
const slideCenter = [16.6, -16];
const slideRadius = 2.25;
const slideExit = [10.9, terraceHeight, -15.4];
const slidePath = (() => {
  const items = [[22.6, 8.75, -14.6], [20.9, 8.5, -13.9], [19, 8.2, -13.45]];
  for (let index = 0; index <= 8; index++) {
    const value = index / 8 * Math.PI * 2;
    items.push([slideCenter[0] - Math.sin(value) * slideRadius, 7.85 - index * .19, slideCenter[1] + Math.cos(value) * slideRadius]);
  }
  items.push([14.6, 5.95, -13.85], [13, 5.45, -14.4], [11.9, 5.1, -15]);
  return smoothPath(items, 96);
})();
const chuteRadius = .62;
const slideDistances = slidePath.map(() => 0);
for (let index = 1; index < slidePath.length; index++) {
  slideDistances[index] = slideDistances[index - 1] + Math.hypot(slidePath[index][0] - slidePath[index - 1][0], slidePath[index][1] - slidePath[index - 1][1], slidePath[index][2] - slidePath[index - 1][2]);
}
const slideLength = slideDistances[slideDistances.length - 1];
function addFiberglassChute(court) {
  const value = court.b.layer("fibreglass", () => court.surface({
    roughness: .38,
    paint: .18,
    translucent: .55
  }), {
    cast: true
  });
  const items = [];
  const items2 = [[], []];
  slidePath.forEach((item3, index2) => {
    const value2 = slidePath[Math.max(0, index2 - 1)];
    const value3 = slidePath[Math.min(slidePath.length - 1, index2 + 1)];
    const value4 = Math.hypot(value3[0] - value2[0], value3[2] - value2[2]) || 1;
    const ratio = -(value3[2] - value2[2]) / value4;
    const ratio2 = (value3[0] - value2[0]) / value4;
    const items4 = [];
    const apply = (first, second) => [item3[0] + ratio * Math.cos(first) * second, item3[1] + chuteRadius - Math.sin(first) * second, item3[2] + ratio2 * Math.cos(first) * second];
    for (let index3 = 0; index3 <= 8; index3++) {
      items4.push(apply(index3 / 8 * Math.PI, chuteRadius + .05));
    }
    for (let index4 = 8; index4 >= 0; index4--) {
      items4.push(apply(index4 / 8 * Math.PI, chuteRadius));
    }
    items.push(items4);
    items2[0].push(apply(0, chuteRadius + .025));
    items2[1].push(apply(Math.PI, chuteRadius + .025));
  });
  value.loft(items, {
    color: poolPalette.yellow
  });
  for (const item of items2) {
    value.tube(item, .055, {
      color: "#ffdf7a",
      sides: 6,
      seg: 9
    });
  }
  for (let index = 6; index < slidePath.length - 4; index += 9) {
    const items3 = [items[index], items[index + 1]].map(items4 => items4.map((item3, index2) => {
      const value2 = slidePath[index];
      const value3 = index2 <= 8 ? 1.09 : 1;
      return [value2[0] + (item3[0] - value2[0]) * value3, value2[1] + chuteRadius + (item3[1] - value2[1] - chuteRadius) * value3, value2[2] + (item3[2] - value2[2]) * value3];
    }));
    value.loft(items3, {
      color: scaleColor(poolPalette.yellow, .72)
    });
  }
  for (const item2 of items2) {
    addLightStrip(court, item2.filter((item3, index2) => index2 % 2 === 0).map(item3 => [item3[0], item3[1] - .09, item3[2]]), {
      color: "#d8b860",
      r: .026,
      intensity: .1,
      survives: 34,
      team: 1,
      light: 0
    });
  }
}
function addSlideSupports(court) {
  const value = court.std("metal");
  const color = "#f2f4f0";
  value.pipe([slideCenter[0], terraceHeight, slideCenter[1]], [slideCenter[0], 9.3, slideCenter[1]], .15, {
    color,
    sides: 14
  });
  court.std("satin").sphere(.26, {
    at: [slideCenter[0], 9.42, slideCenter[1]],
    color: poolPalette.red,
    sides: 14
  });
  slidePath.forEach((item6, index) => {
    const distance = Math.hypot(item6[0] - slideCenter[0], item6[2] - slideCenter[1]);
    if (Math.abs(distance - slideRadius) < .12 && index % 7 === 0) {
      value.pipe([slideCenter[0], item6[1] - .55, slideCenter[1]], [item6[0], item6[1] - .03, item6[2]], .055, {
        color,
        sides: 8
      });
    }
  });
  for (const item of [9, 84]) {
    value.pipe([slidePath[item][0], terraceHeight, slidePath[item][2]], [slidePath[item][0], slidePath[item][1], slidePath[item][2]], .085, {
      color,
      sides: 10
    });
  }
  const [items, items2] = [23.7, -14.9];
  const value2 = court.std("matte");
  for (const item2 of [-1.15, 1.15]) {
    for (const item3 of [-1.15, 1.15]) {
      value.pipe([items + item2, terraceHeight - 1.7, items2 + item3], [items + item2, 10.9, items2 + item3], .08, {
        color,
        sides: 10
      });
      value.pipe([items + item2, terraceHeight + .2, items2 + item3], [items + item2 * (item3 > 0 ? -1 : 1), 6.3, items2 + item3 * (item3 > 0 ? 1 : -1)], .035, {
        color,
        sides: 6
      });
    }
  }
  value2.box(2.7, .16, 2.7, {
    at: [items, 8.1, items2],
    color: poolPalette.concrete,
    bevel: .03
  });
  value2.box(2.7, .14, 2.7, {
    at: [items, 6.2, items2],
    color: poolPalette.concrete,
    bevel: .03
  });
  for (const item4 of [8.62, 9.14]) {
    for (const item5 of [-1, 1]) {
      value.pipe([items - 1.15, item4, items2 + 1.15 * item5], [items + 1.15, item4, items2 + 1.15 * item5], .03, {
        color,
        sides: 8
      });
    }
  }
  addUmbrella(court, {
    at: [items, 8.3, items2],
    r: 2.15,
    h: 3.3,
    ribs: 10,
    color: poolPalette.red,
    accent: poolPalette.paper
  });
  const value3 = court.std("satin");
  const ry = Math.atan2(slidePath[2][0] - slidePath[0][0], slidePath[2][2] - slidePath[0][2]);
  court.b.group({
    at: [slidePath[1][0], slidePath[1][1] + chuteRadius + .02, slidePath[1][2]],
    ry
  }, () => {
    court.b.group({
      rot: [Math.PI / 2, 0, 0]
    }, () => {
      value3.cyl(.8, .8, 1.5, {
        at: [0, -1.25, 0],
        color: poolPalette.red,
        sides: 20,
        cap: "none"
      });
      value3.torus(.8, .07, {
        at: [0, .25, 0],
        color: poolPalette.paper,
        sides: 24,
        tube: 6
      });
      court.std("matte").cyl(.76, .76, .04, {
        at: [0, -1.1, 0],
        color: "#23181a",
        sides: 20,
        cap: "both"
      });
    });
  });
  value3.cyl(2, 2, .95, {
    at: slideExit,
    color: "#4fb6c2",
    sides: 30,
    cap: "none"
  });
  value3.torus(2, .1, {
    at: [slideExit[0], terraceHeight + .95, slideExit[2]],
    color: poolPalette.paper,
    sides: 36,
    tube: 7
  });
  value3.torus(2, .07, {
    at: [slideExit[0], terraceHeight + .5, slideExit[2]],
    color: poolPalette.red,
    sides: 36,
    tube: 6
  });
  court.std("gloss").disc(1.95, {
    at: [slideExit[0], terraceHeight + .84, slideExit[2]],
    color: "#3fb7cc",
    sides: 30
  });
}
function addInnerTubeRider(court, ring, skin, suit, hair) {
  const value = court.std("satin");
  for (let index = 0; index < 6; index++) {
    value.torus(.36, .15, {
      color: index % 2 ? poolPalette.paper : ring,
      ry: index * 1.0472,
      arc: 1.0472,
      sides: 4,
      tube: 8
    });
  }
  value.tube([[-.12, .02, 0], [-.2, .26, 0], [-.24, .48, 0]], value2 => .15 - .03 * value2, {
    color: suit,
    sides: 8
  });
  value.sphere(.125, {
    at: [-.22, .7, 0],
    color: skin,
    sides: 10
  });
  value.sphere(.132, {
    at: [-.245, .735, 0],
    color: hair,
    sides: 8
  });
  for (const item of [-1, 1]) {
    value.tube([[-.22, .47, item * .14], [-.14, .68, item * .3], [-.1, .96, item * .34]], value2 => .05 - .012 * value2, {
      color: skin,
      sides: 6
    });
    value.tube([[-.05, .12, item * .1], [.3, .26, item * .13], [.55, .12, item * .12]], value2 => .075 - .025 * value2, {
      color: skin,
      sides: 6
    });
  }
}
const slideSeconds = 7.2;
const queueSeconds = 3.3;
function animateRiders(court) {
  const values = [[poolPalette.red, "#8a5a3c", "#2f6fb0", "#1c1412"], [poolPalette.aqua, "#e0b08c", poolPalette.red, "#96703f"], ["#3f7fc0", "#4d2c1f", poolPalette.yellow, "#0f0b0c"]];
  const value = court.quality.detail > 0 ? 3 : 2;
  const items = values.slice(0, value).map(item => court.part({
    at: [slidePath[0][0], slidePath[0][1], slidePath[0][2]],
    reflect: false,
    cast: false
  }, () => addInnerTubeRider(court, ...item)));
  const value2 = addBurst(court, {
    kind: "splash",
    from: [[slideExit[0] + .3, terraceHeight + .9, slideExit[2], .5, .5]],
    count: 110,
    size: .022,
    velocity: [-.8, 4.6, .3],
    spread: 1.5,
    life: 1.1,
    colors: ["#e6f8f8", "#a9dfe6"]
  });
  const value3 = (slideSeconds + queueSeconds) * (value / 3) + (value < 3 ? queueSeconds : 0);
  const items2 = items.map(() => false);
  court.onFrame(value4 => {
    for (let index = 0; index < items.length; index++) {
      const mesh = items[index];
      const value5 = (value4.time + index * value3 / items.length) % value3;
      const minValue = Math.min(1, value5 / slideSeconds);
      const value6 = slideLength * minValue * minValue * (1.9 - .9 * minValue);
      let result = 1;
      for (; result < slidePath.length - 1 && slideDistances[result] < value6;) {
        result++;
      }
      const value7 = slidePath[result - 1];
      const value8 = slidePath[result];
      const ratio = (value6 - slideDistances[result - 1]) / (slideDistances[result] - slideDistances[result - 1]);
      const value9 = value8[0] - value7[0];
      const value10 = value8[1] - value7[1];
      const value11 = value8[2] - value7[2];
      const value12 = value5 - slideSeconds;
      if (value12 > 0) {
        mesh.position.set(value8[0] - Math.min(1.1, value12 * 2.6), value8[1] + .27 + value12 * .9 - value12 * value12 * 4.9, value8[2] - Math.min(.4, value12));
        mesh.visible = value12 < .62;
        if (value12 > .42 && !items2[index]) {
          items2[index] = true;
          value2.fire();
        }
      } else {
        items2[index] = false;
        mesh.visible = minValue > .004;
        const value13 = Math.sin(value6 * 1.7 + index) * .1;
        mesh.position.set(value7[0] + value9 * ratio, value7[1] + value10 * ratio + .27 + value13 * value13 * .6, value7[2] + value11 * ratio);
      }
      mesh.rotation.set(0, Math.atan2(-value11, value9) + Math.sin(value4.time * .9 + index * 2) * .5, 0);
    }
  });
}
const splashPlatform = [12.7, 7.35, -11.3];
const splashOrigin = [splashPlatform[0], splashPlatform[1] - .1, splashPlatform[2] + .85];
// Tip the idle bucket on a dunk, oop, poster or win, starting the pour at 0.38 s, the rim spray at 0.42 s and the impact splash and crowd reaction after 1.12 s.
function addSplashPlatform(court, level) {
  const [pivotX, pivotY, pivotZ] = splashPlatform;
  const metal = court.std("metal");
  metal.pipe([pivotX, terraceHeight, pivotZ - 1.95], [pivotX, 8.35, pivotZ - 1.95], .12, {
    color: poolPalette.red,
    sides: 12
  });
  metal.pipe([pivotX, 8.3, pivotZ - 1.95], [pivotX, 8.3, pivotZ], .09, {
    color: poolPalette.red,
    sides: 12
  });
  metal.pipe([pivotX, 7.2, pivotZ - 1.95], [pivotX, 8.28, pivotZ - .9], .05, {
    color: poolPalette.red,
    sides: 8
  });
  metal.pipe([pivotX - .98, 8.28, pivotZ], [pivotX + .98, 8.28, pivotZ], .07, {
    color: poolPalette.red,
    sides: 10
  });
  for (const item of [-.95, .95]) {
    metal.pipe([pivotX + item, 8.28, pivotZ], [pivotX + item, pivotY, pivotZ], .05, {
      color: poolPalette.red,
      sides: 8
    });
  }
  const bucket = court.part({
    at: [pivotX, pivotY, pivotZ],
    reflect: false
  }, () => {
    const value = court.std("satin");
    const apply = value3 => .52 + .3 * value3;
    const value2 = 1.35;
    const apply2 = (x, y, color) => value.lathe([[apply(x), -.8 + x * value2], [apply(y), -.8 + y * value2]], {
      color,
      sides: 26
    });
    value.disc(apply(0), {
      at: [0, -.8, 0],
      rot: [Math.PI, 0, 0],
      color: scaleColor(poolPalette.red, .7),
      sides: 26
    });
    apply2(0, .22, poolPalette.red);
    apply2(.22, .42, poolPalette.paper);
    apply2(.42, .62, poolPalette.red);
    apply2(.62, .82, poolPalette.paper);
    apply2(.82, 1, poolPalette.red);
    value.lathe([[apply(1) - .05, -.8 + value2], [apply(0) - .04, -.72]], {
      color: "#8f2a26",
      sides: 26
    });
    value.torus(apply(1), .045, {
      at: [0, -.8 + value2, 0],
      color: poolPalette.paper,
      sides: 28,
      tube: 6
    });
    value.disc(apply(.8) - .03, {
      at: [0, -.8 + value2 * .84, 0],
      color: "#58c4d6",
      sides: 22
    });
    for (const item2 of [-.95, .95]) {
      value.pipe([item2 * .76, 0, 0], [item2, 0, 0], .06, {
        color: poolPalette.paper,
        sides: 8
      });
    }
  });
  addHalo(court, [pivotX, pivotY - .1, pivotZ + .75], 1, "#dffcf6", .006, {
    survives: 40,
    team: 1
  });
  const rimSpray = addBurst(court, {
    kind: "splash",
    from: [0, .28, .56].map(item2 => [pivotX, pivotY - .05 + item2, pivotZ + .85, .5, .15]),
    count: 220,
    size: .022,
    velocity: [0, -1.2, 1.4],
    spread: 1.2,
    life: 1,
    colors: ["#e6f8f8", "#a9dfe6"]
  });
  const impactSplash = addBurst(court, {
    kind: "splash",
    from: [[pivotX, 4.3, pivotZ + 1.7, 1, .5]],
    count: 260,
    size: .02,
    velocity: [0, 3.2, .8],
    spread: 2,
    life: 1.1,
    colors: ["#e6f8f8", "#a9dfe6"]
  });
  const tipTimer = new Float64Array([-1]);
  let impactFired = false;
  const tipIfIdle = () => {
    if (tipTimer[0] < 0) {
      tipTimer[0] = 0;
      impactFired = false;
      level.pour(.38);
    }
  };
  court.on(["dunk", "oop", "poster", "win"], tipIfIdle);
  court.onFrame(value => {
    let result = .05 * Math.sin(value.time * .8) + .02 * Math.sin(value.time * 2.1);
    if (tipTimer[0] >= 0) {
      const value2 = tipTimer[0];
      const value3 = value2 + value.dt;
      if (value2 < .42 && value3 >= .42) {
        rimSpray.fire();
      }
      if (!impactFired && value3 > 1.12) {
        impactFired = true;
        impactSplash.fire();
        court.crowd?.burst(pivotX, pivotZ, .8);
      }
      result += value3 < .55 ? 2.05 * (value3 / .55) ** 2 : 2.05 * Math.exp(-(value3 - .55) * 1.15) * Math.cos(Math.max(0, value3 - 1.35) * 3.4) * (value3 < 1.35 ? Math.exp((value3 - .55) * 1.15) : Math.exp(.92));
      tipTimer[0] = value3 > 6.5 ? -1 : value3;
    }
    bucket.rotation.x = result;
  });
}
function buildWaterSlide(court, level) {
  addFiberglassChute(court);
  addSlideSupports(court);
  animateRiders(court);
  addSplashPlatform(court, level);
}
const lowBoardHeight = 4.85;
const middleBoardHeight = 5.75;
const highBoardHeight = 8.45;
const towerBase = [-14.1, poolDepth, -11.6];
const towerAngle = .26;
const lowBoard = smoothPath([[-14.6, lowBoardHeight, -11.2], [-16.1, lowBoardHeight, -9.6], [-16.75, lowBoardHeight, -6.6], [-16.5, lowBoardHeight, -3.4], [-15.4, lowBoardHeight, -.9], [-13.55, lowBoardHeight, 0]], 30);
const middleBoard = smoothPath([[-12.95, middleBoardHeight, -12], [-11.8, middleBoardHeight, -11.4], [-10.5, middleBoardHeight, -10], [-9.7, middleBoardHeight, -8.3]], 16);
const highBoard = smoothPath([[-13.2, highBoardHeight, -11.7], [-12.9, highBoardHeight, -10.2], [-12.3, highBoardHeight, -8.8]], 12);
function buildDivingBoard(court, path, width, height, depth) {
  const value = court.std("matte");
  const value2 = court.std("satin");
  const value3 = ribbonOutline(path, width);
  value.prism(...prismOptions(horizontalPrism(value3, height, depth), {
    color: poolPalette.concrete,
    bevel: .03
  }));
  value2.prism(...prismOptions(horizontalPrism(ribbonOutline(path, value7 => width(value7) + .05), height - .05, depth * .42), {
    color: poolPalette.red,
    bevel: .012
  }));
  value.prism(...prismOptions(horizontalPrism(ribbonOutline(path.slice(1), value7 => width(value7) - .5), height + .012, .02), {
    color: "#2f9ba0"
  }));
  const length = path.length;
  for (let index = 0; index < length - 3; index += 2) {
    const value4 = path[index];
    const value5 = path[Math.min(length - 1, index + 2)];
    const value6 = .62 * (1 - index / length) + .1;
    value.beam([value4[0], height - depth - value6 / 2 + .02, value4[2]], [value5[0], height - depth - value6 / 2 + .05, value5[2]], .34, value6, {
      color: poolPalette.concreteShade
    });
  }
}
const prismOptions = (prism, options) => [prism[0], prism[1], {
  ...prism[2],
  ...options
}];
function addBoardStripes(layer, path, width, height, color, count) {
  const length = path.length;
  for (const item of [-1, 1]) {
    const path2 = [];
    for (let index = Math.round(color * (length - 1)); index <= Math.round(count * (length - 1)); index += 2) {
      const value = path[Math.max(0, index - 1)];
      const value2 = path[Math.min(length - 1, index + 1)];
      const value3 = Math.hypot(value2[0] - value[0], value2[2] - value[2]) || 1;
      const value4 = (width(index / (length - 1)) / 2 - .09) * item;
      path2.push([path[index][0] + (value2[2] - value[2]) / value3 * value4, height, path[index][2] - (value2[0] - value[0]) / value3 * value4]);
    }
    addRailing(layer, {
      path: path2,
      h: 1,
      color: "#f2f4f0",
      style: "lines",
      spacing: 1.5,
      r: .026
    });
  }
}
const towerProfile = (() => {
  const value = smoothPath([[1.25, 0, 0], [.95, 2.2, 0], [.88, 4.6, 0], [1.05, 6.9, 0], [1.55, 9, 0], [2.05, 10.25, 0]], 18);
  const value2 = smoothPath([[1.72, 10.62, 0], [.85, 10, 0], [-.1, 8.4, 0], [-.75, 6, 0], [-1.2, 3, 0], [-1.55, 0, 0]], 18);
  return [...value, ...value2].map(item => [item[0], item[1]]);
})();
// Build the DEEP END tower with three curved platforms, lights and a 37-step spiral staircase whose handrail follows the post tops in world space.
function buildDivingTower(court) {
  const matte = court.std("matte");
  const satin = court.std("satin");
  const metal = court.std("metal");
  matte.box(3.7, .3, 1.5, {
    at: [towerBase[0], poolDepth + .13, towerBase[2]],
    ry: towerAngle,
    color: poolPalette.concreteShade,
    bevel: .05
  });
  court.b.group({
    at: towerBase,
    ry: towerAngle
  }, () => {
    matte.prism(towerProfile, .74, {
      color: poolPalette.concrete,
      bevel: .05,
      foot: .25
    });
    satin.tube(smoothPath([[1.27, .3, 0], [.98, 2.2, 0], [.91, 4.6, 0], [1.08, 6.9, 0], [1.58, 9, 0], [2.06, 10.2, 0]], 26), .085, {
      color: poolPalette.red,
      sides: 8
    });
    ["D", "E", "E", "P", "E", "N", "D"].forEach((item5, index2) => {
      const value2 = 5.62 - index2 * .7 - (index2 > 3 ? .24 : 0);
      const value3 = .02 + Math.max(0, value2 - 4) * .05;
      for (const item6 of [1, -1]) {
        poolLetters(court, item5, [value3, value2, item6 * .374], {
          ry: item6 > 0 ? 0 : Math.PI,
          size: .94
        });
      }
    });
  });
  const getLowerPlatformWidth = value2 => 1.75 + .35 * value2 * value2;
  const getMiddlePlatformWidth = value2 => 1.7 - .15 * value2;
  const getUpperPlatformWidth = value2 => 1.6 - .1 * value2;
  buildDivingBoard(court, lowBoard, getLowerPlatformWidth, lowBoardHeight, .24);
  buildDivingBoard(court, middleBoard, getMiddlePlatformWidth, middleBoardHeight, .22);
  buildDivingBoard(court, highBoard, getUpperPlatformWidth, highBoardHeight, .2);
  addBoardStripes(court, lowBoard, getLowerPlatformWidth, lowBoardHeight, .06, .82);
  addBoardStripes(court, middleBoard, getMiddlePlatformWidth, middleBoardHeight, .12, .74);
  addBoardStripes(court, highBoard, getUpperPlatformWidth, highBoardHeight, .1, .8);
  for (const [item, item2] of [[-15.9, -.95], [-15.9, .8]]) {
    matte.pipe([item + .15, poolDepth, item2], [-14.75, lowBoardHeight - .3, -.12], .15, {
      r1: .1,
      sides: 12,
      color: poolPalette.concrete,
      foot: .35
    });
    matte.cyl(.3, .26, .12, {
      at: [item + .15, poolDepth, item2],
      sides: 14,
      color: poolPalette.concreteShade,
      bevel: .02
    });
  }
  matte.cyl(.24, .42, .3, {
    at: [-14.75, lowBoardHeight - .5, -.12],
    sides: 14,
    color: poolPalette.concreteShade
  });
  matte.cyl(.24, .2, lowBoardHeight - poolDepth - .5, {
    at: [-16.72, poolDepth, -6.2],
    sides: 16,
    color: poolPalette.concrete,
    foot: .3
  });
  const [stairCenterX, stairCenterZ] = [-17.3, -11.3];
  const stepCount = 37;
  metal.pipe([stairCenterX, poolDepth, stairCenterZ], [stairCenterX, highBoardHeight + 1.1, stairCenterZ], .11, {
    color: "#e9ece6",
    sides: 12,
    foot: .3
  });
  const handrailPath = [];
  for (let index = 0; index < stepCount; index++) {
    const ry = -.6 + index * .36;
    const value = poolDepth + (index + 1) / stepCount * (highBoardHeight - poolDepth);
    court.b.group({
      at: [stairCenterX, value, stairCenterZ],
      ry
    }, () => {
      matte.box(.95, .05, .3, {
        at: [.56, -.025, 0],
        color: index % 2 ? "#dfe3dc" : "#cdd4cd",
        bevel: .01
      });
      metal.pipe([1, 0, 0], [1, .95, 0], .014, {
        color: "#f2f4f0",
        sides: 5
      });
      handrailPath.push(court.b.world([1, .95, 0]));
    });
  }
  metal.tube(handrailPath, .024, {
    color: "#f2f4f0",
    sides: 6
  });
  for (const item3 of [lowBoardHeight, middleBoardHeight, highBoardHeight]) {
    matte.box(1.9, .14, 1, {
      at: [-15.6, item3 - .09, -11.35],
      ry: -.05,
      color: poolPalette.concrete,
      bevel: .02
    });
  }
  for (const item4 of [[-13.5, lowBoardHeight - .27, .62], [-13.5, lowBoardHeight - .27, -.62], [-10.2, middleBoardHeight - .25, -8.8], [-12.5, highBoardHeight - .23, -9.2]]) {
    court.std("glow").cyl(.09, .09, .03, {
      at: [item4[0], item4[1], item4[2]],
      color: "#4a5a58",
      survives: 40,
      team: 1,
      sides: 12,
      cap: "both"
    });
    addHalo(court, [item4[0], item4[1] - .05, item4[2]], .8, "#dffcf6", .01, {
      survives: 50,
      team: 1
    });
  }
}
const poolBoardX = courtDimensions.boardX + courtDimensions.boardThickness;
const poolBoardY = (courtDimensions.boardY0 + courtDimensions.boardY1) / 2;
function buildPoolBoard(hoop, y, z) {
  const value = poolBoardX + .03;
  for (const item of [poolBoardY - .36, poolBoardY + .36]) {
    hoop.arm.box(.05, .06, 1.73, {
      at: [value, item, 0],
      color: hoop.steel,
      bevel: .01
    });
  }
  for (const item2 of [-.72, .72]) {
    hoop.arm.box(.05, .99, .06, {
      at: [value, poolBoardY, item2],
      color: hoop.steel,
      bevel: .01
    });
    for (const item3 of [poolBoardY - .36, poolBoardY + .36]) {
      hoop.arm.pipe([value, item3, item2], y, z, {
        color: hoop.steel,
        sides: 8
      });
    }
  }
}
function addStripedRail(layer, from, to, radius, count) {
  const apply = value => [from[0] + (to[0] - from[0]) * value, from[1] + (to[1] - from[1]) * value, from[2] + (to[2] - from[2]) * value];
  for (let index = 0; index < count; index++) {
    layer.pipe(apply(index / count), apply((index + 1) / count), radius, {
      color: index % 2 ? poolPalette.paper : poolPalette.red,
      sides: 12,
      cap: index === 0 || index === count - 1
    });
  }
}
function poolSupports(hoop) {
  if (hoop.side === 1) {
    for (const item of [-.62, .62]) {
      hoop.arm.pipe([12.85, lowBoardHeight - .2, item], [poolBoardX + .04, 3.95, item], .034, {
        color: hoop.steel,
        sides: 10
      });
      hoop.arm.pipe([13.6, lowBoardHeight - .2, item], [poolBoardX + .04, 3.06, item], .034, {
        color: hoop.steel,
        sides: 10
      });
      hoop.fixed.box(1.15, .05, .16, {
        at: [13.22, lowBoardHeight - .26, item],
        color: poolPalette.steel,
        bevel: .01
      });
    }
    buildPoolBoard(hoop, [12.25, poolBoardY + .12, 0], .02);
    return [13.2, lowBoardHeight - .2, 0];
  }
  const value = 14.78;
  const value2 = 5.05;
  for (const item2 of [-.5, .5]) {
    addStripedRail(hoop.fixed, [value, poolDepth, item2], [value, value2, item2], .085, 7);
    hoop.fixed.cyl(.19, .17, .1, {
      at: [value, poolDepth, item2],
      color: poolPalette.concreteShade,
      sides: 14,
      bevel: .02
    });
    hoop.fixed.pipe([value, value2 - .25, item2], [value + 1.75, poolDepth, item2 * 2], .045, {
      color: poolPalette.paper,
      sides: 10
    });
    addStripedRail(hoop.arm, [value, 4.55, item2], [poolBoardX + .05, 3.88, item2 * 1.2], .05, 7);
    hoop.arm.pipe([value, 3.2, item2], [poolBoardX + .05, 3.1, item2 * 1.2], .04, {
      color: poolPalette.paper,
      sides: 10
    });
    for (let index = 0; index < 4; index++) {
      const apply = value6 => [value + (poolBoardX + .05 - value) * value6, 0, item2 * (1 + .2 * value6)];
      const value3 = apply(index / 4);
      const value4 = apply((index + .5) / 4);
      const value5 = apply((index + 1) / 4);
      hoop.arm.pipe([value3[0], 3.2 - .1 * (index / 4), value3[2]], [value4[0], 4.55 - .67 * ((index + .5) / 4), value4[2]], .02, {
        color: poolPalette.paper,
        sides: 7,
        cap: false
      });
      hoop.arm.pipe([value4[0], 4.55 - .67 * ((index + .5) / 4), value4[2]], [value5[0], 3.2 - .1 * ((index + 1) / 4), value5[2]], .02, {
        color: poolPalette.paper,
        sides: 7,
        cap: false
      });
    }
  }
  hoop.fixed.pipe([value, value2 - .02, -.78], [value, value2 - .02, .78], .07, {
    color: poolPalette.paper,
    sides: 12
  });
  hoop.c.b.group({
    at: [value - .12, 4.98, 0],
    rot: [0, 0, Math.PI / 2]
  }, () => {
    for (let index2 = 0; index2 < 8; index2++) {
      hoop.c.std("satin").torus(.3, .085, {
        color: index2 % 2 ? poolPalette.paper : poolPalette.red,
        ry: index2 * .7854,
        arc: .7854,
        sides: 6,
        tube: 10
      });
    }
  });
  buildPoolBoard(hoop, [12.2, poolBoardY, 0], .02);
  return [value, 3.9, 0];
}
function paintPoolRules(ctx, size) {
  ctx.fillStyle = poolPalette.red;
  ctx.fillRect(-92, -55, 184, 24);
  environmentPaintText(ctx, size ? "NO DIVING" : "NO RUNNING", 0, -42.6, 158, 14, {
    color: poolPalette.paper,
    width: "expanded"
  });
  ctx.strokeStyle = poolPalette.aqua;
  ctx.lineWidth = 4.2;
  for (const item of [-1, 1]) {
    for (const item2 of [18, 29]) {
      ctx.beginPath();
      ctx.moveTo(item * 42, item2);
      for (let index = 0; index < 3; index++) {
        ctx.quadraticCurveTo(item * (42 + index * 14 + 3.5), item2 - 7, item * (42 + index * 14 + 7), item2);
        ctx.quadraticCurveTo(item * (42 + index * 14 + 10.5), item2 + 7, item * (42 + index * 14 + 14), item2);
      }
      ctx.stroke();
    }
  }
}
const poolSteel = scaleColor(poolPalette.steel, .9);
const deependLook = {
  key: {
    color: "#fff4e0",
    intensity: 3.7,
    dir: [-.45, .8, .42]
  },
  hemi: {
    sky: "#a9dcf0",
    ground: "#3fa3a8",
    intensity: 1.4
  },
  fog: {
    color: "#bfe0ea",
    near: 45,
    far: 210
  },
  envIntensity: .55,
  rim: {
    color: "#e9fbff",
    intensity: .55
  },
  exposure: 1.14,
  bloom: {
    strength: .35,
    threshold: 1.1,
    radius: .6
  },
  grade: {
    ...neutralGrade,
    contrast: 1.06,
    saturation: 1.1,
    shadowTint: "#1f7f95",
    highlightTint: "#fff0cf",
    split: .16,
    vignette: .22,
    grain: .1
  }
};
const poolRimZ = -8.66;
const poolView = [0, 1, 24];
const poolSideSeats = (start, end) => ({
  kind: "dangle",
  a: [start, poolDepth, poolRimZ],
  b: [end, poolDepth, poolRimZ],
  spacing: .6,
  look: poolView
});
const poolEndSeats = (sign, start, end) => [{
  kind: "dangle",
  a: [sign * 14.16, poolDepth, start],
  b: [sign * 14.16, poolDepth, end],
  spacing: .64,
  look: [-sign * 14, 1, 0],
  team: sign > 0 ? 0 : 1
}];
const poolSpectator = (kind, position, look = [0, 1, 0]) => ({
  kind,
  a: position,
  b: position,
  look,
  fill: 1,
  detail: 1
});
const poolCrowd = {
  zones: [poolSideSeats(-13.3, -10.95), poolSideSeats(-9.35, -8.55), poolSideSeats(-6.1, -4.85), poolSideSeats(-2.4, .65), poolSideSeats(3.15, 5.2), poolSideSeats(9.55, 11.2), poolSideSeats(12.35, 13.3), {
    kind: "stand",
    a: [-11.5, poolDepth, -10.15],
    b: [-1.75, poolDepth, -10.15],
    rows: 2,
    rise: terraceRise,
    rowGap: .78,
    spacing: .63,
    look: [0, 1, 6]
  }, {
    kind: "stand",
    a: [.75, poolDepth, -10.15],
    b: [13.8, poolDepth, -10.15],
    rows: 2,
    rise: terraceRise,
    rowGap: .78,
    spacing: .63,
    look: [0, 1, 6]
  }, {
    kind: "lean",
    a: [-19, terraceHeight, deependTerraceZ - .62],
    b: [16, terraceHeight, deependTerraceZ - .62],
    spacing: .95,
    fill: .82,
    look: [0, 1, 10],
    detail: 2
  }, poolSpectator("seat", [lifeguardPosition[0], lifeguardPosition[1] + 2.04 - .45, lifeguardPosition[2] - .02]), ...poolEndSeats(-1, 7.9, 1.35), ...poolEndSeats(-1, -1.35, -4.3), ...poolEndSeats(-1, -6.5, -7.9), {
    kind: "stand",
    a: [-15.2, poolDepth, 7.6],
    b: [-15.2, poolDepth, 1.7],
    spacing: .66,
    look: [6, 1, 0],
    team: 1,
    detail: 1
  }, ...poolEndSeats(1, -7.9, -6.1), ...poolEndSeats(1, -3.75, -1.35), ...poolEndSeats(1, 1.35, 7.9), {
    kind: "stand",
    a: [15.9, poolDepth, -5.9],
    b: [15.9, poolDepth, -1.5],
    spacing: .66,
    look: [-6, 1, 0],
    team: 0,
    detail: 1
  }, {
    kind: "stand",
    a: [15.9, poolDepth, 1.5],
    b: [15.9, poolDepth, 7.6],
    spacing: .66,
    look: [-6, 1, 0],
    team: 0,
    detail: 1
  }, poolSpectator("stand", [startingBlockX, poolDepth + .54, -3.5], [-6, 1, 0]), poolSpectator("stand", [startingBlockX, poolDepth + .54, 5.83], [-6, 1, 0]), {
    kind: "dangle",
    a: [-12.88, lowBoardHeight, .6],
    b: [-12.88, lowBoardHeight, -.6],
    spacing: .58,
    look: [6, 1, 0],
    fill: 1,
    detail: 0
  }, {
    kind: "lean",
    a: [-16.3, lowBoardHeight, -7.6],
    b: [-15.75, lowBoardHeight, -2.6],
    spacing: .74,
    look: [6, 1, -2],
    fill: .9,
    detail: 1
  }, {
    kind: "lean",
    a: [-11.55, middleBoardHeight, -10.75],
    b: [-10.75, middleBoardHeight, -9.7],
    spacing: .68,
    look: [-4, 1, 6],
    fill: 1,
    detail: 1
  }, {
    kind: "dangle",
    a: [-9.35, middleBoardHeight, -8.15],
    b: [-10.25, middleBoardHeight, -7.75],
    spacing: .62,
    look: [-3, 1, 8],
    fill: 1,
    detail: 1
  }, {
    kind: "stand",
    a: [-12.7, highBoardHeight, -9.3],
    b: [-12.15, highBoardHeight, -8.9],
    spacing: .7,
    look: [-6, 1, 6],
    fill: 1,
    detail: 1
  }, {
    kind: "stand",
    a: [22.9, 8.18, -14.1],
    b: [24.4, 8.18, -14.1],
    spacing: .75,
    look: [0, 1, 4],
    fill: 1,
    detail: 2
  }, {
    kind: "dangle",
    a: [-14.16, poolDepth, 16],
    b: [-14.16, poolDepth, 9.2],
    spacing: .95,
    look: [6, 1, 6],
    detail: 2
  }, {
    kind: "dangle",
    a: [14.16, poolDepth, 9.2],
    b: [14.16, poolDepth, 16],
    spacing: .95,
    look: [-6, 1, 6],
    detail: 2
  }, {
    kind: "dangle",
    a: [12.5, poolDepth, deckEdgeX + .17],
    b: [-12.5, poolDepth, deckEdgeX + .17],
    spacing: 1.7,
    detail: 2
  }],
  tops: ["#d9d3c4", "#e2674f", "#f0b94a", "#3f9fb0", "#2f5f8f", "#e8e0cf", "#c84a3c", "#7fb8a8", "#f2d7a0", "#4b6f9a", "#e58a5a", "#9fc7cf"],
  bottoms: ["#2f4a66", "#c9b48c", "#3f7f8a", "#b8503f", "#5d6b76", "#e0d3b5", "#28405a", "#d98e4a"],
  accents: ["#f4efe4", "#d9342b", "#ffc93a", "#35c3c9", "#f28a2e"],
  garments: {
    tee: 4,
    tank: 4,
    jersey: 1.6,
    shirt: 1.4,
    dress: 1.2
  },
  legs: {
    shorts: 7,
    skirt: 1,
    baggy: .6
  },
  headgear: {
    none: 6,
    cap: 1.6,
    backcap: 1,
    bucket: 1.4,
    straw: .8,
    visor: 1,
    headband: .7,
    durag: .4
  },
  kids: .12,
  signs: ["CANNON/BALL", "NICE/BELLY FLOP", "OUT OF/YOUR DEPTH", "TOWEL OR/TISSUE?", "WHISTLE/THAT", "SINK OR/SIT DOWN", "LAST ONE IN/IS A BRICK", "NO WATER/NO EXCUSE"],
  phones: .5,
  level: .86,
  rim: {
    color: "#fff2d2",
    amount: .3
  },
  rush: {
    wall: poolWallZ,
    high: poolDepth
  }
};
// Give each noon court a fresh water level shared by the floor, walls, bubbles and fish, with a target of 0 to 1.96 m over the lightsOut range 0.2 to 0.8 and rise and fall time constants of 0.75 and 0.45 s.
const buildDeepEnd = context => {
  const level = {
    value: 0
  };
  return buildCourtFromSpec(context, {
    id: "deepend",
    look: deependLook,
    landmark: [-13.4, 7.4, -10.6],
    sky: {
      ...skyPresets.noon,
      zenith: "#1f78c8",
      mid: "#63b6e6",
      horizon: "#d3eef2",
      clouds: [{
        kind: "wisp",
        color: "#ffffff",
        shade: "#d8ecf4",
        amount: .36,
        soft: .8,
        base: .24,
        opacity: .5
      }, {
        kind: "cumulus",
        color: "#f4fafb",
        shade: "#bcdcea",
        amount: .7,
        scale: .55,
        base: .015,
        opacity: .8
      }, {
        kind: "cumulus",
        color: "#ffffff",
        shade: "#b2d6ea",
        rim: "#fff6e0",
        rimK: .25,
        amount: .55,
        scale: 1.25,
        base: .07
      }]
    },
    floor: tileFloor(level),
    hoops: {
      support: poolSupports,
      board: "wood",
      boardColor: "#f3efe2",
      boardLines: poolPalette.red,
      steel: poolSteel,
      accent: poolPalette.red,
      ring: "#ff4d14",
      decal: paintPoolRules,
      net: {
        kind: "nylon",
        color: "#ffffff",
        tip: poolPalette.red
      }
    },
    crowd: poolCrowd,
    build(court) {
      buildPoolShell(court, level);
      buildDivingTower(court);
      buildPoolFurniture(court);
      const plumes = addPlumes(court, splashOrigin);
      buildWaterSlide(court, plumes);
      addPoolEffects(court, level, plumes);
      addFlock(court, {
        at: [2, 17, -34],
        count: 9,
        radius: 16,
        speed: 6.5,
        size: .5,
        color: "#f4f2ea",
        glide: .7
      });
    },
    update(frame) {
      const levelDelta = 1.96 * Math.min(1, Math.max(0, (frame.lightsOut - .2) / .6)) - level.value;
      if (Math.abs(levelDelta) > 1e-4) {
        level.value += levelDelta * (1 - Math.exp(-frame.dt / (levelDelta > 0 ? .75 : .45)));
      }
    }
  });
};

export { buildDeepEnd as build }
