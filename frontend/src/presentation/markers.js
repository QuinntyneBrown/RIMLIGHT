// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { CanvasTexture, Color, DoubleSide, DynamicDrawUsage, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, LinearMipmapLinearFilter, Mesh } from 'three'
import { athleteActions, athleteCount, attackSign, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamOf, teamSize } from '../catalog/rules.js'
import { alleyOops } from '../catalog/moves.js'
import { clamp, damp, lengthXZ, saturate } from '../match/math.js'
import { effectMaterial, effectQuad, paperColor } from './effect-pool.js'
import { previewReceiver } from '../match/actions/pass.js'
import { shotMeter } from '../match/actions/shoot.js'
import markerVertex from '../shaders/markerVertex.glsl?raw'

const markerLimit = 16;
const markerStride = 20;
const labelLayout = {
  w: 192,
  h: 128,
  n: 6
};
const markerFragment = `
  in vec2 vP; flat in vec4 vB, vC, vD, vE; flat in float vKind; flat in float vPpm;
  uniform sampler2D tLabels;
  const vec3 DANGER = vec3( 1.0, 0.045, 0.105 ), GOOD = vec3( 0.578, 1.0, 0.047 );
  /** Distance in pixels from a level set. */
  float px( float g ) { return g / max( length( vec2( dFdx( g ), dFdy( g ) ) ), 1e-6 ); }
  float fill( float d ) { return clamp( 0.5 - d, 0.0, 1.0 ); }
  vec4 acc = vec4( 0.0 );
  /** Paint over what is there. */
  void put( vec3 c, float a ) { acc.rgb = acc.rgb * ( 1.0 - a ) + c * a; acc.a = acc.a * ( 1.0 - a ) + a; }
  void main() {
    int kind = int( vKind + 0.5 ); vec2 p = vP; float r = length( p ), S = clamp( vPpm / 140.0, 0.62, 3.2 );
    vec3 col = vC.rgb; float glow = vC.w * ( 1.0 + uLightsOut * 0.35 ), alpha = vB.w;
    if ( kind == 0 ) {
      float F = vB.z, local = vD.y, target = vD.w, ball = vE.y, jump = vE.z;
      // ORANGE stands in a ring, BLUE in a square with one corner ahead: the teams differ without any colour. The y of q runs where one faces.
      vec2 f = vB.xy, q = vec2( p.x * f.y - p.y * f.x, dot( p, f ) );
      float R = 0.47 * ( 1.0 - 0.22 * jump ), D = mix( 1.28, 1.0, vE.w ), T = mix( 3.7, 4.0, local ) * S;
      r = mix( ( abs( q.x ) + abs( q.y ) ) / D, r, vE.w );
      float ring = px( r - R );
      // Ink bed first, then light, then a thin white line, so that blue stands off a blue floor.
      put( INK, fill( abs( ring ) - T - mix( 1.5, 2.2, local ) * S ) * mix( 0.80, 0.95, local ) * mix( 1.0, 0.55, uLightsOut ) );
      // Whoever has the ball stands in a printed pool of their own light.
      float inside = fill( ring + T );
      float tone = inside * smoothstep( 0.05, 1.0, r / R ) * max( ball * 0.55, target * ( 0.45 + 0.25 * sin( uT * 11.0 ) ) );
      put( col * glow * 1.1, dots( tone, 4.0 ) * 0.8 );
      put( col * glow * mix( mix( 1.0, 0.58, uLightsOut ), 1.55, local ), fill( abs( ring ) - T ) );
      put( mix( CHALK * 1.1, hot( col ) * glow * 2.3, local ), fill( abs( ring ) - T * mix( 0.2, 0.27, local ) ) * max( local, 1.0 - uLightsOut ) );
      // Facing: a wedge outside the ring, longer when it points along the line of sight.
      float L = 0.17 * mix( 1.0, min( F * 0.62, 2.4 ), f.y * f.y ), W = 0.19 * mix( 1.0, min( F * 0.55, 2.2 ), f.x * f.x );
      float base = R * D + 0.045 * mix( 1.0, F * 0.55, f.y * f.y );
      float k = 1.0 - ( q.y - base ) / L;
      float wedge = max( px( abs( q.x ) - W * k ), max( px( base - q.y ), px( q.y - base - L ) ) );
      put( INK, fill( wedge - 1.8 * S ) * 0.9 );
      put( mix( col, hot( col ), local * 0.6 ) * glow * mix( mix( 1.0, 0.72, uLightsOut ), 1.9, local ), fill( wedge ) );
      if ( local > 0.5 ) {
        // Turbo: an arc along the near side, in eight cells, emptied from the right.
        float B = R * mix( 1.13, 1.0, vE.w );
        vec2 e = vec2( B + 0.115, B + 0.062 * F ); float g = px( length( p / e ) - 1.0 );
        float a = atan( p.x / e.x, -p.y / e.y ) / 1.12 * 0.5 + 0.5;
        float on = step( 0.0, a ) * step( a, 1.0 );
        float cellGap = step( 0.10, abs( fract( a * 8.0 - 0.5 ) - 0.5 ) * 2.0 );
        float low = smoothstep( 0.30, 0.18, vD.x ), full = step( a, vD.x );
        put( INK, fill( abs( g ) - 4.4 * S ) * on * 0.82 );
        vec3 tc = mix( CHALK * 1.25, DANGER * ( 1.6 + 0.9 * sin( uT * 16.0 ) ), low );
        put( tc * 0.16, fill( abs( g ) - 2.5 * S ) * on * cellGap );
        put( tc * mix( 1.0, 1.3, uLightsOut ), fill( abs( g ) - 2.5 * S ) * on * cellGap * full );
        // Number plate, stretched along the line of sight so that it looks upright on screen.
        float h = 0.098 * F, y0 = -( B + 0.062 * F + 0.045 * F + h );
        vec2 u = vec2( p.x + ( p.y - y0 ) * 0.22 / F, p.y - y0 ) / vec2( 0.185, h );
        float plate = max( px( abs( u.x ) - 1.0 ), px( abs( u.y ) - 1.0 ) );
        put( INK, fill( plate - 1.8 * S ) * 0.9 );
        put( col * 1.35 * mix( 1.0, 1.2, uLightsOut ), fill( plate ) );
        if ( abs( u.x ) < 1.0 && abs( u.y ) < 1.0 ) {
          vec2 uv = vec2( ( vD.z - 1.0 + u.x * 0.5 + 0.5 ) / ${labelLayout.n.toFixed(1)}, u.y * 0.5 + 0.5 );
          float t = textureLod( tLabels, uv, max( 0.0, log2( ${labelLayout.w.toFixed(1)} / ( 0.37 * vPpm ) ) - 0.6 ) ).r;
          put( INK, clamp( ( t - 0.5 ) / max( fwidth( t ), 0.08 ) + 0.5, 0.0, 1.0 ) );
        }
      }
      if ( target > 0.01 ) {
        // Four brackets that turn around the receiver.
        float g = px( length( p ) - R - 0.17 - 0.03 * sin( uT * 9.0 ) );
        float a = abs( fract( ( atan( p.y, p.x ) + uT * 1.6 ) / 6.2831853 * 4.0 ) - 0.5 );
        float on = step( a, 0.27 );
        put( INK, fill( abs( g ) - 4.0 * S ) * step( a, 0.29 ) * 0.7 * target );
        put( mix( CHALK, hot( col ), 0.35 ) * 1.9, fill( abs( g ) - 2.1 * S ) * on * target );
      }
      if ( vE.x > 0.01 ) {
        // Loaded: a live wire runs around the ring when a lob would find this athlete.
        float th = atan( p.y, p.x ), b = floor( uT * 22.0 );
        float z = ( n11( ( th + 3.2 ) * 5.5 + b * 7.7 ) - 0.5 ) * 0.22 + ( n11( ( th + 3.2 ) * 15.0 + b * 3.1 ) - 0.5 ) * 0.10;
        float seam = smoothstep( 0.0, 0.25, 3.1416 - abs( th ) );
        float g = px( r - R * 1.05 - z * seam );
        float gate = step( 0.35, n11( ( th + 3.2 ) * 1.6 + b * 1.9 ) );
        put( col * glow * 1.4, fill( abs( g ) - 2.4 * S ) * gate * vE.x );
        put( hot( col ) * glow * 3.2, fill( abs( g ) - 0.9 * S ) * gate * vE.x );
      }
    } else if ( kind == 1 ) {
      // Where the ball comes down: a cross that is fixed and a ring that closes on it.
      float t = vD.x, R0 = 0.30; float F = vB.z;
      float in0 = px( r - R0 ), g = px( r - R0 - t * 1.15 );
      float a = atan( p.y, p.x ) / 6.2831853;
      float dash = step( 0.22, abs( fract( a * 14.0 + uT * 0.35 ) - 0.5 ) * 2.0 );
      vec2 q = abs( p ) / vec2( 1.0, 1.0 );
      float cross1 = min( max( px( q.x - 0.14 ), abs( px( p.y ) ) - 1.3 * S ), max( px( q.y - 0.14 ), abs( px( p.x ) ) - 1.3 * S ) );
      put( INK, fill( abs( in0 ) - 3.0 * S ) * 0.65 ); put( INK, fill( cross1 - 1.4 * S ) * 0.65 );
      put( INK, fill( abs( g ) - 3.0 * S ) * 0.45 * dash );
      put( col * glow, dots( smoothstep( R0, 0.0, r ) * 0.55 * smoothstep( 0.5, 0.0, t ), 4.0 ) * 0.7 );
      put( col * glow * 1.7, fill( abs( in0 ) - 1.6 * S ) );
      put( col * glow * 1.7, fill( cross1 ) );
      put( hot( col ) * glow * 1.8, fill( abs( g ) - 1.5 * S ) * dash * smoothstep( 1.25, 0.6, t ) );
    } else {
      // Shot meter: filled from the feet upward along an arc beside the shooter.
      const float A = 0.96, Rm = 0.96;
      float ang = atan( p.y, p.x ), k = ( ang + A ) / ( 2.0 * A ), auto1 = vE.w;
      float g = px( r - Rm ), end = max( px( ang - A ), px( -A - ang ) );
      float t = k * auto1, now = vD.x, ideal = vD.y, perfect = vD.z, good = vD.w;
      float done = vE.x, grade = vE.y, age = vE.z;
      float wide = 5.2 * S, track = max( abs( g ) - wide, end );
      vec3 gc = grade < 0.5 ? GOOD * 2.4 : grade < 1.5 ? CHALK * 1.8 : DANGER * 2.0;
      put( INK, fill( track - 2.4 * S ) * 0.88 );
      put( CHALK * 0.10, fill( track ) * 0.9 );
      float zg = px( abs( t - ideal ) - good ), zp = px( abs( t - ideal ) - perfect );
      put( mix( col, CHALK, 0.25 ) * 0.42, fill( max( track, zg ) ) );
      put( col * 1.5 * glow, fill( max( track + 1.4 * S, px( t - now ) ) ) * step( done, 0.5 ) );
      put( gc * 0.75, fill( max( track + 1.4 * S, px( t - now ) ) ) * step( 0.5, done ) );
      // The perfect window is wider than the track, so it is found without looking.
      float gate = max( abs( g ) - wide - 5.0 * S, zp );
      put( INK, fill( gate - 2.0 * S ) * 0.9 );
      float inside = step( abs( now - ideal ), perfect );
      put( GOOD * mix( 1.15, 2.6, inside * ( 1.0 - done ) ), fill( gate ) );
      put( INK, fill( max( abs( g ) - wide * 0.45, zp + 1.5 * S ) ) * 0.85 * ( 1.0 - inside ) );
      float hand = max( abs( g ) - wide - 3.4 * S, abs( px( t - now ) ) - 2.0 * S );
      put( INK, fill( hand - 1.8 * S ) * 0.95 );
      put( mix( vec3( 3.2 ), gc * 1.6, done ), fill( hand ) );
      if ( done > 0.5 && grade < 0.5 ) {
        float w = px( r - Rm - 0.05 - age * 0.22 );
        put( GOOD * 2.4 * ( 1.0 - age ), max( fill( max( abs( w ) - 1.6 * S * ( 1.0 - age ), end ) ), 0.0 ) );
      }
    }
    acc *= alpha;
    if ( acc.a < 0.004 ) discard;
    outColor = acc;
  }`;
// Paint the six player labels into one texture immediately and repaint when the Archivo font request resolves unless the texture has been disposed.
function createPlayerLabelAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = labelLayout.w * labelLayout.n;
  canvas.height = labelLayout.h;
  const context = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  const labelFont = '900 116px "Archivo Variable", Archivo, "Arial Black", sans-serif';
  const paintLabels = () => {
    context.filter = "none";
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.filter = "blur(2.5px)";
    context.font = labelFont;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillStyle = "#fff";
    for (let index = 0; index < labelLayout.n; index++) {
      context.fillText(`P${index + 1}`, labelLayout.w * (index + .5), 105, labelLayout.w - 26);
    }
    texture.needsUpdate = true;
  };
  paintLabels();
  let active = true;
  document.fonts?.load(labelFont).then(() => {
    if (active) {
      paintLabels();
    }
  }, () => {});
  return {
    texture,
    dispose() {
      active = false;
      texture.dispose();
    }
  };
}
// Rank lob targets within 6.4 m by dunk rating, clearance and hoop distance, requiring at least 1.6 m/s toward the hoop beyond 3 m.
function lobCandidate(scene, athleteId) {
  const view = scene.view;
  const team = teamOf(athleteId);
  const teamStart = team * teamSize;
  const opponentStart = (1 - team) * teamSize;
  const hoopX = attackSign(team) * courtDimensions.hoopX;
  let bestId = -1;
  let bestScore = 0;
  for (let index = teamStart; index < teamStart + teamSize; index++) {
    const athlete = view.athletes[index];
    const {
      dunk
    } = scene.cfg.athletes[index].stats;
    if (index === athleteId || athlete.y > .05 || athlete.stun > 0 || dunk < alleyOops[0].need || athlete.act !== athleteActions.None && athlete.act !== athleteActions.Catch && athlete.act !== athleteActions.Land || Math.abs(athlete.x) > courtDimensions.boardX && Math.abs(athlete.z) < courtDimensions.boardHalfW + .4) {
      continue;
    }
    const value = hoopX - athlete.x;
    const value2 = lengthXZ(value, athlete.z);
    if (value2 > 6.4 || value2 > 3 && (athlete.vx * value - athlete.vz * athlete.z) / value2 < 1.6) {
      continue;
    }
    let result = 5;
    for (let index2 = opponentStart; index2 < opponentStart + teamSize; index2++) {
      result = Math.min(result, lengthXZ(view.athletes[index2].x - athlete.x, view.athletes[index2].z - athlete.z));
    }
    const value3 = 1 + dunk / 99 + result * .22 - value2 * .06;
    if (value3 > bestScore) {
      bestScore = value3;
      bestId = index;
    }
  }
  return bestId;
}
function meterSide(camera, x, y, z, hoopX) {
  const elements = camera.matrixWorldInverse.elements;
  const value = elements[0] * (hoopX - x) - elements[8] * z > 0 ? -1 : 1;
  const value2 = elements[0] * x + elements[4] * y + elements[8] * z + elements[12];
  const value3 = -(elements[2] * x + elements[6] * y + elements[10] * z + elements[14]);
  if (Math.abs(value2 + value * 1.15) * camera.projectionMatrix.elements[0] > .97 * value3) {
    if (value < 0) {
      return 1;
    }
    return -1;
  }
  return value;
}
// Batch athlete markers at 0.012 m, landing cues at 0.014 m and meters beside shooters at order 10, fading pass and lob hints independently.
class PlayerMarkers {
  mesh;
  lobMask = 0;
  data = new Float32Array(markerLimit * markerStride);
  buffer;
  geo = new InstancedBufferGeometry();
  labels = createPlayerLabelAtlas();
  target = new Float32Array(athleteCount);
  loaded = new Float32Array(athleteCount);
  jump = new Float32Array(athleteCount);
  owner = new Float32Array(athleteCount);
  mine = new Float32Array(athleteCount);
  meters = [];
  drop = {
    x: 0,
    z: 0,
    t: 0,
    a: 0,
    team: -1
  };
  color = new Color();
  hsl = {
    h: 0,
    s: 0,
    l: 0
  };
  n = 0;
  constructor() {
    const quad = effectQuad();
    this.geo.index = quad.index;
    this.geo.setAttribute("position", quad.getAttribute("position"));
    this.buffer = new InstancedInterleavedBuffer(this.data, markerStride, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    ["iA", "iB", "iC", "iD", "iE"].forEach((item26, index17) => this.geo.setAttribute(item26, new InterleavedBufferAttribute(this.buffer, 4, index17 * 4)));
    this.geo.instanceCount = 0;
    this.mesh = new Mesh(this.geo, effectMaterial(markerVertex, markerFragment, {
      tLabels: {
        value: this.labels.texture
      }
    }, DoubleSide));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.mesh.name = "markers";
    for (let index16 = 0; index16 < athleteCount; index16++) {
      this.meters.push({
        on: 0,
        side: 1,
        t: 0,
        ideal: .5,
        perfect: .035,
        good: .09,
        auto: .7,
        done: false,
        grade: 1,
        age: 0
      });
    }
  }
  onEvent(event) {
    if (event.type === "release" && event.a >= 0) {
      const meter = this.meters[event.a];
      if (meter.on > 0 && !meter.done) {
        meter.done = true;
        meter.grade = event.k;
        meter.age = 0;
      }
    }
  }
  put(x, y, z, kind, yawOrSide, meterScale, opacity, color, glow, turboOrTime, localOrIdeal, labelOrPerfect, targetOrGood, lobOrDone, ownerOrGrade, jumpOrAge, circleOrAuto) {
    if (this.n >= markerLimit) {
      return;
    }
    const data = this.data;
    const offset = this.n++ * markerStride;
    data[offset] = x;
    data[offset + 1] = y;
    data[offset + 2] = z;
    data[offset + 3] = kind;
    data[offset + 4] = yawOrSide;
    data[offset + 5] = meterScale;
    data[offset + 6] = 1;
    data[offset + 7] = opacity;
    data[offset + 8] = color.r;
    data[offset + 9] = color.g;
    data[offset + 10] = color.b;
    data[offset + 11] = glow;
    data[offset + 12] = turboOrTime;
    data[offset + 13] = localOrIdeal;
    data[offset + 14] = labelOrPerfect;
    data[offset + 15] = targetOrGood;
    data[offset + 16] = lobOrDone;
    data[offset + 17] = ownerOrGrade;
    data[offset + 18] = jumpOrAge;
    data[offset + 19] = circleOrAuto;
  }
  slotColor(match, athleteId, slotIndex) {
    const team = teamOf(athleteId);
    let earlierTeamSlots = 0;
    for (let index16 = 0; index16 < slotIndex; index16++) {
      if (match.cfg.slots[index16]?.team === team) {
        earlierTeamSlots++;
      }
    }
    const color = this.color.copy(match.teamLight(team));
    if (earlierTeamSlots) {
      color.getHSL(this.hsl);
      color.setHSL(this.hsl.h + (earlierTeamSlots === 1 ? team ? -.1 : .055 : team ? .09 : -.07), 1, this.hsl.l * (earlierTeamSlots === 1 ? 1.05 : .96));
    }
    return color;
  }
  update(dt, scene, options2, opacity) {
    const view = scene.view;
    const ball = view.ball;
    this.n = 0;
    this.lobMask = 0;
    const showTargets = view.phase === matchPhases.Live || view.phase === matchPhases.Inbound || view.phase === matchPhases.TipOff;
    let passMask = 0;
    let lobMask = 0;
    for (let index16 = 0; index16 < view.slots.length; index16++) {
      const athlete = view.slots[index16].athlete;
      if (!(!scene.localAthletes.includes(athlete) || !showTargets)) {
        if (ball.mode === ballModes.Held && ball.owner === athlete && view.phase === matchPhases.Live) {
          const value4 = previewReceiver(view, scene.cfg, athlete, view.slots[index16]);
          const value5 = lobCandidate(scene, athlete);
          if (value4 >= 0) {
            passMask |= 1 << value4;
          }
          if (value5 >= 0) {
            lobMask |= 1 << value5;
          }
        }
        if (ball.mode === ballModes.Pass && ball.to >= 0 && teamOf(athlete) === teamOf(ball.to)) {
          passMask |= 1 << ball.to;
        }
      }
    }
    this.lobMask = lobMask;
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point = view.athletes[index17];
      const value6 = scene.localAthletes.includes(index17);
      let result2 = -1;
      if (value6) {
        for (let index18 = 0; index18 < view.slots.length; index18++) {
          if (view.slots[index18].athlete === index17) {
            result2 = index18;
            break;
          }
        }
      }
      this.target[index17] = damp(this.target[index17], passMask >> index17 & 1, 20, dt);
      this.loaded[index17] = damp(this.loaded[index17], lobMask >> index17 & 1, 14, dt);
      this.jump[index17] = damp(this.jump[index17], saturate(point.y / 1.1), 24, dt);
      this.owner[index17] = damp(this.owner[index17], ball.mode === ballModes.Held && ball.owner === index17 ? 1 : 0, 16, dt);
      this.mine[index17] = value6 ? 1 : 0;
      const value7 = value6 && result2 >= 0 ? this.slotColor(scene, index17, result2) : this.color.copy(scene.teamLight(teamOf(index17)));
      this.put(point.x, .012, point.z, 0, point.yaw, 0, opacity, value7, 1, point.turbo, this.mine[index17], result2 + 1, this.target[index17], this.loaded[index17], this.owner[index17], this.jump[index17], teamOf(index17) ? 0 : 1);
      this.meter(dt, scene, index17, value6 && options2.shotMeter, opacity);
    }
    this.landing(dt, scene, opacity);
    this.geo.instanceCount = this.n;
    this.mesh.visible = opacity > .003 && this.n > 0;
    if (this.mesh.visible) {
      this.buffer.clearUpdateRanges();
      this.buffer.addUpdateRange(0, this.n * markerStride);
      this.buffer.needsUpdate = true;
    }
  }
  meter(effectDelta, match, athleteId, enabled2, opacity) {
    const meter = this.meters[athleteId];
    const athlete = match.view.athletes[athleteId];
    const timing = enabled2 && !meter.done ? shotMeter(match.view, match.cfg, athleteId) : null;
    if (timing && athlete.actK >= 0) {
      if (meter.on <= .01) {
        meter.side = meterSide(match.camera, athlete.x, athlete.y + match.cfg.athletes[athleteId].body.height * .56, athlete.z, attackSign(teamOf(athleteId)) * courtDimensions.hoopX);
      }
      meter.on = Math.min(1, meter.on + effectDelta * 14);
      meter.t = timing.t;
      meter.ideal = timing.ideal;
      meter.perfect = timing.perfect;
      meter.good = timing.good;
      meter.auto = timing.auto;
      meter.age = 0;
    } else {
      if (meter.on > 0) {
        meter.age += effectDelta * (meter.done ? 1.9 : 7);
        meter.on = saturate(1.35 - meter.age * 1.35);
        if (meter.age >= 1 || !enabled2) {
          meter.on = 0;
          meter.done = false;
          meter.age = 0;
        }
      }
    }
    if (meter.on <= .003) {
      return;
    }
    const height = match.cfg.athletes[athleteId].body.height;
    this.put(athlete.x, athlete.y + height * .56, athlete.z, 2, meter.side, height / 1.95, meter.on * opacity, this.color.copy(match.teamLight(teamOf(athleteId))), 1, meter.t, meter.ideal, meter.perfect, meter.good, meter.done ? 1 : 0, meter.grade, meter.age, meter.auto);
  }
  landing(effectDelta, match, opacity) {
    const view = match.view;
    const ball = view.ball;
    const drop = this.drop;
    let landingX = 0;
    let landingZ = 0;
    let secondsToLand = -1;
    let team = -1;
    if (ball.mode === ballModes.Loose && view.phase === matchPhases.Live && (ball.y > 1.1 || ball.vy > 1.5)) {
      secondsToLand = (ball.vy + Math.sqrt(Math.max(0, ball.vy * ball.vy + 2 * gravityMetersPerSecondSquared * (ball.y - ballRadius)))) / gravityMetersPerSecondSquared;
      landingX = ball.x + ball.vx * secondsToLand;
      landingZ = ball.z + ball.vz * secondsToLand;
      if (secondsToLand < .12) {
        secondsToLand = -1;
      }
    } else {
      if (ball.mode === ballModes.Pass && ball.hoop !== 0 && ball.to >= 0) {
        secondsToLand = Math.max(0, ball.dur - ball.t);
        landingX = ball.x + ball.vx * secondsToLand;
        landingZ = ball.z + ball.vz * secondsToLand;
        team = teamOf(ball.to);
      }
    }
    if (secondsToLand >= 0) {
      landingX = clamp(landingX, -courtDimensions.boundX + .2, courtDimensions.boundX - .2);
      landingZ = clamp(landingZ, -courtDimensions.boundZ + .2, courtDimensions.boundZ - .2);
      const value4 = drop.a < .05 || lengthXZ(landingX - drop.x, landingZ - drop.z) > 1.5;
      drop.x = value4 ? landingX : damp(drop.x, landingX, 25, effectDelta);
      drop.z = value4 ? landingZ : damp(drop.z, landingZ, 25, effectDelta);
      drop.t = secondsToLand;
      drop.team = team;
    }
    drop.a = damp(drop.a, secondsToLand >= 0 ? 1 : 0, 16, effectDelta);
    if (drop.a > .02) {
      this.put(drop.x, .014, drop.z, 1, 0, 0, drop.a * opacity, drop.team >= 0 ? this.color.copy(match.teamLight(drop.team)) : this.color.copy(paperColor), 1, Math.min(drop.t, 1.4), 0, 0, 0, 0, 0, 0, 0);
    }
  }
  clear() {
    this.target.fill(0);
    this.loaded.fill(0);
    this.owner.fill(0);
    this.drop.a = 0;
    for (const meter of this.meters) {
      meter.on = 0;
      meter.done = false;
      meter.age = 0;
    }
  }
  dispose() {
    this.geo.dispose();
    this.labels.dispose();
    this.mesh.material.dispose();
  }
}

export { PlayerMarkers }
