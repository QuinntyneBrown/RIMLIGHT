
  in vec2 vW; uniform vec4 uWave, uBreak; uniform vec3 uWaveColor, uBreakColor;
  vec3 cell( vec2 x ) {       // edge distance, cell id
    vec2 n = floor( x ), f = fract( x ), mg = vec2( 0.0 ), mr = vec2( 0.0 ); float md = 8.0;
    for ( int j = -1; j <= 1; j++ ) for ( int i = -1; i <= 1; i++ ) {
      vec2 g = vec2( float( i ), float( j ) ), r = g + h22( n + g ) - f; float d = dot( r, r );
      if ( d < md ) { md = d; mr = r; mg = g; }
    }
    md = 8.0;
    for ( int j = -2; j <= 2; j++ ) for ( int i = -2; i <= 2; i++ ) {
      vec2 g = mg + vec2( float( i ), float( j ) ), r = g + h22( n + g ) - f;
      if ( dot( mr - r, mr - r ) > 1e-5 ) md = min( md, dot( 0.5 * ( mr + r ), normalize( r - mr ) ) );
    }
    return vec3( md, h22( n + mg ) );
  }
  void main() {
    vec3 lit = vec3( 0.0 ); float a = 0.0;
    float t = uT - uWave.z;
    if ( t > 0.0 && t < 2.6 ) {
      vec2 d = vW - uWave.xy; float r = length( d ), th = atan( d.y, d.x );
      float R = uWave.w * t * ( 1.0 + t * 0.35 );
      float jag = n11( th * 9.0 + 40.0 ) * 0.9 + n11( th * 31.0 + 80.0 ) * 0.5;
      float back = R - r - jag * min( R * 0.12, 0.7 );      // metres behind the front
      float front = cover( abs( back - 0.10 ) - 0.10 ), hotLine = cover( abs( back - 0.05 ) - 0.045 );
      float ray = h11( floor( ( th + 3.2 ) * 34.0 ) );
      float len = 0.8 + ray * 3.4;
      float streak = smoothstep( 0.0, 0.05, back ) * ( 1.0 - clamp( back / len, 0.0, 1.0 ) );
      float print = dots( streak * 0.95, 5.0 );
      float wash = smoothstep( 0.0, 0.2, back ) * exp( -max( back, 0.0 ) * 0.55 ) * 0.30;
      float echo = cover( abs( back - 1.15 ) - 0.03 ) * 0.6 + cover( abs( back - 1.9 ) - 0.018 ) * 0.4;
      float k = smoothstep( 2.6, 1.3, t );
      lit += k * ( uWaveColor * ( front * 2.6 + print * 1.15 + wash + echo * 1.8 ) + hot( uWaveColor ) * hotLine * 5.0 );
      a = k * max( front, print * 0.5 );
    }
    float b = ( uT - uBreak.z ) / uBreak.w;
    if ( b > 0.0 && b < 1.0 ) {
      vec2 d = vW - uBreak.xy; float r = length( d );
      float s = b * 3.4 - r / 19.0;                         // local time: cracks run outward
      if ( s > 0.0 ) {
        float size = mix( 1.5, 0.62, smoothstep( 0.0, 14.0, r ) );
        vec3 c = cell( vW * size + 3.7 );
        float gap = smoothstep( 0.10, 1.5, s - c.y * 0.30 );
        float edge = cover( c.x - 0.035 - gap * 0.02 );
        float lip = cover( abs( c.x - 0.05 - gap * 0.42 ) - 0.022 );
        float pane = cover( 0.05 + gap * 0.5 - c.x );       // what is left of the pane shrinks away
        float k = 1.0 - smoothstep( 0.55, 1.6, s );
        float flash = exp( -s * 5.0 );
        lit += k * ( hot( uBreakColor ) * edge * ( 1.2 + 5.0 * flash ) + uBreakColor * lip * 1.8 + mix( uBreakColor, CHALK, 0.4 ) * pane * ( 0.10 + 0.45 * c.z ) * dots( 0.35 + 0.5 * c.z, 5.0 ) );
        a = max( a, k * ( pane * 0.30 + edge * 0.6 ) );
      }
    }
    if ( a + lit.r + lit.g + lit.b < 0.002 ) discard;
    outColor = vec4( lit, clamp( a, 0.0, 1.0 ) );
  }