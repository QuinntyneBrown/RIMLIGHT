
  // Loop bounds that the compiler cannot see through are not unrolled: ten times quicker to compile. See GpuBakery.
  #ifndef K_ONE
    #define K_ONE 1
  #endif
  float kHash( float p ) { p = fract( p * 0.1031 ); p *= p + 33.33; p *= p + p; return fract( p ); }
  float kHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  vec2 kHash2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
  vec3 kHash3( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
  // Value noise that repeats every 'per' cells, so it can be baked into tiling textures. per = 1e5 for no repeat.
  float kNoise( vec2 p, vec2 per ) {
    vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
    float a = kHash( mod( i, per ) ), b = kHash( mod( i + vec2( 1, 0 ), per ) ), c = kHash( mod( i + vec2( 0, 1 ), per ) ), d = kHash( mod( i + vec2( 1, 1 ), per ) );
    return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
  }
  #ifdef K_LATTICE
    uniform sampler2D tLattice;
    float kNoise( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); return textureLod( tLattice, ( i + f + 0.5 ) / 256.0, 0.0 ).r; }
    float kNoise( vec3 p ) {
      vec3 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f );
      vec2 n = textureLod( tLattice, ( i.xy + vec2( 37.0, 17.0 ) * i.z + f.xy + 0.5 ) / 256.0, 0.0 ).rg;
      return mix( n.x, n.y, f.z );
    }
    float kFbm( vec2 p ) {
      float s = 0.5333 * kNoise( p ); p = p * 2.0 + 17.0; s += 0.2667 * kNoise( p ); p = p * 2.0 + 17.0; s += 0.1333 * kNoise( p );
      return s + 0.0667 * kNoise( p * 2.0 + 17.0 );
    }
    float kFbm( vec2 p, int oct ) {
      float a = 0.5, s = 0.0, n = 0.0;
      for ( int i = 0; i < oct * K_ONE; i++ ) { s += a * kNoise( p ); n += a; p = p * 2.0 + 17.0; a *= 0.5; }
      return s / n;
    }
  #else
    float kNoise( vec2 p ) { return kNoise( p, vec2( 1e5 ) ); }
    float kFbm( vec2 p, vec2 per, int oct ) {
      float a = 0.5, s = 0.0, n = 0.0;
      for ( int i = 0; i < oct * K_ONE; i++ ) { s += a * kNoise( p, per ); n += a; p = p * 2.0 + 17.0; per *= 2.0; a *= 0.5; }
      return s / n;
    }
    float kFbm( vec2 p ) { return kFbm( p, vec2( 1e5 ), 4 ); }
  #endif
  // x: distance to the nearest point, y: to the second nearest, zw: id of the nearest cell.
  vec4 kVoro( vec2 p, vec2 per, float jit ) {
    vec2 i = floor( p ), f = fract( p ); vec4 r = vec4( 8.0, 8.0, 0.0, 0.0 );
    for ( int y = -K_ONE; y <= K_ONE; y++ ) for ( int x = -K_ONE; x <= K_ONE; x++ ) {
      vec2 g = vec2( x, y ), id = mod( i + g, per ), o = g + 0.5 + ( kHash2( id ) - 0.5 ) * jit - f;
      float d = dot( o, o );
      if ( d < r.x ) { r.y = r.x; r.x = d; r.zw = id; } else if ( d < r.y ) r.y = d;
    }
    r.xy = sqrt( r.xy );
    return r;
  }
  // Distance to the border between Voronoi cells.
  float kVoroEdge( vec2 p, vec2 per, float jit ) {
    vec2 i = floor( p ), f = fract( p ), mg = vec2( 0.0 ), mr = vec2( 0.0 ); float md = 8.0;
    for ( int y = -K_ONE; y <= K_ONE; y++ ) for ( int x = -K_ONE; x <= K_ONE; x++ ) {
      vec2 g = vec2( x, y ), o = 0.5 + ( kHash2( mod( i + g, per ) ) - 0.5 ) * jit, r = g + o - f; float d = dot( r, r );
      if ( d < md ) { md = d; mr = r; mg = g; }
    }
    md = 8.0;
    for ( int y = -2 * K_ONE; y <= 2 * K_ONE; y++ ) for ( int x = -2 * K_ONE; x <= 2 * K_ONE; x++ ) {
      vec2 g = mg + vec2( x, y ), o = 0.5 + ( kHash2( mod( i + g, per ) ) - 0.5 ) * jit, r = g + o - f;
      if ( dot( mr - r, mr - r ) > 1e-5 ) md = min( md, dot( 0.5 * ( mr + r ), normalize( r - mr ) ) );
    }
    return md;
  }
  // Exact box-filtered coverage: crisp up close, correct average far away, never a moire.
  // d: signed distance to the middle of a stripe w wide; fw: size of a pixel along d.
  float kLine( float d, float w, float fw ) { fw = max( fw, 1e-6 ); return clamp( min( d + 0.5 * fw, 0.5 * w ) - max( d - 0.5 * fw, -0.5 * w ), 0.0, fw ) / fw; }
  float kStep( float d, float fw ) { return clamp( d / max( fw, 1e-6 ) + 0.5, 0.0, 1.0 ); }
  // Repeating stripes covering [n, n + duty] for every integer n.
  float kPulse( float x, float duty, float fw ) {
    fw = max( fw, 1e-6 ); float a = x - 0.5 * fw, b = x + 0.5 * fw;
    return clamp( ( floor( b ) * duty + min( fract( b ), duty ) - floor( a ) * duty - min( fract( a ), duty ) ) / fw, 0.0, 1.0 );
  }