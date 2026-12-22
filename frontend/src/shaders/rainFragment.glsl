
  in vec2 vP; flat in float vK; flat in float vKind; flat in float vTone; uniform vec3 uRainColor;
  void main() {
    if ( vKind > 1.5 ) {
      float d = abs( vP.x ) + abs( vP.y ) - 1.0, ink = cover( d ), body = cover( d + 0.26 );
      bool chalk = vTone > 1.5; float tone = chalk ? vTone - 2.0 : vTone;
      vec3 c = chalk ? CHALK * ( 0.35 + 0.95 * tone ) : uRainColor * ( 0.35 + 1.5 * tone );
      outColor = vec4( mix( INK * ink, c, body ) * vK, ink * vK ); return;
    }
    if ( vKind > 0.5 ) {
      float b = cover( abs( length( vP ) - 0.8 ) - 0.13 * vK );
      outColor = vec4( uRainColor * b * 1.9 * vK, b * 0.5 * vK ); return;
    }
    float w = ( 1.0 - vP.y ) * 0.5, body = cover( abs( vP.x ) - w ), core = cover( abs( vP.x ) - w * 0.42 );
    float f = smoothstep( 1.0, -0.7, vP.y );
    outColor = vec4( ( uRainColor * body * 1.8 + hot( uRainColor ) * core * 2.6 ) * f * vK, body * 0.6 * f * vK );
  }