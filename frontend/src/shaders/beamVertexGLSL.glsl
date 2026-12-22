
  attribute vec4 aAt, aDir, aCol; varying vec3 vQ; varying vec4 vC; uniform float uLightsOut, uHonk;
  void main() {
    vec3 A = ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz, ax = aDir.xyz; float t = position.y * 0.5 + 0.5, L = aCol.w, r = mix( 0.12, L * 0.20, t );
    vec3 p = A + ax * L * t, side = normalize( cross( ax, cameraPosition - p ) ); float facing = abs( dot( ax, normalize( cameraPosition - p ) ) );
    p += side * position.x * r; vQ = vec3( position.x * r, t, r ); float on = 1.0 - smoothstep( 0.0, 0.05, uLightsOut * 1.12 - aDir.w );
    vC = vec4( aCol.rgb * on * ( 1.0 + 1.6 * uHonk ) * smoothstep( 0.99, 0.80, facing ), 1.0 ); if ( on < 0.004 ) p = vec3( 0.0, -900.0, 0.0 );
    gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
  }