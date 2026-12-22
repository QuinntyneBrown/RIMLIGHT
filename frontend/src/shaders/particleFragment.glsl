
  in vec2 vP; flat in vec4 vC, vD; in float vAge; in float vShade;
  void main() {
    int type = int( vD.x + 0.5 ); vec2 p = vP; float r = length( p ), rest = 1.0 - vAge;
    vec3 col = vC.rgb; float glow = vC.w * litK(); vec3 lit = vec3( 0.0 ); float a = 0.0, ink = 0.0;
    if ( type == 0 ) {
      float w = ( 1.0 - p.y * p.y ) * mix( 0.55, 1.0, smoothstep( -1.0, 0.6, p.y ) );
      float body = cover( abs( p.x ) - w ), core = cover( abs( p.x ) - w * 0.5 );
      float k = smoothstep( 0.0, 0.45, rest );
      lit = ( col * glow * body + hot( col ) * glow * 2.6 * core ) * k; a = body * 0.8 * k;
    } else if ( type == 1 ) {
      vec2 q = abs( p ); float s = pow( q.x, 0.62 ) + pow( q.y, 0.62 );
      float k = smoothstep( 0.0, 0.25, rest );
      float body = cover( ( s - 0.86 ) * 0.5 ), core = cover( ( s - 0.52 ) * 0.5 );
      ink = cover( ( s - 1.0 ) * 0.5 ) * k;
      lit = ( col * glow * body + hot( col ) * glow * 1.8 * core ) * k; a = body * k;
    } else if ( type == 2 ) {
      // Three circles stuck together: cartoon smoke.
      float s1 = vD.z * 6.28; vec2 c1 = vec2( cos( s1 ), sin( s1 ) ) * 0.34, c2 = vec2( cos( s1 + 2.3 ), sin( s1 + 2.3 ) ) * 0.40, c3 = vec2( cos( s1 + 4.3 ), sin( s1 + 4.3 ) ) * 0.36;
      float k = 1.0 - vAge * 0.25; vec2 up = vec2( -0.13, 0.17 );
      float d = min( length( p - c1 ) - 0.52 * k, min( length( p - c2 ) - 0.40 * k, length( p - c3 ) - 0.46 * k ) );
      float lightD = min( length( p - c1 - up ) - 0.42 * k, min( length( p - c2 - up ) - 0.30 * k, length( p - c3 - up ) - 0.36 * k ) );
      float tone = smoothstep( 0.0, 0.75, rest );
      float body = cover( d ) * mix( dots( tone * 1.15, 4.0 ), 1.0, step( vAge, 0.25 ) );
      float sh = cover( lightD );
      vec3 base = mix( col * mix( 0.48, 1.0, sh ), uLightsColor * 1.6 * ( 1.0 - sh ), uLightsOut );
      ink = cover( abs( d + 0.03 ) - 0.045 ) * tone * 0.8; a = body * 0.9; lit = base * a;
    } else if ( type == 3 ) {
      float cut = max( abs( p.x ) - 0.80 + 0.20 * p.y * ( vD.z - 0.5 ) * 2.0, abs( p.y ) - 0.62 - 0.22 * p.x * fract( vD.z * 7.0 ) );
      float k = step( 0.0, rest - 0.12 ) + smoothstep( 0.0, 0.12, rest ) * step( rest, 0.12 );
      float body = cover( cut + 0.10 );
      ink = cover( cut ) * k;
      vec3 base = mix( col, CHALK, 0.25 ) * ( vShade > 0.55 ? 1.0 : 0.45 );
      lit = mix( base, uLightsColor * glow * 0.9 * step( 0.55, vShade ), uLightsOut ) * body * k + col * glow * 0.5 * body * k * smoothstep( 0.75, 1.0, rest ); a = body * k;
    } else if ( type == 4 ) {
      vec2 q = vec2( p.x, p.y * 0.9 + 0.15 );
      float tri = max( -q.y - 0.55, max( dot( q, vec2( 0.86, 0.5 ) ), dot( q, vec2( -0.94, 0.34 ) ) ) - 0.42 );
      float body = cover( tri ), rim = body - cover( tri + 0.13 );
      float side = step( 0.0, p.x + p.y * 0.4 );
      float k = smoothstep( 0.0, 0.3, rest );
      float glint = pow( vShade, 6.0 );
      lit = ( col * glow * ( rim * mix( 0.35, 1.6, side ) ) + hot( col ) * glow * glint * body * 1.5 ) * k + INK * 3.0 * body * k; a = body * 0.85 * k;
    } else if ( type == 6 ) {
      // A drop with a waving tip, three flat tones like a drawn flame: edge, body, heart.
      float h = p.y * 0.5 + 0.5, k = 1.0 - vAge * vAge, t = uT * 9.0 + vD.z * 40.0;
      float x = p.x + ( sin( h * 4.6 - t ) * 0.24 + sin( h * 9.0 - t * 1.7 ) * 0.09 ) * h * h;
      float round = h < 0.3 ? sqrt( max( 1.0 - ( h - 0.3 ) * ( h - 0.3 ) / 0.09, 0.0 ) ) : pow( max( 1.0 - ( h - 0.3 ) / 0.7, 0.0 ), 0.85 );
      float w = round * 0.66 * k, d = abs( x ) - w, mid = abs( x ) - ( round * 0.66 - 0.2 - h * 0.12 ) * k, heart = abs( x ) - ( round * 0.66 - 0.42 - h * 0.35 ) * k;
      float body = cover( d ) * step( 0.02, w ), inner = cover( mid ), core = cover( heart );
      // Like gas: at its foot it burns in the light of the crew, above in the colours of any fire. Blue all over it would be water.
      vec3 warm = mix( vec3( 1.0, 0.16, 0.02 ), vec3( 1.0, 0.42, 0.04 ), inner ), foot = mix( col * 0.8, col * 1.2, inner );
      vec3 tone = mix( mix( foot, warm, smoothstep( 0.05, 0.42, h ) ), vec3( 1.0, 0.80, 0.28 ) * 1.5, core * smoothstep( 0.02, 0.3, h ) );
      lit = tone * glow * body; a = body * 0.92;
      ink = cover( d - 0.07 ) * 0.55 * k * step( 0.02, w );
    } else {
      float k = smoothstep( 0.0, 0.6, rest );
      float body = cover( r - 0.86 * k ); lit = mix( col, hot( col ), 0.4 ) * glow * 1.4 * body; a = body * 0.8;
      ink = cover( r - 0.86 * k - 0.16 ) * 0.7 * k;
    }
    ink *= inkK();
    outColor = vec4( lit + INK * ink * ( 1.0 - a ), clamp( a + ink * ( 1.0 - a ), 0.0, 1.0 ) );
    if ( outColor.a + lit.r + lit.g + lit.b < 0.003 ) discard;
  }