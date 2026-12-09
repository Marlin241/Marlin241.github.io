/* Portfolio : Guy Roland Mombo Ndinga. Code sans dépendance. */
(function () {
'use strict';
const EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
const TR = (fr, en) => (EN ? en : fr);
class DCLogic {}
class Component extends DCLogic {
componentDidMount() {
this.onResize = () => { const h = this.isHoriz(); if (h !== (this.state && this.state.horiz) || (h && (window.innerHeight !== this.lastH || document.documentElement.clientWidth !== this.lastW))) { this.lastH = window.innerHeight; this.lastW = document.documentElement.clientWidth; this.setState({ horiz: h, vw: document.documentElement.clientWidth, vh: window.innerHeight }); } };
window.addEventListener('resize', this.onResize);
}
componentWillUnmount() {
['raf', 'raf2', 'raf3', 'raf4', 'raf5', 'raf6', 'raf7'].forEach((k) => cancelAnimationFrame(this[k]));
clearInterval(this.clockT);
['ro2', 'ro3', 'ro4'].forEach((k) => { if (this[k]) this[k].disconnect(); });
if (this.onResize) window.removeEventListener('resize', this.onResize);
if (this.io) this.io.disconnect();
}
isHoriz() {
if (typeof window === 'undefined') return false;
return window.innerWidth >= 900 && window.innerHeight >= 600 && window.innerHeight <= 1300;
}
vis(el) {
if (!this.io) { this.visMap = new WeakMap(); this.io = window.IntersectionObserver ? new IntersectionObserver((es) => es.forEach((e) => this.visMap.set(e.target, e.isIntersecting)), { rootMargin: '200px' }) : null; }
if (!this.io || !el) return true;
if (!this.visMap.has(el)) { this.visMap.set(el, true); this.io.observe(el); }
return this.visMap.get(el);
}
startParticles() {
const cv = this.pcv;
if (!cv || this.pOn) return;
this.pOn = true;
const box = this.fitCanvas(cv, 'ro4');
const ctx = box.ctx;
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Les mêmes cubes dessinent tour à tour le nom puis le portrait.
const NAME_MS = 5000, FACE_MS = 6500;
let P = [], lastW = 0, lastH = 0, face = false, since = 0, prev = 0, hasFace = false;
const img = new Image();
// Place libre entre les libellés du haut et le texte de présentation.
const libre = () => {
const hero = cv.parentElement, hr = hero.getBoundingClientRect();
return { top: hero.children[1].getBoundingClientRect().bottom - hr.top + 12, bottom: hero.children[2].offsetTop - 12 };
};
const nameDots = (W, H) => {
const off = document.createElement('canvas');
off.width = Math.ceil(W); off.height = Math.ceil(H);
const o = off.getContext('2d');
const zone = libre();
let fs = Math.min(H * 0.27, (zone.bottom - zone.top) / 1.85);
o.font = '700 ' + fs + 'px Unbounded, Geist, sans-serif';
const mw = Math.max(o.measureText('ROLAND').width, o.measureText('MOMBO').width);
if (mw > W * 0.86) { fs = fs * W * 0.86 / mw; o.font = '700 ' + fs + 'px Unbounded, Geist, sans-serif'; }
o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff';
const cy = Math.max(zone.top + fs * 0.92, Math.min(H * 0.47, zone.bottom - fs * 0.92));
o.fillText('ROLAND', W / 2, cy - fs * 0.52);
o.fillText('MOMBO', W / 2, cy + fs * 0.52);
const d = o.getImageData(0, 0, off.width, off.height).data;
const step = Math.max(4, Math.round(fs / 24));
const T = [];
for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) if (d[(y * off.width + x) * 4 + 3] > 140) T.push({ x: x, y: y, s: step * 0.5 });
return T;
};
const faceDots = (W, H) => {
if (!img.naturalWidth) return [];
const zone = libre(), top = zone.top, bottom = zone.bottom;
const ratio = img.naturalWidth / img.naturalHeight;
const h = Math.max(120, Math.min(bottom - top, W * 0.92 / ratio));
const pitch = Math.max(2.8, h / 120);
const rows = Math.round(h / pitch), cols = Math.round(rows * ratio);
const off = document.createElement('canvas');
off.width = cols; off.height = rows;
const o = off.getContext('2d');
o.imageSmoothingQuality = 'high';
o.drawImage(img, 0, 0, cols, rows);
const d = o.getImageData(0, 0, cols, rows).data;
const x0 = (W - cols * pitch) / 2, y0 = top + (bottom - top - rows * pitch) / 2;
const T = [];
for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
const k = (y * cols + x) * 4;
if (d[k + 3] < 140) continue;
const fade = Math.max(0, (y / rows - 0.84) / 0.16);
if (Math.random() < fade) continue; // le buste se dissout en bas
T.push({ x: x0 + x * pitch, y: y0 + y * pitch, s: pitch * 0.78, col: 'rgb(' + [d[k], d[k + 1], d[k + 2]].map((n) => Math.min(255, Math.round(n / 10) * 10)).join(',') + ')' });
}
return T;
};
const build = () => {
const W = box.W, H = box.H;
if (W < 10 || H < 10) return;
lastW = W; lastH = H;
const byX = (a, b) => a.x - b.x || a.y - b.y;
const N = nameDots(W, H).sort(byX), F = faceDots(W, H).sort(byX);
hasFace = F.length > 0;
if (!N.length) return;
const n = Math.max(N.length, F.length);
const old = P;
P = [];
for (let i = 0; i < n; i++) {
const p = old[i];
const r = Math.random();
const c = r < 0.07 ? 1 : r < 0.12 ? 2 : 0;
const a = N[Math.floor(i * N.length / n)];
const f = hasFace ? F[Math.floor(i * F.length / n)] : a;
P.push({ x: p ? p.x : Math.random() * W, y: p ? p.y : Math.random() * H, vx: 0, vy: 0, c: c, a: a, f: f, col: f.col, on: face && hasFace, wait: 0 });
}
// les cubes de même teinte se suivent : beaucoup moins de changements de couleur au dessin
if (hasFace) P.sort((p, q) => (p.col < q.col ? -1 : p.col > q.col ? 1 : 0));
if (reduce) draw();
};
const show = (next) => {
face = next && hasFace;
since = 0;
for (let i = 0; i < P.length; i++) P[i].wait = reduce ? 0 : Math.random() * 450;
if (reduce) draw();
};
const draw = (dt) => {
const W = box.W, H = box.H;
const acc = this.props.accent ?? '#FF5A1F';
const mx = this.pmx, my = this.pmy, R = Math.min(W, H) * (face ? 0.09 : 0.14);
ctx.clearRect(0, 0, W, H);
let style = '';
for (let i = 0; i < P.length; i++) {
const p = P[i];
if (p.on !== face) { p.wait -= dt || 0; if (reduce || p.wait <= 0) p.on = face; }
const t = p.on ? p.f : p.a;
if (reduce) { p.x = t.x; p.y = t.y; }
else {
p.vx += (t.x - p.x) * 0.018; p.vy += (t.y - p.y) * 0.018;
if (mx != null) { const dx = p.x - mx, dy = p.y - my, dd = dx * dx + dy * dy; if (dd < R * R) { const f = (1 - Math.sqrt(dd) / R) * 6; const a = Math.atan2(dy, dx); p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f; } }
p.vx *= 0.86; p.vy *= 0.86; p.x += p.vx; p.y += p.vy;
}
const sp = Math.min(1, Math.abs(p.vx) + Math.abs(p.vy));
const col = p.on ? (sp > 0.9 ? acc : p.col) : p.c === 1 ? acc : p.c === 2 ? '#4D7CFF' : (sp > 0.6 ? acc : '#F2F0EA');
if (col !== style) ctx.fillStyle = style = col;
ctx.fillRect(p.x - t.s / 2, p.y - t.s / 2, t.s, t.s);
}
};
const hero = cv.parentElement;
hero.style.cursor = 'pointer';
hero.addEventListener('click', (e) => { if (!e.target.closest('a, button')) show(!face); });
img.onload = () => build();
img.src = (EN ? '../' : '') + 'assets/portrait.png';
const go = () => build();
if (document.fonts && document.fonts.load) document.fonts.load('700 80px Unbounded').then(go, go); else go();
const loop = (now) => {
this.raf7 = requestAnimationFrame(loop);
const dt = prev ? Math.min(64, now - prev) : 16;
prev = now;
if (!this.vis(cv)) return;
if (Math.abs(box.W - lastW) > 2 || Math.abs(box.H - lastH) > 2) build();
if (reduce) return; // pas d'alternance automatique : le clic suffit
since += dt;
if (hasFace && since > (face ? FACE_MS : NAME_MS)) show(!face);
draw(dt);
};
this.raf7 = requestAnimationFrame(loop);
}
goScene(i) {
const j = this.jEl;
if (!j) return;
const r = j.getBoundingClientRect();
const total = Math.max(1, r.height - window.innerHeight);
window.scrollTo({ top: window.scrollY + r.top + total * (i / 4) + 2, behavior: 'smooth' });
}
startJourney() {
if (this.jOn) return;
this.jOn = true;
const names = EN ? ['ORIGIN', 'COLLECTION', 'INTELLIGENCE', 'INFRASTRUCTURE', 'DELIVERY'] : ['ORIGINE', 'COLLECTE', 'INTELLIGENCE', 'INFRASTRUCTURE', 'LIVRAISON'];
let last = -1;
const loop = () => {
const j = this.jEl, tr = this.trEl;
const horiz = this.state && this.state.horiz != null ? this.state.horiz : this.isHoriz();
if (j && tr && horiz) {
const r = j.getBoundingClientRect();
const total = Math.max(1, r.height - window.innerHeight);
const p = Math.min(1, Math.max(0, -r.top / total));
const seg = p * 4, si = Math.min(3, Math.floor(seg)), f = seg - si;
const u = f < 0.22 ? 0 : f > 0.78 ? 1 : (function (x) { return x * x * (3 - 2 * x); })((f - 0.22) / 0.56);
const q = (si + u) / 4;
const dist = tr.scrollWidth - document.documentElement.clientWidth;
tr.style.transform = 'translate3d(' + (-q * dist) + 'px,0,0)';
if (this.hudFill) this.hudFill.style.width = (q * 100) + '%';
if (this.hudDot) this.hudDot.style.left = (q * 100) + '%';
const i = Math.min(4, Math.round(q * 4));
if (i !== last) { if (!this.ticks) this.ticks = Array.prototype.slice.call(document.querySelectorAll('.tick')); this.ticks.forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
if (i !== last && this.hudLabel) { last = i; this.hudLabel.textContent = TR('PAQUET 0x7F3A · ', 'PACKET 0x7F3A · ') + (i + 1) + '/5 ' + names[i]; }
} else if (tr && tr.style.transform) tr.style.transform = '';
this.raf6 = requestAnimationFrame(loop);
};
loop();
}
scrambleEl(el, dur) {
if (!el || el.dataset.busy || el.children.length) return;
const fin = el.dataset.txt || el.textContent;
el.dataset.txt = fin;
el.dataset.busy = '1';
const chars = '01<>/{}[]#$%&*+=?ABCDEFXYZ';
const t0 = performance.now();
const step = (now) => {
const u = Math.min(1, (now - t0) / dur);
const n = Math.floor(u * fin.length);
let out = fin.slice(0, n);
for (let i = n; i < fin.length; i++) out += fin[i] === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0];
el.textContent = out;
if (u < 1) requestAnimationFrame(step); else { el.textContent = fin; delete el.dataset.busy; }
};
requestAnimationFrame(step);
}
startCursor() {
const c = this.cursorEl;
if (!c || this.curOn) return;
this.curOn = true;
let x = -100, y = -100;
const loop = () => {
const tx = this.cx ?? -100, ty = this.cy ?? -100;
x += (tx - x) * 0.18; y += (ty - y) * 0.18;
c.style.transform = 'translate(' + x + 'px,' + y + 'px)';
this.raf3 = requestAnimationFrame(loop);
};
loop();
}

fitCanvas(cv, roKey) {
const ctx = cv.getContext('2d');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
const box = { W: 0, H: 0, ctx: ctx };
const fit = () => { const r = cv.getBoundingClientRect(); box.W = r.width; box.H = r.height; cv.width = Math.max(1, box.W * dpr); cv.height = Math.max(1, box.H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
fit();
if (window.ResizeObserver) { this[roKey] = new ResizeObserver(fit); this[roKey].observe(cv); }
return box;
}
startNN() {
const cv = this.nn;
if (!cv || this.nnOn) return;
this.nnOn = true;
const box = this.fitCanvas(cv, 'ro2');
const ctx = box.ctx;
const sizes = [5, 8, 10, 8, 5];
const inTok = EN ? ['how', 'to deploy', 'fastapi', 'with', 'docker ?'] : ['comment', 'déployer', 'fastapi', 'avec', 'docker ?'];
const outTok = ['1 · Dockerfile', '2 · docker build', '3 · compose up', TR('4 · proxy nginx', '4 · nginx proxy'), '5 · https ✓'];
let seed = 3;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const E = [];
for (let l = 0; l < sizes.length - 1; l++) for (let a = 0; a < sizes[l]; a++) for (let b = 0; b < sizes[l + 1]; b++) E.push({ l: l, a: a, b: b, on: rnd() < 0.3, o: rnd() * 0.3 });
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const t0 = performance.now();
const P = 5.2;
const draw = (now) => {
if (!this.vis(cv)) { this.raf4 = requestAnimationFrame(draw); return; }
const acc = this.props.accent ?? '#FF5A1F';
const W = box.W, H = box.H;
const narrow = W < 700;
const x0 = W * (narrow ? 0.27 : 0.24), x1 = W * (narrow ? 0.6 : 0.74);
const top = 120, bot = H - 60;
const pos = (l, i) => ({ x: x0 + (x1 - x0) * l / (sizes.length - 1), y: top + (bot - top) * (i + 0.5) / sizes[l] });
const t = reduce ? 2.6 : ((now - t0) / 1000) % P;
const wave = t / P * (sizes.length + 1.2) - 0.4;
ctx.clearRect(0, 0, W, H);
ctx.lineWidth = 0.6;
E.forEach((e) => { const A = pos(e.l, e.a), B = pos(e.l + 1, e.b); ctx.strokeStyle = acc; ctx.globalAlpha = 0.07; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); });
E.forEach((e) => { if (!e.on) return; const u = wave - e.l - e.o; if (u < 0 || u > 1) return; const A = pos(e.l, e.a), B = pos(e.l + 1, e.b); ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u, 2, 0, 6.2832); ctx.fill(); });
for (let l = 0; l < sizes.length; l++) for (let i = 0; i < sizes[l]; i++) { const q = pos(l, i); const g = Math.max(0, 1 - Math.abs(wave - l) * 1.2); ctx.globalAlpha = 1; ctx.fillStyle = '#0A0A0B'; ctx.strokeStyle = g > 0.05 ? (l === sizes.length - 1 ? '#4D7CFF' : acc) : '#2A2A2E'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, 6.2832); ctx.fill(); ctx.stroke(); if (g > 0.05) { ctx.globalAlpha = g; ctx.fillStyle = l === sizes.length - 1 ? '#4D7CFF' : acc; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, 6.2832); ctx.fill(); } }
ctx.lineWidth = 0.6;
ctx.font = (narrow ? 10 : 12) + 'px "Geist Mono", ui-monospace, monospace';
ctx.textAlign = 'right';
inTok.forEach((w, i) => { const q = pos(0, i); ctx.globalAlpha = wave < 0.6 ? 1 : 0.55; ctx.fillStyle = '#F2F0EA'; ctx.fillText(w, q.x - 16, q.y + 4); });
ctx.textAlign = 'left';
outTok.forEach((w, i) => { const q = pos(sizes.length - 1, i); const a = Math.max(0, Math.min(1, (wave - (sizes.length - 1) - i * 0.08) * 3)); ctx.globalAlpha = a; ctx.fillStyle = '#4D7CFF'; ctx.fillText(w, q.x + 16, q.y + 4); });
const mid = pos(2, 0);
const docs = Math.max(0, Math.min(1, (wave - 1.2) * 2.5)) * Math.max(0, Math.min(1, (sizes.length + 0.6 - wave) * 2));
ctx.globalAlpha = 1;
ctx.textAlign = 'center';
ctx.fillStyle = '#85827B';
ctx.fillText('chromadb · top-k', mid.x, 62);
for (let k = 0; k < 3; k++) { const dx = mid.x - 54 + k * 54; ctx.strokeStyle = docs > 0.1 ? acc : '#2A2A2E'; ctx.globalAlpha = 0.4 + docs * 0.6; ctx.strokeRect(dx - 18, 72, 36, 22); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(dx, 94); ctx.lineTo(mid.x, mid.y - 8); ctx.stroke(); ctx.setLineDash([]); }
ctx.textAlign = 'left';
ctx.globalAlpha = 1;
if (!reduce) this.raf4 = requestAnimationFrame(draw);
};
this.raf4 = requestAnimationFrame(draw);
}
startGlobe() {
const cv = this.globe;
if (!cv || this.globeOn) return;
this.globeOn = true;
const box = this.fitCanvas(cv, 'ro3');
const ctx = box.ctx;
const rad = Math.PI / 180;
const LBV = [0.39, 9.45], DKR = [14.69, -17.44];
const vec = (p) => [Math.cos(p[0] * rad) * Math.cos(p[1] * rad), Math.cos(p[0] * rad) * Math.sin(p[1] * rad), Math.sin(p[0] * rad)];
const A = vec(LBV), B = vec(DKR);
const om = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
const slerp = (u) => { const s1 = Math.sin((1 - u) * om) / Math.sin(om), s2 = Math.sin(u * om) / Math.sin(om); return [A[0] * s1 + B[0] * s2, A[1] * s1 + B[1] * s2, A[2] * s1 + B[2] * s2]; };
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Un vol Libreville → Dakar : roulage, décollage, croisière, atterrissage.
const WAIT = 0.9, FLIGHT = 6.4, STAY = 2.6;            // secondes
const KM = Math.round(om * 6371 / 100) * 100;
const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lift = (u) => 0.17 * smooth(0.07, 0.36, u) * (1 - smooth(0.64, 0.93, u));
// Avion de ligne vu de dessus, nez vers la droite, long de 2 unités.
const half = [[1, 0], [0.92, 0.07], [0.72, 0.11], [0.24, 0.12], [-0.3, 0.96], [-0.5, 0.96], [-0.18, 0.12], [-0.62, 0.1], [-0.86, 0.42], [-1, 0.42], [-0.88, 0.07], [-0.97, 0]];
const shape = half.concat(half.slice(1, -1).reverse().map((q) => [q[0], -q[1]]));
const plane = (x, y, angle, size, fill, details) => {
ctx.save();
ctx.translate(x, y); ctx.rotate(angle); ctx.scale(size, size);
ctx.fillStyle = fill;
ctx.beginPath(); shape.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill();
if (details) {
ctx.fillRect(-0.02, 0.36, 0.3, 0.12); ctx.fillRect(-0.02, -0.48, 0.3, 0.12);   // réacteurs
ctx.fillStyle = details; ctx.fillRect(-0.98, -0.045, 0.4, 0.09);               // dérive
ctx.fillStyle = '#4D7CFF'; ctx.fillRect(0.74, -0.05, 0.12, 0.1);               // cockpit
}
ctx.restore();
};
// Carte du monde (contours et noms Natural Earth, domaine public), chargée une fois.
let monde = null;
fetch((EN ? '../' : '') + 'assets/monde.json?v=202612090400').then((r) => r.json()).then((list) => {
monde = list.map((c) => ({
name: EN ? c[1] : c[0], key: c[2],
rings: c[3].map((f) => {
const lonlat = [], vecs = [], box = [180, 90, -180, -90];
for (let i = 0; i < f.length; i += 2) { const x = f[i], y = f[i + 1]; lonlat.push([x, y]); vecs.push(vec([y, x])); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
return { lonlat: lonlat, vecs: vecs, box: box };
}),
}));
if (reduce) requestAnimationFrame(draw);
}).catch(() => {});
// Le visiteur peut faire tourner le globe ; sinon la caméra suit l'avion.
const mod = (a) => (((a + 180) % 360) + 360) % 360 - 180;
const geo = { R: 1, cx: 0, cy: 0, lon: 7, lat: 8 };
let view = null, drag = null, mouse = null, pinch = null, zoom = 1, tipUntil = 0, cam = null;
// La carte est dessinée à part et réutilisée tant que le globe n'a pas tourné.
const layer = document.createElement('canvas'), lctx = layer.getContext('2d');
let layerKey = '';
const local = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * box.W / r.width, y: (e.clientY - r.top) * box.H / r.height }; };
const onGlobe = (q) => q && Math.hypot(q.x - geo.cx, q.y - geo.cy) <= geo.R;
const redraw = () => { if (reduce) requestAnimationFrame(draw); };
const countryAt = (q) => {
if (!monde || !onGlobe(q)) return null;
const x = (q.x - geo.cx) / geo.R, y = (geo.cy - q.y) / geo.R, z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
const sl = Math.sin(geo.lat * rad), cl = Math.cos(geo.lat * rad);
const lat = Math.asin(Math.max(-1, Math.min(1, cl * y + sl * z))) / rad;
const lon = mod(geo.lon + Math.atan2(x, cl * z - sl * y) / rad);
return monde.find((c) => c.rings.some((g) => {
if (lon < g.box[0] || lat < g.box[1] || lon > g.box[2] || lat > g.box[3]) return false;
let inside = false;
for (let i = 0, j = g.lonlat.length - 1; i < g.lonlat.length; j = i++) { const a = g.lonlat[i], b = g.lonlat[j]; if ((a[1] > lat) !== (b[1] > lat) && lon < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
return inside;
})) || null;
};
// Le globe se manipule à la souris, au doigt (un doigt tourne, deux zooment) ou avec les boutons.
const setZoom = (z) => { zoom = Math.max(1, Math.min(3.5, z)); if (view) view.idle = 0; redraw(); };
const rotate = (q) => {
const dx = q.x - drag.x, dy = q.y - drag.y, k = 1 / (geo.R * rad);
drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = q.x; drag.y = q.y;
if (drag.moved <= 4) return;
view = { lon: mod(geo.lon - dx * k), lat: Math.max(-89, Math.min(89, geo.lat + dy * k)), idle: 0 };
geo.lon = view.lon; geo.lat = view.lat; mouse = null;
redraw();
};
cv.style.touchAction = 'pan-y';
cv.style.userSelect = 'none';
cv.style.webkitUserSelect = 'none';
cv.style.webkitTouchCallout = 'none';
// Un geste commencé sur le globe le manipule ; à côté, la page défile normalement.
const fingers = (e) => Array.from(e.touches).map(local);
const spread = (f) => Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) || 1;
cv.addEventListener('touchstart', (e) => {
const f = fingers(e);
mouse = null;
if (!f.some(onGlobe)) return;
e.preventDefault();
if (f.length > 1) { pinch = { d: spread(f), z: zoom }; drag = null; } else drag = { x: f[0].x, y: f[0].y, moved: 0 };
}, { passive: false });
cv.addEventListener('touchmove', (e) => {
if (!pinch && !drag) return;
e.preventDefault();
const f = fingers(e);
if (pinch && f.length > 1) setZoom(pinch.z * spread(f) / pinch.d); else if (drag) rotate(f[0]);
}, { passive: false });
const touchStop = (e) => {
const f = fingers(e);
if (pinch) { if (f.length < 2) { pinch = null; drag = f.length ? { x: f[0].x, y: f[0].y, moved: 9 } : null; } return; }
// un appui sans glisser affiche le nom du pays pendant quelques secondes
if (drag && drag.moved <= 4 && e.type === 'touchend') { mouse = { x: drag.x, y: drag.y }; tipUntil = performance.now() + 4000; }
drag = null;
redraw();
};
cv.addEventListener('touchend', touchStop);
cv.addEventListener('touchcancel', touchStop);
cv.addEventListener('pointerdown', (e) => {
if (e.pointerType === 'touch') return;
const q = local(e);
if (!onGlobe(q) || e.button !== 0) return;
e.preventDefault();
drag = { x: q.x, y: q.y, moved: 0 };
try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', (e) => {
if (e.pointerType === 'touch') return;
const q = local(e);
if (drag) { rotate(q); cv.style.cursor = 'grabbing'; } else { mouse = q; tipUntil = 0; cv.style.cursor = onGlobe(q) ? 'grab' : ''; redraw(); }
});
cv.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return; drag = null; cv.style.cursor = onGlobe(local(e)) ? 'grab' : ''; redraw(); });
cv.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !drag) { mouse = null; redraw(); } });
// pincement sur un pavé tactile (la molette seule continue de faire défiler la page)
cv.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.01)); }, { passive: false });
const controls = document.createElement('div');
controls.className = 'globe-ctl';
[['+', TR('Zoomer', 'Zoom in'), () => setZoom(zoom * 1.45)],
 ['−', TR('Dézoomer', 'Zoom out'), () => setZoom(zoom / 1.45)],
 ['⟲', TR('Revenir sur le vol', 'Back to the flight'), () => { view = null; mouse = null; setZoom(1); }]].forEach((b) => {
const el = document.createElement('button');
el.type = 'button'; el.textContent = b[0]; el.title = b[1]; el.setAttribute('aria-label', b[1]);
el.addEventListener('click', b[2]);
controls.appendChild(el);
});
cv.parentElement.appendChild(controls);
let clock = 0, prev = 0;
const altitude = (u) => lift(u) / zoom;
const draw = (now) => {
const rect = cv.getBoundingClientRect();
const seen = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0) > rect.width * 0.45 && Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0) > rect.height * 0.45;
const dt = prev ? Math.min(0.064, (now - prev) / 1000) : 0;
prev = now;
if (!this.vis(cv)) { this.raf5 = requestAnimationFrame(draw); return; }
// Le vol n'avance que lorsque le globe est à l'écran, pour que le décollage soit vu.
if (seen) clock += dt; else if (rect.left > window.innerWidth || rect.top > window.innerHeight) clock = 0;
const acc = this.props.accent ?? '#FF5A1F';
if (tipUntil && now > tipUntil) { mouse = null; tipUntil = 0; }
const W = box.W, H = box.H, R0 = Math.min(W, H) * 0.43, R = R0 * zoom, cx = W / 2, cy = H / 2 - 4;
const t = reduce ? 3 : clock;
const cyc = t % (WAIT + FLIGHT + STAY);
const raw = reduce ? 0.55 : Math.max(0, Math.min(1, (cyc - WAIT) / FLIGHT));
const u = raw * raw * (3 - 2 * raw);                    // accélère puis freine
const at = slerp(u), close = smooth(1, 1.7, zoom);       // vue large : cadrage d'ensemble ; dès qu'on zoome, la caméra suit l'avion
const wideLon = 7 - 22 * smooth(0, 1, u);
const autoLon = wideLon + mod(Math.atan2(at[1], at[0]) / rad - wideLon) * close, autoLat = 8 + (Math.asin(at[2]) / rad - 8) * close;
if (view && !drag && !pinch && !onGlobe(mouse) && !reduce) {
view.idle += dt;
// après quelques secondes sans y toucher, retour en douceur sur le vol
if (view.idle > 8) {
const k = Math.min(1, dt * 2.5), gap = mod(autoLon - view.lon);
view.lon = mod(view.lon + gap * k); view.lat += (autoLat - view.lat) * k;
if (Math.abs(gap) < 0.5 && Math.abs(autoLat - view.lat) < 0.5) view = null;
}
} else if (view) view.idle = 0;
if (!seen && (rect.left > window.innerWidth || rect.bottom < 0 || rect.top > window.innerHeight)) { view = null; mouse = null; zoom = 1; }
const step = (a) => Math.round(a * 5) / 5;
// la caméra glisse vers sa cible (elle ne saute pas quand un nouveau vol recommence)
if (!cam) cam = { lon: autoLon, lat: autoLat };
if (view) { cam.lon = view.lon; cam.lat = view.lat; }
else { const e = 1 - Math.exp(-Math.min(dt, 0.1) * 6); cam.lon = mod(cam.lon + mod(autoLon - cam.lon) * e); cam.lat += (autoLat - cam.lat) * e; if (reduce) { cam.lon = autoLon; cam.lat = autoLat; } }
const lon0 = step(cam.lon), lat0 = step(cam.lat);
geo.R = R; geo.cx = cx; geo.cy = cy; geo.lon = cam.lon; geo.lat = cam.lat;
const sl = Math.sin(lat0 * rad), cl = Math.cos(lat0 * rad);
const so = Math.sin(lon0 * rad), co = Math.cos(lon0 * rad);
const proj3 = (v, h) => { const east = v[1] * co - v[0] * so, front = v[0] * co + v[1] * so; const y = cl * v[2] - sl * front, z = sl * v[2] + cl * front; const k = R * (1 + (h || 0)); return { x: cx + east * k, y: cy - y * k, z: z }; };
const proj = (lat, lon) => proj3(vec([lat, lon]), 0);
const line = (pts, g) => { let on = false; g.beginPath(); pts.forEach((q) => { if (q.z > 0) { if (on) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); on = true; } else on = false; }); g.stroke(); };
// Un point de la face cachée est ramené sur le bord du globe.
const land = (g, c, fill, stroke, width) => {
g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = width;
c.rings.forEach((ring) => {
const pts = ring.vecs.map((v) => proj3(v, 0));
if (!pts.some((q) => q.z > 0)) return;
g.beginPath();
pts.forEach((q, i) => { let x = q.x, y = q.y; if (q.z <= 0) { const d = Math.hypot(x - cx, y - cy) || 1; x = cx + (x - cx) * R / d; y = cy + (y - cy) * R / d; } if (i) g.lineTo(x, y); else g.moveTo(x, y); });
g.closePath(); g.fill(); g.stroke();
});
};
const paintBase = (g) => {
g.strokeStyle = '#2A2A2E'; g.lineWidth = 1; g.globalAlpha = 1;
g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.stroke();
g.lineWidth = 0.6;
g.strokeStyle = '#1E1E22';
for (let la = -75; la <= 75; la += 15) { const pts = []; for (let lo = -180; lo <= 180; lo += 5) pts.push(proj(la, lo)); line(pts, g); }
for (let lo = -180; lo < 180; lo += 15) { const pts = []; for (let la = -90; la <= 90; la += 5) pts.push(proj(la, lo)); line(pts, g); }
if (monde) {
monde.forEach((c) => {
if (c.key === 'gabon') land(g, c, 'rgba(77,124,255,.55)', '#4D7CFF', 1.2);
else if (c.key === 'senegal') land(g, c, 'rgba(255,90,31,.55)', acc, 1.2);
else land(g, c, '#17171B', '#45454E', 0.7);
});
}
};
const key = [lon0, lat0, R.toFixed(2), cx, cy, cv.width, cv.height, acc, !!monde].join();
if (key !== layerKey) {
layerKey = key;
layer.width = cv.width; layer.height = cv.height;
lctx.setTransform(ctx.getTransform());
paintBase(lctx);
}
ctx.clearRect(0, 0, W, H);
ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(layer, 0, 0); ctx.restore();
const hover = drag && drag.moved > 4 ? null : countryAt(mouse);
if (hover) land(ctx, hover, 'rgba(242,240,234,.22)', '#F2F0EA', 1.4);
// route prévue en pointillés
ctx.globalAlpha = 0.45; ctx.strokeStyle = '#85827B'; ctx.lineWidth = 1; ctx.setLineDash([3, 6]);
line(Array.from({ length: 41 }, (_, i) => proj3(slerp(i / 40), 0)), ctx);
ctx.setLineDash([]);
// les deux pistes
const shown = (q) => q.z > 0 || Math.hypot(q.x - cx, q.y - cy) > R;
[[0, 0.07], [0.93, 1]].forEach((seg) => { const p0 = proj3(slerp(seg[0]), 0), p1 = proj3(slerp(seg[1]), 0); if (p0.z <= 0 || p1.z <= 0) return; ctx.globalAlpha = 0.9; ctx.strokeStyle = '#3A3A40'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); ctx.strokeStyle = '#F2F0EA'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); ctx.setLineDash([]); });
// traînée
const N = 90;
ctx.strokeStyle = '#4D7CFF'; ctx.lineWidth = 2;
let last = null;
for (let i = 0; i <= N; i++) {
const k = (i / N) * u, q = proj3(slerp(k), altitude(k));
if (last && shown(q) && shown(last)) { ctx.globalAlpha = 0.15 + 0.85 * (i / N); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
last = q;
}
ctx.globalAlpha = 1;
ctx.font = '12px "Geist Mono", ui-monospace, monospace';
[[LBV, 'Libreville', '#4D7CFF'], [DKR, 'Dakar', acc]].forEach((m, i) => {
const q = proj(m[0][0], m[0][1]); if (q.z <= 0) return;
const active = (i === 0 && raw === 0) || (i === 1 && raw === 1);
ctx.fillStyle = m[2]; ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, 6.2832); ctx.fill();
ctx.strokeStyle = m[2]; ctx.lineWidth = 1.2;
const wave = (t * 0.9) % 1;
ctx.globalAlpha = active ? 1 - wave : 0.35; ctx.beginPath(); ctx.arc(q.x, q.y, active ? 9 + wave * 22 : 10, 0, 6.2832); ctx.stroke();
ctx.globalAlpha = 1; ctx.fillStyle = '#F2F0EA'; ctx.fillText(m[1], q.x + (i ? 6 : 14), q.y + (i ? -24 : 20));
});
// l'avion et son ombre
const h = altitude(u), e = Math.max(0, Math.min(0.99, u));
const here = proj3(slerp(e), h), next = proj3(slerp(e + 0.01), altitude(e + 0.01));
const ground = proj3(slerp(e), 0), ahead = proj3(slerp(e + 0.01), 0);
const size = R0 * Math.sqrt(zoom) * (0.058 + 0.36 * h * zoom);
if (ground.z > 0) plane(ground.x + h * R * 0.22, ground.y + h * R * 0.42, Math.atan2(ahead.y - ground.y, ahead.x - ground.x), size * 0.8, 'rgba(77,124,255,' + (0.45 * smooth(0, 0.04, h)).toFixed(3) + ')');
ctx.globalAlpha = reduce || raw > 0 ? 1 : Math.min(1, cyc / 0.4);
if (shown(here)) plane(here.x, here.y, Math.atan2(next.y - here.y, next.x - here.x), size, '#F2F0EA', acc);
ctx.globalAlpha = 1;
const status = raw === 0 ? TR('PRÊT AU DÉPART · LIBREVILLE', 'READY FOR DEPARTURE · LIBREVILLE') : raw === 1 ? TR('BIEN ARRIVÉ À DAKAR', 'LANDED IN DAKAR') : u < 0.3 ? TR('DÉCOLLAGE', 'TAKE-OFF') : u > 0.7 ? TR('ATTERRISSAGE', 'LANDING') : TR('EN VOL · ', 'IN FLIGHT · ') + KM.toLocaleString(EN ? 'en-US' : 'fr-FR') + ' km';
if (hover) {
const w = ctx.measureText(hover.name).width + 20;
const x = Math.max(4, Math.min(W - w - 4, mouse.x - w / 2)), y = mouse.y > 48 ? mouse.y - 38 : mouse.y + 20;
ctx.fillStyle = '#F2F0EA'; ctx.fillRect(x, y, w, 24);
ctx.fillStyle = '#050505'; ctx.fillText(hover.name, x + 10, y + 16);
}
ctx.textAlign = 'center';
if (zoom > 1) { const fade = ctx.createLinearGradient(0, H - 70, 0, H - 12); fade.addColorStop(0, 'rgba(5,5,5,0)'); fade.addColorStop(1, '#050505'); ctx.fillStyle = fade; ctx.fillRect(0, H - 70, W, 70); }
ctx.fillStyle = raw === 1 ? acc : '#85827B'; ctx.fillText(status, cx, Math.min(H - 28, cy + R + 18)); ctx.textAlign = 'left';
if (!reduce) this.raf5 = requestAnimationFrame(draw);
};
this.raf5 = requestAnimationFrame(draw);
}
runCmd(raw) {
const cmd = (raw || '').trim();
const st = this.state || {};
let lines = (st.lines || this.initLines()).slice();
if (cmd === '') return;
const c = cmd.toLowerCase();
const out = (t, color) => lines.push({ text: t, color: color || '#CFCCC4' });
lines.push({ text: TR('visiteur@roland:~$ ', 'visitor@roland:~$ ') + cmd, color: '#85827B' });
const pad = (x, n) => (x + '                              ').slice(0, n);
if (c === 'clear') lines = [];
else if (c === 'help') {
out(TR('commandes disponibles :', 'available commands:'));
[['battle', TR('arène : battle royale des IA', 'arena: AI battle royale')], ['battle stack', TR('la même, entre les outils de ma stack', 'the same, between my stack\'s tools')], ['whoami', TR('qui je suis', 'who I am')], [TR('projets', 'projects'), TR('ce que j\'ai livré', 'what I have shipped')], ['stack', TR('mes outils', 'my tools')], ['contact', TR('me joindre', 'get in touch')], ['ls', TR('explorer', 'explore')], ['clear', TR('nettoyer l\'écran', 'clear the screen')]].forEach((r) => out('  ' + pad(r[0], 14) + r[1]));
}
else if (c === 'battle' || c === 'bataille' || c.indexOf('battle ') === 0 || c.indexOf('bataille ') === 0) {
const mode = c.indexOf('stack') >= 0 ? 'stack' : 'ai';
this.setState({ lines: lines, input: '' });
if (window.RMBattle) window.RMBattle.inTerminal(mode, (t, col) => this.termPrint(t, col), () => this.termPrint(TR('→ version animée : bouton ARÈNE dans le menu', '→ animated version: ARENA button in the menu'), '#85827B'));
return;
}
else if (c === 'whoami') out(TR('Guy Roland Mombo Ndinga, Data & AI Engineer et full-stack, étudiant en L3 Big Data au DIT (Dakar), co-fondateur de Yokkute Labs. Disponible : stage, alternance, CDI, CDD, freelance.', 'Guy Roland Mombo Ndinga, Data & AI Engineer and full-stack developer, final-year Big Data student at DIT (Dakar), co-founder of Yokkute Labs. Available: internship, apprenticeship, permanent, fixed-term, freelance.'));
else if (c === 'projets' || c === 'projects' || c === 'ls projets' || c === 'ls projects') {
[['wemmo', 'next.js · fastapi · ia', 'production', 1], ['wemmo-entr.', 'next.js · fastapi · ia', 'production', 1], ['kairos', 'flutter · fastapi · next.js', TR('live · google play', 'live · google play'), 1], ['medicalpro', 'node.js · medusa', 'production', 1], ['biblioticket', 'ci/cd · kubernetes', TR('en ligne', 'live'), 1], ['u-sen', 'airflow · flask', TR('en dév.', 'in dev'), 0], [TR('ferme-intel.', 'smart-farm'), 'kafka · spark · airflow', TR('académique', 'academic'), 0], ['sira', 'flutter · wave', TR('en dév.', 'in dev'), 0], ['kursbot', 'rag · chromadb', 'lab', 0], ['infra', TR('vps debian durci', 'hardened debian vps'), TR('en service', 'running'), 1]].forEach((r) => out(pad(r[0], 14) + pad(r[1], 26) + '[' + r[2] + ']', r[3] ? '#F2F0EA' : '#CFCCC4'));
}
else if (c === 'stack') { out('lang   typescript javascript python dart sql bash'); out('data   pandas pyspark scikit-learn airflow kafka streamlit'); out(TR('ia     api llm · ollama · rag · chromadb · agents de code', 'ai     llm apis · ollama · rag · chromadb · coding agents')); out('back   node.js medusa fastapi flask postgresql redis pytest'); out('front  react next.js vite tailwind flutter riverpod'); out('ops    docker compose k3d github-actions jenkins caddy nginx'); out(TR('sécu   hardening ufw fail2ban ssh-clés certbot burp-suite', 'sec    hardening ufw fail2ban key-only-ssh certbot burp-suite')); }
else if (c === 'contact') { out('email    guyroland879@gmail.com', '#F2F0EA'); out('github   github.com/Marlin241', '#F2F0EA'); out('linkedin linkedin.com/in/guy-roland-mombo-ndinga-39324238a', '#F2F0EA'); }
else if (c === 'ls') out(TR('projets/   stack/   contact.txt   secrets.env', 'projects/   stack/   contact.txt   secrets.env'));
else if (c.indexOf('cat secrets') === 0 || c.indexOf('sudo') === 0) out(TR('permission refusée. bien essayé : ce serveur est durci.', 'permission denied. nice try: this server is hardened.'), '#4D7CFF');
else if (c === 'cat contact.txt') out('guyroland879@gmail.com · github.com/Marlin241', '#F2F0EA');
else out(TR('commande introuvable : ', 'command not found: ') + cmd + TR(' (tapez help)', ' (type help)'), '#4D7CFF');
this.setState({ lines: lines, input: '' });
setTimeout(() => { if (this.termOut) this.termOut.scrollTop = this.termOut.scrollHeight; }, 0);
}
termPrint(t, color) {
const st = this.state || {};
const lines = (st.lines || this.initLines()).concat([{ text: t, color: color || '#CFCCC4' }]);
this.setState({ lines: lines });
setTimeout(() => { if (this.termOut) this.termOut.scrollTop = this.termOut.scrollHeight; }, 0);
}
initLines() {
return [{ text: TR('roland_mombo shell 1.0 · connecté depuis Dakar', 'roland_mombo shell 1.0 · connected from Dakar'), color: '#85827B' }, { text: TR('tapez help pour la liste des commandes, ou essayez battle.', 'type help to list the commands, or try battle.'), color: '#CFCCC4' }];
}
startCrane() {
const st = this.stage;
if (!st || this.craneOn) return;
this.craneOn = true;
const B = this.blocks || [];
const L = this.LAYERS.length;
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, u) => a + (b - a) * u;
const D = 2.7, HOLD = 3, FADE = 0.8, T = L * D + HOLD + FADE;
const t0 = performance.now();
let lastI = -1;
const tick = (now) => {
if (!this.vis(st)) { this.raf2 = requestAnimationFrame(tick); return; }
const acc = this.props.accent ?? '#FF5A1F';
const W = st.clientWidth, H = st.clientHeight;
const bw = Math.min(220, W * 0.36), bh = 42, gy = H - 37;
const pickX = W * 0.2, towX = W * 0.56, jib = 76;
const safe = gy - (L + 1) * bh - 18;
const top = (k) => gy - (k + 1) * bh;
const pickTop = gy - bh;
const t = reduce ? L * D + 0.1 : ((now - t0) / 1000) % T;
const building = t < L * D;
const i = Math.min(L - 1, Math.floor(t / D));
const p = building ? (t - i * D) / D : 1;
const seg = (a, b) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))));
let tx = towX, hy = safe, carry = false, ang = 0;
if (building) {
tx = p < 0.18 ? lerp(towX, pickX, seg(0, 0.18)) : p < 0.46 ? pickX : p < 0.66 ? lerp(pickX, towX, seg(0.46, 0.66)) : towX;
if (p < 0.18) hy = safe;
else if (p < 0.32) hy = lerp(safe, pickTop, seg(0.18, 0.32));
else if (p < 0.46) hy = lerp(pickTop, safe, seg(0.32, 0.46));
else if (p < 0.66) hy = safe;
else if (p < 0.82) hy = lerp(safe, top(i), seg(0.66, 0.82));
else if (p < 0.9) hy = top(i);
else hy = lerp(top(i), safe, seg(0.9, 1));
carry = p >= 0.32 && p < 0.86;
if (p >= 0.46 && p < 0.66) ang = Math.sin(seg(0.46, 0.66) * Math.PI) * -6;
else if (p >= 0.66 && p < 0.8) ang = Math.sin(seg(0.66, 0.8) * Math.PI * 2) * 2;
}
if (this.trolley) this.trolley.style.transform = 'translateX(' + (tx - 14) + 'px)';
if (this.cable) { this.cable.style.transform = 'translateX(' + tx + 'px)'; this.cable.style.height = Math.max(0, hy - jib - 14) + 'px'; }
if (this.hook) this.hook.style.transform = 'translate(' + (tx - 8) + 'px,' + (hy - 15) + 'px)';
const fadeOut = !building && t > L * D + HOLD ? 1 - (t - L * D - HOLD) / FADE : 1;
for (let k = 0; k < L; k++) {
const el = B[k];
if (!el) continue;
let x = towX - bw / 2, y = top(k), op = fadeOut, rot = 0, active = false;
if (building) {
if (k < i || (k === i && p >= 0.86)) { op = 1; if (k === i) y += Math.sin(Math.min(1, (p - 0.86) / 0.14) * Math.PI) * -3; }
else if (k === i) {
if (carry) { x = tx - bw / 2; y = hy; rot = ang; active = true; }
else { x = pickX - bw / 2; y = pickTop; op = p < 0.18 ? seg(0, 0.18) : 1; }
} else { x = pickX - bw / 2; y = pickTop; op = 0; }
}
el.style.width = bw + 'px';
el.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg)';
el.style.opacity = op;
el.style.borderColor = active ? acc : '#2A2A2E';
el.style.boxShadow = active ? '0 18px 40px -18px ' + acc : 'none';
}
if (this.done) { this.done.style.opacity = building ? 0 : fadeOut; this.done.style.transform = 'translate(' + (towX - bw / 2) + 'px,' + (top(L - 1) - 28) + 'px)'; }
if (this.hud && i !== lastI && building) { lastI = i; this.hud.textContent = TR('> crane.lift(couche ', '> crane.lift(layer ') + (i + 1) + '/' + L + ' : ' + this.LAYERS[i].name + ')'; }
if (this.hud && !building && lastI !== -2) { lastI = -2; this.hud.textContent = '> ' + L + '/' + L + TR(' couches en place · status 200', ' layers in place · status 200'); }
if (!reduce) this.raf2 = requestAnimationFrame(tick);
};
this.raf2 = requestAnimationFrame(tick);
}

renderVals() {
if (!this.LAYERS) {
this.LAYERS = [
{ name: 'Debian', tag: 'os · hardening', bg: '#111113', tagColor: '#FF5A1F' },
{ name: 'Docker', tag: 'conteneurs', bg: '#111113', tagColor: '#9A978F' },
{ name: 'Caddy · Nginx', tag: 'https · proxy', bg: '#111113', tagColor: '#9A978F' },
{ name: 'PostgreSQL · Redis', tag: 'données', bg: '#141416', tagColor: '#9A978F' },
{ name: 'FastAPI', tag: 'api', bg: '#141416', tagColor: '#9A978F' },
{ name: 'Airflow · Kafka', tag: 'pipelines', bg: '#17171A', tagColor: '#4D7CFF' },
{ name: 'LLM · RAG', tag: 'ia', bg: '#17171A', tagColor: '#4D7CFF' },
{ name: 'Flutter', tag: 'produit', bg: '#1C1C20', tagColor: '#FF5A1F' }
];
this.blocks = [];
this.layerItems = this.LAYERS.map((l, k) => ({ ...l, ref: (el) => { this.blocks[k] = el; } }));
}
const st = this.state || {};
const horiz = st.horiz != null ? st.horiz : this.isHoriz();
const vw = st.vw || (typeof document !== 'undefined' ? document.documentElement.clientWidth : 1440);
const vh = st.vh || (typeof window !== 'undefined' ? window.innerHeight : 900);
const SH = horiz ? vh : 880;
return {
accent: this.props.accent ?? '#FF5A1F',
journeyStyle: horiz ? 'position: relative; height: ' + Math.round(SH + 4 * SH * 1.2) + 'px' : 'position: relative',
stickyStyle: horiz ? 'position: sticky; top: 0; height: ' + SH + 'px; overflow: hidden' : 'position: relative',
trackStyle: horiz ? 'display: flex; width: ' + (5 * vw) + 'px; height: 100%; will-change: transform' : 'display: flex; flex-direction: column',
sceneStyle: horiz ? 'flex: none; width: ' + vw + 'px; height: 100%; --sh: ' + SH + 'px' : 'width: 100%; min-height: 880px; --sh: 880px; border-bottom: 1px solid #141416',
hudStyle: horiz ? 'display: flex' : 'display: none',
phoneZoom: Math.max(0.6, Math.min(1, (SH - 190) / 640)).toFixed(3),
layers: this.layerItems,
journeyRef: (el) => { if (el && el !== this.jEl) { this.jEl = el; setTimeout(() => this.startJourney(), 0); } },
trackRef: (el) => { if (el) this.trEl = el; },
hudLabelRef: (el) => { if (el) this.hudLabel = el; },
hudFillRef: (el) => { if (el) this.hudFill = el; },
hudDotRef: (el) => { if (el) this.hudDot = el; },
pRef: (el) => { if (el && el !== this.pcv) { this.pcv = el; setTimeout(() => this.startParticles(), 0); } },
pmove: (e) => { const r = e.currentTarget.getBoundingClientRect(); this.pmx = e.clientX - r.left; this.pmy = e.clientY - r.top; },
pleave: () => { this.pmx = null; this.pmy = null; },
stageRef: (el) => { if (el && el !== this.stage) { this.stage = el; setTimeout(() => this.startCrane(), 0); } },
trolleyRef: (el) => { if (el) this.trolley = el; },
cableRef: (el) => { if (el) this.cable = el; },
hookRef: (el) => { if (el) this.hook = el; },
hudRef: (el) => { if (el) this.hud = el; },
doneRef: (el) => { if (el) this.done = el; },
clockRef: (el) => { if (el && el !== this.clock) { this.clock = el; clearInterval(this.clockT); const tick = () => { try { this.clock.textContent = new Date().toLocaleTimeString('fr-FR', { timeZone: 'Africa/Dakar', hour12: false }); } catch (err) { this.clock.textContent = new Date().toISOString().slice(11, 19); } }; tick(); this.clockT = setInterval(tick, 1000); } },
nnRef: (el) => { if (el && el !== this.nn) { this.nn = el; setTimeout(() => this.startNN(), 0); } },
globeRef: (el) => { if (el && el !== this.globe) { this.globe = el; setTimeout(() => this.startGlobe(), 0); } },
cursorRef: (el) => { if (el && el !== this.cursorEl) { this.cursorEl = el; this.startCursor(); } },
termOutRef: (el) => { if (el) this.termOut = el; },
termLines: st.lines || this.initLines(),
termInput: st.input || '',
termChange: (e) => this.setState({ input: e.target.value }),
termKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.runCmd(e.currentTarget.value); } },
termChips: ['help', 'whoami', 'projets', 'stack', 'contact', 'sudo rm -rf /'].map((c) => ({ label: c, run: () => this.runCmd(c) })),
cur: (e) => {
this.cx = e.clientX; this.cy = e.clientY;
const c = this.cursorEl;
if (!c) return;
const hot = e.target && e.target.closest && e.target.closest('a, button, summary');
if (hot !== this.hot) { this.hot = hot; c.style.width = c.style.height = hot ? '64px' : '34px'; c.style.margin = hot ? '-32px 0 0 -32px' : '-17px 0 0 -17px'; c.style.background = hot ? 'rgba(255,90,31,0.12)' : 'transparent'; }
},
scramble: (e) => this.scrambleEl(e.currentTarget, 450),
mag: (e) => { const el = e.currentTarget; const r = el.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); el.style.transform = 'translate(' + dx * 0.25 + 'px,' + dy * 0.35 + 'px)'; },
goScene: (e) => { e.stopPropagation(); this.goScene(+e.currentTarget.dataset.scene); },
lineClick: (e) => { const r = e.currentTarget.getBoundingClientRect(); this.goScene(Math.max(0, Math.min(4, Math.round((e.clientX - r.left) / r.width * 4)))); },
magOut: (e) => { e.currentTarget.style.transform = ''; }
};
}
}

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
const C = new Component();
C.props = { accent: (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#FF5A1F' };
C.state = {};
const dyn = $$('[data-dyn]');
const pre = $$('[data-dyn-prefix]');
pre.forEach((el) => { el.dataset.base = (el.getAttribute('style') || '').replace(/^display: none; /, ''); });
const termOut = $('[data-ref="termOutRef"]');
const termIn = $('#term-in');
function renderTerm(v) {
  if (!termOut) return;
  termOut.textContent = '';
  v.termLines.forEach((l) => { const d = document.createElement('div'); d.style.color = l.color; d.textContent = l.text; termOut.appendChild(d); });
  if (termIn && termIn.value !== v.termInput) termIn.value = v.termInput;
}
function render() {
  const v = C.renderVals();
  dyn.forEach((el) => el.setAttribute('style', v[el.dataset.dyn]));
  pre.forEach((el) => el.setAttribute('style', v[el.dataset.dynPrefix] + '; ' + el.dataset.base));
  document.documentElement.style.setProperty('--pz', v.phoneZoom);
  renderTerm(v);
  return v;
}
C.setState = function (o) { Object.assign(this.state, o); render(); };
const v = render();
$$('[data-ref]').forEach((el) => { const f = v[el.dataset.ref]; if (typeof f === 'function') f(el); });
$$('[data-block]').forEach((el) => { C.layerItems[+el.dataset.block].ref(el); });
document.addEventListener('pointermove', v.cur, { passive: true });
$$('[data-scramble]').forEach((el) => el.addEventListener('mouseenter', v.scramble));
$$('.mag').forEach((el) => { el.addEventListener('mousemove', v.mag); el.addEventListener('mouseleave', v.magOut); });
const hero = $('#top');
if (hero) { hero.addEventListener('mousemove', v.pmove); hero.addEventListener('mouseleave', v.pleave); hero.addEventListener('touchmove', (e) => { const t = e.touches[0]; const r = hero.getBoundingClientRect(); C.pmx = t.clientX - r.left; C.pmy = t.clientY - r.top; }, { passive: true }); hero.addEventListener('touchend', v.pleave); }
if (termIn) {
  termIn.addEventListener('input', (e) => { C.state.input = e.target.value; });
  termIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); C.runCmd(termIn.value); } });
}
$$('.tick').forEach((b) => b.addEventListener('click', v.goScene));
const hl = $('.hudline'); if (hl) hl.addEventListener('click', v.lineClick);
$$('[data-cmd]').forEach((b) => b.addEventListener('click', () => C.runCmd(b.dataset.cmd)));
C.componentDidMount();
})();
