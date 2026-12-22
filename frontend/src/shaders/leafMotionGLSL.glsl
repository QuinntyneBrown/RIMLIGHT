
  uniform vec4 uWave[ 2 ];
  float gWave( vec2 p, float time ) {
    float s = 0.0;
    for ( int i = 0; i < 2; i++ ) { vec4 w = uWave[ i ]; float t = time - w.z; s += t < 0.0 ? 0.0 : w.w * exp( -abs( distance( p, w.xy ) - t * 9.0 ) * 0.55 - t * 0.7 ); }
    return s;
  }
  // Leaves lean away from the blast when it reaches them, then swing out.
  vec3 gGust( vec3 p, float k, float time ) {
    vec3 d = vec3( 0.0 );
    for ( int i = 0; i < 2; i++ ) { vec4 w = uWave[ i ]; vec2 r = p.xz - w.xy; float l = max( length( r ), 0.5 ), t = time - w.z - l / 9.0; if ( t > 0.0 && t < 5.0 ) d += vec3( r.x / l, 0.2, r.y / l ) * w.w * exp( -t * 1.5 - l * 0.035 ) * sin( t * 6.5 ); }
    return d * k * k * 0.42;
  }