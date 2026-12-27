// Adapted from the owner's dockside-scena-3d/main.js cinematics.
// The same photograph, sea mask, optics, real compressed meshes and shaders are used at every viewport.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export async function createWorld(canvas) {
const W = 1080, H = 1920, PITCH = 52.1972 * Math.PI / 180, CAM = [0, 15.97, 12.38885], WATER = -0.2, EDGE = -1.42

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha:false });
const viewport = new THREE.Vector2(W,H);
function resize(w, h, dpr = window.devicePixelRatio || 1) {
  renderer.setDrawingBufferSize(Math.max(1,Math.round(w)), Math.max(1,Math.round(h)), Math.min(2, Math.max(1,dpr)));
  renderer.getDrawingBufferSize(viewport);
}
resize(canvas.clientWidth || 360, canvas.clientHeight || 640);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28.0725, W / H, 1, 60)
camera.position.set(...CAM); camera.rotation.x = -PITCH; camera.updateMatrixWorld()
const load = (u, c = true) => new Promise((ok, no) => new THREE.TextureLoader().load(u, (t) => { if (c) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t) }, undefined, no))
const glb = (u) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(u)
/** A pixel of the reference on the ground. */
const P = (px, py, y = 0) => { const v = new THREE.Vector3(px / 450 - 1, 1 - py / 800, 0.5).unproject(camera).sub(camera.position); const k = (y - CAM[1]) / v.y; return new THREE.Vector3(k * v.x, y, CAM[2] + k * v.z) }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }

// ---------- light: a low warm sun from the right and behind, as in the painting
const sun = new THREE.DirectionalLight(0xffe0b0, 3.7); sun.position.set(3.9, 7.8, -4.4).multiplyScalar(1.6); sun.target.position.set(0, 0, -1.2); scene.add(sun, sun.target)
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 1, far: 32 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.4
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0xc9a57a, 0.38))
{ // what the paint reflects: a blue sky, a bright patch of sun, warm stone below
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(.62,.80,1.), vec3(.13,.34,.78), clamp(d.y * 1.3, 0., 1.)); c = mix(c, vec3(.52,.40,.27), smoothstep(.02, -.12, d.y)); float s = max(0., dot(d, normalize(vec3(3.9, 7.8, -4.4)))); c += vec3(1., .9, .7) * (pow(s, 220.) * 26. + pow(s, 9.) * .7); float cl = smoothstep(.5, .8, sin(d.x * 7. + d.z * 3.) * sin(d.z * 5. - d.x * 2.)) * smoothstep(.1, .4, d.y); c += cl * .45; gl_FragColor = vec4(c, 1.); }' })))
  const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(s, 0.012).texture; scene.environmentIntensity = 0.62; g.dispose(); s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
}
const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p)*.55 + vn(p*2.1+7.3)*.28 + vn(p*4.3+3.1)*.17; }`
const animated = []


  const asset = (name) => './scene3d/'+name;
  const [plate,sea,lines,carFile,ferryFile] = await Promise.all([load(asset('plate.webp')),load(asset('sea.png'), false),load(asset('lines.png')),glb(asset('car.glb')),glb(asset('ferry.glb'))]);
  // ---------- the painting; its sea sways and glitters
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: plate }, sea: { value: sea }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform sampler2D map, sea; uniform float t; varying vec2 u; ${NOISE}
    void main(){ float m = texture2D(sea, u).r; float depth = mix(1., .55, smoothstep(.6, 1., u.y)); vec2 q = vec2(u.x * 26., u.y * 90.) / depth;
      vec2 w = vec2(fbm(q * .5 + vec2(t * .55, t * .3)) - .5, fbm(q * .5 + vec2(9. - t * .4, t * .65)) - .5);
      vec3 c = texture2D(map, u + w * vec2(.013, .0075) * depth * m).rgb;
      float a = fbm(q * vec2(1.1, 1.3) + vec2(t * .8, -t * .5)), b = fbm(q * vec2(1.4, 1.1) - vec2(t * .7, t * .6) + 31.);
      float g = smoothstep(.62, .80, a) * smoothstep(.56, .74, b); c += vec3(1., .98, .9) * g * m * .75; c *= 1. + (a - .5) * .16 * m;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` })); back.frustumCulled = false; back.renderOrder = -10; scene.add(back); animated.push((t) => { back.material.uniforms.t.value = t })

  // ---------- ground: hides what is under the quay, catches shadows, carries the white paint
  const flat = (w, d, m, x, y, z, order) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.renderOrder = order; scene.add(o); return o }
  flat(16, 12, new THREE.MeshBasicMaterial({ colorWrite: false }), 0, -0.004, EDGE + 6, -9)
  const shade = (o) => new THREE.ShadowMaterial({ color: 0x1c1420, opacity: o, transparent: true, depthWrite: false })

  // The upper five waiting bays are the reference pixels, untouched. The original
  // lower strip is irregular for the fixed cinematic; lay its actual broken paint
  // strokes on the boundaries of the playable 4 x 3 grid (300 texture px per metre).
  const repainted = document.createElement('canvas');
  repainted.width = repainted.height = 1800;
  const ctx = repainted.getContext('2d'), ink = lines.image;
  ctx.drawImage(ink,0,0,1800,485,0,0,1800,485);
  const xMark=[180,540,900,1260,1620], yMark=[564,936,1308,1680];
  for(let j=0;j<yMark.length;j++) {
    for(let i=0;i<4;i++) {
      let sx=200+((j*193+i*301)%1000), sy=j%2 ? 1665:563;
      ctx.drawImage(ink,sx,sy-2,355,20,xMark[i]-2,yMark[j]-9,364,18);
    }
  }
  for(let i=0;i<xMark.length;i++)for(let j=0;j<3;j++){
    const sx=(i+j)%3===0?1598:172, sy=590+((i*167+j*104)%575);
    ctx.drawImage(ink,sx-2,sy,20,309,xMark[i]-9,yMark[j]-2,18,376);
  }
  const arrowInk=document.createElement('canvas'); arrowInk.width=81;arrowInk.height=142;
  arrowInk.getContext('2d').drawImage(ink,860,656,81,142,0,0,81,142);
  const arrowMap=new THREE.CanvasTexture(arrowInk);arrowMap.colorSpace=THREE.SRGBColorSpace;arrowMap.anisotropy=8;
  const marking=new THREE.CanvasTexture(repainted);marking.colorSpace=THREE.SRGBColorSpace;marking.anisotropy=8;lines.dispose();
  flat(6, 6, new THREE.MeshBasicMaterial({ map: marking, transparent: true, depthWrite: false, toneMapped: false }), 0, 0, 1.5, 1)
  flat(16, 12, shade(0.56), 0, 0.002, EDGE + 6, 2).receiveShadow = true
  flat(16, 14, new THREE.ShadowMaterial({ color: 0x02283a, opacity: 0.42, transparent: true, depthWrite: false }), 0, WATER, EDGE - 7, 2).receiveShadow = true

  // ---------- models: forward is -z, a car is 1 long
  const PAINT = { blue: null, yellow: [0.98, 0.55, 0.012], green: [0.055, 0.30, 0.03], red: [0.62, 0.012, 0.016] }
  /** Meshy's blue becomes any colour: only the blue parts of the texture change, with their own light and dark. */
  const tint = (m, name) => { const c = m.clone(); c.metalness = Math.min(c.metalness, 1); const paint = PAINT[name] ?? [0.012, 0.135, 0.66]
    c.onBeforeCompile = (s) => { s.uniforms.paint = { value: new THREE.Vector3(...paint) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 paint;\n#define GLASS ${m === C.m ? '1.' : '0.'}`).replace('#include <map_fragment>', '#include <map_fragment>\n{ float k = smoothstep(.04, .22, diffuseColor.b - max(diffuseColor.r, diffuseColor.g * .8)); float v = clamp(diffuseColor.b / .62, 0., 1.25); float g = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), sat = (g - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(g, .01); float glass = (1. - smoothstep(.10, .34, sat)) * (1. - smoothstep(.34, .60, g)) * GLASS; diffuseColor.rgb *= 1. - .62 * glass; diffuseColor.rgb = mix(diffuseColor.rgb, paint * v, k); }') }
    c.customProgramCacheKey = () => name + (m === C.m); return c }
  /** The files are packed (meshopt, whole numbers); moving and scaling the points needs ordinary floats. */
  const plain = (q) => { const g = new THREE.BufferGeometry(); g.setIndex(q.index); for (const [n, a] of Object.entries(q.attributes)) { const v = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) v[i * a.itemSize + k] = a.getComponent(i, k); g.setAttribute(n, new THREE.BufferAttribute(v, a.itemSize)) } return g }
  const mesh = (f) => { let m; f.scene.traverse((o) => { if (o.isMesh) m = o }); f.scene.updateMatrixWorld(true); const g = plain(m.geometry).applyMatrix4(m.matrixWorld); g.rotateY(-Math.PI / 2); g.computeBoundingBox(); return { g, m: m.material } }
  const C = mesh(carFile), F = mesh(ferryFile)
  const fit = (g, sx, sy, sz, baseY) => { g.scale(sx, sy, sz); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, baseY - b.min.y, -(b.min.z + b.max.z) / 2) }
  const cs = 1 / 1.903; fit(C.g, cs * 1.27, cs * 1.1, cs * 1.06, 0)
  C.m.roughness = 0.5; C.m.envMapIntensity = 1.25
  const FK = 2.5, FL = FK * 0.70; fit(F.g, FK, FK * 0.95, FL, WATER - 0.02)
  const LEN = 1.903 * FL, DECK = WATER - 0.02 + (0.335 - 0.25) * FK * 0.95 + 0.004
  F.m.envMapIntensity = 0.75

  const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 63); g.addColorStop(0, 'rgba(12,8,14,.85)'); g.addColorStop(0.55, 'rgba(12,8,14,.55)'); g.addColorStop(1, 'rgba(12,8,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }) })()
  const glowG = {}; for (const k of [1.5, 0.8]) { const g = glowG[k] = C.g.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + 0.05 * k) + n.getX(i) * 0.012 * k, p.getY(i) + n.getY(i) * 0.01 * k, p.getZ(i) * (1 + 0.024 * k) + n.getZ(i) * 0.012 * k) }
  const mats = new Map(), geometries = new Map();
  const cached = (key, fn, map=mats) => { if(!map.has(key))map.set(key,fn());return map.get(key) };
  const sharedGeo = (key,fn)=>cached(key,fn,geometries);

  const car = (color) => { const o = new THREE.Group(), body = new THREE.Mesh(C.g, cached("carPaint"+color,()=>tint(C.m,color))); body.castShadow = body.receiveShadow = true
    const under = new THREE.Mesh(sharedGeo("shadow",()=>new THREE.PlaneGeometry(0.74, 1.24).rotateX(-Math.PI / 2)), blob); under.position.y = 0.006; under.renderOrder = 3
    const glow = new THREE.Group(); for (const [k, c] of [[1.5, 0x4db4ff], [0.8, 0xf2fbff]]) { const g = new THREE.Mesh(glowG[k], cached("outline"+k,()=>new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide, toneMapped: false, depthWrite: false }))); g.renderOrder = k > 1 ? -6 : -5; glow.add(g) } glow.visible = false
    const tilt = new THREE.Group(); tilt.add(body, glow); const arrow=new THREE.Mesh(sharedGeo("arrow",()=>new THREE.PlaneGeometry(.18,.28).rotateX(-Math.PI/2)),cached("arrowPaint",()=>new THREE.MeshBasicMaterial({map:arrowMap,transparent:true,depthWrite:false,toneMapped:false})));
    arrow.position.set(0,.011,-.698);arrow.visible=false;arrow.name="painted-direction";arrow.renderOrder=4;
    o.add(under, tilt,arrow); scene.add(o); body.name="car-body"; return Object.assign(o, { tilt, glow, body, arrow,color }) }

  // ---------- ferries: Meshy's hull, our own deck paint and a ramp that moves
  const deckPaint = (capacity=4) => { const c = document.createElement('canvas'); c.width = 520; c.height = 960; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = 'rgba(240,238,230,.92)'; x.lineWidth = 9
    for (const i of [0, 1]) for (const j of [0, 1]) { if(j*2+i>=capacity)continue; const l = 20 + i * 245, t = 20 + j * 465; x.strokeRect(l, t, 235, 455); const mx = l + 117, my = t + 235; x.lineWidth = 8
      x.beginPath(); x.moveTo(mx - 58, my + 8); x.lineTo(mx - 38, my - 28); x.lineTo(mx + 38, my - 28); x.lineTo(mx + 58, my + 8); x.stroke(); x.beginPath(); x.roundRect(mx - 68, my + 6, 136, 40, 10); x.stroke(); x.fillRect(mx - 58, my + 46, 24, 16); x.fillRect(mx + 34, my + 46, 24, 16); x.lineWidth = 9 }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) }
  const HEX = { blue: '#1a56cf', yellow: '#ffcf12', red: '#c81f26', green: '#429532' }
  const rampPaint = (color) => { const c = document.createElement('canvas'); c.width = 512; c.height = 480; const x = c.getContext('2d'); x.fillStyle = HEX[color]; x.fillRect(0, 0, 512, 480); x.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 24; i++) for (let j = 0; j < 22; j++) { x.save(); x.translate(44 + i * 18.5, 12 + j * 21.5); x.rotate((i + j) % 2 ? 0.8 : -0.8); x.fillRect(-6, -1.6, 12, 3.2); x.restore() }
    for (const e of [0, 484]) for (let j = -1; j < 14; j++) { x.fillStyle = j % 2 ? '#fff' : (color === 'blue' ? '#1f63dd' : '#d8262c'); x.beginPath(); x.moveTo(e, j * 36); x.lineTo(e + 28, j * 36 + 18); x.lineTo(e + 28, j * 36 + 54); x.lineTo(e, j * 36 + 36); x.fill() }
    x.strokeStyle = '#fff'; x.lineWidth = 26; x.lineJoin = 'miter'; for (const y of [190, 270]) { x.beginPath(); x.moveTo(180, y + 46); x.lineTo(256, y); x.lineTo(332, y + 46); x.stroke() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  /** The underside of a raised ramp: a steel frame, with the warning stripes along its free edge. */
  const ribs = (color) => { const c = document.createElement('canvas'); c.width = 512; c.height = 420; const x = c.getContext('2d'); x.fillStyle = HEX[color]; x.fillRect(0, 0, 512, 420)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const l = 22 + i * 95, t = 74 + j * 112; x.fillStyle = 'rgba(0,10,30,.30)'; x.fillRect(l, t, 84, 100); x.fillStyle = 'rgba(0,10,30,.22)'; x.fillRect(l, t, 84, 12); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(l, t + 96, 84, 4) }
    for (let i = -1; i < 14; i++) { x.fillStyle = i % 2 ? '#fff' : '#d8262c'; x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40 + 40, 0); x.lineTo(i * 40 + 70, 54); x.lineTo(i * 40 + 30, 54); x.fill() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const STERN = LEN / 2 - 0.03, RAMP = 1.02
  const SLOTS = [[-0.35, -0.40], [0.35, -0.40], [-0.35, 0.75], [0.35, 0.75]].map(([x, z]) => new THREE.Vector3(x, DECK, z + 0.26))
  const ferry = (color) => { const o = new THREE.Group(), hull = new THREE.Mesh(F.g, cached("hull"+color,()=>tint(F.m,color))); hull.castShadow = hull.receiveShadow = true
    const deck = new THREE.Mesh(sharedGeo("deck",()=>new THREE.PlaneGeometry(1.42, 2.36).rotateX(-Math.PI / 2)), cached("deckPaint4",()=>deckPaint(4))); deck.position.set(0, DECK + 0.006, 0.435); deck.receiveShadow = true; deck.renderOrder = 3
    const side = cached("side"+color,()=>new THREE.MeshStandardMaterial({ color: HEX[color], roughness: 0.6 })), top = cached("ramp"+color,()=>new THREE.MeshStandardMaterial({ map: rampPaint(color), color: 0xc9c9c9, roughness: 0.7 }))
    const under = cached("under"+color,()=>{const rib=ribs(color);return new THREE.MeshStandardMaterial({ map: rib, roughness: 0.7, emissiveMap: rib, emissive: 0xffffff, emissiveIntensity: 0.22 })})
    const plate = new THREE.Mesh(sharedGeo("ramp",()=>new THREE.BoxGeometry(1.38, 0.05, RAMP)), [side, side, top, under, side, side]); plate.position.set(0, -0.012, RAMP / 2); plate.castShadow = plate.receiveShadow = true
    const ramp = new THREE.Group(); ramp.add(plate); ramp.position.set(0, DECK, STERN)
    // Foam and the dark water along the hull, and the wake behind it.
    const foam = new THREE.Mesh(sharedGeo("wake",()=>new THREE.PlaneGeometry(4.6, 12).rotateX(-Math.PI / 2).translate(0,0,3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, viewport: {value:viewport}, wake: { value: 0 }, lag: { value: 0 }, sea: { value: sea } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform vec2 viewport; uniform float t, wake, lag; uniform sampler2D sea; ${NOISE}
      float box(vec2 q, vec2 b, float r){ q = abs(q) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main(){ vec2 q = p; float taper = smoothstep(${(-LEN / 2).toFixed(2)}, ${(-LEN / 2 + 1.1).toFixed(2)}, q.y); float d = box(q, vec2(mix(.58, .92, taper), ${(LEN / 2).toFixed(2)}), .25);
        float n = fbm(q * 5. + vec2(t * .35, -t * .5 - lag * 2.)), n2 = fbm(q * 11. + vec2(-t * .6, t * .4 - lag * 4.));
        float a = smoothstep(.09 + .16 * wake, -.02, d + (n - .5) * .22) * smoothstep(.40 - .10 * wake, .64, n2 + .06);
        float s = q.y - ${(LEN / 2).toFixed(2)}; float w = (.72 + s * .16); float v = smoothstep(-.1, .12, s) * smoothstep(6.4, .8, s) * smoothstep(w + .15, w - .25, abs(q.x) + (n - .5) * .5); float churn = smoothstep(1.6, 0., s);
        a = max(a, wake * v * smoothstep(.46 - .22 * churn, .64 - .1 * churn, n * .5 + n2 * .6)); float arm = smoothstep(.16, 0., abs(abs(q.x) - (.92 + (q.y + ${(LEN / 2).toFixed(2)}) * .20)) + (n2 - .5) * .22) * smoothstep(-1.9, -1., q.y) * smoothstep(3.6, .4, q.y); a = max(a, wake * arm * .8 * smoothstep(.35, .6, n2));
        float dark = smoothstep(.34, -.05, d) * .5; vec3 c = mix(vec3(.01, .10, .15), vec3(.93, .985, 1.), clamp(a, 0., 1.)); gl_FragColor = vec4(c, max(dark * (1. - a), a * .92) * smoothstep(.45, .85, texture2D(sea, gl_FragCoord.xy / viewport).r)); }` }))
    foam.position.set(0, WATER + 0.004, 0); foam.renderOrder = 3
    const swim = new THREE.Group(); swim.add(hull, deck, ramp); o.add(foam, swim); scene.add(o); hull.name="ferry-hull"; return Object.assign(o, { swim, ramp, foam, hull, deck, color, load: 0 }) }
  const berth = (px) => new THREE.Vector3(P(px, 560).x, 0, EDGE - 0.93 - STERN), A = berth(334), B = berth(668)
  const RAMP_FOOT = EDGE + 0.12
  const height = (z, f) => { const deck = DECK + f.swim.position.y; return z > RAMP_FOOT ? 0 : z < f.position.z + STERN ? deck : THREE.MathUtils.lerp(0.035, deck, clamp((RAMP_FOOT - z) / (RAMP_FOOT - f.position.z - STERN))) }
  // ---------- sailing
  /** Straight out to sea (blue), or left through the gap between the island and the headland (yellow); checked against the sea mask. */
  const way = (P) => new THREE.CubicBezierCurve3(...P.map(([x, z]) => new THREE.Vector3(x, 0, z)))
  const OUT = [[way([[A.x, A.z], [A.x, A.z - 1.2], [A.x - 0.02, A.z - 4], [A.x - 0.05, -11.5]]), 3.7, 0], [way([[B.x, B.z], [0, B.z - 0.02], [-1, -5.5], [-1, -11.5]]), 4.0, 0.42]]
  const sail = (f, [curve, T, turn], from, t) => { const k = clamp((t - from) / T), u = k ** 1.75, q = curve.getPoint(u); f.position.set(q.x, 0, q.z); f.rotation.y = turn * Math.sin(Math.PI * clamp(u / 0.8) ** 0.75); f.visible = t < from + T + 1.4
    f.foam.material.uniforms.wake.value = smooth((t - from) / 1.3) * (1 - smooth((t - from - T + 0.5) / 1.9)); f.foam.material.uniforms.lag.value = u * 7 }
  const lift = (f, up) => { f.ramp.rotation.x = -1.12 * up + (1 - up) * Math.atan2(DECK + f.swim.position.y - 0.03, RAMP) }
    const board = (c, f, slot) => { c.visible = f.visible; const p = f.swim.localToWorld(SLOTS[slot].clone()); c.position.copy(p); c.rotation.set(0, f.rotation.y, 0); c.tilt.rotation.set(0, 0, f.swim.rotation.z); c.tilt.position.y = 0 }

  const bob=(f,t,i=0,reduced=false)=>{
    f.swim.position.y=(reduced?0:Math.sin(t*1.5+i*2)*.008)-.012*f.load;
    f.swim.rotation.z=reduced?0:Math.sin(t*1.1+i)*.006;
    f.swim.rotation.x=reduced?0:Math.sin(t*.9+i*1.7)*.003;
    f.foam.material.uniforms.t.value=t+i*5;
  };
  const setCapacity=(f,n)=>{ n=clamp(Math.trunc(n)||4,1,4);f.deck.material=cached("deckPaint"+n,()=>deckPaint(n)) };
  // Gameplay markings are optional overlays. Never swap, retint or scale the donor meshes.
  const numeral=(o,number,boat)=>{
    if(!number){if(o.badge)o.badge.visible=false;return}
    const mat=cached('pilotMarker'+number,()=>{
      const a=document.createElement('canvas');a.width=a.height=128;const g=a.getContext('2d');
      g.beginPath();g.moveTo(12,9);g.lineTo(116,9);g.lineTo(116,92);g.lineTo(64,123);g.lineTo(12,92);g.closePath();g.strokeStyle='#fff9e0';g.lineWidth=7;g.fillStyle='#15394b';g.fill();g.stroke();
      g.font='900 72px system-ui';g.fillStyle='#fff3c4';g.textAlign='center';g.textBaseline='middle';g.fillText(String(number),64,60);
      const m=new THREE.CanvasTexture(a);m.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:m,transparent:true,depthTest:false,depthWrite:false,toneMapped:false})
    });
    if(!o.badge){o.badge=new THREE.Sprite(mat);(boat?o.swim:o.tilt).add(o.badge);o.badge.renderOrder=10}
    o.badge.visible=true;o.badge.material=mat;o.badge.position.set(boat?-.62:-.20,boat?.52:.46,boat?.07:-.07);o.badge.scale.setScalar(boat?.51:.40);
  };
  const accent=(o,id,kind)=>{
    if(!id){if(o[kind])o[kind].visible=false;return}
    let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;
    const c=['#fff2b1','#112e56','#ffc849','#8ee5dd','#f8e9df','#e76e4d','#86c5de'][h%7],
      mat=cached(kind+id,()=>{const a=document.createElement('canvas');a.width=128;a.height=64;const g=a.getContext('2d');
      g.fillStyle=c;g.fillRect(0,0,128,64);g.fillStyle='#fff8e4';const n=h%4+1;for(let i=0;i<n;i++)g.fillRect(9+i*26,0,8+(h%8),64);
      if(id==='check'){for(let x=0;x<8;x++)for(let y=0;y<4;y++)if((x+y)%2){g.fillStyle='#17324a';g.fillRect(x*16,y*16,16,16)}}
      const m=new THREE.CanvasTexture(a);m.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:m,side:THREE.DoubleSide,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2})});
    if(!o[kind]){const isCar=kind==='livery',isFlag=kind==='mastflag',geo=sharedGeo(kind,()=>{const g=new THREE.PlaneGeometry(isCar?.10:isFlag?.42:.42,isCar?.28:isFlag?.22:.092);
      if(!isFlag)g.rotateX(-Math.PI/2);return g});
      o[kind]=new THREE.Mesh(geo,mat);(isCar?o.tilt:o.swim).add(o[kind]);const g=o[kind];
      if(isCar){C.g.computeBoundingBox();g.position.set(.03,C.g.boundingBox.max.y+.003,0)}
      else if(isFlag){g.position.set(.48,.53,-1.03);g.rotation.y=-.14;g.rotation.x=-.26}
      else {F.g.computeBoundingBox();g.position.set(0,F.g.boundingBox.max.y+.009,-1.10)}
    }
    o[kind].visible=true;o[kind].material=mat;
  };
  const markCar=(c,n,styles)=>{numeral(c,n,false);accent(c,styles?.car,'livery')};
  const markBoat=(b,n,styles)=>{numeral(b,n,true);accent(b,styles?.ferry,'cabinBand');accent(b,styles?.flag,'mastflag')};
  const setHeadingArrow=(c,on)=>{c.arrow.visible=!!on};
  return {setCapacity,setHeadingArrow,markCar,markBoat,THREE,scene,camera,renderer,P,EDGE,WATER,DECK,STERN,RAMP,RAMP_FOOT,LEN,SLOTS,A,B,OUT,car,ferry,lift,sail,height,board,bob,
    seaMask:sea.image, viewport, resize, render(t){for(const update of animated)update(t);renderer.render(scene,camera)}};
}
