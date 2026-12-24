// Pages, panels, search and lists. Data comes from the files in data/.
{
const D = window.AJK, I = window.INFO, A = window.Atlas, $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const code = c => String(c).padStart(5, '0'), num = n => n.toLocaleString('en-US'), tens = n => num(Math.round(n / 10) * 10);
const dk = Object.keys(I.districts), tk = Object.keys(I.tehsils), jd = Object.keys(D.DO).filter(k => D.DO[k] === '_jk').sort();
const tOf = d => tk.filter(t => D.DO[t] === d), J = t => t[1] === '_', side = p => J(p[5]);
const nm = t => I.tehsils[t] ? I.tehsils[t][0] : t[2].toUpperCase() + t.slice(3), dn = d => d === '_jk' ? 'Jammu & Kashmir' : I.districts[d].n;
const kind = p => ['Head post office', 'Post office', 'Branch office'][p[7]];
// address line: the street address if one is on file, then the main office for a branch, then tehsil and district
const ADDR = window.ADDRESSES || {}, headOf = {}; D.po.forEach(p => { if (!side(p) && p[7] < 2) headOf[p[0]] = p[1]; });
const under = p => p[7] < 2 ? '' : side(p) ? (mains[p[0]] ? mains[p[0]][1] : '') : headOf[p[0] - 1] || headOf[p[0]] || '';
const addr = p => [ADDR[code(p[0]) + ' ' + p[1]], under(p) && 'Branch of ' + under(p).replace(/ GPO$/, '') + ' post office', side(p) ? 'District ' + nm(p[5]) : 'Tehsil ' + nm(p[5]) + ', District ' + dn(D.DO[p[5]])].filter(Boolean).join(', ');
const fullAddr = p => p[1] + ' ' + (p[7] === 2 ? 'Branch Post Office' : 'Post Office') + ', ' + addr(p) + ', ' + (side(p) ? 'Jammu & Kashmir' : 'Azad Kashmir') + ' ' + code(p[0]);
const rank = p => p[7] * 100 + (nm(p[5]).startsWith(p[1]) ? 0 : p[1].length);
const mains = {}; D.po.forEach(p => { if (side(p) && p[7] < 2 && (!mains[p[0]] || rank(p) < rank(mains[p[0]]))) mains[p[0]] = p; });
// status: closed if listed in data/status.js; active if on a current official list or confirmed there; otherwise nothing is claimed
const key = p => code(p[0]) + ' ' + p[1], shut = p => key(p) in (window.CLOSED || {}), live = p => !shut(p) && (side(p) || (p[7] < 2 && p[0] !== 12210) || key(p) in (window.ACTIVE || {}));
const badge = p => shut(p) ? `<span class="st shut">✕ Closed, not active now</span>` : live(p) ? '<span class="st">✓ Active</span>' : '';
const state = p => shut(p) ? 'shut' : live(p) ? 'live' : 'none';
const pname = p => esc(p[1]) + (shut(p) ? ' <em class="cl">(Closed)</em>' : '');
A.shut = shut;
const byUnit = {}; D.po.forEach((p, i) => (byUnit[p[5]] = byUnit[p[5]] || []).push([p, i]));
const main = ([a], [b]) => (a[7] === 2) - (b[7] === 2) || a[7] - b[7] || a[0] - b[0];
const poOf = t => (byUnit[t] || []).slice().sort(main), poIn = d => tOf(d).flatMap(poOf).sort(main);
const high = d => Math.max(...tOf(d).map(t => D.info[t].hi)), jdiv = t => I.kashmir.includes(t.slice(2)) ? 'Kashmir' : 'Jammu';
const ur = s => `<span class="ur" lang="ur" dir="rtl">${s}</span>`;
const total = tk.reduce((s, t) => s + D.places[t].length, 0);
$('npo').textContent = num(D.po.filter(p => !side(p)).length); $('njk').textContent = num(D.po.filter(side).length); $('nvi').textContent = num(Math.floor(total / 100) * 100) + '+';

// ---- pages. Every page and place has its own address, so Back works.
// map, map-district-x, map-tehsil-x, map-jk, map-jk-x, districts, district-x, tehsil-x, jk-x, postcodes, about
const PAGES = ['map', 'districts', 'area', 'postcodes', 'about'];
let cur = {}, shown = null;
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
const mapHash = (d, t) => !d ? 'map' : d === '_jk' ? (t ? 'map-jk-' + t.slice(2) : 'map-jk') : t ? 'map-tehsil-' + t : 'map-district-' + d;
function page(id, title, keep) {
  const fresh = shown !== id; shown = id;
  for (const p of PAGES) $('p-' + p).hidden = p !== id;
  document.body.dataset.page = id; document.title = title ? title + ' · Dillsekashmir' : 'Dillsekashmir';
  document.querySelectorAll('nav a').forEach(a => { const on = a.dataset.p === (id === 'area' ? 'districts' : id); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (fresh || (id !== 'map' && !keep)) scrollTo({ top: 0, behavior: 'instant' });
}
let want = null; // a post office or village to focus when the map opens
function route() {
  const h = location.hash.slice(1); let m;
  if (m = h.match(/^district-(\w+)$/)) if (I.districts[m[1]]) { page('area', dn(m[1])); return district(m[1]); }
  if (m = h.match(/^tehsil-(\w+)$/)) if (I.tehsils[m[1]]) { page('area', nm(m[1])); return unit(m[1]); }
  if (m = h.match(/^jk-(\w+)$/)) if (D.DO['j_' + m[1]]) { page('area', nm('j_' + m[1])); return unit('j_' + m[1]); }
  if (h === 'districts') { page('districts', 'Districts'); return cards(); }
  if (h === 'postcodes') { page('postcodes', 'Post offices'); return posts('azad'); }
  if (m = h.match(/^post-(azad|jammu)(?:-([a-z]+))?(?:-(\w+))?$/)) { page('postcodes', m[2] ? 'Post offices' : 'Post offices', true); return posts(m[1], m[2], m[3]); }
  if (h === 'about') return page('about', 'About');
  let d, t;
  if ((m = h.match(/^map-district-(\w+)$/)) && I.districts[m[1]]) d = m[1];
  if ((m = h.match(/^map-tehsil-(\w+)$/)) && I.tehsils[m[1]]) { t = m[1]; d = D.DO[t]; }
  if (h === 'map-jk') d = '_jk';
  if ((m = h.match(/^map-jk-(\w+)$/)) && D.DO['j_' + m[1]]) { d = '_jk'; t = 'j_' + m[1]; }
  page('map', d ? nm2(d, t) : ''); if (A.fit) A.fit(); paintMap(d, t, want); want = null;
}
const nm2 = (d, t) => t ? nm(t) : dn(d);
addEventListener('hashchange', route);

// ---- map page
function paintMap(d, t, x) {
  cur = { d, t, x }; const home = !d, P = $('panel');
  $('home').hidden = $('chips').hidden = !home; P.hidden = home;
  if (!home) { P.innerHTML = d === '_jk' && !t ? jkPanel() : t ? tPanel(d, t, x) : dPanel(d); P.scrollTop = 0; const s = x && !x.vil && P.querySelector('.sel'); if (s) P.scrollTop = s.offsetTop - P.offsetTop - 12; }
  A.show(d, t, x && (x.vil ? x : { i: x.i, x: D.po[x.i][2], y: D.po[x.i][3], m: D.po[x.i][4] }));
}
const focusOn = (t, x) => { const h = mapHash(D.DO[t], t); if (location.hash === '#' + h) paintMap(D.DO[t], t, x); else { want = x; location.hash = h; } };
const goPo = i => focusOn(D.po[i][5], { i });
A.on.pick = (d, t) => go(mapHash(d, t)); A.on.po = goPo;

const stats = L => `<dl class="stats">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
function dPanel(d) {
  const i = I.districts[d], ts = tOf(d);
  return `<a class="back" href="#map">← All districts</a><div class="head"><h2>${i.n}</h2>${ur(i.u)}</div><p class="meta">${i.div} Division. Headquarters: ${i.hq}</p>
  ${stats([['Population, 2023', num(i.pop)], ['Area', num(i.area) + ' km²'], ['Post offices', poIn(d).length], ['Highest ground', tens(high(d)) + ' m']])}
  <a class="btn" href="#district-${d}">Open the ${i.n} page</a>
  <h3>${ts.length} tehsils</h3><ul class="rows">${ts.map(t => `<li><a href="#map-tehsil-${t}" data-t="${t}"><span>${nm(t)}</span>${ur(I.tehsils[t][1])}</a></li>`).join('')}</ul>`;
}
const near = (p, t) => D.places[t].map(v => [Math.hypot(v[1] - p[2], v[2] - p[3]), v]).sort((a, b) => a[0] - b[0]).slice(0, 8);
const has = (p, q) => !q || (p[1] + ' ' + code(p[0])).toLowerCase().includes(q);
function poRows(t, x, q) {
  return poOf(t).filter(([p]) => has(p, q)).map(([p, i]) => { const s = x && !x.vil && x.i === i;
    return `<li class="${s ? 'sel' : ''}"><button data-po="${i}" aria-expanded="${!!s}"><span>${pname(p)}<small>${esc(addr(p))}</small>${badge(p)}</span><span class="code num">${code(p[0])}</span></button>${s ? `<div class="open">${shut(p) ? `<b>This post office is closed</b><br>${esc(window.CLOSED[key(p)])}${window.CLOSED[key(p)] ? '<br>' : ''}` : ''}<b>Address</b><br>${esc(fullAddr(p))}${D.places[t] ? '<br><b>Nearby</b><br>' + near(p, t).map(v => esc(v[1][0])).join(', ') : ''}<br><button class="copy" data-copy="${code(p[0])}">Copy code</button> <button class="copy alt" data-copy="${esc(fullAddr(p))}">Copy address</button></div>` : ''}</li>`; }).join('') || '<li class="note">No post office matches.</li>';
}
function tPanel(d, t, x) {
  const j = J(t), i = D.info[t], po = poOf(t), b = po.filter(([p]) => p[7] === 2).length;
  return `<a class="back" href="#${mapHash(d)}">← ${esc(dn(d))}</a><div class="head"><h2>${nm(t)}</h2>${j ? '' : ur(I.tehsils[t][1])}</div><p class="meta">${j ? 'District of Jammu &amp; Kashmir, administered by India' : `Tehsil of ${dn(d)} District`}</p>
  ${stats([['Main post offices', po.length - b], ['Branch offices', b]].concat(j ? [] : [['Villages and places', D.places[t].length]], [['Elevation', `${tens(i.lo)} to ${tens(i.hi)} m`]]))}
  <a class="btn" href="#${j ? 'jk-' + t.slice(2) : 'tehsil-' + t}">Open the ${nm(t)} page</a>
  <h3>Post offices</h3><p class="key"><span><i></i>Main</span><span class="b"><i></i>Branch</span></p>${po.length > 12 ? `<input class="vf pf" type="search" placeholder="Filter ${po.length} post offices" aria-label="Filter post offices">` : ''}<ul class="rows pos">${poRows(t, x)}</ul>
  ${j ? '' : `<h3>Villages and places</h3><input class="vf" type="search" placeholder="Filter ${D.places[t].length} places" aria-label="Filter places"><div class="vl">${vl(t, '')}</div>`}
  ${D.approx.includes(t) ? `<p class="note">${DASH}</p>` : ''}`;
}
const DASH = 'Part of this tehsil’s border is dashed: it is estimated from the terrain because no public boundary was found.';
function vl(t, q, all) { const L = D.places[t].map((v, i) => [v, i]).filter(([v]) => v[0].toLowerCase().includes(q)), n = all ? 1e9 : 60; return L.slice(0, n).map(([v, i]) => `<button data-v="${i}">${esc(v[0])}</button>`).join('') + (L.length > n ? `<button data-more>Show all ${L.length}</button>` : '') || '<span class="note">No place matches.</span>'; }
function jkPanel() {
  const n = D.po.filter(side), b = n.filter(p => p[7] === 2).length;
  return `<a class="back" href="#map">← Azad Kashmir</a><div class="head"><h2>Jammu &amp; Kashmir</h2></div><p class="meta">Administered by India, across the Line of Control</p>
  ${stats([['Main post offices', num(n.length - b)], ['Branch offices', num(b)]])}
  <h3>${jd.length} districts</h3><ul class="rows">${jd.map(t => `<li><a href="#map-jk-${t.slice(2)}" data-t="${t}"><span>${nm(t)}</span><small>${poOf(t).length} post offices</small></a></li>`).join('')}</ul>`;
}
async function copy(b) { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch (x) { b.textContent = 'Copy blocked by the browser'; } }
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset, P = $('panel');
  if (s.po) { const q = P.querySelector('.pf'), v = q && q.value, y = P.scrollTop, same = cur.x && +s.po === cur.x.i; paintMap(cur.d, cur.t, same ? null : { i: +s.po }); if (v) { P.querySelector('.pf').value = v; P.querySelector('.pos').innerHTML = poRows(cur.t, cur.x, v.trim().toLowerCase()); } if (v || same) P.scrollTop = y; }
  else if (s.v) { A.show(cur.d, cur.t, { vil: D.places[cur.t][s.v] }); if (innerWidth <= 820) scrollTo({ top: 0 }); }
  else if ('more' in s) P.querySelector('.vl').innerHTML = vl(cur.t, P.querySelector('.vf:not(.pf)').value.trim().toLowerCase(), true);
  else if (s.copy) copy(b);
});
$('panel').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); if (e.target.matches('.pf')) $('panel').querySelector('.pos').innerHTML = poRows(cur.t, cur.x, q); else if (e.target.matches('.vf')) $('panel').querySelector('.vl').innerHTML = vl(cur.t, q); });
const hov = a => e => { const b = e.target.closest(`[data-${a}]`); A.hover(b ? b.dataset[a] : null); };
$('panel').addEventListener('pointerover', hov('t'));
$('chips').innerHTML = I.divisions.map(v => `<div><span>${v} Division</span>${dk.filter(d => I.districts[d].div === v).map(d => `<a data-d="${d}" href="#map-district-${d}">${I.districts[d].n}</a>`).join('')}</div>`).join('') + '<div><span>Across the Line of Control</span><a data-d="_jk" href="#map-jk">Jammu &amp; Kashmir</a></div>';
$('chips').addEventListener('pointerover', hov('d')); $('chips').addEventListener('pointerleave', () => A.hover(null));
$('zin').onclick = () => A.zoom(.75); $('zout').onclick = () => A.zoom(1.33); $('reset').onclick = () => cur.x ? paintMap(cur.d, cur.t) : A.reset();
$('both').onclick = () => A.setBoth(true); $('only').onclick = () => { A.setBoth(false); if (cur.d === '_jk') go('map'); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && shown === 'map' && cur.d && document.activeElement !== $('q')) go(cur.t ? mapHash(cur.d) : 'map'); });

// ---- search on the map page
const IX = [];
for (const d of dk) IX.push([I.districts[d].n, 'District', () => go('map-district-' + d), 0, I.districts[d].u]);
for (const t of tk) IX.push([nm(t), 'Tehsil, ' + dn(D.DO[t]), () => go('map-tehsil-' + t), 1, I.tehsils[t][1]]);
for (const t of jd) IX.push([nm(t), 'District, J&K', () => go('map-jk-' + t.slice(2)), 1.5, '']);
D.po.forEach((p, i) => IX.push([p[1] + (shut(p) ? ' (Closed)' : ''), (p[7] === 2 ? 'Branch office ' : 'Post office ') + code(p[0]) + ', ' + nm(p[5]), () => goPo(i), side(p) ? 2.6 : p[7] === 2 ? 2.3 : 2, code(p[0])]));
for (const t of tk) for (const v of D.places[t]) IX.push([v[0], 'Village, ' + nm(t), () => focusOn(t, { vil: v }), 3, '']);
let hits = [], sel = 0;
const draw = () => { $('hits').innerHTML = hits.map((h, i) => `<li role="option" id="h${i}" data-i="${i}" aria-selected="${i === sel}"><span>${esc(h[0])}</span><small>${esc(h[1])}</small></li>`).join(''); $('q').setAttribute('aria-activedescendant', hits.length ? 'h' + sel : ''); };
function find() {
  const q = $('q').value.trim().toLowerCase(); hits = [];
  if (q) { for (const r of IX) { const n = r[0].toLowerCase(), i = n.indexOf(q), s = i === 0 ? 0 : i > 0 ? (n[i - 1] === ' ' ? 1 : 2) : r[4].startsWith(q) ? 0 : -1; if (s >= 0) hits.push([s * 10 + r[3] + (n === q ? -9 : 0), r]); } hits.sort((a, b) => a[0] - b[0]); hits = hits.slice(0, 8).map(h => h[1]); }
  sel = 0; draw(); if (q && !hits.length) $('hits').innerHTML = '<li>No place found. Try another spelling.</li>';
  $('hits').hidden = !q; $('q').setAttribute('aria-expanded', !!q);
}
const take = i => { if (!hits[i]) return; $('hits').hidden = true; $('q').value = ''; $('q').setAttribute('aria-expanded', false); $('q').blur(); hits[i][2](); };
$('q').addEventListener('input', find);
$('q').addEventListener('keydown', e => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (n && hits.length) { sel = (sel + n + hits.length) % hits.length; draw(); e.preventDefault(); } if (e.key === 'Enter') take(sel); if (e.key === 'Escape') $('hits').hidden = true; });
$('q').addEventListener('blur', () => setTimeout(() => $('hits').hidden = true, 150));
$('hits').addEventListener('pointerdown', e => { const l = e.target.closest('[data-i]'); if (l) { e.preventDefault(); take(+l.dataset.i); } });

// ---- cut-out terrain pictures
const pics = {};
const pic = src => pics[src.length + src.slice(-40)] = pics[src.length + src.slice(-40)] || new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
const closeup = k => new Promise(ok => { const T = window.TERRAIN; if (T.hi && T.hi[k]) return ok(pic(T.hi[k])); const s = document.createElement('script'); s.src = 'data/closeup/' + k + '.js'; s.onload = () => ok(pic(T.hi[k])); s.onerror = () => ok(pic(THUMBS[k])); document.head.append(s); });
function cut(cv, ring, im, B, o = {}) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, X = ring.map(p => p[0]), Y = ring.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const deep = Math.round(h * .045), k = Math.min(w * .92 / (x1 - x0), (h * .9 - deep) / (y1 - y0)), ox = (w - (x1 - x0) * k) / 2, oy = (h - deep - (y1 - y0) * k) / 2, at = (x, y) => [ox + (x - x0) * k, oy + (y1 - y) * k];
  const P = new Path2D(); ring.forEach((p, i) => P[i ? 'lineTo' : 'moveTo'](...at(...p))); P.closePath(); c.clearRect(0, 0, w, h);
  const put = (dy, f) => { c.save(); c.translate(0, dy); c.fillStyle = f; c.fill(P); c.restore(); };
  c.save(); c.shadowColor = o.dark ? '#001a0bcc' : '#01411c70'; c.shadowBlur = h * .06; c.shadowOffsetY = h * .03; put(deep, '#4a2c16'); c.restore();
  for (let i = deep; i > 0; i--) { const f = i / deep; put(i, `rgb(${185 - f * 100},${128 - f * 76},${70 - f * 44})`); }
  c.save(); c.clip(P); c.imageSmoothingQuality = 'high'; const [ix, iy] = at(B[0], B[3]); c.drawImage(im, ix, iy, (B[1] - B[0]) * k, (B[3] - B[2]) * k);
  if (o.lines) { c.strokeStyle = '#ffffffd9'; c.lineWidth = h / 420; for (const r of o.lines) { c.beginPath(); r.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...at(...p))); c.closePath(); c.stroke(); } }
  c.restore(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, h / 230); c.lineJoin = 'round'; c.stroke(P);
  for (const p of o.pins || []) { const [x, y] = at(p[2], p[3]); if (!c.isPointInPath(P, x, y)) continue; const r = h / (p[7] === 0 ? 62 : p[7] === 1 ? 85 : 135); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = p[7] === 2 ? '#fff' : '#f9a01b'; c.fill(); c.lineWidth = r * .42; c.strokeStyle = p[7] === 2 ? '#01411c' : '#fff'; c.stroke(); }
  if (o.names) { c.font = `700 ${h / 27}px Figtree, sans-serif`; c.textAlign = 'center'; c.lineWidth = h / 110; c.lineJoin = 'round'; for (const [s, x, y] of o.names) { const q = at(x, y); c.strokeStyle = '#01240fd0'; c.strokeText(s, ...q); c.fillStyle = '#fff'; c.fillText(s, ...q); } }
}

// ---- districts page
const box = { a: $('ca'), j: $('cj') };
const card = (k, href, name, urdu, S) => `<a class="card" href="#${href}" data-k="${k}"><canvas width="560" height="430" role="img" aria-label="Map of ${name}"></canvas><span class="nm"><b>${name}</b>${urdu ? ur(urdu) : ''}</span><dl>${S.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></a>`;
const cols = n => n <= 2 ? 3 : n <= 5 ? n : n === 6 ? 3 : n % 5 === 0 ? 5 : 4;
let made = 0;
function cards() {
  const a = box.a.checked, j = box.j.checked, q = $('dq').value.trim().toLowerCase(), G = [];
  if (a) for (const v of I.divisions) G.push([v + ' Division', 'Azad Kashmir', dk.filter(d => I.districts[d].div === v).map(d => { const i = I.districts[d]; return [i.n + ' ' + i.u, () => card(d, 'district-' + d, i.n, i.u, [['People', num(i.pop)], ['Tehsils', tOf(d).length], ['Post offices', poIn(d).length]])]; })]);
  if (j) for (const v of ['Kashmir', 'Jammu']) G.push([v + ' Division', 'Jammu & Kashmir', jd.filter(t => jdiv(t) === v).map(t => [nm(t), () => card(t, 'jk-' + t.slice(2), nm(t), '', [['Area, about', num(D.area[t]) + ' km²'], ['Highest', tens(D.info[t].hi) + ' m'], ['Post offices', poOf(t).length]])])]);
  let n = 0; const html = G.map(([v, s, L]) => { L = L.filter(x => x[0].toLowerCase().includes(q)); n += L.length; return L.length ? `<section class="grp"><header><h2>${v}</h2><p>${esc(s)}, ${L.length} ${L.length === 1 ? 'district' : 'districts'}</p></header><div class="grid" style="--n:${cols(L.length)}">${L.map(x => x[1]()).join('')}</div></section>` : ''; }).join('');
  $('groups').innerHTML = html || '<p class="none">No district matches that name.</p>'; $('dn').textContent = `${n} ${n === 1 ? 'district' : 'districts'} shown`;
  const my = ++made; $('groups').querySelectorAll('.card').forEach(async c => { const k = c.dataset.k, im = await pic(THUMBS[k]); if (my === made) cut(c.firstChild, D.rings[J(k) ? k : 'd_' + k], im, D.hi[k]); });
}
for (const [b, o] of [[box.a, box.j], [box.j, box.a]]) b.addEventListener('change', () => { if (!b.checked && !o.checked) o.checked = true; cards(); });
$('dq').addEventListener('input', cards);

// ---- one district, or one tehsil
let areaPo = [], areaT = null, areaD = null;
const hero = (crumb, name, urdu, meta, text, S, map, label) => `<section class="hero"><div><p class="crumb">${crumb}</p><h1>${name}</h1>${urdu ? ur(urdu) : ''}<p class="meta">${meta}</p>${text ? `<p class="txt">${text}</p>` : ''}${stats(S)}<a class="btn" href="#${map}">See ${name} on the 3D map</a></div><canvas id="big" width="1240" height="1000" role="img" aria-label="${label}"></canvas></section>`;
const poBlock = () => `<section class="posts"><div class="ph"><div><h2>Post offices</h2><p id="an"></p></div><input id="aq" type="search" placeholder="Filter by name or code" aria-label="Filter by name or code"></div><div id="al"></div></section>`;
function areaList() { const q = $('aq').value.trim().toLowerCase(), L = areaPo.filter(([p]) => has(p, q)); $('al').innerHTML = areaT ? table(L) : grouped(L, areaD); $('an').textContent = many(L.length); }
const turn = (L, k, h) => { const i = L.indexOf(k), a = L[(i + L.length - 1) % L.length], b = L[(i + 1) % L.length]; return `<nav class="turn" aria-label="More areas"><a href="#${h(a)}">← ${J(a) || I.tehsils[a] && !I.districts[a] ? nm(a) : nmAny(a, h)}</a><a href="#${h(b)}">${nmAny(b, h)} →</a></nav>`; };
const nmAny = (k, h) => h(k).startsWith('district-') ? dn(k) : nm(k);
function district(d) {
  const i = I.districts[d], ts = tOf(d), P = $('p-area'); areaPo = poIn(d); areaT = null; areaD = d;
  P.innerHTML = hero('<a href="#districts">Districts</a> / Azad Kashmir', i.n, i.u, `${i.div} Division. Headquarters: ${i.hq}`, i.t, [['Population, 2023', num(i.pop)], ['Area', num(i.area) + ' km²'], ['Post offices', areaPo.length], ['Highest ground', tens(high(d)) + ' m']], 'map-district-' + d, 'Satellite map of ' + i.n + ' with its tehsils')
    + `<section class="white"><h2>${ts.length} tehsils</h2><p class="sub">Open a tehsil for its post offices and villages.</p><div class="grid" style="--n:${cols(ts.length)}">${ts.map(t => card(t, 'tehsil-' + t, nm(t), I.tehsils[t][1], [['Post offices', poOf(t).length], ['Villages', D.places[t].length], ['Highest', tens(D.info[t].hi) + ' m']])).join('')}</div></section>` + poBlock() + turn(dk, d, k => 'district-' + k);
  areaList();
  closeup(d).then(im => { if (!$('big') || location.hash !== '#district-' + d) return; document.fonts.ready.then(() => cut($('big'), D.rings['d_' + d], im, D.hi[d], { dark: 1, lines: ts.map(t => D.rings[t]), names: ts.map(t => [nm(t).replace(/ \(.*/, ''), ...D.info[t].c]) })); P.querySelectorAll('.card').forEach(c => cut(c.firstChild, D.rings[c.dataset.k], im, D.hi[d])); });
}
function unit(t) {
  const j = J(t), d = D.DO[t], i = D.info[t], P = $('p-area'), key = j ? t : d; areaPo = poOf(t); areaT = t; areaD = null; const b = areaPo.filter(([p]) => p[7] === 2).length, h = location.hash;
  P.innerHTML = hero(j ? '<a href="#districts">Districts</a> / Jammu &amp; Kashmir' : `<a href="#districts">Districts</a> / <a href="#district-${d}">${dn(d)}</a>`, nm(t), j ? '' : I.tehsils[t][1], j ? `District of ${jdiv(t)} Division, Jammu &amp; Kashmir, administered by India` : `Tehsil of ${dn(d)} District`, D.approx.includes(t) ? 'Part of this tehsil’s border is an estimate from the terrain, because no public boundary was found.' : '',
    [['Main post offices', areaPo.length - b], ['Branch offices', b]].concat(j ? [['Area, about', num(D.area[t]) + ' km²']] : [['Villages and places', D.places[t].length]], [['Elevation', `${tens(i.lo)} to ${tens(i.hi)} m`]]), mapHash(d, t), 'Satellite map of ' + nm(t) + ' with post offices marked')
    + poBlock() + (j ? '' : `<section class="white"><h2>Villages and places</h2><p class="sub">Choose one to see it on the 3D map.</p><input class="vf" type="search" placeholder="Filter ${D.places[t].length} places" aria-label="Filter places"><div class="vl">${vl(t, '', true)}</div></section>`) + turn(j ? jd : tOf(d).length > 1 ? tOf(d) : tk, t, k => (j ? 'jk-' + k.slice(2) : 'tehsil-' + k));
  areaList(); closeup(key).then(im => { if ($('big') && location.hash === h) cut($('big'), D.rings[t], im, D.hi[key], { dark: 1, pins: areaPo.map(x => x[0]).reverse() }); });
}
$('p-area').addEventListener('input', e => { if (e.target.id === 'aq') areaList(); else if (e.target.matches('.vf')) $('p-area').querySelector('.vl').innerHTML = vl(areaT, e.target.value.trim().toLowerCase(), true); });
$('p-area').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) focusOn(areaT, { vil: D.places[areaT][b.dataset.v] }); });

// ---- post offices page: side, then district, then tehsil (Azad Kashmir) or main post office area (J&K)
const many = n => n === 0 ? 'No post office matches' : num(n) + (n === 1 ? ' post office' : ' post offices');
const grp = p => side(p) ? p[0] : p[0] < 9999 ? 99000 + p[0] : Math.floor(p[0] / 2) * 2; // a main office and the branches under it
const order = ([a], [b]) => grp(a) - grp(b) || a[7] - b[7] || a[1].localeCompare(b[1]);
function table(L) {
  if (!L.length) return '<p class="none2">No post office to show. Try another name or code, or tick more boxes.</p>';
  const led = new Set(L.filter(([p]) => p[7] < 2).map(([p]) => grp(p))), lone = x => !led.has(grp(x[0])); // branches whose main office is not in this list go last
  return `<table class="pt"><thead><tr><th>Code</th><th>Post office</th><th>Type</th><th><span class="vh">Actions</span></th></tr></thead><tbody>${L.slice().sort((a, b) => lone(a) - lone(b) || order(a, b)).map(([p, i]) => `<tr class="k${p[7]}${led.has(grp(p)) ? '' : ' lone'}${shut(p) ? ' off' : ''}"><td><span class="tag num">${code(p[0])}</span></td><th scope="row">${pname(p)}<small>${esc(addr(p))}</small>${badge(p)}</th><td class="ty">${kind(p)}</td><td class="ac"><button data-copy="${code(p[0])}">Copy code</button><button data-c="${i}">Map</button></td></tr>`).join('')}</tbody></table>`;
}
const pinName = c => mains[c] ? mains[c][1] : 'Code ' + c;
// sub-areas of a district: [id, name, urdu, offices]
function subs(d) {
  if (I.districts[d]) return tOf(d).map(t => [t, nm(t), I.tehsils[t][1], poOf(t)]);
  const G = {}; for (const x of poOf(d)) (G[x[0][0]] = G[x[0][0]] || []).push(x);
  return Object.keys(G).map(c => [c, pinName(c), '', G[c]]).sort((a, b) => b[3].length - a[3].length);
}
const grouped = (L, d) => { const h = subs(d).map(([, n, u, O]) => { const ok = new Set(O.map(x => x[1])), M = L.filter(x => ok.has(x[1])); return M.length ? `<section class="pg"><h3>${esc(n)} <small>${many(M.length)}</small>${u ? ur(u) : ''}</h3>${table(M)}</section>` : ''; }).join(''); return h || table([]); };
let at = { s: 'azad' }, type = 'all';
const show = { live: true, shut: true, none: true }; // the checklist
function posts(s, d, t) {
  const j = s === 'jammu', key = d && (j ? 'j_' + d : d), ok = key && (j ? D.DO[key] : I.districts[key]); if (!ok) d = t = null;
  const moved = at.s !== s || at.d !== (ok ? key : null); at = { s, d: ok ? key : null, t: t || null, u: d };
  document.querySelectorAll('#sides a').forEach(a => a.dataset.s === s ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  $('pq').value = ''; type = 'all'; drawPosts(); if (moved && ok) scrollTo({ top: Math.min(scrollY, $('po').offsetTop - 90), behavior: 'instant' });
}
const link = (d, t) => '#post-' + at.s + '-' + d + (t ? '-' + t : '');
function drawPosts() {
  const q = $('pq').value.trim().toLowerCase(), j = at.s === 'jammu', el = $('po');
  if (q) {
    const L = D.po.map((p, i) => [p, i]).filter(([p]) => has(p, q)), s = L.filter(([p]) => side(p) === j).concat(L.filter(([p]) => side(p) !== j));
    el.innerHTML = `<div class="ph"><div><h2>Results for “${esc($('pq').value.trim())}”</h2><p>${many(L.length)} on both sides${L.length > 80 ? ', first 80 shown' : ''}</p></div></div>` + table(s.slice(0, 80)); return;
  }
  const all = j ? jd : dk, name = k => j ? nm(k) : dn(k), id = k => j ? k.slice(2) : k, offs = k => j ? poOf(k) : poIn(k);
  if (!at.d) {
    el.innerHTML = `<div class="ph"><div><h2>Choose a district</h2><p>${j ? '20 districts of Jammu &amp; Kashmir, administered by India' : '10 districts of Azad Kashmir'}</p></div></div><div class="grid" style="--n:5">${all.map(k => { const O = offs(k), b = O.filter(([p]) => p[7] === 2).length; return card(k, link(id(k)).slice(1), name(k), j ? '' : I.districts[k].u, [['Main', O.length - b], ['Branch', b], ['Total', O.length]]); }).join('')}</div>`;
    el.querySelectorAll('.card').forEach(async c => { const k = c.dataset.k, im = await pic(THUMBS[k]); if (c.isConnected) cut(c.firstChild, D.rings[J(k) ? k : 'd_' + k], im, D.hi[k]); }); return;
  }
  const d = at.d, S = subs(d), cur = S.find(x => x[0] === at.t), O = cur ? cur[3] : offs(d), L = O.filter(([p]) => type === 'all' || (type === 'branch') === (p[7] === 2)).filter(([p]) => show[state(p)]), nb = O.filter(([p]) => p[7] === 2).length, kinds = { live: 0, shut: 0, none: 0 }; O.forEach(([p]) => kinds[state(p)]++);
  el.innerHTML = `<div class="split"><aside><h2>Districts</h2><ul>${all.map(k => `<li><a href="${link(id(k))}" ${k === d ? 'aria-current="true"' : ''}><span>${name(k)}</span><small>${offs(k).length}</small></a></li>`).join('')}</ul>
    <label class="mob">District<select id="ps">${all.map(k => `<option value="${id(k)}" ${k === d ? 'selected' : ''}>${name(k)} (${offs(k).length})</option>`).join('')}</select></label></aside><div>
    <p class="crumb"><a href="#post-${at.s}">${j ? 'Jammu &amp; Kashmir' : 'Azad Kashmir'}</a> / ${cur ? `<a href="${link(at.u)}">${name(d)}</a> / ${esc(cur[1])}` : name(d)}</p>
    <div class="ph"><div><h2>${esc(cur ? cur[1] : name(d))} post offices</h2><p>${O.length - nb} main, ${nb} village branch</p></div>${j ? '' : ur(cur ? cur[2] : I.districts[d].u)}</div>
    <h3 class="lbl">${j ? 'Areas, by main post office' : 'Tehsils'}</h3>
    <ul class="subs"><li><a href="${link(at.u)}" ${cur ? '' : 'aria-current="true"'}><b>All of ${name(d)}</b><small>${many(offs(d).length)}</small></a></li>${S.map(([k, n, , P]) => `<li><a href="${link(at.u, k)}" ${cur && cur[0] === k ? 'aria-current="true"' : ''}><b>${esc(n)}</b><small>${j ? k + ', ' + P.length + (P.length === 1 ? ' office' : ' offices') : many(P.length)}</small></a></li>`).join('')}</ul>
    <div class="types" role="group" aria-label="Type of post office">${[['all', 'All', O.length], ['main', 'Main', O.length - nb], ['branch', 'Village branch', nb]].map(([k, n, c]) => `<button data-type="${k}" aria-pressed="${type === k}">${n} <small>${c}</small></button>`).join('')}</div>
    <fieldset class="chk"><legend>Show</legend>${[['live', 'Active'], ['shut', 'Closed, not active now'], ['none', 'Status not confirmed']].map(([k, n]) => `<label class="s-${k}"><input type="checkbox" data-show="${k}" ${show[k] ? 'checked' : ''}><span>${n} <small>${kinds[k]}</small></span></label>`).join('')}</fieldset>
    ${cur ? table(L) : grouped(L, d)}</div></div>`;
}
$('pq').addEventListener('input', drawPosts);
$('po').addEventListener('change', e => { if (e.target.id === 'ps') go(link(e.target.value).slice(1)); const k = e.target.dataset.show; if (k) { show[k] = e.target.checked; const y = scrollY; drawPosts(); scrollTo({ top: y, behavior: 'instant' }); $('po').querySelector(`[data-show=${k}]`).focus({ preventScroll: true }); } });
const actions = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.type) { type = b.dataset.type; const y = scrollY; drawPosts(); scrollTo({ top: y, behavior: 'instant' }); $('po').querySelector(`[data-type=${type}]`).focus({ preventScroll: true }); } else if (b.dataset.copy) copy(b); else if (b.dataset.c) goPo(+b.dataset.c); };
$('po').addEventListener('click', actions); $('p-area').addEventListener('click', actions);
for (const [k, L] of [['azad', D.po.filter(p => !side(p))], ['jammu', D.po.filter(side)]]) $('n-' + k).textContent = num(L.length) + ' post offices in ' + (k === 'azad' ? 10 : 20) + ' districts';

route();
if (!A.ok || shown !== 'map') Hello.done();
}
