/* Arène 3D — chevaliers low-poly modélisés en code (Three.js r128).
   Toutes les stats sont identiques : le vainqueur dépend uniquement du hasard. */
(function () {
  'use strict';

  // ---------- Logique pure (testable sans Three.js) ----------
  var R_ARENA = 8.2;
  function createWorld(roster, rand) {
    rand = rand || Math.random;
    var n = roster.length;
    var F = roster.map(function (f, i) {
      var a = i / n * Math.PI * 2;
      return { i: i, f: f, x: Math.cos(a) * 6, z: Math.sin(a) * 6, vx: 0, vz: 0, hp: 50, alive: true, target: -1, cd: 0.4 + rand() * 0.8, atk: -1, retarget: 2 + rand() * 3, face: a + Math.PI, moving: false, koT: 0, hitFlash: 0 };
    });
    return { F: F, t: 0, rand: rand, over: false, winner: -1 };
  }
  function reach() { return 1.45; } // même portée pour tous : l'arme ne change que le look
  function stepWorld(W, dt, ev) {
    var F = W.F, rand = W.rand;
    W.t += dt;
    var alive = F.filter(function (f) { return f.alive; });
    if (alive.length <= 1) { if (!W.over) { W.over = true; W.winner = alive.length ? alive[0].i : 0; ev.push({ k: 'win', a: W.winner }); } return; }
    F.forEach(function (f) {
      if (f.hitFlash > 0) f.hitFlash -= dt;
      if (!f.alive) { f.koT += dt; return; }
      f.retarget -= dt;
      var others = alive.filter(function (o) { return o !== f && o.alive; });
      if (!others.length) return;
      if (f.target < 0 || !F[f.target].alive || f.retarget <= 0) {
        f.target = others[Math.floor(rand() * others.length)].i;
        f.retarget = 2.5 + rand() * 3.5;
      }
      var t = F[f.target];
      var dx = t.x - f.x, dz = t.z - f.z, d = Math.sqrt(dx * dx + dz * dz) || 0.001;
      f.face = Math.atan2(dx, dz);
      // séparation
      var sx = 0, sz = 0;
      others.forEach(function (o) { var ox = f.x - o.x, oz = f.z - o.z, od = Math.sqrt(ox * ox + oz * oz); if (od < 1.05 && od > 0.001) { sx += ox / od * (1.05 - od); sz += oz / od * (1.05 - od); } });
      var r = reach(f);
      f.moving = false;
      if (f.atk >= 0) {
        f.atk += dt / 0.5;
        if (f.atk >= 0.55 && !f.struck) {
          f.struck = true;
          if (rand() < 0.08) {
            var sd = 4 + Math.floor(rand() * 6);
            f.hp -= sd; f.hitFlash = 0.25;
            ev.push({ k: 'oops', a: f.i, dmg: sd });
            if (f.hp <= 0) { f.hp = 0; f.alive = false; ev.push({ k: 'ko', a: f.i }); }
          } else if (t.alive && d < r + 0.6) {
            var crit = rand() < 0.12, special = rand() < 0.35;
            var dmg = Math.round((8 + Math.floor(rand() * 8)) * (crit ? 1.6 : 1));
            t.hp -= dmg; t.hitFlash = 0.25;
            t.vx += dx / d * (crit ? 7 : 4); t.vz += dz / d * (crit ? 7 : 4);
            ev.push({ k: 'hit', a: f.i, t: t.i, dmg: dmg, crit: crit, special: special });
            if (t.hp <= 0) { t.hp = 0; t.alive = false; ev.push({ k: 'ko', a: t.i, by: f.i }); }
          } else {
            ev.push({ k: 'miss', a: f.i });
          }
        }
        if (f.atk >= 1) { f.atk = -1; f.struck = false; f.cd = 0.7 + rand() * 0.8; }
      } else if (d > r) {
        var sp = 2.4;
        f.x += (dx / d * sp + sx * 3) * dt; f.z += (dz / d * sp + sz * 3) * dt;
        f.moving = true;
      } else {
        f.x += sx * 3 * dt; f.z += sz * 3 * dt;
        f.cd -= dt;
        if (f.cd <= 0) { f.atk = 0; f.struck = false; ev.push({ k: 'swing', a: f.i }); }
      }
      // inertie de recul
      f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= Math.pow(0.02, dt); f.vz *= Math.pow(0.02, dt);
      var rr = Math.sqrt(f.x * f.x + f.z * f.z);
      if (rr > R_ARENA) { f.x *= R_ARENA / rr; f.z *= R_ARENA / rr; }
    });
  }

  // ---------- Rendu Three.js ----------
  function mount(host, o) {
    var THREE = window.THREE;
    var TR = o.TR, reduce = o.reduce;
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
    sun.position.set(7, 14, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 40;
    scene.add(sun);
    var rim = new THREE.PointLight(0xff5a1f, 1.4, 30); rim.position.set(0, 5, -10); scene.add(rim);
    var rim2 = new THREE.PointLight(0x4d7cff, 0.9, 30); rim2.position.set(-9, 4, 8); scene.add(rim2);

    // Arène
    var floor = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.8, 0.8, 72), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.92, metalness: 0.1 }));
    floor.position.y = -0.4; floor.receiveShadow = true; scene.add(floor);
    var inner = new THREE.Mesh(new THREE.CircleGeometry(8.6, 72), new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.8, metalness: 0.2 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.005; inner.receiveShadow = true; scene.add(inner);
    var grid = new THREE.PolarGridHelper(8.6, 16, 6, 72, 0x2a2a2e, 0x232327); grid.position.y = 0.01; scene.add(grid);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(9.25, 0.06, 8, 160), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    var torches = [];
    for (var k = 0; k < 8; k++) {
      var a = k / 8 * Math.PI * 2 + Math.PI / 8;
      var pil = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.7 }));
      pil.position.set(Math.cos(a) * 10.6, 0.8, Math.sin(a) * 10.6); pil.castShadow = true; scene.add(pil);
      var fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x4d7cff : 0xff5a1f }));
      fl.position.set(Math.cos(a) * 10.6, 2.35, Math.sin(a) * 10.6); scene.add(fl); torches.push(fl);
    }

    // Matériaux & personnages
    function M(c, x) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.42, metalness: 0.65 }, x || {})); }
    var steel = M(0x9aa0aa, { metalness: 0.9, roughness: 0.28 });
    var dark = M(0x2b2b31, { metalness: 0.55, roughness: 0.55 });
    var wood = M(0x5a3d2b, { metalness: 0.05, roughness: 0.8 });
    function mesh(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; return m; }
    function box(w, h, d, mat, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); }

    function weapon(kind, acc) {
      var g = new THREE.Group();
      if (kind === 'sword' || kind === 'greatsword') {
        var L = kind === 'sword' ? 0.85 : 1.2;
        g.add(box(0.075, L, 0.025, steel, 0, 0.18 + L / 2));
        g.add(box(0.3, 0.05, 0.08, acc, 0, 0.15));
        g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), dark, 0, 0.03));
        g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), acc, 0, -0.09));
      } else if (kind === 'axe') {
        g.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 8), wood, 0, 0.42));
        var hd = box(0.32, 0.26, 0.04, steel, 0.14, 0.84); g.add(hd);
        g.add(box(0.05, 0.3, 0.05, acc, 0.31, 0.84));
      } else if (kind === 'spear') {
        g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), wood, 0, 0.6));
        g.add(mesh(new THREE.ConeGeometry(0.07, 0.3, 8), steel, 0, 1.6));
        g.add(mesh(new THREE.TorusGeometry(0.045, 0.02, 6, 12), acc, 0, 1.42));
      } else if (kind === 'hammer') {
        g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8), wood, 0, 0.38));
        g.add(box(0.42, 0.24, 0.24, steel, 0, 0.88));
        g.add(box(0.44, 0.06, 0.26, acc, 0, 0.88));
      } else {
        g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), dark, 0, 0.3));
        g.add(mesh(new THREE.SphereGeometry(0.16, 12, 10), steel, 0, 0.78));
        for (var s = 0; s < 6; s++) { var sp = mesh(new THREE.ConeGeometry(0.04, 0.14, 6), acc); var th = s / 6 * Math.PI * 2; sp.position.set(Math.cos(th) * 0.17, 0.78, Math.sin(th) * 0.17); sp.rotation.z = -Math.PI / 2; sp.rotation.y = -th; g.add(sp); }
        g.add(mesh(new THREE.ConeGeometry(0.04, 0.14, 6), acc, 0, 0.98));
      }
      return g;
    }

    function knight(f) {
      var acc = M(new THREE.Color(f.c), { metalness: 0.45, roughness: 0.35, emissive: new THREE.Color(f.c), emissiveIntensity: 0.08 });
      var root = new THREE.Group();
      var legL = new THREE.Group(), legR = new THREE.Group();
      legL.position.set(-0.15, 0.52, 0); legR.position.set(0.15, 0.52, 0);
      legL.add(box(0.2, 0.46, 0.22, dark, 0, -0.24)); legL.add(box(0.22, 0.1, 0.3, steel, 0, -0.47, 0.04));
      legR.add(box(0.2, 0.46, 0.22, dark, 0, -0.24)); legR.add(box(0.22, 0.1, 0.3, steel, 0, -0.47, 0.04));
      root.add(legL, legR);
      var body = new THREE.Group(); body.position.y = 0.5; root.add(body);
      body.add(box(0.6, 0.56, 0.38, steel, 0, 0.3));
      body.add(box(0.46, 0.36, 0.05, acc, 0, 0.36, 0.2));
      body.add(box(0.64, 0.09, 0.42, dark, 0, 0.05));
      body.add(box(0.5, 0.16, 0.06, acc, 0, -0.05, 0.19));
      var cape = box(0.56, 0.7, 0.03, acc, 0, 0.18, -0.22); cape.rotation.x = 0.12; body.add(cape);
      var pg = new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      body.add(mesh(pg, acc, -0.38, 0.54), mesh(pg, acc, 0.38, 0.54));
      var head = new THREE.Group(); head.position.y = 0.93; body.add(head);
      head.add(box(0.46, 0.44, 0.46, steel));
      head.add(box(0.36, 0.06, 0.02, M(0x050505, { metalness: 0.2 }), 0, 0.03, 0.235));
      head.add(box(0.06, 0.2, 0.02, M(0x050505, { metalness: 0.2 }), 0, -0.07, 0.235));
      var eyes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.01), new THREE.MeshBasicMaterial({ color: new THREE.Color(f.c) }));
      eyes.position.set(0, 0.03, 0.247); head.add(eyes);
      if (f.h === 'horns') {
        var h1 = mesh(new THREE.ConeGeometry(0.06, 0.3, 8), M(0xe8e2d0, { metalness: 0.1, roughness: 0.6 }), -0.27, 0.2); h1.rotation.z = 0.7; head.add(h1);
        var h2 = mesh(new THREE.ConeGeometry(0.06, 0.3, 8), M(0xe8e2d0, { metalness: 0.1, roughness: 0.6 }), 0.27, 0.2); h2.rotation.z = -0.7; head.add(h2);
      } else if (f.h === 'crest') {
        head.add(box(0.06, 0.16, 0.5, acc, 0, 0.3));
      } else {
        var pl = mesh(new THREE.ConeGeometry(0.1, 0.42, 8), acc, 0, 0.36, -0.05); pl.rotation.x = -0.5; head.add(pl);
      }
      var armR = new THREE.Group(); armR.position.set(0.4, 0.5, 0); body.add(armR);
      armR.add(box(0.15, 0.42, 0.17, dark, 0, -0.2)); armR.add(box(0.17, 0.12, 0.19, steel, 0, -0.42));
      var wpn = weapon(f.w, acc); wpn.position.set(0, -0.44, 0); wpn.rotation.x = Math.PI / 2; armR.add(wpn);
      var armL = new THREE.Group(); armL.position.set(-0.4, 0.5, 0); body.add(armL);
      armL.add(box(0.15, 0.42, 0.17, dark, 0, -0.2)); armL.add(box(0.17, 0.12, 0.19, steel, 0, -0.42));
      if (f.s) {
        var sh = new THREE.Group(); sh.position.set(-0.12, -0.3, 0.12);
        sh.add(box(0.06, 0.58, 0.46, acc)); sh.add(box(0.07, 0.1, 0.48, steel)); sh.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), steel, -0.04));
        armL.add(sh);
      }
      var shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; root.add(shadow);
      root.traverse(function (m) { if (m.isMesh && m.material && m.material.isMeshStandardMaterial) m.userData.base = m.material; });
      root.userData = { body: body, head: head, armR: armR, armL: armL, legL: legL, legR: legR, acc: acc };
      return root;
    }

    // Labels HTML
    function label(f) {
      var d = document.createElement('div');
      d.style.cssText = 'position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:4px;font-family:"Geist Mono",monospace;font-size:11px;letter-spacing:.04em;color:#F2F0EA;white-space:nowrap;text-shadow:0 1px 6px #000;will-change:transform';
      d.innerHTML = '<span>' + f.n + '</span><span style="display:block;width:58px;height:5px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden"><i style="display:block;height:100%;width:100%;background:' + f.c + ';transition:width .3s"></i></span>';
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

    // Particules
    var parts = [];
    var pGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
    function burst(pos, color, n, power) {
      for (var i = 0; i < n; i++) {
        var m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true }));
        m.position.copy(pos);
        scene.add(m);
        parts.push({ m: m, v: new THREE.Vector3((Math.random() - 0.5) * power, Math.random() * power * 0.9 + 1, (Math.random() - 0.5) * power), life: 0.6 + Math.random() * 0.5, g: 9 });
      }
    }

    var world = null, K = [], L = [], cam = { ang: 0.6, drag: false, lx: 0, auto: true }, speed = 1, winT = 0, shake = 0, raf = 0, last = 0, dead = false;
    var v3 = new THREE.Vector3();

    function clearFighters() {
      K.forEach(function (k) { scene.remove(k); });
      L.forEach(function (l) { l.remove(); });
      floats.forEach(function (f) { f.d.remove(); }); floats = [];
      parts.forEach(function (p) { scene.remove(p.m); }); parts = [];
      K = []; L = [];
    }

    function start(roster) {
      clearFighters();
      world = createWorld(roster);
      roster.forEach(function (f) { var k = knight(f); scene.add(k); K.push(k); L.push(label(f)); });
      winT = 0;
      cam.auto = true;
    }

    var tmpCam = new THREE.Vector3(), lookAt = new THREE.Vector3(0, 0.8, 0);
    function frame(now) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      var rdt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      var dt = rdt * speed;
      if (!world) return;
      var ev = [];
      if (!world.over) stepWorld(world, dt, ev); else winT += rdt;
      ev.forEach(function (e) { o.onEvent(e, world); handle(e); });
      // personnages
      var tt = world.t;
      world.F.forEach(function (f, i) {
        var k = K[i], u = k.userData;
        k.position.set(f.x, 0, f.z);
        k.rotation.y = f.face;
        if (!f.alive) {
          var p = Math.min(1, f.koT / 0.45);
          u.body.rotation.x = -p * 1.35; k.position.y = -p * 0.12;
          u.legL.rotation.x = u.legR.rotation.x = 0;
          k.traverse(function (m) { if (m.isMesh && m.userData.base && !m.userData.gray) { m.material = m.userData.base.clone(); m.material.color.lerp(new THREE.Color(0x333338), 0.8); m.material.emissiveIntensity = 0; m.userData.gray = true; } });
          L[i].style.opacity = '0.25';
          return;
        }
        var walk = f.moving ? Math.sin(tt * 11 + i) * 0.55 : 0;
        u.legL.rotation.x = walk; u.legR.rotation.x = -walk;
        u.body.position.y = 0.5 + (f.moving ? Math.abs(Math.sin(tt * 11 + i)) * 0.05 : Math.sin(tt * 2 + i) * 0.012);
        var th = -0.79;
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
        u.armL.rotation.x = -0.6 + (f.moving ? -walk * 0.4 : 0);
        u.acc.emissiveIntensity = f.hitFlash > 0 ? 0.9 : 0.08;
      });
      // caméra
      if (cam.auto) cam.ang += rdt * 0.07;
      var cr = world.over ? 6 : (host.clientWidth < 600 ? 15 : 13), ch = world.over ? 3.4 : (host.clientWidth < 600 ? 10 : 8.2);
      var target;
      if (world.over) target = new THREE.Vector3(world.F[world.winner].x, 0.9, world.F[world.winner].z);
      else { var cx = 0, cz = 0, na = 0; world.F.forEach(function (f) { if (f.alive) { cx += f.x; cz += f.z; na++; } }); target = new THREE.Vector3(na ? cx / na * 0.7 : 0, 0.6, na ? cz / na * 0.7 : 0); }
      lookAt.lerp(target, Math.min(1, rdt * 2.5));
      tmpCam.set(lookAt.x + Math.cos(cam.ang) * cr, ch, lookAt.z + Math.sin(cam.ang) * cr);
      camera.position.lerp(tmpCam, Math.min(1, rdt * 2));
      if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - rdt * 1.5); }
      camera.lookAt(lookAt);
      torches.forEach(function (t, j) { t.rotation.y += rdt * 1.5; t.position.y = 2.35 + Math.sin(now / 400 + j) * 0.08; });
      // particules
      for (var p = parts.length - 1; p >= 0; p--) {
        var q = parts[p]; q.life -= rdt; q.v.y -= q.g * rdt; q.m.position.addScaledVector(q.v, rdt); q.m.rotation.x += rdt * 8;
        if (q.m.position.y < 0.03) { q.m.position.y = 0.03; q.v.multiplyScalar(0.5); }
        q.m.material.opacity = Math.max(0, Math.min(1, q.life * 2));
        if (q.life <= 0) { scene.remove(q.m); parts.splice(p, 1); }
      }
      renderer.render(scene, camera);
      // labels
      var w = host.clientWidth, h = host.clientHeight;
      world.F.forEach(function (f, i) {
        v3.set(K[i].position.x, K[i].position.y + 2.05, K[i].position.z).project(camera);
        L[i].style.transform = 'translate(' + ((v3.x + 1) / 2 * w) + 'px,' + ((1 - v3.y) / 2 * h) + 'px) translate(-50%,-100%)';
        L[i].querySelector('i').style.width = (Math.max(0, f.hp) / 50 * 100) + '%';
      });
      for (var j = floats.length - 1; j >= 0; j--) {
        var fl = floats[j]; fl.life -= rdt; fl.p.y += fl.vy * rdt;
        v3.copy(fl.p).project(camera);
        fl.d.style.transform = 'translate(' + ((v3.x + 1) / 2 * w) + 'px,' + ((1 - v3.y) / 2 * h) + 'px) translate(-50%,-50%)';
        fl.d.style.opacity = Math.min(1, fl.life * 2);
        if (fl.life <= 0) { fl.d.remove(); floats.splice(j, 1); }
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
        if (e.special) floatText(e.move, a.f.c, new THREE.Vector3(a.x, 2.75, a.z), false);
        if (e.crit) shake = 0.25;
      } else if (e.k === 'oops') {
        var f = F[e.a];
        floatText(e.move + ' −' + e.dmg, '#9A978F', new THREE.Vector3(f.x, 2.6, f.z), false);
        burst(new THREE.Vector3(f.x, 1.2, f.z), 0x9a978f, 8, 3);
      } else if (e.k === 'ko') {
        var g = F[e.a];
        floatText('K.O.', '#FF5A1F', new THREE.Vector3(g.x, 2.4, g.z), true);
        burst(new THREE.Vector3(g.x, 0.6, g.z), 0x555555, 26, 5);
      } else if (e.k === 'win') {
        var wv = F[e.a];
        for (var c = 0; c < 4; c++) setTimeout(function () { if (!dead && world) burst(new THREE.Vector3(wv.x, 2.2, wv.z), [new THREE.Color(wv.f.c), 0xff5a1f, 0x4d7cff, 0xf2f0ea][Math.floor(Math.random() * 4)], 40, 9); }, c * 260);
      }
    }

    // Interaction caméra (glisser pour tourner)
    var cv = renderer.domElement;
    cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', function (e) { cam.drag = true; cam.auto = false; cam.lx = e.clientX; });
    window.addEventListener('pointerup', function () { cam.drag = false; });
    cv.addEventListener('pointermove', function (e) { if (cam.drag) { cam.ang += (e.clientX - cam.lx) * 0.008; cam.lx = e.clientX; } });

    var ro = new ResizeObserver(function () { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); });
    ro.observe(host);
    camera.position.set(9, 9.5, 12);
    raf = requestAnimationFrame(frame);

    return {
      start: start,
      setSpeed: function (s) { speed = s; },
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); ro.disconnect(); clearFighters();
        scene.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.dispose) m.material.dispose(); });
        renderer.dispose(); host.innerHTML = '';
      }
    };
  }

  window.RMArena3D = { mount: mount, createWorld: createWorld, stepWorld: stepWorld };
})();
