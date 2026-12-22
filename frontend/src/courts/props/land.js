// venue or props. See issues 048.

import { SeededRandom, newColor } from '../../presentation/focus.js'
import { Box3, BufferAttribute, BufferGeometry, MathUtils, Mesh, MeshBasicMaterial, Vector2, Vector3, Vector4 } from 'three'
import { appendChunk, latticeNoiseGLSL, latticeUniforms, modifyShader } from '../../render/geometry.js'
import { sharedSceneUniforms } from '../../render/graphics.js'

function terrainNoise(seed) {
  const random = new SeededRandom(seed);
  const values = Float32Array.from({
    length: 4096
  }, () => random.next());
  const apply = (first, second) => values[(first & 63) + (second & 63) * 64];
  const apply2 = value => value * value * (3 - 2 * value);
  return (first, second) => {
    const rounded = Math.floor(first);
    const rounded2 = Math.floor(second);
    const value = apply2(first - rounded);
    const value2 = apply2(second - rounded2);
    return (apply(rounded, rounded2) * (1 - value) + apply(rounded + 1, rounded2) * value) * (1 - value2) + (apply(rounded, rounded2 + 1) * (1 - value) + apply(rounded + 1, rounded2 + 1) * value) * value2;
  };
}
const ridgeCrest = .68;
const ridgeProfile = along => along < ridgeCrest ? along / ridgeCrest : 1 - (along - ridgeCrest) / (1 - ridgeCrest);
const triangleWave = phase => 1 - Math.abs(2 * phase - 1);
const terrainShapes = {
  hills: {
    height: [10, 32],
    radius: [90, 230],
    rows: [0, .1, .22, .34, .46, .57, ridgeCrest, 1],
    stroke: [.05, .07, .5],
    form(callback, y, z, w) {
      const value = ridgeProfile(w);
      return (.2 + .8 * (callback(y + (1 - value) * .35, z * 9.7) * .66 + callback(y * 2.3 + 5, z * 4.1) * .34)) * Math.sin(value * Math.PI / 2) + .16 * (callback(y * 3.4, w * 3 + z * 7) - .5) * value;
    }
  },
  peaks: {
    height: [24, 70],
    radius: [90, 230],
    rows: [0, .1, .21, .32, .44, .56, ridgeCrest, 1],
    stroke: [.1, .05, .42],
    form(callback, value, value2, value3, value4) {
      const value5 = ridgeProfile(value3);
      let result = .1 * value5 * (.5 + callback(value * 3, value2 * 3.7));
      const rounded = Math.floor(value * 2);
      for (let index = rounded - 4; index <= rounded + 4; index++) {
        const value6 = callback(index * 7.31 + .5, value2 * 9.7 + .5);
        const value7 = callback(index * 3.17 + .5, value2 * 5.3 + 11.5);
        const value8 = (index + value6) / 2 + (value7 - .5) * 1.1 * (1 - value5) + .09 * (callback(value * 5 + index, value3 * 4) - .5);
        result = Math.max(result, (.3 + .7 * value7 ** 1.4) * value5 ** 1.1 - Math.abs(value - value8) * value4 * (.62 + .4 * value6));
      }
      return result + .05 * value5 * (triangleWave(callback(value * 9, value2 * 5.9 + value3 * 2)) - .5);
    }
  },
  mesa: {
    height: [18, 46],
    radius: [90, 230],
    rows: [0, .13, .26, .37, .41, .43, .94, 1],
    stroke: [.12, .035, .5],
    form(callback, value, value2, value3, value4, value5) {
      let result = value3 > 0 && value3 < 1 ? .05 * callback(value * 2.5, value2 * 1.7) : 0;
      const rounded = Math.floor(value * 1.4);
      for (let index = rounded - 2; index <= rounded + 2; index++) {
        const value6 = callback(index * 7.31 + .5, value2 * 9.7 + .5);
        const value7 = callback(index * 3.17 + .5, value2 * 5.3 + 11.5);
        if (value6 < .34) {
          continue;
        }
        const value8 = .07 + .34 * value7 * value7;
        const value9 = (Math.abs(value - (index + .5 + (value7 - .5) * .5) / 1.4) - value8 + .02 * callback(value * 14, index)) * value4;
        const maxValue = Math.max(value9, (.425 - value3) * value5, (value3 - .95) * value5 * 9, 0);
        const value10 = .55 + .45 * value6;
        result = Math.max(result, maxValue <= 0 ? value10 : maxValue < .05 ? value10 * (1 - 12.4 * maxValue) : value10 * .38 - (maxValue - .05) * .6);
      }
      return result;
    }
  },
  dunes: {
    height: [3, 7],
    radius: [40, 120],
    rows: [0, .1, .2, .32, .44, .56, ridgeCrest, 1],
    stroke: [.03, .12, .2],
    form(callback, y, z, w) {
      const value = ridgeProfile(w);
      return (.25 + .45 * callback(y * .8, z * 9.7)) * Math.sin(value * Math.PI / 2) + .5 * triangleWave(callback(y * 1.1 + w * 1.2, z * 4.7 + 3.5)) ** 1.5 * (.2 + .8 * value);
    }
  }
};
function addTerrain(court, options) {
  const kind = options.kind ?? "hills";
  const {
    rows,
    stroke,
    form,
    ...defaults
  } = terrainShapes[kind];
  const layers = options.layers ?? 3;
  const [value, value2] = options.radius ?? defaults.radius;
  const [items, items2] = (options.arc ?? [-115, 115]).map(item => item * Math.PI / 180);
  const [value3, value4] = options.height ?? defaults.height;
  const value5 = options.span ?? 60;
  const value6 = options.at ?? [0, 0, 0];
  const value7 = terrainNoise(`ridge:${kind}:${options.seed ?? 1}`);
  const maxValue = Math.max(8, Math.round((items2 - items) * 180 / Math.PI * (court.quality.detail ? 1 : .5)));
  const value8 = maxValue + 1;
  const values = [];
  const items3 = [];
  const items4 = [];
  const items5 = [];
  for (let index = 0; index < layers; index++) {
    const value9 = layers > 1 ? index / (layers - 1) : 0;
    const ratio = (value2 - value) / layers;
    const value10 = value + ratio * index;
    const value11 = value3 + (value4 - value3) * value9;
    const value12 = value5 * (1 + .5 * value9);
    const ratio2 = values.length / 3;
    rows.forEach((item, index2) => {
      for (let index3 = 0; index3 <= maxValue; index3++) {
        const value15 = items + (items2 - items) * index3 / maxValue;
        const value16 = value15 * value10;
        const value17 = value10 + item * ratio;
        const value18 = items2 - items > 6.2 ? 1 : MathUtils.smoothstep(Math.min(index3, maxValue - index3) / maxValue, 0, .12);
        const value19 = index2 === 0 ? -3 : form(value7, value16 / value12 + index * 13.3, index, item, value12 / value11, ratio / value11) * value11 * value18;
        values.push(value6[0] + Math.sin(value15) * value17, value6[1] + value19, value6[2] - Math.cos(value15) * value17);
        items3.push(value16, value19, value19 / Math.max(value11, .01));
        items4.push(options.haze.amount * (.4 + .6 * value9), index + 1);
        if (index3 < maxValue && index2 < rows.length - 1) {
          const value20 = ratio2 + index3 + index2 * value8;
          items5.push(value20, value20 + 1, value20 + value8 + 1, value20, value20 + value8 + 1, value20 + value8);
        }
      }
    });
  }
  const bufferGeometry = new BufferGeometry();
  const apply = (first, second) => new BufferAttribute(new Float32Array(first), second);
  bufferGeometry.setAttribute("position", apply(values, 3));
  bufferGeometry.setAttribute("aR", apply(items3, 3));
  bufferGeometry.setAttribute("aS", apply(items4, 2));
  bufferGeometry.setIndex(items5);
  bufferGeometry.computeVertexNormals();
  const {
    key,
    hemi
  } = court.look;
  const lights = options.lights;
  const values2 = lights?.colors ?? ["#ffc27a", "#ffe0b0"];
  const value13 = newColor(options.color);
  const value14 = modifyShader(new MeshBasicMaterial({
    fog: false
  }), `ridge:${kind}`, material => {
    Object.assign(material.uniforms, {
      ...latticeUniforms,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uHaze: {
        value: newColor(options.haze.color)
      },
      uSun: {
        value: new Vector3(...(options.sun ?? key.dir)).normalize()
      },
      uAmb: {
        value: newColor(hemi.sky).multiplyScalar(hemi.intensity * .32)
      },
      uKey: {
        value: newColor(key.color).multiplyScalar(key.intensity * .3)
      },
      uRock: {
        value: value13
      },
      uRock2: {
        value: options.color2 !== undefined ? newColor(options.color2) : value13.clone().multiplyScalar(.72)
      },
      uSnow: {
        value: options.snow ? newColor(options.snow.color) : value13
      },
      uG: {
        value: new Vector4(...stroke, options.snow?.from ?? 9)
      },
      uLamp: {
        value: new Vector2(lights?.amount ?? 0, lights?.survives ?? .4)
      },
      uLampA: {
        value: newColor(values2[0])
      },
      uLampB: {
        value: newColor(values2[values2.length - 1])
      }
    });
    material.vertexShader = material.vertexShader.replace(...appendChunk("common", "attribute vec3 aR; attribute vec2 aS; varying vec3 vR, vUp; flat varying vec2 vS; varying float vX;")).replace(...appendChunk("begin_vertex", "vR = aR; vS = aS; vUp = normal; vX = position.x;"));
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", `#define K_LATTICE
varying vec3 vR, vUp; flat varying vec2 vS; varying float vX; uniform float uLightsOut; uniform vec3 uHaze, uSun, uAmb, uKey, uRock, uRock2, uSnow, uLampA, uLampB; uniform vec4 uG; uniform vec2 uLamp; ${latticeNoiseGLSL}`)).replace(...appendChunk("color_fragment", `
        vec3 N = normalize( vUp ); vec2 g = vec2( vR.x * uG.x, vR.y * uG.y ) + vS.y * 7.0;
        // Broad strokes, and finer ones as long as they are bigger than a pixel.
        float n1 = kFbm( g ), n2 = mix( kNoise( g * 4.7 + 3.0 ), 0.5, smoothstep( 0.15, 0.6, max( fwidth( g.x ), fwidth( g.y ) ) * 4.7 ) );
        float lit = dot( N, uSun ) + ( n1 - 0.5 ) * uG.z + ( n2 - 0.5 ) * uG.z * 0.5, t = clamp( lit * 3.4, 0.0, 3.0 ), tone = ( floor( t ) + smoothstep( 0.25, 0.75, fract( t ) ) ) / 3.0;
        vec3 rock = ${kind === "mesa" ? "mix( uRock, uRock2, smoothstep( 0.44, 0.58, kNoise( vec2( vR.y * 0.45 + ( n1 - 0.5 ) * 1.1, 3.0 ) ) ) )" : "mix( uRock, uRock2, smoothstep( 0.46, 0.6, n1 + ( 0.45 - vR.z ) * 0.22 ) )"};
        rock = mix( rock, uSnow, smoothstep( -0.05, 0.06, vR.z - uG.w + ( n1 - 0.5 ) * 0.5 + ( N.y - 0.7 ) * 0.3 ) );
        rock *= ( uAmb * ( 0.7 + 0.4 * clamp( vR.z, 0.0, 1.0 ) ) + uKey * tone ) * mix( 1.0, 0.2, uLightsOut );
        // Mist lies thickest at the foot.
        float hz = clamp( vS.x * ( 1.3 - 0.6 * clamp( vR.z, 0.0, 1.0 ) ), 0.0, 1.0 );
        diffuseColor.rgb = mix( rock, uHaze * mix( 1.0, 0.12, uLightsOut ), hz );
        if ( uLamp.x > 0.0 ) {
          vec2 q = vec2( vR.x, vR.y * 1.6 ) / 4.0, id = floor( q ); vec3 h = kHash3( id + vS.y * 61.0 ); float fw = max( fwidth( q.x ), fwidth( q.y ) );
          float on = step( h.x, uLamp.x * smoothstep( 0.6, 0.05, vR.z ) ) * smoothstep( 0.10 + fw, 0.0, length( fract( q ) - 0.25 - 0.5 * h.yz ) ) * ( 1.0 - smoothstep( 0.5, 1.4, fw ) );
          diffuseColor.rgb += mix( uLampA, uLampB, h.y ) * on * 2.6 * ( 1.0 - hz * 0.6 ) * mix( 1.0, uLamp.y, clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -60.0, 60.0, vX ), 0.0, 1.0 ) );
        }`));
  });
  const mesh = new Mesh(bufferGeometry, value14);
  mesh.name = "ridge";
  mesh.matrixAutoUpdate = false;
  return court.add(mesh, {
    box: new Box3().setFromBufferAttribute(bufferGeometry.getAttribute("position"))
  });
}

export { addTerrain }
