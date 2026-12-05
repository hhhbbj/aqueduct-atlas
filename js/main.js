// 渡槽环游：场景、镜头、热点与界面。
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';
import { SITES } from './sites.js';
import { buildSite, disposeObject, partBounds, INK } from './models.js';

const $ = s => document.querySelector(s);
const canvas = $('#scene');
const stage = document.body;
const panel = $('#panel');
panel.inert = true;
const tooltip = $('#tooltip');
const hotspotsEl = $('#hotspots');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isCoarse = matchMedia('(pointer: coarse)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  $('#loader').innerHTML = '<div class="loader-inner"><h1>这里需要 WebGL</h1><p class="loader-sub">请换用较新的 Chrome / Edge 打开。</p></div>';
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd6e8f2, 320, 900);

// 天空穹顶：天顶蓝 → 地平线淡青 → 下方雾色，加一枚太阳
const skyUniforms = {
  top: { value: new THREE.Color('#6bb6e8') },
  horizon: { value: new THREE.Color('#d9eef9') },
  bottom: { value: new THREE.Color('#d6e8f2') },
  sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() },
  sunCol: { value: new THREE.Color('#fff1d0') }
};
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(1500, 32, 16),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 top, horizon, bottom, sunCol;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0
          ? mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(horizon, bottom, clamp(-h * 1.6, 0.0, 1.0));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c += sunCol * (pow(s, 60.0) * 0.3 + smoothstep(0.9975, 0.9985, s) * 1.2);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  })
);
skyDome.frustumCulled = false;
skyDome.renderOrder = -1;
scene.add(skyDome);

const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.6, 2400);
camera.position.set(0, 90, 260);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.enablePan = false;
controls.minDistance = 14;
controls.maxDistance = 460;
controls.minPolarAngle = 0.14;
controls.maxPolarAngle = 1.52;
controls.rotateSpeed = 0.75;
controls.zoomSpeed = 0.9;
controls.autoRotateSpeed = 0.55;

const hemi = new THREE.HemisphereLight(0xb8d4f5, 0xa89276, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
sun.position.set(95, 150, 90);
sun.castShadow = true;
sun.shadow.mapSize.set(isCoarse ? 1024 : 4096, isCoarse ? 1024 : 4096);
sun.shadow.camera.left = -150;
sun.shadow.camera.right = 150;
sun.shadow.camera.top = 170;
sun.shadow.camera.bottom = -90;
sun.shadow.camera.near = 20;
sun.shadow.camera.far = 460;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.12;
scene.add(sun);
scene.add(sun.target);

const state = {
  index: -1,
  def: null,
  root: null,
  groups: new Map(),
  anchors: {},
  hotspots: [],
  overview: null,
  tween: null,
  focusId: null,
  hoverId: null,
  switching: false,
  autoWanted: true,
  started: false
};

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const photoSrc = src => (window.__PHOTO_DATA && window.__PHOTO_DATA[src]) || src;
const tooltipPos = { x: 0, y: 0 };
const down = { x: 0, y: 0, t: 0, active: false };
let hoverRaf = 0;

/* ---------- 背景 / 天空 ---------- */

function applyPalette(def) {
  document.body.dataset.site = def.id;
  const p = def.palette;
  scene.fog.color.set(p.fog);
  scene.fog.near = 320;
  scene.fog.far = 900;
  hemi.color.set(p.skyLight || p.bottom);
  hemi.groundColor.set(p.groundRim);
  skyUniforms.top.value.set(p.top);
  skyUniforms.horizon.value.set(p.bottom);
  skyUniforms.bottom.value.set(p.fog);
  sun.color.set(p.sunColor || 0xfff1dc);
}

/* ---------- 镜头 ---------- */

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function structureBox() {
  const box = new THREE.Box3();
  for (const [id, group] of state.groups) {
    if (id.startsWith('__')) continue;
    box.expandByObject(group);
  }
  if (box.isEmpty()) box.setFromObject(state.root);
  return box;
}

function fitDistance(radius, padding = 1.05) {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  return (radius / Math.sin(Math.min(vfov, hfov) / 2)) * padding;
}

function flyTo(position, target, duration = 1000) {
  if (reducedMotion || duration <= 0) {
    camera.position.copy(position);
    controls.target.copy(target);
    controls.update();
    state.tween = null;
    controls.enabled = true;
    return;
  }
  state.tween = {
    fromPos: camera.position.clone(),
    toPos: position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: target.clone(),
    start: performance.now(),
    duration
  };
  controls.enabled = false;
}

function frameSite(duration = 1250) {
  if (!state.root) return;
  const f = state.def.frame;
  const sphere = structureBox().getBoundingSphere(new THREE.Sphere());
  const radius = f?.r || sphere.radius;
  const target = f ? new THREE.Vector3(f.x, f.y, f.z) : sphere.center.clone();
  if (innerWidth <= 900) target.y -= radius * 0.16;
  const distance = fitDistance(radius, innerWidth <= 900 ? 1.32 : 1.05);
  const dir = new THREE.Vector3(...(state.def.view || [0.48, 0.3, 0.95])).normalize();
  const pos = target.clone().addScaledVector(dir, distance);
  state.overview = { pos: pos.clone(), target: target.clone() };
  flyTo(pos, target, duration);
}

function focusPart(id) {
  const def = state.def;
  const group = state.groups.get(id);
  const part = def.parts.find(p => p.id === id);
  if (!group || !part) return;

  state.focusId = id;
  state.hoverId = null;
  document.body.classList.add('stage-focus');
  syncHighlights();
  openPanel(part);

  const { sphere } = partBounds(group);
  const radius = Math.min(Math.max(sphere.radius, 4.5), 24);
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
  if (dir.lengthSq() < 0.001) dir.set(0.6, 0.35, 0.9);
  dir.normalize();
  if (dir.y < 0.08) { dir.y = 0.16; dir.normalize(); }
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const distance = Math.max(24, fitDistance(radius, 0.95));
  const target = sphere.center.clone();
  const pos = target.clone().addScaledVector(dir, distance);

  // 让构件落在面板之外的可视区域中央
  camera.updateMatrixWorld();
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const hfov = 2 * Math.atan(Math.tan(fov / 2) * camera.aspect);
  if (innerWidth > 900) {
    const panelPx = panel.offsetWidth || 420;
    const shift = distance * Math.tan(hfov / 2) * (panelPx / innerWidth) * 0.85;
    target.addScaledVector(right, shift);
    pos.addScaledVector(right, shift);
  } else {
    const panelPx = panel.offsetHeight || 420;
    const shift = distance * Math.tan(fov / 2) * (panelPx / innerHeight) * 0.42;
    target.y += shift; pos.y += shift;
  }

  flyTo(pos, target, 1000);
  $('#announcer').textContent = `${part.name}：${part.tag}`;
}

function goHome() {
  if (!state.def) return;
  state.focusId = null;
  state.hoverId = null;
  document.body.classList.remove('stage-focus');
  syncHighlights();
  closePanel();
  if (state.overview) flyTo(state.overview.pos, state.overview.target, 1000);
}

/* ---------- 高亮 ---------- */

function applyHighlight(group, on) {
  const accent = new THREE.Color(state.def.palette.accent);
  const black = new THREE.Color(0x000000);
  group.traverse(o => {
    if (!o.isMesh) return;
    if (o.userData.outline) {
      o.material.color.copy(on ? accent : new THREE.Color(INK));
    } else if (o.material && o.material.emissive) {
      o.material.emissive.copy(on ? accent : black).multiplyScalar(on ? 0.1 : 0);
    }
  });
}

function syncHighlights() {
  const active = new Set([state.focusId, state.hoverId].filter(Boolean));
  for (const [id, group] of state.groups) applyHighlight(group, active.has(id));
}

function setHover(id, x, y) {
  if (state.hoverId === id) {
    if (id && x != null) placeTooltip(x, y);
    return;
  }
  state.hoverId = id;
  syncHighlights();
  if (id) {
    const part = state.def.parts.find(p => p.id === id);
    tooltip.textContent = part ? part.name : '';
    tooltip.classList.add('is-on');
    if (x != null) placeTooltip(x, y);
    canvas.style.cursor = 'pointer';
  } else {
    tooltip.classList.remove('is-on');
    canvas.style.cursor = '';
  }
  state.hotspots.forEach(h => h.el.classList.toggle('is-hover', h.id === id));
}

function placeTooltip(x, y) {
  tooltipPos.x = x; tooltipPos.y = y;
  const pad = 16;
  const w = tooltip.offsetWidth || 80;
  const h = tooltip.offsetHeight || 26;
  let left = x + pad, top = y + pad;
  if (left + w > innerWidth - 10) left = x - w - pad;
  if (top + h > innerHeight - 10) top = y - h - pad;
  tooltip.style.transform = `translate(${left}px,${top}px)`;
}

/* ---------- 拾取 ---------- */

function pick(clientX, clientY) {
  pointerNdc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObject(state.root, true);
  for (const hit of hits) {
    let o = hit.object;
    while (o && !o.userData.partId) o = o.parent;
    const id = o?.userData.partId;
    if (id && !id.startsWith('__') && state.groups.has(id)) return id;
  }
  return null;
}

/* ---------- 热点 ---------- */

function buildHotspots() {
  hotspotsEl.replaceChildren();
  state.hotspots = [];
  if (!state.def) return;
  state.def.parts.forEach((part, i) => {
    const group = state.groups.get(part.id);
    if (!group) return;
    let anchor = state.anchors[part.id]?.clone();
    if (!anchor) {
      const box = new THREE.Box3().setFromObject(group);
      anchor = new THREE.Vector3(
        (box.min.x + box.max.x) / 2,
        box.max.y + Math.max(3, box.getSize(new THREE.Vector3()).y * 0.06),
        (box.min.z + box.max.z) / 2
      );
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot';
    btn.innerHTML = `<span aria-hidden="true">${i + 1}</span><span class="hs-label">${part.name}</span>`;
    btn.setAttribute('aria-label', `${part.name}：${part.tag}。点击放大查看`);
    btn.addEventListener('click', event => {
      event.stopPropagation();
      focusPart(part.id);
    });
    btn.addEventListener('pointerenter', () => {
      const rect = btn.getBoundingClientRect();
      setHover(part.id, rect.right + 4, rect.top + rect.height / 2);
    });
    btn.addEventListener('pointerleave', () => setHover(null));
    hotspotsEl.append(btn);
    state.hotspots.push({ id: part.id, anchor, el: btn });
  });
}

const projected = new THREE.Vector3();
function updateHotspots() {
  if (!state.hotspots.length) return;
  const show = !state.focusId;
  const w = innerWidth, h = innerHeight;
  for (const spot of state.hotspots) {
    projected.copy(spot.anchor).project(camera);
    const x = (projected.x * 0.5 + 0.5) * w;
    const y = (-projected.y * 0.5 + 0.5) * h;
    const inFront = projected.z > -1 && projected.z < 1;
    const inView = x > -30 && x < w + 30 && y > -30 && y < h + 30;
    const visible = show && inFront && inView;
    spot.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
    spot.el.style.opacity = visible ? '1' : '0';
    spot.el.style.pointerEvents = visible ? 'auto' : 'none';
    const tab = visible ? '0' : '-1';
    if (spot.el.tabIndex !== Number(tab)) spot.el.tabIndex = Number(tab);
    spot.el.setAttribute('aria-hidden', String(!visible));
  }
}

/* ---------- 面板 ---------- */

function openPanel(part) {
  const def = state.def;
  const n = def.parts.indexOf(part) + 1;
  $('#panel-index').textContent = String(n).padStart(2, '0');
  $('#panel-total').textContent = String(def.parts.length).padStart(2, '0');
  $('#panel-name').textContent = part.name;
  $('#panel-en').textContent = part.en.toUpperCase();
  $('#panel-tag').textContent = part.tag;
  $('#panel-text').textContent = part.text;
  const facts = $('#panel-facts');
  facts.replaceChildren(...part.facts.map(f => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = f.k; dd.textContent = f.v;
    row.append(dt, dd);
    return row;
  }));
  panel.classList.add('is-open');
  panel.setAttribute('aria-hidden', 'false');
  panel.inert = false;
  $('#site-card').classList.add('is-away');
}

function closePanel() {
  panel.classList.remove('is-open');
  panel.setAttribute('aria-hidden', 'true');
  panel.inert = true;
  $('#site-card').classList.remove('is-away');
}

function nextPart(step = 1) {
  const parts = state.def.parts;
  const i = parts.findIndex(p => p.id === state.focusId);
  const next = parts[(i + step + parts.length) % parts.length];
  focusPart(next.id);
}

/* ---------- 站点切换 ---------- */

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function loadSite(index, { initial = false } = {}) {
  if (state.switching || index === state.index) return;
  state.switching = true;
  const veil = $('#switch-veil');

  if (!initial) {
    veil.classList.add('is-on');
    await sleep(280);
  }

  if (state.root) {
    scene.remove(state.root);
    disposeObject(state.root);
    state.root = null;
    state.groups = new Map();
  }
  state.hotspots = [];
  hotspotsEl.replaceChildren();
  tooltip.classList.remove('is-on');
  closePanel();
  document.body.classList.remove('stage-focus');
  state.focusId = null;
  state.hoverId = null;

  const def = SITES[index];
  state.index = index;
  state.def = def;

  const built = buildSite(def);
  state.root = built.root;
  state.groups = built.groups;
  state.anchors = built.anchors || {};
  scene.add(built.root);
  applyPalette(def);

  // 让平行光和阴影覆盖当前模型（不含地面圆盘）
  const bounds = structureBox();
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const shadowR = Math.max(70, Math.max(size.x, size.y) * 0.58);
  sun.shadow.camera.left = -shadowR;
  sun.shadow.camera.right = shadowR;
  sun.shadow.camera.top = shadowR;
  sun.shadow.camera.bottom = -shadowR;
  sun.shadow.camera.far = 520;
  sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(center.x + size.x * 0.9 + 60, size.y * 2.2 + 90, center.z + 90);
  sun.target.position.set(center.x, center.y, center.z);
  sun.target.updateMatrixWorld();
  skyUniforms.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();

  buildHotspots();
  updateSiteUI(def);
  frameSite(initial ? 0 : 1200);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  if (!initial) {
    requestAnimationFrame(() => veil.classList.remove('is-on'));
    $('#announcer').textContent = `第 ${index + 1} 座：${def.name}`;
  }

  if (location.hash.slice(1) !== def.id) {
    try { history.replaceState(null, '', `#${def.id}`); } catch { /* file:// 下忽略 */ }
  }
  state.switching = false;

  if (initial) {
    await sleep(200);
    $('#loader').classList.add('is-done');
    state.started = true;
  }
}

function updateSiteUI(def) {
  $('#site-country').textContent = def.country;
  $('#site-era').textContent = def.era;
  $('#site-name').textContent = def.name;
  $('#site-en').textContent = def.en.toUpperCase();
  $('#site-tagline').textContent = def.tagline;
  $('#site-lead').textContent = def.lead;
  const stats = $('#site-stats');
  stats.replaceChildren(...def.stats.map(s => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    const value = document.createElement('b');
    label.textContent = s.k; value.textContent = s.v;
    li.append(label, value);
    return li;
  }));
  document.title = `${def.name} · 渡槽环游`;
  document.querySelectorAll('.site-tab').forEach((btn, i) => {
    btn.setAttribute('aria-current', String(i === state.index));
  });
  syncPhotoCard(def);
}

function syncPhotoCard(def) {
  const ph = def.photo;
  const img = $('#photo-img');
  const empty = $('#photo-empty');
  const card = $('#photo-card');
  if (ph?.src) {
    img.src = photoSrc(ph.src);
    img.alt = `${def.name} 实景照片`;
    img.hidden = false;
    empty.hidden = true;
    $('#photo-badge').textContent = '实景';
    $('#photo-title').textContent = ph.title || `${def.name} · 实景`;
    $('#photo-credit').textContent = `${ph.credit} / ${ph.license}`;
    card.classList.remove('is-placeholder');
    card.setAttribute('aria-label', `查看${def.name}的实景照片`);
  } else {
    img.hidden = true;
    img.removeAttribute('src');
    empty.hidden = false;
    $('#photo-badge').textContent = '待补';
    $('#photo-title').textContent = `${def.name} · 实景待补`;
    $('#photo-credit').textContent = '暂无授权照片';
    card.classList.add('is-placeholder');
    card.setAttribute('aria-label', `${def.name}的实景照片待补`);
  }
}

/* ---------- 实景大图 ---------- */

function openPhoto() {
  const def = state.def;
  if (!def) return;
  const ph = def.photo;
  const large = $('#photo-large');
  const empty = $('#photo-large-empty');
  $('#photo-heading').textContent = ph?.title || `${def.name} · 实景待补`;
  $('#photo-caption').textContent = ph?.caption || '暂未找到可自由使用的实景照片。可以把照片放进 assets/photos/，再在 js/sites.js 补上 photo 字段。';
  $('#photo-dialog-credit').textContent = ph ? `${ph.credit} · ${ph.license}` : '暂无照片';
  if (ph?.src) {
    large.src = photoSrc(ph.src);
    large.alt = `${def.name} 实景照片`;
    large.hidden = false;
    empty.hidden = true;
  } else {
    large.hidden = true;
    large.removeAttribute('src');
    empty.hidden = false;
  }
  const a = $('#photo-source');
  if (ph?.source) {
    a.href = ph.source;
    a.hidden = false;
  } else {
    a.removeAttribute('href');
    a.hidden = true;
  }
  $('#photo-dialog').showModal();
}

/* ---------- 故事弹窗 ---------- */

function openStory() {
  const def = state.def;
  $('#story-country').textContent = `${def.country} · ${def.era}`;
  $('#story-title').textContent = def.name;
  $('#story-en').textContent = def.en.toUpperCase();
  $('#story-text').textContent = def.story;
  const stats = $('#story-stats');
  stats.replaceChildren(...def.stats.map(s => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    const value = document.createElement('b');
    label.textContent = s.k; value.textContent = s.v;
    li.append(label, value);
    return li;
  }));
  $('#story-dialog').showModal();
}

/* ---------- 输入 ---------- */

let hintGone = false;
function dismissHint() {
  if (hintGone) return;
  hintGone = true;
  $('#hint').classList.add('is-gone');
  setTimeout(() => { const hint = $('#hint'); if (hint) hint.style.display = 'none'; }, 500);
}

canvas.addEventListener('pointerdown', event => {
  down.x = event.clientX; down.y = event.clientY; down.t = performance.now(); down.active = true;
  dismissHint();
});

canvas.addEventListener('pointerup', event => {
  if (!down.active) return;
  down.active = false;
  const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
  if (moved > 6 || performance.now() - down.t > 800) return;
  const id = pick(event.clientX, event.clientY);
  if (id) focusPart(id); else if (state.focusId) goHome();
});

canvas.addEventListener('pointermove', event => {
  if (down.active) return;
  if (event.pointerType === 'touch') return;
  dismissHint();
  if (state.hoverId) placeTooltip(event.clientX, event.clientY);
  if (hoverRaf) return;
  hoverRaf = requestAnimationFrame(() => {
    hoverRaf = 0;
    const id = pick(event.clientX, event.clientY);
    setHover(id, event.clientX, event.clientY);
  });
});

canvas.addEventListener('pointerleave', () => {
  down.active = false;
  setHover(null);
});

$('#auto-btn').addEventListener('click', () => {
  state.autoWanted = !state.autoWanted;
  $('#auto-btn').setAttribute('aria-pressed', String(state.autoWanted));
  $('#auto-btn').textContent = state.autoWanted ? '环绕中' : '已暂停';
});
$('#home-btn').addEventListener('click', goHome);
$('#help-btn').addEventListener('click', () => $('#help-dialog').showModal());
$('#story-btn').addEventListener('click', openStory);
$('#photo-card').addEventListener('click', openPhoto);
$('#panel-close').addEventListener('click', goHome);
$('#panel-back').addEventListener('click', goHome);
$('#panel-next').addEventListener('click', () => nextPart(1));

$('#help-dialog').addEventListener('click', event => {
  const dialog = event.target;
  if (dialog !== $('#help-dialog')) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
$('#story-dialog').addEventListener('click', event => {
  const dialog = event.target;
  if (dialog !== $('#story-dialog')) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
$('#photo-dialog').addEventListener('click', event => {
  const dialog = event.target;
  if (dialog !== $('#photo-dialog')) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});

document.addEventListener('keydown', event => {
  const dialogOpen = document.querySelector('dialog[open]');
  if (dialogOpen) { if (event.key === 'Escape') dialogOpen.close(); return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;

  if (event.key === 'Escape') {
    if (state.focusId) { event.preventDefault(); goHome(); }
    return;
  }
  if (event.key === ' ' || event.code === 'Space') {
    event.preventDefault();
    $('#auto-btn').click();
    return;
  }
  if (event.key === 'r' || event.key === 'R' || event.key === 'Home') {
    event.preventDefault();
    goHome();
    return;
  }
  if (event.key === 'ArrowRight') { event.preventDefault(); loadSite((state.index + 1) % SITES.length); return; }
  if (event.key === 'ArrowLeft') { event.preventDefault(); loadSite((state.index - 1 + SITES.length) % SITES.length); return; }
  if (/^[1-6]$/.test(event.key)) {
    const i = Number(event.key) - 1;
    if (i < SITES.length) loadSite(i);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  if (state.overview && !state.focusId && !state.tween) {
    // 保持当前视角，只重新适配距离
    const f = state.def.frame;
    const sphere = structureBox().getBoundingSphere(new THREE.Sphere());
    const radius = f?.r || sphere.radius;
    const target = f ? new THREE.Vector3(f.x, f.y, f.z) : sphere.center.clone();
    const distance = fitDistance(radius, innerWidth <= 900 ? 1.32 : 1.05);
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
    state.overview.target.copy(target);
    state.overview.pos.copy(target).addScaledVector(dir, distance);
  }
});

/* ---------- 循环 ---------- */

let previous = performance.now();
function animate(time) {
  const dt = Math.min((time - previous) / 1000, 0.05);
  previous = time;

  if (state.tween) {
    const t = Math.min((time - state.tween.start) / state.tween.duration, 1);
    const e = easeInOut(t);
    camera.position.lerpVectors(state.tween.fromPos, state.tween.toPos, e);
    controls.target.lerpVectors(state.tween.fromTarget, state.tween.toTarget, e);
    if (t >= 1) {
      state.tween = null;
      controls.enabled = true;
    }
  }

  controls.autoRotate = state.autoWanted && !state.tween && !state.focusId && !state.switching;
  controls.update(dt);

  skyDome.position.copy(camera.position);
  updateHotspots();
  renderer.render(scene, camera);
}

/* ---------- 启动 ---------- */

function buildTabs() {
  const nav = $('#site-tabs');
  SITES.forEach((site, i) => {
    const btn = document.createElement('button');
    btn.className = 'site-tab';
    btn.type = 'button';
    btn.innerHTML = `<b>${site.index}</b><span>${site.name}</span>`;
    btn.setAttribute('aria-label', `第 ${i + 1} 座：${site.name}`);
    btn.addEventListener('click', () => loadSite(i));
    nav.append(btn);
  });
}

buildTabs();
const startId = location.hash.slice(1);
const startIndex = Math.max(0, SITES.findIndex(s => s.id === startId));
loadSite(startIndex, { initial: true }).then(() => {
  renderer.setAnimationLoop(animate);
});

















