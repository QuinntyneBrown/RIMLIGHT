
  attribute vec4 aAt, aDir, aCol; varying vec2 vP; varying vec4 vC; uniform float uLightsOut, uHonk, uTime;
  void main() {
    vec4 w = modelMatrix * vec4( aAt.xyz, 1.0 ); vec3 e = cameraPosition - w.xyz; float dist = length( e ); e /= dist;
    // A lens is bright from the front and a dull disc from the side.
    float front = max( 0.0, dot( e, aDir.xyz ) ), k = 0.10 + 0.90 * front * front * front;
    // One car after the other, each with a last flare.
    float d = uLightsOut * 1.12 - aDir.w; float on = 1.0 - smoothstep( 0.0, 0.05, d ); on += 0.9 * exp( -abs( d + 0.02 ) * 60.0 ) * step( 0.001, uLightsOut ) * step( uLightsOut, 0.999 );
    vC = vec4( aCol.rgb * k * on * ( 1.0 + 1.5 * uHonk ), front );
    float s = aAt.w * ( 1.0 + 0.35 * uHonk ); vP = position.xy * vec2( 1.7, 1.0 );
    vec3 X = normalize( cross( vec3( 0.0, 1.0, 0.0 ), e ) ), Y = cross( e, X );
    vec3 p = w.xyz + e * 0.10 + ( X * vP.x + Y * vP.y ) * s; if ( on < 0.004 ) p = vec3( 0.0, -900.0, 0.0 );
    gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
  }