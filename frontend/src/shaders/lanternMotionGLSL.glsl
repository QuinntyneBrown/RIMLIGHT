
  attribute vec4 aAt, aDim, aCol;
  uniform float uTime, uOut, uFlash, uHype, uBeat; uniform vec4 uShock[ 3 ]; uniform vec2 uHeart;
  // x: burning 0..1+, y: team light, z: ember
  vec3 lnLife( float push ) {
    float ph = aDim.w, r = distance( aAt.xz, uHeart );
    float out1 = clamp( uOut * 1.9 - 0.9 * smoothstep( 0.0, 46.0, r + ph * 5.0 ), 0.0, 1.0 );
    // A flame does not dim, it gutters.
    float k = 1.0 - out1; k *= mix( 1.0, 0.55 + 0.45 * sin( uTime * 31.0 + ph * 90.0 ), smoothstep( 0.0, 0.15, out1 ) * step( out1, 0.97 ) );
    float breath = 0.90 + 0.10 * sin( uTime * ( 1.7 + ph ) + ph * 40.0 ) + 0.05 * sin( uTime * 7.3 + ph * 71.0 );
    // A loud crowd gets into the flames: every second lantern on the beat, the others between.
    breath += uHype * ( 0.55 * exp( -fract( uBeat * 2.0 + step( 0.5, ph ) * 0.5 ) * 4.0 ) - 0.08 );
    float beat = fract( uTime / 2.4 - r / 34.0 );
    return vec3( k * breath * aCol.a * ( 1.0 + uFlash * 0.55 + push * 0.8 ), out1 * ( 0.10 + 1.05 * exp( -beat * 5.0 ) + push * 0.8 ), out1 * aCol.a );
  }
  // Angles about the rope: x swings along x, y along z.
  vec2 lnSwing( float L, out float push ) {
    float ph = aDim.w, w = 3.13 / sqrt( max( L, 0.3 ) ), t = uTime;
    float gust = sin( aAt.x * 0.17 + aAt.z * 0.11 - t * 0.62 ) * 0.6 + sin( aAt.x * 0.06 - aAt.z * 0.05 - t * 0.21 + 2.0 ) * 0.7;
    vec2 a = vec2( 0.030 * sin( t * w + ph * 6.28 ) + 0.060 * gust, 0.026 * sin( t * w * 0.83 + ph * 17.0 ) + 0.030 * gust );
    push = 0.0;
    for ( int i = 0; i < 3; i++ ) {
      vec2 d = aAt.xz - uShock[ i ].xy; float r = length( d ), tau = t - uShock[ i ].z - r / 19.0;
      if ( tau > 0.0 && tau < 6.0 ) { float e = uShock[ i ].w / ( 1.0 + r * 0.035 ); a += d / max( r, 0.5 ) * e * 0.55 * exp( -tau * 0.95 ) * sin( tau * w ); push += e * exp( -tau * 4.5 ); }
    }
    return a;
  }
  vec3 lnTurn( vec3 p, vec2 a ) {
    vec2 c = cos( a ), s = sin( a );
    p = vec3( p.x * c.x - p.y * s.x, p.x * s.x + p.y * c.x, p.z );
    return vec3( p.x, p.y * c.y + p.z * s.y, p.z * c.y - p.y * s.y );
  }