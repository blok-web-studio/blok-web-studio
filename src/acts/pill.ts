/*
 * The two pills between the words of the large sentence. Each is a small window on to something that notices the pointer wherever it is:
 * red liquid that reaches for it, and a field of strokes that all turn to it. A click splashes the one and sends a wave through the other.
 */
import * as THREE from 'three'
import { waves } from '../blocks/waves'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const HEAD = /* glsl */ `uniform vec2 uSize, uAt; uniform float uTime, uHit, uNear; uniform vec2 uHitAt; uniform vec4 uRing[4]; varying vec2 vP;
  float cap(vec2 p){ vec2 s = uSize*.5; float r = min(s.x,s.y); vec2 q = abs(p)-s+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`
const LOOKS: Record<string, string> = {
  liquid: /* glsl */ `
    float smin(float a, float b, float k){ float h = max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
    float field(vec2 p){ float H = uSize.y, w = uSize.x*.5-H*.3, d = 1e5; for (int i=0;i<6;i++){ float f = float(i), a = uTime*(.32+.07*f)+f*2.4; vec2 c = vec2(sin(a)*w, sin(a*1.7+f)*H*.2); vec2 away = c-uHitAt; c += away/(length(away)+H*.3)*uHit*H*.62; c += (uAt-c)*uNear*(.28-.03*f); float r = H*(.13+.05*sin(f*2.1+1.))*(1.-uHit*.22); d = smin(d, length(p-c)-r, H*.32); }
      return smin(d, length(p-uAt)-H*.2*uNear, H*.4); }
    void main(){ float H = uSize.y, e = H*.012, d = field(vP), edge = cap(vP), w = fwidth(edge); vec2 g = vec2(field(vP+vec2(e,0.))-d, field(vP+vec2(0.,e))-d)/e;
      // the liquid is round at its rim and flat in the middle, and carries the light of a window above it
      float t = clamp(-d/(H*.2),0.,1.), z = sqrt(1.-(1.-t)*(1.-t)); vec3 n = normalize(vec3(g*(1.-t), .25+z)); vec3 l = normalize(vec3(-.45,.75,.6));
      float df = max(dot(n,l),0.), sp = pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),60.), fr = pow(1.-n.z,2.5); vec3 red = mix(vec3(.45,.02,.06), vec3(.93,.15,.21), .25+.75*df) + sp*.95 + fr*vec3(.95,.45,.45)*.4;
      vec3 back = mix(vec3(.07,.07,.08), vec3(.15,.15,.17), smoothstep(-.5,.5,vP.y/H)) + vec3(.5,.03,.06)*exp(-max(d,0.)/(H*.12))*.45; float a = 1.-smoothstep(-fwidth(d),fwidth(d),d);
      vec3 c = mix(back, red, a); c += vec3(.16)*smoothstep(-H*.05,0.,edge)*smoothstep(-.1,.6,vP.y/H); gl_FragColor = vec4(c, 1.-smoothstep(-w,w*.3,edge)); }`,
  field: /* glsl */ `
    float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p-a, s = b-a; return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.)); }
    void main(){ float H = uSize.y, cell = H/5.4, edge = cap(vP), w = fwidth(edge); vec2 id = floor(vP/cell), m = (id+.5)*cell, to = uAt-m; float far = length(to), ring = 0.; for (int i=0;i<4;i++) ring += exp(-pow((length(m-uRing[i].xy)-uRing[i].z/1.5*uSize.x*1.1)/(H*.22),2.))*smoothstep(0.,.12,uRing[i].z)*smoothstep(1.5,1.2,uRing[i].z); ring = min(ring,1.);
      float idle = sin(m.x/H*1.3+uTime*.9)+cos(m.y/H*2.-uTime*.7), a = mix(idle*1.2, atan(to.y,to.x), uNear) + ring*3.14159; vec2 dir = vec2(cos(a),sin(a)); float close = exp(-far*far/(H*H*.35))*uNear, len = cell*(.19+.13*close+.09*ring+.07*sin(idle*2.)*(1.-uNear));
      vec2 lift = -normalize(to+.01)*close*cell*.07; float d = seg(vP-m-lift, -dir*len, dir*len) - cell*(.08+.035*close+.03*ring), f = fwidth(vP.x)*1.2;
      vec3 back = mix(vec3(.72,.09,.16), vec3(.88,.15,.22), smoothstep(-.5,.5,vP.y/H)) + .1*close; vec3 c = mix(back, mix(vec3(.96,.72,.72), vec3(1.,.97,.93), clamp(close*1.5+ring+.25,0.,1.)), 1.-smoothstep(-f*.5,f*.5,d)); c += vec3(.14)*smoothstep(-H*.05,0.,edge)*smoothstep(-.1,.6,vP.y/H); gl_FragColor = vec4(c, 1.-smoothstep(-w,w*.3,edge)); }`,
}
/** Where a place in it is on the screen, from left to right. */
const side = (el: HTMLElement, x: number) => { const r = el.getBoundingClientRect(); return ((r.left + r.width / 2 + x) / innerWidth) * 1.4 - 0.7 }
const pill: MakeAct = ({ el }) => {
  const group = new THREE.Group(), rings = waves(4, 1.5), u = { uRing: rings, uSize: { value: new THREE.Vector2(1, 1) }, uAt: { value: new THREE.Vector2() }, uTime: { value: 0 }, uHit: { value: 0 }, uHitAt: { value: new THREE.Vector2() }, uNear: { value: 0 } }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'uniform vec2 uSize; varying vec2 vP; void main(){ vP = position.xy*uSize; gl_Position = projectionMatrix*modelViewMatrix*vec4(vP,0.,1.); }', fragmentShader: HEAD + LOOKS[el.dataset.look ?? 'liquid'] })); mesh.frustumCulled = false; mesh.renderOrder = 50; group.add(mesh)
  const go = new THREE.Vector2(), last = new THREE.Vector2(); const hitAt = new THREE.Vector2(); let inside = false, swell = 0, push = 0
  return {
    group, size(w, h) { u.uSize.value.set(Math.max(1, w), Math.max(1, h)); mesh.visible = w > 4 },
    press(x, y) { const where = side(el, x); hitAt.set(x, y); if (el.dataset.look === 'field') rings.add(x, y); else { if (u.uHit.value < 0.08) u.uHitAt.value.copy(hitAt); push = Math.min(34, push + 26) } feel.play(el.dataset.look === 'field' ? 'reeds' : 'splash', 1, where, { phase: 'down', big: Math.min(1, Math.max(0, push - 26) / 10 + u.uHit.value * 0.4), x: x / (u.uSize.value.x / 2), y: y / (u.uSize.value.y / 2) }) },
    step({ dt, time, at }) {
      const w = u.uSize.value.x / 2, h = u.uSize.value.y / 2, reach = innerWidth * 0.55, d = at ? Math.hypot(at.x, at.y) : 1e9, liquid = el.dataset.look !== 'field'
      // the liquid can only follow as far as its glass goes
      if (at) { go.set(at.x, at.y); if (liquid) go.set(Math.max(-w + h, Math.min(w - h, at.x)), Math.max(-h * 0.45, Math.min(h * 0.45, at.y))) }
      u.uAt.value.lerp(go, 1 - Math.exp(-dt * 7)); u.uNear.value += ((d < reach ? 1 - (d / reach) ** 2 * 0.5 : 0) - u.uNear.value) * (1 - Math.exp(-dt * 4)); u.uTime.value = time; if (liquid) {
        // a click sets off a swell: it gathers, rises and runs out, and a second click only adds to it
        u.uHitAt.value.lerp(hitAt, 1 - Math.exp(-dt * 5)); const h = dt / 2; for (let i = 0; i < 2; i++) { push *= Math.exp(-h * 6); swell += (push - u.uHit.value * 13 - swell * 6.4) * h; u.uHit.value = Math.max(0, u.uHit.value + swell * h) }
      } else rings.step(dt)
      const on = !!at && Math.abs(at.x) < w && Math.abs(at.y) < h; const kind = liquid ? 'wet' : 'reeds'; if (on !== inside) { inside = on; if (on || liquid) feel.play(kind, 1, side(el, at?.x ?? 0), { phase: on ? 'over' : 'out', y: at ? at.y / h : 0 }); if (at) last.set(at.x, at.y) }
      // moving about inside stirs it
      else if (on && at) { const far = Math.hypot(at.x - last.x, at.y - last.y); if (far > h * (liquid ? 0.8 : 0.36)) { feel.play(kind, 1, side(el, at.x), { x: at.x / w, y: at.y / h, fast: Math.min(1, far / Math.max(0.008, dt) / 2600) }); last.set(at.x, at.y) } }
      return true
    },
  }
}
export default pill
