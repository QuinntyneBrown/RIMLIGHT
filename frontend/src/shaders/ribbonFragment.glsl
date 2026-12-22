
  in vec2 vUv; in float vLen, vVeil; flat in vec4 vB, vC;
  void main() {
    float u = vUv.x, v = vUv.y, seed = vC.z, fade = vC.w * vVeil; int style = int( vC.y + 0.5 );
    if ( u >= 0.999 || fade <= 0.003 ) discard;
    vec3 col = vB.rgb; float glow = vB.w * litK();
    vec3 lit; float a, ink = 0.0;
    float rest = 1.0 - u;
    if ( style == 0 ) {
      float strand = n11( v * 5.0 + seed * 40.0 ) * 0.65 + n11( v * 13.0 + seed * 90.0 ) * 0.35;
      float env = sqrt( rest ) * ( 1.0 - 0.10 * n11( u * 22.0 + seed * 9.0 ) );
      float dry = smoothstep( u * 1.25 - 0.10, u * 1.25 + 0.10, strand + 0.12 );   // the brush runs out of paint
      float body = cover( abs( v ) - env * 0.86 ) * dry;
      body *= mix( 1.0, dots( rest * 1.55, 4.5 ), smoothstep( 0.30, 0.62, u ) );
      float core = cover( abs( v + 0.08 ) - 0.44 * rest * rest );
      float edge = cover( abs( abs( v ) - env * 0.78 ) - 0.055 ) * step( u, 0.55 );
      ink = cover( abs( v - env * 0.93 ) - 0.07 * rest ) * dry * rest;
      lit = col * glow * body * mix( 1.0, 0.65, u ) + hot( col ) * glow * 1.9 * core + col * glow * 0.7 * edge * dry;
      a = max( body * 0.88, core );
    } else if ( style == 1 ) {
      float env = rest * ( 0.72 + 0.28 * sin( min( u * 9.0, 1.57 ) ) );
      float body = cover( abs( v ) - env * 0.9 ), core = cover( abs( v ) - env * 0.42 );
      ink = cover( abs( v - env * 0.95 ) - 0.12 * rest ) * rest;
      lit = col * glow * body + hot( col ) * glow * 2.0 * core; a = body * 0.9;
    } else if ( style == 2 ) {
      float k = ( v * 0.5 + 0.5 ) * 4.0; float id = floor( k ); float h = h11( id + seed * 31.0 );
      // Thick where they leave the body, then drawn out to nothing; every other one is chalk.
      float len = 0.45 + 0.55 * h; float r2 = clamp( 1.0 - u / len, 0.0, 1.0 );
      float at = abs( fract( k ) - 0.5 - ( h - 0.5 ) * 0.5 ), w = ( 0.06 + 0.10 * h ) * r2 * smoothstep( 0.0, 0.16, u ), on = step( 0.02, r2 );
      float line = cover( at - w ) * on;
      ink = cover( at - w - 0.045 * r2 ) * on * r2 * 0.75;
      lit = mix( col * glow, CHALK * 0.85, step( 0.55, fract( h * 7.0 ) ) * ( 1.0 - uLightsOut ) ) * line; a = line * 0.92;
    } else {
      float env = pow( rest, 0.7 );
      float body = cover( abs( v ) - env * 0.34 ), core = cover( abs( v ) - env * 0.17 );
      float rail = cover( abs( abs( v ) - 0.70 * env ) - 0.07 * rest );
      float bead = cover( length( vec2( ( fract( vLen * 1.6 + seed ) - 0.5 ) * 1.9, ( abs( v ) - 0.70 * env ) ) ) - 0.17 * rest );
      ink = cover( abs( v ) - env * 0.46 ) * ( 1.0 - body ) * rest * 0.8;
      lit = col * glow * ( body + rail * 0.9 ) + hot( col ) * glow * 2.0 * max( core, bead ); a = max( body, max( rail * 0.7, bead ) ) * 0.92;
    }
    ink *= inkK() * 0.85;
    a *= fade; ink *= fade; lit *= fade;
    outColor = vec4( lit + INK * ink * ( 1.0 - a ), clamp( a + ink * ( 1.0 - a ), 0.0, 1.0 ) );
  }