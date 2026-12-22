
  in vec2 vP; flat in vec4 vC, vD, vE; flat in float vAge;
  const float TAU = 6.2831853;

  /** Smooth noise around the circle, without a seam. */
  float around( float th, float n, float seed ) {
    float x = ( th / TAU + 0.5 ) * n, i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( h11( mod( i, n ) + seed ), h11( mod( i + 1.0, n ) + seed ), f );
  }
  /** Star polygon radius at an angle: spikes of uneven length. */
  float star( float th, float n, float seed, float inner ) {
    float k = th / TAU * n; float i = floor( k ), f = abs( fract( k ) - 0.5 ) * 2.0;
    float len = mix( 0.62, 1.0, h11( i + seed * 17.0 ) );
    return mix( len, inner, 1.0 - pow( 1.0 - f, 1.25 ) );
  }

  void main() {
    vec2 p = vP; float r = length( p ), age = vAge, seed = vD.z, p0 = vD.w;
    float th = atan( p.y, p.x );
    vec3 col = vC.rgb; float glow = vC.w * litK();
    vec3 lit = vec3( 0.0 ); float a = 0.0; float ink = 0.0;
    float out1 = 1.0 - age;
    int type = int( vD.x + 0.5 );

    if ( type == 0 ) {
      if ( r > 1.0 ) discard;
      float W = p0 * ( 0.30 + 0.70 * out1 * out1 ) + 0.004;
      // One turn of the wrist: heavy where the brush lands, thin where it leaves.
      float turn = fract( th / TAU + seed ), press = mix( 1.0, 0.30, smoothstep( 0.05, 0.95, turn ) ) * smoothstep( 1.0, 0.965, turn );
      float w = W * press * ( 0.80 + 0.40 * around( th, 11.0, seed * 40.0 ) );
      float R = 0.90 - W + ( around( th, 5.0, seed * 70.0 ) - 0.5 ) * W * 0.9;
      float rho = ( r - R ) / max( w, 1e-3 );
      // Bristles run along the stroke and let go one after the other.
      float hair = n21( vec2( rho * 3.4 + seed * 60.0, turn * 9.0 ) ) * 0.6 + n21( vec2( rho * 8.0 + seed * 20.0, turn * 21.0 ) ) * 0.4;
      float dry = smoothstep( -0.06, 0.06, hair - ( age * 0.95 - 0.16 + turn * 0.30 ) );
      float body = cover( abs( r - R ) - w ) * dry;
      float core = cover( abs( r - R + w * 0.22 ) - w * 0.34 * ( 1.0 - age ) ) * dry * smoothstep( 0.95, 0.35, turn );
      ink = cover( abs( r - R - w * 0.75 ) - w * 0.55 ) * dry * ( 1.0 - body ) ;
      float k = smoothstep( 1.0, 0.45, age );
      lit = col * glow * body * mix( 0.75, 1.0, k ) + hot( col ) * glow * 1.8 * core * k;
      a = body;
    } else if ( type == 1 ) {
      if ( r > 1.0 ) discard;
      // Cartoon dust: a wreath of round puffs that drift apart and shrink.
      float n = 11.0, k = ( th / TAU + 0.5 ) * n, base = floor( k ), d = 9.0, sh = 9.0;
      for ( int i = -1; i <= 1; i++ ) for ( int j = 0; j < 2; j++ ) {
        float id = mod( base + float( i ), n ), s = id + seed * 37.0 + float( j ) * 50.0;
        float at = ( base + float( i ) + 0.5 + ( h11( s ) - 0.5 ) * 0.8 ) / n * TAU - 3.14159265, rr = ( j == 0 ? 0.80 : 0.62 ) + h11( s + 3.0 ) * 0.10;
        float size = ( j == 0 ? 0.145 : 0.10 ) * mix( 0.6, 1.2, h11( s + 7.0 ) ) * mix( 1.1, 0.35, age * age ) * smoothstep( 1.0, 0.7, age + h11( s + 11.0 ) * 0.25 );
        vec2 c = vec2( cos( at ), sin( at ) ) * rr;
        d = min( d, length( p - c ) - size ); sh = min( sh, length( p - c - vec2( -0.22, 0.30 ) * size ) - size * 0.80 );
      }
      float tone = smoothstep( 1.05, 0.35, age );
      float body = cover( d ) * mix( dots( tone * 1.1, 5.0 ), 1.0, step( age, 0.30 ) );
      float light = cover( sh );
      // Dust has no light of its own: in the dark only its edge catches the owner's colour.
      vec3 dust = mix( col * mix( 0.45, 1.0, light ), uLightsColor * 1.3 * ( 1.0 - light ), uLightsOut );
      ink = cover( abs( d + 0.006 ) - 0.012 ) * tone * 0.9;
      a = body * 0.9; lit = dust * a;
    } else if ( type == 2 ) {
      if ( r > 1.0 ) discard;
      float reach = 1.0 - pow( 1.0 - min( age * 9.0, 1.0 ), 3.0 );
      // A web, not a tiling: cells in polar space, long near the rim and crushed in the middle.
      float n = 13.0; vec2 q = vec2( ( th / TAU + 0.5 ) * n, log( max( r, 0.02 ) + 0.10 ) * 2.7 + seed * 40.0 );
      q += ( vec2( n21( p * 4.0 + seed * 11.0 ), n21( p * 4.0 + seed * 23.0 ) ) - 0.5 ) * 0.7;
      float e = 9.0; {
        vec2 g0 = floor( q ), f0 = fract( q ), mr = vec2( 0.0 ), mg = vec2( 0.0 ); float md = 8.0;
        for ( int j = -1; j <= 1; j++ ) for ( int i = -1; i <= 1; i++ ) {
          vec2 g = vec2( float( i ), float( j ) ), id = g0 + g; id.x = mod( id.x, n );
          vec2 d = g + h22( id + seed * 7.0 ) * 0.9 - f0; float dd = dot( d, d );
          if ( dd < md ) { md = dd; mr = d; mg = g; }
        }
        for ( int j = -2; j <= 2; j++ ) for ( int i = -2; i <= 2; i++ ) {
          vec2 g = mg + vec2( float( i ), float( j ) ), id = g0 + g; id.x = mod( id.x, n );
          vec2 d = g + h22( id + seed * 7.0 ) * 0.9 - f0;
          if ( dot( mr - d, mr - d ) > 1e-5 ) e = min( e, dot( 0.5 * ( mr + d ), normalize( d - mr ) ) );
        }
      }
      // Some cracks run far, others stop early.
      float far = mix( 0.42, 1.0, around( th, 13.0, seed * 90.0 ) );
      float taper = clamp( ( reach * far - r ) * 3.0, 0.0, 1.0 );
      float w = mix( 0.115, 0.035, r ) * taper;
      float line = cover( e - w ) * step( 0.001, taper );
      float hub = cover( r - 0.10 * reach - 0.05 * around( th, 9.0, seed * 30.0 ) );
      line = max( line, hub );
      float fade = smoothstep( 1.0, 0.60, age ), heat = smoothstep( 0.34, 0.0, age );
      ink = line * fade * ( 1.0 - heat * 0.5 );
      float seam = cover( e - w * 0.55 ) * step( 0.001, taper );
      lit = mix( col, hot( col ), heat ) * glow * seam * heat * 1.7;
      // Lifted edges catch the light on one side.
      float lip = cover( abs( e - w - 0.028 ) - 0.022 ) * step( 0.02, taper ) * step( 0.0, sin( th * 3.0 + seed * 30.0 ) + 0.4 ) * ( 1.0 - line );
      lit += mix( CHALK * 0.42, col * glow * 0.30, uLightsOut ) * lip * fade * 0.7; a = lip * fade * 0.5;
    } else if ( type == 3 ) {
      float bend = p.y - p0 * ( p.x * p.x - 0.3 );
      float grain = n21( vec2( p.x * 9.0, p.y * 60.0 ) + seed * 50.0 );
      float s1 = abs( bend - 0.16 ) - 0.055 * smoothstep( 1.0, 0.1, abs( p.x ) );
      float s2 = abs( bend + 0.14 ) - 0.085 * smoothstep( 1.0, 0.2, abs( p.x + 0.1 ) );
      float m = max( cover( s1 ), cover( s2 ) ) * smoothstep( 0.25, 0.55, grain + ( 1.0 - abs( p.x ) ) * 0.35 );
      ink = m * smoothstep( 1.0, 0.45, age ) * 0.55;
    } else if ( type == 4 ) {
      float n = max( p0, 5.0 ); float open = smoothstep( 0.35, 1.0, age );
      float R0 = star( th + 3.1416, n, seed, 0.34 ), R1 = star( th + 3.1416, n, seed, 0.26 ) * 0.86;
      float hole = open * 0.92;
      float body = cover( r - R1 ) * ( 1.0 - cover( r - R1 * hole ) );
      float core = cover( r - R1 * 0.60 * ( 1.0 - open ) );
      ink = cover( r - R0 * 0.98 ) * ( 1.0 - cover( r - R0 * hole ) );
      float tone = dots( smoothstep( 0.1, 0.75, r / R1 ), 5.0 ) * 0.35;
      float wire = max( cover( abs( r - R1 ) - 0.016 ), cover( abs( r - R1 * hole ) - 0.011 ) * step( 0.02, open ) ) * out1;
      vec3 day = col * body * ( 1.0 - tone ) + hot( col ) * 2.0 * core;
      vec3 night = col * body * 0.16 + hot( col ) * ( wire * 1.7 + core * core * 1.1 );
      lit = glow * mix( day, night, uLightsOut );
      a = mix( max( body, core ), max( wire, body * 0.25 ), uLightsOut );
    } else if ( type == 5 ) {
      // A cut: the blade runs from left to right, then closes behind itself. Pointed at both ends at any time.
      float head = mix( -1.0, 1.0, 1.0 - pow( 1.0 - min( age * 3.2, 1.0 ), 2.0 ) ), tail = mix( -1.0, 0.98, smoothstep( 0.22, 1.0, age ) );
      float x = p.x, y = p.y - 0.20 * ( x * x - 0.3 );
      float ends = smoothstep( head, head - 0.55, x ) * smoothstep( tail, tail + 0.40, x );
      float w = 0.074 * ends * smoothstep( 1.0, 0.0, abs( x + 0.12 ) );
      float body = cover( abs( y ) - w ) * step( 0.002, w ), core = cover( abs( y - w * 0.16 ) - w * 0.52 ) * step( 0.012, w );
      // Stray strokes beside it, as if drawn with the same flick of the wrist.
      float stray = 0.0, k = floor( ( y + 0.42 ) / 0.12 ), h = h11( k + seed * 61.0 ), h2 = h11( k + seed * 17.0 );
      float sx = x - ( h - 0.5 ) * 0.8, sw = 0.017 * smoothstep( 0.55 * mix( 0.5, 1.0, h2 ), 0.0, abs( sx ) ) * ends;
      if ( h2 > 0.35 && k >= 0.0 && k < 7.0 && k != 3.0 ) stray = cover( abs( y + 0.42 - ( k + 0.5 ) * 0.12 ) - sw ) * step( 0.002, sw );
      ink = max( cover( abs( y + 0.020 ) - w - 0.022 * smoothstep( 0.0, 0.05, w ) ) * step( 0.004, w ), stray * step( h, 0.4 ) * ( 1.0 - uLightsOut ) );
      lit = col * glow * max( body, stray ) + hot( col ) * glow * 1.9 * core; a = max( body, stray * step( 0.4, h ) );
    } else if ( type == 6 ) {
      float pop = sin( min( age * 1.25, 1.0 ) * 3.1416 );
      vec2 q = abs( p ) / max( pop, 0.02 );
      float s = pow( q.x, 0.5 ) + pow( q.y, 0.5 ) - 0.98;
      vec2 d = abs( mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * p ) / max( pop, 0.02 );
      float s2 = pow( d.x, 0.5 ) + pow( d.y, 0.5 ) - 0.66;
      float arm = cover( s * 0.5 ), mid = cover( s2 * 0.5 );
      float ring = cover( abs( r - mix( 0.15, 0.95, 1.0 - out1 * out1 ) ) - 0.022 * out1 );
      lit = hot( col ) * glow * 2.4 * max( arm, mid ) + col * glow * ring * 1.3 + col * glow * 0.35 * exp( -r * 5.0 ) * pop;
      a = max( max( arm, mid ), ring );
      ink = cover( s * 0.5 - 0.035 ) * 0.7;
    } else if ( type == 7 ) {
      // Straight down is -y. Rays leave the net and fan out like a skirt.
      float down = atan( p.x, -p.y );
      float n = 15.0; float k = ( down / 1.15 * 0.5 + 0.5 ) * n; float id = floor( k );
      float on = step( abs( down ), 1.15 );
      float h = h11( id + seed * 91.0 );
      float lane = abs( fract( k ) - 0.5 ) / n * 2.3 * r;
      float from = mix( 0.05, 0.75, smoothstep( 0.12, 1.0, age + h * 0.12 ) ), to = mix( 0.18, 0.72 + h * 0.28, 1.0 - pow( out1, 3.0 ) );
      float ray = cover( lane - 0.021 * ( 1.0 - smoothstep( from, to, r ) * 0.75 ) * out1 ) * smoothstep( from - 0.01, from + 0.01, r ) * smoothstep( to + 0.01, to - 0.01, r ) * on;
      lit = col * glow * ray * 1.3 + hot( col ) * glow * 1.7 * ray * step( 0.5, h );
      a = ray; ink = 0.0;
    } else if ( type == 8 ) {
      if ( r > 1.0 ) discard;
      float f = pow( 1.0 - r, max( p0, 1.0 ) );
      lit = col * glow * f * out1 * out1;
    } else if ( type == 9 ) {
      if ( r > 1.0 ) discard;
      float n = 64.0, k = ( th / TAU + 0.5 ) * n, id = floor( k ), h = h11( id + seed * 53.0 ), h2 = h11( id * 1.7 + seed * 31.0 );
      float go = 1.0 - out1 * out1 * out1;
      float from = mix( 0.16, 0.86, go ) * mix( 0.8, 1.1, h2 ), to = min( 1.0, from + mix( 0.10, 0.36, h ) * ( 1.0 - age * 0.6 ) );
      float along = ( r - from ) / max( to - from, 1e-3 );
      float w = 0.42 * smoothstep( 0.0, 0.25, along ) * ( 1.0 - along ) * mix( 0.5, 1.0, h2 ) * out1;
      float px = n / ( TAU * r ) * length( vec2( dFdx( r ), dFdy( r ) ) );
      float hatch = smoothstep( w + px, w - px, abs( fract( k ) - 0.5 ) ) * step( 0.0, along ) * step( along, 1.0 ) * step( 0.25, h ) * step( 0.002, w );
      float light = step( 0.62, h2 );
      ink = hatch * ( 1.0 - light );
      lit = col * glow * hatch * max( light, uLightsOut * 0.7 ) * 1.4; a = hatch * light;
    } else if ( type == 11 ) {
      if ( r > 1.0 ) discard;
      float grow = 1.0 - pow( 1.0 - min( age * 4.0, 1.0 ), 3.0 );
      // Thin splashes thrown outward, each with its own reach.
      float k1 = ( th / TAU + 0.5 ) * 19.0, k2 = ( th / TAU + 0.5 ) * 37.0;
      float s1 = h11( floor( k1 ) + seed * 50.0 ), s2 = h11( floor( k2 ) + seed * 80.0 );
      float arm = s1 * s1 * 0.52 * pow( 1.0 - abs( fract( k1 ) - 0.5 ) * 2.0, 2.4 ) + s2 * s2 * 0.26 * pow( 1.0 - abs( fract( k2 ) - 0.5 ) * 2.0, 2.0 );
      float d = r - ( 0.32 + 0.10 * around( th, 7.0, seed * 20.0 ) + arm ) * grow;
      for ( int i = 0; i < 9; i++ ) {
        float s = float( i ) + seed * 71.0; float a0 = h11( s ) * TAU, l = mix( 0.52, 0.94, h11( s + 9.0 ) ) * grow, sz = mix( 0.018, 0.060, h11( s + 4.0 ) );
        vec2 dir = vec2( cos( a0 ), sin( a0 ) ), q = p - dir * l; q = vec2( dot( q, dir ) * 0.55, dot( q, vec2( -dir.y, dir.x ) ) );
        d = min( d, length( q ) - sz );
      }
      float tone = smoothstep( 1.0, 0.35, age ) * 1.12;
      float m = cover( d ) * mix( dots( tone, 6.0 ), 1.0, step( age, 0.35 ) );
      ink = m * 0.92;
      float wire = cover( abs( d + 0.014 ) - 0.009 ) * smoothstep( 0.0, 0.5, out1 );
      lit = uLightsOut * glow * ( col * m * 0.07 + mix( col, hot( col ), 0.4 ) * wire * 1.3 );
      a = uLightsOut * max( m * 0.2, wire );
    } else {
      if ( r > 1.0 ) discard;
      float n = max( p0, 4.0 ); float beat = floor( age * 14.0 );
      float grow = 1.0 - pow( 1.0 - min( age * 3.0, 1.0 ), 2.0 );
      float best = 9.0;
      for ( int i = 0; i < 9; i++ ) {
        if ( float( i ) >= n ) break;
        float s = float( i ) + seed * 23.0 + beat * 3.7;
        float base = ( float( i ) + h11( s ) * 0.8 ) / n * TAU;
        float bend = ( n11( r * 9.0 + s * 5.0 ) - 0.5 ) * 0.9 + ( n11( r * 22.0 + s * 9.0 ) - 0.5 ) * 0.35;
        float d = abs( mod( th - base - bend + 3.1416, TAU ) - 3.1416 ) * r;
        float len = grow * mix( 0.55, 1.0, h11( s + 4.0 ) );
        best = min( best, d + step( len, r ) * 9.0 + r * 0.004 );
      }
      float fade = out1;
      float line = cover( best - 0.016 * fade - 0.003 ), halo = exp( -best * 26.0 ) * step( best, 1.0 );
      lit = hot( col ) * glow * 2.0 * line * fade + col * glow * 0.5 * halo * fade; a = line * fade;
    }

    ink *= inkK();
    outColor = vec4( lit + INK * ink * ( 1.0 - a ), clamp( a + ink * ( 1.0 - a ), 0.0, 1.0 ) );
    if ( outColor.a + lit.r + lit.g + lit.b < 0.002 ) discard;
  }