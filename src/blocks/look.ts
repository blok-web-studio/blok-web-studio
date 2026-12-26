/* The light the blocks stand in, and the page behind them. */
import * as THREE from 'three'

/** A photo studio: dim walls, one large soft box above, two strips at the sides and a low bounce. */
export function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene()
  const lamp = (w: number, h: number, power: number, at: [number, number, number], color = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(...at); m.lookAt(0, 0, 0); s.add(m)
  }
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.3,.29,.28), vec3(.62,.63,.66), smoothstep(-.25,.7,y)); gl_FragColor=vec4(c,1.); }',
  }))
  s.add(room)
  lamp(9, 6, 9, [-5, 10, 6], '#fff6ea'); lamp(2.2, 10, 7, [-12, 3, 4]); lamp(1.6, 9, 5, [12, 4, 3], '#eaf3ff'); lamp(12, 1.6, 2.4, [0, 2.5, -13]); lamp(10, 3, 0.9, [0, -6, 10], '#fff1df')
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.012).texture
  pm.dispose()
  return t
}

/** The page itself: flat colour that turns out to be made of blocks where the pointer passes. */
export function makePage() {
  const u = { tTouch: { value: null as THREE.Texture | null }, c: { value: new THREE.Color() }, view: { value: new THREE.Vector2(1, 1) }, dpr: { value: 1 }, y: { value: 0 }, cell: { value: 34 }, on: { value: 1 } }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: u, toneMapped: false,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: /* glsl */ `uniform sampler2D tTouch; uniform vec3 c; uniform vec2 view; uniform float dpr,y,cell,on;
      float lift(vec2 id){ vec2 p=(id+.5)*cell; p.y+=y; vec3 t=texture2D(tTouch,p/view).xyz; float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); return t.z*on*(.35+.65*r); }
      void main(){
        vec2 p=gl_FragCoord.xy/dpr; p.y-=y; vec2 id=floor(p/cell), f=fract(p/cell)-.5;
        float h=lift(id); vec3 k=c;
        // the shade a raised neighbour throws, light from the upper left
        vec2 q=p/cell; vec2 from=floor(q+vec2(-.32,.32)); float up=max(0.,lift(from)-h);
        k*=1.-up*.2;
        vec2 e=abs(f); float edge=max(e.x,e.y), line=smoothstep(.5-1.6/cell,.5-.5/cell,edge);
        float lit=dot(normalize(f+1e-4),vec2(-.7,.7));
        k*=1.+h*.035; k*=1.+line*h*lit*.16; k*=1.-smoothstep(.485,.5,edge)*h*.1;
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false; mesh.renderOrder = -10
  return { mesh, u }
}
