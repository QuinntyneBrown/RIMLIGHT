
  uniform vec4 uSole[ 2 ], uRise, uMass;
  uniform vec2 uBody;
  varying vec2 vAt;
  float off( const in vec2 a, const in vec2 b, out float t ) {
    vec2 p = vAt - a, d = b - a;
    t = clamp( dot( p, d ) / max( dot( d, d ), 1e-6 ), 0.0, 1.0 );
    return length( p - d * t ) / uBody.x;
  }
  float sole( const in vec4 s, const in vec2 rise ) {
    float t, d = off( s.xy, s.zw, t ), y = max( 0.0, mix( rise.x, rise.y, min( 1.0, t * 1.5 ) ) );
    return 0.88 * exp( - 11.0 * y ) * smoothstep( 0.115 + 0.6 * y, 0.045, d );
  }
  void main() {
    float t, d = off( 0.5 * ( uSole[ 0 ].xy + uSole[ 0 ].zw ), 0.5 * ( uSole[ 1 ].xy + uSole[ 1 ].zw ), t ), wide = 0.27 + 0.2 * uBody.y;
    float shade = 0.56 * exp( - d * d / ( wide * wide ) ) / ( 1.0 + 1.6 * uBody.y );
    // Whoever sits or lies has more on the ground than his feet.
    vec2 h = ( vAt - uMass.xz ) / uBody.x;
    float seat = 0.6 * exp( - dot( h, h ) / 0.09 ) * smoothstep( 0.75, 0.15, uMass.y );
    float light = ( 1.0 - shade ) * ( 1.0 - seat ) * ( 1.0 - sole( uSole[ 0 ], uRise.xy ) ) * ( 1.0 - sole( uSole[ 1 ], uRise.zw ) );
    gl_FragColor = vec4( 0.0033, 0.003, 0.006, 1.0 - light );
  }