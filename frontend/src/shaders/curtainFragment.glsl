
  in vec2 vP; in float vT; uniform vec3 uWaveColor;
  void main() {
    // Brush hairs of light, each with its own length. Clamped: under MSAA the height can be a hair above 1.
    float id = floor( vP.x ), y = clamp( vP.y, 0.0, 1.0 ), k = smoothstep( 1.4, 0.6, vT ), h = h11( id );
    float tip = 0.22 + 0.78 * h * h, f = max( 1.0 - y / tip, 0.0 );
    float hair = cover( abs( vP.x - id - 0.5 ) - 0.5 * f ) * step( 0.001, f );
    float wash = ( 1.0 - y ) * ( 1.0 - y );
    outColor = vec4( ( uWaveColor * ( hair * ( 0.5 + 1.5 * f ) + 0.20 * wash ) + hot( uWaveColor ) * hair * f * f * f * f * 3.0 ) * k, hair * ( 0.25 + 0.5 * f ) * k );
  }