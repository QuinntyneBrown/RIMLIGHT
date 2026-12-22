// venue or props. See issues 060.

import { AdditiveBlending, BufferAttribute, BufferGeometry, Camera, CanvasTexture, CircleGeometry, ClampToEdgeWrapping, Color, CustomBlending, DataTexture, DataUtils, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, MathUtils, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, RGBAFormat, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, SpotLight, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { appendChunk, cssColor, latticeNoiseGLSL, latticeUniforms, modifyShader, prependChunk } from '../../render/geometry.js'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { SeededRandom, newColor, scaleColor } from '../../presentation/focus.js'
import { buildCourtFromSpec, environmentPaintText } from '../shared/environment.js'
import { bakedLightScale, makeGlowMaterial, smoothPath } from '../shared/primitives.js'
import { courtDimensions, teamLights } from '../../catalog/rules.js'
import { addBurst, addHalo, addParticles } from '../shared/hoops.js'
import cloudFlashGLSL from '../../shaders/cloudFlashGLSL.glsl?raw'

const crownQuad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
const auroraOrder = 4;
function crownParticles(count, attributes, material) {
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(crownQuad, 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const instancedInterleavedBuffer = new InstancedInterleavedBuffer(new Float32Array(count), attributes);
  let result = 0;
  for (const [item, item2] of material) {
    instancedBufferGeometry.setAttribute(item, new InterleavedBufferAttribute(instancedInterleavedBuffer, item2, result));
    result += item2;
  }
  instancedBufferGeometry.instanceCount = count.length / attributes;
  return instancedBufferGeometry;
}
function addSearchlights(court) {
  const items = [];
  const values = [[-34, -104, 150, .3, .1, .21, .4, .85], [-74, -120, 170, .26, .12, .16, 2.1, .7], [44, -118, 160, .28, .1, .18, 4, .85], [82, -96, 150, .24, .14, .24, 5.3, .7], [8, -190, 190, .34, .08, .13, 1.2, .55], [128, 30, 150, .2, .2, .2, .9, .7], [-130, 14, 150, .2, .2, .17, 3.2, .7]];
  values.forEach((item, index) => items.push(...item, index / values.length));
  const mesh = new Mesh(crownParticles(items, 9, [["aPos", 3], ["aSwing", 4], ["aK", 2]]), new ShaderMaterial({
    name: "searchlights",
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uInk: {
        value: newColor("#a9c8ff")
      }
    },
    vertexShader: `
      attribute vec3 aPos; attribute vec4 aSwing; attribute vec2 aK; varying vec3 vQ; varying float vK; varying vec3 vW; uniform float uTime, uLightsOut;
      void main() {
        float t = uTime * aSwing.z + aSwing.w, ax = sin( t ) * aSwing.x + sin( t * 0.43 + 2.0 ) * aSwing.x * 0.5, az = cos( t * 0.7 ) * aSwing.y;
        vec3 A = vec3( aPos.x, -20.0, aPos.y ), D = normalize( vec3( sin( ax ), 1.0, sin( az ) ) );
        float u = position.y * 0.5 + 0.5; vec3 p = A + D * u * aPos.z, S = normalize( cross( D, cameraPosition - p ) ); float r = mix( 0.9, 5.6, u );
        p += S * position.x * r; vQ = vec3( position.x * r, u, r ); vW = p; vK = aK.x * ( 1.0 - smoothstep( aK.y * 0.8, aK.y * 0.8 + 0.06, uLightsOut ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec3 vQ; varying float vK; varying vec3 vW; uniform vec3 uInk; uniform float uTime;
      void main() {
        float s = max( 0.0, 1.0 - abs( vQ.x ) / vQ.z ), n = kNoise( vec2( vW.x * 0.05 + uTime * 0.05, vW.y * 0.09 ) );
        gl_FragColor = vec4( uInk * vK * ( s * s * ( 3.0 - 2.0 * s ) ) * ( exp( -vQ.y * 3.4 ) * 0.24 + 0.018 ) * ( 0.55 + 0.9 * n ) * smoothstep( 1.0, 0.7, vQ.y ), 1.0 );
      }`
  }));
  mesh.name = "searchlights";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = -25;
  court.add(mesh, {
    reflect: false
  });
}
function addCloudVeils(court) {
  const seededRandom = new SeededRandom("crown:veils");
  const items = [];
  const value = court.quality.detail ? 15 : 8;
  for (let index = 0; index < value; index++) {
    if (index % 3 === 0) {
      items.push(seededRandom.next(), seededRandom.range(.8, 2.6), seededRandom.range(-24, -17), seededRandom.range(8, 14), seededRandom.range(1.8, 3), seededRandom.range(1.5, 2.8), seededRandom.next() * 9, seededRandom.range(.7, 1));
    } else {
      items.push(seededRandom.next(), seededRandom.range(-.9, 0), seededRandom.range(-14, -10.2), seededRandom.range(5, 9), seededRandom.range(1, 1.9), seededRandom.range(1.3, 2.6), seededRandom.next() * 9, seededRandom.range(.6, 1));
    }
  }
  const mesh = new Mesh(crownParticles(items, 8, [["aAt", 4], ["aGo", 4]]), new ShaderMaterial({
    name: "veils",
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uInk: {
        value: newColor("#7f9fdc")
      }
    },
    vertexShader: `
      attribute vec4 aAt, aGo; varying vec2 vQ; varying vec3 vK; uniform float uTime;
      void main() {
        float u = fract( aAt.x + uTime * aGo.y / 74.0 ); vec3 p = vec3( mix( -37.0, 37.0, u ), aAt.y, aAt.z ) + vec3( position.x * aAt.w, position.y * aGo.x, 0.0 );
        vQ = position.xy; vK = vec3( aGo.z, aGo.w * smoothstep( 0.0, 0.12, u ) * smoothstep( 1.0, 0.88, u ), aAt.w / aGo.x ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec2 vQ; varying vec3 vK; uniform vec3 uInk, uLightsColor; uniform float uTime, uLightsOut;
      void main() {
        vec2 q = vQ * vec2( vK.z * 0.8, 1.0 ) + vK.x + vec2( -uTime * 0.05, uTime * 0.06 ); float f = kFbm( q * 1.1 + kNoise( q * 0.9 ) * 0.8 ), d = 1.0 - dot( vQ, vQ );
        float a = smoothstep( 0.10, 0.75, f * 1.1 + d * 0.65 - 0.62 ) * smoothstep( 0.0, 0.5, d ) * vK.y * 0.46;
        gl_FragColor = vec4( mix( uInk * ( 0.30 + 0.5 * f + 0.2 * vQ.y ), uLightsColor * 0.05 + uInk * 0.10, uLightsOut ), a );
      }`
  }));
  mesh.name = "veils";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = auroraOrder;
  court.add(mesh, {
    reflect: false
  });
}
function addSkyWind(court) {
  const seededRandom = new SeededRandom("crown:wind");
  const items = [];
  const maxValue = Math.max(4, Math.round(9 * court.quality.density));
  for (let index = 0; index < maxValue; index++) {
    const matches = index % 2 === 0;
    const value = matches ? seededRandom.range(1.2, 5.5) : seededRandom.range(2.6, 6.5);
    const value2 = matches ? seededRandom.range(-15, -10.5) : seededRandom.range(-7.5, 2);
    const value3 = seededRandom.range(19, 27);
    const value4 = seededRandom.range(4.5, 8);
    const value5 = index / maxValue + seededRandom.range(-.03, .03);
    const value6 = seededRandom.next();
    const value7 = 4 + seededRandom.int(4);
    for (let index2 = 0; index2 < value7; index2++) {
      items.push(value5 + seededRandom.range(-.022, .022), value + seededRandom.range(-.75, .75), value2 + seededRandom.range(-.9, .9), seededRandom.range(1.6, 4.6), value3 * seededRandom.range(.96, 1.05), value6 + seededRandom.range(-.02, .02), seededRandom.range(.35, 1) * (matches ? 1 : .62), value4);
    }
  }
  const value8 = crownParticles(items, 8, [["aAt", 4], ["aGo", 4]]);
  const value9 = 14;
  const float32Array = new Float32Array((value9 + 1) * 6);
  const items2 = [];
  for (let index3 = 0; index3 <= value9; index3++) {
    const value10 = index3 / value9 * 2 - 1;
    float32Array.set([value10, -1, 0, value10, 1, 0], index3 * 6);
    if (index3 < value9) {
      const value11 = index3 * 2;
      items2.push(value11, value11 + 2, value11 + 3, value11, value11 + 3, value11 + 1);
    }
  }
  value8.setAttribute("position", new BufferAttribute(float32Array, 3));
  value8.setIndex(items2);
  const mesh = new Mesh(value8, new ShaderMaterial({
    name: "wind",
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uResolution: sharedSceneUniforms.uResolution
    },
    vertexShader: `
      attribute vec4 aAt, aGo; varying vec2 vQ; varying float vK; uniform float uTime; uniform vec2 uResolution;
      void main() {
        // Each crosses in two seconds or three, then waits for its turn.
        float u = fract( uTime / aGo.w + aAt.x ) * aGo.w * aGo.x / 60.0, k = step( u, 1.0 ), x = mix( -30.0, 30.0, u ) + position.x * aAt.w;
        vec3 p = vec3( x, aAt.y + 0.42 * sin( x * 0.17 + aGo.y * 6.28 ) + 0.10 * sin( x * 0.52 + aGo.y * 40.0 ), aAt.z + 0.5 * sin( x * 0.13 + aGo.y * 9.0 ) );
        vec4 v = viewMatrix * vec4( p, 1.0 ), q = projectionMatrix * v; float taper = sqrt( max( 0.0, 1.0 - position.x * position.x ) );
        // Never thinner than a pixel and a half, or it would break into dots.
        v.y += position.y * max( 0.024 * taper, 1.5 * q.w / ( projectionMatrix[ 1 ][ 1 ] * uResolution.y ) ); gl_Position = projectionMatrix * v;
        vQ = position.xy; vK = k * aGo.z * smoothstep( 0.0, 0.15, u ) * smoothstep( 1.0, 0.85, u ) * smoothstep( 2.0, 7.0, -v.z );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying float vK; uniform float uLightsOut; uniform vec3 uLightsColor;
      void main() { float s = vQ.x * 0.5 + 0.5, a = s * sqrt( s ) * smoothstep( 1.0, 0.86, s ) * ( 1.0 - vQ.y * vQ.y ); gl_FragColor = vec4( mix( vec3( 0.50, 0.66, 1.0 ), uLightsColor, uLightsOut ) * a * vK * 0.95, 1.0 ); }`
  }));
  mesh.name = "wind";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = auroraOrder;
  court.add(mesh, {
    reflect: false
  });
}
const electricGold = "#ffc62b";
const antiqueGold = "#c79238";
const burnishedGold = "#4a3417";
const moonlight = "#cfe0ff";
const crownBlack = "#0c0d14";
const crownSlate = "#171a26";
const moltenAmber = "#ff9f38";
const crownBlue = "#263a68";
const moonAzimuth = 1.5;
const moonElevation = 7.7;
const moonDiameter = 6.5;
const boltPath = [[.2, -1], [-.5, .14], [-.06, .14], [-.22, 1], [.52, -.24], [.08, -.24], [.42, -1]];
const crownPath = [[-1, -.3], [-.74, .1], [-.55, -.56], [-.27, .02], [0, -.86], [.27, .02], [.55, -.56], [.74, .1], [1, -.3], [.84, .5], [-.84, .5]];
const crownCuts = [[-1, -.3], [-.55, -.56], [0, -.86], [.55, -.56], [1, -.3]];
function paintCrownShape(ctx, path, x, y, radius) {
  ctx.beginPath();
  path.forEach((item, index) => index ? ctx.lineTo(x + item[0] * radius, y + item[1] * radius) : ctx.moveTo(x + item[0] * radius, y + item[1] * radius));
  ctx.closePath();
}
function paintBolt(ctx, x, y, size, color) {
  ctx.fillStyle = cssColor(color);
  paintCrownShape(ctx, boltPath, x, y, size / 2);
  ctx.fill();
}
function paintCrown(ctx, x, y, size, color) {
  const ratio = size / 2;
  ctx.save();
  ctx.fillStyle = cssColor(color);
  paintCrownShape(ctx, crownPath, x, y, ratio);
  ctx.fill();
  for (const [crownCut, crownCut2] of crownCuts) {
    ctx.beginPath();
    ctx.arc(x + crownCut * ratio, y + (crownCut2 - .05) * ratio, ratio * .085, 0, 7);
    ctx.fill();
  }
  ctx.fillRect(x - ratio * .82, y + ratio * .58, ratio * 1.64, ratio * .16);
  ctx.globalCompositeOperation = "destination-out";
  paintCrownShape(ctx, boltPath, x, y + ratio * .06, ratio * .4);
  ctx.fill();
  ctx.restore();
}
function paintDial(ctx) {
  ctx.save();
  for (let index = 0; index < 48; index++) {
    const value = index / 48 * Math.PI * 2;
    const matches = index % 2 === 0;
    ctx.save();
    ctx.rotate(value);
    ctx.fillStyle = cssColor(electricGold, matches ? .9 : .5);
    ctx.beginPath();
    ctx.moveTo(-1.1, -160);
    ctx.lineTo(1.1, -160);
    ctx.lineTo(0, matches ? -128 : -144);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  paintCrown(ctx, 0, 6, 196, electricGold);
  ctx.restore();
}
function paintCrownBadge(ctx) {
  ctx.save();
  ctx.globalAlpha = .36;
  ctx.strokeStyle = electricGold;
  ctx.lineWidth = 2.4;
  for (const item of [398, 446]) {
    ctx.beginPath();
    ctx.arc(0, 0, item, 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = electricGold;
  for (const item2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(item2 * 398, -17);
    ctx.lineTo(item2 * 446, 0);
    ctx.lineTo(item2 * 398, 17);
    ctx.fill();
  }
  const value = 422;
  const apply = (first, second) => {
    const apply2 = value3 => environmentPaintText(ctx, value3, 0, 0, 40, 27, {
      weight: 700,
      width: "expanded",
      color: electricGold
    });
    ctx.save();
    ctx.translate(0, 5e3);
    const items = [...first].map(item3 => item3 === " " ? 13 : apply2(item3));
    ctx.restore();
    const value2 = 9;
    let ratio = -(items.reduce((first2, second2) => first2 + second2 + value2, -value2) / 2) / value;
    [...first].forEach((item3, index) => {
      ratio += items[index] / 2 / value;
      ctx.save();
      ctx.rotate(second * ratio);
      ctx.translate(0, -second * value);
      if (item3 !== " ") {
        apply2(item3);
      }
      ctx.restore();
      ratio += (items[index] / 2 + value2) / value;
    });
  };
  apply("ELEVATION 612 M ABOVE THE STREET", 1);
  apply("THESE LIGHTS NEVER GO OFF AT TEN", -1);
  ctx.restore();
}
function paintPowerFloor(ctx) {
  environmentPaintText(ctx, "MUNICIPAL POWER", 0, -772, 560, 60, {
    weight: 800,
    width: "expanded",
    color: electricGold
  });
  for (const item of [-1, 1]) {
    paintBolt(ctx, item * 340, -772, 62, electricGold);
    ctx.fillStyle = cssColor(electricGold, .8);
    for (const item2 of [-792, -752]) {
      ctx.fillRect(item > 0 ? 385 : -885, item2 - 1.5, 500, 3);
    }
  }
}
const ribbonWidth = 2048;
const ribbonHeight = 128;
// Keep the eight power announcements in texture row order so the LED ring can select them by index and reserve row -1 for live scores.
const powerMessages = ["MUNICIPAL POWER", "FULL POWER", "GROUNDED", "SHORT CIRCUIT", "OVERLOAD", "CORONATION", "LIGHTS OUT", "CHARGED"];
// Paint each announcement in its own 128-pixel row with crown and bolt separators, repeating messages longer than 13 characters twice and all others three times.
function paintMessages(ctx) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, ribbonWidth, ribbonHeight * powerMessages.length);
  powerMessages.forEach((values, index) => {
    const value = (index + .5) * ribbonHeight;
    const value2 = values.length > 13 ? 2 : 3;
    const ratio = ribbonWidth / value2;
    for (let index2 = 0; index2 < value2; index2++) {
      const value3 = (index2 + .5) * ratio;
      const value4 = environmentPaintText(ctx, values, value3, value, ratio - 210, 84, {
        weight: 800,
        width: "expanded",
        color: "#ffe9b0"
      });
      if (index2 % 2) {
        paintBolt(ctx, value3 + ratio / 2, value, 96, electricGold);
      } else {
        paintCrown(ctx, value3 + ratio / 2, value + 8, 104, electricGold);
      }
      ctx.fillStyle = cssColor(electricGold, .65);
      const value5 = (ratio - value4) / 2 - 84;
      for (const item of [-1, 1]) {
        if (value5 > 24) {
          ctx.fillRect(value3 + item * (value4 / 2 + 18) - (item < 0 ? value5 : 0), value - 4, value5, 8);
        }
      }
    }
  });
}
// Draw the two team names in their team colors with scores flanking the central bolt and crowns at the edges of the repeating score texture.
function paintRibbonScore(ctx, unused, names, score) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, ribbonWidth, ribbonHeight);
  const centerY = ribbonHeight / 2;
  const centerX = ribbonWidth / 2;
  environmentPaintText(ctx, names[0], centerX - 560, centerY, 500, 78, {
    weight: 800,
    width: "expanded",
    color: score[0]
  });
  environmentPaintText(ctx, names[1], centerX + 560, centerY, 500, 78, {
    weight: 800,
    width: "expanded",
    color: score[1]
  });
  environmentPaintText(ctx, String(unused[0]), centerX - 165, centerY, 210, 104, {
    weight: 900,
    width: "semi-expanded",
    color: "#fff4d8"
  });
  environmentPaintText(ctx, String(unused[1]), centerX + 165, centerY, 210, 104, {
    weight: 900,
    width: "semi-expanded",
    color: "#fff4d8"
  });
  paintBolt(ctx, centerX, centerY, 88, electricGold);
  paintCrown(ctx, 0, centerY + 8, 112, electricGold);
  paintCrown(ctx, ribbonWidth, centerY + 8, 112, electricGold);
}
const cloudSpan = 120;
const crownCloudHeight = 15;
const cloudLayers = 3;
const cloudOrbits = [[47, -3.4, .66, 1.5], [66, -1.9, .86, 1.15], [92, -.2, 1.12, .9], [130, 3, 1.5, .7], [182, 7.2, 2.1, .5], [256, 13, 3, .36], [350, 23, 4.3, .24]];
const cloudDirections = [[25, 21, 0, 41], [-35, 19, 1, 36], [78, 22, 2, 40], [-88, 21, 3, 41], [128, 20, 1, 34], [-140, 22, 0, 38]];
const cloudRadius = 300;
function wrapCloud(layer, points) {
  return (x, y, z, w) => {
    for (const item of [-cloudSpan, 0, cloudSpan]) {
      if (x + item > -w * 1.3 && x + item < cloudSpan + w * 1.3) {
        points.push(x + item, y, z, w, layer);
      }
    }
  };
}
function cloudCluster(random, place, x, y, z, radius) {
  place(x, y, z, radius);
  for (let index = 0; index < 11; index++) {
    const value = random.range(-.12, 1.12) * Math.PI;
    const value2 = random.range(-.1, 1.05);
    const value3 = radius * random.range(.24, .46);
    const value4 = x + radius * .84 * Math.cos(value) * Math.cos(value2);
    const value5 = y + radius * .84 * Math.sin(value) * Math.cos(value2);
    const value6 = z + radius * .84 * Math.sin(value2);
    if (!(value5 + value3 > crownCloudHeight * .985)) {
      place(value4, value5, value6, value3);
      for (let index2 = 0; index2 < 4; index2++) {
        const value7 = random.range(0, 1) * Math.PI;
        const value8 = random.range(-.1, .9);
        const value9 = value3 * random.range(.26, .46);
        if (value5 + value3 + value9 < crownCloudHeight * .985) {
          place(value4 + value3 * .86 * Math.cos(value7) * Math.cos(value8), value5 + value3 * .86 * Math.sin(value7) * Math.cos(value8), value6 + value3 * .86 * Math.sin(value8), value9);
        }
      }
    }
  }
}
function thunderHeads(random, layer, points) {
  const value = wrapCloud(layer, points);
  for (let index = 0; index < 4; index++) {
    const value2 = (index + .5) * (cloudSpan / 4);
    const value3 = random.range(-1.6, 1.6);
    for (let index2 = 0; index2 < 7; index2++) {
      const ratio = index2 / 6;
      const value4 = 9.6 * (1 - ratio) * (1 - ratio * .35) + 3.2 + 1.5 * Math.max(0, ratio - .6);
      const value5 = 3.7 - 1.2 * ratio;
      const maxValue = Math.max(2, Math.round(value4 * 2 / (value5 * 1.25)));
      const value6 = .6 + ratio * (crownCloudHeight - value5 - 1.6);
      for (let index3 = 0; index3 < maxValue; index3++) {
        cloudCluster(random, value, value2 + value3 * ratio + ((index3 + .5) / maxValue - .5) * 2 * value4 * random.range(.82, 1), value6 - Math.abs((index3 + .5) / maxValue - .5) * 2.6 * (.4 + ratio) + random.range(-.5, .5), random.range(-1.2, 1.2), value5 * random.range(.8, 1.12));
      }
    }
  }
}
function cloudSheet(random, layer, points) {
  const callback = wrapCloud(layer, points);
  for (let index = 0; index < cloudSpan; index += 4) {
    callback(index + random.range(-1, 1), random.range(-1.5, .8), random.range(-1, .5), random.range(3, 4.4));
  }
  const value = 9;
  for (let index2 = 0; index2 < value; index2++) {
    const ratio = (index2 + random.range(-.3, .3)) * cloudSpan / value;
    const value2 = crownCloudHeight * (.34 + .58 * Math.pow(random.next(), 1.2));
    const value3 = value2 * random.range(.55, .95) + 2;
    const value4 = 5;
    for (let index3 = 0; index3 < value4; index3++) {
      const value5 = index3 / (value4 - 1) * 2 - 1 + random.range(-.12, .12);
      const value6 = value2 * random.range(.27, .4) * (1 - .3 * value5 * value5);
      const value7 = ratio + value5 * value3;
      const maxValue = Math.max(value6 * .35, value2 * (1 - .62 * value5 * value5) * random.range(.8, 1) - value6);
      const value8 = random.range(-1.5, 1.5);
      cloudCluster(random, callback, value7, maxValue, value8, value6);
    }
  }
}
// Bake two rows of cloud banks and a row of thunderheads at full or half resolution, then restore the renderer's clear color, alpha and target before handing the atlas to the court.
async function bakeClouds(court) {
  const cloudRandom = new SeededRandom("crown:cloud");
  const cloudBallData = [];
  for (let index = 0; index < cloudLayers - 1; index++) {
    cloudSheet(cloudRandom, index, cloudBallData);
  }
  thunderHeads(cloudRandom, cloudLayers - 1, cloudBallData);
  const billboardGeometry = new InstancedBufferGeometry();
  billboardGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  billboardGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const instanceBuffer = new InstancedInterleavedBuffer(new Float32Array(cloudBallData), 5);
  billboardGeometry.setAttribute("aBall", new InterleavedBufferAttribute(instanceBuffer, 4, 0));
  billboardGeometry.setAttribute("aRow", new InterleavedBufferAttribute(instanceBuffer, 1, 4));
  billboardGeometry.instanceCount = cloudBallData.length / 5;
  const cloudMaterial = new ShaderMaterial({
    name: "cloud model",
    uniforms: {
      ...latticeUniforms
    },
    vertexShader: `attribute vec4 aBall; attribute float aRow; varying vec2 vQ; flat varying vec4 vB; varying vec2 vP;
      void main() {
        vQ = position.xy * 1.2; vB = aBall; vP = aBall.xy + vQ * aBall.w;
        vec2 uv = vec2( vP.x / ${cloudSpan.toFixed(1)}, vP.y / ${crownCloudHeight.toFixed(1)} );
        // Keep to the row: what would leave it at the bottom is squeezed onto its edge.
        uv.y = ( clamp( uv.y, 0.0, 1.0 ) + aRow ) / ${cloudLayers.toFixed(1)};
        gl_Position = vec4( uv * 2.0 - 1.0, 0.0, 1.0 );
      }`,
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec2 vQ; flat varying vec4 vB; varying vec2 vP;
      void main() {
        // Cloud is ragged where it is thin: every ball is a little out of shape.
        vec2 q = vQ + ( vec2( kNoise( vP * 1.3 + vB.z ), kNoise( vP * 1.3 + 40.0 ) ) - 0.5 ) * 0.34 + ( vec2( kNoise( vP * 4.1 ), kNoise( vP * 4.1 + 20.0 ) ) - 0.5 ) * 0.13;
        float d = dot( q, q ); if ( d >= 1.0 ) discard;
        float z = sqrt( 1.0 - d ); gl_FragDepth = 0.5 - ( vB.z + z * vB.w ) / 40.0;
        gl_FragColor = vec4( q * 0.5 + 0.5, z, 1.0 );
      }`
  });
  const resolutionScale = court.quality.detail ? 1 : .5;
  const atlasTarget = new WebGLRenderTarget(4096 * resolutionScale, 512 * cloudLayers * resolutionScale, {
    depthBuffer: true,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    wrapS: RepeatWrapping,
    wrapT: ClampToEdgeWrapping,
    anisotropy: 4
  });
  atlasTarget.texture.name = "clouds";
  const cloudMesh = new Mesh(billboardGeometry, cloudMaterial);
  cloudMesh.frustumCulled = false;
  const atlasScene = new Scene();
  atlasScene.add(cloudMesh);
  const atlasCamera = new Camera();
  const renderer = court.renderer;
  const previousTarget = renderer.getRenderTarget();
  const previousClearColor = renderer.getClearColor(new Color());
  const previousClearAlpha = renderer.getClearAlpha();
  await renderer.compileAsync(atlasScene, atlasCamera);
  renderer.setRenderTarget(atlasTarget);
  renderer.setClearColor(new Color().setRGB(.5, .92, .5, LinearSRGBColorSpace), 0);
  renderer.clear();
  renderer.render(atlasScene, atlasCamera);
  renderer.setClearColor(previousClearColor, previousClearAlpha);
  renderer.setRenderTarget(previousTarget);
  billboardGeometry.dispose();
  cloudMaterial.dispose();
  return court.own(atlasTarget);
}
// Wrap the cloud atlas around the court, share the gradual blackout with the towers and stars, and send surges outward at 95 units per second while directing event strikes to thunderhead 8 for negative X or 7 otherwise.
async function buildCloudDeck(court) {
  const cloudAtlas = await bakeClouds(court);
  const effectUniforms = {
    uBlack: {
      value: 0
    },
    uSurge: {
      value: 0
    },
    uSurgeK: {
      value: 0
    },
    uFlash: {
      value: new Vector4(-1, 0, .5, .6)
    }
  };
  const sharedCloudUniforms = {
    ...latticeUniforms,
    ...effectUniforms,
    uTime: sharedSceneUniforms.uTime,
    uLightsOut: sharedSceneUniforms.uLightsOut,
    uLightsColor: sharedSceneUniforms.uLightsColor,
    uHaze: {
      value: newColor(crownBlue)
    },
    uCity: {
      value: newColor(moltenAmber)
    }
  };
  const lowDetail = court.quality.detail === 0;
  const ringSpecs = lowDetail ? cloudOrbits.filter((item, index2) => index2 !== 1 && index2 !== 4) : cloudOrbits;
  const positions = [];
  const atlasCoordinates = [];
  const ringData = [];
  const indices = [];
  const ringRandom = new SeededRandom("crown:rings");
  const appendCloudStrip = (value4, value5, value6, value7, value8, value9, callback, value10, value11, value12, value13, value14) => {
    const ratio = positions.length / 3;
    for (let index2 = 0; index2 <= value14; index2++) {
      const ratio2 = index2 / value14;
      const value15 = (value5 + (value6 - value5) * ratio2) * Math.PI * 2;
      for (const item of [0, 1]) {
        positions.push(Math.sin(value15) * value4, item ? value8 : value7, -Math.cos(value15) * value4);
        atlasCoordinates.push(callback(ratio2), item ? value9 : value9 - (value8 - value7) / value13, value10, value11);
        ringData.push(value15 / (Math.PI * 2), value12, value4, value13);
      }
      if (index2 < value14) {
        const value16 = ratio + index2 * 2;
        indices.push(value16, value16 + 2, value16 + 3, value16, value16 + 3, value16 + 1);
      }
    }
  };
  for (let index = ringSpecs.length - 1; index >= 0; index--) {
    if (index === ringSpecs.length - 2) {
      cloudDirections.forEach(([item, item2, item3, item4], index2) => {
        const value4 = item2 * Math.PI / 180 * cloudRadius / (cloudSpan / 4) * crownCloudHeight;
        appendCloudStrip(cloudRadius, (item - item2 / 2) / 360, (item + item2 / 2) / 360, item4 - value4, item4, 1, value5 => (item3 + .004 + value5 * .992) / 4, 0, cloudLayers - 1, 7 + index2, value4, 12);
      });
    }
    const [ringSpec, ringSpec2, ringSpec3, ringSpec4] = ringSpecs[index];
    const value = crownCloudHeight * ringSpec3;
    const value2 = ringSpec2 - value * .97;
    const maxValue = Math.max(2, Math.round(2 * Math.PI * ringSpec / (cloudSpan * ringSpec3)));
    const value3 = ringRandom.next();
    appendCloudStrip(ringSpec, -.5, .5, value2 - 12, ringSpec2 + .4, (ringSpec2 + .4 - value2) / value, value4 => value4 * maxValue + value3, ringSpec4 * maxValue / (2 * Math.PI * ringSpec), index % 2, cloudOrbits.indexOf(ringSpecs[index]), value, 96);
  }
  const ringGeometry = new BufferGeometry();
  ringGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  ringGeometry.setAttribute("aUv", new Float32BufferAttribute(atlasCoordinates, 4));
  ringGeometry.setAttribute("aRing", new Float32BufferAttribute(ringData, 4));
  ringGeometry.setIndex(indices);
  const cloudRings = new Mesh(ringGeometry, new ShaderMaterial({
    name: "cloud rings",
    transparent: true,
    depthWrite: false,
    fog: false,
    side: DoubleSide,
    uniforms: {
      ...sharedCloudUniforms,
      tCloud: {
        value: cloudAtlas.texture
      },
      uLit: {
        value: newColor("#a9c4f4")
      },
      uMid: {
        value: newColor("#35548f")
      },
      uShade: {
        value: newColor("#101b3a")
      }
    },
    vertexShader: `attribute vec4 aUv, aRing; varying vec4 vU; varying vec3 vAz; flat varying vec2 vR; uniform float uTime;
      void main() { vU = vec4( aUv.x - uTime * aUv.z, aUv.y, aUv.w, position.y ); vAz = vec3( aRing.x * 6.28318, aRing.x * 40.0, aRing.w ); vR = aRing.yz; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec4 vU; varying vec3 vAz; flat varying vec2 vR; uniform sampler2D tCloud; uniform vec4 uFlash; uniform float uTime, uLightsOut; uniform vec3 uLit, uMid, uShade, uHaze, uCity, uLightsColor;
      ${cloudFlashGLSL}
      void main() {
        float v = vU.y;
        // Slow boil: the shapes swell and curl a little while they pass.
        vec2 m = vec2( vU.x * 46.0, v * 6.0 ); vec2 w = vec2( kNoise( m + vec2( 0.0, uTime * 0.05 ) ), kNoise( m + vec2( 9.0, 4.0 - uTime * 0.06 ) ) ) - 0.5;
        vec2 uv = vec2( vU.x + w.x * 0.0052, clamp( v + w.y * 0.050, 0.004, 0.996 ) ); uv.y = ( uv.y + vU.z ) * ${(1 / cloudLayers).toFixed(3)};
        vec2 dx = vec2( dFdx( vU.x ), dFdx( v ) * ${(1 / cloudLayers).toFixed(3)} ), dy = vec2( dFdy( vU.x ), dFdy( v ) * ${(1 / cloudLayers).toFixed(3)} );
        vec4 t = textureGrad( tCloud, uv, dx, dy ), s = textureGrad( tCloud, uv, dx * 5.0 + 0.0006, dy * 5.0 + 0.0024 ), e = textureLod( tCloud, uv, ${lowDetail ? "4.6" : "5.6"} );
        // The rings stand on their own foot; the thunderheads end in the air, softly.
        float cover = vR.x > 6.5 ? smoothstep( 0.30, 0.72, mix( t.a, s.a, 0.45 ) ) * smoothstep( 0.02, 0.16, v ) : v < 0.03 ? 1.0 : smoothstep( 0.30, 0.72, mix( t.a, s.a, 0.45 ) );
        if ( cover < 0.004 ) discard;
        vec2 N = mix( t.rg, s.rg, 0.55 ) * 2.0 - 1.0; float z = mix( t.b, s.b, 0.4 );
        float az = vAz.x - ${(moonAzimuth * Math.PI / 180).toFixed(4)}, side = clamp( -az * 1.4, -1.0, 1.0 ), toward = exp( -az * az * 2.2 );
        // Moonlight comes over the top and from behind. Three soft tones, then a silver edge.
        float up = N.y * 0.72 + N.x * side * 0.42 + 0.10 + 0.26 * ( smoothstep( 0.35, 1.0, v ) - 0.5 ), lit = clamp( up * 1.25, 0.0, 1.0 ) * ( 0.55 + 0.45 * z );
        lit = mix( lit, ( floor( lit * 3.0 ) + smoothstep( 0.30, 0.70, fract( lit * 3.0 ) ) ) / 3.0, 0.65 );
        vec3 col = mix( uShade, uMid, smoothstep( 0.0, 0.5, lit ) ); col = mix( col, uLit, smoothstep( 0.42, 1.0, lit ) * ( 0.42 + 0.58 * toward ) );
        float edge = smoothstep( 0.90, 0.50, e.a ) * smoothstep( -0.15, 0.55, N.y + 0.2 );
        col += vec3( 0.80, 0.90, 1.10 ) * edge * ( 0.10 + 0.95 * toward );
        // Depth: the foot of a heap drowns in mist.
        float storm = step( 6.5, vR.x ), ring = min( vR.x, 6.0 ), far = mix( ring / 6.0, 0.72, storm ), sunk = mix( smoothstep( 0.80, 0.30, v ), smoothstep( 0.44, 0.20, v ), storm );
        vec3 mist = mix( vec3( 0.016, 0.030, 0.075 ), uHaze * 0.55, far ) * ( 0.8 + 0.9 * toward );
        col = mix( col, mist, sunk * 0.86 ); col = mix( col, uHaze * ( 0.75 + 0.75 * toward ), 0.10 + 0.52 * far * far );
        col *= mix( 1.0, 0.42, uLightsOut );
        // The city underneath soaks through where the cloud is deep.
        float glow = max( city( vAz.y + ring * 0.37, ring ), storm * 0.5 * ( 1.0 - uBlack ) ), under = smoothstep( 0.78, 0.22, v ) * ( 0.50 + 0.80 * clamp( 0.30 - N.y, 0.0, 1.0 ) );
        // Replaces the blue instead of adding to it: amber plus blue would be pink.
        float soak = clamp( under * glow * ( 1.0 - 0.35 * far ) * ( 0.62 + 0.76 * kNoise( vec2( vU.x * 60.0, vU.w * 0.16 ) ) ), 0.0, 1.0 ); col = mix( col, uCity * ( 0.10 + 0.90 * soak ), smoothstep( 0.0, 0.62, soak ) );
        col += mix( uCity, uLightsColor, uLightsOut ) * under * wave( vR.y ) * 1.5;
        // Lightning stays inside: it shows the folds of the cloud from behind, never a bolt.
        float hit = storm * step( abs( vR.x - uFlash.x ), 0.1 ) * uFlash.y;
        if ( hit > 0.001 ) { vec2 d = ( vec2( fract( vU.x * 4.0 ), v ) - uFlash.zw ) * vec2( 1.9, 1.25 ); col += mix( vec3( 0.62, 0.74, 1.15 ), uLightsColor * 1.3, uLightsOut ) * hit * exp( -dot( d, d ) * 5.5 ) * ( 0.35 + 1.1 * ( 1.0 - z ) + 0.4 * e.a ); }
        gl_FragColor = vec4( col, cover );
      }`
  }));
  cloudRings.name = "cloud rings";
  cloudRings.frustumCulled = false;
  cloudRings.matrixAutoUpdate = false;
  cloudRings.renderOrder = -20;
  court.add(cloudRings, {
    reflect: false
  });
  const cloudFloor = new Mesh(new CircleGeometry(60, 40).rotateX(-Math.PI / 2).translate(0, -13, 0), new ShaderMaterial({
    name: "cloud floor",
    fog: false,
    uniforms: sharedCloudUniforms,
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec3 vP; uniform float uTime, uLightsOut; uniform vec3 uHaze, uCity, uLightsColor;
      ${cloudFlashGLSL}
      void main() {
        vec2 p = vP.xz * 0.055 + vec2( -uTime * 0.03, 0.0 ); p += ( vec2( kNoise( p * 1.7 ), kNoise( p * 1.7 + 9.0 ) ) - 0.5 ) * 0.8;
        float h = kFbm( p ), r = length( vP.xz ), g = city( atan( vP.x, -vP.z ) * 6.3662, floor( r / 14.0 ) );
        vec3 col = mix( vec3( 0.010, 0.018, 0.045 ), uHaze * 0.42, smoothstep( 0.35, 0.75, h ) ) * mix( 1.0, 0.4, uLightsOut );
        col += ( uCity * g * 0.8 + mix( uCity, uLightsColor, uLightsOut ) * wave( r ) * 1.2 ) * smoothstep( 0.62, 0.30, h );
        gl_FragColor = vec4( col, 1.0 );
      }`
  }));
  cloudFloor.name = "cloud floor";
  cloudFloor.matrixAutoUpdate = false;
  cloudFloor.renderOrder = 880;
  court.add(cloudFloor, {
    reflect: false
  });
  let secondsUntilStrike = 4;
  let secondsSinceStrike = 9;
  const startFlash = value4 => {
    secondsSinceStrike = 0;
    secondsUntilStrike = ringRandom.range(6, 13);
    effectUniforms.uFlash.value.set(value4, 0, ringRandom.range(.3, .7), ringRandom.range(.5, .78));
  };
  court.onFrame(value4 => {
    secondsUntilStrike -= value4.dt;
    secondsSinceStrike += value4.dt;
    if (secondsUntilStrike <= 0) {
      startFlash(7 + ringRandom.int(cloudDirections.length));
    }
    effectUniforms.uFlash.value.y = (Math.exp(-secondsSinceStrike * 7) * Math.min(1, secondsSinceStrike * 30) + (secondsSinceStrike > .42 ? .75 * Math.exp(-(secondsSinceStrike - .42) * 4.5) * Math.min(1, (secondsSinceStrike - .42) * 30) : 0)) * 1.15;
    const value5 = value4.lightsOut - effectUniforms.uBlack.value;
    effectUniforms.uBlack.value += Math.sign(value5) * Math.min(Math.abs(value5), value4.dt * (value5 > 0 ? .62 : .9));
    effectUniforms.uSurge.value += value4.dt * 95;
    effectUniforms.uSurgeK.value *= Math.exp(-value4.dt * .9);
  });
  return {
    surge: value4 => {
      effectUniforms.uSurge.value = 18;
      effectUniforms.uSurgeK.value = value4;
    },
    strike: value4 => startFlash(value4 < 0 ? 8 : 7),
    black: effectUniforms.uBlack
  };
}
const terraceHeightCrown = .36;
const terraceDepth = .8;
const platformHalfWidth = 19.5;
const terraceZ = 9.9;
const courtEndX = 4.9;
const terraceEndX = 17.2;
const emergencyGlow = {
  survives: 1.1,
  team: 1
};
const graniteLayer = court => court.b.layer("granite", () => court.surface({
  roughness: .58,
  metalness: .05,
  paint: .3,
  pattern: {
    kind: "tile",
    size: [1.3, .72],
    gap: .007,
    gapColor: "#05060a",
    vary: .16,
    bump: .4
  }
}), {
  cast: true
});
const goldLayer = court => court.b.layer("gold", () => court.surface({
  roughness: .3,
  metalness: .8,
  paint: .18
}), {
  cast: true
});
function makeCrownSteps(court, width, rows, z) {
  const value = graniteLayer(court);
  const value2 = goldLayer(court);
  const value3 = court.std("glow");
  for (let index = 1; index < rows; index++) {
    const value4 = -(index - 1) * terraceDepth;
    const value5 = z + value4;
    value.box(width, terraceHeightCrown, value5, {
      at: [0, terraceHeightCrown * (index - .5), value4 - value5 / 2],
      color: crownSlate,
      seg: 1.3,
      skip: "-y-z"
    });
    value2.box(width + .02, .035, .05, {
      at: [0, terraceHeightCrown * index - .012, value4 + .012],
      color: antiqueGold,
      bevel: .006,
      seg: 1.3
    });
    value3.box(width - .08, .02, .012, {
      at: [0, terraceHeightCrown * index - .062, value4 + .008],
      color: scaleColor("#ffbe5e", 1.15),
      skip: "-y-z",
      ...emergencyGlow,
      survives: .7
    });
    for (let index2 = -width / 2 + .9; index2 < width / 2; index2 += 1.8) {
      court.lamps.push({
        at: court.b.world([index2, terraceHeightCrown * index - .12, value4 + .22]),
        color: "#ffb450",
        power: .42,
        range: 2.4,
        bounce: 0
      });
    }
  }
  const value6 = terraceHeightCrown * (rows - 1);
  value.box(width, .92, .16, {
    at: [0, value6 + .46, -z + .08],
    color: crownSlate,
    seg: 1.3
  });
  value2.box(width + .1, .05, .24, {
    at: [0, value6 + .94, -z + .08],
    color: antiqueGold,
    bevel: .012,
    seg: 1.3
  });
  for (const item of [-1, 1]) {
    const items = [[.05, 0]];
    for (let index3 = 1; index3 < rows; index3++) {
      items.push([.05 - (index3 - 1) * terraceDepth, terraceHeightCrown * index3 + .3], [-index3 * terraceDepth + .05, terraceHeightCrown * index3 + .3]);
    }
    items.push([-z, value6 + .94], [-z, 0]);
    value.prism(items, .16, {
      at: [item * (width / 2 + .07), 0, 0],
      ry: -Math.PI / 2,
      color: "#1d2130",
      bevel: .012
    });
    value2.prism([[.09, 0], [.09, terraceHeightCrown + .34], [-.25, terraceHeightCrown + .34], [-.25, terraceHeightCrown + .29], [.04, terraceHeightCrown + .29], [.04, 0]], .19, {
      at: [item * (width / 2 + .07), 0, 0],
      ry: -Math.PI / 2,
      color: antiqueGold
    });
  }
}
// Divide a span in the XZ plane into glass panels about 2.55 metres wide with gold posts and omit the two waist-high etched stripes on the low barrier.
function addGlassScreen(court, from, to, height, end = false) {
  const glassLayer = court.b.layer("screen", () => {
    const value = court.surface({
      roughness: .07,
      metalness: 0,
      paint: 0,
      transparent: true,
      opacity: .085,
      side: DoubleSide,
      uplight: .4
    });
    value.depthWrite = false;
    value.forceSinglePass = true;
    return modifyShader(value, "crown-glass", value2 => {
      value2.fragmentShader = value2.fragmentShader.replace(...prependChunk("opaque_fragment", `
      {
        float along = abs( kN0.z ) > 0.5 ? vRlWorld.x : vRlWorld.z, d = fract( ( along + vRlWorld.y * 0.62 ) / 2.55 ), w = fwidth( along ) / 2.55 + 0.004;
        float band = smoothstep( 0.16 - w, 0.16 + w, d ) * smoothstep( 0.34 + w, 0.34 - w, d ) + 0.6 * smoothstep( 0.40 - w, 0.40 + w, d ) * smoothstep( 0.45 + w, 0.45 - w, d );
        band *= smoothstep( 0.1, 2.3, vRlWorld.y ); outgoingLight += vec3( 0.50, 0.66, 1.0 ) * band * mix( 0.55, 0.16, uLightsOut ); diffuseColor.a += band * 0.045;
      }`));
    });
  }, {
    occlude: false,
    baked: true,
    renderOrder: 5,
    reflect: false
  });
  const etchedLayer = court.b.layer("etched", () => makeGlowMaterial(), {
    glow: true,
    reflect: false
  });
  const goldLayer2 = goldLayer(court);
  const glowLayer = court.std("glow");
  const spanLength = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const panelCount = Math.max(1, Math.round(spanLength / 2.55));
  const yawRadians = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  const panelSpacing = spanLength / panelCount;
  court.b.group({
    at: [from[0], 0, from[1]],
    ry: yawRadians
  }, () => {
    for (let index = 0; index < panelCount; index++) {
      const value = (index + .5) * panelSpacing;
      glassLayer.plane(panelSpacing - .09, height - .1, {
        at: [value, height / 2 + .05, 0],
        color: "#8fb4f0",
        seg: 9
      });
      etchedLayer.box(panelSpacing - .1, .016, .018, {
        at: [value, height, 0],
        color: scaleColor(moonlight, end ? .7 : .95),
        ...emergencyGlow
      });
      if (!end) {
        for (const item of [.98, 1.03]) {
          etchedLayer.box(panelSpacing - .14, .006, .008, {
            at: [value, item, 0],
            color: scaleColor(moonlight, .16),
            survives: .6,
            team: 1
          });
        }
      }
    }
    goldLayer2.box(spanLength, .07, .12, {
      at: [spanLength / 2, .035, 0],
      color: burnishedGold,
      bevel: .01,
      seg: 1.3
    });
    for (let index2 = 0; index2 <= panelCount; index2++) {
      goldLayer2.box(.045, height + .02, .11, {
        at: [index2 * panelSpacing, height / 2, -.02],
        color: "#2a2418",
        top: antiqueGold,
        bevel: .01
      });
      glowLayer.box(.012, height * .86, .01, {
        at: [index2 * panelSpacing, height * .52, .042],
        color: scaleColor(electricGold, .7),
        top: scaleColor(electricGold, 1.4),
        ...emergencyGlow
      });
    }
  });
}
// Give both hoops glass backboards, crown decals and gold supports with five illuminated tips, returning the local pivot for the base to mirror across the court.
const crownHoops = {
  board: "glass",
  steel: "#8d672a",
  accent: antiqueGold,
  ring: "#ff5312",
  boardColor: "#cfdcf4",
  boardLines: "#ffd76a",
  net: {
    kind: "nylon",
    color: "#f7f2e4",
    tip: "#ffc62b"
  },
  glow: 1.1,
  decal: value => {
    value.globalAlpha = .9;
    paintCrown(value, 0, -33, 26, "#ffcf55");
  },
  support(hoopContext) {
    const graniteLayer2 = graniteLayer(hoopContext.c);
    const goldLayer2 = goldLayer(hoopContext.c);
    const hoopGlowLayer = hoopContext.arm.b.layer("hoop-glow", () => makeGlowMaterial(), {
      glow: true,
      whole: true
    });
    const pedestalX = 14.75;
    for (const [item, item2, item3] of [[1.15, .22, 0], [.92, .24, .22], [.7, .3, .46]]) {
      graniteLayer2.box(item * .86, item2, item * 1.25, {
        at: [pedestalX, item3 + item2 / 2, 0],
        color: "#141722",
        bevel: .02
      });
      goldLayer2.box(item * .86 + .02, .028, item * 1.25 + .02, {
        at: [pedestalX, item3 + item2, 0],
        color: antiqueGold,
        bevel: .006
      });
    }
    const frameX = courtDimensions.boardX + courtDimensions.boardThickness + .035;
    const boardCenterY = (courtDimensions.boardY0 + courtDimensions.boardY1) / 2;
    for (const item4 of [-1, 1]) {
      const values = smoothPath([[pedestalX, .74, item4 * .2], [pedestalX + .16, 1.5, item4 * .44], [pedestalX + .1, 2.5, item4 * .6], [pedestalX - .42, 3.42, item4 * .62], [pedestalX - 1.4, 3.98, item4 * .6], [12.5, 4, item4 * .62], [frameX + .03, courtDimensions.boardY1 - .05, item4 * .66]], 34);
      hoopContext.arm.tube(values, value2 => .088 - .048 * value2, {
        color: antiqueGold,
        sides: 10
      });
      hoopGlowLayer.tube(values.slice(2, 31).map(item10 => [item10[0] + .05, item10[1] + .066, item10[2]]), .0085, {
        color: scaleColor("#ffcf6a", 1.5),
        sides: 4,
        cap: false,
        ...emergencyGlow
      });
      hoopContext.arm.box(.05, courtDimensions.boardY1 - courtDimensions.boardY0, .05, {
        at: [frameX, boardCenterY, item4 * (courtDimensions.boardHalfW - .03)],
        color: antiqueGold,
        bevel: .01
      });
      hoopContext.arm.pipe([frameX + .02, courtDimensions.boardY0 + .03, item4 * .86], [pedestalX + .02, 1.95, item4 * .55], .021, {
        color: antiqueGold,
        sides: 7
      });
    }
    for (const item5 of [courtDimensions.boardY0 + .025, courtDimensions.boardY1 - .03]) {
      hoopContext.arm.box(.055, .06, courtDimensions.boardHalfW * 2, {
        at: [frameX, item5, 0],
        color: antiqueGold,
        bevel: .012
      });
    }
    hoopContext.arm.box(.05, .2, .2, {
      at: [frameX, courtDimensions.rimY - .04, 0],
      color: "#6d5224",
      bevel: .012
    });
    for (const item6 of [2.6, 3.42]) {
      const value = item6 > 3 ? pedestalX - .42 : pedestalX + .1;
      hoopContext.arm.pipe([value, item6, -.6], [value, item6, .6], .026, {
        color: antiqueGold,
        sides: 7
      });
    }
    const boardCenterX = courtDimensions.boardX + courtDimensions.boardThickness / 2;
    for (const [item7, item8, item9] of [[-.74, .17, .12], [-.38, .23, .13], [0, .33, .16], [.38, .23, .13], [.74, .17, .12]]) {
      hoopContext.arm.prism([[-item9, 0], [item9, 0], [item9 * .45, item8 * .34], [0, item8], [-item9 * .45, item8 * .34]], .035, {
        at: [boardCenterX, courtDimensions.boardY1 + .012, item7],
        ry: Math.PI / 2,
        color: antiqueGold,
        bevel: .006
      });
      hoopGlowLayer.sphere(.017, {
        at: [boardCenterX, courtDimensions.boardY1 + item8 + .02, item7],
        sides: 7,
        color: scaleColor("#fff0c4", 2.6),
        ...emergencyGlow
      });
    }
    return [pedestalX, .8, 0];
  }
};
const spireBase = [1.6, 0, -34];
const spireTiers = [[-17, -6.2, 4.3], [-6.2, 1.5, 3.1], [1.5, 4.9, 2.15], [4.9, 7.5, 1.4], [7.5, 9.3, .82]];
const spireBeacon = [1.6, 12, -34];
function buildSpire(court) {
  const value = court.b.layer("spire", () => modifyShader(court.surface({
    baked: false,
    vertexColors: true,
    roughness: .42,
    metalness: .2,
    paint: .3
  }), "crown-spire", value4 => {
    value4.fragmentShader = value4.fragmentShader.replace(...prependChunk("opaque_fragment", `
      {
        float y = vRlWorld.y, up = 0.0; const vec4 L = vec4( ${spireTiers.slice(1).map(item => item[0].toFixed(2)).join(", ")} );
        for ( int i = 0; i < 4; i++ ) up += step( L[ i ], y ) * exp( -( y - L[ i ] ) * ( 0.42 + 0.16 * float( i ) ) );
        outgoingLight += diffuseColor.rgb * mix( vec3( 3.0, 1.75, 0.62 ), uLightsColor * 1.2, uLightsOut ) * up * ( 0.35 + 0.65 * abs( kN0.z ) ) * step( abs( kN0.y ), 0.5 ) * mix( 1.0, 0.45, uLightsOut );
      }`));
  }), {
    occlude: false,
    baked: false,
    seg: 1.2
  });
  const value2 = court.b.layer("spire-metal", () => court.surface({
    baked: false,
    vertexColors: true,
    roughness: .36,
    metalness: .7,
    paint: .15
  }), {
    occlude: false,
    baked: false
  });
  const value3 = court.std("glow");
  const seededRandom = new SeededRandom("crown:spire");
  court.b.group({
    at: spireBase
  }, () => {
    spireTiers.forEach(([item4, item5, item6], index3) => {
      const value9 = item5 - item4;
      value.box(item6 * 2, value9, item6 * 1.7, {
        at: [0, item4 + value9 / 2, 0],
        color: "#22283a",
        skip: "-y"
      });
      value.box(item6 * 1.15, value9 - .5, item6 * 1.95, {
        at: [0, item4 + value9 / 2 - .25, 0],
        color: "#2a3146",
        skip: "-y"
      });
      value2.box(item6 * 2 + .16, .13, item6 * 1.7 + .16, {
        at: [0, item5, 0],
        color: antiqueGold
      });
      value2.box(item6 * 1.15 + .12, .1, item6 * 1.95 + .12, {
        at: [0, item5 - .5, 0],
        color: antiqueGold
      });
      value.box(item6 * 2 - .04, .16, item6 * 1.7 - .04, {
        at: [0, item5 + .05, 0],
        color: "#161b28",
        skip: "-y"
      });
      const maxValue = Math.max(2, Math.round(item6 * 2.2));
      for (let index4 = 0; index4 <= maxValue; index4++) {
        value2.box(.07, value9 - .7, .1, {
          at: [(index4 / maxValue - .5) * item6 * 1.08, item4 + value9 / 2 - .35, item6 * .975 + .05],
          color: "#a57a30"
        });
      }
      if (index3 > 0) {
        for (let index5 = 0; index5 < maxValue; index5++) {
          const value10 = ((index5 + .5) / maxValue - .5) * item6 * 1.08;
          for (let index6 = item4 + .5; index6 < item5 - 1.1; index6 += .95) {
            if (!(seededRandom.chance(.22) || index3 === 1 && index6 > -3.2)) {
              value3.box(.17, .6, .02, {
                at: [value10, index6 + .3, item6 * .975 + .012],
                color: scaleColor(seededRandom.chance(.2) ? "#ffe3b4" : "#ffb04a", seededRandom.range(.5, 1.5)),
                survives: .03,
                seg: 9
              });
            }
          }
        }
      }
      for (const item7 of [-1, 1]) {
        value3.box(.05, value9 * .86, .05, {
          at: [item7 * item6, item4 + value9 * .48, item6 * .85],
          color: scaleColor(electricGold, index3 ? 1.5 : .5),
          ...emergencyGlow
        });
      }
    });
    court.b.group({
      at: [0, .35, 3.32]
    }, () => {
      const apply3 = value9 => [value9[0] * 1.9, -value9[1] * 1.9, 0];
      value2.prism(crownPath.map(item4 => [item4[0] * 1.9 * 1.09, -item4[1] * 1.9 * 1.09 - .02]), .12, {
        at: [0, 0, -.14],
        color: "#171207"
      });
      value3.tube(crownPath.map(apply3), .062, {
        closed: true,
        sides: 6,
        color: scaleColor("#ffc53a", 3),
        seg: 9,
        ...emergencyGlow
      });
      for (const crownCut of crownCuts) {
        value3.sphere(.17, {
          at: apply3([crownCut[0], crownCut[1] - .09]),
          sides: 10,
          color: scaleColor("#fff0c0", 3.2),
          ...emergencyGlow
        });
      }
      value3.box(1.9 * 1.6, .13, .08, {
        at: [0, -1.9 * .68, 0],
        color: scaleColor("#ffc53a", 2.4),
        ...emergencyGlow
      });
      value3.prism(boltPath.map(item4 => [item4[0] * 1.9 * .42, -item4[1] * 1.9 * .42 - .12]), .05, {
        at: [0, 0, .02],
        color: scaleColor("#fff3d2", 2.6),
        ...emergencyGlow
      });
      addHalo(court, [0, .1, .4], 4.6, "#ffb636", .34, {
        survives: 1,
        team: 1,
        core: 0
      });
    });
    const value4 = 9.3;
    const value5 = 33;
    const apply = value9 => .46 - .34 * ((value9 - value4) / (value5 - value4));
    const apply2 = (first, second) => {
      const value9 = apply(first);
      return [second & 1 ? value9 : -value9, first, second > 1 ? value9 : -value9];
    };
    for (let index = 0; index < 4; index++) {
      value2.pipe(apply2(value4, index), apply2(value5, index), .055, {
        r1: .035,
        sides: 6,
        color: "#3a4256",
        seg: 9
      });
    }
    const value6 = 17;
    for (let index2 = 0; index2 < value6; index2++) {
      const value7 = value4 + (value5 - value4) * index2 / value6;
      const value8 = value4 + (value5 - value4) * (index2 + 1) / value6;
      for (const [item, item2] of [[0, 1], [1, 3], [3, 2], [2, 0]]) {
        value2.pipe(apply2(value7, item), apply2(value8, item2), .022, {
          sides: 4,
          color: "#323a4e",
          seg: 9,
          cap: false
        });
        value2.pipe(apply2(value8, item), apply2(value8, item2), .022, {
          sides: 4,
          color: "#323a4e",
          seg: 9,
          cap: false
        });
      }
      if (index2 % 3 === 1) {
        value3.torus(apply(value8) * 1.41 + .28, .055, {
          at: [0, value8, 0],
          sides: 28,
          tube: 6,
          color: scaleColor("#ffcf62", 2.7),
          phase: 1 - index2 / value6,
          fx: "beat",
          ...emergencyGlow
        });
        addHalo(court, [0, value8, 0], 2, "#ffba40", .3, {
          fx: "beat",
          phase: 1 - index2 / value6,
          survives: 1,
          team: 1,
          core: 0
        });
      }
    }
    value2.pipe([0, value5, 0], [0, value5 + 9, 0], .07, {
      r1: .02,
      sides: 6,
      color: "#8f6f34",
      seg: 9
    });
    value2.lathe([[.82, 9.3], [1, 9.5], [1, 9.75], [.5, 10.4], [.34, 11.4]], {
      sides: 12,
      color: antiqueGold
    });
    for (const item3 of [13.5, 23.2, value5 + 9]) {
      value3.sphere(.1, {
        at: [0, item3, .46],
        sides: 8,
        color: scaleColor("#ff3420", 5),
        fx: "blink",
        phase: item3 * .13,
        survives: 1
      });
      addHalo(court, [0, item3, .5], item3 > 14 ? 1.4 : .7, "#ff3420", .45, {
        fx: "blink",
        phase: item3 * .13,
        survives: 1
      });
    }
  });
}
function buildDistantStacks(court) {
  const value = graniteLayer(court);
  const value2 = goldLayer(court);
  const value3 = court.std("glow");
  for (const [item, item2, item3] of [[-12.6, 10.2, 26], [-6.4, 6.9, 24.5], [9.6, 6.9, 25.5], [14, 10.2, 26.5]]) {
    court.b.group({
      at: [item3, 0, item],
      ry: Math.atan2(-item3, -item)
    }, () => {
      value.box(2, 5, 1.7, {
        at: [0, -2.1, 0],
        color: crownSlate,
        bevel: .05,
        skip: "-y"
      });
      let result = .4;
      for (const [item4, item5] of [[1.42, .34], [1.12, .22], [.84, .14]]) {
        const value4 = item2 * item5;
        value.box(item4, value4, item4 * .8, {
          at: [0, result + value4 / 2, 0],
          color: "#1b2030",
          top: "#232a3e",
          bevel: .04
        });
        value2.box(item4 + .08, .07, item4 * .8 + .08, {
          at: [0, result + value4, 0],
          color: antiqueGold,
          bevel: .015
        });
        for (const item6 of [-1, 1]) {
          value3.box(.03, value4 * .84, .02, {
            at: [item6 * item4 * .32, result + value4 * .5, item4 * .4 + .01],
            color: scaleColor("#ffb347", .35),
            top: scaleColor("#ffcf7a", 1.3),
            ...emergencyGlow
          });
        }
        result += value4;
      }
      const value5 = Math.round(item2 * .42) + 2;
      for (let index = 0; index < value5; index++) {
        value2.lathe([[.1, 0], [.36 - index * .022, .05], [.3 - index * .02, .11], [.1, .15]], {
          at: [0, result + .08 + index * .2, 0],
          sides: 14,
          color: index % 2 ? "#38261a" : "#4c3222"
        });
      }
      result += .08 + value5 * .2;
      value2.cyl(.05, .03, .5, {
        at: [0, result, 0],
        sides: 8,
        color: antiqueGold
      });
      value3.sphere(.13, {
        at: [0, result + .56, 0],
        sides: 10,
        color: scaleColor("#e4eeff", 3.2),
        ...emergencyGlow
      });
      addHalo(court, [0, result + .56, 0], 1.3, "#9fc2ff", .42, {
        survives: 1,
        team: 1
      });
    });
    const distance = Math.hypot(item3, item);
    court.lamps.push({
      at: [item3 - item3 / distance * 1.5, .5, item - item / distance * 1.5],
      color: moltenAmber,
      power: 9,
      range: 9,
      dir: [item3 / distance * .35, 1, item / distance * .35],
      angle: 48,
      bounce: 0
    });
  }
}
function addTeslaCoil(court) {
  const value = graniteLayer(court);
  const value2 = goldLayer(court);
  const value3 = court.std("glow");
  const at = [-28.5, 2.6, -11.5];
  value.lathe([[1.5, -14], [1.15, -7], [.95, -3.6], [1.25, -2.1], [2.3, -1.05], [4.1, -.42], [4.5, -.3], [4.5, 0], [0, 0]], {
    at,
    sides: 48,
    color: "#1a1f2e"
  });
  for (const [item, item2] of [[4.52, -.02], [4.52, -.3], [2.34, -1.02], [1.02, -3.4]]) {
    value2.torus(item, .05, {
      at: [at[0], at[1] + item2, at[2]],
      sides: 56,
      tube: 6,
      color: antiqueGold
    });
  }
  value3.torus(4.53, .028, {
    at: [at[0], at[1] - .16, at[2]],
    sides: 56,
    tube: 4,
    color: scaleColor("#ffc255", 1.7),
    ...emergencyGlow
  });
  for (let index = 0; index < 16; index++) {
    const value4 = index / 16 * Math.PI * 2;
    const apply = (first, second) => [at[0] + Math.sin(value4) * first, at[1] + second, at[2] + Math.cos(value4) * first];
    value2.tube(smoothPath([apply(1.05, -3.3), apply(1.42, -2.1), apply(2.42, -1.12), apply(4.3, -.42)], 8), .04, {
      color: "#7d5c26",
      sides: 5,
      cap: false
    });
    value3.cyl(.075, .05, .055, {
      at: apply(4.18, 0),
      sides: 8,
      color: scaleColor("#ffd27a", 2.4),
      phase: index / 16,
      fx: "chase",
      ...emergencyGlow
    });
  }
  const value5 = court.b.layer("shell", () => court.surface({
    roughness: .16,
    metalness: .35,
    paint: .05
  }), {
    cast: true
  });
  const value6 = court.std("metal");
  const ry = .62;
  court.b.group({
    at,
    ry
  }, () => {
    const items = [[2.15, 1.25, .12, .14], [2, 1.27, .34, .38], [1.6, 1.36, .58, .62], [1, 1.46, .76, .76], [.2, 1.5, .84, .8], [-.6, 1.54, .8, .78], [-1.3, 1.66, .6, .6], [-1.9, 1.82, .36, .34], [-2.6, 1.92, .24, .2], [-5, 2.1, .13, .1]];
    const length = 20;
    const apply2 = (first, second) => Math.sign(first) * Math.pow(Math.abs(first), second);
    const apply3 = (x, y, z = 1) => {
      const [item6, item7, item8, item9] = items[x];
      return [item6, item7 + apply2(Math.sin(y), .82) * item8 * z, apply2(Math.cos(y), .82) * item9 * z];
    };
    value5.loft(items.map((item6, index7) => Array.from({
      length
    }, (first, second) => apply3(index7, second / length * Math.PI * 2))), {
      color: "#1b2132"
    });
    for (let index3 = 0; index3 < items.length - 1; index3++) {
      for (let index4 = 0; index4 < 8; index4++) {
        const value9 = Math.PI * (1.04 + index4 / 8 * .92);
        const value10 = Math.PI * (1.04 + (index4 + 1) / 8 * .92);
        value2.patch(apply3(index3, value9, 1.02), apply3(index3 + 1, value9, 1.02), apply3(index3 + 1, value10, 1.02), apply3(index3, value10, 1.02), {
          color: "#b98630",
          nu: 1,
          nv: 1
        });
      }
    }
    const apply4 = (first, second) => apply3(first, Math.PI * (.05 + second / 8 * .9), 1.022);
    for (let index5 = 1; index5 < 4; index5++) {
      for (let index6 = 0; index6 < 8; index6++) {
        if (index6 !== 3 || index5 > 2) {
          value5.patch(apply4(index5, index6), apply4(index5, index6 + 1), apply4(index5 + 1, index6 + 1), apply4(index5 + 1, index6), {
            color: index6 === 4 || index6 === 3 ? "#232c44" : "#4a6aa6",
            nu: 1,
            nv: 1
          });
        }
      }
    }
    for (const item3 of [-1, 1]) {
      value6.tube(smoothPath([[1.7, .26, item3 * .95], [1.4, .1, item3 * .95], [-1.3, .1, item3 * .95], [-1.7, .16, item3 * .95]], 8), .05, {
        color: "#5b606e",
        sides: 7
      });
      for (const item4 of [.8, -.8]) {
        value6.pipe([item4, .1, item3 * .95], [item4, .85, item3 * .5], .04, {
          color: "#5b606e",
          sides: 6
        });
      }
    }
    value5.prism([[-4.5, 2.05], [-5.15, 2.05], [-5.7, 3.25], [-5.2, 3.25]], .07, {
      color: "#1b2132",
      bevel: .015
    });
    value2.prism([[-4.92, 2.5], [-5.29, 2.5], [-5.56, 3.12], [-5.18, 3.12]], .085, {
      color: antiqueGold
    });
    value5.box(.7, .05, 1.7, {
      at: [-4.1, 2.06, 0],
      color: "#1b2132",
      bevel: .015
    });
    value6.torus(.42, .035, {
      at: [-5.25, 2.5, .1],
      rot: [Math.PI / 2, 0, 0],
      sides: 20,
      tube: 5,
      color: "#5b606e"
    });
    value5.box(1.5, .34, .7, {
      at: [-.35, 2.42, 0],
      color: "#232a3e",
      bevel: .08
    });
    for (const [at3, item5, fx] of [[[-5.6, 3.3, 0], "#ffffff", "blink"], [[.2, 1.3, .84], "#38ff7a", "steady"], [[.2, 1.3, -.84], "#ff3420", "steady"], [[.4, .62, 0], "#ff3420", "blink"]]) {
      value3.sphere(.055, {
        at: at3,
        sides: 7,
        color: scaleColor(item5, 4),
        fx,
        phase: .3,
        survives: 1
      });
      addHalo(court, at3, .7, item5, .4, {
        fx,
        phase: .3,
        survives: 1
      });
    }
  });
  const at2 = [at[0] - .2 * Math.cos(ry), at[1] + 2.6, at[2] + .2 * Math.sin(ry)];
  const value7 = court.part({
    at: at2,
    cast: false
  }, value9 => {
    const value10 = value9.layer("rotor", () => court.surface({
      roughness: .4,
      metalness: .4,
      paint: .1,
      side: DoubleSide
    }), {
      cast: false
    });
    value10.cyl(.075, .06, .42, {
      sides: 8,
      color: "#6a6f7d"
    });
    for (let index3 = 0; index3 < 4; index3++) {
      value9.group({
        at: [0, .38, 0],
        ry: index3 * Math.PI / 2
      }, () => {
        value10.patch([.1, 0, .1], [4.2, -.2, .12], [4.2, -.2, -.1], [.1, 0, -.1], {
          color: "#3c4252",
          nu: 6,
          nv: 1
        });
        value10.patch([4.2, -.2, .12], [5, -.32, .12], [5, -.32, -.1], [4.2, -.2, -.1], {
          color: antiqueGold,
          nu: 1,
          nv: 1
        });
      });
    }
  });
  court.onFrame(value9 => {
    value7.rotation.y = -value9.time * 2.4;
  });
  for (let index2 = 0; index2 < 6; index2++) {
    const value8 = index2 / 6 * Math.PI * 2 + .3;
    court.lamps.push({
      at: [at[0] + Math.sin(value8) * 4.2, at[1] + .15, at[2] + Math.cos(value8) * 4.2],
      color: "#ffcf8a",
      power: 11,
      range: 8,
      dir: [-Math.sin(value8), .42, -Math.cos(value8)],
      angle: 52,
      bounce: 0
    });
  }
}
function addCrownStands(court) {
  const value = graniteLayer(court);
  const value2 = goldLayer(court);
  const value3 = court.std("glow");
  const value4 = terraceEndX - courtEndX;
  for (const item of [-1, 1]) {
    court.b.group({
      at: [item * (courtEndX + value4 / 2), 0, -terraceZ]
    }, () => makeCrownSteps(court, value4, 4, 3));
  }
  value2.box(courtEndX * 2, .06, .1, {
    at: [0, .03, -terraceZ + .02],
    color: antiqueGold,
    bevel: .015,
    seg: 1.2
  });
  for (let index = -courtEndX + .6; index < courtEndX; index += .94) {
    value3.cyl(.05, .035, .05, {
      at: [index, .06, -terraceZ + .02],
      sides: 8,
      color: scaleColor("#ffcf70", 2.6),
      phase: (index + courtEndX) / (courtEndX * 2),
      fx: "chase",
      ...emergencyGlow
    });
  }
  for (const item2 of [-1, 1]) {
    for (const [item3, item4] of [[-8.6, -1.5], [1.5, 7.6]]) {
      court.b.group({
        at: [item2 * 15.85, 0, (item3 + item4) / 2],
        ry: -item2 * Math.PI / 2
      }, () => makeCrownSteps(court, item4 - item3, 3, 1.75));
    }
  }
  const value5 = courtDimensions.boundX + .14;
  const value6 = courtDimensions.boundZ + .2;
  addGlassScreen(court, [-value5, -value6], [value5, -value6], 2.36);
  addGlassScreen(court, [value5, -value6], [value5, value6], 2.3);
  addGlassScreen(court, [-value5, value6], [-value5, -value6], 2.3);
  addGlassScreen(court, [value5, value6], [-value5, value6], .82, true);
  value.box(platformHalfWidth * 2, .4, 13, {
    at: [0, -.21, terraceZ + 6.5],
    color: "#12141e",
    skip: "-y"
  });
  court.b.group({
    at: [0, 0, 18.2],
    ry: Math.PI
  }, () => makeCrownSteps(court, 34, 4, 3));
  for (const item5 of [10.6, 13.7, 16.8]) {
    value2.box(33, .012, item5 === 13.7 ? .16 : .07, {
      at: [0, -.005, item5],
      color: antiqueGold,
      seg: 1.4
    });
  }
  for (let index2 = 0; index2 <= 20; index2++) {
    const value7 = (index2 - 10) * 1.6;
    for (const item6 of [11.1, 16.3]) {
      value3.cyl(.06, .045, .045, {
        at: [value7, -.01, item6],
        sides: 8,
        color: scaleColor("#ffcf70", 2.4),
        phase: index2 / 21,
        fx: "chase",
        ...emergencyGlow
      });
    }
    if (index2 % 5 === 0) {
      court.lamps.push({
        at: [value7, .5, 13.7],
        color: "#ffc877",
        power: 5,
        range: 6,
        dir: [0, -1, 0],
        angle: 75,
        bounce: 0
      });
    }
  }
  for (const item7 of [-1, 1]) {
    court.b.group({
      at: [item7 * 8.6, 0, 13.7]
    }, () => {
      value.box(6.4, .42, .7, {
        at: [0, .21, 0],
        color: crownSlate,
        bevel: .03,
        seg: 1.3
      });
      value2.box(6.46, .03, .76, {
        at: [0, .43, 0],
        color: antiqueGold,
        bevel: .008,
        seg: 1.3
      });
      for (const item8 of [-1, 1]) {
        value3.box(6.2, .02, .012, {
          at: [0, .05, item8 * .356],
          color: scaleColor("#ffbe5e", 1.2),
          ...emergencyGlow
        });
      }
    });
  }
  buildSpire(court);
  buildDistantStacks(court);
  addTeslaCoil(court);
}
const crownSeats = {
  far: value => ({
    kind: "stand",
    a: [value > 0 ? courtEndX + .4 : -terraceEndX + .4, 0, -terraceZ + .42],
    b: [value > 0 ? terraceEndX - .4 : -courtEndX - .4, 0, -terraceZ + .42],
    rows: 4,
    rise: terraceHeightCrown,
    rowGap: terraceDepth
  }),
  end: (x, y, z) => ({
    kind: "stand",
    a: [x * 15.43, 0, y],
    b: [x * 15.43, 0, z],
    rows: 3,
    rise: terraceHeightCrown,
    rowGap: terraceDepth
  }),
  near: {
    kind: "stand",
    a: [-16.4, 0, 17.78],
    b: [16.4, 0, 17.78],
    rows: 4,
    rise: terraceHeightCrown,
    rowGap: terraceDepth
  }
};
const moonDegree = Math.PI / 180;
const moonRadius = 3.2;
// Convert azimuth and elevation in degrees to a unit direction with zero azimuth along negative Z and positive elevation toward positive Y.
const skyVector = (azimuth, elevation) => [Math.sin(azimuth * moonDegree) * Math.cos(elevation * moonDegree), Math.sin(elevation * moonDegree), -Math.cos(azimuth * moonDegree) * Math.cos(elevation * moonDegree)];
const moonCraters = [[-.16, -.62, .77, .085, 1], [-.52, .16, .84, .055, .8], [.44, .52, .73, .045, .7]];
const moonSize = 192;
const moonUvRadius = .49;
function bakeMoon() {
  const data = latticeUniforms.tLattice.value.image.data;
  const apply = (first, second) => data[((first & 255) + (second & 255) * 256) * 2] / 255;
  const apply2 = (x, y, z, w) => {
    const value6 = apply(x, y);
    const value7 = apply(x + 1, y);
    const value8 = apply(x, y + 1);
    return value6 + (value7 - value6) * z + (value8 - value6 + (value6 - value7 - value8 + apply(x + 1, y + 1)) * z) * w;
  };
  const apply3 = value6 => value6 * value6 * (3 - 2 * value6);
  const apply4 = (x, y, z) => {
    const rounded3 = Math.floor(x);
    const rounded4 = Math.floor(y);
    const rounded5 = Math.floor(z);
    const value6 = apply3(x - rounded3);
    const value7 = apply3(y - rounded4);
    const value8 = apply2(rounded3 + 37 * rounded5, rounded4 + 17 * rounded5, value6, value7);
    return value8 + (apply2(rounded3 + 37 * rounded5 + 37, rounded4 + 17 * rounded5 + 17, value6, value7) - value8) * apply3(z - rounded5);
  };
  const apply5 = (x, y, z) => apply4(x, y, z) * .52 + apply4(x * 2.1 + 5, y * 2.1 + 5, z * 2.1 + 5) * .28 + apply4(x * 4.3 + 9, y * 4.3 + 9, z * 4.3 + 9) * .14 + apply4(x * 8.9 + 2, y * 8.9 + 2, z * 8.9 + 2) * .06;
  const items = moonCraters.map(([item2, item3, item4, item5, item6]) => {
    const at = new Vector3(item2, item3, item4).normalize();
    const value6 = new Vector3().crossVectors(at, new Vector3(.2, 1, .1)).normalize();
    return {
      at,
      u: value6,
      v: new Vector3().crossVectors(at, value6),
      r: item5,
      k: item6
    };
  });
  const vector3 = new Vector3();
  const uint16Array = new Uint16Array(moonSize * moonSize * 4);
  for (let index = 0, index2 = 0; index < moonSize; index++) {
    for (let index3 = 0; index3 < moonSize; index3++, index2 += 4) {
      vector3.set(((index3 + .5) / moonSize - .5) / moonUvRadius, ((index + .5) / moonSize - .5) / moonUvRadius, 0);
      const value = vector3.length();
      if (value > 1) {
        vector3.divideScalar(value);
      } else {
        vector3.z = Math.sqrt(1 - value * value);
      }
      const magnitude = Math.sqrt(1 - .94 * Math.min(1, value * value));
      const value2 = vector3.x + (apply4(vector3.x * 3, vector3.y * 3, magnitude * 3) - .5) * .22;
      const value3 = vector3.y + (apply4(vector3.x * 3 + 7, vector3.y * 3 + 7, magnitude * 3 + 7) - .5) * .22;
      const value4 = magnitude - .11;
      let result = 9;
      let result2 = 0;
      for (const item of items) {
        const ratio = Math.acos(Math.min(1, vector3.dot(item.at))) / item.r;
        result = Math.min(result, ratio);
        const value5 = Math.atan2(vector3.dot(item.v), vector3.dot(item.u)) * 4.2 + 9;
        const rounded = Math.floor(value5);
        const rounded2 = Math.floor(item.r * 40);
        result2 += MathUtils.smoothstep(apply2(rounded, rounded2, MathUtils.smootherstep(value5 - rounded, 0, 1), MathUtils.smootherstep(item.r * 40 - rounded2, 0, 1)), .52, .8) * Math.exp(-ratio * .3) * MathUtils.smoothstep(ratio, .9, 1.6) * .75 * item.k;
      }
      uint16Array[index2] = DataUtils.toHalfFloat(apply5(value2 * 1.55 + 2.2, value3 * 1.55 + 6.1, value4 * 1.55 + 1.4) + .1 * vector3.x - .13 * vector3.y);
      uint16Array[index2 + 1] = DataUtils.toHalfFloat(apply5(value2 * 2.7 + 13, value3 * 2.7 + 13, value4 * 2.7 + 13));
      uint16Array[index2 + 2] = DataUtils.toHalfFloat(result);
      uint16Array[index2 + 3] = DataUtils.toHalfFloat(result2);
    }
  }
  const dataTexture = new DataTexture(uint16Array, moonSize, moonSize, RGBAFormat, HalfFloatType);
  dataTexture.magFilter = dataTexture.minFilter = LinearFilter;
  dataTexture.needsUpdate = true;
  return dataTexture;
}
let moonTexture = null;
const getMoon = () => moonTexture ??= bakeMoon();
const moonSampler = {
  get value() {
    return getMoon();
  }
};
const moonGLSL = `
  uniform sampler2D tMoon;
  vec3 moonFace( vec2 q ) {
    float r = length( q ); vec4 m = textureLod( tMoon, q / max( 1.0, r ) * ${moonUvRadius} + 0.5, 0.0 );
    vec3 face = vec3( 0.90, 0.94, 0.98 ) * ( 0.94 + 0.12 * m.y );
    // Highlands, the shores, and the deep seas.
    face = mix( face, vec3( 0.56, 0.65, 0.80 ), smoothstep( 0.500, 0.525, m.x ) );
    face = mix( face, vec3( 0.34, 0.43, 0.63 ), smoothstep( 0.555, 0.580, m.x + ( m.y - 0.5 ) * 0.12 ) );
    // Bright floor and dark rim of a crater, and rays thrown far across the plains.
    face += ( smoothstep( 1.15, 0.85, m.z ) * 0.75 - 0.42 * smoothstep( 0.24, 0.0, abs( m.z - 1.05 ) ) + m.w ) * vec3( 0.30, 0.30, 0.28 );
    face *= 1.0 - 0.22 * smoothstep( 0.45, 1.05, r ) - 0.10 * smoothstep( -0.2, 1.0, q.x - q.y );
    return face + vec3( 0.16, 0.17, 0.19 ) * smoothstep( 0.93, 0.99, r );
  }`;
const moonDirection = {
  value: new Vector3(...skyVector(moonAzimuth, moonElevation))
};
const municipalSky = {
  uniforms: {
    uMoonD: moonDirection,
    tMoon: moonSampler
  },
  head: `uniform vec3 uMoonD; ${moonGLSL}`,
  body: `
    {
      vec3 V = normalize( cameraPosition - vRlWorld ), D = reflect( -V, normalize( mix( vec3( 0.0, 1.0, 0.0 ), fN, 0.35 ) ) ), X = normalize( cross( uMoonD, vec3( 0.0, 1.0, 0.0 ) ) ), Y = cross( X, uMoonD );
      float front = dot( D, uMoonD ); vec2 q = vec2( dot( D, X ), dot( D, Y ) ) / ( max( front, 0.1 ) * ${Math.tan(moonDiameter * moonDegree).toFixed(5)} ); float r = length( q ), soft = 0.035 + fwidth( r );
      if ( front > 0.1 && r < 3.2 ) {
        float open = 1.0;
        #ifdef MOON_MIRROR
          // Is there sky behind this point of the mirror? Sixteen looks under a tent: a soft edge out of a small picture, without noise.
          // The compiler cannot see through the 1 and leaves the loops alone, which it finishes sooner.
          vec4 mc = uMirrorM * vec4( vRlWorld, 1.0 ); ivec2 size = textureSize( tMirrorZ, 0 ); vec2 tp = mc.xy / mc.w * vec2( size ) - 0.5, tf = fract( tp ); ivec2 t0 = ivec2( floor( tp ) ); int one = int( uTime > -1.0 ); open = 0.0;
          for ( int j = -one; j < 3; j++ ) for ( int i = -one; i < 3; i++ ) open += step( 0.999999, texelFetch( tMirrorZ, clamp( t0 + ivec2( i, j ), ivec2( 0 ), size - 1 ), 0 ).r ) * ( 2.0 - abs( float( i ) - tf.x ) ) * ( 2.0 - abs( float( j ) - tf.y ) ) * 0.0625;
        #endif
        float smooth1 = 1.0 - fRough, k = smooth1 * sqrt( smooth1 ) * ( 0.045 + 0.955 * pow( 1.0 - saturate( V.y ), 2.2 ) ) * ( 1.0 - 0.8 * cov ), disc = smoothstep( 1.0 + soft, 1.0 - soft, r );
        vec3 face = moonFace( q );
        fGlow += ( face * face * disc * mix( 0.40, 0.62, uLightsOut ) + vec3( 0.10, 0.14, 0.24 ) * ( 1.0 - disc ) * max( 0.0, exp( -( r - 1.0 ) * 2.1 ) - 0.01 ) ) * k * open;
      }
    }`
};
// Keep the sky moon at 1.5° azimuth and 7.7° elevation, adjust its floor reflection between 7.7° and 28° with the camera and add a dark backdrop to the mirror layer when present.
function addBlackGlass(court) {
  setTimeout(getMoon);
  court.own({
    dispose: () => moonTexture?.dispose()
  });
  const moonUniforms = {
    uDir: {
      value: new Vector3(...skyVector(moonAzimuth, moonElevation))
    },
    uFace: {
      value: 1
    }
  };
  const moonMesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    name: "moon",
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      ...latticeUniforms,
      ...moonUniforms,
      tMoon: moonSampler,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uHaze: {
        value: newColor(crownBlue)
      }
    },
    vertexShader: `
      uniform vec3 uDir; varying vec2 vQ; varying float vEl;
      void main() {
        vec3 X = normalize( cross( uDir, vec3( 0.0, 1.0, 0.0 ) ) ), Y = cross( X, uDir ), d = uDir + ( X * position.x + Y * position.y ) * ${(Math.tan(moonDiameter * moonDegree) * moonRadius).toFixed(5)};
        vQ = position.xy * ${moonRadius.toFixed(1)}; vEl = d.y;
        vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * d, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.999999, p.w );
      }`,
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec2 vQ; varying float vEl; uniform float uTime, uLightsOut, uFace; uniform vec3 uHaze;
      ${moonGLSL}
      void main() {
        float r = length( vQ ), fw = fwidth( r ), disc = smoothstep( 1.0 + fw, 1.0 - fw, r );
        vec3 face = moonFace( vQ );
        // Long veils pass in front of the lower half.
        vec2 v = vec2( vQ.x * 0.55 + uTime * 0.016, vQ.y * 4.6 ); v.y += ( kNoise( vec2( v.x * 1.3, 4.0 ) ) - 0.5 ) * 1.4;
        float veil = smoothstep( 0.50, 0.86, kNoise( v ) * 0.62 + kNoise( v * vec2( 2.3, 2.1 ) + 8.0 ) * 0.38 ) * smoothstep( 0.55, -0.55, vQ.y ) * 0.62;
        face = mix( face, uHaze * 1.1, veil ); face += vec3( 0.34, 0.38, 0.46 ) * veil * smoothstep( 0.35, 0.0, veil ) ;
        // Air: the closer to the horizon the deeper the blue.
        face = mix( face, uHaze * 1.3, 0.38 * smoothstep( 0.075, 0.0, vEl ) );
        float halo = max( 0.0, exp( -( r - 1.0 ) * 2.5 ) - 0.0045 ) * ( 1.0 - disc ) * smoothstep( ${moonRadius.toFixed(1)}, 2.2, r );
        gl_FragColor = vec4( ( face * disc * mix( 0.84, 0.80, uLightsOut ) + vec3( 0.34, 0.43, 0.66 ) * halo * mix( 0.42, 0.26, uLightsOut ) ) * uFace, disc );
      }`
  }));
  moonMesh.name = "moon";
  moonMesh.frustumCulled = false;
  moonMesh.matrixAutoUpdate = false;
  moonMesh.renderOrder = -30;
  moonMesh.onBeforeRender = (x, y, z) => {
    const value = z;
    moonUniforms.uFace.value = value.isPerspectiveCamera && value.aspect === 1 && value.fov === 90 ? .35 : 1;
    moonMesh.material.uniformsNeedUpdate = true;
  };
  court.add(moonMesh, {
    reflect: false
  });
  court.onFrame(value => {
    const point = value.camera.position;
    const value2 = MathUtils.clamp(Math.atan2(point.y, Math.max(4, point.z)), moonElevation * moonDegree, 28 * moonDegree);
    moonDirection.value.set(Math.sin(moonAzimuth * moonDegree) * Math.cos(value2), Math.sin(value2), -Math.cos(moonAzimuth * moonDegree) * Math.cos(value2));
  });
  const floorMirror = court.floor.mirror;
  if (floorMirror) {
    const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      name: "black glass",
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      vertexShader: "void main() { gl_Position = vec4( position.xy, 0.999999, 1.0 ); }",
      fragmentShader: "void main() { gl_FragColor = vec4( 0.0, 0.0, 0.002, 0.66 ); }"
    }));
    mesh.name = "black glass";
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = -40;
    mesh.layers.set(1);
    floorMirror.camera.layers.enable(1);
    court.add(mesh);
  }
}
const ringRadiusX = 17.8;
const ringRadiusZ = 13.4;
const crownRingHeight = 3.62;
const ringPitch = .315;
const ringBandHeight = 1.06;
const messageRepeats = 6;
const pixelRows = 24;
const ringSeconds = 20;
const ringY = height => crownRingHeight + ringPitch * (height + ringRadiusZ);
// Use 2,880 chords to space samples by horizontal arc length on the tilted ellipse and return each 3D position, cumulative distance and outward direction including the closing seam.
function buildOval(court) {
  const ellipsePointXZ = value6 => {
    const value7 = value6 / 2880 * Math.PI * 2;
    return [-Math.sin(value7) * ringRadiusX, Math.cos(value7) * ringRadiusZ];
  };
  const cumulativeLengths = [0];
  for (let index = 1; index <= 2880; index++) {
    const value = ellipsePointXZ(index - 1);
    const value2 = ellipsePointXZ(index);
    cumulativeLengths.push(cumulativeLengths[index - 1] + Math.hypot(value2[0] - value[0], value2[1] - value[1]));
  }
  const perimeter = cumulativeLengths[2880];
  const samples = [];
  let chordIndex = 0;
  for (let index2 = 0; index2 <= court; index2++) {
    const value3 = index2 / court * perimeter;
    for (; chordIndex < 2879 && cumulativeLengths[chordIndex + 1] < value3;) {
      chordIndex++;
    }
    const value4 = chordIndex + (value3 - cumulativeLengths[chordIndex]) / (cumulativeLengths[chordIndex + 1] - cumulativeLengths[chordIndex]);
    const value5 = ellipsePointXZ(value4);
    const items = [value5[0] / (ringRadiusX * ringRadiusX), value5[1] / (ringRadiusZ * ringRadiusZ)];
    const distance = Math.hypot(items[0], items[1]);
    samples.push({
      p: [value5[0], ringY(value5[1]), value5[1]],
      s: value3,
      out: [items[0] / distance, items[1] / distance]
    });
  }
  return samples;
}
// Wrap six repeats around the floating LED ring, refresh the score texture on score or name changes, show a clock bar scaled to 20 seconds and wipe back to the score when a message expires.
function buildRingDisplay(court) {
  const messageAtlas = new CanvasTexture(document.createElement("canvas"));
  const scoreTexture = new CanvasTexture(document.createElement("canvas"));
  for (const [item, item2] of [[messageAtlas, ribbonHeight * powerMessages.length], [scoreTexture, ribbonHeight]]) {
    item.image.width = ribbonWidth;
    item.image.height = item2;
    item.colorSpace = SRGBColorSpace;
    item.wrapS = RepeatWrapping;
    item.anisotropy = 8;
    court.own(item);
  }
  paintMessages(messageAtlas.image.getContext("2d"));
  const scoreContext = scoreTexture.image.getContext("2d");
  const ringUniforms = {
    tWords: {
      value: messageAtlas
    },
    tScore: {
      value: scoreTexture
    },
    uShow: {
      value: new Vector3(-1, -1, 0)
    },
    uClock: {
      value: 1
    },
    uFlash: {
      value: 0
    }
  };
  const ringSamples = buildOval(192);
  const perimeter = ringSamples[ringSamples.length - 1].s;
  const positions = [];
  const uvs = [];
  const indices = [];
  ringSamples.forEach((item3, index) => {
    for (const item4 of [0, ringBandHeight]) {
      positions.push(item3.p[0] - item3.out[0] * .09, item3.p[1] + item4, item3.p[2] - item3.out[1] * .09);
      uvs.push(item3.s / perimeter * messageRepeats, item4 / ringBandHeight);
    }
    if (index) {
      const value = index * 2;
      indices.push(value - 2, value, value + 1, value - 2, value + 1, value - 1);
    }
  });
  const ledGeometry = new BufferGeometry();
  ledGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  ledGeometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  ledGeometry.setIndex(indices);
  const ledMaterial = makeGlowMaterial({
    fx: false,
    color: "#ffffff",
    side: DoubleSide
  });
  ledMaterial.defines = {
    ...ledMaterial.defines,
    USE_UV: ""
  };
  modifyShader(ledMaterial, "crown-ring", material => {
    Object.assign(material.uniforms, ringUniforms, {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsColor: sharedSceneUniforms.uLightsColor
    });
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", `
        #define K_LATTICE
        ${latticeNoiseGLSL}
        uniform sampler2D tWords, tScore; uniform vec3 uShow, uLightsColor; uniform float uClock, uFlash, uTime;
        vec3 tape( float row, vec2 uv, vec2 dx, vec2 dy ) {
          vec2 k = vec2( 1.0, ${(1 / powerMessages.length).toFixed(5)} ); vec3 now = textureGrad( tScore, uv, dx, dy ).rgb, said = textureGrad( tWords, vec2( uv.x, ( clamp( uv.y, 0.02, 0.98 ) + ${(powerMessages.length - 1).toFixed(1)} - row ) * k.y ), dx * k, dy * k ).rgb;
          return row < 0.0 ? now : said;
        }`)).replace(...appendChunk("color_fragment", `
        {
          vec2 q = vUv; q.x += uTime * 0.0075; vec2 dx = dFdx( q ), dy = dFdy( q );
          vec2 cell = vec2( ${(pixelRows * (perimeter / messageRepeats / ringBandHeight)).toFixed(3)}, ${pixelRows.toFixed(1)} ), cq = q * cell, fw = fwidth( cq ); float near = 1.0 - smoothstep( 0.35, 0.8, max( fw.x, fw.y ) );
          vec2 sq = mix( q, ( floor( cq ) + 0.5 ) / cell, near );
          // The next message pushes the old one out, a column of light in front.
          float s = fract( q.x * 2.0 ), gate = uShow.z * 1.16 - 0.08, front = smoothstep( 0.05, 0.0, abs( s - gate ) ) * step( 0.001, uShow.z ) * step( uShow.z, 0.999 );
          vec3 ink = tape( s < gate ? uShow.y : uShow.x, sq, dx, dy ), word = ink;
          vec2 dq = fract( cq ) - 0.5; float dot1 = mix( 0.62, smoothstep( 0.47, 0.32, length( dq ) ) * 1.18, near );
          float lum = max( ink.r, max( ink.g, ink.b ) );
          ink = mix( ink, uLightsColor * lum, uLightsOut ); ink += mix( vec3( 1.0, 0.86, 0.55 ), uLightsColor, uLightsOut ) * front * 1.1;
          // Shot clock: the lowest line of LEDs burns down, red at the end.
          float run = abs( fract( q.x - uTime * 0.0075 ) * 2.0 - 1.0 ), bar = step( floor( cq.y ), 0.5 ) * step( run, uClock );
          ink = mix( ink, mix( vec3( 1.0, 0.72, 0.22 ), vec3( 1.0, 0.10, 0.05 ), smoothstep( 0.27, 0.22, uClock ) ) * 0.8, bar * ( 1.0 - uLightsOut ) );
          ink *= 1.0 + 0.7 * uFlash;
          diffuseColor.rgb = ink * dot1 * 1.45 + vec3( 0.0035, 0.004, 0.007 );
        }`));
  });
  const ledMesh = new Mesh(ledGeometry, ledMaterial);
  ledMesh.name = "ring:led";
  ledMesh.frustumCulled = false;
  const ringGroup = court.part({
    at: [0, 0, 0],
    cast: false,
    reflect: false
  }, value => {
    const value2 = value.layer("ring-metal", () => modifyShader(court.surface({
      roughness: .34,
      metalness: .7,
      paint: .2
    }), "ring-lit", value6 => {
      value6.fragmentShader = value6.fragmentShader.replace(...prependChunk("opaque_fragment", "outgoingLight += mix( diffuseColor.rgb * vec3( 0.34, 0.27, 0.17 ), max( diffuseColor.r, diffuseColor.b ) * uLightsColor * 0.20, uLightsOut );"));
    }), {
      cast: false,
      whole: true,
      seg: 9
    });
    const value3 = court.std("glow");
    const items = ringSamples.filter((item8, index2) => index2 % 2 === 0).slice(0, -1);
    const apply = (first, second) => items.map(item8 => [item8.p[0] + item8.out[0] * second, item8.p[1] + first, item8.p[2] + item8.out[1] * second]);
    value2.tube(apply(ringBandHeight + .05, 0), .075, {
      closed: true,
      sides: 6,
      color: antiqueGold
    });
    value2.tube(apply(-.06, 0), .1, {
      closed: true,
      sides: 6,
      color: antiqueGold
    });
    for (let index = 0; index < items.length; index++) {
      const item3 = items[index];
      const item4 = items[(index + 1) % items.length];
      const apply2 = (first, second) => [first.p[0] + first.out[0] * .07, first.p[1] + second, first.p[2] + first.out[1] * .07];
      value2.patch(apply2(item4, 0), apply2(item3, 0), apply2(item3, ringBandHeight), apply2(item4, ringBandHeight), {
        color: index % 2 ? crownBlack : "#11131d",
        nu: 1,
        nv: 1
      });
    }
    const options = {
      survives: 1.15,
      team: 1
    };
    value3.tube(apply(ringBandHeight * .5, .1), .02, {
      closed: true,
      sides: 4,
      color: scaleColor(electricGold, 1.5),
      seg: 99,
      ...options
    });
    const value4 = 36;
    for (const [item5, item6] of buildOval(value4).slice(0, -1).entries()) {
      const matches = item5 % 2 === 1;
      const value5 = matches ? 1.55 : .72;
      const angle = Math.atan2(item6.out[0], item6.out[1]);
      value.group({
        at: [item6.p[0], item6.p[1] + ringBandHeight + .08, item6.p[2]],
        rot: [.12, angle, 0]
      }, () => {
        const value6 = matches ? .17 : .13;
        value2.prism([[-value6 * .55, 0], [value6 * .55, 0], [value6, value5 * .3], [0, value5], [-value6, value5 * .3]], .05, {
          color: antiqueGold,
          bevel: .012
        });
        value3.prism([[-.014, value5 * .12], [.014, value5 * .12], [.02, value5 * .34], [0, value5 * .86], [-.02, value5 * .34]], .062, {
          color: scaleColor("#ffdf94", matches ? 2.2 : 1.2),
          phase: item5 / value4,
          ...options
        });
        value3.sphere(matches ? .062 : .04, {
          at: [0, value5 + .02, 0],
          sides: 8,
          color: scaleColor("#fff2cf", matches ? 4.2 : 2.4),
          phase: item5 / value4,
          ...options
        });
        if (matches) {
          addHalo(court, [0, value5 + .02, 0], .55, "#ffd27a", .42, {
            survives: 1,
            team: 1,
            core: .35
          });
        }
      });
    }
    for (const item7 of buildOval(8).slice(0, -1)) {
      const ry = Math.atan2(item7.out[0], item7.out[1]);
      value.group({
        at: [item7.p[0], item7.p[1] - .42, item7.p[2]],
        ry
      }, () => {
        value2.lathe([[.42, -.12], [.5, -.1], [.53, .06], [.47, .13], [.41, .1], [.42, -.12]], {
          sides: 20,
          color: "#20222e"
        });
        for (const item8 of [0, 1, 2]) {
          value2.box(.86, .03, .07, {
            ry: item8 * Math.PI / 3,
            color: "#14151c"
          });
        }
        value2.sphere(.09, {
          sides: 8,
          color: antiqueGold
        });
        value2.pipe([-.3, .12, 0], [-.16, .38, 0], .03, {
          color: antiqueGold,
          sides: 5
        });
        value2.pipe([.3, .12, 0], [.16, .38, 0], .03, {
          color: antiqueGold,
          sides: 5
        });
        value3.torus(.44, .022, {
          at: [0, -.13, 0],
          sides: 24,
          tube: 5,
          color: scaleColor("#8fc0ff", 2.2),
          survives: .9,
          team: 1
        });
        addHalo(court, [0, -.2, 0], .9, "#7fb2ff", .28, {
          survives: .8,
          team: 1,
          core: 0
        });
      });
    }
  });
  ringGroup.add(ledMesh);
  const lastDrawnScore = {
    a: -1,
    b: -1,
    home: "",
    away: ""
  };
  let messageSecondsLeft = 0;
  let messageRow = -1;
  const rowTransition = ringUniforms.uShow.value;
  const startWipe = value => {
    if (rowTransition.z > 0) {
      rowTransition.x = rowTransition.y;
    }
    rowTransition.y = value;
    rowTransition.z = 1e-4;
  };
  return {
    say(message, durationSeconds) {
      messageRow = powerMessages.indexOf(message);
      messageSecondsLeft = durationSeconds;
      ringUniforms.uFlash.value = 1;
      startWipe(messageRow);
    },
    update(frame) {
      if (frame.score[0] !== lastDrawnScore.a || frame.score[1] !== lastDrawnScore.b || frame.names[0] !== lastDrawnScore.home || frame.names[1] !== lastDrawnScore.away) {
        lastDrawnScore.a = frame.score[0];
        lastDrawnScore.b = frame.score[1];
        lastDrawnScore.home = frame.names[0];
        lastDrawnScore.away = frame.names[1];
        paintRibbonScore(scoreContext, frame.score, frame.names, frame.colors);
        scoreTexture.needsUpdate = true;
        ringUniforms.uFlash.value = 1;
      }
      ringUniforms.uFlash.value = Math.max(0, ringUniforms.uFlash.value - frame.dt * 1.1);
      ringUniforms.uClock.value = MathUtils.clamp(frame.shotClock / ringSeconds, 0, 1);
      if (rowTransition.z > 0) {
        rowTransition.z = Math.min(1, rowTransition.z + frame.dt * 1.7);
        if (rowTransition.z >= 1) {
          rowTransition.x = rowTransition.y;
          rowTransition.z = 0;
        }
      }
      if (messageSecondsLeft > 0) {
        messageSecondsLeft -= frame.dt;
        if (messageSecondsLeft <= 0) {
          startWipe(-1);
        }
      }
      ringGroup.position.y = Math.sin(frame.time * .55) * .07;
      ringGroup.rotation.set(Math.sin(frame.time * .37) * .0022, 0, Math.sin(frame.time * .29 + 1) * .0026);
    }
  };
}
// Reveal the seeded star field as the shared blackout rises above 0.001, scaling the star count by density and adding the galaxy band at nonzero detail.
function addGalaxy(court, uniforms) {
  const galaxyStartDirection = new Vector3(...skyVector(37, 0)).normalize();
  const galaxyPlaneNormal = new Vector3().crossVectors(galaxyStartDirection, new Vector3(...skyVector(8, 34))).normalize();
  const galaxyTangent = new Vector3().crossVectors(galaxyPlaneNormal, galaxyStartDirection).normalize();
  const sampleGalaxyDirection = (first, second) => new Vector3().addScaledVector(galaxyStartDirection, Math.cos(first)).addScaledVector(galaxyTangent, Math.sin(first)).addScaledVector(galaxyPlaneNormal, second).normalize();
  const starUniforms = {
    ...latticeUniforms,
    uBlack: uniforms,
    uTime: sharedSceneUniforms.uTime,
    uResolution: sharedSceneUniforms.uResolution
  };
  const starGroup = new Group();
  starGroup.name = "stars";
  const addStarMesh = (x, entry, renderOrder) => {
    const mesh = new Mesh(x, entry);
    mesh.name = entry.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = renderOrder;
    starGroup.add(mesh);
  };
  if (court.quality.detail) {
    const items = [];
    const items2 = [];
    const items3 = [];
    for (let index = 0; index <= 48; index++) {
      const value = -.12 + index / 48 * 3.4;
      for (const item of [-1, 1]) {
        items.push(...sampleGalaxyDirection(value, item * .42).toArray());
        items2.push(value, item);
      }
      if (index < 48) {
        items3.push(index * 2, index * 2 + 2, index * 2 + 3, index * 2, index * 2 + 3, index * 2 + 1);
      }
    }
    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute("position", new Float32BufferAttribute(items, 3));
    bufferGeometry.setAttribute("aQ", new Float32BufferAttribute(items2, 2));
    bufferGeometry.setIndex(items3);
    addStarMesh(bufferGeometry, new ShaderMaterial({
      name: "galaxy",
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      uniforms: starUniforms,
      vertexShader: "attribute vec2 aQ; varying vec2 vQ; varying float vUp; void main() { vQ = aQ; vUp = position.y; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.999999, p.w ); }",
      fragmentShader: `
        #define K_LATTICE
        ${latticeNoiseGLSL}
        varying vec2 vQ; varying float vUp; uniform float uBlack;
        void main() {
          vec2 p = vec2( vQ.x * 8.0, vQ.y * 3.4 ); p += ( vec2( kNoise( p * 1.3 ), kNoise( p * 1.3 + 30.0 ) ) - 0.5 ) * 0.5;
          float n = kFbm( p * 1.1 ), m = kFbm( p * 2.6 + 7.0 ), s = vQ.y + ( n - 0.5 ) * 0.5, body = exp( -s * s * 9.0 ), core = exp( -s * s * 60.0 );
          // A dark lane splits the bright middle.
          float lane = smoothstep( 0.40, 0.80, m + 0.22 * exp( -( s - 0.05 ) * ( s - 0.05 ) * 60.0 ) );
          vec3 col = ( vec3( 0.09, 0.16, 0.36 ) * body * ( 0.5 + 1.0 * n ) + vec3( 0.30, 0.32, 0.40 ) * core * ( 0.4 + 0.8 * m ) ) * ( 1.0 - 0.72 * lane * body );
          gl_FragColor = vec4( col * smoothstep( 1.0, 0.55, abs( vQ.y ) ) * smoothstep( 0.0, 0.16, vUp ) * smoothstep( 0.45, 1.0, uBlack ) * 0.62, 1.0 );
        }`
    }), -35);
  }
  const starRandom = new SeededRandom("crown:stars");
  const starCount = Math.round(2600 * court.quality.density);
  const starData = [];
  const direction = new Vector3();
  for (; starData.length < starCount * 6;) {
    if (starRandom.chance(.55)) {
      direction.copy(sampleGalaxyDirection(starRandom.range(-.1, 3.25), starRandom.gauss() * .16));
    } else {
      direction.set(starRandom.gauss(), Math.abs(starRandom.gauss()), starRandom.gauss()).normalize();
    }
    if (!(direction.y < .04)) {
      starData.push(direction.x, direction.y, direction.z, Math.pow(starRandom.next(), 3.6), starRandom.next(), starRandom.next());
    }
  }
  const starGeometry = new InstancedBufferGeometry();
  starGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  starGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const starBuffer = new InstancedInterleavedBuffer(new Float32Array(starData), 6);
  starGeometry.setAttribute("aDir", new InterleavedBufferAttribute(starBuffer, 3, 0));
  starGeometry.setAttribute("aKind", new InterleavedBufferAttribute(starBuffer, 3, 3));
  starGeometry.instanceCount = starData.length / 6;
  addStarMesh(starGeometry, new ShaderMaterial({
    name: "more stars",
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: AdditiveBlending,
    uniforms: starUniforms,
    vertexShader: `attribute vec3 aDir, aKind; varying vec2 vQ; varying vec3 vK; uniform float uBlack, uTime; uniform vec2 uResolution;
      void main() {
        // They come out one by one, the bright ones first.
        float on = smoothstep( 0.0, 0.18, uBlack - ( 1.0 - aKind.x ) * 0.55 - aKind.y * 0.25 ), tw = 0.75 + 0.25 * sin( uTime * ( 1.5 + 2.5 * aKind.y ) + aKind.z * 60.0 );
        vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * aDir, 1.0 ); float px = ( 1.5 + 2.6 * aKind.x ) * max( 0.75, uResolution.y / 1080.0 );
        p.xy += position.xy * px * 2.0 / uResolution * p.w; gl_Position = vec4( p.xy, p.w * 0.999999, p.w ); vQ = position.xy;
        vK = mix( vec3( 0.72, 0.84, 1.0 ), vec3( 1.0, 0.86, 0.66 ), step( 0.75, aKind.z ) ) * on * tw * ( 0.7 + 2.4 * aKind.x ) * smoothstep( 0.02, 0.14, aDir.y );
      }`,
    fragmentShader: "varying vec2 vQ; varying vec3 vK; void main() { float d = max( 0.0, 1.0 - length( vQ ) ); gl_FragColor = vec4( vK * d * ( 0.6 + d ), 1.0 ); }"
  }), -34);
  const container = new Group();
  container.add(starGroup);
  court.add(container, {
    reflect: false
  });
  court.onFrame(() => {
    starGroup.visible = uniforms.value > .001;
  });
}
const swarmWidth = 17;
const swarmHeight = 9.6;
const droneFan = .76;
const droneShiftSeconds = 1.7;
const swarmDepth = 60;
const swarmAltitude = 14.1;
const swarmClearance = .255;
const swarmOffset = .27;
const swarmApproach = 11;
const droneCount = 340;
// Blend 340 drones into each queued formation over 1.7 seconds, hold the final formation until replaced and bring the display's target distance from 60 metres to 11 during coronation.
function addDrones(court) {
  const droneRandom = new SeededRandom("crown:drones");
  const gold = newColor(electricGold);
  const warmWhite = newColor("#fff0c8");
  const iceBlue = newColor("#cfe2ff");
  const teamColors = [newColor(teamLights.hot), newColor(teamLights.cold)];
  const glyphCanvas = document.createElement("canvas");
  const pixelsPerUnit = 12;
  glyphCanvas.width = swarmWidth * pixelsPerUnit;
  glyphCanvas.height = swarmHeight * pixelsPerUnit;
  const glyphContext = glyphCanvas.getContext("2d", {
    willReadFrequently: true
  });
  const sampleGlyphPoints = (callback, second) => {
    glyphContext.setTransform(1, 0, 0, 1, 0, 0);
    glyphContext.clearRect(0, 0, glyphCanvas.width, glyphCanvas.height);
    glyphContext.setTransform(pixelsPerUnit, 0, 0, pixelsPerUnit, glyphCanvas.width / 2, glyphCanvas.height / 2);
    glyphContext.fillStyle = glyphContext.strokeStyle = "#fff";
    callback(glyphContext);
    const values = glyphContext.getImageData(0, 0, glyphCanvas.width, glyphCanvas.height).data;
    const apply = (first, second2) => {
      const rounded3 = Math.round((first + swarmWidth / 2) * pixelsPerUnit);
      const rounded4 = Math.round((second2 + swarmHeight / 2) * pixelsPerUnit);
      return rounded3 >= 0 && rounded4 >= 0 && rounded3 < glyphCanvas.width && rounded4 < glyphCanvas.height && values[(rounded3 + rounded4 * glyphCanvas.width) * 4 + 3] > 110;
    };
    const apply2 = value17 => {
      const items2 = [];
      for (let index11 = 0, index12 = -swarmHeight / 2; index12 <= swarmHeight / 2; index12 += value17 * .866, index11++) {
        for (let index13 = -swarmWidth / 2 + index11 % 2 * value17 * .5; index13 <= swarmWidth / 2; index13 += value17) {
          if (apply(index13, index12)) {
            items2.push(index13, -index12);
          }
        }
      }
      return items2;
    };
    let result2 = 0;
    for (let index8 = 3; index8 < values.length; index8 += 4) {
      if (values[index8] > 110) {
        result2++;
      }
    }
    const magnitude2 = Math.sqrt(result2 / (pixelsPerUnit * pixelsPerUnit * second * .866));
    let result3 = magnitude2 * .75;
    let result4 = magnitude2 * 1.15;
    let values2 = apply2(result3);
    for (let index9 = 0; index9 < 8; index9++) {
      const ratio2 = (result3 + result4) / 2;
      const values3 = apply2(ratio2);
      if (values3.length / 2 >= second) {
        result3 = ratio2;
        values2 = values3;
      } else {
        result4 = ratio2;
      }
    }
    const ratio3 = values2.length / 2;
    const items = [];
    for (let index10 = 0; index10 < second; index10++) {
      const value16 = Math.floor(index10 * ratio3 / second) * 2;
      items.push(values2[value16] ?? 0, values2[value16 + 1] ?? 0);
    }
    return items;
  };
  const createFormation = () => ({
    at: new Float32Array(droneCount * 3),
    ink: new Float32Array(droneCount * 3),
    spin: false
  });
  const setDrone = (value16, value17, value18, value19, value20, color, value21 = 1) => {
    value16.at[value17 * 3] = value18;
    value16.at[value17 * 3 + 1] = value19;
    value16.at[value17 * 3 + 2] = value20;
    value16.ink[value17 * 3] = color.r * value21;
    value16.ink[value17 * 3 + 1] = color.g * value21;
    value16.ink[value17 * 3 + 2] = color.b * value21;
  };
  const crownFormation = createFormation();
  crownFormation.spin = true;
  {
    const rounded = Math.floor(droneCount * .17);
    const value = 4;
    let result = 0;
    const value2 = 5.2;
    for (const item of [-3.1, -1.9]) {
      for (let index = 0; index < rounded; index++) {
        const value3 = index / rounded * Math.PI * 2;
        setDrone(crownFormation, result++, Math.sin(value3) * value2, item, Math.cos(value3) * value2, gold, .9);
      }
    }
    const rounded2 = Math.floor((droneCount - result - 9 * value) / 18);
    for (let index2 = 0; index2 < 9; index2++) {
      const value4 = index2 / 9 * Math.PI * 2;
      const value5 = index2 % 3 === 0 ? 4 : 2.7;
      for (const item2 of [-1, 1]) {
        for (let index3 = 0; index3 < rounded2; index3++) {
          const ratio = (index3 + .5) / rounded2;
          const value6 = value4 + item2 * (1 - ratio) * Math.PI / 9;
          const value7 = value2 + ratio * .9;
          setDrone(crownFormation, result++, Math.sin(value6) * value7, -1.5 + ratio * value5, Math.cos(value6) * value7, gold);
        }
      }
      for (let index4 = 0; index4 < value; index4++) {
        const value8 = index4 / value * Math.PI * 2;
        const value9 = value2 + 1;
        setDrone(crownFormation, result++, Math.sin(value4) * value9 + Math.cos(value8) * .22, -1.2 + value5 + Math.sin(value8) * .22, Math.cos(value4) * value9, warmWhite, 1.5);
      }
    }
    for (; result < droneCount;) {
      const value10 = droneRandom.next() * 6.283;
      setDrone(crownFormation, result++, Math.sin(value10) * value2, -2.5, Math.cos(value10) * value2, gold, .8);
    }
  }
  const boltFormation = createFormation();
  {
    const value11 = sampleGlyphPoints(value16 => {
      paintCrownShape(value16, boltPath, 0, 0, swarmHeight * .5);
      value16.fill();
    }, droneCount);
    for (let index5 = 0; index5 < droneCount; index5++) {
      setDrone(boltFormation, index5, value11[index5 * 2] * 1.15, value11[index5 * 2 + 1], 0, index5 % 7 ? gold : warmWhite, 1.1);
    }
  }
  const burstFormation = createFormation();
  for (let index6 = 0; index6 < droneCount; index6++) {
    const value12 = 1 - 2 * (index6 + .5) / droneCount;
    const magnitude = Math.sqrt(1 - value12 * value12);
    const value13 = index6 * 2.39996;
    const value14 = index6 % 3 === 0 ? 1 : .72;
    setDrone(burstFormation, index6, Math.cos(value13) * magnitude * 9.5 * value14, value12 * 5.6 * value14, Math.sin(value13) * magnitude * 9.5 * value14, index6 % 3 ? gold : iceBlue, 1.1);
  }
  const ringFormation = createFormation();
  {
    const value15 = sampleGlyphPoints(drawing => {
      drawing.lineWidth = 1.15;
      drawing.beginPath();
      drawing.arc(0, 0, swarmHeight * .42, 0, 7);
      drawing.stroke();
      drawing.beginPath();
      drawing.moveTo(-swarmHeight * .29, swarmHeight * .29);
      drawing.lineTo(swarmHeight * .29, -swarmHeight * .29);
      drawing.stroke();
    }, droneCount);
    for (let index7 = 0; index7 < droneCount; index7++) {
      setDrone(ringFormation, index7, value15[index7 * 2], value15[index7 * 2 + 1], 0, index7 % 5 ? iceBlue : warmWhite, 1.1);
    }
  }
  const dronesPerGlyph = Math.floor(droneCount * .19);
  const digitPoints = Array.from({
    length: 10
  }, (first, second) => sampleGlyphPoints(value16 => environmentPaintText(value16, String(second), 0, 0, 3.7, 6.3, {
    weight: 800,
    width: "normal",
    color: "#fff"
  }), dronesPerGlyph));
  const plusPoints = sampleGlyphPoints(value16 => {
    value16.fillRect(-1.5, -.42, 3, .84);
    value16.fillRect(-.42, -1.5, .84, 3);
  }, dronesPerGlyph);
  const crownPoints = sampleGlyphPoints(value16 => {
    paintCrownShape(value16, crownPath, 0, 0, 1.7);
    value16.fill();
  }, dronesPerGlyph);
  const dashPoints = sampleGlyphPoints(value16 => value16.fillRect(-.75, -.4, 1.5, .8), 10);
  const textFormation = createFormation();
  const arrangeGlyphs = value16 => {
    let result2 = 0;
    for (const [item4, item5, item6] of value16) {
      for (let index8 = 0; index8 < item4.length / 2 && result2 < droneCount; index8++) {
        setDrone(textFormation, result2++, item5 + item4[index8 * 2], item4[index8 * 2 + 1], 0, item6, 1.15);
      }
    }
    const value17 = droneCount - result2;
    for (let index9 = 0; index9 < value17; index9++) {
      const value18 = index9 % 2;
      const value19 = Math.ceil(value17 / 2);
      setDrone(textFormation, result2++, (((index9 >> 1) + .5) / value19 - .5) * swarmWidth, value18 ? 4.35 : -4.35, 0, gold, .8);
    }
  };
  let lastBasket = {
    n: 2,
    team: 0
  };
  const scores = [0, 0];
  const arrangeScore = () => {
    const items = [];
    scores.forEach((item4, index8) => {
      const matches = item4 > 9;
      const value16 = index8 ? 5 : -5;
      const minValue = Math.min(99, item4);
      if (matches) {
        items.push([digitPoints[Math.floor(minValue / 10)], value16 - 1.85, teamColors[index8]], [digitPoints[minValue % 10], value16 + 1.85, teamColors[index8]]);
      } else {
        items.push([digitPoints[minValue], value16, teamColors[index8]]);
      }
    });
    items.push([dashPoints, 0, warmWhite]);
    arrangeGlyphs(items);
  };
  const arrangePoints = () => arrangeGlyphs([[plusPoints, -3.6, teamColors[lastBasket.team]], [digitPoints[lastBasket.n % 10], .9, teamColors[lastBasket.team]], [crownPoints, 5.6, warmWhite]]);
  const droneGeometry = new InstancedBufferGeometry();
  droneGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  droneGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const addDynamicAttribute = (x, y, z) => {
    const value16 = new InstancedBufferAttribute(y, z).setUsage(DynamicDrawUsage);
    droneGeometry.setAttribute(x, value16);
    return value16;
  };
  const fromPositions = addDynamicAttribute("aFrom", crownFormation.at.slice(), 3);
  const toPositions = addDynamicAttribute("aTo", crownFormation.at.slice(), 3);
  const fromColors = addDynamicAttribute("aInkA", crownFormation.ink.slice(), 3);
  const toColors = addDynamicAttribute("aInkB", crownFormation.ink.slice(), 3);
  const droneSeeds = Float32Array.from({
    length: droneCount
  }, () => droneRandom.next());
  droneGeometry.setAttribute("aSeed", new InstancedBufferAttribute(droneSeeds, 1));
  droneGeometry.instanceCount = droneCount;
  const droneUniforms = {
    uMid: {
      value: new Vector3(0, swarmAltitude, -swarmDepth)
    },
    uK: {
      value: 1
    },
    uSpin: {
      value: new Vector2(0, 0)
    },
    uGain: {
      value: 1
    },
    uNear: {
      value: 1
    },
    uGlass: {
      value: 0
    }
  };
  const getDroneProgress = (first, second) => MathUtils.smoothstep(first, second * .38, second * .38 + .62);
  const {
    uMirrorM: mirrorMatrixUniform,
    tMirrorZ: mirrorDepthUniform
  } = court.floor.uniforms;
  const createDroneMaterial = value16 => new ShaderMaterial({
    name: value16 ? "drones in the glass" : "drones",
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: AdditiveBlending,
    defines: {
      ...(value16 && {
        GLASS: ""
      }),
      ...(value16 && court.floor.mirror && {
        MIRROR: ""
      })
    },
    uniforms: {
      ...droneUniforms,
      uMirrorM: mirrorMatrixUniform,
      tMirrorZ: mirrorDepthUniform,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uResolution: sharedSceneUniforms.uResolution
    },
    vertexShader: `
      attribute vec3 aFrom, aTo, aInkA, aInkB; attribute float aSeed; varying vec2 vQ; varying vec3 vInk, vAt;
      uniform vec3 uMid, uLightsColor; uniform float uK, uTime, uLightsOut, uGain, uNear, uGlass; uniform vec2 uSpin, uResolution;
      vec3 turn( vec3 p, float a ) { float s = sin( a ), c = cos( a ); return vec3( p.x * c + p.z * s, p.y, p.z * c - p.x * s ); }
      void main() {
        float w = smoothstep( aSeed * 0.38, aSeed * 0.38 + 0.62, uK ), arc = w * ( 1.0 - w ) * 4.0;
        vec3 a = turn( aFrom, uSpin.x ), b = turn( aTo, uSpin.y ), p = mix( a, b, w );
        // Everybody takes a curve, half of them the other way around, so paths never look like lines on a ruler.
        float s = aSeed > 0.5 ? 1.0 : -1.0; p += arc * vec3( s * ( b.y - a.y ) * 0.28, s * ( a.x - b.x ) * 0.20, 1.6 * sin( aSeed * 40.0 ) );
        p += vec3( sin( uTime * 1.1 + aSeed * 60.0 ), sin( uTime * 1.4 + aSeed * 90.0 ), 0.0 ) * 0.07;
        // Pictures always face the camera.
        vec3 d = normalize( vec3( cameraPosition.x - uMid.x, 0.0, cameraPosition.z - uMid.z ) ), X = vec3( d.z, 0.0, -d.x ), wp = uMid + ( X * p.x + vec3( 0.0, p.y, 0.0 ) + d * p.z ) * ${droneFan.toFixed(2)} * uNear;
        #ifdef GLASS
          wp.y = -wp.y;
        #endif
        vec4 v = viewMatrix * vec4( wp, 1.0 ), q = projectionMatrix * v;
        // Never thinner than two pixels: small lights must not blink as they move.
        float r = max( 0.27 * uNear, 2.6 * q.w / ( projectionMatrix[ 1 ][ 1 ] * uResolution.y ) );
        v.xy += position.xy * r; gl_Position = projectionMatrix * v; vQ = position.xy; vAt = wp;
        vec3 ink = mix( aInkA, aInkB, w ); float lum = max( ink.r, max( ink.g, ink.b ) );
        ink = mix( ink, mix( uLightsColor, vec3( 1.0 ), 0.18 ) * lum, uLightsOut );
        vInk = ink * uGain * ( 0.86 + 0.14 * sin( uTime * 3.0 + aSeed * 80.0 ) ) * ( 1.0 + 0.7 * arc ) * ( 0.72 + 0.28 * smoothstep( -5.0, 5.0, p.z ) );
        #ifdef GLASS
          // Every corner moves along the line of sight up to the glass, so that it lies there and whoever stands on it stands in front.
          vAt = wp + ( vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ) * position.x + vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] ) * position.y ) * r;
          vAt = mix( cameraPosition, vAt, ( cameraPosition.y - 0.012 ) / ( cameraPosition.y - vAt.y ) );
          gl_Position = projectionMatrix * viewMatrix * vec4( vAt, 1.0 );
          vInk *= 0.6 * uGlass * ( 0.045 + 0.955 * pow( 1.0 - normalize( cameraPosition - vAt ).y, 2.2 ) );
          if ( uGlass < 0.004 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
        #endif
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec3 vInk, vAt; uniform mat4 uMirrorM; uniform highp sampler2D tMirrorZ;
      void main() {
        float g = max( 0.0, 1.0 - length( vQ ) ), open = 1.0;
        #ifdef GLASS
          open = step( abs( vAt.x ), ${platformHalfWidth.toFixed(2)} ) * step( abs( vAt.z ), ${terraceZ.toFixed(2)} );
        #endif
        #ifdef MIRROR
          // Only where the mirror shows the sky: people, towers and the ring stand in front.
          vec4 m = uMirrorM * vec4( vAt, 1.0 ); open *= step( 0.999999, texture( tMirrorZ, m.xy / m.w ).r );
        #endif
        gl_FragColor = vec4( vInk * ( g * g * 0.55 + smoothstep( 0.62, 0.80, g ) * 2.3 ) * open, 1.0 );
      }`
  });
  for (const item3 of [false, true]) {
    const mesh = new Mesh(droneGeometry, createDroneMaterial(item3));
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = -10;
    court.add(mesh, {
      reflect: false
    });
  }
  let targetFormation = crownFormation;
  let sourceSpinState = {
    spin: true
  };
  const formationQueue = [];
  let secondsUntilNextFormation = 1 / 0;
  const fixedFormations = {
    crown: crownFormation,
    bolt: boltFormation,
    burst: burstFormation,
    ring: ringFormation
  };
  const transitionToFormation = value16 => {
    const value17 = droneUniforms.uK.value;
    const array = fromPositions.array;
    const target = toPositions.array;
    const array2 = fromColors.array;
    const target2 = toColors.array;
    const [items, items2] = [droneUniforms.uSpin.value.x, droneUniforms.uSpin.value.y];
    const cosine = Math.cos(items);
    const sine = Math.sin(items);
    const cosine2 = Math.cos(items2);
    const sine2 = Math.sin(items2);
    for (let index8 = 0; index8 < droneCount; index8++) {
      const droneProgress = getDroneProgress(value17, droneSeeds[index8]);
      const value18 = index8 * 3;
      const value19 = array[value18] * cosine + array[value18 + 2] * sine;
      const value20 = array[value18 + 2] * cosine - array[value18] * sine;
      const value21 = target[value18] * cosine2 + target[value18 + 2] * sine2;
      const value22 = target[value18 + 2] * cosine2 - target[value18] * sine2;
      array[value18] = value19 + (value21 - value19) * droneProgress;
      array[value18 + 1] += (target[value18 + 1] - array[value18 + 1]) * droneProgress;
      array[value18 + 2] = value20 + (value22 - value20) * droneProgress;
      for (let index9 = 0; index9 < 3; index9++) {
        array2[value18 + index9] += (target2[value18 + index9] - array2[value18 + index9]) * droneProgress;
      }
    }
    if (value16 === "score") {
      arrangeScore();
    }
    if (value16 === "points") {
      arrangePoints();
    }
    targetFormation = value16 === "score" || value16 === "points" ? textFormation : fixedFormations[value16];
    target.set(targetFormation.at);
    target2.set(targetFormation.ink);
    fromPositions.needsUpdate = toPositions.needsUpdate = fromColors.needsUpdate = toColors.needsUpdate = true;
    droneUniforms.uSpin.value.set(0, 0);
    droneUniforms.uK.value = 0;
    sourceSpinState = {
      spin: false
    };
  };
  let ballSide = 1;
  let coronationSecondsLeft = 0;
  const moonAzimuthRadians = moonAzimuth * Math.PI / 180;
  let displayAzimuth = NaN;
  let displayElevation = NaN;
  let horizontalDistance = swarmDepth;
  return {
    play(sequence) {
      formationQueue.length = 0;
      formationQueue.push(...sequence);
      secondsUntilNextFormation = 0;
    },
    points(pointValue, teamIndex) {
      lastBasket = {
        n: pointValue,
        team: teamIndex
      };
    },
    coronation(durationSeconds) {
      coronationSecondsLeft = durationSeconds;
    },
    update(frame) {
      scores[0] = frame.score[0];
      scores[1] = frame.score[1];
      secondsUntilNextFormation -= frame.dt;
      if (secondsUntilNextFormation <= 0 && formationQueue.length) {
        const [value16, value17] = formationQueue.shift();
        transitionToFormation(value16);
        secondsUntilNextFormation = formationQueue.length ? value17 : 1 / 0;
      }
      droneUniforms.uK.value = Math.min(1, droneUniforms.uK.value + frame.dt / droneShiftSeconds);
      if (targetFormation.spin) {
        droneUniforms.uSpin.value.y += frame.dt * .22;
      }
      if (sourceSpinState.spin) {
        droneUniforms.uSpin.value.x += frame.dt * .22;
      }
      if (frame.ball.x * ballSide < -3.5) {
        ballSide = -ballSide;
      }
      coronationSecondsLeft = Math.max(0, coronationSecondsLeft - frame.dt);
      const cameraQuaternion = frame.camera.quaternion;
      const cameraYaw = Math.atan2(-2 * (cameraQuaternion.x * cameraQuaternion.z + cameraQuaternion.w * cameraQuaternion.y), 1 - 2 * (cameraQuaternion.x * cameraQuaternion.x + cameraQuaternion.y * cameraQuaternion.y));
      const cameraPosition = frame.camera.position;
      const offsetLandmarkBearing = Math.atan2(spireBeacon[0] - cameraPosition.x, cameraPosition.z - spireBeacon[2]) + ballSide * .2;
      let targetAzimuth = ballSide > 0 ? Math.max(moonAzimuthRadians + swarmClearance, offsetLandmarkBearing) : Math.min(moonAzimuthRadians - swarmClearance, offsetLandmarkBearing);
      const sideView = Math.abs(cameraYaw) > 1;
      if (sideView) {
        targetAzimuth = cameraYaw + Math.sign(cameraYaw) * swarmOffset;
      }
      let targetElevation = Math.atan2(swarmAltitude - cameraPosition.y, swarmDepth);
      if (coronationSecondsLeft > 0) {
        targetAzimuth = cameraYaw + Math.sign(frame.ball.x) * .15;
        targetElevation = Math.asin(2 * (cameraQuaternion.w * cameraQuaternion.x - cameraQuaternion.y * cameraQuaternion.z)) + Math.atan(.64 * Math.tan(frame.camera.fov * Math.PI / 360));
      }
      if (Number.isNaN(displayAzimuth)) {
        displayAzimuth = targetAzimuth;
        displayElevation = targetElevation;
      }
      const trackingBlend = Math.min(1, frame.dt * (coronationSecondsLeft > 0 ? 1.5 : .55));
      displayAzimuth += Math.atan2(Math.sin(targetAzimuth - displayAzimuth), Math.cos(targetAzimuth - displayAzimuth)) * trackingBlend;
      displayElevation += (targetElevation - displayElevation) * trackingBlend;
      horizontalDistance += ((coronationSecondsLeft > 0 ? swarmApproach : swarmDepth) - horizontalDistance) * trackingBlend;
      droneUniforms.uNear.value = horizontalDistance / swarmDepth;
      droneUniforms.uMid.value.set(cameraPosition.x + Math.sin(displayAzimuth) * horizontalDistance, cameraPosition.y + (Math.tan(displayElevation) + Math.sin(frame.time * .4) * .006) * horizontalDistance, cameraPosition.z - Math.cos(displayAzimuth) * horizontalDistance);
      droneUniforms.uGain.value = 1 + .35 * frame.hype;
      droneUniforms.uGlass.value += ((sideView ? targetFormation === crownFormation ? .7 : 1 : 0) - droneUniforms.uGlass.value) * Math.min(1, frame.dt * 1.4);
    }
  };
}
const towerClusters = [[-16, 84, -5.6, 7.5], [11, 104, -4.4, 8], [-31, 118, -4.6, 9.5], [25, 78, -7.2, 7], [38, 126, -3.2, 10], [-47, 86, -6.4, 8], [-7, 150, -2.4, 10], [53, 92, -5.4, 8.5], [70, 116, -3.4, 10], [86, 82, -6.6, 8], [103, 128, -2.8, 11], [-64, 122, -3, 10], [-82, 88, -5.8, 8.5], [-100, 126, -3.4, 11], [122, 90, -6, 9], [-121, 94, -6, 9]];
function addHighRises(court, uniforms) {
  const seededRandom = new SeededRandom("crown:towers");
  const values = [];
  const items = [];
  const items2 = [];
  const items3 = [];
  const vector2 = new Vector2();
  towerClusters.forEach(([item, item2, item3, item4], index) => {
    const ratio = item * Math.PI / 180;
    const value = Math.sin(ratio) * item2;
    const value2 = -Math.cos(ratio) * item2;
    const value3 = ratio + seededRandom.range(-.5, .5);
    const cosine = Math.cos(value3);
    const sine = Math.sin(value3);
    const apply = (x, y, z, w) => {
      const apply2 = (x2, y2, z2, w2) => {
        const ratio3 = values.length / 3;
        for (const [item9, item10] of [[-1, x], [1, x], [1, y], [-1, y]]) {
          vector2.set(x2 * w2 + y2 * item9 * z2, y2 * w2 - x2 * item9 * z2);
          values.push(value + vector2.x * cosine + vector2.y * sine, item10, value2 - vector2.x * sine + vector2.y * cosine);
          items.push(x2 * cosine + y2 * sine, 0, -x2 * sine + y2 * cosine);
          items2.push(item9 * z2, item10 - x, index, y - x);
        }
        items3.push(ratio3, ratio3 + 1, ratio3 + 2, ratio3, ratio3 + 2, ratio3 + 3);
      };
      apply2(0, 1, z, w);
      apply2(0, -1, z, w);
      apply2(1, 0, w, z);
      apply2(-1, 0, w, z);
      const ratio2 = values.length / 3;
      for (const [item7, item8] of [[-z, w], [z, w], [z, -w], [-z, -w]]) {
        values.push(value + item7 * cosine + item8 * sine, y, value2 - item7 * sine + item8 * cosine);
        items.push(0, 1, 0);
        items2.push(0, 0, index, 0);
      }
      items3.push(ratio2, ratio2 + 1, ratio2 + 2, ratio2, ratio2 + 2, ratio2 + 3);
    };
    let item32 = item3;
    const value4 = seededRandom.range(1.5, 2.6);
    const value5 = item4 * .33;
    apply(item32, item32 + seededRandom.range(3.5, 6.5), .13, .13);
    const value6 = values[values.length - 2];
    for (const [item5, item6] of [[.12, value4 * .7], [.26, value4 * .8], [.46, value4 * 1.2], [.7, value4 * 2.2], [.9, value4 * 3.6], [1, 60]]) {
      apply(item32 - item6, item32, value5 * item5, value5 * item5 * .86);
      item32 -= item6;
    }
    addHalo(court, [value, value6 + .1, value2], 2.6, "#ff3a24", .55, {
      fx: "blink",
      phase: seededRandom.next(),
      survives: 1
    });
  });
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new Float32BufferAttribute(values, 3));
  bufferGeometry.setAttribute("normal", new Float32BufferAttribute(items, 3));
  bufferGeometry.setAttribute("aFact", new Float32BufferAttribute(items2, 4));
  bufferGeometry.setIndex(items3);
  const mesh = new Mesh(bufferGeometry, new ShaderMaterial({
    name: "towers",
    fog: false,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uBlack: uniforms,
      uHaze: {
        value: newColor(crownBlue)
      }
    },
    vertexShader: `attribute vec4 aFact; varying vec2 vQ; varying vec3 vN, vW; flat varying vec2 vT;
      void main() { vQ = aFact.xy; vT = aFact.zw; vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `
      #define K_LATTICE
      ${latticeNoiseGLSL}
      varying vec2 vQ; varying vec3 vN, vW; flat varying vec2 vT; uniform float uTime, uLightsOut, uBlack; uniform vec3 uHaze;
      void main() {
        float far = smoothstep( 60.0, 170.0, length( vW.xz ) ), seed = kHash( vec2( vT.x, 3.0 ) );
        // Moonlight from behind catches flanks and roofs; the face toward us is a shadow with lights in it.
        vec3 L = normalize( vec3( ${Math.sin(moonAzimuth * Math.PI / 180).toFixed(3)}, 0.55, -1.0 ) ); float lit = max( 0.0, dot( vN, L ) );
        vec3 stone = vec3( 0.020, 0.030, 0.066 ) + vec3( 0.30, 0.40, 0.62 ) * lit * 0.42;
        vec2 cell = vec2( 0.46, 0.66 ), q = vQ / cell, fw = fwidth( q ), id = floor( q ), f = fract( q ) - 0.5;
        // Piers between the windows run through to the ledge.
        float pier = 1.0 - kPulse( q.x + 0.5, 0.70, fw.x ), wall = step( abs( vN.y ), 0.5 ); stone *= 1.0 + 0.7 * pier * wall;
        float dead = smoothstep( 0.06 + 0.72 * seed, 0.10 + 0.72 * seed, uBlack );
        float pane = clamp( ( 0.27 - abs( f.x ) ) / fw.x + 0.5, 0.0, 1.0 ) * clamp( ( 0.31 - abs( f.y ) ) / fw.y + 0.5, 0.0, 1.0 ), soft = smoothstep( 0.35, 0.9, max( fw.x, fw.y ) );
        float r = kHash( id + vT.x * 17.0 + floor( vN.xz * 3.0 ) * 5.0 ), on = step( 0.60, r + 0.12 * sin( id.y * 0.9 + vT.x ) );
        vec3 warm = mix( vec3( 1.0, 0.60, 0.20 ), vec3( 0.95, 0.86, 0.68 ), step( 0.9, r ) );
        vec3 col = stone + warm * mix( pane * on, 0.11, soft ) * wall * step( 2.0, vT.y ) * ( 0.42 + 0.7 * fract( r * 7.0 ) ) * ( 1.0 - dead );
        // Floodlights stand on every ledge.
        col += vec3( 1.0, 0.46, 0.10 ) * wall * exp( -vQ.y * 1.5 ) * step( vT.y, 14.0 ) * ( 0.35 + 0.65 * pier ) * 0.52 * ( 1.0 - dead );
        // Every cornice is a thin line of gold.
        col += vec3( 1.0, 0.70, 0.28 ) * wall * smoothstep( 0.16, 0.06, vT.y - vQ.y ) * step( vT.y, 20.0 ) * 0.7 * ( 1.0 - dead );
        // Air, and the mist at the foot.
        col = mix( col, uHaze * 0.5, 0.08 + 0.36 * far ); col = mix( col, uHaze * 0.5, smoothstep( -8.0, -26.0, vW.y ) * 0.8 );
        gl_FragColor = vec4( col * mix( 1.0, 0.6, uLightsOut ), 1.0 );
      }`
  }));
  mesh.name = "towers";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  court.add(mesh, {
    reflect: false
  });
}
const crownLook = {
  key: {
    color: "#f3f1ff",
    intensity: 2.05,
    dir: [-.42, .86, .5]
  },
  fill: {
    color: "#9fc0ff",
    intensity: .62,
    dir: [.12, .4, -.9]
  },
  hemi: {
    sky: "#5273c8",
    ground: "#232038",
    intensity: 2.9
  },
  fog: {
    color: crownBlue,
    near: 34,
    far: 260
  },
  envIntensity: .42,
  rim: {
    color: "#b9d2ff",
    intensity: .75
  },
  exposure: 1.14,
  bloom: {
    strength: .72,
    threshold: .92,
    radius: .72
  },
  grade: {
    ...neutralGrade,
    contrast: 1.08,
    saturation: 1.06,
    shadowTint: "#22358a",
    highlightTint: "#ffe0a6",
    split: .18,
    vignette: .32,
    grain: .12
  }
};
const crownCrowd = {
  zones: [crownSeats.far(-1), crownSeats.far(1), {
    ...crownSeats.end(-1, -8, -2),
    spacing: .66
  }, {
    ...crownSeats.end(-1, 2, 7),
    spacing: .7,
    fill: .8
  }, {
    ...crownSeats.end(1, -8, -2),
    spacing: .66
  }, {
    ...crownSeats.end(1, 2, 7),
    spacing: .7,
    fill: .8
  }, {
    ...crownSeats.near,
    spacing: 1.05,
    fill: .72
  }],
  tops: ["#1b1e2c", "#d9d2c0", "#1d2a55", "#a87c2c", "#3c4663", "#7a2438", "#c3cbdd", "#17171f", "#5b4a86", "#232634", "#d6b45c", "#8a94ad"],
  bottoms: ["#101118", "#171a24", "#1f2230", "#29241d", "#12131a"],
  accents: [electricGold, "#e8e2d2", "#93b9ff", "#c79238"],
  garments: {
    dress: .2,
    jacket: .24,
    coat: .14,
    shirt: .14,
    varsity: .1,
    longsleeve: .08,
    track: .06,
    jersey: .05,
    vest: .04,
    tank: .03
  },
  legs: {
    pants: .72,
    skirt: .18,
    leggings: .06,
    baggy: .04,
    shorts: 0
  },
  headgear: {
    none: .78,
    durag: .05,
    cap: .05,
    headband: .03,
    scarf: .04,
    bucket: .05
  },
  kids: .02,
  phones: .5,
  level: .46,
  rim: {
    color: "#8fb0f0",
    amount: .6
  },
  rush: {
    wall: -8.6,
    high: 2.36
  }
};
// Keep the centre emblem clear of the halfway line, pulse the perimeter lamps and use mirror depth to mask the moon reflection when reflections are enabled.
const stormSky = (uniforms, run) => ({
  uniforms: {
    ...municipalSky.uniforms,
    uRun: uniforms
  },
  head: `${run ? `#define MOON_MIRROR
` : ""}uniform float uRun; ${municipalSky.head}`,
  body: `
    {
      // Polished every night: smoother than the kit's floor where nothing is painted.
      fRough = mix( fRough * 0.2, fRough, cov * 0.7 );
      // The halfway line stops at the emblem.
      float cut = kLine( P.x, LW * 1.6, fw.x ) * kStep( CR - LW * 0.9 - rC, aC ); vec2 mv = ( P - uMuralR.xy ) * uMuralR.zw; vec4 em = fMural( mv, dPx * uMuralR.zw, dPy * uMuralR.zw );
      diffuseColor.rgb = mix( diffuseColor.rgb, mix( bare, em.rgb, em.a * 0.92 ), cut ); fGlow *= 1.0 - 0.9 * cut;
      // The landing mark is no court line: in LIGHTS OUT it only smoulders.
      float beat = fract( uTime * 0.42 - rC * 0.052 ), mark = step( 3.6, rC ) * step( rC, 4.8 );
      fGlow -= uLightsColor * mEdge * ( 0.5 + 1.4 * ( exp( -beat * 7.0 ) + 0.4 * exp( -fract( beat + 0.12 ) * 16.0 ) ) ) * uLightsOut * uLineK.z * mark * 0.72;
      // Flush lights all the way around, between the sideline and the glass.
      const float EX = 13.25, EZ = 7.75, GAP = 1.55; float alongX = step( abs( az - EZ ), abs( ax - EX ) );
      float s = alongX > 0.5 ? P.x : P.y, off = alongX > 0.5 ? az - EZ : ax - EX; vec2 q = vec2( ( fract( s / GAP + 0.5 ) - 0.5 ) * GAP, off );
      float lamp = clamp( ( 0.045 - length( q ) ) / max( foot, 1e-4 ) + 0.5, 0.0, 1.0 ) * min( 1.0, 0.05 / foot ) * step( ax, EX + 0.2 ) * step( az, EZ + 0.2 ), pool = exp( -dot( q, q ) * 16.0 ) * step( ax, EX + 0.7 ) * step( az, EZ + 0.7 );
      float turn = fract( atan( P.y, P.x ) / 6.28318 - uTime * 0.10 ), wave = exp( -turn * 9.0 ) + uRun * exp( -fract( turn * 3.0 + uTime * 0.9 ) * 4.0 ) * 2.0, lum = 0.55 + 1.6 * wave;
      fEmit += vec3( 1.0, 0.70, 0.26 ) * ( lamp * 1.7 + pool * 0.045 ) * lum; fGlow += uLightsColor * ( lamp * 1.6 + pool * 0.05 ) * lum * uLightsOut;
    }
    #if !defined( MOON_MIRROR ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    {
      // Without a mirror nobody has a double to stand on. Let the shadow of the key light break the sheen instead.
      DirectionalLightShadow ks = directionalLightShadows[ 0 ];
      float shade = 1.0 - getShadow( directionalShadowMap[ 0 ], ks.shadowMapSize, ks.shadowIntensity, ks.shadowBias, ks.shadowRadius, vDirectionalShadowCoord[ 0 ] );
      fRough = mix( fRough, 1.0, shade * 0.85 ); diffuseColor.rgb *= 1.0 - 0.6 * shade;
    }
    #endif
    ${municipalSky.body}`
});
// Build The Crown through the shared court base and reserve ring announcements and drone choreography for 16 seconds after a win while scores, cloud surges and lighting still update.
const buildCrown = context => {
  const power = {
    value: 0
  };
  return buildCourtFromSpec(context, {
    id: "crown",
    look: crownLook,
    landmark: spireBeacon,
    sky: {
      zenith: "#02040c",
      mid: "#0a1738",
      horizon: crownBlue,
      midAt: .24,
      nadir: "#050a1a",
      stars: .6,
      survives: .42,
      glow: {
        color: "#4a72c8",
        amount: .34,
        height: .2,
        dir: skyVector(moonAzimuth, 0),
        spread: 3
      },
      moon: {
        dir: skyVector(moonAzimuth, moonElevation),
        color: "#cfdcff",
        size: 5.6,
        intensity: .3,
        halo: 1.3
      },
      clouds: [{
        kind: "high",
        color: "#33466f",
        shade: "#080d1e",
        rim: "#a9c2f4",
        rimK: .45,
        amount: .34,
        scale: 1.3,
        soft: .7,
        base: .12,
        opacity: .7,
        speed: 1.4
      }]
    },
    floor: {
      surface: "polished",
      size: [platformHalfWidth * 2, terraceZ * 2],
      color: "#262d47",
      paint: {
        key: {
          color: "#40331f",
          alpha: .85
        },
        inside: {
          color: "#1f2742",
          alpha: .35
        },
        lines: "#ffc838",
        keyLines: "#e2a93a"
      },
      lineWidth: .055,
      wear: .04,
      lineWear: .02,
      scuffs: .25,
      stains: .05,
      chalk: .08,
      tone: .2,
      reflect: .62,
      blur: .22,
      streak: .3,
      fresnel: 2.3,
      sheen: 0,
      glow: 1.1,
      mural: {
        draw: value => {
          paintCrownBadge(value);
          paintDial(value);
          paintPowerFloor(value);
        },
        area: [2 * 12.6, 2 * 8.2],
        px: 3800,
        edges: .5
      },
      glsl: stormSky(power, context.quality.reflections)
    },
    hoops: crownHoops,
    crowd: crownCrowd,
    async build(court) {
      addBlackGlass(court);
      const clouds = await buildCloudDeck(court);
      addHighRises(court, clouds.black);
      addGalaxy(court, clouds.black);
      addCrownStands(court);
      addSearchlights(court);
      addCloudVeils(court);
      addSkyWind(court);
      addParticles(court, {
        kind: "dust",
        count: Math.round(170 * court.quality.density),
        color: "#dfe9ff",
        color2: "#ffe2a0",
        size: .013,
        velocity: [1.5, -.1, .12]
      });
      const scoreRing = buildRingDisplay(court);
      const drones = addDrones(court);
      const spotlights = [1, -1].map(item => {
        const spotLight = new SpotLight("#ffc062", 260, 22, .62, .7, 1.7);
        spotLight.position.set(item * 13.6, 8.6, -3.4);
        spotLight.target.position.set(item * 7.4, .8, .9);
        court.root.add(spotLight.target);
        return court.practical(spotLight, 0);
      });
      const sparks = addBurst(court, {
        kind: "sparks",
        from: [[11.4, 4.2, 0, .1, .9], [-11.4, 4.2, 0, .1, .9]],
        count: 130,
        colors: ["#ffd97a", "#ffb02e", "#fff4d6"],
        velocity: [0, 3.2, 0]
      });
      const confetti = addBurst(court, {
        kind: "confetti",
        from: [[0, 9.5, -4, 13, 7]],
        count: Math.round(420 * court.quality.density),
        colors: [electricGold, "#fff0c4", "#c79238", "#cfe0ff", "#8a6424"],
        velocity: [0, 1.2, 0],
        spread: 2.2,
        life: 8
      });
      let lightBoost = 0;
      let lightsOutLatched = false;
      let coronationSecondsLeft = 0;
      const announceIfUnlocked = (first, second) => {
        if (coronationSecondsLeft <= 0) {
          scoreRing.say(first, second);
        }
      };
      const playIfUnlocked = value => {
        if (coronationSecondsLeft <= 0) {
          drones.play(value);
        }
      };
      court.onFrame(value => {
        coronationSecondsLeft = Math.max(0, coronationSecondsLeft - value.dt);
        lightBoost = Math.max(0, lightBoost - value.dt * .8);
        power.value = Math.max(0, power.value - value.dt * .35);
        bakedLightScale.value = 1 + .75 * lightBoost;
        court.dim(spotlights[0], 1 + .9 * lightBoost);
        court.dim(spotlights[1], 1 + .9 * lightBoost);
        if (!lightsOutLatched && value.lightsOut > .6) {
          lightsOutLatched = true;
          playIfUnlocked([["bolt", 1]]);
          announceIfUnlocked("LIGHTS OUT", 5);
        } else {
          if (lightsOutLatched && value.lightsOut < .3) {
            lightsOutLatched = false;
            playIfUnlocked([["burst", 1.5], ["crown", 1]]);
            announceIfUnlocked("CHARGED", 2.4);
          }
        }
        scoreRing.update(value);
        drones.update(value);
      });
      court.on(["dunk", "oop", "poster"], event => {
        lightBoost = 1;
        power.value = 1;
        clouds.surge(1);
        announceIfUnlocked(event.type === "dunk" ? "FULL POWER" : "OVERLOAD", 3.2);
        playIfUnlocked([["bolt", 3.2], ["score", 5], ["crown", 1]]);
        clouds.strike(event.x);
        sparks.fire(1);
      });
      court.on("score", value => {
        lightBoost = Math.max(lightBoost, .45);
        clouds.surge(.4);
        drones.points(value.v, value.a >= 3 ? 1 : 0);
        if (!lightsOutLatched) {
          playIfUnlocked([["points", 3], ["score", 5], ["crown", 1]]);
        }
      });
      court.on("block", () => {
        lightBoost = Math.max(lightBoost, .6);
        announceIfUnlocked("GROUNDED", 2.6);
        playIfUnlocked([["ring", 3], ["crown", 1]]);
      });
      court.on("ankles", () => {
        announceIfUnlocked("SHORT CIRCUIT", 2.8);
        playIfUnlocked([["burst", 2.2], ["crown", 1]]);
      });
      court.on("win", () => {
        lightBoost = 1;
        power.value = 3;
        clouds.surge(1.2);
        coronationSecondsLeft = 0;
        announceIfUnlocked("CORONATION", 16);
        playIfUnlocked([["burst", 1.2], ["crown", 1]]);
        drones.coronation(16);
        coronationSecondsLeft = 16;
        confetti.fire(1);
        sparks.fire(1);
      });
    }
  });
};

export { buildCrown as build }
