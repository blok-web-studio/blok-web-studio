/* The marble: one sphere, its inside traced per pixel. Six designs, and a sweep from one to the next. */
import * as THREE from 'three'

export const DESIGNS = 6
const PATTERN = /* glsl */ `
uniform vec3 room; uniform mat3 spin; uniform float kindA, kindB, sweep, clock; varying vec3 oP; varying vec3 oC;
float h31(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
// a twisted blade running pole to pole: colour and density at a point inside
vec4 vane(vec3 p, float n, float twist, float thin){
  float r=length(p.xz), a=atan(p.z,p.x)+p.y*twist, k=a*n/6.2831853, c=abs(fract(k)-.5)*6.2831853/n*r;
  float edge=.74*sqrt(max(0.,1.-p.y*p.y*1.12));
  return vec4(floor(k+.5), smoothstep(thin,thin*.35,c)*smoothstep(edge,edge-.09,r), r, 0.); }
vec3 room3(vec3 d){ return room*mix(.5,1.25,smoothstep(-.7,.8,-d.y)) + .05; }
vec4 inside(float kind, vec3 ro, vec3 rd, float far){
  vec3 col=vec3(0.); float left=1.; const int N=30; float st=far/float(N), jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(kind<.5){ // cat's eye
    for(int i=0;i<N;i++){ vec3 p=ro+rd*(float(i)+jit)*st; vec4 v=vane(p,4.,2.1,.17); float d=v.y*.4; float id=mod(v.x,4.);
      vec3 c=id<.5?vec3(.78,.03,.06):id<1.5?vec3(.95,.86,.7):id<2.5?vec3(.93,.38,.04):vec3(.02,.42,.62);
      c*=.75+.5*smoothstep(0.,.7,v.z); col+=c*d*left; left*=1.-d; if(left<.03) break; }
  } else if(kind<1.5){ // peppermint swirl, painted just under the surface
    vec3 p=ro; float a=atan(p.z,p.x)+p.y*2.4+sin(p.y*3.6)*.4, k=a*4./6.2831853, w=fwidth(k)*1.2+.02, f=abs(fract(k)-.5)*2.;
    float wide=smoothstep(.5-w,.5+w,f), line=smoothstep(.035-w,.035+w,abs(f-.68));
    vec3 red=vec3(.66,.012,.035), cream=vec3(.95,.91,.84); col=mix(red,mix(red,cream,line),wide); left=0.;
  } else if(kind<2.5){ // night sky
    for(int i=0;i<N;i++){ vec3 p=ro+rd*(float(i)+jit)*st; float r=length(p); float arm=n3(p*2.6+vec3(p.y*2.,0.,0.)), d=smoothstep(.5,.85,arm)*smoothstep(1.,.6,r)*.2;
      vec3 c=mix(vec3(.16,.08,.75),vec3(.95,.2,.55),smoothstep(.55,.8,n3(p*3.1+4.))); col+=c*d*left; left*=1.-d*.6;
      float s=h31(floor(p*17.)); if(s>.985){ vec3 q=fract(p*17.)-.5; float g=smoothstep(.36,.0,length(q)); col+=vec3(1.,.95,.85)*g*1.1*left; } }
    col+=vec3(.012,.012,.07)*left; left=0.;
  } else if(kind<3.5){ // sea glass with bubbles
    vec3 body=vec3(.0,.27,.4);
    for(int i=0;i<N;i++){ vec3 p=ro+rd*(float(i)+jit)*st; vec3 c=floor(p*4.2); float s=h31(c+3.); if(s>.72){ vec3 q=fract(p*4.2)-.5; float r=.16+.26*fract(s*37.); float g=smoothstep(r,r-.1,length(q))*smoothstep(r-.24,r-.04,length(q)); col+=vec3(.86,1.,1.)*g*.34*left; left*=1.-g*.18; }
      vec4 v=vane(p,1.,3.4,.1); float d=v.y*.5; col+=vec3(.93,.96,.9)*d*left; left*=1.-d; }
    float dense=1.-exp(-far*1.35); col+=body*dense*left; left*=1.-dense;
  } else if(kind<4.5){ // jade agate
    vec3 p=ro; float q=n3(p*1.7)+.5*n3(p*3.4), b=fract(p.y*2.1+q*2.3), l=smoothstep(.0,.08,b)*smoothstep(1.,.55,b);
    col=mix(vec3(.03,.22,.12),vec3(.34,.62,.2),l); col=mix(col,vec3(.9,.92,.78),smoothstep(.93,.99,b)*.9+smoothstep(.05,.0,b)*.9); left=0.;
  } else { // ember
    vec3 g=vec3(.03,.024,.022);
    for(int i=0;i<N;i++){ vec3 p=ro+rd*(float(i)+jit)*st; float v=abs(n3(p*2.4+vec3(0.,clock*.05,0.))-.5)*2., d=smoothstep(.34,.0,v)*smoothstep(1.02,.75,length(p))*.2; col+=mix(vec3(.85,.05,.0),vec3(1.,.6,.1),smoothstep(.2,.0,v))*d*1.7*left; left*=1.-d; }
    col+=g*left; left=0.;
  }
  return vec4(col,left); }`

export function makeMarble(radius: number, design: number) {
  const u = { spin: { value: new THREE.Matrix3() }, room: { value: new THREE.Color('#c8202f') }, kindA: { value: design }, kindB: { value: design }, sweep: { value: 1 }, clock: { value: 0 } }
  const m = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.15, ior: 1.5 })
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP; varying vec3 oC;')
      .replace('#include <project_vertex>', `#include <project_vertex>\noP = position / ${radius.toFixed(3)}; oC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz / ${radius.toFixed(3)};`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PATTERN)
      .replace('#include <emissivemap_fragment>', `
        vec3 rp = normalize(oP), rd0 = normalize(oP - oC), rd = refract(rd0, rp, 1. / 1.42);
        float far = -2. * dot(rp, rd), fres = pow(1. - max(0., -dot(rp, rd0)), 4.);
        // the new design crosses the marble behind a bright, uneven edge
        float line = rp.y * .5 + rp.x * .25 + (n3(rp * 5.) - .5) * .35, cut = mix(-1.05, 1.05, sweep);
        float past = smoothstep(cut + .02, cut - .02, line), rim = smoothstep(.13, .0, abs(line - cut)) * step(.001, sweep) * step(sweep, .999);
        vec4 inA = inside(past > .5 ? kindB : kindA, rp, rd, far);
        vec3 behind = room3(spin * rd);
        vec3 body = inA.rgb + behind * inA.a * (.55 + .3 * far);
        // light gathers on the side away from the lamp, as it does in glass
        vec3 N0 = normalize(vNormal), L0 = normalize((viewMatrix * vec4(-.45, .85, .6, 0.)).xyz);
        float lit = .5 + .5 * dot(N0, L0), pool = pow(max(0., dot(-N0, L0) * .5 + .5), 5.) * .55;
        body *= mix(.42, 1.12, lit) + pool * (.4 + inA.a);
        totalEmissiveRadiance = body * (1. - fres * .7) + vec3(1., .9, .7) * rim * 1.6;`)
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40), m); ball.castShadow = true
  let t = 1
  return {
    mesh: ball, uniforms: u,
    design: () => u.kindB.value,
    change(to: number) { if (t < 1) u.kindA.value = u.sweep.value > 0.5 ? u.kindB.value : u.kindA.value; else u.kindA.value = u.kindB.value; u.kindB.value = to; u.sweep.value = 0; t = 0 },
    /** Returns true while the design is changing. */
    tick(dt: number) { u.clock.value += dt; u.spin.value.setFromMatrix4(ball.matrixWorld); if (t >= 1) return false; t = Math.min(1, t + dt / 0.85); u.sweep.value = t < 1 ? t * t * (3 - 2 * t) : 1; return true },
  }
}
