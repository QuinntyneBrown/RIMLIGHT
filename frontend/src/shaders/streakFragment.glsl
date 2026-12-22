
  in vec2 vP; in float vLen; uniform float uHeat; uniform vec3 uColor;
  float tongue( vec2 p, float w, float len, float t ) {
    float y = p.y / ( 1.0 + len * 2.3 );
    float wob = ( n21( vec2( p.x * 0.9 + 7.0, p.y * 0.9 - t * 7.0 ) ) - 0.5 ) * 1.5 * clamp( y + 0.25, 0.0, 1.0 );
    float lick = n21( vec2( p.x * 1.7, p.y * 0.55 - t * 5.0 ) );
    float half1 = w * sqrt( clamp( 1.0 - max( y, 0.0 ), 0.0, 1.0 ) ) * ( 1.0 - 0.75 * clamp( y, 0.0, 1.0 ) * lick );
    float body = p.y < 0.0 ? length( p ) - w : abs( p.x + wob ) - half1;
    return y > 1.0 ? 1.0 : body;
  }
  void main() {
    float t = floor( uT * 24.0 ) / 24.0;           // drawn on twos, like the rest of the ink
    float r = length( vP );
    // The halo is gone before the card ends, whatever its length.
    float edge = max( abs( vP.x ) / 2.7, max( -vP.y / 2.7, vP.y / ( 2.4 + vLen * 2.6 ) ) );
    float halo = exp( -max( r - 1.0, 0.0 ) * 1.7 ) * 0.42 * smoothstep( 1.0, 0.45, edge );
    float outer = cover( tongue( vP, 1.42, vLen, t ) ), mid = cover( tongue( vP, 1.20, vLen * 0.72, t + 3.1 ) ), core = cover( tongue( vP, 1.05, vLen * 0.42, t + 6.7 ) );
    float tail = clamp( vP.y / ( 1.0 + vLen * 2.3 ), 0.0, 1.0 );
    float body = outer * dots( 1.12 - tail * 0.75, 4.0 );
    vec3 c = uColor * ( halo + body * 1.1 ) + uColor * mid * 1.5 + hot( uColor ) * core * 2.6;
    outColor = vec4( c * uHeat, max( body, mid ) * 0.65 * uHeat );
  }