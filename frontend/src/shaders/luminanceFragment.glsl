
  uniform sampler2D tSrc; uniform vec2 uTexel;
  float luma( vec2 p ) { return dot( textureLod( tSrc, p, 0.0 ).rgb, vec3( 0.299, 0.587, 0.114 ) ); }
  float at( float x, float y ) { return luma( vUv + vec2( x, y ) * uTexel ); }
  const float STEP[ 6 ] = float[]( 1.0, 1.5, 2.0, 2.0, 4.0, 10.0 );
  vec3 smoothed() {
    vec3 own = textureLod( tSrc, vUv, 0.0 ).rgb;
    float m = dot( own, vec3( 0.299, 0.587, 0.114 ) ), n = at( 0.0, 1.0 ), s = at( 0.0, -1.0 ), e = at( 1.0, 0.0 ), w = at( -1.0, 0.0 );
    float hi = max( m, max( max( n, s ), max( e, w ) ) ), range = hi - min( m, min( min( n, s ), min( e, w ) ) );
    if ( range <= max( 0.03, hi * 0.11 ) ) return own;
    float ne = at( 1.0, 1.0 ), nw = at( -1.0, 1.0 ), se = at( 1.0, -1.0 ), sw = at( -1.0, -1.0 );
    bool level = abs( n + s - 2.0 * m ) * 2.0 + abs( ne + se - 2.0 * e ) + abs( nw + sw - 2.0 * w ) >= abs( e + w - 2.0 * m ) * 2.0 + abs( ne + nw - 2.0 * n ) + abs( se + sw - 2.0 * s );
    float p = level ? n : e, q = level ? s : w, side = abs( p - m ) >= abs( q - m ) ? 1.0 : -1.0;
    vec2 over = ( level ? vec2( 0.0, uTexel.y ) : vec2( uTexel.x, 0.0 ) ) * side, along = level ? vec2( uTexel.x, 0.0 ) : vec2( 0.0, uTexel.y );
    float edge = ( m + ( side > 0.0 ? p : q ) ) * 0.5, stop = max( abs( p - m ), abs( q - m ) ) * 0.25;
    vec2 on = vUv + over * 0.5;
    float da = 0.0, db = 0.0, la = 0.0, lb = 0.0; bool ea = false, eb = false;
    // No early end: leaving the loop costs more than what is left of it.
    for ( int i = 0; i < 6; i ++ ) {
      if ( ! ea ) { da += STEP[ i ]; la = luma( on + along * da ) - edge; ea = abs( la ) >= stop; }
      if ( ! eb ) { db += STEP[ i ]; lb = luma( on - along * db ) - edge; eb = abs( lb ) >= stop; }
    }
    // Only the end that turns away from this pixel's own side means that it sticks out.
    float cover = ( ( da <= db ? la : lb ) < 0.0 ) != ( m < edge ) ? 0.5 - min( da, db ) / ( da + db ) : 0.0;
    // Single pixels: noise and hair-thin ink have no edge to follow.
    float lone = smoothstep( 0.0, 1.0, clamp( abs( ( 2.0 * ( n + s + e + w ) + ne + nw + se + sw ) / 12.0 - m ) / range, 0.0, 1.0 ) );
    return textureLod( tSrc, vUv + over * max( cover, lone * lone * 0.65 ), 0.0 ).rgb;
  }