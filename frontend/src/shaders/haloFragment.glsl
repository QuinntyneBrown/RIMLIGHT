
  in vec2 vP; uniform vec3 uAt, uColor; uniform float uAir, uHeld, uHotK;
  void main() {
    float r = length( vP ), h = max( uAt.y, 0.0 );
    float soft = 0.10 + h * 0.13;
    float blob = ( 1.0 - smoothstep( 0.05, 0.13 + soft, r ) ) * mix( 0.72, 0.26, clamp( h / 3.2, 0.0, 1.0 ) );
    // The drop ring closes on the shadow as the ball comes down: height at a glance.
    float R = 0.17 + h * 0.105;
    float ring = cover( abs( r - R ) - 0.011 ) * uAir * smoothstep( 0.25, 0.7, h ) * ( 1.0 - uHeld );
    float seg = step( 0.30, fract( atan( vP.y, vP.x ) / 6.2831853 * 12.0 + uT * 0.25 ) );
    float line = ring * seg;
    float back = cover( abs( r - R ) - 0.026 ) * uAir * smoothstep( 0.25, 0.7, h ) * ( 1.0 - uHeld ) * seg * 0.55 * inkK();
    vec3 rc = mix( CHALK * 1.05, uColor * 2.4, uHotK );
    float pool = exp( -r * r / ( 0.10 + h * 0.18 ) ) * uHotK * 0.55 / ( 1.0 + h * 0.9 );
    float a = max( blob * ( 1.0 - uHotK * 0.8 ), max( line * 0.92, back ) );
    outColor = vec4( INK * a * ( 1.0 - line ) + rc * line * 0.92 + uColor * pool, a );
  }