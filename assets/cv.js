/* Aperçu du CV : la page se construit en cubes, puis devient nette.
   Sans JavaScript, le lien ouvre simplement le PDF. */
(function () {
'use strict';
const links = document.querySelectorAll('[data-cv]');   // menu du haut et bloc contact
if (!links.length || !window.HTMLDialogElement) return;
const link = links[0];

const EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
const TR = (fr, en) => (EN ? en : fr);
const SRC = (EN ? '../assets/cv-apercu-en.webp' : 'assets/cv-apercu.webp') + '?v=202612091230';
const COLS = 72;                 // largeur de la page en cubes
const FLY = 1100, SHARP = 900;   // durées : assemblage puis mise au net (ms)

let dlg, page, canvas, img, raf = 0, seen = false;

const make = () => {
  dlg = document.createElement('dialog');
  dlg.className = 'cvbox';
  dlg.setAttribute('aria-label', TR('Curriculum vitæ de Guy Roland Mombo Ndinga', 'Résumé of Guy Roland Mombo Ndinga'));
  dlg.innerHTML =
    '<div class="cvbar">' +
      '<a class="cvdl" download href="' + link.getAttribute('href') + '">' + TR('Télécharger le PDF ↓', 'Download PDF ↓') + '</a>' +
      '<button type="button" class="cvx" autofocus>' + TR('Fermer ✕', 'Close ✕') + '</button>' +
    '</div>' +
    '<div class="cvscroll"><div class="cvpage"><canvas aria-hidden="true"></canvas></div></div>';
  document.body.appendChild(dlg);
  page = dlg.querySelector('.cvpage');
  canvas = dlg.querySelector('canvas');
  img = new Image();
  img.alt = TR('CV de Guy Roland Mombo Ndinga. Le texte complet est dans le PDF.', 'Résumé of Guy Roland Mombo Ndinga. The full text is in the PDF.');
  page.appendChild(img);

  dlg.querySelector('.cvx').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.classList.contains('cvscroll')) dlg.close(); });
  // Un clic sur la page saute l'animation ; ensuite il agrandit ou réduit.
  page.addEventListener('click', () => {
    if (raf) finish();
    else page.classList.toggle('zoom');
  });
  dlg.addEventListener('close', () => {
    cancelAnimationFrame(raf);
    raf = 0;
    page.classList.remove('zoom');
    document.documentElement.style.overflow = '';
  });
};

const finish = () => {
  cancelAnimationFrame(raf);
  raf = 0;
  seen = true;
  page.classList.add('ready');
};

const build = () => {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.round(page.clientWidth * dpr), H = Math.round(page.clientHeight * dpr);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rows = Math.round(COLS * H / W);
  const cw = W / COLS, ch = H / rows;

  // Couleur de chaque cube : la page réduite à COLS × rows points.
  const small = document.createElement('canvas');
  small.width = COLS;
  small.height = rows;
  const s = small.getContext('2d', { willReadFrequently: true });
  s.drawImage(img, 0, 0, COLS, rows);
  const d = s.getImageData(0, 0, COLS, rows).data;

  const P = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const k = (y * COLS + x) * 4;
      let r = d[k], g = d[k + 1], b = d[k + 2];
      // Réduit, le texte devient gris pâle : on le renforce pour que les blocs se voient.
      const ink = 255 - (r + g + b) / 3;
      if (ink > 6) {
        const boost = 1.9;
        r = 255 - (255 - r) * boost; g = 255 - (255 - g) * boost; b = 255 - (255 - b) * boost;
      }
      const q = (v) => Math.max(0, Math.min(255, Math.round(v / 12) * 12));
      const ang = Math.random() * Math.PI * 2, dist = Math.max(W, H) * (0.5 + Math.random() * 0.7);
      P.push({
        x: x * cw, y: y * ch,
        sx: W / 2 + Math.cos(ang) * dist, sy: H / 2 + Math.sin(ang) * dist,
        wait: (y / rows) * 0.35 + Math.random() * 0.2,
        col: 'rgb(' + q(r) + ',' + q(g) + ',' + q(b) + ')'
      });
    }
  }
  P.sort((a, b) => (a.col < b.col ? -1 : a.col > b.col ? 1 : 0));

  const cubes = () => {
    let last = '';
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.col !== last) ctx.fillStyle = last = p.col;
      ctx.fillRect(p.x, p.y, cw * 0.86, ch * 0.86);
    }
  };

  let t0 = 0;
  const frame = (now) => {
    if (!t0) t0 = now;
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);
    if (t < FLY) {
      let last = '';
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        const u = Math.max(0, Math.min(1, (t / FLY - p.wait) / 0.45));
        if (!u) continue;
        const e = 1 - Math.pow(1 - u, 3);
        if (p.col !== last) ctx.fillStyle = last = p.col;
        const size = 0.35 + 0.51 * e;
        ctx.fillRect(p.sx + (p.x - p.sx) * e, p.sy + (p.y - p.sy) * e, cw * size, ch * size);
      }
    } else {
      // Un trait orange balaie la page et laisse derrière lui le document net.
      const u = Math.min(1, (t - FLY) / SHARP);
      const line = Math.round(H * u);
      cubes();
      if (line > 0) {
        ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * line / H, 0, 0, W, line);
        ctx.fillStyle = '#FF5A1F';
        if (u < 1) ctx.fillRect(0, line, W, 2 * dpr);
      }
      if (u >= 1) { finish(); return; }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
};

const open = () => {
  if (!dlg) make();
  document.documentElement.style.overflow = 'hidden';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  page.classList.toggle('ready', reduce || seen);
  dlg.showModal();
  const start = () => { if (dlg.open && !page.classList.contains('ready') && !raf) build(); };
  if (!img.src) {
    img.onload = start;
    img.onerror = () => { window.location.href = link.href; };
    img.src = SRC;
  } else if (img.complete) {
    start();
  }
};

links.forEach((a) => a.addEventListener('click', (e) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  open();
}));
})();
