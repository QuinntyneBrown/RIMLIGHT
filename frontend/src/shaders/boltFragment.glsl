
  in float vS; in float vV; flat in vec4 vC; flat in float vAge; flat in float vSeed; flat in float vBeat;
  void main() {
    float on = step( 0.16, h11( vBeat * 1.7 + vSeed * 50.0 ) );
    float fade = smoothstep( 1.0, 0.55, vAge ) * mix( 0.35, 1.0, on );
    float grow = smoothstep( vS - 0.02, vS + 0.02, vAge * 9.0 );
    float body = cover( abs( vV ) - 0.46 ), core = cover( abs( vV ) - 0.20 ), halo = pow( 1.0 - abs( vV ), 2.0 ) * 0.40;
    float ink = cover( abs( vV ) - 0.66 ) * 0.7 * inkK();
    float glow = vC.w * litK() * fade * grow; float a = body * 0.9 * fade * grow; ink *= fade * grow;
    outColor = vec4( vC.rgb * glow * ( body + halo ) + hot( vC.rgb ) * glow * 2.6 * core + INK * ink * ( 1.0 - a ), clamp( a + ink * ( 1.0 - a ), 0.0, 1.0 ) );
  }