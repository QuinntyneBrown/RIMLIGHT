import{K as B,S as C,G as W,V as P,p as x,D as T,M as z,aa as q,I as L,B as A,U as w,r as h,N as M,A as I}from"./index-7IR6YfCS.js";function S(){const t=[],e=[],u=[],n=[],a=(l,g,b,y,f,k)=>(t.push(l,g,b),e.push(y,f),u.push(k),t.length/3-1),o=a(.5,.06,0,0,0,.9),c=a(-.55,.05,.13,0,0,.55),v=a(-.55,.05,-.13,0,0,.55),r=a(.1,.15,0,0,0,1),s=a(.05,-.12,0,0,0,.5),i=a(.08,.02,.12,0,0,.8),m=a(.08,.02,-.12,0,0,.8),p=a(-.28,.04,0,0,0,.7);n.push(o,r,i,o,m,r,o,i,s,o,s,m,r,p,i,r,m,p,i,p,s,m,s,p,p,c,v,p,v,c);for(const l of[1,-1]){const g=a(.26,.08,.06*l,l,0,.95),b=a(-.12,.08,.06*l,l,0,.75),y=a(.3,.08,.5*l,l,.5,1),f=a(-.06,.08,.5*l,l,.5,.8),k=a(.02,.08,1.05*l,l,1,.45);n.push(g,b,f,g,f,y,y,f,k,g,f,b,g,y,f,y,k,f)}const d=new L;return d.setAttribute("position",new A(new Float32Array(t),3)),d.setAttribute("aW",new A(new Float32Array(e),2)),d.setAttribute("aK",new A(new Float32Array(u),1)),d.setIndex(n),d}const F=`
  attribute vec2 aW; attribute float aK; uniform float uTime, uLightsOut; uniform vec3 uCol, uAmb, uKey;
  varying vec3 vC; ${W}
  // Wing stroke: the outer half lags behind.
  vec3 kFlap( vec3 p, float a ) { if ( aW.x == 0.0 ) return p; float t = aW.y, s = sin( a ) * 0.9, s2 = sin( a - 0.9 ) * 0.9; float z = p.z, y = p.y; y += min( t, 0.5 ) * s + max( 0.0, t - 0.5 ) * s2; z *= 1.0 - 0.12 * abs( s ); return vec3( p.x - 0.12 * max( 0.0, s ) * t, y, z ); }`,O=(t,e)=>({uTime:w.uTime,uLightsOut:w.uLightsOut,uCol:{value:h(e)},uAmb:{value:h(t.look.hemi.sky).multiplyScalar(t.look.hemi.intensity*.32)},uKey:{value:h(t.look.key.color).multiplyScalar(t.look.key.intensity*.28)}}),K="varying vec3 vC; void main() { gl_FragColor = vec4( vC, 1.0 ); }";function G(t,e){const u=e.count??12,n=S(),a=new Float32Array(u*4);for(let s=0;s<a.length;s++)a[s]=t.rng.next();n.setAttribute("aB",new B(a,4)),n.instanceCount=u;const o=e.radius??14,c=new C({name:"flock",side:T,uniforms:{...O(t,e.color??"#e6e2da"),uAt:{value:new x(...e.at)},uP:{value:new P(o,(e.speed??7)/o,e.size??.42,e.glide??.5)}},vertexShader:`
      attribute vec4 aB; uniform vec3 uAt; uniform vec4 uP; ${F}
      vec3 at( float t ) { float a = t + ( aB.x - 0.5 ) * 1.6, r = uP.x * ( 0.72 + 0.5 * aB.y + 0.12 * sin( t * 1.7 + aB.z * 9.0 ) ); return uAt + vec3( cos( a ) * r, ( aB.w - 0.5 ) * uP.x * 0.35 + sin( t * 2.3 + aB.y * 20.0 ) * uP.x * 0.06, sin( a ) * r * 0.7 ); }
      void main() {
        float t = uTime * uP.y * ( 0.92 + 0.16 * aB.z ); vec3 p = at( t ), f = normalize( at( t + 0.02 ) - p ), s = normalize( cross( f, vec3( 0.0, 1.0, 0.0 ) ) ), u = cross( s, f );
        // Lean into the turn.
        vec3 s2 = normalize( s - u * 0.42 ), u2 = cross( s2, f );
        float beat = smoothstep( uP.w - 0.25, uP.w + 0.05, kNoise( vec2( uTime * 0.6 + aB.x * 40.0, aB.y * 9.0 ) ) ), ph = uTime * ( 15.0 + 5.0 * aB.y ) + aB.x * 30.0;
        vec3 q = kFlap( position, mix( 0.25, ph, step( 0.02, beat ) ) ); q.y = mix( position.y + aW.y * 0.14, q.y, beat );
        vec3 w = p + ( f * q.x + u2 * q.y - s2 * q.z ) * uP.z; float up = aK * ( 0.6 + 0.4 * u2.y );
        vC = uCol * ( uAmb + uKey * up ) * mix( 1.0, 0.15, uLightsOut ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,fragmentShader:K}),v=new z(n,c);v.frustumCulled=!1,v.name="flock";const r=o*1.4;return t.add(v,{reflect:!1,box:new q(new x(e.at[0]-r,e.at[1]-o*.4,e.at[2]-r),new x(e.at[0]+r,e.at[1]+o*.4,e.at[2]+r))})}function H(t,e){const u=e.count??14,n=S(),a=new Float32Array(u*4),o=new Float32Array(u*4);for(let i=0;i<u;i++){const m=e.zones[i%e.zones.length];a.set([m[0]+t.rng.range(-1,1)*m[3],m[1],m[2]+t.rng.range(-1,1)*m[4],t.rng.next()],i*4),o.set([t.rng.range(-1,1),t.rng.range(.7,1.3),t.rng.range(-1,.1),t.rng.next()],i*4)}n.setAttribute("aA",new B(a,4)),n.setAttribute("aB",new B(o,4)),n.instanceCount=u;const c={value:-1e3},v=e.back??14,r=new C({name:"pigeons",side:T,uniforms:{...O(t,e.color??"#7f8796"),uStart:c,uP:{value:new M(e.size??.3,v)}},vertexShader:`
      attribute vec4 aA, aB; uniform float uStart; uniform vec2 uP; ${F}
      void main() {
        float t = uTime - uStart - aB.w * 0.35, air = step( 0.0, t ) * step( t, uP.y ), seed = aA.w * 91.0;
        // On the ground: a few steps, a pause, a peck.
        float g0 = uTime * 0.5 + seed, k = floor( g0 ), f = fract( g0 ), go = smoothstep( 0.0, 0.25, f ), yaw = mix( kHash( k - 1.0 + seed ), kHash( k + seed ), go ) * 6.28;
        vec2 h0 = kHash2( vec2( k - 1.0, seed ) ) - 0.5, h1 = kHash2( vec2( k, seed ) ) - 0.5; vec2 st = mix( h0, h1, go ) * 0.7;
        float peck = max( 0.0, sin( uTime * 9.0 + seed ) ) * step( 0.55, kHash( k * 1.7 + seed ) ) * step( 0.3, f );
        vec3 p = aA.xyz + vec3( st.x, 0.11, st.y ), q = position; vec3 fw = vec3( cos( yaw ), 0.0, sin( yaw ) );
        if ( aW.x != 0.0 ) q = mix( q, vec3( q.x - 0.22 * aW.y, 0.06, 0.11 * aW.x ), 1.0 - air );
        q.y += ( -0.22 * peck + 0.05 ) * smoothstep( 0.0, 0.5, q.x ) * ( 1.0 - air ) + ( 1.0 - air ) * q.x * 0.22;
        if ( air > 0.5 ) {
          // Up and away in a widening curve, then back down at the end.
          float out1 = min( t, uP.y - t ), e = 1.0 - exp( -out1 * 0.9 ), away = out1 * ( 3.2 + 2.0 * aB.w );
          vec3 d = normalize( vec3( aB.x * 1.4 + 0.5 * sin( t * 0.8 + seed ), 0.0, aB.z - 0.35 ) );
          vec3 g1 = p + d * away * e + vec3( 0.0, ( 3.6 * aB.y ) * e + out1 * 0.55, 0.0 ); fw = t < uP.y * 0.5 ? d : -d; p = g1;
          q = kFlap( position, uTime * 34.0 + seed );
        }
        vec3 s = normalize( cross( fw, vec3( 0.0, 1.0, 0.0 ) ) ); vec3 w = p + ( fw * q.x + vec3( 0.0, 1.0, 0.0 ) * q.y - s * q.z ) * uP.x;
        vC = uCol * ( 0.75 + 0.5 * aB.w ) * ( uAmb + uKey * aK ) * mix( 1.0, 0.12, uLightsOut ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,fragmentShader:K}),s=new z(n,r);return s.frustumCulled=!1,s.name="pigeons",t.add(s,{reflect:!1}),{mesh:s,burst:()=>{w.uTime.value-c.value>v+.5&&(c.value=w.uTime.value)}}}function D(t,e){const u=e.count??10,n=new L;n.setAttribute("position",new A(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),n.setIndex([0,1,2,0,2,3]);const a=new Float32Array(u*4);for(let i=0;i<u;i++)a.set([(i+t.rng.next()*.7)/u,e.back?i%2:0,t.rng.range(.8,1.25),t.rng.next()],i*4);n.setAttribute("aM",new B(a,4)),n.instanceCount=u;const o=new x(...e.from),c=new x(...e.to),v=o.distanceTo(c)||1,r=new C({name:"movers",transparent:!0,depthWrite:!1,blending:I,uniforms:{uTime:w.uTime,uLightsOut:w.uLightsOut,uA:{value:o},uB:{value:c},uC1:{value:h(e.color)},uC2:{value:h(e.back??e.color)},uP:{value:new P((e.speed??9)/v,e.size??.5,e.intensity??1.4,e.survives??.5)},uL:{value:new M(e.lane??.8,e.blink?1:0)}},vertexShader:`
      attribute vec4 aM; uniform vec3 uA, uB, uC1, uC2; uniform vec4 uP; uniform vec2 uL; uniform float uTime, uLightsOut; varying vec2 vQ; varying vec3 vC;
      void main() {
        float t = fract( aM.x + uTime * uP.x * aM.z ); t = mix( t, 1.0 - t, aM.y ); vec3 p = mix( uA, uB, t ); p.z += ( aM.y - 0.5 ) * uL.x; vec4 v = viewMatrix * vec4( p, 1.0 ); float s = max( uP.y, -v.z * 0.0022 ); v.xy += position.xy * s; vQ = position.xy;
        vC = mix( uC1, uC2, aM.y ) * uP.z * smoothstep( 0.0, 0.05, t ) * smoothstep( 1.0, 0.95, t ) * mix( 1.0, uP.w, uLightsOut ) * mix( 1.0, smoothstep( 0.6, 0.8, sin( uTime * 5.0 + aM.w * 6.28 ) ), uL.y ); gl_Position = projectionMatrix * v;
      }`,fragmentShader:"varying vec2 vQ; varying vec3 vC; void main() { float g = max( 0.0, 1.0 - length( vQ ) ); gl_FragColor = vec4( vC * ( pow( g, 3.0 ) * 0.6 + pow( g, 12.0 ) * 3.0 ), 1.0 ); }"}),s=new z(n,r);return s.renderOrder=12,s.frustumCulled=!1,s.name="movers",t.add(s,{box:new q().setFromPoints([o,c]).expandByScalar(2)})}export{G as f,D as m,H as p};
