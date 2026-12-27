/*
 * A picture with a way of its own to appear and to answer the pointer. `data-look` says which:
 * bend (a sheet that flexes as the page moves), dots (lights on a grid), glass (seen through drops), slats (wooden blinds).
 */
import * as THREE from 'three'
import { waves } from '../blocks/waves'
import type { MakeAct } from '../stage'
import { feel, type How } from '../ui/feel'

const HEAD = /* glsl */ `uniform sampler2D t; uniform vec2 size, at; uniform float uIn, near, time, pull; uniform vec4 cut; uniform vec4 tap[3]; varying vec2 vUv, vAt;
  float card(vec2 p, vec2 s, float r){ vec2 q = abs(p)-s+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  vec3 pic(vec2 p){ float ra = size.x/size.y; vec2 uv = p/size; if (ra>1.6) uv.y *= 1.6/ra; else uv.x *= ra/1.6; return texture2D(t, uv+.5).rgb; }
  vec3 haze(vec2 p){ vec3 c = vec3(0.); float ra = size.x/size.y; for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){ vec2 uv = (p+vec2(i,j)*size.y*.007)/size; if (ra>1.6) uv.y *= 1.6/ra; else uv.x *= ra/1.6; c += texture2D(t, uv+.5, 2.6).rgb; } return c/9.; }
  float edge(float d){ float w = fwidth(d); return 1.-smoothstep(-w,w*.5,d); }
  /** The corner that is left open for a name: cut is its width and height, the turn of its own corner and that of the two beside it. */
  float open(vec2 p){ if (cut.x < 1.) return -1e4; vec2 q = p+size*.5, k = q-cut.xy+cut.z; float d = -(length(max(k,0.))+min(max(k.x,k.y),0.)-cut.z), r = cut.w;
    if (q.x<r && q.y>cut.y-2.) d = max(d, q.y<cut.y+r ? length(q-vec2(r,cut.y+r))-r : -1e4); if (q.y<r && q.x>cut.x-2.) d = max(d, q.x<cut.x+r ? length(q-vec2(cut.x+r,r))-r : -1e4);
    // the sheet bends and the name does not, so nothing of the sheet may show under it either
    vec2 f = vAt+size*.5; return max(d, min(cut.x-f.x, cut.y-cut.z-f.y)); }
  /** A ring that runs out from where it was pressed. */
  float hit(vec4 q, vec2 p){ if (q.w<=0.) return 0.; float t = q.z/1.15, w = (length(p-q.xy)-t*size.x*.85)/(size.y*(.1+.12*t)); return exp(-w*w)*q.w; }
  float knock(vec2 p){ return min(1., hit(tap[0],p)+hit(tap[1],p)+hit(tap[2],p)); }
  float along(float x){ return min(1., hit(tap[0],vec2(x,tap[0].y))+hit(tap[1],vec2(x,tap[1].y))+hit(tap[2],vec2(x,tap[2].y))); }
  vec2 shove(vec2 p){ vec2 o = vec2(0.); for (int i=0;i<3;i++){ vec2 d = p-tap[i].xy; o -= d/max(length(d),1.)*hit(tap[i],p); } return o*size.y*.075; }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec2 hash2(vec2 p){ return vec2(hash(p),hash(p+17.3)); }`
const LOOKS: Record<string, string> = {
  bend: `void main(){ vec2 p = (vUv-.5)*size; vec2 d = p-at; float l = length(d), k = exp(-l*l/(size.y*size.y*.05))*near; vec2 o = -d*k*.16+shove(p);
    vec2 s = d/max(l,1.)*k*5.; vec3 c = vec3(pic(p+o+s).r, pic(p+o).g, pic(p+o-s).b); gl_FragColor = vec4(c, edge(max(card(p,size*.5*mix(.86,1.,uIn),28.),open(p)))*uIn);
    #include <colorspace_fragment>
  }`,
  dots: `void main(){ vec2 p = (vUv-.5)*size; float cell = clamp(size.x/118.,7.,13.); vec2 id = floor(p/cell), m = (id+.5)*cell, f = p-m;
    vec3 c = pic(m); float lum = dot(c,vec3(.3,.59,.11)); vec2 u = m/size; 
    // bars of sound run through the grid
    float bar = floor(m.x/(cell*4.)), beat = .5+.5*sin(time*2.1+bar*1.7)*sin(time*1.3+bar*.6), lvl = smoothstep(.06,0.,u.y+.5-.42*beat-.04);
    float rim = smoothstep(0.,.17,.5-max(abs(u.x),abs(u.y)) + (hash(id)-.5)*.09);
    float close = max(exp(-dot(m-at,m-at)/(size.y*size.y*.045))*near, min(1.,knock(m)*1.5));
    float r = cell*.5*(.16+.8*sqrt(lum)+.34*lvl)*rim*smoothstep(0.,1.,uIn*2.2-hash(id)-length(u)*.5);
    r = mix(r, cell*.74, close); vec3 k = mix(c*1.25+.05, mix(vec3(.78,.93,.2),c,.25), lvl*.8*(1.-close)); vec3 sharp = pic(p); k = mix(k, sharp, smoothstep(.35,.9,close));
    float w = fwidth(length(f))+.4, a = 1.-smoothstep(r-w,r+w*.3,length(f)); a = max(a, smoothstep(.55,.95,close)*step(.01,rim)); gl_FragColor = vec4(k, a);
    #include <colorspace_fragment>
  }`,
  glass: `float field(vec2 p, out vec2 g){ float h = 0.; g = vec2(0.); float c = size.y*.24; vec2 id = floor(p/c);
      for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){ vec2 q = id+vec2(i,j); vec2 r = hash2(q); if (r.y>.46) continue; vec2 m = (q+.5+.36*vec2(sin(time*.22+r.x*40.),cos(time*.19+r.y*40.)))*c; float R = c*(.16+.5*r.x*r.x)*smoothstep(0.,1.,uIn*2.-r.y); vec2 d = p-m; float l = dot(d,d)/(R*R+1.); if (l<1.){ float z = sqrt(1.-l); if (z>h){ h = z; g = d/(R+1.); } } }
      vec2 d = p-at; float R = size.y*.24*near, l = dot(d,d)/(R*R+1.); if (l<1.){ float z = sqrt(1.-l); if (z>h*.6){ h = z; g = d/(R+1.); } } return h; }
    void main(){ vec2 p = (vUv-.5)*size, g; float h = field(p,g); float in1 = step(.001,h);
      vec3 soft = haze(p);
      vec2 o = -g*(1.-h)*size.y*.17+shove(p); vec3 c = vec3(pic(p+o*1.06).r,pic(p+o).g,pic(p+o*.94).b);
      vec3 n = vec3(g,max(h,.02)); float sp = pow(max(0.,dot(normalize(n),normalize(vec3(-.5,.62,.62)))),60.), fr = pow(1.-h,3.);
      vec3 k = mix(soft*.8, c*1.06+sp*.9+fr*vec3(.32,.5,.42)*.7, in1*smoothstep(0.,.22,h)); gl_FragColor = vec4(k, edge(card(p,size*.5,34.))*smoothstep(0.,.5,uIn));
      #include <colorspace_fragment>
    }`,
  slats: `void main(){ vec2 p = (vUv-.5)*size; float n = floor(clamp(size.x/64.,9.,26.)), w = size.x/n, i = floor((p.x+size.x*.5)/w), m = (i+.5)*w-size.x*.5; float r = hash(vec2(i,3.));
      float o = clamp(uIn*1.9-abs(i/n-.5)*1.1-r*.12,0.,1.); o = o*o*(3.-2.*o); float ang = (1.-o)*1.45 + near*.95*exp(-pow((m-at.x)/(w*3.),2.))*sign(m-at.x+.01) + .035*sin(time*.6+i*.5) + 1.25*along(m);
      float c = max(cos(ang),.03), x = (p.x-m)/c; float hgt = size.y*.5*(1.-.07*r)-3.; float d = max(abs(x)-w*.5+.6, abs(p.y)-hgt); d = card(vec2(x,p.y),vec2(w*.5-.6,hgt),5.);
      vec3 k = pic(vec2(m+x,p.y)); float back = step(1.35,abs(ang)); vec3 wood = mix(vec3(.42,.24,.13),vec3(.55,.34,.19),.5+.5*sin(p.y*.05+r*20.+sin(p.y*.013+r*9.)*3.)); float s = abs(sin(ang)); k = mix(k, wood, smoothstep(.35,.95,s)); k *= mix(1., .62+.38*sin(ang+.6), min(1.,s*1.6)); k *= 1.-.22*smoothstep(w*.5-5.,w*.5,abs(x));
      gl_FragColor = vec4(k, (1.-smoothstep(-.8/c,.8/c,d)));
      #include <colorspace_fragment>
    }`,
}
const picture: MakeAct = async ({ el, load }) => {
  const look = el.dataset.look ?? 'bend', group = new THREE.Group(), taps = waves(3, 1.15); let rings = false
  const u = { t: { value: await load(el.dataset.src!) }, size: { value: new THREE.Vector2(1, 1) }, at: { value: new THREE.Vector2() }, uIn: { value: 0 }, near: { value: 0 }, time: { value: 0 }, pull: { value: 0 }, cut: { value: new THREE.Vector4() }, tap: taps }, tag = el.parentElement?.querySelector<HTMLElement>(':scope > .tag'), rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 32, 20), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, fragmentShader: HEAD + LOOKS[look],
    vertexShader: `uniform vec2 size; uniform float pull,uIn; varying vec2 vUv, vAt; void main(){ vUv = uv; vec3 p = vec3(position.xy*size,0.); float c = cos(position.x*3.14159); p.y += pull*c*size.y*.09; p.z -= abs(pull)*(1.-c)*size.x*.16; p.y -= (1.-uIn)*60.; vAt = p.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  })); mesh.frustumCulled = false; group.add(mesh)
  const alive = look !== 'bend'; let inn = 0, inside = false, cell = '', lx = 0, ly = 0
  const name = /shots\/([a-z]+)/.exec(el.dataset.src ?? '')?.[1]
  /** Heard in the material the picture is made of. */
  const say = (x: number, y: number, more: How) => { const r = el.getBoundingClientRect(); feel.play(look === 'dots' ? 'dots' : look === 'slats' ? 'slat' : look === 'glass' ? 'drops' : 'sheet', 1, ((r.left + r.width / 2 + x) / innerWidth) * 1.4 - 0.7, { name, x: x / (u.size.value.x / 2), y: y / (u.size.value.y / 2), ...more }) }
  return {
    group, size(w, h) { u.size.value.set(w, h) },
    press(x, y) { taps.add(x, y); say(x, y, { phase: 'down' }) },
    step({ dt, time, at, pass, speed }) {
      if (tag) u.cut.value.set(tag.offsetWidth, tag.offsetHeight, 1.9 * rem, 1.4 * rem)
      const W = u.size.value.x / 2, H = u.size.value.y / 2, on = at && Math.abs(at.x) < W && Math.abs(at.y) < H
      rings = taps.step(dt)
      if (!!on !== inside) { inside = !!on; if (at && !alive) say(at.x, at.y, { phase: inside ? 'over' : 'out' }); if (at) { lx = at.x; ly = at.y } }
      else if (on && at && alive && inn > 0.6) {
        // every light, slat or drop the pointer comes across
        const w = W * 2, n = look === 'slats' ? Math.floor(Math.min(26, Math.max(9, w / 64))) : 0, c = n ? String(Math.floor(((at.x + W) / w) * n)) : `${Math.floor(at.x / 44)}/${Math.floor(at.y / 44)}`
        if (c !== cell) { cell = c; say(at.x, at.y, { n: Number(c) || 0, fast: Math.min(1, Math.hypot(at.x - lx, at.y - ly) / 90) }) } lx = at.x; ly = at.y
      }
      if (pass > 0.1) inn = Math.min(1, inn + dt / (alive ? 1.9 : 0.9)); u.uIn.value = 1 - (1 - inn) ** 3; u.time.value = time
      if (at) { const k = 1 - Math.exp(-dt * 7); u.at.value.x += (at.x - u.at.value.x) * k; u.at.value.y += (at.y - u.at.value.y) * k }
      u.near.value += (Number(!!on) - u.near.value) * (1 - Math.exp(-dt * 5)); u.pull.value = look === 'bend' ? Math.max(-1, Math.min(1, speed / 70)) : 0
      return alive || rings || (inn > 0 && inn < 1) || Math.abs(u.near.value - Number(!!on)) > 0.004
    },
  }
}
export default picture
