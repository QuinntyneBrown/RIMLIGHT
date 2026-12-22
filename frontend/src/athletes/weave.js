// Tiled fabric texture array and shader declarations for relief in millimetres. See issues 076.

import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three'

const fabricIndex = {
  plain: 0,
  mesh: 1,
  satin: 2,
  cotton: 3,
  fleece: 4,
  rib: 5,
  denim: 6,
  nylon: 7,
  leather: 8,
  knit: 9,
  hair: 10,
  skin: 11,
  tape: 12,
  rubber: 13,
  terry: 14,
  metal: 15
};
const weaveResolution = 128;
const weavePeriod = Math.PI * 2;
const clampWeave = value => Math.min(1, Math.max(0, value));
const smoothWeave = (start, end, value) => {
  const fraction = clampWeave((value - start) / (end - start));
  return fraction * fraction * (3 - 2 * fraction);
};
const positiveWeaveModulo = (value, period) => (value % period + period) % period;
const hashWeaveCell = (cellX, cellY, seed = 0) => {
  const hash = Math.sin(cellX * 127.1 + cellY * 311.7 + seed * 74.7) * 43758.5453;
  return hash - Math.floor(hash);
};
function tileableWeaveNoise(u, v, columns, seed = 0, rows = columns) {
  const cellX = Math.floor(u * columns);
  const cellY = Math.floor(v * rows);
  const du = u * columns - cellX;
  const dv = v * rows - cellY;
  const blendU = du * du * (3 - 2 * du);
  const blendV = dv * dv * (3 - 2 * dv);
  const sampleCorner = (first, second) => hashWeaveCell(positiveWeaveModulo(cellX + first, columns), positiveWeaveModulo(cellY + second, rows), seed);
  return (sampleCorner(0, 0) * (1 - blendU) + sampleCorner(1, 0) * blendU) * (1 - blendV) + (sampleCorner(0, 1) * (1 - blendU) + sampleCorner(1, 1) * blendU) * blendV;
}
function nearestWeaveCells(u, v, size, jitter2) {
  const cellX = Math.floor(u * size);
  const cellY = Math.floor(v * size);
  let closest = 9;
  let nextClosest = 9;
  for (let index = -1; index <= 1; index++) {
    for (let index2 = -1; index2 <= 1; index2++) {
      const value = positiveWeaveModulo(cellX + index, size);
      const value2 = positiveWeaveModulo(cellY + index2, size);
      const distance = Math.hypot(cellX + index + .5 + (hashWeaveCell(value, value2) - .5) * jitter2 - u * size, cellY + index2 + .5 + (hashWeaveCell(value, value2, 9) - .5) * jitter2 - v * size);
      if (distance < closest) {
        nextClosest = closest;
        closest = distance;
      } else {
        if (distance < nextClosest) {
          nextClosest = distance;
        }
      }
    }
  }
  return [closest, nextClosest];
}
function knitStitchHeight(u, v, columns, rows) {
  const phase = positiveWeaveModulo(u * columns, 1);
  const direction = phase < .5 ? 1 : -1;
  const loopHeight = positiveWeaveModulo(v * rows + direction * (phase < .5 ? phase : 1 - phase) * 1.1, 1);
  const edgeDistance = Math.abs(phase < .5 ? phase - .25 : phase - .75) * 4;
  return (1 - edgeDistance * edgeDistance) * (.55 + .45 * Math.sin(loopHeight * Math.PI));
}
const flatWeave = {
  at: () => .5,
  size: 1,
  mm: 0,
  dark: 0
};
const weaveLayers = [flatWeave, {
  size: .0312,
  mm: .7,
  dark: 1.25,
  at: (first, second) => {
    const rounded = Math.floor(second * 6);
    const value = positiveWeaveModulo(first * 6 + rounded % 2 * .5, 1) - .5;
    const value2 = positiveWeaveModulo(second * 6, 1) - .5;
    return smoothWeave(.2, .36, Math.hypot(value, value2 * 1.05));
  }
}, {
  size: .03,
  mm: .12,
  dark: .3,
  at: (first, second) => .5 + .5 * Math.sin((first * 14 + second * 14) * weavePeriod) * (.7 + .3 * tileableWeaveNoise(first, second, 8))
}, {
  size: .026,
  mm: .28,
  dark: .55,
  at: (first, second) => knitStitchHeight(first, second, 10, 13)
}, {
  size: .05,
  mm: .7,
  dark: .7,
  at: (first, second) => .45 * tileableWeaveNoise(first, second, 14) + .35 * tileableWeaveNoise(first, second, 28, 3) + .2 * tileableWeaveNoise(first, second, 55, 5)
}, {
  size: .03,
  mm: .9,
  dark: 1.1,
  at: value => Math.pow(Math.abs(Math.sin(value * 7 * Math.PI)), .7)
}, {
  size: .03,
  mm: .35,
  dark: .85,
  at: (first, second) => .6 * (.5 + .5 * Math.sin((first * 11 - second * 11) * weavePeriod)) + .4 * tileableWeaveNoise(first, second, 24, 0, 6)
}, {
  size: .03,
  mm: .25,
  dark: .6,
  at: (first, second) => {
    const apply = value => {
      const value2 = Math.abs(positiveWeaveModulo(value * 5, 1) - .5) * 2;
      return smoothWeave(.78, .95, value2);
    };
    return .35 + .65 * Math.max(apply(first), apply(second)) + .1 * tileableWeaveNoise(first, second, 6);
  }
}, {
  size: .04,
  mm: .35,
  dark: .8,
  at: (first, second) => {
    const [value, value2] = nearestWeaveCells(first, second, 13, .85);
    return smoothWeave(.02, .24, value2 - value) * (.85 + .15 * tileableWeaveNoise(first, second, 26));
  }
}, {
  size: .034,
  mm: 1.5,
  dark: 1.2,
  at: (first, second) => knitStitchHeight(first, second, 5, 6)
}, {
  size: .03,
  mm: .55,
  dark: 1.2,
  at: (first, second) => {
    const value = first + .012 * Math.sin(second * weavePeriod) + .008 * Math.sin(second * 2 * weavePeriod + 2);
    return .5 * tileableWeaveNoise(positiveWeaveModulo(value, 1), second, 24, 0, 3) + .3 * tileableWeaveNoise(positiveWeaveModulo(value, 1), second, 48, 2, 3) + .2 * tileableWeaveNoise(positiveWeaveModulo(value, 1), second, 12, 4, 2);
  }
}, {
  size: .024,
  mm: .05,
  dark: .12,
  at: (first, second) => {
    const [value, value2] = nearestWeaveCells(first, second, 16, .9);
    return smoothWeave(0, .3, value2 - value) * .7 + .3 * tileableWeaveNoise(first, second, 9);
  }
}, {
  size: .02,
  mm: .35,
  dark: .8,
  at: (first, second) => .5 + .35 * Math.sin((second * 12 + .35 * tileableWeaveNoise(first, second, 7)) * weavePeriod) + .15 * tileableWeaveNoise(first, second, 40)
}, {
  size: .016,
  mm: .5,
  dark: 1,
  at: (first, second) => {
    const value = Math.abs(positiveWeaveModulo((first + second) * 3, 1) - .5);
    const value2 = Math.abs(positiveWeaveModulo((first - second) * 3, 1) - .5);
    return 1 - smoothWeave(.36, .46, Math.max(value, value2));
  }
}, {
  size: .02,
  mm: .9,
  dark: 1,
  at: (first, second) => 1 - smoothWeave(.1, .62, nearestWeaveCells(first, second, 9, .6)[0])
}, {
  size: .02,
  mm: .05,
  dark: .15,
  at: (first, second) => tileableWeaveNoise(first, second, 6, 0, 48)
}];
let cachedWeaveTexture = null;
function getWeaveTexture() {
  if (cachedWeaveTexture) {
    return cachedWeaveTexture;
  }
  const pixels = new Uint8Array(weaveResolution * weaveResolution * weaveLayers.length);
  weaveLayers.forEach((item, index) => {
    for (let index2 = 0; index2 < weaveResolution; index2++) {
      for (let index3 = 0; index3 < weaveResolution; index3++) {
        pixels[(index * weaveResolution + index2) * weaveResolution + index3] = 255 * clampWeave(item.at((index3 + .5) / weaveResolution, (index2 + .5) / weaveResolution));
      }
    }
  });
  const texture = new DataArrayTexture(pixels, weaveResolution, weaveResolution, weaveLayers.length);
  texture.format = RedFormat;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return cachedWeaveTexture = texture;
}
const weaveShaderFloat = value => value.toFixed(5);
const reliefRangeMm = 5;
const clothVertexDeclarations = `
  attribute vec3 aCloth;
  varying vec2 vMet;
  flat varying float vMat;`;
const clothVertexAssignment = "vMet = aCloth.xy; vMat = aCloth.z;";
// Interpolate relief from red at rest to green in flexion, then sample the shared weave array by aCloth.xy in metres and layer aCloth.z for full specular and 30% diffuse perturbation.
const athleteReliefAndWeaveGLSL = `
  uniform sampler2D uRelief;
  uniform highp sampler2DArray uWeave;
  uniform vec2 uDetail;
  const vec3 RL_WEAVE[ ${weaveLayers.length} ] = vec3[ ${weaveLayers.length} ]( ${weaveLayers.map(collection => `vec3( ${weaveShaderFloat(1 / collection.size)}, ${weaveShaderFloat(collection.mm / 1e3)}, ${weaveShaderFloat(collection.dark)} )`).join(", ")} );
  /** Height at rest in the first channel, with the joint bent in the second. */
  float rlHigh( const in vec2 at, const in float blur ) { vec2 h = texture2D( uRelief, at, blur ).rg; return mix( h.r, h.g, gWork ); }
  vec3 rlDetail( const in vec3 n, inout vec3 paint, const in float much, out vec3 fine ) {
    vec2 big, small = vec2( 0.0 );
    float groove;
    {
      vec2 e = 1.0 / vec2( textureSize( uRelief, 0 ) );
      float h = rlHigh( vMapUv, 0.0 );
      vec2 g = 0.5 * vec2( rlHigh( vMapUv + vec2( e.x, 0.0 ), 0.0 ) - rlHigh( vMapUv - vec2( e.x, 0.0 ), 0.0 ), rlHigh( vMapUv + vec2( 0.0, e.y ), 0.0 ) - rlHigh( vMapUv - vec2( 0.0, e.y ), 0.0 ) ) / e * ${weaveShaderFloat(reliefRangeMm / 1e3)};
      big = vec2( dot( g, dFdx( vMapUv ) ), dot( g, dFdy( vMapUv ) ) ) * uDetail.x;
      groove = ( rlHigh( vMapUv, 2.0 ) - h ) * 3.2 * uDetail.x;
    }
    vec3 w = RL_WEAVE[ gMat ];
    // On pale soles every groove would be a black line.
    if ( gMat == ${fabricIndex.rubber} ) w.yz *= 1.0 - 0.55 * smoothstep( 0.1, 0.5, dot( paint, vec3( 0.3, 0.59, 0.11 ) ) );
    vec2 q = vMet * w.x, qx = dFdx( q ), qy = dFdy( q );
    if ( w.y > 0.0 ) {
      const float e = ${weaveShaderFloat(1 / weaveResolution)};
      float h = textureGrad( uWeave, vec3( q, gMat ), qx, qy ).r;
      vec2 g = 0.5 * vec2( textureGrad( uWeave, vec3( q + vec2( e, 0.0 ), gMat ), qx, qy ).r - textureGrad( uWeave, vec3( q - vec2( e, 0.0 ), gMat ), qx, qy ).r,
        textureGrad( uWeave, vec3( q + vec2( 0.0, e ), gMat ), qx, qy ).r - textureGrad( uWeave, vec3( q - vec2( 0.0, e ), gMat ), qx, qy ).r ) / e * w.y;
      small = vec2( dot( g, qx ), dot( g, qy ) ) * uDetail.y;
      groove += ( textureGrad( uWeave, vec3( q, gMat ), qx * 8.0, qy * 8.0 ).r - h ) * w.z * 0.55 * uDetail.y;
      gThread = h;
    }
    paint *= 1.0 - clamp( groove * much, -0.22, 0.75 );
    vec3 P = - vViewPosition, p0 = dFdx( P ), p1 = dFdy( P ), r0 = cross( p1, n ), r1 = cross( n, p0 );
    float det = dot( p0, r0 );
    vec3 up = abs( det ) * n + n * 1e-12, sx = sign( det ) * much * r0, sy = sign( det ) * much * r1;
    vec2 s = big + small;
    fine = normalize( up - s.x * sx - s.y * sy );
    s = big + 0.3 * small;
    return normalize( up - s.x * sx - s.y * sy );
  }
  /** The way a thread, a strand or a brush stroke runs on the screen: where the second metric coordinate grows. */
  vec3 rlAlong() {
    vec3 P = - vViewPosition, p0 = dFdx( P ), p1 = dFdy( P );
    vec2 m0 = dFdx( vMet ), m1 = dFdy( vMet );
    vec3 t = ( p1 * m0.x - p0 * m1.x ) * sign( m0.x * m1.y - m0.y * m1.x );
    return t / max( length( t ), 1e-9 );
  }`;

export { athleteReliefAndWeaveGLSL, clothVertexAssignment, clothVertexDeclarations, fabricIndex, getWeaveTexture, reliefRangeMm }
