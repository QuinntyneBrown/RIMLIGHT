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
// Generate seeded ridges with one segment per degree at normal detail or one per two degrees at low detail, keeping at least eight and deriving the culling box from the vertices.
function addTerrain(court, options) {
  const kind = options.kind ?? "hills";
  const {
    rows,
    stroke,
    form,
    ...defaults
  } = terrainShapes[kind];
  const layers = options.layers ?? 3;
  const [innerRadius, outerRadius] = options.radius ?? defaults.radius;
  const [startRadians, endRadians] = (options.arc ?? [-115, 115]).map(item => item * Math.PI / 180);
  const [nearHeight, farHeight] = options.height ?? defaults.height;
  const featureSpan = options.span ?? 60;
  const origin = options.at ?? [0, 0, 0];
  const noise = terrainNoise(`ridge:${kind}:${options.seed ?? 1}`);
  const arcSegments = Math.max(8, Math.round((endRadians - startRadians) * 180 / Math.PI * (court.quality.detail ? 1 : .5)));
  const verticesPerRow = arcSegments + 1;
  const positions = [];
  const ridgeCoordinates = [];
  const hazeAndLayer = [];
  const indices = [];
  for (let index = 0; index < layers; index++) {
    const value = layers > 1 ? index / (layers - 1) : 0;
    const ratio = (outerRadius - innerRadius) / layers;
    const value2 = innerRadius + ratio * index;
    const value3 = nearHeight + (farHeight - nearHeight) * value;
    const value4 = featureSpan * (1 + .5 * value);
    const ratio2 = positions.length / 3;
    rows.forEach((item, index2) => {
      for (let index3 = 0; index3 <= arcSegments; index3++) {
        const value5 = startRadians + (endRadians - startRadians) * index3 / arcSegments;
        const value6 = value5 * value2;
        const value7 = value2 + item * ratio;
        const value8 = endRadians - startRadians > 6.2 ? 1 : MathUtils.smoothstep(Math.min(index3, arcSegments - index3) / arcSegments, 0, .12);
        const value9 = index2 === 0 ? -3 : form(noise, value6 / value4 + index * 13.3, index, item, value4 / value3, ratio / value3) * value3 * value8;
        positions.push(origin[0] + Math.sin(value5) * value7, origin[1] + value9, origin[2] - Math.cos(value5) * value7);
        ridgeCoordinates.push(value6, value9, value9 / Math.max(value3, .01));
        hazeAndLayer.push(options.haze.amount * (.4 + .6 * value), index + 1);
        if (index3 < arcSegments && index2 < rows.length - 1) {
          const value10 = ratio2 + index3 + index2 * verticesPerRow;
          indices.push(value10, value10 + 1, value10 + verticesPerRow + 1, value10, value10 + verticesPerRow + 1, value10 + verticesPerRow);
        }
      }
    });
  }
  const geometry = new BufferGeometry();
  const floatAttribute = (first, second) => new BufferAttribute(new Float32Array(first), second);
  geometry.setAttribute("position", floatAttribute(positions, 3));
  geometry.setAttribute("aR", floatAttribute(ridgeCoordinates, 3));
  geometry.setAttribute("aS", floatAttribute(hazeAndLayer, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const {
    key: keyLight,
    hemi: hemisphereLight
  } = court.look;
  const lights = options.lights;
  const lampColors = lights?.colors ?? ["#ffc27a", "#ffe0b0"];
  const rockColor = newColor(options.color);
  const material = modifyShader(new MeshBasicMaterial({
    fog: false
  }), `ridge:${kind}`, material2 => {
    Object.assign(material2.uniforms, {
      ...latticeUniforms,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uHaze: {
        value: newColor(options.haze.color)
      },
      uSun: {
        value: new Vector3(...(options.sun ?? keyLight.dir)).normalize()
      },
      uAmb: {
        value: newColor(hemisphereLight.sky).multiplyScalar(hemisphereLight.intensity * .32)
      },
      uKey: {
        value: newColor(keyLight.color).multiplyScalar(keyLight.intensity * .3)
      },
      uRock: {
        value: rockColor
      },
      uRock2: {
        value: options.color2 !== undefined ? newColor(options.color2) : rockColor.clone().multiplyScalar(.72)
      },
      uSnow: {
        value: options.snow ? newColor(options.snow.color) : rockColor
      },
      uG: {
        value: new Vector4(...stroke, options.snow?.from ?? 9)
      },
      uLamp: {
        value: new Vector2(lights?.amount ?? 0, lights?.survives ?? .4)
      },
      uLampA: {
        value: newColor(lampColors[0])
      },
      uLampB: {
        value: newColor(lampColors[lampColors.length - 1])
      }
    });
    material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", "attribute vec3 aR; attribute vec2 aS; varying vec3 vR, vUp; flat varying vec2 vS; varying float vX;")).replace(...appendChunk("begin_vertex", "vR = aR; vS = aS; vUp = normal; vX = position.x;"));
    material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", `#define K_LATTICE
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
  const ridgeMesh = new Mesh(geometry, material);
  ridgeMesh.name = "ridge";
  ridgeMesh.matrixAutoUpdate = false;
  return court.add(ridgeMesh, {
    box: new Box3().setFromBufferAttribute(geometry.getAttribute("position"))
  });
}

export { addTerrain }
