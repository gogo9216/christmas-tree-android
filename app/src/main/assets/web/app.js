import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';
import { CarolPlayer, SONGS } from './music.js';

/* ================================================================
   기본 설정
   ================================================================ */
const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const container = $('scene');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x14244a, 14, 34);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.9, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 2.5;
controls.maxDistance = 15;
controls.minPolarAngle = 0.15;
controls.maxPolarAngle = Math.PI * 0.53;
controls.rotateSpeed = 0.8;

function initialCameraDistance() {
  const aspect = window.innerWidth / window.innerHeight;
  return aspect < 1 ? 7.6 + (1 - aspect) * 6.5 : 7.6;
}
{
  const d = initialCameraDistance();
  camera.position.set(0, 2.7, d);
  controls.update();
}

const clock = new THREE.Clock();

/* ================================================================
   유틸
   ================================================================ */
const matCache = new Map();
function mat(color, opt = {}) {
  const key = color + JSON.stringify(opt);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...opt }));
  return matCache.get(key);
}
function mesh(geo, material, { cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
function sphere(r, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 20) {
  const m = mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0)), material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  return m;
}
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function starShape(outer, inner, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
  }
  s.closePath();
  return s;
}
function heartShape(size) {
  const s = new THREE.Shape();
  const k = size;
  s.moveTo(0, -0.9 * k);
  s.bezierCurveTo(-0.15 * k, -0.6 * k, -1.0 * k, -0.25 * k, -1.0 * k, 0.25 * k);
  s.bezierCurveTo(-1.0 * k, 0.75 * k, -0.35 * k, 0.95 * k, 0, 0.5 * k);
  s.bezierCurveTo(0.35 * k, 0.95 * k, 1.0 * k, 0.75 * k, 1.0 * k, 0.25 * k);
  s.bezierCurveTo(1.0 * k, -0.25 * k, 0.15 * k, -0.6 * k, 0, -0.9 * k);
  return s;
}
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/* ================================================================
   하늘 · 땅 · 배경
   ================================================================ */
// 하늘 그라데이션 (밤 ↔ 낮 사이를 섞어서 다시 그림)
const SKY = {
  night: ['#050a1f', '#112455', '#2a3f78'],
  day: ['#3f8ee0', '#8cc4f2', '#e4f1fb'],
};
const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 512;
const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace;
const _ca = new THREE.Color(), _cb = new THREE.Color();
function mixHex(a, b, k) { return '#' + _ca.set(a).lerp(_cb.set(b), k).getHexString(); }
function drawSky(k) {
  const g = skyCanvas.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, mixHex(SKY.night[0], SKY.day[0], k));
  gr.addColorStop(0.55, mixHex(SKY.night[1], SKY.day[1], k));
  gr.addColorStop(1, mixHex(SKY.night[2], SKY.day[2], k));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  skyTex.needsUpdate = true;
}
drawSky(0);
scene.background = skyTex;

const dotTexture = canvasTexture(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});

// 별이 빛나는 하늘
let skyStars, moon, moonGlow;
{
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.42;
    const r = 60;
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph) + 2;
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  skyStars = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, map: dotTexture, transparent: true, depthWrite: false, fog: false, color: 0xfff6d8 }));
  scene.add(skyStars);
  // 달 (낮에는 해)
  moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false }));
  moon.position.set(-22, 26, -40); scene.add(moon);
  moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, color: 0xfff0b0, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
  moonGlow.scale.set(14, 14, 1); moonGlow.position.copy(moon.position); scene.add(moonGlow);
}

// 조명
const hemiLight = new THREE.HemisphereLight(0xbcd2ff, 0x404a6a, 1.3);
scene.add(hemiLight);
const moonLight = new THREE.DirectionalLight(0xdfe8ff, 2.0);
moonLight.position.set(-5, 9, 6);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
Object.assign(moonLight.shadow.camera, { left: -5, right: 5, top: 6, bottom: -2, near: 1, far: 25 });
moonLight.shadow.bias = -0.0015;
moonLight.shadow.normalBias = 0.02;
scene.add(moonLight);
const fillLight = new THREE.DirectionalLight(0xffd7a8, 0.7);
fillLight.position.set(6, 3, 4); scene.add(fillLight);

// 눈 덮인 땅
const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.95 });
const ground = mesh(new THREE.CircleGeometry(40, 64), snowMat, { cast: false, receive: true });
ground.rotation.x = -Math.PI / 2; ground.name = 'ground';
scene.add(ground);
for (let i = 0; i < 16; i++) {
  const a = Math.random() * Math.PI * 2, r = 3.2 + Math.random() * 6;
  const m = sphere(0.6 + Math.random() * 0.9, snowMat, Math.cos(a) * r, 0, Math.sin(a) * r, 1, 0.25 + Math.random() * 0.15, 1);
  m.receiveShadow = true; scene.add(m);
}
// 트리 스커트
{
  const skirt = mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.04, 40), mat(0xb71c1c, { roughness: 0.9 }), { receive: true });
  skirt.position.y = 0.02; scene.add(skirt);
  const trim = mesh(new THREE.TorusGeometry(1.33, 0.05, 10, 60), mat(0xffffff, { roughness: 1 }));
  trim.rotation.x = Math.PI / 2; trim.position.y = 0.05; scene.add(trim);
}
/* ================================================================
   트리 (실사풍 전나무)
   - 줄기에서 층층이 뻗은 가지(바늘잎 텍스처) 수백 개를 인스턴싱
   - 보이지 않는 원뿔(TIERS)은 장식을 붙이는 '표면'으로만 사용
   ================================================================ */
const TIERS = [
  { y: 0.45, h: 1.55, r: 1.55 },
  { y: 1.15, h: 1.35, r: 1.25 },
  { y: 1.8, h: 1.15, r: 0.97 },
  { y: 2.4, h: 0.98, r: 0.7 },
  { y: 2.95, h: 0.85, r: 0.44 },
];
const TREE_TOP = TIERS[TIERS.length - 1].y + TIERS[TIERS.length - 1].h;
const treeGroup = new THREE.Group(); scene.add(treeGroup);
const tierMeshes = [];
function treeRadiusAt(y) {
  let r = 0;
  for (const t of TIERS) if (y >= t.y && y <= t.y + t.h) r = Math.max(r, t.r * (1 - (y - t.y) / t.h));
  return r;
}
// 시드 고정 난수 (매번 같은 모양의 나무)
let _seed = 20261225;
const rnd = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();

// 바늘잎 가지 텍스처: u = 가지 길이 방향, v = 폭 방향
const needleTex = canvasTexture(512, 192, (g, w, h) => {
  const cy = h / 2;
  const shades = ['#163f24', '#1c4d2c', '#225a33', '#2a6a3c', '#327847', '#3d8752', '#4f9a60', '#6aac6c'];
  const taper = (u) => Math.pow(1 - u, 0.55) * Math.min(1, 0.35 + u * 4);
  const needle = (x, y, ang, len, col, wid) => {
    g.strokeStyle = col; g.lineWidth = wid;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
  };
  g.lineCap = 'round';
  // 곁가지 + 곁가지의 잎
  const sides = [];
  for (let u = 0.06; u < 0.92; u += 0.045) {
    for (const s of [-1, 1]) sides.push({ u: u + rr(-0.012, 0.012), s, len: h * 0.46 * taper(u) * rr(0.75, 1.0), ang: s * rr(0.55, 0.8) });
  }
  // 1) 뒤쪽(어두운) 잎
  for (const sb of sides) {
    const x0 = sb.u * w;
    for (let k = 0; k < 14; k++) {
      const t = k / 14;
      const x = x0 + Math.cos(sb.ang) * sb.len * t, y = cy + Math.sin(sb.ang) * sb.len * t;
      const nl = h * 0.09 * (1 - t * 0.4);
      for (const ns of [-1, 1]) needle(x, y, sb.ang + ns * rr(0.7, 1.1), nl, shades[(rnd() * 3) | 0], 2.2);
    }
  }
  // 2) 곁가지 줄기
  for (const sb of sides) {
    g.strokeStyle = '#4a3a22'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(sb.u * w, cy); g.lineTo(sb.u * w + Math.cos(sb.ang) * sb.len, cy + Math.sin(sb.ang) * sb.len); g.stroke();
  }
  // 3) 앞쪽(밝은) 잎
  for (const sb of sides) {
    const x0 = sb.u * w;
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      const x = x0 + Math.cos(sb.ang) * sb.len * t, y = cy + Math.sin(sb.ang) * sb.len * t;
      const nl = h * 0.075 * (1 - t * 0.35);
      needle(x, y, sb.ang + rr(-0.9, 0.9), nl, shades[3 + ((rnd() * 5) | 0)], 1.8);
    }
  }
  // 4) 주 가지와 주변 잎
  g.strokeStyle = '#5a4128'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, cy); g.lineTo(w * 0.97, cy); g.stroke();
  for (let x = 4; x < w * 0.98; x += 3) {
    const u = x / w;
    for (const s of [-1, 1]) needle(x, cy, s * rr(0.6, 1.1), h * 0.07 * (1 - u * 0.4), shades[2 + ((rnd() * 6) | 0)], 2);
  }
});
needleTex.anisotropy = 4;

// 가지 위에 쌓인 눈 텍스처
const snowTex = canvasTexture(512, 192, (g, w, h) => {
  const cy = h / 2;
  for (let i = 0; i < 260; i++) {
    const u = Math.pow(rnd(), 0.8) * 0.9 + 0.05;
    const spread = h * 0.38 * Math.pow(1 - u, 0.5) * Math.min(1, u * 4);
    const x = u * w, y = cy + rr(-1, 1) * spread;
    const r = rr(3, 9) * (1 - u * 0.5);
    g.fillStyle = `rgba(${245 + rnd() * 10 | 0},${248 + rnd() * 7 | 0},255,${rr(0.75, 1)})`;
    g.beginPath(); g.ellipse(x, y, r * 1.6, r, rr(-0.5, 0.5), 0, Math.PI * 2); g.fill();
  }
});

// 가지 지오메트리: 가지 축(+X)을 따라 휘어진 띠 여러 장 (단면이 별 모양)
function branchGeometry(angles, yOffset = 0, widthScale = 1, SEG = 8) {
  const pos = [], uv = [], idx = [];
  for (const a of angles) {
    const base = pos.length / 3;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const cy = 0.06 * u - 0.26 * u * u + yOffset;  // 살짝 올라갔다가 끝이 처짐
      for (const side of [-0.5, 0.5]) {
        const z = side * widthScale * (a === 0 ? 1 : 0.8);
        pos.push(u, cy - z * sa, z * ca);
        uv.push(u, side + 0.5);
      }
    }
    for (let i = 0; i < SEG; i++) {
      const k = base + i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

{
  // 줄기 (나무껍질 텍스처)
  const barkTex = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#4b3220'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = rnd() < 0.5 ? '#3a2616' : '#634631'; g.lineWidth = rr(1, 4);
      const x = rnd() * w; g.beginPath(); g.moveTo(x, rnd() * h); g.lineTo(x + rr(-4, 4), rnd() * h); g.stroke();
    }
  });
  barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.repeat.set(2, 3);
  const trunk = mesh(new THREE.CylinderGeometry(0.03, 0.2, TREE_TOP - 0.1, 14), new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 }), { receive: true });
  trunk.position.y = (TREE_TOP - 0.1) / 2; treeGroup.add(trunk);

  // 안쪽의 어두운 잎 덩어리 (속이 휑하게 비어 보이지 않도록)
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x0c2615, roughness: 1 });
  for (const t of TIERS) {
    const c = mesh(new THREE.ConeGeometry(t.r * 0.62, t.h * 0.95, 20, 1, true), coreMat, { receive: true });
    c.position.y = t.y + t.h * 0.5 + 0.05; treeGroup.add(c);
  }

  // 장식을 붙일 보이지 않는 표면
  for (const t of TIERS) {
    const geo = new THREE.ConeGeometry(t.r * 0.97, t.h, 28, 1);
    geo.translate(0, t.h / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    m.visible = false; m.position.y = t.y; m.name = 'tier';
    treeGroup.add(m); tierMeshes.push(m);
  }

  // 가지 배치
  const branches = [];
  const leader = TREE_TOP - 0.12;
  let whorl = 0;
  for (let y = 0.5; y < leader; y += 0.085, whorl++) {
    const h = (y - 0.5) / (leader - 0.5);           // 0 = 아래, 1 = 꼭대기
    const R = treeRadiusAt(y + 0.12) + 0.08;
    const count = Math.round(4 + R * 11);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + whorl * 2.39996 + rr(-0.2, 0.2);
      branches.push({ a, y: y + rr(-0.03, 0.03), L: R * rr(0.85, 1.05), pitch: -0.12 + h * h * 0.75 + rr(-0.08, 0.1), h });
    }
    // 사이사이를 채우는 짧은 가지
    for (let i = 0; i < count * 0.6; i++) {
      branches.push({ a: rnd() * Math.PI * 2, y: y + rr(0, 0.08), L: R * rr(0.45, 0.75), pitch: 0.15 + h * 0.5 + rr(0, 0.3), h, inner: true });
    }
  }
  // 꼭대기 순(위로 솟은 가지)
  for (let i = 0; i < 6; i++) branches.push({ a: (i / 6) * Math.PI * 2, y: leader - 0.05, L: 0.3, pitch: 1.1, h: 1 });
  branches.push({ a: 0, y: leader - 0.1, L: 0.42, pitch: Math.PI / 2 - 0.02, h: 1 });

  const needleMat = new THREE.MeshStandardMaterial({ map: needleTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, alphaToCoverage: true });
  const needleDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: needleTex, alphaTest: 0.45, side: THREE.DoubleSide });
  const bGeo = branchGeometry([0, 1.05, -1.05]);
  const inst = new THREE.InstancedMesh(bGeo, needleMat, branches.length);
  inst.customDepthMaterial = needleDepth;
  inst.castShadow = true; inst.receiveShadow = true;

  const snowy = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX');
  const p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  branches.forEach((b, i) => {
    e.set(rr(-0.25, 0.25), -b.a, b.pitch);
    q.setFromEuler(e);
    p.set(Math.cos(b.a) * 0.05, b.y, Math.sin(b.a) * 0.05);
    const W = Math.min(0.5, 0.16 + b.L * 0.32);
    s.set(b.L, (b.L + W) * 0.5, W);
    m4.compose(p, q, s);
    inst.setMatrixAt(i, m4);
    // 아래·안쪽 가지는 어둡게, 바깥·위쪽은 밝게 + 약간의 색 차이
    const light = (b.inner ? 0.68 : 0.88) + b.h * 0.22 + rr(-0.06, 0.06);
    col.setRGB(light * rr(0.92, 1.02), light, light * rr(0.88, 1.0));
    inst.setColorAt(i, col);
    if (!b.inner && b.pitch < 0.6 && rnd() < 0.55) snowy.push(m4.clone());
  });
  treeGroup.add(inst);

  // 가지 위에 소복이 쌓인 눈
  const snowGeo = branchGeometry([0], 0.012, 0.8);
  const snowInst = new THREE.InstancedMesh(snowGeo, new THREE.MeshStandardMaterial({ map: snowTex, alphaTest: 0.4, roughness: 1, alphaToCoverage: true }), snowy.length);
  snowy.forEach((m, i) => snowInst.setMatrixAt(i, m));
  snowInst.receiveShadow = true;
  treeGroup.add(snowInst);
}

// 멀리 있는 숲 (실사풍 전나무 — 메인 트리와 같은 바늘잎 가지, 더 가볍게)
{
  const H = 3.1, BASE = 0.35;
  const branchM = [], branchC = [], snowM = [], coreM = [], trunkM = [];
  const treeM = new THREE.Matrix4(), local = new THREE.Matrix4();
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), up = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const N_TREES = 24;
  for (let i = 0; i < N_TREES; i++) {
    const a = (i / N_TREES) * Math.PI * 2 + rr(-0.1, 0.1), r = 11 + rnd() * 7;
    const size = 1.4 + rnd() * 1.6;
    treeM.compose(p.set(Math.cos(a) * r, 0, Math.sin(a) * r), q.setFromAxisAngle(up, rnd() * 6.28), sc.set(size * rr(0.9, 1.1), size, size * rr(0.9, 1.1)));
    const hOff = rr(-0.1, 0.1);
    let whorl = 0;
    for (let y = BASE; y < H - 0.15; y += 0.19, whorl++) {
      const h = (y - BASE) / (H - BASE);
      const R = 1.08 * Math.pow(1 - h, 1.05) + 0.06 + 0.07 * Math.sin(whorl * 1.9);   // 층이 살짝 지는 실루엣
      const count = Math.round(3 + R * 6.5);
      for (let k = 0; k < count; k++) {
        const ba = (k / count) * Math.PI * 2 + whorl * 2.39996 + rr(-0.25, 0.25);
        const L = R * rr(0.85, 1.08);
        const pitch = -0.2 + h * h * 0.8 + rr(-0.08, 0.1);
        const W = Math.min(0.55, 0.2 + L * 0.35);
        e.set(rr(-0.3, 0.3), -ba, pitch);
        local.compose(p.set(Math.cos(ba) * 0.04, y + rr(-0.04, 0.04), Math.sin(ba) * 0.04), q.setFromEuler(e), sc.set(L, (L + W) * 0.5, W));
        const m = treeM.clone().multiply(local);
        branchM.push(m);
        const l = 0.5 + h * 0.22 + hOff + rr(-0.05, 0.05);
        branchC.push(col.setRGB(l * 0.92, l, l * 0.95).clone());
        if (pitch < 0.55 && rnd() < 0.8) snowM.push(m);   // 숲 나무엔 눈이 더 소복이
      }
    }
    // 꼭대기 순
    e.set(0, 0, Math.PI / 2 - 0.05);
    local.compose(p.set(0, H - 0.3, 0), q.setFromEuler(e), sc.set(0.45, 0.3, 0.25));
    branchM.push(treeM.clone().multiply(local)); branchC.push(col.setRGB(0.7, 0.75, 0.7).clone());
    // 안쪽 어두운 잎 덩어리와 줄기
    local.compose(p.set(0, BASE + (H - BASE) * 0.45, 0), q.identity(), sc.set(0.62, (H - BASE) * 0.9, 0.62));
    coreM.push(treeM.clone().multiply(local));
    local.compose(p.set(0, BASE * 0.5 + 0.05, 0), q.identity(), sc.set(1, BASE + 0.1, 1));
    trunkM.push(treeM.clone().multiply(local));
  }
  const needleMatF = new THREE.MeshStandardMaterial({ map: needleTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, alphaToCoverage: true });
  const fb = new THREE.InstancedMesh(branchGeometry([0.9, -0.9], 0, 1, 5), needleMatF, branchM.length);
  branchM.forEach((m, i) => { fb.setMatrixAt(i, m); fb.setColorAt(i, branchC[i]); });
  fb.receiveShadow = true; scene.add(fb);
  const fs = new THREE.InstancedMesh(branchGeometry([0], 0.015, 0.95, 5), new THREE.MeshStandardMaterial({ map: snowTex, alphaTest: 0.4, roughness: 1, alphaToCoverage: true }), snowM.length);
  snowM.forEach((m, i) => fs.setMatrixAt(i, m));
  scene.add(fs);
  const coreGeo = new THREE.ConeGeometry(1, 1, 10, 1, true);
  const fc = new THREE.InstancedMesh(coreGeo, new THREE.MeshStandardMaterial({ color: 0x0b2213, roughness: 1 }), coreM.length);
  coreM.forEach((m, i) => fc.setMatrixAt(i, m)); scene.add(fc);
  const ft = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 8), new THREE.MeshStandardMaterial({ color: 0x3e2a1a, roughness: 1 }), trunkM.length);
  trunkM.forEach((m, i) => ft.setMatrixAt(i, m)); scene.add(ft);
}

// 꼭대기 별
const topStar = new THREE.Group();
{
  const geo = new THREE.ExtrudeGeometry(starShape(0.28, 0.12), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
  geo.center();
  const m = mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffb300, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 }));
  topStar.add(m);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, color: 0xffe082, transparent: true, opacity: 0.55, depthWrite: false }));
  halo.scale.set(1.5, 1.5, 1); topStar.add(halo);
  topStar.userData.halo = halo;
  topStar.position.y = TREE_TOP + 0.18;
  topStar.name = 'topStar';
  scene.add(topStar);
}
const starLight = new THREE.PointLight(0xffd27a, 3, 4, 2);
starLight.position.set(0, TREE_TOP + 0.1, 0.3); scene.add(starLight);

// 꼬마전구 (나선형)
const BULB_COUNT = 110;
const bulbColors = [0xff5252, 0xffd740, 0x69f0ae, 0x40c4ff, 0xff80ab, 0xffab40].map((c) => new THREE.Color(c));
const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), BULB_COUNT);
const bulbBase = [], bulbPhase = [], bulbGlowPos = [];
let bulbGlow = null;
{
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < BULB_COUNT; i++) {
    const t = i / BULB_COUNT;
    const y = 0.6 + t * (TREE_TOP - 0.85);
    const a = t * Math.PI * 2 * 6.5;
    const r = treeRadiusAt(y) * 0.9 + 0.02;
    m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r);
    bulbs.setMatrixAt(i, m4);
    bulbBase.push(bulbColors[i % bulbColors.length]);
    bulbPhase.push(Math.random() * Math.PI * 2);
    bulbs.setColorAt(i, bulbBase[i]);
    bulbGlowPos.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  scene.add(bulbs);
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(bulbGlowPos, 3));
  gg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(BULB_COUNT * 3), 3));
  bulbGlow = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.24, map: dotTexture, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(bulbGlow);
}
const glowLights = [0xffa64d, 0xff6b9a, 0x6bd5ff].map((c, i) => {
  const l = new THREE.PointLight(c, 2.4, 3.5, 2);
  const a = (i / 3) * Math.PI * 2;
  l.position.set(Math.cos(a) * 1.4, 1.2 + i * 0.6, Math.sin(a) * 1.4);
  scene.add(l); return l;
});

/* ================================================================
   눈 내리기
   ================================================================ */
const SNOW_N = 1400;
const snowGeo = new THREE.BufferGeometry();
const snowPos = new Float32Array(SNOW_N * 3), snowVel = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 24;
  snowPos[i * 3 + 1] = Math.random() * 12;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 24;
  snowVel[i] = 0.35 + Math.random() * 0.5;
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.075, map: dotTexture, transparent: true, depthWrite: false, color: 0xffffff }));
scene.add(snowPoints);

/* ================================================================
   장식 만들기
   ================================================================ */
function hook(parent, y) {
  const cap = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10), mat(0xd4af37, { metalness: 0.9, roughness: 0.25 }));
  cap.position.y = y; parent.add(cap);
  const ring = mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12), mat(0xd4af37, { metalness: 0.9, roughness: 0.25 }));
  ring.position.y = y + 0.035; parent.add(ring);
}

function makeBall(color) {
  const g = new THREE.Group();
  const m = sphere(0.11, mat(color, { metalness: 0.55, roughness: 0.18 }), 0, -0.13, 0, 1, 1, 1, 24);
  g.add(m);
  const band = mesh(new THREE.TorusGeometry(0.111, 0.008, 6, 32), mat(0xffffff, { metalness: 0.8, roughness: 0.2, color: 0xfff3c4 }));
  band.rotation.x = Math.PI / 2; band.position.y = -0.13; g.add(band);
  hook(g, -0.01);
  return g;
}

function makeBell() {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = -0.24 + t * 0.2;
    const r = 0.02 + 0.09 * Math.pow(1 - t, 1.6) + (t < 0.08 ? 0.015 * (1 - t / 0.08) : 0);
    pts.push(new THREE.Vector2(r, y));
  }
  pts.push(new THREE.Vector2(0.001, -0.035));
  const body = mesh(new THREE.LatheGeometry(pts, 28), mat(0xffc107, { metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide }));
  g.add(body);
  g.add(sphere(0.03, mat(0xb8860b, { metalness: 0.8, roughness: 0.3 }), 0, -0.24, 0));
  // 리본
  const red = mat(0xd32f2f, { roughness: 0.5 });
  const l = sphere(0.045, red, -0.04, -0.03, 0.01, 1.1, 0.6, 0.4); l.rotation.z = 0.4; g.add(l);
  const r = sphere(0.045, red, 0.04, -0.03, 0.01, 1.1, 0.6, 0.4); r.rotation.z = -0.4; g.add(r);
  g.add(sphere(0.022, red, 0, -0.03, 0.02));
  return g;
}

let caneTex = null;
function makeCandyCane() {
  if (!caneTex) {
    caneTex = canvasTexture(64, 64, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e53935';
      for (let i = -2; i < 4; i++) {
        g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + 32, h); g.lineTo(i * 32 + 32, h); g.closePath(); g.fill();
      }
    });
    caneTex.wrapS = caneTex.wrapT = THREE.RepeatWrapping;
    caneTex.repeat.set(9, 1);
  }
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.32, 0), new THREE.Vector3(0, -0.15, 0), new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.025, 0.04, 0), new THREE.Vector3(0.075, 0.06, 0), new THREE.Vector3(0.12, 0.035, 0), new THREE.Vector3(0.13, -0.01, 0),
  ]);
  const g = new THREE.Group();
  g.add(mesh(new THREE.TubeGeometry(curve, 48, 0.022, 10), new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.3 })));
  g.children[0].position.x = -0.06;
  return g;
}

function makeStarOrnament() {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(starShape(0.13, 0.055), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1 });
  geo.center();
  const m = mesh(geo, new THREE.MeshStandardMaterial({ color: 0xfff176, emissive: 0xffc400, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.25 }));
  m.position.y = -0.15; g.add(m);
  hook(g, -0.01);
  return g;
}

function makeBow(color = 0xd50000) {
  const g = new THREE.Group();
  const red = mat(color, { roughness: 0.45 });
  const loop = (side) => {
    const t = mesh(new THREE.TorusGeometry(0.06, 0.022, 8, 20), red);
    t.scale.set(1.25, 0.8, 0.6); t.position.set(side * 0.07, -0.02, 0); t.rotation.z = side * 0.25;
    return t;
  };
  g.add(loop(-1), loop(1));
  g.add(sphere(0.032, red, 0, -0.02, 0.01));
  for (const side of [-1, 1]) {
    const tail = mesh(new THREE.BoxGeometry(0.04, 0.16, 0.012), red);
    tail.position.set(side * 0.04, -0.11, 0); tail.rotation.z = side * 0.35; g.add(tail);
  }
  return g;
}

function makeGiftBox(size = 0.2, color = 0x1e88e5, ribbon = 0xffd54f) {
  const g = new THREE.Group();
  const box = mesh(new THREE.BoxGeometry(size, size * 0.85, size), mat(color, { roughness: 0.5 }));
  box.position.y = size * 0.425; g.add(box);
  const rm = mat(ribbon, { metalness: 0.4, roughness: 0.35 });
  const r1 = mesh(new THREE.BoxGeometry(size * 1.02, size * 0.87, size * 0.18), rm); r1.position.y = size * 0.425; g.add(r1);
  const r2 = mesh(new THREE.BoxGeometry(size * 0.18, size * 0.87, size * 1.02), rm); r2.position.y = size * 0.425; g.add(r2);
  const bow = makeBow(ribbon); bow.scale.setScalar(size * 4.5); bow.position.y = size * 0.9; g.add(bow);
  return g;
}

function makeHangingGift() {
  const g = makeGiftBox(0.17, 0x8e24aa, 0xffd54f);
  g.position.y = -0.2;
  const outer = new THREE.Group(); outer.add(g);
  return outer;
}

function santaHat(scale = 1) {
  const g = new THREE.Group();
  const cone = mesh(new THREE.ConeGeometry(0.085, 0.17, 16), mat(0xd32f2f, { roughness: 0.6 }));
  cone.position.y = 0.09; cone.rotation.z = -0.35; g.add(cone);
  const brim = mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 20), mat(0xffffff, { roughness: 1 }));
  brim.rotation.x = Math.PI / 2; g.add(brim);
  g.add(sphere(0.028, mat(0xffffff, { roughness: 1 }), 0.06, 0.16, 0));
  g.scale.setScalar(scale);
  return g;
}

const CAT_COLORS = [
  { body: 0xf2a03d, belly: 0xfff3e0, ear: 0xffab91 }, // 치즈냥
  { body: 0x9e9e9e, belly: 0xf5f5f5, ear: 0xf8bbd0 }, // 회색냥
  { body: 0x2b2b2b, belly: 0x3a3a3a, ear: 0xf48fb1 }, // 까만냥
  { body: 0xfafafa, belly: 0xffffff, ear: 0xf8bbd0 }, // 하얀냥
];
function makeCat(variant = 0) {
  const c = CAT_COLORS[variant % CAT_COLORS.length];
  const fur = mat(c.body, { roughness: 0.85 }), belly = mat(c.belly, { roughness: 0.9 }), pink = mat(c.ear, { roughness: 0.7 });
  const black = mat(0x111111, { roughness: 0.2 }), white = mat(0xffffff, { roughness: 0.2 });
  const g = new THREE.Group();
  g.add(sphere(0.14, fur, 0, 0.16, 0, 1, 1.15, 0.95));            // 몸
  g.add(sphere(0.09, belly, 0, 0.15, 0.07, 1, 1.2, 0.8));          // 배
  g.add(sphere(0.045, fur, -0.06, 0.035, 0.1, 1, 0.7, 1.3));        // 앞발
  g.add(sphere(0.045, fur, 0.06, 0.035, 0.1, 1, 0.7, 1.3));
  g.add(sphere(0.06, fur, -0.1, 0.05, -0.02, 1, 0.8, 1.4));         // 뒷다리
  g.add(sphere(0.06, fur, 0.1, 0.05, -0.02, 1, 0.8, 1.4));
  const head = new THREE.Group(); head.position.set(0, 0.37, 0.02); g.add(head);
  head.add(sphere(0.125, fur, 0, 0, 0, 1.1, 0.95, 1));
  head.add(sphere(0.05, belly, -0.03, -0.035, 0.1, 1, 0.8, 0.8));
  head.add(sphere(0.05, belly, 0.03, -0.035, 0.1, 1, 0.8, 0.8));
  head.add(sphere(0.016, pink, 0, -0.012, 0.125));                 // 코
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.05, 0.09, 4), fur);
    ear.position.set(s * 0.075, 0.1, 0); ear.rotation.z = -s * 0.3; head.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.03, 0.06, 4), pink);
    inner.position.set(s * 0.075, 0.095, 0.015); inner.rotation.z = -s * 0.3; head.add(inner);
    head.add(sphere(0.022, black, s * 0.048, 0.02, 0.105, 1, 1.25, 0.7)); // 눈
    head.add(sphere(0.007, white, s * 0.043, 0.032, 0.12));
    for (const k of [-1, 1]) {                                      // 수염
      const w = mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.11, 4), mat(0xffffff), { cast: false });
      w.rotation.z = Math.PI / 2 + k * 0.15 * s; w.position.set(s * 0.1, -0.03 + k * 0.012, 0.1); head.add(w);
    }
  }
  const hat = santaHat(0.85); hat.position.set(0.02, 0.1, -0.01); hat.rotation.z = 0.25; head.add(hat);
  // 꼬리
  const tail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, -0.12), new THREE.Vector3(0.08, 0.05, -0.2), new THREE.Vector3(0.15, 0.12, -0.18), new THREE.Vector3(0.17, 0.26, -0.12),
  ]);
  g.add(mesh(new THREE.TubeGeometry(tail, 20, 0.025, 8), fur));
  g.userData.head = head;
  return g;
}

const DOG_COLORS = [
  { body: 0xc8894f, ear: 0x7b4a24, muzzle: 0xf3dcc0 }, // 갈색
  { body: 0xf5deb3, ear: 0xd2a56d, muzzle: 0xfffaf0 }, // 크림
  { body: 0xffffff, ear: 0x6d4c41, muzzle: 0xffffff }, // 흰둥이
  { body: 0x424242, ear: 0x212121, muzzle: 0xbcaaa4 }, // 까망
];
function makeDog(variant = 0) {
  const c = DOG_COLORS[variant % DOG_COLORS.length];
  const fur = mat(c.body, { roughness: 0.85 }), earM = mat(c.ear, { roughness: 0.85 }), muz = mat(c.muzzle, { roughness: 0.9 });
  const black = mat(0x111111, { roughness: 0.2 }), white = mat(0xffffff, { roughness: 0.2 });
  const g = new THREE.Group();
  g.add(sphere(0.15, fur, 0, 0.16, -0.01, 1, 1.1, 1.05));
  g.add(sphere(0.085, muz, 0, 0.17, 0.08, 1, 1.2, 0.7));
  g.add(sphere(0.05, fur, -0.065, 0.035, 0.11, 1, 0.7, 1.4));
  g.add(sphere(0.05, fur, 0.065, 0.035, 0.11, 1, 0.7, 1.4));
  g.add(sphere(0.065, fur, -0.11, 0.055, -0.03, 1, 0.8, 1.4));
  g.add(sphere(0.065, fur, 0.11, 0.055, -0.03, 1, 0.8, 1.4));
  // 빨간 목도리
  const scarf = mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 24), mat(0x2e7d32, { roughness: 0.8 }));
  scarf.rotation.x = Math.PI / 2; scarf.position.set(0, 0.29, 0.01); g.add(scarf);
  const head = new THREE.Group(); head.position.set(0, 0.39, 0.03); g.add(head);
  head.add(sphere(0.12, fur, 0, 0, 0, 1.05, 0.98, 1));
  head.add(sphere(0.065, muz, 0, -0.035, 0.1, 1, 0.8, 1.1));       // 주둥이
  head.add(sphere(0.026, black, 0, -0.01, 0.17, 1.2, 0.9, 1));     // 코
  const tongue = sphere(0.022, mat(0xff6f91), 0, -0.085, 0.13, 1, 0.5, 1.2); head.add(tongue);
  for (const s of [-1, 1]) {
    const ear = sphere(0.06, earM, s * 0.115, -0.02, -0.01, 0.55, 1.35, 0.9);
    ear.rotation.z = s * 0.35; head.add(ear);
    head.add(sphere(0.02, black, s * 0.045, 0.035, 0.105, 1, 1.15, 0.7));
    head.add(sphere(0.007, white, s * 0.04, 0.045, 0.12));
  }
  const hat = santaHat(0.85); hat.position.set(-0.02, 0.1, -0.01); hat.rotation.z = -0.2; head.add(hat);
  const tail = mesh(new THREE.CapsuleGeometry(0.022, 0.1, 4, 8), fur);
  tail.position.set(0, 0.12, -0.17); tail.rotation.x = -0.7; g.add(tail);
  g.userData.head = head; g.userData.tail = tail;
  return g;
}

/* 팔레트 정의 */
const PALETTE = [
  { id: 'cat', label: '고양이', icon: '🐱', make: (v) => makeCat(v), variants: CAT_COLORS.length, upright: true, treeScale: 0.75, groundScale: 1.35 },
  { id: 'dog', label: '강아지', icon: '🐶', make: (v) => makeDog(v), variants: DOG_COLORS.length, upright: true, treeScale: 0.75, groundScale: 1.35 },
  { id: 'ball_red', label: '빨간 볼', dot: '#e53935', make: () => makeBall(0xd32f2f) },
  { id: 'ball_gold', label: '금색 볼', dot: '#ffca28', make: () => makeBall(0xffb300) },
  { id: 'ball_blue', label: '파란 볼', dot: '#1e88e5', make: () => makeBall(0x1565c0) },
  { id: 'ball_silver', label: '은색 볼', dot: '#cfd8dc', make: () => makeBall(0xcfd8dc) },
  { id: 'ball_pink', label: '분홍 볼', dot: '#f48fb1', make: () => makeBall(0xec407a) },
  { id: 'bell', label: '종', icon: '🔔', make: () => makeBell() },
  { id: 'cane', label: '사탕', icon: '🍬', make: () => makeCandyCane() },
  { id: 'star', label: '별', icon: '⭐', make: () => makeStarOrnament() },
  { id: 'bow', label: '리본', icon: '🎀', make: () => { const b = makeBow(); b.position.y = -0.04; const o = new THREE.Group(); o.add(b); return o; } },
  { id: 'gift', label: '선물', icon: '🎁', make: () => makeHangingGift(), groundMake: () => makeGiftBox(0.32, [0x1e88e5, 0x43a047, 0x8e24aa, 0xe53935][Math.random() * 4 | 0], 0xffd54f), groundScale: 1 },
];
const PAL = Object.fromEntries(PALETTE.map((p) => [p.id, p]));

/* ================================================================
   장식 배치 / 저장
   ================================================================ */
const ornaments = new THREE.Group(); scene.add(ornaments);
const history = [];
const STORE_KEY = 'xmas-tree-v1';

function createOrnament(rec, animate = true) {
  const def = PAL[rec.type];
  if (!def) return null;
  const root = new THREE.Group();
  const body = rec.onGround && def.groundMake ? def.groundMake(rec.variant) : def.make(rec.variant);
  root.add(body);
  root.position.fromArray(rec.p);
  root.rotation.y = rec.ry;
  root.scale.setScalar(rec.s);
  root.userData = { rec, body, phase: Math.random() * 10, hanging: !def.upright && !rec.onGround, anim: animate ? { kind: 'pop', t0: clock.elapsedTime } : null };
  if (animate) body.scale.setScalar(0.001);
  ornaments.add(root);
  return root;
}

function placeOrnament(type, hit) {
  const def = PAL[type];
  const onGround = hit.object === ground;
  const p = hit.point.clone();
  let ry, s;
  const variant = def.variants ? Math.floor(Math.random() * def.variants) : 0;
  if (onGround) {
    s = def.groundScale ?? 1.2;
    ry = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
  } else {
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const out = new THREE.Vector3(p.x, 0, p.z);
    if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
    out.normalize();
    ry = Math.atan2(out.x, out.z);
    s = def.treeScale ?? 1;
    p.addScaledVector(n, def.upright ? 0.02 : 0.03);
    if (def.upright) p.y -= 0.03;
    else p.addScaledVector(out, 0.07); // 매다는 장식은 가지 바깥으로 늘어지게
  }
  const rec = { type, variant, p: p.toArray().map((v) => +v.toFixed(3)), ry: +ry.toFixed(3), s, onGround };
  if (onGround) {
    // 바닥 위에 올려놓기
    const tmp = createOrnament(rec, false);
    const box = new THREE.Box3().setFromObject(tmp);
    rec.p[1] = +(p.y - box.min.y + 0.005).toFixed(3);
    ornaments.remove(tmp);
  }
  const obj = createOrnament(rec, true);
  history.push(obj);
  save();
  return obj;
}

function removeOrnament(obj) {
  obj.userData.anim = { kind: 'remove', t0: clock.elapsedTime };
  const i = history.indexOf(obj); if (i >= 0) history.splice(i, 1);
  setTimeout(() => { ornaments.remove(obj); save(); }, 260);
}

function save() {
  try {
    const list = history.filter((o) => o.parent === ornaments && o.userData.anim?.kind !== 'remove').map((o) => o.userData.rec);
    localStorage.setItem(STORE_KEY, JSON.stringify({ list, lightsOn: state.lightsOn, snowOn: state.snowOn, lightPattern: state.lightPattern, isDay: state.isDay }));
  } catch (e) { /* ignore */ }
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!d) return false;
    for (const rec of d.list || []) { const o = createOrnament(rec, false); if (o) history.push(o); }
    if (typeof d.lightsOn === 'boolean') state.lightsOn = d.lightsOn;
    if (typeof d.snowOn === 'boolean') state.snowOn = d.snowOn;
    if (typeof d.lightPattern === 'string') state.lightPattern = d.lightPattern;
    if (typeof d.isDay === 'boolean') state.isDay = d.isDay;
    return true;
  } catch (e) { return false; }
}

/* 처음 실행 시 기본 장식 몇 개 */
function seedDefaults() {
  const seeds = [
    ['ball_red', 0.4, 1.0], ['ball_gold', 2.3, 1.5], ['bell', 4.1, 1.25], ['ball_blue', 5.4, 2.0], ['cane', 1.2, 2.15],
    ['star', 3.2, 2.6], ['ball_pink', 0.9, 2.9], ['bow', 5.0, 3.1], ['ball_silver', 2.0, 0.85], ['cat', 0.15, 1.55], ['dog', 5.9, 1.0],
  ];
  const ray = new THREE.Raycaster();
  for (const [type, a, y] of seeds) {
    const dir = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
    ray.set(new THREE.Vector3(Math.sin(a) * 5, y, Math.cos(a) * 5), dir);
    const hit = ray.intersectObjects(tierMeshes, false)[0];
    if (hit) { const o = placeOrnament(type, hit); o.userData.anim = null; o.userData.body.scale.setScalar(1); }
  }
  // 바닥의 강아지 · 고양이 · 선물
  const g1 = placeOrnament('dog', { object: ground, point: new THREE.Vector3(1.55, 0, 1.25) });
  const g2 = placeOrnament('cat', { object: ground, point: new THREE.Vector3(-1.6, 0, 1.1) });
  const g3 = placeOrnament('gift', { object: ground, point: new THREE.Vector3(-0.8, 0, 1.55) });
  for (const o of [g1, g2, g3]) { o.userData.anim = null; o.userData.body.scale.setScalar(1); }
  save();
}

/* ================================================================
   이스터에그: 12월 25일 선물상자 🎁
   ================================================================ */
const COUPON = {
  title: '휴대폰 사용시간 연장권',
  big: '1시간',
  sub: '1회 사용 가능',
  msg: '올 한 해 정말 착했던 당신에게 산타가 주는 선물!<br>원하는 날 휴대폰을 <b>1시간 더</b> 쓸 수 있어요 📱',
};
let xmasForced = params.has('xmas');
function isChristmas() {
  const d = new Date();
  return xmasForced || (d.getMonth() === 11 && d.getDate() === 25);
}

let bigGift = null; // { group, lid, opened, prize, t0 }

function couponUsed() { try { return localStorage.getItem('xmas-coupon-used-' + new Date().getFullYear()) === '1'; } catch (e) { return false; } }
function drawCoupon(g, w, h, used) {
  // 티켓 모양 쿠폰
  const r = h * 0.12;
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#fffaf0';
  g.beginPath(); g.roundRect(0, 0, w, h, r * 0.6); g.fill();
  g.fillStyle = '#c62828'; g.fillRect(0, 0, w * 0.3, h);
  g.fillStyle = '#ffd54f'; g.fillRect(w * 0.3, 0, w * 0.012, h);
  // 절취선 구멍
  g.globalCompositeOperation = 'destination-out';
  g.beginPath(); g.arc(w * 0.306, 0, r, 0, Math.PI * 2); g.arc(w * 0.306, h, r, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = 'source-over';
  g.setLineDash([h * 0.04, h * 0.03]); g.strokeStyle = '#fff'; g.lineWidth = h * 0.012;
  g.beginPath(); g.moveTo(w * 0.306, r * 1.2); g.lineTo(w * 0.306, h - r * 1.2); g.stroke(); g.setLineDash([]);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${h * 0.36}px sans-serif`; g.fillText('📱', w * 0.15, h * 0.42);
  g.fillStyle = '#fff'; g.font = `800 ${h * 0.11}px sans-serif`; g.fillText('COUPON', w * 0.15, h * 0.8);
  g.fillStyle = '#2e7d32'; g.font = `800 ${h * 0.1}px sans-serif`; g.fillText('🎄 산타의 선물 쿠폰 🎄', w * 0.65, h * 0.17);
  g.fillStyle = '#333'; g.font = `800 ${h * 0.13}px sans-serif`; g.fillText('휴대폰 사용시간', w * 0.65, h * 0.38);
  g.fillStyle = '#c62828'; g.font = `900 ${h * 0.24}px sans-serif`; g.fillText('1시간 연장권', w * 0.65, h * 0.62);
  g.fillStyle = '#777'; g.font = `700 ${h * 0.085}px sans-serif`; g.fillText('1회 사용 가능 · ' + new Date().getFullYear() + ' Christmas', w * 0.65, h * 0.86);
  if (used) {
    g.save(); g.translate(w * 0.66, h * 0.5); g.rotate(-0.25);
    g.strokeStyle = 'rgba(198,40,40,.85)'; g.lineWidth = h * 0.03; g.strokeRect(-w * 0.2, -h * 0.17, w * 0.4, h * 0.34);
    g.fillStyle = 'rgba(198,40,40,.85)'; g.font = `900 ${h * 0.2}px sans-serif`; g.fillText('사용 완료', 0, 0);
    g.restore();
  }
}
function buildCoupon() {
  const g = new THREE.Group();
  const tex = canvasTexture(1024, 440, (ctx, w, h) => drawCoupon(ctx, w, h, couponUsed()));
  tex.anisotropy = 4;
  const W = 0.82, H = W * 440 / 1024;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
  front.position.y = 0.35; front.castShadow = true;
  g.add(front);
  g.userData.tex = tex;
  return g;
}
function refreshCouponTexture() {
  const tex = bigGift?.prize?.userData.tex;
  if (!tex) return;
  const c = tex.image; drawCoupon(c.getContext('2d'), c.width, c.height, couponUsed()); tex.needsUpdate = true;
}

function createBigGift() {
  const group = new THREE.Group();
  group.position.set(0.75, 0, 1.75);
  group.rotation.y = -0.35;
  const S = 0.5;
  const red = mat(0xc62828, { roughness: 0.45 }), gold = mat(0xffd54f, { metalness: 0.6, roughness: 0.3 });
  const box = mesh(new THREE.BoxGeometry(S, S * 0.8, S), red); box.position.y = S * 0.4; group.add(box);
  const rb1 = mesh(new THREE.BoxGeometry(S * 1.01, S * 0.81, S * 0.14), gold); rb1.position.y = S * 0.4; group.add(rb1);
  const rb2 = mesh(new THREE.BoxGeometry(S * 0.14, S * 0.81, S * 1.01), gold); rb2.position.y = S * 0.4; group.add(rb2);
  const lid = new THREE.Group(); lid.position.y = S * 0.8; group.add(lid);
  const lidBox = mesh(new THREE.BoxGeometry(S * 1.08, S * 0.18, S * 1.08), red); lidBox.position.y = S * 0.09; lid.add(lidBox);
  const lr1 = mesh(new THREE.BoxGeometry(S * 1.09, S * 0.19, S * 0.14), gold); lr1.position.y = S * 0.09; lid.add(lr1);
  const lr2 = mesh(new THREE.BoxGeometry(S * 0.14, S * 0.19, S * 1.09), gold); lr2.position.y = S * 0.09; lid.add(lr2);
  const bow = makeBow(0xffd54f); bow.scale.setScalar(2.4); bow.position.y = S * 0.28; lid.add(bow);
  const sparkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, color: 0xffe9a8, transparent: true, opacity: 0.5, depthWrite: false }));
  sparkle.scale.set(1.6, 1.6, 1); sparkle.position.y = S * 0.5; group.add(sparkle);
  const light = new THREE.PointLight(0xffd27a, 0, 3, 2); light.position.y = S; group.add(light);
  scene.add(group);
  bigGift = { group, lid, opened: false, sparkle, light, S, prize: null, t0: 0, gift: null };
}

function openBigGift() {
  if (!bigGift) return;
  if (bigGift.opened) { showGiftCard(bigGift.gift); return; }
  bigGift.opened = true;
  bigGift.t0 = clock.elapsedTime;
  const gift = COUPON;
  bigGift.gift = gift;
  const prize = buildCoupon();
  prize.position.y = bigGift.S * 0.3; prize.scale.setScalar(0.01);
  bigGift.group.add(prize);
  bigGift.prize = prize;
  burstConfetti(bigGift.group.localToWorld(new THREE.Vector3(0, bigGift.S, 0)));
  setTimeout(() => showGiftCard(gift), 1500);
}
function showGiftCard() {
  const c = $('couponCanvas');
  drawCoupon(c.getContext('2d'), c.width, c.height, couponUsed());
  $('giftMsg').innerHTML = COUPON.msg;
  const used = couponUsed();
  $('couponUse').disabled = used;
  $('couponUse').textContent = used ? '✅ 이미 사용했어요' : '🎟️ 쿠폰 사용하기';
  $('giftModal').classList.remove('hidden');
}
$('giftClose').onclick = () => $('giftModal').classList.add('hidden');
$('couponUse').onclick = async () => {
  if (couponUsed()) return;
  $('giftModal').classList.add('hidden');
  if (await askConfirm('휴대폰 사용시간 1시간 연장권을 지금 사용할까요? (1회만 사용 가능)')) {
    try { localStorage.setItem('xmas-coupon-used-' + new Date().getFullYear(), '1'); } catch (e) {}
    refreshCouponTexture();
    toast('🎉 1시간 연장! 즐거운 시간 보내세요', 3000);
  }
  showGiftCard();
};

// 색종이
const CONF_N = 220;
const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF_N);
confetti.visible = false; confetti.frustumCulled = false;
scene.add(confetti);
const confData = [];
const confColors = [0xff5252, 0xffd740, 0x69f0ae, 0x40c4ff, 0xff80ab, 0xffffff, 0xb388ff].map((c) => new THREE.Color(c));
let confT0 = -1;
function burstConfetti(origin) {
  confData.length = 0;
  for (let i = 0; i < CONF_N; i++) {
    const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 2.2;
    confData.push({
      p: origin.clone(),
      v: new THREE.Vector3(Math.cos(a) * sp * 0.6, 3 + Math.random() * 3, Math.sin(a) * sp * 0.6),
      r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
    });
    confetti.setColorAt(i, confColors[i % confColors.length]);
  }
  confetti.instanceColor.needsUpdate = true;
  confetti.visible = true; confT0 = clock.elapsedTime;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1);
function updateConfetti(dt, t) {
  if (!confetti.visible) return;
  if (t - confT0 > 5) { confetti.visible = false; return; }
  for (let i = 0; i < CONF_N; i++) {
    const c = confData[i];
    c.v.y -= 4.5 * dt; c.v.multiplyScalar(0.985);
    if (c.v.y < -0.8) c.v.y = -0.8;
    c.p.addScaledVector(c.v, dt);
    if (c.p.y < 0.01) { c.p.y = 0.01; c.v.set(0, 0, 0); }
    else { c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt; }
    _q.setFromEuler(c.r);
    _m4.compose(c.p, _q, _s);
    confetti.setMatrixAt(i, _m4);
  }
  confetti.instanceMatrix.needsUpdate = true;
}

function updateBigGift(t) {
  if (!bigGift) return;
  const { group, lid, S } = bigGift;
  if (!bigGift.opened) {
    const b = Math.abs(Math.sin(t * 3)) * 0.06;
    lid.position.y = S * 0.8 + b * 0.6;
    lid.rotation.z = Math.sin(t * 6) * 0.03 * (Math.sin(t * 0.8) > 0.6 ? 1 : 0);
    bigGift.sparkle.material.opacity = 0.3 + 0.25 * Math.sin(t * 4);
  } else {
    const e = Math.min(1, (t - bigGift.t0) / 1.2);
    lid.position.set(-0.9 * easeOutCubic(e), S * 0.8 + Math.sin(e * Math.PI) * 1.0 + (e >= 1 ? -S * 0.8 + 0.02 : -S * 0.8 * e * e + 0.02 * e), 0.25 * e);
    lid.rotation.set(0, e * 2, e * 1.4 * (e < 1 ? 1 : 0) + (e >= 1 ? 1.4 : 0));
    if (e >= 1) { lid.rotation.set(0, 2, 0.12); lid.position.set(-0.9, 0.06, 0.25); }
    const pe = Math.min(1, Math.max(0, (t - bigGift.t0 - 0.35) / 1.1));
    const prize = bigGift.prize;
    prize.scale.setScalar(Math.max(0.01, easeOutBack(pe)) * 1.1);
    prize.position.y = S * 0.3 + easeOutCubic(pe) * (S * 0.75) + Math.sin(t * 2) * 0.04 * pe;
    // 쿠폰은 카메라를 향해 살랑살랑
    prize.rotation.y = Math.atan2(camera.position.x - bigGift.group.position.x, camera.position.z - bigGift.group.position.z) - bigGift.group.rotation.y + Math.sin(t * 1.5) * 0.25;
    prize.rotation.z = Math.sin(t * 2) * 0.05;
    bigGift.light.intensity = 3 * pe;
    bigGift.sparkle.material.opacity = 0.55 * pe;
    bigGift.sparkle.position.y = prize.position.y + 0.3;
  }
}

/* ================================================================
   UI
   ================================================================ */
const state = { tool: null, lightsOn: true, snowOn: true, lightPattern: 'twinkle', isDay: false };

/* ================================================================
   꼬마전구 점등 패턴 💡
   ================================================================ */
const LIGHT_PATTERNS = [
  { id: 'twinkle', icon: '✨', label: '반짝반짝' },
  { id: 'steady', icon: '💡', label: '항상 켜짐' },
  { id: 'blink', icon: '🔁', label: '교차 점멸' },
  { id: 'chase', icon: '🌀', label: '따라가기' },
  { id: 'fill', icon: '⬆️', label: '차곡차곡' },
  { id: 'rainbow', icon: '🌈', label: '무지개' },
  { id: 'breathe', icon: '🫧', label: '숨쉬기' },
  { id: 'sparkle', icon: '⭐', label: '별빛' },
  { id: 'warm', icon: '🕯️', label: '따뜻한 전구' },
];
const WARM = new THREE.Color(0xffc06a);
let lightSwitchAt = -10;      // 켜고 끈 시각 (점등 애니메이션용)
const smooth = (x) => x * x * (3 - 2 * x);
const frac = (x) => x - Math.floor(x);
function patternLevel(pat, i, t, out) {
  const u = i / BULB_COUNT;
  out.copy(bulbBase[i]);
  switch (pat) {
    case 'steady': return 1;
    case 'blink': return ((Math.floor(t * 1.4) + i) % 2) ? 1 : 0.04;
    case 'chase': { const w = frac(u * 5 - t * 0.7); return 0.06 + 0.94 * Math.pow(Math.max(0, 1 - Math.abs(w - 0.5) * 3.2), 1.5); }
    case 'fill': {                                    // 아래부터 차례로 켜지고, 잠시 후 모두 꺼짐
      const c = frac(t / 6.5) * 6.5;
      if (c < 4) return u < c / 4 ? 1 : 0.04;
      if (c < 5.6) return 1;
      return 1 - smooth(Math.min(1, (c - 5.6) / 0.5)) * 0.96;
    }
    case 'rainbow': out.setHSL(frac(u * 2 - t * 0.25), 1, 0.58); return 1;
    case 'breathe': return 0.12 + 0.88 * smooth(0.5 + 0.5 * Math.sin(t * 1.6));
    case 'sparkle': { const f = Math.pow(Math.max(0, Math.sin(t * 2.6 + bulbPhase[i] * 9.7)), 24); out.lerp(new THREE.Color(1, 1, 1), f * 0.6); return 0.22 + 0.78 * f; }
    case 'warm': out.copy(WARM); return 0.8 + 0.2 * Math.sin(t * 7 + bulbPhase[i] * 5) * Math.sin(t * 2.3 + i);
    default: return 0.55 + 0.45 * Math.sin(t * 2.2 + bulbPhase[i]);   // twinkle
  }
}
function updateBulbs(t) {
  const ga = bulbGlow.geometry.attributes.color;
  // 켤 때: 아래→위로 1.4초에 걸쳐 차례로 점등 / 끌 때: 위→아래로 0.6초에 소등
  const since = t - lightSwitchAt;
  let sum = 0;
  for (let i = 0; i < BULB_COUNT; i++) {
    const u = i / BULB_COUNT;
    let mask;
    if (state.lightsOn) mask = smooth(Math.min(1, Math.max(0, (since / 1.4 - u) * 8)));
    else mask = 1 - smooth(Math.min(1, Math.max(0, (since / 0.6 - (1 - u)) * 8)));
    let k = mask > 0 ? patternLevel(state.lightPattern, i, t, tmpColor) * mask : 0;
    if (k <= 0.001) { tmpColor.copy(dim); k = 0; }
    else tmpColor.multiplyScalar(0.25 + k * 1.15);
    bulbs.setColorAt(i, k ? tmpColor : dim);
    ga.setXYZ(i, tmpColor.r * 0.75 * k, tmpColor.g * 0.75 * k, tmpColor.b * 0.75 * k);
    sum += k;
  }
  ga.needsUpdate = true;
  bulbs.instanceColor.needsUpdate = true;
  // 트리를 비추는 은은한 조명도 전구 밝기를 따라감
  const avg = sum / BULB_COUNT;
  glowLights.forEach((l, i) => {
    l.visible = avg > 0.01;
    l.intensity = (1.2 + avg * 2.4) * (state.lightPattern === 'twinkle' ? 1 + Math.sin(t * 1.7 + i * 2) * 0.3 : 1) * Math.min(1, avg * 3) * (1 - Math.max(0, dayMix) * 0.5);
    if (state.lightPattern === 'warm') l.color.copy(WARM);
    else if (state.lightPattern === 'rainbow') l.color.setHSL(frac(i / 3 - t * 0.25), 1, 0.6);
    else l.color.setHex([0xffa64d, 0xff6b9a, 0x6bd5ff][i]);
  });
}

/* ================================================================
   밤 ↔ 낮 전환 🌙☀️
   ================================================================ */
const NIGHT = {
  hemiSky: new THREE.Color(0xbcd2ff), hemiGround: new THREE.Color(0x404a6a), hemi: 1.3,
  key: new THREE.Color(0xdfe8ff), keyI: 2.0, keyPos: new THREE.Vector3(-5, 9, 6), fill: 0.7,
  fog: new THREE.Color(0x14244a), exposure: 1.1, moon: new THREE.Color(0xfff3c4), glow: new THREE.Color(0xfff0b0),
};
const DAY = {
  hemiSky: new THREE.Color(0xe3efff), hemiGround: new THREE.Color(0xa7b3c8), hemi: 2.1,
  key: new THREE.Color(0xfff2de), keyI: 3.4, keyPos: new THREE.Vector3(-4, 11, 5), fill: 1.1,
  fog: new THREE.Color(0xcfe0f2), exposure: 1.0, moon: new THREE.Color(0xfffdf2), glow: new THREE.Color(0xfff6c8),
};
let dayMix = -1;   // 현재 섞임 정도 (0 = 밤, 1 = 낮)
function applyDayMix(k) {
  const e = smooth(k);
  hemiLight.color.copy(NIGHT.hemiSky).lerp(DAY.hemiSky, e);
  hemiLight.groundColor.copy(NIGHT.hemiGround).lerp(DAY.hemiGround, e);
  hemiLight.intensity = THREE.MathUtils.lerp(NIGHT.hemi, DAY.hemi, e);
  moonLight.color.copy(NIGHT.key).lerp(DAY.key, e);
  moonLight.intensity = THREE.MathUtils.lerp(NIGHT.keyI, DAY.keyI, e);
  moonLight.position.copy(NIGHT.keyPos).lerp(DAY.keyPos, e);
  fillLight.intensity = THREE.MathUtils.lerp(NIGHT.fill, DAY.fill, e);
  scene.fog.color.copy(NIGHT.fog).lerp(DAY.fog, e);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(NIGHT.exposure, DAY.exposure, e);
  skyStars.material.opacity = 1 - e;
  skyStars.visible = e < 0.99;
  moon.material.color.copy(NIGHT.moon).lerp(DAY.moon, e);
  moonGlow.material.color.copy(NIGHT.glow).lerp(DAY.glow, e);
  moonGlow.material.opacity = 0.35 + e * 0.45;
  moonGlow.scale.setScalar(14 + e * 16);
  snowPoints.material.opacity = 1 - e * 0.35;
  drawSky(e);
  document.body.classList.toggle('day', e > 0.5);
}
let dnFrom = 0, dnStart = 0, dnTarget = -1;
function updateDayNight(t) {
  const target = state.isDay ? 1 : 0;
  if (dayMix < 0) { dayMix = dnTarget = target; applyDayMix(dayMix); return; }   // 처음엔 바로 적용
  if (target !== dnTarget) { dnFrom = dayMix; dnStart = t; dnTarget = target; }   // 1.5초 동안 부드럽게 전환
  if (dayMix === target) return;
  const k = Math.min(1, (t - dnStart) / 1.5);
  dayMix = dnFrom + (target - dnFrom) * k;
  applyDayMix(dayMix);
}


const paletteEl = $('palette');
for (const p of PALETTE) {
  const b = document.createElement('button');
  b.className = 'item'; b.dataset.id = p.id;
  b.innerHTML = (p.dot ? `<div class="dot" style="background:${p.dot}"></div>` : `<span>${p.icon}</span>`) + `<small>${p.label}</small>`;
  b.onclick = () => selectTool(state.tool === p.id ? null : p.id);
  paletteEl.appendChild(b);
}
function selectTool(id) {
  state.tool = id;
  document.querySelectorAll('.item').forEach((el) => el.classList.toggle('sel', el.dataset.id === id));
  document.querySelector('[data-act=erase]').classList.toggle('on', id === 'erase');
  if (id && id !== 'erase') toast(`${PAL[id].icon || '🎄'} ${PAL[id].label} — 트리나 바닥을 탭하세요`);
  if (id === 'erase') toast('🧽 지울 장식을 탭하세요');
}

let toastTimer = 0;
function toast(msg, ms = 1800) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function askConfirm(text) {
  return new Promise((res) => {
    $('confirmText').textContent = text; $('confirmModal').classList.remove('hidden');
    const done = (v) => { $('confirmModal').classList.add('hidden'); res(v); };
    $('confirmYes').onclick = () => done(true); $('confirmNo').onclick = () => done(false);
  });
}

function applyToggles() {
  document.querySelector('[data-act=lights]').classList.toggle('off', !state.lightsOn);
  const dn = document.querySelector('[data-act=daynight]');
  dn.querySelector('span').textContent = state.isDay ? '☀️' : '🌙';
  dn.querySelector('small').textContent = state.isDay ? '낮' : '밤';
  document.querySelector('[data-act=snow]').classList.toggle('off', !state.snowOn);
  snowPoints.visible = state.snowOn;
}


/* 전구 패턴 선택 창 */
const sheet = $('lightSheet');
const grid = $('patternGrid');
for (const p of LIGHT_PATTERNS) {
  const b = document.createElement('button');
  b.className = 'pat'; b.dataset.id = p.id;
  b.innerHTML = `<span>${p.icon}</span><small>${p.label}</small>`;
  b.onclick = () => {
    const wasOff = !state.lightsOn;
    state.lightPattern = p.id;
    if (wasOff) { state.lightsOn = true; lightSwitchAt = clock.elapsedTime; }
    refreshSheet(); applyToggles(); save();
    toast(`${p.icon} ${p.label}`);
  };
  grid.appendChild(b);
}
function refreshSheet() {
  grid.querySelectorAll('.pat').forEach((el) => el.classList.toggle('sel', state.lightsOn && el.dataset.id === state.lightPattern));
  $('lightPower').textContent = state.lightsOn ? '전구 끄기' : '💡 전구 켜기';
  $('lightPower').classList.toggle('primary', !state.lightsOn);
}
function openLightSheet() { refreshSheet(); sheet.classList.remove('hidden'); }
$('lightPower').onclick = () => {
  state.lightsOn = !state.lightsOn; lightSwitchAt = clock.elapsedTime;
  refreshSheet(); applyToggles(); save();
  toast(state.lightsOn ? '💡 점등!' : '전구를 껐어요');
};
$('lightClose').onclick = () => sheet.classList.add('hidden');
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.classList.add('hidden'); });

document.querySelectorAll('#tools button').forEach((b) => {
  b.onclick = async () => {
    const act = b.dataset.act;
    if (act === 'undo') {
      const o = history[history.length - 1];
      if (o) removeOrnament(o); else toast('되돌릴 장식이 없어요');
    } else if (act === 'erase') selectTool(state.tool === 'erase' ? null : 'erase');
    else if (act === 'lights') openLightSheet();
    else if (act === 'daynight') { state.isDay = !state.isDay; applyToggles(); save(); toast(state.isDay ? '☀️ 낮이 되었어요' : '🌙 밤이 되었어요'); }
    else if (act === 'snow') { state.snowOn = !state.snowOn; applyToggles(); save(); toast(state.snowOn ? '❄️ 눈이 내려요' : '눈 그침'); }
    else if (act === 'clear') {
      if (await askConfirm('모든 장식을 지울까요?')) { [...history].forEach(removeOrnament); }
    } else if (act === 'photo') takePhoto();
  };
});

/* ================================================================
   탭 / 드래그 구분
   ================================================================ */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let down = null;
let multiTouch = false;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (down && e.pointerId !== down.id) multiTouch = true;
  if (!down) { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; multiTouch = false; }
  $('hint').style.opacity = 0;
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || e.pointerId !== down.id) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const dt = performance.now() - down.t;
  const wasMulti = multiTouch;
  down = null;
  if (!wasMulti && moved < 10 && dt < 500) onTap(e.clientX, e.clientY);
});
renderer.domElement.addEventListener('pointercancel', () => { down = null; });

function rootOf(obj) {
  while (obj && obj.parent !== ornaments) obj = obj.parent;
  return obj;
}

let starTaps = [];
function onTap(x, y) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);

  // 1) 선물상자
  if (bigGift && raycaster.intersectObject(bigGift.group, true).length) { openBigGift(); return; }

  // 2) 꼭대기 별 — 5번 연속 탭하면 크리스마스 미리보기 (숨겨진 기능)
  if (raycaster.intersectObject(topStar, true).length) {
    const now = performance.now();
    starTaps = starTaps.filter((s) => now - s < 2500); starTaps.push(now);
    topStar.userData.spin = 1;
    if (starTaps.length >= 5 && !bigGift) {
      xmasForced = true; createBigGift(); updateDday();
      toast('🎅 산타가 미리 다녀갔어요! 트리 아래를 보세요', 2800);
      starTaps = [];
    }
    return;
  }

  const oh = raycaster.intersectObjects(ornaments.children, true).filter((h) => h.object.isMesh);
  const th = raycaster.intersectObjects([...tierMeshes, ground], false);

  // 3) 장식 자체를 탭
  if (oh.length && (!th.length || oh[0].distance <= th[0].distance + 0.02)) {
    const o = rootOf(oh[0].object);
    if (!o) return;
    if (state.tool === 'erase') { removeOrnament(o); return; }
    if (!state.tool || PAL[o.userData.rec.type].upright) {
      o.userData.anim = { kind: 'hop', t0: clock.elapsedTime };
      const tp = o.userData.rec.type;
      if (tp === 'cat') toast('🐱 야옹~', 900); else if (tp === 'dog') toast('🐶 멍멍!', 900);
      return;
    }
  }

  // 4) 장식 배치
  if (state.tool && state.tool !== 'erase' && th.length) {
    const hit = th[0];
    if (hit.object === ground && Math.hypot(hit.point.x, hit.point.z) > 7) { toast('조금 더 트리 가까이에 놓아주세요'); return; }
    const def = PAL[state.tool];
    if (hit.object === ground && !def.upright && !def.groundMake && !def.id.startsWith('ball')) {
      // 매다는 장식도 바닥에 둘 수 있게 허용
    }
    placeOrnament(state.tool, hit);
  } else if (!state.tool && th.length && th[0].object !== ground) {
    toast('👇 아래에서 장식을 먼저 골라주세요');
  }
}

/* ================================================================
   사진 찍기 📷
   ================================================================ */
let lastPhoto = null;
function takePhoto() {
  renderer.render(scene, camera);
  const src = renderer.domElement;
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  // 하단 문구
  const W = c.width, H = c.height, fs = Math.round(Math.min(W, H) * 0.065);
  const grad = g.createLinearGradient(0, H * 0.78, 0, H);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = grad; g.fillRect(0, H * 0.78, W, H * 0.22);
  g.textAlign = 'center';
  g.font = `800 ${fs}px system-ui, sans-serif`;
  g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = fs * 0.3;
  g.fillText('🎄 Merry Christmas 🎄', W / 2, H - fs * 1.6);
  g.font = `600 ${Math.round(fs * 0.45)}px system-ui, sans-serif`;
  const d = new Date();
  g.fillText(`${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, W / 2, H - fs * 0.8);
  lastPhoto = c.toDataURL('image/jpeg', 0.92);

  const f = $('flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on')));
  $('photoImg').src = lastPhoto;
  setTimeout(() => $('photoModal').classList.remove('hidden'), 250);
}
$('photoClose').onclick = () => $('photoModal').classList.add('hidden');
$('photoSave').onclick = () => {
  if (!lastPhoto) return;
  const name = 'xmas_tree_' + Date.now();
  if (window.Android && window.Android.savePhoto) {
    const res = window.Android.savePhoto(lastPhoto, name);
    toast(res === 'ok' ? '📸 갤러리에 저장했어요!' : '저장 실패: ' + res, 2200);
  } else {
    const a = document.createElement('a'); a.href = lastPhoto; a.download = name + '.jpg'; a.click();
    toast('📸 사진을 저장했어요!');
  }
  $('photoModal').classList.add('hidden');
};
$('photoShare').onclick = async () => {
  if (!lastPhoto) return;
  if (window.Android && window.Android.sharePhoto) { window.Android.sharePhoto(lastPhoto, 'xmas_tree_' + Date.now()); return; }
  try {
    const blob = await (await fetch(lastPhoto)).blob();
    const file = new File([blob], 'xmas_tree.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Merry Christmas' });
    else toast('이 기기에서는 공유를 지원하지 않아요');
  } catch (e) { /* 취소 */ }
};


/* ================================================================
   배경음악 🎵
   ================================================================ */
const MUSIC_KEY = 'xmas-music-v1';
const player = new CarolPlayer();
const musicPref = (() => { try { return JSON.parse(localStorage.getItem(MUSIC_KEY)) || {}; } catch (e) { return {}; } })();
const wantMusic = musicPref.on !== false;           // 기본은 켜짐
player.songIndex = Math.min(SONGS.length - 1, musicPref.song || 0);
player.volume = musicPref.vol ?? 0.7;
$('volume').value = Math.round(player.volume * 100);
function saveMusic() {
  try { localStorage.setItem(MUSIC_KEY, JSON.stringify({ on: player.playing, song: player.songIndex, vol: player.volume })); } catch (e) {}
}
const songList = $('songList');
SONGS.forEach((sg, i) => {
  const b = document.createElement('button');
  b.className = 'song';
  b.innerHTML = `<span class="em">${sg.emoji}</span><span class="tt"><b>${sg.title}</b><small>${sg.en}</small></span><span class="eq">🎶</span>`;
  b.onclick = () => { player.select(i); if (!player.playing) player.play(); toast(`${sg.emoji} ${sg.title}`); };
  songList.appendChild(b);
});
player.onChange = () => {
  songList.querySelectorAll('.song').forEach((el, i) => el.classList.toggle('sel', i === player.songIndex));
  $('musicPlay').textContent = player.playing ? '⏸ 일시정지' : '▶ 재생';
  $('musicBtn').classList.toggle('playing', player.playing);
  $('musicBtn').textContent = player.playing ? '🎵' : '🔇';
  saveMusic();
};
player.onChange();
$('musicBtn').onclick = () => $('musicSheet').classList.remove('hidden');
$('musicPlay').onclick = () => (player.playing ? player.pause() : player.play());
$('musicNext').onclick = () => { player.next(); if (!player.playing) player.play(); toast(`${player.song.emoji} ${player.song.title}`); };
$('musicClose').onclick = () => $('musicSheet').classList.add('hidden');
$('musicSheet').addEventListener('click', (e) => { if (e.target === $('musicSheet')) $('musicSheet').classList.add('hidden'); });
$('volume').oninput = (e) => { player.setVolume(e.target.value / 100); saveMusic(); };

// 자동 재생: 브라우저 정책상 첫 터치 때 시작될 수 있음
if (wantMusic) {
  try { player.play(); } catch (e) {}
  const kick = () => { if (wantMusic && player.ctx && player.ctx.state !== 'running' && player.playing) player.ctx.resume(); };
  window.addEventListener('pointerdown', kick, { once: true, capture: true });
}
// 앱이 백그라운드로 가면 멈추고, 돌아오면 이어서
document.addEventListener('visibilitychange', () => (document.hidden ? player.suspend() : player.resume()));
window.__onAppPause = () => player.suspend();
window.__onAppResume = () => player.resume();

/* ================================================================
   D-Day 표시
   ================================================================ */
function updateDday() {
  const now = new Date();
  const el = $('dday');
  if (isChristmas()) { el.textContent = '🎅 Merry Christmas!'; return; }
  let xmas = new Date(now.getFullYear(), 11, 25);
  if (now > xmas) xmas = new Date(now.getFullYear() + 1, 11, 25);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((xmas - today) / 86400000);
  el.textContent = `🎄 D-${days}`;
}

/* ================================================================
   애니메이션 루프
   ================================================================ */
const tmpColor = new THREE.Color();
const dim = new THREE.Color(0x333333);
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  controls.update();

  // 꼭대기 별
  topStar.userData.spin = Math.max(0, (topStar.userData.spin || 0) - dt * 0.8);
  topStar.rotation.y = t * 0.6 + topStar.userData.spin * 12;
  topStar.userData.halo.material.opacity = 0.45 + 0.15 * Math.sin(t * 2.5);
  topStar.userData.halo.scale.setScalar(1.4 + 0.15 * Math.sin(t * 2.5));

  updateDayNight(t);
  // 꼬마전구 점등 패턴
  updateBulbs(t);
  starLight.intensity = 2.5 + Math.sin(t * 2.5) * 0.6;

  // 눈
  if (state.snowOn) {
    for (let i = 0; i < SNOW_N; i++) {
      snowPos[i * 3 + 1] -= snowVel[i] * dt;
      snowPos[i * 3] += Math.sin(t * 0.7 + i) * 0.12 * dt;
      if (snowPos[i * 3 + 1] < 0) snowPos[i * 3 + 1] = 12;
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  // 장식 애니메이션
  for (const o of ornaments.children) {
    const u = o.userData, body = u.body;
    if (u.hanging) body.rotation.z = Math.sin(t * 1.6 + u.phase) * 0.07;
    const head = body.userData.head;
    if (head) head.rotation.z = Math.sin(t * 1.2 + u.phase) * 0.12;
    if (body.userData.tail) body.userData.tail.rotation.z = Math.sin(t * 9 + u.phase) * 0.5;
    if (u.anim) {
      const e = (t - u.anim.t0);
      if (u.anim.kind === 'pop') {
        const k = Math.min(1, e / 0.45); body.scale.setScalar(Math.max(0.001, easeOutBack(k)));
        if (k >= 1) u.anim = null;
      } else if (u.anim.kind === 'hop') {
        const k = Math.min(1, e / 0.55);
        body.position.y = Math.sin(k * Math.PI) * 0.18;
        body.rotation.y = k * Math.PI * 2;
        if (k >= 1) { body.position.y = 0; body.rotation.y = 0; u.anim = null; }
      } else if (u.anim.kind === 'remove') {
        const k = Math.min(1, e / 0.25); body.scale.setScalar(Math.max(0.001, 1 - k));
      }
    }
  }

  updateBigGift(t);
  updateConfetti(dt, t);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

/* ================================================================
   시작
   ================================================================ */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

scene.updateMatrixWorld(true);
if (!load()) seedDefaults();
applyToggles();
lightSwitchAt = 0.6; // 앱을 켜면 전구가 아래부터 차례로 점등
updateDday();
if (isChristmas()) createBigGift();
// 자정을 넘기는 순간에도 반영되도록 1분마다 확인
setInterval(() => {
  updateDday();
  if (isChristmas() && !bigGift) { createBigGift(); toast('🎁 트리 아래에 무언가 생겼어요!', 3000); }
}, 60000);
setTimeout(() => ($('hint').style.opacity = 0), 6000);

window.__player = player;
window.__app = { scene, camera, controls, openBigGift, takePhoto, selectTool, onTap };
animate();
