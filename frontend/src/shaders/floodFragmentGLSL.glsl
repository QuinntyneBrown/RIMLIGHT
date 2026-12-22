
  varying vec2 vQ; varying vec3 vC; varying float vK; uniform float uTime;
  void main() {
    // On the rim of a quad the varyings run past its corners: whatever goes into pow() must be clamped.
    float a;
    if ( vK < 0.5 ) { vec2 e = abs( vQ ); a = smoothstep( 1.0, 0.86, max( e.x, e.y ) ) * ( 0.75 + 0.25 * smoothstep( 1.1, 0.0, length( vQ ) ) ); }
    else if ( vK < 2.5 ) { float d = length( vQ ); if ( d >= 1.0 ) discard; float g = 1.0 - d; a = g * g * g * 0.5 + pow( g, 10.0 ) * 1.3; }
    else if ( vK < 3.5 ) { float s = max( 0.0, 1.0 - abs( vQ.x ) ); a = s * s * ( 3.0 - 2.0 * s ) * pow( max( 0.0, 1.0 - vQ.y ), 1.5 ) * smoothstep( 0.0, 0.02, vQ.y ); }
    else a = max( 0.0, 1.0 - length( vQ ) );
    gl_FragColor = vec4( vC * a, 1.0 );
  }