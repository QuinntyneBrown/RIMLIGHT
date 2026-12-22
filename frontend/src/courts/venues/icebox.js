// venue or props. See issues 057.

import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { appendChunk, cssColor, latticeNoiseGLSL, latticeUniforms, modifyShader, prependChunk, varyColor } from '../../render/geometry.js'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, ShaderMaterial, SphereGeometry, Vector3, Vector4 } from 'three'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { addNeon, addScoreboard, addSign, allocateSign, buildCourtFromSpec, distressPaint, environmentPaintText, paintDrips, paintGlow, paintHalftone, paintStarburst, paintTag, skyPresets } from '../shared/environment.js'
import { addBarrel, addCrate, addPallet, addRailing, fenceLayer } from '../props/props.js'
import { addTruss } from '../props/steel.js'
import { addBurst, addHalo, addLightCone, addParticles, addSmoke, addSparks, addSteam } from '../shared/hoops.js'
import { courtDimensions } from '../../catalog/rules.js'
import { addFireGlow, addLightStrip, addStringLights } from '../props/lights.js'
import { addClothesline, addFlag } from '../props/cloth.js'
import { bakedLightScale, makeGlowMaterial, smoothPath } from '../shared/primitives.js'
import { addTerrain } from '../props/land.js'
import { addMovingLights } from '../props/nature.js'
import floodFragmentGLSL from '../../shaders/floodFragmentGLSL.glsl?raw'

const cargoOrange = "#d9581a";
const portNavy = "#15283b";
const iceBlue = "#9ccbdc";
const frostGrey = "#c3d3dc";
const iceInk = "#0b1622";
const snowWhite = "#e6eef0";
const safetyAmber = "#d98a1e";
const portSteel = "#8ea3b8";
const glacierWhite = "#d4e6ff";
const auroraGreen = "#3dffa6";
const auroraTeal = "#1fc9c4";
const auroraViolet = "#8a55ff";
const iceboxLook = {
  key: {
    color: "#f3f5ff",
    intensity: 2.05,
    dir: [-.42, .86, .5]
  },
  fill: {
    color: "#48e0b0",
    intensity: .45,
    dir: [.25, .5, -.83]
  },
  hemi: {
    sky: "#4a86b4",
    ground: "#26384a",
    intensity: 2.7
  },
  fog: {
    color: "#0f2433",
    near: 26,
    far: 210
  },
  envIntensity: .4,
  rim: {
    color: "#8fe8dc",
    intensity: .6
  },
  exposure: 1.12,
  bloom: {
    strength: .7,
    threshold: .92,
    radius: .7
  },
  grade: {
    ...neutralGrade,
    contrast: 1.09,
    saturation: 1.08,
    shadowTint: "#12395c",
    highlightTint: "#ffe0c0",
    split: .18,
    vignette: .33,
    grain: .14
  }
};
const rinkEdgeZ = -8.55;
const storageRowZ = -11.8;
const dockEndZ = -17.5;
const dockHalfWidth = 13.6;
const waterLevel = -1.05;
const containerRowX = 14.1;
const craneLayout = {
  x: 16.6,
  z: -66,
  y0: 15.2,
  y1: 17.4
};
const hullLayout = {
  at: [.4, 0, -20.6],
  yaw: .055,
  head: 7.5
};
const floodBanks = [-20.6, -12.4, -4.6, 4.6, 12.4, 20.6].map(item => [item, craneLayout.y0 - .9, craneLayout.z + 1.5]);
const yardStacks = [[4.7, .3, -9.95], [-4.7, .3, -9.95], [12.35, .3, -9.95], [-12.35, .3, -9.95], [-12.9, 0, 11.3], [12.9, 0, 11.3]];
const auroraRibbons = [{
  path: [[-185, -70], [-120, -128], [-62, -150], [-30, -128], [-12, -146], [22, -168], [40, -140], [66, -132], [104, -140], [150, -96], [186, -40]],
  y: 33,
  h: 76,
  wave: 8,
  k: 1
}, {
  path: [[-160, -96], [-96, -158], [-40, -184], [10, -172], [30, -186], [84, -166], [128, -140], [165, -86]],
  y: 24,
  h: 30,
  wave: 4,
  k: .62
}, {
  path: [[-170, -20], [-90, -64], [-20, -52], [30, -84], [96, -62], [168, 10]],
  y: 76,
  h: 70,
  wave: 8,
  k: .7
}, {
  path: [[-160, 60], [-96, 128], [-30, 150], [10, 128], [44, 152], [110, 126], [170, 66]],
  y: 26,
  h: 74,
  wave: 7,
  k: .8
}];
const auroraVertexGLSL = `
  #define K_LATTICE
  attribute vec4 aR, aN; varying vec4 vQ; varying float vEdge, vDim; uniform float uTime, uNight, uSurge;
  ${latticeNoiseGLSL}
  void main() {
    float t = uTime, s = aR.x, v = aR.y, id = aR.w; vec3 p = position;
    // Long folds that wander, short ripples that run through them.
    float a1 = s * 0.024 + t * 0.10 + id * 6.0, a2 = s * 0.061 - t * 0.16 + id * 11.0, a3 = s * 0.14 + t * 0.33 + id * 3.0;
    float w = sin( a1 ) * 8.0 + sin( a2 ) * 3.6 + sin( a3 ) * 1.3, dw = cos( a1 ) * 0.192 + cos( a2 ) * 0.22 + cos( a3 ) * 0.182;
    p.xz += aN.xy * w * ( 1.0 + 0.5 * v ); vec2 along = vec2( aN.y, -aN.x ), n = normalize( aN.xy - along * dw );
    float grow = 1.0 + 0.28 * sin( s * 0.017 - t * 0.07 + id * 4.0 ) + 0.35 * uNight + 0.12 * uSurge;
    p.y += ( sin( s * 0.031 + t * 0.09 + id * 9.0 ) * 0.7 + sin( s * 0.083 - t * 0.12 + id * 5.0 ) * 0.3 ) * aN.w + v * aR.z * grow; p.x += v * aR.z * 0.10;
    // Seen edge-on a curtain is brighter: more of it lies along the line of sight.
    vec2 e = normalize( cameraPosition.xz - p.xz ); vEdge = 1.0 / max( 0.30, abs( dot( e, n ) ) ); vQ = vec4( s, v, id, aN.z );
    vDim = smoothstep( 0.02, 0.10, ( p.y - cameraPosition.y ) / distance( p, cameraPosition ) );
    gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
  }`;
const auroraFragmentGLSL = `
  #define K_LATTICE
  varying vec4 vQ; varying float vEdge, vDim; uniform float uTime, uNight, uSurge, uHype, uLightsOut; uniform vec3 uLightsColor, uA, uB, uC;
  ${latticeNoiseGLSL}
  void main() {
    float s = vQ.x, v = vQ.y, id = vQ.z, t = uTime;
    float r1 = kNoise( vec2( s * 0.085 + t * 0.16, id * 17.0 + t * 0.09 ) ), r2 = kNoise( vec2( s * 0.40 - t * 0.33, id * 29.0 + t * 0.21 ) ), r3 = kNoise( vec2( s * 1.35 + t * 0.5, id * 41.0 + t * 0.55 ) );
    // Rays: soft pillars with fine threads inside; strong ones reach higher.
    float ray = r1 * r1 * 1.15 + 0.55 * r1 * r2 + 0.34 * r2 * r3, reach = 0.10 + 0.34 * r1 * ( 0.55 + 0.75 * r2 );
    float low = smoothstep( 0.0, 0.035 + 0.03 * r3, v ), body = exp( -v / reach ) * smoothstep( 1.0, 0.55, v ), veil = 0.13 * smoothstep( 0.0, 0.2, v ) * smoothstep( 1.0, 0.25, v ) * r1;
    // Whole stretches fade and return.
    float patch0 = smoothstep( 0.24, 0.66, kNoise( vec2( s * 0.013 - t * 0.022, id * 7.0 + t * 0.012 ) ) );
    float wake = exp( -fract( s * 0.0032 - t * 0.21 + id ) * 6.0 );
    float k = ( ray * body + veil ) * low * mix( patch0, 1.0, 0.55 * uNight ) * vQ.w * vEdge;
    vec3 col = mix( uA, uB, smoothstep( 0.05, 0.30, v ) ); col = mix( col, uC, smoothstep( 0.16, 0.55, v ) ); col = mix( col, vec3( 1.0, 0.25, 0.62 ), 0.55 * exp( -v * 46.0 ) * r1 );
    // LIGHTS OUT: the sky belongs to whoever owns the night. The feet of the rays keep a white heat.
    vec3 own = uLightsColor * uLightsColor * 1.7 + vec3( 0.07 ) * exp( -v * 14.0 ); col = mix( col, mix( own, col, 0.07 + 0.30 * smoothstep( 0.18, 0.6, v ) ), uNight );
    float power = 0.52 * ( 1.0 + 0.25 * uHype ) * ( 1.0 + 1.1 * uSurge ) * mix( 1.0, 1.15 + 1.5 * wake, uNight );
    // The mirror camera is below the ice: down there the sky is allowed to be stronger than up here.
    if ( cameraPosition.y < 0.0 ) power *= 1.7;
    gl_FragColor = vec4( col * k * power * vDim * smoothstep( 0.0, 0.05, vQ.w ), 1.0 );
  }`;
const iceSkyGLSL = `
  #define K_LATTICE
  varying vec3 vDir; uniform float uTime, uNight, uSurge, uHype; uniform vec3 uA, uB, uLightsColor;
  ${latticeNoiseGLSL}
  void main() {
    vec3 r = normalize( vDir ); if ( r.y <= 0.0 ) discard;
    float e = asin( min( r.y, 1.0 ) ) * 0.6366, t = uTime * 0.05; vec2 c = r.xz / max( length( r.xz ), 1e-4 ); vec3 acc = vec3( 0.0 );
    for ( int i = 0; i < 3 * K_ONE; i++ ) {
      float fi = float( i ); vec2 q = c * ( 1.3 + fi * 0.35 );
      float bend = kFbm( q + vec2( fi * 7.3 + t * ( 0.8 + fi * 0.3 ), fi * 5.0 + t * 0.3 ) ), h = e - 0.08 - fi * 0.09 - ( bend - 0.5 ) * 0.34;
      float ray = 0.35 + 0.65 * kNoise( q * 13.0 + bend * 9.0 + vec2( t * 2.0, t * 1.6 + fi ) ), fold = smoothstep( 0.26, 0.70, kNoise( q * 1.4 + vec2( fi * 3.1 - t, fi * 9.0 + t * 0.4 ) ) );
      acc += mix( uA, uB, clamp( h * 3.4, 0.0, 1.0 ) ) * smoothstep( 0.0, 0.018, h ) * exp( -max( h, 0.0 ) * ( 6.0 + 5.0 * ( 1.0 - ray ) ) ) * ray * fold;
    }
    // LIGHTS OUT: what is left of the old colour keeps the new one from standing alone.
    gl_FragColor = vec4( mix( acc, acc * 0.42 + uLightsColor * dot( acc, vec3( 0.16 ) ), uNight ) * 0.46 * ( 1.0 + 0.2 * uHype + 0.5 * uSurge ), 1.0 );
  }`;
// Draw a sky veil followed by four aurora curtains that share night and surge uniforms, sampling the splines about every 5 metres at low detail and every 3 metres otherwise.
function addNorthernLights(court, uniforms) {
  const veilMesh = new Mesh(new SphereGeometry(10, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), new ShaderMaterial({
    name: "veil",
    fragmentShader: iceSkyGLSL,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: BackSide,
    vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.9999990, p.w ); }",
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uHype: sharedSceneUniforms.uHype,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uNight: uniforms.uNight,
      uSurge: uniforms.uSurge,
      uA: {
        value: newColor("#36d99a")
      },
      uB: {
        value: newColor("#3f55d8")
      }
    }
  }));
  veilMesh.name = "veil";
  veilMesh.renderOrder = -51;
  veilMesh.frustumCulled = false;
  court.add(veilMesh);
  const heightFractions = [0, .03, .08, .16, .28, .45, .7, 1];
  const positions = [];
  const curtainAttributes = [];
  const normalAndWaveAttributes = [];
  const triangleIndices = [];
  const auroraRng = new SeededRandom("aurora");
  for (const auroraRibbon of auroraRibbons) {
    const catmullRomCurve3 = new CatmullRomCurve3(auroraRibbon.path.map(([item, item2]) => new Vector3(item, 0, item2)), false, "centripetal");
    const length = catmullRomCurve3.getLength();
    const rounded = Math.round(length / (court.quality.detail ? 3 : 5));
    const value = auroraRng.next();
    const ratio = positions.length / 3;
    const vector3 = new Vector3();
    const vector32 = new Vector3();
    for (let index = 0; index <= rounded; index++) {
      const ratio2 = index / rounded;
      catmullRomCurve3.getPointAt(ratio2, vector3);
      catmullRomCurve3.getTangentAt(ratio2, vector32);
      const minValue = Math.min(1, Math.min(ratio2, 1 - ratio2) * 7);
      for (const heightFraction of heightFractions) {
        positions.push(vector3.x, auroraRibbon.y, vector3.z);
        curtainAttributes.push(ratio2 * length, heightFraction, auroraRibbon.h, value);
        normalAndWaveAttributes.push(-vector32.z, vector32.x, auroraRibbon.k * minValue * minValue * (3 - 2 * minValue), auroraRibbon.wave);
      }
    }
    const length2 = heightFractions.length;
    for (let index2 = 0; index2 < rounded; index2++) {
      for (let index3 = 0; index3 < length2 - 1; index3++) {
        const value2 = ratio + index2 * length2 + index3;
        triangleIndices.push(value2, value2 + length2, value2 + length2 + 1, value2, value2 + length2 + 1, value2 + 1);
      }
    }
  }
  const curtainGeometry = new BufferGeometry();
  curtainGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  curtainGeometry.setAttribute("aR", new Float32BufferAttribute(curtainAttributes, 4));
  curtainGeometry.setAttribute("aN", new Float32BufferAttribute(normalAndWaveAttributes, 4));
  curtainGeometry.setIndex(triangleIndices);
  const curtainMesh = new Mesh(curtainGeometry, new ShaderMaterial({
    name: "aurora",
    vertexShader: auroraVertexGLSL,
    fragmentShader: auroraFragmentGLSL,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uHype: sharedSceneUniforms.uHype,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uNight: uniforms.uNight,
      uSurge: uniforms.uSurge,
      uA: {
        value: newColor(auroraGreen)
      },
      uB: {
        value: newColor(auroraTeal)
      },
      uC: {
        value: newColor(auroraViolet)
      }
    }
  }));
  curtainMesh.name = "aurora";
  curtainMesh.renderOrder = -50;
  curtainMesh.frustumCulled = false;
  court.add(curtainMesh);
}
const hexHeight = Math.sqrt(3) / 2;
const paintIcePolygon = (ctx, points, color, strength = 1) => {
  ctx.fillStyle = cssColor(color, strength);
  ctx.beginPath();
  points.forEach(([item, item2], index) => index ? ctx.lineTo(item, item2) : ctx.moveTo(item, item2));
  ctx.closePath();
  ctx.fill();
};
function paintIceCube(ctx, x, y, size, options = {}) {
  const color = options.top ?? "#d3ebf2";
  const value = options.left ?? cargoOrange;
  const value2 = options.right ?? "#1f4663";
  const value3 = options.ink ?? iceInk;
  ctx.save();
  ctx.translate(x, y);
  const value4 = size * hexHeight;
  const ratio = size / 2;
  ctx.lineJoin = "round";
  ctx.lineWidth = options.line ?? size * .09;
  ctx.strokeStyle = cssColor(value3);
  paintIcePolygon(ctx, [[0, -size], [value4, -ratio], [0, 0], [-value4, -ratio]], color);
  paintIcePolygon(ctx, [[-value4, -ratio], [0, 0], [0, size], [-value4, ratio]], value);
  paintIcePolygon(ctx, [[value4, -ratio], [0, 0], [0, size], [value4, ratio]], value2);
  ctx.save();
  ctx.globalAlpha = .34;
  ctx.lineWidth = size * .055;
  for (let index = 1; index < 6; index++) {
    const ratio2 = index / 6;
    ctx.beginPath();
    ctx.moveTo(-value4 * ratio2, -ratio * ratio2 + size * .13);
    ctx.lineTo(-value4 * ratio2, size - ratio * ratio2 - size * .13);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.transform(hexHeight, -.5, 0, 1, 0, 0);
  environmentPaintText(ctx, options.num ?? "9", size * .5, size * .52, size * .62, size * .66, {
    color
  });
  ctx.restore();
  ctx.strokeStyle = cssColor("#ffffff", .85);
  ctx.lineWidth = size * .045;
  ctx.beginPath();
  ctx.moveTo(-value4 * .62, -ratio * 1.1);
  ctx.lineTo(-value4 * .12, -ratio * 1.68);
  ctx.stroke();
  ctx.strokeStyle = cssColor(value3);
  ctx.lineWidth = options.line ?? size * .09;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(value4, -ratio);
  ctx.lineTo(value4, ratio);
  ctx.lineTo(0, size);
  ctx.lineTo(-value4, ratio);
  ctx.lineTo(-value4, -ratio);
  ctx.closePath();
  ctx.moveTo(-value4, -ratio);
  ctx.lineTo(0, 0);
  ctx.lineTo(value4, -ratio);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, size);
  ctx.stroke();
  ctx.restore();
}
function paintStripes(ctx, x, y, width, height, stripeWidth = 24, primary = safetyAmber, secondary = iceInk) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.fillStyle = cssColor(primary);
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = cssColor(secondary);
  for (let index = -height; index < width + height; index += stripeWidth * 2) {
    ctx.beginPath();
    ctx.moveTo(x + index, y + height);
    ctx.lineTo(x + index + stripeWidth, y + height);
    ctx.lineTo(x + index + stripeWidth + height, y);
    ctx.lineTo(x + index + height, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function distressIceSign(ctx, width, height, amount = .3) {
  for (let index = 0; index < width; index += 27.8) {
    ctx.fillStyle = cssColor("#02060a", amount);
    ctx.fillRect(index, 0, 6, height);
    ctx.fillStyle = cssColor("#cfe6f2", amount * .25);
    ctx.fillRect(index + 13, 0, 4, height);
  }
}
function paintWinterPoster(ctx, width, height, random) {
  const linearGradient = ctx.createLinearGradient(0, 0, 0, height);
  linearGradient.addColorStop(0, "#0f2c42");
  linearGradient.addColorStop(1, "#0b1c2c");
  ctx.fillStyle = linearGradient;
  ctx.fillRect(0, 0, width, height);
  const value = width * .5;
  const value2 = height * .46;
  const value3 = height * .4;
  paintStarburst(ctx, value, value2, width * .8, 15, "#17415a", .1);
  paintHalftone(ctx, 0, height * .62, width, height * .38, "#1f6070", 15, 0, .75);
  const radialGradient = ctx.createRadialGradient(value, value2 + value3 * .1, value3 * .1, value, value2 + value3 * .1, value3 * .66);
  radialGradient.addColorStop(0, "#fff0b8");
  radialGradient.addColorStop(.55, "#ffb03c");
  radialGradient.addColorStop(1, "#f0641c");
  const value4 = hexHeight * value3;
  paintIcePolygon(ctx, [[value, value2 - value3], [value + value4, value2 - value3 / 2], [value + value4, value2 + value3 / 2], [value, value2 + value3], [value - value4, value2 + value3 / 2], [value - value4, value2 - value3 / 2]], "#2f7f9a");
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(value, value2 - value3);
  ctx.lineTo(value + value4, value2 - value3 / 2);
  ctx.lineTo(value + value4, value2 + value3 / 2);
  ctx.lineTo(value, value2 + value3);
  ctx.lineTo(value - value4, value2 + value3 / 2);
  ctx.lineTo(value - value4, value2 - value3 / 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = radialGradient;
  ctx.beginPath();
  ctx.arc(value, value2 + value3 * .1, value3 * .55, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#ffb03c";
  ctx.lineCap = "round";
  ctx.lineWidth = value3 * .075;
  for (let index = 0; index < 14; index++) {
    const value5 = index / 14 * 6.2832;
    ctx.beginPath();
    ctx.moveTo(value + Math.cos(value5) * value3 * .64, value2 + value3 * .1 + Math.sin(value5) * value3 * .64);
    ctx.lineTo(value + Math.cos(value5) * value3 * (.78 + index % 2 * .1), value2 + value3 * .1 + Math.sin(value5) * value3 * (.78 + index % 2 * .1));
    ctx.stroke();
  }
  ctx.strokeStyle = iceInk;
  ctx.lineWidth = value3 * .04;
  for (const item of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(value + item * value3 * .2, value2 + value3 * .02, value3 * .1, .25, 2.9);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(value + value3 * .02, value2 + value3 * .2, value3 * .1, .4, 2.4);
  ctx.stroke();
  ctx.restore();
  paintIcePolygon(ctx, [[value, value2 - value3], [value + value4, value2 - value3 / 2], [value, value2], [value - value4, value2 - value3 / 2]], "#e8fbff", .42);
  paintIcePolygon(ctx, [[value + value4, value2 - value3 / 2], [value + value4, value2 + value3 / 2], [value, value2 + value3], [value, value2]], "#0f4a70", .36);
  paintIcePolygon(ctx, [[value - value4, value2 - value3 / 2], [value, value2], [value, value2 + value3], [value - value4, value2 + value3 / 2]], "#9be0ee", .12);
  ctx.strokeStyle = "#eafcff";
  ctx.lineWidth = value3 * .03;
  ctx.beginPath();
  ctx.moveTo(value - value4, value2 - value3 / 2);
  ctx.lineTo(value, value2);
  ctx.lineTo(value + value4, value2 - value3 / 2);
  ctx.moveTo(value, value2);
  ctx.lineTo(value, value2 + value3);
  ctx.stroke();
  ctx.strokeStyle = iceInk;
  ctx.lineWidth = value3 * .055;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(value, value2 - value3);
  ctx.lineTo(value + value4, value2 - value3 / 2);
  ctx.lineTo(value + value4, value2 + value3 / 2);
  ctx.lineTo(value, value2 + value3);
  ctx.lineTo(value - value4, value2 + value3 / 2);
  ctx.lineTo(value - value4, value2 - value3 / 2);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = cssColor("#ffffff", .9);
  ctx.lineWidth = value3 * .028;
  ctx.beginPath();
  ctx.moveTo(value - value4 * .84, value2 - value3 * .36);
  ctx.lineTo(value - value4 * .84, value2 + value3 * .1);
  ctx.moveTo(value - value4 * .84, value2 + value3 * .22);
  ctx.lineTo(value - value4 * .84, value2 + value3 * .3);
  ctx.stroke();
  const options = {
    stroke: {
      color: iceInk,
      width: 9
    },
    shadow: {
      color: "#a03a10",
      x: 9,
      y: 11
    }
  };
  environmentPaintText(ctx, "SUN", width * .155, height * .45, width * .23, height * .36, {
    color: "#ffc04a",
    ...options
  });
  environmentPaintText(ctx, "ON ICE", width * .84, height * .45, width * .27, height * .36, {
    color: "#bfeaf4",
    stroke: options.stroke,
    shadow: {
      color: "#1b5a7a",
      x: 9,
      y: 11
    }
  });
  environmentPaintText(ctx, "BACK IN FEBRUARY", width * .84, height * .685, width * .27, height * .075, {
    color: frostGrey,
    width: "expanded",
    stretch: true
  });
  paintDrips(ctx, width * .06, width * .26, height * .62, "#ffc04a", random, {
    n: 7,
    length: height * .13,
    width: 5
  });
  paintGlow(ctx, width * .93, height * .18, height * .09, "#86d8ea", random, .5);
  paintTag(ctx, "zero says hello", width * .17, height * .83, width * .2, height * .1, "#6fc0d2", random);
  distressIceSign(ctx, width, height);
}
function paintContainerStack(ctx, x, y, width, height, seed) {
  const value = width * .42;
  const values = [cargoOrange, "#1f4a68", "#8fc4d4", "#b0481a", "#2b6079", "#d3a04a"];
  [3, 4, 3, 2].forEach((item, index) => {
    for (let index2 = 0; index2 < item; index2++) {
      const value2 = x + (index2 - item / 2) * width + height * index * width * .16;
      const value3 = y + index * value + 6;
      ctx.fillStyle = cssColor(blendColors(values[(index2 * 2 + index * 3) % values.length], "#0c2437", .12 + index * .16));
      ctx.fillRect(value2 + 2, value3 + 2, width - 4, value - 4);
      ctx.fillStyle = cssColor("#04101a", .3);
      for (let index3 = 12; index3 < width - 8; index3 += 13) {
        ctx.fillRect(value2 + index3, value3 + 7, 4.5, value - 14);
      }
      ctx.strokeStyle = iceInk;
      ctx.lineWidth = 4;
      ctx.strokeRect(value2 + 2, value3 + 2, width - 4, value - 4);
    }
  });
  const apply = (first, second) => [x + height * first * width, y - second * width];
  paintIcePolygon(ctx, [apply(-1.7, 0), apply(-1.1, .42), apply(-.62, .5), apply(-.1, 1.02), apply(.38, .62), apply(.9, .5), apply(1.7, 0)], "#d8eef4");
  paintIcePolygon(ctx, [apply(-.1, 1.02), apply(.38, .62), apply(.9, .5), apply(1.7, 0), apply(.5, 0), apply(.12, .44)], "#6fb0c6");
  paintIcePolygon(ctx, [apply(-1.7, 0), apply(-1.1, .42), apply(-.8, .1), apply(-.3, 0)], "#9fd0de");
  ctx.strokeStyle = iceInk;
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.beginPath();
  [apply(-1.7, 0), apply(-1.1, .42), apply(-.62, .5), apply(-.1, 1.02), apply(.38, .62), apply(.9, .5), apply(1.7, 0)].forEach(([item, item2], index) => index ? ctx.lineTo(item, item2) : ctx.moveTo(item, item2));
  ctx.stroke();
  paintGlow(ctx, x, y - width * .5, width * .9, "#e6f6fa", seed, .18);
}
function paintColdStorage(ctx, width, height, random) {
  const linearGradient = ctx.createLinearGradient(0, 0, 0, height);
  linearGradient.addColorStop(0, "#7c3010");
  linearGradient.addColorStop(.6, "#a9471a");
  ctx.fillStyle = linearGradient;
  ctx.fillRect(0, 0, width, height);
  paintStarburst(ctx, width * .5, height * .62, width * .8, 13, "#8e3a14", .06);
  paintHalftone(ctx, 0, height * .3, width, height * .32, "#c9622a", 15, 0, .6);
  const value = height * .62;
  const linearGradient2 = ctx.createLinearGradient(0, value, 0, height);
  linearGradient2.addColorStop(0, "#1b5470");
  linearGradient2.addColorStop(1, "#0a2032");
  ctx.fillStyle = linearGradient2;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let index = 0; index <= width; index += 24) {
    ctx.lineTo(index, value + Math.sin(index * .021) * 5 + Math.sin(index * .047) * 3);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  paintContainerStack(ctx, width * .17, value, width * .075, 1, random);
  paintContainerStack(ctx, width * .83, value, width * .075, -1, random);
  ctx.strokeStyle = "#a8dbe6";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let index2 = 0; index2 <= width; index2 += 24) {
    const value2 = value + Math.sin(index2 * .021) * 5 + Math.sin(index2 * .047) * 3;
    if (index2) {
      ctx.lineTo(index2, value2);
    } else {
      ctx.moveTo(index2, value2);
    }
  }
  ctx.stroke();
  environmentPaintText(ctx, "COLD STORAGE", width * .5, height * .235, width * .93, height * .33, {
    color: "#d2eef5",
    stroke: {
      color: iceInk,
      width: 11
    },
    shadow: {
      color: "#1a4f6d",
      x: 11,
      y: 13
    },
    width: "expanded",
    stretch: true
  });
  paintDrips(ctx, width * .05, width * .95, height * .39, "#d2eef5", random, {
    n: 20,
    length: height * .09,
    width: 7
  });
  environmentPaintText(ctx, "NO SUN  NO PROBLEM", width * .5, height * .53, width * .36, height * .07, {
    color: "#ffd9a6",
    width: "expanded"
  });
  paintTag(ctx, "noor was not here", width * .5, height * .71, width * .2, height * .08, "#7fc4d6", random);
  distressIceSign(ctx, width, height);
}
const icePosters = {
  sun: (drawing, y, z) => {
    drawing.fillStyle = "#07151f";
    drawing.fillRect(0, 0, y, z);
    environmentPaintText(drawing, "NEXT SUNRISE", y * .5, z * .2, y * .86, z * .18, {
      color: "#86d8ea",
      width: "expanded"
    });
    environmentPaintText(drawing, "FEB 4", y * .5, z * .6, y * .84, z * .44, {
      color: "#ffb450",
      width: "expanded",
      stretch: true
    });
    environmentPaintText(drawing, "WEATHER PERMITTING", y * .5, z * .91, y * .7, z * .08, {
      color: "#5f8ea0",
      width: "expanded"
    });
  },
  frozen: (drawing, y, z) => {
    drawing.fillStyle = cssColor(blendColors(portNavy, "#000000", .2));
    drawing.fillRect(0, 0, y, z);
    paintIceCube(drawing, z * .5, z * .5, z * .38);
    environmentPaintText(drawing, "KEEP FROZEN", y * .5 + z * .42, z * .36, y - z * 1.15, z * .34, {
      color: iceBlue,
      width: "expanded"
    });
    environmentPaintText(drawing, "THIS SIDE UP, ANKLES DOWN", y * .5 + z * .42, z * .72, y - z * 1.2, z * .14, {
      color: "#d9a060",
      width: "expanded"
    });
  }
};
const nightUniform = {
  value: 0
};
function addNightTint(shader, strength = 1) {
  shader.uniforms.uNight = nightUniform;
  shader.fragmentShader = shader.fragmentShader.replace(...appendChunk("common", "uniform float uNight;")).replace(...prependChunk("opaque_fragment", `
      if ( uNight > 0.004 ) {
        vec3 w = vRlWorld; float t = uTime, s = w.x * 0.085 + w.z * 0.055 + w.y * 0.03;
        float a = kNoise( vec2( s + t * 0.10, t * 0.045 ) ), b = kNoise( vec2( s * 2.6 - t * 0.17, 5.0 + t * 0.07 ) ), band = smoothstep( 0.38, 0.88, a * 0.72 + b * 0.46 );
        float ray = 0.55 + 0.45 * kNoise( vec2( ( w.x + w.z * 0.7 ) * 1.15 + t * 0.42, 9.0 + t * 0.2 ) );
        outgoingLight += mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.25, 0.45, 0.30 ) ) ), 0.72 ) * mix( uLightsColor, vec3( 1.0 ), 0.06 ) * ( band * ray * 5.0 + 0.45 ) * ( 0.45 + 0.55 * max( kN0.y, 0.0 ) ) * uNight * ${strength.toFixed(2)};
      }`));
}
function tintYardMaterials(court) {
  for (const [layer, layer2] of court.b.layers) {
    const value = /^(decal|board):/.test(layer) ? 1 : /^(matte|satin|metal|wood)$/.test(layer) ? .8 : 0;
    if (value) {
      modifyShader(layer2.material, `sky${value}`, value2 => addNightTint(value2, value));
    }
  }
}
function buildGridSurface(layer, columns, rows, point, options = {}) {
  const value = columns + 1;
  const items = [];
  let ratio = 1 / 0;
  let ratio2 = -1 / 0;
  for (let index = 0; index <= rows; index++) {
    for (let index2 = 0; index2 <= columns; index2++) {
      const value2 = point(index2 / columns, index / rows);
      items.push(value2);
      ratio = Math.min(ratio, value2[1]);
      ratio2 = Math.max(ratio2, value2[1]);
    }
  }
  const float32Array = new Float32Array(items.length * 3);
  const apply = (x, y, z) => {
    const item = items[x];
    const item2 = items[y];
    const item3 = items[z];
    const value5 = item2[0] - item[0];
    const value6 = item2[1] - item[1];
    const value7 = item2[2] - item[2];
    const value8 = item3[0] - item[0];
    const value9 = item3[1] - item[1];
    const value10 = item3[2] - item[2];
    const value11 = value6 * value10 - value7 * value9;
    const value12 = value7 * value8 - value5 * value10;
    const value13 = value5 * value9 - value6 * value8;
    for (const item4 of [x, y, z]) {
      float32Array[item4 * 3] += value11;
      float32Array[item4 * 3 + 1] += value12;
      float32Array[item4 * 3 + 2] += value13;
    }
  };
  for (let index3 = 0; index3 < rows; index3++) {
    for (let index4 = 0; index4 < columns; index4++) {
      const value3 = index4 + index3 * value;
      apply(value3, value3 + 1, value3 + value + 1);
      apply(value3, value3 + value + 1, value3 + value);
    }
  }
  layer.begin(options, ratio, ratio2);
  const vertexCount = layer.vertexCount;
  items.forEach((item, index7) => {
    const value5 = float32Array[index7 * 3];
    const value6 = float32Array[index7 * 3 + 1];
    const value7 = float32Array[index7 * 3 + 2];
    const matches = value5 * value5 + value6 * value6 + value7 * value7 < 1e-14;
    const ratio3 = index7 % value / columns;
    const ratio4 = Math.floor(index7 / value) / rows;
    const value8 = options.uv ? options.uv(ratio3, ratio4) : [ratio3, ratio4];
    layer.v(item[0], item[1], item[2], matches ? 0 : value5, matches ? 1 : value6, matches ? 0 : value7, value8[0], value8[1], options.tone ? options.tone(ratio3, ratio4) : 1);
  });
  for (let index5 = 0; index5 < rows; index5++) {
    for (let index6 = 0; index6 < columns; index6++) {
      const value4 = vertexCount + index6 + index5 * value;
      layer.quad(value4, value4 + 1, value4 + value + 1, value4 + value);
    }
  }
  layer.end();
}
function iceShaderDefines(material) {
  material.defines = {
    ...material.defines,
    USE_UV: ""
  };
  return material;
}
const snowRipple = (x, z, seed = 0) => Math.sin(x * 1.7 + seed * 3.1 + Math.sin(z * 1.3 + seed) * 1.2) * .55 + Math.sin(x * 3.9 - z * 2.7 + seed * 7.7) * .3 + Math.sin(x * 8.3 + z * 6.1 + seed * 1.9) * .15;
function snowLayer(court) {
  return court.b.layer("snow", () => modifyShader(court.surface({
    roughness: .96,
    paint: .16,
    cover: undefined,
    backlight: {
      color: "#4fbfd0",
      amount: .1,
      power: 2.4
    }
  }), "snow", value => {
    value.fragmentShader = value.fragmentShader.replace(...prependChunk("alphamap_fragment", `{
        kH += ( kNoise( vRlWorld.xz * 5.0 + vRlWorld.y * 3.0 ) * 0.03 + kNoise( vRlWorld.xz * 17.0 + vRlWorld.y * 9.0 ) * 0.008 );
        diffuseColor.rgb *= mix( vec3( 0.80, 0.90, 1.06 ), vec3( 1.0 ), smoothstep( 0.1, 0.8, kN0.y ) );
      }`)).replace(...appendChunk("emissivemap_fragment", `{
        vec3 g = vRlWorld * 55.0; vec2 cell = floor( g.xz ) + floor( g.y ) * vec2( 37.0, 17.0 ); vec3 V = normalize( cameraPosition - vRlWorld ); float r = kHash( cell );
        float twinkle = smoothstep( 0.985, 1.0, sin( dot( V, vec3( 61.0, 47.0, 53.0 ) ) * ( 1.0 + r ) + r * 90.0 ) );
        totalEmissiveRadiance += vec3( 0.75, 0.9, 1.0 ) * twinkle * step( 0.93, r ) * ( 1.0 - smoothstep( 0.012, 0.05, fwidth( g.x ) * 0.018 + fwidth( g.z ) * 0.018 ) ) * 0.9;
      }`));
    addNightTint(value, .5);
  }), {
    cast: false,
    seg: 1.6
  });
}
const driftOutline = [[-1, -.4], [-1.02, .4], [-.9, .86], [-.45, 1], [.45, 1], [.9, .86], [1.02, .4], [1, -.4]];
function addSnowDrift(court, options) {
  const value = options.h ?? .2;
  const value2 = options.seed ?? court.rng.next() * 40;
  const value3 = options.detail ?? 1;
  const values = value3 === 0 ? [driftOutline[0], driftOutline[1], driftOutline[6], driftOutline[7]] : driftOutline;
  const value4 = value3 === 0 ? 1 : Math.max(2, Math.round(options.w / (value3 === 2 ? .62 : 1.6)));
  const items = [];
  const ratio = values.length / 2;
  for (let index = 0; index < ratio; index++) {
    items.push(values[index]);
  }
  for (let index2 = 1; index2 < value4; index2++) {
    items.push([values[ratio - 1][0] * (1 - 2 * index2 / value4), 1]);
  }
  for (let index3 = ratio; index3 < values.length; index3++) {
    items.push(values[index3]);
  }
  buildGridSurface(snowLayer(court), items.length - 1, values.length - 1, (first, second) => {
    const item = items[Math.round(first * (items.length - 1))];
    const value5 = values[Math.round(second * (values.length - 1))];
    const ratio2 = item[0] * options.w / 2;
    const ratio3 = -value5[0] * options.d / 2;
    const minValue = Math.min(item[1], value5[1]);
    const value6 = value3 ? snowRipple(ratio2, ratio3 * 1.3, value2) : 0;
    const value7 = Math.max(Math.abs(item[0]), Math.abs(value5[0])) > .95 ? value6 * .05 : 0;
    return [ratio2 + Math.sign(item[0]) * value7, minValue * value * (1 + value6 * .42) - (minValue < 0 ? Math.max(0, value6) * .05 : 0), ratio3 - Math.sign(value5[0]) * value7];
  }, {
    at: options.at,
    rot: [0, options.ry ?? 0, options.tilt ?? 0],
    color: options.color ?? portSteel
  });
}
function addSnowBank(court, path, options) {
  const values = [[-.5, -.02], [-.42, .42], [-.24, .86], [-.04, 1], [.16, .8], [.34, .38], [.52, .09], [.66, -.02]];
  const value = options.seed ?? court.rng.next() * 50;
  const items = [0];
  for (let index = 1; index < path.length; index++) {
    items.push(items[index - 1] + Math.hypot(path[index][0] - path[index - 1][0], path[index][2] - path[index - 1][2]));
  }
  const item = items[items.length - 1];
  const apply = value3 => {
    let result = 1;
    for (; result < path.length - 1 && items[result] < value3;) {
      result++;
    }
    const value4 = path[result - 1];
    const value5 = path[result];
    const value6 = items[result] - items[result - 1] || 1;
    const ratio = (value3 - items[result - 1]) / value6;
    return [[value4[0] + (value5[0] - value4[0]) * ratio, value4[1] + (value5[1] - value4[1]) * ratio, value4[2] + (value5[2] - value4[2]) * ratio], [(value5[0] - value4[0]) / value6, (value5[2] - value4[2]) / value6]];
  };
  const maxValue = Math.max(3, Math.round(item / (options.step ?? .7)));
  const value2 = options.lumps ?? .45;
  buildGridSurface(snowLayer(court), values.length - 1, maxValue, (first, second) => {
    const value3 = second * item;
    const [value4, value5] = apply(value3);
    const value6 = values[Math.round(first * (values.length - 1))];
    const value7 = snowRipple(value3, 0, value);
    const minValue = Math.min(1, Math.min(second, 1 - second) * item * .8 + .12);
    const value8 = options.h * minValue * (1 + value7 * value2) * (value6[1] > 0 ? 1 + snowRipple(value3 * 1.9, value6[0] * 5, value + 4) * .16 : 1);
    const value9 = options.w * (1 + snowRipple(value3 * .8, 3, value + 9) * .22) * (.5 + .5 * minValue);
    return [value4[0] - value5[1] * value6[0] * value9, value4[1] + value6[1] * value8, value4[2] + value5[0] * value6[0] * value9];
  }, {
    color: options.color ?? portSteel
  });
}
function addIcicles(court, from, to, options = {}) {
  const value = court.std("gloss");
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const rounded = Math.round((options.n ?? distance * 4.5) * (court.quality.detail ? 1 : .5));
  const seededRandom = new SeededRandom(`ice${options.seed ?? court.rng.int(1e6)}`);
  const value2 = seededRandom.next() * 30;
  value.begin({
    color: options.color ?? "#9db9ca",
    top: "#7f9db2"
  }, from[1] - .4, from[1]);
  for (let index = 0; index < rounded; index++) {
    const ratio = (index + seededRandom.next()) / rounded;
    const value3 = from[0] + (to[0] - from[0]) * ratio;
    const value4 = from[1] + (to[1] - from[1]) * ratio;
    const value5 = from[2] + (to[2] - from[2]) * ratio;
    const maxValue = Math.max(0, snowRipple(ratio * distance * .9, 1, value2) * .75 + .35);
    const value6 = (options.len ?? .3) * maxValue * seededRandom.range(.35, 1.15);
    if (value6 < .03) {
      continue;
    }
    const value7 = (options.r ?? .016) * (.6 + value6 * 1.6);
    const value8 = value.v(value3 + seededRandom.gauss() * .01, value4 - value6, value5 + seededRandom.gauss() * .01, 0, -1, 0);
    const vertexCount = value.vertexCount;
    for (let index2 = 0; index2 < 4; index2++) {
      const value9 = index2 * 1.5708 + .6;
      value.v(value3 + Math.sin(value9) * value7, value4 + .01, value5 + Math.cos(value9) * value7, Math.sin(value9), .1, Math.cos(value9));
    }
    for (let index3 = 0; index3 < 4; index3++) {
      value.tri(value8, vertexCount + (index3 + 1) % 4, vertexCount + index3);
    }
  }
  value.end();
}
function addSnowCap(court, options) {
  const value = options.seed ?? court.rng.next() * 40;
  buildGridSurface(snowLayer(court), 20, 8, (first, second) => {
    const value2 = first * Math.PI * 2;
    const value3 = second * Math.PI * .5;
    const sine = Math.sin(value2);
    const cosine = Math.cos(value2);
    const value4 = Math.abs(snowRipple(sine * 2.6, cosine * 2.6 + second * 3.1, value + 5)) - .3;
    const value5 = Math.cos(value3) ** .8 * options.r * (1 + snowRipple(sine * 2.2, cosine * 2.2 + second * 2, value) * .2 + value4 * .16);
    return [sine * value5, Math.sin(value3) * options.h * (1 + snowRipple(sine * 3, second * 3, value + 2) * .12 + value4 * .22) - .04, cosine * value5 * (options.squash ?? 1)];
  }, {
    at: options.at,
    color: options.color ?? portSteel,
    tone: (first, second) => .86 + .14 * second
  });
}
const containerWidth = 2.44;
const containerHeight = 2.59;
const containerLength = feet => feet === 40 ? 12.19 : feet === 20 ? 6.06 : 2.99;
const containerFaces = {
  side20: 0,
  door: 1,
  plain: 2,
  roof: 3,
  reefer: 4,
  side40: 5,
  side10: 6
};
const containerStride = 100;
function containerLayer(court) {
  return court.b.layer("boxes", () => modifyShader(iceShaderDefines(court.surface({
    roughness: .56,
    metalness: .12,
    paint: .42,
    streaks: {
      color: "#33241c",
      amount: .2
    }
  })), "boxes", value => {
    value.fragmentShader = value.fragmentShader.replace(...prependChunk("alphamap_fragment", `{
        float id = floor( vUv.x / ${containerStride}.0 ); vec2 q = vec2( vUv.x - id * ${containerStride}.0 - 10.0, vUv.y ), fq = max( fwidth( vUv ), vec2( 1e-5 ) );
        float L = id < 0.5 ? 6.06 : id < 2.5 ? 2.44 : id < 3.5 ? 2.44 : id < 4.5 ? 2.44 : id < 5.5 ? 12.19 : 2.99, H = 2.59;
        vec2 e = vec2( min( q.x, L - q.x ), min( q.y, H - q.y ) );
        float roof = step( 2.5, id ) * step( id, 3.5 ), door = step( 0.5, id ) * step( id, 1.5 ), reef = step( 3.5, id ) * step( id, 4.5 );
        // Frame: posts, bottom and top rail.
        float post = kStep( 0.15 - e.x, fq.x ), rails = max( kStep( 0.17 - q.y, fq.y ), kStep( q.y - H + 0.13, fq.y ) ), frame = max( post, rails ) * ( 1.0 - roof );
        // Ribs: a trapezoid every 28 cm, one flank in the light and one in the shade. On doors shallow, on refrigeration units none.
        float p0 = q.x / 0.278, pw = fq.x / 0.278, inner = kPulse( p0 - 0.50, 0.30, pw ), down = kPulse( p0 - 0.30, 0.20, pw ), up = kPulse( p0 - 0.80, 0.20, pw );
        float vis = 1.0 - smoothstep( 0.22, 0.75, pw ), t = fract( p0 ), rib = smoothstep( 0.50, 0.30, t ) + smoothstep( 0.80, 1.0, t ), ribs = ( 1.0 - frame ) * ( 1.0 - reef ) * mix( 1.0, 0.4, door ) * ( 1.0 - roof );
        diffuseColor.rgb *= 1.0 + ribs * ( 0.22 * up - 0.18 * inner - 0.46 * down );
        kH += rib * 0.030 * vis * ribs + frame * 0.03 * ( 1.0 - smoothstep( 0.03, 0.1, fq.x ) );
        diffuseColor.rgb *= 1.0 - frame * 0.30;
        // The line of shadow beside a frame member.
        float in1 = min( e.x - 0.15, min( q.y - 0.17, H - 0.13 - q.y ) ); diffuseColor.rgb *= 1.0 - 0.45 * exp( -max( in1, 0.0 ) * 26.0 ) * step( 0.0, in1 ) * ( 1.0 - roof );
        // Corner castings with their oval hole.
        float iron = kStep( 0.17 - e.x, fq.x ) * max( kStep( 0.12 - q.y, fq.y ), kStep( q.y - H + 0.12, fq.y ) ) * ( 1.0 - roof );
        vec2 hole = vec2( e.x - 0.085, ( q.y < 1.0 ? q.y : H - q.y ) - 0.06 ) / vec2( 0.045, 0.03 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.15, 0.17 ), iron );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.006 ), iron * smoothstep( 1.25, 0.85, length( hole ) ) );
        if ( door > 0.5 ) {
          float gap = kLine( q.x - 1.22, 0.022, fq.x ) * ( 1.0 - rails ), h1 = kLine( q.y - 0.95, 0.5, fq.y );
          float bars = 0.0, sh1 = 0.0; for ( int i = 0; i < 4 * K_ONE; i++ ) { float x = i == 0 ? 0.44 : i == 1 ? 0.92 : i == 2 ? 1.52 : 2.0; bars = max( bars, kLine( q.x - x, 0.036, fq.x ) ); sh1 = max( sh1, kLine( q.x - x - 0.034, 0.036, fq.x ) ); }
          float plates = max( kLine( q.y - 0.42, 0.06, fq.y ), max( kLine( q.y - 1.05, 0.09, fq.y ), kLine( q.y - 2.22, 0.06, fq.y ) ) ) * step( 0.24, e.x ) * step( 0.06, abs( q.x - 1.22 ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.006 ), max( gap, sh1 * 0.55 * ( 1.0 - rails ) ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.20, 0.235, 0.26 ), max( bars * ( 1.0 - rails ), plates * 0.55 ) ); kH += bars * 0.02;
        }
        if ( reef > 0.5 ) {
          // Cooling unit: white panel, fan behind a grille, control box, cable.
          vec2 p = q - vec2( 1.22, 1.62 ); float d = length( p ), pan = kStep( 0.16 - abs( q.x - 1.22 ) + 0.86, fq.x ) * kStep( q.y - 0.2, fq.y ) * kStep( 2.4 - q.y, fq.y );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.30, 0.35, 0.385 ), pan );
          float fan = kStep( 0.46 - d, fq.x ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.014, 0.018, 0.022 ), fan );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.19, 0.21 ), fan * kPulse( d / 0.075, 0.24, fq.x / 0.075 ) );
          diffuseColor.rgb *= 1.0 - 0.5 * pan * kPulse( q.y / 0.075, 0.3, fq.y / 0.075 ) * step( q.y, 0.92 ) * step( 0.42, q.y ) * step( abs( q.x - 1.05 ), 0.6 );
          vec2 b = abs( q - vec2( 1.92, 1.18 ) ) - vec2( 0.16, 0.2 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.05, 0.065, 0.08 ), kStep( -max( b.x, b.y ), fq.x ) );
        }
        // Drift packs into the grooves near the ground and lies on every ledge; from the top rail meltwater froze in threads.
        float wy = vRlWorld.y, gr = kNoise( vec2( q.x * 13.0 + id * 5.0, wy * 11.0 ) ) * 0.6 + kNoise( vec2( q.x * 37.0, wy * 31.0 + id ) ) * 0.4, cl = kNoise( vec2( q.x * 1.3 + vRlWorld.z, wy * 1.6 + id ) );
        float g0 = clamp( 1.0 - wy / ( 0.30 + 1.15 * cl ), 0.0, 1.0 ) * mix( 0.62, 1.0, max( inner, 1.0 - ribs ) ), low = smoothstep( 0.20, 0.95, g0 * ( 0.62 + 0.95 * gr ) );
        float ledge = max( kLine( q.y - 0.185, 0.05, fq.y ), kLine( H - q.y - 0.02, 0.05, fq.y ) ) * smoothstep( 0.35, 0.60, cl + 0.25 * gr );
        float col = floor( q.x / 0.139 ), hr = kHash( vec2( col, id * 17.0 + floor( wy / 2.6 ) ) ), run = 0.15 + 1.1 * hr * hr, thread = kLine( fract( q.x / 0.139 ) - 0.5, 0.26 * ( 1.0 - clamp( ( H - 0.13 - q.y ) / run, 0.0, 1.0 ) ), fq.x / 0.139 ) * step( H - 0.13 - q.y, run ) * step( 0.55, kHash( col + id ) );
        float fr = clamp( low + ledge + thread * 0.6 * step( q.y, H - 0.13 ), 0.0, 1.0 ) * ( 1.0 - roof );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.190, 0.265, 0.350 ), fr * 0.80 ); kRgh += fr * 0.35;
      }`)).replace(...appendChunk("emissivemap_fragment", `{
        // Status lamp of every running refrigeration unit.
        float id = floor( vUv.x / ${containerStride}.0 ); if ( id > 3.5 && id < 4.5 ) {
          vec2 d = vec2( vUv.x - id * ${containerStride}.0 - 11.92, vUv.y - 1.30 ); float px = fwidth( vUv.x ), r = max( 0.022, px * 1.1 );
          totalEmissiveRadiance += vec3( 0.12, 1.6, 0.5 ) * smoothstep( r * 1.6, r * 0.4, length( d ) ) * min( 1.0, 0.05 / max( px, 0.01 ) );
        }
      }`));
    addNightTint(value);
  }), {
    cast: true,
    uv: true,
    seg: 2.6
  });
}
function addContainer(court, options) {
  const value = options.len ?? 20;
  const value2 = containerLength(value);
  const containerWidth2 = containerWidth;
  const containerHeight2 = containerHeight;
  const detail = options.detail ?? 1;
  const value3 = options.skip ?? "";
  const ratio = value2 / 2;
  const ratio2 = containerWidth2 / 2;
  const value4 = containerLayer(court);
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot
  }, () => {
    const color = options.color;
    const apply = (value10, value11, value12, value13, value14, value15, value16 = 1) => {
      const value17 = value10 * containerStride + 10;
      const value18 = detail === 2 ? 1.3 : detail === 1 ? 3 : 99;
      value4.patch(value12, value13, value14, value15, {
        rect: [value17, 0, value17 + value11, containerHeight2],
        color: value16 === 1 ? color : scaleColor(color, value16),
        foot: detail ? .3 : 0,
        nu: Math.max(1, Math.round(value11 / value18)),
        nv: detail === 2 ? 2 : 1
      });
    };
    const value5 = value === 40 ? containerFaces.side40 : value === 20 ? containerFaces.side20 : containerFaces.side10;
    if (!value3.includes("+z")) {
      apply(value5, value2, [-ratio, 0, ratio2], [ratio, 0, ratio2], [ratio, containerHeight2, ratio2], [-ratio, containerHeight2, ratio2]);
    }
    if (!value3.includes("-z")) {
      apply(value5, value2, [ratio, 0, -ratio2], [-ratio, 0, -ratio2], [-ratio, containerHeight2, -ratio2], [ratio, containerHeight2, -ratio2]);
    }
    if (!value3.includes("+x")) {
      apply(containerFaces.door, containerWidth2, [ratio, 0, ratio2], [ratio, 0, -ratio2], [ratio, containerHeight2, -ratio2], [ratio, containerHeight2, ratio2], .96);
    }
    if (!value3.includes("-x")) {
      apply(options.reefer ? containerFaces.reefer : containerFaces.plain, containerWidth2, [-ratio, 0, -ratio2], [-ratio, 0, ratio2], [-ratio, containerHeight2, ratio2], [-ratio, containerHeight2, -ratio2], .96);
    }
    if (!value3.includes("+y")) {
      value4.patch([-ratio, containerHeight2, ratio2], [ratio, containerHeight2, ratio2], [ratio, containerHeight2, -ratio2], [-ratio, containerHeight2, -ratio2], {
        rect: [containerFaces.roof * containerStride + 10, 0, containerFaces.roof * containerStride + 10 + value2, containerWidth2],
        color: scaleColor(color, .8),
        nu: detail === 2 ? 4 : 1,
        nv: 1
      });
    }
    if (detail === 2) {
      const value6 = court.std("metal");
      const color2 = scaleColor(color, .62);
      const options2 = {
        seg: 2.4
      };
      for (const item of [-1, 1]) {
        for (const item2 of [.075, containerHeight2 - .055]) {
          value6.box(value2 - .3, item2 < 1 ? .15 : .11, .05, {
            at: [0, item2, item * (ratio2 + .004)],
            color: color2,
            ...options2
          });
        }
        for (const item3 of [-1, 1]) {
          value6.box(.15, containerHeight2 - .24, .15, {
            at: [item3 * (ratio - .062), containerHeight2 / 2, item * (ratio2 - .062)],
            color: color2,
            bevel: .012,
            foot: .3,
            seg: 1.3
          });
          for (const item4 of [.06, containerHeight2 - .055]) {
            value6.box(.18, .12, .17, {
              at: [item3 * (ratio - .074), item4, item * (ratio2 - .067)],
              color: "#5f6b75",
              ...options2
            });
          }
        }
      }
      if (!value3.includes("+x")) {
        for (const item5 of [-.78, -.3, .3, .78]) {
          value6.pipe([ratio + .05, .16, item5], [ratio + .05, containerHeight2 - .14, item5], .018, {
            color: "#76838d",
            sides: 6,
            seg: 3
          });
        }
        for (const item6 of [-.54, .54]) {
          value6.box(.03, .035, .44, {
            at: [ratio + .075, 1.05, item6],
            color: "#76838d",
            ...options2
          });
        }
        for (const item7 of [-.57, .57]) {
          for (const item8 of [.42, 2.2]) {
            value6.box(.035, .05, .94, {
              at: [ratio + .03, item8, item7],
              color: color2,
              ...options2
            });
          }
        }
      }
    }
    if (options.mark) {
      const [value7, value8] = options.markSize ?? [4.2, 1.2];
      if (!value3.includes("+z")) {
        options.mark.layer.plane(value7, value8, {
          at: [0, containerHeight2 * .54, ratio2 + .02],
          rect: options.mark.rect,
          seg: 2
        });
      }
      if (!value3.includes("-z")) {
        options.mark.layer.plane(value7, value8, {
          at: [0, containerHeight2 * .54, -ratio2 - .02],
          ry: Math.PI,
          rect: options.mark.rect,
          seg: 2
        });
      }
    }
    const value9 = options.snow ?? .2;
    if (value9 > 0) {
      addSnowDrift(court, {
        at: [0, containerHeight2, 0],
        w: value2 + .02,
        d: containerWidth2 + .02,
        h: value9,
        detail
      });
    }
  });
}
const containerPalette = [["#1d3a52", 5], ["#2c5068", 4], ["#14283a", 4], ["#4c6b7e", 2.5], ["#1b4650", 2], ["#8296a2", 1.1], [cargoOrange, 1.7], ["#7a3a22", 1.4], ["#5c2622", 1], ["#a9772a", .5]];
const containerWeight = containerPalette.reduce((first, second) => first + second[1], 0);
function pickContainerColor(random, previous) {
  for (let index = 0; index < 4; index++) {
    let result = random.next() * containerWeight;
    for (const [item, item2] of containerPalette) {
      if (result -= item2, result <= 0) {
        if (item === previous) {
          break;
        }
        return `#${varyColor(item, random, .008, .04, .02).getHexString()}`;
      }
    }
  }
  return portNavy;
}
function stampContainer(ctx, x, y, width, spacing = 40) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.lineCap = "round";
  for (let index = 0; index < spacing; index++) {
    ctx.globalAlpha = .25 + width.next() * .6;
    ctx.lineWidth = .6 + width.next() * 3;
    const value = width.next() * x;
    const value2 = width.next() * y;
    const value3 = width.range(6, 40);
    ctx.beginPath();
    ctx.moveTo(value, value2);
    ctx.lineTo(value + width.gauss() * 4, value2 + value3);
    ctx.stroke();
  }
  ctx.globalAlpha = .5;
  for (let index2 = 3; index2 < x; index2 += 27.8) {
    ctx.fillRect(index2, 0, 2.2, y);
  }
  ctx.restore();
}
function makeContainerSigns(court) {
  const apply = (value, value2, value3, ppm, callback) => allocateSign(court, {
    kind: "decal",
    size: [value2, value3],
    ppm,
    draw: (x, y, z) => {
      callback(x, y, z);
      stampContainer(x, y, z, new SeededRandom(value));
    }
  });
  return {
    lines: [apply("varrow", 4.2, 1.2, 78, (x, y, z) => {
      environmentPaintText(x, "VARROW LINE", y * .58, z * .5, y * .76, z * .46, {
        color: craneGrey,
        width: "expanded"
      });
      x.strokeStyle = craneGrey;
      x.lineWidth = 9;
      for (const item of [0, 1, 2]) {
        x.beginPath();
        x.moveTo(10, z * (.3 + item * .2));
        x.quadraticCurveTo(27, z * (.14 + item * .2), 44, z * (.3 + item * .2));
        x.quadraticCurveTo(58, z * (.42 + item * .2), 72, z * (.3 + item * .2));
        x.stroke();
      }
    }), apply("sunk", 4.2, 1.2, 78, (x, y, z) => {
      environmentPaintText(x, "SUNK COST", y * .5, z * .36, y * .9, z * .5, {
        color: craneGrey,
        width: "expanded"
      });
      environmentPaintText(x, "OCEAN FREIGHT", y * .5, z * .8, y * .8, z * .2, {
        color: craneGrey,
        width: "expanded"
      });
    }), apply("moth", 4.2, 1.2, 78, (x, y, z) => {
      x.fillStyle = craneGrey;
      x.beginPath();
      x.arc(z * .5, z * .5, z * .4, 0, 7);
      x.fill();
      environmentPaintText(x, "M", z * .5, z * .5, z * .5, z * .44, {
        color: portNavy
      });
      environmentPaintText(x, "MOTHBALL", y * .63, z * .38, y * .66, z * .44, {
        color: craneGrey
      });
      environmentPaintText(x, "WINTER STORAGE", y * .63, z * .76, y * .66, z * .2, {
        color: craneGrey,
        width: "expanded"
      });
    }), apply("brine", 4.2, 1.2, 78, (x, y, z) => {
      environmentPaintText(x, "BRINE & SONS", y * .5, z * .5, y * .94, z * .62, {
        color: craneGrey,
        width: "condensed",
        stretch: true
      });
    }), apply("north", 4.2, 1.2, 78, (drawing, y, z) => {
      drawing.fillStyle = craneGrey;
      drawing.beginPath();
      drawing.moveTo(8, z * .86);
      drawing.lineTo(52, z * .1);
      drawing.lineTo(96, z * .86);
      drawing.lineTo(52, z * .62);
      drawing.fill();
      environmentPaintText(drawing, "TRUE NORTH", y * .62, z * .5, y * .68, z * .5, {
        color: craneGrey,
        skew: .18
      });
    })],
    id: apply("id", 1.5, .72, 120, (x, y, z) => {
      environmentPaintText(x, "PVRU 904 112  7", y * .5, z * .18, y * .96, z * .24, {
        color: craneGrey,
        weight: 700
      });
      ["MAX GW   30 480 KG", "TARE      2 230 KG", "ONE WAY UP, MOSTLY"].forEach((item, index) => environmentPaintText(x, item, y * .5, z * (.48 + index * .2), y * .9, z * .13, {
        color: craneGrey,
        weight: 600
      }));
    }),
    fragile: apply("fragile", 2.7, 1.5, 120, (drawing, y, z) => {
      drawing.fillStyle = cargoOrange;
      drawing.fillRect(0, 0, y, z * .5);
      drawing.fillStyle = snowWhite;
      drawing.fillRect(0, z * .5, y, z * .5);
      environmentPaintText(drawing, "MARKED FRAGILE.", y * .5, z * .25, y * .88, z * .28, {
        color: snowWhite,
        width: "condensed",
        stretch: true
      });
      environmentPaintText(drawing, "THROWN ANYWAY.", y * .5, z * .75, y * .88, z * .28, {
        color: iceInk,
        width: "condensed",
        stretch: true
      });
    })
  };
}
const craneGrey = "#a9bcc8";
const {
  x: craneX,
  z: craneZ,
  y0: craneBottomY,
  y1: craneTopY
} = craneLayout;
const craneBlue = scaleColor(cargoOrange, .82);
const craneDark = scaleColor(cargoOrange, .5);
// Build the crane's 48-metre girder, solid and trussed legs, wheels and rails before adding the travelling hoist and floodlights.
function buildGantryCrane(court, power) {
  const satinLayer = court.std("satin");
  const girderHeight = craneTopY - craneBottomY;
  const segmentOptions = {
    seg: 5
  };
  const girderLength = 48;
  satinLayer.box(girderLength, girderHeight, 1.9, {
    at: [0, (craneBottomY + craneTopY) / 2, craneZ],
    color: craneBlue,
    foot: .25,
    seg: 3
  });
  for (const item of [craneBottomY, craneTopY]) {
    satinLayer.box(girderLength + .3, .16, 2.3, {
      at: [0, item, craneZ],
      color: craneDark,
      ...segmentOptions
    });
  }
  for (let index = 0; index <= 28; index++) {
    satinLayer.box(.11, girderHeight - .2, .12, {
      at: [-girderLength / 2 + index * girderLength / 28, (craneBottomY + craneTopY) / 2, craneZ + 1],
      color: craneDark,
      seg: 9
    });
  }
  addRailing(court, {
    path: [[-girderLength / 2, craneTopY + .08, craneZ + 1.05], [girderLength / 2, craneTopY + .08, craneZ + 1.05]],
    h: 1.05,
    style: "lines",
    color: "#c98a4a",
    spacing: 3.2,
    r: .035
  });
  addSnowDrift(court, {
    at: [0, craneTopY + .08, craneZ],
    w: girderLength,
    d: 1.7,
    h: .3,
    detail: 1
  });
  for (const item2 of [-1, 1]) {
    satinLayer.box(.2, girderHeight + .5, 2.3, {
      at: [item2 * girderLength / 2, (craneBottomY + craneTopY) / 2, craneZ],
      color: safetyAmber,
      ...segmentOptions
    });
  }
  for (const item3 of [-1, 1]) {
    satinLayer.beam([craneX, craneBottomY, craneZ + item3 * 1.3], [craneX, 2.4, craneZ + item3 * 5.6], 1.5, 1.25, {
      color: craneBlue,
      foot: .35,
      seg: 2
    });
    addTruss(court, [-craneX, 2.4, craneZ + item3 * 5.4], [-craneX, craneBottomY, craneZ + item3 * 1.2], {
      h: 1,
      w: 1,
      bay: 1.7,
      color: craneBlue,
      chord: .12,
      brace: .07,
      style: "angle",
      layer: satinLayer
    });
  }
  for (const item4 of [-1, 1]) {
    satinLayer.beam([item4 * craneX, 8.6, craneZ - 3.6], [item4 * craneX, 8.6, craneZ + 3.6], .6, .7, {
      color: craneDark,
      ...segmentOptions
    });
    satinLayer.beam([item4 * (craneX - .2), craneBottomY - 3, craneZ + 1.4], [item4 * (craneX - 4.2), craneBottomY - .1, craneZ + .8], .42, .42, {
      color: craneBlue,
      ...segmentOptions
    });
    satinLayer.box(1.15, 1.25, 15, {
      at: [item4 * craneX, 2.05, craneZ],
      color: craneBlue,
      foot: .3,
      seg: 3
    });
    addSnowDrift(court, {
      at: [item4 * craneX, 2.66, craneZ + 6.6],
      w: 1.2,
      d: 1.5,
      h: .22,
      detail: 1
    });
    for (let index2 = 0; index2 < 4; index2++) {
      satinLayer.box(1.2, .3, .06, {
        at: [item4 * craneX, 1.55 + index2 * .32, craneZ + 7.54],
        rot: [0, 0, .5],
        color: index2 % 2 ? iceInk : safetyAmber,
        ...segmentOptions
      });
    }
    for (const item5 of [-5.2, 5.2]) {
      satinLayer.box(.9, .7, 3.6, {
        at: [item4 * craneX, 1.1, craneZ + item5],
        color: "#26333d",
        ...segmentOptions
      });
      for (const item6 of [-1.2, -.4, .4, 1.2]) {
        court.std("metal").cyl(.36, .36, .26, {
          at: [item4 * craneX - .13, .4, craneZ + item5 + item6],
          rot: [0, 0, -Math.PI / 2],
          color: "#4c5a64",
          sides: 10
        });
      }
    }
    satinLayer.box(.35, .12, 40, {
      at: [item4 * craneX, .05, craneZ + 6],
      color: "#54636d",
      seg: 9
    });
    court.lamps.push({
      at: [item4 * (craneX - 3), 13, craneZ + 4],
      color: glacierWhite,
      power: 60,
      range: 22,
      dir: [item4 * .5, -1, .1],
      angle: 60
    });
  }
  const metalLayer = court.std("metal");
  for (const item7 of [-.24, .24]) {
    metalLayer.beam([craneX + item7, 2.6, craneZ + 6.5], [craneX + item7, craneBottomY, craneZ + 2.3], .05, .05, {
      color: "#b9a37a",
      seg: 9
    });
  }
  for (let index3 = 0; index3 < 22; index3++) {
    const ratio = (index3 + .5) / 22;
    metalLayer.box(.48, .035, .035, {
      at: [craneX, 2.6 + (craneBottomY - 2.6) * ratio, craneZ + 6.5 - 4.2 * ratio],
      color: "#b9a37a",
      seg: 9
    });
  }
  satinLayer.box(5, 1.9, 2.4, {
    at: [craneX - 1.4, craneTopY + 1.05, craneZ - .4],
    color: craneBlue,
    foot: .3,
    seg: 3
  });
  satinLayer.box(5.2, .14, 2.6, {
    at: [craneX - 1.4, craneTopY + 2.03, craneZ - .4],
    color: craneDark,
    seg: 9
  });
  for (let index4 = 0; index4 < 3; index4++) {
    court.std("glow").plane(.62, .55, {
      at: [craneX - 2.9 + index4 * 1.1, craneTopY + 1.3, craneZ + .82],
      color: index4 === 1 ? "#1c2c34" : "#7a5526",
      survives: .5
    });
  }
  satinLayer.cyl(.14, .12, 1.5, {
    at: [craneX + .6, craneTopY + 2.05, craneZ - .8],
    color: craneDark,
    sides: 8
  });
  addSnowDrift(court, {
    at: [craneX - 1.4, craneTopY + 2.1, craneZ - .4],
    w: 5.2,
    d: 2.6,
    h: .26
  });
  addCraneCab(court, [craneX - 5.4, craneBottomY - 2.5, craneZ + 1.1]);
  paintPortName(court);
  animateCrane(court, power);
  addFloodlights(court, power);
  for (const item8 of [-girderLength / 2, 0, girderLength / 2]) {
    court.std("glow").sphere(.13, {
      at: [item8, craneTopY + 1.3, craneZ + 1.05],
      color: "#ff5038",
      fx: "blink",
      phase: .15,
      survives: 1,
      sides: 8
    });
    addHalo(court, [item8, craneTopY + 1.3, craneZ + 1.2], 1.5, "#ff3a28", .75, {
      fx: "blink",
      phase: .15,
      survives: 1
    });
  }
}
function addCraneCab(court, at) {
  court.b.group({
    at
  }, () => {
    const value = court.std("satin");
    const value2 = court.std("glow");
    value.box(2.2, .3, 2.2, {
      at: [0, 0, 0],
      color: "#c9d3d8",
      seg: 9
    });
    value.box(2.3, .26, 2.3, {
      at: [0, 2.3, 0],
      color: "#c9d3d8",
      seg: 9
    });
    value.box(2, .9, 1.9, {
      at: [0, .5, -.05],
      color: "#a9b8c0",
      seg: 9
    });
    value2.box(1.94, 1.2, 1.9, {
      at: [0, 1.55, -.02],
      color: "#6d5a34",
      survives: .5,
      skip: "+y-y"
    });
    for (const item of [-1, -.34, .34, 1]) {
      value.box(.08, 1.3, .08, {
        at: [item, 1.55, .97],
        color: "#8797a1",
        seg: 9
      });
    }
    value.sphere(.17, {
      at: [.2, 1.62, 1],
      color: "#05080b",
      sides: 8
    });
    value.box(.52, .5, .1, {
      at: [.2, 1.22, 1],
      color: "#05080b"
    });
    value.box(.3, .4, .3, {
      at: [0, 2.55, 0],
      color: craneDark,
      seg: 9
    });
  });
}
function paintPortName(court) {
  const ratio = (craneBottomY + craneTopY) / 2;
  const apply = (x, y, z) => {
    court.std("satin").box(y + .16, 2, .1, {
      at: [z, ratio, craneZ + 1.13],
      color: "#0a1520",
      seg: 9
    });
    addSign(court, {
      at: [z, ratio, craneZ + 1.24],
      size: [y, 1.9],
      ppm: 44,
      kind: "light",
      intensity: .62,
      survives: 3,
      team: 1,
      draw: (drawing, y2, z2) => {
        drawing.fillStyle = "#0c1c2b";
        drawing.fillRect(0, 0, y2, z2);
        drawing.strokeStyle = "#7f9fb0";
        drawing.lineWidth = 7;
        drawing.strokeRect(9, 9, y2 - 18, z2 - 18);
        environmentPaintText(drawing, x, y2 / 2, z2 / 2, y2 * .9, z2 * .6, {
          color: "#dfeaee",
          width: "expanded",
          stretch: true
        });
      }
    });
  };
  apply("PORT VARROW", 12.8, -12.2);
  apply("DOCK 9", 7.6, 7.2);
}
function animateCrane(court, power) {
  const value = court.part({
    at: [0, craneBottomY, craneZ],
    cast: false
  }, () => {
    const value2 = court.std("satin");
    value2.box(3.4, .7, 3.2, {
      at: [0, -.35, 0],
      color: "#33454f",
      seg: 9
    });
    value2.box(1.2, .8, 1.4, {
      at: [.5, -.9, .2],
      color: safetyAmber,
      seg: 9
    });
    for (const item of [-1.3, 1.3]) {
      value2.cyl(.34, .34, .24, {
        at: [item, -.8, 1.2],
        rot: [Math.PI / 2, 0, 0],
        color: "#69777f",
        sides: 10
      });
    }
  });
  const mesh = court.part({
    at: [0, craneBottomY - .9, craneZ],
    cast: false
  }, () => {
    const value2 = court.std("satin");
    for (const item of [-1, 1]) {
      for (const item2 of [-1, 1]) {
        value2.pipe([item * 1.3, 0, item2 * .6], [item * 2.2, -5.4 + .4, item2 * .8], .035, {
          color: "#1b242b",
          sides: 4
        });
      }
    }
    value2.box(6.1, .34, .7, {
      at: [0, -5.4 + .3, 0],
      color: safetyAmber,
      seg: 9
    });
    for (const item3 of [-2.9, 2.9]) {
      value2.box(.3, .3, 2.44, {
        at: [item3, -5.4 + .25, 0],
        color: safetyAmber,
        seg: 9
      });
    }
    addContainer(court, {
      at: [0, -5.4 - 2.6, 0],
      color: "#a3b5bf",
      snow: .16,
      detail: 1
    });
  });
  const options = {
    x: 4,
    v: 0,
    sway: 0
  };
  court.onFrame(value2 => {
    const value3 = value2.time * .045 + .35;
    const sine = Math.sin(value3 * Math.PI);
    const value4 = Math.sign(sine) * Math.min(1, Math.abs(sine) * 1.25) * 10.5;
    const value5 = options.v;
    options.v = (value4 - options.x) / Math.max(value2.dt, .001);
    options.x = value4;
    const minValue = Math.min(3, Math.max(-3, (options.v - value5) / Math.max(value2.dt, .001)));
    options.sway += (minValue * -.01 - options.sway) * Math.min(1, value2.dt * .8);
    value.position.x = value4;
    mesh.position.x = value4;
    mesh.rotation.set(.018 * Math.sin(value2.time * .83), .35 * Math.sin(value2.time * .11 + .6), options.sway + .03 * Math.sin(value2.time * .71) * (1 + power.uGust.value));
  });
}
const floodVertexGLSL = `
  attribute vec4 aAt, aBeam; attribute vec3 aK; varying vec2 vQ; varying vec3 vC; varying float vK; uniform vec3 uBank[ ${floodBanks.length} ]; uniform float uTime, uNight;
  ${latticeNoiseGLSL}
  void main() {
    int b = int( aK.y + 0.5 ); vec3 s = uBank[ b ]; vec2 q = position.xy; vec4 v; vK = aK.x; vQ = q;
    vec3 cold = vec3( 0.80, 0.90, 1.0 ), ember = vec3( 1.0, 0.30, 0.08 );
    if ( aK.x < 0.5 ) {
      // Lamp face, tilted down toward the quay. After the bang the filament cools from orange to nothing.
      vec3 p = aAt.xyz + vec3( q.x, q.y * 0.94, -q.y * 0.34 ) * aAt.w; v = viewMatrix * vec4( p, 1.0 );
      vC = cold * s.x * 7.0 + ember * ( 1.0 - min( s.x, 1.0 ) ) * s.y * s.y * 1.6;
    } else if ( aK.x < 2.5 ) {
      // Glow, and the flat streak a lens draws through a strong lamp.
      v = viewMatrix * vec4( aAt.xyz, 1.0 ); float d = length( v.xyz ); v.xyz *= 1.0 - 1.2 / d; v.xy += q * aAt.w * ( aK.x < 1.5 ? vec2( 1.0 ) : vec2( 2.6, 0.085 ) );
      float bang = exp( -s.z * 13.0 ); vC = ( cold * s.x * ( aK.x < 1.5 ? 0.62 : 0.5 ) + vec3( 1.0, 0.72, 0.42 ) * bang * 1.6 + ember * ( 1.0 - min( s.x, 1.0 ) ) * s.y * s.y * 0.10 );
    } else if ( aK.x < 3.5 ) {
      // Beam: a quad through its axis that turns toward the eye.
      vec3 A = aAt.xyz, B = aBeam.xyz, ax = B - A; float t = q.y * 0.5 + 0.5; vec3 p = mix( A, B, t ), side = normalize( cross( ax, cameraPosition - p ) ); float r = mix( aAt.w, aBeam.w, t );
      p += side * q.x * r; v = viewMatrix * vec4( p, 1.0 ); vQ = vec2( q.x, t ); vC = cold * s.x * 0.115;
    } else {
      // Sparks fall from a bank that just burst.
      float r1 = kHash( aK.z * 71.0 + 3.0 ), r2 = kHash( aK.z * 37.0 + 9.0 ), r3 = kHash( aK.z * 91.0 + 5.0 ), t = s.z - r1 * 0.10, life = 0.7 + r2 * 0.9; vec3 vel = vec3( ( r1 - 0.5 ) * 9.0, 2.0 + r3 * 4.0, 1.0 + r2 * 3.0 );
      vec3 p = aAt.xyz + vec3( ( r3 - 0.5 ) * 2.4, 0.0, 0.3 ) + vel * t * 0.7; p.y -= 6.0 * t * t; float on = step( 0.0, t ) * step( t, life ); v = viewMatrix * vec4( p, 1.0 ); v.xy += q * 0.075 * vec2( 1.0, 1.0 ) * on;
      vC = mix( vec3( 1.0, 0.85, 0.6 ), ember, t / life ) * on * 7.0 * ( 1.0 - t / life );
    }
    gl_Position = projectionMatrix * v;
  }`;
// Pack six lamp faces, a glow, a streak, a beam and twelve sparks per bank into one instanced mesh driven by brightness, afterglow and time since shutdown.
function addFloodlights(court, power) {
  const positionsAndSizes = [];
  const beamTargetsAndRadii = [];
  const kindsBanksAndSeeds = [];
  const appendInstance = (value, value2, value3, value4, value5 = 0, value6 = [0, 0, 0], value7 = 0) => {
    positionsAndSizes.push(value[0], value[1], value[2], value2);
    beamTargetsAndRadii.push(value6[0], value6[1], value6[2], value7);
    kindsBanksAndSeeds.push(value3, value4, value5);
  };
  const housingLayer = court.std("satin");
  floodBanks.forEach((item, index) => {
    housingLayer.box(3.5, .14, .2, {
      at: [item[0], item[1] + .98, item[2] - .35],
      color: "#2a3740",
      seg: 9
    });
    housingLayer.box(3.5, .14, .2, {
      at: [item[0], item[1] - .98, item[2] - .35],
      color: "#2a3740",
      seg: 9
    });
    for (const item2 of [-1, 1]) {
      housingLayer.box(.16, 2.1, .16, {
        at: [item[0] + item2 * 1.72, item[1], item[2] - .35],
        color: "#2a3740",
        seg: 9
      });
    }
    for (let index2 = 0; index2 < 3; index2++) {
      for (let index3 = 0; index3 < 2; index3++) {
        const items = [item[0] + (index2 - 1) * 1.1, item[1] + (index3 - .5) * .98, item[2]];
        housingLayer.box(.94, .82, .42, {
          at: [items[0], items[1], items[2] - .26],
          rot: [.34, 0, 0],
          color: "#1b252d",
          seg: 9
        });
        appendInstance(items, .4, 0, index);
      }
    }
    appendInstance([item[0], item[1], item[2] + .4], 5.4, 1, index);
    appendInstance([item[0], item[1], item[2] + .4], 5.2, 2, index);
    const items2 = [item[0] * 1.12 + (index % 2 ? 3 : -3), 0, -34];
    appendInstance([item[0], item[1], item[2] + .2], .9, 3, index, 0, items2, 6.8);
    for (let index4 = 0; index4 < 12; index4++) {
      appendInstance(item, 1, 4, index, index4 + index * 13);
    }
  });
  const floodGeometry = new InstancedBufferGeometry();
  floodGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  floodGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  floodGeometry.setAttribute("aAt", new InstancedBufferAttribute(new Float32Array(positionsAndSizes), 4));
  floodGeometry.setAttribute("aBeam", new InstancedBufferAttribute(new Float32Array(beamTargetsAndRadii), 4));
  floodGeometry.setAttribute("aK", new InstancedBufferAttribute(new Float32Array(kindsBanksAndSeeds), 3));
  floodGeometry.instanceCount = kindsBanksAndSeeds.length / 3;
  const floodMesh = new Mesh(floodGeometry, new ShaderMaterial({
    name: "floods",
    vertexShader: floodVertexGLSL,
    fragmentShader: floodFragmentGLSL,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uBank: power.uBank,
      uTime: sharedSceneUniforms.uTime,
      uNight: power.uNight
    }
  }));
  floodMesh.name = "floods";
  floodMesh.renderOrder = 12;
  floodMesh.frustumCulled = false;
  court.add(floodMesh);
}
const iceHexHeight = Math.sqrt(3) / 2;
// Draw the seeded cube pattern, Dock 9 markings and Cold Storage lettering in centimetres from centre court before cutting wear into the mural.
function paintIcebox(ctx) {
  const muralRng = new SeededRandom("floor");
  const hexRadius = 142;
  const hexHalfWidth = hexRadius * iceHexHeight;
  for (let index = -5; index <= 5; index++) {
    for (let index2 = -6; index2 <= 6; index2++) {
      const value = index2 * hexHalfWidth * 2 + (index & 1 ? hexHalfWidth : 0);
      const value2 = index * hexRadius * 1.5;
      const value3 = .85 + muralRng.next() * .3;
      paintIcePolygon(ctx, [[value, value2 - hexRadius], [value + hexHalfWidth, value2 - hexRadius / 2], [value, value2], [value - hexHalfWidth, value2 - hexRadius / 2]], "#6f93ac", .2 * value3);
      paintIcePolygon(ctx, [[value + hexHalfWidth, value2 - hexRadius / 2], [value + hexHalfWidth, value2 + hexRadius / 2], [value, value2 + hexRadius], [value, value2]], "#0c1c2b", .26 * value3);
      paintIcePolygon(ctx, [[value - hexHalfWidth, value2 - hexRadius / 2], [value, value2], [value, value2 + hexRadius], [value - hexHalfWidth, value2 + hexRadius / 2]], "#223a50", .16 * value3);
    }
  }
  const courtHalfLengthCm = courtDimensions.halfLength * 100;
  const courtHalfWidthCm = courtDimensions.halfWidth * 100;
  ctx.fillStyle = cssColor("#0e2031", .9);
  ctx.beginPath();
  ctx.rect(-1370, -840, 2740, 1680);
  ctx.rect(-courtHalfLengthCm, -courtHalfWidthCm, 2 * courtHalfLengthCm, 2 * courtHalfWidthCm);
  ctx.fill("evenodd");
  environmentPaintText(ctx, "THE ICEBOX", 0, 772, 1180, 92, {
    color: "#9fc4d3",
    width: "expanded"
  });
  environmentPaintText(ctx, "DOCK 9", -940, 772, 380, 84, {
    color: "#c85a20",
    width: "expanded"
  });
  environmentPaintText(ctx, "DOCK 9", 940, 772, 380, 84, {
    color: "#c85a20",
    width: "expanded"
  });
  environmentPaintText(ctx, "COLD STORAGE", 0, -770, 900, 80, {
    color: "#b9521e",
    width: "expanded"
  });
  for (const item of [-1, 1]) {
    ctx.save();
    ctx.translate(item * 1312, 0);
    ctx.rotate(-item * Math.PI / 2);
    environmentPaintText(ctx, "PORT VARROW", 0, 0, 900, 74, {
      color: "#7da3b4",
      width: "expanded"
    });
    ctx.restore();
    for (const item2 of [-1, 1]) {
      paintStripes(ctx, item * 1312 - 52, item2 * 640 - 60, 104, 120, 22, "#a85f16", "#0a1622");
    }
    ctx.save();
    ctx.globalAlpha = .34;
    for (const item3 of [-1, 1]) {
      const value4 = item * 960;
      const value5 = item3 * 520;
      ctx.strokeStyle = "#86aabc";
      ctx.lineWidth = 7;
      ctx.lineCap = "butt";
      for (const item4 of [-1, 1]) {
        for (const item5 of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(value4 + item4 * 170, value5 + item5 * 68);
          ctx.lineTo(value4 + item4 * 170, value5 + item5 * 110);
          ctx.lineTo(value4 + item4 * 128, value5 + item5 * 110);
          ctx.stroke();
        }
      }
      environmentPaintText(ctx, `${item < 0 ? "A" : "B"}${item3 < 0 ? "01" : "02"}`, value4, value5, 210, 92, {
        color: "#86aabc"
      });
    }
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = .94;
  ctx.fillStyle = portNavy;
  ctx.beginPath();
  ctx.arc(0, 0, 164, 0, 7);
  ctx.fill();
  paintIceCube(ctx, 0, 0, 128, {
    top: "#7fa6b8",
    left: "#a8481a",
    right: "#1c3d57",
    ink: iceInk
  });
  ctx.restore();
  distressPaint(ctx, 2740, 1680, .2, muralRng, true);
}
// Configure an icecrete floor measuring 84 by 35 metres with orange lines, grit, footprints and windblown snow, leaving mirror selection to the shared floor builder.
function iceCrete(power) {
  return {
    surface: "icecrete",
    color: "#5c6d7e",
    size: [84, 35],
    layout: {
      kind: "panels",
      size: [6.2, 3.5],
      gap: .014,
      vary: .05,
      gapColor: "#101a24"
    },
    paint: {
      key: {
        color: "#12293d",
        alpha: .92
      },
      inside: {
        color: "#2a475c",
        alpha: .35
      },
      lines: "#ff7a2a"
    },
    lineWidth: .075,
    wear: .16,
    lineWear: .1,
    cracks: .3,
    stains: .2,
    scuffs: .5,
    chalk: .1,
    tone: .28,
    reflect: 2.7,
    blur: .14,
    streak: .5,
    fresnel: 2.9,
    sheen: .3,
    mural: {
      draw: paintIcebox,
      px: 4096,
      area: [27.4, 16.8],
      opacity: .94,
      wear: .24,
      edges: .4
    },
    box: {
      min: [-14.1, 0, -9],
      max: [14.1, 9, 18],
      at: [0, 2.6, 0]
    },
    glsl: {
      uniforms: {
        uGust: power.uGust,
        uNight: power.uNight
      },
      head: `uniform float uGust, uNight;
        // Two noises for one read. Every call of kNoise costs the build 30 ms of compile time, so they are counted here.
        vec2 iceNoise( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return textureLod( tLattice, ( i + f + 0.5 ) / 256.0, 0.0 ).rg; }
        // Somebody has walked here: winding lanes of width w, in each of them left and right shoe take turns. x: the print, y: its lit rim.
        vec2 iceSteps( vec2 p, float w, float s ) {
          float y = p.y + sin( p.x * 0.31 + s ) * 0.45 + sin( p.x * 0.12 + s * 2.0 ) * 0.7, lane = floor( y / w ), r = kHash( vec2( lane, s ) ), x = p.x + r * 5.0, n = floor( x / 0.37 );
          vec3 h = kHash3( vec2( n, lane * 3.0 + s ) ); vec2 q = vec2( x - ( n + 0.5 ) * 0.37 + ( h.y - 0.5 ) * 0.09, y - ( lane + 0.3 + 0.4 * r ) * w + ( mod( n, 2.0 ) - 0.5 ) * 0.27 + ( h.x - 0.5 ) * 0.07 );
          q.y += q.x * ( h.z - 0.5 ) * 0.6; float d = length( vec2( max( abs( q.x ) - 0.088, 0.0 ), q.y ) ) - 0.046 - 0.006 * sign( q.x );
          return vec2( smoothstep( 0.022, -0.016, d ), smoothstep( 0.034, 0.012, abs( d - 0.012 ) ) * smoothstep( -0.012, 0.05, q.y ) ) * step( r, 0.78 );
        }`,
      body: `{
        // The paint of the harbour glows a little by itself: the grit lies on it, its light lies on the grit.
        fEmit += uLine * max( ln, kl ) * ( 0.4 + 0.6 * keepB ) * 0.70 * ( 1.0 - uLightsOut );
        // Polished by a thousand shoes: the frost of the slab shows less in the gloss than it does in the colour.
        fRough = mix( fRough, 0.34, 0.80 ); fN = normalize( mix( fN, vec3( 0.0, 1.0, 0.0 ), 0.65 ) );
        // Grit: thrown along every line by hand, denser in the middle, brown and rough. It keeps the ice off the paint.
        float d = max( abs( az - ${courtDimensions.halfWidth.toFixed(2)} ), ax - ${courtDimensions.halfLength.toFixed(2)} ); d = min( d, max( abs( ax - ${courtDimensions.halfLength.toFixed(2)} ), az - ${courtDimensions.halfWidth.toFixed(2)} ) );
        d = min( d, max( abs( P.x ), az - ${courtDimensions.halfWidth.toFixed(2)} ) ); d = min( d, abs( rC - ${courtDimensions.centerR.toFixed(2)} ) ); d = min( d, max( abs( rH - ${courtDimensions.arcR.toFixed(2)} ), ax - ${courtDimensions.halfLength.toFixed(2)} ) );
        float sand = exp( -max( d, 0.0 ) * 5.2 ) * ( 0.45 + 0.75 * mac.g ), px = foot * 42.0; vec2 dust = iceNoise( P * 42.0 );
        float grain = mix( smoothstep( 0.70, 0.86, dust.x * 0.62 + sand * 0.52 ), sand * 0.30, smoothstep( 0.35, 1.2, px ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.060, 0.040, 0.028 ), vec3( 0.250, 0.175, 0.105 ), dust.y ), clamp( grain, 0.0, 1.0 ) * 0.78 ); fRough = mix( fRough, 0.85, clamp( grain, 0.0, 1.0 ) );
        // Hoar frost: flowers of rime where nobody runs, wiped off along the paths of the game.
        float calm = smoothstep( 0.3, 1.0, max( ax / 13.9, az / 8.4 ) ), rime = smoothstep( 0.52, 0.86, mac.g + 0.20 * calm - 0.06 ) * ( 0.55 + 0.45 * dust.y );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.175, 0.245, 0.315 ), rime * 0.42 ); fRough = mix( fRough, 0.62, rime * 0.8 );
        // Snow lies around the court in drifts with sharp lips; trodden grey where people walk.
        float edge = max( ax - 13.7, az - 8.25 ), dr = mac.a, fine = kNoise( P * 3.1 + 11.0 );
        float lay = smoothstep( 0.02, 0.16, edge * 0.55 + ( dr - 0.52 ) * 1.5 + ( fine - 0.5 ) * 0.22 ), thin = smoothstep( -1.5, 0.3, edge ) * smoothstep( 0.52, 0.70, dr * 0.7 + fine * 0.3 + 0.10 * smoothstep( -1.0, 0.5, edge ) );
        float far1 = smoothstep( 2.0, 6.0, edge ); lay = max( lay, far1 * smoothstep( 0.30, 0.44, dr + fine * 0.12 ) ); float sn = max( lay, thin * 0.55 );
        vec3 snow = mix( vec3( 0.150, 0.205, 0.270 ), vec3( 0.275, 0.355, 0.450 ), smoothstep( 0.30, 0.75, dr * 0.5 + fine * 0.12 + 0.22 * lay ) );
        if ( edge > 0.5 ) {
          // Trails that cross, and the light on the far rim of every print; from a distance only grey remains.
          vec2 T = vec2( P.x * 0.94 + P.y * 0.34, P.y * 0.94 - P.x * 0.34 ); float near = 1.0 - smoothstep( 0.025, 0.09, foot );
          vec2 st = max( iceSteps( P, 0.86, 1.0 ), iceSteps( T, 1.7, 4.0 ) );
          snow *= mix( 0.88, 1.0 - 0.42 * st.x + 0.34 * max( st.y - st.x, 0.0 ), near );
          // Less light the further out, and a drum stands in its own shade.
          snow *= ( 1.0 - 0.42 * smoothstep( 13.8, 17.3, P.y ) ) * mix( 0.22, 1.0, smoothstep( 0.24, 0.85, length( vec2( ax - 12.9, P.y - 11.3 ) ) ) );
        }
        diffuseColor.rgb = mix( diffuseColor.rgb, snow * mix( 0.62, 1.0, lm.a ), sn * 0.94 ); fRough = mix( fRough, 0.97, sn );
        vec2 lumps = iceNoise( P * 5.0 ) - 0.5; fN = normalize( fN + vec3( lumps.x, 0.0, lumps.y ) * 0.55 * sn );
        // Spindrift: snakes of dry snow that the wind chases over the ice.
        vec2 q = vec2( P.x * 0.23 - uTime * ( 0.75 + 0.25 * sin( P.y * 0.4 ) ), P.y * 1.15 + sin( P.x * 0.5 + uTime * 0.6 ) * 0.35 ); float s1 = kNoise( q ) * 0.6 + kNoise( q * vec2( 2.3, 2.9 ) + vec2( -uTime * 0.7, 5.0 ) ) * 0.4;
        float drift = smoothstep( 0.60, 0.82, s1 ) * mix( 0.10, 0.34, calm ) * ( 0.5 + 0.7 * uGust );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.30, 0.40, 0.50 ), drift ); fRough = mix( fRough, 0.9, drift * 0.8 );
        fGlow += uLightsColor * ( drift * 0.055 + sn * 0.010 ) * uNight;
      }`
    }
  };
}
function addStorageSigns(court) {
  const value = court.std("satin");
  const rinkEdgeZ2 = rinkEdgeZ;
  const value2 = 13.9;
  const value3 = 6;
  const ratio = 2 * value2 / value3;
  for (let index = 0; index < 12; index++) {
    const value4 = -value2 + (index + .5) * (ratio / 2);
    value.box(ratio / 2 - .03, .84, .05, {
      at: [value4, .46, rinkEdgeZ2],
      color: index % 2 ? "#13273a" : "#162c41",
      bevel: .012,
      foot: .35,
      seg: 1.2
    });
    for (const item of [.24, .52, .8]) {
      court.std("matte").box(ratio / 2 - .12, .05, .028, {
        at: [value4, item, rinkEdgeZ2 + .032],
        color: "#1d3850",
        top: "#1a3349",
        seg: 2.4
      });
    }
    if (index) {
      value.box(.09, .84, .02, {
        at: [value4 - ratio / 4, .46, rinkEdgeZ2 - .036],
        color: "#0b151f",
        seg: 2
      });
    }
    for (const item2 of [-1, 1]) {
      value.box(.05, .9, .09, {
        at: [value4 + item2 * (ratio / 4 - .05), .45, rinkEdgeZ2],
        color: "#1f3b54",
        seg: 2
      });
    }
  }
  value.box(2 * value2, .06, .13, {
    at: [0, .91, rinkEdgeZ2],
    color: scaleColor(cargoOrange, .62),
    bevel: .012,
    seg: 1.4
  });
  addSnowDrift(court, {
    at: [0, .93, rinkEdgeZ2],
    w: 2 * value2,
    d: .17,
    h: .055,
    detail: 2,
    seed: 3
  });
  addSnowBank(court, [[-value2, 0, rinkEdgeZ2 + .1], [value2, 0, rinkEdgeZ2 + .1]], {
    w: .34,
    h: .13,
    seed: 12,
    step: .42,
    lumps: .8
  });
  const value5 = allocateSign(court, {
    kind: "decal",
    size: [3.9, .5],
    ppm: 100,
    draw: (x, y, z) => {
      paintIceCube(x, z * .5, z * .5, z * .42, {
        top: "#3a5a72",
        left: "#6e3413",
        right: "#24435a",
        ink: "#0c1a26"
      });
      environmentPaintText(x, "COLD STORAGE", y * .5 + z * .5, z * .52, y - z * 1.5, z * .62, {
        color: "#34546c",
        width: "expanded"
      });
    }
  });
  const value6 = allocateSign(court, {
    kind: "decal",
    size: [3.9, .5],
    ppm: 100,
    draw: (x, y, z) => {
      paintStripes(x, 0, z * .2, y * .2, z * .6, 14, "#7a4a16", "#0d1a26");
      environmentPaintText(x, "KEEP OFF THE ICE", y * .62, z * .52, y * .7, z * .5, {
        color: "#34546c",
        width: "expanded"
      });
    }
  });
  for (let index2 = 0; index2 < value3; index2++) {
    const value7 = index2 % 2 ? value5 : value6;
    value7.layer.plane(3.9, .5, {
      at: [-value2 + (index2 + .5) * ratio, .38, rinkEdgeZ2 + .062],
      rect: value7.rect,
      seg: 2
    });
  }
  const value8 = 4.2;
  const value9 = fenceLayer(court, {
    mesh: .18,
    gauge: .0105,
    square: true
  });
  for (let index3 = 0; index3 <= value3; index3++) {
    const value10 = -value2 + index3 * ratio;
    value.cyl(.055, .045, value8 + .1, {
      at: [value10, 0, rinkEdgeZ2 - .09],
      color: "#31495c",
      sides: 8,
      foot: .3,
      cap: "top"
    });
    court.std("matte").sphere(.075, {
      at: [value10, value8 + .13, rinkEdgeZ2 - .09],
      color: portSteel,
      sides: 8
    });
    if (index3 === value3) {
      break;
    }
    const apply = value11 => .2 * 4 * value11 * (1 - value11);
    value.tube(Array.from({
      length: 9
    }, (first, second) => [value10 + ratio * second / 8, value8 - apply(second / 8), rinkEdgeZ2 - .09]), .016, {
      color: "#46606f",
      sides: 5
    });
    buildGridSurface(value9, 9, 5, (first, second) => {
      const value11 = .93 + (value8 - .93 - apply(first)) * second;
      return [value10 + ratio * first, value11, rinkEdgeZ2 - .09 + .16 * Math.sin(Math.PI * first) * Math.sin(Math.PI * second) * (index3 % 2 ? 1 : -.7)];
    }, {
      color: "#58768c",
      top: "#6e8ca1",
      uv: (first, second) => [value10 + ratio * first, .93 + (value8 - .93) * second]
    });
  }
}
function stackPallets(court) {
  const apply = ([value, value2, value3], ry) => {
    for (let index = 0; index * .15 < value2 - .01; index++) {
      addPallet(court, {
        at: [value, index * .15, value3],
        ry: .12 * (index + ry),
        color: "#6d5338"
      });
    }
    addBarrel(court, {
      at: [value, value2, value3],
      open: true,
      color: ry % 2 ? "#3b2a22" : "#25323b",
      ry
    });
    const value4 = court.std("matte");
    for (let index2 = 0; index2 < 5; index2++) {
      const value5 = index2 * 1.7 + ry;
      value4.beam([value + Math.cos(value5) * .16, value2 + .62, value3 + Math.sin(value5) * .16], [value - Math.cos(value5) * .22, value2 + 1.06 + .07 * index2, value3 - Math.sin(value5) * .19], .06, .05, {
        color: "#2a1a12"
      });
    }
  };
  court.part({
    cast: false
  }, () => yardStacks.forEach((item, index) => {
    if (item[2] > 0) {
      apply(item, index);
    }
  }));
  yardStacks.forEach(([item, item2, item3], index) => {
    if (item3 < 0) {
      apply([item, item2, item3], index);
    }
    addSparks(court, {
      at: [item, item2 + .84, item3],
      count: 30,
      size: [.32, .08],
      velocity: [.05, 1.65, 0],
      life: .82
    });
    addFireGlow(court, [item, item2 + 1.3, item3], 5.5);
    if (court.quality.detail) {
      addSmoke(court, {
        at: [item, item2 + 2, item3],
        color: "#24303a",
        count: 8,
        alpha: .16
      });
    }
  });
}
function buildStall(court, x, color, width, height, draw) {
  const value = storageRowZ - containerWidth / 2;
  court.b.group({
    at: [x, 0, value]
  }, () => {
    const value2 = court.std("metal");
    const color2 = scaleColor(color, .62);
    const value3 = court.std("matte");
    const ratio = containerWidth / 2;
    value3.box(6.06, .14, containerWidth, {
      at: [0, .07, 0],
      color: "#2b2119",
      seg: .8
    });
    value3.patch([-6.06 / 2, .14, -ratio + .05], [6.06 / 2, .14, -ratio + .05], [6.06 / 2, containerHeight, -ratio + .05], [-6.06 / 2, containerHeight, -ratio + .05], {
      color: "#5a3b26",
      nu: 8,
      nv: 4
    });
    for (const item of [-1, 1]) {
      value3.patch([item * (6.06 / 2 - .04), .14, item > 0 ? -ratio : ratio], [item * (6.06 / 2 - .04), .14, item > 0 ? ratio : -ratio], [item * (6.06 / 2 - .04), containerHeight, item > 0 ? ratio : -ratio], [item * (6.06 / 2 - .04), containerHeight, item > 0 ? -ratio : ratio], {
        color: "#4a3020",
        nu: 3,
        nv: 3
      });
    }
    value3.box(6.06, .1, containerWidth, {
      at: [0, containerHeight - .05, 0],
      color: color2,
      seg: 1.5
    });
    for (const [item2, item3] of [[-6.06 / 2, width], [height, 6.06 / 2]]) {
      if (!(item3 - item2 < .2)) {
        value2.box(item3 - item2, containerHeight - .26, .05, {
          at: [(item2 + item3) / 2, containerHeight / 2, ratio - .05],
          color,
          foot: .35,
          seg: 1
        });
        for (let index = item2 + .2; index < item3 - .1; index += .28) {
          value2.box(.12, containerHeight - .32, .05, {
            at: [index, containerHeight / 2, ratio - .02],
            color: scaleColor(color, 1.12),
            seg: 1.4,
            foot: .35
          });
        }
      }
    }
    value2.box(height - width, .3, .06, {
      at: [(width + height) / 2, containerHeight - .25, ratio - .04],
      color,
      seg: 1.4
    });
    for (const item4 of [.08, containerHeight - .055]) {
      value2.box(6.06, .15, .09, {
        at: [0, item4, ratio - .03],
        color: color2,
        bevel: .012,
        seg: 1.4
      });
    }
    for (const item5 of [-1, 1]) {
      value2.box(.16, containerHeight, .16, {
        at: [item5 * (6.06 / 2 - .08), containerHeight / 2, ratio - .07],
        color: color2,
        bevel: .014,
        foot: .3,
        seg: 1.3
      });
    }
    for (const item6 of [width, height]) {
      value2.box(.07, containerHeight - .3, .12, {
        at: [item6, containerHeight / 2, ratio - .05],
        color: color2,
        seg: 1.3
      });
    }
    draw(ratio);
    addIcicles(court, [width + .1, containerHeight - .4, ratio], [height - .1, containerHeight - .4, ratio], {
      n: 16,
      len: .2,
      seed: x > 0 ? 41 : 42
    });
    addSnowDrift(court, {
      at: [0, containerHeight, -.35],
      w: 6.06,
      d: containerWidth - .75,
      h: .14,
      detail: 2,
      seed: x > 0 ? 43 : 44
    });
  });
}
function addSoupStand(court) {
  const value = court.std("glow");
  const value2 = court.std("satin");
  buildStall(court, -8.63, "#1d3a52", -2.5, 1.5, value3 => {
    court.std("wood").box(3.9, .08, .6, {
      at: [-.5, 1.02, value3 - .42],
      color: "#8a5a33",
      bevel: .015,
      seg: .8
    });
    court.std("wood").box(3.8, .9, .06, {
      at: [-.5, .55, value3 - .2],
      color: "#7a3a18",
      seg: .8,
      foot: .4
    });
    for (let index = 0; index < 9; index++) {
      court.std("wood").box(.03, .88, .03, {
        at: [-2.3 + index * .45, .55, value3 - .16],
        color: "#5c2b12"
      });
    }
    for (const [item5, item6] of [[-1.7, .2], [-1.15, .16], [.8, .2]]) {
      value2.lathe([[item6 * .9, 0], [item6, .03], [item6, item6 * 1.5], [item6 * 1.05, item6 * 1.55], [item6 * .95, item6 * 1.6]], {
        at: [item5, 1.06, value3 - .5],
        color: "#9aa4aa",
        sides: 14
      });
      value2.disc(item6 * .94, {
        at: [item5, 1.06 + item6 * 1.42, value3 - .5],
        color: "#a4511c",
        sides: 12
      });
    }
    addSteam(court, {
      at: [-1.7, 1.4, value3 - .45],
      count: 9,
      alpha: .17,
      size: [.12, .6],
      velocity: [.08, .7, .12]
    });
    addSteam(court, {
      at: [.8, 1.4, value3 - .45],
      count: 9,
      alpha: .17,
      size: [.12, .6],
      velocity: [.08, .7, .12]
    });
    for (let index2 = 0; index2 < 6; index2++) {
      value2.lathe([[.03, 0], [.075, .05], [.08, .06]], {
        at: [-.6 + index2 % 3 * .19, 1.06 + Math.floor(index2 / 3) * .05, value3 - .35],
        color: index2 % 2 ? snowWhite : "#86c7d6",
        sides: 10
      });
    }
    for (const item7 of [1.45, 1.9]) {
      court.std("wood").box(3.6, .04, .28, {
        at: [-.5, item7, -value3 + .22],
        color: "#6d4527"
      });
    }
    for (let index3 = 0; index3 < 26; index3++) {
      value2.cyl(.06, .06, .15 + index3 % 3 * .04, {
        at: [-2.2 + index3 % 13 * .28, index3 < 13 ? 1.47 : 1.92, -value3 + .22],
        color: ["#a03a18", "#c9a14a", "#3f7288", "#b9b2a2"][index3 * 7 % 4],
        sides: 8
      });
    }
    for (const item8 of [-1.6, .4]) {
      value2.pipe([item8, containerHeight - .1, value3 - .75], [item8, 2.12, value3 - .75], .008, {
        color: "#15110d",
        sides: 4
      });
      value.sphere(.055, {
        at: [item8, 2.07, value3 - .75],
        color: "#ffc27a",
        survives: .55,
        sides: 8
      });
      addHalo(court, [item8, 2.07, value3 - .7], .55, "#ff9a48", .42, {
        survives: .55
      });
      court.lamps.push({
        at: court.b.world([item8, 2, value3 - .7]),
        color: "#ff9c50",
        power: 5,
        range: 4.4
      });
    }
    addSign(court, {
      at: [2.3, 1.45, value3 + .03],
      size: [.9, 1.2],
      draw: (drawing, y, z) => {
        drawing.fillStyle = "#0d141a";
        drawing.fillRect(0, 0, y, z);
        drawing.fillStyle = "#d9c7a4";
        ["SOUP", "SOUP, LARGE", "BREAD", "ADVICE"].forEach((item9, index4) => {
          drawing.font = `700 ${index4 === 0 ? 17 : 11}px sans-serif`;
          drawing.fillText(item9, 9, 30 + index4 * 22);
          drawing.fillText(["4", "6", "1", "0"][index4], y - 20, 30 + index4 * 22);
        });
      },
      depth: .03
    });
  });
  addNeon(court, {
    text: "HOT SOUP",
    size: .64,
    at: [-8.9, 3.95, storageRowZ - 1.9],
    color: "#ff8a34",
    intensity: 1.5,
    survives: 1.6,
    team: 1,
    light: .7,
    aura: .6
  });
  buildStall(court, 8.63, "#2c5068", -1.9, 2.3, value3 => {
    for (let index = 0; index < 4; index++) {
      const value4 = -1.35 + index * 1.04;
      value2.box(.84, 1.9, .12, {
        at: [value4, 1.2, -value3 + .18],
        color: "#30261c",
        bevel: .02
      });
      for (let index2 = 0; index2 < 5; index2++) {
        value.box(.055, 1.62, .03, {
          at: [value4 - .28 + index2 * .14, 1.22, -value3 + .26],
          color: "#b8863c",
          survives: .4
        });
      }
      addHalo(court, [value4, 1.3, -value3 + .5], 1, "#ffae50", .22, {
        survives: .4,
        core: 0
      });
    }
    court.lamps.push({
      at: court.b.world([-.4, 1.7, .2]),
      color: "#ffb866",
      power: 7,
      range: 5
    }, {
      at: court.b.world([1.4, 1.5, .3]),
      color: "#ffb866",
      power: 6,
      range: 5
    });
    for (const item5 of [-1.1, .2, 1.5]) {
      value2.box(.5, .04, .5, {
        at: [item5, .5, .35],
        rot: [-.12, 0, 0],
        color: "#c9552a"
      });
      value2.box(.5, .65, .04, {
        at: [item5, .84, .66],
        rot: [.35, 0, 0],
        color: "#c9552a"
      });
      for (const item6 of [-1, 1]) {
        value2.pipe([item5 + item6 * .23, .14, .15], [item5 + item6 * .23, .52, .62], .014, {
          color: "#98a5ad",
          sides: 5
        });
      }
    }
    addSign(court, {
      at: [-2.42, 1.35, value3 + .03],
      size: [.9, 1.3],
      draw: (drawing, y, z) => {
        drawing.fillStyle = "#c9702a";
        drawing.fillRect(0, 0, y, z);
        paintStripes(drawing, 0, z - 16, y, 16, 8, "#ffd08a", "#5a2410");
        drawing.fillStyle = "#ffe3b0";
        drawing.beginPath();
        drawing.arc(y / 2, 44, 17, 0, 7);
        drawing.fill();
        drawing.font = "800 13px sans-serif";
        drawing.textAlign = "center";
        drawing.fillStyle = "#2a1008";
        drawing.fillText("NO SUNSCREEN", y / 2, 84);
        drawing.fillText("SOLD HERE", y / 2, 100);
      },
      depth: .03
    });
  });
  addNeon(court, {
    text: "SUN LAMP RENTAL",
    size: .42,
    at: [8.7, 3.95, storageRowZ - 1.9],
    color: "#ffb24a",
    intensity: 1.35,
    survives: 1.6,
    team: 1,
    light: .7,
    aura: .6
  });
  for (const item of [-10.9, -6.9, 6.3, 11.1]) {
    value2.box(.08, 1.9, .08, {
      at: [item, 3.5, storageRowZ - 2.02],
      color: "#24333e"
    });
    value2.beam([item, 4.3, storageRowZ - 2.04], [item, 2.7, storageRowZ - 2.35], .05, .05, {
      color: "#24333e"
    });
  }
  for (const [item2, item3] of [[-11.1, -6.7], [6.1, 11.3]]) {
    for (const item4 of [3.42, 4.46]) {
      value2.box(item3 - item2, .05, .05, {
        at: [(item2 + item3) / 2, item4, storageRowZ - 2],
        color: "#24333e"
      });
    }
  }
}
function buildVendorRow(court) {
  const value = storageRowZ + .05;
  addSign(court, {
    at: [14.95, 3.86, value],
    size: [3.5, 1.85],
    ppm: 120,
    kind: "light",
    intensity: .4,
    survives: 2.4,
    team: 1,
    depth: .12,
    edge: "#0c151c",
    draw: icePosters.sun
  });
  addScoreboard(court, {
    at: [-14.95, 3.86, value + .06],
    size: [3.9, 1.95],
    style: "led",
    colors: ["#ff8a3a", "#7fd6ea", "#ffd9a0"],
    case: "#0f1a22",
    intensity: .8
  });
  addSign(court, {
    at: [-14.95, 1.36, value],
    size: [4.6, 1.15],
    ppm: 110,
    draw: icePosters.frozen,
    depth: .05
  });
  const draw = (drawing, y, z) => {
    drawing.fillStyle = portNavy;
    drawing.fillRect(0, 0, y, z);
    drawing.fillStyle = cargoOrange;
    drawing.fillRect(0, z * .86, y, z * .14);
    drawing.fillRect(0, 0, y, z * .14);
    paintIceCube(drawing, y / 2, z / 2, z * .33);
  };
  const value2 = 2 * containerHeight + .1;
  addFlag(court, {
    at: [12.6, value2, storageRowZ - 1.6],
    h: 3.1,
    size: [1.9, 1.25],
    draw
  });
  addFlag(court, {
    at: [-17.2, value2, storageRowZ - 1.6],
    h: 3.1,
    size: [1.9, 1.25],
    draw
  });
}
// Build a tilted snow cap in each container support's moving arm geometry, rotating the second by half a turn and restoring the court builder afterwards.
function addBasketSigns(court) {
  const savedBuilder = court.b;
  court.hoops.builders.forEach((item, index) => {
    court.b = item;
    item.group({
      ry: index ? Math.PI : 0
    }, () => addSnowDrift(court, {
      at: [13.6, 4.54, 0],
      w: 2.35,
      d: .46,
      h: .25,
      tilt: .0965,
      detail: 2,
      seed: 40 + index
    }));
  });
  court.b = savedBuilder;
}
function addCargoMascot(court) {
  const at = [0, 0, -15.6];
  const mesh = court.part({
    at,
    scale: 1.18,
    cast: false
  }, () => {
    const value = allocateSign(court, {
      kind: "board",
      size: [1.1, .8],
      draw: (drawing, y, z) => {
        drawing.fillStyle = "#8a5a33";
        drawing.fillRect(0, 0, y, z);
        drawing.fillStyle = "#1c0e06";
        for (let index2 = 0; index2 < z; index2 += 20) {
          drawing.fillRect(0, index2, y, 1.5);
        }
        drawing.save();
        drawing.translate(y / 2, z / 2);
        drawing.rotate(-.1);
        drawing.strokeStyle = "#a3260e";
        drawing.lineWidth = 4;
        drawing.strokeRect(-42, -17, 84, 34);
        drawing.fillStyle = "#a3260e";
        drawing.font = "900 22px sans-serif";
        drawing.textAlign = "center";
        drawing.fillText("FRAGILE", 0, 8);
        drawing.restore();
      }
    });
    const value2 = court.std("satin");
    const value3 = court.std("metal");
    const value4 = court.std("glow");
    value2.prism([[-1.5, .4], [1.12, .36], [1.12, .78], [.5, .86], [.42, 1.02], [-.45, 1.06], [-1.3, 1.24], [-1.52, 1.05]], 1.14, {
      color: cargoOrange,
      bevel: .05,
      foot: .3
    });
    value2.box(.42, .72, 1.16, {
      at: [-1.42, .82, 0],
      color: "#1a2a38",
      bevel: .06
    });
    for (let index = 0; index < 5; index++) {
      value2.box(.03, .12, .62, {
        at: [-1.64, .62 + index * .13, 0],
        rot: [.5, 0, 0],
        color: index % 2 ? safetyAmber : iceInk
      });
    }
    for (const item of [-.5, .5]) {
      value2.beam([-1.05, 1.15, item], [-.75, 2.2, item], .07, .06, {
        color: "#1b2730"
      });
      value2.beam([.62, .85, item], [.42, 2.2, item], .07, .06, {
        color: "#1b2730"
      });
    }
    value2.box(1.5, .07, 1.18, {
      at: [-.17, 2.23, 0],
      color: "#1b2730",
      bevel: .02
    });
    addSnowDrift(court, {
      at: [-.2, 2.26, 0],
      w: 1.3,
      d: 1.05,
      h: .09,
      detail: 1,
      seed: 8
    });
    value2.box(.36, .55, .46, {
      at: [-.42, 1.36, 0],
      color: "#d0602a",
      bevel: .08
    });
    value2.sphere(.13, {
      at: [-.36, 1.78, 0],
      color: "#c98f74",
      sides: 10
    });
    value2.sphere(.145, {
      at: [-.38, 1.83, 0],
      color: portNavy,
      sides: 10
    });
    value2.beam([-.3, 1.5, .2], [.16, 1.32, .12], .1, .1, {
      color: "#d0602a"
    });
    value3.torus(.17, .018, {
      at: [.2, 1.33, 0],
      rot: [0, 0, 1],
      color: "#0d1216",
      sides: 14,
      tube: 5
    });
    for (const item2 of [-.34, .34]) {
      value3.box(.12, 2.75, .09, {
        at: [1.26, 1.55, item2],
        color: "#26343f"
      });
      value3.box(1.1, .05, .12, {
        at: [1.9, 1.32, item2 * .8],
        color: "#5f6e78"
      });
      value3.pipe([1.2, .4, item2 * .4], [1.2, 2.6, item2 * .4], .035, {
        color: "#94a4ae",
        sides: 6
      });
    }
    for (const item3 of [.3, 1.5, 2.88]) {
      value3.box(.1, .1, .78, {
        at: [1.26, item3, 0],
        color: "#26343f"
      });
    }
    value3.box(.06, .7, .9, {
      at: [1.36, 1.62, 0],
      color: "#26343f"
    });
    addPallet(court, {
      at: [1.98, 1.35, 0],
      color: "#8a6a42",
      scale: .92
    });
    court.std("wood").box(1.08, .78, .95, {
      at: [1.98, 1.87, 0],
      color: "#8a5a33",
      bevel: .02
    });
    for (const item4 of [-1, 1]) {
      value.layer.plane(1.06, .76, {
        at: [1.98, 1.87, item4 * .485],
        ry: item4 > 0 ? 0 : Math.PI,
        rect: value.rect
      });
    }
    for (const [item5, item6] of [[.72, .36], [-1, .3]]) {
      for (const item7 of [-1, 1]) {
        court.std("matte").cyl(item6, item6, .24, {
          at: [item5, item6, item7 * .6 - (item7 > 0, .12)],
          rot: [Math.PI / 2, 0, 0],
          color: "#0c1013",
          sides: 16
        });
        value2.cyl(item6 * .5, item6 * .5, .26, {
          at: [item5, item6, item7 * .6 - .13],
          rot: [Math.PI / 2, 0, 0],
          color: "#b8c2c8",
          sides: 10
        });
      }
    }
    for (const item8 of [-.42, .42]) {
      value4.cyl(.075, .075, .05, {
        at: [.56, 2.1, item8],
        rot: [0, 0, -Math.PI / 2],
        color: "#e8f0ff",
        survives: 1.2,
        sides: 10
      });
      addHalo(court, [.68, 2.1, item8], .5, "#cfe2ff", .6, {
        survives: 1.2
      });
    }
    addLightCone(court, {
      at: [.7, 2.1, 0],
      to: [6.4, .2, 0],
      r0: .2,
      r: 1.5,
      color: "#bcd6ff",
      intensity: .12,
      survives: 1.4
    });
    value2.cyl(.07, .07, .06, {
      at: [-.7, 2.26, 0],
      color: "#1b2730",
      sides: 10
    });
    value4.cyl(.06, .045, .13, {
      at: [-.7, 2.32, 0],
      color: "#ff9a20",
      survives: 1.4,
      sides: 10
    });
    addHalo(court, [-.7, 2.4, 0], .42, "#ff9420", .6, {
      survives: 1.4
    });
  });
  const mesh2 = court.part({
    at,
    cast: false,
    reflect: false
  }, () => {
    for (const item of [-1, 1]) {
      addLightCone(court, {
        at: [item * .05, 0, 0],
        to: [item * 5, -.5, 0],
        r0: .05,
        r: .95,
        color: "#ff8c1a",
        intensity: .62,
        falloff: 1.7,
        survives: 2
      });
      addHalo(court, [item * .3, 0, 0], .85, "#ff8c1a", .55, {
        survives: 1.8,
        core: .5
      });
    }
  });
  court.onFrame(value => {
    const value2 = (value.time + 12) % 40;
    const matches = value2 >= 40 / 2;
    const minValue = Math.min(1, (matches ? value2 - 40 / 2 : value2) / 15);
    const value3 = minValue * minValue * (3 - 2 * minValue);
    const value4 = (matches ? 1 - 2 * value3 : 2 * value3 - 1) * 17.5;
    mesh.position.x = value4;
    mesh.position.y = Math.sin(value.time * 17) * .006;
    mesh.rotation.y = matches ? Math.PI : 0;
    mesh2.position.set(value4 + (matches ? .83 : -.83), 2.84, -15.6);
    mesh2.rotation.y = value.time * 5.2;
  });
}
// Rock the buoy and swing its bell with one impulse on a score or seven queued impulses spaced 0.85 seconds apart on a win, starting at zero delay.
function addDockBeacon(court, power) {
  const anchorPosition = [-4.6, waterLevel, -19.9];
  const buoy = court.part({
    at: anchorPosition,
    cast: false
  }, () => {
    const value = court.std("satin");
    value.lathe([[.3, -.5], [.95, -.35], [1.02, .1], [1.02, .52], [.9, .72], [.35, .8]], {
      color: "#b8441a",
      top: "#c9561f",
      sides: 20
    });
    value.torus(1.03, .07, {
      at: [0, .3, 0],
      color: "#10181e",
      sides: 20,
      tube: 6
    });
    for (let index = 0; index < 4; index++) {
      const value2 = Math.PI / 4 + index * Math.PI / 2;
      const apply = (first, second) => [Math.sin(value2) * first, second, Math.cos(value2) * first];
      const apply2 = (first, second) => [Math.sin(value2 + Math.PI / 2) * first, second, Math.cos(value2 + Math.PI / 2) * first];
      value.beam(apply(.72, .75), apply(.34, 3.05), .075, .075, {
        color: "#c9561f"
      });
      value.beam(apply(.6, 1.5), apply2(.6, 1.5), .05, .05, {
        color: "#c9561f"
      });
      value.beam(apply(.47, 2.28), apply2(.47, 2.28), .05, .05, {
        color: "#c9561f"
      });
      value.beam(apply(.7, .85), apply2(.6, 1.48), .035, .035, {
        color: "#a5431a"
      });
    }
    value.cyl(.5, .5, .07, {
      at: [0, 3.05, 0],
      color: "#a5431a",
      sides: 14
    });
    addSign(court, {
      at: [0, 1.88, .55],
      size: [.62, .62],
      draw: (drawing, y, z) => {
        drawing.fillStyle = snowWhite;
        drawing.fillRect(0, 0, y, z);
        paintIceCube(drawing, y / 2, z / 2, z * .42);
      },
      depth: .02
    });
    value.cyl(.14, .14, .1, {
      at: [0, 3.12, 0],
      color: "#26333c",
      sides: 12
    });
    court.std("glow").cyl(.12, .1, .3, {
      at: [0, 3.22, 0],
      color: "#6dffb0",
      fx: "blink",
      phase: .6,
      survives: 2,
      team: 1,
      sides: 12
    });
    value.cyl(.16, .04, .12, {
      at: [0, 3.52, 0],
      color: "#26333c",
      sides: 12
    });
    addHalo(court, [0, 3.36, .1], 1.5, "#4dff9e", .75, {
      fx: "blink",
      phase: .6,
      survives: 2,
      team: 1
    });
    addSnowDrift(court, {
      at: [0, .74, 0],
      w: 1.5,
      d: 1.5,
      h: .12,
      detail: 1,
      seed: 5
    });
    addIcicles(court, [-.5, 3.04, .42], [.5, 3.04, .42], {
      n: 12,
      len: .45,
      seed: 51
    });
    addIcicles(court, [-.85, .3, .72], [.85, .3, .72], {
      n: 12,
      len: .4,
      r: .03,
      seed: 52
    });
  });
  const bell = court.part({
    at: anchorPosition,
    cast: false
  }, () => {
    court.std("metal").lathe([[.02, 0], [.1, -.02], [.15, -.12], [.18, -.3], [.26, -.44], [.27, -.48], [.22, -.47]], {
      color: "#c79a45",
      top: "#e2bd6a",
      sides: 18
    });
    court.std("metal").sphere(.06, {
      at: [0, -.5, 0],
      color: "#5b4726",
      sides: 8
    });
  });
  bell.matrixAutoUpdate = buoy.matrixAutoUpdate = true;
  const bellSwing = {
    angle: 0,
    v: 0
  };
  court.on("score", () => {
    bellSwing.v += 7.5;
  });
  court.on("win", () => {
    for (let index = 0; index < 7; index++) {
      power.after(index * .85, () => {
        bellSwing.v += 5.5;
      });
    }
  });
  court.onFrame(value => {
    const time = value.time;
    const value2 = .045 * Math.sin(time * .72) + .02 * Math.sin(time * 1.31);
    const value3 = .05 * Math.sin(time * .57 + 1);
    buoy.rotation.set(value2, .12 * Math.sin(time * .13), value3);
    buoy.position.y = waterLevel + .05 * Math.sin(time * .72 + .8);
    const minValue = Math.min(value.dt, .05);
    bellSwing.v += (-26 * Math.sin(bellSwing.angle) - .9 * bellSwing.v + 1.1 * Math.sin(time * .72)) * minValue;
    bellSwing.angle += bellSwing.v * minValue;
    if (Math.abs(bellSwing.angle) > .62) {
      bellSwing.angle = .62 * Math.sign(bellSwing.angle);
      bellSwing.v *= -.45;
    }
    bell.position.set(anchorPosition[0] + 2.85 * -value3, buoy.position.y + 2.85, anchorPosition[2] + 2.85 * value2);
    bell.rotation.set(.2 * Math.sin(time * .9), 0, bellSwing.angle);
  });
}
function addSnowBarricades(court) {
  addSnowBank(court, [[-13.7, 0, 9.05], [-5, 0, 9.2], [5, 0, 9.12], [13.7, 0, 9.05]], {
    w: 1.05,
    h: .46,
    seed: 80,
    step: .5,
    color: "#74899e"
  });
  const value = court.std("satin");
  const value2 = court.std("glow");
  for (let index = 0; index < 8; index++) {
    const value3 = -12.6 + index * 3.6;
    value.cyl(.026, .022, .9, {
      at: [value3, 0, 8.86],
      color: "#c2571d",
      sides: 6,
      cap: "top"
    });
    for (const item of [.62, .8]) {
      value.cyl(.029, .029, .07, {
        at: [value3, item, 8.86],
        color: "#101a22",
        sides: 6,
        cap: "none"
      });
    }
    value2.cyl(.031, .031, .07, {
      at: [value3, .71, 8.86],
      color: "#6a7c86",
      survives: 26,
      team: 1,
      sides: 6,
      cap: "none"
    });
  }
  const items = [];
  for (let index2 = 0; index2 <= 22; index2++) {
    const value4 = index2 * .785;
    const value5 = .5 - index2 * .008;
    items.push([-10.1 + Math.sin(value4) * value5, .03 + Math.min(1, index2 / 8) * .03 + (index2 > 8 ? .05 : 0), 10.75 - Math.cos(value4) * value5]);
  }
  items.reverse();
  for (let index3 = 1; index3 <= 9; index3++) {
    items.push([-10.1 + index3 * .72, .028 - index3 * .006, 10.24 + Math.sin(index3 * .95) * .2]);
  }
  value.tube(smoothPath(items, 96), .034, {
    color: "#7c3318",
    sides: 6,
    cap: false
  });
  addLightStrip(court, [[-13.6, .03, 8.5], [13.6, .03, 8.5]], {
    color: "#3c5a6c",
    r: .012,
    intensity: .12,
    survives: 26,
    team: 1
  });
  for (const item2 of [-1, 1]) {
    addPallet(court, {
      at: [item2 * 11.7, 0, 16.4],
      ry: .2 * item2
    });
    addCrate(court, {
      at: [item2 * 11.8, .15, 16.4],
      size: [.9, .7, .7],
      ry: .3 * item2
    });
  }
}
const bowHeight = hullLayout.head;
const hullWaterline = waterLevel - .6;
const hullBeam = 8.8;
const hullLength = 62;
const clampHull = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const lerpHull = (from, to, t) => from + (to - from) * t;
const smoothHull = (start, end, value) => {
  const value2 = clampHull((value - start) / (end - start));
  return value2 * value2 * (3 - 2 * value2);
};
const gunwaleHeight = distance => bowHeight - .9 * smoothHull(0, 15, distance) - 2.1 * smoothHull(17.6, 19.4, distance);
const bowInset = height => 3.4 * Math.max(0, 1 - (height - waterLevel) / (bowHeight - waterLevel)) ** 1.2;
function hullPoint(side, distance, height) {
  const value = clampHull((height - waterLevel) / (bowHeight - waterLevel));
  const value2 = lerpHull(27, 12.2, value ** .8);
  const value3 = hullBeam * (1 - (1 - Math.min(1, distance / value2)) ** lerpHull(1.2, 2.25, value));
  return [side * value3, height, -(bowInset(height) + distance)];
}
function hullOffset(side, distance, height, offset) {
  const value = hullPoint(side, distance, height);
  const value2 = hullPoint(side, distance + .05, height);
  const value3 = hullPoint(side, distance, height + .05);
  const items = [value2[0] - value[0], value2[1] - value[1], value2[2] - value[2]];
  const items2 = [value3[0] - value[0], value3[1] - value[1], value3[2] - value[2]];
  const items3 = [items[1] * items2[2] - items[2] * items2[1], items[2] * items2[0] - items[0] * items2[2], items[0] * items2[1] - items[1] * items2[0]];
  const ratio = side * offset / (Math.hypot(items3[0], items3[1], items3[2]) || 1);
  return [value[0] + items3[0] * ratio, value[1] + items3[1] * ratio, value[2] + items3[2] * ratio];
}
function hullDistance(length, height) {
  let result = 0;
  let result2 = 0;
  let result3 = hullPoint(1, 0, height);
  for (; result2 < length && result < hullLength;) {
    result += .04;
    const value = hullPoint(1, result, height);
    result2 += Math.hypot(value[0] - result3[0], value[2] - result3[2]);
    result3 = value;
  }
  return result;
}
function hullDecal(court, sign, side, center, width, height, bottom, offset, options = {}) {
  const rect = sign.rect;
  const value = bottom + offset / 2;
  const value2 = options.nu ?? 10;
  const value3 = Array.from({
    length: value2 + 1
  }, (first, second) => hullDistance(width + height * second / value2, value));
  const value4 = gunwaleHeight(value3[0]);
  buildGridSurface(side, value2, options.nv ?? 3, (first, second) => {
    const value5 = value3[Math.round((center > 0 ? first : 1 - first) * value2)];
    return hullOffset(center, value5, bottom + offset * second + (options.follow ? (gunwaleHeight(value5) - value4) * .9 : 0), options.off ?? .03);
  }, {
    color: options.color ?? "#ffffff",
    uv: (first, second) => [lerpHull(rect[0], rect[2], first), lerpHull(rect[1], rect[3], second)],
    ...options.fx
  });
}
function hullLayer(court) {
  return court.b.layer("hull", () => modifyShader(iceShaderDefines(court.surface({
    roughness: .5,
    metalness: .05,
    paint: .4
  })), "hull", value => {
    value.fragmentShader = value.fragmentShader.replace(...prependChunk("alphamap_fragment", `{
      float y = vRlWorld.y, x = vUv.x, fx = max( fwidth( x ), 1e-5 ), fy = max( fwidth( y ), 1e-5 );
      // Strakes of plate with welded seams, each with a slightly different past.
      float row = floor( ( y + 3.0 ) / 1.75 ), px = x / 5.6 + kHash( row + 3.0 ), py = ( y + 3.0 ) / 1.75;
      diffuseColor.rgb *= 0.88 + 0.24 * kHash( vec2( floor( px ), row ) );
      float seam = max( kLine( ( fract( px + 0.5 ) - 0.5 ) * 5.6, 0.035, fx ), kLine( ( fract( py + 0.5 ) - 0.5 ) * 1.75, 0.04, fy ) );
      diffuseColor.rgb *= 1.0 - 0.35 * seam; kH -= seam * 0.01;
      // The sea has pressed the plates in between her frames.
      float near1 = 1.0 - smoothstep( 0.08, 0.3, fx ); kH -= pow( abs( sin( x * 3.927 ) ), 1.6 ) * 0.022 * near1; diffuseColor.rgb *= 1.0 - 0.10 * pow( abs( cos( x * 3.927 ) ), 6.0 ) * near1;
      // Boot topping and its white line.
      float red = kStep( 1.62 - y, fy ), line = kLine( y - 1.74, 0.16, fy );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.200, 0.036, 0.022 ) * ( 0.8 + 0.4 * kNoise( vec2( x * 2.0, y * 3.0 ) ) ), red ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.48, 0.50 ), line * 0.85 );
      // Rust runs down from seams and scuppers.
      float cell = floor( x / 1.3 ), r = kHash( cell + 11.0 ), x0 = ( cell + 0.3 + 0.4 * kHash( cell + 5.0 ) ) * 1.3, y0 = mix( 2.2, 8.2, r ), run = mix( 1.0, 3.4, kHash( cell + 2.0 ) );
      float w = 0.05 + 0.10 * clamp( ( y0 - y ) / run, 0.0, 1.0 ), streak = smoothstep( w, 0.0, abs( x - x0 + ( kNoise( vec2( y * 1.7, cell ) ) - 0.5 ) * 0.12 ) ) * step( y, y0 ) * smoothstep( y0 - run, y0, y );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.150, 0.052, 0.020 ), streak * 0.75 * step( r, 0.62 ) );
      // Spray that froze: a crust at the waterline, and runs of ice below every ledge.
      float n = kFbm( vec2( x * 0.9, y * 1.3 ) ), gr = kNoise( vec2( x * 9.0, y * 7.0 ) ), crust = smoothstep( 0.46, 0.58, smoothstep( 1.5, -0.9, y + ( n - 0.5 ) * 2.4 ) + ( gr - 0.5 ) * 0.22 );
      float c1 = floor( x / 0.23 ), h1 = kHash( c1 + 71.0 ), len1 = 0.3 + 2.6 * h1 * h1 * h1, from1 = ${bowHeight.toFixed(2)} - 1.05 - 0.05 * x + 0.10 * kHash( c1 + 9.0 ), t1 = ( from1 - y ) / len1;
      float runs = kLine( fract( x / 0.23 ) - 0.5, 0.55 * ( 1.0 - clamp( t1, 0.0, 1.0 ) ), fx / 0.23 ) * step( 0.0, t1 ) * step( t1, 1.0 ) * step( x, 17.0 ) * step( 0.34, h1 );
      float ice = clamp( crust + runs * 0.62, 0.0, 1.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.12, 0.23, 0.32 ), vec3( 0.31, 0.43, 0.52 ), smoothstep( 0.35, 0.7, n ) ), ice * 0.86 );
      kH += crust * ( 0.05 + 0.05 * gr ) + runs * 0.02; kRgh -= ice * 0.14;
    }`));
    addNightTint(value, 1.2);
  }), {
    uv: true,
    cast: false
  });
}
function buildHull(court) {
  court.b.group({
    at: hullLayout.at,
    ry: hullLayout.yaw
  }, () => {
    const value = hullLayer(court);
    for (const item2 of [1, -1]) {
      const apply = value3 => hullLength * (item2 > 0 ? value3 : 1 - value3) ** 1.9;
      buildGridSurface(value, 26, 11, (first, second) => hullPoint(item2, apply(first), lerpHull(hullWaterline, gunwaleHeight(apply(first)), second)), {
        color: "#1f3c57",
        uv: (first, second) => [apply(first) + (item2 > 0 ? 200 : 100), second]
      });
    }
    const value2 = court.std("satin");
    value2.tube(Array.from({
      length: 12
    }, (first, second) => hullPoint(1, 0, lerpHull(hullWaterline, bowHeight, second / 11))), .13, {
      color: "#5d7688",
      sides: 6,
      seg: 9
    });
    for (const item3 of [1, -1]) {
      value2.tube(Array.from({
        length: 22
      }, (first, second) => {
        const value3 = 26 * (second / 21) ** 1.6;
        return hullOffset(item3, value3, gunwaleHeight(value3), .02);
      }), .1, {
        color: "#6f8696",
        sides: 5,
        seg: 9
      });
      value2.tube(Array.from({
        length: 18
      }, (first, second) => {
        const value3 = .25 + 26 * (second / 17) ** 1.6;
        return hullOffset(item3, value3, gunwaleHeight(value3) - 1.02, .03);
      }), .05, {
        color: "#3d5365",
        sides: 4,
        seg: 9
      });
    }
    value2.lathe([[.02, 1.5], [.42, 1.36], [.74, 1], [.92, .4], [.96, -.6], [.8, -2.4]], {
      at: [0, waterLevel - .28, -3.1],
      rot: [Math.PI / 2, 0, 0],
      color: "#5c1a14",
      top: "#7a2418",
      sides: 14
    });
    addShipName(court);
    for (const item4 of [1, -1]) {
      addAnchor(court, item4);
    }
    buildShipRails(court);
  });
  buildMoorings(court);
  for (const item of [1, -1]) {
    const at = [item * 5.6, .95, dockEndZ + .7];
    court.lamps.push({
      at,
      color: "#cfe2ff",
      power: 58,
      range: 17,
      dir: [-item * .42, .62, -.8],
      angle: 64
    });
    court.std("satin").box(.5, .34, .24, {
      at: [at[0], .86, at[2] + .1],
      rot: [-.7, item * .4, 0],
      color: "#17222b"
    });
    court.std("satin").box(.08, .8, .08, {
      at: [at[0], .4, at[2] + .14],
      color: "#17222b"
    });
    addHalo(court, [at[0], 1.05, at[2] - .25], .9, "#cfe2ff", .4);
  }
  court.lamps.push({
    at: [.6, 1.1, dockEndZ + .5],
    color: "#ffd2a0",
    power: 20,
    range: 9,
    dir: [0, .5, -1],
    angle: 50
  });
}
function addShipName(court) {
  const value = allocateSign(court, {
    kind: "decal",
    size: [6.9, 1.1],
    ppm: 100,
    draw: (x, y, z) => {
      environmentPaintText(x, "LONG SUMMER", y / 2, z / 2, y * .97, z * .9, {
        color: "#ced9dd",
        width: "expanded",
        stretch: true
      });
    }
  });
  for (const item of [1, -1]) {
    hullDecal(court, value, value.layer, item, 1.25, 6.9, bowHeight - 2.36, 1.1, {
      nu: 14,
      nv: 2,
      follow: true
    });
  }
  const value2 = 1.5;
  const apply = value7 => value8 => allocateSign(court, {
    kind: value7 ? "light" : "decal",
    size: [value2, value2 * 2],
    ppm: 110,
    draw: (drawing, y, z) => {
      if (value7) {
        drawing.fillStyle = "#000";
        drawing.fillRect(0, 0, y, z);
      }
      const value9 = value8 > 0 ? 0 : y;
      const value10 = value7 ? "#ffffff" : "#e08a34";
      drawing.fillStyle = value10;
      drawing.beginPath();
      drawing.arc(value9, z / 2, y * .5, 0, 7);
      drawing.fill();
      drawing.strokeStyle = value10;
      drawing.lineWidth = y * .075;
      drawing.lineCap = "butt";
      for (let index = 0; index < 16; index++) {
        const value11 = (index + .5) / 16 * Math.PI * 2;
        const value12 = index % 2 ? .96 : .82;
        drawing.beginPath();
        drawing.moveTo(value9 + Math.cos(value11) * y * .6, z / 2 + Math.sin(value11) * y * .6);
        drawing.lineTo(value9 + Math.cos(value11) * y * value12, z / 2 + Math.sin(value11) * y * value12);
        drawing.stroke();
      }
    }
  });
  for (const item2 of [1, -1]) {
    const value3 = apply(false)(item2);
    hullDecal(court, value3, value3.layer, item2, .02, value2, 1.95, value2 * 2, {
      nu: 6,
      nv: 8,
      off: .035
    });
    const value4 = apply(true)(item2);
    const value5 = court.b.layer("sun", () => makeGlowMaterial({
      map: value4.layer.material.map,
      additive: true
    }), {
      glow: true,
      uv: true
    });
    hullDecal(court, value4, value5, item2, .02, value2, 1.95, value2 * 2, {
      nu: 6,
      nv: 8,
      off: .06,
      color: "#2c1804",
      fx: {
        survives: 70,
        team: 1
      }
    });
  }
  const value6 = allocateSign(court, {
    kind: "decal",
    size: [.7, 3.4],
    ppm: 110,
    draw: (x, y, z) => {
      ["5M", "8", "6", "4", "2", "4M", "8", "6"].forEach((item4, index) => environmentPaintText(x, item4, y * .5, 22 + index * (z - 44) / 7, y * .8, 21, {
        color: "#c4d0d4",
        weight: 800
      }));
    }
  });
  for (const item3 of [1, -1]) {
    hullDecal(court, value6, value6.layer, item3, 1.8, .62, .2, 3, {
      nu: 2,
      nv: 5,
      off: .034
    });
  }
}
function addAnchor(court, side) {
  const value = court.std("metal");
  const value2 = 5.1;
  const value3 = 3.4;
  const at = hullOffset(side, value2, value3, 0);
  const value4 = hullOffset(side, value2, value3, 1);
  const angle = Math.atan2(value4[0] - at[0], value4[2] - at[2]);
  const value5 = -Math.asin(clampHull(value4[1] - at[1], -1, 1));
  court.b.group({
    at,
    rot: [value5, angle, 0]
  }, () => {
    value.torus(.62, .13, {
      at: [0, .75, .05],
      rot: [Math.PI / 2, 0, 0],
      color: "#4d6475",
      sides: 16,
      tube: 6
    });
    value.disc(.6, {
      at: [0, .75, .05],
      rot: [Math.PI / 2, 0, 0],
      color: "#04070a",
      sides: 14
    });
    const color = "#33424e";
    value.box(.24, 1.7, .2, {
      at: [0, -.05, .27],
      color,
      bevel: .04
    });
    value.box(1.5, .34, .36, {
      at: [0, -.86, .3],
      color,
      bevel: .08,
      foot: .3
    });
    const items = [[.42, -.95], [.86, -.9], [.98, .18], [.72, .42], [.52, .05]];
    value.prism(items, .16, {
      at: [0, 0, .36],
      color
    });
    value.prism(items.map(([item, item2]) => [-item, item2]).reverse(), .16, {
      at: [0, 0, .36],
      color
    });
    addIcicles(court, [-.75, -1.02, .32], [.75, -1.02, .32], {
      n: 9,
      len: .75,
      r: .03,
      seed: 3 + side
    });
    addIcicles(court, [-.55, .18, .1], [.55, .18, .1], {
      n: 6,
      len: .6,
      r: .03,
      seed: 9 + side
    });
  });
}
function buildShipRails(court) {
  const value = court.std("satin");
  const apply = (x, y, z = 0) => {
    const value5 = hullPoint(x, y, gunwaleHeight(y));
    return [value5[0], value5[1] + z, value5[2]];
  };
  const path = [];
  for (let index = 9; index >= 0; index--) {
    path.push(apply(-1, .3 + 13.5 * (index / 9) ** 1.4));
  }
  for (let index2 = 0; index2 <= 9; index2++) {
    path.push(apply(1, .3 + 13.5 * (index2 / 9) ** 1.4));
  }
  addRailing(court, {
    path,
    h: .95,
    style: "lines",
    color: "#7d929f",
    spacing: 2.4,
    r: .03
  });
  const value2 = gunwaleHeight(13);
  value.cyl(.24, .13, 11.4 - value2, {
    at: [0, value2, -14.5],
    color: "#a5b4bc",
    sides: 10,
    cap: "top"
  });
  value.box(2.3, .1, .12, {
    at: [0, 10.4, -14.5],
    color: "#a5b4bc"
  });
  value.cyl(.6, .5, .5, {
    at: [0, 9.4, -14.5],
    color: "#8ea0aa",
    sides: 10
  });
  for (const item of [1, -1]) {
    addClothesline(court, apply(item, 9.5, .3), [0, 10.8, -14.5], {
      sag: .05,
      r: .02,
      color: "#2a3a46"
    });
  }
  const items = [0, 11.3, -14.5];
  for (const item2 of [1, -1]) {
    const path2 = Array.from({
      length: 10
    }, (first, second) => apply(item2, .15 + 13.6 * (second / 9) ** 1.4, 1.02));
    addStringLights(court, {
      path: path2,
      sag: .13,
      gap: .62,
      size: .052,
      colors: ["#ffbe6e", "#ffd79a"],
      survives: 1.5,
      team: 1,
      light: 0,
      aura: 1.2,
      intensity: 1.7,
      cable: "#1a2630"
    });
  }
  addStringLights(court, {
    path: [items, [0, 12.4, -40]],
    sag: 1.6,
    gap: 1.3,
    size: .07,
    colors: ["#ffbe6e", "#ffd79a"],
    survives: 1.5,
    team: 1,
    light: 0,
    aura: 1,
    intensity: 1.5,
    cable: "#1a2630"
  });
  addHalo(court, [0, 10.5, -14.2], 1.6, "#ff4030", .8, {
    fx: "blink",
    phase: .3,
    survives: .8
  });
  court.std("glow").sphere(.1, {
    at: [0, 10.7, -14.3],
    color: "#ff5a40",
    fx: "blink",
    phase: .3,
    survives: .8,
    sides: 8
  });
  const value3 = court.std("matte");
  value3.box(13.5, 11, 7, {
    at: [0, 10.4, -58],
    color: "#5f7280",
    foot: .3,
    seg: 6
  });
  value3.box(17.6, 2.6, 5, {
    at: [0, 16.6, -57],
    color: "#74889a",
    seg: 6
  });
  value3.box(19, .3, 6, {
    at: [0, 18, -57],
    color: "#8497a5",
    seg: 9
  });
  const value4 = court.std("glow");
  for (let index3 = 0; index3 < 12; index3++) {
    value4.plane(1.05, 1.15, {
      at: [-7.7 + index3 * 1.4, 16.75, -54.48],
      color: "#5a3a1c",
      fx: "steady",
      survives: .4
    });
  }
  for (let index4 = 0; index4 < 3; index4++) {
    for (let index5 = 0; index5 < 9; index5++) {
      if (court.rng.chance(.55)) {
        value4.plane(.7, .8, {
          at: [-5.2 + index5 * 1.3, 14.2 - index4 * 2.6, -54.48],
          color: court.rng.chance(.75) ? "#55371a" : "#1d3440",
          survives: .35
        });
      }
    }
  }
  value.cyl(.3, .16, 5.4, {
    at: [0, 18.1, -57],
    color: "#8fa0aa",
    sides: 8
  });
  value.box(5, .14, .14, {
    at: [0, 21, -57],
    color: "#8fa0aa"
  });
}
function buildMoorings(court) {
  const value = court.std("matte");
  const cosine = Math.cos(hullLayout.yaw);
  const sine = Math.sin(hullLayout.yaw);
  const apply = value5 => [hullLayout.at[0] + value5[0] * cosine + value5[2] * sine, value5[1], hullLayout.at[2] - value5[0] * sine + value5[2] * cosine];
  for (const item of [1, -1]) {
    for (const [item2, item3] of [[8.5, 12.4]]) {
      const value2 = apply(hullOffset(item, item2, gunwaleHeight(item2) - .62, .05));
      const items = [item * item3, .62, dockEndZ + .75];
      const value3 = addClothesline(court, value2, items, {
        sag: 1.5,
        r: .032,
        color: "#3c4a52",
        n: 16
      });
      const at = value3[5];
      const value4 = value3[6];
      const angle = Math.atan2(value4[0] - at[0], value4[2] - at[2]);
      const angle2 = Math.atan2(at[1] - value4[1], Math.hypot(value4[0] - at[0], value4[2] - at[2]));
      value.cyl(.3, .05, .1, {
        at,
        rot: [angle2 + Math.PI / 2, angle, 0],
        color: "#34434d",
        sides: 12
      });
      addBollard(court, [item * item3, 0, dockEndZ + .7]);
    }
  }
}
function addBollard(court, at) {
  court.b.group({
    at
  }, () => {
    court.std("metal").lathe([[.36, 0], [.36, .05], [.2, .1], [.17, .42], [.31, .5], [.33, .6], [.22, .68], [.01, .7]], {
      color: "#8a5417",
      top: "#b8c6d0",
      sides: 14
    });
    court.std("matte").torus(.23, .05, {
      at: [0, .3, 0],
      color: "#6f7d84",
      sides: 14,
      tube: 5
    });
    court.std("matte").torus(.24, .05, {
      at: [0, .4, 0],
      color: "#7d8b91",
      sides: 14,
      tube: 5
    });
  });
}
const blackoutDelays = [.05, .34, .6, .86, 1.1, 1.42];
const restoreDelays = [.1, .22, .34, .46, .6, .78];
const easePort = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));
// Process due callbacks in reverse insertion order before updating the six floodlight banks, night glow, surge and gust, so queued effects stop when the world stops updating this court.
class PortPower {
  uBank = {
    value: floodBanks.map(() => new Vector3(1, 1, 99))
  };
  uNight = nightUniform;
  uSurge = {
    value: 0
  };
  uGust = {
    value: 0
  };
  flood = 1;
  time = 0;
  dark = false;
  since = -100;
  dead = floodBanks.map(() => false);
  timers = [];
  bind(court) {
    nightUniform.value = 0;
    court.on("lightsOut", () => {
      this.dark = true;
      this.since = this.time;
    });
    court.on(["lightsOn"], () => {
      this.dark = false;
      this.since = this.time;
    });
    court.on(["dunk", "oop", "poster"], () => {
      this.surge(1);
    });
    court.on("score", value => {
      if (value.v >= 4) {
        this.surge(.6);
      }
    });
    court.on("win", () => {
      this.surge(1.4);
    });
  }
  surge(strength) {
    this.uSurge.value = Math.max(this.uSurge.value, strength);
  }
  after(delaySeconds, callback) {
    this.timers.push({
      at: this.time + delaySeconds,
      fn: callback
    });
  }
  update(frame) {
    const nowSeconds = this.time = frame.time;
    for (let index = this.timers.length - 1; index >= 0; index--) {
      const timer = this.timers[index];
      if (timer.at <= nowSeconds) {
        this.timers.splice(index, 1);
        timer.fn();
      }
    }
    const secondsSinceSwitch = nowSeconds - this.since;
    if (secondsSinceSwitch > 2.5 && frame.lightsOut > .97 !== this.dark) {
      this.dark = frame.lightsOut > .97;
      this.since = -100;
    }
    let totalBrightness = 0;
    for (let index2 = 0; index2 < floodBanks.length; index2++) {
      const point = this.uBank.value[index2];
      const value = 1 - MathUtils.clamp(frame.lightsOut * 1.7 - .7 * MathUtils.smoothstep(floodBanks[index2][0], -26, 26), 0, 1);
      let result = this.dark ? secondsSinceSwitch < blackoutDelays[index2] ? 1 : 0 : secondsSinceSwitch < 2.5 ? secondsSinceSwitch < restoreDelays[index2] ? 0 : 1 : value;
      if (!this.dark && secondsSinceSwitch < 2.5 && result) {
        const value2 = secondsSinceSwitch - restoreDelays[index2];
        result = value2 < .08 ? .7 : value2 < .16 ? .1 : Math.min(1, .35 + value2 * .7);
      }
      if (!result && !this.dead[index2]) {
        this.dead[index2] = true;
        point.z = 0;
        point.y = 1;
      }
      if (result) {
        this.dead[index2] = false;
      }
      point.z += frame.dt;
      point.x = result ? result * (1 + .012 * Math.sin(nowSeconds * 61 + index2 * 9)) : easePort(point.x, 0, 26, frame.dt);
      point.y = result ? 1 : Math.max(0, point.y - frame.dt * .55);
      if (!result && this.dark && secondsSinceSwitch > 5) {
        point.y = 0;
      }
      totalBrightness += point.x;
    }
    this.flood = totalBrightness / floodBanks.length;
    this.uNight.value = easePort(this.uNight.value, this.dark ? 1 : frame.lightsOut * .85, this.dark ? 1.6 : 2.4, frame.dt);
    if (this.dark && secondsSinceSwitch > 50) {
      this.uNight.value = 1;
    }
    this.uSurge.value = Math.max(0, this.uSurge.value - frame.dt * .42);
    this.uGust.value = easePort(this.uGust.value, .35 + .65 * frame.hype + .5 * this.uSurge.value, 1.2, frame.dt);
  }
}
const particleQuad = (count, attributes) => {
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [item, [item2, item3]] of Object.entries(attributes)) {
    instancedBufferGeometry.setAttribute(item, new InstancedBufferAttribute(item2, item3));
  }
  instancedBufferGeometry.instanceCount = count;
  return instancedBufferGeometry;
};
// Wrap three layers of snow around the camera, light the flakes from nearby sources and accumulate wind from the gust uniform without drawing flakes in the mirror.
function addSnowfall(court, power, options) {
  const flakeCount = Math.round(7600 * (.3 + .7 * court.quality.density));
  const flakeSeeds = new Float32Array(flakeCount * 4);
  for (let index = 0; index < flakeSeeds.length; index++) {
    flakeSeeds[index] = court.rng.next();
  }
  const lightCount = options.length;
  const snowfallMesh = new Mesh(particleQuad(flakeCount, {
    aP: [flakeSeeds, 4]
  }), new ShaderMaterial({
    name: "snowfall",
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uGust: power.uGust,
      uNight: power.uNight,
      uWind: {
        value: 0
      },
      uL: {
        value: options.map(item => new Vector4(...item.at, 1 / (item.reach * item.reach)))
      },
      uC: {
        value: options.map(item => {
          const color = newColor(item.color).multiplyScalar(item.power);
          return new Vector4(color.r, color.g, color.b, item.stays);
        })
      }
    },
    vertexShader: `
      attribute vec4 aP; varying vec2 vQ; varying vec4 vC; uniform float uTime, uLightsOut, uGust, uNight, uWind; uniform vec3 uLightsColor; uniform vec4 uL[ ${lightCount} ], uC[ ${lightCount} ];
      ${latticeNoiseGLSL}
      void main() {
        // Three sizes of box that travel with the view: a few big flakes near the lens, a curtain of small ones far away.
        float layer = aP.w < 0.16 ? 0.0 : aP.w < 0.58 ? 1.0 : 2.0; vec3 box = layer < 0.5 ? vec3( 15.0, 9.0, 13.0 ) : layer < 1.5 ? vec3( 36.0, 14.0, 30.0 ) : vec3( 84.0, 26.0, 64.0 );
        vec3 f = vec3( -viewMatrix[ 0 ][ 2 ], 0.0, -viewMatrix[ 2 ][ 2 ] ), mid = vec3( cameraPosition.x, box.y * 0.5 - 0.6, cameraPosition.z ) + normalize( f + 1e-4 ) * box.z * 0.46;
        float r = fract( aP.w * 71.3 ), fall = 0.85 + 0.5 * r;
        vec3 p = aP.xyz * box + vec3( uWind * ( 0.8 + 0.5 * r ), -uTime * fall, uTime * 0.22 );
        p.x += sin( uTime * ( 0.7 + r ) + aP.y * 40.0 ) * 0.3; p.z += cos( uTime * ( 0.6 + r * 0.8 ) + aP.x * 40.0 ) * 0.3;
        p = mid + ( fract( ( p - mid ) / box + 0.5 ) - 0.5 ) * box;
        vec4 v = viewMatrix * vec4( p, 1.0 ); float d = -v.z, s = ( layer > 1.5 ? 0.052 : layer > 0.5 ? 0.031 : 0.016 ) * ( 0.6 + 0.8 * r );
        vec3 light = vec3( 0.34, 0.43, 0.52 ) * mix( 1.0, 0.25, uLightsOut ) + uLightsColor * 0.36 * uNight;
        for ( int i = 0; i < ${lightCount}; i++ ) {
          vec3 q = uL[ i ].xyz - p; float k = 1.0 - smoothstep( 0.0, 1.0, clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, uL[ i ].x ), 0.0, 1.0 ) ) * ( 1.0 - uC[ i ].w );
          float near1 = 1.0 / ( 1.0 + dot( q, q ) * uL[ i ].w ); light += uC[ i ].rgb * k * near1 * near1;
        }
        float px = d * 0.0009, big = max( s, px ), on = step( 0.02, p.y ) * smoothstep( 0.7, 2.4, d ) * smoothstep( box.z * 0.96, box.z * 0.7, d ) * ( layer > 0.5 ? smoothstep( box.z * 0.12, box.z * 0.3, d ) : 1.0 );
        v.xy += position.xy * big; vQ = position.xy; vC = vec4( min( light, vec3( 2.4 ) ), 0.85 * on * min( 1.0, s * s / ( big * big ) + 0.25 ) );
        gl_Position = on > 0.0 ? projectionMatrix * v : vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec4 vC;
      void main() { float m = smoothstep( 1.0, 0.25, length( vQ ) ); if ( m <= 0.0 ) discard; gl_FragColor = vec4( vC.rgb, vC.a * m ); }`
  }));
  snowfallMesh.name = "snowfall";
  snowfallMesh.frustumCulled = false;
  snowfallMesh.renderOrder = 14;
  court.add(snowfallMesh, {
    reflect: false
  });
  const windOffsetUniform = snowfallMesh.material.uniforms.uWind;
  court.onFrame(value => {
    windOffsetUniform.value += value.dt * (.55 + 1.5 * power.uGust.value);
  });
}
function addColdBreath(court) {
  const values = court.crowd?.folk;
  if (!values?.length || !court.quality.detail) {
    return;
  }
  const values2 = values.filter(point => Math.abs(point.x) < 19 && point.z > -14.5 && point.z < 14.5);
  const float32Array = new Float32Array(values2.length * 4);
  const float32Array2 = new Float32Array(values2.length * 2);
  values2.forEach((point, index) => {
    const value = point.y + (1.56 - (point.pose === 1 ? .4 : point.pose === 3 || point.pose === 4 ? .86 : 0)) * point.scale;
    float32Array.set([point.x + Math.sin(point.yaw) * .14, value, point.z + Math.cos(point.yaw) * .14, point.phase + index * .618], index * 4);
    float32Array2.set([Math.sin(point.yaw), Math.cos(point.yaw)], index * 2);
  });
  const mesh = new Mesh(particleQuad(values2.length, {
    aAt: [float32Array, 4],
    aDir: [float32Array2, 2]
  }), new ShaderMaterial({
    name: "breath",
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uHype: sharedSceneUniforms.uHype
    },
    vertexShader: `
      attribute vec4 aAt; attribute vec2 aDir; varying vec2 vQ; varying vec4 vC; varying float vS; uniform float uTime, uLightsOut, uHype; uniform vec3 uLightsColor;
      ${latticeNoiseGLSL}
      void main() {
        float r = kHash( aAt.w * 7.7 + 0.3 ), per = 2.6 + 1.6 * r, t = uTime / per + aAt.w, a = fract( t ), n = floor( t ), grow = 1.0 - exp( -a * 3.2 );
        vec3 p = aAt.xyz + vec3( aDir.x, 0.10, aDir.y ) * grow * 0.42; p.y += a * a * 0.42; p.x += a * a * 0.45;
        vec4 v = viewMatrix * vec4( p, 1.0 ); float s = 0.06 + 0.30 * grow, k = smoothstep( 0.0, 0.08, a ) * pow( 1.0 - a, 1.7 ) * step( 0.25, kHash( n + aAt.w * 13.0 ) + uHype );
        v.z += 0.15; v.xy += position.xy * s; vQ = position.xy; vS = aAt.w * 31.0 + n;
        vec3 col = mix( vec3( 0.30, 0.40, 0.49 ), uLightsColor * 0.18, uLightsOut ); vC = vec4( col, k * mix( 0.34, 0.5, uHype ) ); gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec4 vC; varying float vS; ${latticeNoiseGLSL}
      void main() { float d = length( vQ ), n = kNoise( vQ * 2.2 + vS ); float m = smoothstep( 1.0, 0.1, d + ( n - 0.5 ) * 0.7 ); gl_FragColor = vec4( vC.rgb, vC.a * m * m ); }`
  }));
  mesh.name = "breath";
  mesh.frustumCulled = false;
  mesh.renderOrder = 13;
  court.add(mesh, {
    reflect: false
  });
}
// Reuse one spray mesh outside the mirror pass, replacing its X, Z, strength and start time on each impact and hiding it after more than 1.4 seconds.
function addSkateSpray(court) {
  const particleCount = Math.round(150 * (.4 + .6 * court.quality.density));
  const particleSeeds = new Float32Array(particleCount * 4);
  for (let index = 0; index < particleSeeds.length; index++) {
    particleSeeds[index] = court.rng.next();
  }
  const sprayGeometry = particleQuad(particleCount, {
    aP: [particleSeeds, 4]
  });
  const impactUniform = {
    value: new Vector4(0, 0, 0, -100)
  };
  const sprayMesh = new Mesh(sprayGeometry, new ShaderMaterial({
    name: "spray",
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uAt: impactUniform
    },
    vertexShader: `
      attribute vec4 aP; varying vec2 vQ; varying vec4 vC; uniform float uTime, uLightsOut; uniform vec4 uAt; uniform vec3 uLightsColor;
      void main() {
        float t = uTime - uAt.w, life = 0.45 + 0.75 * aP.w, a = clamp( t / life, 0.0, 1.0 ), g = aP.x * 6.283, sp = ( 0.8 + 3.6 * aP.y ) * uAt.z, mist = step( 0.78, aP.z ), e = ( 1.0 - exp( -2.4 * t ) ) / 2.4;
        vec3 p = vec3( uAt.x + cos( g ) * ( 0.12 + sp * e ), 0.03, uAt.y + sin( g ) * ( 0.12 + sp * e ) ); p.y += max( 0.0, ( 1.0 + 2.6 * aP.z ) * uAt.z * e * ( 1.0 - mist * 0.7 ) - 4.6 * t * t * ( 1.0 - mist ) );
        vec4 v = viewMatrix * vec4( p, 1.0 ); float s = mix( 0.012 + 0.022 * aP.w, 0.16 + 0.55 * a, mist );
        v.xy += position.xy * s; vQ = position.xy; vec3 col = mix( vec3( 0.62, 0.78, 0.90 ), uLightsColor * 1.3, uLightsOut * 0.85 );
        vC = vec4( col * mix( 1.0, 0.7, mist ), ( 1.0 - a * a ) * mix( 0.95, 0.16, mist ) ); gl_Position = a < 1.0 && t > 0.0 ? projectionMatrix * v : vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec4 vC;
      void main() { float m = max( 0.0, 1.0 - length( vQ ) ); gl_FragColor = vec4( vC.rgb, vC.a * min( 1.0, m * 2.0 ) ); }`
  }));
  sprayMesh.name = "spray";
  sprayMesh.frustumCulled = false;
  sprayMesh.renderOrder = 15;
  sprayMesh.visible = false;
  court.add(sprayMesh, {
    reflect: false
  });
  court.onFrame(() => {
    if (sprayMesh.visible && sharedSceneUniforms.uTime.value - impactUniform.value.w > 1.4) {
      sprayMesh.visible = false;
    }
  });
  return (point, second = 1) => {
    impactUniform.value.set(point.x, point.z, second, sharedSceneUniforms.uTime.value);
    sprayMesh.visible = true;
  };
}
// Use the shared dust emitter to shake snow off the ledges with a 2.4-second base lifetime and return a trigger that scales the number of particles.
function addPowderBurst(court, positions) {
  const snowBurst = addBurst(court, {
    kind: "dust",
    from: positions,
    count: 260,
    colors: ["#a9c0d4", "#8aa4bb", "#c2d4e2"],
    size: .34,
    velocity: [0, -.4, .25],
    spread: .35,
    life: 2.4
  });
  return (value = 1) => snowBurst.fire(value);
}
const stackCenterZ = storageRowZ - containerWidth / 2;
function stackContainers(court, at, random, stack) {
  let text = "";
  for (let index = 0; index < stack.n; index++) {
    const color = stack.colors?.[index] ?? pickContainerColor(random, text);
    text = color;
    const matches = index === stack.n - 1;
    const value = random.chance(.5) && !stack.skip ? Math.PI : 0;
    const value2 = stack.detail === 2 ? 0 : .07;
    addContainer(court, {
      at: [stack.at[0] + random.range(-value2, value2), stack.at[1] + index * containerHeight, stack.at[2] + random.range(-value2, value2)],
      ry: (stack.ry ?? 0) + value,
      len: stack.len,
      color,
      detail: stack.detail ?? 1,
      skip: `${stack.skip ?? ""}${matches ? "" : "+y"}`,
      snow: matches ? stack.snow ?? .24 : 0,
      reefer: random.chance(.3),
      mark: random.chance(stack.mark ?? .35) && stack.len !== 10 ? random.pick(at.lines) : undefined
    });
  }
}
// Place three containers behind each hoop with decals and lamps, omitting the distant stacks at Z = 32 and 33 metres when detail is zero.
function buildYard(court) {
  const freightDecals = makeContainerSigns(court);
  const yardRng = new SeededRandom("yard");
  const includeDistantStacks = court.quality.detail > 0;
  for (const item of [-1, 1]) {
    const value = item * (containerRowX + containerWidth / 2);
    const value2 = item < 0 ? ["#1d3a52", portNavy, "#2c5068"] : ["#24475f", portNavy, "#1b4650"];
    [-6.06, 0, 6.06].forEach((item17, index3) => addContainer(court, {
      at: [value, 0, item17],
      ry: -item * Math.PI / 2,
      color: value2[index3],
      detail: 2,
      skip: index3 === 1 ? "+x-x" : index3 === 0 == item > 0 ? "+x" : "-x",
      snow: 0
    }));
    for (const [item2, item3] of [[-6.06, freightDecals.lines[item < 0 ? 2 : 0]], [6.06, freightDecals.lines[item < 0 ? 4 : 1]]]) {
      item3.layer.plane(4.2, 1.2, {
        at: [item * (containerRowX - .02), 1.42, item2],
        ry: -item * Math.PI / 2,
        rect: item3.rect,
        seg: 2
      });
    }
    freightDecals.fragile.layer.plane(1.62, .9, {
      at: [item * (containerRowX - .02), 1.5, item * 1.9],
      ry: -item * Math.PI / 2,
      rect: freightDecals.fragile.rect
    });
    for (const item4 of [-5.1, 5.1]) {
      const value3 = court.std("satin");
      const at = [item * (containerRowX - .1), 2.16, item4];
      value3.box(.16, .2, .34, {
        at,
        color: "#1c2933",
        bevel: .03
      });
      value3.box(.26, .03, .42, {
        at: [item * (containerRowX - .13), 2.29, item4],
        color: "#24333e"
      });
      addSnowDrift(court, {
        at: [item * (containerRowX - .13), 2.3, item4],
        w: .26,
        d: .42,
        h: .07,
        detail: 1
      });
      court.std("glow").plane(.26, .12, {
        at: [item * (containerRowX - .19), 2.14, item4],
        ry: -item * Math.PI / 2,
        color: "#b8cfe6",
        survives: .05
      });
      addHalo(court, [item * (containerRowX - .24), 2.14, item4], .7, glacierWhite, .3);
      court.lamps.push({
        at: [item * (containerRowX - .42), 2.2, item4],
        color: glacierWhite,
        power: 5,
        range: 5,
        dir: [item * .5, -1, 0],
        angle: 72
      });
    }
    const value4 = item * 19.4;
    for (const item5 of [-6.3, 6.3]) {
      stackContainers(court, freightDecals, yardRng, {
        at: [value4, 0, item5],
        n: 3,
        ry: -item * Math.PI / 2,
        len: 40,
        detail: 1,
        skip: "-z",
        mark: 0,
        colors: item < 0 ? ["#4a2413", "#5c2a14", "#4a2413"] : [portNavy, "#163247", portNavy]
      });
    }
    addSign(court, {
      at: [value4 - item * (containerWidth / 2 + .05), 5.15, 0],
      ry: -item * Math.PI / 2,
      size: [14.4, 5.1],
      ppm: 116,
      draw: (x, y, z) => (item > 0 ? paintWinterPoster : paintColdStorage)(x, y, z, new SeededRandom(`mural${item}`))
    });
    for (let index = -2; index <= 2; index++) {
      court.lamps.push({
        at: [value4 - item * 3, 8.4, index * 3.2],
        color: glacierWhite,
        power: 13,
        range: 8.5,
        dir: [item * .62, -1, 0],
        angle: 58
      });
    }
    const value5 = court.std("metal");
    for (let index2 = -2; index2 <= 2; index2++) {
      value5.pipe([value4 - item * 1.1, 7.86, index2 * 3.2], [value4 - item * 2.45, 8.55, index2 * 3.2], .03, {
        color: "#2b3842",
        sides: 5
      });
      value5.box(.5, .12, .42, {
        at: [value4 - item * 2.5, 8.55, index2 * 3.2],
        color: "#1c262d"
      });
      court.std("glow").plane(.4, .3, {
        at: [value4 - item * 2.5, 8.48, index2 * 3.2],
        rot: [Math.PI / 2, 0, 0],
        color: "#a9c4e8",
        survives: .02
      });
      addHalo(court, [value4 - item * 2.5, 8.42, index2 * 3.2], .9, glacierWhite, .28);
    }
    for (const item6 of [-12.6, 0, 12.6]) {
      stackContainers(court, freightDecals, yardRng, {
        at: [item * 24.2, 0, item6],
        n: 5,
        ry: Math.PI / 2,
        len: 40,
        detail: 1,
        mark: .2
      });
    }
    for (const item7 of [-18, -5.5, 7, 19.5]) {
      stackContainers(court, freightDecals, yardRng, {
        at: [item * 30.4, 0, item7],
        n: 7,
        ry: Math.PI / 2,
        len: 40,
        detail: 0,
        mark: .12
      });
    }
    addContainer(court, {
      at: [item * 14.95, 0, stackCenterZ],
      len: 20,
      color: item < 0 ? "#1b4650" : "#1d3a52",
      detail: 2,
      ry: item < 0 ? Math.PI : 0,
      skip: "+y",
      snow: 0,
      mark: freightDecals.lines[3]
    });
    addContainer(court, {
      at: [item * 14.95, containerHeight, stackCenterZ],
      len: 20,
      color: item < 0 ? "#2c5068" : portNavy,
      detail: 2,
      ry: item < 0 ? 0 : Math.PI,
      snow: .18
    });
    stackContainers(court, freightDecals, yardRng, {
      at: [item * 21.2, 0, stackCenterZ],
      n: 3,
      len: 20,
      detail: 2,
      mark: 1,
      colors: item < 0 ? ["#7a3a22", "#1d3a52", "#4c6b7e"] : ["#2c5068", "#8a3d18", "#14283a"]
    });
    stackContainers(court, freightDecals, yardRng, {
      at: [item * 27.4, 0, stackCenterZ],
      n: 4,
      len: 20,
      detail: 1
    });
    const items = [[21.6, -21.6, 1, 20], [28, -21.6, 3, 20], [34.6, -21.6, 4, 20], [25, -27, 2, 40], [38.4, -27, 5, 40], [27.4, -33.5, 3, 40], [40.6, -33.5, 6, 40], [24.4, -41, 3, 40], [37.6, -41, 5, 40], [50.6, -41, 8, 40], [28.4, -51, 4, 40], [41.6, -51, 6, 40], [54.6, -51, 9, 40], [26, -80, 5, 40], [39.4, -80, 7, 40], [52.6, -80, 9, 40], [65.8, -80, 9, 40]];
    for (const [item8, item9, item10, len] of items) {
      stackContainers(court, freightDecals, yardRng, {
        at: [item * item8, 0, item9],
        n: item10,
        len,
        detail: item9 > -30 ? 1 : 0,
        skip: "-z",
        mark: item9 > -40 ? .45 : .2
      });
    }
    for (const [item11, item12, item13, len2] of [[3.2, 21.2, 1, 20], [9.6, 21.2, 2, 20], [16, 21.4, 2, 20], [22.4, 21.2, 3, 20], [6.12, 25.4, 4, 40], [18.6, 25.6, 5, 40], [31.4, 24, 6, 40], [8, 32, 6, 40], [21, 33, 8, 40]]) {
      if (!(!includeDistantStacks && item12 > 30)) {
        stackContainers(court, freightDecals, yardRng, {
          at: [item * item11, 0, item12],
          n: item13,
          len: len2,
          detail: item12 < 22 ? 1 : 0,
          skip: "+z",
          mark: .4
        });
      }
    }
    for (const [item14, item15, power] of [[20.4, -18.2, 30], [31, -24.4, 34], [23, -47, 46], [36, -47, 46]]) {
      court.lamps.push({
        at: [item * item14, 11.5, item15],
        color: glacierWhite,
        power,
        range: 17,
        dir: [item * .15, -1, -.35],
        angle: 66
      });
    }
    for (const item16 of [6, 18]) {
      court.lamps.push({
        at: [item * item16, 9.5, 17.6],
        color: glacierWhite,
        power: 30,
        range: 14,
        dir: [0, -1, .5],
        angle: 64
      });
    }
  }
  freezeWalls(court);
}
function buildSideIce(court, side) {
  const values = [[0, -.02, .9], [.015, .03, .86], [.08, .045, .78], [.22, .045, .7], [.38, .05, .7], [.53, .07, .8], [.68, .14, .94], [.82, .23, 1], [.95, .25, 1], [1, -.02, 1]];
  const value = values.length - 1;
  buildGridSurface(snowLayer(court), value, 40, (first, second) => {
    const value2 = (.5 - second) * 18.1 * side;
    const [value3, value4] = values[Math.round(first * value)];
    const apply = (first2, second2) => Math.min(1, Math.max(0, Math.min(Math.abs(value2) - first2, second2 - Math.abs(value2)) * 4 + .5));
    const maxValue = Math.max(apply(2.2, 4.7), apply(5.5, 8.4));
    const value5 = .46 * maxValue + .05 * (1 + snowRipple(value2 * 1.7, 2, side));
    const value6 = value5 + (2.42 - value5) * value3;
    const value7 = value4 > 0 ? value4 * (1 + .45 * snowRipple(value2 * .9, value6 * 1.1, side + 6)) + .05 * (1 - maxValue) * (1 - value3) + .02 * snowRipple(value2 * 4.3, value6 * 5.1, side) + .3 * Math.exp(-((value6 - 1.2) ** 2 + value2 * value2) / .34) : value4;
    return [side * (containerRowX + value6), containerHeight + value7, value2];
  }, {
    color: portSteel,
    tone: value2 => values[Math.round(value2 * value)][2]
  });
  addCrate(court, {
    at: [side * 15.86, containerHeight + .08, 1.62],
    size: [.8, .46, .56],
    ry: .3 * side
  });
  addSnowDrift(court, {
    at: [side * 15.86, containerHeight + .54, 1.62],
    w: .84,
    d: .6,
    h: .13,
    ry: .3 * side,
    detail: 2
  });
  court.b.group({
    at: [side * 15.95, containerHeight + .16, 2.85],
    rot: [-1.1, .12 * side, .15 * side]
  }, () => {
    court.std("wood").cyl(.02, .018, 1.02, {
      at: [0, .2, 0],
      color: "#8a6a42",
      sides: 6
    });
    court.std("satin").box(.26, .05, .05, {
      at: [0, 1.23, 0],
      color: "#1c2933"
    });
    court.std("satin").box(.42, .4, .025, {
      at: [0, .12, 0],
      color: cargoOrange,
      bevel: .01
    });
  });
}
function freezeWalls(court) {
  for (const item of [-1, 1]) {
    buildSideIce(court, item);
    addIcicles(court, [item * (containerRowX - .03), 2.5, -9], [item * (containerRowX - .03), 2.5, 9], {
      n: 66,
      len: .42,
      seed: 20 + item
    });
    addIcicles(court, [item * 11.95, 2.5, storageRowZ + .03], [item * 17.9, 2.5, storageRowZ + .03], {
      n: 26,
      len: .4,
      seed: 30 + item
    });
    addIcicles(court, [item * 11.95, 5.1, storageRowZ + .03], [item * 17.9, 5.1, storageRowZ + .03], {
      n: 26,
      len: .6,
      seed: 32 + item
    });
    addSnowCap(court, {
      at: [item * 15.9, 0, -10.3],
      r: 1.5,
      h: .95,
      squash: .62,
      seed: 1 + item
    });
    addSnowCap(court, {
      at: [item * 13.7, 0, -10.9],
      r: .95,
      h: .5,
      squash: .7,
      seed: 4 + item
    });
    addSnowCap(court, {
      at: [item * 15.8, 0, 10.6],
      r: 1.9,
      h: 1.1,
      squash: .8,
      seed: 7 + item
    });
    addSnowCap(court, {
      at: [item * 4.95, 0, -12.9],
      r: .9,
      h: .55,
      seed: 9 + item
    });
    addSnowBank(court, [[item * 13.98, 0, item * -8.9], [item * 13.98, 0, item * 8.9]], {
      w: .42,
      h: .16,
      seed: 11 + item,
      step: .5,
      lumps: .7
    });
  }
}
// Shade the harbour with drifting ice plates, lowering roughness and darkening open water between plates before adding the night glow.
function iceLayer(court) {
  return court.b.layer("ice", () => modifyShader(court.surface({
    roughness: .9,
    paint: .12,
    cover: undefined
  }), "ice", material => {
    material.uniforms.uDrift = sharedSceneUniforms.uTime;
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", "uniform float uDrift; float kOpen;")).replace(...prependChunk("alphamap_fragment", `{
        // Seen from low down the plates look round only because they are long.
        vec2 q = vRlWorld.xz * vec2( 0.46, 0.15 ) + vec2( sin( uDrift * 0.05 ), cos( uDrift * 0.043 ) ) * 0.10; q += ( vec2( kNoise( q * 1.7 ), kNoise( q * 1.7 + 9.0 ) ) - 0.5 ) * 0.35;
        vec4 v = kVoro( q, vec2( 1e5 ), 0.9 ); float e = v.y - v.x, w = 0.05 + 0.10 * kNoise( q * 0.45 + 3.0 ), fw = min( fwidth( e ), 0.3 );
        kOpen = 1.0 - smoothstep( w - fw, w + fw + 0.03, e ); float rim = smoothstep( w + 0.22, w + 0.03, e ) * ( 1.0 - kOpen ) * ( 1.0 - smoothstep( 0.06, 0.2, fw ) );
        vec3 plate = mix( vec3( 0.105, 0.165, 0.225 ), vec3( 0.185, 0.265, 0.345 ), kHash( v.zw ) * 0.6 + 0.4 * kNoise( q * 6.0 ) ) + rim * vec3( 0.07, 0.10, 0.12 );
        diffuseColor.rgb = mix( plate, vec3( 0.012, 0.034, 0.046 ), kOpen ); kRgh -= kOpen * 0.34;
      }`)).replace(...prependChunk("opaque_fragment", "outgoingLight *= mix( 1.0, 0.22, kOpen );"));
    addNightTint(material, .6);
  }), {
    cast: false,
    seg: 8
  });
}
function buildGlaciers(court) {
  const value = court.std("matte");
  const value2 = snowLayer(court);
  const color = "#2a3a46";
  const value3 = -118;
  iceLayer(court).ground(dockHalfWidth * 2, dockEndZ - value3, {
    at: [0, waterLevel, (dockEndZ + value3) / 2]
  });
  iceLayer(court).ground(420, 130, {
    at: [0, waterLevel, value3 - 65],
    seg: 60
  });
  for (const item of [-1, 1]) {
    value2.ground(60, dockEndZ - value3, {
      at: [item * (dockHalfWidth + 30), -.012, (dockEndZ + value3) / 2],
      color: "#5b7186",
      seg: 7
    });
    value.patch([item * dockHalfWidth, -1.7, item > 0 ? dockEndZ : value3], [item * dockHalfWidth, -1.7, item > 0 ? value3 : dockEndZ], [item * dockHalfWidth, 0, item > 0 ? value3 : dockEndZ], [item * dockHalfWidth, 0, item > 0 ? dockEndZ : value3], {
      color,
      foot: .5,
      nu: 30,
      nv: 1
    });
    court.std("satin").box(.42, .3, dockEndZ - value3, {
      at: [item * (dockHalfWidth + .2), .12, (dockEndZ + value3) / 2],
      color: "#8a5c1c",
      seg: 5
    });
    addSnowBank(court, [[item * (dockHalfWidth + .55), 0, value3 + 30], [item * (dockHalfWidth + .55), 0, dockEndZ + .4]], {
      w: .9,
      h: .3,
      step: 2.2,
      seed: 60 + item
    });
    for (let index = 0; index < 7; index++) {
      const value4 = dockEndZ - 4 - index * 6;
      court.std("satin").torus(.52, .2, {
        at: [item * (dockHalfWidth - .2), -.45, value4],
        rot: [0, 0, Math.PI / 2],
        color: "#0c1115",
        sides: 14,
        tube: 7
      });
    }
    addIcicles(court, [item * (dockHalfWidth - .03), -.05, dockEndZ - .5], [item * (dockHalfWidth - .03), -.05, dockEndZ - 24], {
      n: 60,
      len: .7,
      r: .03,
      seed: 70 + item
    });
    value2.ground(60, 48, {
      at: [item * 30, -.012, 17.5 + 24],
      color: "#566b80",
      seg: 7
    });
    value2.ground(26, 35, {
      at: [item * 55, -.012, 0],
      color: "#566b80",
      seg: 9
    });
  }
  value.patch([dockHalfWidth, -1.7, dockEndZ], [-dockHalfWidth, -1.7, dockEndZ], [-dockHalfWidth, 0, dockEndZ], [dockHalfWidth, 0, dockEndZ], {
    color,
    foot: .5,
    nu: 14,
    nv: 1
  });
  const value5 = court.std("satin");
  for (let index2 = 0; index2 < 34; index2++) {
    value5.box(.8, .26, .34, {
      at: [-dockHalfWidth + .4 + index2 * .8, .13, dockEndZ + .2],
      color: index2 % 2 ? safetyAmber : "#141d25",
      bevel: .02,
      seg: 2
    });
  }
  addSnowBank(court, [[dockHalfWidth - .4, 0, dockEndZ + 1.05], [2, 0, dockEndZ + 1.2], [-dockHalfWidth + .4, 0, dockEndZ + 1.05]], {
    w: 1.1,
    h: .42,
    seed: 77,
    step: .6
  });
  addTerrain(court, {
    at: [0, waterLevel, 0],
    kind: "peaks",
    radius: [128, 236],
    layers: 3,
    arc: [-180, 180],
    height: [9, 34],
    span: 62,
    color: "#182a3a",
    color2: "#1f3546",
    snow: {
      color: "#5f7d98",
      from: .16
    },
    haze: {
      color: "#12303f",
      amount: .62
    },
    lights: {
      amount: .5,
      colors: ["#ffc274", "#ffdca8", "#9fd4ff"],
      survives: .7
    },
    sun: [.2, .7, -.6],
    seed: 9
  });
  addMovingLights(court, {
    from: [-150, 1.2, -132],
    to: [150, 1.6, -126],
    count: 5,
    speed: 2.4,
    size: .9,
    color: "#ffd29a",
    back: "#7dffb4",
    lane: 7,
    intensity: 1.4,
    survives: .8
  });
  addMovingLights(court, {
    from: [-190, 62, -150],
    to: [190, 78, -120],
    count: 1,
    speed: 9,
    size: .8,
    color: "#ffffff",
    intensity: 2,
    survives: 1,
    blink: true
  });
}
const containerSeatY = 2.62;
const sideSeatRows = side => [[-8.3, -5.6], [-4.6, -2.3], [2.3, 4.6], [5.6, 8.3]].map(([item, item2]) => ({
  kind: "dangle",
  a: [side * containerRowX, containerSeatY, item],
  b: [side * containerRowX, containerSeatY, item2],
  fill: .88,
  spacing: .66,
  team: side > 0 ? 1 : 0
}));
const iceCrowd = {
  tops: ["#1a3348", "#22303e", "#2d4657", "#3a5464", "#1b4650", "#4a5f6c", "#2b2f3d", "#5d7683", "#14222f", "#8a3f16", "#24303c", "#b0501c", "#1f3b52"],
  bottoms: ["#141b24", "#1c2630", "#262b33", "#22303a", "#2f2a28"],
  accents: [cargoOrange, iceBlue, "#d9b060", snowWhite, "#b23c22"],
  garments: {
    puffer: 5,
    coat: 2,
    jacket: 2,
    hoodie: 2,
    vest: 1.2,
    varsity: 1,
    track: .8
  },
  legs: {
    pants: 5,
    baggy: 2
  },
  headgear: {
    beanie: 5,
    hood: 4,
    scarf: 1.6,
    cap: .8,
    headphones: .8,
    durag: .5,
    none: .8
  },
  signs: ["ZERO/DEGREES", "BRICKS/FREEZE/TOO", "WARM UP/THE RIM", "NO THAW", "MOVE OR/WE STACK/YOU", "COLD FEET?/GO HOME", "BAY 6", "MY TEARS/FROZE"],
  phones: .5,
  level: .74,
  kids: .05,
  rim: {
    color: "#58d6c2",
    amount: .75
  },
  rush: {
    wall: -8.62,
    high: 4.15
  },
  zones: [{
    kind: "stand",
    a: [-11.3, 0, -9.5],
    b: [-5.7, 0, -9.5],
    rows: 2,
    rise: .16,
    spacing: .62
  }, {
    kind: "stand",
    a: [-3.7, 0, -9.5],
    b: [3.7, 0, -9.5],
    rows: 2,
    rise: .16,
    spacing: .6
  }, {
    kind: "stand",
    a: [5.7, 0, -9.5],
    b: [11.3, 0, -9.5],
    rows: 2,
    rise: .16,
    spacing: .62
  }, {
    kind: "dangle",
    a: [-11.3, containerSeatY, storageRowZ],
    b: [-6, containerSeatY, storageRowZ],
    fill: .8,
    spacing: .66
  }, {
    kind: "dangle",
    a: [6, containerSeatY, storageRowZ],
    b: [11.3, containerSeatY, storageRowZ],
    fill: .8,
    spacing: .66
  }, {
    kind: "dangle",
    a: [12.4, containerSeatY + 2.62, storageRowZ],
    b: [17.4, containerSeatY + 2.62, storageRowZ],
    fill: .4,
    spacing: .8,
    detail: 2
  }, {
    kind: "dangle",
    a: [-17.4, containerSeatY + 2.62, storageRowZ],
    b: [-12.4, containerSeatY + 2.62, storageRowZ],
    fill: .4,
    spacing: .8,
    detail: 2
  }, ...sideSeatRows(1), {
    kind: "stand",
    a: [containerRowX + 1, containerSeatY, -8.4],
    b: [containerRowX + 1, containerSeatY, -2.2],
    fill: .5,
    detail: 2
  }, {
    kind: "stand",
    a: [containerRowX + 1, containerSeatY, 2.2],
    b: [containerRowX + 1, containerSeatY, 8.4],
    fill: .5,
    detail: 2
  }, ...sideSeatRows(-1), {
    kind: "stand",
    a: [-containerRowX - 1, containerSeatY, -8.4],
    b: [-containerRowX - 1, containerSeatY, -2.2],
    fill: .5,
    detail: 2
  }, {
    kind: "stand",
    a: [-containerRowX - 1, containerSeatY, 2.2],
    b: [-containerRowX - 1, containerSeatY, 8.4],
    fill: .5,
    detail: 2
  }, {
    kind: "stand",
    a: [11.5, 0, 17.2],
    b: [1.2, 0, 17.2],
    rows: 2,
    rise: .2,
    spacing: .68,
    fill: .8
  }, {
    kind: "stand",
    a: [-1.2, 0, 17.2],
    b: [-11.5, 0, 17.2],
    rows: 2,
    rise: .2,
    spacing: .68,
    fill: .8
  }, {
    kind: "dangle",
    a: [6.1, containerSeatY, 19.96],
    b: [-6.1, containerSeatY, 19.96],
    fill: .6,
    spacing: .8
  }]
};
// Populate the harbour, trigger ground spray on shoves, dives and tricks, and release snow on blocks and twice per win, 2.6 seconds apart.
function buildIcePort(court, power) {
  buildGlaciers(court);
  buildYard(court);
  buildHull(court);
  buildGantryCrane(court, power);
  addStorageSigns(court);
  addSoupStand(court);
  stackPallets(court);
  buildVendorRow(court);
  addBasketSigns(court);
  addSnowBarricades(court);
  addCargoMascot(court);
  addDockBeacon(court, power);
  addNorthernLights(court, power);
  addColdBreath(court);
  tintYardMaterials(court);
  addSnowfall(court, power, [...yardStacks.slice(0, 4).map(item => ({
    at: [item[0], 1.9, item[2]],
    color: "#ff7a2a",
    power: 3,
    reach: 1.7,
    stays: .6
  })), {
    at: [-8.7, 3.6, -12.6],
    color: "#ff9a48",
    power: 1.6,
    reach: 2.4,
    stays: .6
  }, {
    at: [8.7, 3.6, -12.6],
    color: "#ffb458",
    power: 1.6,
    reach: 2.4,
    stays: .6
  }, {
    at: [floodBanks[1][0], floodBanks[1][1] - 1, floodBanks[1][2] + 3],
    color: glacierWhite,
    power: 2,
    reach: 13,
    stays: 0
  }, {
    at: [floodBanks[4][0], floodBanks[4][1] - 1, floodBanks[4][2] + 3],
    color: glacierWhite,
    power: 2,
    reach: 13,
    stays: 0
  }]);
  addParticles(court, {
    kind: "dust",
    count: 260,
    color: "#8fd8e8",
    color2: "#d8f4ff"
  });
  court.root.traverse(entry => {
    if (entry.name === "signs") {
      entry.material.color.set("#7d909c");
    }
  });
  const gantryLight = court.practical(new DirectionalLight(glacierWhite, 1), 1);
  gantryLight.position.set(3, 17, -46);
  const auroraLight = court.practical(new DirectionalLight("#5affc0", 1.35), 1);
  auroraLight.position.set(-14, 30, -16);
  const baseAuroraColor = new Color("#5affc0");
  const releaseSnow = addPowderBurst(court, [...[-1, 1].flatMap(value => [[value * 8.6, 2.8, storageRowZ + .1, 2.9, .1], [value * 14.9, 5.35, storageRowZ + .1, 2.9, .1], [value * (containerRowX - .05), 2.75, 0, .1, 8.8], [value * 13.6, 4.5, 0, 1, .18]]), [0, 4.2, -8.6, 13.5, .1], [0, 4.2, -8.6, 13.5, .1]]);
  const sprayIce = addSkateSpray(court);
  court.on(["dunk", "oop", "poster"], () => {
    releaseSnow(1);
  });
  court.on("block", () => {
    releaseSnow(.35);
  });
  court.on(["ankles", "stumble"], value => {
    sprayIce(value, 1);
  });
  court.on("shove", value => {
    sprayIce(value, .8);
  });
  court.on("dive", value => {
    sprayIce(value, .9);
  });
  court.on("trick", value => {
    sprayIce(value, .35);
  });
  court.on("win", () => {
    releaseSnow(1);
    power.after(2.6, () => releaseSnow(1));
  });
  court.onFrame(value => {
    power.update(value);
    court.dim(gantryLight, power.flood);
    auroraLight.color.copy(baseAuroraColor).lerp(value.lightsColor, power.uNight.value);
    court.dim(auroraLight, power.uNight.value * (.85 + .15 * Math.sin(value.time * .9)) + .14 + .25 * power.uSurge.value);
    bakedLightScale.value = 1 - .3 * Math.max(0, power.uSurge.value - .7) * (.5 + .5 * Math.sin(value.time * 16));
  });
}
// Build The Icebox with container supports and acrylic boards, disable the stock aurora and bind a fresh effects controller before adding the dock scenery.
const buildIcebox = context => {
  const power = new PortPower();
  return buildCourtFromSpec(context, {
    id: "icebox",
    look: iceboxLook,
    sky: {
      ...skyPresets.aurora,
      stars: 1,
      aurora: undefined
    },
    floor: iceCrete(power),
    hoops: {
      support: "container",
      board: "acrylic",
      steel: "#c2551c",
      accent: portNavy,
      ring: "#ff5a1c",
      boardColor: "#bfe0ea",
      boardLines: "#ffffff",
      net: {
        kind: "nylon",
        color: "#e4f1f5",
        tip: "#ff8a3a"
      },
      decal: value => {
        paintIceCube(value, -77, -39, 9);
        environmentPaintText(value, "DOCK 9", 68, -42, 30, 8, {
          color: "#d4581a",
          width: "expanded"
        });
      }
    },
    crowd: iceCrowd,
    ao: 1,
    probe: [0, 2.6, 0],
    landmark: [3, 8.5, -26],
    build: value => {
      power.bind(value);
      buildIcePort(value, power);
    }
  });
};

export { buildIcebox as build }
