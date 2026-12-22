// venue or props. See issues 055.

import { BackSide, Box3, BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PointLight, ShaderMaterial, SphereGeometry, SrcColorFactor, Vector2, Vector3, Vector4, ZeroFactor } from 'three'
import { appendChunk, latticeNoiseGLSL, latticeUniforms, makeCanvasTexture, modifyShader, prependChunk, varyColor } from '../../render/geometry.js'
import { makeGlowMaterial, smoothPath } from '../shared/primitives.js'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { addBunting, addClothesline, addLaundry } from '../props/cloth.js'
import { addAwning } from '../props/city.js'
import { addFoliage, addGrass, addPalm, addTree, addTropicalPlant } from '../props/plants.js'
import { addSign, buildCourtFromSpec, environmentPaintText, paintStarburst, skyPresets } from '../shared/environment.js'
import { addStool, addTable, addUmbrella, fenceLayer } from '../props/props.js'
import { addTerrain } from '../props/land.js'
import { addBurst } from '../shared/hoops.js'

const morroLumenMap = {
  value: new Vector3()
};
const lumenRect = [.37, .39, .63, .63];
function lumenLayer(court, builder = court.b) {
  return builder.layer("lumen", () => builder !== court.b ? lumenLayer(court).material : modifyShader(makeGlowMaterial({
    additive: true,
    fog: false,
    side: DoubleSide
  }), "lumen", material => {
    material.uniforms.uDusk = morroLumenMap;
    material.vertexShader = material.vertexShader.replace(...appendChunk("common", "uniform vec3 uDusk; varying vec2 vLq;")).replace(...appendChunk("project_vertex", `
        vLq = uv;
        // From the harbour side across, with a grain of chance: people find the switch at different speeds.
        float turn = clamp( position.x / 110.0 + 0.5, 0.0, 1.0 ) * 0.55 + kHash( floor( aFx.y * 97.0 ) + 0.5 ) * 0.45, lamp = smoothstep( turn, turn + 0.10, uDusk.x * 1.1 ) * ( 1.0 - smoothstep( turn, turn + 0.10, uDusk.y * 1.1 ) );
        float ember = uDusk.z * ( 0.62 + 0.38 * sin( position.y * 0.62 + abs( position.x ) * 0.11 - uTime * 2.4 ) );
        float level = mix( lamp, ember, aFx.w ); vGfx.x *= level;
        if ( level < 0.003 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );`));
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", "varying vec2 vLq;")).replace(...appendChunk("color_fragment", "float fall = max( 0.0, 1.0 - length( vLq - 0.5 ) * 2.0 ); diffuseColor.rgb *= fall * fall;"));
  }), {
    glow: true,
    uv: true,
    renderOrder: 8,
    occlude: false
  });
}
function addLuminousPanel(court, at, width, height, color, options = {}) {
  lumenLayer(court).plane(width, height, {
    at,
    ry: options.ry,
    rect: lumenRect,
    seg: 9,
    color: new Color(color).multiplyScalar(options.k ?? 1),
    phase: options.phase,
    fx: options.fx,
    survives: 1
  });
}
function addLuminousSpot(court, at, size, color, options = {}) {
  lumenLayer(court).plane(size, size, {
    at,
    ry: options.ry,
    seg: 9,
    color: new Color(color).multiplyScalar(options.k ?? 1),
    phase: options.phase,
    fx: options.fx,
    survives: 1
  });
}
function addLuminousLine(court, path, width, intensity = 1, closed = false, builder) {
  const value = lumenLayer(court, builder);
  const length = path.length;
  if (length < 2) {
    return;
  }
  value.begin({
    color: new Color(intensity, intensity, intensity),
    team: 1,
    survives: 1,
    phase: 0
  });
  const vertexCount = value.vertexCount;
  for (let index = 0; index < length; index++) {
    const value2 = path[closed ? (index - 1 + length) % length : Math.max(0, index - 1)];
    const value3 = path[closed ? (index + 1) % length : Math.min(length - 1, index + 1)];
    const value4 = value3[0] - value2[0];
    const value5 = value3[1] - value2[1];
    const value6 = Math.hypot(value4, value5) || 1;
    const [value7, value8, value9] = path[index];
    value.v(value7 - value5 / value6 * width * .5, value8 + value4 / value6 * width * .5, value9, 0, 0, 1, .5, .5);
    value.v(value7 + value5 / value6 * width * .5, value8 - value4 / value6 * width * .5, value9, 0, 0, 1, .5, .5);
  }
  for (let index2 = 0; index2 < (closed ? length : length - 1); index2++) {
    const value10 = vertexCount + index2 * 2;
    const value11 = vertexCount + (index2 + 1) % length * 2;
    value.quad(value10, value10 + 1, value11 + 1, value11);
  }
  value.end();
}
const morroPalette = {
  ink: "#0f3049",
  sea: "#1fa0e2",
  sun: "#ffd02c",
  coral: "#f2603f",
  mango: "#ff9a2e",
  pink: "#f2789f",
  teal: "#1fa79b",
  mint: "#9fdcc0",
  sky: "#5cc0ea",
  white: "#f5f1e6"
};
const noonDirection = [-.45, .8, .5];
function sunProjection(yaw) {
  const value = noonDirection[0] * Math.sin(yaw) + noonDirection[2] * Math.cos(yaw);
  const value2 = noonDirection[0] * Math.cos(yaw) - noonDirection[2] * Math.sin(yaw);
  return {
    lit: Math.max(0, value / Math.hypot(...noonDirection)),
    dx: -value2 / Math.max(value, .2),
    dy: noonDirection[1] / Math.max(value, .2)
  };
}
const stairsNearZ = -10.4;
const stairsFarZ = -41;
const stairGrade = .41;
const stairRadius = 2;
const stairClearance = 3.2;
const stepScale = z => 1 - .62 * Math.min(1, Math.max(0, (stairsNearZ - z) / (stairsNearZ - stairsFarZ)));
const stairHeight = z => Math.max(0, (stairsNearZ - z) * stairGrade);
const hillsideSteps = (() => {
  const items = [];
  let result = 0;
  for (let index = stairsNearZ; index > stairsFarZ;) {
    const value = stepScale(index);
    const run = .32 * value;
    const rise = run * stairGrade;
    result += rise;
    items.push({
      z: index,
      y: result,
      s: value,
      rise,
      run
    });
    index -= run;
  }
  return items;
})();
function stepPosition(x, progress, lift = .02) {
  const value = Math.min(.9999, Math.max(0, progress)) * (hillsideSteps.length - 1);
  const rounded = Math.floor(value);
  const point = hillsideSteps[rounded];
  const point2 = hillsideSteps[rounded + 1];
  const value2 = value - rounded;
  const value3 = point.s + (point2.s - point.s) * value2;
  return [x * stairRadius * value3, point.y + (point2.y - point.y) * value2 + lift, point.z + (point2.z - point.z) * value2 + lift];
}
const hillSmoothstep = (from, to, value) => {
  const minValue = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return minValue * minValue * (3 - 2 * minValue);
};
const hillsideProfile = [[-12, 10.6], [-17.6, 11.6], [-22.4, 11.6], [-26.7, 11], [-30.5, 9.8], [-34, 8.4], [-37.2, 6.8], [-41, 4.6], [-48, 2]];
function slopeBorder(x) {
  for (let index = 1; index < hillsideProfile.length; index++) {
    const [value, value2] = hillsideProfile[index - 1];
    const [value3, value4] = hillsideProfile[index];
    if (x >= value3) {
      if (x >= value) {
        return value2;
      }
      return value2 + (value4 - value2) * (value - x) / (value - value3);
    }
  }
  return 1;
}
const cityHalfWidth = z => 20 + Math.max(0, -14 - z) * .66;
// Return ground height in metres by raising the base slope toward the central stair grade behind the court and blending in the banks beyond the side streets.
function terrainHeight(x, z) {
  const distanceFromCenterline = Math.abs(x);
  let height = z < -12.6 ? -.4 - (-12.6 - z) * .105 : z > 12.6 ? -.5 - (z - 12.6) * .2 : -.05;
  const stairBankHeight = stairHeight(Math.max(z, stairsFarZ - 1)) - .3 - 1.1 * hillSmoothstep(-17, -14.6, z);
  if (z < -11.8) {
    height = Math.max(height, height + (stairBankHeight - height) * (1 - hillSmoothstep(slopeBorder(z) - .6, slopeBorder(z) + 4.2, distanceFromCenterline)) * (1 - hillSmoothstep(stairsFarZ + 1, stairsFarZ - 12, z)));
  }
  const offsetBeyondSideStreet = distanceFromCenterline - cityHalfWidth(z);
  if (offsetBeyondSideStreet > -3) {
    height = Math.max(height, height + (1.2 + Math.max(0, offsetBeyondSideStreet) * .5 - height) * hillSmoothstep(-3, .5, offsetBeyondSideStreet) * hillSmoothstep(-62, -36, z) * (1 - hillSmoothstep(20, 40, z)));
  }
  return height;
}
const morroUniforms = court => ({
  uTime: sharedSceneUniforms.uTime,
  uLightsOut: sharedSceneUniforms.uLightsOut,
  uLightsColor: sharedSceneUniforms.uLightsColor,
  uAmb: {
    value: newColor(court.look.hemi.sky).multiplyScalar(court.look.hemi.intensity * .34)
  },
  uKey: {
    value: newColor(court.look.key.color).multiplyScalar(court.look.key.intensity * .3)
  },
  uSun: {
    value: new Vector3(...court.look.key.dir).normalize()
  }
});
const morroColorGLSL = "varying vec3 vC; void main() { gl_FragColor = vec4( vC, 1.0 ); }";
const kiteShapes = [{
  line: [[0, .56], [.47, .3], [.4, -.1], [0, -.6], [-.4, -.1], [-.47, .3]],
  fan: [0, 1, 0, 0, 1, 0]
}, {
  line: [[0, .62], [.45, .14], [0, -.72], [-.45, .14]],
  fan: [0, 1, 0, 1]
}, {
  line: [[0, .6], [.52, .3], [.52, -.3], [0, -.6], [-.52, -.3], [-.52, .3]],
  fan: [0, 2, 1, 0, 2, 1]
}, {
  line: [[0, .5], [.78, -.26], [.26, -.2], [0, -.42], [-.26, -.2], [-.78, -.26]],
  fan: [0, 1, 2, 2, 1, 0]
}];
// Batch all kites and strings in one mesh with independent soar timing, a 15-second cut cooldown and a loop that accepts new amplitudes immediately but only restarts after 2.3 seconds.
function addKites(court, flights) {
  const positions = [];
  const tetherOrigins = [];
  const flightCenters = [];
  const vertexColors = [];
  const partProgressPhaseAndIndex = [];
  const indices = [];
  const stringColor = newColor("#b4c6d2");
  flights.forEach((collection, index) => {
    const value = collection.size ?? 1.2;
    const value2 = court.rng.next();
    const items = collection.colors.map(item3 => newColor(item3));
    const kiteShape = kiteShapes[collection.shape ?? index % kiteShapes.length];
    const apply = (value7, value8, value9, value10, value11, color) => {
      positions.push(value7 * value, value8 * value, value9 * value);
      tetherOrigins.push(...collection.from);
      flightCenters.push(...collection.at);
      vertexColors.push(color.r, color.g, color.b);
      partProgressPhaseAndIndex.push(value10, value11, value2, index);
      return positions.length / 3 - 1;
    };
    const length = kiteShape.line.length;
    kiteShape.line.forEach((item3, index5) => {
      const value7 = kiteShape.line[(index5 + 1) % length];
      const item4 = items[kiteShape.fan[index5]];
      const value8 = .86;
      indices.push(apply(0, .05, .06, 0, 0, item4), apply(value7[0] * value8, value7[1] * value8, 0, 0, 0, item4), apply(item3[0] * value8, item3[1] * value8, 0, 0, 0, item4));
      const value9 = apply(item3[0] * value8, item3[1] * value8, 0, 1, 0, items[2]);
      const value10 = apply(value7[0] * value8, value7[1] * value8, 0, 1, 0, items[2]);
      const value11 = apply(value7[0], value7[1], 0, 1, 0, items[2]);
      const value12 = apply(item3[0], item3[1], 0, 1, 0, items[2]);
      indices.push(value9, value10, value11, value9, value11, value12);
    });
    const value3 = 16;
    for (let index2 = 0; index2 <= value3; index2++) {
      const ratio = index2 / value3;
      const value4 = apply(-.016, 0, 0, 2, ratio, items[2]);
      apply(.016, 0, 0, 2, ratio, items[2]);
      if (index2) {
        indices.push(value4 - 2, value4 - 1, value4 + 1, value4 - 2, value4 + 1, value4);
      }
    }
    for (let index3 = 1; index3 <= 7; index3++) {
      const ratio2 = index3 / 7;
      const item = items[index3 % 3];
      const value5 = .15 - ratio2 * .04;
      for (const item2 of [-1, 1]) {
        indices.push(apply(0, 0, 0, 2, ratio2, item), apply(item2 * value5, .09, 0, 2, ratio2, item), apply(item2 * value5, -.09, 0, 2, ratio2, item));
      }
    }
    for (let index4 = 0; index4 <= 10; index4++) {
      const value6 = apply(-1, 0, 0, 3, index4 / 10, stringColor);
      apply(1, 0, 0, 3, index4 / 10, stringColor);
      if (index4) {
        indices.push(value6 - 2, value6 - 1, value6 + 1, value6 - 2, value6 + 1, value6);
      }
    }
  });
  const geometry = new BufferGeometry();
  const makeFloatAttribute = (first, second) => new BufferAttribute(new Float32Array(first), second);
  geometry.setAttribute("position", makeFloatAttribute(positions, 3));
  geometry.setAttribute("aFrom", makeFloatAttribute(tetherOrigins, 3));
  geometry.setAttribute("aAt", makeFloatAttribute(flightCenters, 3));
  geometry.setAttribute("color", makeFloatAttribute(vertexColors, 3));
  geometry.setAttribute("aP", makeFloatAttribute(partProgressPhaseAndIndex, 4));
  geometry.setIndex(indices);
  const loopAndSoarUniform = {
    value: new Vector4(-100, 0, -100, 0)
  };
  const cutIndexAndTimeUniform = {
    value: new Vector2(-1, -100)
  };
  const flightMaterial = new ShaderMaterial({
    name: "flight",
    side: DoubleSide,
    vertexColors: true,
    uniforms: {
      ...morroUniforms(court),
      uLoop: loopAndSoarUniform,
      uLost: cutIndexAndTimeUniform
    },
    vertexShader: `
      attribute vec3 aFrom, aAt; attribute vec4 aP; uniform float uTime, uLightsOut; uniform vec3 uAmb, uKey, uLightsColor; uniform vec4 uLoop; uniform vec2 uLost; varying vec3 vC; ${latticeNoiseGLSL}
      float turn( float t ) { float q = clamp( ( t - uLoop.x - aP.z * 0.55 ) / 1.5, 0.0, 1.0 ); return 6.28318 * q * q * ( 3.0 - 2.0 * q ); }
      float gone( float t ) { return abs( aP.w - uLost.x ) < 0.5 ? max( 0.0, t - uLost.y ) : 0.0; }
      vec3 dance( float t ) {
        float s = aP.z * 40.0, r = distance( aFrom, aAt ) * 0.075, a = turn( t ), up = smoothstep( 0.0, 2.2, t - uLoop.z ) * ( 1.0 - smoothstep( 6.0, 10.0, t - uLoop.z ) );
        return aAt + vec3( sin( t * 0.83 + s ) + 0.5 * sin( t * 1.9 + s * 2.0 ), 0.7 * sin( t * 1.21 + s * 3.0 ) + 0.3 * sin( t * 2.7 + s ), 0.4 * cos( t * 0.7 + s ) ) * r
          + vec3( sin( a ), 1.0 - cos( a ), 0.0 ) * uLoop.y * ( 0.7 + 0.8 * aP.z ) + up * vec3( 1.1 * sin( t * 2.6 + s ), 1.6 + 1.0 * sin( t * 3.4 + s * 2.0 ), 0.0 );
      }
      // Without its string a kite only knows downwind. Nine seconds later the next one climbs from the same roof.
      vec3 kAt( float t ) {
        float g = gone( t ), now = gone( uTime );
        vec3 off = now > 9.0 ? vec3( 0.0, -6.0 * ( 1.0 - smoothstep( 9.0, 13.0, now ) ), 0.0 ) : vec3( 2.6 * g + 1.2 * sin( g * 2.1 ), 0.5 * g - 0.12 * g * g + 0.6 * sin( g * 3.3 ), -1.6 * g );
        return dance( t ) + off;
      }
      void main() {
        float g = gone( uTime ), cutOff = step( 0.001, g ) * step( g, 9.0 ), live = g > 0.0 ? 1.0 - smoothstep( 6.0, 7.5, g ) + smoothstep( 9.0, 11.0, g ) : 1.0;
        vec3 p = kAt( uTime ), vel = ( p - kAt( uTime - 0.06 ) ) / 0.06, w;
        float roll = mix( clamp( -vel.x * 0.14, -0.6, 0.6 ), sin( g * 4.1 ) * 0.9, cutOff ) + turn( uTime ), cs = cos( roll ), sn = sin( roll ), lit = 1.0, dist = distance( cameraPosition, p ), glow = 0.0;
        vec3 q = position; q.xy = mat2( cs, sn, -sn, cs ) * q.xy;
        // They look at the court, or those at the sides would be thin lines from the ends.
        float yaw = 0.65 * atan( -aAt.x, 5.0 - aAt.z ), yc = cos( yaw ), ys = sin( yaw ); mat2 face = mat2( yc, -ys, ys, yc );
        if ( aP.x < 1.5 ) { q.z -= q.y * 0.35; q.xz = face * q.xz; w = p + q * live; lit = 0.82 + 0.3 * step( position.x, 0.0 ); glow = aP.x > 0.5 ? 2.3 : 0.16 + 0.30 * dot( color, vec3( 0.33 ) ); }
        else if ( aP.x < 2.5 ) {
          float t = aP.y * 3.1, l = uTime - t * 0.15; vec3 b = kAt( l ), side = vec3( position.x * ( 1.0 + dist * 0.022 ), position.y, 0.0 ); side.xz = face * side.xz;
          w = b + ( vec3( sn * 0.7 + sin( uTime * 4.0 - t * 2.6 + aP.z * 20.0 ) * 0.17 * t, -cs * 0.7 - t, 0.22 * t ) + side ) * live; glow = 0.45 + 1.5 * step( 0.03, abs( position.x ) );
        } else {
          vec3 a = p + vec3( 0.0, -0.05, 0.0 ), b = aFrom; w = mix( a, b, aP.y ); w.y -= 4.0 * aP.y * ( 1.0 - aP.y ) * distance( a, b ) * 0.07;
          w.x += position.x * dist * 0.0003 * ( 1.0 - cutOff ); lit = 0.75; glow = 0.16;
        }
        vC = mix( color * ( uAmb * 1.25 + uKey * lit ), uLightsColor * glow, smoothstep( 0.35, 1.0, uLightsOut ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,
    fragmentShader: morroColorGLSL
  });
  const flightMesh = new Mesh(geometry, flightMaterial);
  flightMesh.frustumCulled = false;
  flightMesh.name = "flight";
  court.add(flightMesh, {
    reflect: false
  });
  const getTimeSeconds = () => sharedSceneUniforms.uTime.value;
  return {
    loop(value) {
      if (getTimeSeconds() - loopAndSoarUniform.value.x > 2.3) {
        loopAndSoarUniform.value.x = getTimeSeconds();
      }
      loopAndSoarUniform.value.y = value;
    },
    soar() {
      loopAndSoarUniform.value.z = getTimeSeconds();
    },
    cut(value) {
      if (getTimeSeconds() - cutIndexAndTimeUniform.value.y < 15) {
        return;
      }
      let result = 0;
      let ratio = -1 / 0;
      flights.forEach((item, index) => {
        const value2 = -Math.abs(item.at[0] - value * 1.5) - Math.abs(item.at[2] + 22) * .7;
        if (value2 > ratio) {
          ratio = value2;
          result = index;
        }
      });
      cutIndexAndTimeUniform.value.set(result, getTimeSeconds());
    }
  };
}
// Attach three moving kite silhouettes and tails to the court in one mesh excluded from reflections, projecting them 6 mm above the floor and fading them at the boundaries and during lights out.
function addKiteShadows(court) {
  const shadowSpecs = [{
    at: [4.4, 3.6],
    size: 2.5,
    seed: .13
  }, {
    at: [-6.4, -1.4],
    size: 2.3,
    seed: .57
  }, {
    at: [10, -4.6],
    size: 1.9,
    seed: .84
  }];
  const positions = [];
  const groundCenters = [];
  const tailProgressSeedAndOpacity = [];
  const indices = [];
  for (const shadowSpec of shadowSpecs) {
    const apply = (x, y, z, w) => {
      positions.push(x, y, 0);
      groundCenters.push(...shadowSpec.at);
      tailProgressSeedAndOpacity.push(z, shadowSpec.seed, w);
      return positions.length / 3 - 1;
    };
    const apply2 = (items, second) => {
      const length = items.length;
      const [items2, items3] = [0, 1].map(item2 => items.reduce((first, second2) => first + second2[item2], 0) / length);
      const value2 = apply(items2, items3, second, 1);
      const items4 = [-.05, .05].map(item2 => items.map(([item3, item4]) => {
        const distance = Math.hypot(item3 - items2, item4 - items3);
        return apply(item3 + (item3 - items2) / distance * item2, item4 + (item4 - items3) / distance * item2, second, item2 < 0 ? 1 : 0);
      }));
      for (let index4 = 0; index4 < length; index4++) {
        const value3 = (index4 + 1) % length;
        indices.push(value2, items4[0][index4], items4[0][value3], items4[0][index4], items4[1][index4], items4[1][value3], items4[0][index4], items4[1][value3], items4[0][value3]);
      }
    };
    apply2(kiteShapes[1].line.map(([item2, item3]) => [item2 * shadowSpec.size, item3 * shadowSpec.size]), 0);
    for (let index = 0; index <= 20; index++) {
      const value = [-.07, -.02, .02, .07].map((item2, index4) => apply(item2, 0, index / 20, index4 % 3 ? 1 : 0))[0];
      if (index) {
        for (let index2 = 0; index2 < 3; index2++) {
          indices.push(value + index2 - 4, value + index2, value + index2 + 1, value + index2 - 4, value + index2 + 1, value + index2 - 3);
        }
      }
    }
    for (let index3 = 1; index3 <= 5; index3++) {
      for (const item of [-1, 1]) {
        apply2([[item * .03, 0], [item * .42, .2], [item * .42, -.2]], index3 / 5);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aAt", new BufferAttribute(new Float32Array(groundCenters), 2));
  geometry.setAttribute("aP", new BufferAttribute(new Float32Array(tailProgressSeedAndOpacity), 3));
  geometry.setIndex(indices);
  const shadowMaterial = new ShaderMaterial({
    name: "kite shadows",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut
    },
    vertexShader: `
      attribute vec2 aAt; attribute vec3 aP; uniform float uTime; varying float vA; varying vec2 vF;
      void main() {
        float t = uTime - aP.x * 0.8, s = aP.y * 40.0, roll = 0.22 * sin( uTime * 0.37 + s );
        vec2 o = aAt + vec2( 3.2 * sin( t * 0.13 + s ) + 0.5 * sin( t * 0.53 + s * 2.0 ), 1.9 * sin( t * 0.097 + s * 3.0 ) + 0.35 * sin( t * 0.67 + s ) );
        vec2 q = mat2( cos( roll ), sin( roll ), -sin( roll ), cos( roll ) ) * position.xy;
        if ( aP.x > 0.0 || abs( position.x ) < 0.08 && position.y == 0.0 ) q = position.xy + vec2( sin( uTime * 1.6 - aP.x * 7.0 + s ) * 0.5 * aP.x + sin( roll ) * 1.6, -1.6 - aP.x * 5.0 );
        // Upright paper, seen by the sun over the left shoulder of the camera.
        vec3 w = vec3( o.x + q.x + q.y * 0.56, 0.006, o.y - q.y * 0.62 ); vF = w.xz; vA = aP.z;
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,
    fragmentShader: `
      varying float vA; varying vec2 vF; uniform float uLightsOut;
      void main() {
        float a = vA * ( 1.0 - smoothstep( 13.2, 13.8, abs( vF.x ) ) ) * ( 1.0 - smoothstep( 7.9, 8.4, abs( vF.y ) ) ) * ( 1.0 - uLightsOut );
        gl_FragColor = vec4( mix( vec3( 1.0 ), vec3( 0.62, 0.70, 0.82 ), a ), 1.0 );
      }`
  });
  const shadowMesh = new Mesh(geometry, shadowMaterial);
  shadowMesh.name = "kite shadows";
  shadowMesh.frustumCulled = false;
  shadowMesh.matrixAutoUpdate = false;
  shadowMesh.renderOrder = 1;
  court.add(shadowMesh, {
    reflect: false
  });
}
function addGondolas(court, cables) {
  const values = [];
  const items = [];
  const items2 = [];
  const items3 = [];
  const apply = (value2, value3, value4, value5, value6, value7, value8, value9 = 0) => {
    const items5 = [[[0, 0, 1], [[value2, value4, value7], [value3, value4, value7], [value3 - value9, value5, value7 - value9], [value2 + value9, value5, value7 - value9]]], [[0, 0, -1], [[value3, value4, value6], [value2, value4, value6], [value2 + value9, value5, value6 + value9], [value3 - value9, value5, value6 + value9]]], [[1, 0, 0], [[value3, value4, value7], [value3, value4, value6], [value3 - value9, value5, value6 + value9], [value3 - value9, value5, value7 - value9]]], [[-1, 0, 0], [[value2, value4, value6], [value2, value4, value7], [value2 + value9, value5, value7 - value9], [value2 + value9, value5, value6 + value9]]], [[0, 1, 0], [[value2 + value9, value5, value7 - value9], [value3 - value9, value5, value7 - value9], [value3 - value9, value5, value6 + value9], [value2 + value9, value5, value6 + value9]]], [[0, -1, 0], [[value2, value4, value6], [value3, value4, value6], [value3, value4, value7], [value2, value4, value7]]]];
    for (const [item2, item3] of items5) {
      const ratio = values.length / 3;
      for (const item4 of item3) {
        values.push(...item4);
        items.push(...item2);
        items2.push(value8);
      }
      items3.push(ratio, ratio + 1, ratio + 2, ratio, ratio + 2, ratio + 3);
    }
  };
  apply(-.72, .72, -2.62, -2.44, -.52, .52, 1, -.06);
  apply(-.8, .8, -2.44, -1.86, -.6, .6, 0);
  apply(-.8, .8, -1.86, -1.8, -.6, .6, 3);
  apply(-.77, .77, -1.8, -1.14, -.57, .57, 2);
  for (const item of [-.79, -.27, .27, .79]) {
    apply(item - .035, item + .035, -1.8, -1.14, -.595, .595, 0);
  }
  apply(-.84, .84, -1.14, -.98, -.64, .64, 0);
  apply(-.72, .72, -.98, -.86, -.52, .52, 1, .12);
  apply(-.035, .035, -.9, .04, -.035, .035, 1);
  apply(-.24, .24, -.02, .1, -.06, .06, 1);
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array(values), 3));
  instancedBufferGeometry.setAttribute("normal", new BufferAttribute(new Float32Array(items), 3));
  instancedBufferGeometry.setAttribute("aK", new BufferAttribute(new Float32Array(items2), 1));
  instancedBufferGeometry.setIndex(items3);
  const float32Array = new Float32Array(cables.count * 3);
  const float32Array2 = new Float32Array(cables.count * 3);
  for (let index = 0; index < cables.count; index++) {
    float32Array.set([(index + .35) / cables.count, index % 2, court.rng.next()], index * 3);
    newColor(cables.colors[(index >> 1) % cables.colors.length]).toArray(float32Array2, index * 3);
  }
  instancedBufferGeometry.setAttribute("aI", new InstancedBufferAttribute(float32Array, 3));
  instancedBufferGeometry.setAttribute("aC", new InstancedBufferAttribute(float32Array2, 3));
  instancedBufferGeometry.instanceCount = cables.count;
  const values2 = cables.line.map(item2 => new Vector3(...item2));
  const items4 = [0];
  for (let index2 = 1; index2 < values2.length; index2++) {
    items4.push(items4[index2 - 1] + values2[index2].distanceTo(values2[index2 - 1]));
  }
  const value = items4[items4.length - 1];
  const length = values2.length;
  const uT = {
    value: 0
  };
  const shaderMaterial = new ShaderMaterial({
    name: "cabins",
    uniforms: {
      ...morroUniforms(court),
      uP: {
        value: values2.map((point, index3) => new Vector4(point.x, point.y, point.z, items4[index3]))
      },
      uT,
      uS: {
        value: new Vector4(cables.sag, cables.gauge, cables.size, value)
      }
    },
    vertexShader: `
      attribute vec3 aI, aC; attribute float aK; uniform vec4 uP[ ${length} ], uS; uniform float uT, uTime, uLightsOut; uniform vec3 uAmb, uKey, uSun, uLightsColor; varying vec3 vC;
      void main() {
        float d = fract( aI.x + ( aI.y > 0.5 ? -uT : uT ) ) * uS.w; vec3 p = vec3( 0.0 ); vec2 dir = vec2( 1.0, 0.0 );
        for ( int i = 0; i < ${length - 1}; i++ ) { vec4 a = uP[ i ], b = uP[ i + 1 ]; if ( d >= a.w && d <= b.w ) { float t = ( d - a.w ) / ( b.w - a.w ); p = mix( a.xyz, b.xyz, t ); p.y -= 4.0 * t * ( 1.0 - t ) * uS.x; dir = normalize( b.xz - a.xz ); } }
        p += vec3( -dir.y, 0.0, dir.x ) * ( aI.y - 0.5 ) * uS.y;
        // Swings a little, more so when the current has just gone.
        float sw = sin( uTime * 1.25 + aI.z * 40.0 ) * ( 0.035 + 0.07 * uLightsOut ), c = cos( sw ), s = sin( sw ), k = uS.z * smoothstep( 0.0, 2.4, d ) * smoothstep( uS.w, uS.w - 2.4, d );
        vec3 q = position, N = normal; q.xy = mat2( c, s, -s, c ) * q.xy; N.xy = mat2( c, s, -s, c ) * N.xy;
        mat2 R = mat2( dir.x, dir.y, -dir.y, dir.x ); q.xz = R * q.xz; N.xz = R * N.xz;
        vec3 paint = aK < 0.5 ? aC : aK < 1.5 ? vec3( 0.80, 0.82, 0.84 ) : aK < 2.5 ? mix( vec3( 0.03, 0.09, 0.15 ), vec3( 0.20, 0.36, 0.46 ), smoothstep( -1.8, -1.14, position.y ) ) : vec3( 0.93, 0.90, 0.82 );
        vec3 day = paint * ( uAmb * ( 0.72 + 0.28 * N.y ) + uKey * max( 0.0, dot( N, uSun ) ) );
        vC = mix( day, paint * uAmb * 0.05 + ( aK > 1.5 ? uLightsColor * ( aK > 2.5 ? 1.5 : 0.16 ) : vec3( 0.0 ) ), smoothstep( 0.3, 1.0, uLightsOut ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( p + q * k, 1.0 );
      }`,
    fragmentShader: morroColorGLSL
  });
  const mesh = new Mesh(instancedBufferGeometry, shaderMaterial);
  mesh.frustumCulled = false;
  mesh.name = "cabins";
  court.add(mesh, {
    reflect: false
  });
  return (first, second) => {
    uT.value = (uT.value + first * second * cables.speed / value) % 1;
  };
}
function cablePylon(court, x, y, z, width, yaw) {
  const value = court.std("metal");
  const value2 = Math.min(y - 2, terrainHeight(x, z)) - .5;
  const color = "#e9eef0";
  court.b.group({
    at: [x, 0, z],
    ry: yaw
  }, () => {
    const apply = (x2, y2, z2) => {
      const value4 = .62 + -.42 * x2;
      return [y2 * value4, value2 + (y - value2) * x2, z2 * value4];
    };
    for (const item of [-1, 1]) {
      for (const item2 of [-1, 1]) {
        value.beam(apply(0, item, item2), apply(1, item, item2), .09, .09, {
          color,
          seg: 9
        });
      }
    }
    const value3 = 5;
    for (let index = 0; index < value3; index++) {
      for (const [item3, item4, item5, item6] of [[-1, 1, 1, 1], [-1, -1, 1, -1], [1, -1, 1, 1], [-1, -1, -1, 1]]) {
        value.beam(apply(index / value3, item3, item4), apply((index + 1) / value3, item5, item6), .045, .045, {
          color,
          seg: 9
        });
        value.beam(apply((index + 1) / value3, item3, item4), apply((index + 1) / value3, item5, item6), .045, .045, {
          color,
          seg: 9
        });
      }
    }
    value.box(.3, .2, width + .9, {
      at: [0, y - .18, 0],
      color: morroPalette.coral,
      bevel: .03,
      seg: 9
    });
    for (const item7 of [-1, 1]) {
      for (const item8 of [-.35, 0, .35]) {
        value.cyl(.13, .13, .08, {
          at: [item8, y - .04, item7 * width / 2 + .04],
          rot: [Math.PI / 2, 0, 0],
          color: "#3a4a54",
          sides: 9
        });
      }
    }
  });
}
function addCableway(court) {
  const line = [[-64, 19, -14], [-31, 13.2, -23.5], [-9.6, 14.4, -29], [9.6, 14.4, -29], [31, 13.2, -23.5], [64, 19, -14]];
  const gauge = 2.3;
  const sag = 2.1;
  for (let index = 1; index < line.length - 1; index++) {
    const [value, value2, value3] = line[index];
    const value4 = line[index - 1];
    const value5 = line[index + 1];
    cablePylon(court, value, value2, value3, gauge, -Math.atan2(value5[2] - value4[2], value5[0] - value4[0]));
  }
  for (let index2 = 0; index2 < line.length - 1; index2++) {
    const [items, items2] = [line[index2], line[index2 + 1]];
    const distance = Math.hypot(items2[0] - items[0], items2[2] - items[2]);
    const [items3, items4] = [-(items2[2] - items[2]) / distance, (items2[0] - items[0]) / distance];
    for (const item of [-.5, .5]) {
      const apply = value6 => [value6[0] + items3 * gauge * item, value6[1], value6[2] + items4 * gauge * item];
      const items5 = addClothesline(court, apply(items), apply(items2), {
        sag,
        r: .03,
        color: "#3c5566",
        n: 20
      });
      if (item > 0) {
        addLuminousLine(court, items5.map(item2 => [item2[0], item2[1], item2[2] + .05]), .045, .5);
      }
    }
  }
  return addGondolas(court, {
    line,
    sag,
    count: 22,
    colors: [morroPalette.coral, morroPalette.sun, morroPalette.white, morroPalette.teal, morroPalette.pink, morroPalette.mango],
    speed: 2.6,
    gauge,
    size: 1.05
  });
}
const parakeetPeriod = 11;
function parakeetMesh() {
  const items = [];
  const items2 = [];
  const items3 = [];
  const items4 = [];
  const items5 = [];
  const apply = (value, value2, color, value3, value4 = 0, value5 = 0) => {
    const value6 = Math.hypot(...value2) || 1;
    items.push(...value);
    items2.push(value2[0] / value6, value2[1] / value6, value2[2] / value6);
    items3.push(color.r, color.g, color.b);
    items4.push(value3, value4, value5);
    return items.length / 3 - 1;
  };
  const apply2 = value => newColor(value).clone();
  const [items6, items7, items8, items9, items10, items11, items12] = ["#3aa648", "#a6d65a", "#58c85a", "#ffe2a8", "#2f9444", "#1f7fb0", "#16241c"].map(apply2);
  const apply3 = (values, value, value2, value3, value4) => {
    const ratio = items.length / 3;
    values.forEach(([item3, item4, item5], index3) => {
      const value5 = values[Math.max(0, index3 - 1)];
      const value6 = values[Math.min(values.length - 1, index3 + 1)];
      const ratio2 = -(value6[1] - value5[1]) / (value6[0] - value5[0] || 1);
      for (let index4 = 0; index4 < value; index4++) {
        const value7 = index4 / value * Math.PI * 2;
        const items19 = [ratio2, Math.cos(value7), Math.sin(value7)];
        apply([item3, item5 + Math.cos(value7) * item4, Math.sin(value7) * item4 * .92], items19, Math.cos(value7) > -.2 ? value3 : value4, value2);
      }
    });
    for (let index = 0; index < values.length - 1; index++) {
      for (let index2 = 0; index2 < value; index2++) {
        const [items17, items18] = [ratio + index * value + index2, ratio + index * value + (index2 + 1) % value];
        items5.push(items17, items18, items18 + value, items17, items18 + value, items17 + value);
      }
    }
  };
  apply3([[-.3, .03, .02], [-.12, .12, 0], [.1, .155, -.01], [.27, .11, .02], [.33, .05, .03]], 6, 0, items6, items7);
  apply3([[-.1, .05, 0], [-.02, .12, .01], [.09, .12, 0], [.16, .05, -.02]], 6, 1, items8, items7);
  const items13 = [apply([.13, .05, 0], [0, 1, 0], items9, 1), apply([.13, -.05, .045], [0, 0, 1], items9, 1), apply([.13, -.05, -.045], [0, 0, -1], items9, 1), apply([.21, -.07, 0], [1, 0, 0], items9, 1)];
  items5.push(items13[0], items13[1], items13[3], items13[0], items13[3], items13[2], items13[1], items13[2], items13[3]);
  for (const item of [1, -1]) {
    const items14 = [apply([.06, .055, item * .104], [0, 0, item], items12, 1), apply([.1, .03, item * .1], [0, 0, item], items12, 1), apply([.055, .005, item * .108], [0, 0, item], items12, 1)];
    items5.push(...items14);
  }
  const items15 = [apply([-.24, .03, .06], [0, 1, 0], items6, 0), apply([-.24, .03, -.06], [0, 1, 0], items6, 0), apply([-.8, .02, .02], [0, 1, 0], items11, 0), apply([-.8, .02, -.02], [0, 1, 0], items11, 0)];
  items5.push(items15[0], items15[1], items15[3], items15[0], items15[3], items15[2]);
  for (const item2 of [1, -1]) {
    const items16 = [apply([.2, .09, item2 * .09], [0, 1, item2 * .4], items10, 2, item2, 0), apply([-.14, .07, item2 * .09], [0, 1, item2 * .4], items10, 2, item2, 0), apply([.22, .09, item2 * .5], [0, 1, item2 * .4], items10, 2, item2, .5), apply([-.1, .07, item2 * .5], [0, 1, item2 * .4], items10, 2, item2, .5), apply([-.02, .08, item2], [0, 1, item2 * .4], items11, 2, item2, 1)];
    items5.push(items16[0], items16[1], items16[3], items16[0], items16[3], items16[2], items16[2], items16[3], items16[4]);
  }
  const instancedBufferGeometry = new InstancedBufferGeometry();
  const apply4 = (first, second) => new BufferAttribute(new Float32Array(first), second);
  instancedBufferGeometry.setAttribute("position", apply4(items, 3));
  instancedBufferGeometry.setAttribute("normal", apply4(items2, 3));
  instancedBufferGeometry.setAttribute("color", apply4(items3, 3));
  instancedBufferGeometry.setAttribute("aPart", apply4(items4, 3));
  instancedBufferGeometry.setIndex(items5);
  return instancedBufferGeometry;
}
// Instance one parakeet per perch and return a launch callback that starts a staggered 11-second flight only when more than 11.6 seconds have passed since the last launch.
function addParakeets(court, at, flight, size = .36) {
  const geometry = parakeetMesh();
  const perchPositions = new Float32Array(at.length * 3);
  const randomFactors = new Float32Array(at.length * 4);
  at.forEach((item, index) => {
    perchPositions.set(item, index * 3);
    for (let index2 = 0; index2 < 4; index2++) {
      randomFactors[index * 4 + index2] = court.rng.next();
    }
  });
  geometry.setAttribute("aAt", new InstancedBufferAttribute(perchPositions, 3));
  geometry.setAttribute("aR", new InstancedBufferAttribute(randomFactors, 4));
  geometry.instanceCount = at.length;
  const launchTimeUniform = {
    value: -1e3
  };
  const {
    key: keyLight,
    hemi: hemisphereLight
  } = court.look;
  const flockMaterial = new ShaderMaterial({
    name: "parakeets",
    side: DoubleSide,
    vertexColors: true,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uStart: launchTimeUniform,
      uOver: {
        value: new Vector4(...flight, size)
      },
      uAmb: {
        value: newColor(hemisphereLight.sky).clone().multiplyScalar(hemisphereLight.intensity * .34)
      },
      uKey: {
        value: newColor(keyLight.color).clone().multiplyScalar(keyLight.intensity * .3)
      },
      uSun: {
        value: new Vector3(...keyLight.dir).normalize()
      }
    },
    vertexShader: `
      attribute vec3 aAt, aPart; attribute vec4 aR; uniform float uTime, uLightsOut, uStart; uniform vec4 uOver; uniform vec3 uAmb, uKey, uSun, uLightsColor; varying vec3 vC; ${latticeNoiseGLSL}
      vec3 path( float t ) {
        float w = smoothstep( 0.0, 1.8, t ) * ( 1.0 - smoothstep( ${parakeetPeriod - 2.4}, ${parakeetPeriod}.0, t ) ), a = t * 1.1 + aR.x * 0.9 + aAt.x * 0.06, r = 6.5 + 3.0 * aR.y;
        return mix( aAt, uOver.xyz + vec3( cos( a ) * r * 1.25, sin( a * 1.7 + aR.z * 6.0 ) * 0.9 + aR.y * 1.8, sin( a ) * r * 0.5 ), w );
      }
      void main() {
        float t = uTime - uStart - aR.w * 0.5, air = smoothstep( 0.0, 0.25, t ) * ( 1.0 - smoothstep( ${parakeetPeriod - .35}, ${parakeetPeriod}.0, t ) );
        // On the rope: a look around, a step to the side, another look.
        float g0 = uTime * 0.45 + aR.x * 60.0, k = floor( g0 ), go = smoothstep( 0.0, 0.18, fract( g0 ) ), look = mix( kHash( k - 1.0 + aR.y * 40.0 ), kHash( k + aR.y * 40.0 ), go ) - 0.5;
        float yaw = ( aR.z < 0.62 ? 1.5708 : -1.5708 ) + look * 1.1; vec3 p = path( t ), sit = vec3( cos( yaw ), 0.0, sin( yaw ) ), d = path( t + 0.04 ) - path( t - 0.04 );
        vec3 fw = normalize( mix( sit, vec3( d.x, d.y * 0.6, d.z ) + vec3( 1e-4 ), step( 0.5, air ) ) ), sd = normalize( cross( fw, vec3( 0.0, 1.0, 0.0 ) ) ), up = cross( sd, fw );
        // Upright while it sits, level in the air; the head stays level in both.
        float pitch = mix( 1.0, 0.12, air ), cs = cos( pitch ), sn = sin( pitch ); vec3 q = position, N = normal;
        if ( aPart.x > 1.5 ) {
          float f = sin( uTime * 23.0 + aR.x * 30.0 ), f2 = sin( uTime * 23.0 + aR.x * 30.0 - 0.9 ), s = aPart.y, l = aPart.z;
          q = mix( vec3( q.x - 0.42 * l, 0.03 + 0.05 * ( 1.0 - l ), s * ( 0.15 - 0.09 * l ) ), vec3( q.x - 0.10 * abs( f ) * l, q.y + ( min( l, 0.5 ) * f + max( 0.0, l - 0.5 ) * f2 ) * 0.8, q.z ), air );
        }
        if ( aPart.x > 0.5 && aPart.x < 1.5 ) { float h = mix( look * 1.5, 0.0, air ), hc = cos( h ), hs = sin( h ); q.xz = mat2( hc, hs, -hs, hc ) * q.xz; q += vec3( 0.36 * cs - 0.05 * sn, 0.36 * sn + 0.06, 0.0 ); }
        else { q.xy = mat2( cs, sn, -sn, cs ) * q.xy; N.xy = mat2( cs, sn, -sn, cs ) * N.xy; }
        q.y += 0.2 * ( 1.0 - air );
        vec3 w = p + ( fw * q.x + up * q.y - sd * q.z ) * uOver.w, n = fw * N.x + up * N.y - sd * N.z;
        vec3 day = color * ( 0.88 + 0.24 * aR.y ) * ( uAmb * ( 0.75 + 0.25 * n.y ) + uKey * max( 0.12, dot( n, uSun ) ) );
        vC = mix( day, color * 0.03 + uLightsColor * 0.05 * max( 0.0, n.y ), smoothstep( 0.3, 1.0, uLightsOut ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,
    fragmentShader: "varying vec3 vC; void main() { gl_FragColor = vec4( vC, 1.0 ); }"
  });
  const flockMesh = new Mesh(geometry, flockMaterial);
  flockMesh.frustumCulled = false;
  flockMesh.name = "parakeets";
  court.add(flockMesh, {
    reflect: false
  });
  return () => {
    if (sharedSceneUniforms.uTime.value - launchTimeUniform.value > parakeetPeriod + .6) {
      launchTimeUniform.value = sharedSceneUniforms.uTime.value;
    }
  };
}
const hillsideGreens = ["#4c8f3c", "#66a945", "#3a7a3c", "#86b84c"];
function hangingLeaves(court, at, size, options = {}) {
  const value = court.std("leaf");
  const iterator = court.rng;
  const rounded = Math.round((options.n ?? 24) * (.6 + .4 * court.quality.density));
  const value2 = options.leaf ?? .62 * Math.cbrt(size[0] * size[1] * size[2]);
  const value3 = options.colors ?? hillsideGreens;
  const value4 = options.sway ?? .35;
  const [value5, value6] = rounded > 24 ? [9, 5] : rounded > 15 ? [7, 4] : [6, 3];
  value.begin({
    at,
    color: value3[0],
    sway: value4 * .6
  });
  const vertexCount = value.vertexCount;
  const value7 = Array.from({
    length: value5 * (value6 + 1)
  }, () => iterator.range(.78, 1));
  for (let index = 0; index <= value6; index++) {
    for (let index2 = 0; index2 <= value5; index2++) {
      const value8 = -1.3 + index / value6 * 2.85;
      const value9 = (index2 + index % 2 * .5) / value5 * Math.PI * 2;
      const value10 = Math.sin(value9) * Math.cos(value8);
      const sine = Math.sin(value8);
      const value11 = Math.cos(value9) * Math.cos(value8);
      const value12 = value7[index2 % value5 + index * value5];
      value.v(value10 * size[0] * value12, sine * size[1] * value12, value11 * size[2] * value12, value10, sine + .45, value11, 0, 0, (.5 + .42 * (sine * .5 + .5)) * (.55 + .5 * value12));
    }
  }
  for (let index3 = 0; index3 < value6; index3++) {
    for (let index4 = 0; index4 < value5; index4++) {
      const value13 = vertexCount + index4 + index3 * (value5 + 1);
      value.quad(value13, value13 + 1, value13 + value5 + 2, value13 + value5 + 1);
    }
  }
  value.end();
  for (let index5 = 0; index5 < rounded; index5++) {
    const value14 = 1 - (index5 + .5) / rounded * 1.7;
    const value15 = index5 * 2.399963 + iterator.next() * .7;
    const magnitude = Math.sqrt(Math.max(0, 1 - value14 * value14));
    const items = [Math.cos(value15) * magnitude, value14, Math.sin(value15) * magnitude];
    const value16 = options.trail && iterator.chance(.3) ? iterator.next() * options.trail : 0;
    const value17 = options.bloom !== undefined && iterator.chance(options.amount ?? .3);
    const value18 = value17 ? .98 : .8;
    const items2 = [at[0] + items[0] * size[0] * value18, at[1] + items[1] * size[1] * value18 - value16, at[2] + items[2] * size[2] * value18 + value16 * .1];
    const value19 = (.66 + .4 * (value14 * .5 + .5)) * iterator.range(.88, 1.12);
    const item = items[0];
    const value20 = items[1] + .45;
    const item2 = items[2];
    value.begin({
      color: varyColor(value17 ? options.bloom : iterator.pick(value3), iterator, .012, .05, .03),
      sway: value4 + value16 * .6
    });
    if (value17) {
      const items3 = [-Math.sin(value15), 0, Math.cos(value15)];
      const items4 = [-Math.cos(value15) * items[1], magnitude, -Math.sin(value15) * items[1]];
      for (let index6 = 0; index6 < 3; index6++) {
        const value21 = value2 * iterator.range(.15, .26);
        const value22 = iterator.next() * 6;
        const [items5, items6] = [iterator.gauss() * value2 * .32, iterator.gauss() * value2 * .26];
        const vertexCount2 = value.vertexCount;
        for (let index7 = 0; index7 < 4; index7++) {
          const value23 = items5 + Math.cos(value22 + index7 * Math.PI / 2) * value21;
          const value24 = items6 + Math.sin(value22 + index7 * Math.PI / 2) * value21;
          value.v(items2[0] + items3[0] * value23 + items4[0] * value24, items2[1] + items4[1] * value24, items2[2] + items3[2] * value23 + items4[2] * value24, item, value20, item2, 0, 0, value19 * (1.02 + index6 * .07));
        }
        value.quad(vertexCount2, vertexCount2 + 1, vertexCount2 + 2, vertexCount2 + 3);
      }
    } else {
      const value25 = value2 * iterator.range(.8, 1.25);
      const value26 = value25 * .62;
      const value27 = value15 + iterator.gauss() * .5;
      const cosine = Math.cos(value27);
      const sine2 = Math.sin(value27);
      const value28 = value14 * .75 - .3 + iterator.gauss() * .22;
      const distance = Math.hypot(1, value28);
      const items7 = [cosine / distance, value28 / distance, sine2 / distance];
      const value29 = value.v(items2[0], items2[1], items2[2], item, value20, item2, 0, 0, value19 * .72);
      value.v(items2[0] + items7[0] * value25 * .45 - sine2 * value26 * .5, items2[1] + items7[1] * value25 * .45, items2[2] + items7[2] * value25 * .45 + cosine * value26 * .5, item - sine2 * .3, value20, item2 + cosine * .3, 0, 0, value19 * .95);
      value.v(items2[0] + items7[0] * value25, items2[1] + items7[1] * value25, items2[2] + items7[2] * value25, item, value20, item2, 0, 0, value19 * 1.1);
      value.v(items2[0] + items7[0] * value25 * .45 + sine2 * value26 * .5, items2[1] + items7[1] * value25 * .45, items2[2] + items7[2] * value25 * .45 - cosine * value26 * .5, item + sine2 * .3, value20, item2 - cosine * .3, 0, 0, value19 * .95);
      value.quad(value29, value29 + 1, value29 + 2, value29 + 3);
    }
    value.end();
  }
}
function vineLeaves(court, at, length, scale, colors, wind) {
  const value = court.std("leaf");
  const iterator = court.rng;
  const rounded = Math.round(30 * scale * (.4 + .6 * court.quality.density));
  for (let index = 0; index < rounded; index++) {
    const value2 = (index + iterator.next()) / rounded * Math.PI * 2;
    const value3 = scale * iterator.range(.9, 1.16);
    const value4 = at + Math.cos(value2) * value3;
    const value5 = length + Math.sin(value2) * value3;
    if (!wind(value4, value5)) {
      continue;
    }
    const value6 = colors(value4, value5) - .12;
    value.begin({
      color: varyColor(iterator.pick(hillsideGreens), iterator, .012, .05, .03),
      sway: (first, second) => second > value6 + .05 ? .5 : 0
    });
    for (let index2 = 0; index2 < 3; index2++) {
      const value7 = iterator.next() * Math.PI * 2;
      const value8 = iterator.range(.34, .68);
      const [items, items2] = [value4 + iterator.gauss() * .07, value5 + iterator.gauss() * .07];
      const [items3, items4] = [Math.cos(value7), Math.sin(value7)];
      const value9 = value.v(items - items4 * .035, value6, items2 + items3 * .035, items3 * .3, 1, items4 * .3, 0, 0, .3);
      value.v(items + items4 * .035, value6, items2 - items3 * .035, items3 * .3, 1, items4 * .3, 0, 0, .3);
      value.v(items + items3 * value8 * .4, value6 + value8, items2 + items4 * value8 * .4, items3 * .3, 1, items4 * .3, 0, 0, 1.05);
      value.tri(value9, value9 + 1, value9 + 2);
    }
    value.end();
  }
}
function addFlowerpot(court, at, random, tint = value2 => value2) {
  const value = random.range(.3, .46);
  court.std("matte").lathe([[.13, 0], [.2, value * .86], [.23, value * .88], [.23, value], [.18, value]], {
    at,
    color: tint(random.pick(["#b9583a", "#1f6f9c", "#e9a52a", "#efe6d4", "#2f8f86"])),
    sides: 9
  });
  hangingLeaves(court, [at[0], at[1] + value + .2, at[2]], [.3, .32, .3], {
    n: 22,
    colors: ["#4c8f3c", "#64a844", "#3a7a3c"].map(tint),
    bloom: random.chance(.55) ? tint(random.pick(["#e8453a", "#d6317f", "#ffd02c", "#f6efe0"])) : undefined
  });
}
function addBay(court, bounds) {
  const [near, near2] = bounds.near;
  const [far, far2] = bounds.far;
  const bufferGeometry = new BufferGeometry();
  const ratio = bounds.width / 2;
  bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-ratio, near2, near, ratio, near2, near, ratio * 1.4, far2, far, -ratio * 1.4, far2, far]), 3));
  bufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const shaderMaterial = new ShaderMaterial({
    name: "bay",
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uFlight: sharedSceneUniforms.uFlight,
      uZ: {
        value: new Vector2(near, far)
      }
    },
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: `
      #define K_LATTICE
      varying vec3 vP; uniform float uTime, uLightsOut, uFlight; uniform vec3 uLightsColor; uniform vec2 uZ; ${latticeNoiseGLSL}
      void main() {
        float far = ( vP.z - uZ.x ) / ( uZ.y - uZ.x ), fz = max( fwidth( vP.z ), 1e-4 );
        // Currents: long quiet shapes of a second blue.
        float cur = kFbm( vec2( vP.x * 0.018 + uTime * 0.006, vP.z * 0.055 ) );
        vec3 col = mix( vec3( 0.035, 0.42, 0.46 ), vec3( 0.012, 0.215, 0.46 ), smoothstep( 0.0, 0.34, far + ( cur - 0.5 ) * 0.45 ) );
        col = mix( col, vec3( 0.10, 0.36, 0.62 ), smoothstep( 0.35, 1.0, far ) );
        col *= 0.90 + 0.22 * smoothstep( 0.42, 0.58, cur );
        // Wave crests as short strokes, gone before they get smaller than a pixel.
        float row = vP.z * 0.62, seen = 1.0 - smoothstep( 0.35, 0.9, fz * 0.62 ), n = kNoise( vec2( vP.x * 0.16 + uTime * 0.10 + floor( row ) * 7.3, floor( row ) ) );
        col += vec3( 0.10, 0.17, 0.18 ) * smoothstep( 0.66, 0.78, n ) * kPulse( row, 0.22, fz * 0.62 ) * seen;
        // Sun on the water.
        vec2 q = vec2( vP.x * 0.55, vP.z * 0.30 ), id = floor( q ); float tw = kHash( id + floor( uTime * 1.7 + kHash( id ) * 9.0 ) * 0.37 );
        col += vec3( 1.0, 0.96, 0.84 ) * step( 0.972, tw ) * smoothstep( 0.5, 0.1, length( fract( q ) - 0.5 ) ) * 0.75 * ( 1.0 - smoothstep( 0.2, 1.1, fz * 0.3 ) );
        col = mix( col, vec3( 0.50, 0.72, 0.86 ), smoothstep( 0.35, 1.05, far ) * 0.62 );
        // Evening on the water too while somebody great is in the air (see LightRig.update): the haze does not reach this shader.
        col = mix( col, col * 0.16 + vec3( 0.020, 0.040, 0.075 ), 0.9 * uFlight );
        vec3 dark = vec3( 0.004, 0.010, 0.018 ) + uLightsColor * ( 0.022 + 0.42 * smoothstep( 0.56, 0.80, n ) * kPulse( row, 0.22, fz * 0.62 ) * seen ) * ( 1.0 - 0.7 * far );
        gl_FragColor = vec4( mix( col, dark, smoothstep( 0.0, 1.0, uLightsOut ) ), 1.0 );
      }`
  });
  const mesh = new Mesh(bufferGeometry, shaderMaterial);
  mesh.name = "bay";
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 880;
  court.add(mesh, {
    reflect: false,
    box: new Box3(new Vector3(-ratio * 1.4, near2, far), new Vector3(ratio * 1.4, far2, near))
  });
}
const cloudOrder = -30;
function addMorroClouds(court, sky) {
  const values = [];
  const items = [];
  const items2 = [];
  const items3 = [];
  for (const item of sky) {
    const ratio = Math.PI / 180;
    const value = item.w / 2 * ratio;
    const ratio2 = values.length / 3;
    for (const [item2, item3] of [[-1.25, -.2], [1.25, -.2], [1.25, 1.1], [-1.25, 1.1]]) {
      const value2 = item.el * ratio + item3 * value;
      const value3 = item.az * ratio + item2 * value / Math.cos(item.el * ratio);
      values.push(Math.sin(value3) * Math.cos(value2), Math.sin(value2), -Math.cos(value3) * Math.cos(value2));
      items.push(item2, item3);
      items2.push(item.seed, item.air ?? 0);
    }
    items3.push(ratio2, ratio2 + 1, ratio2 + 2, ratio2, ratio2 + 2, ratio2 + 3);
  }
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array(values), 3));
  bufferGeometry.setAttribute("uv", new BufferAttribute(new Float32Array(items), 2));
  bufferGeometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(items2), 2));
  bufferGeometry.setIndex(items3);
  const shaderMaterial = new ShaderMaterial({
    name: "clouds",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLit: {
        value: newColor("#ffffff").clone().multiplyScalar(1.04)
      },
      uShade: {
        value: newColor("#a3bfe2").clone()
      },
      uAir: {
        value: newColor("#c4e2f4").clone()
      }
    },
    vertexShader: `
      attribute vec2 aSeed; varying vec2 vQ; varying float vE; flat varying float vS, vAir; uniform float uTime;
      void main() {
        vQ = uv; vS = aSeed.x; vAir = aSeed.y; vE = position.y; float a = 0.035 * sin( uTime * 0.013 + aSeed.x * 3.0 ), cs = cos( a ), sn = sin( a );
        vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * vec3( position.x * cs - position.z * sn, position.y, position.x * sn + position.z * cs ), 1.0 ); gl_Position = vec4( p.xy, p.w * 0.9999994, p.w );
      }`,
    fragmentShader: `
      #define K_LATTICE
      // The seed goes into hashes, which turn the last bit of an interpolated number into another cloud: hence flat.
      varying vec2 vQ; varying float vE; flat varying float vS, vAir; uniform float uTime, uLightsOut; uniform vec3 uLit, uShade, uAir; ${latticeNoiseGLSL}
      void main() {
        vec2 q = vQ; float n1 = kNoise( q * 7.0 + vS * 13.0 ), n2 = kNoise( q * 17.0 + vS * 5.0 );
        q += ( vec2( kFbm( q * 2.6 + vS * 9.0 ), kFbm( q * 2.6 + vS * 9.0 + 31.0 ) ) - 0.5 ) * 0.20 + ( n1 - 0.5 ) * 0.035 + ( n2 - 0.5 ) * 0.014;
        float sd = -1.0, W = 0.0; vec3 N = vec3( 0.0 );
        for ( int k = 0; k < 17 * K_ONE; k++ ) {
          float fk = float( k ); vec2 h = kHash2( vec2( fk * 1.7 + 0.3, vS * 7.1 ) ), h2 = kHash2( vec2( fk * 2.3 + 5.0, vS * 3.7 ) );
          // A wide row along the base, then towers over its middle.
          float t = k < 8 ? fk / 7.0 * 2.0 - 1.0 : ( h.x * 2.0 - 1.0 ) * 0.62, dome = 1.0 - t * t, R = ( k < 8 ? 0.15 + 0.17 * dome : 0.15 + 0.17 * h2.x ) * ( 1.0 + 0.05 * sin( uTime * 0.05 + fk * 2.0 + vS ) );
          vec2 ce = vec2( t * 0.82 + ( h.y - 0.5 ) * 0.12, k < 8 ? R * 0.45 : R * 0.5 + 0.55 * h2.y * ( 1.0 - 1.3 * t * t ) ), d = ( q - ce ) / R;
          float f = 1.0 - dot( d, d ); sd = max( sd, f * R * 3.0 ); if ( f <= 0.0 ) continue;
          // Two balls meet in a straight line. A little noise of their own bends it, and each one starts at its rim with nothing.
          float z = sqrt( f ), w = exp( ( z * R + h.x * 0.10 + ( n1 - 0.5 ) * ( h.y - 0.5 ) * 0.26 ) * 22.0 ) * smoothstep( 0.0, 0.30, f ); N += vec3( d, z ) * w; W += w;
        }
        float flat0 = smoothstep( -0.015, 0.07, vQ.y + ( n1 - 0.5 ) * 0.05 ), a = smoothstep( 0.0, 0.10, sd ) * flat0;
        if ( a < 0.004 ) discard;
        N = normalize( N + vec3( 0.0, 0.0, 1e-3 ) );
        float lit = dot( N, normalize( vec3( -0.62, 0.72, 0.30 ) ) ) * 0.66 + 0.40 * clamp( vQ.y * 1.7, 0.0, 1.0 ) + 0.02 + ( n1 - 0.5 ) * 0.14;
        // The heap as a whole stands between the sun and its own far end: no bright ball at the tail of a cloud.
        lit -= 0.24 * vQ.x + 0.16 * smoothstep( 0.35, 0.85, vQ.x );
        // Down at the flat base they all sink into the same shade.
        lit -= 0.55 * smoothstep( 0.17, 0.0, vQ.y + ( n1 - 0.5 ) * 0.10 );
        lit = mix( smoothstep( 0.1, 0.85, lit ), smoothstep( 0.24, 0.31, lit ) * 0.5 + smoothstep( 0.56, 0.63, lit ) * 0.5, 0.72 );
        vec3 col = mix( uShade, uLit, lit ); col = mix( col, uAir, max( vAir, 0.42 * smoothstep( 0.18, 0.0, vE ) ) * ( 1.0 - 0.5 * lit ) );
        gl_FragColor = vec4( col * ( 1.0 - 0.97 * uLightsOut ), a * 0.97 );
      }`
  });
  const mesh = new Mesh(bufferGeometry, shaderMaterial);
  mesh.name = "clouds";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = cloudOrder;
  court.add(mesh, {
    reflect: false
  });
}
function sinkMaterial(mesh) {
  modifyShader(mesh.material, "sink", value => {
    value.fragmentShader = value.fragmentShader.replace(...prependChunk("opaque_fragment", "outgoingLight *= 1.0 - 0.86 * uLightsOut;"));
  });
}
function addCloudFront(court) {
  const uFront = {
    value: 0
  };
  const shaderMaterial = new ShaderMaterial({
    name: "front",
    side: BackSide,
    depthWrite: false,
    transparent: true,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uFront,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uRim: {
        value: newColor("#ffe2b0")
      }
    },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.9999993, p.w ); }",
    fragmentShader: `
      #define K_LATTICE
      varying vec3 vDir; uniform float uTime, uFront, uLightsOut; uniform vec3 uLightsColor, uRim; ${latticeNoiseGLSL}
      // Round bellies with soft valleys between them.
      float mass( vec2 p ) { float f = kFbm( p ), b = kNoise( p * 1.7 + f * 1.6 ) * 2.0 - 1.0; return f * 0.7 + sqrt( b * b + 0.03 ) * 0.5 + 0.05; }
      // Round heads, 'n' of them around the horizon.
      float heads( vec2 p, float n ) { float d = kVoro( p, vec2( n, 512.0 ), 0.9 ).x; return sqrt( max( 0.0, 1.0 - d * d * 1.2 ) ); }
      void main() {
        vec3 r = normalize( vDir ); float e = asin( clamp( r.y, -1.0, 1.0 ) ), az = atan( r.x, -r.z );
        // Seen in perspective: a ceiling that runs away from us.
        vec2 p = r.xz / ( max( r.y, 0.0 ) + 0.16 ) * 0.85 + vec2( uTime * 0.02, -uTime * 0.05 ); float n = mass( p ), n2 = mass( p * 0.5 + 9.0 );
        // Elevation the edge has come down to, in radians: quickly over our heads, slowly out to sea.
        float edge = mix( mix( 1.75, 0.30, smoothstep( 0.0, 0.30, uFront ) ), -0.12, smoothstep( 0.25, 1.0, uFront ) ) + 0.05 * sin( az * 2.0 + 0.6 );
        vec2 h = vec2( az * 6.3662, ( e - edge ) * 9.0 + 256.0 ) + vec2( 0.0, ( n - 0.5 ) * 0.8 ); float h1 = heads( h, 40.0 ), h2 = heads( h * vec2( 2.5, 2.5 ), 100.0 ), puff = h1 * 0.62 + h2 * 0.38;
        // The heads belong to the edge: none of them runs ahead on its own, and the gaps between them close behind it.
        float rim = e - edge + ( n - 0.55 ) * ( 0.05 + 0.24 * smoothstep( 0.0, 0.5, max( e, edge ) ) ), lump = ( puff - 0.72 ) * 0.17;
        float d = rim + lump * ( lump > 0.0 ? smoothstep( -0.03, 0.0, rim ) : 1.0 - smoothstep( 0.0, 0.03, rim ) ), a = smoothstep( 0.0, 0.010, d );
        if ( a <= 0.0 ) discard;
        // Three greys: folds, bellies, and the heads that still see the light.
        float near = exp( -max( d, 0.0 ) * 6.0 ), tone = n * 0.55 + n2 * 0.3 + ( puff - 0.6 ) * 0.9 * near, lit = smoothstep( 0.24, 0.46, tone ) * 0.45 + smoothstep( 0.58, 0.66, tone ) * 0.55;
        lit = mix( smoothstep( 0.25, 0.85, tone ), lit, 0.6 );
        vec3 col = mix( vec3( 0.080, 0.112, 0.175 ), vec3( 0.20, 0.26, 0.36 ), lit );
        // Light from the open slot grazes the underside.
        col += uRim * ( exp( -max( d, 0.0 ) * 30.0 ) * 0.95 + 0.22 * near * smoothstep( 0.62, 0.80, puff ) ) * ( 1.0 - smoothstep( 0.45, 0.95, uFront ) );
        vec3 dark = mix( vec3( 0.004, 0.006, 0.012 ), vec3( 0.018, 0.024, 0.040 ), lit ) + uLightsColor * 0.055 * lit * exp( -max( e, 0.0 ) * 2.6 );
        gl_FragColor = vec4( mix( col, dark, smoothstep( 0.35, 1.0, uLightsOut ) ), a );
      }`
  });
  const mesh = new Mesh(new SphereGeometry(10, 48, 32), shaderMaterial);
  mesh.name = "front";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = cloudOrder + 1;
  mesh.visible = false;
  court.add(mesh, {
    reflect: false
  });
  return value => {
    uFront.value = value;
    mesh.visible = value > .002;
  };
}
function downhillShader(material) {
  return modifyShader(material, "downhill", value => {
    if (value.vertexShader.includes("vLamp")) {
      value.vertexShader = value.vertexShader.replace(...appendChunk("project_vertex", "vLamp.a = max( vLamp.a, 0.86 * smoothstep( 0.0, -0.7, position.y ) );"));
    }
  });
}
function driftingShader(material) {
  return modifyShader(downhillShader(material), "drift", value => {
    value.fragmentShader = value.fragmentShader.replace(...prependChunk("opaque_fragment", `{
      float far = max( smoothstep( 13.0, 18.0, -vRlWorld.z ), smoothstep( 19.0, 25.0, abs( vRlWorld.x ) ) );
      float s = smoothstep( 0.50, 0.60, kFbm( vec2( vRlWorld.x * 0.024 - uTime * 0.020, ( vRlWorld.z - vRlWorld.y * 0.7 ) * 0.024 + uTime * 0.008 ) ) );
      outgoingLight *= mix( vec3( 1.0 ), vec3( 0.79, 0.85, 0.95 ), s * far * ( 1.0 - uLightsOut ) );
    }`));
  });
}
const plasterLayer = court => court.b.layer("plaster", () => driftingShader(court.surface({
  roughness: .85,
  paint: .4
})), {
  cast: false,
  receive: false
});
const storyHeight = 2.85;
const warmWalls = ["#f4b22e", "#ea6446", "#ef8a3a", "#f5dcae", "#e87f97", "#cf523c", "#f3bf92", "#f4efe2", "#f7cf5e"];
const coolWalls = ["#3b9fc4", "#4fbcae", "#8fcdb0", "#9583cb", "#4a80c2", "#b4d6e6", "#a9cf63"];
const facadeTrim = ["#f7f2e6", "#f7f2e6", "#fff3cf", "#1d5b80", "#f7f2e6", "#2f8f86"];
const houseAccents = ["#1f6f9c", "#d8492f", "#1f8f80", "#e9a52a", "#7a55a8", "#c93a6a"];
const defaultHouse = {
  s: .98,
  d: 5,
  haze: 0,
  lod: 0,
  pale: false,
  trim: "#fbf5e6",
  roof: "terrace"
};
const terraceHouses = [{
  ...defaultHouse,
  at: [5.35, 0, -12.3],
  ry: .05,
  w: 3.7,
  floors: 2,
  wall: "#f2b12c",
  accent: "#1f6f9c",
  seed: 11,
  balcony: [1],
  tank: true,
  windows: [[0, 1]],
  party: .7
}, {
  ...defaultHouse,
  at: [9.15, 0, -12.75],
  ry: .12,
  w: 3.5,
  floors: 1,
  wall: "#e4604a",
  accent: "#1f8f80",
  seed: 12,
  pale: true,
  shade: ["#f6efe0", "#1fa79b"],
  wash: true,
  windows: [[0, 0]],
  party: .95
}, {
  ...defaultHouse,
  at: [-5, 0, -12.3],
  ry: -.05,
  w: 3.1,
  floors: 1,
  wall: "#5bbcb0",
  accent: "#e9a52a",
  seed: 13,
  shade: ["#ffd02c", "#f6efe0"],
  party: .95
}, {
  ...defaultHouse,
  at: [-8.75, 0, -12.7],
  ry: -.1,
  w: 4,
  floors: 2,
  wall: "#e87f97",
  accent: "#7a55a8",
  seed: 14,
  balcony: [1],
  windows: [[0, 2]],
  tank: true,
  wash: true,
  party: .5
}, {
  ...defaultHouse,
  at: [20.5, 1.35, 5.9],
  ry: -Math.PI / 2 - .05,
  w: 5,
  floors: 1,
  wall: "#e87f97",
  accent: "#1f8f80",
  seed: 21,
  shade: ["#f2603f", "#f6efe0"],
  party: .7
}, {
  ...defaultHouse,
  at: [20.6, 1.35, .3],
  ry: -Math.PI / 2,
  w: 5.4,
  floors: 2,
  wall: "#f7cf5e",
  accent: "#d8492f",
  seed: 22,
  balcony: [1],
  windows: [[0, 1], [0, 2]],
  tank: true
}, {
  ...defaultHouse,
  at: [20.5, 1.35, -5.4],
  ry: -Math.PI / 2 + .05,
  w: 5,
  floors: 1,
  wall: "#3b9fc4",
  accent: "#e9a52a",
  seed: 23,
  wash: true,
  windows: [[0, 0]],
  party: .7
}, {
  ...defaultHouse,
  at: [-20.5, 1.35, -5.6],
  ry: Math.PI / 2 - .05,
  w: 4.8,
  floors: 2,
  wall: "#ef8a3a",
  accent: "#1f6f9c",
  seed: 24,
  balcony: [1],
  tank: true
}, {
  ...defaultHouse,
  at: [-20.6, 1.35, .2],
  ry: Math.PI / 2,
  w: 6,
  floors: 1,
  wall: "#f5dcae",
  accent: "#1f8f80",
  seed: 25,
  pale: true,
  party: .8
}, {
  ...defaultHouse,
  at: [-20.5, 1.35, 6],
  ry: Math.PI / 2 + .05,
  w: 4.8,
  floors: 1,
  wall: "#4fbcae",
  accent: "#c93a6a",
  seed: 26,
  wash: true,
  windows: [[0, 1]],
  party: .5
}];
function windowColumns(house) {
  return Math.max(1, Math.floor((house.w - .35) / 1.42));
}
// Start with ten fixed houses and use separate random streams for streets and top-floor spectator windows so choosing a window never shifts subsequent buildings.
function layOutHouses() {
  const houses = [...terraceHouses];
  const streetRng = new SeededRandom("morro streets");
  const windowRng = new SeededRandom("morro windows");
  let lastWallColor = "";
  let signedWarmCoolStreak = 0;
  const pickWallColor = value12 => {
    let lastWallColor2 = lastWallColor;
    for (; lastWallColor2 === lastWallColor;) {
      lastWallColor2 = streetRng.chance(value12 + (signedWarmCoolStreak > 2 ? -.45 : signedWarmCoolStreak < 0 ? .3 : 0)) ? streetRng.pick(warmWalls) : streetRng.pick(coolWalls);
    }
    signedWarmCoolStreak = warmWalls.includes(lastWallColor2) ? Math.max(0, signedWarmCoolStreak) + 1 : Math.min(0, signedWarmCoolStreak) - 1;
    lastWallColor = lastWallColor2;
    return lastWallColor2;
  };
  const appendHouse = (value12, value13, value14, ry, value15, value16, lod, haze, value17, value18, value19 = {}) => {
    const value20 = streetRng.next();
    const [items, items2] = [value18, value18 > .3 ? .05 : 0];
    const options = {
      at: [value12, value13, value14],
      ry,
      s: value15,
      w: value16 / value15,
      d: streetRng.range(4, 5.2),
      floors: value20 < items2 ? 3 : value20 < items2 + items ? 2 : 1,
      wall: pickWallColor(value17),
      trim: streetRng.pick(facadeTrim),
      accent: streetRng.pick(houseAccents),
      roof: streetRng.chance(.24) ? "tile" : streetRng.chance(.75) ? "terrace" : "flat",
      lod,
      haze,
      seed: streetRng.int(1e6),
      tank: streetRng.chance(.55),
      wash: streetRng.chance(.3),
      balcony: streetRng.chance(.4) ? [1] : undefined,
      ...value19
    };
    const value21 = options.floors - 1;
    if (lod === 1 && windowColumns(options) > 1 && !options.balcony?.includes(value21) && windowRng.chance(.8)) {
      options.windows = [[value21, windowRng.int(windowColumns(options))]];
    }
    houses.push(options);
  };
  [-17.6, -22.4, -26.7, -30.5, -34, -37.2, -40.2].forEach((item2, index3) => {
    const value12 = stepScale(item2) * 1.02;
    for (const item3 of [1, -1]) {
      let result2 = stairClearance * stepScale(item2) + .25;
      const value13 = slopeBorder(item2);
      for (; result2 < value13 - 1.6 * value12;) {
        const minValue = Math.min(streetRng.range(3.1, 4.9) * value12, value13 - result2 + .6);
        const value14 = result2 + minValue / 2;
        appendHouse(item3 * value14, stairHeight(item2) - .1 + streetRng.gauss() * .16 * value12, item2 - value14 * value14 * .011 + streetRng.gauss() * .3 * value12, item3 * (.04 + value14 * .02) + streetRng.gauss() * .03, value12, minValue, index3 < 2 ? 1 : 2, Math.min(.42, .05 + index3 * .055), .72, .1 + index3 * .08, index3 === 0 && value14 > 4 && value14 < 9 ? {
          party: .55,
          roof: "terrace",
          floors: 1,
          ...(item3 < 0 ? {
            wall: "#a08fdc"
          } : {})
        } : {});
        result2 += minValue + (streetRng.chance(.25) ? .9 * value12 : .12);
      }
    }
  });
  for (const item of [1, -1]) {
    for (let index = 0; index < 6; index++) {
      const value = [.98, .84, .72, .62, .53, .46][index];
      const value2 = [.4, 6.2, 11.4, 16, 20.2, 24][index];
      const value3 = 1.35 + value2 * .5;
      let result = index === 0 ? 13.5 : 19;
      const value4 = -31 - index * 1.5;
      for (; result > value4;) {
        const value5 = streetRng.range(3.4, 5.4) * value;
        const value6 = result - value5 / 2;
        const value7 = item * (cityHalfWidth(value6) + value2 + streetRng.gauss() * .35 * value);
        const value8 = value6 < -14 ? .55 : .05;
        const value9 = Math.max(0, -value6 - 13) * .05;
        if (index === 0 && value6 > -8.5 && value6 < 8.5) {
          result -= value5 + .15;
          continue;
        }
        appendHouse(value7, value3 - value9 * 1.4 + streetRng.gauss() * .2 * value, value6, -item * (Math.PI / 2 - value8) + streetRng.gauss() * .04, value, value5, index === 0 && value6 > -20 ? 1 : 2, Math.min(.45, index * .05 + Math.max(0, -value6 - 12) * .008), item > 0 ? .62 : .7, index === 0 ? .5 : .34);
        result -= value5 + (streetRng.chance(.2) ? 1.1 * value : .14);
      }
    }
  }
  const valleySites = [[13.6, -20, -2.6], [17.5, -24.5, -2.9], [13.2, -28, -3.1], [18.6, -33, -3.7], [23.5, -38, -4], [14.6, -37.5, -4.2], [20, -46, -5], [-13.8, -21, -2.7], [-17.8, -25.5, -3], [-13.4, -30, -3.4], [-19.4, -34.5, -3.9], [-15, -40, -4.4], [-24.4, -41, -4.4], [-20.5, -48, -5.2]];
  for (const [valleySite, valleySite2, valleySite3] of valleySites) {
    const value10 = .8 + (valleySite2 + 20) * .013;
    appendHouse(valleySite, valleySite3, valleySite2, streetRng.gauss() * .3, value10, streetRng.range(3.8, 5) * value10, 2, .1 + Math.max(0, -valleySite2 - 20) * .008, .6, 0, {
      roof: streetRng.chance(.7) ? "tile" : "terrace",
      balcony: undefined
    });
  }
  for (let index2 = 0; index2 < 12; index2++) {
    const value11 = -33 + index2 * 6 + streetRng.gauss();
    appendHouse(value11, -2.6 - streetRng.next() * 1.5, 22 + streetRng.next() * 5, Math.PI + streetRng.gauss() * .1, .95, streetRng.range(4.4, 5.8), 2, .05, .62, .3);
  }
  return houses;
}
const hillsideHouses = layOutHouses();
function housePoint(house, x, y, z) {
  const cosine = Math.cos(house.ry);
  const sine = Math.sin(house.ry);
  return [house.at[0] + (x * cosine + z * sine) * house.s, house.at[1] + y * house.s, house.at[2] + (-x * sine + z * cosine) * house.s];
}
const windowCenter = (house, column) => ((column + .5) / windowColumns(house) - .5) * (house.w - .5);
const spectatorStep = .98;
// Convert window slots, close-up balconies and party terraces into world-space crowd zones, preserving even the out-of-range window column on house seed 14.
function houseSpectatorZones(houses) {
  const leanZones = [];
  for (const [item, item2] of houses.windows ?? []) {
    const value = windowCenter(houses, item2);
    const value2 = item * storyHeight + spectatorStep - 1 / houses.s;
    leanZones.push({
      kind: "lean",
      a: housePoint(houses, value - .3, value2, -.3),
      b: housePoint(houses, value + .3, value2, -.3),
      fill: 1,
      spacing: .6
    });
  }
  if (houses.lod === 0) {
    for (const item3 of houses.balcony ?? []) {
      leanZones.push({
        kind: "lean",
        a: housePoint(houses, -houses.w * .4, item3 * storyHeight + .02, .52),
        b: housePoint(houses, houses.w * .4, item3 * storyHeight + .02, .52),
        fill: .75,
        spacing: .8
      });
    }
  }
  if (houses.party && houses.roof === "terrace") {
    leanZones.push({
      kind: "lean",
      a: housePoint(houses, -houses.w * .46, houses.floors * storyHeight + .02, -.42),
      b: housePoint(houses, houses.w * .46, houses.floors * storyHeight + .02, -.42),
      fill: houses.party,
      spacing: .72
    });
  }
  return leanZones;
}
const wallHaze = "#a9cfe8";
const shadeHouse = color => {
  const color2 = newColor(color).clone();
  const maxValue = Math.max(0, (color2.r - color2.b) / (color2.r + color2.b + .001));
  color2.r *= .36 + .12 * maxValue;
  color2.g *= .43 - .08 * maxValue;
  color2.b *= .56;
  return color2;
};
const snapEdges = (...edges) => [...new Set(edges.map(item => Math.round(item * 1e3) / 1e3))].sort((left, right) => left - right);
const insideOpening = (holes, x, y) => holes.some(point => Math.abs(x - point.x) < point.w / 2 && y > point.y && y < point.y + point.h);
function cutFacade(layer, width, height, openings, color, trim) {
  const values = snapEdges(-width / 2, width / 2, ...openings.flatMap(point => [point.x - point.w / 2, point.x + point.w / 2]));
  const values2 = snapEdges(0, height, ...openings.flatMap(value3 => [value3.y, value3.y + value3.h]));
  layer.begin({
    color,
    foot: trim
  }, 0, height);
  const vertexCount = layer.vertexCount;
  for (const item of values2) {
    for (const value of values) {
      layer.v(value, item, 0, 0, 0, 1);
    }
  }
  for (let index = 0; index < values2.length - 1; index++) {
    for (let index2 = 0; index2 < values.length - 1; index2++) {
      if (insideOpening(openings, (values[index2] + values[index2 + 1]) / 2, (values2[index] + values2[index + 1]) / 2)) {
        continue;
      }
      const value2 = vertexCount + index2 + index * values.length;
      layer.quad(value2, value2 + 1, value2 + values.length + 1, value2 + values.length);
    }
  }
  layer.end();
}
function plasterPatch(layer, points, normal, color) {
  layer.begin({
    color
  });
  const vertexCount = layer.vertexCount;
  for (const point of points) {
    layer.v(point[0], point[1], normal, 0, 0, 1);
  }
  for (let index = 1; index < points.length - 1; index++) {
    layer.tri(vertexCount, vertexCount + index, vertexCount + index + 1);
  }
  layer.end();
}
const facadeRect = (layer, x0, y0, x1, y1, z, color) => plasterPatch(layer, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, color);
function frameOpening(layer, left, bottom, right, top, thickness, z, color) {
  facadeRect(layer, left, bottom, left + thickness, top, z, color);
  facadeRect(layer, right - thickness, bottom, right, top, z, color);
  facadeRect(layer, left + thickness, bottom, right - thickness, bottom + thickness, z, color);
  facadeRect(layer, left + thickness, top - thickness, right - thickness, top, z, color);
}
const sillHeight = .77;
const balconyDepth = .92;
const houseBounds = house => {
  const options = {
    x0: -house.w * .47,
    x1: house.w * .47
  };
  const items = (house.balcony ?? []).filter(item => item < house.floors).map(item => ({
    ...options,
    y: item * storyHeight - .12,
    out: balconyDepth
  }));
  if (house.shade) {
    return [...items, {
      ...options,
      y: 2.22,
      out: .95
    }];
  }
  return items;
};
const overhangShadow = (light, overhang, offset = 0) => {
  const apply = (first, second) => [first + second * light.dx, overhang.y - second * light.dy];
  return [apply(overhang.x0, overhang.out + offset), apply(overhang.x1, overhang.out + offset), apply(overhang.x1, offset), apply(overhang.x0, offset)];
};
const shadowProfile = (light, left, bottom, right, top) => [[0, left, 1], [0, right, -1], [1, bottom, 1], [1, top, -1]].reduce((values, [value, value2, value3]) => values.flatMap((first, second) => {
  const value4 = values[(second + 1) % values.length];
  const value5 = (first[value] - value2) * value3;
  const value6 = (value4[value] - value2) * value3;
  const ratio = value5 / (value5 - value6);
  return [...(value5 >= 0 ? [first] : []), ...(value5 * value6 < 0 ? [[first[0] + (value4[0] - first[0]) * ratio, first[1] + (value4[1] - first[1]) * ratio]] : [])];
}), light).slice();
const shadowExtent = (points, axis) => Math.min(...points.map((item, index) => {
  const point = points[(index + 1) % points.length];
  if ((item[0] - axis) * (point[0] - axis) < 0) {
    return item[1] + (point[1] - item[1]) * (axis - item[0]) / (point[0] - item[0]);
  }
  return 1 / 0;
}));
function shadeBalcony(layer, house, facade, balcony) {
  if (house.lit < .1) {
    return;
  }
  const value = overhangShadow(house, balcony);
  const items = facade.holes.filter(point => point.y < balcony.y && point.y + point.h > value[0][1] && shadowProfile(value, point.x - point.w / 2, point.y, point.x + point.w / 2, point.y + point.h).length > 2);
  const values = snapEdges(-facade.w / 2, facade.w / 2, ...items.flatMap(point => [point.x - point.w / 2, point.x + point.w / 2]));
  const values2 = snapEdges(0, balcony.y, ...(facade.foot && value[0][1] < sillHeight ? [sillHeight] : []), ...items.flatMap(value2 => [value2.y, Math.min(value2.y + value2.h, balcony.y)]));
  for (let index = 0; index < values2.length - 1; index++) {
    for (let index2 = 0; index2 < values.length - 1; index2++) {
      const ratio = (values2[index] + values2[index + 1]) / 2;
      if (insideOpening(items, (values[index2] + values[index2 + 1]) / 2, ratio)) {
        continue;
      }
      const values3 = shadowProfile(value, values[index2], values2[index], values[index2 + 1], values2[index + 1]);
      if (values3.length > 2) {
        plasterPatch(layer, values3, .016, shadeHouse(facade.foot && ratio < sillHeight ? facade.foot : facade.wall));
      }
    }
  }
}
function shadeWindow(layer, house, opening, light) {
  const minValue = Math.min(opening.w / 2 + .8, (house.w - .5) / windowColumns(house) / 2 - .03);
  const [items, items2] = [opening.x - minValue, opening.x + minValue];
  const [items3, items4] = [opening.y - (opening.h > 1.9 ? .03 : .45), opening.y + opening.h + .4];
  const [items5, items6] = [-.01, -1.1];
  const apply = (x, y, ...items7) => {
    const [items8, items9, items10, items11] = items7.map(item => layer.v(...item, ...x, 0, 0, y));
    layer.quad(items8, items9, items10, items11);
  };
  layer.begin({
    color: light,
    top: "#40343c"
  }, items3, items4);
  apply([0, 0, 1], 1, [items, items3, items6], [items2, items3, items6], [items2, items4, items6], [items, items4, items6]);
  apply([1, 0, 0], .7, [items, items3, items5], [items, items3, items6], [items, items4, items6], [items, items4, items5]);
  apply([-1, 0, 0], .8, [items2, items3, items6], [items2, items3, items5], [items2, items4, items5], [items2, items4, items6]);
  apply([0, 1, 0], .55, [items, items3, items5], [items2, items3, items5], [items2, items3, items6], [items, items3, items6]);
  apply([0, -1, 0], .6, [items, items4, items6], [items2, items4, items6], [items2, items4, items5], [items, items4, items5]);
  layer.end();
}
const darkWindows = ["#2c5672", "#264a63", "#34627c"];
const litWindows = ["#ffb45a", "#ffc67a", "#ff9e4a", "#ffd9a0", "#ffb066", "#ff8f5a"];
const flowerColors = ["#e8453a", "#d6317f", "#ffd02c", "#f27aa0"];
// Build each door or window with a recess depth of 0.17 in local house coordinates and project overhang shade separately onto the outer trim and inset surfaces.
function drawOpening(court, house, opening, color, trim, light, random, depth, options) {
  const plasterLayer2 = plasterLayer(court);
  const {
    w: width,
    h: height
  } = color;
  const left = color.x - width / 2;
  const right = color.x + width / 2;
  const bottom = color.y;
  const top = color.y + height;
  const recessDepth = .17;
  const facesSun = random.lit > .1;
  const wallShadow = facesSun && options ? overhangShadow(random, options) : [];
  const insetShadow = facesSun && options ? overhangShadow(random, options, recessDepth) : [];
  const shadeAtPoint = (x, y, z, w) => w > shadowExtent(y, z) ? shadeHouse(x) : x;
  const shadeInsetColor = value3 => shadeAtPoint(value3, insetShadow, color.x, bottom + height * .45);
  const insetInShade = bottom + height * .45 > shadowExtent(insetShadow, color.x);
  plasterLayer2.begin({
    color: shadeInsetColor(blendColors(trim, opening.wall, .35))
  });
  const addRevealQuad = (value3, value4, value5, value6, value7) => {
    const value8 = plasterLayer2.v(value3[0], value3[1], 0, value5, value6, .01, 0, 0, value7);
    plasterLayer2.v(value4[0], value4[1], 0, value5, value6, .01, 0, 0, value7);
    plasterLayer2.v(value4[0], value4[1], -recessDepth, value5, value6, .01, 0, 0, value7);
    plasterLayer2.v(value3[0], value3[1], -recessDepth, value5, value6, .01, 0, 0, value7);
    plasterLayer2.quad(value8, value8 + 1, value8 + 2, value8 + 3);
  };
  addRevealQuad([left, top], [left, bottom], 1, 0, .7);
  addRevealQuad([right, bottom], [right, top], -1, 0, 1);
  addRevealQuad([left, bottom], [right, bottom], 0, 1, 1);
  addRevealQuad([right, top], [left, top], 0, -1, .5);
  plasterLayer2.end();
  const lampColor = depth.pick(litWindows);
  const lampPhase = depth.next();
  const darkEdgeColor = newColor("#132c40");
  if (color.kind === "door") {
    facadeRect(plasterLayer2, left, bottom, right, top, -recessDepth + .03, light);
    const values = shadowProfile(insetShadow, left, bottom, right, top);
    if (values.length > 2) {
      plasterPatch(plasterLayer2, values, -recessDepth + .038, shadeHouse(light));
    }
    for (const [item, item2] of [[.1, .42], [.5, .9]]) {
      facadeRect(plasterLayer2, left + width * .16, bottom + height * item, right - width * .16, bottom + height * item2, -recessDepth + .045, shadeAtPoint(item2 > .8 ? darkWindows[0] : scaleColor(light, .8), insetShadow, color.x, bottom + height * (item + item2) / 2));
    }
    plasterLayer2.sphere(.03, {
      at: [right - .11, bottom + height * .46, -recessDepth + .07],
      color: "#f0d27a",
      sides: 6
    });
    if (facesSun) {
      facadeRect(plasterLayer2, left, top - recessDepth * random.dy, right, top, -recessDepth + .055, shadeHouse(light));
    }
    addLuminousPanel(court, [color.x, bottom + height * .7, -recessDepth + .06], width * .68, height * .4, lampColor, {
      k: .7,
      phase: lampPhase
    });
  } else if (color.kind === "shut") {
    facadeRect(plasterLayer2, left, bottom, right, top, -recessDepth + .04, shadeInsetColor(light));
    for (let index = 1; index < 8; index++) {
      facadeRect(plasterLayer2, left + .06, bottom + height * index / 8, right - .06, bottom + height * index / 8 + .035, -recessDepth + .05, shadeInsetColor(scaleColor(light, .62)));
    }
    facadeRect(plasterLayer2, color.x - .012, bottom, color.x + .012, top, -recessDepth + .055, shadeInsetColor(scaleColor(light, .45)));
    if (facesSun && !insetInShade) {
      facadeRect(plasterLayer2, left, top - recessDepth * random.dy, right, top, -recessDepth + .06, shadeHouse(light));
    }
  } else {
    if (color.kind === "open") {
      shadeWindow(plasterLayer2, house, color, blendColors("#7a5a48", opening.wall, .25));
    } else {
      court.std("gloss").plane(width, height, {
        at: [color.x, bottom + height / 2, -recessDepth],
        color: depth.pick(darkWindows),
        top: insetInShade ? "#43697f" : "#6fa3bd",
        seg: 9
      });
      if (depth.chance(.55)) {
        const value = shadeInsetColor(blendColors(depth.pick(["#f6efe0", "#f2c9b0", "#ffe39a", "#bfe0e6"]), "#8aa0ae", .35));
        facadeRect(plasterLayer2, left, bottom, left + width * .26, top, -recessDepth + .01, value);
        facadeRect(plasterLayer2, right - width * .26, bottom, right, top, -recessDepth + .01, value);
      }
      frameOpening(plasterLayer2, left, bottom, right, top, .055, -recessDepth + .05, shadeInsetColor(trim));
      facadeRect(plasterLayer2, color.x - .022, bottom, color.x + .022, top, -recessDepth + .05, shadeInsetColor(trim));
      if (height > .8) {
        facadeRect(plasterLayer2, left, bottom + height * .6, right, bottom + height * .6 + .04, -recessDepth + .05, shadeInsetColor(trim));
      }
      if (facesSun && !insetInShade) {
        facadeRect(plasterLayer2, left, top - recessDepth * random.dy, right, top, -recessDepth + .06, darkEdgeColor);
        if (random.dx > 0) {
          facadeRect(plasterLayer2, left, bottom, left + recessDepth * random.dx, top - recessDepth * random.dy, -recessDepth + .06, darkEdgeColor);
        }
      }
    }
    addLuminousPanel(court, [color.x, bottom + height / 2, -recessDepth + .075], width, height, lampColor, {
      k: depth.range(.75, 1.15),
      phase: lampPhase
    });
    if (house.lod === 0) {
      addLuminousSpot(court, [color.x, bottom + height / 2, .12], width * 2.6, lampColor, {
        k: .12,
        phase: lampPhase
      });
    }
  }
  if (house.lod === 0) {
    for (const [item3, item4, item5, item6] of [[color.x, top, top + .1, width + .24], [left - .06, bottom, top, .12], [right + .06, bottom, top, .12]]) {
      const minValue = Math.min(item5, Math.max(item4, shadowExtent(wallShadow, item3)));
      for (const [item7, item8, color2] of [[item4, minValue, trim], [minValue, item5, shadeHouse(trim)]]) {
        if (item8 - item7 > .01) {
          plasterLayer2.box(item6, item8 - item7, .05, {
            at: [item3, (item7 + item8) / 2, .025],
            color: color2,
            skip: "-z",
            seg: 9
          });
        }
      }
    }
  } else {
    frameOpening(plasterLayer2, left - .1, bottom - (color.kind === "door" ? 0 : .1), right + .1, top + .1, .1, .02, shadeAtPoint(trim, wallShadow, color.x, bottom + height / 2));
  }
  if (color.kind !== "door") {
    plasterLayer2.box(width + .34, .07, .16, {
      at: [color.x, bottom - .035, .08],
      color: shadeAtPoint(trim, wallShadow, color.x, bottom),
      skip: "-z",
      seg: 9
    });
    if (shadowExtent(wallShadow, color.x) > bottom - .2) {
      shadeBalcony(plasterLayer2, random, opening, {
        x0: left - .17,
        x1: right + .17,
        y: bottom - .07,
        out: .16
      });
    }
    if (color.kind === "sash" && depth.chance(.4)) {
      for (const item9 of [-1, 1]) {
        const value2 = color.x + item9 * (width / 2 + .13 + width * .25);
        if (!(Math.abs(value2) + width * .25 > house.w / 2)) {
          plasterLayer2.box(width * .5, height + .04, .05, {
            at: [value2, bottom + height / 2, .035],
            color: shadeAtPoint(light, wallShadow, value2, bottom + height / 2),
            skip: "-z",
            seg: 9
          });
          for (let index2 = 1; index2 < 7; index2++) {
            facadeRect(plasterLayer2, value2 - width * .19, bottom + height * index2 / 7 - .02, value2 + width * .19, bottom + height * index2 / 7 + .02, .066, shadeAtPoint(scaleColor(light, .62), wallShadow, value2, bottom + height / 2));
          }
        }
      }
    }
    if (house.lod === 0 && color.kind !== "open" && depth.chance(.55)) {
      plasterLayer2.box(width * .9, .17, .2, {
        at: [color.x, bottom + .08, .12],
        color: shadeAtPoint(depth.pick(["#b9583a", "#1f6f9c", "#e9a52a"]), wallShadow, color.x, bottom),
        skip: "-z",
        bevel: .015,
        seg: 9
      });
      hangingLeaves(court, [color.x, bottom + .24, .13], [width * .46, .17, .14], {
        n: 24,
        bloom: depth.pick(flowerColors),
        amount: .5
      });
    }
  }
}
// Shift the door one column with wraparound if its first position is reserved, then lay out taller openings on balcony floors and keep designated spectator windows open on other floors.
function openingsForFloor(house, floor) {
  const columnCount = windowColumns(house);
  const isSpectatorWindow = (first, second) => !!house.windows?.some(value3 => value3[0] === first && value3[1] === second);
  let doorColumn = floor.int(columnCount);
  if (isSpectatorWindow(0, doorColumn)) {
    doorColumn = (doorColumn + 1) % columnCount;
  }
  const windowWidth = Math.min(.92, (house.w - .5) / columnCount * .66);
  const openings = [];
  for (let floor2 = 0; floor2 < house.floors; floor2++) {
    for (let index = 0; index < columnCount; index++) {
      const value = windowCenter(house, index);
      const value2 = floor2 * storyHeight;
      if (floor2 === 0 && index === doorColumn) {
        openings.push({
          x: value,
          y: .02,
          w: .92,
          h: 2.08,
          kind: "door",
          floor: floor2
        });
      } else {
        if (house.balcony?.includes(floor2)) {
          openings.push({
            x: value,
            y: value2 + .06,
            w: windowWidth + .05,
            h: 2.02,
            kind: floor.chance(.3) ? "open" : "sash",
            floor: floor2
          });
        } else {
          openings.push({
            x: value,
            y: value2 + spectatorStep,
            w: windowWidth,
            h: floor.pick([1.12, 1.2, 1.28]),
            kind: isSpectatorWindow(floor2, index) ? "open" : floor.chance(.16) ? "shut" : "sash",
            floor: floor2
          });
        }
      }
    }
  }
  return openings;
}
// Seed each house independently, tint its finishes with distance haze and build either a simplified facade at detail level 2 or recessed openings and balconies before adding the roof.
function populateHouse(court, house) {
  const houseRng = new SeededRandom(house.seed);
  const applyHaze = value => blendColors(value, wallHaze, house.haze);
  const wallColor = applyHaze(varyColor(house.wall, houseRng, .006, .03, .015));
  const trimColor = applyHaze(house.trim);
  const accentColor = applyHaze(house.accent);
  const {
    w: width,
    d: depth
  } = house;
  const wallHeight = house.floors * storyHeight;
  const plasterLayer2 = plasterLayer(court);
  court.b.group({
    at: house.at,
    ry: house.ry,
    scale: house.s
  }, () => {
    const value = sunProjection(house.ry);
    let options = {
      w: width,
      wall: wallColor,
      holes: []
    };
    if (house.lod === 2) {
      buildHouseWalls(court, house, options, trimColor, accentColor, applyHaze, houseRng);
    } else {
      const holes = openingsForFloor(house, houseRng);
      cutFacade(plasterLayer2, width, wallHeight, holes, wallColor, .12);
      plasterLayer2.box(width, 3, depth, {
        at: [0, -1.5, -depth / 2],
        color: applyHaze(blendColors(wallColor, "#8a7a6a", .6)),
        skip: "+y-y-z",
        seg: 9
      });
      const foot = houseRng.chance(.6) ? applyHaze(houseRng.pick([house.accent, house.trim, "#c9583c", "#2a6f94"])) : undefined;
      if (foot) {
        addThresholds(court, house, holes, foot);
      }
      options = {
        w: width,
        wall: wallColor,
        holes,
        foot
      };
      const value2 = houseBounds(house);
      for (const item of value2) {
        shadeBalcony(plasterLayer2, value, options, item);
      }
      for (const hole of holes) {
        drawOpening(court, house, options, hole, trimColor, accentColor, value, houseRng, value2.find(item4 => item4.y > hole.y + hole.h - .1 && item4.y < hole.y + hole.h + 1.2));
      }
      for (const item2 of [1, -1]) {
        const ry = item2 * (Math.PI / 2);
        const value3 = sunProjection(house.ry + ry);
        court.b.group({
          at: [item2 * width / 2, 0, -depth / 2],
          ry
        }, () => {
          const holes2 = [];
          for (let floor = 0; floor < house.floors; floor++) {
            if (houseRng.chance(.75)) {
              holes2.push({
                x: houseRng.range(-depth * .3, depth * .3),
                y: floor * storyHeight + spectatorStep,
                w: .8,
                h: 1.1,
                kind: houseRng.chance(.3) ? "shut" : "sash",
                floor
              });
            }
          }
          cutFacade(plasterLayer2, depth, wallHeight, holes2, wallColor, .12);
          for (const item4 of holes2) {
            drawOpening(court, {
              ...house,
              w: depth,
              lod: 1
            }, {
              w: depth,
              wall: wallColor,
              holes: holes2
            }, item4, trimColor, accentColor, value3, houseRng);
          }
        });
      }
      for (const item3 of house.balcony ?? []) {
        if (item3 < house.floors) {
          buildBalcony(court, house, item3, trimColor, accentColor, houseRng);
        }
      }
      if (house.shade) {
        addAwning(court, {
          at: [0, 2.42, .02],
          w: width * .94,
          d: 1.15,
          drop: .42,
          colors: [applyHaze(house.shade[0]), applyHaze(house.shade[1])],
          stripes: 9,
          scallop: true
        });
      }
      if (house.lod === 0) {
        addRoofTrim(court, house, house.pale ? wallColor : trimColor, accentColor);
        court.std("metal").pipe([width * .44, .04, .05], [width * .44, wallHeight, .05], .035, {
          color: applyHaze("#e8e2d4"),
          sides: 6,
          cap: false
        });
        plasterLayer2.box(.34, .44, .12, {
          at: [-width * .42, 1.35, .06],
          color: applyHaze("#d9dcd6"),
          skip: "-z",
          bevel: .02
        });
      }
    }
    buildRoofTiles(court, house, options, trimColor, applyHaze, value, houseRng);
  });
}
function addRoofTrim(court, house, color, trim) {
  const value = plasterLayer(court);
  const value2 = house.floors * storyHeight + .5;
  const value3 = house.seed % 3;
  const rounded = Math.round(house.w / (value3 === 2 ? .42 : .62));
  for (let index = 0; index < rounded; index++) {
    const value4 = ((index + .5) / rounded - .5) * (house.w - .3);
    const ratio = (house.w - .3) / rounded / 2;
    if (value3 === 0) {
      plasterPatch(value, [[value4, value2 - .3], [value4 + ratio * .78, value2 + .06], [value4, value2 + .27], [value4 - ratio * .78, value2 + .06]], .012, index % 2 ? trim : color);
      plasterPatch(value, [[value4, value2 - .12], [value4 + ratio * .34, value2 + .06], [value4, value2 + .14], [value4 - ratio * .34, value2 + .06]], .018, index % 2 ? color : trim);
    } else if (value3 === 1) {
      const apply = value5 => Array.from({
        length: 9
      }, (first, second) => [value4 + Math.cos(second / 8 * Math.PI) * value5, value2 - .2 + Math.sin(second / 8 * Math.PI) * value5]);
      plasterPatch(value, apply(ratio * .98), .012, index % 2 ? trim : color);
      plasterPatch(value, apply(ratio * .5), .018, index % 2 ? color : trim);
    } else {
      plasterPatch(value, [[value4 - ratio * .96, value2 + .26], [value4, value2 - .26], [value4 + ratio * .96, value2 + .26]], .012, index % 2 ? trim : color);
    }
  }
}
function addThresholds(court, house, openings, color) {
  const value = plasterLayer(court);
  const items = openings.filter(item3 => item3.kind === "door").map(point => [point.x - point.w / 2 - .1, point.x + point.w / 2 + .1]);
  let ratio = -house.w / 2;
  for (const [item, item2] of [...items, [house.w / 2, house.w / 2]]) {
    if (item > ratio + .05) {
      facadeRect(value, ratio, 0, item, sillHeight - .05, .008, color);
      facadeRect(value, ratio, sillHeight - .05, item, sillHeight, .01, scaleColor(color, 1.35));
    }
    ratio = item2;
  }
}
function buildBalcony(court, house, floor, color, trim, options) {
  const value = plasterLayer(court);
  const value2 = court.std("metal");
  const value3 = floor * storyHeight;
  const value4 = house.w * .94;
  const balconyDepth2 = balconyDepth;
  value.box(value4, .14, balconyDepth2, {
    at: [0, value3 - .05, balconyDepth2 / 2],
    color,
    bevel: .02,
    skip: "-z",
    seg: 2
  });
  const value5 = -value4 / 2 + .04;
  const value6 = value4 / 2 - .04;
  const value7 = balconyDepth2 - .05;
  const color2 = blendColors(trim, "#1b2c3a", .25);
  const items = [[[value5, .02], [value5, value7]], [[value5, value7], [value6, value7]], [[value6, value7], [value6, .02]]];
  for (const [item, item2] of items) {
    value2.beam([item[0], value3 + 1, item[1]], [item2[0], value3 + 1, item2[1]], .06, .05, {
      color: color2,
      seg: 9
    });
    value2.beam([item[0], value3 + .12, item[1]], [item2[0], value3 + .12, item2[1]], .03, .03, {
      color: color2,
      seg: 9
    });
    const rounded = Math.round(Math.hypot(item2[0] - item[0], item2[1] - item[1]) / (house.lod === 0 ? .13 : .24));
    for (let index = 0; index <= rounded; index++) {
      value2.box(.022, .9, .022, {
        at: [item[0] + (item2[0] - item[0]) * index / rounded, value3 + .55, item[1] + (item2[1] - item[1]) * index / rounded],
        color: color2,
        skip: "+y-y-z",
        seg: 9
      });
    }
  }
  const value8 = house.lod === 0 ? Math.round(value4 / 1.15) : 1;
  const color3 = options.pick(["#b9583a", "#f3ead2", "#1f6f9c"]);
  for (let index2 = 0; index2 < value8; index2++) {
    const value9 = ((index2 + .5) / value8 - .5) * value4 * .94 + options.range(-.1, .1);
    value.box(.7, .18, .2, {
      at: [value9, value3 + .88, value7 + .14],
      color: color3,
      bevel: .015,
      seg: 9
    });
    hangingLeaves(court, [value9, value3 + 1.02, value7 + .15], [.37, .15, .17], {
      n: house.lod === 0 ? 34 : 16,
      bloom: options.pick(flowerColors),
      amount: .45,
      trail: .42
    });
  }
  addLuminousLine(court, [[value5, value3 + 1.04, value7 + .05], [value6, value3 + 1.04, value7 + .05]], .05, .8);
}
function buildHouseWalls(court, house, palette, openings, light, trim, options) {
  const value = plasterLayer(court);
  const value2 = house.floors * storyHeight;
  const {
    w: house2,
    d: house3
  } = house;
  value.box(house2, value2 + 3, house3, {
    at: [0, value2 / 2 - 1.5, -house3 / 2],
    color: palette.wall,
    skip: "+y-y-z",
    seg: 6
  });
  const value3 = trim("#2a4f6a");
  const value4 = trim("#13293a");
  const value5 = windowColumns(house);
  const value6 = options.int(value5);
  const value7 = sunProjection(house.ry);
  const apply = (value9, value10, value11, value12, value13) => {
    facadeRect(value, value9 - value11 / 2 - .09, value10 - .09, value9 + value11 / 2 + .09, value10 + value12 + .09, .02, openings);
    facadeRect(value, value9 - value11 / 2, value10, value9 + value11 / 2, value10 + value12, .045, value3);
    if (value13 > .1) {
      facadeRect(value, value9 - value11 / 2, value10 + value12 * .72, value9 + value11 / 2, value10 + value12, .06, value4);
    }
    addLuminousPanel(court, [value9, value10 + value12 / 2, .075], value11, value12, options.pick(litWindows), {
      k: options.range(.7, 1.1) * (1 - house.haze * .5),
      phase: options.next()
    });
  };
  for (let index = 0; index < house.floors; index++) {
    for (let index2 = 0; index2 < value5; index2++) {
      const value8 = windowCenter(house, index2);
      if (index === 0 && index2 === value6) {
        facadeRect(value, value8 - .55, 0, value8 + .55, 2.15, .02, openings);
        facadeRect(value, value8 - .45, 0, value8 + .45, 2.05, .045, light);
        continue;
      }
      if (!options.chance(.12)) {
        apply(value8, index * storyHeight + .95, .86, 1.15, value7.lit);
      }
    }
  }
  if (house.balcony && house.floors > 1) {
    value.box(house2 * .9, .95, .75, {
      at: [0, storyHeight + .4, .38],
      color: options.chance(.5) ? openings : light,
      skip: "-z-y",
      seg: 9
    });
    shadeBalcony(value, value7, palette, {
      x0: -house2 * .45,
      x1: house2 * .45,
      y: storyHeight - .08,
      out: .75
    });
  }
  for (const item of [1, -1]) {
    court.b.group({
      at: [item * house2 / 2, 0, -house3 / 2],
      ry: item * (Math.PI / 2)
    }, () => {
      const {
        lit
      } = sunProjection(house.ry + item * (Math.PI / 2));
      for (let index3 = 0; index3 < house.floors; index3++) {
        if (options.chance(.6)) {
          apply(options.range(-house3 * .28, house3 * .28), index3 * storyHeight + 1, .8, 1.05, lit);
        }
      }
    });
  }
}
function buildRoofTiles(court, house, palette, openings, light, trim, options) {
  const value = plasterLayer(court);
  const {
    wall
  } = palette;
  const value2 = house.floors * storyHeight;
  const {
    w: house2,
    d: house3
  } = house;
  const matches = house.lod < 2;
  if (house.roof === "tile") {
    const value3 = court.b.layer("tiles", () => court.surface({
      roughness: .86,
      paint: .4,
      pattern: {
        kind: "shingle",
        size: [.3, .42],
        gapColor: "#6a2a1c",
        vary: .22,
        uv: true
      }
    }), {
      uv: true,
      cast: true
    });
    const value4 = .32;
    const minValue = Math.min(1.35, house3 * .26);
    const color = light(varyColor("#cf6a3e", options, .012, .05, .03));
    const value5 = value2 - value4 * (minValue / (house3 / 2));
    const value6 = house2 / 2 + .22;
    value3.patch([-value6, value5, value4], [value6, value5, value4], [value6, value2 + minValue, -house3 / 2], [-value6, value2 + minValue, -house3 / 2], {
      color,
      seg: 3
    });
    value3.patch([value6, value5, -house3 - value4], [-value6, value5, -house3 - value4], [-value6, value2 + minValue, -house3 / 2], [value6, value2 + minValue, -house3 / 2], {
      color,
      seg: 3
    });
    for (const item of [1, -1]) {
      court.b.group({
        at: [item * house2 / 2, value2, -house3 / 2],
        ry: item * (Math.PI / 2)
      }, () => plasterPatch(value, [[-house3 / 2, 0], [house3 / 2, 0], [0, minValue]], 0, wall));
    }
    value.box(2 * value6, .12, .06, {
      at: [0, value5 - .03, value4],
      color: openings,
      seg: 6
    });
    value.beam([-value6, value2 + minValue + .03, -house3 / 2], [value6, value2 + minValue + .03, -house3 / 2], .2, .12, {
      color: scaleColor(color, .85),
      seg: 6
    });
    shadeBalcony(value, trim, palette, {
      x0: -house2 / 2,
      x1: house2 / 2,
      y: value2,
      out: value4 + .06
    });
    if (options.chance(.6)) {
      addLuminousLine(court, [[-house2 / 2, value5 + .04, value4 + .06], [house2 / 2, value5 + .04, value4 + .06]], .12, 1);
    }
    return;
  }
  const value7 = house.roof === "terrace" ? .98 : .22;
  const value8 = .13;
  const color2 = house.pale ?? options.chance(.35) ? openings : wall;
  value.plane(house2 - .05, house3 - .05, {
    at: [0, value2, -house3 / 2],
    rot: [-Math.PI / 2, 0, 0],
    color: light(options.pick(["#c98a68", "#b9b2a6", "#c9a27e", "#a8b4b8"])),
    seg: 3
  });
  const apply = (x, y, z, w) => {
    value.box(x, value7, y, {
      at: [z, value2 + value7 / 2, w],
      color: color2,
      skip: "-y",
      seg: 3
    });
    value.box(x + .09, .07, y + .09, {
      at: [z, value2 + value7 + .035, w],
      color: openings,
      seg: 9,
      skip: "-y"
    });
  };
  apply(house2, value8, 0, -value8 / 2);
  if (matches) {
    apply(house2, value8, 0, -house3 + value8 / 2);
  }
  apply(value8, house3 - 2 * value8, -house2 / 2 + value8 / 2, -house3 / 2);
  apply(value8, house3 - 2 * value8, house2 / 2 - value8 / 2, -house3 / 2);
  value.box(house2 + .1, .1, .09, {
    at: [0, value2, .045],
    color: openings,
    skip: "-z",
    seg: 9
  });
  shadeBalcony(value, trim, palette, {
    x0: -house2 / 2,
    x1: house2 / 2,
    y: value2 - .05,
    out: .09
  });
  const matches2 = house.lod === 2;
  if (options.chance(house.lod === 0 ? 1 : .6)) {
    addLuminousLine(court, [[-house2 / 2, value2 + value7 + .05, .05], [house2 / 2, value2 + value7 + .05, .05]], matches2 ? .12 : .07, matches2 ? 1.05 : 1.1);
  }
  if (house.tank) {
    const value9 = options.sign() * house2 * .27;
    const value10 = -house3 * options.range(.4, .6);
    const color3 = light(house.lod === 0 || options.chance(.85) ? "#1f7fc4" : "#e9e4d6");
    const value11 = 1.15;
    value.box(1.2, value11, 1.1, {
      at: [value9, value2 + value11 / 2, value10],
      color: scaleColor(wall, 1.12),
      skip: "+y-y",
      seg: 9
    });
    value.box(1.36, .08, 1.26, {
      at: [value9, value2 + value11 + .04, value10],
      color: openings,
      seg: 9
    });
    if (matches) {
      value.lathe([[.5, 0], [.55, .06], [.56, .36], [.53, .4], [.56, .44], [.56, .76], [.5, .88], [.2, .95], [.2, 1.02], [0, 1.03]], {
        at: [value9, value2 + value11 + .08, value10],
        color: color3,
        sides: 14
      });
    } else {
      value.cyl(.62, .58, 1, {
        at: [value9, value2 + value11 + .08, value10],
        color: color3,
        sides: 9,
        cap: "top"
      });
    }
  }
  if (house.roof === "terrace") {
    if (house.wash && house.s > .5 && (addLaundry(court, {
      from: [-house2 * .46, value2 + 1.95, -house3 * .72],
      to: [house2 * .46, value2 + 1.95, -house3 * .72],
      sag: .16,
      n: Math.max(3, Math.round(house2 * .9)),
      colors: ["#f6efe0", "#f2603f", "#1fa0e2", "#ffd02c", "#f27aa0", "#9fdcc0"].map(light)
    }), matches)) {
      for (const item2 of [-1, 1]) {
        court.std("metal").pipe([item2 * house2 * .46, value2, -house3 * .72], [item2 * house2 * .46, value2 + 2, -house3 * .72], .025, {
          color: light("#d9d2c4"),
          sides: 5
        });
      }
    }
    if (matches) {
      for (let index = 0; index < 2; index++) {
        addFlowerpot(court, [options.range(-house2 * .4, house2 * .4), value2, -options.range(1, 1.6)], options, light);
      }
    } else {
      if (options.chance(.5)) {
        hangingLeaves(court, [options.range(-house2 * .35, house2 * .35), value2 + value7, -.3], [.7, .45, .45], {
          n: 14,
          colors: ["#4f9440", "#6fae4c"].map(light),
          bloom: options.chance(.5) ? light(options.pick(flowerColors)) : undefined
        });
      }
    }
  }
  if (matches || options.chance(.3)) {
    const value12 = options.range(-house2 * .3, house2 * .3);
    court.std("metal").pipe([value12, value2, -house3 * .6], [value12, value2 + 2.3, -house3 * .6], .02, {
      color: light("#8a949c"),
      sides: 4,
      cap: false
    });
    for (const [item3, item4] of [[2.2, .9], [1.95, .7], [1.7, .5]]) {
      court.std("metal").box(item4, .025, .025, {
        at: [value12, value2 + item3, -house3 * .6],
        color: light("#8a949c"),
        seg: 9
      });
    }
  }
}
const hillsideLayer = court => court.b.layer("land", () => driftingShader(court.surface({
  roughness: 1,
  paint: .35
})), {
  cast: false
});
const hillsideHaze = "#a4cfea";
// Tessellate a denser grid near the court, tint vertices in row order, estimate normals from height samples 0.7 m to either side and skip quads wholly inside the court cutout.
function buildHouses(court) {
  const landLayer = hillsideLayer(court);
  const columnXCoordinates = [];
  for (let index = -78; index <= 78; index += Math.abs(index) < 34 ? 2.6 : 5.5) {
    columnXCoordinates.push(index);
  }
  const rowZCoordinates = [];
  for (let index2 = 44; index2 >= -78; index2 -= index2 > -46 && index2 < 20 ? 2.4 : 5) {
    rowZCoordinates.push(index2);
  }
  rowZCoordinates[rowZCoordinates.findIndex(item => item < -9)] = -10.6;
  const lightGrass = newColor("#7aa648").clone();
  const darkGrass = newColor("#4a8040").clone();
  const earthColor = newColor("#cf9a68").clone();
  const isInsideCourtCutout = (first, second) => Math.abs(first) < 20.5 && second > -10.5 && second < 12;
  const vertexColor = new Color();
  landLayer.begin({
    color: "#ffffff"
  });
  const firstVertex = landLayer.vertexCount;
  for (const rowZCoordinate of rowZCoordinates) {
    for (const columnXCoordinate of columnXCoordinates) {
      const value = terrainHeight(columnXCoordinate - .7, rowZCoordinate) - terrainHeight(columnXCoordinate + .7, rowZCoordinate);
      const value2 = terrainHeight(columnXCoordinate, rowZCoordinate - .7) - terrainHeight(columnXCoordinate, rowZCoordinate + .7);
      const distance = Math.hypot(value, 2 * .7, value2);
      const value3 = court.rng.next();
      vertexColor.copy(lightGrass).lerp(darkGrass, Math.min(1, value3 * .8 + Math.max(0, -rowZCoordinate - 30) * .015)).lerp(earthColor, Math.max(0, .5 - Math.abs(Math.abs(columnXCoordinate) - 17) * .06 + (value3 - .5) * .4) * (rowZCoordinate > -16 && rowZCoordinate < 12 ? 1 : .3));
      landLayer.tint(vertexColor, 1);
      landLayer.v(columnXCoordinate, isInsideCourtCutout(columnXCoordinate, rowZCoordinate) ? -.6 : terrainHeight(columnXCoordinate, rowZCoordinate), rowZCoordinate, value / distance, 2 * .7 / distance, value2 / distance);
    }
  }
  const columnCount = columnXCoordinates.length;
  for (let index3 = 0; index3 < rowZCoordinates.length - 1; index3++) {
    for (let index4 = 0; index4 < columnCount - 1; index4++) {
      if (isInsideCourtCutout(columnXCoordinates[index4], rowZCoordinates[index3]) && isInsideCourtCutout(columnXCoordinates[index4 + 1], rowZCoordinates[index3]) && isInsideCourtCutout(columnXCoordinates[index4], rowZCoordinates[index3 + 1]) && isInsideCourtCutout(columnXCoordinates[index4 + 1], rowZCoordinates[index3 + 1])) {
        continue;
      }
      const value4 = firstVertex + index4 + index3 * columnCount;
      landLayer.quad(value4, value4 + 1, value4 + columnCount + 1, value4 + columnCount);
    }
  }
  landLayer.end();
}
const gardenColors = ["#d6317f", "#ffd02c", "#e8453a", "#f6efe0", "#f27aa0"];
function addBeddingPlants(court, at, width, depth, height, flowers, random, scale) {
  const value = court.std("matte");
  court.b.group({
    at: [at, 0, width],
    ry: flowers
  }, () => {
    value.box(depth, random + .6, .18, {
      at: [0, random / 2 - .3, height / 2],
      color: scale,
      skip: "-y",
      seg: 1.6
    });
    value.box(depth + .08, .07, .26, {
      at: [0, random + .03, height / 2],
      color: "#f3ead2",
      skip: "-y"
    });
    value.box(depth, random + .5, height, {
      at: [0, random / 2 - .36, 0],
      color: "#8a6242",
      skip: "-y+z",
      seg: 1.6
    });
    const rounded = Math.round(depth / .85);
    for (let index = 0; index < rounded; index++) {
      const value2 = court.rng.range(.42, .62);
      hangingLeaves(court, [-depth / 2 + (index + .5) / rounded * depth, random + value2 * .55, court.rng.range(-.1, .25) * height], [value2 * 1.05, value2 * .8, value2 * .9], {
        n: 36,
        bloom: court.rng.pick(gardenColors),
        amount: court.rng.range(.25, .5)
      });
    }
  });
}
function addRoofGardens(court) {
  const seededRandom = new SeededRandom("gardens");
  for (const item of [1, -1]) {
    addBeddingPlants(court, item * 16.5, -9.6, 4.2, 1.1, item * -.16, .4, item > 0 ? "#1fa79b" : "#e9b03c");
    addBeddingPlants(court, item * 18.2, -11.4, 4.4, 1.3, item * -.3, 1, item > 0 ? "#e9b03c" : "#d9593f");
    addBeddingPlants(court, item * 19.8, -13.6, 4.4, 1.4, item * -.42, 1.7, item > 0 ? "#d9593f" : "#1fa79b");
  }
  addTropicalPlant(court, {
    at: [19.4, 1, -11.7],
    style: "paddle",
    h: 1.9,
    n: 8,
    leaf: .85
  });
  addTropicalPlant(court, {
    at: [-19.4, 1, -11.7],
    style: "paddle",
    h: 1.9,
    n: 8,
    leaf: .85
  });
  for (const item2 of [1, -1]) {
    addTree(court, {
      at: [item2 * 18.8, -.2, 12.4],
      h: 5.6,
      r: 2.5,
      style: "round",
      colors: ["#4d8f3a", "#6fae48", "#37733a"],
      bloom: item2 > 0 ? {
        color: "#ffc93a",
        amount: .3
      } : {
        color: "#f27aa0",
        amount: .35
      },
      leaf: .34,
      blobs: 6
    });
    addBeddingPlants(court, item2 * 16.9, 9.9, 3.4, 1.2, item2 * .12, .5, item2 > 0 ? "#e9b03c" : "#1fa79b");
    addBeddingPlants(court, item2 * 19.6, 10.4, 3.4, 1.4, item2 * .2, 1.1, item2 > 0 ? "#d9593f" : "#e9b03c");
    addTropicalPlant(court, {
      at: [item2 * 21.6, .6, 12.4],
      style: "paddle",
      h: 2.4,
      n: 8,
      leaf: 1.1
    });
  }
  for (let index = 0; index < 15; index++) {
    const value = -12.9 + index * 1.84;
    const value2 = seededRandom.range(.4, .52);
    hangingLeaves(court, [value, value2 * .5, 9.75 + seededRandom.gauss() * .1], [value2 * 1.7, value2 * .8, value2], {
      n: 28,
      bloom: seededRandom.pick(gardenColors),
      amount: seededRandom.range(.2, .5)
    });
  }
  addGrass(court, {
    at: [0, -.35, 13.4],
    w: 34,
    d: 1.6,
    n: 260,
    h: .42
  });
}
function addWoods(court) {
  const seededRandom = new SeededRandom("woods");
  const apply = (value10, value11, value12, value13, value14 = 21) => {
    const apply2 = value15 => blendColors(value15, hillsideHaze, value13);
    hangingLeaves(court, [value10, terrainHeight(value10, value11) + value12 * .62, value11], [value12, value12 * .86, value12], {
      n: value14,
      leaf: value12 * (value14 > 21 ? .34 : .44),
      colors: seededRandom.pick([["#3c7a38", "#5b9b40", "#6fae48"], ["#2f6b3a", "#478a44", "#5b9b40"], ["#5b9b40", "#86b84c", "#6fae48"]]).map(apply2),
      bloom: seededRandom.chance(.16) ? apply2(seededRandom.pick(["#ffc93a", "#e8508a", "#ee4a30"])) : undefined,
      amount: .5,
      sway: .2
    });
  };
  for (const item of [1, -1]) {
    for (let index = 0; index < 50; index++) {
      const value = seededRandom.range(-46, 20);
      const value2 = cityHalfWidth(value) + seededRandom.range(26.5, 40);
      apply(item * value2, value, seededRandom.range(1.7, 3), .16 + Math.max(0, -value - 10) * .004);
    }
  }
  for (let index2 = 0; index2 < 42; index2++) {
    const value3 = seededRandom.range(9, 30);
    const value4 = seededRandom.sign() * seededRandom.range(value3 < 14 ? 23.5 : 17, 41);
    apply(value4, value3, seededRandom.range(.8, 1.7), .04);
  }
  for (let index3 = 0; index3 < 48; index3++) {
    const value5 = seededRandom.sign();
    const value6 = seededRandom.range(-58, -17);
    const matches = value6 > -31;
    apply(value5 * seededRandom.range(12.6 - Math.max(0, -value6 - 30) * .18, cityHalfWidth(value6) - 2), value6, matches ? seededRandom.range(.55, 1) : seededRandom.range(.9, 1.7), .05 + Math.max(0, -value6 - 17) * .006, matches ? 46 : 21);
  }
  for (let index4 = 0; index4 < 26; index4++) {
    const value7 = seededRandom.range(-46, -16);
    const value8 = stepScale(value7);
    const value9 = seededRandom.sign() * (3.4 * value8 + seededRandom.next() ** .7 * 9.6 * value8);
    hangingLeaves(court, [value9, stairHeight(Math.max(value7, stairsFarZ)) + .6 * value8, value7 - 2.1 * value8], [.95 * value8, .9 * value8, .8 * value8], {
      n: 14,
      leaf: .68 * value8,
      colors: ["#3c7a38", "#5b9b40", "#79ad45"].map(item2 => blendColors(item2, hillsideHaze, .06 + (-value7 - 16) * .009)),
      sway: .25
    });
  }
}
function addFlanks(court) {
  const seededRandom = new SeededRandom("flanks");
  const apply = (x, y, z) => Math.min(terrainHeight(x - z * .9, y), terrainHeight(x + z * .9, y)) + z * .26;
  const apply2 = (x, y, z) => hillsideHouses.some(item6 => {
    const [items2, items3, items4, items5] = [x - item6.at[0], y - item6.at[2], Math.sin(item6.ry), Math.cos(item6.ry)];
    const value5 = -(items2 * items4 + items3 * items5);
    return Math.abs(items2 * items5 - items3 * items4) < item6.w / 2 * item6.s + z && value5 > -z && value5 < item6.d * item6.s + z;
  });
  for (const item of [1, -1]) {
    for (let index = 0; index < 16; index++) {
      const value = -15.4 - index * .86 - seededRandom.next() * .6;
      const value2 = item * (slopeBorder(value) + index * .618 % 1 * 3.9 - .2);
      const value3 = seededRandom.range(.5, .92);
      if (apply2(value2, value, value3 * .5)) {
        continue;
      }
      const value4 = .05 + (-value - 15) * .007;
      hangingLeaves(court, [value2, apply(value2, value, value3), value], [value3 * 1.15, value3 * .95, value3], {
        n: 21,
        leaf: value3 * .48,
        colors: ["#3c7a38", "#5b9b40", "#79ad45"].map(item6 => blendColors(item6, hillsideHaze, value4)),
        bloom: seededRandom.chance(.55) ? blendColors(seededRandom.pick(gardenColors), hillsideHaze, value4) : undefined,
        amount: .4,
        sway: .25
      });
    }
  }
  const items = [[21.3, 15.7, .95], [20.5, 15.3, .62], [20.7, 16.5, .7], [22.5, 14.5, .8], [23.9, 17.2, 1.15], [23, 17.8, .8]];
  const apply3 = (first, second) => items.every(([item6, item7, item8]) => Math.hypot(Math.abs(first) - item6, second - item7) > item8 * .88);
  for (const item2 of [1, -1]) {
    for (const [item3, item4, item5] of items) {
      vineLeaves(court, item2 * item3, item4, item5, terrainHeight, apply3);
      hangingLeaves(court, [item2 * item3, apply(item3, item4, item5), item4], [item5 * 1.2, item5 * 1.05, item5 * 1.1], {
        n: 20,
        leaf: item5 * .46,
        colors: ["#4c8f3c", "#66a945", "#86b84c"],
        bloom: seededRandom.chance(.75) ? gardenColors[item2 > 0 ? 1 : 4] : undefined,
        amount: .45,
        sway: .25
      });
    }
  }
}
function buildHillside(court) {
  const value = court.std("matte");
  const value2 = stairHeight(stairsFarZ);
  court.b.group({
    at: [0, value2, stairsFarZ - 2.6],
    scale: .62
  }, () => {
    const color = blendColors("#f7f2e4", hillsideHaze, .16);
    value.cyl(3.3, 3.1, 1.2, {
      at: [0, -.9, 0],
      color,
      sides: 20
    });
    value.cyl(3.45, 3.45, .12, {
      at: [0, .3, 0],
      color: blendColors(morroPalette.sun, hillsideHaze, .1),
      sides: 20
    });
    for (let index = 0; index < 8; index++) {
      const value3 = (index + .5) / 8 * Math.PI * 2;
      value.cyl(.17, .15, 2.5, {
        at: [Math.sin(value3) * 2.5, .4, Math.cos(value3) * 2.5],
        color,
        sides: 8
      });
    }
    value.cyl(3, 3, .3, {
      at: [0, 2.86, 0],
      color,
      sides: 20
    });
    value.lathe([[3.25, 3.1], [2.4, 3.75], [1.3, 4.5], [.35, 5.3], [.16, 5.6], [.05, 6.2], [0, 6.25]], {
      color: blendColors(morroPalette.coral, hillsideHaze, .12),
      sides: 20
    });
    addLuminousLine(court, Array.from({
      length: 13
    }, (first, second) => {
      const value4 = -1.5 + second / 12 * 3;
      return [Math.sin(value4) * 3.1, 3.02, Math.cos(value4) * 3.1];
    }), .16, 1.1);
    addLuminousLine(court, [[-3.1, 3.2, .4], [-1.2, 4.6, .4], [0, 6.1, .4], [1.2, 4.6, .4], [3.1, 3.2, .4]], .14, 1.1);
    addLuminousPanel(court, [0, 1.8, 0], 4, 1.7, "#ffbe70", {
      k: .8,
      phase: .6
    });
  });
}
function formHill(court, center, radius, height, color, seed) {
  const value = hillsideLayer(court);
  const seededRandom = new SeededRandom(`hill ${center[0]}`);
  const apply = (first, second) => {
    const minValue = Math.min(1, Math.hypot(first, second) / radius);
    return height * (1 - minValue * minValue) ** 1.35 * (.86 + .14 * Math.sin(first * .22 + 1) * Math.cos(second * .19));
  };
  const apply2 = value17 => blendColors(value17, hillsideHaze, seed);
  const value2 = 9;
  const value3 = 26;
  value.begin({
    color: "#ffffff",
    at: center
  });
  const vertexCount = value.vertexCount;
  const color2 = new Color();
  for (let index = 0; index <= value2; index++) {
    for (let index2 = 0; index2 <= value3; index2++) {
      const value4 = index2 / value3 * Math.PI * 2;
      const value5 = Math.sin(value4) * (index / value2) * radius;
      const value6 = Math.cos(value4) * (index / value2) * radius;
      const value7 = .8;
      const value8 = apply(value5 - value7, value6) - apply(value5 + value7, value6);
      const value9 = apply(value5, value6 - value7) - apply(value5, value6 + value7);
      const distance = Math.hypot(value8, 2 * value7, value9);
      color2.copy(apply2(seededRandom.pick(["#5c9a48", "#4a8644", "#6ea84e"])));
      value.tint(color2, 1);
      value.v(value5, apply(value5, value6) - .4, value6, value8 / distance, 2 * value7 / distance, value9 / distance);
    }
  }
  for (let index3 = 0; index3 < value2; index3++) {
    for (let index4 = 0; index4 < value3; index4++) {
      const value10 = vertexCount + index4 + index3 * (value3 + 1);
      value.quad(value10, value10 + value3 + 1, value10 + value3 + 2, value10 + 1);
    }
  }
  value.end();
  const items = ["#f4b22e", "#ea6446", "#f5dcae", "#e87f97", "#f4efe2", "#3b9fc4", "#8fcdb0", "#f7cf5e", "#cf523c"];
  for (let index5 = 0; index5 < color; index5++) {
    const value11 = seededRandom.range(-1.35, 1.35) - Math.atan2(center[0], -center[2]) * .6;
    const value12 = Math.sqrt(seededRandom.next()) * .82 * radius;
    const value13 = Math.sin(value11) * value12;
    const value14 = Math.cos(value11) * value12;
    const value15 = seededRandom.range(1.5, 2.6);
    const value16 = seededRandom.range(1.5, 3);
    const at = [center[0] + value13, center[1] + apply(value13, value14) - .6, center[2] + value14];
    court.b.group({
      at,
      ry: value11 * .5
    }, () => {
      const color3 = apply2(varyColor(seededRandom.pick(items), seededRandom, .01, .04, .03));
      value.box(value15, value16, value15, {
        at: [0, value16 / 2, 0],
        color: color3,
        skip: "-y-z",
        seg: 9
      });
      if (seededRandom.chance(.5)) {
        value.box(value15 * 1.06, .16, value15 * 1.06, {
          at: [0, value16, 0],
          color: apply2(seededRandom.pick(["#cf6a3e", "#f7f2e6"])),
          skip: "-y-z",
          seg: 9
        });
      }
      value.box(value15 * .22, .62, .05, {
        at: [-value15 * .2, value16 - .75, value15 / 2],
        color: apply2("#2f556e"),
        skip: "-y+y-z+x-x",
        seg: 9
      });
      value.box(value15 * .22, .62, .05, {
        at: [value15 * .22, value16 - .75, value15 / 2],
        color: apply2("#2f556e"),
        skip: "-y+y-z+x-x",
        seg: 9
      });
      if (seededRandom.chance(.45)) {
        addLuminousLine(court, [[-value15 * .53, value16 + .1, value15 * .53], [value15 * .53, value16 + .1, value15 * .53]], .17, .9);
      }
      if (seededRandom.chance(.7)) {
        addLuminousPanel(court, [seededRandom.sign() * value15 * .2, value16 - .75, value15 / 2 + .05], value15 * .3, .7, "#ffc070", {
          k: .8,
          phase: seededRandom.next()
        });
      }
    });
  }
}
function addHillSails(court) {
  const value = court.part({
    at: [0, 0, 0],
    cast: false,
    reflect: false
  }, () => {
    const value2 = court.b.layer("sails", () => court.surface({
      roughness: .8,
      paint: .15,
      translucent: .4
    }), {
      cast: false
    });
    for (const [item, item2, scale, ry, item3] of [[33, -78, 1, .5, morroPalette.coral], [47, -112, 1.1, .9, morroPalette.white], [21, -124, 1, .2, morroPalette.sun], [-37, -84, 1.05, -.6, morroPalette.sun], [-52, -118, 1.1, -.9, morroPalette.white], [-23, -130, 1, -.3, morroPalette.coral]]) {
      const value3 = -6.4 + (-56 - item2) / 180 * 8.3;
      court.b.group({
        at: [item, value3, item2],
        ry,
        scale
      }, () => {
        value2.prism([[-2.3, .75], [-1.7, 0], [1.6, 0], [2.6, .85]], .9, {
          at: [0, 0, 0],
          color: "#f7f4ea"
        });
        value2.box(4.2, .12, .96, {
          at: [.1, .62, 0],
          color: item3 === morroPalette.white ? "#1f7fc4" : item3,
          seg: 9
        });
        value2.cyl(.06, .04, 6, {
          at: [.2, .7, 0],
          color: "#d9c8a8",
          sides: 5
        });
        const apply = (items, color) => {
          value2.begin({
            color
          });
          const items2 = items.map(item4 => value2.v(item4[0], item4[1], item4[2], .2, .1, 1));
          value2.tri(items2[0], items2[1], items2[2]);
          value2.end();
        };
        apply([[.12, 1.3, 0], [.12, 6.5, 0], [-2.1, 1.3, .25]], item3);
        apply([[.34, 1.2, 0], [2.5, 1, .2], [.34, 5.6, 0]], "#fdfaf2");
      });
    }
  });
  court.onFrame(value2 => {
    value.position.x = Math.sin(value2.time * .021) * 7;
    value.position.y = Math.sin(value2.time * .9) * .05;
  });
}
const stairArtWidth = 400;
const stairArtHeight = hillsideSteps.length * 13.1;
const stairCanvasX = x => stairArtWidth / 2 + x * stairArtWidth / 2;
const stairCanvasY = y => stairArtHeight * (1 - y);
const kiteTop = [.03, .345];
const kiteRight = [.95, .246];
const kiteLeft = [-.95, .224];
const kiteBottom = [-.03, .062];
const kiteCrossbar = [0, .237];
const kiteTailPoint = progress => [kiteBottom[0] + Math.sin(progress * 7.4) * (.1 + .42 * progress), kiteBottom[1] * (1 - progress) - .003];
const kiteRows = 3;
const paintedKites = [[-.5, .49, .62, -.3, "#ffd02c", "#f2603f"], [.52, .555, .54, .35, "#f2789f", "#fff3d0"], [-.42, .655, .46, -.2, "#f6efe0", "#1fa79b"], [.36, .735, .38, .25, "#f2603f", "#ffd02c"]];
function paintKite(ctx, x, y, width, height, color) {
  const items = [[-.42, 0, .2], [-.2, -.1, .27], [.06, -.17, .32], [.3, -.05, .25], [.46, .02, .16]];
  for (const [item, item2, item3] of [[height, .05, 1], [color, 0, .94]]) {
    ctx.fillStyle = item;
    ctx.beginPath();
    for (const [item4, item5, item6] of items) {
      ctx.moveTo(x + (item4 + item6) * width, y + (item5 + item2) * width);
      ctx.arc(x + item4 * width, y + (item5 + item2) * width, item6 * width * item3, 0, 7);
    }
    ctx.rect(x - .5 * width, y + item2 * width, width * .98, .16 * width);
    ctx.fill();
  }
}
function paintStairSky(ctx) {
  const linearGradient = ctx.createLinearGradient(0, stairArtHeight, 0, 0);
  for (const [item, item2] of [[0, "#1a75b4"], [.12, "#2288cb"], [.34, "#35a2e0"], [.56, "#6cc6ee"], [.72, "#b4e6f4"], [.83, "#ffeeb4"], [1, "#ffcf4a"]]) {
    linearGradient.addColorStop(item, item2);
  }
  ctx.fillStyle = linearGradient;
  ctx.fillRect(0, 0, stairArtWidth, stairArtHeight);
  ctx.save();
  ctx.globalAlpha = .6;
  paintStarburst(ctx, stairCanvasX(0), stairCanvasY(.925), 560, 14, "#fff7d0", .12);
  ctx.restore();
  for (const [item3, item4] of [[138, "#fff8dc"], [108, "#ffb52e"], [74, "#ff8f2a"]]) {
    ctx.fillStyle = item4;
    ctx.beginPath();
    ctx.arc(stairCanvasX(0), stairCanvasY(.925), item3, 0, 7);
    ctx.fill();
  }
  ctx.lineCap = "round";
  for (let index = 0; index < 22; index++) {
    const value = .03 + index / 22 * .62;
    const value2 = stairCanvasX(Math.sin(index * 2.4) * .8);
    ctx.strokeStyle = index % 2 ? "rgba(255,255,255,.2)" : "rgba(10,88,150,.18)";
    ctx.lineWidth = 7 + index % 3 * 5;
    ctx.beginPath();
    ctx.moveTo(value2 - 90, stairCanvasY(value));
    ctx.quadraticCurveTo(value2, stairCanvasY(value) - 22, value2 + 110, stairCanvasY(value) - 4);
    ctx.stroke();
  }
  paintKite(ctx, stairCanvasX(.74), stairCanvasY(.425), 230, "#8fd2ec", "#ffffff");
  paintKite(ctx, stairCanvasX(-.8), stairCanvasY(.58), 240, "#9fdaee", "#ffffff");
  paintKite(ctx, stairCanvasX(.8), stairCanvasY(.655), 220, "#a9dfef", "#ffffff");
  paintKite(ctx, stairCanvasX(-.9), stairCanvasY(.405), 200, "#7cc6e8", "#f4fbff");
  paintKite(ctx, stairCanvasX(.92), stairCanvasY(.14), 190, "#2f97d4", "#62b9e6");
  paintKite(ctx, stairCanvasX(-.94), stairCanvasY(.105), 200, "#2a90ce", "#58b2e2");
}
const traceStairPath = (ctx, points) => {
  ctx.beginPath();
  points.forEach(([item, item2], index) => {
    if (index) {
      ctx.lineTo(stairCanvasX(item), stairCanvasY(item2));
    } else {
      ctx.moveTo(stairCanvasX(item), stairCanvasY(item2));
    }
  });
  ctx.closePath();
};
const lerpStairPoint = (from, to, t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
function paintKiteOutline(ctx) {
  const text = "#0f3049";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let index = 0; index <= 60; index++) {
    const [value, value2] = kiteTailPoint(index / 60);
    if (index) {
      ctx.lineTo(stairCanvasX(value), stairCanvasY(value2));
    } else {
      ctx.moveTo(stairCanvasX(value), stairCanvasY(value2));
    }
  }
  ctx.strokeStyle = text;
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.strokeStyle = "#fff3d0";
  ctx.lineWidth = 8;
  ctx.stroke();
  ["#ffd02c", "#f2603f", "#f6efe0", "#f2789f"].forEach((fillStyle, index2) => {
    const ratio = (index2 + .55) / kiteRows;
    const [value3, value4] = kiteTailPoint(ratio);
    const [value5, value6] = kiteTailPoint(ratio + .01);
    ctx.save();
    ctx.translate(stairCanvasX(value3), stairCanvasY(value4));
    ctx.rotate(Math.atan2(stairCanvasY(value6) - stairCanvasY(value4), stairCanvasX(value5) - stairCanvasX(value3)) - Math.PI / 2);
    for (const item5 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(item5 * 62, -30);
      ctx.lineTo(item5 * 62, 30);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.strokeStyle = text;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.restore();
  });
  const items = [[kiteTop, kiteRight, "#ffd02c", "#ff9a2e"], [kiteRight, kiteBottom, "#f2603f", "#c9402c"], [kiteBottom, kiteLeft, "#ffd02c", "#ffe88a"], [kiteLeft, kiteTop, "#f2603f", "#ffb7a0"]];
  for (const [item, item2, item3, item4] of items) {
    traceStairPath(ctx, [item, item2, kiteCrossbar]);
    ctx.fillStyle = item3;
    ctx.fill();
    traceStairPath(ctx, [lerpStairPoint(kiteCrossbar, item, .62), lerpStairPoint(kiteCrossbar, item2, .62), kiteCrossbar]);
    ctx.fillStyle = item4;
    ctx.fill();
    traceStairPath(ctx, [lerpStairPoint(kiteCrossbar, item, .24), lerpStairPoint(kiteCrossbar, item2, .24), kiteCrossbar]);
    ctx.fillStyle = text;
    ctx.fill();
  }
  ctx.strokeStyle = text;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(stairCanvasX(kiteTop[0]), stairCanvasY(kiteTop[1]));
  ctx.lineTo(stairCanvasX(kiteBottom[0]), stairCanvasY(kiteBottom[1]));
  ctx.moveTo(stairCanvasX(kiteLeft[0]), stairCanvasY(kiteLeft[1]));
  ctx.quadraticCurveTo(stairCanvasX(kiteCrossbar[0]), stairCanvasY(kiteCrossbar[1] + .012), stairCanvasX(kiteRight[0]), stairCanvasY(kiteRight[1]));
  ctx.stroke();
  traceStairPath(ctx, [kiteTop, kiteRight, kiteBottom, kiteLeft]);
  ctx.strokeStyle = "#fff8e4";
  ctx.lineWidth = 27;
  ctx.stroke();
}
function paintStairKites(ctx) {
  for (const [paintedKite, paintedKite2, paintedKite3, paintedKite4, paintedKite5, paintedKite6] of paintedKites) {
    ctx.save();
    ctx.translate(stairCanvasX(paintedKite), stairCanvasY(paintedKite2));
    ctx.rotate(paintedKite4);
    ctx.scale(paintedKite3, paintedKite3);
    ctx.strokeStyle = "#1d5b86";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.bezierCurveTo(50, 150, -50, 190, 6, 250);
    ctx.stroke();
    for (const item of [150, 205]) {
      for (const item2 of [-1, 1]) {
        ctx.fillStyle = paintedKite6;
        ctx.beginPath();
        ctx.moveTo(0, item);
        ctx.lineTo(item2 * 34, item - 18);
        ctx.lineTo(item2 * 34, item + 18);
        ctx.fill();
      }
    }
    const items = [[0, -112], [82, -24], [0, 100], [-82, -24]];
    items.forEach((item3, index) => {
      const item4 = items[(index + 1) % 4];
      ctx.fillStyle = index % 2 ? paintedKite6 : paintedKite5;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(...item3);
      ctx.lineTo(...item4);
      ctx.fill();
    });
    ctx.beginPath();
    items.forEach((item3, index) => {
      if (index) {
        ctx.lineTo(...item3);
      } else {
        ctx.moveTo(...item3);
      }
    });
    ctx.closePath();
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();
  }
}
const bleacherStep = {
  depth: .97,
  rise: .97 * stairGrade
};
const bleacherRows = 11;
function stairSpectators() {
  const items = [];
  for (const item of [1, -1]) {
    for (let index = 0; index < bleacherRows; index++) {
      if ((index * 7 + (item > 0 ? 2 : 5)) % 5 === 0) {
        continue;
      }
      const value = stairsNearZ - (index + .42) * bleacherStep.depth;
      const value2 = stepScale(value);
      const value3 = (index + 1) * bleacherStep.rise - .45;
      items.push({
        kind: "seat",
        a: [item * (stairRadius * value2 + .12), value3, value],
        b: [item * (stairClearance * value2 - .06), value3, value],
        spacing: .52,
        fill: .86,
        detail: index < 3 ? 1 : 2,
        look: [item * 1.5, 1.4, 2]
      });
    }
  }
  return items;
}
function stairRail(court, from, to, height, count, scale = 1) {
  const value = court.std("metal");
  const value2 = court.std("gloss");
  const items = [];
  for (let index = 0; index <= count; index++) {
    const ratio = index / count;
    items.push([from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio - 4 * height * ratio * (1 - ratio), from[2] + (to[2] - from[2]) * ratio]);
  }
  value.tube(items, .012 * scale, {
    sides: 4,
    color: "#2c3c46",
    cap: false
  });
  const items2 = ["#ffd9a0", "#ffc67a", "#ffe7c0"];
  for (let index2 = 1; index2 < count; index2++) {
    const item = items[index2];
    const value3 = items2[index2 % 3];
    value2.sphere(.055 * scale, {
      at: [item[0], item[1] - .08 * scale, item[2]],
      color: "#f3ead2",
      sides: 6
    });
    const phase = .5 + .5 * Math.sin(index2 * 1.7 + from[2]);
    addLuminousPanel(court, [item[0], item[1] - .08 * scale, item[2] + .06 * scale], .12 * scale, .12 * scale, value3, {
      k: 2.6,
      phase
    });
    addLuminousSpot(court, [item[0], item[1] - .08 * scale, item[2] + .07 * scale], .95 * scale, value3, {
      k: .4,
      phase
    });
  }
}
// Map successive strips of the quality-scaled mural onto each riser and tread, then add the side steps, rails, suspended lights and luminous outlines that follow the stair profile.
function buildMuralSteps(court) {
  const textureScale = court.quality.detail > 0 ? 1.92 : 1.28;
  const muralTexture = court.own(makeCanvasTexture(Math.round(stairArtWidth * textureScale), Math.round(stairArtHeight * textureScale), value15 => {
    value15.scale(textureScale, textureScale);
    paintStairSky(value15);
    paintStairKites(value15);
    paintKiteOutline(value15);
  }, {
    aniso: 8
  }));
  const stairsLayer = court.b.layer("stairs", () => driftingShader(court.surface({
    map: muralTexture,
    roughness: .88,
    paint: .25,
    baked: false,
    vertexColors: true
  })), {
    uv: true,
    cast: false,
    baked: false
  });
  const stepCount = hillsideSteps.length;
  hillsideSteps.forEach((point, index4) => {
    const value15 = stairRadius * point.s;
    const hillsideStep = hillsideSteps[index4 + 1];
    const value16 = stairRadius * (hillsideStep?.s ?? point.s);
    const value17 = hillsideStep ? hillsideStep.z : stairsFarZ;
    const [items, items2] = [index4 / stepCount, (index4 + 1) / stepCount];
    stairsLayer.begin({
      color: "#ffffff"
    });
    const value18 = stairsLayer.v(-value15, point.y - point.rise, point.z, 0, 0, 1, 0, items, 1.2);
    stairsLayer.v(value15, point.y - point.rise, point.z, 0, 0, 1, 1, items, 1.2);
    stairsLayer.v(value15, point.y, point.z, 0, 0, 1, 1, items2, 1.28);
    stairsLayer.v(-value15, point.y, point.z, 0, 0, 1, 0, items2, 1.28);
    stairsLayer.quad(value18, value18 + 1, value18 + 2, value18 + 3);
    const value19 = stairsLayer.v(-value15, point.y, point.z, 0, 1, 0, 0, items);
    stairsLayer.v(value15, point.y, point.z, 0, 1, 0, 1, items);
    stairsLayer.v(value16, point.y, value17, 0, 1, 0, 1, items2, .86);
    stairsLayer.v(-value16, point.y, value17, 0, 1, 0, 0, items2, .86);
    stairsLayer.quad(value19, value19 + 1, value19 + 2, value19 + 3);
    stairsLayer.end();
  });
  const matteLayer = court.std("matte");
  const sideStepsPerBank = Math.floor((stairsNearZ - stairsFarZ) / bleacherStep.depth);
  const riserColors = ["#e9b04c", "#e07a52", "#efe3c8"].map(item7 => newColor(item7).clone());
  for (const item of [1, -1]) {
    for (let index = 0; index < sideStepsPerBank; index++) {
      const value = stairsNearZ - index * bleacherStep.depth;
      const value2 = stepScale(value);
      const value3 = stairHeight(value) + bleacherStep.rise;
      const value4 = stairRadius * value2;
      const value5 = stairClearance * value2 + .05;
      const matches = index < bleacherRows;
      const value6 = bleacherStep.rise + .5;
      const value7 = item * ((value4 + value5) / 2);
      matteLayer.box(value5 - value4, value6, bleacherStep.depth + .02, {
        at: [value7, value3 - value6 / 2, value - bleacherStep.depth / 2],
        color: matches ? scaleColor("#e8dcc2", .96 + index % 2 * .06) : "#d9c8a8",
        skip: "-y-z",
        seg: 9
      });
      if (matches) {
        matteLayer.box(value5 - value4 - .06, bleacherStep.rise - .1, .02, {
          at: [value7, value3 - bleacherStep.rise / 2 - .02, value + .01],
          color: riserColors[(index + (item > 0 ? 0 : 1)) % 3],
          skip: "-z",
          seg: 9
        });
      }
      if ((!matches || index === 5) && index % 2 === 0) {
        hangingLeaves(court, [value7, value3 + .26 * value2, value - .5], [.62 * value2, .46 * value2, .5], {
          n: index < 20 ? 32 : 16,
          colors: ["#4d9440", "#6fae48", "#3d8240"],
          bloom: ["#d6317f", "#ffd02c", "#e8453a", "#f6efe0"][(index >> 1) % 4],
          amount: index % 4 === 0 ? .42 : .12
        });
      }
    }
  }
  for (const item2 of [1, -1]) {
    for (let index2 = 0; index2 < 16; index2++) {
      const value8 = stairsNearZ + .12 + (stairsFarZ - stairsNearZ) * index2 / 16;
      const value9 = stairsNearZ + .12 + (stairsFarZ - stairsNearZ) * (index2 + 1) / 16;
      const apply = value15 => [item2 * stairRadius * stepScale(value15), stairHeight(value15) + .3 * stepScale(value15), value15];
      matteLayer.beam(apply(value8), apply(value9), .13 * stepScale(value8), .46 * stepScale(value8), {
        color: "#f7eed8",
        seg: 9
      });
    }
  }
  for (const [item3, item4, item5] of [[-12.1, 4.3, .75], [-16.6, 6.6, .7], [-21.4, 8.6, .6], [-26.5, 10.6, .5], [-32, 12.6, .4]]) {
    const value10 = stepScale(item3);
    const value11 = stairClearance * value10 + .35;
    for (const item6 of [1, -1]) {
      const value12 = stairHeight(item3);
      matteLayer.cyl(.05 * value10, .035 * value10, item4 - value12 + .15, {
        at: [item6 * value11, value12, item3],
        color: "#f4efe2",
        sides: 7
      });
      matteLayer.sphere(.075 * value10, {
        at: [item6 * value11, item4 + .15, item3],
        color: "#ffd02c",
        sides: 7
      });
    }
    stairRail(court, [-value11, item4, item3], [value11, item4, item3], item5, 11, .55 + .45 * value10);
  }
  const traceStairGlow = (items, y, z, w = false) => addLuminousLine(court, items.map(([item7, item8]) => stepPosition(item7, item8, .05)), y, z, w);
  const sampleLine = (x, y, z) => Array.from({
    length: z + 1
  }, (first, second) => lerpStairPoint(x, y, second / z));
  const kiteCorners = [kiteTop, kiteRight, kiteBottom, kiteLeft];
  traceStairGlow(kiteCorners.flatMap((first, second) => sampleLine(first, kiteCorners[(second + 1) % 4], 14).slice(0, 14)), .14, 2.6, true);
  traceStairGlow(sampleLine(kiteTop, kiteBottom, 24), .075, 1.4);
  traceStairGlow([...sampleLine(kiteLeft, kiteCrossbar, 6), ...sampleLine(kiteCrossbar, kiteRight, 6).slice(1)], .075, 1.4);
  traceStairGlow(Array.from({
    length: 25
  }, (first, second) => kiteTailPoint(second / 24)), .1, 2);
  for (let index3 = 0; index3 < kiteRows; index3++) {
    const [value13, value14] = kiteTailPoint((index3 + .55) / kiteRows);
    traceStairGlow([[value13 - .31, value14 + .013], [value13 - .31, value14 - .013], [value13, value14], [value13 + .31, value14 + .013], [value13 + .31, value14 - .013], [value13, value14]], .055, 1.4, true);
  }
  for (const [paintedKite, paintedKite2, paintedKite3, paintedKite4] of paintedKites) {
    const apply2 = (first, second) => [paintedKite + (first * Math.cos(paintedKite4) - second * Math.sin(paintedKite4)) * paintedKite3 * 2 / stairArtWidth, paintedKite2 - (first * Math.sin(paintedKite4) + second * Math.cos(paintedKite4)) * paintedKite3 / stairArtHeight];
    traceStairGlow([apply2(0, -112), apply2(82, -24), apply2(0, 100), apply2(-82, -24)], .075, 1.5, true);
  }
  traceStairGlow(Array.from({
    length: 24
  }, (first, second) => {
    const value15 = second / 24 * Math.PI * 2;
    return [Math.cos(value15) * .6, .925 + Math.sin(value15) * .057];
  }), .11, 1.6, true);
}
const fenceRearZ = -8.6;
const fenceSideX = 13.95;
const fenceFrontZ = 8.75;
const fenceHeight = 4.2;
const fenceNavy = "#173f57";
const traceKite = (ctx, points, fill, stroke, width = 6) => {
  ctx.beginPath();
  points.forEach(([item, item2], index) => {
    if (index) {
      ctx.lineTo(item, item2);
    } else {
      ctx.moveTo(item, item2);
    }
  });
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
};
const interpolateKite = (from, to, t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
// Rotate the four shaded kite panels and spars by −0.16 radians, then restore the canvas transform before tracing the curved tail and aligning eight bows to its tangents.
function paintKiteFloor(ctx) {
  const outlineColor = "#143b55";
  ctx.save();
  ctx.rotate(-.16);
  const nose = [705, -20];
  const upperWing = [175, -640];
  const lowerWing = [175, 640];
  const tailCorner = [-600, 20];
  const panelCenter = [175, 0];
  const kitePanels = [[nose, upperWing, "#2a5b70", "#2f6679"], [lowerWing, nose, "#2f5079", "#375b85"], [upperWing, tailCorner, "#2a4d72", "#31577d"], [tailCorner, lowerWing, "#285e69", "#2e6a73"]];
  for (const [kitePanel, kitePanel2, kitePanel3, kitePanel4] of kitePanels) {
    traceKite(ctx, [kitePanel, kitePanel2, panelCenter], kitePanel3);
    traceKite(ctx, [interpolateKite(panelCenter, kitePanel, .66), interpolateKite(panelCenter, kitePanel2, .66), panelCenter], kitePanel4);
    traceKite(ctx, [interpolateKite(panelCenter, kitePanel, .34), interpolateKite(panelCenter, kitePanel2, .34), panelCenter], kitePanel3);
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(...nose);
  ctx.lineTo(...tailCorner);
  ctx.moveTo(...upperWing);
  ctx.quadraticCurveTo(235, 0, ...lowerWing);
  ctx.stroke();
  traceKite(ctx, [nose, upperWing, tailCorner, lowerWing], undefined, outlineColor, 20);
  traceKite(ctx, [nose, upperWing, tailCorner, lowerWing], undefined, "#e0c98a", 7);
  ctx.restore();
  const tailPath = smoothPath([[-592, 115, 0], [-760, 250, 0], [-985, 215, 0], [-1040, 20, 0], [-900, -165, 0], [-690, -190, 0], [-520, -330, 0], [-440, -520, 0], [-250, -590, 0], [-70, -640, 0], [0, -790, 0]], 120);
  const strokeTail = (strokeStyle, lineWidth) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.beginPath();
    tailPath.forEach(([item, item2], index) => {
      if (index) {
        ctx.lineTo(item, item2);
      } else {
        ctx.moveTo(item, item2);
      }
    });
    ctx.stroke();
  };
  strokeTail(outlineColor, 17);
  strokeTail("#e0c98a", 6);
  ["#8f4f3f", "#94783a", "#8f4f3f", "#98906f", "#94783a", "#8f4f3f", "#98906f", "#94783a"].forEach((item, index) => {
    const value = 9 + index * 13;
    const [value2, value3] = tailPath[value];
    const [value4, value5] = tailPath[value + 1];
    ctx.save();
    ctx.translate(value2, value3);
    ctx.rotate(Math.atan2(value5 - value3, value4 - value2) + Math.PI / 2);
    for (const item2 of [-1, 1]) {
      traceKite(ctx, [[0, 0], [item2 * 58, -27], [item2 * 58, 27]], item, outlineColor, 6);
    }
    ctx.restore();
  });
}
function paintKiteBoard(ctx) {
  traceKite(ctx, [[0, -52], [88, -14], [0, 52]], "#f3dfae");
  traceKite(ctx, [[0, -52], [-88, -14], [0, 52]], "#cfe6ea");
}
function morroSupports(hoop) {
  const at = [12.2, 3.6, 0];
  const fixed = hoop.fixed;
  const arm = hoop.arm;
  const color = "#f4efe2";
  fixed.box(.66, .05, .66, {
    at: [14.35, .025, 0],
    color: hoop.steel,
    bevel: .012
  });
  fixed.pipe([14.35, 0, 0], [14.35, 2.55, 0], .095, {
    color,
    sides: 16,
    foot: .3
  });
  fixed.cyl(.12, .12, .16, {
    at: [14.35, 2.42, 0],
    color: hoop.accent,
    sides: 16,
    bevel: .02
  });
  arm.tube(smoothPath([[14.35, 2.55, 0], [14.35, 3, 0], [14.35 - .18, 3.5, 0], [14.35 - .75, 3.72, 0], [12.9, 3.7, 0], at], 22), .082, {
    color,
    sides: 14
  });
  arm.sphere(.12, {
    at,
    color: hoop.accent,
    sides: 12
  });
  const value = hoop.c.std("satin");
  for (let index = 0; index < 6; index++) {
    value.cyl(.2, .2, .29, {
      at: [14.35, .12 + index * .29, 0],
      color: [morroPalette.coral, color, morroPalette.sun][index % 3],
      sides: 16,
      cap: index === 5 ? "top" : "none"
    });
  }
  const value2 = 11.74;
  const items = [value2 + .1, 5.2, 0];
  const items2 = [value2, 4.22, 1.42];
  const items3 = [value2, 4.22, -1.42];
  const items4 = [value2, 2.25, 0];
  const items5 = [value2 + .12, 4.22, 0];
  const value3 = arm.b.layer("sail", () => hoop.c.surface({
    roughness: .78,
    paint: .2,
    translucent: .25
  }), {
    cast: true,
    whole: true
  });
  const apply = (x, y, z, w) => {
    const apply2 = (x2, y2, color3, w2 = 0) => {
      const apply3 = (first, second) => [items5[0] + (first[0] - items5[0]) * second - y2, items5[1] + (first[1] - items5[1]) * second, items5[2] + (first[2] - items5[2]) * second];
      for (const [item5, item6] of [[0, 1], [.012, -1]]) {
        value3.begin({
          color: color3
        });
        const values = (w2 ? [apply3(x, w2), apply3(x, x2), apply3(y, x2), apply3(y, w2)] : [items5, apply3(x, x2), apply3(y, x2)]).map(item7 => value3.v(item7[0] + item5, item7[1], item7[2], -item6, .12, 0));
        const length = values.length;
        for (let index2 = 1; index2 < length - 1; index2++) {
          if (item6 > 0) {
            value3.tri(values[0], values[index2], values[index2 + 1]);
          } else {
            value3.tri(values[0], values[index2 + 1], values[index2]);
          }
        }
        value3.end();
      }
    };
    apply2(1, 0, z, .55);
    apply2(.55, 0, w);
  };
  apply(items, items2, morroPalette.sun, morroPalette.mango);
  apply(items3, items, morroPalette.coral, "#ffb7a0");
  apply(items2, items4, morroPalette.coral, "#ffb7a0");
  apply(items4, items3, morroPalette.sun, morroPalette.mango);
  const color2 = "#143a55";
  for (const [item, item2] of [[items, items2], [items2, items4], [items4, items3], [items3, items], [items, items4]]) {
    arm.pipe(item, item2, .026, {
      color: color2,
      sides: 7
    });
  }
  arm.tube(smoothPath([[value2 + .05, 4.22, 1.36], [value2 + .13, 4.24, .6], [value2 + .17, 4.25, 0], [value2 + .13, 4.24, -.6], [value2 + .05, 4.22, -1.36]], 12), .026, {
    color: color2,
    sides: 7
  });
  arm.pipe([value2 + .12, 4.25, 0], at, .034, {
    color
  });
  arm.pipe([value2 + .05, 3.1, 0], at, .034, {
    color
  });
  for (const item3 of [3.09, 3.81]) {
    arm.box(.05, .06, 1.72, {
      at: [11.58, item3, 0],
      color: hoop.steel,
      bevel: .01
    });
  }
  for (const item4 of [-.72, .72]) {
    arm.box(.05, .98, .06, {
      at: [11.58, 3.45, item4],
      color: hoop.steel,
      bevel: .01
    });
    arm.pipe([11.58, 3.81, item4], at, .024, {
      color
    });
    arm.pipe([11.58, 3.09, item4], at, .024, {
      color
    });
  }
  const value4 = smoothPath([[value2 + .05, 2.3, 0], [12.4, 2.02, .05], [13.2, 2.2, -.05], [14.22, 2.36, 0]], 26);
  arm.tube(value4, .014, {
    color: color2,
    sides: 5
  });
  [5, 11, 17, 22].forEach((item5, index2) => {
    const [value5, value6, value7] = value4[item5];
    for (const [item6, item7] of [[-.006, -1], [.006, 1]]) {
      for (const item8 of [-1, 1]) {
        value3.begin({
          color: [morroPalette.sun, morroPalette.coral, color, morroPalette.sky][index2]
        });
        const value8 = value3.v(value5 + item6, value6, value7, item7, .2, 0);
        value3.v(value5 + item6, value6 + .11, value7 + item8 * .2, item7, .2, 0);
        value3.v(value5 + item6, value6 - .11, value7 + item8 * .2, item7, .2, 0);
        if (item7 * item8 > 0) {
          value3.tri(value8, value8 + 2, value8 + 1);
        } else {
          value3.tri(value8, value8 + 1, value8 + 2);
        }
        value3.end();
      }
    }
  });
  arm.b.group({
    at: [items[0], 0, 0],
    ry: -Math.PI / 2
  }, () => {
    addLuminousLine(hoop.c, [items, items2, items4, items3].map(item5 => [item5[2], item5[1], items[0] - item5[0] + .075]), .065, 4.4, true, arm.b);
  });
  return [14.35, 2.6, 0];
}
const morroHoops = {
  support: morroSupports,
  board: "wood",
  steel: "#2d5a74",
  accent: morroPalette.sun,
  ring: "#ff5a26",
  boardColor: "#f3ead6",
  boardLines: "#d8432c",
  decal: paintKiteBoard,
  net: {
    kind: "nylon",
    color: "#f7f3e8",
    tip: morroPalette.coral
  },
  glow: 1.1
};
function paintStepSign(ctx, width, height) {
  ctx.fillStyle = fenceNavy;
  ctx.fillRect(0, 0, width, height);
  for (let index = 0; index < 4; index++) {
    for (let index2 = -40; index2 < width + 40; index2 += 64) {
      ctx.beginPath();
      ctx.arc(index2 + index % 2 * 32, height - 6 - index * 19, 34, Math.PI, 0);
      ctx.strokeStyle = index % 2 ? "#1f5472" : "#1b4a66";
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  }
}
function addCourtFences(court) {
  const value = court.std("matte");
  const value2 = court.std("metal");
  const options = {
    r: "MORRO ALTO",
    l: "STEP 212"
  };
  for (const [item, item2, item3] of [["l", -fenceSideX, -2.15], ["r", 2.15, fenceSideX]]) {
    const value3 = item3 - item2;
    const ratio = (item2 + item3) / 2;
    value.box(value3, .98, .2, {
      at: [ratio, .49, fenceRearZ - .1],
      color: fenceNavy,
      skip: "-y+z",
      seg: 1.5
    });
    value.box(value3 + .06, .09, .3, {
      at: [ratio, 1.02, fenceRearZ - .1],
      color: "#e9b93a",
      bevel: .02,
      seg: 1.5
    });
    addSign(court, {
      at: [ratio, .49, fenceRearZ + .004],
      size: [value3, .98],
      ppm: 110,
      kind: "board",
      depth: 0,
      draw: (x, y, z) => {
        paintStepSign(x, y, z);
        environmentPaintText(x, options[item], y * (item === "r" ? .44 : .52), z * .52, item === "r" ? 430 : 330, 60, {
          color: "#5f9fb8",
          width: "expanded"
        });
        x.fillStyle = "#5f9fb8";
        for (const item9 of [-1, 1]) {
          const value9 = y * (item === "r" ? .44 : .52) + item9 * (item === "r" ? 262 : 212);
          traceKite(x, [[value9, z * .2], [value9 + 18, z * .45], [value9, z * .86], [value9 - 18, z * .45]], "#5f9fb8");
        }
      }
    });
  }
  for (const item4 of [-1, 1]) {
    for (let index = 0; index < 9; index++) {
      value2.pipe([item4 * (.12 + index * .235), .1, fenceRearZ - .1], [item4 * (.12 + index * .235), 1.02 + .1 * Math.sin(index / 8 * Math.PI), fenceRearZ - .1], .016, {
        color: "#f0bf3c",
        sides: 6
      });
    }
    value2.beam([item4 * .08, .14, fenceRearZ - .1], [item4 * 2.1, .14, fenceRearZ - .1], .05, .04, {
      color: "#f0bf3c"
    });
    value2.beam([item4 * .08, .92, fenceRearZ - .1], [item4 * 2.1, .92, fenceRearZ - .1], .05, .04, {
      color: "#f0bf3c"
    });
  }
  addSign(court, {
    at: [0, .6, fenceRearZ - .04],
    size: [1.15, .42],
    kind: "board",
    depth: .03,
    ppm: 180,
    draw: (drawing, y, z) => {
      drawing.fillStyle = "#f6efe0";
      drawing.fillRect(0, 0, y, z);
      drawing.strokeStyle = morroPalette.coral;
      drawing.lineWidth = 3;
      drawing.strokeRect(4, 4, y - 8, z - 8);
      environmentPaintText(drawing, "STEP 212", y / 2, z * .38, y - 26, 15, {
        color: morroPalette.ink,
        width: "expanded"
      });
      environmentPaintText(drawing, "OF 400", y / 2, z * .7, y - 60, 9, {
        color: morroPalette.coral,
        width: "expanded"
      });
    }
  });
  const value4 = fenceLayer(court, {
    mesh: .25,
    gauge: .009,
    square: true
  });
  const color = "#efe7d2";
  const values = [-fenceSideX, -9.4, -4.9, -2.3, 2.3, 4.9, 9.4, fenceSideX];
  for (const value5 of values) {
    value.cyl(.055, .045, fenceHeight + .22, {
      at: [value5, 0, fenceRearZ - .1],
      color: "#f1ead8",
      sides: 10
    });
    for (let index2 = 0; index2 < 3; index2++) {
      value.cyl(.062, .06, .16, {
        at: [value5, 3.55 + index2 * .3, fenceRearZ - .1],
        color: [morroPalette.coral, morroPalette.sun, morroPalette.sea][index2],
        sides: 10,
        cap: "none"
      });
    }
    value.sphere(.085, {
      at: [value5, fenceHeight + .27, fenceRearZ - .1],
      color: morroPalette.sun,
      sides: 10
    });
  }
  for (let index3 = 0; index3 < values.length - 1; index3++) {
    const [items, items2] = [values[index3], values[index3 + 1]];
    const value6 = 1.06;
    value4.patch([items, value6, fenceRearZ - .1], [items2, value6, fenceRearZ - .1], [items2, fenceHeight, fenceRearZ - .1], [items, fenceHeight, fenceRearZ - .1], {
      rect: [items, value6, items2, fenceHeight],
      color
    });
  }
  value2.pipe([-fenceSideX, fenceHeight, fenceRearZ - .1], [fenceSideX, fenceHeight, fenceRearZ - .1], .02, {
    color,
    sides: 6
  });
  addBunting(court, {
    path: values.map(item9 => [item9, fenceHeight + .06, fenceRearZ - .02]),
    colors: [morroPalette.sun, morroPalette.coral, morroPalette.white, morroPalette.sea, morroPalette.pink, morroPalette.mint],
    gap: .52,
    size: [.3, .36],
    sag: .2,
    free: .8
  });
  for (const item5 of [-1, 1]) {
    const value7 = item5 * (fenceSideX + .02);
    const value8 = 3.05;
    for (const item6 of [fenceRearZ, -4.3, 4.3, fenceFrontZ]) {
      if (item6 !== fenceRearZ) {
        value.cyl(.05, .042, value8 + .1, {
          at: [value7, 0, item6],
          color: "#f1ead8",
          sides: 9
        });
      }
      if (item6 !== fenceRearZ) {
        value.sphere(.075, {
          at: [value7, value8 + .12, item6],
          color: morroPalette.sun,
          sides: 8
        });
      }
    }
    value.box(.2, .42, fenceFrontZ - fenceRearZ, {
      at: [value7 + item5 * .1, .21, (fenceFrontZ + fenceRearZ) / 2],
      color: fenceNavy,
      seg: 1.5,
      skip: "-y"
    });
    value.box(.28, .07, fenceFrontZ - fenceRearZ, {
      at: [value7 + item5 * .1, .45, (fenceFrontZ + fenceRearZ) / 2],
      color: "#e9b93a",
      seg: 1.5
    });
    value4.patch([value7, .48, item5 > 0 ? fenceRearZ : fenceFrontZ], [value7, .48, item5 > 0 ? fenceFrontZ : fenceRearZ], [value7, value8, item5 > 0 ? fenceFrontZ : fenceRearZ], [value7, value8, item5 > 0 ? fenceRearZ : fenceFrontZ], {
      rect: [0, .48, fenceFrontZ - fenceRearZ, value8],
      color
    });
    value2.pipe([value7, value8, fenceRearZ], [value7, value8, fenceFrontZ], .018, {
      color,
      sides: 6
    });
  }
  value.box(2 * fenceSideX + .3, .46, .34, {
    at: [0, .23, fenceFrontZ + .17],
    color: fenceNavy,
    seg: 1.5,
    skip: "-y"
  });
  value.box(2 * fenceSideX + .4, .07, .42, {
    at: [0, .49, fenceFrontZ + .17],
    color: "#e9b93a",
    bevel: .015,
    seg: 1.5
  });
  for (const item7 of [-12.6, -9.8, 9.8, 12.6]) {
    hangingLeaves(court, [item7, .72, fenceFrontZ + .62], [.85, .36, .4], {
      n: 40,
      bloom: item7 < 0 ? "#d6317f" : "#ffd02c",
      amount: .45
    });
  }
  addLuminousLine(court, [[-fenceSideX, 1.08, fenceRearZ + .06], [-2.15, 1.08, fenceRearZ + .06]], .05, 1.7);
  addLuminousLine(court, [[2.15, 1.08, fenceRearZ + .06], [fenceSideX, 1.08, fenceRearZ + .06]], .05, 1.7);
  addLuminousLine(court, [[-fenceSideX, fenceHeight, fenceRearZ - .06], [fenceSideX, fenceHeight, fenceRearZ - .06]], .035, .9);
  for (const item8 of [-1, 1]) {
    court.b.group({
      at: [item8 * (fenceSideX - .02), 0, 0],
      ry: -item8 * (Math.PI / 2)
    }, () => addLuminousLine(court, [[fenceRearZ, .5, 0], [fenceFrontZ, .5, 0]], .05, 1.4));
  }
}
const standStartX = 15.9;
const standRise = .42;
const standDepth = .95;
const raisedDeckHeight = 1.35;
function buildSideStands(court) {
  const value = court.std("matte");
  for (const item of [-1, 1]) {
    for (let index = 0; index < 3; index++) {
      const value2 = standStartX + index * standDepth;
      const value3 = (index + 1) * standRise;
      value.box(standDepth + .02, value3, 15.4, {
        at: [item * (value2 + standDepth / 2), value3 / 2, -.4],
        color: "#e6d8ba",
        skip: item > 0 ? "+x-y" : "-x-y",
        seg: 1.6,
        jitter: .02
      });
      value.box(.02, standRise - .1, 15.3, {
        at: [item * (value2 - .008), value3 - standRise / 2 - .01, -.4],
        color: [morroPalette.teal, "#e9b03c", "#d9593f"][index],
        skip: item > 0 ? "+x" : "-x",
        seg: 1.6,
        jitter: .03
      });
    }
    value.box(3.2, raisedDeckHeight, 17, {
      at: [item * (standStartX + 3 * standDepth + 1.6), raisedDeckHeight / 2, -.4],
      color: "#d7b48c",
      skip: "-y",
      seg: 1.6
    });
  }
}
function juiceStand(court, at, yaw) {
  const value = court.std("matte");
  const value2 = court.std("satin");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    value.box(1.7, .72, .8, {
      at: [0, .74, 0],
      color: morroPalette.teal,
      bevel: .03
    });
    value.box(1.5, .4, .02, {
      at: [0, .76, .41],
      color: morroPalette.sun,
      skip: "-z"
    });
    value.box(1.84, .06, .94, {
      at: [0, 1.13, 0],
      color: morroPalette.white,
      bevel: .015
    });
    addSign(court, {
      at: [0, .76, .425],
      size: [1.4, .34],
      kind: "decal",
      ppm: 150,
      draw: (x, y, z) => environmentPaintText(x, "SUCO GELADO", y / 2, z / 2, y - 12, 20, {
        color: morroPalette.ink
      })
    });
    for (const item of [-.6, .6]) {
      for (const item2 of [-.36, .36]) {
        value2.cyl(.27, .27, .06, {
          at: [item, .27, item2 + (item2 > 0 ? .03 : -.09)],
          rot: [Math.PI / 2, 0, 0],
          color: "#2d4654",
          sides: 16
        });
      }
    }
    const items = ["#ff9a2e", "#ffc83a", "#e4503a", "#9ac23f"];
    for (let index = 0; index < 26; index++) {
      value2.sphere(.075, {
        at: [-.72 + index % 9 * .18, 1.2 + (index > 17 ? .11 : 0), -.28 + Math.floor(index % 18 / 9) * .16],
        color: court.rng.pick(items),
        sides: 7
      });
    }
    for (let index2 = 0; index2 < 4; index2++) {
      court.std("glass").cyl(.05, .06, .2, {
        at: [.3 + index2 * .14, 1.16, .3],
        color: ["#ffb03a", "#e4503a", "#f27aa0", "#a9cf4a"][index2],
        sides: 9
      });
    }
  });
}
const morroShirt = [[-.2, 0], [-.08, .02], [0, -.03], [.08, .02], [.2, 0], [.42, -.17], [.33, -.32], [.22, -.24], [.23, -.72], [-.23, -.72], [-.22, -.24], [-.33, -.32], [-.42, -.17]];
const morroJeans = [[-.2, 0], [.2, 0], [.23, -.92], [.06, -.94], [0, -.28], [-.06, -.94], [-.23, -.92]];
function hangMorroLaundry(court, from, to, sag, garments) {
  const values = addClothesline(court, from, to, {
    sag: .2,
    r: .008,
    color: "#d9d2c4",
    n: 24
  });
  court.std("metal").pipe([to[0], sag, to[2]], [to[0], to[1] + .12, to[2]], .03, {
    color: "#e8e2d2",
    sides: 6
  });
  const value = court.std("cloth");
  const ry = Math.atan2(from[2] - to[2], to[0] - from[0]);
  const sway = (first, second) => Math.max(0, -second);
  garments.forEach((item, index) => {
    const [value2, value3, value4] = values[Math.round((index + .55) / garments.length * (values.length - 1))];
    const at = [value2, value3, value4 + (index % 2 ? .05 : -.05)];
    court.b.group({
      at,
      ry
    }, () => {
      if (item === "jeans") {
        value.prism(morroJeans, .04, {
          color: "#2f6aa8",
          sway,
          crease: 90
        });
      } else {
        value.prism(morroShirt, .03, {
          color: item[0],
          sway,
          crease: 90
        });
        value.box(.45, .13, .036, {
          at: [0, -.4, 0],
          color: item[1],
          sway: () => .4,
          skip: "+x-x+y-y",
          seg: 9
        });
      }
      for (const item2 of [-.15, .15]) {
        court.std("satin").box(.02, .08, .035, {
          at: [item2, 0, 0],
          color: "#c9a06a",
          seg: 9
        });
      }
    });
  });
}
function buildMarket(court) {
  const value = court.std("matte");
  const {
    rng
  } = court;
  addPalm(court, {
    at: [22.9, terrainHeight(22.9, -19.2) - .1, -19.2],
    h: 7.7,
    lean: .6,
    fronds: 13,
    r: 3
  });
  addPalm(court, {
    at: [-22.9, terrainHeight(-22.9, -18.9) - .1, -18.9],
    h: 7.5,
    lean: -.6,
    fronds: 12,
    r: 2.9
  });
  for (const [item, item2, item3, color] of [[13.3, -10.7, .8, "#d6317f"], [-13.6, -10.7, .8, "#f6efe0"]]) {
    addFoliage(court, {
      at: [item, item3 * .62, item2],
      r: [item3, item3 * .8, item3 * .8],
      colors: ["#3f8a3a", "#5fa645", "#2f7040"],
      n: 140,
      leaf: .2,
      bloom: {
        color,
        amount: .4
      },
      sway: .4
    });
  }
  juiceStand(court, [-12.1, 0, -11.2], .42);
  addUmbrella(court, {
    at: [-12.2, 0, -11.9],
    r: 1.25,
    h: 2.75,
    color: morroPalette.sun,
    accent: morroPalette.white,
    tilt: .06
  });
  addUmbrella(court, {
    at: [12, 0, -12.1],
    r: 1.2,
    h: 2.6,
    color: morroPalette.sea,
    accent: morroPalette.white,
    tilt: -.08
  });
  addTable(court, {
    at: [12.1, 0, -11.9],
    w: .8,
    d: .8,
    cloth: morroPalette.coral
  });
  addStool(court, {
    at: [11.4, 0, -11.7],
    color: morroPalette.sun
  });
  addStool(court, {
    at: [12.8, 0, -11.6],
    color: morroPalette.teal
  });
  for (const item4 of [-10.6, -6.9, -3.7, 3.4, 7.3, 11]) {
    value.box(.9, .4, .34, {
      at: [item4, .2, -11.75],
      color: rng.pick(["#1f7fa8", "#e9b03c", "#d9593f"]),
      bevel: .02
    });
    hangingLeaves(court, [item4, .58, -11.75], [.5, .34, .26], {
      n: 32,
      bloom: rng.pick(["#e8453a", "#ffd02c", "#f27aa0", "#f6efe0"]),
      amount: .45
    });
  }
  hangMorroLaundry(court, [7.1, 6.05, -12.95], [10.85, 5.85, -13.05], 2.8, [[morroPalette.sun, morroPalette.sea], "jeans", [morroPalette.coral, morroPalette.white], [morroPalette.white, morroPalette.teal], [morroPalette.pink, morroPalette.sun]]);
  hangMorroLaundry(court, [-6.8, 5.35, -13], [-3.55, 5.2, -13], 2.8, [[morroPalette.coral, morroPalette.sun], [morroPalette.white, morroPalette.pink], "jeans", [morroPalette.sea, morroPalette.white]]);
  addTree(court, {
    at: [-15.7, 0, -12.6],
    h: 5.2,
    r: 2.9,
    style: "umbrella",
    colors: ["#5f9a3c", "#3f7f35"],
    bloom: {
      color: "#ee3f2a",
      amount: .72
    },
    leaf: .3,
    blobs: 7,
    trunk: "#7a5f4a"
  });
  for (const [item5, item6] of [[19.5, -8.3], [19.6, 7.5], [-19.5, -8.2], [-19.6, 7.5]]) {
    for (let index = 0; index < 3; index++) {
      addFlowerpot(court, [item5 + (index - 1) * .5, raisedDeckHeight, item6], rng);
    }
  }
}
const morroLook = {
  key: {
    color: "#fff0d8",
    intensity: 2.95,
    dir: [...noonDirection]
  },
  fill: {
    color: "#a8d4ff",
    intensity: .85,
    dir: [.9, .3, .25]
  },
  hemi: {
    sky: "#b4d0ff",
    ground: "#dca67c",
    intensity: 1.5
  },
  fog: {
    color: "#b4d6ec",
    near: 60,
    far: 420
  },
  envIntensity: .55,
  rim: {
    color: "#dff0ff",
    intensity: .7
  },
  exposure: .92,
  bloom: {
    strength: .38,
    threshold: 1.1,
    radius: .7
  },
  grade: {
    ...neutralGrade,
    contrast: 1.06,
    saturation: 1.12,
    shadowTint: "#2a5a9a",
    highlightTint: "#ffe2b0",
    split: .12,
    vignette: .2,
    grain: .08
  }
};
const morroSky = {
  ...skyPresets.noon,
  zenith: "#1560c0",
  mid: "#4a9de6",
  horizon: "#c4e6f4",
  midAt: .3,
  nadir: "#8fb8c4",
  survives: .05,
  sun: {
    ...skyPresets.noon.sun,
    dir: noonDirection
  },
  clouds: [{
    kind: "wisp",
    color: "#ffffff",
    shade: "#c4dcf0",
    amount: .36,
    soft: .8,
    base: .22,
    opacity: .5
  }]
};
const sideStandZone = side => ({
  kind: "seat",
  a: [side * (standStartX + .25), standRise - .45, -7.4],
  b: [side * (standStartX + .25), standRise - .45, 6.6],
  rows: 3,
  rowGap: standDepth,
  rise: standRise,
  spacing: .7,
  fill: .9
});
const morroCrowd = {
  zones: [{
    kind: "stand",
    a: [-13.2, 0, -9.3],
    b: [-2.8, 0, -9.3],
    rows: 2,
    rowGap: .8,
    rise: .14,
    spacing: .66
  }, {
    kind: "stand",
    a: [2.8, 0, -9.3],
    b: [13.2, 0, -9.3],
    rows: 2,
    rowGap: .8,
    rise: .14,
    spacing: .66
  }, sideStandZone(1), sideStandZone(-1), {
    kind: "stand",
    a: [19.3, raisedDeckHeight, -6.6],
    b: [19.3, raisedDeckHeight, 6],
    spacing: 1.3,
    fill: .7,
    detail: 2
  }, {
    kind: "stand",
    a: [-19.3, raisedDeckHeight, -6.6],
    b: [-19.3, raisedDeckHeight, 6],
    spacing: 1.3,
    fill: .7,
    detail: 2
  }, ...stairSpectators(), ...hillsideHouses.flatMap(houseSpectatorZones).map(item => ({
    ...item,
    detail: 2
  }))],
  tops: ["#f3ecdc", "#e9b93a", "#d9553c", "#2f93b0", "#f0e2c0", "#2a5f8c", "#e58a9e", "#5aa88a", "#f3ecdc", "#c94f7a"],
  bottoms: ["#24445c", "#3a6a8c", "#efe3c8", "#8a5a3c", "#2f4a3c", "#c9a06a", "#1f3346"],
  accents: ["#ffd02c", "#f2603f", "#1fa0e2", "#f6efe0", "#1fa79b"],
  garments: {
    tee: 4,
    tank: 2.4,
    shirt: 2.4,
    jersey: 2,
    dress: 2,
    longsleeve: .4,
    vest: .4
  },
  legs: {
    shorts: 4,
    pants: 2,
    skirt: 1.6,
    baggy: 1,
    leggings: .5
  },
  headgear: {
    none: 6,
    cap: 2,
    backcap: 1.2,
    straw: .7,
    bucket: 1.2,
    headband: .8,
    visor: .5,
    durag: .5
  },
  kids: .16,
  phones: .5,
  level: .82,
  signs: ["HOLD/THE LINE", "STEP/212", "GRANDMA/SAW THAT", "FLY/PIPA", "UP THE/HILL", "LADEIRA!", "TROVAO/BOOM", "BLAME/THE WIND", "MY STREET/MY TEAM", "188 STEPS/TO GO", "VAMOS!", "NOT ON/MY LAUNDRY", "CARRY YOUR/OWN BALL UP", "WE SEE/YOU"],
  rim: {
    color: "#fff2d0",
    amount: .35
  },
  rush: {
    wall: fenceRearZ - .1,
    high: fenceHeight
  },
  cast: [{
    who: "drummer",
    at: [2.25, 0, -9.5]
  }, {
    who: "drummer",
    at: [-2.3, 0, -9.6]
  }]
};
function panelPatterns() {
  const color = {
    a: [morroPalette.coral, morroPalette.sun, morroPalette.white],
    b: [morroPalette.sun, "#17608f", morroPalette.white],
    c: [morroPalette.pink, morroPalette.white, "#7a3a9a"],
    d: [morroPalette.white, morroPalette.coral, "#17608f"],
    e: ["#1fa79b", morroPalette.sun, morroPalette.white],
    f: [morroPalette.mango, morroPalette.coral, morroPalette.white],
    g: ["#7a4fb0", morroPalette.pink, morroPalette.sun],
    h: ["#17608f", morroPalette.white, morroPalette.coral]
  };
  return [[[9.4, 4.2, -13.5], [14.3, 8.3, -19], "a", 1.5, 0], [[10.6, 4.2, -14], [20.7, 9.8, -23], "b", 1.35, 1], [[8, 6, -18], [10.6, 9.8, -24.1], "c", 1.2, 3], [[20, 5, -12], [17.8, 6.7, -22.1], "d", 1.25, 0], [[12, 0, -20], [15, 9.2, -30.3], "e", 1.5, 2], [[18, -2, -24], [28.6, 8.4, -33.5], "f", 1.6, 0], [[22, 0, -26], [27.2, 14.8, -41.6], "g", 1.8, 1], [[14, -3, -28], [29.9, 6.6, -42.9], "h", 1.6, 3], [[20, -4, -45], [34.7, 5.2, -59], "a", 2, 0], [[18, -4, -40], [20.7, 17.3, -54.2], "b", 2, 2], [[24, -4, -62], [28.5, 9.7, -70.6], "e", 2.3, 0], [[30, -5, -66], [33.3, 5.8, -78.8], "c", 2.4, 1], [[34, -3, -58], [35.5, 5.6, -70.1], "d", 2.3, 2], [[52, 2, -92], [38.2, 10.7, -81.6], "b", 2.6, 0], [[40, 0, -52], [31.9, 20.5, -60.9], "g", 2.2, 3], [[16, -4, -50], [25.7, 19.4, -59.3], "h", 2.1, 0], [[-9, 7, -14], [-14.4, 8.8, -19.5], "b", 1.5, 0], [[-10.4, 7, -14], [-20.4, 10, -24.1], "a", 1.35, 3], [[-8, 7, -18], [-12.5, 10.6, -24.9], "e", 1.2, 1], [[-20, 5, -12], [-20.9, 7.6, -22.1], "g", 1.25, 0], [[-13, 0, -21], [-20.6, 11.8, -30.6], "d", 1.5, 2], [[-18, -2, -25], [-23.7, 9.6, -36.7], "c", 1.6, 0], [[-15, -3, -40], [-21.8, 11.2, -51.6], "f", 2, 1], [[-24, -4, -62], [-28.1, 8.7, -70.7], "a", 2.3, 1], [[-30, -5, -66], [-27.9, 19.9, -80.6], "e", 2.4, 0], [[-34, -3, -58], [-39.3, 23.3, -70.6], "c", 2.3, 2], [[-50, 2, -90], [-37.6, 18.1, -81.7], "d", 2.6, 0], [[-16, -4, -50], [-16.6, 19.5, -61], "g", 2.1, 3], [[-3, 13, -36], [-6.6, 17.6, -38], "h", 1.5, 0], [[3, 13, -36], [4.6, 18.6, -40], "f", 1.5, 2], [[-5, 3.8, -13], [-3.4, 12.6, -15.5], "d", 1.3, 1], [[5, 6.8, -13], [6.2, 13.4, -16], "c", 1.4, 0], [[-5, 10, -31], [-11.5, 17, -37], "a", 1.5, 1], [[5, 10, -31], [10.8, 17.6, -38], "e", 1.5, 0], [[20, 5, 2], [16.8, 12.5, -2], "e", 1.5, 0], [[21, 5, 6], [19.6, 14.4, 4.5], "a", 1.4, 3], [[-20, 5, 1], [-17, 12.8, -1.5], "f", 1.5, 0], [[-21, 5, 6], [-19, 14.2, 5], "b", 1.4, 2]].map(([from, at, item, size, shape]) => ({
    from,
    at,
    colors: color[item],
    size,
    shape
  }));
}
const cloudFade = (start, end, time) => {
  const minValue = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return minValue * minValue * (3 - 2 * minValue);
};
// Start each light transition from the current cloud cover and update the dusk vector that fades lamps in, fades them out and illuminates outlines.
class MorroWeather {
  cloud = 0;
  mode = "level";
  clock = 0;
  from = 0;
  start(mode) {
    this.mode = mode;
    this.clock = 0;
    this.from = this.cloud;
  }
  step(deltaSeconds, lightsOut) {
    const duskChannels = morroLumenMap.value;
    this.clock += deltaSeconds;
    const elapsedSeconds = this.clock;
    if (this.mode === "level") {
      this.cloud = lightsOut;
      duskChannels.set(cloudFade(.12, .42, lightsOut), cloudFade(.6, .92, lightsOut), cloudFade(.66, 1, lightsOut));
    } else {
      if (this.mode === "out") {
        this.cloud = Math.max(this.from, cloudFade(0, 1.9, elapsedSeconds));
        duskChannels.set(cloudFade(.05, 1.15, elapsedSeconds), cloudFade(1.7, 2.7, elapsedSeconds), cloudFade(2.1, 3.2, elapsedSeconds));
        if (lightsOut < .02 && elapsedSeconds > 1) {
          this.mode = "level";
        }
      } else {
        this.cloud = this.from * (1 - cloudFade(0, 1.7, elapsedSeconds));
        duskChannels.set(0, 0, 1 - cloudFade(0, .5, elapsedSeconds));
        if (elapsedSeconds > 1.8) {
          this.mode = "level";
        }
      }
    }
  }
}
// Populate the hillside and handle light changes, kite loops on scores, kite cuts on blocks and cloth gusts on ankle breaks independently of the soaring kites, confetti and parakeets that celebrate a win.
function buildMorroScene(court) {
  for (const item of ["leaf", "matte"]) {
    downhillShader(court.std(item).material);
  }
  buildHouses(court);
  addRoofGardens(court);
  addWoods(court);
  buildHillside(court);
  buildSideStands(court);
  addCourtFences(court);
  buildMarket(court);
  buildMuralSteps(court);
  for (const hillsideHouse of hillsideHouses) {
    populateHouse(court, hillsideHouse);
  }
  addSign(court, {
    at: [-20.42, raisedDeckHeight + 2.52, 5.9],
    ry: Math.PI / 2 + .05,
    size: [3.6, .72],
    kind: "board",
    depth: .05,
    ppm: 120,
    draw: (drawing, y, z) => {
      drawing.fillStyle = morroPalette.ink;
      drawing.fillRect(0, 0, y, z);
      drawing.strokeStyle = morroPalette.sun;
      drawing.lineWidth = 3;
      drawing.strokeRect(6, 6, y - 12, z - 12);
      environmentPaintText(drawing, "KITE CLUB", y / 2, z * .52, y - 90, 40, {
        color: morroPalette.sun,
        width: "expanded"
      });
      for (const item2 of [26, y - 26]) {
        drawing.fillStyle = morroPalette.coral;
        drawing.beginPath();
        drawing.moveTo(item2, 12);
        drawing.lineTo(item2 + 13, z * .4);
        drawing.lineTo(item2, z - 12);
        drawing.lineTo(item2 - 13, z * .4);
        drawing.fill();
      }
    }
  });
  addBay(court, {
    near: [-56, -6.4],
    far: [-236, 1.9],
    width: 330
  });
  formHill(court, [79, -5.5, -112], 27, 19, 130, .3);
  formHill(court, [-74, -5.5, -108], 26, 17, 120, .3);
  addHillSails(court);
  const ridgeStyle = {
    kind: "hills",
    color: "#4f9d52",
    color2: "#2c7050",
    haze: {
      color: "#9ccaea",
      amount: .62
    }
  };
  sinkMaterial(addTerrain(court, {
    ...ridgeStyle,
    radius: [238, 328],
    layers: 3,
    arc: [-86, 86],
    height: [20, 48],
    span: 74,
    seed: 4
  }));
  sinkMaterial(addTerrain(court, {
    ...ridgeStyle,
    radius: [176, 204],
    layers: 1,
    arc: [27, 74],
    height: [15, 15],
    span: 46,
    haze: {
      ...ridgeStyle.haze,
      amount: .62
    },
    seed: 9
  }));
  sinkMaterial(addTerrain(court, {
    ...ridgeStyle,
    radius: [180, 208],
    layers: 1,
    arc: [-72, -25],
    height: [16, 16],
    span: 48,
    haze: {
      ...ridgeStyle.haze,
      amount: .62
    },
    seed: 12
  }));
  addMorroClouds(court, [{
    az: 25,
    el: 2.2,
    w: 21,
    seed: 1.3
  }, {
    az: 39,
    el: 5.5,
    w: 17,
    seed: 2.7
  }, {
    az: -23,
    el: 2.4,
    w: 22,
    seed: 3.9
  }, {
    az: -41,
    el: 5,
    w: 18,
    seed: 5.1
  }, {
    az: 4,
    el: 15.5,
    w: 27,
    seed: 6.4
  }, {
    az: 72,
    el: 16,
    w: 40,
    seed: 7.7
  }, {
    az: 116,
    el: 12,
    w: 36,
    seed: 8.2
  }, {
    az: -76,
    el: 17,
    w: 42,
    seed: 9.5
  }, {
    az: -122,
    el: 12,
    w: 38,
    seed: 10.1
  }, {
    az: 180,
    el: 9,
    w: 44,
    seed: 11.6
  }, {
    az: 181,
    el: 1,
    w: 24,
    seed: 14.2
  }, {
    az: 34,
    el: 27,
    w: 24,
    seed: 12.8
  }, {
    az: -36,
    el: 29,
    w: 26,
    seed: 13.3
  }, ...[[49, 7.4, 11], [60, 9, 9], [13, 9.2, 9], [-10, 8.6, 10], [-54, 7.2, 12], [-65, 9, 9], [146, 3, 14], [161, 5.5, 9], [207, 3.4, 15], [226, 5, 11]].map(([az, el, item2], index) => ({
    az,
    el,
    w: item2,
    seed: 15.1 + index * 1.37,
    air: .4
  }))]);
  const kiteFlight = addKites(court, panelPatterns());
  addKiteShadows(court);
  const advanceCableCars = addCableway(court);
  const setCloudCover = addCloudFront(court);
  const courtsideLights = [-7, 7].map(item2 => {
    const pointLight = new PointLight("#ffb468", 26, 22, 1.7);
    pointLight.position.set(item2, 4.4, -7.4);
    return court.practical(pointLight, 1);
  });
  const tryLaunchParakeets = addParakeets(court, [-11.7, -11.42, -11.05, -7.9, -7.6, -3.55, -3.3, -2.95, 3.3, 3.62, 5.75, 6.05, 6.3, 6.72, 8.5, 10.35, 10.62, 10.9, 11.6, 12.85, 13.2].map(item2 => [item2, fenceHeight + .02, fenceRearZ - .1]), [3.5, 8.4, -13]);
  const confetti = addBurst(court, {
    kind: "confetti",
    from: [[5.3, 7, -12.4, 1.8, .4], [-8.7, 7, -12.8, 1.8, .4], [20.2, 7.4, .3, .4, 2.4], [-20.2, 5.4, .2, .4, 2.8]],
    count: 420,
    colors: [morroPalette.sun, morroPalette.coral, morroPalette.white, morroPalette.sky, morroPalette.pink, morroPalette.mint],
    size: .055,
    velocity: [0, 5.4, 2.2],
    spread: 3,
    life: 7
  });
  addFlanks(court);
  const clothSway = court.std("cloth").material.userData.kit.uSway.value;
  const baseSwayAmplitude = clothSway.x;
  let gustStrength = 0;
  let accumulatedExcessHype = 0;
  const lightTransition = new MorroWeather();
  let cableSpeedFactor = 1;
  court.onFrame(value => {
    lightTransition.step(value.dt, value.lightsOut);
    setCloudCover(lightTransition.cloud);
    const value2 = morroLumenMap.value.x * (1 - morroLumenMap.value.y);
    court.dim(courtsideLights[0], value2);
    court.dim(courtsideLights[1], value2);
    cableSpeedFactor += ((value.lightsOut > .4 ? 0 : 1) - cableSpeedFactor) * Math.min(1, value.dt * 1.4);
    advanceCableCars(value.dt, cableSpeedFactor);
    gustStrength *= Math.exp(-value.dt * 1.1);
    clothSway.x = baseSwayAmplitude * (1 + .35 * value.hype + 1.5 * gustStrength);
    accumulatedExcessHype += value.dt * Math.max(0, value.hype - .55);
    if (accumulatedExcessHype > 2.4) {
      accumulatedExcessHype = 0;
      kiteFlight.loop(.9);
    }
  });
  court.on("lightsOut", () => lightTransition.start("out"));
  court.on("lightsOn", () => lightTransition.start("back"));
  court.on(["dunk", "oop"], event => {
    gustStrength = 1;
    kiteFlight.loop(1.5);
    tryLaunchParakeets();
    confetti.fire(event.type === "oop" ? .7 : .45);
  });
  court.on("block", value => kiteFlight.cut(value.x));
  court.on("score", () => {
    gustStrength = Math.max(gustStrength, .4);
    kiteFlight.loop(.7);
  });
  court.on("ankles", () => {
    gustStrength = 1;
  });
  court.on("win", () => {
    confetti.fire(1);
    kiteFlight.soar();
    tryLaunchParakeets();
  });
}
// Build Morro Alto through the shared court builder with seed 212, a 47 × 25 m concrete floor laid in 3.1 × 3.5 m panels with 12 mm gaps, the kite mural, hoops, crowd and hillside scenery.
const buildMorroAlto = context => buildCourtFromSpec(context, {
  id: "morro",
  seed: 212,
  look: morroLook,
  sky: morroSky,
  landmark: [-2, 9, -30],
  floor: {
    surface: "concrete",
    size: [47, 25],
    color: "#c9ae8a",
    layout: {
      kind: "panels",
      size: [3.1, 3.5],
      gap: .012,
      gapColor: "#173a52"
    },
    paint: {
      inside: "#2a546e",
      outside: "#2a546e",
      key: "#1f425c",
      circle: {
        color: "#1f425c",
        alpha: .5
      },
      border: "#9c5a42",
      lines: "#f3e9d2",
      keyLines: "#f3e9d2"
    },
    borderWidth: 1.45,
    wear: .24,
    lineWear: .2,
    cracks: .25,
    stains: .15,
    scuffs: .35,
    chalk: .15,
    tone: .25,
    mural: {
      draw: paintKiteFloor,
      area: [27.6, 16.8],
      px: 4096,
      opacity: .94,
      wear: .12,
      edges: .75
    }
  },
  hoops: morroHoops,
  crowd: morroCrowd,
  build: buildMorroScene
});

export { buildMorroAlto as build }
