// Adapted from the owner's dockside-scena-3d/main.js cinematics.
// The same photograph, sea mask, optics, real compressed meshes and shaders are used at every viewport.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { QUAY_PAINT_046, paintWaitingFrames046 } from './quay-paint046.mjs'
import { WAIT_X_045, WAIT_LINE_045 } from './three-paths.mjs'
import { HORIZON } from './harbours.mjs'
import { drawQuayEmblem, isQuayEmblem } from './quay-rule-art.mjs'

export async function createWorld(canvas,{harbour='home'}={}) {
const W = 1080, H = 1920, PITCH = 52.1972 * Math.PI / 180, CAM = [0, 15.97, 12.38885], WATER = -0.2, EDGE = -1.42

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha:false });
const viewport = new THREE.Vector2(W,H);
function resize(w, h, dpr = window.devicePixelRatio || 1) {
  renderer.setDrawingBufferSize(Math.max(1,Math.round(w)), Math.max(1,Math.round(h)), Math.min(2, Math.max(1,dpr)));
  renderer.getDrawingBufferSize(viewport);
}
resize(canvas.clientWidth || 360, canvas.clientHeight || 640);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02
const scene = new THREE.Scene(), plan = new THREE.PerspectiveCamera(28.0725, W / H, 1, 60)
plan.position.set(...CAM); plan.rotation.x = -PITCH; plan.updateMatrixWorld()
// The player's camera (0.6.0) sits lower than the one the quay was laid out with, so ferries stand in the water and the town stays free.
const VIEW = globalThis.__VIEW ?? { pitch: 36, fov: 36, y: 10.71, z: 13.69, zoom: 1.225 }
const camera = new THREE.PerspectiveCamera(VIEW.fov, W / H, 1, 80); camera.position.set(0, VIEW.y, VIEW.z); camera.rotation.x = -VIEW.pitch * Math.PI / 180; camera.updateMatrixWorld()
/** Where a point of the screen lies in the painting. The 24 harbours are painted for this camera (tools/harbours/build.py); the first quay is
    enlarged here so that its edge meets the camera's, and the wall at the bottom stays as painted. */
const PAINTING = `vec2 enlarged(vec2 u){ return vec2(.5 + (u.x - .5) / ${(VIEW.zoom * .9).toFixed(4)}, 1. - (1. - u.y) / ${VIEW.zoom.toFixed(4)}); }
float wall(vec2 u){ return smoothstep(1612., 1652., (1. - u.y) * 1920.); }
vec2 painted(vec2 u, float first){ return first > .5 ? enlarged(u) : u; }`
const load = (u, c = true) => new Promise((ok, no) => new THREE.TextureLoader().load(u, (t) => { if (c) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t) }, undefined, no))
const glb = (u) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(u)
/** A pixel of the reference on the ground. */
const P = (px, py, y = 0) => { const v = new THREE.Vector3(px / 450 - 1, 1 - py / 800, 0.5).unproject(plan).sub(plan.position); const k = (y - CAM[1]) / v.y; return new THREE.Vector3(k * v.x, y, CAM[2] + k * v.z) }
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
  // ---------- 25 harbours: one painting and its own sea mask at a time, the next one ahead
  const harbourFiles=key=>{const [id,part]=key.split('+');return key==='home'?[asset('plate.webp'),asset('sea.png')]:['./harbours/'+id+(part?'-wide':'')+'.webp','./harbours/'+id+(id==='home'?'-wide':'')+'-sea.png']};
  // A window wider than the game shows the harbour as one panorama: its middle part belongs into the game.
  const keyOf=id=>window.innerWidth>window.innerHeight*.6?id+'+wide':id;let harbourKey=null;
  const harbourTextures=new Map();
  const fetchHarbour=id=>{
    if(!harbourTextures.has(id)){
      const [a,b]=harbourFiles(id),job=Promise.all([load(a),load(b,false)]).then(([plate,sea])=>({plate,sea}));
      job.catch(()=>harbourTextures.delete(id));harbourTextures.set(id,job);
    }return harbourTextures.get(id);
  };
  let harbourId=harbour;
  const [first,lines,carFile,ferryFile] = await Promise.all([fetchHarbour(harbourKey=keyOf(harbour)).catch(()=>{harbourKey=harbourId='home';return fetchHarbour('home')}),load(asset('lines.png')),glb(asset('car.glb')),glb(asset('ferry.glb'))]);
  const plate=first.plate,seaUniform={value:first.sea},apron={value:harbourKey==='home'?1:0};
  // ---------- the painting; its sea sways and glitters
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: plate }, sea: seaUniform, apron, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform sampler2D map, sea; uniform float t, apron; varying vec2 u; ${NOISE} ${PAINTING}
    ${QUAY_PAINT_046}
    void main(){ vec2 e = painted(u, apron); float m = texture2D(sea, e).r * (1. - wall(u)); float depth = mix(1., .55, smoothstep(.6, 1., u.y)); vec2 q = vec2(u.x * 26., u.y * 90.) / depth;
      vec2 w = vec2(fbm(q * .5 + vec2(t * .55, t * .3)) - .5, fbm(q * .5 + vec2(9. - t * .4, t * .65)) - .5);
      vec2 wave = w * vec2(.013, .0075) * depth * m;
      vec3 c = texture2D(map, e + wave).rgb; if (apron > .5) c = mix(paintApron(e, wave, c), texture2D(map, u).rgb, wall(u)); // the repainted asphalt belongs to the first quay only
      float a = fbm(q * vec2(1.1, 1.3) + vec2(t * .8, -t * .5)), b = fbm(q * vec2(1.4, 1.1) - vec2(t * .7, t * .6) + 31.);
      float g = smoothstep(.62, .80, a) * smoothstep(.56, .74, b); c += vec3(1., .98, .9) * g * m * .75; c *= 1. + (a - .5) * .16 * m;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` })); back.frustumCulled = false; back.renderOrder = -10; scene.add(back); animated.push((t) => { back.material.uniforms.t.value = t })

  // ---------- ground: hides what is under the quay, catches shadows, carries the white paint
  const flat = (w, d, m, x, y, z, order) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.renderOrder = order; scene.add(o); return o }
  flat(16, 12, new THREE.MeshBasicMaterial({ colorWrite: false }), 0, -0.004, EDGE + 6, -9)
  const shade = (o) => new THREE.ShadowMaterial({ color: 0x1c1420, opacity: o, transparent: true, depthWrite: false })

  // Original worn glyphs (outer straight rails shortened at the same fixed
  // centre to leave a few screen pixels on both sides, even on a phone).
  const repainted = document.createElement('canvas');
  repainted.width = repainted.height = 1800;
  const ctx = repainted.getContext('2d'), ink = lines.image;
  paintWaitingFrames046(ctx, ink, WAIT_X_045, WAIT_LINE_045);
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
  // On pale stone the worn white paint disappears. Away from the first quay it gets a dark rim and full strength.
  const rimmed=(source,rim,alpha)=>{
    const w=source.width,h=source.height,dark=document.createElement('canvas'),out=document.createElement('canvas');dark.width=out.width=w;dark.height=out.height=h;
    const d=dark.getContext('2d'),o=out.getContext('2d');d.drawImage(source,0,0);d.globalCompositeOperation='source-in';d.fillStyle='#1d2630';d.fillRect(0,0,w,h);
    o.globalAlpha=alpha;for(let i=0;i<8;i++)o.drawImage(dark,Math.cos(i*Math.PI/4)*rim,Math.sin(i*Math.PI/4)*rim);
    o.globalAlpha=1;o.drawImage(source,0,0);o.drawImage(source,0,0);
    const t=new THREE.CanvasTexture(out);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
  };
  let rimMarking=null,rimArrow=null;
  const markingPaint=new THREE.MeshBasicMaterial({ map: marking, transparent: true, depthWrite: false, toneMapped: false });
  flat(6, 6, markingPaint, 0, 0, 1.5, 1)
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

  const arrowPaint=new THREE.MeshBasicMaterial({map:arrowMap,transparent:true,depthWrite:false,toneMapped:false});
  const car = (color) => { const o = new THREE.Group(), body = new THREE.Mesh(C.g, cached("carPaint"+color,()=>tint(C.m,color))); body.castShadow = body.receiveShadow = true
    const under = new THREE.Mesh(sharedGeo("shadow",()=>new THREE.PlaneGeometry(0.74, 1.24).rotateX(-Math.PI / 2)), blob); under.position.y = 0.006; under.renderOrder = 3
    const glow = new THREE.Group(); for (const [k, c] of [[1.5, 0x4db4ff], [0.8, 0xf2fbff]]) { const g = new THREE.Mesh(glowG[k], cached("outline"+k,()=>new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide, toneMapped: false, depthWrite: false }))); g.renderOrder = k > 1 ? -6 : -5; glow.add(g) } glow.visible = false
    const tilt = new THREE.Group(); tilt.add(body, glow); const arrow=new THREE.Mesh(sharedGeo("arrow",()=>new THREE.PlaneGeometry(.18,.28).rotateX(-Math.PI/2)),arrowPaint);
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
    const foam = new THREE.Mesh(sharedGeo("wake",()=>new THREE.PlaneGeometry(4.6, 12).rotateX(-Math.PI / 2).translate(0,0,3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, viewport: {value:viewport}, wake: { value: 0 }, lag: { value: 0 }, sea: seaUniform, apron }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform vec2 viewport; uniform float t, wake, lag; uniform sampler2D sea; uniform float apron; ${NOISE} ${PAINTING}
      float box(vec2 q, vec2 b, float r){ q = abs(q) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main(){ vec2 q = p; float taper = smoothstep(${(-LEN / 2).toFixed(2)}, ${(-LEN / 2 + 1.1).toFixed(2)}, q.y); float d = box(q, vec2(mix(.58, .92, taper), ${(LEN / 2).toFixed(2)}), .25);
        float n = fbm(q * 5. + vec2(t * .35, -t * .5 - lag * 2.)), n2 = fbm(q * 11. + vec2(-t * .6, t * .4 - lag * 4.));
        float a = smoothstep(.09 + .16 * wake, -.02, d + (n - .5) * .22) * smoothstep(.40 - .10 * wake, .64, n2 + .06);
        float s = q.y - ${(LEN / 2).toFixed(2)}; float w = (.72 + s * .16); float v = smoothstep(-.1, .12, s) * smoothstep(6.4, .8, s) * smoothstep(w + .15, w - .25, abs(q.x) + (n - .5) * .5); float churn = smoothstep(1.6, 0., s);
        a = max(a, wake * v * smoothstep(.46 - .22 * churn, .64 - .1 * churn, n * .5 + n2 * .6)); float arm = smoothstep(.16, 0., abs(abs(q.x) - (.92 + (q.y + ${(LEN / 2).toFixed(2)}) * .20)) + (n2 - .5) * .22) * smoothstep(-1.9, -1., q.y) * smoothstep(3.6, .4, q.y); a = max(a, wake * arm * .8 * smoothstep(.35, .6, n2));
        float dark = smoothstep(.34, -.05, d) * .5; vec3 c = mix(vec3(.01, .10, .15), vec3(.93, .985, 1.), clamp(a, 0., 1.)); gl_FragColor = vec4(c, max(dark * (1. - a), a * .92) * smoothstep(.45, .85, texture2D(sea, painted(gl_FragCoord.xy / viewport, apron)).r)); }` }))
    foam.position.set(0, WATER + 0.004, 0); foam.renderOrder = 3
    const swim = new THREE.Group(); swim.add(hull, deck, ramp); o.add(foam, swim); scene.add(o); hull.name="ferry-hull"; return Object.assign(o, { swim, ramp, foam, hull, deck, color, load: 0 }) }
  const berth = (px) => new THREE.Vector3(P(px, 560).x, 0, EDGE - 0.93 - STERN), A = berth(334), B = berth(668)
  const RAMP_FOOT = EDGE + 0.12
  const height = (z, f) => { const deck = DECK + f.swim.position.y; return z > RAMP_FOOT ? 0 : z < f.position.z + STERN ? deck : THREE.MathUtils.lerp(0.035, deck, clamp((RAMP_FOOT - z) / (RAMP_FOOT - f.position.z - STERN))) }
  // ---------- sailing
  /** Independent straight lanes past the relocated island; checked against the sea mask. */
  const way = (P) => new THREE.CubicBezierCurve3(...P.map(([x, z]) => new THREE.Vector3(x, 0, z)))
  const OUT = [[way([[A.x, A.z], [A.x, A.z - 1.2], [A.x - 0.02, A.z - 4], [A.x - 0.05, -11.5]]), 3.7, 0], [way([[B.x, B.z], [B.x, B.z - 1.2], [B.x - 0.01, B.z - 4], [B.x - 0.03, -11.5]]), 3.7, 0]]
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
  // The key and its lock share an enamel color, but different silhouettes.
  // The notched boarding pass is never used for a pilot. These sprites are
  // signage on the original donor meshes, not replacement vehicles.
  const enamel={blue:'#2870ad',red:'#bd4146',green:'#477e55',yellow:'#a56b13',violet:'#82588f',turquoise:'#228680',alarm:'#d32f2a'};
  const symbolMaterial=(kind,color)=>cached('quay041/'+kind+'/'+color,()=>{
    const a=document.createElement('canvas');a.width=a.height=160;const g=a.getContext('2d');const [tint,twin=0]=color.split(':'),fill=enamel[tint]||enamel.blue;
    g.lineJoin=g.lineCap='round';g.shadowColor='rgba(12,30,40,.44)';g.shadowBlur=5;g.shadowOffsetY=3;
    g.fillStyle=fill;g.strokeStyle='#fff5ce';g.lineWidth=7;
    if(drawQuayEmblem(g,kind)){ /* a dispatch pennant has its own outline and ink */ }else if(kind==='ticket'){
      g.beginPath();g.moveTo(20,36);g.lineTo(140,36);g.lineTo(140,65);g.bezierCurveTo(119,65,119,95,140,95);g.lineTo(140,123);g.lineTo(20,123);g.lineTo(20,95);g.bezierCurveTo(41,95,41,65,20,65);g.closePath();g.fill();g.stroke();
      g.shadowBlur=g.shadowOffsetY=0;g.strokeStyle='#fff9de';g.lineWidth=4;g.setLineDash([6,7]);g.beginPath();g.moveTo(104,45);g.lineTo(104,113);g.stroke();g.setLineDash([]);
      g.lineWidth=8;g.beginPath();g.moveTo(50,81);g.lineTo(62,93);g.lineTo(84,67);g.stroke();
    }else{
      g.beginPath();g.arc(80,76,61,0,Math.PI*2);g.fill();g.stroke();g.shadowBlur=g.shadowOffsetY=0;
      g.strokeStyle=g.fillStyle='#fffae5';g.lineWidth=11;
      if(kind==='key'){
        g.save();g.translate(78,75);g.rotate(-.64);g.beginPath();g.arc(-20,0,17,0,Math.PI*2);g.stroke();
        g.beginPath();g.moveTo(-2,0);g.lineTo(36,0);g.lineTo(36,15);g.moveTo(20,1);g.lineTo(20,12);g.stroke();g.restore();
      }else if(kind==='alert'){
        g.beginPath();g.roundRect(71,37,18,50,9);g.fill();g.beginPath();g.arc(80,107,10.5,0,Math.PI*2);g.fill();
      }else if(kind==='lock'||kind==='open'){
        g.beginPath();g.moveTo(62,70);g.lineTo(62,58);g.arc(80,58,18,Math.PI,0);g.lineTo(98,kind==='open'?55:70);g.stroke();
        g.beginPath();g.roundRect(51,67,58,43,9);g.fill();g.fillStyle=fill;g.beginPath();g.arc(80,82,6,0,Math.PI*2);g.fill();g.fillRect(77,82,6,13);
      }
    }
    // The second and third sign of the same kind and colour: one or two dots more than its brother.
    if(+twin){g.shadowBlur=g.shadowOffsetY=0;for(let i=0;i<=+twin;i++){g.beginPath();g.arc(80+(i-twin/2)*24,kind==='ticket'?123:134,9.5,0,7);g.fillStyle='#fffae5';g.fill();g.lineWidth=4;g.strokeStyle=fill;g.stroke()}}
    const m=new THREE.CanvasTexture(a);m.colorSpace=THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({map:m,transparent:true,depthTest:false,depthWrite:false,toneMapped:false})
  });
  // `marks` lists every sign at once: a lock and all reserved seats on a ferry, a key and a ticket on a car.
  const symbol=(o,marks,boat)=>{
    marks=(marks||[]).filter(m=>m&&m.kind);o.signs??=[];
    for(let i=0;i<Math.max(marks.length,o.signs.length);i++){
      const mark=marks[i];let b=o.signs[i];
      if(!mark){b.visible=false;b.userData.id=null;continue}
      const mat=symbolMaterial(mark.kind,mark.color);
      if(!b){b=o.signs[i]=new THREE.Sprite(mat);(boat?o.swim:o.tilt).add(b);b.renderOrder=10}
      b.name='harbor-sign-'+mark.kind;Object.assign(b.userData,{markerKind:mark.kind,markerColor:mark.color,id:mark.id??null,size:boat?(mark.kind==='ticket'?.55:.61):marks.length>1?.42:.47});
      b.visible=true;b.material=mat;
      if(boat&&mark.kind==='ticket')b.position.copy(SLOTS[Math.max(0,Math.min(3,mark.slot||0))]).add(new THREE.Vector3(0,.15,0));
      else if(boat)b.position.set(0,DECK+.52,STERN+.34);
      else if(marks.some(v=>isQuayEmblem(v.kind))){
        // Stack a second row over the roof if a ticket, a key and a dispatch sign coincide.
        // Screen-aligned centres do not reverse the tandem order on west-facing cars.
        const row=Math.floor(i/2),n=Math.min(2,marks.length-row*2);
        b.userData.size=marks.length===1?.59:marks.length===2?.51:.43;
        b.position.set(0,.38,-.02);b.center.set(.5-(i%2-(n-1)/2)*.94,.5-row*.82);
      }
      else if(marks.length>1){b.position.set(0,.36,-.02);b.center.set(i?-.02:1.02,.5)} // side by side on the screen, whichever way the car points
      else {b.position.set(0,.36,-.02);b.center.set(.5,.5)}
      b.scale.setScalar(b.userData.size);
    }
    o.badge=o.signs[0]?.visible?o.signs[0]:null;
  };
  // Ferry forecast pennants: no HUD laid across a real hull or the lighthouse.
  // The hull is a miniature painted side view on a mooring sign.
  // One dot of the path that leads from a key to its lock or from a ticket to its seat.
  const dotMaterial=color=>cached('lesson070/'+color,()=>{const a=document.createElement('canvas');a.width=a.height=48;const g=a.getContext('2d');g.beginPath();g.arc(24,24,17,0,7);g.fillStyle=enamel[color.split(':')[0]]||enamel.blue;g.fill();g.lineWidth=6;g.strokeStyle='#fff5ce';g.stroke();
    const m=new THREE.CanvasTexture(a);m.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:m,transparent:true,depthTest:false,depthWrite:false,toneMapped:false})});
  // The ferries that wait their turn, nearest first: colour, seats, lock and reserved seats, as on the ferry itself.
  const forecastMat=({color,seats,lock,tickets})=>cached('forecast080/'+[color,seats,lock,tickets].join(),()=>{
    const a=document.createElement('canvas');a.width=288;a.height=176;const g=a.getContext('2d');g.lineJoin=g.lineCap='round';
    g.fillStyle='rgba(13,46,62,.88)';g.strokeStyle='#efe2ba';g.lineWidth=5;g.beginPath();g.roundRect(5,5,278,166,34);g.fill();g.stroke();
    // hull with its bridge at the bow, painted in the ferry's colour
    g.lineWidth=7;g.strokeStyle='#fff6dc';g.fillStyle=HEX[color]||'#48859b';g.beginPath();g.moveTo(24,98);g.lineTo(262,98);g.lineTo(238,150);g.quadraticCurveTo(234,156,226,156);g.lineTo(58,156);g.quadraticCurveTo(48,156,43,147);g.closePath();g.fill();g.stroke();
    g.fillStyle='#fff4d8';g.beginPath();g.roundRect(26,48,44,48,7);g.fill();g.fillStyle='#48859b';g.fillRect(33,57,13,14);g.fillRect(50,57,13,14);
    // one white car on deck for every seat
    const n=Math.max(1,Math.min(4,seats||1)),step=n>3?43:47;for(let i=0;i<n;i++){const x=88+i*step;g.fillStyle='#fffdf2';g.beginPath();g.moveTo(x,94);g.lineTo(x,79);g.lineTo(x+7,77);g.lineTo(x+12,64);g.lineTo(x+26,64);g.lineTo(x+31,77);g.lineTo(x+38,80);g.lineTo(x+38,94);g.closePath();g.fill();g.fillStyle='#1c4655';g.beginPath();g.arc(x+10,94,5.5,0,7);g.arc(x+28,94,5.5,0,7);g.fill()}
    const mark=(kind,tint,x)=>{const im=symbolMaterial(kind,tint).map?.image;if(im)g.drawImage(im,x,96,74,74)};
    const marks=[...(lock?[['lock',lock]]:[]),...tickets.slice(0,lock?2:3).map(t=>['ticket',t])];marks.forEach(([k,t],i)=>mark(k,t,144-marks.length*37+i*74));
    const tex=new THREE.CanvasTexture(a);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
  });
  const previews=[0,1].map(d=>[0,1,2].map(i=>{const o=new THREE.Sprite(),k=[1.02,.86,.78][i];o.name='next-ferry-'+d+'-'+i;const p=P(d?838:80,552-[0,138,256][i]);o.position.copy(p);o.position.y=.08;o.scale.set(k,k*176/288,1);o.renderOrder=9-i;o.visible=false;scene.add(o);return o}));
  const forecast=(d,ferries)=>{for(const [i,o] of previews[d].entries()){o.visible=!!ferries[i];if(o.visible){o.material=forecastMat(ferries[i]);o.userData.color=ferries[i].color}}};
  // Empty circulation aisles: subtle diagonal paint only, never a waiting-bay sign.
  const hatch=document.createElement('canvas');hatch.width=hatch.height=192;const h=hatch.getContext('2d');
  h.strokeStyle='rgba(255,244,215,.24)';h.lineWidth=3;h.beginPath();for(let x=-160;x<344;x+=32){h.moveTo(x,178);h.lineTo(x+95,15)}h.stroke();
  const hatchTex=new THREE.CanvasTexture(hatch);hatchTex.colorSpace=THREE.SRGBColorSpace;hatchTex.anisotropy=8;
  const hatchMat=new THREE.MeshBasicMaterial({map:hatchTex,transparent:true,depthWrite:false,toneMapped:false});
  const hatches=Array.from({length:12},(_,i)=>{const a=flat(1.05,1.08,hatchMat,-1.8+1.2*(i%4),.010,1+1.24*(i>>2),3);a.visible=false;return a});
  const setClosedCells=cells=>{const used=new Set(cells||[]);for(let i=0;i<hatches.length;i++)hatches[i].visible=used.has(i)};
  // Optional purchases only. Model geometry/paint is untouched when unowned.
  const accent=(o,id,kind)=>{
    if(!id){if(o[kind])o[kind].visible=false;if(kind==='mastflag'&&o.flagPole)o.flagPole.visible=false;return}
    const car=kind==='livery',flag=kind==='mastflag';
    const mat=cached(kind+id,()=>{
      const a=document.createElement('canvas');a.width=192;a.height=112;const g=a.getContext('2d');
      const fill=(c,x=0,y=0,w=192,h=112)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      const oval=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
      const line=(c,n,p)=>{g.strokeStyle=c;g.lineWidth=n;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
      const sun=(x,y,r)=>{oval(x,y,r,'#ffd267');for(let i=0;i<8;i++){const u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4);line('#ffe396',4,[[x+u*(r+4),y+v*(r+4)],[x+u*(r+12),y+v*(r+12)]])}};
      const star=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();for(let j=0;j<10;j++){const t=j*Math.PI/5-Math.PI/2,d=j%2?r*.41:r;g[j?'lineTo':'moveTo'](x+Math.cos(t)*d,y+Math.sin(t)*d)}g.closePath();g.fill()};
      if(car){
        if(id==='stripe'){fill('#fff4d2',71,0,50,112);fill('#dfad58',65,0,3,112);fill('#dfad58',124,0,3,112);}
        else if(id==='duo'){fill('#faf1d9',36,0,44,112);fill('#faf1d9',112,0,44,112);}
        else if(id==='check'){for(let x=0;x<6;x++)for(let y=0;y<6;y++)fill((x+y)%2?'#17324a':'#ffe6ad',x*32,y*19,32,19);}
        else if(id==='sun'){oval(96,56,48,'#115666');sun(96,56,26);}
        else if(id==='comet'){line('#70d8dc',12,[[31,100],[85,65],[141,28]]);line('#ffe6a1',6,[[56,104],[115,65],[150,39]]);star(126,40,28,'#ffc252');}
        else {oval(96,56,45,'#233c55');for(let n=0;n<5;n++){oval(57+n*5,35+n*9,6,'#ebc668');oval(135-n*5,35+n*9,6,'#ebc668');}star(96,52,21,'#ffd76c');}
      }else if(flag){
        const schemes={sun:'#ad442e',tide:'#167b80',swallow:'#bb5035',compass:'#f0c67b',night:'#253954'};fill(schemes[id]||'#227384');
        if(id==='sun')sun(91,54,24);
        else if(id==='tide'){for(let k=0;k<3;k++)line(k===1?'#98ccb6':'#fff4d6',7,Array.from({length:25},(_,j)=>[j*8,30+k*24+Math.sin(j*.55)*7]));}
        else if(id==='swallow'){fill('#fff1ce',0,39,192,29);g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(192,2);g.lineTo(146,56);g.lineTo(192,111);g.closePath();g.fill();g.globalCompositeOperation='source-over';}
        else if(id==='compass'){for(let j=0;j<8;j++){const t=j*Math.PI/4;g.beginPath();g.moveTo(91,55);g.lineTo(91+Math.cos(t)*(j%2?25:44),55+Math.sin(t)*(j%2?25:44));g.lineTo(91+Math.cos(t+.43)*11,55+Math.sin(t+.43)*11);g.fillStyle=j%2?'#b8623d':'#234c61';g.fill();}oval(91,55,7,'#fff2cb');}
        else {star(84,58,32,'#fff0c8');star(138,35,10,'#ffc663');star(40,23,7,'#c0d7d9');}
        fill('#f5e1b4',0,0,7,112);
      }else{
        const c=({cream:'#f1d8a1',navy:'#193b59',gold:'#c78d36',wave:'#378c9a',pearl:'#eadfe0','chapter-1':'#dfa035','chapter-2':'#b76446','chapter-3':'#ab6a4b','chapter-4':'#7e99b1','chapter-5':'#4c9797'})[id]||'#d99742';fill(c);fill('#f8dfac',0,4,192,7);fill('#4d5650',0,100,192,5);
        if(id==='wave')line('#ffe2a9',8,Array.from({length:25},(_,j)=>[j*8,55+Math.sin(j*.65)*16]));
        else for(const x of [18,58,98,138,178]){oval(x,54,6,'#7c735c');oval(x-1,52,4,'#ffe9b6');}
      }
      const map=new THREE.CanvasTexture(a);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
      return new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.72,transparent:car||flag,alphaTest:.12,polygonOffset:true,polygonOffsetFactor:-2});
    });
    if(!o[kind]){
      const geo=sharedGeo(kind,()=>{const g=new THREE.PlaneGeometry(car?.27:flag?.45:.54,car?.32:flag?.25:.12);if(!flag)g.rotateX(-Math.PI/2);return g});
      o[kind]=new THREE.Mesh(geo,mat);(car?o.tilt:o.swim).add(o[kind]);const g=o[kind];
      if(car){C.g.computeBoundingBox();g.position.set(0,C.g.boundingBox.max.y+.004,0)}
      else {F.g.computeBoundingBox();const roof=F.g.boundingBox.max.y;
        if(flag){g.position.set(.175,roof+.20,-1.02);g.rotation.y=-.12;g.rotation.x=-.14;
          o.flagPole=new THREE.Mesh(sharedGeo('flagstaff',()=>new THREE.CylinderGeometry(.012,.014,.37,8)),cached('flagBrass',()=>new THREE.MeshStandardMaterial({color:0xc2a16a,roughness:.45})));
          o.flagPole.position.set(-.05,roof+.14,-1.04);o.swim.add(o.flagPole);
        }else g.position.set(0,roof+.009,-1.10);
      }
    }
    o[kind].visible=true;o[kind].material=mat;if(flag&&o.flagPole)o.flagPole.visible=true;
  };
  const markCar=(c,n,styles)=>{symbol(c,n,false);accent(c,styles?.car,'livery')};
  const markBoat=(b,n,styles)=>{symbol(b,n,true);accent(b,styles?.ferry,'cabinBand');accent(b,styles?.flag,'mastflag')};
  // With a neighbour right in front, the arrow is drawn over both cars instead of being hidden between them.
  const arrowOver=new THREE.MeshBasicMaterial({map:rimmed(arrowInk,5,.5),transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
  const setHeadingArrow=(c,on,covered=false)=>{const a=c.arrow;a.visible=!!on;a.material=covered?arrowOver:arrowPaint;a.position.set(0,covered?.16:.011,covered?-.6:-.698);a.renderOrder=covered?6:4};
  /** Shows another harbour. The old one stays until the new painting has arrived, so the quay is never empty. */
  const setHarbour=async id=>{
    const shown=harbourId,key=keyOf(id);harbourId=id;let t;
    try{t=await fetchHarbour(key)}catch{if(harbourId===id)harbourId=shown;return false}
    if(harbourId!==id||keyOf(id)!==key)return false;harbourKey=key;
    back.material.uniforms.map.value=t.plate;seaUniform.value=t.sea;apron.value=key==='home'?1:0;dressPaint();return true;
  };
  function dressPaint(){
    const home=harbourId==='home';if(!home){rimMarking??=rimmed(repainted,4,.30);rimArrow??=rimmed(arrowInk,3,.34)}
    markingPaint.map=home?marking:rimMarking;arrowPaint.map=home?arrowMap:rimArrow;hatchMat.color.set(home?0xffffff:0x2a333c);hatchMat.opacity=home?1:.9;
  }
  /** Loads one harbour ahead and lets go of the ones that are neither shown nor next. */
  const preloadHarbour=async id=>{
    const key=keyOf(id);try{await fetchHarbour(key)}catch{return false}
    for(const [k,job] of [...harbourTextures])if(k!==key&&k!==keyOf(harbourId)){harbourTextures.delete(k);job.then(t=>{if(back.material.uniforms.map.value===t.plate)return;t.plate.dispose();t.sea.dispose()},()=>{})}
    return true;
  };
  dressPaint();
  // The point on the water under the painted horizon, where ferries appear and vanish.
  const farOf=id=>{const y=(HORIZON[harbourKey]??HORIZON[id]??40)+16,v=new THREE.Vector3(0,1-2*y/H,.5).unproject(camera).sub(camera.position);return camera.position.z+(WATER-camera.position.y)/v.y*v.z};
  return {get far(){return farOf(harbourId)},setHarbour,preloadHarbour,get harbour(){return harbourId},shows:id=>harbourId===id&&harbourKey===keyOf(id),symbolMaterial,dotMaterial,forecast,setClosedCells,previews,hatches,setCapacity,setHeadingArrow,markCar,markBoat,THREE,scene,camera,renderer,P,EDGE,WATER,DECK,STERN,RAMP,RAMP_FOOT,LEN,SLOTS,A,B,OUT,car,ferry,lift,sail,height,board,bob,
    get seaMask(){return seaUniform.value.image}, viewport, resize, render(t){for(const update of animated)update(t);renderer.render(scene,camera)}};
}
