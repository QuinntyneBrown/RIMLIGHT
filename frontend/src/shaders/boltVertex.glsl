
  in vec4 iA, iB, iC, iD;           // from, birth | to, life | colour, glow | width, sway, seed, sag
  out float vS; out float vV; flat out vec4 vC; flat out float vAge; flat out float vSeed; flat out float vBeat;
  float zig( float s, float f, float seed ) {
    float x = s * f + seed, i = floor( x ); return mix( h11( i ), h11( i + 1.0 ), x - i ) - 0.5;
  }
  void main() {
    float age = ( uT - iA.w ) / iB.w; vAge = age; vC = iC; vSeed = iD.z;
    if ( age < 0.0 || age >= 1.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    float beat = floor( ( uT + iD.z ) * 26.0 ); vBeat = beat;
    float seed = iD.z * 97.0 + beat * 13.7;
    float s = position.x; vS = s; vV = position.y;
    vec3 dir = iB.xyz - iA.xyz; float L = max( length( dir ), 1e-3 );
    vec3 e = normalize( cameraPosition - mix( iA.xyz, iB.xyz, s ) );
    vec3 side = normalize( cross( dir, e ) + vec3( 1e-5 ) );
    vec3 lift = cross( side, dir / L );
    float pin = min( 1.0, min( s, 1.0 - s ) * 7.0 );
    float amp = iD.y * L * pin;
    float a = zig( s, 5.0, seed ) * 1.0 + zig( s, 13.0, seed + 40.0 ) * 0.5 + zig( s, 34.0, seed + 90.0 ) * 0.22;
    float b = zig( s, 6.0, seed + 200.0 ) * 0.7 + zig( s, 17.0, seed + 300.0 ) * 0.35;
    vec3 p = mix( iA.xyz, iB.xyz, s ) + side * a * amp + lift * b * amp + vec3( 0.0, iD.w * 4.0 * s * ( 1.0 - s ), 0.0 );
    float dist = length( cameraPosition - p ), px = dist / ( projectionMatrix[1][1] * uResolution.y * 0.5 );
    float w = max( iD.x, px * 2.2 );
    gl_Position = projectionMatrix * viewMatrix * vec4( p + side * position.y * w + e * 0.06, 1.0 );
  }