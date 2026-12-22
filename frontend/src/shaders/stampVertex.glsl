
  in vec4 iA, iB, iC, iD, iE;
  out vec2 vP; flat out vec4 vC, vD, vE; flat out float vAge;
  void main() {
    float age = ( uT - iA.w ) / iB.x;
    vP = position.xy; vC = iC; vD = iD; vE = iE; vAge = age;
    if ( age < 0.0 || age >= 1.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    float size = mix( iB.y, iB.z, 1.0 - pow( 1.0 - age, max( iE.w, 1.0 ) ) );
    float c = cos( iB.w ), s = sin( iB.w );
    vec3 right, up;
    if ( iD.y < 0.5 ) { right = vec3( c, 0.0, s ); up = vec3( s, 0.0, -c ); }
    else {
      vec3 r = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] );
      vec3 u = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
      right = r * c + u * s; up = u * c - r * s;
    }
    vec3 w = iA.xyz + ( right * position.x + up * position.y ) * size;
    vec4 clip = projectionMatrix * viewMatrix * vec4( w, 1.0 );
    // Depth is taken a little closer to the lens: never z-fights with paint or planks. A negative
    // lift puts the drawing behind the bodies, so that a dunker stands black against his own light.
    vec3 near = w + normalize( cameraPosition - w ) * ( iD.y < 0.5 ? 0.035 : iE.x );
    vec4 cn = projectionMatrix * viewMatrix * vec4( near, 1.0 );
    clip.z = cn.z / cn.w * clip.w;
    gl_Position = clip;
  }