/*
 * The guides as books on a shelf, one for each, in the colour of its topic. The pointer pulls a book out and turns its cover round, a click opens the guide.
 * `data-books` lists them as [name, tone, topic, address], and a link with `data-book` belongs to the book of that number. `data-open` keeps one of them out for good.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const MOST = 28
// one book: aBook is its number. Its parts are placed from the middle of its foot, with the spine at z = 0 and the pages behind it
const BOOK = /* glsl */ `
  uniform vec4 uA[${MOST}], uB[${MOST}];
  void stand(int i, inout vec3 q, inout vec3 n){
    vec4 A = uA[i], B = uB[i]; float c = cos(A.w), s = sin(A.w), d = B.y;
    q.z += d*.5; q.xz = vec2(c*q.x+s*q.z, -s*q.x+c*q.z); n.xz = vec2(c*n.x+s*n.z, -s*n.x+c*n.z); q.z -= d*.5;
    c = cos(B.x); s = sin(B.x); q.x -= B.z; q.xy = vec2(c*q.x-s*q.y, s*q.x+c*q.y); n.xy = vec2(c*n.x-s*n.y, s*n.x+c*n.y); q.x += B.z;
    q += A.xyz;
  }`
const PLACE = BOOK + /* glsl */ `
  attribute vec4 aAt; attribute vec4 aSize; attribute vec3 aTint;
  void place(out vec3 P, out vec3 N){
    vec3 q = aAt.xyz + corner*(aSize.xyz*.5-aSize.w)+position*aSize.w; N = normal; stand(int(aAt.w+.5), q, N); P = q; vTint = aTint; vLow = 1.;
  }`
const TONES: Record<string, [number, number, number]> = { ink: [0.0095, 0.0095, 0.0115], red: [0.67, 0.0135, 0.03], ivory: [0.86, 0.81, 0.75], sand: [0.5, 0.42, 0.33] }

/** The titles, printed on the spines and the covers. */
function print(env: THREE.Texture, uniforms: Record<string, THREE.IUniform>, map: THREE.Texture) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, envMap: env, map, transparent: true, depthWrite: false })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BOOK}
      attribute vec4 aAt; attribute vec3 aFace; attribute vec4 aCut;
      void letter(out vec3 P, out vec3 N){ vec3 q = aFace.z<.5 ? vec3(position.x*aFace.x, position.y*aFace.y, 0.) : vec3(0., position.y*aFace.y, -position.x*aFace.x); N = aFace.z<.5 ? vec3(0.,0.,1.) : vec3(1.,0.,0.); q += aAt.xyz; stand(int(aAt.w+.5), q, N); P = q; }`)
      .replace('#include <beginnormal_vertex>', 'vec3 bP,bN; letter(bP,bN); vec3 objectNormal = bN;').replace('#include <begin_vertex>', 'vec3 transformed = bP; vMapUv = mix(aCut.xy, aCut.zw, uv);')
  }
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; for (const k in p.attributes) g.setAttribute(k, p.attributes[k])
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 1
  return { mesh, g }
}

const shelf: MakeAct = ({ el, env, phone, renderer, wake }) => {
  const books = (JSON.parse(el.dataset.books ?? '[]') as [string, string, number, string][]).slice(0, MOST), N = books.length, out = el.dataset.open === undefined ? -1 : Number(el.dataset.open)
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-book]')]
  const vecs = () => Array.from({ length: MOST }, () => new THREE.Vector4(0, 0, 0, 0)), u = { uA: { value: vecs() }, uB: { value: vecs() } }
  const paper = document.createElement('canvas'), ink = new THREE.CanvasTexture(paper); ink.colorSpace = THREE.SRGBColorSpace; ink.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const group = new THREE.Group(), turn = new THREE.Group(), set = instanced(env, u, PLACE, 0.5), words = print(env, u, ink); turn.add(set.mesh, words.mesh); group.add(turn)
  interface Book { x: number; y: number; w: number; h: number; d: number; lean: number; foot: number; s: number; v: number; k: number }
  let list: Book[] = [], W = 1, H = 1, inn = 0, over = -1, told = -1, held = -1
  const pick = (i: number) => { if (i === held) return; const how = (b: Book, phase: 'over' | 'out') => feel.play('book', 1, b.x / W, { phase, big: Math.min(1, b.w / 60), y: b.h / H }); if (held >= 0 && i < 0) how(list[held], 'out'); held = i; if (i >= 0) how(list[i], 'over'); wake() }
  for (const a of links) { const i = Number(a.dataset.book); for (const e of ['pointerenter', 'focus']) a.addEventListener(e, () => { told = i; wake() }); for (const e of ['pointerleave', 'blur']) a.addEventListener(e, () => { if (told === i) told = -1; wake() }) }
  el.addEventListener('click', () => { const i = over; if (i < 0 || i === out) return; if (phone && told !== i) { told = i; wake(); return } { const b = list[i]; feel.play('book', 1, b.x / W, { phase: 'down', big: Math.min(1, b.w / 60), y: b.h / H }) } const a = document.createElement('a'); a.href = books[i][3]; a.hidden = true; document.body.append(a); a.click(); a.remove() })

  /** Draws every title once, spines standing and covers lying, packed into one picture. */
  function letters() {
    const at: number[] = [], face: number[] = [], cut: number[] = [], c = paper.getContext('2d')!, fit = (z: number) => {
      // rows of a picture at most 2048 wide
      const spots: [number, number][] = []; let x = 0, y = 0, tall = 0
      for (const [w, h] of [...list.map((b) => [b.w, b.h]), ...list.map((b) => [b.d, b.h])]) { const a = Math.ceil(w * z) + 4, b = Math.ceil(h * z) + 4; if (x + a > 2048) { x = 0; y += tall; tall = 0 } spots.push([x, y]); x += a; tall = Math.max(tall, b) }
      return { spots, tall: y + tall }
    }
    let z = phone ? 2 : 1.7, f = fit(z); while (f.tall > 2048) f = fit(z *= 0.93)
    paper.width = 2048; paper.height = f.tall; c.clearRect(0, 0, 2048, f.tall); c.textBaseline = 'alphabetic'
    list.forEach((b, i) => {
      const [title, tone] = books[i]; c.fillStyle = tone === 'ivory' || tone === 'sand' ? '#17171a' : '#f2ede7'
      const font = (px: number, face = "'Host Grotesk Variable', sans-serif", w = 500) => { c.font = `${w} ${px}px ${face}`; c.letterSpacing = face.startsWith('L') ? '0px' : `${-px * 0.035}px` }
      // the spine, read from the top down
      { const [x, y] = f.spots[i]; let px = Math.min(b.w * z * 0.46, b.h * z * 0.085); font(px); const room = b.h * z * 0.72; const long = c.measureText(title).width; if (long > room) { px *= room / long; font(px) }
        c.save(); c.translate(x + (b.w * z) / 2, y + b.h * z * 0.145); c.rotate(Math.PI / 2); c.fillText(title, 0, px * 0.33); c.restore() }
      // the cover
      { const [x, y] = f.spots[N + i], w = b.d * z, h = b.h * z, m = w * 0.1; let px = w * 0.15, lines: string[] = []
        for (;; px *= 0.94) { font(px, undefined, 400); lines = ['']; for (const t of title.split(' ')) { const next = (lines.at(-1) + ' ' + t).trim(); if (c.measureText(next).width > w - m * 2 && lines.at(-1)) lines.push(t); else lines[lines.length - 1] = next } if (lines.length * px < h * 0.5 && lines.every((l) => c.measureText(l).width <= w - m * 2)) break }
        lines.forEach((l, k) => c.fillText(l, x + m, y + m + px * (0.8 + k * 1.02))); font(w * 0.12, "LOT, 'Host Grotesk Variable'", 800); c.fillText('BLOK.', x + m, y + h - m) }
      const uv = (k: number, w: number, h: number) => { const [x, y] = f.spots[k]; cut.push(x / 2048, 1 - (y + h * z) / f.tall, (x + w * z) / 2048, 1 - y / f.tall) }
      at.push(0, b.h / 2, 0.5, i); face.push(b.w, b.h, 0); uv(i, b.w, b.h)
      at.push(b.w / 2 + 0.5, b.h / 2, -b.d / 2, i); face.push(b.d, b.h, 1); uv(N + i, b.d, b.h)
    })
    ink.dispose(); ink.needsUpdate = true; const put = (n: string, v: number[], s: number) => words.g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(v), s)); put('aAt', at, 4); put('aFace', face, 3); put('aCut', cut, 4); words.g.instanceCount = N * 2
  }
  // printed again if a typeface arrives late
  const faces = ["500 20px 'Host Grotesk Variable'", '800 20px LOT']; if (!faces.every((f) => document.fonts.check(f))) void Promise.all(faces.map((f) => document.fonts.load(f))).then(() => { if (list.length) { letters(); wake() } }, () => {})
  return {
    group,
    size(w, h) {
      W = w; H = h; const r = dice(4), rows = out >= 0 ? 1 : w < 620 ? 3 : w < 1000 ? 2 : 1, was = list; list = []
      // topics stay together, so a row ends where a topic does
      const lines: number[][] = Array.from({ length: rows }, () => []); { const each = N / rows; let row = 0; books.forEach((b, i) => { if (i && books[i - 1][2] !== b[2] && lines[row].length >= each * 0.8 && row < rows - 1) row++; lines[row].push(i) }) }
      const at: number[] = [], size: number[] = [], tint: number[] = [], tall = (h / rows) * (out >= 0 ? 0.72 : rows > 1 ? 0.8 : 0.86), DEEP = Math.min(tall * 0.66, out >= 0 ? 340 : 270)
      const part = (i: number, x: number, y: number, z: number, a: number, b: number, c: number, e: number, t: [number, number, number]) => { at.push(x, y, z, i); size.push(a, b, c, Math.min(e, a * 0.45, b * 0.45, c * 0.45)); tint.push(...t) }
      lines.forEach((line, row) => {
        const seeds = line.map(() => [r(), r()]), gaps = line.filter((i, k) => k && books[i][2] !== books[line[k - 1]][2]).length, first = out >= 0 ? 0.52 : 1
        // the last of a longer topic rests against its neighbour
        const leans = line.map((i, k) => out < 0 && k > 1 && books[line[k - 1]][2] === books[i][2] && (k === line.length - 1 || books[line[k + 1]][2] !== books[i][2]) ? 0.05 + seeds[k][0] * 0.045 : 0)
        const hs = seeds.map(([a]) => tall * (0.8 + a * 0.2)), slack = leans.reduce((a, l, k) => a + hs[k] * Math.sin(l), 0), units = seeds.reduce((a, [, b]) => a + 0.82 + b * 0.42, 0) + gaps * 0.55
        const t = Math.min((w * first - slack) / units, tall * (out >= 0 ? 0.17 : 0.24)); let x = -(units * t + slack + (out >= 0 ? DEEP * 0.62 : 0)) / 2; const foot = h / 2 - ((row + 1) * h) / rows + (rows > 1 ? h / rows * 0.06 : h * (out >= 0 ? 0.13 : 0.055))
        { const deep = DEEP, wide = out >= 0 ? units * t + t * 0.6 : w; part(MOST - 1, out >= 0 ? x + (units * t) / 2 : 0, foot - 5, -deep / 2 + 6, wide, 9, deep + 24, 3, TONES.ink) }
        line.forEach((i, k) => {
          if (k && books[i][2] !== books[line[k - 1]][2]) x += t * 0.55
          const bw = t * (0.82 + seeds[k][1] * 0.42) - 1.5, bh = hs[k], lean = leans[k], d = Math.min(bh * 0.66, DEEP), tone = TONES[books[i][1]]; if (lean) x += bh * 0.94 * Math.sin(lean)
          list[i] = { x: x + bw / 2, y: foot, w: bw, h: bh, d, lean, foot: bw / 2 * -1, s: was[i]?.s ?? 0, v: 0, k: was[i]?.k ?? 0 }; x += bw + 1.5
          const c = Math.max(2, bw * 0.075), e = c * 0.7, page: [number, number, number] = [0.8, 0.74, 0.64]
          for (const q of [-1, 1]) part(i, q * (bw - c) / 2, bh / 2, -d / 2, c, bh, d, e, tone); part(i, 0, bh / 2, -c / 2, bw, bh, c, e, tone); part(i, 0, bh / 2, -d / 2, bw - c * 1.6, bh - c * 3, d - c * 3, 0.5, page)
          // two raised bands, as on a bound book
          for (const y of [0.045, 0.915]) part(i, 0, bh * y, -c / 2 + 0.8, bw + 0.8, Math.max(2, bh * 0.008), c, 0.8, books[i][1] === 'ivory' ? TONES.red : books[i][1] === 'sand' ? TONES.ink : TONES.ivory)
        })
      })
      set.fill({ aAt: [at, 4], aSize: [size, 4], aTint: [tint, 3] }); letters()
    },
    shadow: () => Math.max(W, H) * 0.6,
    step({ dt, at, look, pass }) {
      if (pass > 0.1) inn += dt; turn.rotation.set(0.1 - look.y * 0.05, look.x * 0.07, 0)
      over = -1; if (at && Math.abs(at.x) < W / 2 && Math.abs(at.y) < H / 2) { let best = Infinity; list.forEach((b, i) => { const off = Math.abs(at.x - b.x + (b.lean ? (at.y - b.y) * Math.sin(b.lean) : 0)) - b.w / 2; if (off < Math.min(best, 26) && at.y > b.y && at.y < b.y + b.h) { best = off; over = i } }) }
      // a book that is out can be pointed at where it is now
      if (over < 0 && held >= 0 && at) { const b = list[held]; if (at.y > b.y && at.y < b.y + b.h && at.x > b.x - b.w && at.x < b.x + b.d * 0.62 && list.every((q) => q === b || at.x < q.x - q.w / 2 || at.x > q.x + q.w / 2)) over = held }
      const say = over >= 0 && over !== out && !phone ? 'Open' : ''; if ((el.dataset.cursor ?? '') !== say) { if (say) el.dataset.cursor = say; else delete el.dataset.cursor }
      pick(over >= 0 ? over : told); let more = false
      list.forEach((b, i) => {
        const goal = i === out ? 1 : i === held ? (out >= 0 ? 0.3 : 1) : 0, pull = (goal - b.s) * 70 - b.v * 13.5; b.v += pull * dt; b.s += b.v * dt; if (Math.abs(goal - b.s) + Math.abs(b.v) > 0.002) more = true
        const k = Math.min(1, Math.max(0, (inn - 0.05 - i * 0.045) / 0.7)), fall = 1 - (1 - k) ** 3; if (k < 1) more = true
        const round = Math.max(0, b.s - 0.35) / 0.65, away = held >= 0 && held !== i && out < 0 && list[held].y === b.y && Math.abs(held - i) === 1 ? Math.sign(i - held) * list[held].s * b.w * 0.1 : 0
        u.uA.value[i].set(b.x + away + round * b.d * (out >= 0 ? 0.42 : 0.12), b.y + (1 - fall) * H * 0.5 + b.s * b.h * (out >= 0 ? 0.03 : 0.05) + (1 - fall) * i * 4, b.s * b.d * 0.95 - (1 - fall) * 120, -round * (out >= 0 ? 0.86 : 0.8)); u.uB.value[i].set((b.lean + (1 - fall) * 0.25) * (1 - Math.min(1, b.s)), b.d, b.foot, 0)
      })
      return more
    },
  }
}
export default shelf
