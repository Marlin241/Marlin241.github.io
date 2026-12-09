/* Arène 3D : chevaliers low-poly modélisés en code (Three.js r128).
   Stats, vitesse et portée identiques pour tous : le vainqueur dépend uniquement du hasard. */
(function () {
  'use strict';

  // ---------- Logique pure (testable sans Three.js) ----------
  var R_MAX = 8.2, R_MIN = 2.4, ZONE_START = 6, ZONE_END = 24;
  function zoneRadius(t) { if (t <= ZONE_START) return R_MAX; if (t >= ZONE_END) return R_MIN; return R_MAX - (R_MAX - R_MIN) * (t - ZONE_START) / (ZONE_END - ZONE_START); }
  function createWorld(roster, rand) {
    rand = rand || Math.random;
    var n = roster.length;
    var F = roster.map(function (f, i) {
      var a = i / n * Math.PI * 2;
      return { i: i, f: f, x: Math.cos(a) * 6, z: Math.sin(a) * 6, vx: 0, vz: 0, hp: 50, alive: true, target: -1, cd: 0.4 + rand() * 0.8, atk: -1, retarget: 2 + rand() * 3, face: a + Math.PI, moving: false, koT: 0, hitFlash: 0, place: 0 };
    });
    return { F: F, t: 0, rand: rand, over: false, winner: -1, zone: R_MAX, zoneAnnounced: false, order: [] };
  }
  var REACH = 1.45; // même portée pour tous : l'arme ne change que l'apparence
  function stepWorld(W, dt, ev) {
    var F = W.F, rand = W.rand;
    F.forEach(function (f) { if (!f.alive) f.koT += dt; if (f.hitFlash > 0) f.hitFlash -= dt; });
    if (W.over) return;
    W.t += dt;
    W.zone = zoneRadius(W.t);
    if (!W.zoneAnnounced && W.t >= ZONE_START) { W.zoneAnnounced = true; ev.push({ k: 'zone' }); }
    var alive = F.filter(function (f) { return f.alive; });
    var ko = function (v, by) { v.hp = 0; v.alive = false; v.place = F.filter(function (q) { return q.alive; }).length + 1; W.order.push(v.i); ev.push({ k: 'ko', a: v.i, by: by, place: v.place, last: v.place === 2 }); };
    if (alive.length <= 1) { W.over = true; W.winner = alive.length ? alive[0].i : 0; F[W.winner].place = 1; ev.push({ k: 'win', a: W.winner }); return; }
    F.forEach(function (f) {
      if (!f.alive || W.over) return;
      f.retarget -= dt;
      var others = F.filter(function (o) { return o !== f && o.alive; });
      if (!others.length) return;
      if (f.target < 0 || !F[f.target].alive || f.retarget <= 0) {
        f.target = others[Math.floor(rand() * others.length)].i;
        f.retarget = 2.5 + rand() * 3.5;
      }
      var t = F[f.target];
      var dx = t.x - f.x, dz = t.z - f.z, d = Math.sqrt(dx * dx + dz * dz) || 0.001;
      f.face = Math.atan2(dx, dz);
      var sx = 0, sz = 0;
      others.forEach(function (o) { var ox = f.x - o.x, oz = f.z - o.z, od = Math.sqrt(ox * ox + oz * oz); if (od < 1.05 && od > 0.001) { sx += ox / od * (1.05 - od); sz += oz / od * (1.05 - od); } });
      f.moving = false;
      if (f.atk >= 0) {
        f.atk += dt / 0.5;
        if (f.atk >= 0.55 && !f.struck) {
          f.struck = true;
          if (rand() < 0.08) {
            var sd = 4 + Math.floor(rand() * 6);
            f.hp -= sd; f.hitFlash = 0.25;
            ev.push({ k: 'oops', a: f.i, dmg: sd });
            if (f.hp <= 0) ko(f, f.i);
          } else if (t.alive && d < REACH + 0.6) {
            var crit = rand() < 0.12, special = rand() < 0.35;
            var dmg = Math.round((8 + Math.floor(rand() * 8)) * (crit ? 1.6 : 1));
            t.hp -= dmg; t.hitFlash = 0.25;
            t.vx += dx / d * (crit ? 7 : 4); t.vz += dz / d * (crit ? 7 : 4);
            ev.push({ k: 'hit', a: f.i, t: t.i, dmg: dmg, crit: crit, special: special });
            if (t.hp <= 0) ko(t, f.i);
          } else {
            ev.push({ k: 'miss', a: f.i, t: t.i });
          }
        }
        if (f.atk >= 1) { f.atk = -1; f.struck = false; f.cd = 0.7 + rand() * 0.8; }
      } else if (d > REACH) {
        f.x += (dx / d * 2.4 + sx * 3) * dt; f.z += (dz / d * 2.4 + sz * 3) * dt;
        f.moving = true;
      } else {
        f.x += sx * 3 * dt; f.z += sz * 3 * dt;
        f.cd -= dt;
        if (f.cd <= 0) { f.atk = 0; f.struck = false; ev.push({ k: 'swing', a: f.i }); }
      }
      f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= Math.pow(0.02, dt); f.vz *= Math.pow(0.02, dt);
      var lim = W.zone - 0.25, rr = Math.sqrt(f.x * f.x + f.z * f.z);
      if (rr > lim) { f.x *= lim / rr; f.z *= lim / rr; }
    });
  }

  // ---------- Emblèmes originaux (aucun logo officiel) ----------
  function drawEmblem(ctx, kind, S) {
    ctx.save();
    ctx.strokeStyle = '#F2F0EA'; ctx.fillStyle = '#F2F0EA'; ctx.lineWidth = S * 0.07; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var c = S / 2;
    ctx.beginPath();
    if (kind === 'quill') {
      ctx.moveTo(c - S * 0.22, c + S * 0.26); ctx.quadraticCurveTo(c - S * 0.05, c - S * 0.05, c + S * 0.24, c - S * 0.28);
      ctx.quadraticCurveTo(c + S * 0.12, c + S * 0.02, c - S * 0.1, c + S * 0.12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c - S * 0.22, c + S * 0.26); ctx.lineTo(c - S * 0.3, c + S * 0.32); ctx.stroke();
    } else if (kind === 'bubble') {
      ctx.lineWidth = S * 0.06; ctx.moveTo(c - S * 0.26, c - S * 0.2); ctx.lineTo(c + S * 0.26, c - S * 0.2); ctx.lineTo(c + S * 0.26, c + S * 0.12); ctx.lineTo(c - S * 0.02, c + S * 0.12); ctx.lineTo(c - S * 0.16, c + S * 0.27); ctx.lineTo(c - S * 0.14, c + S * 0.12); ctx.lineTo(c - S * 0.26, c + S * 0.12); ctx.closePath(); ctx.stroke();
      [-0.12, 0, 0.12].forEach(function (k) { ctx.beginPath(); ctx.arc(c + S * k, c - S * 0.04, S * 0.035, 0, 7); ctx.fill(); });
    } else if (kind === 'twins') {
      ctx.moveTo(c - S * 0.22, c - S * 0.24); ctx.quadraticCurveTo(c, c - S * 0.14, c + S * 0.22, c - S * 0.24);
      ctx.moveTo(c - S * 0.22, c + S * 0.24); ctx.quadraticCurveTo(c, c + S * 0.14, c + S * 0.22, c + S * 0.24);
      ctx.moveTo(c - S * 0.09, c - S * 0.19); ctx.lineTo(c - S * 0.09, c + S * 0.19); ctx.moveTo(c + S * 0.09, c - S * 0.19); ctx.lineTo(c + S * 0.09, c + S * 0.19); ctx.stroke();
    } else if (kind === 'wind') {
      [-0.16, 0, 0.16].forEach(function (k, i) { ctx.beginPath(); ctx.moveTo(c - S * 0.28, c + S * k); ctx.lineTo(c + S * (0.1 + i * 0.04), c + S * k); ctx.arc(c + S * (0.1 + i * 0.04), c + S * (k - 0.07), S * 0.07, Math.PI / 2, -Math.PI, true); ctx.stroke(); });
    } else if (kind === 'peaks') {
      ctx.moveTo(c - S * 0.3, c + S * 0.22); ctx.lineTo(c - S * 0.1, c - S * 0.14); ctx.lineTo(c + S * 0.02, c + S * 0.04); ctx.lineTo(c + S * 0.14, c - S * 0.24); ctx.lineTo(c + S * 0.3, c + S * 0.22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c + S * 0.08, c - S * 0.13); ctx.lineTo(c + S * 0.14, c - S * 0.24); ctx.lineTo(c + S * 0.2, c - S * 0.13); ctx.fill();
    } else if (kind === 'eye') {
      ctx.moveTo(c - S * 0.3, c); ctx.quadraticCurveTo(c, c - S * 0.3, c + S * 0.3, c); ctx.quadraticCurveTo(c, c + S * 0.3, c - S * 0.3, c); ctx.stroke();
      ctx.beginPath(); ctx.arc(c, c, S * 0.08, 0, 7); ctx.fill();
    } else if (kind === 'snake') {
      ctx.moveTo(c + S * 0.2, c - S * 0.24); ctx.bezierCurveTo(c - S * 0.4, c - S * 0.24, c + S * 0.4, c + S * 0.24, c - S * 0.2, c + S * 0.24); ctx.stroke();
      ctx.beginPath(); ctx.arc(c + S * 0.22, c - S * 0.24, S * 0.06, 0, 7); ctx.fill();
    } else if (kind === 'bolt') {
      ctx.moveTo(c + S * 0.06, c - S * 0.3); ctx.lineTo(c - S * 0.14, c + S * 0.03); ctx.lineTo(c + S * 0.02, c + S * 0.03); ctx.lineTo(c - S * 0.06, c + S * 0.3); ctx.lineTo(c + S * 0.16, c - S * 0.05); ctx.lineTo(c, c - S * 0.05); ctx.closePath(); ctx.fill();
    } else if (kind === 'wing') {
      [0, 1, 2].forEach(function (i) { ctx.beginPath(); ctx.moveTo(c - S * 0.24, c + S * 0.2); ctx.quadraticCurveTo(c - S * (0.1 - i * 0.12), c - S * (0.32 - i * 0.08), c + S * (0.06 + i * 0.12), c - S * (0.2 - i * 0.12)); ctx.stroke(); });
    } else if (kind === 'cycle') {
      ctx.arc(c, c, S * 0.22, -0.3, Math.PI - 0.5); ctx.stroke(); ctx.beginPath(); ctx.arc(c, c, S * 0.22, Math.PI - 0.3, Math.PI * 2 - 0.5); ctx.stroke();
      [[-0.5, 1], [Math.PI - 0.5, 1]].forEach(function (p) { var a = p[0]; var x = c + Math.cos(a) * S * 0.22, y = c + Math.sin(a) * S * 0.22; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a + 2.2) * S * 0.1, y + Math.sin(a + 2.2) * S * 0.1); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a + 0.6) * S * 0.1, y + Math.sin(a + 0.6) * S * 0.1); ctx.stroke(); });
    } else if (kind === 'crate') {
      ctx.strokeRect(c - S * 0.24, c - S * 0.2, S * 0.48, S * 0.4); ctx.moveTo(c - S * 0.24, c - S * 0.2); ctx.lineTo(c + S * 0.24, c + S * 0.2); ctx.moveTo(c - S * 0.24, c); ctx.lineTo(c + S * 0.24, c); ctx.stroke();
    } else {
      [-0.16, 0, 0.16].forEach(function (k) { ctx.beginPath(); ctx.ellipse(c, c + S * k - S * 0.06, S * 0.22, S * 0.07, 0, 0, 7); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(c - S * 0.22, c - S * 0.22); ctx.lineTo(c - S * 0.22, c + S * 0.1); ctx.moveTo(c + S * 0.22, c - S * 0.22); ctx.lineTo(c + S * 0.22, c + S * 0.1); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- Rendu Three.js ----------
  function mount(host, o) {
    var THREE = window.THREE;
    var reduce = o.reduce;
    var mobile = Math.min(host.clientWidth, host.clientHeight) < 560 || /Mobi|Android/i.test(navigator.userAgent);
    var renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = !mobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
    host.appendChild(overlay);

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.Fog(0x050505, 20, 42);
    var camera = new THREE.PerspectiveCamera(36, host.clientWidth / host.clientHeight, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x0a0a0c, 0.55));
    var sun = new THREE.DirectionalLight(0xffffff, 1.05);
    sun.position.set(7, 14, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 40;
    scene.add(sun);
    var rim = new THREE.PointLight(0xff5a1f, 1.4, 30); rim.position.set(0, 5, -10); scene.add(rim);
    var rim2 = new THREE.PointLight(0x4d7cff, 0.9, 30); rim2.position.set(-9, 4, 8); scene.add(rim2);

    var floor = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.8, 0.8, 72), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.92, metalness: 0.1 }));
    floor.position.y = -0.4; floor.receiveShadow = true; scene.add(floor);
    var inner = new THREE.Mesh(new THREE.CircleGeometry(8.6, 72), new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.8, metalness: 0.2 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.005; inner.receiveShadow = true; scene.add(inner);
    var grid = new THREE.PolarGridHelper(8.6, 16, 6, 72, 0x2a2a2e, 0x232327); grid.position.y = 0.01; scene.add(grid);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(9.25, 0.06, 8, 160), new THREE.MeshBasicMaterial({ color: 0x2a2a2e }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    // Zone qui rétrécit
    var zoneRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 160), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
    zoneRing.rotation.x = Math.PI / 2; zoneRing.position.y = 0.03; scene.add(zoneRing);
    var zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(zoneWall);
    var torches = [];
    for (var k = 0; k < 8; k++) {
      var a0 = k / 8 * Math.PI * 2 + Math.PI / 8;
      var pil = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.7 }));
      pil.position.set(Math.cos(a0) * 10.6, 0.8, Math.sin(a0) * 10.6); pil.castShadow = true; scene.add(pil);
      var fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x4d7cff : 0xff5a1f }));
      fl.position.set(Math.cos(a0) * 10.6, 2.35, Math.sin(a0) * 10.6); scene.add(fl); torches.push(fl);
    }

    function M(c, x) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.42, metalness: 0.65 }, x || {})); }
    var steel = M(0x9aa0aa, { metalness: 0.9, roughness: 0.28 });
    var dark = M(0x2b2b31, { metalness: 0.55, roughness: 0.55 });
    var wood = M(0x5a3d2b, { metalness: 0.05, roughness: 0.8 });
    function mesh(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; return m; }
    function box(w, h, d, mat, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
    function emblemTex(f, field) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128;
      var cx = cv.getContext('2d');
      cx.fillStyle = field; cx.fillRect(0, 0, 128, 128);
      cx.strokeStyle = 'rgba(242,240,234,.5)'; cx.lineWidth = 6; cx.strokeRect(6, 6, 116, 116);
      drawEmblem(cx, f.e, 128);
      var t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
    }

    function weapon(kind, acc) {
      var g = new THREE.Group(), top = 1;
      if (kind === 'sword' || kind === 'greatsword') {
        var L = kind === 'sword' ? 0.85 : 1.2; top = 0.18 + L;
        g.add(box(0.075, L, 0.025, steel, 0, 0.18 + L / 2)); g.add(box(0.3, 0.05, 0.08, acc, 0, 0.15));
        g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), dark, 0, 0.03)); g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), acc, 0, -0.09));
      } else if (kind === 'axe') {
        top = 0.97; g.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 8), wood, 0, 0.42)); g.add(box(0.32, 0.26, 0.04, steel, 0.14, 0.84)); g.add(box(0.05, 0.3, 0.05, acc, 0.31, 0.84));
      } else if (kind === 'spear') {
        top = 1.75; g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), wood, 0, 0.6)); g.add(mesh(new THREE.ConeGeometry(0.07, 0.3, 8), steel, 0, 1.6)); g.add(mesh(new THREE.TorusGeometry(0.045, 0.02, 6, 12), acc, 0, 1.42));
      } else if (kind === 'hammer') {
        top = 1; g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8), wood, 0, 0.38)); g.add(box(0.42, 0.24, 0.24, steel, 0, 0.88)); g.add(box(0.44, 0.06, 0.26, acc, 0, 0.88));
      } else {
        top = 0.98; g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), dark, 0, 0.3)); g.add(mesh(new THREE.SphereGeometry(0.16, 12, 10), steel, 0, 0.78));
        for (var s = 0; s < 6; s++) { var sp = mesh(new THREE.ConeGeometry(0.04, 0.14, 6), acc); var th = s / 6 * Math.PI * 2; sp.position.set(Math.cos(th) * 0.17, 0.78, Math.sin(th) * 0.17); sp.rotation.z = -Math.PI / 2; sp.rotation.y = -th; g.add(sp); }
        g.add(mesh(new THREE.ConeGeometry(0.04, 0.14, 6), acc, 0, 0.98));
      }
      var tip = new THREE.Object3D(); tip.position.y = top; g.add(tip);
      var base = new THREE.Object3D(); base.position.y = top * 0.45; g.add(base);
      g.userData = { tip: tip, base: base };
      return g;
    }

    function knight(f) {
      var col = new THREE.Color(f.c);
      var acc = M(col, { metalness: 0.45, roughness: 0.35, emissive: col, emissiveIntensity: 0.08 });
      var root = new THREE.Group();
      var legL = new THREE.Group(), legR = new THREE.Group();
      legL.position.set(-0.15, 0.52, 0); legR.position.set(0.15, 0.52, 0);
      [legL, legR].forEach(function (lg) { lg.add(box(0.2, 0.46, 0.22, dark, 0, -0.24)); lg.add(box(0.22, 0.1, 0.3, steel, 0, -0.47, 0.04)); });
      root.add(legL, legR);
      var body = new THREE.Group(); body.position.y = 0.5; root.add(body);
      body.add(box(0.6, 0.56, 0.38, steel, 0, 0.3));
      var chestMat = [acc, acc, acc, acc, M(0xffffff, { map: emblemTex(f, f.c), metalness: 0.3, roughness: 0.45 }), acc];
      body.add(mesh(new THREE.BoxGeometry(0.46, 0.36, 0.05), chestMat, 0, 0.36, 0.2));
      body.add(box(0.64, 0.09, 0.42, dark, 0, 0.05));
      var capeTex = emblemTex(f, '#1a1a1f');
      var capeMat = [acc, acc, acc, acc, acc, M(0xffffff, { map: capeTex, metalness: 0.1, roughness: 0.7 })];
      var cape = mesh(new THREE.BoxGeometry(0.56, 0.7, 0.03), capeMat, 0, 0.18, -0.22); cape.rotation.x = 0.12; body.add(cape);
      var pg = new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      body.add(mesh(pg, acc, -0.38, 0.54), mesh(pg, acc, 0.38, 0.54));
      var head = new THREE.Group(); head.position.y = 0.93; body.add(head);
      head.add(box(0.46, 0.44, 0.46, steel));
      head.add(box(0.36, 0.06, 0.02, M(0x050505, { metalness: 0.2 }), 0, 0.03, 0.235));
      head.add(box(0.06, 0.2, 0.02, M(0x050505, { metalness: 0.2 }), 0, -0.07, 0.235));
      var eyes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.01), new THREE.MeshBasicMaterial({ color: col })); eyes.position.set(0, 0.03, 0.247); head.add(eyes);
      if (f.h === 'horns') {
        var hm = M(0xe8e2d0, { metalness: 0.1, roughness: 0.6 });
        var h1 = mesh(new THREE.ConeGeometry(0.06, 0.3, 8), hm, -0.27, 0.2); h1.rotation.z = 0.7; head.add(h1);
        var h2 = mesh(new THREE.ConeGeometry(0.06, 0.3, 8), hm, 0.27, 0.2); h2.rotation.z = -0.7; head.add(h2);
      } else if (f.h === 'crest') head.add(box(0.06, 0.16, 0.5, acc, 0, 0.3));
      else { var pl = mesh(new THREE.ConeGeometry(0.1, 0.42, 8), acc, 0, 0.36, -0.05); pl.rotation.x = -0.5; head.add(pl); }
      var armR = new THREE.Group(); armR.position.set(0.4, 0.5, 0); body.add(armR);
      armR.add(box(0.15, 0.42, 0.17, dark, 0, -0.2)); armR.add(box(0.17, 0.12, 0.19, steel, 0, -0.42));
      var wpn = weapon(f.w, acc); wpn.position.set(0, -0.44, 0); wpn.rotation.x = Math.PI / 2; armR.add(wpn);
      var armL = new THREE.Group(); armL.position.set(-0.4, 0.5, 0); body.add(armL);
      armL.add(box(0.15, 0.42, 0.17, dark, 0, -0.2)); armL.add(box(0.17, 0.12, 0.19, steel, 0, -0.42));
      if (f.s) {
        var sh = new THREE.Group(); sh.position.set(-0.02, -0.32, 0.16);
        var shMat = [acc, acc, acc, acc, M(0xffffff, { map: emblemTex(f, f.c), metalness: 0.35, roughness: 0.4 }), acc];
        sh.add(mesh(new THREE.BoxGeometry(0.46, 0.58, 0.06), shMat)); sh.add(box(0.48, 0.07, 0.07, steel, 0, 0.27, 0)); sh.add(box(0.48, 0.07, 0.07, steel, 0, -0.27, 0));
        armL.add(sh);
      }
      var shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; root.add(shadow);
      root.traverse(function (m) { if (m.isMesh && m.material && !Array.isArray(m.material) && m.material.isMeshStandardMaterial) m.userData.base = m.material; });
      root.userData = { body: body, head: head, armR: armR, armL: armL, legL: legL, legR: legR, acc: acc, wpn: wpn };
      return root;
    }

    // Traînées d'arme
    var TN = 12;
    function makeTrail(color) {
      var geo = new THREE.BufferGeometry();
      var pos = new Float32Array(TN * 2 * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var idx = [];
      for (var i = 0; i < TN - 1; i++) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setIndex(idx);
      var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.frustumCulled = false; scene.add(m);
      return { m: m, pos: pos, hist: [], op: 0 };
    }

    function label(f) {
      var d = document.createElement('div');
      d.style.cssText = 'position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;font-family:"Geist Mono",monospace;font-size:11px;letter-spacing:.04em;color:#F2F0EA;white-space:nowrap;text-shadow:0 1px 6px #000;will-change:transform';
      d.innerHTML = '<span class="nm">' + f.n + '</span><span style="display:block;width:58px;height:5px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden"><i style="display:block;height:100%;width:100%;background:' + f.c + ';transition:width .3s"></i></span>';
      overlay.appendChild(d);
      return d;
    }
    var floats = [];
    function floatText(txt, col, worldPos, big) {
      var d = document.createElement('div');
      d.textContent = txt;
      d.style.cssText = 'position:absolute;left:0;top:0;font-family:Unbounded,Geist,sans-serif;font-weight:700;font-size:' + (big ? 22 : 15) + 'px;color:' + col + ';white-space:nowrap;text-shadow:0 2px 10px #000;pointer-events:none';
      overlay.appendChild(d);
      floats.push({ d: d, p: worldPos.clone(), life: 1.1, vy: 1.4 });
    }
    var parts = [];
    var pGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
    function burst(pos, color, n, power) {
      if (parts.length > 400) return;
      for (var i = 0; i < n; i++) {
        var m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true }));
        m.position.copy(pos); scene.add(m);
        parts.push({ m: m, v: new THREE.Vector3((Math.random() - 0.5) * power, Math.random() * power * 0.9 + 1, (Math.random() - 0.5) * power), life: 0.6 + Math.random() * 0.5, g: 9 });
      }
    }

    var world = null, K = [], L = [], T = [], fx = [], cam = { ang: 0.6, drag: false, lx: 0, auto: true }, speed = 1, winT = 0, shake = 0, raf = 0, last = 0, dead = false, running = false;
    var hitStop = 0, slowT = 0, impact = null, idleT = 0, highlight = -1;
    var v3 = new THREE.Vector3(), tA = new THREE.Vector3(), tB = new THREE.Vector3();

    function clearFighters() {
      K.forEach(function (k) { scene.remove(k); });
      T.forEach(function (t) { scene.remove(t.m); t.m.geometry.dispose(); });
      L.forEach(function (l) { l.remove(); });
      floats.forEach(function (f) { f.d.remove(); }); floats = [];
      parts.forEach(function (p) { scene.remove(p.m); }); parts = [];
      K = []; L = []; T = []; fx = [];
    }
    function prepare(roster) {
      clearFighters();
      world = createWorld(roster);
      roster.forEach(function (f) { var k = knight(f); scene.add(k); K.push(k); L.push(label(f)); T.push(makeTrail(new THREE.Color(f.c))); fx.push({ block: 0, dodge: 0, dx: 0, dz: 0 }); });
      winT = 0; slowT = 0; hitStop = 0; impact = null; cam.auto = true; running = false; highlight = -1;
    }

    var tmpCam = new THREE.Vector3(), lookAt = new THREE.Vector3(0, 0.8, 0);
    function frame(now) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      var rdt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!world) return;
      idleT += rdt;
      var scale = slowT > 0 ? 0.2 : speed;
      if (slowT > 0) slowT -= rdt;
      var dt = rdt * scale;
      if (hitStop > 0) { hitStop -= rdt; dt = 0; }
      var ev = [];
      if (running) stepWorld(world, dt, ev);
      if (world.over) winT += rdt;
      ev.forEach(function (e) { o.onEvent(e, world); handle(e); });
      var tt = world.t + idleT;
      world.F.forEach(function (f, i) {
        var k = K[i], u = k.userData, e = fx[i];
        e.block = Math.max(0, e.block - rdt); e.dodge = Math.max(0, e.dodge - rdt);
        var off = e.dodge > 0 ? Math.sin(e.dodge / 0.35 * Math.PI) * 0.5 : 0;
        k.position.set(f.x + e.dx * off, 0, f.z + e.dz * off);
        k.rotation.y = f.face;
        if (!f.alive) {
          var p = Math.min(1, f.koT / 0.5);
          u.body.rotation.x = -p * 1.35; k.position.y = -p * 0.12;
          u.legL.rotation.x = u.legR.rotation.x = 0;
          k.traverse(function (m) { if (m.isMesh && m.userData.base && !m.userData.gray) { m.material = m.userData.base.clone(); m.material.color.lerp(new THREE.Color(0x333338), 0.8); m.material.emissiveIntensity = 0; m.userData.gray = true; } });
          L[i].style.opacity = '0.25';
          T[i].m.material.opacity = 0;
          return;
        }
        var walk = f.moving ? Math.sin(tt * 11 + i) * 0.55 : 0;
        u.legL.rotation.x = walk; u.legR.rotation.x = -walk;
        var breath = Math.sin(tt * 2.6 + i * 1.3);
        u.body.position.y = 0.5 + (f.moving ? Math.abs(Math.sin(tt * 11 + i)) * 0.05 : breath * 0.012);
        u.body.scale.y = 1 + (f.moving ? 0 : breath * 0.012);
        u.head.rotation.x = f.moving ? 0 : breath * 0.04;
        var th = -0.79 + (f.moving ? 0 : breath * 0.05);
        if (f.atk >= 0) {
          var a = f.atk;
          th = a < 0.45 ? -0.79 + (-1.1) * (a / 0.45) : a < 0.62 ? -1.89 + 2.3 * ((a - 0.45) / 0.17) : 0.41 - 1.2 * ((a - 0.62) / 0.38);
          u.body.rotation.y = a < 0.45 ? -0.25 * (a / 0.45) : a < 0.62 ? -0.25 + 0.55 * ((a - 0.45) / 0.17) : 0.3 * (1 - (a - 0.62) / 0.38);
        } else u.body.rotation.y *= 0.8;
        if (world.over && i === world.winner) {
          th = -2.7 + Math.sin(winT * 6) * 0.15;
          k.position.y = Math.abs(Math.sin(winT * 5)) * 0.55;
          k.rotation.y = f.face + winT * 1.2;
        }
        u.armR.rotation.x = th;
        u.armL.rotation.x = e.block > 0 ? -1.35 : -0.6 + (f.moving ? -walk * 0.4 : 0);
        u.acc.emissiveIntensity = f.hitFlash > 0 ? 0.9 : (i === highlight ? 0.3 + Math.sin(idleT * 5) * 0.12 : 0.08);
        // traînée
        var tr = T[i];
        k.updateMatrixWorld(true);
        u.wpn.userData.tip.getWorldPosition(tA); u.wpn.userData.base.getWorldPosition(tB);
        tr.hist.unshift([tA.x, tA.y, tA.z, tB.x, tB.y, tB.z]); if (tr.hist.length > TN) tr.hist.pop();
        var swinging = f.atk >= 0.42 && f.atk <= 0.8;
        tr.op = swinging ? 0.55 : Math.max(0, tr.op - rdt * 3);
        tr.m.material.opacity = tr.op;
        for (var h = 0; h < TN; h++) { var q = tr.hist[Math.min(h, tr.hist.length - 1)]; tr.pos.set([q[0], q[1], q[2], q[3], q[4], q[5]], h * 6); }
        tr.m.geometry.attributes.position.needsUpdate = true;
      });
      // zone
      var z = world.zone;
      zoneRing.scale.set(z, z, 1); zoneWall.scale.set(z, 2.4, z); zoneWall.position.y = 1.2;
      zoneWall.material.opacity = world.t > 5 && !world.over ? 0.08 + Math.sin(idleT * 4) * 0.03 : 0.04;
      // caméra
      if (cam.auto) cam.ang += rdt * 0.07;
      var target, cr, ch;
      if (slowT > 0 && impact) { target = impact; cr = 5.2; ch = 2.8; cam.ang += rdt * 0.5; }
      else if (world.over) { target = new THREE.Vector3(world.F[world.winner].x, 1.1, world.F[world.winner].z); cr = host.clientWidth < 600 ? 9.5 : 8; ch = host.clientWidth < 600 ? 5 : 4.4; }
      else {
        var cx = 0, cz = 0, na = 0; world.F.forEach(function (f) { if (f.alive) { cx += f.x; cz += f.z; na++; } });
        target = new THREE.Vector3(na ? cx / na * 0.7 : 0, 0.6, na ? cz / na * 0.7 : 0);
        var narrow = host.clientWidth < 600;
        cr = (narrow ? 15 : 13) * (0.75 + 0.25 * z / R_MAX); ch = (narrow ? 10 : 8.2) * (0.8 + 0.2 * z / R_MAX);
      }
      lookAt.lerp(target, Math.min(1, rdt * (slowT > 0 ? 5 : 2.5)));
      tmpCam.set(lookAt.x + Math.cos(cam.ang) * cr, ch, lookAt.z + Math.sin(cam.ang) * cr);
      camera.position.lerp(tmpCam, Math.min(1, rdt * (slowT > 0 ? 4 : 2)));
      if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - rdt * 1.5); }
      camera.lookAt(lookAt);
      torches.forEach(function (t, j) { t.rotation.y += rdt * 1.5; t.position.y = 2.35 + Math.sin(now / 400 + j) * 0.08; });
      for (var pi = parts.length - 1; pi >= 0; pi--) {
        var q2 = parts[pi], pdt = rdt * (slowT > 0 ? 0.25 : 1); q2.life -= pdt; q2.v.y -= q2.g * pdt; q2.m.position.addScaledVector(q2.v, pdt); q2.m.rotation.x += pdt * 8;
        if (q2.m.position.y < 0.03) { q2.m.position.y = 0.03; q2.v.multiplyScalar(0.5); }
        q2.m.material.opacity = Math.max(0, Math.min(1, q2.life * 2));
        if (q2.life <= 0) { scene.remove(q2.m); q2.m.material.dispose(); parts.splice(pi, 1); }
      }
      renderer.render(scene, camera);
      var w = host.clientWidth, hh = host.clientHeight;
      world.F.forEach(function (f, i) {
        v3.set(K[i].position.x, K[i].position.y + 2.05, K[i].position.z).project(camera);
        L[i].style.transform = 'translate(' + ((v3.x + 1) / 2 * w) + 'px,' + ((1 - v3.y) / 2 * hh) + 'px) translate(-50%,-100%)';
        L[i].querySelector('i').style.width = (Math.max(0, f.hp) / 50 * 100) + '%';
      });
      for (var j = floats.length - 1; j >= 0; j--) {
        var fl2 = floats[j]; fl2.life -= rdt; fl2.p.y += fl2.vy * rdt;
        v3.copy(fl2.p).project(camera);
        fl2.d.style.transform = 'translate(' + ((v3.x + 1) / 2 * w) + 'px,' + ((1 - v3.y) / 2 * hh) + 'px) translate(-50%,-50%)';
        fl2.d.style.opacity = Math.min(1, fl2.life * 2);
        if (fl2.life <= 0) { fl2.d.remove(); floats.splice(j, 1); }
      }
    }

    function handle(e) {
      var F = world.F;
      if (e.k === 'hit') {
        var t = F[e.t], a = F[e.a];
        var pos = new THREE.Vector3(t.x, 1.3, t.z);
        burst(pos, new THREE.Color(a.f.c), e.crit ? 22 : 12, e.crit ? 7 : 4.5);
        burst(pos, 0xffffff, e.crit ? 8 : 4, 5);
        floatText('−' + e.dmg + (e.crit ? '!' : ''), e.crit ? '#4D7CFF' : '#FF5A1F', new THREE.Vector3(t.x, 2.3, t.z), e.crit);
        if (e.special && e.move) floatText(e.move, a.f.c, new THREE.Vector3(a.x, 2.75, a.z), false);
        if (t.f.s) fx[e.t].block = 0.3;
        hitStop = reduce ? 0 : (e.crit ? 0.11 : 0.06);
        if (e.crit) shake = 0.25;
      } else if (e.k === 'miss') {
        var tm = F[e.t], am = F[e.a];
        var mx = tm.x - am.x, mz = tm.z - am.z, md = Math.sqrt(mx * mx + mz * mz) || 1;
        fx[e.t].dodge = 0.35; fx[e.t].dx = -mz / md; fx[e.t].dz = mx / md;
        floatText(o.TR('Esquive', 'Dodge'), '#9A978F', new THREE.Vector3(tm.x, 2.4, tm.z), false);
      } else if (e.k === 'oops') {
        var f = F[e.a];
        floatText((e.move || '') + ' −' + e.dmg, '#9A978F', new THREE.Vector3(f.x, 2.6, f.z), false);
        burst(new THREE.Vector3(f.x, 1.2, f.z), 0x9a978f, 8, 3);
      } else if (e.k === 'ko') {
        var g = F[e.a];
        floatText('K.O.', '#FF5A1F', new THREE.Vector3(g.x, 2.4, g.z), true);
        burst(new THREE.Vector3(g.x, 0.6, g.z), 0x555555, 26, 5);
        if (e.last && !reduce) { slowT = 1.8; impact = new THREE.Vector3(g.x, 0.9, g.z); hitStop = 0.18; shake = 0.35; }
      } else if (e.k === 'zone') {
        floatText(o.TR('La zone se resserre !', 'The zone is closing in!'), '#FF5A1F', new THREE.Vector3(0, 3.2, 0), true);
      } else if (e.k === 'win') {
        var wv = F[e.a];
        for (var c = 0; c < 5; c++) setTimeout(function () { if (!dead && world) burst(new THREE.Vector3(wv.x, 2.6, wv.z), [new THREE.Color(wv.f.c), 0xff5a1f, 0x4d7cff, 0xf2f0ea][Math.floor(Math.random() * 4)], 40, 9); }, 900 + c * 260);
      }
    }

    var cv = renderer.domElement;
    cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', function (e) { cam.drag = true; cam.auto = false; cam.lx = e.clientX; });
    var up = function () { cam.drag = false; };
    window.addEventListener('pointerup', up);
    cv.addEventListener('pointermove', function (e) { if (cam.drag) { cam.ang += (e.clientX - cam.lx) * 0.008; cam.lx = e.clientX; } });
    var ro = new ResizeObserver(function () { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); });
    ro.observe(host);
    camera.position.set(9, 9.5, 12);
    raf = requestAnimationFrame(frame);

    return {
      prepare: prepare,
      go: function () { running = true; },
      highlight: function (i) { highlight = i; },
      setSpeed: function (s) { speed = s; },
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('pointerup', up); clearFighters();
        scene.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach(function (x) { if (x.map) x.map.dispose(); if (x.dispose) x.dispose(); }); });
        renderer.dispose(); host.innerHTML = '';
      }
    };
  }

  window.RMArena3D = { mount: mount, createWorld: createWorld, stepWorld: stepWorld, zoneRadius: zoneRadius };
})();
