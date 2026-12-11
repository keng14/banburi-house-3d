import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAYOUTS, LEVELS, MODELS, PITCH } from './layers.js';

// Site plan of the sales layout (50 x 40 m, 8 plots A01-A04 / B01-B04 on both sides of an 8 m project road).
// Scene: x east, z south (plan "down"), y up, metres. The house model is the same one as in the viewer,
// laid out as a row of 4 (end, middle, middle, end) on each side and scaled to the plan's 5.5 m module.
const $ = (id) => document.getElementById(id);
const view = $('view');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STATUS = { free: { label: 'ยังไม่ขาย', color: 0x35b36a }, sold: { label: 'ขายแล้ว', color: 0xd4483b } };
const STORE = 'plot-status-v1';
const DEFAULT_STATUS = { A01: 'sold', A02: 'sold', A03: 'free', A04: 'free', B01: 'free', B02: 'sold', B03: 'free', B04: 'free' }; // sample data
const S = 5.5 / PITCH; // model party-to-party width 4.85 m -> the plan's 5.5 m
const PLOT_X = { A: [7.4, 21], B: [29, 42.6] }; // drawn plot: 1.5 m behind the house, up to the road
const PLOT_Z = { 1: [26.2, 33.2], 2: [20.7, 26.2], 3: [15.2, 20.7], 4: [8.2, 15.2] };
// a row of houses: rotation so the front faces the project road, position, and which plot each unit of LAYOUTS.row is
const ROWS = {
  A: { rot: Math.PI / 2, pos: [17.94, 0, 31.5], codes: ['A01', 'A02', 'A03', 'A04'], front: 1 },
  B: { rot: -Math.PI / 2, pos: [32.1, 0, 9.9], codes: ['B04', 'B03', 'B02', 'B01'], front: -1 },
};

let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch {} // blocked or damaged storage: keep the sample data

// ---------------------------------------------------------------- renderer, light, camera
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
view.append(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.className = 'labels';
view.append(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdde9f0);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x8a7d66, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(-8, 60, 62);
sun.target.position.set(25, 0, 20);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 5, far: 160 });
Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.04, radius: 3 });
sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 2048 : 4096);
scene.add(sun, sun.target);

const camera = new THREE.PerspectiveCamera(38, 1, 1, 400);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { maxPolarAngle: 1.45, minDistance: 8, maxDistance: 190, screenSpacePanning: false });
const CENTRE = new THREE.Vector3(25, 0, 20);

// ---------------------------------------------------------------- ground, roads
const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
function slab([x0, x1], [z0, z1], top, color, h = 0.2) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mat(color));
  m.position.set((x0 + x1) / 2, top - h / 2, (z0 + z1) / 2);
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
slab([-80, 130], [-60, 100], -0.05, 0xc9dcb9, 0.5); // surroundings
slab([0, 50], [0, 40], 0, 0xa9cf94); // the land
slab([-80, 130], [40, 46], 0.02, 0x454b50); // public road
slab([-80, 130], [46, 47], 0.03, 0xcfd3d4); // pavement
slab([0, 21], [40, 41], 0.03, 0xcfd3d4); slab([29, 50], [40, 41], 0.03, 0xcfd3d4); // footpath stops at the project road entrance
for (let x = -75; x < 125; x += 8) slab([x, x + 3.5], [42.9, 43.1], 0.04, 0xf2f2f0, 0.05);
slab([21, 29], [0, 40], 0.02, 0x4a5558); // project road
slab([15.5, 34.5], [0, 6.5], 0.02, 0x4a5558); // turning area
for (const [x, z] of [[7.4, 6.7], [29, 6.7], [7.4, 33.2], [29, 33.2]]) slab([x, x + 13.6], [z, z + 1.5], 0.03, 0xb0cc70); // side gardens

function roadLabel(text, x, z) {
  const el = Object.assign(document.createElement('div'), { className: 'road', textContent: text });
  const label = new CSS2DObject(el);
  label.position.set(x, 0.3, z);
  scene.add(label);
}
roadLabel('ถนนสาธารณะ', 8, 43);
roadLabel('ถนนโครงการ 8 ม.', 25, 22);
roadLabel('พื้นที่กลับรถ', 25, 3.2);
roadLabel('ทางเข้า–ออก', 25, 37.5);

// ---------------------------------------------------------------- plots
const plots = [];
for (const [row, [x0, x1]] of Object.entries(PLOT_X)) {
  for (const n of [1, 2, 3, 4]) {
    const code = `${row}0${n}`;
    const [z0, z1] = PLOT_Z[n];
    const w = +(z1 - z0).toFixed(1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const p = { code, row, n, w, cx, cz, corner: n === 1 || n === 4, status: saved[code] ?? DEFAULT_STATUS[code], lift: 0 };
    // front lawn / parking beside the road
    slab(row === 'A' ? [19.5, 21] : [29, 30.5], [z0, z1], 0.03, 0xc9d1cc);
    p.overlay = new THREE.Mesh(
      new THREE.PlaneGeometry(x1 - x0, w),
      new THREE.MeshBasicMaterial({ color: STATUS[p.status].color, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }),
    );
    p.overlay.rotation.x = -Math.PI / 2;
    p.overlay.position.set(cx, 0.06, cz);
    p.overlay.userData.plot = code;
    // a bright frame around the chosen plot
    p.border = new THREE.Group();
    const frame = new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false });
    for (const [bw, bd, bx, bz] of [[x1 - x0, 0.3, cx, z0 + 0.15], [x1 - x0, 0.3, cx, z1 - 0.15], [0.3, w, x0 + 0.15, cz], [0.3, w, x1 - 0.15, cz]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.2, bd), frame);
      bar.position.set(bx, 0.12, bz);
      p.border.add(bar);
    }
    p.border.visible = false;
    const tag = document.createElement('button');
    tag.type = 'button';
    tag.textContent = code;
    tag.addEventListener('click', () => select(code));
    p.tag = tag;
    p.label = new CSS2DObject(tag);
    p.label.position.set(cx, 12.8, cz);
    scene.add(p.overlay, p.border, p.label);
    plots.push(p);
  }
}
const byCode = Object.fromEntries(plots.map((p) => [p.code, p]));

// ---------------------------------------------------------------- houses
const loader = new GLTFLoader();
async function fetchModel(file) { // same two ways as the viewer: .glb, or base64 text on claude.ai
  const url = `${import.meta.env.BASE_URL}models/${file}`;
  if (!window.MODELS_AS_TEXT) return loader.loadAsync(url);
  const response = await fetch(`${url}.txt`);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  const bytes = Uint8Array.from(atob((await response.text()).trim()), (c) => c.charCodeAt(0));
  return loader.parseAsync(bytes.buffer, '');
}

function placeHouses(gltf) {
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.material.name === 'Glass') Object.assign(o.material, { roughness: 0.08, metalness: 0.45, envMapIntensity: 2.2 });
  });
  const part = (id) => gltf.scene.getObjectByName(id);
  for (const n of [1, 2, 3]) { const f = part(`house_furn${n}`); if (f) part(`house_floor${n}`).add(f); } // furniture rides on its floor
  for (const [rowName, row] of Object.entries(ROWS)) {
    const group = new THREE.Group();
    group.rotation.y = row.rot;
    group.scale.setScalar(S);
    group.position.set(...row.pos);
    scene.add(group);
    row.codes.forEach((code, i) => {
      const cfg = LAYOUTS.row.units[i];
      const unit = new THREE.Group();
      const add = (id) => { const o = part(id); if (o) { const c = o.clone(); c.visible = true; unit.add(c); } };
      for (const [level, id] of LEVELS) {
        add(id);
        for (const s of 'LR') {
          if (cfg.sides[s]) add(`house_side${s}${level}`);
          if (cfg.party[s]) add(`house_party${s}${level}`);
        }
      }
      unit.position.x = i * PITCH + (cfg.mirror ? 4.5 : 0);
      if (cfg.mirror) unit.scale.x = -1;
      unit.userData.plot = code;
      group.add(unit);
      byCode[code].house = unit;
    });
  }
}
fetchModel(MODELS.house.file)
  .then(placeHouses)
  .catch((error) => { console.error(error); $('loader').querySelector('span').textContent = 'โหลดโมเดลบ้านไม่สำเร็จ แสดงเฉพาะผังแปลง'; setTimeout(() => $('loader').classList.add('done'), 1800); })
  .then(() => { $('loader').classList.add('done'); request(); });

// ---------------------------------------------------------------- state, UI
let selected = null, hovered = null, filter = 'all';
const matches = (p) => filter === 'all' || p.status === filter;

function save() { try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(plots.map((p) => [p.code, p.status])))); } catch {} }

function updateUI() {
  $('n-free').textContent = plots.filter((p) => p.status === 'free').length;
  $('n-sold').textContent = plots.filter((p) => p.status === 'sold').length;
  for (const b of $('filter').children) b.setAttribute('aria-pressed', String(b.dataset.f === filter));
  for (const p of plots) {
    p.overlay.material.color.setHex(STATUS[p.status].color);
    const dim = !matches(p);
    p.tag.className = `tag ${p.status}${p.code === selected ? ' on' : ''}${dim ? ' dim' : ''}`;
    p.button.className = `plot ${p.status}${dim ? ' dim' : ''}`;
    p.button.setAttribute('aria-pressed', String(p.code === selected));
    p.button.setAttribute('aria-label', `${p.code} ${STATUS[p.status].label}`);
  }
  const p = byCode[selected];
  $('info').hidden = !p;
  if (!p) return;
  $('i-code').textContent = p.code;
  Object.assign($('i-badge'), { textContent: STATUS[p.status].label, className: `badge ${p.status}` });
  $('i-type').textContent = p.corner ? 'หลังมุม (ปลายแถว)' : 'หลังกลาง';
  $('i-size').textContent = `${p.w} × 18 ม. (วางผัง 13.6 ม. ลึก)`;
  $('i-area').textContent = `${(p.w * 18).toFixed(0)} ตร.ม. (${(p.w * 18 / 4).toFixed(2)} ตร.ว.)`;
  $('i-garden').textContent = p.corner ? '1.5 ม. ด้านข้างตัวบ้าน' : '—';
  for (const b of $('info').querySelectorAll('[data-s]')) b.setAttribute('aria-pressed', String(b.dataset.s === p.status));
}

for (const p of plots) {
  p.button = document.createElement('button');
  p.button.type = 'button';
  p.button.textContent = p.code;
  p.button.addEventListener('click', () => select(p.code));
  $('plots').append(p.button);
}
$('filter').addEventListener('click', (event) => {
  const f = event.target.closest('[data-f]')?.dataset.f;
  if (!f) return;
  filter = f;
  updateUI();
  request();
});
$('info').addEventListener('click', (event) => {
  const s = event.target.closest('[data-s]')?.dataset.s;
  if (!s || !selected) return;
  byCode[selected].status = s;
  save();
  updateUI();
  request();
});
$('close').addEventListener('click', () => select(null));
addEventListener('keydown', (event) => { if (event.key === 'Escape') select(null); });

// ---------------------------------------------------------------- camera moves
let tween = null;
const OVERVIEW_DIR = new THREE.Vector3(0, 0.8, 0.6).normalize();
function overviewPose() { // the whole 50 x 40 m land in view, in a tall (phone) window too
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(30 / (half * camera.aspect), 27 / half, 55);
  return { pos: CENTRE.clone().addScaledVector(OVERVIEW_DIR, Math.min(dist, 185)), target: CENTRE.clone() };
}
function flyTo({ pos, target }) {
  if (reduced) { camera.position.copy(pos); controls.target.copy(target); controls.update(); request(); return; }
  tween = { t0: performance.now(), dur: 800, p0: camera.position.clone(), t0v: controls.target.clone(), pos, target };
  request();
}
function select(code) {
  selected = code === selected ? null : code;
  updateUI();
  const p = byCode[selected];
  if (!p) { flyTo(overviewPose()); return; }
  const target = new THREE.Vector3(p.cx + (p.row === 'A' ? -2 : 2), 3, p.cz);
  const aspect = Math.max(camera.aspect, 0.3);
  const far = aspect < 0.8 ? 40 : 32;
  flyTo({ pos: target.clone().add(new THREE.Vector3(p.row === 'A' ? 0.7 : -0.7, 0.5, 0.45).normalize().multiplyScalar(far)), target });
}

// ---------------------------------------------------------------- picking
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(plots.flatMap((p) => [p.overlay, p.house].filter(Boolean)), true);
  for (let o = hits[0]?.object; o; o = o.parent) if (o.userData.plot) return o.userData.plot;
  return null;
}
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 500) return;
  const code = pick(e);
  if (code) select(code);
  else if (selected) select(null);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons) return;
  const code = pick(e);
  if (code === hovered) return;
  hovered = code;
  renderer.domElement.style.cursor = code ? 'pointer' : '';
  request();
});

// ---------------------------------------------------------------- drawing: only while something moves (or the chosen plot pulses)
let queued = false, last = 0;
function request() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
controls.addEventListener('change', request);
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
function frame(now) {
  queued = false;
  const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
  last = now;
  let busy = Boolean(selected) && !reduced;
  if (tween) {
    const k = Math.min((now - tween.t0) / tween.dur, 1), e = ease(k);
    camera.position.lerpVectors(tween.p0, tween.pos, e);
    controls.target.lerpVectors(tween.t0v, tween.target, e);
    controls.update();
    if (k >= 1) tween = null; else busy = true;
  }
  for (const p of plots) {
    const sel = p.code === selected, hov = p.code === hovered, match = matches(p);
    let o = !match ? 0.07 : selected && !sel ? 0.3 : 0.5;
    if (sel) o = reduced ? 0.75 : 0.6 + 0.2 * Math.sin(now / 280);
    if (hov && match) o += 0.15;
    p.overlay.material.opacity = o;
    p.border.visible = sel || (hov && match);
    const target = sel ? 0.5 : 0;
    p.lift += (target - p.lift) * Math.min(1, dt * 9);
    if (Math.abs(target - p.lift) < 0.002) p.lift = target; else busy = true;
    if (p.house) p.house.position.y = p.lift / S;
  }
  renderer.render(scene, camera);
  labels.render(scene, camera);
  if (busy) request();
}

function resize() {
  const { clientWidth: w, clientHeight: h } = view;
  const narrow = w < 640;
  renderer.setSize(w, h, false);
  labels.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 52 : 38; // a wider lens for a tall phone window
  const pad = narrow ? $('top').offsetHeight : 0; // keep the model clear of the title card
  camera.setViewOffset(w, h, 0, -pad / 2, w, h);
  request();
}
new ResizeObserver(resize).observe(view);
resize();
{ // opening view
  const pose = overviewPose();
  camera.position.copy(pose.pos);
  controls.target.copy(pose.target);
  controls.update();
}
updateUI();
