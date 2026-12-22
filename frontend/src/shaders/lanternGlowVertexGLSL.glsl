
  attribute vec4 aAt; attribute vec3 aCol; varying vec2 vQ; varying vec3 vC; uniform float uTime; uniform vec4 uShock[ 3 ]; uniform vec3 uLightsColor; uniform float uOut;
  void main() {
    float y = -1.0, sp = 0.0, k = 0.0;
    for ( int i = 0; i < 3; i++ ) {
      float r = distance( aAt.xz, uShock[ i ].xy ), t = uTime - uShock[ i ].z - r / 19.0 - fract( aAt.w * 7.0 ) * 0.5, h = aAt.y - 0.4 * t - 4.9 * t * t;
      if ( t > 0.0 && h > 0.02 && aAt.w < uShock[ i ].w ) { y = h; sp = 0.4 + 9.8 * t; k = 1.0; }
    }
    vec4 v = viewMatrix * vec4( aAt.x, y, aAt.z, 1.0 ); v.xy += position.xy * vec2( max( 0.007, -v.z * 0.0006 ), 0.02 + sp * 0.010 );
    vQ = position.xy; vC = mix( aCol + 0.12, uLightsColor, uOut ) * 1.3 * k; gl_Position = k > 0.0 ? projectionMatrix * v : vec4( 2.0, 2.0, 2.0, 1.0 );
  }