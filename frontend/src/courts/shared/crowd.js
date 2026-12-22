// Crowd layout, figure generation, shader and reactions. See issues 045.

import { appendChunk, latticeNoiseGLSL, makeCanvasTexture, modifyShader, paintCrowdSigns, signAtlasSize, signUV, varyColor } from '../../render/geometry.js'
import { AdditiveBlending, BackSide, Box3, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, FloatType, InterleavedBuffer, InterleavedBufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshToonMaterial, RGBAFormat, ShaderMaterial, Sphere, Vector2, Vector3, Vector4 } from 'three'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { sharedSceneUniforms } from '../../render/graphics.js'
import { dunks } from '../../catalog/moves.js'
import restingHands from '../../data/courts/shared/crowd/restingHands.json' with {type:'json'}

const spectatorEyeHeight = 1.625;
const spectatorJoints = {
  shoulder: 1.4,
  elbow: 1.125,
  palm: .815,
  knuckle: .79,
  wrist: .885,
  hip: .9,
  knee: .49,
  ankle: .09,
  hipX: .092
};
const texelsPerSpectator = 10;
// Index the ten RGBA texels in each spectator row so placement, arm targets, baked light and rush data reach the same columns in the vertex shader.
const spectatorChannels = {
  place: 0,
  self: 1,
  handL: 2,
  elbowL: 3,
  handR: 4,
  elbowR: 5,
  lamp: 6,
  does: 7,
  lampDir: 8,
  dash: 9
};
// Assign body parts and held props the numeric bone IDs stored in the high byte of the first rig word and decoded by the pose shader.
const spectatorBones = {
  hip: 0,
  torso: 1,
  head: 2,
  armL: 3,
  armR: 4,
  legL: 5,
  legR: 6,
  handL: 7,
  handR: 8,
  indexL: 9,
  indexR: 10,
  propL: 11,
  propR: 12,
  rag: 13,
  phone: 14,
  footL: 15,
  footR: 16
};
// Encode each stance in the fourth component of the self texel so the shader can distinguish seated, hanging and standing leg poses.
const crowdPoses = {
  stand: 0,
  seat: 1,
  lean: 2,
  dangle: 3,
  shoulders: 4,
  cling: 5
};
// Keep the activity codes used to build props in sync with the idle motions selected by the fourth component of the does texel.
const idleActions = {
  watch: 0,
  nod: 1,
  dance: 2,
  film: 3,
  eat: 4,
  chat: 5,
  drum: 6,
  boombox: 7,
  drink: 8,
  scold: 9,
  carry: 10
};
// Pack the cheering gesture into the low four integer bits of the action value, with 16 per occupied hand and another 0.5 for a phone.
const cheerGestures = {
  clap: 0,
  pump: 1,
  up: 2,
  wave: 3,
  point: 4,
  shout: 5,
  sign: 6,
  roof: 7,
  rag: 8
};
// Encode each reaction as ten times its kind plus its strength in the fourth wave component so the shader can separate cheers from other responses.
const crowdReactions = {
  cheer: 0,
  groan: 1,
  laugh: 2,
  look: 3
};
const maxCrowdWaves = 3;
const crowdFloat = value => value.toFixed(3);
const joints = spectatorJoints;
// Pose vertices and normals from the spectator texture, delaying waves by distance at 40 court units per second plus 0.06 to 0.26 seconds of individual lag.
const crowdVertexGLSL = `
  uniform highp sampler2D tFolk;
  /** Mood, phase of the bar, clock that slows down with the match, seconds since people went over the fence (below 0: nobody). */
  uniform vec4 uRoar;
  /** Where from (x, z), age, strength + 10 x kind. */
  uniform vec4 uWave[ ${maxCrowdWaves} ];
  /** The ball as people follow it, and when those at the line go home. */
  uniform vec4 uEye;
  /** Which way everybody leans with a break. */
  uniform vec2 uSway;
  uniform float uLightsOut;
  vec3 rX( vec3 p, float a ) { float c = cos( a ), s = sin( a ); return vec3( p.x, c * p.y - s * p.z, s * p.y + c * p.z ); }
  vec3 rY( vec3 p, float a ) { float c = cos( a ), s = sin( a ); return vec3( c * p.x + s * p.z, p.y, c * p.z - s * p.x ); }
  vec3 rZ( vec3 p, float a ) { float c = cos( a ), s = sin( a ); return vec3( c * p.x - s * p.y, s * p.x + c * p.y, p.z ); }
  vec4 fRow( int k, int id ) { return texelFetch( tFolk, ivec2( k, id ), 0 ); }
  vec4 gLamp; vec3 gLampDir;
  /** 1 for whoever has come over to the line. */
  float gLine;
  /** Joy, dismay, laughter, lids: 1 closed .. -1 wide open. */
  vec4 gFace;

  /** Two bones from S toward H, bent where the pole points. Out: the joint between them, the end, the axis of the joint, the bones' own up. */
  void limb( vec3 S, vec3 H, vec3 pole, float l1, float l2, float way, out vec3 E, out vec3 T, out vec3 X, out vec3 U, out vec3 V ) {
    vec3 d = H - S; float L = length( d ); vec3 w = d / max( L, 1e-4 ); L = clamp( L, 0.12, l1 + l2 - 0.004 );
    float a = ( L * L + l1 * l1 - l2 * l2 ) / ( 2.0 * L ), h = sqrt( max( l1 * l1 - a * a, 1e-6 ) );
    vec3 e = normalize( pole - w * dot( pole, w ) + vec3( 1e-5, 2e-5, 1e-5 ) );
    E = S + w * a + e * h; T = S + w * L; X = way * cross( w, e ); U = ( S - E ) / l1; V = ( E - T ) / l2;
  }

  void folk( inout vec3 p, inout vec3 n, float bone, float along, int id ) {
    vec4 A = fRow( ${spectatorChannels.place}, id ), B = fRow( ${spectatorChannels.self}, id ), hL = fRow( ${spectatorChannels.handL}, id ), oL = fRow( ${spectatorChannels.elbowL}, id ), hR = fRow( ${spectatorChannels.handR}, id ), oR = fRow( ${spectatorChannels.elbowR}, id ),
         F = fRow( ${spectatorChannels.does}, id ), K = fRow( ${spectatorChannels.lampDir}, id ), D = fRow( ${spectatorChannels.dash}, id );
    gLamp = fRow( ${spectatorChannels.lamp}, id ); gLampDir = K.xyz; gLine = 0.0;
    float ph = B.y, pose = B.w, act = F.w, hold = floor( F.x / 16.0 ), g = floor( F.x - hold * 16.0 ), torch = step( 0.25, fract( F.x ) ), r1 = fract( ph * 7.3 ), r2 = fract( ph * 5.9 ), r3 = fract( ph * 9.1 );
    float clock = uRoar.z, t = clock * ( 0.92 + 0.16 * fract( ph * 3.7 ) ) + ph * 40.0, turn = uRoar.y * 6.28318, beat = fract( uRoar.y * 4.0 ), pulse = exp( -beat * 5.0 );
    bool sit = pose == ${crowdFloat(crowdPoses.seat)}, hang = pose == ${crowdFloat(crowdPoses.dangle)} || pose == ${crowdFloat(crowdPoses.shoulders)}, cling = pose == ${crowdFloat(crowdPoses.cling)};

    // Waves run out from where it happened: the whole place gets up, groans, laughs, or looks round.
    float kick = 0.0, hop = 0.0, sink = 0.0, groan = 0.0, laugh = 0.0, look = 0.0;
    for ( int i = 0; i < ${maxCrowdWaves}; i++ ) {
      float kind = floor( uWave[ i ].w * 0.1 ), w = uWave[ i ].w - kind * 10.0, late = uWave[ i ].z - distance( A.xz, uWave[ i ].xy ) / 40.0 - 0.06 - r1 * 0.2;
      if ( late <= 0.0 || w <= 0.0 ) continue;
      if ( kind < 0.5 ) {
        float k = w * exp( -late * 0.55 ), s = sin( min( late, 2.5 ) * 7.54 + 3.14159 ), q = k * exp( -late * 0.45 );
        kick = max( kick, k ); hop = max( hop, q * max( 0.0, s ) ); sink = max( sink, q * max( 0.0, -s ) );
      } else {
        float e = step( r2, w ) * smoothstep( 0.0, 0.22, late ) * ( 1.0 - smoothstep( 1.2 + r1, 1.8 + r1, late ) );
        if ( kind < 1.5 ) groan = max( groan, e ); else if ( kind < 2.5 ) laugh = max( laugh, e ); else look = max( look, e );
      }
    }

    // Nobody can keep them: a run, up whatever stands there, over it, down to the line. Later home the same way.
    float gone = 0.0, there = 0.0, run = 0.0, climb = 0.0, vault = 0.0, air = 0.0, land = 0.0, ahead = 0.0, high = A.y, front = A.w, rail = 0.0, grip = 0.0;
    if ( D.y > 0.0 && uRoar.w > D.z ) {
      float s = uRoar.w - D.z, h = s - uEye.w; bool home = h > 0.0; if ( home ) s = h;
      float y0 = home ? 0.0 : A.y, y1 = A.y - y0, wall = home ? D.y - D.x : D.x, a = max( 0.0, wall - 0.3 ), reach = max( y0, D.w - 1.8 ), top = max( max( y0, y1 ) + 0.15, D.w - 0.4 );
      float t1 = 0.1 + a / 3.8, t2 = t1 + 0.05 + ( reach - y0 ) / 6.0, t3 = t2 + 0.18 + 0.14 * ( top - reach ), t4 = t3 + sqrt( ( top - y1 ) / 4.9 ), k3 = smoothstep( t2, t3, s ), k4 = clamp( ( s - t3 ) / ( t4 - t3 ), 0.0, 1.0 );
      float way = a * clamp( s / t1, 0.0, 1.0 ) + ( D.y - a ) * ( 0.4 * k3 + 0.6 * k4 );
      high = mix( mix( y0, reach, clamp( ( s - t1 ) / ( t2 - t1 ), 0.0, 1.0 ) ), top, k3 ) - ( top - y1 ) * k4 * k4; ahead = home ? D.y - way : way;
      run = smoothstep( 0.0, 0.06, s ) * ( 1.0 - smoothstep( t1 - 0.06, t1 + 0.02, s ) );
      climb = smoothstep( t1 - 0.06, t1 + 0.04, s ) * ( 1.0 - smoothstep( t2, t2 + 0.14, s ) ) * smoothstep( 0.9, 1.6, D.w - y0 ); rail = clamp( D.w - high, 0.5, 1.8 ); grip = clamp( wall - way, -0.12, 0.34 );
      vault = smoothstep( t2 - 0.04, t2 + 0.12, s ) * ( 1.0 - smoothstep( t3 - 0.04, t3 + 0.12, s ) );
      air = smoothstep( t3 - 0.02, t3 + 0.12, s ) * ( 1.0 - smoothstep( t4 - 0.10, t4, s ) ) * smoothstep( 0.4, 1.2, top - y1 );
      land = smoothstep( t4 - 0.05, t4 + 0.03, s ) * ( 1.0 - smoothstep( t4 + 0.10, t4 + 0.38, s ) ) * min( 1.0, 0.35 * ( top - y1 ) );
      gone = home ? 1.0 - smoothstep( t4 - 0.1, t4 + 0.25, s ) : smoothstep( 0.0, 0.15, s ); there = home ? 1.0 - smoothstep( 0.0, 0.15, s ) : smoothstep( t4 + 0.12, t4 + 0.4, s );
      front = mix( A.w, home ? 3.14159 : 0.0, smoothstep( 0.0, 0.18, s ) * ( 1.0 - smoothstep( t4, t4 + 0.3, s ) ) );
    }
    gLine = there;
    float mood = uRoar.x + kick + there * 1.2, open = ( 1.0 - 0.95 * groan ) * ( 1.0 - 0.8 * laugh ) * ( 1.0 - look );
    if ( gone > 0.0 ) { float s = sin( clock * ( 6.6 + 1.4 * r1 ) + ph * 6.0 ), w = 0.62 * there * step( r3, 0.75 ), q = 1.0 - gone * ( 1.0 - there ); hop = max( hop * q, w * max( 0.0, s ) ); sink = max( sink * q, w * max( 0.0, -s ) ); }
    float joy = smoothstep( B.z, B.z + 0.22, mood ) * open, wild = smoothstep( 1.05, 1.35, mood + r3 * 0.2 ) * open, osc = sin( t * 5.2 ), dark = smoothstep( 0.35, 0.9, uLightsOut ) * torch * ( 1.0 - 0.8 * look );
    // Whoever carries a child laughs standing up.
    float bend = act == ${crowdFloat(idleActions.carry)} ? 0.0 : laugh;
    float up = sit ? max( gone, smoothstep( 0.7, 1.0, mood - B.z * 0.35 ) * open ) : 1.0;
    if ( hang || cling || act == ${crowdFloat(idleActions.carry)} ) { float q = act == ${crowdFloat(idleActions.carry)} || pose == ${crowdFloat(crowdPoses.shoulders)} ? 0.35 : gone; hop *= q; sink *= max( q, 0.3 ); }

    /* Hands: where they are ( x to the own side, y, z, roll ), and where the elbow points ( x, y, z, curl of the fingers ). */
    float calm = 1.0 - joy, flex = 0.0, finger = 0.0;
    if ( act == ${crowdFloat(idleActions.dance)} ) {
      float a = sin( turn * 2.0 + r1 * 1.5 );
      hL.xyz = vec3( 0.21 - 0.06 * a, 1.20 + 0.09 * a, 0.24 + 0.09 * a ); hR.xyz = vec3( 0.21 + 0.06 * a, 1.20 - 0.09 * a, 0.24 - 0.09 * a ); oL = vec4( 0.7, -0.5, -0.6, 0.8 ); oR = oL;
    } else if ( act == ${crowdFloat(idleActions.eat)} ) { float e = smoothstep( 0.0, 0.07, fract( t * 0.13 ) ) * ( 1.0 - smoothstep( 0.15, 0.23, fract( t * 0.13 ) ) ); hR.xyz = mix( vec3( 0.02, 1.27, 0.27 ), vec3( 0.01, 1.51, 0.19 ), e ); }
    else if ( act == ${crowdFloat(idleActions.drink)} ) { float e = smoothstep( 0.0, 0.08, fract( t * 0.06 ) ) * ( 1.0 - smoothstep( 0.16, 0.24, fract( t * 0.06 ) ) ); hR.xyz = mix( hR.xyz, vec3( 0.03, 1.46, 0.21 ), e ); }
    else if ( act == ${crowdFloat(idleActions.chat)} ) { hR.xyz += vec3( 0.05 * sin( t * 2.1 ), 0.07 * sin( t * 3.3 ), 0.04 * sin( t * 2.7 ) ); hR.w = 0.7 + 0.5 * sin( t * 1.9 ); }
    else if ( act == ${crowdFloat(idleActions.drum)} ) { float a = sin( turn * 8.0 ), b = 0.5 + 0.5 * sin( turn * 4.0 ); hL.y = 1.05 + 0.14 * max( 0.0, a ); hR.y = 1.05 + 0.14 * max( 0.0, -a ) + 0.08 * b; }
    else if ( act == ${crowdFloat(idleActions.scold)} ) { hR.xyz = vec3( 0.10 + 0.03 * sin( t * 11.0 ), 1.52 + 0.05 * sin( t * 2.0 ), 0.37 ); oR = vec4( 0.6, -1.0, 0.0, 1.0 ); finger = calm; }
    else if ( act == ${crowdFloat(idleActions.nod)} && r3 < 0.5 ) { float a = pulse * 0.05; hR.y -= a; hL.y -= a; }
    vec4 gL = hL, eL = oL, gR, eR;
    if ( g == ${crowdFloat(cheerGestures.clap)} ) {
      // Half of them know where the two and the four are.
      float x = r3 < 0.5 ? fract( uRoar.y * 2.0 + 0.5 + r1 * 0.03 ) : fract( beat + r1 * 0.06 ), o = smoothstep( 0.0, 0.3, x ) * ( 1.0 - smoothstep( 0.72, 1.0, x ) );
      gL = vec4( 0.022 + 0.12 * o, 1.31 + 0.16 * r2 * joy, 0.33, 0.0 ); eL = vec4( 0.8, -0.8, -0.2, 0.06 ); gR = gL; eR = eL;
    } else if ( g == ${crowdFloat(cheerGestures.pump)} ) {
      float o = 0.5 + 0.5 * sin( turn * 4.0 + ph * 2.0 ); gR = vec4( 0.21, mix( 1.60, 1.97, o ), mix( 0.21, 0.07, o ), 0.0 ); eR = vec4( 0.8, -0.5, 0.3, 1.0 );
      if ( r2 < 0.45 ) { gL = vec4( gR.x, mix( 1.97, 1.60, o ), mix( 0.07, 0.21, o ), 0.0 ); eL = eR; }
    } else if ( g == ${crowdFloat(cheerGestures.up)} ) { gL = vec4( 0.30 + 0.05 * osc, 1.95, 0.07, 0.7 ); eL = vec4( 1.0, 0.0, 0.3, 0.1 ); gR = vec4( 0.30 - 0.05 * osc, 1.95, 0.07, 0.7 ); eR = eL; }
    else if ( g == ${crowdFloat(cheerGestures.wave)} ) { gR = vec4( 0.24 + 0.17 * osc, 1.92, 0.10, 1.5 ); eR = vec4( 1.0, -0.2, 0.2, 0.05 ); }
    else if ( g == ${crowdFloat(cheerGestures.point)} ) { gR = vec4( 0.10 + 0.02 * osc, 1.47, 0.55, 0.0 ); eR = vec4( 0.6, -1.0, 0.0, 1.0 ); finger = max( finger, joy ); }
    else if ( g == ${crowdFloat(cheerGestures.shout)} ) { gL = vec4( 0.085, 1.53, 0.135, 0.3 ); eL = vec4( 1.0, -0.5, 0.1, 0.3 ); gR = gL; eR = eL; }
    else if ( g == ${crowdFloat(cheerGestures.sign)} ) { gL = vec4( 0.17, 1.98, 0.10, 0.0 ); eL = vec4( 1.0, 0.0, 0.2, 0.8 ); gR = gL; eR = eL; }
    else if ( g == ${crowdFloat(cheerGestures.roof)} ) { float o = 0.5 + 0.5 * cos( turn * 4.0 ); gL = vec4( 0.29, mix( 1.93, 1.64, o ), 0.12, 1.4 ); eL = vec4( 1.0, -0.4, 0.1, 0.05 ); gR = gL; eR = eL; flex = joy; }
    else { float a = clock * 10.0 + ph * 9.0; gR = vec4( 0.14 + 0.09 * cos( a ), 1.95, 0.06 + 0.09 * sin( a ), 0.0 ); eR = vec4( 1.0, -0.2, 0.2, 1.0 ); }
    // Hands to the head when something outrageous happens; everybody else throws them up.
    vec4 topH = vec4( 0.085, 1.80, 0.03, 0.6 ), topE = vec4( 1.0, 0.2, 0.1, 0.2 ), airH = vec4( 0.29 + 0.05 * osc, 1.95, 0.08, 0.5 ), airE = vec4( 1.0, 0.0, 0.3, r1 );
    if ( g < 6.0 ) { bool gasp = r2 < 0.24; gL = mix( gL, gasp ? topH : airH, wild ); eL = mix( eL, gasp ? topE : airE, wild ); gR = mix( gR, gasp ? topH : airH, wild ); eR = mix( eR, gasp ? topE : airE, wild ); finger *= 1.0 - wild; }
    float jL = g == ${crowdFloat(cheerGestures.sign)} ? max( joy, 0.9 ) : joy, jR = jL;
    if ( hold > 0.5 ) { jR = 0.0; flex *= 0.0; if ( hold > 1.5 ) jL = 0.0; else if ( g != ${crowdFloat(cheerGestures.clap)} ) { gL = gR; eL = eR; } else { gL = airH; eL = airE; } }
    hL = mix( hL, gL, jL ); oL = mix( oL, eL, jL ); hR = mix( hR, gR, jR ); oR = mix( oR, eR, jR );
    if ( hold < 1.5 && g != ${crowdFloat(cheerGestures.sign)} ) {
      // Dismay: over the head, or in front of the eyes. Laughter: one hand on the belly, the other shows who it was.
      vec4 d = r3 < 0.7 ? topH : vec4( 0.02, 1.61, 0.17, 0.4 ); hL = mix( hL, r3 < 0.7 ? topH : hL, groan ); oL = mix( oL, topE, groan * step( r3, 0.7 ) );
      hL = mix( hL, vec4( 0.03, 1.09, 0.19, 0.0 ), laugh ); oL = mix( oL, vec4( 1.0, -0.2, -0.2, 0.3 ), laugh );
      if ( hold < 0.5 ) { hR = mix( hR, d, groan ); oR = mix( oR, topE, groan ); hR = mix( hR, r1 < 0.6 ? vec4( 0.12, 1.46 + 0.02 * sin( t * 9.0 ), 0.54, 0.0 ) : vec4( 0.16, 0.78, 0.22, 0.0 ), laugh ); oR = mix( oR, vec4( 0.8, -0.8, 0.0, r1 < 0.6 ? 1.0 : 0.3 ), laugh ); finger = max( finger, laugh * step( r1, 0.6 ) ); }
    }
    // In the dark they hold up their phones and sway together.
    float roll = sin( clock * 1.5 + A.x * 0.16 );
    if ( hold < 1.5 ) { hR = mix( hR, vec4( 0.20 - 0.10 * roll, 1.96, 0.10, 0.2 ), dark ); oR = mix( oR, vec4( 1.0, -0.2, 0.2, 0.7 ), dark ); }
    if ( cling ) { hL = vec4( 0.24, 1.80 + 0.03 * osc * joy, 0.27, 0.0 ); oL = vec4( 1.0, -0.7, -0.3, 0.9 ); hR = hL; oR = oL; }
    float pace = sin( uRoar.w * 13.0 + ph * 6.0 ), hand = sin( high * 7.0 + ph * 6.0 );
    if ( gone > 0.0 ) {
      vec4 e = vec4( 0.4, -0.2, -1.0, 0.9 ); hL = mix( hL, vec4( 0.22, 1.15 + 0.12 * pace, 0.16 + 0.20 * pace, 0.0 ), run ); hR = mix( hR, vec4( 0.22, 1.15 - 0.12 * pace, 0.16 - 0.20 * pace, 0.0 ), run ); oL = mix( oL, e, run ); oR = mix( oR, e, run );
      e = vec4( 1.0, -0.7, -0.3, 0.9 ); hL = mix( hL, vec4( 0.21, 1.66 + 0.18 * hand, 0.29, 0.0 ), climb ); hR = mix( hR, vec4( 0.21, 1.66 - 0.18 * hand, 0.29, 0.0 ), climb ); oL = mix( oL, e, climb ); oR = mix( oR, e, climb );
      e = vec4( 1.0, 0.3, -0.7, 0.8 ); hL = mix( hL, vec4( 0.26, rail, grip, 0.0 ), vault ); hR = mix( hR, vec4( 0.26, rail, grip, 0.0 ), vault ); oL = mix( oL, e, vault ); oR = mix( oR, e, vault );
      e = vec4( 1.0, 0.0, 0.2, 0.15 ); hL = mix( hL, vec4( 0.40, 1.70 + 0.09 * pace, 0.08, 0.6 ), air ); hR = mix( hR, vec4( 0.40, 1.70 - 0.09 * pace, 0.08, 0.6 ), air ); oL = mix( oL, e, air ); oR = mix( oR, e, air );
    }
    hL.y += 0.006 * sin( t * 1.0 + 1.0 ); hR.y += 0.006 * sin( t * 1.1 );

    /* Hips and feet. Feet stay where they are; the knees give way. */
    float groove = act == ${crowdFloat(idleActions.dance)} ? 1.0 : act == ${crowdFloat(idleActions.nod)} ? 0.35 : 0.12 + 0.3 * joy, sway = sin( turn * 2.0 + r1 * 1.5 );
    vec3 pel = vec3( F.z * 0.025 + groove * 0.045 * sway, -0.012 - 0.09 * sink - groove * 0.045 * pulse - 0.05 * bend, 0.0 ); float lift = 0.44 * hop;
    float s = bone == 3.0 || bone == 5.0 || bone == 7.0 || bone == 9.0 || bone == 11.0 || bone == 15.0 ? 1.0 : -1.0;
    vec3 foot = vec3( s * ( 0.11 + 0.035 * r2 ), ${crowdFloat(joints.ankle)}, s * F.z * 0.05 ); float toe = 0.0, splay = 0.22;
    if ( act == ${crowdFloat(idleActions.dance)} ) { float q = max( 0.0, s * sin( turn * 2.0 + r1 * 1.5 ) ); foot.y += 0.075 * q * q; foot.x += s * 0.03; }
    foot += vec3( s * 0.03, 0.10, -0.10 ) * hop; toe += 0.5 * hop;
    if ( sit ) { pel = mix( vec3( 0.0, -0.41, 0.0 ), pel, up ); foot = mix( vec3( s * ( 0.13 + 0.08 * r1 ), ${crowdFloat(joints.ankle)}, 0.34 + 0.08 * r2 ), foot, up ); }
    if ( hang ) { bool top = pose == ${crowdFloat(crowdPoses.shoulders)}; float wide = top ? 0.20 : 0.10 + 0.07 * r1, q = sin( t * 1.7 + s * 0.9 ), w = 1.0 - gone; pel = mix( pel, vec3( 0.0, -0.80 - ( top ? groove * 0.045 * pulse : 0.0 ), 0.0 ), w ); foot = mix( foot, vec3( s * wide, -0.36 + 0.03 * q, 0.40 + ( top ? -0.12 : 0.10 * q ) ), w ); toe = mix( toe, 0.35, w ); }
    if ( cling ) { pel = vec3( 0.0, -0.06, joy * sin( clock * 17.0 + ph * 9.0 ) * 0.045 ); foot = vec3( s * 0.15, 0.28 + s * 0.06, 0.27 ); toe = 0.5; }
    if ( pose == ${crowdFloat(crowdPoses.lean)} ) pel += vec3( 0.0, -0.01, -0.13 ) * ( 1.0 - 0.8 * joy ) * ( 1.0 - gone );
    if ( gone > 0.0 ) {
      foot = mix( foot, vec3( s * 0.08, ${crowdFloat(joints.ankle)} + 0.17 * max( 0.0, s * cos( uRoar.w * 13.0 + ph * 6.0 ) ), 0.30 * s * pace ), run ); foot = mix( foot, vec3( s * 0.13, 0.34 - 0.17 * s * hand, 0.29 ), climb );
      foot = mix( foot, vec3( s * 0.16, 0.56, 0.06 + s * 0.16 ), vault ); foot = mix( foot, vec3( s * 0.15, 0.30 + s * 0.09, -0.02 ), air ); toe = mix( toe, 0.5, max( climb, max( vault, air ) ) );
      pel.y -= 0.05 * run + 0.30 * land;
    }

    if ( bone == 5.0 || bone == 6.0 || bone > 14.5 ) {
      vec3 E, T, X, U, V; limb( vec3( s * ${crowdFloat(joints.hipX)}, ${crowdFloat(joints.hip)}, 0.0 ) + pel, foot, vec3( s * ( sit || hang ? 0.05 : 0.22 ), 0.0, 1.0 ), ${crowdFloat(joints.hip - joints.knee)}, ${crowdFloat(joints.knee - joints.ankle)}, -1.0, E, T, X, U, V );
      if ( bone > 14.5 ) { p = T + rX( rY( p - vec3( s * ${crowdFloat(joints.hipX)}, ${crowdFloat(joints.ankle)}, 0.0 ), s * splay ), toe ); n = rX( rY( n, s * splay ), toe ); }
      else { vec3 q = p - vec3( s * ${crowdFloat(joints.hipX)}, ${crowdFloat(joints.knee)}, 0.0 ), M = normalize( mix( U, V, smoothstep( 0.40, 0.60, along ) ) ), Z = cross( X, M ); float w = smoothstep( 0.0, 0.24, along ); p = mix( p + pel, E + X * q.x + M * q.y + Z * q.z, w ); n = mix( n, X * n.x + M * n.y + Z * n.z, w ); }
    } else {
      // Everything above the hips leans, turns, sways and breathes.
      vec2 d = uEye.xz - A.xz; float yaw = atan( d.x, d.y ) - A.w; yaw = clamp( mod( yaw + 3.14159, 6.28318 ) - 3.14159, -1.15, 1.15 ) * ( 0.66 + 0.28 * fract( ph * 6.1 ) );
      if ( act == ${crowdFloat(idleActions.chat)} ) yaw = mix( yaw, r2 < 0.5 ? 1.05 : -1.05, calm * step( 0.0, sin( t * 0.35 ) ) );
      yaw = mix( yaw, ( r2 - 0.5 ) * 2.4 + 0.5 * sin( clock * 2.4 + ph * 9.0 ), look );
      float k = bone == 1.0 ? smoothstep( 0.0, 0.7, along ) : bone == 0.0 ? 0.0 : 1.0, away = ( uSway.x * cos( A.w ) - uSway.y * sin( A.w ) ) * ( 0.6 + 0.6 * r2 );
      float tilt = F.y * ( 1.0 - joy * 0.8 ) * ( 1.0 - gone ) + joy * 0.05 * pulse + 0.15 * sink + ( sit ? 0.10 * ( 1.0 - up ) : 0.0 ) + 0.28 * run + 0.60 * vault - 0.08 * climb + 0.45 * land - 0.12 * groan * step( r3, 0.7 ) + 0.14 * groan * step( 0.7, r3 ) + bend * ( 0.50 + 0.05 * sin( t * 13.0 ) ) * ( r1 < 0.6 ? 0.45 : 1.0 ) - 0.06 * look;
      float side = sin( t * 0.8 ) * 0.02 - F.z * 0.035 - away + groove * 0.05 * sway + joy * 0.04 * sin( turn * 2.0 + ph ) + dark * roll * 0.075, twist = yaw * 0.28 + groove * 0.28 * sin( turn * 2.0 + r1 * 1.5 + 0.6 );
      float raiseL = smoothstep( 1.45, 1.90, hL.y ), raiseR = smoothstep( 1.45, 1.90, hR.y );
      if ( bone == 2.0 ) {
        float nod = -clamp( ( uEye.y - A.y - 1.5 ) / max( length( d ), 3.0 ), -0.4, 0.7 ) + pulse * ( act == ${crowdFloat(idleActions.nod)} || act == ${crowdFloat(idleActions.dance)} ? 0.16 : 0.05 + 0.05 * joy ) - tilt * 0.8 - 0.16 * joy * step( 0.5, r1 ) - look * ( 0.45 + 0.25 * sin( clock * 1.7 + ph * 5.0 ) ) - 0.25 * groan * step( r3, 0.7 ) - laugh * 0.12 * sin( t * 13.0 );
        vec3 c = vec3( 0.0, 1.49, 0.0 ); p -= c; p = rZ( p, side * 0.5 + groan * 0.10 * sin( t * 3.0 ) ); p = rX( p, nod ); n = rX( n, nod ); p = rY( p, yaw - twist ); n = rY( n, yaw - twist ); p += c;
      } else if ( bone == 1.0 ) {
        // A raised arm lifts the shoulder, and the cloth with it.
        p.y += 0.055 * smoothstep( 0.05, 0.17, abs( p.x ) ) * smoothstep( 1.18, 1.40, p.y ) * ( p.x > 0.0 ? raiseL : raiseR );
        // Breath.
        p.z *= 1.0 + 0.012 * sin( t * 1.6 ) * smoothstep( 1.0, 1.25, p.y );
      } else if ( bone > 2.0 ) {
        vec4 h = s > 0.0 ? hL : hR, o = s > 0.0 ? oL : oR; h.x *= s; o.x *= s;
        vec3 bind = vec3( s * K.w, ${crowdFloat(joints.elbow)}, 0.0 ), q = p - bind; float curl = clamp( o.w, 0.0, 1.0 ), rag = 0.0, hem = n.x;
        if ( bone == 13.0 ) { rag = along; q = vec3( 0.0, ${crowdFloat(joints.palm - joints.elbow)}, 0.0 ); }
        if ( bone == 14.0 ) q = mix( vec3( 0.0, ${crowdFloat(joints.palm - joints.elbow)}, 0.0 ), q, act == ${crowdFloat(idleActions.film)} ? 1.0 : dark );
        if ( ( bone > 6.5 && bone < 8.5 ) || bone == 9.0 || bone == 10.0 ) {
          // Fingers curl toward the palm, in two joints.
          float c = curl * ( bone > 8.5 && s < 0.0 ? 1.0 - finger : 1.0 ), f1 = smoothstep( 0.0, 0.2, along ), f2 = smoothstep( 0.35, 0.65, along ); vec3 j1 = vec3( 0.0, ${crowdFloat(joints.knuckle - joints.elbow)}, 0.0 ), j2 = vec3( 0.0, ${crowdFloat(joints.knuckle - joints.elbow - .045)}, 0.0 );
          q -= j2; q = rZ( q, -s * 1.75 * c * f2 ); n = rZ( n, -s * 1.75 * c * f2 ); q += j2 - j1; q = rZ( q, -s * 1.45 * c * f1 ); n = rZ( n, -s * 1.45 * c * f1 ); q += j1;
        }
        if ( bone > 6.5 ) { vec3 w = vec3( 0.0, ${crowdFloat(joints.wrist - joints.elbow)}, 0.0 ); q -= w; q = rZ( q, s * 1.25 * flex ); n = rZ( n, s * 1.25 * flex ); q += w; }
        // The palm turns with the forearm.
        float r = -s * h.w * ( bone > 6.5 ? 1.0 : smoothstep( 0.55, 1.0, along ) ); q = rY( q, r ); n = rY( n, r );
        vec3 E, T, X, U, V; limb( vec3( s * K.w, ${crowdFloat(joints.shoulder - .016)} + 0.05 * ( s > 0.0 ? raiseL : raiseR ), 0.0 ), h.xyz, o.xyz, ${crowdFloat(joints.shoulder - joints.elbow)}, ${crowdFloat(joints.elbow - joints.palm)}, 1.0, E, T, X, U, V );
        vec3 M = normalize( mix( U, V, bone > 6.5 ? 1.0 : smoothstep( 0.42, 0.60, along ) ) ), Z = cross( X, M ); p = E + X * q.x + M * q.y + Z * q.z; n = X * n.x + M * n.y + Z * n.z;
        if ( rag > 0.0 ) {
          // A towel: hangs from the fist, or flies round over the head.
          float a = clock * 10.0 + ph * 9.0 - rag * 1.9, w = max( joy, wild ); p += mix( vec3( 0.03 * sin( t * 2.0 + rag * 3.0 ), -0.40 * rag, 0.02 ), vec3( cos( a ), 0.14 + 0.16 * sin( rag * 8.0 - clock * 21.0 ), sin( a ) ) * rag * 0.66, w ) + mix( vec3( 1.0, 0.0, 0.0 ), vec3( 0.0, 1.0, 0.0 ), w ) * hem * mix( 0.035, 0.05 + 0.07 * rag, w ); n = vec3( 0.0, 0.4, 1.0 );
        }
      }
      // A skirt goes where the knees go.
      if ( bone < 1.5 && p.y < 0.86 ) { float L = length( vec2( ${crowdFloat(joints.hip)} + pel.y - foot.y, foot.z - pel.z ) ); p.z += clamp( ( 0.86 - p.y ) / 0.3, 0.0, 1.0 ) * max( 0.0, sqrt( max( 0.0, 0.164 - 0.25 * L * L ) ) - 0.07 ) * 0.85 * ( 1.0 - max( gone * ( 1.0 - there ), hang ? 1.0 : 0.0 ) * 0.4 ); }
      p.y -= 0.98; p = rY( p, twist * k ); n = rY( n, twist * k ); p = rX( p, tilt * k ); n = rX( n, tilt * k ); p = rZ( p, side * k ); n = rZ( n, side * k ); p.y += 0.98;
      p += pel; p.y += sin( t * 1.6 ) * 0.003 * k;
    }
    p.y += lift; p *= B.x; p = rY( p, front ); n = rY( n, front ); p += vec3( A.x, high, A.z + ahead );
    float lid = max( step( 0.965, fract( t * 0.27 ) ), laugh ); gFace = vec4( max( joy, 0.6 * laugh ), groan, laugh, max( lid, groan * step( 0.7, r3 ) ) - ( lid > 0.5 ? 0.0 : max( look, wild ) ) );
  }`;
const crowdInkGLSL = `
  vec3 inkN = normalize( normalMatrix * objectNormal ); float inkM = projectionMatrix[ 1 ][ 1 ] * uResolution.y * 0.5 / max( gl_Position.w, 0.05 );
  gl_Position.xy += inkN.xy / max( length( inkN.xy ), 1e-4 ) * clamp( 0.0085 * inkM, 0.95 * uPx, 3.6 * uPx ) / ( uResolution * 0.5 ) * gl_Position.w;`;
// Map cloth, skin, face and prop finishes to the pattern byte packed alongside the base RGB channels in aTone.
const outfitPatterns = {
  plain: 0,
  stripes: 1,
  band: 2,
  print: 3,
  plaid: 4,
  zip: 5,
  quilt: 6,
  skin: 7,
  face: 8,
  hair: 9,
  number: 10,
  camo: 11,
  piping: 12,
  splash: 13,
  shoe: 14,
  screen: 15,
  ribs: 16
};
const faceFlags = {
  lips: 1,
  stubble: 2,
  glasses: 4,
  shades: 8,
  paint: 16,
  old: 32,
  freckles: 64,
  kid: 128
};
const crowdFragmentGLSL = `
  uniform vec4 uFolkK; uniform float uLightsOut, uPx; uniform vec3 uLightsColor;
  varying vec3 vTone, vBind, vLampF; flat varying vec3 vLampD; flat varying vec4 vFace; flat varying vec4 vMark; flat varying float vPat;
  float gSkin, gClose;
  ${latticeNoiseGLSL}
  float fo( vec2 p, vec2 r, float aa ) { float d = length( p / r ), w = max( 0.06, aa / min( r.x, r.y ) ); return 1.0 - smoothstep( 1.0 - 0.5 * w, 1.0 + 0.5 * w, d ); }
  float fold( float y, float r ) { return 1.0 - smoothstep( 0.4 * r, r, abs( y ) ); }
  /** Digits as a grid of three by five. */
  float digit( vec2 q, float d ) {
    int m = d < 0.5 ? 31599 : d < 1.5 ? 11415 : d < 2.5 ? 29671 : d < 3.5 ? 29647 : d < 4.5 ? 23497 : d < 5.5 ? 31183 : d < 6.5 ? 31215 : d < 7.5 ? 29330 : d < 8.5 ? 31727 : 31695;
    ivec2 c = ivec2( floor( q * vec2( 3.0, 5.0 ) ) ); if ( q.x < 0.0 || q.y < 0.0 || c.x > 2 || c.y > 4 ) return 0.0;
    return float( ( m >> ( c.y * 3 + 2 - c.x ) ) & 1 );
  }
  float mark( vec2 q, float v, float px ) {
    float a = atan( q.x, q.y ), r = length( q );
    // Nobody here wears the sign of a real house: a sun over the edge of the sea.
    if ( v < 1.0 ) return kStep( 0.066 - r, px ) * ( 1.0 - kStep( 0.040 - r, px ) ) * step( 0.0, q.y ) + kLine( q.y + 0.022, 0.020, px ) * kStep( 0.066 - abs( q.x ), px );
    if ( v < 2.0 ) return kStep( 0.040 + 0.030 * cos( a * 5.0 ) - r, px );
    if ( v < 3.0 ) return kStep( 0.026 - abs( q.x + q.y * 0.35 + 0.018 * sign( q.y ) ), px ) * kStep( 0.085 - abs( q.y ), px );
    if ( v < 4.0 ) return kStep( 0.055 - max( abs( q.x ), abs( q.y ) ), px ) * ( 1.0 - kStep( 0.016 - min( abs( q.x ), abs( q.y ) ), px ) );
    if ( v < 5.0 ) return kStep( 0.016 - abs( abs( q.x ) - abs( q.y ) ), px ) * kStep( 0.070 - max( abs( q.x ), abs( q.y ) ), px );
    return kStep( 0.030 - abs( abs( q.y - 0.02 ) - 0.034 ), px ) * kStep( 0.105 - abs( q.x ), px );
  }`;
// Use bind coordinates, pattern IDs and the mark byte to draw clothing and facial expressions, fading fine detail as the pixel footprint grows.
const crowdPaintGLSL = `
  vec3 fc = vTone, b = vBind, second = vMark.rgb; float pt = vPat, px = max( length( vec2( dFdx( vBind.y ), dFdy( vBind.y ) ) ) + 0.5 * length( vec2( dFdx( vBind.x ), dFdy( vBind.x ) ) ), 1e-4 ), kind = floor( vMark.a * 255.0 + 0.5 );
  gSkin = pt == 7.0 || pt == 8.0 ? 1.0 : 0.0; gClose = 1.0 - smoothstep( 0.0045, 0.0105, px );
  if ( pt == 1.0 ) fc = mix( fc, second, kPulse( b.y / 0.09, 0.42, px / 0.09 ) );
  else if ( pt == 2.0 ) fc = mix( fc, second, max( kLine( b.y - 1.27, 0.10, px ), 0.0 ) );
  else if ( pt == 3.0 ) fc = mix( fc, second, mark( vec2( b.x, b.y - 1.26 ), kind, px ) * ( b.z > 0.0 ? 1.0 : 0.0 ) );
  else if ( pt == 4.0 ) fc = mix( mix( fc, second, 0.55 * kPulse( b.y / 0.11, 0.42, px / 0.11 ) ), second, 0.55 * kPulse( ( b.x + b.z ) / 0.11, 0.42, px / 0.11 ) ) * ( 1.0 - 0.5 * gClose * ( b.z > 0.0 ? kLine( b.x, 0.008, px ) : 0.0 ) );
  else if ( pt == 5.0 ) { float z = b.z > 0.0 ? 1.0 : 0.0; fc = mix( fc, second, z * kLine( b.x, 0.020, px ) ); fc *= 1.0 - 0.55 * z * gClose * kLine( abs( b.x ) - 0.016, 0.005, px ); }
  else if ( pt == 6.0 ) fc *= 0.74 + 0.34 * abs( sin( b.y * 34.0 ) );
  else if ( pt == 7.0 ) { if ( kind > 0.5 ) { float w = kNoise( vec2( atan( b.x - sign( b.x ) * 0.18, b.z ) * 2.2 + kind, b.y * 26.0 ) ); fc = mix( fc, fc * vec3( 0.34, 0.40, 0.52 ), 0.85 * kStep( abs( w - 0.5 ) - 0.13, 0.05 + px * 6.0 ) * step( 0.93, b.y ) ); } }
  else if ( pt == 10.0 ) {
    float u = b.z > 0.0 ? b.x : -b.x, tens = floor( kind / 10.0 ), one = kind - tens * 10.0; vec2 q = vec2( u, b.y - 1.10 ) / vec2( 0.075, 0.20 );
    float d = tens > 0.5 ? digit( q + vec2( 1.12, 0.0 ), tens ) + digit( q - vec2( 0.12, 0.0 ), one ) : digit( q + vec2( 0.5, 0.0 ), one );
    fc = mix( fc, second, max( d * ( 1.0 - 0.6 * smoothstep( 0.012, 0.024, px ) ), kLine( abs( b.x ) - 0.150 - 0.02 * sin( b.y * 9.0 ), 0.016, px ) * 0.9 ) );
  }
  else if ( pt == 11.0 ) { float w = kNoise( vec2( b.x + b.z * 0.7, b.y ) * 15.0 + kind ), v = kNoise( vec2( b.y - b.z, b.x * 1.3 ) * 13.0 + 9.0 ); fc = w > 0.56 ? second : v > 0.60 ? fc * 0.45 : fc; }
  else if ( pt == 12.0 ) { float w = abs( b.x ) - ( b.y > 0.84 ? 0.0 : 0.02 ); fc = mix( fc, second, max( kLine( b.z - 0.010, 0.036, px ), kLine( b.z + 0.028, 0.009, px ) ) * step( b.y > 1.42 ? 1.0 : 0.11, w ) ); }
  else if ( pt == 13.0 ) { float w = kNoise( vec2( b.x * 1.2 + b.z, b.y ) * 11.0 + kind ), r = fract( ( length( vec2( b.x, b.y - 1.22 ) ) + 0.03 * w ) * 6.0 - atan( b.x, b.y - 1.22 ) * 0.47746 ); fc = kind < 128.0 ? mix( fc, second, smoothstep( 0.60 - px * 9.0, 0.60 + px * 9.0, w ) ) : mix( fc, second, smoothstep( 0.35, 0.5, r ) * ( 1.0 - smoothstep( 0.8, 0.95, r ) ) ); }
  else if ( pt == 14.0 ) fc = b.y < 0.030 ? second : mix( fc, second, kLine( b.z - 0.015 - b.y * 0.5, 0.022, px ) * step( abs( b.y - 0.062 ), 0.022 ) );
  else if ( pt == 16.0 ) fc *= 0.78 + 0.30 * abs( sin( atan( b.x, b.z ) * 13.0 ) ) * gClose + 0.15 * ( 1.0 - gClose );
  else if ( pt == 8.0 ) {
    bool kid = kind > 127.5; int is = int( kind ); vec2 q = vec2( b.x, b.y - ${crowdFloat(spectatorEyeHeight)} ) / ( kid ? 1.24 : 1.1 ), a = vec2( abs( q.x ), q.y ); float aa = px;
    if ( b.z > 0.015 ) {
      vec3 skin = fc, lash = vec3( 0.028, 0.018, 0.022 ); float joy = vFace.x, open = vFace.w > 0.0 ? 1.0 - vFace.w : 1.0 - 0.35 * vFace.w, grim = vFace.y, far = 1.0 - gClose; vec2 e = a - vec2( 0.0355, 0.0 );
      // Hollow of the eyes, side of the nose, warm cheeks, a shadow below the lip.
      fc *= 1.0 - ( 0.20 + 0.25 * far ) * fo( a - vec2( 0.034, 0.004 ), vec2( 0.027, 0.018 ), 0.01 );
      fc *= 1.0 - 0.24 * gClose * fo( q - vec2( 0.013, -0.026 ), vec2( 0.008, 0.026 ), 0.004 );
      fc = mix( fc, fc * vec3( 1.16, 0.80, 0.76 ), 0.55 * fo( a - vec2( 0.050, -0.034 ), vec2( 0.021, 0.015 ), 0.018 ) );
      if ( ( is & 2 ) > 0 ) fc = mix( fc, second * 0.7 + fc * 0.3, 0.62 * smoothstep( -0.036, -0.058, q.y + 0.35 * max( 0.0, 0.030 - a.x ) * step( -0.075, q.y ) ) );
      if ( ( is & 64 ) > 0 ) fc *= 1.0 - 0.35 * gClose * step( 0.80, kHash( floor( q * 260.0 ) ) ) * fo( a - vec2( 0.035, -0.024 ), vec2( 0.030, 0.014 ), 0.005 );
      if ( ( is & 32 ) > 0 ) fc *= 1.0 - 0.30 * gClose * max( kLine( length( ( a - vec2( 0.034, 0.006 ) ) * vec2( 0.8, 1.0 ) ) - 0.027, 0.0022, aa ) * step( q.y, 0.0 ), kLine( abs( a.x - 0.030 - 0.35 * ( -0.030 - q.y ) ), 0.0025, aa ) * step( abs( q.y + 0.052 ), 0.018 ) );
      if ( ( is & 16 ) > 0 ) fc = mix( fc, second, 0.9 * step( abs( abs( q.y + 0.022 ) - 0.0065 ), 0.0038 ) * step( abs( a.x - 0.047 ), 0.016 ) );
      // Eyes: white as skin shows it, never as paper; from far away only the dark of them is left.
      vec2 r = vec2( 0.0185, 0.0108 * max( 0.12, open ) ); float white = fo( e, r, aa ), shut = step( open, 0.3 );
      fc = mix( fc, mix( min( skin * 2.6, vec3( 0.9 ) ), vec3( 1.0 ), 0.40 ) * 0.92, white * gClose * ( 1.0 - shut ) );
      fc = mix( fc, min( second * 0.55, vec3( 0.12, 0.08, 0.052 ) ) + vec3( 0.03, 0.018, 0.012 ), gClose * white * fo( e + vec2( 0.0012, 0.0008 ), vec2( 0.0088, 0.0098 ), aa ) );
      fc = mix( fc, lash, gClose * white * fo( e + vec2( 0.0012, 0.0008 ), vec2( 0.0045, 0.0050 ), aa ) );
      fc = mix( fc, vec3( 1.0 ), gClose * white * ( 1.0 - shut ) * fo( vec2( q.x, q.y ) - vec2( sign( q.x ) * 0.0343 + 0.0030, 0.0036 ), vec2( 0.0020 ), aa ) );
      fc = mix( fc, lash, max( gClose * fo( e - vec2( 0.0008, r.y * 0.92 - 0.10 * e.x * e.x * 80.0 ), vec2( 0.0215, ( is & 1 ) > 0 ? 0.0044 : 0.0030 ), aa ), 0.86 * far * fo( e, vec2( 0.0155, 0.0095 ), aa * 0.8 ) ) );
      // Brows say what they think of it.
      float lift = 0.007 * max( joy, 0.0 ) + 0.010 * max( 0.0, -vFace.w ), slant = -0.10 + 0.42 * grim - 0.05 * joy;
      fc = mix( fc, second * 0.55, 0.94 * fo( e - vec2( 0.0015, 0.0245 + lift - slant * e.x - 7.0 * e.x * e.x ), vec2( 0.0225, ( is & 1 ) > 0 ? 0.0036 : 0.0056 ), aa ) );
      fc = mix( fc, fc * 0.35, gClose * fo( a - vec2( 0.0085, -0.0415 ), vec2( 0.0045, 0.0026 ), aa ) );
      // The mouth.
      float shout = clamp( joy * 1.15, 0.0, 1.0 ), oh = max( grim, max( 0.0, -vFace.w ) * ( 1.0 - joy ) ); vec2 m = vec2( q.x, q.y + 0.0665 - 5.0 * ( joy + 0.35 - 1.6 * grim ) * q.x * q.x );
      vec2 gape = vec2( mix( mix( 0.0240, 0.0310, shout ), 0.0150, oh ), max( 0.0019, max( 0.0205 * shout, 0.0150 * oh ) ) ); float lips = fo( m + vec2( 0.0, 0.004 * shout ), gape + vec2( 0.0035, 0.0055 ), aa );
      fc = mix( fc, skin * ( ( is & 1 ) > 0 ? vec3( 1.05, 0.34, 0.36 ) : vec3( 0.92, 0.62, 0.60 ) ), 0.8 * lips );
      float hole = fo( m + vec2( 0.0, 0.004 * shout ), gape, aa ); fc = mix( fc, vec3( 0.085, 0.014, 0.020 ), hole );
      fc = mix( fc, vec3( 0.86, 0.83, 0.78 ), hole * shout * fo( m - vec2( 0.0, 0.0105 * shout ), vec2( 0.0240, 0.0062 ), aa ) );
      fc = mix( fc, vec3( 0.46, 0.10, 0.10 ), hole * shout * fo( m + vec2( 0.0, 0.0200 ), vec2( 0.0170, 0.0090 ), aa ) );
      if ( ( is & 4 ) > 0 ) { vec2 v = vec2( a.x - 0.036, q.y + 0.002 ); float rim = length( v / vec2( 0.0265, 0.0205 ) ); fc = mix( fc, vec3( 0.035, 0.03, 0.04 ), max( kLine( ( rim - 1.0 ) * 0.022, 0.0055, aa ), kLine( q.y - 0.004, 0.004, aa ) * step( rim, 9.0 ) * step( 1.0, rim ) * step( a.x, 0.085 ) ) ); }
      if ( ( is & 8 ) > 0 ) { vec2 v = vec2( a.x - 0.036, q.y + 0.004 ); float lens = kStep( 0.0225 - max( abs( v.x ) * 0.82, abs( v.y ) * 1.15 + abs( v.x ) * 0.16 ), aa ); fc = mix( fc, vec3( 0.03, 0.028, 0.045 ) + 0.42 * second * kStep( 0.0045 - abs( v.x + v.y * 0.8 - 0.004 ), aa ), max( lens, kLine( q.y - 0.009, 0.006, aa ) * step( a.x, 0.09 ) ) ); }
    }
  } else if ( pt == 9.0 ) fc *= 0.86 + 0.34 * gClose * ( kNoise( vec2( atan( b.x, b.z + 0.02 ) * 8.0, b.y * 9.0 + kNoise( b.xy * 60.0 ) ) ) - 0.4 );
  // Cloth folds where a body bends.
  if ( gClose > 0.0 && ( pt < 6.5 || pt == 10.0 || pt == 12.0 || pt == 13.0 ) && pt != 6.0 ) {
    float at = max( max( fold( b.y - 1.03, 0.10 ), fold( b.y - 0.50, 0.09 ) ), max( fold( b.y - 0.83, 0.06 ), fold( b.y - 0.13, 0.05 ) ) * step( b.y, 0.9 ) ), w = kNoise( vec2( b.x * 7.0 + b.z * 6.0 + kind, b.y * 23.0 + b.x * ( fract( kind * 0.37 ) < 0.5 ? 14.0 : -14.0 ) ) );
    fc *= 1.0 - 0.42 * gClose * at * ( 1.0 - smoothstep( 0.012, 0.012 + 0.05 + px * 4.0, abs( w - 0.5 ) ) );
  }
  fc *= mix( 0.66, 1.0, smoothstep( 0.0, 1.0, b.y ) );
  diffuseColor.rgb = fc * ( pt == 15.0 ? 1.0 : uFolkK.a );`;
const toonIrradianceGLSL = `
  vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
    float d = dot( normal, lightDirection ), w = max( 0.75 * fwidth( d ), 0.03 ), lit = smoothstep( -w, w, d - 0.03 ), high = smoothstep( 0.5 - w, 0.5 + w, d );
    float band = smoothstep( -0.42, 0.0, d ) * ( 1.0 - lit ); vec2 q = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * gl_FragCoord.xy / ( 5.0 * uPx );
    float dots = 1.0 - smoothstep( band * 0.92 - 0.12, band * 0.92 + 0.02, length( fract( q ) - 0.5 ) * 1.4142 );
    return vec3( lit * 0.84 + high * 0.16 + dots * band * 0.5 * gClose ) + gSkin * smoothstep( -0.30, 0.02, d ) * ( 1.0 - smoothstep( 0.02, 0.30, d ) ) * vec3( 0.20, 0.035, 0.01 );
  }`;
const crowdRimLightGLSL = `
  vec3 fN = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
  { float d = dot( fN, vLampD ), w = max( 0.75 * fwidth( d ), 0.03 ), lit = smoothstep( -w, w, d - 0.02 );
    totalEmissiveRadiance += diffuseColor.rgb * vLampF * ( mix( 0.40, 1.02, lit ) + gSkin * vec3( 0.16, 0.10, 0.08 ) * ( 1.0 - lit ) );
    if ( vPat == 15.0 ) totalEmissiveRadiance += vTone * ( 1.0 + 0.8 * uLightsOut ); }`;
const crowdOutlineGLSL = `
  { float e = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), w = max( 0.08, fwidth( e ) ), lo = uLightsOut, edge = smoothstep( 0.60 - w, 0.60 + w, e );
    float right = smoothstep( -0.05, 0.35, dot( normal, vec3( 0.854, 0.448, -0.267 ) ) ), left = smoothstep( -0.05, 0.35, dot( normal, vec3( -0.780, 0.564, -0.271 ) ) );
    outgoingLight += uFolkK.rgb * edge * ( right + 0.35 * left ) * ( 1.0 - lo * 0.96 ) * ( 0.25 + diffuseColor.rgb ) + uLightsColor * lo * ( edge * ( right + left ) * 1.25 * ( 0.14 + diffuseColor.rgb ) + diffuseColor.rgb * 0.10 * saturate( 0.55 - fN.y ) );
    // Skin never sinks into black while there is light, the darkest least of all, and what is seen of it is brown.
    vec3 deep = vec3( 0.085, 0.108, 0.108 ) / max( dot( vTone, vec3( 0.21, 0.72, 0.07 ) ), 0.02 );
    outgoingLight = max( outgoingLight, gSkin * ( diffuseColor.rgb * 0.40 + min( diffuseColor.rgb * deep, vec3( 0.14 ) ) ) * mix( 0.72, 1.06, smoothstep( -0.05, 0.05, dot( fN, vLampD ) ) ) * ( 1.0 - 0.9 * lo ) ); }`;
const spectatorSkins = ["#5a3625", "#6b4330", "#7a4a32", "#8d5a3c", "#a56f4a", "#c08a63", "#d9ab86", "#eac7a8"];
const spectatorHair = ["#0f0b0c", "#120e0d", "#17110f", "#1c1412", "#0f0b0c", "#2b1b14", "#2b1b14", "#43291a", "#6b4526", "#96703f", "#8d8a88", "#6a2a1a"];
const grayHair = ["#d8d4d0", "#b8b4b2", "#9a9698"];
const growBuffer = (data, size) => {
  const constructor = new data.constructor(Math.max(size, data.length * 2));
  constructor.set(data);
  return constructor;
};
// Pack bind vertices, normals, square-root encoded colors and rig words into shared arrays, routing triangles to both passes (0), body only (1) or outline only (2).
class SpectatorGeometry {
  pos = new Float32Array(3 * 3e4);
  nrm = new Int8Array(4 * 3e4);
  col = new Uint8Array(4 * 3e4);
  mark = new Uint8Array(4 * 3e4);
  rig = new Uint16Array(2 * 3e4);
  idx = new Uint32Array(3 * 5e4);
  ink = new Uint32Array(3 * 3e4);
  n = 0;
  ni = 0;
  nk = 0;
  bone = 0;
  id = 0;
  inked = true;
  c = new Color();
  pat = 0;
  k = [0, 0, 0, 0];
  y0 = 0;
  s = 1;
  P = new Float64Array(3 * 2048);
  turn = new Float64Array(128);
  was = null;
  r = 0;
  g = 0;
  b = 0;
  begin(spectatorIndex) {
    this.id = spectatorIndex;
    this.frame();
    this.inked = true;
  }
  on(boneId) {
    this.bone = boneId;
    return this;
  }
  dye(color, pattern = 0, mark, flags = 0) {
    this.c = color;
    this.pat = pattern;
    const secondaryColor = mark ?? color;
    this.k = [Math.sqrt(Math.min(1, secondaryColor.r)) * 255, Math.sqrt(Math.min(1, secondaryColor.g)) * 255, Math.sqrt(Math.min(1, secondaryColor.b)) * 255, flags];
    return this;
  }
  frame(y0 = 0, scale = 1) {
    this.y0 = y0;
    this.s = scale;
    return this;
  }
  v(x, y, z, nx, ny, nz, part = 0, color = this.c) {
    const vertexIndex = this.n++;
    if (vertexIndex * 4 + 4 > this.nrm.length) {
      this.pos = growBuffer(this.pos, 0);
      this.nrm = growBuffer(this.nrm, 0);
      this.col = growBuffer(this.col, 0);
      this.mark = growBuffer(this.mark, 0);
      this.rig = growBuffer(this.rig, 0);
    }
    this.pos[vertexIndex * 3] = x * this.s;
    this.pos[vertexIndex * 3 + 1] = this.y0 + y * this.s;
    this.pos[vertexIndex * 3 + 2] = z * this.s;
    const normalScale = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    if (color !== this.was) {
      this.was = color;
      this.r = Math.sqrt(Math.min(1, color.r)) * 255;
      this.g = Math.sqrt(Math.min(1, color.g)) * 255;
      this.b = Math.sqrt(Math.min(1, color.b)) * 255;
    }
    this.nrm[vertexIndex * 4] = nx * normalScale;
    this.nrm[vertexIndex * 4 + 1] = ny * normalScale;
    this.nrm[vertexIndex * 4 + 2] = nz * normalScale;
    this.col[vertexIndex * 4] = this.r;
    this.col[vertexIndex * 4 + 1] = this.g;
    this.col[vertexIndex * 4 + 2] = this.b;
    this.col[vertexIndex * 4 + 3] = this.pat;
    this.mark[vertexIndex * 4] = this.k[0];
    this.mark[vertexIndex * 4 + 1] = this.k[1];
    this.mark[vertexIndex * 4 + 2] = this.k[2];
    this.mark[vertexIndex * 4 + 3] = this.k[3];
    this.rig[vertexIndex * 2] = this.bone * 256 + Math.round(Math.min(1, Math.max(0, part)) * 255);
    this.rig[vertexIndex * 2 + 1] = this.id;
    return vertexIndex;
  }
  tri(a, b, c, outline = this.inked ? 0 : 1) {
    if (outline < 2) {
      if (this.ni + 3 > this.idx.length) {
        this.idx = growBuffer(this.idx, 0);
      }
      this.idx[this.ni++] = a;
      this.idx[this.ni++] = b;
      this.idx[this.ni++] = c;
    }
    if (outline !== 1) {
      if (this.nk + 3 > this.ink.length) {
        this.ink = growBuffer(this.ink, 0);
      }
      this.ink[this.nk++] = a;
      this.ink[this.nk++] = b;
      this.ink[this.nk++] = c;
    }
  }
  loft(rings, segments, options = {}) {
    const openArc = options.from !== undefined;
    const startAngle = options.from ?? 0;
    const endAngle = options.to ?? Math.PI * 2;
    const verticesPerRing = openArc ? segments + 1 : segments;
    const ringCount = rings.length;
    const {
      P: points,
      turn: angleTable
    } = this;
    const firstVertex = this.n;
    const shapeExponent = options.square ?? 1;
    for (let index6 = 0; index6 < verticesPerRing; index6++) {
      const value4 = startAngle + index6 / segments * (endAngle - startAngle);
      const sine = Math.sin(value4);
      const cosine = Math.cos(value4);
      angleTable[index6 * 2] = shapeExponent !== 1 ? Math.sign(sine) * Math.pow(Math.abs(sine), shapeExponent) : sine;
      angleTable[index6 * 2 + 1] = shapeExponent !== 1 ? Math.sign(cosine) * Math.pow(Math.abs(cosine), shapeExponent) : cosine;
    }
    for (let index7 = 0, index8 = 0; index7 < ringCount; index7++) {
      const ring = rings[index7];
      for (let index9 = 0; index9 < verticesPerRing; index9++, index8 += 3) {
        const value5 = angleTable[index9 * 2];
        const value6 = angleTable[index9 * 2 + 1];
        const value7 = options.bumps ? options.bumps(index9, index7) : 1;
        points[index8] = ring[0] + value5 * ring[3] * value7;
        points[index8 + 1] = ring[1] + (options.deep ? value6 * ring[4] * value7 : (ring[7] ?? 0) * value6);
        points[index8 + 2] = ring[2] + (options.deep ? 0 : value6 * ring[4] * value7);
      }
    }
    const firstRing = rings[0];
    const lastRing = rings[ringCount - 1];
    const windingSign = options.deep ? -Math.sign(lastRing[2] - firstRing[2]) : Math.sign(lastRing[1] - firstRing[1]) || 1;
    for (let index10 = 0; index10 < ringCount; index10++) {
      const ring2 = rings[index10];
      const value8 = Math.min(ringCount - 1, index10 + 1) * verticesPerRing;
      const value9 = Math.max(0, index10 - 1) * verticesPerRing;
      const value10 = index10 * verticesPerRing;
      for (let index11 = 0; index11 < verticesPerRing; index11++) {
        const value11 = (value10 + (openArc ? Math.max(0, index11 - 1) : (index11 + verticesPerRing - 1) % verticesPerRing)) * 3;
        const value12 = (value10 + (openArc ? Math.min(verticesPerRing - 1, index11 + 1) : (index11 + 1) % verticesPerRing)) * 3;
        const value13 = (value8 + index11) * 3;
        const value14 = (value9 + index11) * 3;
        const value15 = (value10 + index11) * 3;
        const value16 = points[value12] - points[value11];
        const value17 = points[value12 + 1] - points[value11 + 1];
        const value18 = points[value12 + 2] - points[value11 + 2];
        const value19 = points[value13] - points[value14];
        const value20 = points[value13 + 1] - points[value14 + 1];
        const value21 = points[value13 + 2] - points[value14 + 2];
        let result = (value17 * value21 - value18 * value20) * windingSign;
        let result2 = (value18 * value19 - value16 * value21) * windingSign;
        let result3 = (value16 * value20 - value17 * value19) * windingSign;
        if (result * result + result2 * result2 + result3 * result3 < 1e-14) {
          result = points[value15] - ring2[0];
          result2 = options.deep ? points[value15 + 1] - ring2[1] : 0;
          result3 = options.deep ? 0 : points[value15 + 2] - ring2[2];
        }
        this.v(points[value15], points[value15 + 1], points[value15 + 2], result, result2, result3, ring2[5] ?? 0, options.inner && (points[value15] - ring2[0]) * (options.innerX ?? 1) > ring2[3] * .3 ? options.inner : ring2[6] ?? this.c);
      }
    }
    for (let index12 = 0; index12 < ringCount - 1; index12++) {
      for (let index13 = 0; index13 < segments; index13++) {
        const value22 = firstVertex + index12 * verticesPerRing + index13;
        const value23 = firstVertex + index12 * verticesPerRing + (openArc ? index13 + 1 : (index13 + 1) % verticesPerRing);
        if (windingSign > 0) {
          this.tri(value22, value23, value23 + verticesPerRing);
          this.tri(value22, value23 + verticesPerRing, value22 + verticesPerRing);
        } else {
          this.tri(value22, value23 + verticesPerRing, value23);
          this.tri(value22, value22 + verticesPerRing, value23 + verticesPerRing);
        }
      }
    }
    const capRing = (first, second) => {
      const ring3 = rings[first];
      const value24 = second * (options.deep ? Math.sign(lastRing[2] - firstRing[2]) : windingSign);
      const value25 = Math.min(ring3[3], ring3[4]) * .4 * value24;
      const value26 = this.v(ring3[0], ring3[1] + (options.deep ? 0 : value25), ring3[2] + (options.deep ? value25 : 0), 0, options.deep ? 0 : value24, options.deep ? value24 : 0, ring3[5] ?? 0, ring3[6] ?? this.c);
      for (let index14 = 0; index14 < segments; index14++) {
        const value27 = firstVertex + first * verticesPerRing + index14;
        const value28 = firstVertex + first * verticesPerRing + (openArc ? index14 + 1 : (index14 + 1) % verticesPerRing);
        if (second * windingSign > 0) {
          this.tri(value26, value27, value28);
        } else {
          this.tri(value26, value28, value27);
        }
      }
    };
    if (options.lo) {
      capRing(0, -1);
    }
    if (options.hi) {
      capRing(ringCount - 1, 1);
    }
  }
  tube(path, radii, segments, startAlong = 0, endAlong = startAlong) {
    const firstVertex = this.n;
    const pointCount = path.length;
    let axisX = 0;
    let axisY = 0;
    let axisZ = 0;
    path.forEach((item, index8) => {
      const value6 = path[Math.min(pointCount - 1, index8 + 1)];
      const value7 = path[Math.max(0, index8 - 1)];
      const value8 = Math.hypot(value6[0] - value7[0], value6[1] - value7[1], value6[2] - value7[2]) || 1;
      const ratio = (value6[0] - value7[0]) / value8;
      const ratio2 = (value6[1] - value7[1]) / value8;
      const ratio3 = (value6[2] - value7[2]) / value8;
      if (!index8) {
        if (Math.abs(ratio3) < .9) {
          axisZ = 1;
        } else {
          axisX = 1;
        }
      }
      const value9 = axisX * ratio + axisY * ratio2 + axisZ * ratio3;
      axisX -= ratio * value9;
      axisY -= ratio2 * value9;
      axisZ -= ratio3 * value9;
      const value10 = Math.hypot(axisX, axisY, axisZ) || 1;
      axisX /= value10;
      axisY /= value10;
      axisZ /= value10;
      const value11 = ratio2 * axisZ - ratio3 * axisY;
      const value12 = ratio3 * axisX - ratio * axisZ;
      const value13 = ratio * axisY - ratio2 * axisX;
      const value14 = radii[Math.min(radii.length - 1, index8)];
      const value15 = startAlong + (endAlong - startAlong) * index8 / (pointCount - 1);
      for (let index9 = 0; index9 < segments; index9++) {
        const value16 = index9 / segments * Math.PI * 2;
        const cosine = Math.cos(value16);
        const sine = Math.sin(value16);
        const value17 = axisX * cosine + value11 * sine;
        const value18 = axisY * cosine + value12 * sine;
        const value19 = axisZ * cosine + value13 * sine;
        this.v(item[0] + value17 * value14, item[1] + value18 * value14, item[2] + value19 * value14, value17, value18, value19, value15);
      }
      if (index8 === pointCount - 1) {
        const value20 = this.v(item[0] + ratio * value14 * .6, item[1] + ratio2 * value14 * .6, item[2] + ratio3 * value14 * .6, ratio, ratio2, ratio3, value15);
        const value21 = firstVertex + index8 * segments;
        for (let index10 = 0; index10 < segments; index10++) {
          this.tri(value20, value21 + index10, value21 + (index10 + 1) % segments);
        }
      }
    });
    for (let index6 = 0; index6 < pointCount - 1; index6++) {
      for (let index7 = 0; index7 < segments; index7++) {
        const value4 = firstVertex + index6 * segments + index7;
        const value5 = firstVertex + index6 * segments + (index7 + 1) % segments;
        this.tri(value4, value5, value5 + segments);
        this.tri(value4, value5 + segments, value4 + segments);
      }
    }
  }
  blob(centerX, centerY, centerZ, radiusX, radiusY, radiusZ, latitudeBands, longitudeSegments, jitter = 0, alongBone = 0, minSinLatitude = -1) {
    const firstVertex = this.n;
    const startLatitude = Math.asin(minSinLatitude);
    for (let index6 = 0; index6 <= latitudeBands; index6++) {
      const value4 = startLatitude + index6 / latitudeBands * (Math.PI / 2 - startLatitude);
      const cosine = Math.cos(value4);
      const sine = Math.sin(value4);
      for (let index7 = 0; index7 < longitudeSegments; index7++) {
        const value5 = (index7 + index6 % 2 * .5) / longitudeSegments * Math.PI * 2;
        const value6 = 1 + jitter * (Math.sin(index7 * 12.9898 + index6 * 78.233 + this.id) * 43758.5453 % 1);
        const value7 = Math.sin(value5) * cosine;
        const value8 = Math.cos(value5) * cosine;
        this.v(centerX + value7 * radiusX * value6, centerY + sine * radiusY * value6, centerZ + value8 * radiusZ * value6, value7 / radiusX, sine / radiusY, value8 / radiusZ, alongBone);
      }
    }
    for (let index8 = 0; index8 < latitudeBands; index8++) {
      for (let index9 = 0; index9 < longitudeSegments; index9++) {
        const value9 = firstVertex + index8 * longitudeSegments + index9;
        const value10 = firstVertex + index8 * longitudeSegments + (index9 + 1) % longitudeSegments;
        if (index8 % 2) {
          this.tri(value9, value10, value10 + longitudeSegments);
          this.tri(value9, value10 + longitudeSegments, value9 + longitudeSegments);
        } else {
          this.tri(value9, value10, value9 + longitudeSegments);
          this.tri(value10, value10 + longitudeSegments, value9 + longitudeSegments);
        }
      }
    }
  }
  box(centerX, centerY, centerZ, width, height, depth, alongBone = 0, topScale = 1) {
    for (const [item, item2, item3] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const value4 = item2 ? 1 : 0;
      const value5 = item || item3 ? 1 : 0;
      const value6 = -item3 * value5;
      const value7 = item3 * value4;
      const value8 = item * value5 - item2 * value4;
      const apply = (first, second) => {
        const value13 = item2 + value5 * first + value7 * second;
        const value14 = value13 > 0 ? topScale : 1;
        return this.v(centerX + (item + value4 * first + value6 * second) * width * .5 * value14, centerY + value13 * height * .5, centerZ + (item3 + value8 * second) * depth * .5 * value14, item, item2, item3, alongBone);
      };
      const value9 = apply(-1, -1);
      const value10 = apply(1, -1);
      const value11 = apply(1, 1);
      const value12 = apply(-1, 1);
      this.tri(value9, value10, value11, 1);
      this.tri(value9, value11, value12, 1);
    }
    if (!this.inked) {
      return;
    }
    const outlineCorners = [-1, 1].flatMap(value13 => [-1, 1].flatMap(value14 => [-1, 1].map(item8 => this.v(centerX + value13 * width * .5 * (value14 > 0 ? topScale : 1), centerY + value14 * height * .5, centerZ + item8 * depth * .5 * (value14 > 0 ? topScale : 1), value13, value14, item8, alongBone))));
    for (const [item4, item5, item6, item7] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) {
      this.tri(outlineCorners[item4], outlineCorners[item5], outlineCorners[item6], 2);
      this.tri(outlineCorners[item4], outlineCorners[item6], outlineCorners[item7], 2);
    }
  }
  brim(height, radiusX, radiusZ, extension, startAngle, endAngle, segments, drop) {
    const fullBrim = endAngle - startAngle > 6;
    for (const item of [1, -1]) {
      const value4 = this.n;
      for (let index6 = 0; index6 <= segments; index6++) {
        const ratio = index6 / segments;
        const value5 = startAngle + (endAngle - startAngle) * ratio;
        const value6 = extension * (fullBrim ? 1 : Math.pow(Math.max(0, Math.sin(Math.PI * ratio)), .55));
        const sine = Math.sin(value5);
        const cosine = Math.cos(value5);
        this.v(sine * radiusX, height + item * .004, cosine * radiusZ, 0, item, .2);
        this.v(sine * (radiusX + value6), height - drop * (value6 / extension) + item * .004, cosine * (radiusZ + value6), 0, item, .2);
      }
      for (let index7 = 0; index7 < segments; index7++) {
        const value7 = value4 + index7 * 2;
        if (item > 0) {
          this.tri(value7, value7 + 1, value7 + 3, 1);
          this.tri(value7, value7 + 3, value7 + 2, 1);
        } else {
          this.tri(value7, value7 + 3, value7 + 1, 1);
          this.tri(value7, value7 + 2, value7 + 3, 1);
        }
      }
    }
    if (!this.inked) {
      return;
    }
    const outlineStart = this.n;
    for (let index8 = 0; index8 <= segments; index8++) {
      const ratio2 = index8 / segments;
      const value8 = startAngle + (endAngle - startAngle) * ratio2;
      const value9 = extension * (fullBrim ? 1 : Math.pow(Math.max(0, Math.sin(Math.PI * ratio2)), .55));
      const sine2 = Math.sin(value8);
      const cosine2 = Math.cos(value8);
      this.v(sine2 * radiusX, height, cosine2 * radiusZ, 0, 1, 0);
      this.v(sine2 * (radiusX + value9), height - drop * (value9 / extension) + .007, cosine2 * (radiusZ + value9), sine2, .7, cosine2);
      this.v(sine2 * (radiusX + value9), height - drop * (value9 / extension) - .007, cosine2 * (radiusZ + value9), sine2, -.7, cosine2);
    }
    for (let index9 = 0; index9 < segments; index9++) {
      const value10 = outlineStart + index9 * 3;
      const value11 = value10 + 3;
      this.tri(value10, value10 + 1, value11 + 1, 2);
      this.tri(value10, value11 + 1, value11, 2);
      this.tri(value10 + 1, value10 + 2, value11 + 2, 2);
      this.tri(value10 + 1, value11 + 2, value11 + 1, 2);
      this.tri(value10, value11 + 2, value10 + 2, 2);
      this.tri(value10, value11, value11 + 2, 2);
    }
  }
}
// Consume one seeded draw and subtract weights in entry order to select a garment, legwear or headgear key, falling back to the last key.
function weightedPick(rng, weights) {
  const entries = Object.entries(weights);
  let remainingWeight = rng.next() * entries.reduce((first, second) => first + second[1], 0);
  for (const [entrie, entrie2] of entries) {
    if (remainingWeight -= entrie2, remainingWeight <= 0) {
      return entrie;
    }
  }
  return entries[entries.length - 1][0];
}
const shirtStyles = {
  tee: [.012, .8, .018, .46],
  tank: [.004, .85, .01, 0],
  jersey: [.013, .77, .024, 0],
  longsleeve: [.01, .82, .01, 1],
  hoodie: [.026, .84, -.004, 1],
  jacket: [.024, .83, 0, 1],
  varsity: [.026, .85, -.006, 1],
  track: [.02, .83, -.004, 1],
  puffer: [.054, .86, -.012, 1],
  vest: [.044, .86, -.006, 1],
  coat: [.026, .52, .03, 1],
  shirt: [.014, .79, .02, .46],
  dress: [.003, .55, .085, .3]
};
const spectatorPrints = [outfitPatterns.plain, outfitPatterns.stripes, outfitPatterns.band, outfitPatterns.print, outfitPatterns.print, outfitPatterns.print, outfitPatterns.splash, outfitPatterns.number];
// Use a spectator-specific random stream to append rigged body parts, clothing and props, reducing ring segments and omitting fine features at higher LOD indices.
function buildSpectator(mesh, index, spectator, style, rng) {
  const {
    lod,
    fem: isFemale,
    heavy: heaviness,
    kid: isChild,
    old: isOlder,
    cast: castRole
  } = spectator;
  const shoulderOffset = spectator.shoulder;
  const byLod = (x, y, z) => lod === 0 ? x : lod === 1 ? y : z;
  const isSeatedOrHanging = spectator.pose === crowdPoses.seat || spectator.pose === crowdPoses.dangle || spectator.pose === crowdPoses.shoulders;
  mesh.begin(index);
  const skinColor = varyColor(rng.pick(style.skins ?? spectatorSkins), rng, .006, .05, .02);
  const hasLightSkin = skinColor.r + skinColor.g > .62;
  const palmColor = blendColors(skinColor, "#e6b093", hasLightSkin ? .15 : .42);
  const naturalHairTone = isOlder ? rng.pick(grayHair) : style.hairs ? rng.pick(style.hairs) : spectatorHair[rng.int(hasLightSkin ? spectatorHair.length : 7)];
  const hasDyedHair = !isOlder && rng.chance(.09);
  const hairColor = varyColor(hasDyedHair ? rng.pick(style.accents) : naturalHairTone, rng, .01, .05, .015);
  const accentColor = spectator.team !== undefined && rng.chance(.6) ? newColor(spectator.team === 0 ? "#d9701a" : "#3d9fd0") : varyColor(rng.pick(style.accents), rng);
  const topColor = castRole === "granny" || spectator.team !== undefined && rng.chance(.28) ? accentColor.clone() : varyColor(rng.pick(style.tops), rng, .012, .06, .035);
  const bottomColor = varyColor(rng.pick(style.bottoms), rng, .01, .05, .03);
  let garment = weightedPick(rng, style.garments ?? {
    tee: 3,
    tank: .6,
    jersey: 1.4,
    longsleeve: 1,
    hoodie: 2.6,
    jacket: 1.2,
    varsity: 1,
    track: 1,
    puffer: .6,
    vest: .4,
    shirt: 1.4,
    dress: .5
  });
  if (isSeatedOrHanging && (garment === "coat" || garment === "dress")) {
    garment = "jacket";
  }
  if (garment === "dress" && !isFemale) {
    garment = "jersey";
  }
  if (garment === "puffer" && spectator.arms[0] < .05) {
    garment = "varsity";
  }
  let legwear = weightedPick(rng, style.legs ?? {
    pants: 3,
    baggy: 4,
    shorts: 2.4,
    skirt: .4,
    leggings: .7
  });
  if ((legwear === "skirt" || legwear === "leggings") && (isSeatedOrHanging || !isFemale)) {
    legwear = "shorts";
  }
  let headgear = weightedPick(rng, style.headgear ?? {
    none: 6,
    cap: 2,
    backcap: 1.2,
    beanie: 1.6,
    bucket: .7,
    hood: .7,
    headphones: .6,
    headband: .4,
    durag: .7
  });
  if (headgear === "hood" && garment !== "puffer" && garment !== "coat") {
    garment = "hoodie";
  }
  if (castRole === "granny") {
    garment = "jacket";
    legwear = "skirt";
    headgear = "none";
  }
  if (castRole === "parent") {
    headgear = "none";
  }
  if (castRole === "baller" || castRole === "dancer") {
    garment = rng.pick(["jersey", "track", "jersey"]);
    legwear = castRole === "baller" ? "shorts" : "baggy";
  }
  const [garmentPadding, hemY, hemFlare, sleeveFraction] = shirtStyles[garment];
  const isBright = color => color.r * .3 + color.g * .6 + color.b * .1 > .2;
  const trimCandidate = rng.pick(style.accents);
  const contrastColor = isBright(topColor) === isBright(newColor(trimCandidate)) ? isBright(topColor) ? newColor("#16141c") : newColor("#e9e4da") : varyColor(trimCandidate, rng);
  const topPattern = garment === "puffer" || garment === "vest" ? outfitPatterns.quilt : garment === "jacket" || garment === "coat" || garment === "varsity" || garment === "track" ? outfitPatterns.zip : garment === "shirt" ? rng.chance(.72) ? outfitPatterns.plaid : outfitPatterns.zip : garment === "jersey" ? outfitPatterns.number : rng.pick(spectatorPrints);
  const patternVariant = topPattern === outfitPatterns.number ? rng.int(100) : topPattern === outfitPatterns.print ? rng.int(6) : rng.int(255);
  const innerShirtColor = garment === "jacket" || garment === "coat" || garment === "vest" || garment === "varsity" ? varyColor(rng.pick(style.tops), rng) : contrastColor;
  const legSegments = byLod(9, 5, 4);
  const hasSkirtOrDress = garment === "dress" || legwear === "skirt";
  const hasBareLegs = legwear === "shorts" || hasSkirtOrDress;
  const legWidthScale = 1 + heaviness * .24;
  const hasTrackPiping = garment === "track" && !hasBareLegs;
  const legAlongAtY = value45 => (spectatorJoints.hip - value45) / .82;
  const [thighRadius, kneeRadius, lowerLegRadius] = legwear === "baggy" ? [.098, .092, .086] : legwear === "leggings" ? [.08, .054, .04] : legwear === "shorts" ? [.096, .108, .11] : [.088, .07, .062];
  const hipRadius = Math.min(thighRadius, .084) * legWidthScale;
  const hasLightShoes = rng.chance(.5);
  const shoeColor = hasLightShoes ? newColor("#e6e1d6") : rng.chance(.5) ? accentColor : newColor("#1d1b20");
  const shoeTrimColor = hasLightShoes && rng.chance(.5) ? accentColor : newColor(hasLightShoes ? "#b9b3a6" : "#e2dccf");
  const sockColor = rng.chance(.8) ? newColor("#dcd7cc") : accentColor;
  const hasCamoPants = !hasBareLegs && legwear === "baggy" && rng.chance(.22);
  const camoColor = blendColors(bottomColor, isBright(bottomColor) ? "#3a3626" : "#8a8468", .5);
  for (const item of [1, -1]) {
    const value = item * spectatorJoints.hipX;
    const apply = (value45, value46, value47 = 0, value48 = 1, value49) => [value, value45, value47, value46, value46 * value48, legAlongAtY(value45), value49];
    mesh.on(item > 0 ? spectatorBones.legL : spectatorBones.legR);
    if (hasBareLegs) {
      const value2 = rng.chance(.75) ? .27 : .15;
      const value3 = blendColors(bottomColor, contrastColor, rng.chance(.4) ? .85 : .15);
      if (!hasSkirtOrDress) {
        mesh.dye(bottomColor, hasTrackPiping ? outfitPatterns.piping : outfitPatterns.plain, contrastColor).loft([[value * .7, .93, 0, .06, .08, 0], apply(.86, hipRadius, 0, 1.05), apply(.72, thighRadius * legWidthScale), ...(lod < 2 ? [apply(.6, kneeRadius * legWidthScale), apply(.56, lowerLegRadius * legWidthScale, .003), apply(.556, lowerLegRadius * legWidthScale, .003, 1, value3)] : []), apply(.515, lowerLegRadius * legWidthScale, .004, 1, value3)], legSegments, {
          square: .9
        });
      }
      const value4 = castRole === "granny" ? [apply(.455, .051 + heaviness * .008, .002)] : [hasSkirtOrDress ? apply(.61, .064 * legWidthScale) : apply(.6, .06), apply(.5, .053 + heaviness * .008, .004), ...(lod ? [] : [apply(.44, .049, 0)])];
      mesh.dye(skinColor, outfitPatterns.skin).loft([...value4, apply(.35, .055 + heaviness * .008, -.012, 1.05), apply(value2 - .02, .044, -.008)], legSegments);
      mesh.dye(sockColor).loft([apply(value2 + .015, .05, -.008), apply(value2 - .01, .047, -.008), apply(.085, .041, -.002, 1.1)], legSegments);
    } else {
      mesh.dye(bottomColor, hasCamoPants ? outfitPatterns.camo : hasTrackPiping ? outfitPatterns.piping : outfitPatterns.plain, hasTrackPiping ? contrastColor : camoColor, rng.int(99));
      const value5 = legwear === "leggings" || lod > 1 ? [] : [apply(.17, lowerLegRadius * .96, -.004), apply(.13, lowerLegRadius * 1.1, 0)];
      mesh.loft([...(lod > 1 ? [] : [[value * .7, .93, 0, .06, .08, 0]]), apply(.87, hipRadius, 0, 1.06), apply(.7, thighRadius * .97 * legWidthScale, .004), apply(.53, kneeRadius * (1 + heaviness * .1), .006), ...(lod > 1 ? [] : [apply(.45, kneeRadius * .97, .002)]), apply(.28, lowerLegRadius * 1.03, -.008), ...value5, ...(lod > 1 ? [] : [apply(.09, lowerLegRadius * 1.02, 0, 1.06)]), apply(.072, lowerLegRadius * 1.02, 0, 1.08, scaleColor(bottomColor, .72))], legSegments);
      if (legwear === "baggy" && rng.chance(.5) && !lod) {
        mesh.dye(scaleColor(bottomColor, .86)).box(value + item * thighRadius * .92, .62, .004, .03, .13, .105, legAlongAtY(.62));
      }
      if (legwear === "pants" && rng.chance(.3) && !lod) {
        mesh.inked = false;
        mesh.dye(skinColor, outfitPatterns.skin).box(value, .505, .064, .05, .022, .014, legAlongAtY(.505));
        mesh.inked = true;
      }
    }
    mesh.on(item > 0 ? spectatorBones.footL : spectatorBones.footR).dye(shoeColor, outfitPatterns.shoe, shoeTrimColor);
    if (lod > 1) {
      mesh.box(value, .05, .042, .092, .095, .26, 1, .72);
    } else {
      mesh.loft([[value, .047, -.088, .028, .034, 1], ...(lod ? [] : [[value, .056, -.072, .039, .05, 1]]), [value, .062, -.04, .044, .058, 1], [value, .058, .03, .046, .054, 1], [value, .046, .085, .05, .042, 1], [value, .039, .14, .048, .035, 1], ...(lod ? [] : [[value, .035, .165, .039, .03, 1]]), [value, .032, .18, .024, .023, 1]], byLod(9, 5, 4), {
        deep: true,
        lo: true,
        hi: true,
        square: .8
      });
    }
  }
  const torsoSegments = byLod(14, 8, 6);
  const torsoPadding = garmentPadding;
  const torsoAlongAtY = value45 => (value45 - .8) / .55;
  const bellyOffsetZ = heaviness * .05;
  const hipHalfWidth = shoulderOffset * (isFemale ? .95 : .86) + heaviness * .04;
  const waistHalfWidth = shoulderOffset * (isFemale ? .78 : .85) + heaviness * .055;
  const chestHalfWidth = shoulderOffset * .95 + heaviness * .012;
  const hipDepthRadius = .108 + heaviness * .03;
  const waistDepthRadius = .096 + heaviness * .055;
  const chestDepthRadius = .114 + heaviness * .018 + (isFemale ? .006 : 0);
  if (!hasSkirtOrDress && hemY > .7) {
    mesh.on(spectatorBones.hip).dye(bottomColor, hasCamoPants ? outfitPatterns.camo : outfitPatterns.plain, camoColor, 7).loft([[0, .785, 0, .055, .07, 0], [0, .835, 0, hipHalfWidth * .88, hipDepthRadius * .92, 0], [0, .93, 0, hipHalfWidth * .92, hipDepthRadius * .92, 0]], torsoSegments, {
      lo: lod < 2
    });
  }
  if (legwear === "skirt" && hemY > .7) {
    mesh.on(spectatorBones.hip).dye(bottomColor, outfitPatterns.plain).loft([[0, castRole === "granny" ? .45 : .56, 0, hipHalfWidth + .055, hipDepthRadius + .055, 0], [0, .78, 0, hipHalfWidth + .012, hipDepthRadius + .012, 0], [0, .92, 0, hipHalfWidth * .94, hipDepthRadius * .94, 0]], torsoSegments);
  }
  mesh.on(spectatorBones.torso);
  const necklineDrop = garment === "jersey" || garment === "tank" ? .046 : garment === "tee" || garment === "dress" || garment === "longsleeve" ? .03 : .01;
  const hasBandedHem = garment === "hoodie" || garment === "varsity" || garment === "track";
  const trimColor = garment === "varsity" || garment === "jersey" ? contrastColor : scaleColor(topColor, .62);
  const hemHalfWidth = Math.max(hipHalfWidth, waistHalfWidth, spectatorJoints.hipX + hipRadius * .98);
  const torsoRings = [];
  if (hemY < .7) {
    torsoRings.push([0, hemY, 0, hemHalfWidth + torsoPadding + hemFlare, hipDepthRadius + torsoPadding + hemFlare, 0], [0, .72, 0, hemHalfWidth + torsoPadding + hemFlare * .45, hipDepthRadius + torsoPadding + hemFlare * .45, 0], [0, .86, 0, hipHalfWidth + torsoPadding, hipDepthRadius + torsoPadding, .05]);
  } else {
    if (hasBandedHem) {
      torsoRings.push([0, hemY, .002, hemHalfWidth + torsoPadding * .5, hipDepthRadius + torsoPadding * .5, 0, trimColor], [0, hemY + .045, .002, hemHalfWidth + torsoPadding * .55, hipDepthRadius + torsoPadding * .6, .02, trimColor], [0, hemY + .055, bellyOffsetZ * .4, hemHalfWidth + torsoPadding * 1.35, hipDepthRadius + torsoPadding * 1.3, .05]);
    } else {
      torsoRings.push([0, hemY, .002, hemHalfWidth + torsoPadding + hemFlare, hipDepthRadius + torsoPadding + hemFlare, 0, garment === "jersey" ? contrastColor : null], [0, hemY + .02, .002, hemHalfWidth + torsoPadding + hemFlare * .9, hipDepthRadius + torsoPadding + hemFlare * .9, .02]);
    }
  }
  if (garment === "puffer" || garment === "vest") {
    for (let index2 = 0; index2 < byLod(4, 3, 2); index2++) {
      const value6 = .92 + index2 * .4 / byLod(4, 3, 2);
      const value7 = value6 > 1.1 ? 1 : 0;
      torsoRings.push([0, value6, bellyOffsetZ * .6, (value7 ? chestHalfWidth : waistHalfWidth + .02) + torsoPadding, (value7 ? chestDepthRadius : waistDepthRadius + .01) + torsoPadding, torsoAlongAtY(value6)], [0, value6 + .19 / byLod(4, 3, 2), bellyOffsetZ * .6, (value7 ? chestHalfWidth : waistHalfWidth + .02) + torsoPadding * .72, (value7 ? chestDepthRadius : waistDepthRadius + .01) + torsoPadding * .72, torsoAlongAtY(value6 + .05)]);
    }
  } else {
    torsoRings.push([0, 1.03, .004 + bellyOffsetZ * .8, waistHalfWidth + torsoPadding * 1.2 + (garment === "tee" || garment === "jersey" ? .01 : 0), waistDepthRadius + torsoPadding * 1.1, torsoAlongAtY(1.03)], [0, 1.17, .006 + bellyOffsetZ * .5, (waistHalfWidth + chestHalfWidth) / 2 + torsoPadding, (waistDepthRadius + chestDepthRadius) / 2 + torsoPadding, torsoAlongAtY(1.17)]);
  }
  torsoRings.push([0, 1.29, .006, chestHalfWidth + torsoPadding, chestDepthRadius + torsoPadding, 1], [0, 1.36, .002, shoulderOffset * .98 + torsoPadding * .5, chestDepthRadius * .92 + torsoPadding * .8, 1], [0, 1.408, -.003, shoulderOffset * .9 + torsoPadding * .4, chestDepthRadius * .78 + torsoPadding * .6, 1], [0, 1.44, -.006, shoulderOffset * .64 + torsoPadding * .4, chestDepthRadius * .66 + torsoPadding * .5, 1, null, -necklineDrop * .5], [0, 1.462, -.004, shoulderOffset * .44 + torsoPadding * .4, chestDepthRadius * .6 + torsoPadding * .4, 1, null, -necklineDrop * .9], ...(lod > 1 ? [] : [[0, 1.466, -.004, .077 + torsoPadding * .35, .068 + torsoPadding * .35, 1, trimColor, -necklineDrop]]), [0, 1.474, -.004, .068 + torsoPadding * .35, .061 + torsoPadding * .35, 1, trimColor, -necklineDrop * 1.1]);
  mesh.dye(topColor, topPattern, topPattern === outfitPatterns.zip ? garment === "track" ? contrastColor : innerShirtColor : contrastColor, patternVariant).loft(lod > 1 ? torsoRings.filter((item15, index16) => index16 < 1 || index16 > torsoRings.length - 7 || index16 % 2 === 0) : torsoRings, torsoSegments, {
    square: .86,
    lo: lod < 2
  });
  const necklaceSelected = rng.chance(.38);
  const backpackSelected = rng.chance(.13);
  const slingBagSelected = rng.chance(.1);
  if (lod < 2) {
    if (garment === "jacket" || garment === "coat" || garment === "puffer" || garment === "vest" || garment === "shirt") {
      mesh.dye(scaleColor(topColor, .8)).loft([[0, 1.462, -.006, .076 + torsoPadding * .4, .07 + torsoPadding * .4, 1], [0, 1.505, -.012, .072 + torsoPadding * .35, .07 + torsoPadding * .35, 1, null, -.012]], byLod(9, 7, 5), {
        from: .55,
        to: Math.PI * 2 - .55
      });
    }
    if (garment === "hoodie" && headgear !== "hood") {
      mesh.dye(scaleColor(topColor, .86)).loft([[0, 1.4, -.085, .1, .06, 1], [0, 1.47, -.098, .115, .066, 1], [0, 1.52, -.082, .085, .045, 1]], byLod(9, 7, 5), {
        hi: true
      });
    }
    if (garment === "hoodie") {
      mesh.inked = false;
      mesh.dye(scaleColor(topColor, .72)).loft([[0, .915, hipDepthRadius * .1 + bellyOffsetZ, hemHalfWidth * .6, hipDepthRadius + torsoPadding * 1.35, torsoAlongAtY(.92)], [0, 1.03, .004 + bellyOffsetZ * .8, waistHalfWidth * .42, waistDepthRadius + torsoPadding * 1.35 + .004, torsoAlongAtY(1.03)]], 5, {
        from: -.62,
        to: .62
      });
      mesh.dye(newColor("#e9e4da"));
      for (const item2 of [1, -1]) {
        mesh.tube([[item2 * .03, 1.44, chestDepthRadius * .62 + torsoPadding + .022], [item2 * .034, 1.36, chestDepthRadius * .92 + torsoPadding + .01], [item2 * .032, 1.27, chestDepthRadius + torsoPadding + .012]], [.005], 3, 1);
      }
      mesh.inked = true;
    }
    if (!lod && (castRole === "granny" || (garment === "tee" || garment === "jersey" || garment === "tank" || garment === "hoodie" || garment === "track") && !isOlder && necklaceSelected)) {
      mesh.inked = false;
      mesh.dye(newColor("#e8b338"));
      const items = [];
      for (let index3 = 0; index3 <= 8; index3++) {
        const value8 = -1.25 + index3 / 8 * 2.5;
        items.push([Math.sin(value8) * .075, 1.475 - .145 * Math.cos(value8) ** 1.4, chestDepthRadius * (.62 + .36 * Math.cos(value8)) + torsoPadding + .012]);
      }
      mesh.tube(items, [.0065], 4, 1);
      mesh.blob(0, 1.322, chestDepthRadius + torsoPadding + .016, .019, .022, .008, 3, 6, 0, 1);
      mesh.inked = true;
    }
    if (castRole === "granny") {
      const value9 = -hemHalfWidth - torsoPadding - .045;
      mesh.dye(scaleColor(contrastColor, .7)).box(value9, .98, .03, .075, .17, .25, .1, .8);
      mesh.dye(newColor("#d8a93a")).box(value9, 1.065, .03, .05, .02, .14, .1);
      mesh.dye(scaleColor(contrastColor, .5)).tube([[value9, 1.06, .03], [-shoulderOffset * .98 - torsoPadding, 1.28, .01], [-shoulderOffset * .74, 1.46 + torsoPadding, 0]], [.012], 4, .5, 1);
    } else if (castRole !== "parent" && !isOlder && backpackSelected) {
      mesh.dye(accentColor).box(0, 1.2, -chestDepthRadius - torsoPadding - .055, .26, .37, .13, .9, .86);
      mesh.dye(scaleColor(accentColor, .7));
      for (const item3 of [-1, 1]) {
        mesh.tube([[item3 * shoulderOffset * .5, 1.445, -.02], [item3 * shoulderOffset * .54, 1.425, chestDepthRadius * .62 + torsoPadding], [item3 * shoulderOffset * .58, 1.33, chestDepthRadius + torsoPadding * .95], [item3 * shoulderOffset * .64, 1.16, chestDepthRadius + torsoPadding * .8], [item3 * shoulderOffset * .86, 1.1, chestDepthRadius * .5 + torsoPadding]], [.017], 4, .95);
      }
    } else {
      if (castRole !== "parent" && slingBagSelected) {
        mesh.dye(accentColor).box(.03, 1.1, chestDepthRadius + torsoPadding + .028, .2, .1, .055, .5);
        mesh.dye(scaleColor(accentColor, .6)).tube([[.1, 1.13, chestDepthRadius + torsoPadding], [-.02, 1.27, chestDepthRadius + torsoPadding + .006], [-.1, 1.41, chestDepthRadius * .7 + torsoPadding]], [.012], 4, .9);
      }
    }
  }
  const armSegments = byLod(9, 5, 4);
  const armRadius = (.041 + heaviness * .011) * (isFemale ? .9 : 1.06);
  const sleevePadding = torsoPadding * .8;
  const armAlongAtY = value45 => (spectatorJoints.shoulder - value45) / .545;
  const hasShirtUnderJersey = garment === "jersey" && rng.chance(.55);
  const effectiveSleeveFraction = hasShirtUnderJersey ? .42 : sleeveFraction;
  const sleeveColor = garment === "varsity" ? isBright(topColor) ? newColor("#1b1922") : newColor("#e2dccf") : garment === "vest" || hasShirtUnderJersey ? innerShirtColor : topColor;
  const sleevePattern = garment === "puffer" ? outfitPatterns.quilt : garment === "track" ? outfitPatterns.piping : garment === "shirt" || garment === "longsleeve" && topPattern === outfitPatterns.stripes ? topPattern : outfitPatterns.plain;
  const effectiveSleevePadding = garment === "vest" || hasShirtUnderJersey ? .012 : sleevePadding;
  const skinMarkSeed = !isOlder && !isChild && rng.chance(.3) ? 1 + rng.int(200) : 0;
  const hasGloves = (garment === "puffer" || garment === "coat") && rng.chance(.5);
  const handColor = hasGloves ? accentColor : skinColor;
  const innerHandColor = hasGloves ? scaleColor(accentColor, .8) : palmColor;
  for (const item4 of [1, -1]) {
    const value10 = item4 * shoulderOffset;
    const apply2 = (x, y, z) => [value10, x, 0, y, y * 1.06, armAlongAtY(x), z];
    mesh.on(item4 > 0 ? spectatorBones.armL : spectatorBones.armR);
    const apply3 = value45 => lod > 1 ? [apply2(1.4 + value45 * .62, value45 * .74), apply2(1.39, value45)] : [apply2(1.4 + value45 * .88, value45 * .48), apply2(1.4 + value45 * .55, value45 * .84), apply2(1.4, value45)];
    if (effectiveSleeveFraction < 1) {
      const items2 = [apply2(1.16, armRadius * .92), ...(lod ? [] : [apply2(1.125, armRadius * .9)]), apply2(1.09, armRadius * .9), apply2(1.01, armRadius * .88), apply2(spectatorJoints.wrist, armRadius * .6)];
      mesh.dye(skinColor, outfitPatterns.skin, skinColor, skinMarkSeed).loft(effectiveSleeveFraction ? [apply2(1.24, armRadius), ...items2] : [...apply3(armRadius * 1.14), apply2(1.3, armRadius * 1.12), apply2(1.23, armRadius * 1.04), ...items2], armSegments, {
        hi: false,
        lo: !effectiveSleeveFraction
      });
    }
    if (effectiveSleeveFraction > 0) {
      const value11 = armRadius * 1.12 + effectiveSleevePadding * .9 + .004;
      const value12 = 1.4 - effectiveSleeveFraction * .545;
      const value13 = sleevePattern === outfitPatterns.plaid ? sleeveColor : rng.chance(.5) ? blendColors(sleeveColor, contrastColor, .85) : scaleColor(sleeveColor, .8);
      mesh.dye(sleeveColor, sleevePattern, (sleevePattern === outfitPatterns.plaid || sleevePattern === outfitPatterns.piping, contrastColor), patternVariant);
      if (effectiveSleeveFraction < 1) {
        mesh.loft([...apply3(value11), apply2((1.4 + value12) / 2, value11 * 1.06), apply2(value12 + .03, armRadius * 1.5 + effectiveSleevePadding), ...(lod > 1 ? [] : [apply2(value12 + .027, armRadius * 1.51 + effectiveSleevePadding, value13)]), apply2(value12, armRadius * 1.54 + effectiveSleevePadding, value13)], armSegments, {
          lo: true
        });
      } else {
        const matches = garment === "puffer";
        const apply4 = (first, second) => matches && lod < 2 ? [apply2(first + .028, armRadius * second + sleevePadding), apply2(first - .024, armRadius * second + sleevePadding * .62)] : [apply2(first, armRadius * second + effectiveSleevePadding)];
        mesh.loft([...apply3(value11), ...apply4(1.29, 1.18), ...apply4(1.18, 1.08), ...(lod > 1 ? [] : [apply2(1.125, armRadius * 1.02 + effectiveSleevePadding)]), ...apply4(1.07, 1.02), ...(lod > 1 ? [] : apply4(.98, 1)), apply2(.935, armRadius * .98 + effectiveSleevePadding * 1.1), ...(lod > 1 ? [] : [apply2(.918, armRadius * .76 + effectiveSleevePadding * .75)]), apply2(.915, armRadius * .72 + effectiveSleevePadding * .7, trimColor), apply2(.885, armRadius * .7 + effectiveSleevePadding * .7, trimColor)], armSegments, {
          lo: true
        });
      }
    }
    const value14 = rng.next();
    if (!lod && !hasGloves && value14 < .3) {
      mesh.dye(value14 < .12 ? newColor("#e8b338") : accentColor).loft([apply2(.912, armRadius * .66 + effectiveSleevePadding * .75 + .006), apply2(.888, armRadius * .62 + effectiveSleevePadding * .75 + .006)], armSegments);
    }
    const [value15, value16] = item4 > 0 ? [spectatorBones.handL, spectatorBones.indexL] : [spectatorBones.handR, spectatorBones.indexR];
    const options = {
      inner: innerHandColor,
      innerX: -item4
    };
    mesh.on(value15).dye(handColor, outfitPatterns.skin);
    if (hasGloves) {
      mesh.dye(handColor);
    }
    if (lod) {
      const apply5 = (x, y, z, w) => [value10, x, .004, y, z, w];
      mesh.loft(lod > 1 ? [apply5(.905, .024, .028, 0), apply5(.815, .023, .049, 0), apply5(.735, .021, .045, .6), apply5(.7, .014, .028, 1)] : [apply5(.91, .022, .026, 0), apply5(.855, .022, .042, 0), apply5(.795, .023, .05, 0), apply5(.735, .02, .044, .6), apply5(.697, .012, .026, 1)], lod > 1 ? 4 : 5, {
        ...options,
        hi: true
      });
      mesh.tube([[value10, .868, .034], [value10 - item4 * .012, .815, .066], [value10 - item4 * .018, .775, .072]], [.018, .016, .012], 3, 0);
    } else {
      mesh.loft([[value10, .912, 0, .021, .026, 0], [value10, .875, .002, .021, .033, 0], [value10, .83, .003, .021, .045, 0], [value10, .792, .003, .019, .047, 0], [value10, .775, .003, .012, .041, .05]], 8, {
        ...options,
        hi: true
      });
      mesh.tube([[value10, .872, .028], [value10 - item4 * .01, .832, .058], [value10 - item4 * .018, .79, .071], [value10 - item4 * .02, .762, .072]], [.017, .016, .0135, .01], 6, 0);
      [[-.034, .066, .0105], [-.011, .084, .0118], [.013, .09, .0122], [.036, .08, .0118]].forEach(([item15, item16, item17], index16) => {
        mesh.on(index16 === 3 ? value16 : value15).tube([[value10, .795, item15], [value10, .795 - item16 * .4, item15 * 1.04], [value10, .795 - item16 * .55, item15 * 1.05], [value10, .795 - item16, item15 * 1.02]], [item17, item17, item17 * .98, item17 * .78], 5, .02, 1);
      });
    }
  }
  const headScale = isChild ? 1.24 : 1.1;
  const jawWidthScale = isFemale ? .9 : 1 + (rng.next() - .4) * .14;
  const headWidthScale = .97 + heaviness * .07 + rng.gauss() * .02;
  const headSegments = byLod(16, 9, 7);
  mesh.on(spectatorBones.head).frame().dye(scaleColor(skinColor, .84), outfitPatterns.skin).loft([[0, 1.395, .012, .088, .082], [0, 1.448, -.002, .066, .061], [0, 1.48, -.002, .053 + heaviness * .008, .054], [0, 1.545, .006, .047 + heaviness * .008, .052]].slice(lod > 1 ? 1 : 0), byLod(10, 7, 5));
  let faceFlags2 = (isFemale && !isChild ? faceFlags.lips : 0) + (isChild ? faceFlags.kid : 0) + (isOlder ? faceFlags.old : 0);
  let faceMarkColor = hasDyedHair ? newColor(naturalHairTone) : hairColor;
  const hasBeard = !isFemale && !isChild && rng.chance(isOlder ? .5 : .36);
  if (!isFemale && !isChild && !hasBeard && rng.chance(.4)) {
    faceFlags2 += faceFlags.stubble;
  }
  if (castRole === "granny" || (isOlder ? rng.chance(.75) : rng.chance(.09))) {
    faceFlags2 += faceFlags.glasses;
  } else {
    if (!isChild && rng.chance(.1)) {
      faceFlags2 += faceFlags.shades;
    }
  }
  if (hasLightSkin && rng.chance(.15)) {
    faceFlags2 += faceFlags.freckles;
  }
  if (!hasBeard && !(faceFlags2 & faceFlags.stubble) && rng.chance(.07)) {
    faceFlags2 += faceFlags.paint;
    faceMarkColor = spectator.team === 1 ? newColor("#3d9fd0") : accentColor;
  }
  mesh.frame(spectatorEyeHeight, headScale).dye(skinColor, outfitPatterns.face, faceMarkColor, faceFlags2);
  const headRing = (value45, value46, value47, value48, value49 = 0, value50) => [0, value45, value46, value47, value48, 0, value50, value49];
  mesh.loft(lod > 1 ? [headRing(-.112, .028, .03 * jawWidthScale, .03), headRing(-.075, .016, .064 * jawWidthScale, .074), headRing(-.015, .008, .077 * headWidthScale, .095), headRing(.05, .001, .081 * headWidthScale, .099), headRing(.102, -.005, .064 * headWidthScale, .077)] : [...(lod ? [] : [headRing(-.118, .032, .018 * jawWidthScale, .018)]), headRing(-.108, .027, .037 * jawWidthScale, .039), headRing(-.086, .018, .057 * jawWidthScale, .064), headRing(-.054, .011, .068 * (jawWidthScale * .6 + .4) * headWidthScale, .083), headRing(-.018, .008, .076 * headWidthScale, .093), headRing(.018, .005, .08 * headWidthScale, .099), headRing(.058, .001, .081 * headWidthScale, .099), headRing(.092, -.004, .072 * headWidthScale, .087), headRing(.116, -.007, .05 * headWidthScale, .061)], headSegments, {
    lo: true,
    hi: true,
    square: .94
  });
  if (lod < 2) {
    mesh.inked = !lod;
    mesh.dye(scaleColor(skinColor, 1.04), outfitPatterns.skin).loft([headRing(.012, .098, .0075, .01), headRing(-.018, .108, .0115, .014), headRing(-.036, .11, .0185, .018), headRing(-.044, .102, .013, .012)], byLod(7, 5, 4), {
      hi: true
    });
    mesh.inked = true;
    mesh.dye(scaleColor(skinColor, .94), outfitPatterns.skin);
    for (const item5 of [1, -1]) {
      mesh.blob(item5 * .083 * headWidthScale, -.01, -.004, .011, .03, .019, byLod(4, 2, 2), byLod(7, 4, 4));
    }
  }
  if (hasBeard) {
    const value17 = rng.chance(.55);
    const value18 = scaleColor(hairColor, 1.15);
    mesh.dye(value18, outfitPatterns.hair);
    if (value17) {
      mesh.loft([headRing(-.15, .032, .026 * jawWidthScale, .024), headRing(-.122, .026, .052 * jawWidthScale, .052), headRing(-.09, .017, .066 * jawWidthScale, .075), headRing(-.05, .01, .0755 * headWidthScale, .088, -.032), headRing(-.005, .004, .082 * headWidthScale, .07, -.045)], byLod(12, 8, 6), {
        lo: true,
        from: -1.75,
        to: 1.75
      });
    } else {
      if (lod < 2) {
        mesh.loft([headRing(-.136, .034, .018, .02), headRing(-.112, .029, .034, .042), headRing(-.092, .02, .036, .067)], 8, {
          lo: true,
          from: -1.1,
          to: 1.1
        });
      }
    }
  }
  const headgearCoversHair = headgear === "beanie" || headgear === "hood" || headgear === "scarf" || headgear === "bucket" || headgear === "cap" || headgear === "backcap" || headgear === "straw" || headgear === "durag";
  const addHairCap = (x, y = 0, z = hairColor, w = -.05) => {
    mesh.dye(z, outfitPatterns.hair).loft([headRing((w + .082) / 2, -.012, (.083 + x * .6) * headWidthScale, .096 + x * .6, (.082 - w) / 2), headRing(.078, -.006, (.079 + x) * headWidthScale, .094 + x, .012), headRing(.112 + x * .6 + y * .5, -.008, (.058 + x) * headWidthScale, .07 + x), headRing(.132 + x + y, -.009, (.026 + x * .5) * headWidthScale, .032 + x * .5)], headSegments, {
      hi: true
    });
  };
  const addHairStrand = (value45, value46, value47, value48, value49, value50 = byLod(5, 3, 3)) => {
    const sine = Math.sin(value45);
    const cosine = Math.cos(value45);
    mesh.tube([[sine * value46 * .86, value47 + .03, cosine * value46 - .01], [sine * value46 * 1.1, value47 - .02, cosine * value46 * 1.08 - .01], [sine * value46 * 1.16, (value47 + value48) / 2, cosine * value46 * 1.1 - .012], [sine * value46 * 1.08, value48, cosine * value46 * 1.02 - .01]], [value49, value49, value49, value49 * .62], value50);
  };
  const addBackHair = (first, second) => mesh.dye(hairColor, outfitPatterns.hair).loft([headRing(.06, -.012, .089 * headWidthScale, .103), headRing(-.04, -.02, .098 + second, .098 + second), headRing((first - .04) / 2, -.026, .104 + second, .09 + second), headRing(first, -.034, .094 + second * .5, .066 + second * .5)], byLod(11, 8, 5), {
    from: 1.05,
    to: Math.PI * 2 - 1.05,
    hi: false
  });
  mesh.dye(hairColor, outfitPatterns.hair);
  if (castRole === "granny" && !headgearCoversHair) {
    addHairCap(.012);
    mesh.dye(hairColor, outfitPatterns.hair);
    for (let index4 = 0; index4 < byLod(15, 9, 5); index4++) {
      const value19 = index4 * 2.4;
      const value20 = .02 + .105 * (index4 % 5 / 4);
      mesh.blob(Math.sin(value19) * (.088 - value20 * .3), value20, Math.cos(value19) * (.092 - value20 * .3) - .022, .03, .027, .03, 3, byLod(6, 5, 4));
    }
  } else if (headgearCoversHair) {
    if (headgear !== "hood" && headgear !== "scarf" && headgear !== "durag") {
      const value21 = isFemale && !isOlder && rng.chance(.7);
      if (value21 && rng.chance(.5)) {
        addBackHair(-.215, .004);
      } else if (value21 || rng.chance(.25)) {
        const value22 = byLod(11, 7, 4);
        for (let index5 = 0; index5 < value22; index5++) {
          addHairStrand(1.3 + index5 / (value22 - 1) * (Math.PI * 2 - 2.6), .088, .01, -.12 - .03 * (index5 % 3) - (value21 ? .08 : 0), byLod(.0145, .02, .028));
        }
      } else {
        mesh.loft([headRing(-.03, -.018, .085 * headWidthScale, .09), headRing(.045, -.01, .0865 * headWidthScale, .101)], headSegments, {
          from: 1.35,
          to: Math.PI * 2 - 1.35
        });
      }
    }
  } else {
    const value23 = isChild ? rng.pick(["afro", "puffs", "crop", "braids"]) : isOlder ? rng.pick(isFemale ? ["bob", "bun", "afro"] : ["bald", "crop", "afro", "bald"]) : isFemale ? rng.pick(["afro", "puffs", "braids", "locs", "bun", "tail", "long", "bob", "braids", "rows", "crop", "pink"]) : rng.pick(["fade", "afro", "crop", "flat", "locs", "rows", "bald", "hawk", "curls", "bun", "fade", "curls", "locs"]);
    if (value23 === "fade") {
      addHairCap(.004, 0, scaleColor(hairColor, 1.5), -.03);
      mesh.dye(hairColor, outfitPatterns.hair).loft([headRing(.07, -.006, .08 * headWidthScale, .094, .018), headRing(.12, -.008, .074 * headWidthScale, .086), headRing(.148, -.009, .056 * headWidthScale, .066)], headSegments, {
        hi: true
      });
    } else if (value23 === "flat") {
      addHairCap(.004, 0, scaleColor(hairColor, 1.5), -.03);
      mesh.dye(hairColor, outfitPatterns.hair).loft([headRing(.074, -.006, .078 * headWidthScale, .09, .01), headRing(.13, -.004, .083 * headWidthScale, .096), headRing(.196, -.002, .09 * headWidthScale, .103), headRing(.206, -.002, .084 * headWidthScale, .096)], headSegments, {
        hi: true,
        square: .72
      });
    } else if (value23 === "afro") {
      const value24 = .9 + rng.next() * .45;
      mesh.blob(0, .058, -.028, .14 * value24, .128 * value24, .13 * value24, byLod(9, 6, 4), byLod(14, 9, 7), .05);
    } else if (value23 === "crop") {
      addHairCap(.014, .004);
    } else if (value23 === "curls") {
      addHairCap(.004, 0, scaleColor(hairColor, 1.4), -.03);
      mesh.dye(hairColor, outfitPatterns.hair);
      for (let index6 = 0; index6 < byLod(17, 8, 4); index6++) {
        const value25 = index6 * 2.4;
        const value26 = Math.sqrt((index6 + .5) / byLod(17, 8, 4)) * .075;
        mesh.blob(Math.sin(value25) * value26, .122 - value26 * value26 * 5, Math.cos(value25) * value26 * 1.15 - .002, byLod(.027, .038, .05), byLod(.027, .036, .045), byLod(.027, .038, .05), byLod(3, 2, 2), byLod(6, 5, 4));
      }
    } else if (value23 === "hawk") {
      addHairCap(.003, 0, scaleColor(hairColor, 1.6), -.03);
      mesh.dye(hairColor, outfitPatterns.hair).loft([headRing(.06, -.01, .03, .1, .03), headRing(.13, -.012, .036, .1, .006), headRing(.188, -.016, .026, .088), headRing(.206, -.018, .012, .066)], byLod(10, 7, 5), {
        hi: true,
        bumps: (first, second) => 1 + (second > 1 ? .1 * Math.sin(first * 2.9) : 0)
      });
    } else if (value23 === "rows") {
      addHairCap(.007);
      mesh.dye(hairColor, outfitPatterns.hair);
      for (let index7 = 0; index7 < byLod(6, 4, 2); index7++) {
        const value27 = byLod(6, 4, 2);
        const value28 = (index7 / (value27 - 1) - .5) * 2;
        mesh.tube([[value28 * .05, .03, -.092], [value28 * .066, -.055, -.108], [value28 * .072, -.14, -.104], [value28 * .07, -.2, -.1]], [.014, .013, .012, .008], byLod(5, 4, 3));
      }
    } else if (value23 === "braids") {
      addHairCap(.012);
      mesh.dye(hairColor, outfitPatterns.hair);
      const value29 = byLod(13, 7, 5);
      for (let index8 = 0; index8 < value29; index8++) {
        addHairStrand(1.15 + index8 / (value29 - 1) * (Math.PI * 2 - 2.3), .09, .03, -.215 - .03 * (index8 % 3), byLod(.0125, .021, .026));
      }
      mesh.dye(accentColor);
      if (!lod) {
        for (let index9 = 0; index9 < value29; index9 += 3) {
          const value30 = 1.15 + index9 / (value29 - 1) * (Math.PI * 2 - 2.3);
          mesh.blob(Math.sin(value30) * .101, -.19, Math.cos(value30) * .096 - .01, .016, .014, .016, 2, 5);
        }
      }
    } else if (value23 === "locs") {
      addHairCap(.018, .01);
      mesh.dye(hairColor, outfitPatterns.hair);
      const value31 = byLod(15, 8, 5);
      for (let index10 = 0; index10 < value31; index10++) {
        const value32 = .75 + index10 / (value31 - 1) * (Math.PI * 2 - 1.5);
        const value33 = -.06 - .055 * (index10 * 7 % 3);
        addHairStrand(value32, .092 + .006 * (index10 % 2), .052, value33, byLod(.0165, .025, .03));
      }
      for (let index11 = 0; index11 < byLod(7, 4, 0); index11++) {
        const value34 = index11 * .9;
        mesh.tube([[Math.sin(value34) * .022, .136, Math.cos(value34) * .026 - .008], [Math.sin(value34) * .07, .168, Math.cos(value34) * .076 - .01], [Math.sin(value34) * .106, .118, Math.cos(value34) * .11 - .01]], [.017, .017, .011], byLod(5, 4, 3));
      }
    } else if (value23 === "bun") {
      addHairCap(.009);
      mesh.dye(hairColor, outfitPatterns.hair).blob(0, .158, -.03, .05, .044, .05, byLod(6, 4, 3), byLod(9, 6, 5), .06);
      mesh.dye(accentColor).loft([headRing(.12, -.022, .036, .036), headRing(.136, -.026, .036, .036)], byLod(8, 6, 4));
    } else if (value23 === "puffs") {
      addHairCap(.009);
      mesh.dye(hairColor, outfitPatterns.hair);
      for (const item6 of [1, -1]) {
        mesh.blob(item6 * .078, .128, -.02, .058, .056, .058, byLod(6, 4, 3), byLod(9, 6, 5), .07);
      }
    } else if (value23 === "tail") {
      addHairCap(.01);
      mesh.dye(hairColor, outfitPatterns.hair).tube([[0, .075, -.092], [0, .088, -.142], [0, .03, -.172], [0, -.08, -.168], [0, -.19, -.15]], [.024, .034, .038, .032, .012], byLod(8, 6, 4));
    } else if (value23 === "long") {
      addHairCap(.012);
      addBackHair(-.255, .006);
    } else if (value23 === "bob" || value23 === "pink") {
      const hairColor2 = hairColor;
      addHairCap(.016, .004, hairColor2);
      mesh.dye(hairColor2, outfitPatterns.hair);
      addBackHair(-.112, .014);
      if (value23 === "pink") {
        mesh.dye(accentColor, outfitPatterns.hair).loft([headRing(.05, .004, .096 * headWidthScale, .111, .04), headRing(.01, .002, .1 * headWidthScale, .109, .06)], byLod(8, 6, 4), {
          from: .3,
          to: 1.5
        });
      }
    }
  }
  const hatColor = rng.chance(.6) ? accentColor : varyColor(rng.pick(style.tops), rng);
  const brimSegments = byLod(9, 6, 4);
  const addHatCrown = (x, y, z) => mesh.loft([headRing(x, -.002, .09 * y, .106 * y), headRing(x + (z - x) * .45, -.003, .09 * y, .105 * y), headRing(x + (z - x) * .82, -.005, .072 * y, .085 * y), headRing(z, -.007, .034 * y, .04 * y)], headSegments, {
    hi: true
  });
  if (headgear === "cap" || headgear === "backcap") {
    const matches2 = headgear === "backcap";
    const value35 = matches2 ? Math.PI + (rng.chance(.4) ? .55 : 0) : rng.chance(.15) ? .9 : 0;
    mesh.dye(hatColor, outfitPatterns.plain);
    addHatCrown(.036, 1.05, .148);
    if (!matches2 && rng.chance(.5) && lod < 2) {
      mesh.dye(newColor("#ece7dc")).loft([headRing(.04, 0, .0975, .1145), headRing(.088, -.002, .0965, .1135), headRing(.124, -.004, .081, .0965), headRing(.13, -.004, .07, .084)], 6, {
        from: value35 - .72,
        to: value35 + .72
      });
    }
    mesh.dye(scaleColor(rng.chance(.4) ? contrastColor : hatColor, .8)).brim(.04, .086, .102, .082, value35 - 1.02, value35 + 1.02, brimSegments, matches2 ? .026 : .018);
  }
  if (headgear === "visor" || headgear === "headband") {
    mesh.dye(accentColor).loft([headRing(.034, 0, .0905 * headWidthScale, .1065), headRing(.066, 0, .09 * headWidthScale, .1055)], headSegments);
  }
  if (headgear === "visor") {
    mesh.brim(.04, .086, .102, .08, -1.02, 1.02, brimSegments, .018);
  }
  if (headgear === "beanie") {
    mesh.dye(hatColor, outfitPatterns.ribs).loft([headRing(.022, -.004, .0965, .111, 0, scaleColor(hatColor, .8)), headRing(.066, -.004, .0985, .113, 0, scaleColor(hatColor, .8)), headRing(.069, -.006, .0915, .106), headRing(.115, -.014, .08, .094), headRing(.158, -.026, .05, .06), headRing(.174, -.032, .022, .028)], headSegments, {
      hi: true
    });
    if (rng.chance(.3)) {
      mesh.dye(accentColor, outfitPatterns.hair).blob(0, .19, -.034, .034, .032, .034, byLod(5, 3, 2), byLod(8, 5, 4), .08);
    }
  }
  if (headgear === "bucket") {
    mesh.dye(hatColor, rng.chance(.3) ? outfitPatterns.camo : outfitPatterns.plain, contrastColor, 5);
    mesh.loft([headRing(.04, -.002, .096, .112), headRing(.112, -.004, .086, .1), headRing(.146, -.006, .078, .09), headRing(.154, -.006, .066, .077)], headSegments, {
      hi: true
    });
    mesh.brim(.044, .094, .11, .056, 0, Math.PI * 2, headSegments, .04);
  }
  if (headgear === "straw") {
    mesh.dye(newColor("#c9a55f"));
    addHatCrown(.04, 1.05, .158);
    mesh.dye(newColor("#d6b36c")).brim(.044, .092, .108, .112, 0, Math.PI * 2, headSegments, .012);
    mesh.dye(accentColor).loft([headRing(.044, 0, .0985, .115), headRing(.064, 0, .098, .114)], headSegments);
  }
  if (headgear === "durag") {
    mesh.dye(hatColor);
    addHatCrown(.022, 1.03, .14);
    mesh.loft([headRing(.018, -.082, .044, .03), headRing(-.06, -.11, .052, .018), headRing(-.15, -.112, .06, .012)], byLod(7, 5, 4));
    mesh.dye(scaleColor(hatColor, .75)).loft([headRing(.018, 0, .095, .111, .012), headRing(.034, 0, .0955, .1115, .012)], headSegments);
  }
  if (headgear === "hood") {
    addHairCap(.004);
    mesh.dye(garment === "hoodie" || garment === "puffer" ? topColor : scaleColor(topColor, .85)).loft([headRing(-.15, -.02, .1, .098), headRing(-.06, -.018, .104, .11), headRing(.03, -.014, .104, .119), headRing(.1, -.014, .088, .102), headRing(.15, -.022, .04, .048)], byLod(12, 9, 6), {
      hi: true,
      from: .62,
      to: Math.PI * 2 - .62
    });
  }
  if (headgear === "scarf") {
    mesh.dye(scaleColor(accentColor, .7));
    addHatCrown(.048, .98, .126);
    mesh.dye(accentColor, rng.chance(.3) ? outfitPatterns.stripes : outfitPatterns.plain, contrastColor).loft([headRing(-.19, -.004, .125, .108), headRing(-.108, .004, .086, .094), headRing(-.03, -.01, .096, .106), headRing(.06, -.01, .094, .11), headRing(.122, -.012, .058, .07)], byLod(12, 9, 6), {
      hi: true,
      from: .6,
      to: Math.PI * 2 - .6
    });
  }
  if (headgear === "headphones") {
    mesh.dye(accentColor);
    for (const item7 of [-1, 1]) {
      mesh.blob(item7 * .099, -.004, 0, .022, .04, .036, byLod(4, 3, 2), byLod(8, 6, 4));
    }
    const items3 = [];
    for (let index12 = 0; index12 <= byLod(8, 5, 3); index12++) {
      const value36 = -1.45 + index12 / byLod(8, 5, 3) * 2.9;
      items3.push([Math.sin(value36) * .106, .02 + Math.cos(value36) * .14, 0]);
    }
    mesh.dye(scaleColor(accentColor, .7)).tube(items3, [.012], byLod(5, 4, 3));
  }
  mesh.frame();
  const rightPropX = -shoulderOffset + .044;
  const phoneCaseColor = newColor("#17161c");
  if (spectator.act === idleActions.film || spectator.phone && lod < 2) {
    mesh.on(spectatorBones.phone).dye(phoneCaseColor).box(rightPropX, .752, 0, .082, .158, .014, 1);
    mesh.inked = false;
    mesh.dye(newColor("#9fc4e8"), outfitPatterns.screen).box(rightPropX, .752, .0075, .07, .14, .004, 1);
    mesh.inked = true;
  }
  if (spectator.act === idleActions.drink) {
    mesh.on(spectatorBones.propR).dye(rng.chance(.5) ? newColor("#d8432f") : accentColor, outfitPatterns.plain).loft([[rightPropX, .805, -.05, .029, .029, 1], [rightPropX, .805, .062, .039, .039, 1]], byLod(9, 6, 5), {
      deep: true,
      lo: true
    });
    mesh.dye(newColor("#ece7dc")).loft([[rightPropX, .805, .058, .042, .042, 1], [rightPropX, .805, .072, .04, .04, 1]], byLod(9, 6, 5), {
      deep: true,
      hi: true
    });
    if (lod < 2) {
      mesh.tube([[rightPropX, .805, .07], [rightPropX + .01, .8, .128]], [.006], 4, 1);
    }
  }
  if (spectator.act === idleActions.eat) {
    const value37 = shoulderOffset - .066;
    mesh.on(spectatorBones.propL).dye(newColor("#ece7dc"), outfitPatterns.plain).loft([[value37, .79, -.055, .044, .044, 1], [value37, .79, .07, .066, .066, 1, accentColor], [value37, .79, .074, .06, .06, 1, newColor("#e8b85a")]], byLod(8, 6, 4), {
      deep: true,
      lo: true,
      hi: true,
      square: .6
    });
    mesh.dye(newColor("#f0cf7a"));
    for (let index13 = 0; index13 < byLod(9, 5, 2); index13++) {
      const value38 = index13 * 2.4;
      const value39 = Math.sqrt(index13 / 9) * .055;
      mesh.blob(value37 + Math.sin(value38) * value39, .79 + Math.cos(value38) * value39, .08 + .012 * (index13 % 2), .019, .019, .017, 2, 5, .1, 1);
    }
  }
  if (spectator.act === idleActions.drum) {
    mesh.on(spectatorBones.hip).dye(newColor("#d9d4c8"), outfitPatterns.plain).loft([[0, .45, .44, .15, .15, 0], [0, .74, .44, .128, .128, 0], [0, .755, .44, .12, .12, 0]], byLod(14, 9, 6), {
      hi: true
    });
    mesh.dye(newColor("#b8322a")).box(0, .615, -.02, .36, .35, .34);
    mesh.dye(newColor("#c99a5a"));
    for (const item8 of [1, -1]) {
      mesh.on(item8 > 0 ? spectatorBones.propL : spectatorBones.propR).tube([[item8 * shoulderOffset - item8 * .03, .86, .01], [item8 * shoulderOffset - item8 * .03, .56, .03]], [.008, .007], 4, 1);
    }
  }
  if (spectator.act === idleActions.boombox) {
    const value40 = -shoulderOffset - .085;
    const value41 = 1.6;
    mesh.on(spectatorBones.torso).dye(newColor("#2a2830")).box(value40, value41, .03, .125, .225, .46, 1);
    mesh.dye(newColor("#b9b6b0")).box(value40, value41 + .075, .03, .135, .03, .42, 1);
    mesh.dye(accentColor).tube([[value40, value41 + .11, -.14], [value40, value41 + .165, -.12], [value40, value41 + .165, .18], [value40, value41 + .11, .2]], [.011], 5, 1);
    for (const item9 of [-.11, .17]) {
      for (const item10 of [-1, 1]) {
        for (const [item11, item12, item13] of [["#a9a6b0", .074, .066], ["#121118", .058, .069], ["#77747e", .022, .074]]) {
          mesh.inked = false;
          mesh.dye(newColor(item11)).tube([[value40 + item10 * .05, value41 - .025, item9], [value40 + item10 * item13, value41 - .025, item9]], [item12], byLod(12, 8, 6), 1);
          mesh.inked = true;
        }
      }
    }
  }
  if (spectator.cast === "baller") {
    mesh.on(spectatorBones.torso).dye(newColor("#c8622a"), outfitPatterns.stripes, newColor("#1d1210")).blob(-shoulderOffset - .135, 1, .06, .121, .121, .121, byLod(9, 6, 5), byLod(14, 9, 7), 0, .3);
  }
  if (spectator.cast === "rag" || spectator.cast === "granny") {
    const value42 = spectator.cast === "granny" ? newColor("#f0ece2") : accentColor;
    mesh.on(spectatorBones.rag).dye(value42, outfitPatterns.plain);
    mesh.inked = false;
    const value43 = mesh.n;
    for (let index14 = 0; index14 <= 7; index14++) {
      for (const item14 of [1, -1]) {
        mesh.v(-shoulderOffset, spectatorJoints.palm, 0, item14, 0, 0, (index14 + .1) / 7.1, index14 % 2 ? scaleColor(value42, .9) : value42);
      }
    }
    for (let index15 = 0; index15 < 7; index15++) {
      const value44 = value43 + index15 * 2;
      mesh.tri(value44, value44 + 1, value44 + 3);
      mesh.tri(value44, value44 + 3, value44 + 2);
      mesh.tri(value44, value44 + 3, value44 + 1);
      mesh.tri(value44, value44 + 2, value44 + 3);
    }
    mesh.inked = true;
  }
}
const standingGestures = [["hang", "hang"], ["hang", "hang"], ["pocket", "pocket"], ["belly", "belly"], ["over", "under"], ["over", "under"], ["hip", "hip"], ["hang", "hip"], ["pocket", "hang"], ["elbow", "chin"], ["back", "back"]];
const seatedGestures = [["knee", "knee"], ["knee", "knee"], ["lap", "lap"], ["knee", "chin"], ["over", "under"]];
const danglingGestures = [["edge", "edge"], ["lap", "lap"], ["knee", "knee"], ["edge", "knee"]];
const featuredSpectators = {
  granny: {
    act: idleActions.scold,
    hold: 0,
    gesture: cheerGestures.rag,
    rest: ["hip", "chin"],
    temper: .26
  },
  parent: {
    act: idleActions.carry,
    hold: 2,
    gesture: cheerGestures.up,
    rest: ["ankle", "ankle"],
    temper: .3
  },
  rider: {
    act: idleActions.watch,
    hold: 0,
    gesture: cheerGestures.up,
    rest: ["head", "head"],
    temper: .3
  },
  filmer: {
    act: idleActions.film,
    hold: 1,
    gesture: cheerGestures.pump,
    rest: ["hang", "film"],
    temper: .45
  },
  dancer: {
    act: idleActions.dance,
    hold: 0,
    gesture: cheerGestures.roof,
    temper: .35
  },
  eater: {
    act: idleActions.eat,
    hold: 2,
    gesture: cheerGestures.up,
    rest: ["box", "box"],
    temper: .6
  },
  boombox: {
    act: idleActions.boombox,
    hold: 1,
    gesture: cheerGestures.pump,
    rest: ["pocket", "boom"],
    temper: .4
  },
  baller: {
    act: idleActions.nod,
    hold: 1,
    gesture: cheerGestures.pump,
    rest: ["hang", "ball"],
    temper: .4
  },
  drummer: {
    act: idleActions.drum,
    hold: 2,
    gesture: cheerGestures.up,
    rest: ["stick", "stick"],
    temper: 9
  },
  rag: {
    act: idleActions.nod,
    hold: 0,
    gesture: cheerGestures.rag,
    temper: .22
  },
  climber: {
    act: idleActions.watch,
    hold: 2,
    gesture: cheerGestures.up,
    temper: .3
  }
};
const courtsideCast = [["granny", -1.9], ["parent", 2.3], ["filmer", .5], ["dancer", -4.4], ["rag", 5], ["eater", -6.4], ["boombox", 7], ["filmer", -8.4], ["baller", 8.9], ["rag", -10.4], ["filmer", 10.8]];
const cubeNormals = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// Select near detail in the main pass only when the absolute camera coordinates are below 15 on X and 11.5 on Z.
const nearCamera = position => Math.abs(position.x) < 15 && Math.abs(position.z) < 11.5;
const crowdPan = x => Math.max(-1, Math.min(1, x / 8)) * .13;
// Use 4.2 seconds for dunks above tier four and 60 seconds for wins as the delay before each runner turns back, measured at match pace.
const rushDuration = {
  dunk: 4.2,
  win: 60
};
const reactionTailSeconds = 2.6;
// Seed placement and mesh variation separately by court ID, bake light into spectator rows, then update reaction uniforms without drawing from simulation randomness.
class SpectatorCrowd {
  constructor(court, spec) {
    this.c = court;
    this.spec = spec;
    this.place();
    this.stage();
  }
  folk = [];
  boxes = [];
  wave = {
    value: Array.from({
      length: maxCrowdWaves
    }, () => new Vector4(0, 0, 99, 0))
  };
  roar = {
    value: new Vector4(.2, 0, 0, -1)
  };
  eye = {
    value: new Vector4(0, 1.5, 0, rushDuration.dunk)
  };
  sway = {
    value: new Vector2()
  };
  flash = {
    value: 0
  };
  kept = {
    wave: Array.from({
      length: maxCrowdWaves
    }, () => new Vector4(0, 0, 99, 0)),
    since: -1,
    stay: 0
  };
  was = new Vector2();
  tex = null;
  next = 0;
  sets = [];
  get count() {
    return this.folk.length;
  }
  place() {
    const {
      spec: crowdSpec,
      c: court
    } = this;
    const layoutRng = new SeededRandom(`crowd:${court.id}`);
    const facingDirection = new Vector3();
    for (const zone of crowdSpec.zones) {
      const value4 = zone.b[0] - zone.a[0];
      const value5 = zone.b[2] - zone.a[2];
      const value6 = Math.hypot(value4, value5) || 1;
      const value7 = zone.look ?? [0, 0, 0];
      let ratio = -value5 / value6;
      let ratio2 = value4 / value6;
      const value8 = (zone.a[0] + zone.b[0]) / 2 - value7[0];
      const value9 = (zone.a[2] + zone.b[2]) / 2 - value7[2];
      if (ratio * value8 + ratio2 * value9 < 0) {
        ratio = -ratio;
        ratio2 = -ratio2;
      }
      const ratio3 = (zone.spacing ?? .6) / Math.sqrt(.45 + .55 * court.quality.density);
      const value10 = zone.rows ?? 1;
      const maxValue = Math.max(1, Math.floor(value6 / ratio3));
      const crowdPose = crowdPoses[zone.kind];
      for (let index6 = 0; index6 < value10; index6++) {
        for (let index7 = 0; index7 < maxValue; index7++) {
          if (!layoutRng.chance((zone.fill ?? .92) * (.7 + .3 * court.quality.density))) {
            continue;
          }
          const ratio4 = (index7 + .5 + index6 % 2 * .5 + (layoutRng.next() - .5) * .45) / maxValue;
          if (ratio4 > 1.02) {
            continue;
          }
          const value11 = index6 * (zone.rowGap ?? .75) + (zone.kind === "stand" ? (layoutRng.next() - .3) * .3 : 0);
          const value12 = zone.a[0] + value4 * ratio4 + ratio * value11;
          const value13 = zone.a[2] + value5 * ratio4 + ratio2 * value11;
          facingDirection.set(value7[0] * .5 + value12 * .35 - value12, 0, value7[2] * .5 + value13 * .15 - value13);
          const value14 = crowdSpec.signs?.length && crowdPose === crowdPoses.stand && index6 < 2 && layoutRng.chance(.07) ? layoutRng.int(crowdSpec.signs.length) : -1;
          this.folk.push(this.extra(layoutRng.fork(`${this.folk.length}`), value12, zone.a[1] + (zone.b[1] - zone.a[1]) * ratio4 + index6 * (zone.rise ?? 0), value13, Math.atan2(facingDirection.x, facingDirection.z), crowdPose, index6, zone, value14));
        }
      }
      const value15 = (value10 - 1) * (zone.rowGap ?? .75) + .35;
      for (let index8 = 0; index8 <= 24; index8++) {
        const ratio5 = index8 / 24;
        const value16 = zone.a[0] + value4 * ratio5;
        const value17 = zone.a[2] + value5 * ratio5;
        const value18 = zone.a[1] + (zone.b[1] - zone.a[1]) * ratio5;
        this.boxes.push([[Math.min(value16, value16 + ratio * value15) - .2, value18 + .1, Math.min(value17, value17 + ratio2 * value15) - .15], [Math.max(value16, value16 + ratio * value15) + .2, value18 + 1, Math.max(value17, value17 + ratio2 * value15) + .15]]);
      }
    }
    this.act(layoutRng);
    if (crowdSpec.rush) {
      this.ready(layoutRng, crowdSpec.rush);
    }
  }
  extra(rng, x, y, z, yaw, pose, row, zone, sign) {
    const {
      spec: crowdSpec,
      c: court
    } = this;
    const side = z < -8 ? 0 : z > 8 ? 3 : x > 0 ? 1 : 2;
    const isChild = pose !== crowdPoses.lean && rng.chance(crowdSpec.kids ?? .06);
    const isFemale = rng.chance(.46);
    const heaviness = Math.max(0, rng.gauss() * .5 + .15);
    const isOlder = !isChild && rng.chance(.09);
    const activity = sign >= 0 ? idleActions.watch : pose === crowdPoses.stand ? rng.pick([idleActions.watch, idleActions.watch, idleActions.watch, idleActions.watch, idleActions.nod, idleActions.nod, idleActions.nod, idleActions.dance, idleActions.film, idleActions.drink, idleActions.chat, idleActions.chat]) : pose === crowdPoses.seat ? rng.pick([idleActions.watch, idleActions.watch, idleActions.watch, idleActions.nod, idleActions.nod, idleActions.drink, idleActions.film]) : rng.pick([idleActions.watch, idleActions.watch, idleActions.nod]);
    const restArmKeys = pose === crowdPoses.lean ? ["rail", "rail"] : pose === crowdPoses.dangle ? rng.pick(danglingGestures) : pose === crowdPoses.seat ? rng.pick(seatedGestures) : rng.pick(standingGestures);
    const occupiedHands = activity === idleActions.film || activity === idleActions.drink ? 1 : 0;
    const baseLod = zone?.detail ?? (side === 3 ? 2 : 0);
    const handJitter = () => rng.gauss() * .012;
    const armPoseKeys = [restArmKeys[0], activity === idleActions.film ? "film" : activity === idleActions.drink ? "cup" : restArmKeys[1]];
    return {
      x,
      y,
      z,
      yaw: yaw + rng.gauss() * .16,
      row,
      side,
      lod: Math.min(2, baseLod + row + (court.quality.detail < 2 ? 1 : 0)),
      scale: isChild ? rng.range(.66, .8) : (isFemale ? .955 : 1.005) + rng.gauss() * .045,
      phase: rng.next(),
      threshold: .16 + Math.pow(rng.next(), .8) * .62,
      pose,
      shoulder: (isFemale ? .153 : .177) * (1 + .09 * heaviness + .03 * rng.gauss()) * (isChild ? .9 : 1),
      heavy: isChild ? heaviness * .5 : heaviness,
      fem: isFemale,
      old: isOlder,
      kid: isChild,
      arms: armPoseKeys.flatMap(value4 => restingHands[value4].map((item, index6) => index6 < 3 ? item + handJitter() : item)),
      act: activity,
      gesture: sign >= 0 ? cheerGestures.sign : rng.pick([cheerGestures.clap, cheerGestures.clap, cheerGestures.clap, cheerGestures.pump, cheerGestures.pump, cheerGestures.up, cheerGestures.up, cheerGestures.wave, cheerGestures.point, cheerGestures.shout, cheerGestures.roof]),
      hold: occupiedHands,
      lean: pose === crowdPoses.lean ? .42 : pose === crowdPoses.stand ? Math.max(-.05, rng.gauss() * .04) : .06 + rng.gauss() * .06,
      shift: pose === crowdPoses.stand ? rng.sign() * rng.range(.2, 1) : 0,
      phone: activity === idleActions.film || sign < 0 && !occupiedHands && rng.chance(crowdSpec.phones ?? .55),
      sign,
      team: zone?.team,
      dash: [0, 0, 0, 0]
    };
  }
  act(rng) {
    const {
      folk: spectators,
      spec: crowdSpec
    } = this;
    const frontRowCandidates = spectators.filter(point => point.side === 0 && point.row === 0 && (point.pose === crowdPoses.stand || point.pose === crowdPoses.lean) && point.sign < 0 && point.y < 2.5 && point.z > -12.5);
    const mirrorSign = rng.sign();
    const assignRole = (point, cast) => {
      const {
        act,
        hold,
        gesture,
        rest,
        temper: threshold
      } = featuredSpectators[cast];
      Object.assign(point, {
        cast,
        act,
        hold,
        gesture,
        threshold,
        kid: false,
        phone: cast === "filmer",
        lean: .02,
        pose: cast === "drummer" ? crowdPoses.seat : cast === "climber" ? crowdPoses.cling : crowdPoses.stand
      });
      if (rest) {
        point.arms = rest.flatMap(value5 => [...restingHands[value5]]);
      }
      if (cast === "granny") {
        Object.assign(point, {
          fem: true,
          old: true,
          scale: .875,
          heavy: .7,
          shoulder: .164,
          lean: .1,
          shift: .3
        });
      }
      if (cast === "parent") {
        Object.assign(point, {
          old: false,
          fem: false,
          scale: 1.03,
          shoulder: .188,
          shift: 0
        });
        spectators.push({
          ...point,
          cast: "rider",
          scale: .7,
          x: point.x - Math.sin(point.yaw) * .045,
          y: point.y + 1.475 * point.scale,
          z: point.z - Math.cos(point.yaw) * .045,
          pose: crowdPoses.shoulders,
          kid: true,
          fem: rng.chance(.5),
          heavy: .1,
          shoulder: .142,
          act: featuredSpectators.rider.act,
          hold: 0,
          gesture: featuredSpectators.rider.gesture,
          lean: .06,
          arms: featuredSpectators.rider.rest.flatMap(value5 => [...restingHands[value5]])
        });
      }
    };
    for (const [item, item2] of courtsideCast) {
      const apply = point => Math.abs(point.x - item2 * mirrorSign) - point.z * .6;
      let result = null;
      for (const frontRowCandidate of frontRowCandidates) {
        if (!frontRowCandidate.cast && (!result || apply(frontRowCandidate) < apply(result))) {
          result = frontRowCandidate;
        }
      }
      if (result && Math.abs(result.x - item2 * mirrorSign) < (item === "granny" || item === "parent" ? 6 : 1.3)) {
        assignRole(result, item);
      }
    }
    for (const {
      who,
      at,
      look: item3 = [0, 0, 0]
    } of crowdSpec.cast ?? []) {
      const value4 = this.extra(rng.fork(`${who}${at[0]}`), at[0], at[1], at[2], Math.atan2(item3[0] - at[0], item3[2] - at[2]), crowdPoses.stand, 0, null, -1);
      spectators.push(value4);
      assignRole(value4, who);
    }
  }
  ready(layoutRng, {
    wall: wallZ,
    high: wallHeight
  }) {
    const canRush = value4 => value4.pose !== crowdPoses.cling && value4.hold < 2 && !value4.kid && value4.sign < 0 && !this.spec.cast?.some(({
      who: value5,
      at: value6
    }) => value5 === "climber" && Math.abs(value6[0] - value4.x) < .6);
    const candidates = this.folk.filter(point => point.side === 0 && point.row === 0 && point.z < wallZ && point.z > wallZ - 2 && Math.abs(point.x) < 12 && canRush(point)).sort((left, right) => Math.abs(left.x) - Math.abs(right.x)).slice(0, 24).sort((left, right) => left.x - right.x);
    const runnerLimit = Math.min(candidates.length, 12);
    const runners = new Set(candidates.filter(item => item.cast === "granny"));
    for (let index6 = 0; index6 < runnerLimit && runners.size < runnerLimit; index6++) {
      runners.add(candidates[Math.floor((index6 + .5) / runnerLimit * candidates.length)]);
    }
    for (const runner of runners) {
      runner.dash = [wallZ - runner.z, -layoutRng.range(7.7, 8.05) - runner.z, layoutRng.range(0, .55), typeof wallHeight == "number" ? wallHeight : wallHeight(runner.x)];
    }
  }
  occlude(grid) {
    for (const [boxe, boxe2] of this.boxes) {
      grid.addBox(boxe, boxe2);
    }
  }
  stage() {
    const {
      c: court,
      spec: crowdSpec,
      folk: spectators
    } = this;
    const count = spectators.length;
    if (!count) {
      return;
    }
    const textureData = new Float32Array(count * texelsPerSpectator * 4);
    spectators.forEach((point, index6) => {
      const apply2 = (first, second) => textureData.set(second, (index6 * texelsPerSpectator + first) * 4);
      apply2(spectatorChannels.place, [point.x, point.y, point.z, point.yaw]);
      apply2(spectatorChannels.self, [point.scale, point.phase, point.threshold, point.pose]);
      apply2(spectatorChannels.handL, point.arms);
      apply2(spectatorChannels.lamp, [0, 0, 0, point.row]);
      apply2(spectatorChannels.does, [point.gesture + 16 * point.hold + (point.phone ? .5 : 0), point.lean, point.shift, point.act]);
      apply2(spectatorChannels.lampDir, [0, 1, 0, point.shoulder]);
      apply2(spectatorChannels.dash, point.dash);
    });
    this.tex = new DataTexture(textureData, texelsPerSpectator, count, RGBAFormat, FloatType);
    this.tex.needsUpdate = true;
    const uniforms = {
      tFolk: {
        value: this.tex
      },
      uRoar: this.roar,
      uWave: this.wave,
      uEye: this.eye,
      uSway: this.sway,
      uLightsOut: sharedSceneUniforms.uLightsOut
    };
    const bodyMaterial = this.bodyMaterial(uniforms);
    const outlineMaterial = court.quality.detail ? this.inkMaterial(uniforms) : null;
    const boundsPoint = new Vector3();
    for (let side = 0; side < 4; side++) {
      const box3 = new Box3();
      for (const spectator of spectators) {
        if (spectator.side === side) {
          box3.expandByPoint(boundsPoint.set(spectator.x - .9, spectator.y - 1, spectator.z - .9)).expandByPoint(boundsPoint.set(spectator.x + .9, Math.max(spectator.y, spectator.dash[3]) + 2.9, spectator.z + .9 + spectator.dash[1]));
        }
      }
      if (box3.isEmpty()) {
        continue;
      }
      const value4 = side < 3 && court.quality.detail > 1;
      for (const near of value4 ? [false, true] : [false]) {
        const body = new BufferGeometry();
        const lines = outlineMaterial && new BufferGeometry();
        this.sets.push({
          side,
          near,
          body,
          lines
        });
        const apply = (x, y, z) => {
          for (const item of ["position", "normal"]) {
            x.setAttribute(item, new BufferAttribute(new Float32Array(3), 3));
          }
          x.boundingBox = box3;
          x.boundingSphere = box3.getBoundingSphere(new Sphere());
          const mesh = new Mesh(x, y);
          mesh.name = `${z}:${side}${near ? ":near" : ""}`;
          mesh.receiveShadow = false;
          mesh.matrixAutoUpdate = false;
          mesh.userData.cullBox = box3;
          court.add(mesh, {
            reflect: y === bodyMaterial,
            when: value4 ? (first, second) => near === (!second && nearCamera(first)) : undefined
          });
        };
        apply(body, bodyMaterial, "crowd");
        if (lines) {
          apply(lines, outlineMaterial, "crowd-ink");
        }
      }
    }
    this.lights(uniforms);
    if (crowdSpec.rush) {
      this.spots(uniforms, crowdSpec.rush.wall);
    }
    if (crowdSpec.signs?.length) {
      this.cards(uniforms);
    }
  }
  finish(grid) {
    if (!this.tex) {
      return;
    }
    const textureData = this.tex.image.data;
    const omnidirectionalSample = [0, 0, 0];
    const directionalSample = [0, 0, 0];
    const appearanceRng = new SeededRandom(`folk:${this.c.id}`);
    this.folk.forEach((point, index6) => {
      omnidirectionalSample[0] = omnidirectionalSample[1] = omnidirectionalSample[2] = 0;
      const value4 = point.y + 1.5 * point.scale;
      grid.light(point.x, value4, point.z, 0, 1, 0, true, omnidirectionalSample);
      let result = 0;
      let result2 = .02;
      let result3 = 0;
      for (const [cubeNormal, cubeNormal2, cubeNormal3] of cubeNormals) {
        directionalSample[0] = directionalSample[1] = directionalSample[2] = 0;
        grid.light(point.x, value4, point.z, cubeNormal, cubeNormal2, cubeNormal3, false, directionalSample);
        const value5 = directionalSample[0] * .3 + directionalSample[1] * .6 + directionalSample[2] * .1;
        result += cubeNormal * value5;
        result2 += cubeNormal2 * value5;
        result3 += cubeNormal3 * value5;
      }
      const distance = Math.hypot(result, result2, result3);
      const value6 = index6 * texelsPerSpectator * 4;
      textureData.set(omnidirectionalSample, value6 + spectatorChannels.lamp * 4);
      textureData.set([result / distance, result2 / distance, result3 / distance], value6 + spectatorChannels.lampDir * 4);
    });
    this.tex.needsUpdate = true;
    for (const {
      side,
      near,
      body,
      lines
    } of this.sets) {
      const spectatorGeometry = new SpectatorGeometry();
      this.folk.forEach((item3, index6) => {
        if (item3.side === side) {
          buildSpectator(spectatorGeometry, index6, near ? item3 : {
            ...item3,
            lod: Math.max(item3.lod, item3.row ? 2 : 1)
          }, this.spec, appearanceRng.fork(`p${index6}`));
        }
      });
      const apply = (values, second) => new BufferAttribute(spectatorGeometry.n < 65536 ? new Uint16Array(values.subarray(0, second)) : values.slice(0, second), 1);
      body.setAttribute("position", new BufferAttribute(spectatorGeometry.pos.slice(0, spectatorGeometry.n * 3), 3));
      body.setAttribute("normal", new InterleavedBufferAttribute(new InterleavedBuffer(spectatorGeometry.nrm.slice(0, spectatorGeometry.n * 4), 4), 3, 0, true));
      body.setAttribute("aRig", new BufferAttribute(spectatorGeometry.rig.slice(0, spectatorGeometry.n * 2), 2, true));
      if (lines) {
        for (const [item, item2] of Object.entries(body.attributes)) {
          lines.setAttribute(item, item2);
        }
        lines.setIndex(apply(spectatorGeometry.ink, spectatorGeometry.nk));
      }
      body.setAttribute("aTone", new BufferAttribute(spectatorGeometry.col.slice(0, spectatorGeometry.n * 4), 4, true));
      body.setAttribute("aMark", new BufferAttribute(spectatorGeometry.mark.slice(0, spectatorGeometry.n * 4), 4, true));
      body.setIndex(apply(spectatorGeometry.idx, spectatorGeometry.ni));
    }
    this.sets.length = 0;
  }
  bodyMaterial(uniforms) {
    const crowdSpec = this.spec;
    const rimColor = newColor(crowdSpec.rim?.color ?? "#ffb877").multiplyScalar((crowdSpec.rim?.amount ?? .25) * 1.5);
    return modifyShader(new MeshToonMaterial({
      color: "#ffffff"
    }), "folk", material => {
      Object.assign(material.uniforms, uniforms, {
        uFolkK: {
          value: new Vector4(rimColor.r, rimColor.g, rimColor.b, crowdSpec.level ?? .85)
        },
        uLightsColor: sharedSceneUniforms.uLightsColor,
        uPx: sharedSceneUniforms.uPx
      });
      material.vertexShader = material.vertexShader.replace(...appendChunk("common", `
          uniform vec3 uLightsColor; attribute vec4 aTone, aMark; attribute vec2 aRig; varying vec3 vTone, vBind, vLampF; flat varying vec3 vLampD; flat varying vec4 vFace; flat varying vec4 vMark; flat varying float vPat;
          ${crowdVertexGLSL}`)).replace("#include <beginnormal_vertex>", `
          vec3 kP = position, objectNormal = normal; float fRig = floor( aRig.x * 65535.0 + 0.5 ), fBone = floor( fRig / 256.0 ); int fId = int( aRig.y * 65535.0 + 0.5 );
          folk( kP, objectNormal, fBone, ( fRig - fBone * 256.0 ) / 255.0, fId );
          vTone = aTone.rgb * aTone.rgb; vPat = floor( aTone.a * 255.0 + 0.5 ); vMark = vec4( aMark.rgb * aMark.rgb, aMark.a ); vBind = position; vFace = gFace; vLampD = gLampDir;
          float fLo = clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, kP.x ), 0.0, 1.0 );
          // Packed rows shade each other's legs.
          vLampF = gLamp.rgb * ( 1.0 - 0.97 * fLo ) * mix( gLamp.w > 0.5 ? 0.34 : 0.62, 1.0, smoothstep( 0.1, 1.35, position.y ) );
          // In LIGHTS OUT whoever stands at the line has its light on him.
          gLine *= uLightsOut; vLampF += ( uLightsColor * 0.45 + 0.09 ) * gLine; vLampD = mix( vLampD, vec3( 0.0, -0.42, 0.91 ), gLine );`).replace("#include <begin_vertex>", "vec3 transformed = kP;");
      material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", crowdFragmentGLSL)).replace("#include <gradientmap_pars_fragment>", toonIrradianceGLSL).replace(...appendChunk("color_fragment", crowdPaintGLSL)).replace(...appendChunk("emissivemap_fragment", crowdRimLightGLSL)).replace("#include <opaque_fragment>", `${crowdOutlineGLSL}
#include <opaque_fragment>`);
    });
  }
  inkMaterial(uniforms) {
    return modifyShader(new MeshBasicMaterial({
      color: "#0b0a12",
      side: BackSide
    }), "folk-ink", material => {
      Object.assign(material.uniforms, uniforms, {
        uResolution: sharedSceneUniforms.uResolution,
        uPx: sharedSceneUniforms.uPx
      });
      material.vertexShader = material.vertexShader.replace(...appendChunk("common", `attribute vec2 aRig; uniform vec2 uResolution; uniform float uPx;
${crowdVertexGLSL}`)).replace("#include <begin_vertex>", `
          vec3 transformed = position, objectNormal = normal; float fRig = floor( aRig.x * 65535.0 + 0.5 ), fBone = floor( fRig / 256.0 );
          folk( transformed, objectNormal, fBone, ( fRig - fBone * 256.0 ) / 255.0, int( aRig.y * 65535.0 + 0.5 ) );`).replace(...appendChunk("project_vertex", crowdInkGLSL));
    });
  }
  squares(includeSpectator) {
    const positions = [];
    const indices = [];
    this.folk.forEach((item, index6) => {
      if (!includeSpectator(item)) {
        return;
      }
      const ratio = positions.length / 3;
      positions.push(-1, -1, index6, 1, -1, index6, 1, 1, index6, -1, 1, index6);
      indices.push(ratio, ratio + 1, ratio + 2, ratio, ratio + 2, ratio + 3);
    });
    if (positions.length) {
      return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3)).setIndex(indices);
    }
    return null;
  }
  spots(uniforms, wallZ) {
    const shadowGeometry = this.squares(value4 => value4.dash[1] > 0);
    if (!shadowGeometry) {
      return;
    }
    const shadowMesh = new Mesh(shadowGeometry, new ShaderMaterial({
      name: "spots",
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...uniforms,
        uWall: {
          value: wallZ
        }
      },
      side: DoubleSide,
      vertexShader: `
        varying vec3 vQ; ${crowdVertexGLSL} uniform float uWall;
        void main() {
          vec3 p = vec3( 0.0 ), n = vec3( 0.0, 1.0, 0.0 ); folk( p, n, 0.0, 0.0, int( position.z + 0.5 ) );
          float up = max( 0.0, p.y ); vQ = vec3( position.xy, 0.62 * smoothstep( uWall, uWall + 0.25, p.z ) * ( 1.0 - smoothstep( 0.0, 2.2, up ) ) );
          gl_Position = projectionMatrix * viewMatrix * vec4( p.x + position.x * ( 0.40 + 0.12 * up ), 0.02, p.z + position.y * ( 0.27 + 0.1 * up ), 1.0 );
        }`,
      fragmentShader: `
        varying vec3 vQ; void main() { float d = 1.0 - dot( vQ.xy, vQ.xy ); if ( d <= 0.0 ) discard; gl_FragColor = vec4( 0.012, 0.010, 0.025, vQ.z * d * min( 1.0, d * 2.0 ) ); }`
    }));
    shadowMesh.name = "spots";
    shadowMesh.renderOrder = 1;
    this.c.add(shadowMesh, {
      reflect: false,
      box: new Box3(new Vector3(-13, 0, wallZ), new Vector3(13, .1, -7)),
      when: () => this.roar.value.w >= 0
    });
  }
  lights(uniforms) {
    const phoneGeometry = this.squares(value4 => value4.phone);
    if (!phoneGeometry) {
      return;
    }
    const phoneMaterial = new ShaderMaterial({
      name: "phones",
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        ...uniforms,
        uFlashK: this.flash,
        uTime: sharedSceneUniforms.uTime
      },
      vertexShader: `
        varying vec3 vQ; ${latticeNoiseGLSL} ${crowdVertexGLSL} uniform float uFlashK, uTime;
        void main() {
          int id = int( position.z + 0.5 ); vec3 p = vec3( 0.044 - fRow( ${spectatorChannels.lampDir}, id ).w, 0.76, -0.01 ), n = vec3( 0.0, 0.0, 1.0 ); folk( p, n, 14.0, 1.0, id );
          float ph = fRow( ${spectatorChannels.self}, id ).y, tw = 0.75 + 0.25 * sin( uTime * 2.0 + ph * 60.0 );
          // Nobody's flash goes off more than once in a second and a half.
          float slot = uTime * 0.65 + ph * 9.0, pop = step( fract( slot ), 0.05 ) * step( 0.45, kHash( vec2( floor( slot ), ph * 77.0 ) ) ) * uFlashK * step( 0.5, gFace.x );
          float k = smoothstep( 0.2 + ph * 0.5, 0.5 + ph * 0.5, uLightsOut ) * tw + pop * 2.6;
          vec4 v = viewMatrix * vec4( p, 1.0 ); v.xy += position.xy * ( k > 0.0 ? 0.16 + 0.16 * k : 0.0 ); v.z += 0.25;
          vQ = vec3( position.xy, k ); gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        varying vec3 vQ; void main() {
          float d = length( vQ.xy ); if ( d > 1.0 || vQ.z <= 0.0 ) discard;
          float core = smoothstep( 0.17, 0.07, d ), halo = pow( 1.0 - d, 3.2 ), star = max( 0.0, 1.0 - abs( vQ.x * vQ.y ) * 90.0 ) * pow( 1.0 - d, 2.0 ) * 0.35;
          gl_FragColor = vec4( vec3( 0.86, 0.93, 1.0 ) * ( core * 7.0 + halo * 0.75 + star ) * vQ.z, 1.0 );
        }`
    });
    const phoneMesh = new Mesh(phoneGeometry, phoneMaterial);
    phoneMesh.name = "phones";
    phoneMesh.frustumCulled = false;
    phoneMesh.renderOrder = 20;
    this.c.add(phoneMesh);
  }
  cards(uniforms) {
    const signTexts = this.spec.signs;
    const signAtlas = makeCanvasTexture(...signAtlasSize(signTexts.length), value4 => paintCrowdSigns(value4, signTexts, "signs"));
    const signHolders = [];
    this.folk.forEach((item, index6) => {
      if (item.sign >= 0) {
        signHolders.push([index6, item.sign]);
      }
    });
    if (!signHolders.length) {
      signAtlas.dispose();
      return;
    }
    this.c.own(signAtlas);
    const positions = new Float32Array(signHolders.length * 12);
    const uvs = new Float32Array(signHolders.length * 8);
    const indices = new Uint16Array(signHolders.length * 6);
    signHolders.forEach(([item, item2], index6) => {
      const [value4, value5, value6, value7] = signUV(item2, signTexts.length);
      [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([item3, item4], index7) => {
        positions.set([item3 * .4, 1.98 + item4 * .56, item], (index6 * 4 + index7) * 3);
        uvs.set([value4 + (item3 * .5 + .5) * value6, value5 + item4 * value7], (index6 * 4 + index7) * 2);
      });
      indices.set([index6 * 4, index6 * 4 + 1, index6 * 4 + 2, index6 * 4, index6 * 4 + 2, index6 * 4 + 3], index6 * 6);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(signHolders.length * 12).fill(1), 3));
    geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
    geometry.setIndex(new BufferAttribute(indices, 1));
    const material = modifyShader(new MeshLambertMaterial({
      map: signAtlas,
      side: DoubleSide
    }), "cards", material2 => {
      Object.assign(material2.uniforms, uniforms);
      material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", `varying vec3 vLampF; ${crowdVertexGLSL}`)).replace("#include <beginnormal_vertex>", `
          int fId = int( position.z + 0.5 ); vec3 kP = vec3( position.xy, 0.13 ), objectNormal = vec3( 0.0, 0.0, 1.0 ); folk( kP, objectNormal, 1.0, 1.0, fId );
          kP.y += exp( -fract( uRoar.y * 4.0 ) * 4.0 ) * 0.05 * gFace.x; vLampF = gLamp.rgb * ( 1.0 - 0.97 * uLightsOut );`).replace("#include <begin_vertex>", "vec3 transformed = kP;");
      material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", "varying vec3 vLampF;")).replace(...appendChunk("emissivemap_fragment", "totalEmissiveRadiance += diffuseColor.rgb * vLampF * 0.75;"));
    });
    const signMesh = new Mesh(geometry, material);
    signMesh.name = "signs";
    signMesh.userData.held = {
      own: signTexts,
      cards: signHolders.map(([, item]) => item)
    };
    signMesh.frustumCulled = false;
    this.c.add(signMesh);
  }
  burst(x, z, intensity, reaction = crowdReactions.cheer, delay = 0) {
    this.wave.value[this.next].set(x, z, -delay, intensity + 10 * reaction);
    this.next = (this.next + 1) % maxCrowdWaves;
  }
  rush(seconds) {
    const roar = this.roar.value;
    const eye = this.eye.value;
    const returnElapsedSeconds = roar.w - eye.w;
    roar.w = roar.w < 0 ? 0 : returnElapsedSeconds > 0 ? Math.max(0, reactionTailSeconds - returnElapsedSeconds) : roar.w;
    eye.w = roar.w + seconds;
  }
  cut(scope) {
    const {
      kept: savedReaction
    } = this;
    const restore = scope === "after";
    if (scope === "before") {
      savedReaction.since = this.roar.value.w;
      savedReaction.stay = this.eye.value.w;
    }
    this.wave.value.forEach((target, index6) => {
      if (scope === "before") {
        savedReaction.wave[index6].copy(target);
      }
      if (restore) {
        target.copy(savedReaction.wave[index6]);
      } else {
        target.set(0, 0, 99, 0);
      }
    });
    this.roar.value.w = restore ? savedReaction.since : -1;
    if (restore) {
      this.eye.value.w = savedReaction.stay;
    }
  }
  onEvent(gameEvent) {
    const raiseFlash = value5 => {
      this.flash.value = Math.max(this.flash.value, value5);
    };
    switch (gameEvent.type) {
      case "dunk":
        {
          const value4 = dunks[gameEvent.k]?.tier ?? 2;
          this.burst(gameEvent.x, gameEvent.z, .6 + .17 * value4);
          raiseFlash(.5 + .1 * value4);
          if (value4 > 4) {
            this.rush(rushDuration.dunk);
          }
          break;
        }
      case "oop":
      case "poster":
        this.burst(gameEvent.x, gameEvent.z, 1.2);
        raiseFlash(1);
        break;
      case "score":
        this.burst(gameEvent.x, gameEvent.z, .42 + .14 * gameEvent.v);
        raiseFlash(.3);
        break;
      case "block":
        this.burst(gameEvent.x, gameEvent.z, gameEvent.k === 1 ? 1.2 : .75);
        break;
      case "ankles":
        this.burst(gameEvent.x, gameEvent.z, .85, crowdReactions.laugh);
        this.burst(gameEvent.x, gameEvent.z, .6);
        break;
      case "dunkMiss":
        this.burst(gameEvent.x, gameEvent.z, .9, crowdReactions.groan);
        break;
      case "miss":
        this.burst(gameEvent.x, gameEvent.z, .35, crowdReactions.groan);
        break;
      case "win":
        this.burst(0, 0, 1.5);
        raiseFlash(1);
        this.rush(rushDuration.win);
        break;
      case "lightsOut":
        this.burst(0, 0, 1, crowdReactions.look);
        this.burst(0, 0, 1.3, crowdReactions.cheer, 1.5);
        raiseFlash(1);
        break;
      case "gamePoint":
        this.burst(0, 0, .6);
        break;
      case "steal":
      case "heat":
        this.burst(gameEvent.x, gameEvent.z, .35);
        break;
      case "tip":
        if (gameEvent.key === "again") {
          this.cut("whole");
        }
        break;
    }
  }
  update(frame) {
    const pace = frame.pace ?? 1;
    const scaledSeconds = frame.dt * pace;
    const roar = this.roar.value;
    const eye = this.eye.value;
    const followWeight = Math.min(1, frame.dt * 5);
    for (const item of this.wave.value) {
      item.z += scaledSeconds;
    }
    roar.x += (frame.hype * .85 + frame.lightsOut * .12 - roar.x) * Math.min(1, frame.dt * 3);
    const beatDelta = sharedSceneUniforms.uBeat.value - roar.y;
    const wrappedBeatDelta = beatDelta - Math.round(beatDelta);
    roar.y = (roar.y + 1 + scaledSeconds * .4 + (wrappedBeatDelta - scaledSeconds * .4) * (pace > .9 ? Math.min(1, frame.dt * 12) : 0)) % 1;
    roar.z += scaledSeconds;
    if (roar.w >= 0) {
      roar.w += scaledSeconds;
      if (roar.w > eye.w + reactionTailSeconds + 1) {
        roar.w = -1;
      }
    }
    this.flash.value = frame.calm ? 0 : Math.max(0, this.flash.value - frame.dt * .5);
    eye.x += (frame.ball.x - eye.x) * followWeight;
    eye.y += (frame.ball.y - eye.y) * followWeight;
    eye.z += (frame.ball.z - eye.z) * followWeight;
    if (scaledSeconds > 0) {
      const point = this.sway.value;
      const minValue = Math.min(1, scaledSeconds * 3.5);
      point.x += (crowdPan((eye.x - this.was.x) / scaledSeconds) - point.x) * minValue;
      point.y += (crowdPan((eye.z - this.was.y) / scaledSeconds) - point.y) * minValue;
      this.was.set(eye.x, eye.z);
    }
  }
  dispose() {
    this.tex?.dispose();
  }
}

export { SpectatorCrowd }
