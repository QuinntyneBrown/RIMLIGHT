
  uniform sampler2D tSheet; uniform vec2 uHit, uResolution; uniform vec3 uCrew; uniform float uAspect, uPx, uSeed, uNegative, uNight;
  const vec3 INK = vec3( 0.030, 0.026, 0.048 ), CHALK = vec3( 0.957, 0.937, 0.902 );
  float h11( float n ) { n = fract( n * 0.1031 ); n *= n + 33.33; n *= n + n; return fract( n ); }
  float h21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
  float dots( float tone, float cell ) {
    vec2 p = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * gl_FragCoord.xy / ( cell * uPx );
    float d = length( fract( p ) - 0.5 ) * 1.4142, w = 1.4142 / ( cell * uPx );
    return smoothstep( w, -w, d - tone * 1.08 ) * step( 0.004, tone );
  }
  float cut( float px ) { return clamp( 0.5 - px, 0.0, 1.0 ); }
  float cover( vec2 at ) { return smoothstep( 0.02, 0.98, 1.0 - max( textureLod( tSheet, at / uResolution, 0.0 ).g, 0.0 ) / 64.0 ); }
  vec3 light( float a ) { return max( textureLod( tSheet, vUv, 0.0 ).rgb - vec3( 0.0, 64.0, 0.0 ) * ( 1.0 - a ), vec3( 0.0 ) ) / max( a, 0.05 ); }
  /** The most that is covered on a circle of n points around here. */
  float around( float R, int n ) {
    float o = 0.0;
    for ( int i = 0; i < n; i++ ) { float t = float( i ) * 6.2831853 / float( n ); o = max( o, cover( gl_FragCoord.xy + vec2( cos( t ), sin( t ) ) * R * uPx ) ); }
    return o;
  }