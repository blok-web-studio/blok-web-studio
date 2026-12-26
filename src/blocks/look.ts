/* The light everything stands in. */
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
