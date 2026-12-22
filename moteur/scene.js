import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1080, H = 1920, PI = Math.PI;
const EP = new URLSearchParams(location.search).get('ep');
const TL = await (await fetch(`/travail/${EP}/timeline.json`)).json();
await new FontFace('Titre', 'url(/node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2)').load().then(f => document.fonts.add(f));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;
const back = x => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
const bell = (a, b, x) => Math.sin(PI * clamp((x - a) / (b - a))) ** 0.6;
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const ECO = new URLSearchParams(location.search).has('eco'); // rendu 3D allégé, textes toujours en 1080p
R.setSize(ECO ? 720 : W, ECO ? 1280 : H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;
const S = new THREE.Scene(); S.background = new THREE.Color('#bfe0ee'); S.fog = new THREE.Fog('#f3dcc4', 32, 85);
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 200);
const hemi = new THREE.HemisphereLight('#e4efff', '#c79c78', 1.5); S.add(hemi);
const sun = new THREE.DirectionalLight('#ffdcae', 3.1); sun.castShadow = true;
sun.shadow.mapSize.set(ECO ? 1024 : 2048, ECO ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
S.add(sun, sun.target);
const red = new THREE.PointLight('#ff2a1a', 0, 30, 1.2); S.add(red);

const mats = {};
const mat = (c, r = 0.62) => mats[c + r] ??= new THREE.MeshStandardMaterial({ color: c, roughness: r });
const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p?.add(o); return o; };
const geos = {};
const rb = (a, b, c, r = 0.07) => geos[[a, b, c, r]] ??= new RoundedBoxGeometry(a, b, c, 4, r);
const box = (a, b, c, m, p, x, y, z, r) => mesh(rb(a, b, c, r), m, p, x, y, z);
const sph = new THREE.SphereGeometry(1, 24, 16);
const ell = (a, b, c, m, p, x, y, z) => { const o = mesh(sph, m, p, x, y, z); o.scale.set(a, b, c); return o; };
const tex = (cw, ch, f) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; f(c.getContext('2d'), cw, ch); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------- personnages ---------- */
function person(o) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  S.add(g); g.add(body); const skin = o.skin || '#f3c49c';
  const leg = s => { const p = new THREE.Group(); p.position.set(s * 0.27, 0.92, 0); g.add(p); box(0.5, 0.92, 0.54, o.pants, p, 0, -0.46, 0); box(0.52, 0.2, 0.66, o.shoes || '#51433f', p, 0, -0.82, 0.05); return p; };
  const lL = leg(-1), lR = leg(1);
  body.position.y = 0.92; box(1.08, 1.1, 0.6, o.shirt, body, 0, 0.55, 0, 0.1);
  const arm = s => { const p = new THREE.Group(); p.position.set(s * 0.75, 0.98, 0); body.add(p); box(0.38, 0.78, 0.44, o.manches || o.shirt, p, 0, -0.3, 0); box(0.34, 0.36, 0.4, skin, p, 0, -0.82, 0); const c = mesh(new THREE.TorusGeometry(0.27, 0.055, 10, 28), new THREE.MeshStandardMaterial({ color: '#cfd6dd', metalness: 0.75, roughness: 0.28 }), p, 0, -0.66, 0); c.rotation.x = PI / 2; c.visible = false; p.cuff = c; return p; };
  const aL = arm(-1), aR = arm(1);
  head.position.y = 1.12; body.add(head); box(1.02, 0.94, 0.9, skin, head, 0, 0.47, 0, 0.17);
  const Z = 0.455, eyes = [], hl = [], brows = [];
  for (const s of [-1, 1]) {
    if (o.bags) ell(0.13, 0.05, 0.012, mat('#94708f'), head, s * 0.23, 0.33, Z).castShadow = false;
    eyes.push(ell(0.098, 0.14, 0.03, mat('#17120f', 0.18), head, s * 0.23, 0.5, Z));
    hl.push(ell(0.032, 0.04, 0.01, new THREE.MeshBasicMaterial({ color: '#fff' }), head, s * 0.23 + 0.03, 0.555, Z + 0.027));
    brows.push(box(0.23, 0.055, 0.05, o.brow || o.hair, head, s * 0.23, 0.72, Z + 0.01, 0.02));
  }
  const mouth = ell(0.1, 0.1, 0.022, mat('#5a1518', 0.8), head, 0, 0.2, Z);
  const tongue = ell(0.1, 0.05, 0.012, mat('#ec7f80'), head, 0, 0.12, Z + 0.02);
  const arc = mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20, PI), '#6b2a22', head, 0, 0.2, Z + 0.005);
  const hc = o.hair;
  if (o.cop) {
    box(1.1, 0.26, 0.98, '#20386f', head, 0, 0.98, 0, 0.09); box(1.2, 0.16, 1.08, '#2a468a', head, 0, 1.14, 0, 0.07); box(0.9, 0.06, 0.34, '#151b2d', head, 0, 0.86, 0.56, 0.03);
    box(0.2, 0.2, 0.05, '#ffc83a', head, 0, 1.02, 0.5, 0.04); box(0.2, 0.24, 0.06, '#ffc83a', body, 0.28, 0.78, 0.3, 0.04); box(1.1, 0.13, 0.64, '#151b2d', body, 0, 0.08, 0, 0.04);
    if (o.chief) { for (const s of [-1, 1]) { const m = box(0.27, 0.13, 0.12, '#4a2c1c', head, s * 0.12, 0.325, Z + 0.03, 0.05); m.rotation.z = -s * 0.22; box(0.36, 0.07, 0.4, '#ffc83a', body, s * 0.5, 1.1, 0, 0.03); } }
  } else {
    box(1.1, 0.27, 1, hc, head, 0, 0.93, -0.03, 0.1); box(1.08, 0.62, 0.2, hc, head, 0, 0.64, -0.42, 0.08);
    if (o.style === 1) for (let i = 0; i < 4; i++) { const t = box(0.32, 0.26, 0.42, hc, head, -0.36 + i * 0.24, 1.07 + (i % 2) * 0.06, 0.22, 0.09); t.rotation.z = 0.35 - i * 0.2; }
    if (o.style === 2) for (const s of [-1, 1]) box(0.16, 0.85, 0.6, hc, head, s * 0.54, 0.5, -0.16, 0.07);
    if (o.style === 0) box(0.72, 0.17, 0.22, hc, head, 0.14, 0.86, 0.42, 0.07);
  }
  if (o.moustache && !o.chief) for (const s of [-1, 1]) { const m = box(0.25, 0.12, 0.12, o.moustache, head, s * 0.115, 0.325, Z + 0.03, 0.05); m.rotation.z = -s * 0.22; }
  if (o.barbe) box(0.8, 0.26, 0.16, o.barbe, head, 0, 0.06, Z - 0.02, 0.07);
  if (o.lunettes || o.soleil) { for (const s of [-1, 1]) { if (o.soleil) box(0.36, 0.25, 0.05, mat('#15181d', 0.15), head, s * 0.23, 0.77, Z + 0.04, 0.02); else mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 26), '#2b2320', head, s * 0.23, 0.5, Z + 0.05); } box(0.12, 0.035, 0.04, '#2b2320', head, 0, o.soleil ? 0.8 : 0.52, Z + 0.05, 0.01); }
  if (o.chignon) ell(0.34, 0.3, 0.34, hc, head, 0, 1.24, -0.12);
  if (o.casquette) { box(1.14, 0.36, 1.04, o.casquette, head, 0, 0.99, -0.01, 0.1); box(0.9, 0.07, 0.42, o.casquette, head, 0, 0.86, 0.6, 0.03); }
  if (o.chapeau === 'haut') { box(1.4, 0.09, 1.3, '#23252d', head, 0, 1.03, 0, 0.04); box(0.96, 0.85, 0.88, '#23252d', head, 0, 1.45, 0, 0.08); box(0.99, 0.15, 0.91, '#b5323a', head, 0, 1.15, 0, 0.05); }
  if (o.chapeau === 'bonnet') { box(1.14, 0.5, 1.04, '#e4574b', head, 0, 1.02, -0.02, 0.14); box(1.18, 0.2, 1.08, '#fffaf0', head, 0, 0.84, -0.02, 0.07); ell(0.2, 0.2, 0.2, '#fffaf0', head, 0, 1.36, 0); }
  if (o.chapeau === 'paille') { mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 32), '#ecc978', head, 0, 0.98, 0); mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.42, 28), '#ecc978', head, 0, 1.2, 0); }
  if (o.chapeau === 'couronne') { box(1.12, 0.24, 1.02, '#ffc83a', head, 0, 1.12, 0, 0.03); for (const x of [-0.42, 0, 0.42]) for (const z of [-0.42, 0.42]) { const p = mesh(new THREE.ConeGeometry(0.17, 0.34, 4), '#ffc83a', head, x, 1.38, z); p.rotation.y = PI / 4; } }
  if (o.robe) box(1.22, 0.75, 0.78, o.shirt, g, 0, 0.72, 0, 0.1); if (o.tablier) { box(0.84, 0.95, 0.06, o.tablier, body, 0, 0.42, 0.31, 0.02); }
  if (o.echarpe) { const e = box(0.22, 1.35, 0.05, '#2f5fb8', body, 0, 0.55, 0.32, 0.02); e.rotation.z = 0.68; const f = box(0.08, 1.35, 0.06, '#e4392f', body, 0.09, 0.62, 0.325, 0.02); f.rotation.z = 0.68; }
  if (o.cravate) box(0.17, 0.72, 0.05, o.cravate, body, 0, 0.66, 0.32, 0.02); if (o.sac) box(1.15, 1.15, 0.8, '#d96a1c', body, 0, 0.72, -0.72, 0.08);
  g.k = o.taille || 1; g.haut = o.chapeau === 'haut' ? 0.55 : o.chapeau || o.chignon || o.casquette ? 0.25 : 0;
  g.visible = false;
  g.pose = (p = {}) => {
    const { y = 0, m = 0, eye = 1, bh = 0, ba = 0, mood = 0, al = 0, ar = 0, alz = 0, arz = 0, hx = 0, hy = 0, hz = 0, bx = 0, ll = 0, lr = 0, cuffs = false, sq = 1, look = 0, rire = 1 } = p;
    aL.visible = !p.hideL; g.position.y = y; g.scale.set(g.k / Math.sqrt(sq), g.k * sq, g.k / Math.sqrt(sq));
    lL.rotation.x = ll; lR.rotation.x = lr; body.rotation.x = bx; aL.rotation.set(al, 0, alz); aR.rotation.set(ar, 0, arz); head.rotation.set(hx, hy, hz);
    aL.cuff.visible = aR.cuff.visible = cuffs;
    eyes.forEach((e, i) => { e.scale.y = Math.max(0.018, 0.14 * eye); e.position.x = (i ? 1 : -1) * 0.23 + look * 0.04; hl[i].visible = eye > 0.45; hl[i].position.x = e.position.x + 0.03; });
    brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = 0.72 + bh * 0.09; b.rotation.z = s * ba; });
    const o2 = m > 0.06; mouth.visible = o2; tongue.visible = m > 0.3; arc.visible = !o2;
    mouth.scale.set(0.07 + 0.13 * m, 0.03 + 0.2 * m, 0.022); mouth.position.y = 0.21 - 0.03 * m; tongue.position.y = 0.2 - 0.17 * m; tongue.scale.set(0.04 + 0.08 * m, 0.06 * m, 0.012);
    arc.scale.set(1.1 * rire, mood === 0 ? 0.08 : 0.55 * rire, 1); arc.rotation.z = mood > 0 ? PI : 0; arc.position.y = mood > 0 ? 0.23 : 0.18;
  };
  return g;
}
const yawnP = (m, e = {}) => ({ m, eye: 1 - 0.95 * ss(0.15, 0.6, m), bh: 0.9 * m, ba: -0.25 * m, hx: -0.3 * m, sq: 1 + 0.05 * m, ...e });
const walkP = (t, sp = 9, a = 0.6) => { const s = Math.sin(t * sp) * a; return { ll: s, lr: -s, al: -s, ar: s, y: Math.abs(Math.cos(t * sp)) * 0.06 }; };
const blink = (t, o = 0) => (((t + o) % 2.3) < 0.1 ? 0.08 : 1);

const HEROS = {
  rouge: { shirt: '#e4392f', pants: '#3b5fa8', hair: '#5b3220', style: 1, bags: true },
  verte: { shirt: '#2fa58c', pants: '#e8d9b8', hair: '#1f1a1a', style: 2, skin: '#e8b48a', shoes: '#fffaf0' },
  bleu: { shirt: '#3f7fd8', pants: '#caa46a', hair: '#e0b04e', brow: '#a87a2c', style: 0, skin: '#f6cfae' },
  violet: { shirt: '#7c56c9', pants: '#39424c', hair: '#241a18', style: 1, skin: '#8f5a3a', lunettes: true },
  corail: { shirt: '#ff7a59', pants: '#46608a', hair: '#a5432a', style: 2, skin: '#f3c49c' },
  jaune: { shirt: '#f2c14e', pants: '#4a6a8a', hair: '#1f1a18', style: 1, skin: '#c98a5e', shoes: '#fffaf0' },
  parka: { shirt: '#f2b01e', pants: '#4a5568', hair: '#3a2a24', chapeau: 'bonnet', style: 2, skin: '#d99a68' },
};
const hero = person(HEROS[TL.heros || 'rouge']);
const yellow = person({ shirt: '#f6bd27', pants: '#8b8fb4', hair: '#dcae52', brow: '#a87a2c', style: 0 });
const chief = person({ shirt: '#2f4c94', pants: '#22345f', hair: '#4a2c1c', cop: true, chief: true, skin: '#e2a87c' });
const cops = ['#f3c49c', '#a86f4a', '#f0bd90', '#c98d62'].map(skin => person({ shirt: '#3a5cae', pants: '#22345f', hair: '#33231b', cop: true, skin }));
const cols = ['#8fd0a5', '#f39fb7', '#8dbcf0', '#f7cf6a', '#c5a3e6', '#f5a26b', '#7fd0cf', '#e8857a', '#b5d56a', '#f0b9d8'];
const peds = cols.map((c, i) => person({ shirt: c, pants: ['#6b7396', '#8a6f63', '#56789a'][i % 3], hair: ['#6b3f24', '#2d2320', '#d19a45', '#a5532c'][i % 4], style: i % 3, skin: ['#f3c49c', '#b57a50', '#e2a87c'][i % 3] }));
const all = [hero, yellow, chief, ...cops, ...peds];
const put = (c, x, z, ry, p) => { c.visible = true; c.position.set(x, 0, z); c.rotation.set(0, ry, 0); c.pose(p); };

/* ---------- ville ---------- */
const cobble = tex(512, 512, (x) => { x.fillStyle = '#c4a88a'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const v = rnd() * 22; x.fillStyle = `rgb(${222 + v | 0},${200 + v | 0},${172 + v | 0})`; x.beginPath(); x.roundRect(i * 64 + (j % 2) * 32 + 3, j * 64 + 3, 58, 58, 14); x.fill(); } });
cobble.wrapS = cobble.wrapT = THREE.RepeatWrapping; cobble.repeat.set(8, 40);
const city = new THREE.Group(); S.add(city);
const road = mesh(new THREE.PlaneGeometry(20, 100), new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.9 }), city, 0, 0, -8); road.rotation.x = -PI / 2;
const grass = mesh(new THREE.PlaneGeometry(200, 200), '#a8cf8e', city, 0, -0.05, 0); grass.rotation.x = -PI / 2;
for (const s of [-1, 1]) box(2, 0.16, 100, '#ead9c4', city, s * 5.2, 0.06, -8, 0.05);
const roofG = (wd, h, d) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: wd, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); g.translate(0, 0, -wd / 2); return g; };
const wall = ['#f7dfc0', '#c9e2ee', '#f6c9c0', '#d8e8c4', '#f8e6a4', '#dccdf0'], roof = ['#e2705a', '#6f9fd0', '#76b588', '#e59a4e', '#b07cc0'];
let hi = 0;
for (const s of [-1, 1]) for (let z = -44; z <= 30; z += 4.7) {
  const h = 3.8 + rnd() * 1.8, g = new THREE.Group(); g.position.set(s * 8.4, 0, z); g.rotation.y = -s * PI / 2; city.add(g); const k = hi++;
  box(4.4, h, 4, wall[(k * 5 + (s > 0 ? 2 : 0)) % 6], g, 0, h / 2, 0, 0.1);
  const r = mesh(roofG(4.7, 1.7, 4.7), roof[(k * 3 + (s > 0 ? 1 : 0)) % 5], g, 0, h, 0); r.rotation.y = PI / 2;
  const dx = k % 2 ? -1.2 : 1.2; box(1, 1.9, 0.14, ['#8a5a3c', '#4f7f86', '#b5534a'][k % 3], g, dx, 0.95, 2.02, 0.05); ell(0.07, 0.07, 0.07, '#ffd46a', g, dx + 0.32, 0.95, 2.12);
  for (const [x, y] of [[-dx * 0.75, 1.5], [-1.1, h - 0.95], [1.1, h - 0.95]]) { box(1.05, 1.05, 0.12, '#fffaf0', g, x, y, 2.01, 0.04); box(0.84, 0.84, 0.14, mat('#8cc4dc', 0.2), g, x, y, 2.02, 0.03); box(0.06, 0.84, 0.16, '#fffaf0', g, x, y, 2.03, 0.02); box(1.15, 0.14, 0.3, '#e2705a', g, x, y - 0.58, 2.1, 0.04); }
  if (k % 3 === 0) for (let i = 0; i < 5; i++) { const a = box(0.42, 0.08, 1, i % 2 ? '#fffaf0' : '#e4574b', g, -dx * 0.75 - 0.84 + i * 0.42, 2.45, 2.45, 0.02); a.rotation.x = 0.4; }
  if (k % 2) { const lx = -s * 3.9; mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 10), '#3f4a55', g, 2.3, 1.7, 4.2); ell(0.24, 0.26, 0.24, new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffd98a', emissiveIntensity: 0.6 }), g, 2.3, 3.5, 4.2); }
  else { mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.3, 10), '#8a5a3c', g, 2.3, 0.65, 3.4); ell(0.72, 0.8, 0.72, '#7fbf74', g, 2.3, 1.8, 3.4); ell(0.5, 0.5, 0.5, '#93cf83', g, 2.55, 2.3, 3.5); }
}
box(12, 9, 5, '#f8e6c8', city, 0, 4.5, -54, 0.2); box(3.4, 15, 3.4, '#f6c9c0', city, 0, 7.5, -51, 0.15); mesh(new THREE.ConeGeometry(2.8, 4, 4), '#6f9fd0', city, 0, 17, -51).rotation.y = PI / 4;

function signTex(kind) {
  return tex(512, 512, x => {
    const disc = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); };
    disc(254, '#d8242b'); disc(204, '#fff'); x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (kind.mot) { const l = kind.mot.split('|'); let z = 150; do { z -= 4; x.font = `${z}px Titre`; } while (Math.max(...l.map(m => x.measureText(m).width)) > (l.length > 1 ? 320 : 370)); x.fillStyle = kind.couleur || '#1b1512'; l.forEach((m, i) => x.fillText(m, 256, 256 + (i - (l.length - 1) / 2) * z * 1.05)); }
    else {
      x.fillStyle = '#ffd35a'; x.beginPath(); x.roundRect(136, 136, 240, 240, 46); x.fill(); x.strokeStyle = '#1b1512'; x.lineWidth = 15;
      for (const c of [204, 308]) { x.beginPath(); if (kind.yeux === 'ouverts') { x.fillStyle = '#1b1512'; x.ellipse(c, 214, 15, 22, 0, 0, 7); x.fill(); } else { x.arc(c, 218, 24, PI, 0, kind.yeux === 'dodo'); x.stroke(); } }
      if (kind.bouche === 'sourire') { x.beginPath(); x.arc(256, 278, 58, 0.25, PI - 0.25); x.stroke(); }
      else { const p = kind.bouche === 'petite'; x.fillStyle = '#5a1518'; x.beginPath(); if (kind.bouche === 'rire') { x.arc(256, 278, 64, 0, PI); } else x.ellipse(256, 308, p ? 24 : 46, p ? 18 : 56, 0, 0, 7); x.fill(); }
      if (kind.plus) { x.fillStyle = '#1b1512'; x.font = '84px Titre'; x.fillText(kind.plus, 376, 150); }
    }
    x.strokeStyle = '#d8242b'; x.lineWidth = kind.mot ? 30 : 42; x.globalAlpha = kind.mot ? 0.8 : 1; x.beginPath(); x.moveTo(108, 108); x.lineTo(404, 404); x.stroke();
  });
}
function sign(kind) {
  const g = new THREE.Group(); S.add(g); mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 12), '#8d979f', g, 0, 1.8, -0.08);
  const e = mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.09, 48), '#b71c22', g, 0, 3.6, -0.01); e.rotation.x = PI / 2;
  mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshStandardMaterial({ map: signTex(kind), roughness: 0.5 }), g, 0, 3.6, 0.04).castShadow = false; return g;
}
const sg = sign(TL.panneau), sg2 = sign(TL.panneau2 || TL.panneau);
const siren = new THREE.Group(); S.add(siren); mesh(new THREE.CylinderGeometry(0.09, 0.12, 4, 12), '#55606b', siren, 0, 2, 0);
box(0.9, 0.25, 0.9, '#39424c', siren, 0, 4.1, 0, 0.06); const bulb = ell(0.34, 0.42, 0.34, new THREE.MeshStandardMaterial({ color: '#ff3b2a', emissive: '#ff1a0a', emissiveIntensity: 1 }), siren, 0, 4.4, 0);
for (const s of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.5, 0.14, 0.8, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#c8d0d6', side: 2, roughness: 0.4 }), siren, s * 0.45, 3.4, 0.35); c.rotation.set(PI / 2, 0, -s * 0.5); }

/* ---------- chambre (x=200) et cellule (x=400) ---------- */
let VITRE; const room = new THREE.Group(); room.position.x = 200; S.add(room);
box(12, 0.2, 12, '#c8925f', room, 0, -0.1, 2, 0.02); box(12, 9, 0.3, '#a9c4dd', room, 0, 4.5, -2.2, 0.02); box(12, 0.3, 0.12, '#fffaf0', room, 0, 0.15, -2, 0.02);
box(3, 2, 0.25, '#8a5a3c', room, 0, 1, -1.75, 0.1); box(2.9, 0.6, 4.4, '#a06a45', room, 0, 0.35, 0.4, 0.08); box(2.7, 0.35, 4.2, '#fffaf0', room, 0, 0.75, 0.4, 0.12); box(1.8, 0.8, 0.35, '#ffffff', room, 0, 1.3, -1.45, 0.16); box(2.85, 0.5, 3, '#6fa8c9', room, 0, 0.95, 1.05, 0.18);
box(1.9, 2.1, 0.1, '#fffaf0', room, 2.3, 4.2, -2, 0.03); box(1.7, 1.9, 0.12, VITRE = new THREE.MeshStandardMaterial({ color: '#ffe3ae', emissive: '#ffcf87', emissiveIntensity: 0.5 }), room, 2.3, 4.2, -1.99, 0.03);
box(1.1, 1.1, 1.1, '#a06a45', room, 2.2, 0.55, -1.2, 0.06);
const clock = new THREE.Group(); clock.position.set(2.2, 1.6, -1.1); room.add(clock); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 40), '#3f9c6c', clock).rotation.x = PI / 2;
mesh(new THREE.CircleGeometry(0.35, 40), new THREE.MeshStandardMaterial({ map: tex(256, 256, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#222'; x.font = '900 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i < 13; i++) x.fillText(i, 128 + 100 * Math.sin(i * PI / 6), 130 - 100 * Math.cos(i * PI / 6)); x.strokeStyle = '#222'; x.lineCap = 'round'; x.lineWidth = 13; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 27, 128 + 47); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 50); x.stroke(); }) }), clock, 0, 0, 0.135);
for (const s of [-1, 1]) { ell(0.2, 0.15, 0.17, '#f2b632', clock, s * 0.26, 0.44, 0).rotation.z = -s * 0.5; box(0.09, 0.22, 0.09, '#2e7a53', clock, s * 0.24, -0.42, 0, 0.03).rotation.z = s * 0.4; }

const jail = new THREE.Group(); jail.position.x = 400; S.add(jail);
const brick = tex(512, 512, x => { x.fillStyle = '#8d97a3'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const v = rnd() * 14; x.fillStyle = `rgb(${172 + v | 0},${182 + v | 0},${194 + v | 0})`; x.beginPath(); x.roundRect(i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58, 8); x.fill(); } }); brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(4, 3);
mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 }), jail, 0, 5, -3); box(14, 0.2, 14, '#9aa1a8', jail, 0, -0.1, 2, 0.02);
box(3.6, 0.22, 1.3, '#7a5a42', jail, 0, 0.72, -2.1, 0.05); for (const s of [-1, 1]) box(0.2, 0.7, 1.1, '#5b626b', jail, s * 1.5, 0.35, -2.1, 0.03);
const bars = new THREE.Group(); jail.add(bars); const bm = new THREE.MeshStandardMaterial({ color: '#46505c', metalness: 0.5, roughness: 0.4 });
for (let i = -7; i <= 6; i++) mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 12), bm, bars, (i + 0.5) * 0.98, 3.5, 1.6); for (const y of [0.3, 4.3]) box(10, 0.16, 0.16, bm, bars, 0, y, 1.6, 0.03);
const chain = new THREE.Group(); S.add(chain); for (let i = 0; i < 3; i++) { const k = mesh(new THREE.TorusGeometry(0.075, 0.024, 8, 18), new THREE.MeshStandardMaterial({ color: '#cfd6dd', metalness: 0.75, roughness: 0.28 }), chain, -0.1 + i * 0.1, 0, 0); k.rotation.x = i % 2 ? PI / 2 : 0; }

/* ---------- autres lieux ---------- */
const plan1 = (a, b, c, p, x, y, z, ry = 0, rx = 0) => { const o = mesh(new THREE.PlaneGeometry(a, b), typeof c === 'string' ? mat(c, 0.9) : c, p, x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = false; return o; };
const lieu3 = x => { const g = new THREE.Group(); g.position.x = x; S.add(g); return g; };
const piece = (x, mur, sol, l = 12, p = 14, h = 9) => { const g = lieu3(x); plan1(l, p, sol, g, 0, 0, 2, 0, -PI / 2); plan1(l, h, mur, g, 0, h / 2, 2 - p / 2); plan1(p, h, mur, g, -l / 2, h / 2, 2, PI / 2); plan1(p, h, mur, g, l / 2, h / 2, 2, -PI / 2); return g; };
const ecrit = (a, b, txt, fond, encre, p, x, y, z, ry = 0) => plan1(a, b, new THREE.MeshStandardMaterial({ map: tex(512, Math.round(512 * b / a), (c, L1, H1) => { c.fillStyle = fond; c.fillRect(0, 0, L1, H1); c.fillStyle = encre; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = txt.split('|'); let s = H1 / (l.length * 1.25); c.font = `${s}px Titre`; while (Math.max(...l.map(m => c.measureText(m).width)) > L1 * 0.88) { s -= 2; c.font = `${s}px Titre`; } l.forEach((m, i) => c.fillText(m, L1 / 2, H1 / 2 + (i - (l.length - 1) / 2) * s * 1.2)); }), roughness: 0.8 }), p, x, y, z, ry);
// plage
const plage = lieu3(600); plan1(120, 40, '#f2dba8', plage, 0, 0, 13, 0, -PI / 2); plan1(160, 70, '#b99a6b', plage, 0, -1.4, -40, 0, -PI / 2);
{ const t = mesh(new THREE.PlaneGeometry(120, 2.2), '#d9bd86', plage, 0, -0.7, -7.55); t.rotation.x = -0.88; }
const mer = new THREE.Group(); plage.add(mer); plan1(160, 70, mat('#3fa9cf', 0.25), mer, 0, -0.12, -42, 0, -PI / 2);
const ecume = [0, 1, 2, 3].map(i => box(120, 0.07, 0.35 + i * 0.05, '#f4fbff', mer, 0, -0.08, -8.6 - i * 3.6, 0.03));
for (const [x, z, c] of [[-4.2, -3.5, '#e4574b'], [4.4, -4.5, '#f6bd27'], [-6.5, 3, '#6f9fd0'], [6.8, 1, '#76b588']]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 10), '#fffaf0', plage, x, 1.6, z); const o = mesh(new THREE.ConeGeometry(1.7, 0.8, 10), c, plage, x, 3.3, z); o.rotation.z = 0.1; box(1.3, 0.06, 2.4, c, plage, x + 0.6, 0.04, z + 1.2, 0.02); }
for (const [x, z] of [[-9, -5], [9.5, -6], [-11, 4], [12, 5]]) { for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.2 - i * 0.012, 0.23 - i * 0.012, 0.95, 10), '#b58a5a', plage, x + i * i * 0.05, 0.45 + i * 0.85, z); for (let i = 0; i < 7; i++) { const f = ell(1.5, 0.07, 0.36, '#6db868', plage, x + 1.3 + Math.cos(i * 0.9) * 1.2, 5.2, z + Math.sin(i * 0.9) * 1.2); f.rotation.set(0, -i * 0.9, -0.35); } }
for (const s of [-1, 1]) for (const q of [-1, 1]) box(0.14, 2.6, 0.14, '#fffaf0', plage, 3 + s * 0.7, 1.3, -6 + q * 0.6, 0.03); box(1.7, 0.16, 1.5, '#e4392f', plage, 3, 2.6, -6, 0.04); box(1.7, 1.3, 0.14, '#e4392f', plage, 3, 3.3, -6.7, 0.04);
const ballon = new THREE.Group(); S.add(ballon); ell(0.36, 0.36, 0.36, '#fffaf0', ballon, 0, 0, 0); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(0.335, 0.055, 8, 28), ['#e4392f', '#2f7fd0', '#f6bd27'][i], ballon); b.rotation.set(0, i * PI / 3, 0); }
// classe
const classe = piece(800, '#f3e3bd', '#c9a27a'); box(6.6, 2.9, 0.16, '#8a5a3c', classe, 0, 3.6, -4.9, 0.05);
const tableau = {}; const craie = s => tableau[s] ??= ecrit(6.2, 2.5, s, '#2f6b54', '#f4f7ee', classe, 0, 3.6, -4.8);
box(2.6, 1.1, 0.9, '#a06a45', classe, -3.6, 0.55, -3.4, 0.05); ecrit(1.5, 1.9, 'A B C|1 2 3', '#fff6d8', '#e4574b', classe, 4.7, 3.6, -4.9);
for (const z of [0.6, 3.4]) for (const x of [-3, -1, 1, 3]) { box(1.5, 0.12, 0.8, '#e0b27c', classe, x, 1.1, z + 0.75, 0.04); for (const s of [-1, 1]) box(0.1, 1.05, 0.6, '#7c8791', classe, x + s * 0.62, 0.53, z + 0.75, 0.03); }
// magasin
const magasin = piece(1000, '#d7ecdf', '#e9e4da', 11, 22); const prod = ['#e4574b', '#f6bd27', '#6f9fd0', '#76b588', '#c5a3e6', '#f5a26b', '#fffaf0'];
for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { box(0.9, 0.1, 18, '#fffaf0', magasin, s * 4.9, 0.5 + j * 1.05, 1, 0.02); for (let i = 0; i < 17; i++) { const h = 0.45 + rnd() * 0.35; box(0.5, h, 0.7, prod[(i * 3 + j * 2 + (s > 0 ? 1 : 0)) % 7], magasin, s * 4.8, 0.56 + j * 1.05 + h / 2, -7 + i * 1.02, 0.07); } }
box(6, 3.6, 0.8, '#8fb9c9', magasin, 0, 1.8, -8.4, 0.05); for (const x of [-2, 0, 2]) box(1.7, 3, 0.1, mat('#cfeaf5', 0.15), magasin, x, 1.9, -7.96, 0.04);
ecrit(3.4, 1, 'MARCHÉ', '#2f8f5b', '#fffaf0', magasin, 0, 5.4, -8.2); ecrit(1.7, 0.7, 'PAIN', '#f6bd27', '#3a2a1a', magasin, -2.6, 5, -2); ecrit(1.7, 0.7, 'PÂTES', '#e4574b', '#fffaf0', magasin, 2.6, 5, -2);
const caisse = new THREE.Group(); magasin.add(caisse); box(3.4, 1.15, 1, '#3f7d63', caisse, 0, 0.58, 0, 0.06); box(3.2, 0.08, 0.8, '#2b3036', caisse, 0, 1.18, 0, 0.02); box(0.6, 0.5, 0.5, '#d9dee3', caisse, 1.2, 1.45, 0, 0.06); box(0.34, 0.6, 0.34, '#fffaf0', caisse, -0.2, 1.5, 0, 0.05); box(1, 0.2, 0.26, '#d79a55', caisse, -1, 1.32, 0, 0.09); box(0.5, 0.35, 0.25, '#f6bd27', caisse, 0.45, 1.38, 0.1, 0.04);
// métro
const metro = piece(1200, '#dfe5e8', '#7d8790', 7, 24, 6);
for (const s of [-1, 1]) { box(0.9, 0.5, 20, '#2f6fae', metro, s * 3, 0.62, 1, 0.08); box(0.25, 1, 20, '#2f6fae', metro, s * 3.35, 1.4, 1, 0.08); for (let i = 0; i < 6; i++) plan1(2.6, 1.5, mat('#26313f', 0.2), metro, s * 3.47, 3.2, -8 + i * 3.4, -s * PI / 2); mesh(new THREE.CylinderGeometry(0.05, 0.05, 20, 8), '#f6bd27', metro, s * 1.9, 4.6, 1).rotation.x = PI / 2; for (const z of [-6, -1, 4]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 10), '#f6bd27', metro, s * 1.9, 3, z); }
box(2.4, 4.4, 0.12, '#9fb0bb', metro, 0, 2.2, -9.9, 0.05); ecrit(3, 0.8, 'LIGNE 4', '#6b3fa0', '#fff', metro, 0, 5.2, -9.85); const defil = [0, 1, 2, 3, 4, 5].map(i => [-1, 1].map(s => plan1(0.5, 0.16, new THREE.MeshBasicMaterial({ color: '#ffe9ad' }), metro, s * 3.45, 3.5, 0, -s * PI / 2))).flat();
// mairie
const mairie = piece(1400, '#ece2cf', '#b9825a', 14); plan1(2.6, 12, '#b5323a', mairie, 0, 0.02, 3, 0, -PI / 2); box(4.4, 1.4, 1.2, '#7a4a2c', mairie, 0, 0.7, -2.6, 0.08); box(4.7, 0.14, 1.4, '#5d3620', mairie, 0, 1.45, -2.6, 0.04);
for (const x of [-5.4, -3.6, 3.6, 5.4]) { mesh(new THREE.CylinderGeometry(0.34, 0.38, 7, 20), '#fffaf0', mairie, x, 3.5, -4.3); box(1, 0.35, 1, '#fffaf0', mairie, x, 0.17, -4.3, 0.05); } ecrit(4, 1, 'MAIRIE', '#fffaf0', '#8a6a2c', mairie, 0, 6.2, -4.9); box(2, 2.4, 0.1, '#ffc83a', mairie, 0, 4.2, -4.92, 0.05); plan1(1.7, 2.1, '#6f9fd0', mairie, 0, 4.2, -4.85);
// entrée d'une maison, avec la porte qui s'ouvre
const entree = lieu3(1600); plan1(12, 10, '#a8764e', entree, 0, 0, 2, 0, -PI / 2); plan1(30, 20, '#59606e', entree, 0, -0.02, -13, 0, -PI / 2); for (const s of [-1, 1]) box(4.8, 8, 0.3, '#7f93a8', entree, s * 3.5, 4, -3, 0.02); box(2.4, 4, 0.3, '#7f93a8', entree, 0, 6, -3, 0.02); for (const s of [-1, 1]) box(0.2, 4.2, 0.5, '#fffaf0', entree, s * 1.15, 2.05, -3, 0.03); box(2.5, 0.2, 0.5, '#fffaf0', entree, 0, 4.1, -3, 0.03); box(3, 0.04, 2.2, '#b5534a', entree, 0, 0.02, -0.6, 0.02);
const porte = new THREE.Group(); porte.position.set(-1.05, 0, -3); entree.add(porte); box(2.1, 4, 0.16, '#6b3f2a', porte, 1.05, 2, 0, 0.04); for (const y of [1.1, 2.9]) box(1.4, 1.3, 0.2, '#85523a', porte, 1.05, y, 0, 0.05); ell(0.1, 0.1, 0.1, '#ffc83a', porte, 1.85, 2, 0.16);
// plafonds, socle, clé, lampe
for (const [g, l, h, p, c] of [[metro, 7, 6, 24, '#eef2f4'], [magasin, 11, 9, 22, '#f2f5f1'], [classe, 12, 9, 14, '#fbf4e2'], [mairie, 14, 9, 14, '#f6efe0']]) plan1(l, p, c, g, 0, h, 2, 0, PI / 2);
const socle = new THREE.Group(); S.add(socle); box(1.9, 0.9, 1.5, '#cfc6b8', socle, 0, 0.6, 0, 0.05); box(2.3, 0.25, 1.9, '#b9ae9d', socle, 0, 0.12, 0, 0.04); box(2.1, 0.15, 1.7, '#e0d8ca', socle, 0, 1.1, 0, 0.04); ecrit(1.4, 0.45, 'MOI', '#ffc83a', '#3a2a1a', socle, 0, 0.62, 0.78);
const cle = new THREE.Group(); S.add(cle); mesh(new THREE.TorusGeometry(0.34, 0.1, 12, 30), '#ffc83a', cle, 0, 0.95, 0); box(0.17, 1.5, 0.17, '#ffc83a', cle, 0, -0.05, 0, 0.05); for (const y of [-0.7, -0.42]) box(0.42, 0.15, 0.15, '#ffc83a', cle, 0.22, y, 0, 0.03);
const lampe = new THREE.Group(); S.add(lampe); box(0.4, 0.5, 0.4, new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#ffcf60', emissiveIntensity: 2 }), lampe, 0, 0, 0, 0.05); for (const y of [-0.3, 0.3]) box(0.5, 0.1, 0.5, '#2b3036', lampe, 0, y, 0, 0.03); const redBase = red.color.clone();
// pigeon
const pigeon = new THREE.Group(); S.add(pigeon); ell(0.34, 0.3, 0.46, '#8f9bab', pigeon, 0, 0.42, 0); const tp = new THREE.Group(); tp.position.set(0, 0.72, 0.3); pigeon.add(tp); ell(0.2, 0.23, 0.2, '#6f7d92', tp, 0, 0.1, 0); ell(0.19, 0.09, 0.19, '#4fa08a', tp, 0, -0.08, 0); { const b = mesh(new THREE.ConeGeometry(0.06, 0.17, 8), '#f0b04a', tp, 0, 0.08, 0.25); b.rotation.x = PI / 2; } for (const s of [-1, 1]) { ell(0.045, 0.05, 0.045, mat('#17120f', 0.18), tp, s * 0.13, 0.15, 0.14); ell(0.1, 0.2, 0.36, '#6f7d92', pigeon, s * 0.32, 0.44, -0.08); box(0.05, 0.18, 0.05, '#e07a5a', pigeon, s * 0.12, 0.09, 0.05, 0.01); } box(0.22, 0.05, 0.4, '#6f7d92', pigeon, 0, 0.4, -0.52, 0.02); { const e = box(0.09, 0.03, 0.8, '#2f5fb8', pigeon, 0, 0.45, 0.02, 0.01); e.scale.set(1, 1, 1); mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), '#23252d', tp, 0, 0.32, 0); mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 20), '#23252d', tp, 0, 0.43, 0); }
// neige
const flocons = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#ffffff', size: 0.13 })); S.add(flocons); flocons.frustumCulled = false; const fl0 = Array.from({ length: 700 }, () => [rnd() * 26 - 13, rnd() * 14, rnd() * 34 - 22, rnd()]); flocons.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2100), 3));
const neigeSol = plan1(20, 100, '#f3f7fb', city, 0, 0.03, -8, 0, -PI / 2); const blanchir = { ...Object.fromEntries(roof.map(c => [c, 0.86])), '#a8cf8e': 0.9, '#ead9c4': 0.85, '#7fbf74': 0.6, '#93cf83': 0.75 }; const base = {}; for (const c in blanchir) base[c] = new THREE.Color(c); const blanc = new THREE.Color('#f6faff');

const LIEUX = { ville: 0, nuit: 0, neige: 0, chambre: 200, cellule: 400, plage: 600, classe: 800, magasin: 1000, metro: 1200, mairie: 1400, entree: 1600 };
function ambiance(l, nuit, t) {
  const n = nuit || l === 'nuit', ng = l === 'neige';
  for (const c in blanchir) mat(c).color.copy(base[c]).lerp(blanc, ng ? blanchir[c] : 0); neigeSol.visible = flocons.visible = ng;
  if (ng) { const a = flocons.geometry.attributes.position; fl0.forEach((f, i) => a.setXYZ(i, f[0] + Math.sin(t + f[3] * 9) * 0.4, (f[1] - t * (1.3 + f[3]) + 140) % 14, f[2])); a.needsUpdate = true; S.background.set('#dbe7f1'); sun.intensity = 2; }
  const g = mat('#8cc4dc', 0.2); g.emissive.set(n ? '#ffc766' : '#000'); g.emissiveIntensity = n ? 0.9 : 0; VITRE.color.set(n ? '#22304f' : '#ffe3ae'); VITRE.emissive.set(n ? '#1b2a4d' : '#ffcf87');
  if (n) { S.background.set('#141d3a'); S.fog.color.set('#1c2748'); sun.color.set('#c9d6ff'); sun.intensity = 1.9; hemi.color.set('#a9b6e0'); hemi.groundColor.set('#5a5878'); hemi.intensity = 1.5; }
  if (l === 'metro') { sun.intensity = 1.5; hemi.intensity = 2; } if (l === 'entree') { S.background.set('#141d3a'); }
}
const ambianceDefaut = () => { sun.color.set('#ffdcae'); sun.intensity = 3.1; hemi.color.set('#e4efff'); hemi.groundColor.set('#c79c78'); S.fog.color.set('#f3dcc4'); };

/* ---------- plans ---------- */
let ov = []; // éléments 2D du plan
const C = (px, py, pz, tx, ty, tz, fov = 40) => { cam.position.set(px, py, pz); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(tx, ty, tz); };
const shake = (a, t) => { cam.position.x += Math.sin(t * 47) * a; cam.position.y += Math.sin(t * 61 + 1) * a; };
const light = (x, z, r = 9, dx = 7, dy = 12, dz = 8) => { sun.position.set(x + dx * 2, dy * 2, z + dz * 2); sun.target.position.set(x, 1, z); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 80; c.updateProjectionMatrix(); };
const tag = (s, c = '#17120f', f = '#fff') => ov.push({ k: 'tag', s, c, f });
const bubble = (s, c, dy, a, side = 1) => ov.push({ k: 'bub', s, c, dy, a, side });
/* ---------- actions : p = avancement 0..1 ---------- */
const ACT = {
  bailler: (p, t) => { const m = bell(0, 1, p); return yawnP(m, { al: -2.6 * m, ar: -2.6 * m, alz: -0.35 * m, arz: 0.35 * m }); },
  eternuer: (p, t) => { if (p < 0.45) { const q = p / 0.45; return { hx: -0.45 * q, m: 0.5 * q, eye: 1 - 0.9 * q, bh: q, ba: -0.3 * q, hz: Math.sin(t * 40) * 0.03 * q }; } const d = Math.exp(-(p - 0.45) * 4); return { hx: 0.55 * d, bx: 0.4 * d, m: 0.95 * d, eye: 1 - 0.95 * Math.min(1, d * 1.6), ba: 0.3 * d, al: 0.9 * d, ar: 0.9 * d, y: 0.15 * d }; },
  rire: (p, t) => ({ m: 0.6 + 0.3 * Math.sin(t * 24), eye: 0.07, mood: 1, bh: 0.6, y: Math.abs(Math.sin(t * 12)) * 0.09, hx: -0.18, al: -0.5, ar: -0.5, hz: Math.sin(t * 6) * 0.08 }),
  danser: (p, t) => { const b = t * 11.73 / 2; return { mood: 1, eye: 0.9, y: Math.abs(Math.sin(b)) * 0.16, hz: Math.sin(b) * 0.2, al: -1.6 + Math.sin(b) * 1.2, ar: -1.6 - Math.sin(b) * 1.2, ll: Math.sin(b) * 0.5, lr: -Math.sin(b) * 0.5, m: 0 , rire: 1.3 }; },
  chanter: (p, t) => ({ m: 0.5 + 0.35 * Math.sin(t * 7), eye: 0.07, bh: 0.7, ba: -0.2, hz: Math.sin(t * 3) * 0.14, alz: -1.1, arz: 1.1, hx: -0.15 }),
  sourire: (p, t) => ({ mood: 1, rire: 1 + 0.75 * back(p * 4), bh: 0.6, eye: 1.05, hz: Math.sin(t * 4) * 0.06 }),
  saluer: (p, t) => ({ ar: -2.8, arz: 0.25 + 0.3 * Math.sin(t * 14), m: 0.25 + 0.25 * Math.abs(Math.sin(t * 11)), bh: 0.5 }),
  parler: (p, t) => ({ m: 0.14 + 0.38 * Math.abs(Math.sin(t * 11)), bh: 0.4, hx: Math.sin(t * 6) * 0.06, ar: -0.6 }),
  crier: (p, t) => ({ m: 0.75 + 0.2 * Math.sin(t * 30), ba: 0.35, bh: -0.5, al: -2.2, ar: -2.2, alz: -0.3, arz: 0.3, hz: Math.sin(t * 30) * 0.03 }),
  applaudir: (p, t) => ({ al: -1.4, ar: -1.4, alz: 0.35 + 0.22 * Math.sin(t * 22), arz: -0.35 - 0.22 * Math.sin(t * 22), mood: 1, rire: 1.4 }),
  sauter: (p, t) => { const j = Math.abs(Math.sin(p * PI * 2)); return { y: j * 0.9, al: -2.7 * j, ar: -2.7 * j, mood: 1, rire: 1.4, sq: 1 + 0.1 * (j - 0.4) }; },
  courir: (p, t) => ({ ...walkP(t, 17, 1), bx: 0.16, bh: 0.8, ba: -0.3, m: 0.3 }),
  choc: (p, t) => ({ m: 0.3, bh: 1.2, ba: -0.3, eye: 1.15, y: Math.abs(Math.sin(t * 20)) * 0.02, al: -0.5, ar: -0.5 }),
  content: (p, t) => ({ mood: 1, rire: 1.3, eye: blink(t), hz: Math.sin(t * 3) * 0.05 }),
  triste: (p, t) => ({ mood: -1, ba: -0.3, bh: 0.3, eye: blink(t, 0.4), hx: 0.08 }),
  severe: (p, t) => ({ mood: -1, bh: -0.8, eye: 0.7, hz: Math.sin(t * 5) * 0.03 }),
  tremble: (p, t) => ({ m: 0.12 + 0.08 * Math.sin(t * 45) + 0.1 * p, bh: -0.4 + Math.sin(t * 38) * 0.4, eye: 0.85 + 0.2 * Math.sin(t * 30), hz: Math.sin(t * 50) * 0.02, y: Math.sin(t * 60) * 0.008 }),
  fatigue: (p, t) => { const n = Math.max(0, Math.sin(t * 3.2)); return { eye: 0.42 - 0.25 * n, hx: 0.28 * n, hz: 0.08 * n, ba: -0.25, mood: -1 }; },
  dort: (p, t) => ({ eye: 0.05, hx: 0.42 + 0.05 * Math.sin(t * 2), bx: 0.12, m: 0.1 + 0.06 * Math.sin(t * 2) }),
  rien: (p, t) => ({ eye: blink(t) }),
};
const act = (a, p, t) => ACT[a](clamp(p), t);
const WHO = { hero, chef: chief, voisin: yellow, agent: cops[0], passant: peds[1], passante: peds[7] };
const crowd = (t, a, p = 1) => peds.forEach((c, i) => { const s = i % 2 ? 1 : -1, x = s * (1.3 + (i % 5) * 0.55), z = -i * 2.5 + 3 + (a ? 0 : s * (t * 1.1 % 30)); const q = p * 1.5 - i * 0.05; put(c, x, z, a ? 0 : s > 0 ? 0 : PI, a ? (q > 0 ? act(a, a === 'bailler' ? Math.min(q, 0.55) : q, t + i * 0.13) : { eye: blink(t, i) }) : { ...walkP(t + i, 7, 0.5), eye: blink(t, i) }); });
const near = () => peds.forEach(p => { if (p.position.z > -5) p.visible = false; });
const say = (o, c, dy, u, d = 0.2) => { if (o.bulle && u > d) bubble(o.bulle, c, dy, (u - d) * 6); };
const top = c => (c.isCop ? 3.95 : 3.75); [chief, ...cops].forEach(c => c.isCop = true);

/* ---------- plans réutilisables : (u avancement, t temps, o options, a début) ---------- */
const PLANS = {
  ville: (u, t, o) => { crowd(t, o.a, u); sg.visible = true; sg.position.set(2.6, 0, -4); light(0, -6, 20); const e = ss(0, 1, u); if (o.a) C(-1, lerp(6, 11, e), lerp(7, 10, e), 0.2, 1, -6, 42); else C(lerp(-3.5, -1, e), lerp(17, 10, e), lerp(12, 7, e), 0.6, 1.4, lerp(-9, -5, e), 42); },
  panneau: (u, t, o) => { crowd(t); near(); const g = o.second ? sg2 : sg; g.visible = true; g.position.set(2.6, 0, -4); light(2, -4, 9); const e = back(u * 1.4); C(1.5, 2.6, lerp(4.2, 0.9, e), 2.5, lerp(3.1, 3.3, e), -4); },
  victime: (u, t, o) => { const c = WHO[o.qui || 'voisin'], p = (u - 0.3) / 0.7; put(c, 0, 0, 0.1, p > 0 ? act(o.a || 'rien', p, t) : { mood: 1, eye: blink(t) }); [1, 4, 6].forEach((i, k) => put(peds[i], [-2.3, 2.2, -1][k], -5 - k * 2, 0.3 * (1 - k), p > 0.3 ? { bh: 1, m: 0.25 } : { eye: blink(t, i) })); say(o, c, top(c), u, 0.45); light(0, 0); C(lerp(1, 0.4, u), 2.3, lerp(7.6, 6, u), 0, 1.95, 0); },
  menottes: (u, t, o) => { const k = back(u * 3), c = WHO[o.qui || 'voisin']; put(c, 0, 0, 0, { al: -1.35, ar: -1.35, alz: 0.42, arz: -0.42, cuffs: true, mood: -1, ba: -0.35 }); chain.visible = true; chain.position.set(0, 1.78, 0.68); light(0, 0, 5); C(0.5, lerp(3.9, 3.4, k), lerp(3.4, 2.65, k), 0, 1.72, 0.6, 38); shake(0.03 * (1 - clamp(u * 3)), t); },
  prison: (u, t, o) => { jailOn(); const c = WHO[o.qui || 'voisin']; put(c, 400, 0.6, 0, o.a ? act(o.a, u, t) : { al: -1.6, ar: -1.6, mood: -1, ba: -0.35, bh: 0.4, hx: 0.08 }); say(o, c, top(c), u); C(400.3, 2.1, lerp(7.6, 6.6, u), 400, 2, 0.6); shake(0.06 * (1 - clamp(u * 3)), t); },
  peine: (u, t, o) => { jailOn(); const c = WHO[o.qui || 'voisin']; put(c, 400, 0.6, 0, { al: -1.6, ar: -1.6, m: 0.35, ba: -0.4, bh: 0.9, hz: Math.sin(t * 14) * 0.03 }); C(400.1, 2.6, lerp(4.8, 3.9, u), 400, 2.4, 0.6); },
  reveil: (u, t) => { roomOn(); clock.rotation.z = Math.sin(t * 70) * 0.09; clock.position.y = 1.6 + Math.abs(Math.sin(t * 35)) * 0.05; C(202.5, 1.95, lerp(1.7, 1.1, u), 202.2, 1.6, -1.1); },
  lit: (u, t, o) => { roomOn(); put(hero, 200, -0.75, 0, { al: -0.5, ar: -0.5, ...act(o.a || 'fatigue', u, t), y: 0 }); if (o.bulle) say(o, hero, 3.75, u); else ov.push({ k: 'arrow', s: 'TOI', c: hero, dy: 3.75 }); C(lerp(201.3, 200.7, u), 3, lerp(5.6, 4.5, u), 200, 2.25, -0.75); },
  marche: (u, t, o, a) => { light(0, 0, 12); peds.slice(0, 6).forEach((p, i) => { const s = i % 2 ? 1 : -1; put(p, s * (1.8 + i * 0.25), -4 - i * 2.2 + s * (t - a) * 0.4, s > 0 ? 0 : PI, walkP(t + i, 7, 0.5)); }); const v = o.vite ? 3 : 1.6, z = -2 + (t - a) * v; put(hero, 0, z, 0, { ...walkP(t, o.vite ? 12 : 6, o.vite ? 0.7 : 0.4), ...(o.a ? (({ mood, eye, ba, bh, rire, hz }) => ({ mood, eye, ba, bh, rire, hz }))(act(o.a, u, t)) : {}) }); C(1.2, 1.5, z + 6.2, 0, 1.9, z); },
  gros: (u, t, o) => { light(0, 0, 6); const c = WHO[o.qui || 'hero']; put(c, 0, 0, o.dos ? 2.6 : 0.12, act(o.a || 'rien', u, t)); if (o.colere) { red.intensity = 70 * ss(0, 0.8, u); red.position.set(0.3, 2.6, 2.4); } if (o.bulle) { say(o, c, top(c), u); C(0.4, 2.5, lerp(5.4, 4.8, u), 0, 2.45, 0); } else C(0.15, 2.5, lerp(3.7, 2.8, u), 0, 2.45, 0); },
  action: (u, t, o) => { light(0, 0, 9); const c = WHO[o.qui || 'hero']; put(c, 0, 0, 0, act(o.a, u, t)); const fl = c.isCop ? [cops[2], cops[3]] : [peds[2], peds[5]]; fl.forEach((f, i) => put(f, i ? 2 : -2, -3 - i, i ? -0.3 : 0.3, { bh: 1.1, ba: -0.2, m: 0.3, look: i ? -1 : 1 })); say(o, c, top(c), u); C(0.3, 2.3, lerp(4.4, 6.2, back(u * 2.2)), 0, 2.2, 0); },
  alarme: (u, t) => { siren.visible = true; siren.position.set(0, 0, -3); light(0, -3); alarm(t, 0, 5, -1); C(0.9, 1.5, lerp(2.6, 1.4, u), 0, 3.75, -3); shake(0.02, t); },
  compte: (u, t, o, a) => { light(0, 0); alarm(t, 1.5, 4, 2); const q = t - a, n = Math.min(2, Math.floor(q / 0.5)), f = (q - n * 0.5) / 0.5; put(hero, 0, 0, 0, { ...act('choc', u, t), hy: [0, 0.5, -0.5][n], look: [0, 1, -1][n] }); peds.slice(0, 7).forEach((p, i) => put(p, (i - 3) * 1.05, -4 - (i % 2) * 1.2, 0, { m: 0.3, bh: 1, ar: i % 2 ? -1.5 : 0 })); ov.push({ k: 'num', s: String(3 - n), a: f }); C([0.2, 0.7, -0.6][n], 2.5, 4.5 - n * 0.55 - f * 0.2, 0, 2.35, 0); },
  police: (u, t, o) => { light(0, 0, 11); alarm(t, 0, 5, 3); const r = lerp(5.2, 1.95, ss(0, 0.6, u)); cops.forEach((c, i) => { const g = i * PI / 2 + PI / 4; put(c, Math.sin(g) * r, Math.cos(g) * r, g + PI, { ...(u < 0.6 ? walkP(t, 16, 0.8) : {}), ar: -1.5, ba: 0.35, bh: -0.5, ...(o.a ? act(o.a, u, t + i * 0.1) : {}) }); }); put(hero, 0, 0, u * 0.5, o.hero ? act(o.hero, u, t) : { al: -2.9, ar: -2.9, m: 0.3, bh: 1.2, ba: -0.3, eye: 1.1 }); const g = lerp(-0.3, 0.55, u); C(Math.sin(g) * 6, lerp(11, 7.6, u), Math.cos(g) * 7.5, 0, 1.2, 0, 42); shake(0.03, t); },
  poursuite: (u, t, o, a) => { light(0, -1, 12); const z = (t - a) * (o.vite ? 4 : 0.9), sp = o.vite ? 17 : 6, w = o.vite ? 1 : 0.4; put(hero, 0, z + 1, 0, { ...walkP(t, sp, w), bh: 1, ba: -0.3, m: o.vite ? 0.35 : 0, mood: -1 }); [chief, ...cops].forEach((c, i) => put(c, [0, -1.3, 1.3, -0.7, 0.8][i], z - 1.7 - (i > 0) * 0.9 - (i > 2) * 1.4, 0, { ...walkP(t + i * 0.3, sp, w), bh: -0.7, mood: -1, bx: 0.08 })); C(lerp(2, 1.2, u), 3, z + 7, 0, 1.9, z - 0.4, 42); },
  chefArrive: (u, t) => { light(0, 0); const z = lerp(-6, -0.4, u); [0, 1].forEach(i => put(cops[i], i ? 1.75 : -1.75, -1.5, i ? -0.25 : 0.25, { eye: blink(t, i) })); put(chief, 0, z, 0, { ...walkP(t, 8.7, 0.55), bh: -0.7, mood: -1 }); C(0.5, 0.75, 4.6, 0, 2.0, z * 0.6, 42); shake(0.03 * Math.abs(Math.cos(t * 8.7)) ** 6, t); },
  face: (u, t, o) => { light(0, 0, 6); put(chief, -0.85, 0, PI / 2 - 0.4, { bx: 0.12, ...act(o.chef || 'severe', u, t) }); put(hero, 0.85, 0, -PI / 2 + 0.4, { bx: -0.08, ...act(o.hero || 'tremble', u, t) }); if (o.bulle) say(o, o.parle === 'chef' ? chief : hero, 3.95, u); C(0, 2.5, lerp(7, 6, u), 0, 2.35, 0); },
  agents: (u, t, o) => { light(0, 0, 9); cops.forEach((c, i) => { const p = u * 1.5 - i * 0.12; put(c, 1.5 - i, -i * 1.35, -0.25, { ...(p > 0 ? act(o.a || 'rien', p, t + i * 0.1) : { eye: blink(t, i) }), ...(o.a === 'bailler' ? { al: 0, ar: 0 } : {}) }); }); C(lerp(1.2, 0.6, u), 2.9, 6.6, 0.35, 2.1, -1.6, 42); },
  cellule: (u, t, o) => { jailOn(); const l = o.duo ? [chief, hero] : [chief, hero, cops[0], cops[1], yellow, peds[0], peds[1], peds[2], cops[2], peds[4]]; if (o.sansChef) l[0] = cops[3]; l.forEach((c, i) => { const r = i < 3 ? 0 : i < 6 ? 1 : 2, x = o.duo ? (i ? 0.85 : -0.85) : r === 0 ? [0, -1.35, 1.35][i] : r === 1 ? [-0.75, 0.75, 2.1][i - 3] : (i - 7.5) * 1.3; const e = o.a ? act(o.a, u, t + i * 0.11) : { mood: -1, ba: -0.2, bh: 0.3, eye: blink(t, i * 0.37), al: r ? 0 : -1.5, ar: r ? 0 : -1.5, hz: Math.sin(t * 5 + i) * 0.05 }; put(c, 400 + x, 0.4 - r * 1.05, 0, { ...e, y: (e.y || 0) + r * 0.32 }); }); if (o.bulle) say(o, chief, 3.95, u); C(400.2, 2.4, lerp(7.2, 8.6, back(u * 2)), 400, 2.2, 0, 42); shake(0.06 * (1 - clamp(u * 4)), t); },
  dodo: (u, t) => { sleep(t, 0); C(lerp(400.2, 399.8, u), 2.1, lerp(3.6, 2.4, u), lerp(399.9, 399.6, u), 1.5, -1.9); },
  sursaut: (u, t) => { sleep(t, 1); C(399.5, 1.7, lerp(2.2, 1.1, back(u * 2.5)), 399.4, 1.45, -1.9); shake(0.03 * (1 - u), t); },
  chefPrison: (u, t, o) => { jailOn(); bars.visible = false; put(chief, 400, -1, 0, act(o.a || 'severe', u, t)); say(o, chief, 3.95, u); C(400.2, 2.3, lerp(o.bulle ? 4.6 : 3.4, o.bulle ? 4 : 2.6, u), 400, 2.4, -1); },
};
/* ---------- nouveaux personnages ---------- */
const PERSOS = {
  maire: { shirt: '#3b3f4a', pants: '#2b2e37', hair: '#c9ced6', brow: '#aab0ba', style: 0, chapeau: 'haut', moustache: '#c9ced6', echarpe: true },
  mamie: { shirt: '#a678c9', pants: '#a678c9', hair: '#dfe3ea', brow: '#b9bec8', chignon: true, lunettes: true, robe: true, taille: 0.88 },
  prof: { shirt: '#4f8a7b', pants: '#6b5242', hair: '#8a4b2a', style: 2, lunettes: true },
  caissiere: { shirt: '#f3f0e6', pants: '#54606c', hair: '#2d2320', chignon: true, tablier: '#2f8f5b', skin: '#b57a50' },
  controleur: { shirt: '#6d7a88', pants: '#3d464f', hair: '#7a4a2a', casquette: '#4c5966', moustache: '#7a4a2a' },
  sauveteur: { shirt: '#e4392f', pants: '#f6bd27', hair: '#e8c25a', brow: '#a87a2c', style: 1, soleil: true, skin: '#d99a68', manches: '#d99a68' },
  livreur: { shirt: '#f28a2e', pants: '#39424c', hair: '#3a2a20', casquette: '#f28a2e', sac: true },
  timide: { shirt: '#9fb3a5', pants: '#6f7f88', hair: '#8a6a4a', style: 0, lunettes: true, taille: 0.94 },
  inconnue: { shirt: '#4bb0a8', pants: '#33506b', hair: '#b8452f', style: 2, shoes: '#ff6fae' },
  roi: { shirt: '#6f5bd0', pants: '#4a3c94', hair: '#c98a3a', style: 0, chapeau: 'couronne', taille: 0.62 },
  maitresse: { shirt: '#ff9ec2', pants: '#8a6fd0', hair: '#3a2320', style: 2, taille: 0.62, skin: '#b57a50' },
  enfant: { shirt: '#8fd0a5', pants: '#56789a', hair: '#d19a45', style: 1, taille: 0.62 },
  enfant2: { shirt: '#f7cf6a', pants: '#8a6f63', hair: '#2d2320', style: 2, taille: 0.6, skin: '#a86f4a' },
  bottes: { shirt: '#6f9fd0', pants: '#54606c', hair: '#6b3f24', style: 0, shoes: '#ffd23c', barbe: '#6b3f24' },
  baskets: { shirt: '#c5a3e6', pants: '#33506b', hair: '#1f1a18', style: 1, shoes: '#ff3b2f', skin: '#a86f4a' },
  cravate: { shirt: '#f4f1ea', pants: '#4a5260', hair: '#4a2c1c', style: 0, cravate: '#e4392f', lunettes: true },
  bonnet: { shirt: '#76b588', pants: '#6b7396', hair: '#a5532c', chapeau: 'bonnet', style: 2 },
  paille: { shirt: '#fbe3a2', pants: '#8dbcf0', hair: '#5b3220', chapeau: 'paille', skin: '#e2a87c', style: 0 },
};
const besoin = new Set(JSON.stringify(TL.plans).match(/"q": ?"(\w+)"/g)?.map(s => s.match(/: ?"(\w+)"/)[1]) || []);
for (const k in PERSOS) if (besoin.has(k)) { WHO[k] = person(PERSOS[k]); all.push(WHO[k]); }
const EXTRAS = TL.figurants === 'livreurs' ? Array.from({ length: 10 }, (_, i) => { const p = person({ ...PERSOS.livreur, skin: ['#f0c49b', '#a86f4a', '#d99a68', '#8f5a3a'][i % 4], taille: 0.9 + (i % 3) * 0.08 }); all.push(p); return p; }) : TL.figurants ? ['cravate', 'bonnet', 'paille', 'bottes', 'baskets', 'mamie', 'inconnue', 'timide', 'prof', 'caissiere'].map((k, i) => { const p = person({ ...PERSOS[k], shirt: cols[(i * 3 + TL.figurants) % 10], ...(k === 'mamie' ? { pants: cols[(i * 3 + TL.figurants) % 10] } : {}) }); all.push(p); return p; }) : [];

/* ---------- objets à lire en gros plan ---------- */
const cartes = {}; function carte(type, txt) {
  const id = type + txt; if (cartes[id]) return cartes[id]; const g = new THREE.Group(); S.add(g); const tel = type === 'telephone';
  box(1.7, tel ? 3 : 2.3, tel ? 0.16 : 0.03, tel ? '#20242c' : '#fffaf0', g, 0, 0, 0, tel ? 0.075 : 0.012);
  const m = plan1(1.52, tel ? 2.7 : 2.14, new THREE.MeshBasicMaterial({ map: tex(608, tel ? 1080 : 856, (c, a, b) => {
    c.fillStyle = tel ? '#dfe9f3' : '#fffaf0'; c.fillRect(0, 0, a, b); c.textAlign = 'center'; c.textBaseline = 'middle';
    const l = txt.split('|'); if (tel) { c.fillStyle = '#8b98a8'; c.font = '46px Titre'; c.fillText('Inconnu', a / 2, 110); l.forEach((s, i) => { c.font = '62px Titre'; const w1 = c.measureText(s).width + 80; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(40, 230 + i * 190, w1, 140, 50); c.fill(); c.fillStyle = '#17120f'; c.fillText(s, 40 + w1 / 2, 304 + i * 190); }); }
    else { c.strokeStyle = '#d8242b'; c.lineWidth = 12; c.strokeRect(30, 30, a - 60, b - 60); l.forEach((s, i) => { let z = i ? 60 : 104; do { z -= 2; c.font = `${z}px Titre`; } while (c.measureText(s).width > a - 130); c.fillStyle = i ? '#17120f' : '#d8242b'; c.fillText(s, a / 2, 190 + i * 160); }); }
  }) }), g, 0, 0, tel ? 0.085 : 0.02); m.receiveShadow = false; return cartes[id] = g;
}

/* ---------- mise en scène libre ---------- */
const CAMS = {
  face: (u, d) => [lerp(0.7, 0.2, u), 2.3, lerp(d + 0.8, d, u)], gros: (u, d) => [0.2, 2.55, lerp(3.6, 2.9, u)], profil: (u, d) => [lerp(d * 0.86, d * 0.74, u), 2.2, d * 0.62],
  plongee: (u, d) => [lerp(-1.4, 0.8, u), lerp(d * 1.15, d, u), d * 0.75], contre: (u, d) => [0.6, 0.45, lerp(d * 0.85, d * 0.7, u)], orbite: (u, d) => { const a = lerp(-0.75, 0.6, u); return [Math.sin(a) * d, 2.5, Math.cos(a) * d]; },
  recul: (u, d) => [0.3, lerp(2.4, 3.4, ss(0, 1, u)), lerp(3, d, ss(0, 1, u))], avance: (u, d) => [0.2, 2.5, lerp(d, 3.4, ss(0, 1, u))], epaule: (u, d) => [lerp(1.5, 1.25, u), 3.15, lerp(4.7, 4.3, u)],
  travelling: (u, d) => [lerp(-1.8, 1.8, u), 2.3, d], pieds: (u, d) => [lerp(-1.3, 1.3, u), 0.75, d * 0.62], haut: (u, d) => [0.01, d * 1.4, 2],
};
const FORMES = { fond: (i, n) => [(i - (n - 1) / 2) * 1.25, -2.6 - (i % 2) * 1.3, 0], rang: (i, n) => [((i % 4) - 1.5) * 2, i < 4 ? 0.6 : 3.4, 0], cercle: (i, n) => { const a = (i / n) * PI * 2 + 0.4; return [Math.sin(a) * 2.7, Math.cos(a) * 2.7, a + PI]; }, file: (i, n) => [(i % 2) * 0.5 - 0.25, -1.6 - i * 1.5, 0], bancs: (i, n) => { const s = i % 2 ? 1 : -1; return [s * 2.35, -3.5 + Math.floor(i / 2) * 1.9, -s * PI / 2]; }, public: (i, n) => [((i % 4) - 1.5) * 1.3, 1.2 + Math.floor(i / 4) * 1.5, PI], partout: (i, n) => [((i * 7) % 5 - 2) * 1.5, -1 - ((i * 3) % 6) * 1.6, ((i * 5) % 7 - 3) * 0.25] };
let ouvert = 0, merBas = 0;
Object.assign(PLANS, {
  scene: (u, t, o, a) => {
    const l = o.lieu || 'ville', X0 = LIEUX[l], d = o.d || 6, v = o.vers || [0, 1.95, 0], r = o.large ? 18 : 8.5;
    if (l === 'cellule') { jailOn(); bars.visible = !!o.barreaux; } light(X0 + v[0], v[2], r, l === 'metro' || l === 'magasin' ? 2.2 : 7, 12, l === 'plage' ? 5 : 8);
    if (o.foule) { const f = o.foule, src = EXTRAS.length ? [...EXTRAS, ...peds] : peds, n = f.n || 6; for (let i = 0; i < n; i++) { const [x, z, ry] = FORMES[f.forme || 'fond'](i, n), p = u * 1.4 - i * 0.04; put(src[(i + (f.debut || 0)) % src.length], X0 + x + (f.x || 0), z + (f.z || 0), ry, f.marche ? { ...walkP(t + i, 7, 0.45), eye: blink(t, i) } : p > 0 ? act(f.a || 'rien', p, t + i * 0.21) : { eye: blink(t, i) }); } }
    for (const q of o.qui || []) { const c = WHO[q.q], [x, z, ry = 0, y = 0] = q.p || [0, 0, 0], e = q.va ? ss(0, 0.95, u) : 0; const x1 = q.va ? lerp(x, q.va[0], e) : x, z1 = q.va ? lerp(z, q.va[1], e) : z; const s = { ...(q.va ? walkP(t, q.vite ? 15 : 8, q.vite ? 0.9 : 0.5) : {}), ...(q.a ? act(q.a, u, t) : q.va ? {} : { eye: blink(t) }), ...(q.pose || {}) }; put(c, X0 + x1, z1, ry, { ...s, y: (s.y || 0) + y }); if (q.bulle && u > 0.15) bubble(q.bulle, c, (3.7 + (c.haut || 0)) * (c.k || 1) + y, (u - 0.15) * 7); if (q.nom) ov.push({ k: 'arrow', s: q.nom, c, dy: (3.75 + (c.haut || 0)) * (c.k || 1) + y }); }
    if (o.panneau) { sg.visible = true; sg.position.set(X0 + o.panneau[0], 0, o.panneau[1]); } if (o.ballon) { ballon.visible = true; const b = o.ballon; ballon.position.set(X0 + b[0], b[1] + (b[1] < 0.3 ? Math.sin(t * 2.4) * 0.06 : 0), b[2]); ballon.rotation.set(t * 0.4, t * 0.3, 0); }
    if (o.socle) { socle.visible = true; socle.position.set(X0, 0, 0); }
    if (o.cle) { cle.visible = true; cle.position.set(X0 + o.cle[0], o.cle[1], o.cle[2]); cle.rotation.set(0, Math.sin(t * 2) * 0.3, 0.15); }
    if (o.lampe) { lampe.visible = true; lampe.position.set(X0 + o.lampe[0], o.lampe[1], o.lampe[2]); red.color.set('#ffd08a'); red.intensity = 26 + Math.sin(t * 13) * 2; red.position.set(X0 + o.lampe[0], o.lampe[1] + 0.3, o.lampe[2] + 0.7); }
    if (o.pigeon) { pigeon.visible = true; pigeon.position.set(X0 + o.pigeon[0], o.pigeon[1], o.pigeon[2]); const k = Math.floor(t * 1.6); tp.rotation.set(Math.abs(Math.sin(t * 5)) * 0.12, [0, 0.6, -0.5, 0.2][k % 4], [0, 0.25, 0, -0.2][k % 4]); }
    if (o.caisse) { caisse.visible = true; caisse.position.set(o.caisse[0], 0, o.caisse[1]); }
    if (o.tableau) craie(o.tableau).visible = true; else if (l === 'classe') craie('MATHS').visible = true;
    if (o.porte) ouvert = lerp(o.porte[0], o.porte[1], ss(0, 0.6, u)); if (o.mer) merBas = lerp(o.mer[0], o.mer[1], ss(0, 0.8, u));
    if (o.rouge1) { red.intensity = 22 * ss(0, 0.8, u); red.position.set(X0 + 0.3, 2.6, 2.4); } if (o.alarme) alarm(t, X0, 4.5, 1);
    const c = CAMS[o.cam || 'face'](clamp(u), d); C(X0 + v[0] + c[0], c[1] + (v[1] - 1.95), v[2] + c[2], X0 + v[0], o.cam === 'pieds' ? 0.35 : o.cam === 'gros' ? v[1] + 0.5 : v[1], v[2], o.fov || 40);
    if (o.penche) cam.rotateZ(o.penche); if (o.secousse) shake(0.05 * (1 - clamp(u * 1.5)), t);
  },
  objet: (u, t, o) => { const l = o.lieu || 'ville', X0 = LIEUX[l], g = carte(o.objet, o.texte); light(X0, 0); g.visible = true; g.position.set(X0, 2.6 + Math.sin(t * 2) * 0.03, 1); g.rotation.set(-0.08, lerp(0.35, -0.08, back(u * 2)), (o.objet === 'telephone' ? Math.sin(t * 60) * 0.02 * (1 - clamp(u * 1.6)) : 0) + 0.03); C(X0, 2.6, lerp(6.2, 5.5, u), X0, 2.35, 1); },
});
const shots = TL.plans.map(p => [p.t, (u, t) => { if (p.tag) tag(p.tag, p.rouge ? '#d8242b' : '#17120f'); ambianceDefaut(); ouvert = merBas = 0; ballon.visible = caisse.visible = pigeon.visible = socle.visible = cle.visible = lampe.visible = false; red.color.copy(redBase); Object.values(cartes).forEach(c => c.visible = false); Object.values(tableau).forEach(c => c.visible = false);
  PLANS[p.plan](u, t, p, p.t); ambiance(p.lieu || 'ville', p.nuit, t); porte.rotation.y = -1.9 * ouvert; mer.position.y = -3.2 * merBas; ecume.forEach((e, i) => { e.position.z = -8.6 - i * 3.6 + Math.sin(t * 1.3 + i) * 0.7; }); defil.forEach((e, i) => { e.position.z = ((Math.floor(i / 2) * 4 + t * (p.arret ? 0 : 16)) % 24) - 10; e.visible = !p.arret; }); }]);
window.PLANS = Object.keys(PLANS); window.ACTIONS = Object.keys(ACT);
function sleep(t, wake) {
  jailOn(); bars.visible = false; put(hero, 400, -2.1, 0, { hideL: true, eye: wake ? 1.25 : 0.06, m: wake ? 0.4 : 0.12 + 0.1 * Math.sin(t * 4), bh: wake ? 1.3 : 0, ba: wake ? -0.35 : 0, mood: 1 });
  // allongé sur le banc, visage vers la caméra
  hero.rotation.set(0, 0, PI / 2); hero.position.set(401.85, 1.38 + (wake ? 0 : 0.015 * Math.sin(t * 4)), -1.95);
  if (!wake) for (let i = 0; i < 3; i++) { const q = ((t * 0.7 + i / 3) % 1); ov.push({ k: 'z', q, i }); }
}
function jailOn() { S.background.set('#9aa6b2'); hemi.intensity = 1.7; light(400, 0, 9, 5, 12, 9); }
function roomOn() { light(200, 0, 7, 5, 11, 9); }
function alarm(t, x, y, z) { const f = 0.5 + 0.5 * Math.sin(t * 13); red.intensity = 90 * f; red.position.set(x, y, z + 1.5); bulb.material.emissiveIntensity = 0.5 + 3 * f; ov.push({ k: 'red', a: 0.3 * f }); }

/* ---------- 2D ---------- */
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; if (!ECO) document.body.append(cv); const X = cv.getContext('2d', { willReadFrequently: ECO }); window.TOILE = cv;
const proj = (o, dy) => { const v = new THREE.Vector3(o.position.x, o.position.y + dy, o.position.z).project(cam); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; };
const F = s => `${s}px Titre, Arial, sans-serif`;
const words = TL.lines.flatMap(l => l.words);
function overlay(t, t0) {
  X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
  for (const o of ov) {
    X.save();
    if (o.k === 'red') { const g = X.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1150); g.addColorStop(0, 'rgba(255,20,10,0)'); g.addColorStop(1, `rgba(255,20,10,${o.a * 1.6})`); X.fillStyle = g; X.fillRect(0, 0, W, H); }
    if (o.k === 'tag') { const s = back((t - t0) * 6 + 0.3); X.font = F(56); const tw = X.measureText(o.s).width + 64; X.translate(80 + tw / 2, 225); X.scale(s, s); X.rotate(-0.03); X.fillStyle = o.c; X.strokeStyle = '#fff'; X.lineWidth = 8; X.beginPath(); X.roundRect(-tw / 2, -50, tw, 100, 20); X.fill(); X.stroke(); X.fillStyle = o.f; X.fillText(o.s, 0, 4); }
    if (o.k === 'bub') { let [x, y] = proj(o.c, o.dy); X.font = F(84); const tw = X.measureText(o.s).width + 90; const bx = clamp(x, tw / 2 + 40, W - tw / 2 - 40), by = clamp(y - 60, 420, 900); X.translate(bx, by); const s = back(o.a); X.scale(s, s); X.rotate(Math.sin(t * 25) * 0.012); X.fillStyle = '#fff'; X.strokeStyle = '#17120f'; X.lineWidth = 9; X.beginPath(); X.roundRect(-tw / 2, -85, tw, 170, 70); X.stroke(); X.fill(); X.beginPath(); X.moveTo(-30, 80); X.lineTo(x - bx + 5, 145); X.lineTo(45, 80); X.fill(); X.stroke(); X.fillRect(-32, 66, 80, 16); X.fillStyle = '#17120f'; X.fillText(o.s, 0, 5); }
    if (o.k === 'arrow') { const [x, y] = proj(o.c, o.dy); X.translate(x, y - 40 + Math.sin(t * 9) * 12); X.font = F(76); X.lineWidth = 18; X.strokeStyle = '#17120f'; X.fillStyle = '#ffd22e'; X.strokeText(o.s, 0, -70); X.fillText(o.s, 0, -70); X.beginPath(); X.moveTo(-36, -18); X.lineTo(36, -18); X.lineTo(0, 34); X.closePath(); X.stroke(); X.fill(); }
    if (o.k === 'num') { X.translate(W / 2, 400); const s = lerp(1.6, 1, back(o.a * 4)); X.scale(s, s); X.font = F(330); X.lineWidth = 46; X.strokeStyle = '#17120f'; X.fillStyle = '#ffd22e'; X.strokeText(o.s, 0, 0); X.fillText(o.s, 0, 0); }
    if (o.k === 'z') { X.globalAlpha = Math.sin(PI * o.q); X.translate(560 + o.q * 230 + Math.sin(o.q * 9) * 25, 760 - o.q * 420); X.font = F(80 + o.q * 90); X.lineWidth = 16; X.strokeStyle = '#17120f'; X.fillStyle = '#fff'; X.strokeText('Z', 0, 0); X.fillText('Z', 0, 0); }
    X.restore();
  }
  let i = -1; words.forEach((q, k) => { if (q[1] <= t + 0.03) i = k; });
  if (i >= 0) { const q = words[i], n = words[i + 1]; if (t < Math.min(n ? n[1] : 99, q[1] + q[2] + 0.3)) { X.save(); X.translate(W / 2, 1290); const s = lerp(0.8, 1, back((t - q[1] + 0.05) * 9)); X.scale(s, s); X.font = F(104); X.lineWidth = 24; X.strokeStyle = '#100c0a'; X.strokeText(q[0], 0, 0); X.fillStyle = '#fff'; X.fillText(q[0], 0, 0); X.restore(); } }
}

window.DUR = TL.dur; window.STARTS = shots.map(s => s[0]);
window.draw = t => {
  let k = 0; shots.forEach((s, i) => { if (t >= s[0]) k = i; }); const a = shots[k][0], b = shots[k + 1]?.[0] ?? TL.dur;
  all.forEach(c => c.visible = false); sg.visible = sg2.visible = siren.visible = chain.visible = false; bars.visible = true; red.intensity = 0; hemi.intensity = 1.5; S.background.set('#bfe0ee'); ov = [];
  shots[k][1]((t - a) / (b - a), t); R.render(S, cam); X.drawImage(R.domElement, 0, 0, W, H); overlay(t, a);
};
window.frame = async (t, url) => { draw(t); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.94)); await fetch(url, { method: 'POST', body: b }); };
window.READY = true;
