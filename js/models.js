// 用 three.js 程序化搭建六座渡槽的“漫画模型”。
import * as THREE from 'three';

export const INK = 0x241d16;
const FONT_CN = '"Microsoft YaHei","PingFang SC",sans-serif';

/* ---------- 通用材质 / 纹理 ---------- */

// 让 toon 色阶走 RGB（three 默认只取红通道），阴影偏冷、亮部偏暖
{
  const SC = THREE.ShaderChunk;
  if (SC.gradientmap_pars_fragment.includes('texture2D( gradientMap, coord ).r')) {
    SC.gradientmap_pars_fragment = SC.gradientmap_pars_fragment.replace(
      'return vec3( texture2D( gradientMap, coord ).r );',
      'return texture2D( gradientMap, coord ).rgb;'
    );
  }
}

function makeGradient() {
  // 暗 / 中 / 亮三档：冷紫阴影、暖玫瑰中间调、奶油高光
  const cols = [
    [86, 92, 122], [86, 92, 122], [86, 92, 122],
    [226, 202, 178], [255, 247, 228], [255, 247, 228]
  ];
  const data = new Uint8Array(cols.length * 4);
  cols.forEach((c, i) => data.set([c[0], c[1], c[2], 255], i * 4));
  const tex = new THREE.DataTexture(data, cols.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
const GRADIENT = makeGradient();
const TEX_CACHE = new Map();

function canvasTex(key, size, draw) {
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  draw(g, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  TEX_CACHE.set(key, tex);
  return tex;
}

function stoneTexture(color, joint, rows = 7) {
  return canvasTex(`stone-${color}-${joint}-${rows}`, 256, (g, s) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    const cell = s / rows;
    g.strokeStyle = joint; g.lineWidth = 1.6; g.globalAlpha = 0.55;
    for (let r = 0; r < rows; r++) {
      const y = r * cell;
      g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
      const offset = (r % 2) * cell * 0.5;
      for (let c = 0; c < rows; c++) {
        const x = ((c * cell + offset) % s);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + cell); g.stroke();
      }
    }
    g.globalAlpha = 0.12;
    for (let i = 0; i < 90; i++) {
      g.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#3b3024';
      const x = Math.random() * s, y = Math.random() * s;
      g.fillRect(x, y, 1 + Math.random() * 2.5, 1 + Math.random() * 2);
    }
    g.globalAlpha = 1;
  });
}

function waterTexture(color, light) {
  return canvasTex(`water-${color}-${light}`, 256, (g, s) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    g.strokeStyle = light; g.lineWidth = 2.4; g.globalAlpha = 0.55;
    for (let i = 0; i < 7; i++) {
      const y = (i + 0.5) * s / 7;
      g.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const yy = y + Math.sin((x / s) * Math.PI * 4 + i) * 3;
        x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

function skyTexture(top, bottom) {
  return canvasTex(`sky-${top}-${bottom}`, 512, (g, s) => {
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, top); grad.addColorStop(1, bottom);
    g.fillStyle = grad; g.fillRect(0, 0, s, s);
    // 太阳
    const sun = g.createRadialGradient(s * 0.76, s * 0.22, 4, s * 0.76, s * 0.22, s * 0.17);
    sun.addColorStop(0, 'rgba(255,248,220,.95)');
    sun.addColorStop(0.55, 'rgba(255,236,190,.42)');
    sun.addColorStop(1, 'rgba(255,236,190,0)');
    g.fillStyle = sun; g.beginPath(); g.arc(s * 0.76, s * 0.22, s * 0.17, 0, Math.PI * 2); g.fill();
    // 手绘风的排线
    g.globalAlpha = 0.05; g.strokeStyle = '#4a3a28'; g.lineWidth = 1;
    for (let y = 0; y < s; y += 3) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + 1.5); g.stroke();
    }
    g.globalAlpha = 1;
  });
}

function toon(color, extra = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: GRADIENT, ...extra });
}

function tint(hex, amount) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return c;
}

/* ---------- 建模器 ---------- */

class Build {
  constructor(def) {
    this.def = def;
    this.pal = def.palette;
    this.root = new THREE.Group();
    this.groups = new Map();
    this.anchors = {};
    this.tex = null;
  }

  anchor(id, x, y, z) {
    this.anchors[id] = new THREE.Vector3(x, y, z);
  }

  part(id) {
    if (!this.groups.has(id)) {
      const g = new THREE.Group();
      g.userData.partId = id;
      this.root.add(g);
      this.groups.set(id, g);
    }
    return this.groups.get(id);
  }

  mesh(id, geo, color, opts = {}) {
    const {
      x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0,
      outline = 0.022, cast = true, receive = true, opacity = 1,
      map = null, side = THREE.FrontSide, basic = false,
      sx = 1, sy = 1, sz = 1
    } = opts;
    const material = basic
      ? new THREE.MeshBasicMaterial({ color, map, transparent: opacity < 1, opacity, side })
      : toon(map ? 0xffffff : color, { map, transparent: opacity < 1, opacity, side });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    if (outline > 0) {
      const shellMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
      const shell = new THREE.Mesh(geo, shellMat);
      shell.scale.setScalar(1 + outline);
      shell.castShadow = false; shell.receiveShadow = false;
      shell.userData.outline = true;
      mesh.add(shell);
      mesh.userData.shell = shell;
    }
    this.part(id).add(mesh);
    return mesh;
  }

  box(id, w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
    return this.mesh(id, new THREE.BoxGeometry(w, h, d), color, { x, y, z, ...opts });
  }

  cyl(id, rt, rb, h, seg, color, x = 0, y = 0, z = 0, opts = {}) {
    return this.mesh(id, new THREE.CylinderGeometry(rt, rb, h, seg), color, { x, y, z, ...opts });
  }

  archWall(id, { width, height, depth, count, color, x = 0, y = 0, z = 0, archRatio = 0.62, topMargin = 0.14, texture = null, outline = 0.012 }) {
    const geo = archWallGeometry({ width, height, depth, count, archRatio, topMargin });
    const map = texture ? this.stone(texture) : null;
    const wall = this.mesh(id, geo, color, { x, y, z, outline, map });
    // 拱券外圈：让半圆拱在远处也读得出来
    const bay = width / count;
    const r = (bay * archRatio) / 2;
    const top = Math.max(0.35, height * topMargin);
    const spring = height - top - r;
    const ringColor = 0x241d16;
    for (let i = 0; i < count; i++) {
      const cx = -width / 2 + bay * (i + 0.5);
      this.mesh(id, new THREE.TorusGeometry(r + 0.06, Math.min(0.14, r * 0.05), 4, 18, Math.PI),
        ringColor,
        { x: x + cx, y: y + spring, z: z + depth / 2 + 0.1, outline: 0, basic: true, cast: false });
    }
    return wall;
  }

  stone(kind) {
    const p = this.pal;
    const make = (name, color, joint, rows) => {
      const t = stoneTexture(color, joint, rows);
      t.repeat.set(1 / 8, 1 / 8);
      return t;
    };
    if (kind === 'granite') return make('granite', '#dcc09a', '#6b5338', 6);
    if (kind === 'brick') return make('brick', '#bd7356', '#5c3024', 8);
    if (kind === 'concrete') return make('concrete', '#e0d9c9', '#8a8373', 9);
    return make('limestone', '#e2c9a2', '#7d6444', 7);
  }

  water(id, w, d, color, x = 0, y = 0, z = 0, opts = {}) {
    const map = waterTexture(color, '#dff3f2');
    map.repeat.set(1 / 14, 1 / 14);
    return this.mesh(id, new THREE.PlaneGeometry(w, d), 0xffffff, {
      x, y, z, rx: -Math.PI / 2, map, outline: 0, cast: false, ...opts
    });
  }

  river(id, { length, width, color, x = 0, y = 0, z = 0, rot = 0, seed = 1 }) {
    const shape = new THREE.Shape();
    const N = 30;
    const wob = (t, phase) =>
      Math.sin(t * 6.2 + phase) * width * 0.075 +
      Math.sin(t * 15.3 + phase * 2.1) * width * 0.032;
    for (let i = 0; i <= N; i++) {
      const t = i / N, zz = -length / 2 + length * t;
      const xx = -width / 2 + wob(t, seed);
      i ? shape.lineTo(xx, zz) : shape.moveTo(xx, zz);
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N, zz = -length / 2 + length * t;
      const xx = width / 2 + wob(t, seed + 1.7);
      shape.lineTo(xx, zz);
    }
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const map = waterTexture(color, '#dff3f2');
    map.repeat.set(1 / 14, 1 / 14);
    return this.mesh(id, geo, 0xffffff, { x, y, z, ry: rot, map, outline: 0, cast: false });
  }

  rock(id, x, y, z, sx, sy, sz, color, rot = 0) {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    return this.mesh(id, geo, color, { x, y, z, sx, sy, sz, outline: 0.03, ry: rot });
  }

  tree(id, x, z, h = 8, color = '#6f9a4a', y = 0) {
    this.cyl(id, 0.32, 0.52, h * 0.52, 6, '#7b5a3b', x, y + h * 0.26, z, { outline: 0.02 });
    const base = new THREE.Color(color);
    const light = base.clone().offsetHSL(0.01, 0.02, 0.1);
    const dark = base.clone().offsetHSL(-0.01, 0.02, -0.06);
    const puffs = [
      [0, 0.76, 0, 0.33, 0],
      [0.21, 0.68, 0.07, 0.26, 1],
      [-0.23, 0.7, -0.05, 0.27, 1],
      [0.08, 0.88, -0.09, 0.22, 2],
      [-0.08, 0.64, 0.21, 0.23, 2],
      [0.29, 0.8, -0.02, 0.19, 0],
      [-0.31, 0.79, 0.04, 0.19, 1]
    ];
    for (const [px, py, pz, s, tone] of puffs) {
      const c = tone === 1 ? light : tone === 2 ? dark : base;
      this.mesh(id, new THREE.IcosahedronGeometry(1, 1), c,
        { x: x + px * h, y: y + py * h, z: z + pz * h, sx: h * s, sy: h * s * 0.82, sz: h * s, outline: 0.022, ry: px * 2 });
    }
  }

  bush(id, x, z, s = 1, y = 0, color = '#6f9a4a') {
    const base = new THREE.Color(color);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      this.mesh(id, new THREE.IcosahedronGeometry(1, 1), base.clone().offsetHSL(0, 0, i * 0.04),
        { x: x + Math.cos(a) * s * 0.55, y: y + s * 0.34, z: z + Math.sin(a) * s * 0.55, sx: s * 0.7, sy: s * 0.5, sz: s * 0.7, outline: 0.03 });
    }
  }

  person(id, x, z, y = 0, coat = '#41505c') {
    const h = 1.65;
    this.box(id, 0.28, 0.72, 0.28, '#3c3b3a', x - 0.13, y + 0.36, z, { outline: 0.03 });
    this.box(id, 0.28, 0.72, 0.28, '#3c3b3a', x + 0.13, y + 0.36, z, { outline: 0.03 });
    this.box(id, 0.56, 0.62, 0.34, coat, x, y + 1.0, z, { outline: 0.03 });
    this.mesh(id, new THREE.SphereGeometry(0.18, 8, 6), '#d9a878', { x, y: y + 1.45, z, outline: 0.03 });
    this.cyl(id, 0.2, 0.22, 0.12, 8, '#3b3a38', x, y + 1.6, z, { outline: 0.03 });
  }

  cloud(x, y, z, scale) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xfffdf6 });
    const geo = new THREE.IcosahedronGeometry(1, 1);
    [[0, 0, 0, 7], [6, 1, 0, 5], [-6, -1, 1, 5], [2, 3, 0, 4]].forEach(([cx, cy, cz, r]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(cx, cy, cz); m.scale.set(r, r * 0.62, r * 0.7);
      const shell = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
      shell.scale.setScalar(1.06); m.add(shell);
      g.add(m);
    });
    g.position.set(x, y, z); g.scale.setScalar(scale);
    this.root.add(g);
  }

  ground(radius, top = 0) {
    const p = this.pal;
    // 草皮 / 地表
    this.cyl('__ground', radius, radius * 1.005, 1.8, 64, p.ground, 0, top - 0.9, 0, { outline: 0, receive: true, cast: false });
    // 土层断面
    this.cyl('__ground', radius * 1.005, radius * 1.005, 2.6, 64, '#8a6748', 0, top - 3.1, 0, { outline: 0, receive: true, cast: false });
    // 浮岛底部
    this.cyl('__ground', radius * 0.98, radius * 0.5, 6.4, 64, '#6b4f38', 0, top - 7.6, 0, { outline: 0, receive: true, cast: false });
    // 地面保持一整块实体：不做贴地透明色块/等高线圈，避免透明排序造成的闪。
  }

  label(id, text, { x, y, z, w = 8, h = 2, bg = '#c0362c', fg = '#fff8ea', ry = 0, font = 60 }) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const g = canvas.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = INK === 0x241d16 ? '#241d16' : '#000'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 120);
    g.fillStyle = fg; g.font = `700 ${font}px ${FONT_CN}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = this.mesh(id, new THREE.PlaneGeometry(w, h), 0xffffff, {
      x, y, z, ry, map: tex, outline: 0, cast: false, basic: true
    });
    return mesh;
  }
}

function archWallGeometry({ width, height, depth, count, archRatio, topMargin }) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  const bay = width / count;
  const archW = bay * archRatio;
  const r = archW / 2;
  const top = Math.max(0.35, height * topMargin);
  const spring = height - top - r;
  for (let i = 0; i < count; i++) {
    const cx = -width / 2 + bay * (i + 0.5);
    const hole = new THREE.Path();
    hole.moveTo(cx - r, 0.02);
    hole.lineTo(cx - r, spring);
    hole.absarc(cx, spring, r, Math.PI, 0, true);
    hole.lineTo(cx + r, 0.02);
    hole.closePath();
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function uTroughGeometry({ width, height, wall, depth }) {
  const r = width / 2;
  const ri = r - wall;
  const springY = r; // 圆心高度
  const shape = new THREE.Shape();
  shape.moveTo(-r, height);
  shape.lineTo(-r, springY);
  shape.absarc(0, springY, r, Math.PI, Math.PI * 2, false);
  shape.lineTo(r, height);
  shape.lineTo(ri, height);
  shape.lineTo(ri, springY);
  shape.absarc(0, springY, ri, 0, -Math.PI, true);
  shape.lineTo(-ri, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 26 });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function trapezoidChannelGeometry({ topW, bottomW, depth, wall, length }) {
  const shape = new THREE.Shape();
  const t = topW / 2, b = bottomW / 2;
  shape.moveTo(-t, depth);
  shape.lineTo(-b, 0);
  shape.lineTo(b, 0);
  shape.lineTo(t, depth);
  shape.lineTo(t - wall, depth);
  shape.lineTo(b - wall * 1.2, wall);
  shape.lineTo(-b + wall * 1.2, wall);
  shape.lineTo(-t + wall, depth);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/* ---------- 各座渡槽 ---------- */

const BUILDERS = {
  'pont-du-gard': function (B) {
    const p = B.pal;
    const stone = '#c9ad82';
    // 河谷
    B.ground(115, -9);
    B.river('river', { length: 132, width: 46, color: '#7ba7b5', y: -8.15, z: -8, seed: 2.2 });
    for (let i = 0; i < 16; i++) {
      const x = (i % 2 ? 1 : -1) * (26 + Math.random() * 42);
      const z = -60 + Math.random() * 120;
      B.rock('river', x, -8.6, z, 6 + Math.random() * 9, 3 + Math.random() * 4, 5 + Math.random() * 7,
        i % 3 ? '#c7ad80' : '#b79a70', Math.random() * 6);
    }
    for (const [x, z, h] of [[-58, -36, 13], [-72, -8, 10], [-64, 22, 12], [58, -42, 14], [72, -6, 9], [62, 24, 12], [-50, -64, 9], [50, -62, 10]]) {
      B.tree('__scenery', x, z, h, '#739b4b', -9);
    }
    for (const [x, z] of [[-48, 12], [-40, 30], [48, 16], [56, 32]]) B.bush('__scenery', x, z, 2.4, -9, '#6d9346');
    B.person('__scenery', 30, 26, -9, '#3f6573'); B.person('__scenery', 33.5, 28, -9, '#b05a3c');

    // 桥墩延伸到河床
    const lowerW = 96, lowerH = 18, count = 6;
    const bay = lowerW / count;
    for (let i = 0; i <= count; i++) {
      const x = -lowerW / 2 + i * bay;
      B.box('piers', 7.4, 9.3, 8, tint(stone, -0.06).getHex(), x, -4.55, 0);
      // 分水尖
      if (i > 0 && i < count) {
        B.box('piers', 5, 9, 5, tint(stone, -0.1).getHex(), x, -4.5, 5.4, { ry: Math.PI / 4 });
      }
    }

    // 三层拱
    B.archWall('lower', { width: lowerW, height: lowerH, depth: 7.4, count: 6, color: 0xffffff, texture: 'limestone', y: 0 });
    B.archWall('middle', { width: 92, height: 13, depth: 6.2, count: 11, color: 0xffffff, texture: 'limestone', y: lowerH - 0.25 });
    B.archWall('upper', { width: 88, height: 5.6, depth: 5, count: 18, color: 0xffffff, texture: 'limestone', y: lowerH + 13 - 0.5, topMargin: 0.2 });

    // 桥面（沿中层一侧）
    B.box('middle', 92, 0.8, 3.2, '#b99b70', 0, lowerH + 0.4, 5.4);
    for (let x = -44; x <= 44; x += 4) {
      B.box('middle', 0.45, 2.2, 0.45, '#8c6f4c', x, lowerH + 1.6, 6.6, { outline: 0.03 });
    }
    B.box('middle', 92, 0.35, 0.5, '#8c6f4c', 0, lowerH + 2.8, 6.6, { outline: 0.02 });

    // 顶部输水槽
    const topY = lowerH + 13 + 5.6 - 0.5;
    B.box('channel', 88, 0.7, 4.6, '#b9a07a', 0, topY + 0.35, 0);
    B.box('channel', 88, 1.6, 0.6, tint(stone, -0.04).getHex(), 0, topY + 1.4, 2.3);
    B.box('channel', 88, 1.6, 0.6, tint(stone, -0.04).getHex(), 0, topY + 1.4, -2.3);
    B.water('channel', 86, 3.2, '#7ba7b5', 0, topY + 1.1, 0);
    // 检修盖板
    for (let x = -40; x <= 40; x += 8) B.box('channel', 3.6, 0.25, 4.8, '#9c8462', x, topY + 2.25, 0, { outline: 0.03 });

    // 桥后的树带：让拱洞里看到的是树，不是一整片草地
    for (let i = 0; i < 9; i++) {
      B.tree('__scenery', -44 + i * 11, -20 - (i % 3) * 5, 17 + (i % 4) * 3, '#6f9a4a', -9);
    }
    // 背后的山脊与树，挡住草地尽头，也让上层拱里有东西可看
    B.rock('__scenery', -52, -9, -78, 42, 25, 28, '#94a06d', 0.2);
    B.rock('__scenery', 8, -9, -88, 48, 21, 32, '#a3aa78', 0.55);
    B.rock('__scenery', 62, -9, -74, 34, 19, 24, '#98a270', 0.1);
    for (const [x, z, h] of [[-66, -56, 13], [-36, -62, 11], [-6, -58, 14], [28, -64, 12], [58, -58, 13]]) B.tree('__scenery', x, z, h, '#6f9a4a', -9);
    // 云
    B.cloud(-95, 48, -70, 2.2); B.cloud(80, 60, -95, 2.8); B.cloud(20, 70, -140, 2.4);
    B.anchor('channel', 0, 40, 0);
    B.anchor('upper', -30, 35, 0);
    B.anchor('middle', 28, 28, 0);
    B.anchor('lower', -34, 9, 6);
    B.anchor('piers', -49, 2, 8);
    B.anchor('river', 26, -3, 12);
  },

  'segovia': function (B) {
    const p = B.pal;
    B.ground(120, 0);
    // 广场铺装
    B.box('city', 104, 0.4, 24, '#cdb68c', 0, 0.0, 6, { outline: 0, cast: false });
    // 基座
    B.box('arches', 82, 1.7, 7.2, '#b6976c', 0, 0.85, 0);
    B.archWall('arches', { width: 78, height: 13.5, depth: 5.8, count: 8, color: 0xffffff, texture: 'granite', y: 1.6, archRatio: 0.6 });
    B.archWall('arches', { width: 74, height: 9, depth: 4.8, count: 10, color: 0xffffff, texture: 'granite', y: 14.85, archRatio: 0.58, topMargin: 0.1 });
    // 顶部水槽
    const topY = 23.85;
    B.box('channel', 74, 0.7, 4, '#b99c73', 0, topY + 0.35, 0);
    B.box('channel', 74, 1.5, 0.5, '#af9168', 0, topY + 1.25, 2);
    B.box('channel', 74, 1.5, 0.5, '#af9168', 0, topY + 1.25, -2);
    B.water('channel', 72, 2.8, '#7ba7b5', 0, topY + 1, 0);
    // 干砌细节：墩面上错缝凸出的石块，没有砂浆缝
    for (let i = 0; i < 12; i++) {
      const pier = -39 + Math.round(i / 1.5) * 9.75;
      const x = pier + (Math.random() - 0.5) * 2.2;
      const y = 2 + Math.random() * 11;
      B.box('drystone', 1.8 + Math.random() * 1.2, 1.1 + Math.random() * 0.7, 0.5, i % 3 ? '#c3a67d' : '#b4986f', x, y, 3.05, { outline: 0.014 });
    }
    // 中央高架段：顶部石带与基座，强调最高处
    B.box('high', 18, 1.1, 5.4, '#b08e62', 0, 23.4, 0);
    B.box('high', 20, 0.5, 6.4, '#a8875c', 0, 0.42, 0);

    // 老城
    const cityColors = ['#cdb692', '#c0a67f', '#d5c09d', '#b79c78'];
    for (let i = 0; i < 18; i++) {
      const x = (i % 2 ? 1 : -1) * (48 + Math.random() * 30);
      const z = -58 - Math.random() * 26;
      const w = 4 + Math.random() * 5, h = 3 + Math.random() * 4, d = 4 + Math.random() * 5;
      const c = cityColors[i % cityColors.length];
      B.box('city', w, h, d, c, x, h / 2, z);
      B.mesh('city', new THREE.ConeGeometry(w * 0.72, 2.4, 4), '#9a6b4f', { x, y: h + 1.2, z, ry: Math.PI / 4, outline: 0.02 });
    }
    for (let i = 0; i < 8; i++) B.tree('__scenery', -42 + i * 12, -18 - (i % 3) * 4, 13 + (i % 3) * 2, '#6f9a4a');
    // 拱后的一排房子，挡住草地
    for (let i = 0; i < 10; i++) {
      const x = -46 + i * 10.2, z = -32 - Math.random() * 10;
      const w = 7 + Math.random() * 3, h = 5 + Math.random() * 5, d = 6;
      B.box('__scenery', w, h, d, cityColors[i % cityColors.length], x, h / 2, z);
      B.mesh('__scenery', new THREE.ConeGeometry(w * 0.7, 2, 4), '#96674c', { x, y: h + 1, z, ry: Math.PI / 4, outline: 0.02 });
    }
    B.tree('__scenery', -46, -48, 11, '#6f9a4a'); B.tree('__scenery', 46, -50, 10, '#6f9a4a');
    // 大教堂钟楼
    B.box('city', 7, 22, 7, '#d3ba93', -54, 11, -72);
    B.box('city', 5.4, 4, 5.4, '#c9ac83', -54, 24, -72);
    B.mesh('city', new THREE.ConeGeometry(4.2, 8, 4), '#8f6a52', { x: -54, y: 30, z: -72, ry: Math.PI / 4, outline: 0.02 });
    B.box('city', 1.1, 4, 1.1, '#8f6a52', -48, 2, -78);
    // 树与行人
    for (const [x, z, h] of [[-52, 12, 10], [52, 12, 10], [-44, 19, 7], [44, 19, 7], [64, -12, 9], [-66, -10, 8], [-30, 18, 6], [30, 20, 6]]) {
      B.tree('__scenery', x, z, h, '#6f9b48');
    }
    for (const [x, z] of [[-36, 10], [36, 11], [60, 4]]) B.bush('__scenery', x, z, 2, 0, '#6a9445');
    B.person('__scenery', -14, 10, 0.22, '#3f6573'); B.person('__scenery', 4, 11, 0.22, '#b05a3c'); B.person('__scenery', 18, 9, 0.22, '#3f4a52');
    B.cloud(-90, 55, -90, 2.6); B.cloud(70, 65, -120, 2.2); B.cloud(10, 72, -150, 2.8);
    B.anchor('arches', -26, 20, 4);
    B.anchor('high', 0, 29, 0);
    B.anchor('drystone', -42, 7, 4);
    B.anchor('channel', 30, 28, 0);
    B.anchor('city', 52, 16, -60);
  },

  'pontcysyllte': function (B) {
    B.ground(135, 0);
    const spanCount = 19;
    const width = 180;
    const bay = width / spanCount;
    const pierW = 2.2, pierWB = 3.4, pierD = 4.4;
    const pierH = 34.5, baseY = -2, topY = baseY + pierH;
    const troughY = 36;
    const iron = '#5e6b64', ironDark = '#3f4b46';
    const stone = '#c9b48c', stoneDark = '#a78f68';
    const clear = bay - pierW;

    // 迪河
    B.river('valley', { length: 150, width: 32, color: '#5a9aae', y: 0.3, z: -8, seed: 3.2 });
    for (let i = 0; i < 14; i++) {
      B.rock('valley', -24 + Math.random() * 48, 0.5, -55 + Math.random() * 110, 2 + Math.random() * 3, 1.4, 2 + Math.random() * 3, '#b3a077');
    }

    // 拱肋：圆弧带，拱肩是空的
    function archBand(span, rise, thick, depth) {
      const R = (span * span / 4 + rise * rise) / (2 * rise);
      const cy = rise - R;
      const th = Math.asin(span / (2 * R));
      const shape = new THREE.Shape();
      const N = 14;
      for (let i = 0; i <= N; i++) {
        const t = -th + (2 * th * i) / N;
        const r = R + thick / 2;
        const x = r * Math.sin(t), y = cy + r * Math.cos(t);
        i ? shape.lineTo(x, y) : shape.moveTo(x, y);
      }
      for (let i = N; i >= 0; i--) {
        const t = -th + (2 * th * i) / N;
        const r = R - thick / 2;
        shape.lineTo(r * Math.sin(t), cy + r * Math.cos(t));
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
      geo.translate(0, 0, -depth / 2);
      return geo;
    }

    // 石墩：上窄下宽
    for (let i = 0; i <= spanCount; i++) {
      const x = -width / 2 + i * bay;
      const s = new THREE.Shape();
      s.moveTo(-pierWB / 2, 0);
      s.lineTo(pierWB / 2, 0);
      s.lineTo(pierW / 2, pierH);
      s.lineTo(-pierW / 2, pierH);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: pierD, bevelEnabled: false });
      geo.translate(0, 0, -pierD / 2);
      B.mesh('piers', geo, stone, { x, y: baseY, z: 0, outline: 0.014 });
      B.box('piers', 4.6, 1.2, pierD + 0.8, stoneDark, x, baseY + 0.6, 0, { outline: 0.012 });
      B.box('piers', 3.0, 0.55, pierD + 0.4, stoneDark, x, topY - 0.27, 0, { outline: 0.012 });
    }
    // 两端桥台
    for (const x of [-width / 2 - 2, width / 2 + 2]) {
      B.box('piers', 6, 3.2, 7, stone, x, topY + 1.5, 0, { outline: 0.012 });
    }

    // 19 道拱肋
    for (let i = 0; i < spanCount; i++) {
      const x = -width / 2 + (i + 0.5) * bay;
      B.mesh('arches', archBand(clear, 3.5, 0.42, 3.6), iron, { x, y: topY, z: 0, outline: 0.01 });
    }

    // 铸铁水槽
    B.box('trough', width + 4, 0.35, 4.6, iron, 0, troughY + 0.18, 0, { outline: 0.012 });
    for (const s of [-1, 1]) {
      B.box('trough', width + 4, 1.8, 0.28, iron, 0, troughY + 1.1, s * 2.3, { outline: 0.012 });
      B.box('trough', width + 4, 0.08, 0.07, ironDark, 0, troughY + 0.9, s * 2.46, { outline: 0.004 });
      B.box('trough', width + 4, 0.08, 0.07, ironDark, 0, troughY + 1.9, s * 2.46, { outline: 0.004 });
    }
    // 槽内水
    B.water('canal', width + 2, 3.6, '#5a9aae', 0, troughY + 1.15, 0);
    // 纤道与栏杆
    B.box('canal', width + 4, 0.22, 2.0, '#b9a98b', 0, troughY + 1.2, 3.4, { outline: 0.012 });
    for (let x = -width / 2; x <= width / 2; x += 6) {
      B.box('canal', 0.14, 1.2, 0.14, ironDark, x, troughY + 1.9, 4.35, { outline: 0.01 });
    }
    B.box('canal', width + 4, 0.14, 0.14, ironDark, 0, troughY + 2.5, 4.35, { outline: 0.01 });
    B.box('trough', width + 4, 0.45, 0.2, ironDark, 0, troughY + 2.65, -2.45, { outline: 0.012 });

    // 窄船：加长、抬高船舱，默认视角也能看到
    B.box('boat', 16, 1.0, 2.8, '#2f4f45', 8, troughY + 0.7, 0, { outline: 0.012 });
    B.box('boat', 10, 2.6, 2.4, '#b23a32', 8, troughY + 2.3, 0, { outline: 0.012 });
    B.box('boat', 9.5, 0.2, 2.5, '#e8dcc0', 8, troughY + 3.8, 0, { outline: 0.01 });
    for (const x of [3.8, 5.9, 8.0, 10.1, 12.2]) B.box('boat', 0.9, 0.7, 0.06, '#f4ecd8', x, troughY + 2.55, 1.22, { outline: 0.005 });
    B.cyl('boat', 0.13, 0.13, 1.6, 6, '#2d2b28', 11.6, troughY + 4.5, 0, { outline: 0.01 });
    B.box('boat', 0.9, 0.35, 0.3, '#c9b06a', 15.6, troughY + 1.3, 0, { outline: 0.01 });
    B.person('boat', 14.8, -0.7, troughY + 1.3, '#e0b23c');
    B.cyl('boat', 0.06, 0.06, 2.0, 5, '#5b4a34', 16.2, troughY + 2.3, 0, { outline: 0.005 });
    B.mesh('boat', new THREE.PlaneGeometry(1.8, 1.1), '#c0362c', { x: 17.0, y: troughY + 2.9, z: 0, ry: 0.12, side: THREE.DoubleSide, outline: 0.008 });
    B.person('canal', -22, 3.4, troughY + 1.3, '#3f5a63');
    B.person('canal', 22, 3.4, troughY + 1.3, '#8f3f36');

    // 树与云
    for (const [x, z, h] of [[-96, -34, 12], [-72, -42, 10], [-40, -50, 11], [36, -48, 12], [70, -40, 10], [98, -30, 11], [-100, 26, 9], [-70, 38, 10], [66, 42, 9], [96, 30, 11]]) {
      B.tree('__scenery', x, z, h, '#6f9a4a');
    }
    for (let i = 0; i < 12; i++) {
      B.tree('__scenery', -96 + i * 17, -58 - (i % 3) * 4, 8 + (i % 4) * 2, '#648c45');
    }
    B.cloud(-90, 58, -80, 2.4); B.cloud(80, 64, -100, 2.8);

    B.anchor('trough', -58, 39.2, 0);
    B.anchor('piers', -47, 16, 5);
    B.anchor('arches', 38, 34, 0);
    B.anchor('canal', 34, 39, 3.4);
    B.anchor('boat', 8, 44.5, 0);
    B.anchor('valley', -26, 2, 12);
  },
  'redflag': function (B) {
    B.ground(135, 0);
    const rockA = '#b98d61', rockB = '#a97c51', rockC = '#c79a6b';
    // 河谷
    B.river('water', { length: 120, width: 36, color: '#7ba7b5', y: 0.42, z: -8, seed: 4.1 });
    for (let i = 0; i < 18; i++) {
      B.rock('mountain', -60 + Math.random() * 120, 0.6, -30 + Math.random() * 100, 3 + Math.random() * 6, 2 + Math.random() * 4, 3 + Math.random() * 6, rockB);
    }

    // 左侧山体（含青年洞一侧）
    B.box('mountain', 46, 50, 26, rockA, -32, 25, -10);
    B.box('mountain', 36, 42, 22, rockC, -36, 42, -14, { ry: 0.06 });
    B.rock('mountain', -40, 56, -14, 22, 12, 16, rockC, 0.3);
    // 右侧山体
    B.box('mountain', 44, 42, 26, rockA, 34, 21, -10);
    B.rock('mountain', 40, 46, -12, 24, 10, 18, rockB, 0.5);
    B.box('mountain', 24, 18, 18, rockB, 20, 9, -22);
    // 崖面层理
    for (let i = 0; i < 9; i++) {
      const y = 4 + i * 5.2;
      B.box('mountain', 44, 0.45, 0.4, '#8f6742', -32, y, 3.15, { outline: 0.01 });
      B.box('mountain', 42, 0.4, 0.4, '#96704a', 34, y + 0.8, 3.15, { outline: 0.01 });
    }
    // 顶部松树
    for (const [x, z] of [[-46, -16], [-30, -20], [24, -18], [42, -22]]) {
      B.tree('mountain', x, z, 13, '#5d7f48', 46);
    }
    // 崖壁外侧的岩块，打散方盒子的轮廓
    B.rock('mountain', -56, 30, -8, 15, 23, 17, rockB, 0.35);
    B.rock('mountain', -13, 36, -3, 11, 15, 11, rockC, -0.25);
    B.rock('mountain', 56, 27, -8, 14, 19, 17, rockA, 0.2);
    B.rock('mountain', 13, 32, -5, 10, 12, 10, rockB, 0.55);
    

    // 渠道平台：左侧与右侧各一段，中间用渡槽跨沟
    B.box('cliffCanal', 46, 1.2, 8, '#a98a68', -32, 25.4, 6.2);
    B.box('cliffCanal', 44, 1.2, 8, '#a98a68', 34, 25.4, 6.2);
    B.box('cliffCanal', 90, 1.5, 0.6, '#8f7150', 0, 26.1, 9.6);
    B.water('water', 88, 5.6, '#7ba7b5', 0, 26.3, 6.2);
    // 外侧渠墙压顶
    B.box('cliffCanal', 90, 0.5, 0.9, '#7d6244', 0, 26.9, 9.6, { outline: 0.02 });
    // 支撑墙
    for (let i = 0; i < 8; i++) {
      B.box('cliffCanal', 2, 6, 4, '#9c7e5c', -50 + i * 12, 22.2, 7, { outline: 0.02 });
    }

    // 跨沟渡槽
    B.archWall('bridge', { width: 24, height: 25, depth: 6.4, count: 3, color: 0xffffff, texture: 'limestone', y: 0.6, archRatio: 0.6, topMargin: 0.08, x: 0, z: 6.2 });
    B.box('bridge', 24, 1.2, 8, '#a98a68', 0, 25.9, 6.2);

    // 青年洞：渠道左端入山
    const portalX = -44.4;
    // 洞门：朝向观众的拱形洞口
    B.box('tunnel', 10, 9, 3, '#9c7b55', portalX, 22.5, 4.2);
    B.mesh('tunnel', new THREE.CircleGeometry(3.2, 24, 0, Math.PI), 0x2a2119, {
      x: portalX, y: 26.35, z: 5.75, outline: 0, basic: true
    });
    B.mesh('tunnel', new THREE.CircleGeometry(3.8, 24, 0, Math.PI), '#8c6c4a', {
      x: portalX, y: 26.3, z: 5.6, outline: 0.02
    });
    B.label('tunnel', '青年洞', { x: portalX, y: 32.2, z: 5.8, w: 7.6, h: 1.9, bg: '#b33128' });

    // 施工的人与红旗
    const person = (x, z) => {
      B.cyl('cliffCanal', 0.35, 0.4, 1.4, 6, '#3f4a52', x, 27.1, z, { outline: 0.03 });
      B.mesh('cliffCanal', new THREE.SphereGeometry(0.45, 8, 6), '#d9a878', { x, y: 28.2, z, outline: 0.03 });
      B.box('cliffCanal', 0.8, 0.9, 0.4, '#b5453a', x, 27.5, z, { outline: 0.03 });
    };
    person(-8, 8.2); person(-5.5, 7.4);
    B.cyl('cliffCanal', 0.12, 0.12, 6, 5, '#6b5238', -3, 30.3, 7.2, { outline: 0.02 });
    B.mesh('cliffCanal', new THREE.PlaneGeometry(4.2, 2.6), '#c0362c', { x: -0.9, y: 32.1, z: 7.2, ry: 0.1, side: THREE.DoubleSide, outline: 0.015 });

    // 山脚田地
    for (const [x, z] of [[-70, 22], [-52, 32], [-34, 24], [34, 26], [52, 34], [70, 22]]) {
      B.box('fields', 15, 0.3, 8, '#ada962', x, 0.2, z, { outline: 0.02 });
    }
    B.cloud(-105, 62, -80, 2.6); B.cloud(90, 70, -100, 2.2);
    B.anchor('tunnel', -55, 34, 6);
    B.anchor('cliffCanal', -18, 30, 8);
    B.anchor('bridge', 0, 22, 8);
    B.anchor('mountain', 20, 46, -10);
    B.anchor('water', 30, 28, 8);
  },

  'tuanhe': function (B) {
    B.ground(135, 0);
    // 河道

    B.river('river', { length: 140, width: 40, color: '#7ba7b5', y: 0.42, z: -6, seed: 1.4 });
    for (let i = 0; i < 14; i++) {
      B.rock('river', -24 + Math.random() * 48, 0.3, -70 + Math.random() * 140, 2 + Math.random() * 3, 1.4, 2 + Math.random() * 3, '#b9a782');
    }
    // 两岸田畴：规则网格，田块互不重叠，顶面也不共面
    const fieldColors = ['#a8ad66', '#b6b36d', '#97a85e'];
    let fi = 0;
    for (const side of [-1, 1]) {
      for (let col = 0; col < 3; col++) {
        for (let row = 0; row < 2; row++) {
          const x = side * (40 + col * 14);
          const z = (row ? 1 : -1) * (25 + col * 5);
          B.box('fields', 11, 0.22, 9, fieldColors[fi % 3], x, 0.26, z, { outline: 0.02, cast: false });
          fi++;
        }
      }
    }

    // 渡槽：三段 U 形槽
    const span = 28.2;
    for (let i = -1; i <= 1; i++) {
      const geo = uTroughGeometry({ width: 9, height: 7, wall: 0.65, depth: span - 0.4 });
      B.mesh('trough', geo, 0xd9d2c3, { x: i * span, y: 17.2, z: 0, outline: 0.016 });
    }
    // 槽内水面
    B.water('trough', 83, 7.6, '#7ba7b5', 0, 21.2, 0);

    // 墩与基础（墩位于两跨之间）
    const pierX = span / 2;
    for (const x of [-pierX, pierX]) {
      for (const z of [-4.1, 4.1]) {
        B.box('piers', 3.2, 16.2, 2.6, 0xd2cbbc, x, 8.1, z);
      }
      B.box('piers', 4.4, 1.6, 11.4, 0xc9c2b2, x, 15.8, 0);
      B.box('piers', 3.2, 0.8, 3.2, 0xa9a392, x, 5, 0, { outline: 0.02 });
    }
    // 边墩
    for (const x of [-42, 42]) {
      B.box('foundation', 7, 5, 11, 0xc4bda9, x, 2.5, 0);
      B.box('piers', 6, 13, 9, 0xd2cbbc, x, 11.56, 0);
    }
    // 承台
    for (const x of [-pierX, pierX]) {
      B.box('foundation', 12, 2.4, 14, 0xbdb6a3, x, 1.2, 0);
      for (const dx of [-3.4, 0, 3.4]) {
        B.cyl('foundation', 1.1, 1.1, 2, 10, 0x9d9788, x + dx, 0.6, 0, { outline: 0.02 });
      }
    }
    // 远景村庄
    for (let i = 0; i < 10; i++) {
      const x = -78 + Math.random() * 156, z = -88 - Math.random() * 16;
      const w = 4 + Math.random() * 4, h = 3 + Math.random() * 2;
      B.box('fields', w, h, 4, '#d8c9ac', x, h / 2 + 0.04, z);
      B.mesh('fields', new THREE.ConeGeometry(w * 0.75, 2, 4), '#8d6a52', { x, y: h + 1, z, ry: Math.PI / 4, outline: 0.02 });
    }
    for (const [x, z, h] of [[-64, 46, 9], [-34, 54, 8], [-18, 70, 10], [30, 48, 9], [52, 58, 8], [72, 40, 10], [18, 74, 8], [-52, 68, 9]]) B.tree('__scenery', x, z, h, '#6f9a4a');
    for (const [x, z] of [[-40, 36], [40, 38], [-60, 30]]) B.bush('__scenery', x, z, 2.4, 0, '#699147');
    B.person('__scenery', 24, 22, 0.2, '#3f6573'); B.person('__scenery', 28, 24, 0.2, '#b05a3c');
    for (let i = 0; i < 7; i++) B.tree('__scenery', -66 + i * 22, -86 - (i % 2) * 6, 10 + (i % 3) * 2, '#6f9a4a');
    B.cloud(-100, 60, -90, 2.4); B.cloud(80, 68, -120, 2.6);
    B.anchor('trough', 0, 27, 0);
    B.anchor('piers', -14, 9, 6);
    B.anchor('foundation', -14, 3, 10);
    B.anchor('river', 20, 2, 10);
    
  },

  'california': function (B) {
    B.ground(135, 0);
    const concrete = 0xd9d2c0;
    const floorY = 7.2, topY = 12.2;

    // 干谷：浅色沙带 + 卵石
    B.mesh('siphon', new THREE.PlaneGeometry(78, 50), '#c9a678', { x: 0, y: 0.06, z: 0, rx: -Math.PI / 2, outline: 0, cast: false });
    for (let i = 0; i < 14; i++) {
      B.rock('siphon', -34 + Math.random() * 68, 0.7, -22 + Math.random() * 44, 2 + Math.random() * 4, 1.5, 2 + Math.random() * 3, '#b08a5c');
    }

    // 两段梯形渠道，中间留出倒虹吸
    const makeCanal = (cx, len) => {
      B.box('canal', len, floorY - 0.2, 24, '#c9b58d', cx, (floorY - 0.2) / 2, 0, { outline: 0.016 });
      B.box('canal', len, 0.7, 9.6, '#ddd6c4', cx, floorY + 0.35, 0, { outline: 0.012 });
      const slope = Math.hypot(4.6, 5);
      const angle = Math.atan2(5, 4.6);
      for (const s of [-1, 1]) {
        const wall = B.box('canal', len, 0.7, slope, '#d5cebb', cx, (floorY + topY) / 2, s * 7.1, { outline: 0.012 });
        wall.rotation.x = -s * angle;
      }
      B.water('canal', len - 0.8, 15, '#7ba7b5', cx, floorY + 3.4, 0);
      // 压顶
      for (const s of [-1, 1]) B.box('canal', len, 0.4, 1.1, '#b9b19f', cx, topY + 0.2, s * 9.4, { outline: 0.012 });
    };
    makeCanal(-50, 52);
    makeCanal(50, 52);

    // 倒虹吸：两根下弯管，从渠底扎进干谷再翻上来
    const pipeMat = 0xcfc8b6;
    for (const z of [-3.4, 3.4]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-27, floorY + 3.2, z),
        new THREE.Vector3(-24, floorY + 2.8, z),
        new THREE.Vector3(-16, 5.2, z),
        new THREE.Vector3(0, 3.6, z),
        new THREE.Vector3(16, 5.2, z),
        new THREE.Vector3(24, floorY + 2.8, z),
        new THREE.Vector3(27, floorY + 3.2, z)
      ]);
      B.mesh('siphon', new THREE.TubeGeometry(curve, 64, 2.2, 12, false), pipeMat, { outline: 0.014 });
      for (let i = 1; i < 9; i++) {
        const pt = curve.getPointAt(i / 9);
        B.mesh('siphon', new THREE.TorusGeometry(2.42, 0.22, 6, 16), '#9c9686', { x: pt.x, y: pt.y, z: pt.z, ry: Math.PI / 2, outline: 0.02 });
      }
    }
    // 进出口竖井
    for (const x of [-26, 26]) {
      B.box('siphon', 8, 7, 21, '#cfc8b5', x, 9.2, 0, { outline: 0.014 });
      B.box('siphon', 9, 0.8, 22, '#a7a193', x, 12.8, 0, { outline: 0.02 });
    }

    // 节制闸
    B.box('gate', 4, 12, 3, concrete, 45, 13, -7.4, { outline: 0.014 });
    B.box('gate', 4, 12, 3, concrete, 45, 13, 7.4, { outline: 0.014 });
    B.box('gate', 10, 1.2, 21, concrete, 45, 19.4, 0, { outline: 0.014 });
    for (const z of [-3.8, 0, 3.8]) B.box('gate', 0.9, 5, 3.6, '#8e897b', 45, 12.6, z, { outline: 0.02 });
    B.box('gate', 16, 0.4, 20, '#a7a193', 45, 20.2, 0, { outline: 0.02 });
    for (const x of [40.5, 49.5]) {
      B.box('gate', 1.2, 9, 1.2, '#7c7a70', x, 16, -8.4, { outline: 0.02 });
      B.box('gate', 1.2, 9, 1.2, '#7c7a70', x, 16, 8.4, { outline: 0.02 });
    }

    // 泵站与输电塔
    const lattice = (x, z, h) => {
      const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      for (const [dx, dz] of legs) B.box('pump', 0.55, h, 0.55, '#7c7a70', x + dx * 2.4, h / 2, z + dz * 2.4, { outline: 0.02 });
      for (let y = 4; y < h; y += 5) {
        B.box('pump', 5.6, 0.35, 0.35, '#7c7a70', x, y, z - 2.4, { outline: 0.02 });
        B.box('pump', 5.6, 0.35, 0.35, '#7c7a70', x, y, z + 2.4, { outline: 0.02 });
        B.box('pump', 0.35, 0.35, 5.6, '#7c7a70', x - 2.4, y, z, { outline: 0.02 });
        B.box('pump', 0.35, 0.35, 5.6, '#7c7a70', x + 2.4, y, z, { outline: 0.02 });
      }
      B.box('pump', 13, 0.5, 0.6, '#7c7a70', x, h - 2, z, { outline: 0.02 });
      B.box('pump', 7.5, 0.5, 0.6, '#7c7a70', x, h - 5, z, { outline: 0.02 });
    };
    lattice(60, -34, 38);
    lattice(76, -44, 32);
    // 泵房
    B.box('pump', 16, 7, 11, '#cfc7b2', -60, 3.5, -30);
    B.box('pump', 18, 0.8, 13, '#9d9585', -60, 7.4, -30);
    B.box('pump', 4, 4, 4, '#9d9585', -58, 2, -20, { outline: 0.02 });

    // 荒漠植被
    for (const [x, z] of [[-80, 24], [-70, -10], [74, 26], [86, 8], [-30, 40], [30, 42]]) {
      B.cyl('desert', 0.7, 0.9, 10, 7, '#6e7d4c', x, 5, z, { outline: 0.02 });
      B.cyl('desert', 0.45, 0.45, 4.2, 6, '#6e7d4c', x, 5.5, z + 1.3, { rx: Math.PI / 2, outline: 0.02 });
    }
    for (const [x, z] of [[-42, 30], [30, 36], [62, 18], [-66, 16]]) B.bush('desert', x, z, 2.2, 0, '#9aa06a');
    B.person('desert', 38, 14, 0.2, '#c25a3a'); B.person('desert', 60, -18, 0.2, '#3f6573');
    for (let i = 0; i < 4; i++) B.rock('__scenery', -80 + i * 54, -1, -92 - Math.random() * 14, 26, 12 + Math.random() * 6, 20, '#c3a271', 0.3);
    B.cloud(-110, 58, -95, 2.2); B.cloud(105, 68, -110, 2.6);
    B.anchor('canal', -50, 15, 9);
    B.anchor('siphon', 0, 7, 10);
    B.anchor('gate', 45, 22, 9);
    B.anchor('pump', 60, 40, -32);
    B.anchor('desert', -70, 8, -48);
  }

};

function addBirds(root) {
  const mat = new THREE.LineBasicMaterial({ color: 0x2a241c, transparent: true, opacity: 0.55 });
  const pts = [];
  const birds = [[-58, 56, -62], [-40, 64, -78], [34, 60, -70], [56, 52, -90], [8, 68, -96]];
  for (const [x, y, z] of birds) {
    pts.push(x - 2.6, y, z, x, y + 1.1, z, x, y + 1.1, z, x + 2.6, y, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  root.add(lines);
}

export function buildSite(def) {
  const B = new Build(def);
  const builder = BUILDERS[def.id];
  if (!builder) throw new Error(`缺少模型：${def.id}`);
  builder(B);
  addBirds(B.root);
  return { root: B.root, groups: B.groups, anchors: B.anchors };
}

export function disposeObject(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => {
        if (m.userData && m.userData.shared) return;
        m.dispose();
      });
    }
  });
}

export function partBounds(group) {
  const box = new THREE.Box3().setFromObject(group);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  return { box, sphere };
}









































