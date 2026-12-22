
  in vec4 iA, iB, iC, iD, iE;    // pos, birth | vel, life | colour, glow | type, size, seed, spin | gravity, drag, bounce, grow
  out vec2 vP; flat out vec4 vC, vD; out float vAge; out float vShade;
  vec3 at( float t ) {
    float k = iE.y; vec3 p = iA.xyz;
    if ( k > 0.01 ) {
      float e = ( 1.0 - exp( -k * t ) ) / k;
      p += iB.xyz * e; p.y -= iE.x * ( t - e ) / k;
      p.y = max( p.y, iD.y * 0.5 );
      return p;
    }
    float g = max( iE.x, 0.01 ), y0 = max( iA.y - iD.y * 0.5, 0.0 );
    float v0 = iB.y, t1 = ( v0 + sqrt( v0 * v0 + 2.0 * g * y0 ) ) / g;
    if ( t < t1 ) return p + iB.xyz * t - vec3( 0.0, 0.5 * g * t * t, 0.0 );
    // Two bounces, then it lies there.
    vec2 h = p.xz + iB.xz * t1; float v1 = iE.z * ( g * t1 - v0 ), s = t - t1, d1 = 2.0 * v1 / g;
    if ( s < d1 ) return vec3( h.x + iB.x * 0.6 * s, v1 * s - 0.5 * g * s * s + iD.y * 0.5, h.y + iB.z * 0.6 * s );
    h += iB.xz * 0.6 * d1; s -= d1; float v2 = v1 * iE.z, d2 = 2.0 * v2 / g;
    if ( s < d2 ) return vec3( h.x + iB.x * 0.35 * s, v2 * s - 0.5 * g * s * s + iD.y * 0.5, h.y + iB.z * 0.35 * s );
    h += iB.xz * 0.35 * d2;
    return vec3( h.x, iD.y * 0.35, h.y );
  }
  void main() {
    float t = uT - iA.w, age = t / iB.w;
    vP = position.xy; vC = iC; vD = iD; vAge = age; vShade = 1.0;
    if ( age < 0.0 || age >= 1.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    int type = int( iD.x + 0.5 );
    vec3 p = at( t );
    vec4 c = viewMatrix * vec4( p, 1.0 );
    float px = -c.z / ( projectionMatrix[1][1] * uResolution.y * 0.5 );
    if ( type == 0 ) {
      // Length is the distance covered during a short exposure.
      vec3 q = at( max( t - 0.034, 0.0 ) );
      vec4 d = viewMatrix * vec4( q, 1.0 );
      vec2 ax = c.xy - d.xy; float L = length( ax ); ax = L > 1e-4 ? ax / L : vec2( 0.0, 1.0 );
      float w = max( iD.y * ( 1.0 - age * 0.6 ), px * 1.3 );
      vec2 mid = ( c.xy + d.xy ) * 0.5;
      c.xy = mid + ax * position.y * ( L * 0.5 + w * 1.2 ) + vec2( ax.y, -ax.x ) * position.x * w;
    } else if ( type == 3 || type == 4 ) {
      float a = iD.w * t + iD.z * 40.0, b = iD.w * 0.73 * t + iD.z * 17.0;
      float rest = step( p.y, iD.y * 0.36 );
      vec3 r = normalize( vec3( cos( a ), sin( b ) * ( 1.0 - rest ), sin( a ) ) ), n = normalize( mix( vec3( sin( b ), cos( a * 0.7 ), cos( b ) ), vec3( 0.0, 1.0, 0.02 ), rest ) );
      vec3 u = normalize( cross( n, r ) ); r = cross( u, n );
      vShade = abs( dot( n, normalize( vec3( -0.4, 0.8, 0.45 ) ) ) );
      p += ( r * position.x + u * position.y * ( type == 4 ? 1.5 : 1.0 ) ) * iD.y;
      c = viewMatrix * vec4( p + normalize( cameraPosition - p ) * 0.03, 1.0 );
    } else if ( type == 6 ) {
      vec3 w = iB.xyz * exp( -iE.y * t ); vec2 up = ( viewMatrix * vec4( w.x, max( w.y, 0.0 ) + 0.6, w.z, 0.0 ) ).xy;
      up = length( up ) > 1e-3 ? normalize( up ) : vec2( 0.0, 1.0 );
      float s = max( iD.y * mix( 1.0, iE.w, age ), px * 2.0 );
      c.xy += up * ( position.y * 1.55 + 0.7 ) * s + vec2( up.y, -up.x ) * position.x * s * 0.95;
      c.z += 0.03;
    } else {
      float s = iD.y * mix( 1.0, iE.w, 1.0 - pow( 1.0 - age, 2.5 ) );
      float a = iD.w * t + iD.z * 6.28; float cs = cos( a ), sn = sin( a );
      c.xy += mat2( cs, sn, -sn, cs ) * position.xy * max( s, px * 1.2 );
      c.z += 0.04;
    }
    gl_Position = projectionMatrix * c;
  }