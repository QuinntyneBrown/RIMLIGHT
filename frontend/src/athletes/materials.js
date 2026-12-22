// Skinning, shading and material parameters. See issues 076.

import { faceDesignVectors, faceMotionVectors, headTurnSamples } from './face-uniforms.js'
import { athleteReliefAndWeaveGLSL, clothVertexAssignment, clothVertexDeclarations, fabricIndex, getWeaveTexture } from './weave.js'
import { bindArmAngle, bindLegAngle } from './rig.js'
import { elbowFlex, hipFlex, kneeFlex, raisedArmFlex, rightFlexFlag, shoulderFlex, spineFlex, toeFlex } from './flex.js'
import { athleteBoneIndex } from './skeleton.js'
import { shoulderNeckFlex } from './neck.js'
import { maxFlexOffset } from './mesh.js'
import { createOutlineMaterial, frostGLSL } from '../render/toon.js'
import { BackSide, DoubleSide, MeshToonMaterial, ShaderChunk, Vector2 } from 'three'
import { sharedSceneUniforms } from '../render/graphics.js'
import { armDepthDeclarations, armDepthProjection } from './arm-depth.js'
import { facialExpressionNames } from './features.js'
import expressionPresets from '../data/athletes/materials/expressionPresets.json' with {type:'json'}

// Draw the animated face in head space using vRest.xy for feature placement, vRest.z above 0.5 for the mouth interior and vRest.w to mask lighting and the shadow bias.
const faceFragment = `
  varying vec3 vF, vMass; varying vec4 vRest;
  uniform mat3 uHeadRot;
  uniform vec2 uGaze;
  uniform vec4 uHead, uD[ ${faceDesignVectors} ], uM[ ${faceMotionVectors} ];
  uniform vec3 uIris, uBrowCol, uLipCol, uInkCol;
  /** Paint on the lids, and how much of it. */
  uniform vec4 uLid;
  /** Drawn shadow, and what is lit like a card with a normal of its own. */
  float gDark, gCard, gPlane;
  vec3 gCardN, gPlaneN, gKey;
  float fA( float d, float w ) { return clamp( 0.5 - d / w, 0.0, 1.0 ); }
  float fL( float d, float h, float w ) { float k = 0.5 * w; h = max( h, 0.0 ); return ( clamp( d + h, -k, k ) - clamp( d - h, -k, k ) ) / w; }
  float fE( vec2 p, vec2 r, float w ) { return fA( ( length( p / r ) - 1.0 ) * min( r.x, r.y ), w ); }
  float bump( float v, float c, float h ) { return max( 1.0 - abs( v - c ) / h, 0.0 ); }
  float grad( float v ) { return max( length( vec2( dFdx( v ), dFdy( v ) ) ), 0.004 ); }
  /** An arch from -1 to 1 with its top at p; a and b say how round it comes down on both sides. */
  float arch( float u, float p, float a, float b ) {
    float t = u < p ? ( p - u ) / ( 1.0 + p ) : ( u - p ) / ( 1.0 - p );
    return pow( max( 1.0 - t * t, 0.0 ), u < p ? a : b );
  }
  /** Upper lid (x), fold above it (y), lower lid (z) at u. */
  vec3 lids( float u, float shut ) {
    float full = uD[ 1 ].x * arch( u, uD[ 1 ].z, uD[ 2 ].x, uD[ 2 ].y ), lo = - uD[ 1 ].y * uM[ 0 ].y * arch( u, 0.18, 0.8, 0.7 );
    float up = mix( full * uM[ 0 ].x, lo * 0.86, shut ), fold = mix( full, up, 0.35 ) + mix( uD[ 2 ].z, uD[ 2 ].w, smoothstep( -0.9, 0.9, u ) );
    return vec3( up, fold, mix( lo, lo * 0.9, shut ) );
  }
  /** Half width at which the front of the head turns into its side, and the slope of that line. */
  float rlTurn( int i ) { return uD[ 15 + ( i >> 2 ) ][ i & 3 ]; }
  vec2 turn( float y ) {
    float s = clamp( y + 1.5, 1.0, ${headTurnSamples - 1}.0 - 0.01 ), t = fract( s );
    int i = int( s );
    float a = rlTurn( i - 1 ), b = rlTurn( i ), c = rlTurn( i + 1 ), k = a - 2.0 * b + c;
    return vec2( 0.5 * ( a + b ) + t * ( b - a ) + 0.5 * t * t * k, b - a + t * k );
  }
  // From afar rim light on every single braid is a bundle of dashes: only the outer edge of the whole head keeps it.
  float rlOuter( vec3 V ) {
    float afar = smoothstep( 0.0017, 0.005, 0.7 * length( fwidth( vViewPosition.xy ) ) ) * ( 1.0 - gSurf.z ) * step( vRest.w, 0.02 );
    float edge = mix( 1.0, smoothstep( 0.35, 0.6, 1.0 - saturate( dot( normalize( vMass ), V ) ) ), afar );
    // On the face it follows the head as a whole: the side of a nose seen from the front is no outline.
    // It is a finer line there, and none runs over eyes, teeth, the folds of an ear and the lips with the creases above and below, unless it is all the light there is.
    vec3 E = ( V * mat3( viewMatrix ) ) * uHeadRot, egg = normalize( ( vF - vec3( 0.0, 10.5, -1.0 ) ) * vec3( 1.0, 0.5, 1.0 ) );
    float nv = saturate( dot( gForm, V ) ), q = nv * nv, away = q / max( length( vec2( dFdx( q ), dFdy( q ) ) ), 1e-6 ), wide = clamp( 0.0042 / ( 0.7 * length( fwidth( vViewPosition.xy ) ) ), 1.6 * uPx, 5.5 * uPx );
    float own = smoothstep( 0.45, 0.75, 1.0 - saturate( dot( egg, E ) ) ) * ( 1.0 - smoothstep( 0.65 * wide, wide, away ) ) * ( 1.0 - gCard ) * max( uLightsOut, smoothstep( 0.8, 1.2, length( ( vRest.xy - vec2( 0.0, uD[ 9 ].x ) ) / vec2( uD[ 9 ].y, vRest.y > uD[ 9 ].x ? max( 1.2, uD[ 7 ].x - uD[ 7 ].y - uD[ 9 ].x + 0.4 ) : 1.7 ) ) ) );
    // In profile the corner between eye and nose turns away as well, but on the half of the face we look at nothing is an outline.
    own *= 1.0 - smoothstep( 0.7, 1.2, vRest.x * sign( E.x ) - 0.9 * smoothstep( 12.2, 13.6, vRest.y ) ) * smoothstep( 15.5, 14.5, vRest.y ) * smoothstep( 4.5, 6.0, vF.z ) * smoothstep( -0.25, 0.0, E.z );
    return edge * mix( 1.0 - smoothstep( 0.2, 0.45, vRest.z ), own, vRest.w );
  }

  void rlFace( inout vec3 col ) {
    float mask = vRest.w;
    gDark = gCard = gPlane = 0.0;
    gFace = mask;
    gBounce = mask * mix( 1.0, 0.25, smoothstep( 11.6, 14.2, vF.y ) );
    vec3 p = vF, L = normalize( vec3( -0.35, 0.6, 0.72 ) );
    vec2 r = vRest.xy;
    // Brow, nose, spectacles and tips of hair throw no shadow of their own on the face: in the shadow map it is a stain, here it is drawn.
    gSkip = uHead.x * mask * ( 0.5 + 0.5 * smoothstep( 1.2, 0.8, length( ( r - vec2( 0.0, 10.0 ) ) / vec2( 5.5, 4.6 ) ) ) );
    float wx = grad( p.x ), wy = grad( p.y ), rx = grad( r.x ), ry = grad( r.y );
    /* ---- the key light, as a portrait painter would set it: never flat from the front, always from above ---- */
    #if NUM_DIR_LIGHTS > 0
      L = ( directionalLights[ 0 ].direction * mat3( viewMatrix ) ) * uHeadRot;
    #endif
    float front = smoothstep( -0.35, 0.45, L.z ), az = atan( L.x, L.z );
    az += front * az / ( abs( az ) + 0.10 ) * max( 0.0, 0.80 - abs( az ) );
    // Nor along the front of the face, where every little slope would throw a stain: it is lit or it is not.
    float graze = abs( az ) - 1.36; graze *= exp( -7.0 * graze * graze ) / ( abs( graze ) + 0.06 );
    az += sign( az ) * 0.24 * graze;
    float el = mix( L.y, max( L.y, 0.60 ), front ), ch = sqrt( max( 1.0 - el * el, 0.0 ) );
    vec3 K = vec3( sin( az ) * ch, el, cos( az ) * ch );
    gKey = mat3( viewMatrix ) * ( uHeadRot * K );
    // 0 in portraits, replays and menus .. 1 at the size of a match: what carries an expression grows, everything else goes.
    float px = 0.7 * length( fwidth( vViewPosition.xy ) ) * uHead.w, afar = smoothstep( 0.17, 0.5, px ), sun = K.x < 0.0 ? -1.0 : 1.0, dark = uD[ 12 ].x;
    vec3 V = ( normalize( vViewPosition ) * mat3( viewMatrix ) ) * uHeadRot, nh = ( normalize( vNormal ) * mat3( viewMatrix ) ) * uHeadRot, shine = mix( vec3( 1.14 ), vec3( 1.44 ), dark );
    // A shaved head carries a crescent of light, sharp outside and running out toward its middle.
    if ( uD[ 14 ].w > 0.5 && p.y > 12.0 ) {
      vec3 h = normalize( K + V + vec3( 0.0, 0.7, -0.5 ) );
      float a = dot( nh, h ), w = max( fwidth( a ), 0.003 );
      col = mix( col, col * shine + vec3( 0.03, 0.025, 0.02 ), fA( 0.90 - a, w ) * ( 1.0 - smoothstep( 0.91, 0.965, a ) ) * smoothstep( 0.05, 0.35, dot( nh - h, normalize( vec3( 0.55 * sun, 0.6, -0.2 ) ) ) ) * ( 1.0 - 0.6 * afar ) * smoothstep( 0.0, 0.2, dot( nh, K ) ) );
    }
    if ( mask < 0.02 || p.y > 18.5 || p.y < -4.0 ) return;
    float X = abs( p.x ), Xr = abs( r.x ), side = p.x < 0.0 ? -1.0 : 1.0;
    vec3 skin = col, ink = uInkCol, soft = skin * vec3( 0.46, 0.32, 0.34 );
    // Nobody's brows are lighter than the skin, unless they are white with frost.
    bool rime = uD[ 10 ].w < -0.5;
    float my = uD[ 9 ].x, mw = uD[ 9 ].y, wing = uD[ 7 ].z, wingY = uD[ 7 ].w;
    // Young skin has hardly a shadow of its own, and no lines at all: how light the hand is, and how much of what time draws is there.
    float fresh = uD[ 11 ].y, lined = uD[ 11 ].z;

    /* ---- inside of the mouth ---- */
    if ( vRest.z > 0.5 ) {
      float drop = uM[ 1 ].y, lift = uM[ 1 ].z, arcT = 1.0 - ( p.x * p.x ) / ( mw * mw * 1.5 ), tongue = my - 0.72 - 0.86 * drop;
      col = mix( vec3( 0.075, 0.008, 0.016 ), vec3( 0.022, 0.003, 0.008 ), smoothstep( my - drop, my, p.y ) );
      col = mix( col, mix( vec3( 0.40, 0.085, 0.085 ), vec3( 0.24, 0.035, 0.045 ), fL( p.x - 0.08, 0.05 * smoothstep( tongue + 0.6, tongue - 0.2, p.y ), wx ) ), fE( p.xy - vec2( 0.08, tongue ), vec2( mw * 0.60, 0.72 ), wy ) );
      float edgeL = my - 0.40 - drop + 0.10 * ( 1.0 - arcT ) - 0.6 * uM[ 2 ].y;
      // From above the lip would hide the upper teeth but for two fangs in the corners: they reach further down then, as everybody draws it.
      float edgeU = max( edgeL, my - ( 0.44 + 0.9 * max( V.y, 0.0 ) * ( 1.0 - uM[ 2 ].y ) ) * arcT - 0.06 + 0.55 * uM[ 2 ].y + uD[ 12 ].z * 0.26 * bump( p.x, -0.42, 0.20 ) );
      float up = fA( edgeU - p.y, wy ), low = fA( p.y - edgeL, wy );
      // Teeth are one clean shape; thin lines between them only close up.
      float gapT = fL( p.x, 0.055 * uD[ 10 ].z, wx ), lines = fL( ( abs( fract( p.x / 0.62 + 0.5 ) - 0.5 ) - 0.5 ) * 0.62, 0.014, wx ) * smoothstep( 0.10, 0.03, px );
      vec3 white = vec3( 0.80, 0.78, 0.71 ) * mix( 0.42, 1.0, smoothstep( 0.02, 0.26, my + lift * ( 1.0 - p.x * p.x / ( mw * mw ) ) - p.y + 0.10 ) );
      col = mix( col, white * 0.80 * ( 1.0 - 0.3 * lines ), low * ( 1.0 - up ) );
      col = mix( col, white * ( 1.0 - 0.3 * lines ), up * ( 1.0 - gapT ) );
      col = mix( col, col * 0.25, fL( p.y - edgeU, 0.03, wy ) * low );
      // A stretched mouth sinks into its corners, a pursed one is open to its edge.
      col *= mix( 1.0, 0.06, smoothstep( mix( 0.84, 0.90, uM[ 2 ].y ), mix( 0.98, 1.05, uM[ 2 ].y ), abs( r.x ) / mw ) );
      // Closed lips are a line, not a crack with something bright behind it.
      col = mix( ink, col, smoothstep( 0.05, 0.18, uM[ 2 ].x ) );
      gFlat = 1.0; gCard = 1.0; gCardN = vec3( 0.0, 0.1, 1.0 );
      return;
    }

    /* ---- brow: where it runs ---- */
    float bl = uD[ 5 ].y - uD[ 5 ].x, t = ( Xr - uD[ 5 ].x ) / bl, tc = clamp( t, 0.0, 1.0 );
    float bow = 4.0 * tc * ( 1.0 - tc ) * ( 0.5 + tc ), by = mix( uD[ 6 ].x, uD[ 6 ].y, tc ) + uD[ 6 ].z * bow + uD[ 13 ].w * ( side > 0.0 ? 0.6 : -0.35 ) * ( 0.35 + 0.65 * tc );
    float bs = ( uD[ 6 ].y - uD[ 6 ].x + uD[ 6 ].z * ( 2.0 + 4.0 * tc - 12.0 * tc * tc ) ) / bl, bn = 1.0 / sqrt( 1.0 + bs * bs );
    float bt = ( uD[ 5 ].z * mix( 0.78, 1.0, smoothstep( 0.0, 0.32, tc ) ) * mix( 1.0, uD[ 5 ].w, smoothstep( 0.38, 1.0, tc ) ) + 0.34 * afar ) * sqrt( smoothstep( 1.06, 0.86, t ) );

    /* ---- planes: front, side and top of the cheek. Where they meet light changes at once, inside of them slowly ---- */
    vec2 e = turn( r.y );
    float hard = uD[ 13 ].z, wr = max( rx, ry ), cut = ( Xr - e.x ) / sqrt( 1.0 + e.y * e.y ), th = atan( X, p.z + 1.0 ) - 0.8;
    // The bone of the cheek runs from the ear forward and then bends down toward the wing of the nose.
    float bone = r.y - uD[ 14 ].y - ( th > 0.0 ? 1.3 * th : - 6.4 * pow( - th, 1.7 ) ), bw = grad( bone ), flank = smoothstep( -1.0, 1.0, cut / max( wr, mix( 0.5, 0.04, hard ) ) );
    float apple = fA( - bone, max( bw, 0.5 - 0.5 * hard ) ) * smoothstep( uD[ 0 ].y - 1.1, uD[ 0 ].y - 2.0, r.y ) * smoothstep( 1.8, 3.0, Xr );
    gPlaneN = normalize( mix( mix( vec3( 0.11 * p.x, 0.022 * ( p.y - 8.0 ), 1.0 ), vec3( 0.36 * side, 0.52, 0.78 ), apple ), vec3( 0.95 * side, -0.1, 0.32 ), flank ) );
    gPlane = 0.85 * smoothstep( 0.0, 2.5, p.z ) * smoothstep( 18.4, 16.0, p.y ) * max( smoothstep( -0.75, -0.4, nh.y ), smoothstep( 10.4, 11.6, r.y ) ) * smoothstep( 0.8, 1.1, length( ( r - vec2( 0.0, wingY + 1.6 ) ) / vec2( wing, r.y > wingY + 1.6 ? 2.3 : 3.2 ) ) );
    float lit = smoothstep( 0.0, 0.10, dot( normalize( mix( nh, gPlaneN, gPlane ) ), K ) ), sunny = smoothstep( -0.8, 0.8, p.x * sun ), tone = 0.0;
    // Half tones: hard along the edge of a plane, running out behind it. Below the cheekbone, behind the line of the temple, under the chin, between nose and lip.
    tone = fA( max( bone, - cut ), max( wr, 0.45 - 0.45 * hard ) ) * exp( min( bone, 0.0 ) / 2.4 ) * mix( 0.3, 1.0, hard );
    tone = max( tone, fA( max( - bone, - cut ), wr ) * mix( 0.35, 0.8, smoothstep( uD[ 6 ].y - 0.6, uD[ 6 ].y + 0.5, r.y ) ) ) * smoothstep( 0.6, 6.0, p.z ) * smoothstep( 18.4, 16.4, p.y );
    tone = max( tone, 0.6 * fA( r.y - uD[ 14 ].z - 0.75 - 0.06 * r.x * r.x, max( wr, 0.45 - 0.45 * hard ) ) * smoothstep( 4.0, 6.0, p.z ) );
    { float a = my + uD[ 9 ].z, v = ( r.y - a ) / max( wingY - 0.6 - a, 0.3 ); tone = max( tone, ( 0.7 - 0.3 * fresh ) * fL( r.x - sun * 0.12, 0.20 * smoothstep( 0.0, 0.3, v ) * smoothstep( 1.0, 0.5, v ), wx ) ); }

    /* ---- eye ---- */
    // From the side it moves a little toward the ear, as everybody draws it, or only a splinter of it would be left.
    float away = smoothstep( 0.45, 0.95, V.x * side ), ex = uD[ 0 ].x + 0.5 * away;
    // From afar it grows, and its white is what tells where somebody looks.
    float near = 1.0 - afar * clamp( 0.62 - 0.27 * ( uD[ 1 ].x + uD[ 1 ].y ), 0.04, 0.30 );
    vec2 q = vec2( X - ex, p.y - uD[ 0 ].y ) * near;
    { float ct = cos( uD[ 0 ].w ), st = sin( uD[ 0 ].w ); q = vec2( ct * q.x + st * q.y, ct * q.y - st * q.x ); }
    float W = uD[ 0 ].z, u = q.x / W, cu = clamp( u, -1.0, 1.0 ), shut = side > 0.0 ? uM[ 0 ].z : uM[ 0 ].w;
    vec3 lid = lids( cu, shut ), lid2 = lids( clamp( cu + 0.05, -1.0, 1.0 ), shut );
    float top = min( lid.x, max( lid.y, lid.z ) ), slope = ( min( lid2.x, max( lid2.y, lid2.z ) ) - top ) / ( 0.05 * W ), ns = 1.0 / sqrt( 1.0 + min( slope * slope, 9.0 ) ), we = max( wy, wx * min( abs( slope ), 3.0 ) * 0.7 ) * ns;

    /* ---- shadow shapes ---- */
    float glow = 0.0;
    {
      float deep = uD[ 3 ].x, cw = max( wy, 0.02 );
      // Socket: a wedge from the root of the nose outward, between brow and lid.
      float low = uD[ 0 ].y + mix( lid.y, top, step( lid.y, top ) ) + 0.05 + sin( uD[ 0 ].w ) * q.x, high = by - 0.42 * bt;
      // On the light side it thins out into the corner of the eye, on the other it meets the shade of the nose.
      float far = step( p.x * sun, 0.0 );
      low = mix( low, uD[ 0 ].y - 0.2 + 0.35 * ( 1.0 - far ), smoothstep( -0.92, mix( -1.5, -1.1, far ), u ) );
      float reach = ( 1.0 - 0.45 * afar ) * mix( 0.15, 1.0, deep ) * mix( 1.0, 0.45, smoothstep( -0.2, 1.1, u ) ) * smoothstep( 1.22, 0.55, u ) * mix( smoothstep( -1.42, -0.62, u ), 1.0, far );
      float socket = min( fA( r.y - mix( low, high, reach ), cw ), fA( low - p.y, cw ) ) * fA( 0.70 - X, wx );
      gDark = max( gDark, socket * step( 0.06, reach ) * mix( 0.45, 1.0, min( deep * 1.25, 1.0 ) ) * smoothstep( 0.75, 0.25, fresh ) );
      tone = max( tone, socket * step( 0.06, reach ) * 0.7 * fresh );
      // The far side of the nose, in one piece from its root to the wing.
      float sx = - p.x * sun, root = uD[ 13 ].x, v = clamp( ( root + 0.2 - r.y ) / ( root + 0.2 - wingY ), 0.0, 1.0 ), ball = ( r.y - uD[ 7 ].x ) / uD[ 7 ].y, ridge = mix( uD[ 11 ].x * 0.62, 0.60 * uD[ 7 ].y * sqrt( max( 1.0 - 0.8 * ball * ball, 0.0 ) ), smoothstep( 1.55, 0.75, abs( ball + 0.1 ) ) ), foot = mix( uD[ 11 ].x + 0.45, wing + 0.02, v * v ), tip = smoothstep( root + 0.8, root - 0.5, r.y );
      // The near side only turns a little from the light.
      tone = max( tone, ( 0.6 - 0.35 * fresh ) * fA( ridge + sx, wx ) * ( 1.0 - smoothstep( ridge, foot + 0.4, - sx ) ) * smoothstep( wingY - 0.2, wingY + 0.9, r.y ) * smoothstep( root + 0.6, root - 0.6, r.y ) );
      foot = mix( ridge, foot, smoothstep( 0.0, 0.4, abs( K.x ) ) * tip );
      // Where it is young only a splinter beside the tip is dark. Above that the side of the nose just turns.
      float whole = min( fA( ridge - sx, wx ), fA( max( r.y - root - 0.8, wingY - 0.42 - r.y ), ry ) ), part = whole * fA( sx - mix( foot, mix( ridge, foot, 0.8 * smoothstep( 0.42, 1.0, v ) ), fresh ), wx );
      gDark = max( gDark, part );
      tone = max( tone, 0.75 * fresh * whole * fA( sx - foot, wx ) * ( 1.0 - part ) );
      // Drawn light on the bridge has its edge on the side of the shadow, on the ball its edge below.
      float m0 = ridge * 0.72 - sx, m1 = 1.3 * ridge * smoothstep( uD[ 7 ].x + 0.3 * uD[ 7 ].y, uD[ 7 ].x + 1.6, r.y ) * smoothstep( root - 0.2, root - 1.7, r.y );
      glow = max( glow, fA( - m0, wx ) * ( 1.0 - smoothstep( 0.3 * m1, m1 + 0.001, m0 ) ) * step( 0.02, m1 ) );
      float n0 = ( - sx - 0.24 * uD[ 7 ].y ) / uD[ 7 ].y, n1 = p.y - uD[ 7 ].x - ( 0.10 + 0.5 * n0 * n0 ) * uD[ 7 ].y, n2 = 0.55 * uD[ 7 ].y * max( 1.0 - n0 * n0 * 4.2, 0.0 );
      glow = max( glow, fA( - n1, max( wx, wy ) ) * ( 1.0 - smoothstep( 0.35 * n2, n2 + 0.001, n1 ) ) * step( 0.02, n2 ) * step( 9.0, p.z ) );
      // Under tip and wings, thrown away from the light.
      float xs = ( p.x + K.x * 0.55 ) / ( wing * ( 0.92 - 0.14 * fresh ) ), under = wingY - 0.42, end = wingY - 0.62 - ( 0.35 + 0.42 * K.y ) * ( 1.0 - 0.6 * fresh ) * max( 1.0 - xs * xs, 0.0 );
      gDark = max( gDark, fA( max( r.y - under, end - r.y ), ry ) * step( abs( xs ), 1.0 ) );
      // The shelf below the lower lip.
      float m = r.x / mw, bot = my - uD[ 9 ].w - 0.10, e = max( 1.0 - m * m * 2.6, 0.0 );
      gDark = max( gDark, fA( max( r.y - bot, bot - ( 0.44 - 0.16 * fresh ) * sqrt( e ) - r.y ), ry ) * step( 0.001, e ) );
    }

    /* ---- drawn light, and what the half tones do to the colour. The darker the skin, the more both of them tell ---- */
    {
      // On cheekbone, crest of the temple, ridge over the eye, chin: an edge on the side where the form breaks, open on the other.
      float t0, a = mix( 0.6, 0.9, hard ) * fA( - bone, max( bw, 0.5 - 0.6 * hard ) ) * smoothstep( 1.5, 0.35, bone + 1.6 * abs( th + 0.05 ) ) * smoothstep( -0.40, -0.12, th ) * smoothstep( 0.30, 0.08, th );
      t0 = 1.0 * smoothstep( uD[ 6 ].y + 0.4, uD[ 6 ].y + 1.6, r.y ) * smoothstep( 17.6, 15.6, r.y );
      a = max( a, 0.7 * fA( cut + 0.08, wr ) * ( 1.0 - smoothstep( 0.1 * t0, t0 + 0.001, - cut - 0.08 ) ) * step( 0.02, t0 ) );
      float over = ( r.y - by ) * bn - 0.5 * bt - 0.16; t0 = 0.55 * smoothstep( 0.25, 0.7, t ) * smoothstep( 1.12, 0.85, t );
      a = max( a, 0.7 * fA( - over, ry ) * ( 1.0 - smoothstep( 0.1 * t0, t0 + 0.001, over ) ) * step( 0.02, t0 ) );
      glow = max( glow, a * sunny );
      float c = r.x * sun - 0.45, under = r.y - uD[ 14 ].z - 1.4 - 0.12 * c * c; t0 = 0.6 * max( 1.0 - c * c / 1.7, 0.0 );
      glow = max( glow, 0.6 * fA( - under, ry ) * ( 1.0 - smoothstep( 0.15 * t0, t0 + 0.001, under ) ) * step( 0.02, t0 ) );
      col *= mix( vec3( 1.0 ), mix( vec3( 0.90, 0.80, 0.775 ), vec3( 0.73, 0.64, 0.67 ), dark ), tone * ( 1.0 - 0.4 * afar ) );
      col = mix( col, col * shine + vec3( 0.034, 0.028, 0.022 ), min( glow * uD[ 13 ].y, 1.0 ) * lit * ( 1.0 - tone ) * ( 1.0 - afar ) );
    }
    if ( abs( u ) < 1.9 && abs( q.y ) < 3.0 ) {
      // Lid between lash line and fold, and the fold.
      float in1 = smoothstep( 1.25, 1.0, u ) * smoothstep( -1.1, -0.85, u );
      col = mix( col, skin * mix( vec3( 1.04, 0.96, 0.95 ), vec3( 0.80, 0.60, 0.64 ), uD[ 3 ].w * ( 0.7 - 0.45 * fresh ) ), fA( max( top - q.y, q.y - lid.y ), we ) * in1 * ( 1.0 - gDark ) );
      // Paint goes on beyond the fold and runs out toward the temple.
      col = mix( col, uLid.rgb, uLid.w * smoothstep( lid.y + 0.30 + 0.35 * cu, lid.y - 0.05, q.y ) * fA( top - q.y, we ) * smoothstep( 1.45, 1.0, u ) * smoothstep( -1.05, -0.4, u ) );
      float lw = 0.045 * smoothstep( -1.0, -0.2, u ) * smoothstep( 1.22, 0.7, u ) * step( 0.06, abs( lid.y - lid.x ) + shut );
      col = mix( col, soft, fL( ( q.y - lid.y ) * ns, lw, we ) );

      // The ball: the ray goes on through the opening until it meets it.
      float open = fA( max( ( q.y - top ) * ns, ( lid.z - q.y ) * ns ), we ) * step( abs( u ), 1.0 ) * ( 1.0 - smoothstep( 0.86, 0.99, shut ) );
      vec3 o = ( p - vec3( side * ex, uD[ 0 ].y, uD[ 4 ].y - 0.25 * away ) ) * vec3( near, near, 1.0 );
      float b = dot( o, V ), h = max( uD[ 4 ].x * uD[ 4 ].x - dot( o, o ) + b * b, 0.0 );
      vec3 s = normalize( o - V * ( b - sqrt( h ) ) ), G = normalize( vec3( uGaze.x + side * ( 0.24 * away - 0.035 ), uGaze.y + uD[ 12 ].y, 1.0 ) ), Gx = normalize( vec3( G.z, 0.0, - G.x ) ), Gy = cross( G, Gx );
      float R = uD[ 1 ].w * uM[ 1 ].x * ( 1.0 - 0.10 * afar );
      vec2 iq = vec2( dot( s, Gx ), dot( s, Gy ) ) * uD[ 4 ].x / R;
      float rr = dot( s, G ) > 0.0 ? length( iq ) : 9.0, aw = max( wx, wy ) / R;
      float shade = fA( top - q.y - mix( 0.16, 0.30, uD[ 1 ].x ) * uM[ 0 ].x, wy );
      vec3 wh = mix( vec3( 0.62, 0.60, 0.585 ), vec3( 0.30, 0.275, 0.35 ), shade );
      wh = mix( wh, vec3( 0.72, 0.70, 0.68 ), afar );
      wh = mix( wh, vec3( 0.52, 0.27, 0.25 ), smoothstep( -0.80, -0.98, u ) * 0.85 * ( 1.0 - afar ) );
      vec3 ic = uIris * mix( 1.75, 0.55, smoothstep( -0.75, 0.35, iq.y ) );
      ic *= 1.0 + 0.22 * sin( atan( iq.y, iq.x ) * 13.0 ) * smoothstep( 0.45, 0.8, rr ) * smoothstep( 0.12, 0.04, px );
      // Light that came in above leaves below: without it a dark eye is a button.
      ic += ( 0.55 * uIris + vec3( 0.045, 0.026, 0.012 ) ) * smoothstep( -0.05, -0.75, iq.y );
      ic = mix( ic, uIris * 0.10, smoothstep( 0.0, 0.10, rr - 0.76 + 0.14 * smoothstep( 0.15, 0.5, dot( uIris, vec3( 0.3, 0.6, 0.1 ) ) ) ) );
      ic = mix( ic, vec3( 0.010, 0.008, 0.013 ), fA( rr - mix( 0.44, 0.8, afar ), aw ) );
      ic *= mix( 1.0, 0.45, shade );
      vec3 eye = mix( wh, ic, fA( rr - 1.0, aw ) );
      // Wet edge of the lower lid.
      eye = mix( eye, skin * vec3( 1.1, 0.86, 0.84 ), fA( ( q.y - lid.z ) * ns - 0.075, we ) * 0.8 );
      vec2 cl = normalize( vec2( dot( K, Gx ), dot( K, Gy ) + 0.35 ) ) * 0.46;
      cl.y = min( cl.y, ( uD[ 1 ].x * uM[ 0 ].x - uD[ 12 ].y * uD[ 4 ].x ) / R - 0.27 );
      float glint = fA( length( ( iq - cl ) * vec2( 1.0, 0.86 ) ) - 0.23 * clamp( ( uD[ 1 ].x * uM[ 0 ].x + uD[ 1 ].y * uM[ 0 ].y ) / R - 0.25, 0.45, 1.0 ), aw ) * ( 1.0 - 0.9 * afar );
      // And a small one across from it, where the ground shines back.
      eye = mix( eye, vec3( 1.0 ), max( glint, 0.5 * fA( length( iq + cl * vec2( 0.95, 0.80 ) ) - 0.13, aw ) * ( 1.0 - afar ) ) );
      col = mix( col, eye, open );
      gDark *= 1.0 - open;
      gFlat = max( gFlat, open ); gCard = max( gCard, open ); gSkip = mix( gSkip, uHead.x * 3.0, open );
      gCardN = vec3( side * 0.34, 0.05, 0.94 );
      gGlow += open * ( eye * mix( 0.02, 0.16, afar ) + glint * 0.5 );

      // Lash line: the lower edge is the lid, the upper swells toward the ear and runs out past the corner.
      float wl = uD[ 3 ].z, over = max( u - 1.0, 0.0 ), len = 0.05 + 0.24 * wl;
      float th = uD[ 3 ].y * mix( 0.05, 0.19, smoothstep( -1.0, 0.55, u ) ) * ( 1.0 + 0.9 * afar ) * ( 1.0 - 0.35 * smoothstep( 0.7, 1.0, u ) * ( 1.0 - wl ) ) * ( 1.0 - clamp( over / len, 0.0, 1.0 ) );
      float ly = ( q.y - top - over * W * mix( -0.5, 0.55, min( wl * 1.6, 1.0 ) ) ) * ns;
      float line = fL( ly - 0.42 * th, 0.58 * th, we ) * step( -1.02, u );
      if ( uD[ 3 ].w > 0.05 ) {
        float dn = mix( 1.0, -0.8, shut );
        for ( int i = 0; i < 3; i ++ ) {
          float a = 0.55 + 0.2 * float( i ), l = ( 0.26 + 0.10 * float( i ) ) * uD[ 3 ].w;
          vec2 f = q - vec2( a * W, min( lids( a, shut ).x, lids( a, shut ).y ) + 0.05 ), dir = normalize( vec2( 0.55 + 0.35 * float( i ), dn ) );
          float k = dot( f, dir ) / l;
          line = max( line, fL( f.x * dir.y - f.y * dir.x + 0.10 * k * k, 0.05 * ( 1.0 - k ), max( wx, wy ) ) * step( 0.0, k ) * step( k, 1.0 ) );
        }
      }
      col = mix( col, ink, line );
      // Rime sits on the lashes.
      if ( rime ) col = mix( col, uBrowCol, fL( ly - 1.35 * th, 0.62 * th, we ) * smoothstep( -0.9, -0.3, u ) * step( u, 1.2 ) * ( 0.35 + 0.65 * step( 0.32, fract( u * 4.6 ) ) ) );
      gDark *= 1.0 - line; gGlow *= 1.0 - line; gFlat *= 1.0 - line; gCard *= 1.0 - line;
      // The lower lid is only hinted at.
      float lower = fL( ( q.y - lid.z + 0.02 ) * ns, 0.035 * uD[ 3 ].y * smoothstep( -0.7, 0.6, u ) * smoothstep( 1.08, 0.98, u ), we );
      col = mix( col, mix( soft, ink, 0.4 ), lower );
      // Bags and crow's feet.
      float bagY = lid.z - 0.30 - 0.16 * ( 1.0 - cu * cu );
      // A cheek that comes up in a laugh folds the skin below the eye.
      float laugh = smoothstep( 0.6, 0.0, uM[ 0 ].y ) * mix( 0.45, 1.0, lined );
      col = mix( col, soft, fL( q.y - bagY - 0.10 * laugh, 0.045 * max( uD[ 4 ].z, laugh ) * smoothstep( -1.05, -0.6, u ) * smoothstep( mix( 0.75, 1.0, laugh ), 0.0, u ), wy ) * 0.9 );
      float cx = ( u - 1.16 ) * W, crow = uM[ 3 ].z;
      for ( int i = -1; i < 2; i ++ ) col = mix( col, soft, fL( q.y - 0.02 - 0.42 * float( i ) * cx - 0.16 * float( i ), 0.05 * crow * smoothstep( -0.05, 0.2, cx ) * smoothstep( 1.0, 0.3, cx ), wy ) );
    }

    /* ---- brow: hairs stand up toward the nose and lie down toward the ear, so its edge breaks ---- */
    if ( t > -0.12 && t < 1.08 && abs( r.y - by ) < 1.6 ) {
      float d = ( r.y - by ) * bn, bush = uD[ 6 ].w, keep = smoothstep( 0.24, 0.10, rx );
      // Lean of the hairs: upright at the start, then flat along the arch.
      float ph = ( Xr - uD[ 5 ].x - d * mix( 0.35, 2.4, smoothstep( 0.0, 0.45, tc ) ) ) * 1.55, id = floor( ph ), fr = ph - id, rn = fract( sin( id * 37.7 + 3.1 ) * 43.75 ), rm = fract( rn * 17.3 );
      float ragged = keep * ( d > 0.0 ? ( fr * fr - 0.4 ) * ( 0.3 + rn ) : ( ( 1.0 - fr ) * 0.8 - 0.4 ) * ( 0.2 + 0.7 * rm ) ) * ( 0.14 + 0.30 * bush ) * mix( 1.4, 0.8, smoothstep( 0.0, 0.3, tc ) );
      float edge = abs( d ) - 0.5 * bt - ragged * smoothstep( 1.0, 0.85, t );
      float start = ( - t ) * bl + 0.30 * d + 1.1 * d * d / max( bt, 0.2 ) + keep * 0.42 * ( abs( fract( d * 3.4 + 0.15 ) - 0.5 ) - 0.2 );
      float a = fA( edge, ry ) * fA( start, rx ) * step( t, 1.06 );
      // A shaved slit through one of them.
      if ( uD[ 10 ].w > 0.5 && r.x > 0.0 ) a *= 1.0 - fA( abs( ( tc - 0.66 ) * bl - d * 0.5 ) - 0.12, rx );
      vec3 hair = uBrowCol * ( rime ? vec3( 1.0 ) : vec3( mix( 0.72, 1.28, smoothstep( -0.5, 0.5, d / max( bt, 0.05 ) ) + ( rn - 0.5 ) * 0.7 * keep ) ) );
      // White brows on pale skin need a line around them.
      if ( rime ) col = mix( col, mix( soft, ink, 0.55 ), fA( edge - mix( 0.10, 0.02, smoothstep( -0.1, 0.1, d ) ) - 0.10 * afar, ry ) * fA( start - 0.09, rx ) * step( t, 1.08 ) );
      col = mix( col, rime ? hair : mix( hair, min( hair * 0.55, skin * 0.22 ), afar ), a );
      gDark *= 1.0 - 0.75 * a;
    }

    /* ---- nose ---- */
    if ( Xr < wing + 1.0 && r.y < wingY + 1.6 && r.y > wingY - 2.4 ) {
      vec3 n = vec3( Xr, r.y, p.z ) - uD[ 8 ].xyz;
      n.y += 0.20 * n.x;
      float hole = ( length( n / ( vec3( 0.42, 0.25, 0.60 ) * uD[ 8 ].w ) ) - 1.0 ) * 0.25;
      // It opens downward: the outside of a broad wing has none.
      col = mix( col, ink * 1.4, fA( hole, max( rx, ry ) ) * smoothstep( 0.45, 0.15, nh.x * side + nh.y ) );
      // Where the wing meets the cheek, measured along the skin: seen from the front its side is no wider than a line.
      vec2 k = vec2( 0.7 * ( Xr - wing - p.z + uD[ 11 ].w ), r.y - wingY - 0.05 );
      float a = atan( k.y, k.x + 0.55 ), rad = length( vec2( k.x + 0.55, k.y ) * vec2( 1.0, 0.82 ) ) - 0.62;
      col = mix( col, soft, fL( rad, 0.07 * smoothstep( -0.7, 0.1, a ) * smoothstep( 1.5, 0.5, a ), max( grad( rad ), 0.5 * ry ) ) );
    }

    /* ---- folds that come with age and with the expression ---- */
    {
      // The one from the nose to the mouth begins at the mouth: at first it is no more than a tick beside its corner.
      float ay = wingY + 0.5, byy = my - 0.25, v = ( ay - r.y ) / ( ay - byy ), s1 = max( uD[ 4 ].w - 0.18, side > 0.0 ? uM[ 2 ].z : uM[ 2 ].w ), tick = 0.66 * ( 1.0 - lined );
      float fx = mix( wing + 0.30, mw + 0.95, v ) + 0.30 * v * ( 1.0 - v ) * 4.0;
      col = mix( col, soft, fL( ( Xr - fx ) * 0.86, 0.075 * s1 * smoothstep( tick, tick + 0.3, v ) * smoothstep( 1.0 + 0.25 * tick, 0.55 + 0.5 * tick, v ), rx ) );
      float fr = uM[ 3 ].x, up = r.y - uD[ 6 ].x;
      col = mix( col, soft, fL( Xr - 0.62 + 0.10 * up, 0.075 * fr * smoothstep( -0.7, 0.1, up ) * smoothstep( 1.5, 0.4, up ), rx ) );
      for ( int i = 0; i < 3; i ++ ) {
        float yy = 15.35 + 0.92 * float( i ) + 0.25 * cos( r.x * 0.8 + 0.4 * float( i ) );
        col = mix( col, soft, fL( r.y - yy, ( 0.07 - 0.014 * float( i ) ) * uM[ 3 ].y * smoothstep( 3.9 - 0.5 * float( i ), 1.8, abs( r.x - 0.3 * float( i ) + 0.2 ) ), ry ) );
      }
      // Dimples come with a smile.
      vec2 k = vec2( Xr - mw - 0.62, r.y - my - 0.12 );
      col = mix( col, soft, fL( length( k ) - 0.58, 0.085 * uM[ 3 ].w * smoothstep( 1.0, 0.1, abs( atan( k.y, k.x ) ) ), max( rx, ry ) ) );
      // A dent in the chin.
      col = mix( col, soft, fL( p.x, 0.07 * uD[ 12 ].w * bump( r.y, uD[ 9 ].x - 3.6, 0.8 ), rx ) );
    }

    /* ---- lips ---- */
    float m = Xr / mw, dy = r.y - my;
    if ( m < 1.4 && abs( dy ) < 2.4 ) {
      float e = max( 1.0 - m * m, 0.0 ), thin = uM[ 1 ].w;
      float hu = uD[ 9 ].z * thin * pow( e, 0.8 ) * ( 1.0 - uD[ 10 ].x * exp( - m * m * 26.0 ) ) * ( 1.0 + 0.12 * uD[ 10 ].x * exp( - pow( m - 0.3, 2.0 ) * 30.0 ) ), hl = uD[ 9 ].w * thin * pow( e, 0.68 );
      vec3 lc = mix( skin * uLipCol, uLipCol, step( 1.5, uD[ 10 ].y ) );
      float up = fA( max( dy - hu, - dy ), ry ), lw = fA( max( - hl - dy, dy ), ry ), much = min( uD[ 10 ].y, 1.0 ) * step( m, 1.0 );
      col = mix( col, lc * vec3( 0.66, 0.56, 0.58 ), up * much );
      col = mix( col, lc, lw * much );
      gDark = mix( gDark, 0.0, lw );
      float shine = fE( vec2( r.x - sun * 0.30, dy + hl * 0.46 ), vec2( mw * 0.24, 0.13 * hl + 0.03 ), max( rx, ry ) );
      col = mix( col, lc * 1.3 + 0.06, shine * lw * lit * smoothstep( 0.3, 0.7, uD[ 9 ].w ) * ( 1.0 - afar ) );
      // The line between them: heavy in the corners, where it sinks into a small shadow.
      col = mix( col, soft, fE( vec2( Xr - mw * 1.03, dy ), vec2( 0.30, 0.20 ), max( rx, ry ) * 1.5 ) * 0.75 );
      float th = ( mix( 0.045, 0.030, smoothstep( 0.0, 0.5, m ) ) + 0.05 * smoothstep( 0.55, 1.0, m ) ) * ( 1.0 + 1.6 * afar ) * smoothstep( 1.10, 1.0, m );
      col = mix( col, ink, fL( dy, th, ry ) );
    }
  }

  /** Lights the face with the painter's key and lets the drawn shadows take it away. Eyes and teeth are cards of their own. */
  void rlLit( inout vec3 n ) {
    if ( vRest.w < 0.02 ) return;
    n = normalize( mix( n, mat3( viewMatrix ) * ( uHeadRot * gPlaneN ), gPlane ) );
    n = normalize( mix( n, mat3( viewMatrix ) * ( uHeadRot * gCardN ), gCard ) );
    #if NUM_DIR_LIGHTS > 0
      vec3 l = directionalLights[ 0 ].direction;
      n += l * ( mix( dot( n, gKey ), -0.5, gDark ) - dot( n, l ) ) * vRest.w;
    #endif
  }`;
// Project the first directional light against the jaw in head space to shade the front of the neck and suppress its rim while leaving the nape to the shadow map.
const neckFragment = `
  varying vec3 vHead;
  uniform mat3 uHeadRot;
  uniform vec4 uJaw;
  float gUnder;
  float rlOuter( vec3 V ) { return 1.0 - gUnder; }
  void rlFace( inout vec3 col ) {
    vec3 p = vHead;
    // At the nape the skin of the head goes on without a jaw: back of the head and brims throw their shadows there like everything else.
    float near = smoothstep( -14.0, -9.0, p.y ) * smoothstep( 13.0, 9.5, length( p.xz + vec2( 0.0, 1.5 ) ) ) * smoothstep( -3.5, -0.5, p.z );
    gUnder = 0.0;
    gSkip = 0.3 * near;
    #if NUM_DIR_LIGHTS > 0
      if ( near < 0.01 || gMat != ${fabricIndex.skin} ) return;
      vec3 L = ( directionalLights[ 0 ].direction * mat3( viewMatrix ) ) * uHeadRot;
      float m = ( uJaw.y - uJaw.z ) / ( uJaw.w - 1.5 ), h = uJaw.z + ( uJaw.w - p.z ) * m - p.y;
      vec3 q = p + L * max( h, 0.0 ) / max( L.y + L.z * m, 0.15 );
      vec2 a = vec2( abs( q.x ) / uJaw.x, q.z > 1.5 ? ( q.z - 1.5 ) / ( uJaw.w - 1.5 ) : ( 1.5 - q.z ) / 10.5 );
      float d = ( pow( pow( a.x, 2.1 ) + pow( a.y, 2.1 ), 1.0 / 2.1 ) - 1.0 ) * uJaw.x;
      gUnder = clamp( 0.5 - d / max( fwidth( d ), 0.02 ), 0.0, 1.0 ) * smoothstep( 0.0, 0.7, h ) * near;
      gBounce = 0.6 * gUnder;
    #endif
  }
  void rlLit( inout vec3 n ) {
    #if NUM_DIR_LIGHTS > 0
      vec3 l = directionalLights[ 0 ].direction;
      n += l * gUnder * ( min( dot( n, l ), -0.43 ) - dot( n, l ) );
    #endif
  }`;
const fineDetailWeight = value => `smoothstep( 0.0007, 0.0042, ${value} )`;
const hairVertex = `
  vHair = normalMatrix * ( skinMatrix * vec4( aFace.x < 0.0 ? aFace.yzw : vec3( 0.0 ), 0.0 ) ).xyz;`;
const hairFragment = `
  varying vec3 vHair;
  /** What the light from behind runs along, and how much of it arrives; below zero where nothing here decides that. */
  vec3 gMass;
  float gEdge;
  void rlHair( inout vec3 n, inout vec3 paint ) {
    gMass = gForm;
    gEdge = -1.0;
    if ( dot( vHair, vHair ) < 0.04 ) return;
    vec3 mass = normalize( vHair );
    float nv = dot( mass, normalize( vViewPosition ) );
    gEdge = smoothstep( 0.5, 0.78, 1.0 - nv ) * smoothstep( -0.45, -0.2, nv ) * length( vHair );
    if ( gMat != ${fabricIndex.hair} ) return;
    // The shadow of a lock on its neighbour is drawn already.
    gSkip = 0.012;
    gMass = normalize( gForm + mass );
    // Through a gap one looks at the inside of the far locks, and past an edge at the back of the near ones.
    float inside = max( smoothstep( 0.0, -0.3, nv ), smoothstep( -0.3, -0.6, dot( gForm, mass ) ) );
    vec3 lean = normalize( mix( gForm, mass, mix( 0.42, 0.86, ${fineDetailWeight("0.7 * length( fwidth( vViewPosition.xy ) )")} ) ) ) - gForm;
    gForm += lean;
    gFine = normalize( gFine + lean );
    n = normalize( n + lean );
    // Dots are a rash on pale hair.
    gFace = max( gFace, smoothstep( 0.2, 0.6, dot( paint, RL_LUMA ) ) );
    // No light gets to the inside but what comes through the hair, which makes its own colour deeper (with less green, or
    // blond turns to olive), and nothing there has a bright side.
    vec3 deep = paint * vec3( 1.0, 0.82, 1.0 ) / max( max( paint.r, paint.g ), max( paint.b, 0.02 ) );
    #if NUM_DIR_LIGHTS > 0
      n = normalize( mix( n, - directionalLights[ 0 ].direction, inside ) );
      gGlow += inside * 0.4 * RECIPROCAL_PI * directionalLights[ 0 ].color * paint * deep;
    #endif
    paint *= mix( vec3( 1.0 ), deep * 0.5, inside );
  }`;
const faceTurnVertex = `
  if ( aFace.x < 0.0 ) {
    float turned = 1.0 - abs( dot( normalize( normalMatrix * ( bindMatrixInverse * olSkin * bindMatrix * vec4( aFace.yzw, 0.0 ) ).xyz ), normalize( - mvPosition.xyz ) ) );
    px *= mix( mix( 0.6, 0.12, ${fineDetailWeight("1.0 / pxPerM")} ), 1.3, smoothstep( 0.6, 0.92, turned ) );
  }`;
// Derive a neutral lift from the weakest color channel and fade the court lighting factor from one to zero as environment rim strength rises from 1.0 to 1.3.
const luminanceShader = `
  const vec3 RL_LUMA = vec3( 0.3, 0.59, 0.11 );
  float rlLeast( const in vec3 c ) { return min( c.r, min( c.g, c.b ) ); }
  float rlFilm( const in vec3 c ) { float m = rlLeast( c ); return m < 0.04 ? 0.4 * sqrt( max( m, 0.0 ) ) - m : 0.04; }
  /** 1 on a court, 0 where the lamps are set for one athlete alone (menus, portraits, cut-ins): there more light in the shade would turn dark skin to ash. */
  float rlCourt() { return 1.0 - smoothstep( 1.0, 1.3, uEnvRimStrength ); }`;
const headFacingCutoff = "0.4";
const bodyFacingCutoff = "0.1";
const shaderFloat = value => value.toFixed(4);
const flexBoneCount = 89;
// Decode aFlex.w as a joint code with a right-side offset of 16 and scale aFlex.xyz by 0.08 metres and joint work, treating the shoulder’s third component as a separate muscle displacement.
const flexVertex = `
  attribute vec4 aFlex;
  vec3 rlAxis( const in int bone, const in vec3 d ) { return normalize( mat3( getBoneMatrix( float( bone ) ) ) * d ); }
  /** How far a bone has come forward from the way d in the frame of another: 0 not at all, 1 a right angle. */
  float rlBend( const in vec3 axis, const in int bone, const in vec3 d ) {
    mat3 m = mat3( getBoneMatrix( float( bone ) ) );
    vec2 p = vec2( dot( axis, normalize( m[ 2 ] ) ), dot( axis, normalize( m * d ) ) );
    return p.x > 0.0 ? sqrt( max( 0.0, 1.0 - p.y / max( length( p ), 1e-4 ) ) ) : 0.0;
  }
  /** The outside of the arm in the bind pose. */
  vec3 rlOutside( const in bool r ) { return vec3( r ? ${shaderFloat(-Math.cos(bindArmAngle))} : ${shaderFloat(Math.cos(bindArmAngle))}, ${shaderFloat(Math.sin(bindArmAngle))}, 0.0 ); }
  float rlJoint( const in int j, const in bool r ) {
    vec3 arm = vec3( r ? ${shaderFloat(-Math.sin(bindArmAngle))} : ${shaderFloat(Math.sin(bindArmAngle))}, ${shaderFloat(-Math.cos(bindArmAngle))}, 0.0 );
    vec3 leg = vec3( r ? ${shaderFloat(-Math.sin(bindLegAngle))} : ${shaderFloat(Math.sin(bindLegAngle))}, ${shaderFloat(-Math.cos(bindLegAngle))}, 0.0 );
    if ( j == ${elbowFlex} ) return smoothstep( 0.1, 1.15, 1.0 - dot( rlAxis( r ? ${athleteBoneIndex.armR} : ${athleteBoneIndex.armL}, arm ), rlAxis( r ? ${athleteBoneIndex.foreR} : ${athleteBoneIndex.foreL}, arm ) ) );
    if ( j == ${shoulderFlex} || j == ${raisedArmFlex} || j == ${shoulderNeckFlex} ) {
      float up = 1.0 - dot( rlAxis( ${athleteBoneIndex.chest}, vec3( 0.0, -1.0, 0.0 ) ), rlAxis( r ? ${athleteBoneIndex.armR} : ${athleteBoneIndex.armL}, arm ) );
      if ( j == ${raisedArmFlex} ) return smoothstep( 0.5, 1.87, up );
      // Raised sideways, the outside of the arm turns to the neck. Raised to the front, as in a shot or a dunk, it stays outside.
      float side = 1.0 - smoothstep( 0.35, 0.75, dot( rlAxis( r ? ${athleteBoneIndex.armR} : ${athleteBoneIndex.armL}, rlOutside( r ) ), rlAxis( ${athleteBoneIndex.chest}, vec3( r ? -1.0 : 1.0, 0.0, 0.0 ) ) ) );
      // Right beside the head there is no room left between arm and neck.
      float beside = side * smoothstep( 1.88, 1.98, up );
      if ( j == ${shoulderNeckFlex} ) return 0.35 * side * smoothstep( 1.2, 1.6, up ) + 0.65 * beside;
      // Hardest with the arm level; overhead the muscle lies flat, or the arm would grow out of a ball.
      return smoothstep( 0.3, 1.1, up ) * ( 1.0 - mix( 2.7, 1.0, beside ) * smoothstep( 1.3, 1.95, up ) );
    }
    if ( j == ${hipFlex} ) return smoothstep( 0.1, 0.8, rlBend( rlAxis( r ? ${athleteBoneIndex.thighR} : ${athleteBoneIndex.thighL}, leg ), ${athleteBoneIndex.hips}, vec3( 0.0, -1.0, 0.0 ) ) );
    if ( j == ${spineFlex} ) return smoothstep( 0.05, 0.48, rlBend( rlAxis( ${athleteBoneIndex.chest}, vec3( 0.0, 1.0, 0.0 ) ), ${athleteBoneIndex.hips}, vec3( 0.0, 1.0, 0.0 ) ) );
    if ( j == ${kneeFlex} ) return smoothstep( 0.1, 1.1, 1.0 - dot( rlAxis( r ? ${athleteBoneIndex.thighR} : ${athleteBoneIndex.thighL}, leg ), rlAxis( r ? ${athleteBoneIndex.shinR} : ${athleteBoneIndex.shinL}, leg ) ) );
    if ( j == ${toeFlex} ) return smoothstep( 0.1, 0.6, dot( rlAxis( r ? ${athleteBoneIndex.toeR} : ${athleteBoneIndex.toeL}, vec3( 0.0, 0.0, 1.0 ) ), rlAxis( r ? ${athleteBoneIndex.footR} : ${athleteBoneIndex.footL}, vec3( 0.0, 1.0, 0.0 ) ) ) );
    // Toes pressed down.
    return smoothstep( 0.05, 0.55, dot( rlAxis( r ? ${athleteBoneIndex.shinR} : ${athleteBoneIndex.shinL}, leg ), rlAxis( r ? ${athleteBoneIndex.footR} : ${athleteBoneIndex.footL}, vec3( 0.0, 0.0, 1.0 ) ) ) );
  }
  /** Where the vertex goes; work: how far its normal leans with it. */
  vec3 rlFlex( out float work ) {
    work = 0.0;
    if ( aFlex.w == 0.0 ) return vec3( 0.0 );
    int j = int( aFlex.w * 127.0 + 0.5 );
    bool r = j > ${rightFlexFlag};
    if ( r ) j -= ${rightFlexFlag};
    if ( j == ${shoulderNeckFlex} && aFlex.z != 0.0 ) {
      // The muscle of the shoulder goes along in the third number (bunch in skin.ts).
      work = rlJoint( ${shoulderFlex}, r );
      return ( vec3( aFlex.xy * rlJoint( j, r ), 0.0 ) + rlOutside( r ) * ( aFlex.z * work ) ) * ${shaderFloat(maxFlexOffset)};
    }
    work = rlJoint( j, r );
    return aFlex.xyz * ( work * ${shaderFloat(maxFlexOffset)} );
  }`;
// Declare lighting uniforms and fragment state for specular strength, gloss and skin weight from aSurf.xyz, keeping the raw z value for skin contours and negative rim masks.
const surfaceUniforms = `
  uniform float uTime, uLightsOut, uPx, uHalftone, uTeamRimStrength, uEnvRimStrength, uFlash, uFrost;
  uniform vec3 uTeamRim, uEnvRim, uFlashColor;
  varying vec3 vSurf;
  varying vec2 vMet;
  flat varying float vMat;
  /** How hard the joint of this place works: folds of the bent state come in with it. */
  float gWork;
  /** Specular strength, gloss, skin. */
  vec3 gSurf;
  /** Normal of the form alone, normal with every thread, the way that threads and strands run, all on the screen. */
  vec3 gForm, gFine, gAlong;
  /** Face: softer tones and no dots. Bounce: light that ground and shirt throw up into it. Flat: eyes and teeth, which are graphic shapes. */
  float gFace, gBounce, gFlat, gThread;
  /** Skin says how deep it lies: hollows fall into shade first, crests (down to half) catch the light first. */
  float gHollow;
  /** Casters nearer than this many metres are left out of the shadow map: somebody else draws their shadow. */
  float gSkip;
  vec3 gGlow, gShade;
  int gMat;
${luminanceShader}`;
const halftoneFragment = `
  // Rotated grid of dots on the screen, 0 at their centres .. 1 between them.
  float rlDots( vec2 px, float cell ) {
    vec2 p = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * px / cell;
    return length( fract( p ) - 0.5 ) * 1.4142;
  }
  float rlSpill( float band ) { return 1.0 - smoothstep( band * 0.92 - 0.12, band * 0.92 + 0.02, rlDots( gl_FragCoord.xy, 5.0 * uPx ) ); }
  vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
    float d = dot( normal, lightDirection ) - gHollow;
    float w = max( 0.75 * fwidth( d ), mix( 0.016, 0.05, max( gFace, 0.35 * gSurf.z ) ) );
    float lit = smoothstep( -w, w, d - 0.028 );
    float high = mix( smoothstep( -w, w, d - 0.53 ), smoothstep( 0.1, 1.0, d ), gFace );
    // Dots of light spill across the edge of the shadow and shrink into it. Further in they would be a rash on pale cloth.
    float band = smoothstep( -0.20, 0.0, d ) * ( 1.0 - lit );
    float tone = lit * 0.84 + high * 0.16 + rlSpill( band ) * band * uHalftone * ( 1.0 - 0.78 * gFace );
    // Skin keeps a warm fringe where light meets shadow.
    float fringe = gSurf.z * smoothstep( -0.30, 0.02, d ) * ( 1.0 - smoothstep( 0.02, 0.30, d ) );
    return vec3( tone ) + fringe * vec3( 0.20, 0.035, 0.01 );
  }`;
// Align highlights with muscles on body skin and with strands on hair, then blend cloth and skin bounce by gSurf.z with a minimum contribution from the first directional light on court.
const toonLightingFragment = `
  varying vec3 vViewPosition;
  struct ToonMaterial { vec3 diffuseColor; };
  /** Highlights are shapes with an edge. Each stuff has its own. */
  float rlShine( const in vec3 l, const in vec3 v ) {
    vec3 h = normalize( l + v );
    float hard = mix( 12.0, 180.0, gSurf.y * gSurf.y ), s = pow( saturate( dot( gFine, h ) ), hard );
    if ( LIMB && gMat == ${fabricIndex.skin} ) {
      // On a limb it runs along the muscle: round, it would sit on a shoulder like a coin.
      vec3 t = normalize( gAlong - gFine * dot( gAlong, gFine ) );
      float a = dot( h, t ), b = dot( h, cross( gFine, t ) );
      s = step( 0.0, dot( gFine, h ) ) * pow( max( 1.0 - 0.15 * a * a - 1.7 * b * b, 0.0 ), 0.5 * hard );
    }
    float e = max( 0.05, 0.75 * fwidth( s ) );
    if ( gMat != ${fabricIndex.hair} ) return smoothstep( 0.47 - e, 0.47 + e, s ) * step( 0.0, dot( gForm, l ) );
    // A band across the strands, frayed by them.
    float a = dot( normalize( normalize( gAlong - gForm * dot( gAlong, gForm ) ) + gForm * ( 0.10 + ( gThread - 0.5 ) * 0.42 ) ), h );
    return smoothstep( 0.44, 0.58, pow( max( 1.0 - a * a, 0.0 ), 38.0 ) * smoothstep( -0.1, 0.35, dot( gForm, l ) ) );
  }
  void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
    reflectedLight.directDiffuse += getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color * BRDF_Lambert( material.diffuseColor );
    reflectedLight.directSpecular += directLight.color * rlShine( directLight.direction, geometryViewDir ) * gSurf.x * mix( vec3( 1.0 ), material.diffuseColor, 0.35 ) * RECIPROCAL_PI;
  }
  /**
   * In the shade everything keeps its own colour. A sky of teal has no red for brown skin and nothing for a yellow shirt: alone it
   * would turn one black and the other to swamp. So the more colour a paint has, the less it takes on from the sky, and a share of
   * the key light gets everywhere. Most of it travels through skin, and the darker that is the more has to come back out of it.
   */
  void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
    vec3 key = vec3( 0.0 );
    #if NUM_DIR_LIGHTS > 0
      // In full sun it would leave nothing of the shade.
      key = min( directionalLights[ 0 ].color, vec3( 2.5 ) ) * rlCourt();
    #endif
    float own = smoothstep( 0.15, 0.7, 1.0 - rlLeast( gShade ) / max( max( gShade.r, 1e-3 ), max( gShade.g, gShade.b ) ) );
    vec3 cloth = max( mix( irradiance, vec3( dot( irradiance, RL_LUMA ) ), mix( 0.35, 0.8, own ) ) * mix( 1.05, 1.3, own ), key * 0.16 );
    vec3 skin = max( irradiance * vec3( 1.75, 1.22, 1.06 ), key * mix( vec3( 0.66, 0.64, 0.70 ), vec3( 0.30, 0.28, 0.30 ), smoothstep( 0.03, 0.30, dot( gShade, RL_LUMA ) ) ) );
    vec3 c = mix( cloth, skin, gSurf.z ) * BRDF_Lambert( gShade );
    reflectedLight.indirectDiffuse += c + rlFilm( c ) * mix( 0.2, 0.5, gSurf.z ) * ( 1.0 - uLightsOut ) * rlCourt();
  }
  #define RE_Direct RE_Direct_Toon
  #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
  /** Shade is a colour, not black paint: richer than the light side and a little toward violet, so that yellow turns to ochre and white to lavender. */
  vec3 rlShade( const in vec3 c ) {
    return max( mix( vec3( dot( c, RL_LUMA ) ), c, mix( 1.22, 1.1, gSurf.z * rlCourt() ) ), c * 0.6 ) * mix( vec3( 1.0, 0.88, 1.1 ), vec3( 0.98, 0.93, 1.09 ), gSurf.z );
  }`;
const shadowThresholdFragment = `
  #ifdef USE_SHADOWMAP
  float rlCut( float s ) {
    float lit = smoothstep( 0.47, 0.58, s ), band = smoothstep( 0.05, 0.5, s ) * ( 1.0 - lit );
    return mix( gBounce * 0.28, 1.0, lit + rlSpill( band ) * band * 0.5 * ( 1.0 - 0.6 * gFace ) );
  }
  #endif`;
// Adjust rim width for projected size, exclude cloth edges marked by vSurf.z = -1 and combine team and environment light before the flash.
const toonFinishFragment = `
  {
    vec3 V = normalize( vViewPosition );
    float perPx = 0.7 * length( fwidth( vViewPosition.xy ) ), lo = uLightsOut;
    float nv = saturate( dot( CALM, V ) ), facing = nv, q = nv * nv, turn = max( length( vec2( dFdx( q ), dFdy( q ) ) ), 1e-6 ), away = q / turn;
    ${frostGLSL}
    // On a court both shoulders belong to the team, or nobody could tell who plays with whom. Only a lamp stronger than any court has one
    // (studio, portrait, the press of a big moment) keeps the far side to itself. There, and in LIGHTS OUT, its light is added.
    float lamp = ( 1.0 - lo ) * ( 1.0 - min( rlCourt(), uTeamRimStrength ) ), added = max( lamp, lo );
    // A strong light reaches further round the edge.
    float wide = clamp( 0.0105 / perPx, mix( 4.4, 2.6, added ) * uPx, 13.0 * uPx ) * ( 1.0 + lo + 0.4 * max( 0.0, max( uTeamRimStrength, uEnvRimStrength ) - 1.6 ) );
    vec3 N = normalize( CALM + 0.6 * ( gFine - gForm ) );
    // The line ends as softly as a pixel is wide, or it breaks into dots on whatever is small.
    float graze = 1.0 - saturate( dot( N, V ) ), foot = max( 0.06, length( vec2( dFdx( graze ), dFdy( graze ) ) ) );
    // In a match a leg is a few pixels wide: there it may reach further in than up close, or nothing of it would be left.
    float from = mix( 0.56, 0.34, smoothstep( 0.002, 0.007, perPx ) * ( 1.0 - added ) );
    float edge = smoothstep( from - foot, from + foot, graze ) * ( 1.0 - smoothstep( 0.65 * wide, wide, away ) ) * OUTER;
    // On something round this is its radius in pixels: on fingers and laces in a match the line would be all there is, and jump.
    edge *= mix( 0.3, 1.0, smoothstep( 1.2, 4.5, 2.0 * sqrt( 1.0 - q ) / ( turn * uPx ) ) );
    float sideA = smoothstep( -0.05, 0.35, dot( N, normalize( vec3( -0.72, 0.52, -0.25 ) ) ) );
    float sideB = smoothstep( -0.05, 0.35, dot( N, normalize( vec3( 0.80, 0.42, -0.25 ) ) ) );
    float both = min( sideA + mix( 0.8, lo, added ) * sideB, 1.0 + added );
    vec3 rim = uTeamRim * uTeamRimStrength * edge * both * ( 1.0 + lo * 2.2 );
    rim += uEnvRim * uEnvRimStrength * edge * sideB * lamp;
    // A faint team-coloured fill keeps faces readable in the dark. Blue light on brown skin would be black: the darker the skin, the more of it counts as it is.
    float hue = dot( diffuseColor.rgb, RL_LUMA ), dim = 1.0 - smoothstep( 0.03, 0.34, hue ), bare = saturate( gSurf.z );
    rim += uTeamRim * uTeamRimStrength * lo * 0.05 * ( 0.4 + 0.6 * saturate( gForm.y ) ) * ( 1.0 + bare * ( 0.8 + 4.0 * dim ) * mix( 0.55, 1.0, gFace ) ) * mix( diffuseColor.rgb, vec3( hue * 1.6 + 0.02 ), 0.75 * bare );
    // Negative skin marks what takes no rim light: at -1 the bands of cloth edges (Geo.rim), just below 0 cords and strands seen from afar (Geo.sweep).
    float some = step( -0.5, vSurf.z ) * ( 1.0 - step( vSurf.z, -0.1 ) * smoothstep( 0.0017, 0.005, perPx ) ) * ( 1.0 - smoothstep( 0.02, 0.08, gHollow ) ) SHADED;
    // On a white shirt in the sun no light could be added: the edge takes the place of what is there.
    outgoingLight *= 1.0 - 0.94 * edge * both * some * ( 1.0 - added );
    outgoingLight += rim * some * mix( vec3( 1.0 ), diffuseColor.rgb * 1.6, 0.35 * added );
    outgoingLight = mix( outgoingLight, uFlashColor * 2.2, uFlash );
  }`;
const fabricFragment = `
  if ( gMat == ${fabricIndex.metal} ) {
    float up = ( reflect( - normalize( vViewPosition ), gFine ) * mat3( viewMatrix ) ).y;
    float sky = smoothstep( 0.02, 0.10, up ) * ( 0.62 + 0.5 * smoothstep( 0.35, 0.42, up ) - 0.35 * smoothstep( 0.78, 0.84, up ) );
    float all = max( sky, 0.32 * smoothstep( -0.18, -0.55, up ) ) + 0.12;
    outgoingLight = mix( outgoingLight, ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) * ( 0.3 + 1.5 * all ) + reflectedLight.directSpecular, 0.85 );
  }`;
// Patch the double-sided toon material with back-face shadow casting, keeping detail controls per material, team colors per athlete and the weave texture and environment uniforms shared across athletes.
function createAthleteMaterial(atlas, shared, channels) {
  const material = new MeshToonMaterial({
    map: atlas.tex,
    vertexColors: true,
    side: DoubleSide
  });
  material.shadowSide = BackSide;
  const surfaceUniforms2 = {
    uHalftone: {
      value: .55
    },
    uDetail: {
      value: new Vector2(1, 1)
    },
    uRelief: {
      value: atlas.relief
    },
    uWeave: {
      value: getWeaveTexture()
    }
  };
  material.userData.toon = {
    ...surfaceUniforms2,
    shared
  };
  const facePatch = channels.face;
  const isHeadPass = !!facePatch && !channels.body;
  material.onBeforeCompile = material2 => {
    Object.assign(material2.uniforms, surfaceUniforms2, shared, facePatch?.uniforms, channels.body, {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uPx: sharedSceneUniforms.uPx,
      uEnvRim: sharedSceneUniforms.uEnvRim,
      uEnvRimStrength: sharedSceneUniforms.uEnvRimStrength
    });
    const apply = (first, second) => {
      material2.vertexShader = material2.vertexShader.replace(first, `${first}
${second}`);
    };
    apply("#include <common>", `attribute vec3 aSurf;
varying vec3 vSurf;
${clothVertexDeclarations}
${facePatch?.pars ?? ""}
${isHeadPass ? "varying vec3 vHair;" : ""}`);
    if (channels.body) {
      apply("#include <skinning_pars_vertex>", `${flexVertex}
${armDepthDeclarations}
  attribute vec4 aTilt;
  attribute vec3 aSmooth;
  varying vec3 vCalm;
  varying vec2 vWork;`);
      apply("#include <beginnormal_vertex>", `  float work;
  vec3 flex = rlFlex( work );
  objectNormal = normalize( objectNormal + aTilt.xyz * work );
  vWork = vec2( work, aTilt.w * work );`);
      apply("#include <defaultnormal_vertex>", "  vCalm = normalMatrix * ( skinMatrix * vec4( aSmooth, 0.0 ) ).xyz;");
    }
    apply("#include <begin_vertex>", `vSurf = aSurf;
${clothVertexAssignment}
${channels.body ? "transformed += flex;" : ""}
${facePatch?.begin ?? ""}`);
    if (isHeadPass) {
      apply("#include <defaultnormal_vertex>", hairVertex);
    }
    apply("#include <project_vertex>", `${facePatch?.project ?? ""}
${channels.body ? armDepthProjection() : ""}`);
    const apply2 = (first, second) => {
      if (!material2.fragmentShader.includes(first)) {
        throw new Error(`surface: ${first} is not in the shader`);
      }
      material2.fragmentShader = material2.fragmentShader.replace(first, () => second);
    };
    apply2("#include <common>", `#include <common>
${surfaceUniforms}
${channels.body ? `varying vec3 vCalm;
varying vec2 vWork;` : ""}`);
    apply2("#include <gradientmap_pars_fragment>", halftoneFragment);
    apply2("#include <lights_toon_pars_fragment>", toonLightingFragment.replace("LIMB", channels.body ? "true" : "false"));
    apply2("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>
${shadowThresholdFragment}`);
    apply2("void main() {", `${athleteReliefAndWeaveGLSL}
${isHeadPass ? hairFragment : ""}
${facePatch?.glsl ?? ""}
void main() {
  gMat = int( vMat + 0.5 );
  gSurf = vec3( vSurf.xy, saturate( vSurf.z ) );
  gFace = gBounce = gFlat = gThread = gSkip = 0.0;
  gHollow = vSurf.z > 0.5 ? vSurf.z - 1.0 : 0.0;
  gGlow = vec3( 0.0 );
  gWork = ${channels.body ? "vWork.x" : "0.0"};`);
    apply2("#include <color_fragment>", `#include <color_fragment>
${channels.body ? "diffuseColor.rgb *= 1.0 - 0.6 * vWork.y;" : ""}
diffuseColor.rgb += rlFilm( diffuseColor.rgb );
${facePatch ? "rlFace( diffuseColor.rgb );" : ""}`);
    apply2("#include <normal_fragment_begin>", `${ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")}
  if ( ! gl_FrontFacing && dot( normal, normalize( vViewPosition ) ) < ${channels.body ? bodyFacingCutoff : headFacingCutoff}${channels.body ? " && dot( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ), normal ) < 0.0" : ""} ) discard;
  gForm = normal;
  gAlong = rlAlong();
  normal = rlDetail( normal, diffuseColor.rgb, 1.0 - gFlat, gFine );
  // Eyes and teeth are lit as if they faced the viewer, without gloss.
  if ( gFlat > 0.0 ) { normal = normalize( mix( normal, normalize( vViewPosition ) + vec3( 0.0, 0.3, 0.0 ), gFlat * 0.92 ) ); gForm = mix( gForm, normal, gFlat ); gFine = mix( gFine, normal, gFlat ); gSurf *= 1.0 - gFlat; }
  ${isHeadPass ? "rlHair( normal, diffuseColor.rgb );" : ""}
  ${facePatch ? "rlLit( normal );" : ""}
  gShade = rlShade( diffuseColor.rgb );`);
    apply2("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance += gGlow;`);
    apply2("#include <lights_fragment_begin>", `#define getPointLightInfo( a, b, c ) getPointLightInfo( a, b, c ); c.color *= smoothstep( 0.0, 0.2, dot( gForm, c.direction ) )
#define getShadow( a, b, c, d, e, f ) rlCut( getShadow( a, b, c, d, e, f - vec4( 0.0, 0.0, gSkip * ${shaderFloat(1 / flexBoneCount)}, 0.0 ) ) )
#include <lights_fragment_begin>
#undef getShadow
#undef getPointLightInfo`);
    apply2("#include <lights_fragment_end>", `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, directionalLights[ 0 ].color * BRDF_Lambert( material.diffuseColor ), gBounce * 0.2 );
    reflectedLight.indirectDiffuse *= 1.0 - 0.17 * ( 1.0 - gFace ) * smoothstep( -0.40, -0.47, dot( normal, directionalLights[ 0 ].direction ) );
  #endif`);
    apply2("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", `
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance;
  ${fabricFragment}
  ${toonFinishFragment.replace("OUTER", isHeadPass ? "( gEdge < 0.0 ? rlOuter( V ) : gEdge )" : facePatch ? "rlOuter( V )" : "1.0").replaceAll("CALM", channels.body ? "( gMat < 10 || vSurf.z > 0.42 ? normalize( vCalm ) : gForm )" : "gMass").replace("SHADED", channels.body ? "* smoothstep( 0.42, 0.88, vColor.g ) * ( 1.0 - smoothstep( 0.04, 0.3, vWork.y ) )" : "")}`);
  };
  material.customProgramCacheKey = () => `athlete:${channels.body ? "body" : ""}${facePatch ? "face" : ""}`;
  return material;
}
const inkFadeCurve = "px *= smoothstep( 0.7, 1.4, px / uPx + 2.0 * step( 0.8, ink ) );";
const inkProjection = `
            vec4 q0 = projectionMatrix * vec4( mvPosition.xyz, 1.0 ), q1 = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - 0.045 * smoothstep( 0.05, 0.6, - vTurn ), 1.0 );
            gl_Position.z += ( q1.z / q1.w - q0.z / q0.w ) * gl_Position.w;`;
// Apply the same joint flex as the surface pass, recover head outline width as -1 - aInk for negative values and apply the arm and contour depth offsets only to body vertices.
function createAthleteInkMaterial(uniforms) {
  const outlineMaterial = createOutlineMaterial({
    smooth: true,
    ink: true,
    thickness: .009
  });
  const compileBaseOutline = outlineMaterial.onBeforeCompile;
  outlineMaterial.onBeforeCompile = (material, second) => {
    compileBaseOutline.call(outlineMaterial, material, second);
    Object.assign(material.uniforms, uniforms);
    material.vertexShader = `${armDepthDeclarations}
  attribute vec4 aFace;
${material.vertexShader.replace("#include <common>", `#include <common>
varying float vTurn;
varying vec3 vWhere, vWay;`).replace("#include <skinning_pars_vertex>", `#include <skinning_pars_vertex>
${flexVertex}`).replace("#include <begin_vertex>", `#include <begin_vertex>
  bool head = aInk < 0.0;
  float work, ink = head ? -1.0 - aInk : aInk;
  transformed += rlFlex( work );`).replace("#include <project_vertex>", `#include <project_vertex>
  if ( ! head ) {${armDepthProjection(true)}
  }`).replace("* aInk", "* ink").replace("gl_Position.xy += dir", `vTurn = dot( nv, normalize( -mvPosition.xyz ) );
          vWhere = mvPosition.xyz; vWay = head ? vec3( 0.0 ) : nv;
          if ( ! head ) {${inkProjection}
          }
          if ( head ) {${faceTurnVertex}
          } else ${inkFadeCurve}
          gl_Position.xy += dir`)}`;
    material.fragmentShader = material.fragmentShader.replace("#include <common>", `#include <common>
varying float vTurn;
varying vec3 vWhere, vWay;`).replace("void main() {", `void main() {
  if ( vTurn > ${headFacingCutoff} || dot( cross( dFdx( vWhere ), dFdy( vWhere ) ), vWay ) > 0.0 ) discard;`);
  };
  outlineMaterial.customProgramCacheKey = () => "outline:athlete";
  return outlineMaterial;
}
const headSpaceVertex = `
  mat4 toHead = modelViewMatrix * bindMatrixInverse * getBoneMatrix( ${athleteBoneIndex.head}.0 ) * bindMatrix;
  vec3 axis = normalize( toHead[ 1 ].xyz );
  vMass = mvPosition.xyz - ( toHead * vec4( 0.0, uHead.y + 14.0 / uHead.w, 0.0, 1.0 ) ).xyz;
  vMass -= axis * min( 0.0, dot( vMass, axis ) );`;
// Bind live gaze and unpack aFace.yz as rest coordinates, w as the mouth and rim mask and x as face coverage, using yzw as the hair direction when x is negative.
const createAthleteHeadMaterial = (atlas, shared, uniforms, gaze) => createAthleteMaterial(atlas, shared, {
  face: {
    uniforms: {
      ...uniforms,
      uGaze: gaze
    },
    pars: `attribute vec4 aFace;
uniform vec4 uHead;
varying vec3 vF, vMass; varying vec4 vRest;`,
    begin: "vF = ( position - vec3( 0.0, uHead.y, 0.0 ) ) * uHead.w; vRest = aFace.x < 0.0 ? vec4( 0.0 ) : aFace.yzwx;",
    project: headSpaceVertex,
    glsl: faceFragment
  }
});
const expressionCount = facialExpressionNames.length;
const expressionChannels = {
  up: expressionCount,
  low: expressionCount + 1,
  shutL: expressionCount + 2,
  shutR: expressionCount + 3,
  iris: expressionCount + 4,
  frown: expressionCount + 5,
  brow: expressionCount + 6,
  crow: expressionCount + 7,
  foldL: expressionCount + 8,
  foldR: expressionCount + 9,
  lip: expressionCount + 10,
  lookX: expressionCount + 11,
  lookY: expressionCount + 12,
  N: expressionCount + 13
};
const expressionIndex = name => facialExpressionNames.indexOf(name);

export { createAthleteHeadMaterial, createAthleteInkMaterial, createAthleteMaterial, expressionChannels, expressionCount, expressionIndex, expressionPresets, neckFragment }
