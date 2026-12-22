
  uniform float uBlack, uSurge, uSurgeK;
  // Forty blocks go around once.
  float block( float id, float ring ) {
    id = mod( id, 40.0 ); vec2 h = kHash2( vec2( id, ring * 7.0 + 3.0 ) );
    // Outer districts go last. A dying block flares once before it is gone.
    float t = 0.04 + 0.52 * ring / 7.0 + 0.40 * kHash( vec2( id + 31.0, ring ) ), dead = smoothstep( t, t + 0.035, uBlack ), last = smoothstep( t - 0.03, t, uBlack ) * ( 1.0 - dead );
    return smoothstep( 0.42, 0.95, h.x ) * ( 0.80 + 0.20 * sin( uTime * ( 0.35 + 0.5 * h.y ) + h.y * 40.0 ) ) * ( 1.0 + 0.8 * last ) * ( 1.0 - dead );
  }
  float city( float along, float ring ) {
    float id = floor( along ), f = along - id; return mix( block( id, ring ), block( id + 1.0, ring ), smoothstep( 0.12, 0.88, f ) );
  }
  float wave( float r ) { float d = ( r - uSurge ) / 16.0; return uSurgeK * exp( -d * d ); }