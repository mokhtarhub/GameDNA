/* GameDNA runtime v1.0 — one-file HTML5 game shell.
   Works standalone, inside a Blogger post, or in an itch.io / Netlify / GitHub Pages zip.
   The game itself is a plain object registered with GD.game({...}). */
(function () {
  'use strict';
  if (window.GD && window.GD.__v) return;
  const GD = (window.GD = { __v: '1.0' });

  // ---------------- small helpers ----------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  GD.util = { clamp, lerp, rand, randi, pick, hit, dist };

  const TXT = {
    ar: { play: 'العب', again: 'العب تاني', score: 'النقط', best: 'أعلى سكور', paused: 'متوقفة', resume: 'كمّل',
      over: 'خلصت!', cont: 'كمّل بعد إعلان قصير', tap: 'دوس أو اضغط Space', newBest: 'رقم قياسي جديد!', sound: 'الصوت', ad: 'إعلان',
      lb: '🏆 لوحة الأبطال', name: 'اكتب اسمك', send: 'سجّل السكور', close: 'رجوع', loading: 'ثانية واحدة...', lbErr: 'لوحة الأبطال مش متاحة دلوقتي، جرّب تاني بعد شوية', rank: 'ترتيبك', empty: 'لسه محدش سجّل، خليك الأول!' },
    en: { play: 'Play', again: 'Play again', score: 'Score', best: 'Best', paused: 'Paused', resume: 'Resume',
      over: 'Game over', cont: 'Continue (watch a short ad)', tap: 'Tap or press Space', newBest: 'New best!', sound: 'Sound', ad: 'Advertisement',
      lb: '🏆 Leaderboard', name: 'Your name', send: 'Submit score', close: 'Back', loading: 'One sec...', lbErr: 'Leaderboard is not available right now, try again later', rank: 'Your rank', empty: 'No scores yet, be the first!' },
  };

  // ---------------- audio (synth, no files) ----------------
  function makeAudio(store) {
    let ctx = null, muted = store.load('muted', false);
    const ensure = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; };
    function tone(f1, f2, dur, type, vol) {
      const c = ensure(); if (!c || muted) return;
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = type || 'square'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
      g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(dur, vol) {
      const c = ensure(); if (!c || muted) return;
      const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol || 0.15; s.buffer = b; s.connect(g); g.connect(c.destination); s.start();
    }
    const SFX = {
      click: () => tone(660, 440, 0.06, 'square', 0.08),
      jump: () => tone(320, 760, 0.16, 'square', 0.1),
      coin: () => { tone(988, 988, 0.07, 'square', 0.09); setTimeout(() => tone(1319, 1319, 0.12, 'square', 0.09), 70); },
      hit: () => { noise(0.25, 0.22); tone(180, 60, 0.25, 'sawtooth', 0.12); },
      power: () => tone(300, 1200, 0.35, 'triangle', 0.12),
      win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.14, 'square', 0.09), i * 110)),
      lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, f * 0.97, 0.2, 'triangle', 0.12), i * 160)),
      tick: () => tone(1200, 1100, 0.03, 'square', 0.05),
    };
    return {
      unlock: ensure,
      play(name) { (SFX[name] || SFX.click)(); },
      tone, noise,
      get muted() { return muted; },
      toggle() { muted = !muted; store.save('muted', muted); return muted; },
    };
  }

  // ---------------- storage ----------------
  function makeStore(slug) {
    const k = (n) => 'gdna:' + slug + ':' + n;
    return {
      load(n, d) { try { const v = localStorage.getItem(k(n)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      save(n, v) { try { localStorage.setItem(k(n), JSON.stringify(v)); } catch (e) {} },
    };
  }

  // ---------------- ads (AdSense H5 Games Ads, optional) ----------------
  function makeAds(cfg) {
    const a = (cfg.ads && cfg.ads.h5) || null;
    const on = !!(a && a.client);
    if (on && !window.__gdnaH5) {
      window.__gdnaH5 = true;
      window.adsbygoogle = window.adsbygoogle || [];
      window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
      if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
        const s = document.createElement('script');
        s.async = true; s.crossOrigin = 'anonymous';
        s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(a.client);
        s.setAttribute('data-ad-client', a.client);
        if (a.test) s.setAttribute('data-adbreak-test', 'on');
        if (a.frequency) s.setAttribute('data-ad-frequency-hint', a.frequency);
        document.head.appendChild(s);
      }
      window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    }
    return {
      enabled: on,
      every: (a && a.break_every) || 3,
      rewardedOn: !!(a && a.rewarded),
      // interstitial between rounds: type 'next' | 'start' | 'pause' | 'browse'
      brk(type, name, before, after) {
        if (!on) { after && after(); return; }
        let done = false; const fin = () => { if (!done) { done = true; after && after(); } };
        window.adBreak({ type, name, beforeAd: before, afterAd: fin, adBreakDone: fin });
      },
      // rewarded: calls offer(show) only if an ad is ready
      reward(name, offer, granted, closed) {
        if (!on || !(a && a.rewarded)) return;
        window.adBreak({ type: 'reward', name,
          beforeReward: (show) => offer(show), adViewed: () => granted(), adDismissed: () => closed && closed(),
          beforeAd: () => {}, afterAd: () => {}, adBreakDone: () => {} });
      },
    };
  }

  // ---------------- shell CSS (inside shadow DOM, theme-proof) ----------------
  function css(p, dir, font) {
    return `:host{all:initial;display:block;width:100%;contain:content}
*{box-sizing:border-box;margin:0;padding:0}
.wrap{position:relative;width:100%;margin:0 auto;background:${p.bg};border-radius:16px;overflow:hidden;
  font-family:${font};direction:${dir};user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;
  box-shadow:0 10px 30px rgba(0,0,0,.25)}
canvas{display:block;width:100%;height:100%;touch-action:none;outline:none}
.ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;
  padding:24px;text-align:center;background:${p.overlay};color:${p.text};transition:opacity .2s}
.ov.hide{opacity:0;pointer-events:none}
.hide:not(.ov){display:none!important}
.ttl{font-size:clamp(26px,6vw,54px);font-weight:900;line-height:1.15;text-shadow:0 4px 0 rgba(0,0,0,.25)}
.sub{font-size:clamp(13px,2.6vw,18px);opacity:.9;max-width:34em;line-height:1.6}
.big{font-size:clamp(34px,8vw,72px);font-weight:900}
button{font:inherit;font-weight:800;font-size:clamp(16px,3.4vw,22px);border:0;border-radius:999px;cursor:pointer;
  padding:.65em 1.8em;background:${p.accent};color:${p.accentText};box-shadow:0 5px 0 rgba(0,0,0,.28);transition:transform .08s}
button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.28)}
button.ghost{background:transparent;color:${p.text};box-shadow:inset 0 0 0 2px ${p.text};font-size:clamp(13px,2.6vw,16px);padding:.5em 1.3em}
.hud{position:absolute;top:10px;inset-inline:10px;display:flex;justify-content:space-between;gap:8px;pointer-events:none}
.pill{pointer-events:auto;background:rgba(0,0,0,.35);color:#fff;border-radius:999px;padding:6px 14px;font-weight:800;font-size:clamp(13px,2.6vw,18px)}
.ib{pointer-events:auto;background:rgba(0,0,0,.35);color:#fff;border:0;border-radius:999px;width:38px;height:38px;padding:0;
  font-size:18px;box-shadow:none;display:inline-flex;align-items:center;justify-content:center}
.row{display:flex;gap:8px}
.new{color:${p.accent};font-weight:900;animation:pop .6s ease infinite alternate}
@keyframes pop{to{transform:scale(1.12)}}
input{font:inherit;font-size:clamp(15px,3vw,19px);padding:.55em 1em;border-radius:999px;border:0;width:12em;text-align:center;direction:${dir};outline:3px solid transparent}
input:focus{outline-color:${p.accent}}
ol{list-style:none;width:min(92%,440px);max-height:58%;overflow:auto;display:flex;flex-direction:column;gap:6px}
li{display:flex;justify-content:space-between;gap:10px;padding:8px 16px;border-radius:12px;background:rgba(255,255,255,.1);font-weight:800;font-size:clamp(14px,2.8vw,19px)}

.ov.lbo{background:#0c0c10}
li.me{background:${p.accent};color:${p.accentText}}
li b{opacity:.7;min-width:2em;text-align:start}li span{flex:1;text-align:start;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`;
  }

  // ---------------- main boot ----------------
  GD.game = function (game) {
    const cfg = Object.assign({ title: 'Game', slug: 'game', lang: 'en', width: 720, height: 1280 }, game.config || {}, GD.__cfg || {});
    GD.__cfg = null;
    const L = TXT[cfg.lang] || TXT.en;
    const dir = cfg.lang === 'ar' ? 'rtl' : 'ltr';
    const P = Object.assign({ bg: '#1b1f2a', overlay: 'rgba(15,18,26,.82)', text: '#ffffff', accent: '#ffd23f', accentText: '#1b1a18' }, cfg.palette || {});
    const FONT = cfg.font || (cfg.lang === 'ar' ? "'Cairo','Tajawal',Tahoma,'Segoe UI',sans-serif" : "'Fredoka','Nunito','Segoe UI',system-ui,sans-serif");

    // mount point: <div id="gamedna-SLUG"></div>, else append to <body>
    let host = document.getElementById('gamedna-' + cfg.slug);
    if (!host) { host = document.createElement('div'); host.id = 'gamedna-' + cfg.slug; (document.currentScript && document.currentScript.parentNode || document.body).appendChild(host); }
    if (host.__gdna) return; host.__gdna = true;
    const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    const W = cfg.width, H = cfg.height;
    root.innerHTML = `<style>${css(P, dir, FONT)}</style>
<div class="wrap" part="wrap"><canvas tabindex="0" aria-label="${cfg.title}"></canvas>
<div class="hud"><div class="pill sc">0</div><div class="row"><button class="ib snd" title="${L.sound}">🔊</button><button class="ib fs" title="Fullscreen">⛶</button></div></div>
<div class="ov title"><div class="ttl"></div><div class="sub desc"></div><button class="go">${L.play}</button><button class="ghost lbb hide">${L.lb}</button><div class="sub bestl"></div><div class="sub hint">${L.tap}</div></div>
<div class="ov over hide"><div class="ttl">${L.over}</div><div class="big fsc">0</div><div class="new hide nb">${L.newBest}</div><div class="sub fbest"></div>
<div class="row subm hide"><input class="nm" maxlength="16" placeholder="${L.name}" enterkeyhint="send"><button class="ghost sendb">${L.send}</button></div>
<button class="again">${L.again}</button><button class="ghost lbb2 hide">${L.lb}</button><button class="ghost cont hide">▶ ${L.cont}</button></div>
<div class="ov lbo hide"><div class="ttl" style="font-size:clamp(22px,5vw,40px)">${L.lb}</div><ol class="lst"></ol><div class="sub msg"></div><button class="ghost lbc">${L.close}</button></div>
<div class="ov pause hide"><div class="ttl">${L.paused}</div><button class="res">${L.resume}</button></div></div>`;
    const $ = (s) => root.querySelector(s);
    const wrap = $('.wrap'), cv = $('canvas'), g = cv.getContext('2d');
    $('.title .ttl').textContent = cfg.title;
    $('.title .desc').textContent = cfg.tagline || '';
    $('.nb').classList.add('hide');

    // sizing: keep logical W x H, fit width and at most 88% of viewport height
    function fit() {
      const vw = Math.min(host.clientWidth || 1e9, document.documentElement.clientWidth || window.innerWidth);
      const maxH = (document.fullscreenElement ? window.innerHeight : window.innerHeight * 0.88);
      let w = vw, h = w * H / W; if (h > maxH) { h = maxH; w = h * W / H; }
      wrap.style.width = Math.floor(w) + 'px'; wrap.style.height = Math.floor(h) + 'px';
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(Math.min(w * dpr, W * 1.5)); cv.height = Math.round(cv.width * H / W);
      api.scale = cv.width / W;
    }

    const store = makeStore(cfg.slug);
    const audio = makeAudio(store);
    const ads = makeAds(cfg);
    const keys = new Set(), pressed = new Set();
    const ptr = { x: 0, y: 0, down: false, pressed: false, released: false };
    let swipe = null, sx = 0, sy = 0, st = 0;

    const api = {
      W, H, cfg, lang: cfg.lang, dir, t: 0, frame: 0, score: 0, best: store.load('best', 0), state: 'title', scale: 1,
      util: GD.util, store, audio, ctx: g,
      sfx: (n) => audio.play(n),
      key: (c) => keys.has(c), keyPressed: (c) => pressed.has(c),
      get tap() { return ptr.pressed || pressed.has('Space') || pressed.has('Enter') || pressed.has('ArrowUp') || pressed.has('KeyW'); },
      get left() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
      get right() { return keys.has('ArrowRight') || keys.has('KeyD'); },
      get up() { return keys.has('ArrowUp') || keys.has('KeyW'); },
      get down() { return keys.has('ArrowDown') || keys.has('KeyS'); },
      pointer: ptr, get swipe() { return swipe; },
      addScore(n) { api.score += n; },
      shake(power, time) { shk = Math.max(shk, power || 8); shkT = time || 0.25; },
      flash(color, time) { fl = { c: color || '#fff', t: time || 0.15, m: time || 0.15 }; },
      gameOver() { if (api.state === 'play') end(); },
      win() { if (api.state === 'play') { audio.play('win'); end(true); } },
      parts: [],
      burst(x, y, color, n, speed) { for (let i = 0; i < (n || 14); i++) { const a = Math.random() * 6.283, s = rand(0.3, 1) * (speed || 360); api.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.35, 0.8), max: 0.8, r: rand(3, 7), c: color || P.accent }); } },
      popText(x, y, text, color) { pops.push({ x, y, text, c: color || '#fff', t: 0 }); },
      // drawing helpers
      text(s, x, y, size, color, align, weight) { g.save(); g.direction = dir; g.font = `${weight || 800} ${size || 32}px ${FONT}`; g.fillStyle = color || P.text; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); },
      rr(x, y, w, h, r, fill, stroke, lw) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw || 4; g.strokeStyle = stroke; g.stroke(); } },
      circle(x, y, r, fill, stroke, lw) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw || 4; g.strokeStyle = stroke; g.stroke(); } },
      // SVG/PNG sprites (inline data, cached)
      sprite(src) { if (!spr[src]) { const im = new Image(); im.src = src.trim().startsWith('<svg') ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src) : src; spr[src] = im; } return spr[src]; },
      img(src, x, y, w, h, rot, flip) { const im = api.sprite(src); if (!im.complete || !im.naturalWidth) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); },
    };
    const spr = {}; const pops = []; let shk = 0, shkT = 0, fl = null, rounds = 0, revived = false;
    // preload sprites declared by the game
    (game.sprites ? Object.values(game.sprites) : []).forEach((s) => api.sprite(s));

    // ---------------- input ----------------
    const GAME_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
    const active = () => api.state === 'play' || document.activeElement === host || root.activeElement === cv;
    window.addEventListener('keydown', (e) => {
      if (!active()) return; if (GAME_KEYS.includes(e.code)) e.preventDefault();
      if (!keys.has(e.code)) pressed.add(e.code); keys.add(e.code);
      if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
      if (api.state === 'title' && (e.code === 'Space' || e.code === 'Enter')) start();
      else if (api.state === 'over' && (e.code === 'Space' || e.code === 'Enter') && overT > 0.6) start();
    }, { passive: false });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    cv.addEventListener('pointerdown', (e) => { audio.unlock(); cv.focus({ preventScroll: true }); const p = pos(e); ptr.x = p.x; ptr.y = p.y; ptr.down = true; ptr.pressed = true; sx = p.x; sy = p.y; st = performance.now(); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => { const p = pos(e); ptr.x = p.x; ptr.y = p.y; });
    const up = (e) => { if (!ptr.down) return; ptr.down = false; ptr.released = true; const dx = ptr.x - sx, dy = ptr.y - sy;
      if (performance.now() - st < 500 && Math.hypot(dx, dy) > 40) swipe = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    document.addEventListener('visibilitychange', () => { if (document.hidden && api.state === 'play') togglePause(true); });
    window.addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(host);

    // ---------------- buttons ----------------
    const snd = $('.snd'); const setSnd = () => (snd.textContent = audio.muted ? '🔇' : '🔊'); setSnd();
    snd.onclick = (e) => { e.stopPropagation(); audio.toggle(); setSnd(); };
    $('.fs').onclick = (e) => { e.stopPropagation(); if (document.fullscreenElement) document.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {}); };
    document.addEventListener('fullscreenchange', () => setTimeout(fit, 50));
    $('.go').onclick = () => { audio.unlock(); audio.play('click'); start(); };
    $('.again').onclick = () => { audio.play('click'); start(); };
    $('.res').onclick = () => togglePause(false);
    const show = (sel, on) => $(sel).classList.toggle('hide', !on);
    const updBest = () => { $('.bestl').textContent = api.best ? L.best + ': ' + api.best : ''; };
    updBest();

    // ---------------- online leaderboard (optional, Google Apps Script) ----------------
    const LB = cfg.leaderboard && cfg.leaderboard.url; const LBN = (cfg.leaderboard && cfg.leaderboard.size) || 10;
    let sent = false;
    async function lbCall(params) {
      const q = new URLSearchParams(Object.assign({ game: cfg.slug, n: LBN }, params));
      const r = await fetch(LB + (LB.includes('?') ? '&' : '?') + q.toString(), { redirect: 'follow' });
      const d = await r.json(); if (!d.ok) throw new Error(d.error || 'error'); return d;
    }
    function lbRender(list, me, rank) {
      const ol = $('.lst'); ol.innerHTML = '';
      (list || []).forEach((r, i) => { const li = document.createElement('li'); if (me && r.name === me) li.className = 'me';
        const b = document.createElement('b'), sp = document.createElement('span'), sc = document.createElement('strong');
        b.textContent = '#' + (i + 1); sp.textContent = r.name; sc.textContent = r.score; li.append(b, sp, sc); ol.appendChild(li); });
      $('.msg').textContent = !list || !list.length ? L.empty : rank ? L.rank + ': #' + rank : '';
    }
    function lbOpen(promise, me) {
      $('.lst').innerHTML = ''; $('.msg').textContent = L.loading; show('.lbo', true);
      promise.then((d) => lbRender(d.top, me, d.rank)).catch(() => { $('.msg').textContent = L.lbErr; });
    }
    if (LB) {
      show('.lbb', true);
      $('.lbb').onclick = () => { audio.play('click'); lbOpen(lbCall({ action: 'top' })); };
      $('.lbb2').onclick = () => { audio.play('click'); lbOpen(lbCall({ action: 'top' }), store.load('name', '')); };
      $('.lbc').onclick = () => { audio.play('click'); show('.lbo', false); };
      const nm = $('.nm');
      const submit = () => { if (sent) return; const name = (nm.value || '').trim().slice(0, 16) || 'Player';
        store.save('name', name); sent = true; show('.subm', false); audio.play('click');
        lbOpen(lbCall({ action: 'submit', name, score: api.score }), name); };
      $('.sendb').onclick = submit;
      nm.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submit(); });
    }

    function start(keep) {
      const go = () => {
        show('.title', false); show('.over', false); show('.pause', false); show('.cont', false); show('.lbo', false);
        if (!keep) { api.score = 0; api.parts.length = 0; pops.length = 0; revived = false; game.reset && game.reset(api); }
        api.state = 'play'; overT = 0; cv.focus({ preventScroll: true });
      };
      // interstitial every N rounds (only when H5 Games Ads approved & enabled)
      if (!keep && rounds > 0 && ads.enabled && rounds % ads.every === 0) {
        ads.brk('next', 'round-' + rounds, () => { audio.muted || audio.toggle(); }, () => { audio.toggle(); setSnd(); go(); });
      } else go();
    }
    let overT = 0;
    function end(won) {
      api.state = 'over'; rounds++; overT = 0;
      if (!won) audio.play('lose');
      const nb = api.score > 0 && api.score > api.best; if (nb) { api.best = api.score; store.save('best', api.best); }
      $('.over .ttl').textContent = won ? (game.winText || L.over) : (game.loseText || L.over);
      $('.fsc').textContent = api.score; $('.fbest').textContent = L.best + ': ' + api.best; show('.nb', nb); updBest();
      show('.over', true);
      if (LB) { sent = false; show('.subm', api.score > 0); show('.lbb2', true); $('.nm').value = store.load('name', ''); }
      // rewarded continue (only if game supports revive and ad is ready)
      if (!won && game.revive && !revived) ads.reward('continue', (showAd) => { const b = $('.cont'); show('.cont', true); b.onclick = () => { show('.cont', false); showAd(); }; },
        () => { revived = true; game.revive(api); start(true); }, () => show('.cont', false));
    }
    function togglePause(force) {
      if (api.state === 'play' && force !== false) { api.state = 'pause'; show('.pause', true); }
      else if (api.state === 'pause' && force !== true) { api.state = 'play'; show('.pause', false); }
    }

    // ---------------- loop ----------------
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (api.state === 'play') { api.t += dt; api.frame++; game.update && game.update(dt, api); }
      else if (api.state === 'over') overT += dt;
      else if (api.state === 'title' && game.idle) game.idle(dt, api);
      // particles & popups
      for (let i = api.parts.length - 1; i >= 0; i--) { const p = api.parts[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.vx *= 0.98; if (p.life <= 0) api.parts.splice(i, 1); }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.8) pops.splice(i, 1); }
      // draw
      g.setTransform(api.scale, 0, 0, api.scale, 0, 0);
      if (shkT > 0) { shkT -= dt; g.translate(rand(-shk, shk), rand(-shk, shk)); if (shkT <= 0) shk = 0; }
      g.fillStyle = P.bg; g.fillRect(-20, -20, W + 40, H + 40);
      game.draw && game.draw(g, api);
      for (const p of api.parts) { g.globalAlpha = clamp(p.life / p.max, 0, 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); }
      g.globalAlpha = 1;
      for (const p of pops) { g.globalAlpha = 1 - p.t / 0.8; api.text(p.text, p.x, p.y - p.t * 90, 34, p.c); }
      g.globalAlpha = 1;
      if (fl) { fl.t -= dt; g.globalAlpha = clamp(fl.t / fl.m, 0, 1) * 0.6; g.fillStyle = fl.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; if (fl.t <= 0) fl = null; }
      $('.sc').textContent = (game.hudText ? game.hudText(api) : api.score);
      pressed.clear(); ptr.pressed = false; ptr.released = false; swipe = null;
      requestAnimationFrame(frame);
    }
    GD.api = api;
    fit();
    game.init && game.init(api);
    game.reset && game.reset(api);
    requestAnimationFrame(frame);
  };
})();
