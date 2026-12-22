
  uniform float uGrain, uFade, uBars, uOutPx; uniform sampler2D tNoise; uniform vec4 uShuffle;
  vec3 finish( vec3 c, vec2 uv ) {
    float g = texelFetch( tNoise, ivec2( gl_FragCoord.xy / uOutPx + uShuffle.xy ) & 255, 0 ).a - 0.5;
    c += g * uGrain * 0.09 * ( 1.0 - 0.6 * dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) );
    c *= ( 1.0 - uFade ) * step( abs( uv.y - 0.5 ), 0.5 - uBars );
    // Triangular dither, one step of an 8-bit display wide, per channel.
    return c + ( texelFetch( tNoise, ivec2( gl_FragCoord.xy + uShuffle.zw ) & 255, 0 ).rgb * 2.0 - 1.0 ) / 255.0;
  }