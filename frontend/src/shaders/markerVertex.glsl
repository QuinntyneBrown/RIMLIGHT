
  in vec4 iA, iB, iC, iD, iE;
  out vec2 vP; flat out vec4 vB, vC, vD, vE; flat out float vKind; flat out float vPpm;
  void main() {
    int kind = int( iA.w + 0.5 ); vKind = iA.w; vB = iB; vC = iC; vD = iD; vE = iE;
    if ( iB.w <= 0.003 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    vec3 c = iA.xyz, eye = cameraPosition - c; float dist = length( eye );
    vPpm = projectionMatrix[1][1] * uResolution.y * 0.5 / dist;          // pixels per metre here
    vec3 w; float pull;
    if ( kind < 2 ) {
      // Lying on the floor; local +y runs away from the camera.
      vec2 away = -normalize( eye.xz + vec2( 1e-4 ) );
      vec3 up = vec3( away.x, 0.0, away.y ), right = vec3( -away.y, 0.0, away.x );
      float F = clamp( dist / max( eye.y, 0.4 ), 1.0, 5.0 );
      vB.z = F;
      vec2 h = kind == 1 ? vec2( 1.9 ) : iD.y > 0.5 ? vec2( 0.95, 0.70 + 0.36 * F ) : vec2( 0.95 );
      vP = position.xy * h; if ( kind == 0 && iD.y > 0.5 ) vP.y -= h.y - 0.95;
      w = c + right * vP.x + up * vP.y; pull = 0.045;
      float fx = sin( iB.x ), fz = cos( iB.x );
      vB.x = dot( vec2( fx, fz ), right.xz ); vB.y = dot( vec2( fx, fz ), up.xz );
    } else {
      vec3 r = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), u = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
      vP = position.xy * 1.35; vP.x = vP.x * 0.5 + 0.675; w = c + ( r * vP.x * iB.x + u * vP.y ) * iB.y; vPpm *= iB.y; pull = 2.2;
    }
    vec4 clip = projectionMatrix * viewMatrix * vec4( w, 1.0 );
    vec4 cn = projectionMatrix * viewMatrix * vec4( w + normalize( cameraPosition - w ) * pull, 1.0 );
    clip.z = cn.z / cn.w * clip.w; gl_Position = clip;
  }