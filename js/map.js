// 3D relief map. Exposes window.Atlas = { show, setBoth, zoom, reset, marker }
{
const D = window.AJK, I = window.INFO, T = window.TERRAIN;
const view = document.getElementById('view'), cv = document.getElementById('gl'), lab = document.getElementById('labels');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EX = 1.75;                      // vertical exaggeration
const Y = m => m / 10000 * EX;        // metres to scene units (1 unit = 10 km)
const BASE = -0.25, GAP = 0.4;       // slab depth, gap between the two sides
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const V = (x, m, y) => new THREE.Vector3(x / 10, Y(m), -y / 10);

const api = window.Atlas = { on: {}, ok: false, show() {}, setBoth() {}, zoom() {}, reset() {}, marker() {}, hover() {} };
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) {
  const l = document.getElementById('load'); l.hidden = false; l.textContent = 'This browser cannot draw the 3D map. The lists below still work.';
}
if (gl) {
api.ok = true;
gl.outputEncoding = THREE.sRGBEncoding;
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
const ctl = new THREE.OrbitControls(cam, cv);
cv.style.touchAction = 'pan-y';
Object.assign(ctl, { enableDamping: true, dampingFactor: .08, minDistance: 3, maxDistance: 90, maxPolarAngle: 1.25, enablePan: false, rotateSpeed: .6 });
// Plain wheel scrolls the page; Ctrl + wheel or pinch zooms the map.
view.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopPropagation(); }, true);
scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x6d7a68, .78));
const sun = new THREE.DirectionalLight(0xfff3dc, .62); sun.position.set(-8, 11, -5); scene.add(sun);

const mats = [];
const loader = new THREE.TextureLoader();
const tex = s => { const t = loader.load(s); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const img = { a: tex(T.img.a), j: tex(T.img.j) };

// ---- meshes
function build(key, box, map) {
  const m = T.mesh[key], q = new Int16Array(bytes(m.p)), ix = new Uint16Array(bytes(m.i)), n = m.n;
  const p = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = q[i * 3] / 100, y = q[i * 3 + 1] / 100;
    p[i * 3] = x / 10; p[i * 3 + 1] = Y(q[i * 3 + 2]); p[i * 3 + 2] = -y / 10;
    uv[i * 2] = (x - box[0]) / (box[1] - box[0]); uv[i * 2 + 1] = (y - box[2]) / (box[3] - box[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map }); mat.emissive.set(0xf9a01b); mat.emissiveIntensity = 0;
  const mesh = new THREE.Mesh(g, mat);
  // edges used once are the outline
  const seen = new Map();
  for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = ix[i + e], b = ix[i + (e + 1) % 3], k = a < b ? a * 65536 + b : b * 65536 + a;
    seen.has(k) ? seen.set(k, null) : seen.set(k, [a, b]);
  }
  const edge = [...seen.values()].filter(Boolean);
  const wp = [], wc = [], top = new THREE.Color(map === img.j ? 0x9d8f7c : 0xb98046).convertSRGBToLinear(), bot = new THREE.Color(map === img.j ? 0x3d352c : 0x4a2c16).convertSRGBToLinear();
  for (const [a, b] of edge) {
    const A = [p[a * 3], p[a * 3 + 1], p[a * 3 + 2]], B = [p[b * 3], p[b * 3 + 1], p[b * 3 + 2]];
    wp.push(...A, A[0], BASE, A[2], ...B, ...B, A[0], BASE, A[2], B[0], BASE, B[2]);
    for (const c of [top, bot, top, top, bot, bot]) wc.push(c.r, c.g, c.b);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3)); wg.computeVertexNormals();
  const wm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mesh.add(new THREE.Mesh(wg, wm));
  g.computeBoundingBox();
  mesh.userData = { key, edge, q, mat, wm };
  return mesh;
}
function fat(pts, color, w, o = {}) {
  const g = new THREE.LineSegmentsGeometry(); g.setPositions(pts);
  const m = new THREE.LineMaterial(Object.assign({ color, linewidth: w, transparent: true }, o)); mats.push(m);
  const l = new THREE.LineSegments2(g, m); if (o.dashed) l.computeLineDistances();
  l.raycast = () => {}; return l;
}
// drop tiny stray pieces left where two neighbouring outlines do not match exactly
function tidy(a) {
  const up = {}, len = {}, id = i => a[i].toFixed(3) + ',' + a[i + 2].toFixed(3), root = k => { while (up[k] !== undefined && up[k] !== k) k = up[k]; return k; };
  for (let i = 0; i < a.length; i += 6) { const p = root(id(i)), q = root(id(i + 3)); up[p] = p; up[q] = p; }
  for (let i = 0; i < a.length; i += 6) { const k = root(id(i)); len[k] = (len[k] || 0) + Math.hypot(a[i] - a[i + 3], a[i + 2] - a[i + 5]); }
  const o = []; for (let i = 0; i < a.length; i += 6) if (len[root(id(i))] > .6) o.push(...a.slice(i, i + 6)); return o;
}
const dist = {}, teh = {}, solid = [];
for (const k of [...Object.keys(I.districts), '_jk']) { const g = new THREE.Group(); g.userData = { y: 0, ty: 0 }; dist[k] = g; scene.add(g); }
for (const k in D.DO) { const J = D.DO[k] === '_jk', m = build(k, J ? D.box.j : D.box.a, J ? img.j : img.a); teh[k] = m; dist[D.DO[k]].add(m); solid.push(m); Object.assign(m.userData, { d: D.DO[k], y: 0, ty: 0, dim: 1, tdim: 1, glow: 0, tglow: 0 }); }
for (const d in dist) {
  const own = {}, L = .012;
  for (const k in teh) if (D.DO[k] === d) for (const [a, b] of teh[k].userData.edge) {
    const q = teh[k].userData.q, s = i => q[i * 3] + ',' + q[i * 3 + 1], key = [s(a), s(b)].sort().join('|');
    (own[key] = own[key] || { t: [], p: [a, b].flatMap(i => [q[i * 3] / 1000, Y(q[i * 3 + 2]) + L, -q[i * 3 + 1] / 1000]) }).t.push(k);
  }
  const out = [], inn = [], est = [];
  for (const e of Object.values(own)) (e.t.length < 2 ? out : e.t.every(k => D.approx.includes(k)) ? est : inn).push(...e.p);
  dist[d].add(fat(tidy(out), 0xffffff, d === '_jk' ? 1.4 : 2.2));
  const g = dist[d].userData.inner = new THREE.Group();
  if (inn.length) g.add(fat(inn, 0xffffff, 1.3, { opacity: .85 }));
  if (est.length) g.add(fat(est, 0xffffff, 1.5, { dashed: true, dashSize: .09, gapSize: .07 }));
  g.visible = d === '_jk'; dist[d].add(g);
}
const jk = dist._jk; jk.position.x = GAP;
const strip = L => { const o = []; for (const s of L) { const a = new Int16Array(bytes(s)); for (let i = 3; i < a.length; i += 3) for (const j of [i - 3, i]) o.push(a[j] / 1000, Y(a[j + 2]) + .05, -a[j + 1] / 1000); } return o; };
const loc = strip(T.lines.loc);
const locG = new THREE.Group(); locG.add(fat(loc, 0xf9a01b, 8, { opacity: .28, depthWrite: false }), fat(loc, 0xffb02e, 3)); scene.add(locG);

// ---- soft shadows
function shade(src, b) { const g = new THREE.PlaneGeometry((b[1] - b[0] + 60) / 10, (b[3] - b[2] + 60) / 10), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: loader.load(src), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((b[0] + b[1]) / 20 + .4, BASE - .55, -(b[2] + b[3]) / 20 + .5); m.raycast = () => {}; return m; }
scene.add(shade(T.img.sa, D.box.a)); jk.add(shade(T.img.sj, D.box.j));

// ---- the flag, flying over Muzaffarabad
const flag = new THREE.Group(); {
  const c = document.createElement('canvas'); c.width = 648; c.height = 432; const x = c.getContext('2d'); x.scale(2, 2);
  x.fillStyle = '#01411c'; x.fillRect(0, 0, 324, 216); x.fillStyle = '#f9a01b'; x.fillRect(0, 0, 162, 81); x.fillStyle = '#fff';
  for (const y of [96, 126, 156, 186]) x.fillRect(0, y, 324, 15);
  x.save(); const s = document.querySelectorAll('#flag path'); x.fill(new Path2D(s[3].getAttribute('d'))); x.translate(264.3, 34); x.rotate(20 * Math.PI / 180); x.translate(-264.3, -34); x.fill(new Path2D(s[4].getAttribute('d'))); x.restore();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const g = new THREE.PlaneGeometry(2.1, 1.4, 28, 8); g.translate(1.05, 0, 0);
  const cloth = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 })); cloth.position.y = 2.75;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 3.6, 10), new THREE.MeshLambertMaterial({ color: 0xf4f4ee })); pole.position.y = 1.7;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.08, 14, 10), new THREE.MeshLambertMaterial({ color: 0xf9a01b })); knob.position.y = 3.55;
  flag.add(pole, cloth, knob); flag.position.copy(V(-48.9, 700, 52.1)); flag.userData = { g, base: g.attributes.position.array.slice() };
  flag.traverse(o => o.raycast = () => {}); dist.muzaffarabad.add(flag);
}
function wave(t) { const { g, base } = flag.userData, p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const x = base[i]; p[i + 2] = Math.sin(x * 3.4 - t * 3.6 + base[i + 1] * .6) * .11 * x; p[i + 1] = base[i + 1] + Math.sin(x * 2 - t * 2.2) * .03 * x; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }

// ---- village dots
let dots = null;
const height = (k, x, y) => { const q = teh[k].userData.q; let b = 1e9, h = 0; for (let i = 0; i < q.length; i += 3) { const d = (q[i] / 100 - x) ** 2 + (q[i + 1] / 100 - y) ** 2; if (d < b) { b = d; h = q[i + 2]; } } return h; };

// ---- labels
let labels = [];
function add(html, pos, cls, prio, o = {}) { const e = document.createElement(o.click ? 'button' : 'div'); e.className = 'lb ' + cls; e.innerHTML = html; if (o.click) e.onclick = o.click; lab.append(e); const l = Object.assign({ e, pos, prio, a: .5 }, o); labels.push(l); return l; }
const rise = k => () => dist[D.DO[k]].userData.y;
const off = k => D.DO[k] === '_jk' ? GAP : 0;
const VX = (x, m, y, k) => { const v = V(x, m, y); v.x += off(k); return v; };
const nameOf = k => I.tehsils[k] ? I.tehsils[k][0] : k[2].toUpperCase() + k.slice(3);
api.nameOf = nameOf;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dc = {}; for (const d in dist) { const b = new THREE.Box3(); for (const k in teh) if (D.DO[k] === d) b.union(teh[k].geometry.boundingBox); dc[d] = b; }
const spot = { neelum: [18, 88, 3000], muzaffarabad: [-40, 42, 900], jhelum: [-15, 26, 1800], bagh: [-30, 9, 1600], haveli: [9, 4, 2200], poonch: [-17, -6, 1700], sudhnoti: [-27, -24, 1100], kotli: [-3, -43, 900], mirpur: [-26, -74, 500], bhimber: [8, -96, 600] };
const st = { d: null, t: null, po: null, both: true, hover: null };
function relabel() {
  lab.textContent = ''; labels = [];
  if (st.both && !st.d) {
    add('Jammu &amp; Kashmir<small>administered by India</small>', V(0, 2600, 2).setX((innerWidth > 820 ? 10.8 : 7.6) + GAP), 'big jk', 5);
    if (innerWidth > 820) { add('Srinagar', V(0, 1700, 21).setX(7.4 + GAP), 'jk', 2); add('Jammu', V(0, 500, -129).setX(8 + GAP), 'jk', 2); }
  }
  if (!st.d) {
    for (const d in spot) add(I.districts[d].n, V(spot[d][0], spot[d][2], spot[d][1]), 'big d-' + d, 9, { up: () => dist[d].userData.y });
    add('Line of Control', V(29, 1300, -46).setX(st.both ? 3.5 : 2.5), 'loc', 3, { a: 0 });
  } else if (!st.t) {
    for (const k in teh) if (D.DO[k] === st.d) { const c = D.info[k].c; add(esc(nameOf(k)), VX(c[0], height(k, ...c), c[1], k), 'big t-' + k, 9, { up: rise(k) }); }
  } else D.po.forEach((p, i) => {
    if (p[5] !== st.t) return;
    const s = st.po && st.po.i === i;
    add(`<i></i><span>${esc(p[1])}${api.shut && api.shut(p) ? ' (Closed)' : ''} <span class="num">${String(p[0]).padStart(5, '0')}</span></span>`, VX(p[2], p[4], p[3], p[5]), 'pin k' + p[7] + (api.shut && api.shut(p) ? ' off2' : '') + (s ? ' on' : ''), s ? 20 : 10 - p[7], { up: rise(p[5]), click: () => api.on.po && api.on.po(i), pin: 1, a: 0 });
  });
  if (st.po && st.po.vil) add(`<i></i><span>${esc(st.po.vil[0])}</span>`, VX(st.po.vil[1], height(st.t, st.po.vil[1], st.po.vil[2]), st.po.vil[2], st.t), 'pin vil on', 30, { up: rise(st.t), pin: 1, a: 0 });
}
const tmp = new THREE.Vector3();
let W = 1, H = 1;
function place() {
  const used = [];
  for (const l of labels.slice().sort((a, b) => b.prio - a.prio)) {
    tmp.copy(l.pos); if (l.up) tmp.y += l.up(); tmp.project(cam);
    if (!l.w) { l.e.classList.remove('mini'); l.w = l.e.offsetWidth; l.h = l.e.offsetHeight; } const w = l.w, h = l.h;
    const x = (tmp.x + 1) / 2 * W - w * l.a - (l.pin ? 11 : 0), y = (1 - tmp.y) / 2 * H - h / 2;
    let off = tmp.z > 1 || x < -w || x > W || y < 0 || y > H - h;
    let mini = false;
    if (!off && l.prio < 20) { const hit = used.some(u => x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] - 2 && y + h > u[1] + 2); if (l.pin) mini = hit; else off = hit; }
    if (!off) used.push(mini ? [x + 5, y + 5, 12, h - 10] : [x, y, w, h]);
    if (l.pin) l.e.classList.toggle('mini', mini);
    l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; l.e.classList.toggle('off', off); l.e.style.visibility = off ? 'hidden' : '';
  }
}

// ---- camera
let fly = null;
const free = () => innerWidth > 820 ? { l: Math.min(400, innerWidth * .36) + 44, r: 60, t: 30, b: 30 } : { l: 10, r: 10, t: 62, b: 20 };
function goal(box, pol, az, pad = 1) {
  const c = box.getCenter(new THREE.Vector3()), f = free();
  const dir = new THREE.Vector3().setFromSphericalCoords(1, pol, az), right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = dir.clone().cross(right);
  const t = Math.tan(cam.fov * Math.PI / 360), ax = t * W / H * (W - f.l - f.r) / W, ay = t * (H - f.t - f.b) / H;
  let d = 0;
  for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c); d = Math.max(d, v.dot(dir) + Math.max(Math.abs(v.dot(right)) / ax, Math.abs(v.dot(up)) / ay)); }
  d *= pad; return { target: c, pos: c.clone().addScaledVector(dir, d) };
}
function go(g, ms = 1300) {
  if (still) ms = 0;
  const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), e = new THREE.Spherical().setFromVector3(g.pos.clone().sub(g.target));
  let da = e.theta - s.theta; da -= Math.round(da / 6.28318) * 6.28318;
  fly = { t0: performance.now(), ms, s, e, da, a: ctl.target.clone(), b: g.target };
}
const AJ = new THREE.Box3(); for (const d in dc) if (d !== '_jk') AJ.union(dc[d]);
function frame(ms) {
  let g;
  if (st.t) { const b = teh[st.t].geometry.boundingBox.clone().translate(new THREE.Vector3(off(st.t), 0, 0)); if (st.po) { const p = st.po.vil ? VX(st.po.vil[1], 1000, st.po.vil[2], st.t) : VX(st.po.x, st.po.m, st.po.y, st.t); b.setFromCenterAndSize(p, new THREE.Vector3(1.5, .3, 1.5)); } g = goal(b, .72, -.12, 1.08); }
  else if (st.d === '_jk') g = goal(dc._jk.clone().translate(new THREE.Vector3(GAP, 0, 0)), .62, .1);
  else if (st.d) g = goal(dc[st.d], .74, -.16, 1.05);
  else { const b = AJ.clone(); if (st.both) b.max.x += innerWidth > 820 ? 4 : 1; g = goal(b, .56, -.1, .93); }
  go(g, ms);
}
function resize() {
  if (!view.clientWidth || !view.clientHeight) return false;
  W = view.clientWidth; H = view.clientHeight; const f = free();
  gl.setSize(W, H, false); cam.aspect = W / H; cam.setViewOffset(W, H, -(f.l - f.r) / 2, -(f.t - f.b) / 2, W, H); cam.updateProjectionMatrix();
  for (const m of mats) m.resolution.set(W, H); for (const l of labels) l.w = l.h = 0;
}

// ---- state
function looks() {
  for (const d in dist) { const u = dist[d].userData; u.ty = st.d && st.d !== d ? -.35 : (!st.d && st.hover === d ? .3 : 0); u.inner.visible = st.d === d; if (d === '_jk') u.ty = 0; }
  for (const k in teh) {
    const u = teh[k].userData, act = !st.d || (u.d === st.d && (!st.t || st.t === k)), hov = st.d ? st.hover === k : st.hover === u.d;
    u.ty = 0; u.tdim = act ? 1 : hov ? .62 : .4; u.tglow = act && hov && !st.t ? .16 : 0;
  }
  jk.visible = st.both; flag.visible = !st.t; locG.visible = !st.t;
  for (const l of labels) { const m = l.e.className.match(/ ([dt])-(\w+)/); if (m) { l.e.classList.toggle('on', st.hover === m[2]); l.w = 0; } }
}
// ---- sharp satellite close-ups, loaded when an area is opened
const hiTex = {}; let hiOn = null;
function closeup(key, units) {
  if (hiOn === key) return; const was = hiOn; hiOn = key;
  if (was) for (const k in teh) { const m = teh[k].userData.mat, b = D.DO[k] === '_jk' ? img.j : img.a; if (m.map !== b) { m.map = b; } }
  if (was && hiTex[was]) { hiTex[was].dispose(); delete hiTex[was]; }
  if (!key) return;
  const use = () => {
    if (hiOn !== key) return; const src = T.hi[key], t = hiTex[key] = loader.load(src, () => { if (hiOn === key) for (const k of units) teh[k].userData.mat.map = t; });
    const b = D.hi[key], B = D.DO[units[0]] === '_jk' ? D.box.j : D.box.a; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    t.repeat.set((B[1] - B[0]) / (b[1] - b[0]), (B[3] - B[2]) / (b[3] - b[2])); t.offset.set((B[0] - b[0]) / (b[1] - b[0]), (B[2] - b[2]) / (b[3] - b[2]));
  };
  if (T.hi && T.hi[key]) return use();
  const e = document.createElement('script'); e.src = 'data/closeup/' + key + '.js'; e.onload = use; document.head.append(e);
}
api.show = (d, t, po) => {
  Object.assign(st, { d: d || null, t: t || null, po: po || null, hover: null });
  if (d === '_jk' && !st.both) api.setBoth(true);
  if (dots) { dots.removeFromParent(); dots.geometry.dispose(); dots = null; }
  if (t && D.places[t]) {
    const a = []; for (const [, x, y] of D.places[t]) { const v = V(x, height(t, x, y), y); a.push(v.x, v.y + .025, v.z); }
    dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2.6 * gl.getPixelRatio(), sizeAttenuation: false, transparent: true, opacity: .6 }));
    dots.raycast = () => {}; teh[t].add(dots);
  }
  if (d === '_jk') t ? closeup(t, [t]) : closeup(null); else d ? closeup(d, Object.keys(teh).filter(k => D.DO[k] === d)) : closeup(null);
  relabel(); looks(); frame();
};
api.setBoth = v => { st.both = v; relabel(); looks(); if (!st.d) frame(); document.getElementById('both').setAttribute('aria-pressed', v); document.getElementById('only').setAttribute('aria-pressed', !v); };
api.hover = k => { if (st.hover !== k) { st.hover = k; looks(); } };
api.zoom = f => { const o = cam.position.clone().sub(ctl.target).multiplyScalar(f); const l = o.length(); if (l > 3 && l < 90) go({ target: ctl.target.clone(), pos: ctl.target.clone().add(o) }, 300); };
api.reset = () => frame(900);

// ---- pointer
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let moved = false, down = null;
function pick(e) {
  const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(mouse, cam);
  const h = ray.intersectObjects(st.both ? solid : solid.filter(m => m.userData.d !== '_jk'), true)[0]; if (!h) return null;
  const o = h.object.userData.key ? h.object : h.object.parent; return o.userData;
}
let last = null;
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) { last = e; moved = true; } });
cv.addEventListener('pointerleave', () => { last = null; api.hover(null); cv.classList.remove('hot'); });
cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; fly = null; });
cv.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
  const u = pick(e); if (u && api.on.pick) st.d === u.d ? api.on.pick(u.d, u.key) : api.on.pick(u.d);
});

// ---- loop
let seen = true, t0 = performance.now(), prev = t0;
new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(view);
let shape = '';
new ResizeObserver(() => { if (resize() === false) return; const k = W + 'x' + H; if (k !== shape) { shape = k; frame(0); } }).observe(view);
const order = ['bhimber', 'mirpur', 'kotli', 'sudhnoti', 'poonch', 'haveli', 'bagh', 'jhelum', 'muzaffarabad', 'neelum'];
function tick(now, force) {
  if (!seen && !force) return;
  const dt = Math.max(0, Math.min(.05, (now - prev) / 1000)), k = still ? 1 : 1 - Math.exp(-dt * 8), t = (now - t0) / 1000; prev = now;
  if (moved && last) { moved = false; const u = pick(last); cv.classList.toggle('hot', !!u); api.hover(!u ? null : st.d === u.d ? u.key : u.d); }
  for (const d in dist) { const g = dist[d], u = g.userData; u.y += (u.ty - u.y) * k; let y = u.y; if (!still && d !== '_jk') { const s = Math.min(1, Math.max(0, (t - .15 - Math.max(0, order.indexOf(d)) * .11) / .9)); y -= (1 - s) ** 3 * 5; } g.position.y = y; }
  if (!still) { const s = Math.min(1, t / 1.5); jk.position.x = GAP + (1 - s) ** 3 * 6; }
  for (const key in teh) paint(teh[key], k);
  if (fly) {
    const s = fly.ms ? Math.min(1, (now - fly.t0) / fly.ms) : 1, e = s < .5 ? 4 * s ** 3 : 1 - (-2 * s + 2) ** 3 / 2, m = (a, b) => a + (b - a) * e;
    ctl.target.lerpVectors(fly.a, fly.b, e); cam.position.setFromSphericalCoords(m(fly.s.radius, fly.e.radius), m(fly.s.phi, fly.e.phi), fly.s.theta + fly.da * e).add(ctl.target);
    if (s === 1) fly = null;
  }
  ctl.update(); if (!still) wave(t); gl.render(scene, cam); place();
}
function paint(m, k) { const u = m.userData; if (u.ty !== undefined) { u.y += (u.ty - u.y) * k; m.position.y = u.y; } u.dim += (u.tdim - u.dim) * k; u.glow += (u.tglow - u.glow) * k; u.mat.color.setScalar(u.dim); u.wm.color.setScalar(u.dim); u.mat.emissiveIntensity = u.glow; }
api._tick = tick;
api.fit = resize;
resize(); relabel(); looks();
cam.position.set(-6, 26, 30); ctl.target.set(0, 0, 0); frame(0);
wave(0);
let begun = false;
THREE.DefaultLoadingManager.onLoad = () => { if (begun) return; begun = true; gl.render(scene, cam); Hello.done(() => { t0 = prev = performance.now(); if (!window.__manual) gl.setAnimationLoop(tick); }); };
}
}
