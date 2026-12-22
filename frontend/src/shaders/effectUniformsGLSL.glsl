
  uniform float uT, uPx, uLightsOut;
  uniform vec3 uLightsColor;
  uniform vec2 uResolution;
  const vec3 INK = vec3( 0.0033, 0.0030, 0.0060 );
  const vec3 CHALK = vec3( 0.905, 0.863, 0.791 );
  float h11( float n ) { n = fract( n * 0.1031 ); n *= n + 33.33; n *= n + n; return fract( n ); }
  float h21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  vec2 h22( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
  float n11( float x ) { float i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( h11( i ), h11( i + 1.0 ), f ); }
  float n21( vec2 x ) {
    vec2 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + vec2( 1, 1 ) ), f.x ), f.y );
  }
  /** What a lamp of this colour looks like where it is hottest: sodium goes golden, arc goes ice white. */
  vec3 hot( vec3 c ) { return mix( c, vec3( 1.0, 0.86, 0.62 ) * step( c.b, c.r ) + vec3( 0.80, 0.95, 1.0 ) * step( c.r, c.b - 1e-4 ), 0.72 ); }
