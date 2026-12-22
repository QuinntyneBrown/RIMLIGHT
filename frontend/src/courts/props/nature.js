// venue or props. See issues 048.

import { AdditiveBlending, Box3, BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { latticeNoiseGLSL } from '../../render/geometry.js'
import { sharedSceneUniforms } from '../../render/graphics.js'
import { newColor } from '../../presentation/focus.js'

function birdGeometry() {
  const items = [];
  const items2 = [];
  const items3 = [];
  const items4 = [];
  const apply = (value14, value15, value16, value17, value18, value19) => {
    items.push(value14, value15, value16);
    items2.push(value17, value18);
    items3.push(value19);
    return items.length / 3 - 1;
  };
  const value = apply(.5, .06, 0, 0, 0, .9);
  const value2 = apply(-.55, .05, .13, 0, 0, .55);
  const value3 = apply(-.55, .05, -.13, 0, 0, .55);
  const value4 = apply(.1, .15, 0, 0, 0, 1);
  const value5 = apply(.05, -.12, 0, 0, 0, .5);
  const value6 = apply(.08, .02, .12, 0, 0, .8);
  const value7 = apply(.08, .02, -.12, 0, 0, .8);
  const value8 = apply(-.28, .04, 0, 0, 0, .7);
  items4.push(value, value4, value6, value, value7, value4, value, value6, value5, value, value5, value7, value4, value8, value6, value4, value7, value8, value6, value8, value5, value7, value5, value8, value8, value2, value3, value8, value3, value2);
  for (const item of [1, -1]) {
    const value9 = apply(.26, .08, .06 * item, item, 0, .95);
    const value10 = apply(-.12, .08, .06 * item, item, 0, .75);
    const value11 = apply(.3, .08, .5 * item, item, .5, 1);
    const value12 = apply(-.06, .08, .5 * item, item, .5, .8);
    const value13 = apply(.02, .08, 1.05 * item, item, 1, .45);
    items4.push(value9, value10, value12, value9, value12, value11, value11, value12, value13, value9, value12, value10, value9, value11, value12, value11, value13, value12);
  }
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array(items), 3));
  instancedBufferGeometry.setAttribute("aW", new BufferAttribute(new Float32Array(items2), 2));
  instancedBufferGeometry.setAttribute("aK", new BufferAttribute(new Float32Array(items3), 1));
  instancedBufferGeometry.setIndex(items4);
  return instancedBufferGeometry;
}
const birdVertexGLSL = `
  attribute vec2 aW; attribute float aK; uniform float uTime, uLightsOut; uniform vec3 uCol, uAmb, uKey;
  varying vec3 vC; ${latticeNoiseGLSL}
  // Wing stroke: the outer half lags behind.
  vec3 kFlap( vec3 p, float a ) { if ( aW.x == 0.0 ) return p; float t = aW.y, s = sin( a ) * 0.9, s2 = sin( a - 0.9 ) * 0.9; float z = p.z, y = p.y; y += min( t, 0.5 ) * s + max( 0.0, t - 0.5 ) * s2; z *= 1.0 - 0.12 * abs( s ); return vec3( p.x - 0.12 * max( 0.0, s ) * t, y, z ); }`;
const birdUniforms = (court, color) => ({
  uTime: sharedSceneUniforms.uTime,
  uLightsOut: sharedSceneUniforms.uLightsOut,
  uCol: {
    value: newColor(color)
  },
  uAmb: {
    value: newColor(court.look.hemi.sky).multiplyScalar(court.look.hemi.intensity * .32)
  },
  uKey: {
    value: newColor(court.look.key.color).multiplyScalar(court.look.key.intensity * .28)
  }
});
const birdFragmentGLSL = "varying vec3 vC; void main() { gl_FragColor = vec4( vC, 1.0 ); }";
// Seed four values per bird for the flight shader, convert orbit speed to angular speed and bound the flock around its center for court culling.
function addFlock(court, options) {
  const count = options.count ?? 12;
  const geometry = birdGeometry();
  const instances = new Float32Array(count * 4);
  for (let index = 0; index < instances.length; index++) {
    instances[index] = court.rng.next();
  }
  geometry.setAttribute("aB", new InstancedBufferAttribute(instances, 4));
  geometry.instanceCount = count;
  const radius = options.radius ?? 14;
  const material = new ShaderMaterial({
    name: "flock",
    side: DoubleSide,
    uniforms: {
      ...birdUniforms(court, options.color ?? "#e6e2da"),
      uAt: {
        value: new Vector3(...options.at)
      },
      uP: {
        value: new Vector4(radius, (options.speed ?? 7) / radius, options.size ?? .42, options.glide ?? .5)
      }
    },
    vertexShader: `
      attribute vec4 aB; uniform vec3 uAt; uniform vec4 uP; ${birdVertexGLSL}
      vec3 at( float t ) { float a = t + ( aB.x - 0.5 ) * 1.6, r = uP.x * ( 0.72 + 0.5 * aB.y + 0.12 * sin( t * 1.7 + aB.z * 9.0 ) ); return uAt + vec3( cos( a ) * r, ( aB.w - 0.5 ) * uP.x * 0.35 + sin( t * 2.3 + aB.y * 20.0 ) * uP.x * 0.06, sin( a ) * r * 0.7 ); }
      void main() {
        float t = uTime * uP.y * ( 0.92 + 0.16 * aB.z ); vec3 p = at( t ), f = normalize( at( t + 0.02 ) - p ), s = normalize( cross( f, vec3( 0.0, 1.0, 0.0 ) ) ), u = cross( s, f );
        // Lean into the turn.
        vec3 s2 = normalize( s - u * 0.42 ), u2 = cross( s2, f );
        float beat = smoothstep( uP.w - 0.25, uP.w + 0.05, kNoise( vec2( uTime * 0.6 + aB.x * 40.0, aB.y * 9.0 ) ) ), ph = uTime * ( 15.0 + 5.0 * aB.y ) + aB.x * 30.0;
        vec3 q = kFlap( position, mix( 0.25, ph, step( 0.02, beat ) ) ); q.y = mix( position.y + aW.y * 0.14, q.y, beat );
        vec3 w = p + ( f * q.x + u2 * q.y - s2 * q.z ) * uP.z; float up = aK * ( 0.6 + 0.4 * u2.y );
        vC = uCol * ( uAmb + uKey * up ) * mix( 1.0, 0.15, uLightsOut ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,
    fragmentShader: birdFragmentGLSL
  });
  const flockMesh = new Mesh(geometry, material);
  flockMesh.frustumCulled = false;
  flockMesh.name = "flock";
  const horizontalExtent = radius * 1.4;
  return court.add(flockMesh, {
    reflect: false,
    box: new Box3(new Vector3(options.at[0] - horizontalExtent, options.at[1] - radius * .4, options.at[2] - horizontalExtent), new Vector3(options.at[0] + horizontalExtent, options.at[1] + radius * .4, options.at[2] + horizontalExtent))
  });
}
// Cycle through ground zones to place pigeons and ignore repeated bursts until more than half a second after the flight duration.
function addPigeons(court, options) {
  const count = options.count ?? 14;
  const geometry = birdGeometry();
  const origins = new Float32Array(count * 4);
  const flights = new Float32Array(count * 4);
  for (let index = 0; index < count; index++) {
    const zone = options.zones[index % options.zones.length];
    origins.set([zone[0] + court.rng.range(-1, 1) * zone[3], zone[1], zone[2] + court.rng.range(-1, 1) * zone[4], court.rng.next()], index * 4);
    flights.set([court.rng.range(-1, 1), court.rng.range(.7, 1.3), court.rng.range(-1, .1), court.rng.next()], index * 4);
  }
  geometry.setAttribute("aA", new InstancedBufferAttribute(origins, 4));
  geometry.setAttribute("aB", new InstancedBufferAttribute(flights, 4));
  geometry.instanceCount = count;
  const startTimeUniform = {
    value: -1e3
  };
  const returnSeconds = options.back ?? 14;
  const material = new ShaderMaterial({
    name: "pigeons",
    side: DoubleSide,
    uniforms: {
      ...birdUniforms(court, options.color ?? "#7f8796"),
      uStart: startTimeUniform,
      uP: {
        value: new Vector2(options.size ?? .3, returnSeconds)
      }
    },
    vertexShader: `
      attribute vec4 aA, aB; uniform float uStart; uniform vec2 uP; ${birdVertexGLSL}
      void main() {
        float t = uTime - uStart - aB.w * 0.35, air = step( 0.0, t ) * step( t, uP.y ), seed = aA.w * 91.0;
        // On the ground: a few steps, a pause, a peck.
        float g0 = uTime * 0.5 + seed, k = floor( g0 ), f = fract( g0 ), go = smoothstep( 0.0, 0.25, f ), yaw = mix( kHash( k - 1.0 + seed ), kHash( k + seed ), go ) * 6.28;
        vec2 h0 = kHash2( vec2( k - 1.0, seed ) ) - 0.5, h1 = kHash2( vec2( k, seed ) ) - 0.5; vec2 st = mix( h0, h1, go ) * 0.7;
        float peck = max( 0.0, sin( uTime * 9.0 + seed ) ) * step( 0.55, kHash( k * 1.7 + seed ) ) * step( 0.3, f );
        vec3 p = aA.xyz + vec3( st.x, 0.11, st.y ), q = position; vec3 fw = vec3( cos( yaw ), 0.0, sin( yaw ) );
        if ( aW.x != 0.0 ) q = mix( q, vec3( q.x - 0.22 * aW.y, 0.06, 0.11 * aW.x ), 1.0 - air );
        q.y += ( -0.22 * peck + 0.05 ) * smoothstep( 0.0, 0.5, q.x ) * ( 1.0 - air ) + ( 1.0 - air ) * q.x * 0.22;
        if ( air > 0.5 ) {
          // Up and away in a widening curve, then back down at the end.
          float out1 = min( t, uP.y - t ), e = 1.0 - exp( -out1 * 0.9 ), away = out1 * ( 3.2 + 2.0 * aB.w );
          vec3 d = normalize( vec3( aB.x * 1.4 + 0.5 * sin( t * 0.8 + seed ), 0.0, aB.z - 0.35 ) );
          vec3 g1 = p + d * away * e + vec3( 0.0, ( 3.6 * aB.y ) * e + out1 * 0.55, 0.0 ); fw = t < uP.y * 0.5 ? d : -d; p = g1;
          q = kFlap( position, uTime * 34.0 + seed );
        }
        vec3 s = normalize( cross( fw, vec3( 0.0, 1.0, 0.0 ) ) ); vec3 w = p + ( fw * q.x + vec3( 0.0, 1.0, 0.0 ) * q.y - s * q.z ) * uP.x;
        vC = uCol * ( 0.75 + 0.5 * aB.w ) * ( uAmb + uKey * aK ) * mix( 1.0, 0.12, uLightsOut ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,
    fragmentShader: birdFragmentGLSL
  });
  const pigeonMesh = new Mesh(geometry, material);
  pigeonMesh.frustumCulled = false;
  pigeonMesh.name = "pigeons";
  court.add(pigeonMesh, {
    reflect: false
  });
  return {
    mesh: pigeonMesh,
    burst: () => {
      if (sharedSceneUniforms.uTime.value - startTimeUniform.value > returnSeconds + .5) {
        startTimeUniform.value = sharedSceneUniforms.uTime.value;
      }
    }
  };
}
// Move additive light sprites along a timed route, reversing alternate instances when a return color is supplied and padding the endpoint bounds by two units.
function addMovingLights(court, options) {
  const count = options.count ?? 10;
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const instances = new Float32Array(count * 4);
  for (let index = 0; index < count; index++) {
    instances.set([(index + court.rng.next() * .7) / count, options.back ? index % 2 : 0, court.rng.range(.8, 1.25), court.rng.next()], index * 4);
  }
  geometry.setAttribute("aM", new InstancedBufferAttribute(instances, 4));
  geometry.instanceCount = count;
  const startPoint = new Vector3(...options.from);
  const endPoint = new Vector3(...options.to);
  const routeLengthOrOne = startPoint.distanceTo(endPoint) || 1;
  const material = new ShaderMaterial({
    name: "movers",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uA: {
        value: startPoint
      },
      uB: {
        value: endPoint
      },
      uC1: {
        value: newColor(options.color)
      },
      uC2: {
        value: newColor(options.back ?? options.color)
      },
      uP: {
        value: new Vector4((options.speed ?? 9) / routeLengthOrOne, options.size ?? .5, options.intensity ?? 1.4, options.survives ?? .5)
      },
      uL: {
        value: new Vector2(options.lane ?? .8, options.blink ? 1 : 0)
      }
    },
    vertexShader: `
      attribute vec4 aM; uniform vec3 uA, uB, uC1, uC2; uniform vec4 uP; uniform vec2 uL; uniform float uTime, uLightsOut; varying vec2 vQ; varying vec3 vC;
      void main() {
        float t = fract( aM.x + uTime * uP.x * aM.z ); t = mix( t, 1.0 - t, aM.y ); vec3 p = mix( uA, uB, t ); p.z += ( aM.y - 0.5 ) * uL.x; vec4 v = viewMatrix * vec4( p, 1.0 ); float s = max( uP.y, -v.z * 0.0022 ); v.xy += position.xy * s; vQ = position.xy;
        vC = mix( uC1, uC2, aM.y ) * uP.z * smoothstep( 0.0, 0.05, t ) * smoothstep( 1.0, 0.95, t ) * mix( 1.0, uP.w, uLightsOut ) * mix( 1.0, smoothstep( 0.6, 0.8, sin( uTime * 5.0 + aM.w * 6.28 ) ), uL.y ); gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: "varying vec2 vQ; varying vec3 vC; void main() { float g = max( 0.0, 1.0 - length( vQ ) ); gl_FragColor = vec4( vC * ( pow( g, 3.0 ) * 0.6 + pow( g, 12.0 ) * 3.0 ), 1.0 ); }"
  });
  const lightsMesh = new Mesh(geometry, material);
  lightsMesh.renderOrder = 12;
  lightsMesh.frustumCulled = false;
  lightsMesh.name = "movers";
  return court.add(lightsMesh, {
    box: new Box3().setFromPoints([startPoint, endPoint]).expandByScalar(2)
  });
}

export { addFlock, addMovingLights, addPigeons }
