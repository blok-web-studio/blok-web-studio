/*
 * The one material of the site: a few thousand blocks drawn in a single call.
 * Every arrangement ("formation") is a layer of a data texture, and the vertex shader moves each block from one layer to the next.
 * One unit is one CSS pixel at z = 0.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export const FLOW = { still: 0, wave: 1, stream: 2, run: 3, float: 4 } as const
export interface Block {
  x: number; y: number; z: number
  /** Width, height and depth. */
  s: [number, number, number]
  c: THREE.Color
  /** Picture on the front: which one, and the part of it. */
  img?: number; uv?: [number, number, number, number]
  flow?: number
}
const TEX = 512, PER = 4
export const SHOT = { w: 1280, h: 800 }

/** A cube whose corners are kept apart from their rounding, so a block of any shape has the same round edge. */
function cube(segments: number) {
  const g = new RoundedBoxGeometry(2, 2, 2, segments, 0.5), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute
  const corner = new Float32Array(p.count * 3), pos = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count * 3; i++) { corner[i] = Math.sign(p.array[i]); pos[i] = n.array[i] }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('corner', new THREE.BufferAttribute(corner, 3)); out.setAttribute('normal', new THREE.BufferAttribute(pos.slice(), 3))
  return mergeVertices(out, 1e-3)
}

const PARS = /* glsl */ `
  attribute vec3 corner;
  uniform highp sampler2DArray tForm; uniform sampler2D tTouch;
  uniform int uLa, uLb; uniform float uT, uTime, uLoose, uPush, uRun, uRound, uIntro, uApart;
  uniform vec3 uFlip; uniform vec4 uA, uB; uniform vec3 uTa, uTb; uniform vec4 uDa, uDb; uniform vec2 uView;
  varying vec3 vC; varying vec3 vPic; varying float vDeep;
  vec4 cell(int l, int k){ int i = gl_InstanceID*${PER}+k; return texelFetch(tForm, ivec3(i%${TEX}, i/${TEX}, l), 0); }
  float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
  vec3 h3(float n){ return vec3(h1(n), h1(n+17.3), h1(n+51.7)); }
  mat3 rot(vec3 k, float a){ float s=sin(a), c=cos(a), o=1.-c; return mat3(o*k.x*k.x+c,o*k.x*k.y+k.z*s,o*k.z*k.x-k.y*s, o*k.x*k.y-k.z*s,o*k.y*k.y+c,o*k.y*k.z+k.x*s, o*k.z*k.x+k.y*s,o*k.y*k.z-k.x*s,o*k.z*k.z+c); }
  mat3 tilt(vec3 a){ float x=sin(a.x), X=cos(a.x), y=sin(a.y), Y=cos(a.y), z=sin(a.z), Z=cos(a.z);
    return mat3(Y,0.,-y, 0.,1.,0., y,0.,Y) * mat3(1.,0.,0., 0.,X,x, 0.,-x,X) * mat3(Z,z,0., -z,Z,0., 0.,0.,1.); }
  float lane(float p, float w){ return w*(.36*sin(p*7.6+.5) + .09*sin(p*17.+1.)); }
  /** Where a block stands in one formation, and how far it has turned there. d: width, height, strength of the motion */
  vec3 stand(vec4 p, vec4 d, float seed, out float spin){
    spin = 0.; int f = int(p.w+.5);
    if (f==1) { float a = sin(p.x*.0062+uTime*.55)*sin(p.y*.0085-uTime*.42) + .55*sin((p.x+p.y)*.0125+uTime*.8); p.z += a*d.z; }
    else if (f==2) { float k = fract(p.x + uTime*.016 + uRun*.00016), e=.004;
      float x = lane(k,d.x), g = (lane(k+e,d.x)-x)/(e*d.y); vec2 nrm = normalize(vec2(1.,g));
      float fat = .55+.45*sin(k*23.+seed*2.);
      spin = seed*6.28 + uTime*(.25+seed*.5) + uRun*.004*(seed-.5);
      p.xyz = vec3(x, d.y*(.5-k), 0.) + vec3(nrm*p.y*fat, p.z*fat); }
    else if (f==3) { float L = d.w; p.z = mod(p.z + uRun*3.2 + uTime*46. + L*.92, L) - L*.92; }
    else if (f==4) { p.y += sin(uTime*.9+seed*6.28)*d.z; p.x += cos(uTime*.7+seed*6.28)*d.z*.6; spin = sin(uTime*.5+seed*6.28)*.18; }
    return p.xyz;
  }
  void block(out vec3 P, out vec3 N){
    float id = float(gl_InstanceID), seed = h1(id+.5); vec3 r3 = h3(id+3.1);
    vec4 p0 = cell(uLa,0), s0 = cell(uLa,1), c0 = cell(uLa,2), v0 = cell(uLa,3);
    float spin; vec3 a = stand(p0, uDa, seed, spin); vec3 size = s0.xyz; vC = c0.rgb; vec3 ang = uTa;
    vec4 pic = v0; float layer = s0.w, back = c0.w; float air = 0., t = 0.;
    vec3 pos = tilt(uTa)*(a*uA.w) + uA.xyz, home = pos; size *= uA.w;
    if (uT > 0.) {
      float late = clamp((.5 - a.y/max(uDa.y,1.))*.35 + seed*.65, 0., 1.);
      t = clamp((uT*1.75 - late*.75), 0., 1.); t = t*t*(3.-2.*t);
      vec4 p1 = cell(uLb,0), s1 = cell(uLb,1), c1 = cell(uLb,2), v1 = cell(uLb,3);
      float spin1; vec3 b = tilt(uTb)*(stand(p1, uDb, seed, spin1)*uB.w) + uB.xyz;
      air = sin(3.14159*t)*uLoose;
      pos = mix(pos, b, t) + air*(r3-.5)*vec3(.34,.3,.62)*uView.x*vec3(1.,1.,.8) + vec3(0.,0.,air*110.);
      size = mix(size, s1.xyz*uB.w, t); vC = mix(vC, c1.rgb, smoothstep(.25,.75,t));
      // on pages for reading, one shape crumbles where it is and the next one grows where it belongs, so nothing crosses the words
      if (uApart > .5) { bool past = t > .5; pos = (past ? b : home) + air*(r3-.5)*vec3(.16,.2,.3)*uView.x; size = (past ? s1.xyz*uB.w : s0.xyz*uA.w)*smoothstep(0.,.75,abs(t*2.-1.)); vC = past ? c1.rgb : c0.rgb; }
      spin = mix(spin, spin1, t); ang = mix(uTa, uTb, t);
      if (t > .5) { pic = v1; layer = s1.w; back = c1.w; }
    }
    // the first look: they rain in from in front of the page
    if (uIntro < 1.) { float k = clamp(uIntro*1.9 - (seed*.55+(a.x/max(uDa.x,1.)+.5)*.35), 0., 1.); k = 1.-pow(1.-k,3.); pos += (1.-k)*vec3((r3.x-.5)*500., 260.+r3.y*700., 500.+r3.z*900.); air = max(air,(1.-k)); size *= smoothstep(0.,.25,k); }
    vec4 clip = projectionMatrix*viewMatrix*vec4(pos,1.);
    vec3 push = texture2D(tTouch, clip.xy/clip.w*.5+.5).xyz;
    #ifdef BLOCK_SHADOW
      push = texture2D(tTouch, pos.xy/uView+.5).xyz;
    #endif
    float force = push.z*uPush;
    // deep blocks close up into cubes as soon as they come loose, their front staying where it was
    float cube = min(size.z, max(size.x,size.y)*1.05), shut = clamp(air*4. + force*2.2, 0., 1.), deep = mix(size.z, cube, shut);
    pos.z += (size.z-deep)*.5; size.z = deep;
    pos.xy += push.xy*force*(26.+90.*r3.x*r3.x); pos.z += force*(46.+170.*r3.y*r3.y);
    mat3 R = tilt(ang);
    vec3 axis = normalize(r3-.5+vec3(0.,.02,0.));
    float turn = spin + air*(4.+5.*seed) + force*(r3.z-.5)*3.4;
    if (abs(turn) > .0005) R = R*rot(axis, turn);
    float flip = clamp((layer<1.5?uFlip.x:layer<3.5?uFlip.y:uFlip.z)*1.8 - (pic.x*.6+seed*.2), 0., 1.); flip = flip*flip*(3.-2.*flip);
    if (layer > -.5 && flip > 0.) { R = R*rot(vec3(0.,1.,0.), 3.14159*flip); pos.z += sin(3.14159*flip)*size.x*.6; }
    float e = min(min(size.x,size.y),size.z)*uRound;
    vec3 local = corner*(size*.5-e) + position*e;
    P = R*local + pos; N = R*normal;
    vPic = vec3(pic.xy+(local.xy/size.xy+.5)*pic.zw, layer > -.5 ? layer : -1.);
    if (layer > -.5 && corner.z < 0.) { vec2 q = local.xy/size.xy+.5; q.x = 1.-q.x; vPic = vec3(pic.xy+q*pic.zw, back); }
    vDeep = clamp(.5 + local.z/max(size.z, 1.), 0., 1.);
  }`

export function makeField(max: number, layers: number, env: THREE.Texture) {
  const rows = Math.ceil((max * PER) / TEX), data = new Float32Array(TEX * rows * layers * 4)
  const forms = new THREE.DataArrayTexture(data, TEX, rows, layers); forms.format = THREE.RGBAFormat; forms.type = THREE.FloatType; forms.needsUpdate = true
  const blank = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); blank.needsUpdate = true
  const u = {
    tForm: { value: forms }, tTouch: { value: null as THREE.Texture | null }, tPics: { value: blank as THREE.DataArrayTexture },
    uLa: { value: 0 }, uLb: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 }, uLoose: { value: 1 }, uPush: { value: 1 }, uRun: { value: 0 }, uFlip: { value: new THREE.Vector3() }, uRound: { value: 0.16 }, uIntro: { value: 1 }, uApart: { value: 0 },
    uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uTa: { value: new THREE.Vector3() }, uTb: { value: new THREE.Vector3() }, uDa: { value: new THREE.Vector4() }, uDb: { value: new THREE.Vector4() }, uView: { value: new THREE.Vector2(1, 1) },
    uFog: { value: new THREE.Color() }, uFogOn: { value: 0 },
  }
  const make = (segments: number) => { const c = cube(segments), g = new THREE.InstancedBufferGeometry(); g.index = c.index; for (const k in c.attributes) g.setAttribute(k, c.attributes[k]); g.instanceCount = max; return g }
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, envMap: env, envMapIntensity: 0.95 })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <beginnormal_vertex>', 'vec3 bP, bN; block(bP, bN); vec3 objectNormal = bN;')
      .replace('#include <begin_vertex>', 'vec3 transformed = bP;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2DArray tPics; uniform vec3 uFog; uniform float uFogOn; varying vec3 vC; varying vec3 vPic; varying float vDeep;`)
      .replace('#include <color_fragment>', `diffuseColor.rgb = vC * mix(.42, 1., smoothstep(0., .8, vDeep)); vec3 pict = vec3(0.); float shows = step(-.5, vPic.z);
        if (shows > .5) { pict = texture(tPics, vec3(vPic.xy, floor(vPic.z+.5))).rgb; diffuseColor.rgb = pict*.3; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .55, shows);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += pict*.74;')
      .replace('#include <opaque_fragment>', `float far = uFogOn*smoothstep(900., 4200., vViewPosition.z - ${'uBase'}); outgoingLight = mix(outgoingLight, uFog, far);\n#include <opaque_fragment>`)
      .replace('uniform vec3 uFog;', 'uniform vec3 uFog; uniform float uBase;')
    Object.assign(s.uniforms, { uBase: base })
  }
  const base = { value: 0 }
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#define BLOCK_SHADOW\n' + PARS)
      .replace('#include <begin_vertex>', 'vec3 bP, bN; block(bP, bN); vec3 transformed = bP;')
  }
  const mesh = new THREE.Mesh(make(1), mat)
  mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true

  return {
    mesh, u, base, max,
    /** Writes an arrangement into a layer. Blocks it has no place for wait, without size, at the place of another. */
    set(layer: number, list: Block[]) {
      const at = layer * TEX * rows * 4, n = Math.min(max, list.length)
      for (let i = 0; i < max; i++) {
        const spare = i >= n, b = list[spare ? (i * 7919) % Math.max(1, n) : i], o = at + i * PER * 4
        const v = b ? [b.x, b.y, b.z, b.flow ?? 0, spare ? 0 : b.s[0], spare ? 0 : b.s[1], spare ? 0 : b.s[2], b.img ?? -1, b.c.r, b.c.g, b.c.b, b.img ?? -1, ...(b.uv ?? [0, 0, 0, 0])] : new Array(16).fill(0)
        data.set(v, o)
      }
      forms.addLayerUpdate(layer); forms.needsUpdate = true
    },
    /** Which picture shows on the back of a layer's blocks once they turn round. */
    behind(layer: number, map: (img: number) => number) {
      const at = layer * TEX * rows * 4
      for (let i = 0; i < max; i++) { const o = at + i * PER * 4; if (data[o + 7] >= 0) data[o + 11] = map(data[o + 7]) }
      forms.addLayerUpdate(layer); forms.needsUpdate = true
    },
  }
}
export type Field = ReturnType<typeof makeField>
