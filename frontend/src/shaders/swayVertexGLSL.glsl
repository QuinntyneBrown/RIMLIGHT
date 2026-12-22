
  attribute float aSway;
  uniform float uTime; uniform vec3 uSway;
  vec3 kWind( vec3 w, float k ) {
    float t = uTime * uSway.y, g = sin( w.x * 0.21 + t * 0.7 ) * 0.5 + sin( w.z * 0.17 - t * 0.43 + 1.3 ) * 0.5;
    vec3 d = vec3( sin( t * 1.1 + w.x * 0.6 + w.y * 0.4 ) * 0.6 + g, sin( t * 1.7 + w.z * 0.9 + w.x ) * 0.22, cos( t * 0.9 + w.z * 0.7 ) * 0.55 + g * 0.4 );
    d += uSway.z * vec3( sin( t * 7.3 + w.y * 9.0 + w.x * 5.0 ), sin( t * 6.1 + w.x * 8.0 ), cos( t * 8.7 + w.z * 9.0 ) ) * 0.35;
    return d * k * k * uSway.x;
  }