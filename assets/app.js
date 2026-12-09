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
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const dots = [];
for (let i = 0; i < 420; i++) dots.push([Math.asin(2 * rnd() - 1) / rad, rnd() * 360 - 180]);
const vec = (p) => [Math.cos(p[0] * rad) * Math.cos(p[1] * rad), Math.cos(p[0] * rad) * Math.sin(p[1] * rad), Math.sin(p[0] * rad)];
const A = vec(LBV), B = vec(DKR);
const om = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
const slerp = (u) => { const s1 = Math.sin((1 - u) * om) / Math.sin(om), s2 = Math.sin(u * om) / Math.sin(om); return [A[0] * s1 + B[0] * s2, A[1] * s1 + B[1] * s2, A[2] * s1 + B[2] * s2]; };
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const t0 = performance.now();
const draw = (now) => {
if (!this.vis(cv)) { this.raf5 = requestAnimationFrame(draw); return; }
const acc = this.props.accent ?? '#FF5A1F';
const W = box.W, H = box.H, R = Math.min(W, H) * 0.38, cx = W / 2, cy = H / 2 - 6;
const t = reduce ? 3 : (now - t0) / 1000;
const lon0 = -4 + Math.sin(t * 0.25) * 28, lat0 = 8;
const sl = Math.sin(lat0 * rad), cl = Math.cos(lat0 * rad);
const proj3 = (v, h) => { const lon = Math.atan2(v[1], v[0]) - lon0 * rad, lat = Math.asin(v[2]); const x = Math.cos(lat) * Math.sin(lon), y = cl * Math.sin(lat) - sl * Math.cos(lat) * Math.cos(lon), z = sl * Math.sin(lat) + cl * Math.cos(lat) * Math.cos(lon); const k = R * (1 + (h || 0)); return { x: cx + x * k, y: cy - y * k, z: z }; };
const proj = (lat, lon) => proj3(vec([lat, lon]), 0);
ctx.clearRect(0, 0, W, H);
ctx.strokeStyle = '#2A2A2E'; ctx.lineWidth = 1; ctx.globalAlpha = 1;
ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();
ctx.lineWidth = 0.6;
const line = (pts) => { let on = false; ctx.beginPath(); pts.forEach((q) => { if (q.z > 0) { if (on) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); on = true; } else on = false; }); ctx.stroke(); };
ctx.strokeStyle = '#1E1E22';
for (let la = -75; la <= 75; la += 15) { const pts = []; for (let lo = -180; lo <= 180; lo += 5) pts.push(proj(la, lo)); line(pts); }
for (let lo = -180; lo < 180; lo += 15) { const pts = []; for (let la = -90; la <= 90; la += 5) pts.push(proj(la, lo)); line(pts); }
dots.forEach((d) => { const q = proj(d[0], d[1]); if (q.z <= 0) return; ctx.globalAlpha = 0.25 + q.z * 0.5; ctx.fillStyle = acc; ctx.fillRect(q.x - 0.7, q.y - 0.7, 1.4, 1.4); });
const cyc = (t % 6) / 6;
const prog = reduce ? 1 : Math.min(1, cyc / 0.45);
ctx.globalAlpha = 1; ctx.strokeStyle = '#4D7CFF'; ctx.lineWidth = 1.6;
ctx.beginPath();
const N = 60;
for (let i = 0; i <= N * prog; i++) { const u = i / N; const q = proj3(slerp(u), Math.sin(Math.PI * u) * 0.22); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); }
ctx.stroke();
if (prog >= 1 && !reduce) { const u = ((cyc - 0.45) / 0.55 * 2) % 1; const q = proj3(slerp(u), Math.sin(Math.PI * u) * 0.22); ctx.fillStyle = '#4D7CFF'; ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, 6.2832); ctx.fill(); }
ctx.font = '12px "Geist Mono", ui-monospace, monospace';
[[LBV, 'Libreville', '#4D7CFF'], [DKR, 'Dakar', acc]].forEach((m) => { const q = proj(m[0][0], m[0][1]); if (q.z <= 0) return; ctx.fillStyle = m[2]; ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 4); ctx.strokeStyle = m[2]; ctx.beginPath(); ctx.arc(q.x, q.y, 9, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = '#F2F0EA'; ctx.fillText(m[1], q.x + 13, q.y + 4); });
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
else if (c === 'whoami') out(TR('Guy Roland Mombo Ndinga, Data & AI Engineer et full-stack, étudiant en L3 Big Data au DIT (Dakar), co-fondateur de Yokkute Labs. Disponible : stage, alternance, CDI.', 'Guy Roland Mombo Ndinga, Data & AI Engineer and full-stack developer, final-year Big Data student at DIT (Dakar), co-founder of Yokkute Labs. Available: internship, apprenticeship, full-time.'));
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
