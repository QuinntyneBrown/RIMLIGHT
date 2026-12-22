
  varying vec3 vBall;
  uniform float uHot; uniform vec3 uHotColor;
  float rlLine( float d, float w ) { float f = fwidth( d ); return 1.0 - smoothstep( w - f, w + f, abs( d ) ); }
  /** Distance to the nearest of N evenly spread points on the unit sphere (inverse Fibonacci lattice). */
  float rlPebble( vec3 p, float n ) {
    const float PHI = 1.61803398875; const float RL_TAU = 6.28318530718;
    float phi = atan( p.y, p.x ), ct = p.z;
    float k = max( 2.0, floor( log( n * 3.14159265 * 2.2360679775 * ( 1.0 - ct * ct ) ) / log( PHI + 1.0 ) ) );
    float Fk = pow( PHI, k ) / 2.2360679775;
    vec2 F = vec2( floor( Fk + 0.5 ), floor( Fk * PHI + 0.5 ) );
    vec2 ka = 2.0 * F / n;
    vec2 kb = RL_TAU * ( fract( ( F + 1.0 ) * PHI ) - ( PHI - 1.0 ) );
    mat2 iB = mat2( ka.y, -ka.x, kb.y, -kb.x ) / ( ka.y * kb.x - ka.x * kb.y );
    vec2 c = floor( iB * vec2( phi, ct - 1.0 + 1.0 / n ) );
    float d = 8.0;
    for ( int s = 0; s < 4; s++ ) {
      vec2 uv = vec2( float( s - 2 * ( s / 2 ) ), float( s / 2 ) );
      float i = clamp( dot( F, uv + c ), 0.0, n - 1.0 );
      float ph = RL_TAU * fract( i * PHI ), cz = 1.0 - ( 2.0 * i + 1.0 ) / n, sz = sqrt( max( 0.0, 1.0 - cz * cz ) );
      vec3 q = vec3( cos( ph ) * sz, sin( ph ) * sz, cz ) - p;
      d = min( d, dot( q, q ) );
    }
    return sqrt( d );
  }
  vec3 rlBall( vec3 p, out float groove ) {
    // Two great circles and two bulging arcs, the bulge turned into an S on one side.
    float w = 0.052;
    float g = max( rlLine( p.x, w ), rlLine( p.y, w ) );
    float bow = 0.50 + 0.26 * p.y * p.y + 0.10 * p.y * sign( p.x );
    g = max( g, rlLine( abs( p.x ) - bow, w * 0.95 ) );
    groove = g;
    float lump = 0.5 + 0.5 * sin( p.x * 2.1 + p.y * 3.7 + p.z * 2.9 );
    vec3 skin = mix( vec3( 0.80, 0.150, 0.022 ), vec3( 0.95, 0.235, 0.035 ), lump );
    // Printed pebble. Fades out before the dots would turn into noise.
    float px = length( fwidth( p ) );
    float pebble = rlPebble( p, 720.0 );
    float dot1 = 1.0 - smoothstep( 0.021 - px, 0.021 + px, pebble );
    skin *= 1.0 - 0.34 * dot1 * smoothstep( 0.030, 0.010, px );
    skin = mix( skin, vec3( 0.012, 0.010, 0.018 ), g );
    // The mark: a ring, open at the lower left, with a brighter lit edge at the upper right.
    vec3 m = normalize( vec3( 0.27, 0.42, 0.86 ) );
    vec3 tx = normalize( cross( vec3( 0.0, 1.0, 0.0 ), m ) ); vec3 ty = cross( m, tx );
    if ( dot( p, m ) > 0.86 ) {
      vec2 q = vec2( dot( p, tx ), dot( p, ty ) );
      float r = length( q ), a = atan( q.y, q.x );
      float ring = rlLine( r - 0.150, 0.021 ) * smoothstep( 0.40, 0.46, abs( mod( a + 2.36 + 3.1416, 6.2832 ) - 3.1416 ) );
      float ray = rlLine( r - 0.205, 0.013 ) * smoothstep( 0.72, 0.66, abs( a - 0.785 ) );
      float bar = rlLine( q.y, 0.017 ) * step( abs( q.x ), 0.105 );
      skin = mix( skin, vec3( 0.905, 0.863, 0.791 ), max( ring, max( ray, bar ) ) );
    }
    return skin;
  }