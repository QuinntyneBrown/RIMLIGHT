
  uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uExposure;
  float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
  vec3 tone( vec3 c ) {
    float x = min( c.r, min( c.g, c.b ) );
    float o = x < 0.08 ? x - 6.25 * x * x : 0.04;
    c *= 1.0 - o / max( luma( c ), 1e-5 );
    float p = max( c.r, max( c.g, c.b ) );
    if ( p < 0.76 ) return c;
    const float d = 0.24;
    vec3 each = mix( c, 1.0 - d * d / ( max( c, vec3( 0.76 ) ) + d - 0.76 ), step( 0.76, c ) );
    float np = 1.0 - d * d / ( p + d - 0.76 );
    vec3 n = mix( c * np / p, vec3( np ), 1.0 - 1.0 / ( 0.15 * ( p - np ) + 1.0 ) );
    return mix( n, each, 0.72 );
  }
  void main() {
    vec4 sum = vec4( 0.0 );
    for ( int i = 0; i < 4; i++ ) {
      vec4 s = texture( tSrc, vUv + ( vec2( float( i & 1 ), float( i >> 1 ) ) - 0.5 ) * uTexel );
      float a = clamp( s.a, 0.0, 1.0 );
      vec3 c = a > 0.0 ? max( s.rgb, vec3( 0.0 ) ) / a * uExposure : vec3( 0.0 );
      float L = luma( c );
      c = max( mix( vec3( L ), c, 1.07 ), vec3( 0.0 ) );
      sum += vec4( pow( clamp( tone( c ), 0.0, 1.0 ), vec3( 1.0 / 2.2 ) ) * a, a );
    }
    outColor = sum.a > 0.0 ? vec4( sum.rgb / sum.a, sum.a * 0.25 ) : vec4( 0.0 );
  }