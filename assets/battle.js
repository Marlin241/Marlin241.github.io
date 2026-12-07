/* Arène — mini battle royale (IA ou stack). Vainqueur tiré au hasard, chances égales. */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var TR = function (fr, en) { return EN ? en : fr; };
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  var THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  function webgl() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }
  function loadScript(src, cb) { var sc = document.createElement('script'); sc.src = src; sc.async = true; var done = false; var to = setTimeout(function () { if (!done) { done = true; cb(false); } }, 9000); sc.onload = function () { if (!done) { done = true; clearTimeout(to); cb(true); } }; sc.onerror = function () { if (!done) { done = true; clearTimeout(to); cb(false); } }; document.head.appendChild(sc); }
  function load3d(cb) { if (window.THREE && window.RMArena3D) return cb(true); if (!webgl()) return cb(false); var go = function () { if (window.RMArena3D) return cb(true); loadScript(BASE + 'battle3d.js', cb); }; if (window.THREE) go(); else loadScript(THREE_URL, function (ok) { if (ok) go(); else cb(false); }); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Sons (WebAudio, aucun fichier) — coupés par défaut ----------
  var store = { get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  var Sfx = (function () {
    var ac = null, master = null, crowd = null, on = store.get('rm_sound', false);
    function ctx() {
      if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function noise(dur) { var b = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur | 0), ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; var s = ac.createBufferSource(); s.buffer = b; return s; }
    function env(node, t, a, peak, dec) { var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); node.connect(g); g.connect(master); return g; }
    function tone(type, f0, f1, t, dur, vol) { var o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(o, t, 0.005, vol, dur); o.start(t); o.stop(t + dur + 0.05); }
    var api = {
      enabled: function () { return on; },
      toggle: function () { on = !on; store.set('rm_sound', on); if (on) { ctx(); api.crowd(true); } else api.crowd(false); return on; },
      swing: function () { if (!on || !ctx()) return; var t = ac.currentTime, n = noise(0.22), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.18); n.connect(f); env(f, t, 0.03, 0.18, 0.16); n.start(t); },
      hit: function (crit) { if (!on || !ctx()) return; var t = ac.currentTime; [523, 1187, 2093, 3320].forEach(function (fr, i) { tone('triangle', fr * (crit ? 0.9 : 1), fr * 0.98, t, 0.35 - i * 0.05, (crit ? 0.22 : 0.14) / (i + 1)); }); var n = noise(0.06), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; n.connect(hp); env(hp, t, 0.002, 0.3, 0.05); n.start(t); if (crit) tone('sine', 120, 50, t, 0.3, 0.35); },
      oops: function () { if (!on || !ctx()) return; var t = ac.currentTime; tone('square', 220, 110, t, 0.25, 0.06); },
      ko: function () { if (!on || !ctx()) return; var t = ac.currentTime; tone('sine', 140, 40, t, 0.5, 0.45); var n = noise(0.4), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; n.connect(lp); env(lp, t, 0.01, 0.3, 0.35); n.start(t); },
      zone: function () { if (!on || !ctx()) return; var t = ac.currentTime; tone('sawtooth', 80, 160, t, 0.9, 0.05); },
      win: function () { if (!on || !ctx()) return; var t = ac.currentTime; [392, 523, 659, 784].forEach(function (fr, i) { tone('triangle', fr, 0, t + i * 0.13, 0.5, 0.16); }); var n = noise(2.2), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.6; n.connect(bp); env(bp, t + 0.2, 0.5, 0.22, 1.6); n.start(t + 0.2); },
      crowd: function (start) {
        if (!start) { if (crowd) { try { crowd.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3); crowd.n.stop(ac.currentTime + 1); } catch (e) {} crowd = null; } return; }
        if (!on || crowd || !ctx()) return;
        var n = noise(4); n.loop = true; var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.5; var g = ac.createGain(); g.gain.value = 0.0001; n.connect(bp); bp.connect(g); g.connect(master); g.gain.setTargetAtTime(0.05, ac.currentTime, 0.8); n.start(); crowd = { n: n, g: g };
      }
    };
    return api;
  })();

  var ROSTERS = {
    ai: [
      { n: 'Claude', e: 'quill', w: 'sword', s: true, h: 'plume', c: '#E07A5F', tag: TR('contexte XXL', 'XXL context'), m: [TR('Fenêtre de contexte géante', 'Giant context window'), TR('Refactor complet', 'Full refactor'), TR('Réponse en trois parties', 'Three-part answer')] },
      { n: 'ChatGPT', e: 'bubble', w: 'spear', s: false, h: 'crest', c: '#3DDC97', tag: TR('touche-à-tout', 'jack of all trades'), m: [TR('Bien sûr ! Voici…', 'Sure! Here\'s…'), TR('Plugin surprise', 'Surprise plugin'), TR('Image générée en vol', 'Mid-air image generation')] },
      { n: 'Gemini', e: 'twins', w: 'mace', s: true, h: 'horns', c: '#4D7CFF', tag: TR('multimodal', 'multimodal'), m: [TR('Recherche éclair', 'Lightning search'), TR('Million de tokens', 'Million tokens'), TR('Vision multimodale', 'Multimodal vision')] },
      { n: 'Mistral', e: 'wind', w: 'axe', s: false, h: 'plume', c: '#F7C948', tag: TR('vent du sud', 'southern wind'), m: [TR('Rafale de mistral', 'Mistral gust'), TR('Poids ouverts', 'Open weights'), TR('Efficacité à la française', 'French efficiency')] },
      { n: 'Llama', e: 'peaks', w: 'hammer', s: false, h: 'horns', c: '#B8A6FF', tag: TR('open source', 'open source'), m: [TR('Fine-tune sauvage', 'Wild fine-tune'), TR('Crachat de lama', 'Llama spit'), TR('Fork en masse', 'Mass fork')] },
      { n: 'DeepSeek', e: 'eye', w: 'greatsword', s: false, h: 'crest', c: '#4DD0E1', tag: TR('raisonneur', 'reasoner'), m: [TR('Chaîne de pensée', 'Chain of thought'), TR('Coût divisé par dix', 'Cost cut by ten'), TR('Réflexion profonde', 'Deep think')] }
    ],
    stack: [
      { n: 'Python', e: 'snake', w: 'spear', s: false, h: 'plume', c: '#FFD43B', tag: TR('le couteau suisse', 'the swiss knife'), m: [TR('List comprehension', 'List comprehension'), TR('import antigravity', 'import antigravity'), TR('Indentation parfaite', 'Perfect indentation')] },
      { n: 'Node.js', e: 'bolt', w: 'axe', s: true, h: 'horns', c: '#7CC46A', tag: TR('event loop', 'event loop'), m: [TR('Event loop infinie', 'Endless event loop'), TR('npm install (847 paquets)', 'npm install (847 packages)'), TR('Async/await', 'Async/await')] },
      { n: 'Flutter', e: 'wing', w: 'sword', s: true, h: 'crest', c: '#4FC3F7', tag: TR('hot reload', 'hot reload'), m: [TR('Hot reload', 'Hot reload'), TR('Widget dans un widget', 'Widget inside a widget'), TR('60 images/seconde', '60 frames per second')] },
      { n: 'React', e: 'cycle', w: 'mace', s: false, h: 'plume', c: '#9D8CFF', tag: TR('virtual DOM', 'virtual DOM'), m: [TR('Re-render', 'Re-render'), TR('useEffect sans fin', 'Endless useEffect'), TR('Virtual DOM', 'Virtual DOM')] },
      { n: 'Docker', e: 'crate', w: 'hammer', s: false, h: 'crest', c: '#3D7BFF', tag: TR('conteneurisé', 'containerised'), m: [TR('Ça marche sur ma machine', 'Works on my machine'), TR('docker compose up', 'docker compose up'), TR('Conteneur blindé', 'Armoured container')] },
      { n: 'PostgreSQL', e: 'db', w: 'greatsword', s: false, h: 'horns', c: '#B0C4DE', tag: TR('ACID', 'ACID'), m: [TR('JOIN mortel', 'Deadly JOIN'), TR('Transaction ACID', 'ACID transaction'), TR('VACUUM', 'VACUUM')] }
    ]
  };
  var MISHAPS = {
    ai: [TR('Hallucination', 'Hallucination'), TR('Rate limit', 'Rate limit'), TR('Timeout', 'Timeout')],
    stack: [TR('Merge conflict', 'Merge conflict'), TR('Erreur 500', 'Error 500'), TR('Bug en prod un vendredi', 'Friday prod bug')]
  };

  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  // Toutes les stats sont identiques : chaque combattant a la même chance de gagner.
  function simulate(mode) {
    var F = ROSTERS[mode].map(function (f, i) { return { i: i, n: f.n, c: f.c, m: f.m, hp: 50 }; });
    var ev = [], guard = 0;
    var alive = function () { return F.filter(function (f) { return f.hp > 0; }); };
    while (alive().length > 1 && guard++ < 400) {
      var al = alive(), a = pick(al);
      if (Math.random() < 0.12) {
        var dmg0 = rnd(4, 9);
        a.hp = Math.max(0, a.hp - dmg0);
        ev.push({ k: 'oops', a: a.i, move: pick(MISHAPS[mode]), dmg: dmg0, ko: a.hp === 0 });
        continue;
      }
      var others = al.filter(function (f) { return f !== a; });
      var t = pick(others);
      var crit = Math.random() < 0.12;
      var dmg = rnd(9, 18) * (crit ? 1.6 : 1) | 0;
      t.hp = Math.max(0, t.hp - dmg);
      ev.push({ k: 'hit', a: a.i, t: t.i, move: pick(a.m), dmg: dmg, crit: crit, ko: t.hp === 0 });
    }
    var w = alive()[0] || F[0];
    return { ev: ev, winner: w.i };
  }

  // Avatar pixel original (5x5 symétrique), dérivé du nom.
  function avatar(name, color, size) {
    var h = 2166136261;
    for (var i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    var px = size / 7, out = '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true" shape-rendering="crispEdges">';
    out += '<rect width="' + size + '" height="' + size + '" rx="' + (px * 1.2) + '" fill="#111113"/>';
    for (var y = 0; y < 5; y++) for (var x = 0; x < 3; x++) {
      var bit = (h >>> (y * 3 + x)) & 1;
      if (y === 1 && x === 1) bit = 0;
      if (bit) {
        [x, 4 - x].forEach(function (xx, j) { if (j === 1 && xx === x) return; out += '<rect x="' + ((xx + 1) * px) + '" y="' + ((y + 1) * px) + '" width="' + px + '" height="' + px + '" fill="' + color + '"/>'; });
      }
    }
    out += '<rect x="' + (2 * px) + '" y="' + (2.2 * px) + '" width="' + (px * 0.8) + '" height="' + (px * 0.8) + '" fill="#F2F0EA"/><rect x="' + (4.2 * px) + '" y="' + (2.2 * px) + '" width="' + (px * 0.8) + '" height="' + (px * 0.8) + '" fill="#F2F0EA"/>';
    return out + '</svg>';
  }

  // ---------- Terminal ----------
  function inTerminal(mode, print, done) {
    var R = ROSTERS[mode], res = simulate(mode), i = 0;
    print('> arena.start(mode=\'' + (mode === 'ai' ? 'ai' : 'stack') + '\', fighters=' + R.length + ')', '#85827B');
    print(R.map(function (f) { return f.n; }).join('  ·  '), '#F2F0EA');
    var step = function () {
      if (i >= res.ev.length) {
        print(TR('VAINQUEUR : ', 'WINNER: ') + R[res.winner].n + TR('  (rejoue : il change à chaque bataille)', '  (play again: it changes every battle)'), '#FF5A1F');
        if (done) done();
        return;
      }
      var e = res.ev[i++], line;
      if (e.k === 'oops') line = R[e.a].n + ' — ' + e.move + ' ! −' + e.dmg + TR(' PV (auto-infligé)', ' HP (self-inflicted)');
      else line = R[e.a].n + ' → ' + R[e.t].n + ' : « ' + e.move + ' »' + (e.crit ? TR(' CRITIQUE', ' CRITICAL') : '') + ' −' + e.dmg + TR(' PV', ' HP');
      print(line, e.crit ? '#4D7CFF' : '#CFCCC4');
      if (e.ko) print('  ✕ ' + R[e.k === 'oops' ? e.a : e.t].n + ' K.O.', '#FF5A1F');
      setTimeout(step, reduce ? 0 : 260);
    };
    setTimeout(step, 300);
  }

  // ---------- Arène visuelle ----------
  var root = null, state = { mode: 'ai', timer: null, speed: 1, lastFocus: null, gen: 0 };
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function css() {
    if (document.getElementById('arena-css')) return;
    var s = el('style', { id: 'arena-css' });
    s.textContent = [
      '.arena{position:fixed;inset:0;z-index:90;background:rgba(5,5,5,.96);backdrop-filter:blur(6px);color:#F2F0EA;font-family:Geist,system-ui,sans-serif;display:flex;flex-direction:column;overflow:auto}',
      '.arena *{box-sizing:border-box}',
      '.ar-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:20px 4vw;border-bottom:1px solid #1A1A1D}',
      '.ar-title{font-family:Unbounded,sans-serif;font-weight:700;font-size:clamp(22px,3vw,34px);letter-spacing:-.04em}',
      '.ar-title em{font-family:"Instrument Serif",serif;font-weight:400;color:#FF5A1F}',
      '.ar-btn{font:inherit;font-family:"Geist Mono",monospace;font-size:12px;letter-spacing:.06em;color:#F2F0EA;background:#111113;border:1px solid #2A2A2E;border-radius:999px;padding:11px 16px;cursor:pointer;min-height:40px}',
      '.ar-btn:hover{border-color:#FF5A1F}.ar-btn[aria-pressed=true]{background:#F2F0EA;color:#050505;border-color:#F2F0EA}',
      '.ar-btn:focus-visible{outline:2px solid #FF5A1F;outline-offset:3px}',
      '.ar-main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;padding:28px 4vw}',
      '@media (max-width:900px){.ar-main{grid-template-columns:1fr}}',
      '.ar-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-content:start}',
      '@media (max-width:640px){.ar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '.ar-f{position:relative;border:1px solid #222226;border-radius:18px;padding:16px;background:#0A0A0B;display:flex;flex-direction:column;gap:10px;transition:filter .4s,opacity .4s,border-color .3s}',
      '.ar-f .nm{font-family:Unbounded,sans-serif;font-weight:600;font-size:18px;letter-spacing:-.03em}',
      '.ar-f .tg{font-family:"Geist Mono",monospace;font-size:11px;color:#85827B}',
      '.ar-hp{height:6px;border-radius:3px;background:#1E1E22;overflow:hidden}.ar-hp>i{display:block;height:100%;width:100%;transition:width .35s cubic-bezier(.2,.7,.2,1)}',
      '.ar-f.ko{filter:grayscale(1);opacity:.45}.ar-f .ko-st{position:absolute;right:14px;top:12px;font-family:Unbounded,sans-serif;font-weight:700;font-size:20px;color:#FF5A1F;opacity:0;transform:rotate(-12deg) scale(1.6);transition:all .35s cubic-bezier(.2,.7,.2,1)}',
      '.ar-f.ko .ko-st{opacity:1;transform:rotate(-12deg) scale(1)}',
      '.ar-f.win{border-color:#FF5A1F;box-shadow:0 0 0 4px rgba(255,90,31,.15),0 30px 80px -30px rgba(255,90,31,.6)}',
      '.ar-dmg{position:absolute;left:50%;top:30%;font-family:Unbounded,sans-serif;font-weight:700;font-size:22px;pointer-events:none;white-space:nowrap}',
      '.ar-shot{position:absolute;width:10px;height:10px;border-radius:2px;pointer-events:none;z-index:3}',
      '.ar-side{display:flex;flex-direction:column;gap:12px}',
      '.ar-log{flex:1;min-height:220px;max-height:46vh;overflow:auto;border:1px solid #222226;border-radius:16px;background:#0A0A0B;padding:14px 16px;font-family:"Geist Mono",monospace;font-size:12.5px;line-height:1.7;color:#CFCCC4}',
      '.ar-log .k{color:#FF5A1F}.ar-log .c{color:#4D7CFF}',
      '.ar-banner{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;background:rgba(5,5,5,.72);border-radius:18px;opacity:0;pointer-events:none;transition:opacity .5s}',
      '.ar-banner.on{opacity:1;pointer-events:auto}',
      '.ar-banner .w1{font-family:"Geist Mono",monospace;font-size:12px;letter-spacing:.14em;color:#FF5A1F}',
      '.ar-banner .w2{font-family:Unbounded,sans-serif;font-weight:700;font-size:clamp(40px,7vw,88px);letter-spacing:-.06em;line-height:1}',
      '.ar-banner .w3{font-size:15px;color:#9A978F;max-width:420px}',
      '.ar-stage{position:relative;min-height:62vh;border:1px solid #222226;border-radius:18px;overflow:hidden;background:#050505}',
      '@media (max-width:900px){.ar-stage{min-height:56vh}}',
      '.ar-stage .ar-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"Geist Mono",monospace;font-size:12px;color:#85827B}',
      '.ar-hint{position:absolute;left:14px;bottom:12px;font-family:"Geist Mono",monospace;font-size:11px;color:#85827B;pointer-events:none}',
      '.ar-bet{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;background:radial-gradient(ellipse at center,rgba(5,5,5,.55),rgba(5,5,5,.9));text-align:center}',
      '.ar-bet h3{margin:0;font-family:Unbounded,sans-serif;font-weight:700;font-size:clamp(22px,3vw,34px);letter-spacing:-.04em}',
      '.ar-bet p{margin:0;color:#9A978F;font-size:14px;max-width:460px}',
      '.ar-picks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:min(620px,100%)}',
      '@media (max-width:560px){.ar-picks{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '.ar-pick{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #2A2A2E;border-radius:14px;background:#0A0A0B;color:#F2F0EA;font:inherit;text-align:left;cursor:pointer;min-height:56px;transition:border-color .2s,transform .2s}',
      '.ar-pick:hover,.ar-pick:focus-visible{border-color:var(--c);transform:translateY(-3px);outline:none}',
      '.ar-pick b{display:block;font-family:Unbounded,sans-serif;font-size:14px;letter-spacing:-.02em}.ar-pick small{font-family:"Geist Mono",monospace;font-size:10.5px;color:#85827B}',
      '.ar-skip{background:none;border:0;color:#9A978F;font-family:"Geist Mono",monospace;font-size:12px;text-decoration:underline;cursor:pointer;padding:8px}',
      '.ar-pill{position:absolute;left:14px;top:12px;z-index:3;font-family:"Geist Mono",monospace;font-size:11px;padding:7px 11px;border:1px solid #2A2A2E;border-radius:999px;background:rgba(10,10,11,.8);color:#F2F0EA}',
      '.ar-streak{font-family:"Geist Mono",monospace;font-size:12px;color:#85827B}',
      '.ar-note{font-family:"Geist Mono",monospace;font-size:11px;color:#85827B;line-height:1.6}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function open(mode) {
    css();
    if (root) close();
    state.mode = mode || state.mode;
    state.lastFocus = document.activeElement;
    root = el('div', { class: 'arena', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ar-t' });
    root.innerHTML =
      '<div class="ar-top"><div id="ar-t" class="ar-title">' + TR('Arène — battle royale <em>des IA</em>', 'Arena — <em>AI</em> battle royale') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
      '<button type="button" class="ar-btn" data-mode="ai">' + TR('LES IA', 'THE AIs') + '</button>' +
      '<button type="button" class="ar-btn" data-mode="stack">' + TR('MA STACK', 'MY STACK') + '</button>' +
      '<button type="button" class="ar-btn" data-act="replay">' + TR('REJOUER', 'PLAY AGAIN') + '</button>' +
      '<button type="button" class="ar-btn" data-act="fast">' + TR('ACCÉLÉRER', 'SPEED UP') + '</button>' +
      '<button type="button" class="ar-btn" data-act="sound" aria-pressed="' + Sfx.enabled() + '">' + (Sfx.enabled() ? TR('SON : ON', 'SOUND: ON') : TR('SON : OFF', 'SOUND: OFF')) + '</button>' +
      '<button type="button" class="ar-btn" data-act="close" aria-label="' + TR('Fermer l\'arène', 'Close the arena') + '">✕</button></div></div>' +
      '<div class="ar-main"><div class="ar-grid"></div><div class="ar-side"><div class="ar-log" aria-live="polite"></div>' +
      '<div class="ar-note">' + TR('Les combattants ont exactement les mêmes statistiques : le vainqueur est tiré au hasard et change à chaque bataille. Chevaliers 3D originaux modélisés en code, aucun logo officiel — c\'est pour rire.', 'Every fighter has exactly the same stats: the winner is random and changes every battle. Original 3D knights modelled in code, no official logos — it is all in good fun.') + '</div></div></div>';
    document.body.appendChild(root);
    document.documentElement.style.overflow = 'hidden';
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mode) { state.mode = b.dataset.mode; start(); }
      else if (b.dataset.act === 'replay') start();
      else if (b.dataset.act === 'fast') { state.speed = state.speed === 1 ? 3 : 1; b.setAttribute('aria-pressed', state.speed > 1); if (state.ctl) state.ctl.setSpeed(state.speed); }
      else if (b.dataset.act === 'close') close();
      else if (b.dataset.act === 'sound') { var on = Sfx.toggle(); b.setAttribute('aria-pressed', on); b.textContent = on ? TR('SON : ON', 'SOUND: ON') : TR('SON : OFF', 'SOUND: OFF'); }
      else if (b.dataset.pick != null) { if (state.choose) state.choose(+b.dataset.pick); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { var f = root.querySelectorAll('button'); var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
    start();
    var fb = root.querySelector('[data-act=replay]'); if (fb) fb.focus();
  }

  function close() {
    if (!root) return;
    clearTimeout(state.timer);
    state.gen++;
    if (state.ctl) { state.ctl.destroy(); state.ctl = null; }
    Sfx.crowd(false);
    state.onEvent = null;
    root.remove(); root = null;
    document.documentElement.style.overflow = '';
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function start() {
    clearTimeout(state.timer);
    if (state.use3d !== false) {
      var g3 = ++state.gen;
      paintChrome();
      var grid0 = root.querySelector('.ar-grid, .ar-stage');
      if (!state.ctl) {
        grid0.className = 'ar-stage';
        grid0.innerHTML = '<div class="ar-load">' + TR('Chargement de l\'arène 3D…', 'Loading the 3D arena…') + '</div>';
      }
      load3d(function (ok) {
        if (!root || g3 !== state.gen) return;
        if (!ok) { state.use3d = false; grid0.className = 'ar-grid'; grid0.innerHTML = ''; start(); return; }
        start3d(grid0);
      });
      return;
    }
    var gen = ++state.gen;
    var live = function () { return root && gen === state.gen; };
    var R = ROSTERS[state.mode], res = simulate(state.mode);
    paintChrome();
    var grid = root.querySelector('.ar-grid'), log = root.querySelector('.ar-log');
    grid.innerHTML = ''; log.innerHTML = '';
    var cards = R.map(function (f) {
      var c = el('div', { class: 'ar-f' });
      c.innerHTML = '<span class="ko-st">K.O.</span>' + avatar(f.n, f.c, 56) + '<div><div class="nm">' + f.n + '</div><div class="tg">' + f.tag + '</div></div><div class="ar-hp"><i style="background:' + f.c + '"></i></div><div class="tg hpv">50 / 50 ' + TR('PV', 'HP') + '</div>';
      grid.appendChild(c);
      return c;
    });
    var banner = el('div', { class: 'ar-banner' }); grid.appendChild(banner);
    var hp = R.map(function () { return 50; });
    var write = function (html) { var d = el('div', {}, html); log.appendChild(d); log.scrollTop = log.scrollHeight; };
    write('<span style="color:#85827B">&gt; arena.start(' + R.length + ' ' + TR('combattants', 'fighters') + ')</span>');
    var i = 0;
    var setHp = function (k) { var p = Math.max(0, hp[k]); cards[k].querySelector('.ar-hp>i').style.width = (p / 50 * 100) + '%'; cards[k].querySelector('.hpv').textContent = p + ' / 50 ' + TR('PV', 'HP'); };
    var floatDmg = function (k, txt, col) {
      var d = el('div', { class: 'ar-dmg' }, txt); d.style.color = col; cards[k].appendChild(d);
      if (d.animate && !reduce) d.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-46px)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = function () { d.remove(); };
      else setTimeout(function () { d.remove(); }, 600);
    };
    var shoot = function (a, t, col, cb) {
      if (reduce || !grid.animate) { cb(); return; }
      var g = grid.getBoundingClientRect(), A = cards[a].getBoundingClientRect(), B = cards[t].getBoundingClientRect();
      var s = el('div', { class: 'ar-shot' }); s.style.background = col; s.style.boxShadow = '0 0 16px ' + col; grid.appendChild(s);
      var x0 = A.left - g.left + A.width / 2, y0 = A.top - g.top + 40, x1 = B.left - g.left + B.width / 2, y1 = B.top - g.top + 40;
      cards[a].animate([{ transform: 'none' }, { transform: 'translate(' + ((x1 - x0) * 0.06) + 'px,' + ((y1 - y0) * 0.06) + 'px) scale(1.03)' }, { transform: 'none' }], { duration: 300 / state.speed });
      s.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) rotate(0deg)' }, { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 60) + 'px) rotate(180deg)' }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) rotate(360deg)' }], { duration: 380 / state.speed, easing: 'cubic-bezier(.5,0,.5,1)' }).onfinish = function () { s.remove(); cb(); };
    };
    var shake = function (k) { if (!reduce && cards[k].animate) cards[k].animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 260 }); };
    var confetti = function (col) {
      if (reduce || !grid.animate) return;
      var g = grid.getBoundingClientRect();
      for (var n = 0; n < 70; n++) {
        var p = el('div', { class: 'ar-shot' }); p.style.width = p.style.height = (4 + Math.random() * 6) + 'px';
        p.style.background = [col, '#F2F0EA', '#FF5A1F', '#4D7CFF'][n % 4]; grid.appendChild(p);
        var x = g.width / 2, y = g.height / 2, dx = (Math.random() - .5) * g.width, dy = -Math.random() * g.height * .6;
        p.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)', opacity: 1 }, { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 1, offset: .6 }, { transform: 'translate(' + (x + dx * 1.1) + 'px,' + (y + dy + g.height * .5) + 'px) rotate(900deg)', opacity: 0 }], { duration: 1800 + Math.random() * 800, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = (function (q) { return function () { q.remove(); }; })(p);
      }
    };
    var next = function () {
      if (!live()) return;
      if (i >= res.ev.length) {
        var w = R[res.winner];
        cards[res.winner].classList.add('win');
        banner.innerHTML = '<div class="w1">' + TR('VAINQUEUR', 'WINNER') + '</div><div class="w2" style="color:' + w.c + '">' + w.n + '</div><div class="w3">' + TR('Rejoue : le vainqueur change à chaque bataille.', 'Play again: the winner changes every battle.') + '</div><button type="button" class="ar-btn" data-act="replay" style="margin-top:8px">' + TR('NOUVELLE BATAILLE', 'NEW BATTLE') + '</button>';
        banner.classList.add('on');
        write('<span class="k">' + TR('VAINQUEUR : ', 'WINNER: ') + w.n + '</span>');
        confetti(w.c);
        return;
      }
      var e = res.ev[i++];
      if (e.k === 'oops') {
        hp[e.a] -= e.dmg; shake(e.a); setHp(e.a); floatDmg(e.a, '−' + e.dmg, '#9A978F');
        write(R[e.a].n + ' — ' + e.move + ' ! <span style="color:#85827B">−' + e.dmg + TR(' PV (auto-infligé)', ' HP (self-inflicted)') + '</span>');
        if (e.ko) { cards[e.a].classList.add('ko'); write('<span class="k">✕ ' + R[e.a].n + ' K.O.</span>'); }
        state.timer = setTimeout(next, 620 / state.speed);
        return;
      }
      shoot(e.a, e.t, R[e.a].c, function () {
        if (!live()) return;
        hp[e.t] -= e.dmg; shake(e.t); setHp(e.t); floatDmg(e.t, '−' + e.dmg + (e.crit ? '!' : ''), e.crit ? '#4D7CFF' : '#FF5A1F');
        write('<b style="color:' + R[e.a].c + '">' + R[e.a].n + '</b> → ' + R[e.t].n + ' : « ' + e.move + ' »' + (e.crit ? ' <span class="c">' + TR('CRITIQUE', 'CRITICAL') + '</span>' : '') + ' −' + e.dmg);
        if (e.ko) { cards[e.t].classList.add('ko'); write('<span class="k">✕ ' + R[e.t].n + ' K.O.</span>'); }
        state.timer = setTimeout(next, 420 / state.speed);
      });
    };
    state.timer = setTimeout(next, 500);
  }

  function paintChrome() {
    root.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === state.mode); });
    root.querySelector('#ar-t').innerHTML = state.mode === 'ai' ? TR('Arène — battle royale <em>des IA</em>', 'Arena — <em>AI</em> battle royale') : TR('Arène — battle royale <em>de ma stack</em>', 'Arena — <em>my stack\'s</em> battle royale');
  }

  function start3d(stage) {
    var R = ROSTERS[state.mode], log = root.querySelector('.ar-log');
    log.innerHTML = '';
    var write = function (html) { var d = el('div', {}, html); log.appendChild(d); log.scrollTop = log.scrollHeight; };
    ['.ar-banner', '.ar-bet', '.ar-pill'].forEach(function (q) { var x = stage.querySelector(q); if (x) x.remove(); });
    if (!state.ctl) {
      stage.innerHTML = '';
      var host = el('div', {}); host.style.cssText = 'position:absolute;inset:0';
      stage.appendChild(host);
      stage.appendChild(el('div', { class: 'ar-hint' }, TR('glissez pour tourner la caméra', 'drag to rotate the camera')));
      state.ctl = window.RMArena3D.mount(host, { TR: TR, reduce: reduce, onEvent: function (e, w) { if (state.onEvent) state.onEvent(e, w); } });
    }
    state.ctl.setSpeed(state.speed);
    state.ctl.prepare(R);
    var banner = el('div', { class: 'ar-banner' }); stage.appendChild(banner);
    var stats = store.get('rm_arena', { streak: 0, best: 0, bets: 0, wins: 0 });
    // Écran de pari
    var bet = el('div', { class: 'ar-bet', role: 'group', 'aria-label': TR('Choisis ton champion', 'Pick your champion') });
    bet.innerHTML = '<h3>' + TR('Choisis ton champion', 'Pick your champion') + '</h3><p>' + TR('Mise sur le combattant qui, selon toi, restera le dernier debout. Le hasard décide, à chances égales.', 'Bet on the fighter you think will be the last one standing. Chance decides, with equal odds.') + '</p>' +
      '<div class="ar-picks">' + R.map(function (f, i) { return '<button type="button" class="ar-pick" data-pick="' + i + '" style="--c:' + f.c + '">' + avatar(f.n, f.c, 36) + '<span><b>' + f.n + '</b><small>' + f.tag + '</small></span></button>'; }).join('') + '</div>' +
      '<button type="button" class="ar-skip" data-pick="-1">' + TR('Regarder sans parier', 'Just watch, no bet') + '</button>' +
      (stats.bets ? '<div class="ar-streak">' + TR('Série en cours : ', 'Current streak: ') + stats.streak + ' · ' + TR('record : ', 'best: ') + stats.best + ' · ' + stats.wins + '/' + stats.bets + TR(' paris gagnés', ' bets won') + '</div>' : '') ;
    stage.appendChild(bet);
    var first = bet.querySelector('.ar-pick'); if (first) setTimeout(function () { if (first.isConnected) first.focus(); }, 50);
    state.bet = -1;
    state.choose = function (i) {
      state.choose = null;
      state.bet = i;
      bet.remove();
      if (i >= 0) {
        state.ctl.highlight(i);
        var pill = el('div', { class: 'ar-pill' }, TR('Ton champion : ', 'Your champion: ') + '<b style="color:' + R[i].c + '">' + R[i].n + '</b>');
        stage.appendChild(pill);
      }
      write('<span style="color:#85827B">&gt; arena.start(' + R.length + ' ' + TR('combattants', 'fighters') + (i >= 0 ? ', ' + TR('pari', 'bet') + '=' + R[i].n : '') + ')</span>');
      Sfx.crowd(true);
      state.ctl.go();
    };
    state.onEvent = function (e, w) {
      if (e.k === 'swing') { Sfx.swing(); return; }
      if (e.k === 'hit') {
        e.move = pick(R[e.a].m);
        Sfx.hit(e.crit);
        write('<b style="color:' + R[e.a].c + '">' + R[e.a].n + '</b> → ' + R[e.t].n + (e.special ? ' : « ' + e.move + ' »' : '') + (e.crit ? ' <span class="c">' + TR('CRITIQUE', 'CRITICAL') + '</span>' : '') + ' −' + e.dmg);
      } else if (e.k === 'miss') {
        write('<span style="color:#85827B">' + R[e.t].n + TR(' esquive ', ' dodges ') + R[e.a].n + '</span>');
      } else if (e.k === 'oops') {
        e.move = pick(MISHAPS[state.mode]);
        Sfx.oops();
        write(R[e.a].n + ' — ' + e.move + ' ! <span style="color:#85827B">−' + e.dmg + TR(' PV (auto-infligé)', ' HP (self-inflicted)') + '</span>');
      } else if (e.k === 'zone') {
        Sfx.zone();
        write('<span class="k">' + TR('La zone se resserre !', 'The zone is closing in!') + '</span>');
      } else if (e.k === 'ko') {
        Sfx.ko();
        write('<span class="k">✕ ' + R[e.a].n + ' K.O. · ' + e.place + TR('ᵉ', ordinal(e.place)) + '</span>');
        if (state.bet === e.a) write('<span style="color:#9A978F">' + TR('Ton champion est éliminé.', 'Your champion is out.') + '</span>');
      } else if (e.k === 'win') {
        var wn = R[e.a];
        write('<span class="k">' + TR('VAINQUEUR : ', 'WINNER: ') + wn.n + '</span>');
        var res = '';
        if (state.bet >= 0) {
          var won = state.bet === e.a;
          stats.bets++; if (won) { stats.wins++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
          store.set('rm_arena', stats);
          var place = w.F[state.bet].place;
          res = won ? '<div class="w3" style="color:#F2F0EA">' + TR('Bien vu ! Ton pari est gagnant.', 'Nailed it! Your bet wins.') + '</div>'
                    : '<div class="w3">' + TR('Raté : ', 'Missed: ') + R[state.bet].n + TR(' termine ' + place + 'ᵉ.', ' finished ' + place + ordinal(place) + '.') + '</div>';
          res += '<div class="ar-streak">' + TR('Série : ', 'Streak: ') + stats.streak + ' · ' + TR('record : ', 'best: ') + stats.best + ' · ' + stats.wins + '/' + stats.bets + '</div>';
        }
        setTimeout(function () { Sfx.win(); }, reduce ? 0 : 1500);
        setTimeout(function () {
          if (!root || !banner.isConnected) return;
          banner.style.background = 'linear-gradient(transparent 45%, rgba(5,5,5,.88))';
          banner.style.justifyContent = 'flex-end'; banner.style.paddingBottom = '26px';
          banner.innerHTML = '<div class="w1">' + TR('VAINQUEUR', 'WINNER') + '</div><div class="w2" style="color:' + wn.c + '">' + wn.n + '</div>' + (res || '<div class="w3">' + TR('Rejoue : le vainqueur change à chaque bataille.', 'Play again: the winner changes every battle.') + '</div>') + '<button type="button" class="ar-btn" data-act="replay" style="margin-top:8px">' + TR('NOUVELLE BATAILLE', 'NEW BATTLE') + '</button>';
          banner.classList.add('on');
          var nb = banner.querySelector('[data-act=replay]'); if (nb) nb.focus();
        }, reduce ? 300 : 3000);
      }
    };
  }
  function ordinal(n) { return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'; }

  window.RMBattle = { open: open, inTerminal: inTerminal, simulate: simulate };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-arena]');
    if (b) { e.preventDefault(); open(b.getAttribute('data-arena') || 'ai'); }
  });
})();
