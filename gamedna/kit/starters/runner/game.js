// GameDNA starter: RUNNER — endless side-runner. Tap / Space / Up = jump (hold = higher, tap again in air = double jump).
// Swipe down / Down arrow = slide under high obstacles. Collect coins, survive as long as you can.
const STYLE = { sky1: '#7fd3ff', sky2: '#d9f3ff', hill: '#9be08a', hill2: '#6cc26b', ground: '#5b3a29', grass: '#4caf50', sun: '#fff3a0' };
const SPR = {
  hero: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><rect x="18" y="20" width="64" height="70" rx="22" fill="#ff7a59" stroke="#1b1a18" stroke-width="6"/><rect x="30" y="36" width="44" height="22" rx="11" fill="#fff" stroke="#1b1a18" stroke-width="5"/><circle cx="44" cy="47" r="5" fill="#1b1a18"/><circle cx="62" cy="47" r="5" fill="#1b1a18"/><rect x="26" y="88" width="16" height="24" rx="6" fill="#1b1a18"/><rect x="58" y="88" width="16" height="24" rx="6" fill="#1b1a18"/><path d="M40 10q10-12 20 0" stroke="#1b1a18" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`,
  box: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="6" y="6" width="88" height="88" rx="10" fill="#c98a4b" stroke="#1b1a18" stroke-width="7"/><path d="M6 6l88 88M94 6L6 94" stroke="#8b5a2b" stroke-width="7"/></svg>`,
  bird: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><ellipse cx="60" cy="44" rx="40" ry="26" fill="#7b5cff" stroke="#1b1a18" stroke-width="6"/><path d="M50 36q-20-30-40-8q22 4 40 16" fill="#a28bff" stroke="#1b1a18" stroke-width="5"/><circle cx="82" cy="38" r="5" fill="#1b1a18"/><path d="M98 44l16 4-16 6z" fill="#ffd23f" stroke="#1b1a18" stroke-width="4"/></svg>`,
  coin: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#ffd23f" stroke="#1b1a18" stroke-width="7"/><circle cx="50" cy="50" r="26" fill="none" stroke="#e0a800" stroke-width="6"/></svg>`,
};
const TUNING = { gravity: 3000, jump: 1150, hold: 0.18, speed: 460, speedPerSec: 9, maxSpeed: 1100, gapMin: 0.9, gapMax: 1.7, coinEvery: 0.7 };
let hero, obs, coins, spawnT, coinT, speed, dist, scroll, jumps, holdT;
const GROUND = 600;

GD.game({
  config: { title: 'Runner', slug: 'runner', lang: 'en', width: 1280, height: 720 },
  sprites: SPR,
  reset(api) {
    hero = { x: 230, y: GROUND, vy: 0, w: 84, h: 110, slide: 0, onGround: true };
    obs = []; coins = []; spawnT = 1.2; coinT = 0.5; speed = TUNING.speed; dist = 0; scroll = 0; jumps = 0; holdT = 0;
  },
  revive(api) { obs = obs.filter((o) => o.x > hero.x + 500); hero.y = GROUND; hero.vy = 0; },
  idle(dt) { scroll += dt * 120; },
  update(dt, api) {
    const U = api.util;
    speed = Math.min(TUNING.maxSpeed, speed + TUNING.speedPerSec * dt); dist += speed * dt; scroll += speed * dt;
    // jump / double jump / variable height
    if (api.tap && jumps < 2) { hero.vy = -TUNING.jump * (jumps ? 0.85 : 1); jumps++; holdT = TUNING.hold; hero.onGround = false; hero.slide = 0; api.sfx('jump'); api.burst(hero.x, hero.y, '#fff', 6, 200); }
    const holding = api.pointer.down || api.key('Space') || api.up;
    if (holdT > 0 && holding) { hero.vy -= TUNING.gravity * 0.55 * dt; holdT -= dt; } else holdT = 0;
    if ((api.swipe === 'down' || api.down) && hero.onGround) hero.slide = 0.6;
    hero.slide = Math.max(0, hero.slide - dt);
    hero.vy += TUNING.gravity * dt; hero.y += hero.vy * dt;
    if (hero.y >= GROUND) { if (!hero.onGround) api.burst(hero.x, GROUND, '#c9b38f', 6, 160); hero.y = GROUND; hero.vy = 0; hero.onGround = true; jumps = 0; }
    // spawn obstacles: ground boxes or flying birds (slide under)
    if ((spawnT -= dt) <= 0) {
      spawnT = U.rand(TUNING.gapMin, TUNING.gapMax) * (TUNING.speed / speed) ** 0.4;
      if (api.t > 8 && Math.random() < 0.3) obs.push({ k: 'bird', x: api.W + 80, y: GROUND - 150, w: 110, h: 70 });
      else { const n = api.t > 15 && Math.random() < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) obs.push({ k: 'box', x: api.W + 60 + i * 82, y: GROUND - 80, w: 80, h: 80 }); }
    }
    if ((coinT -= dt) <= 0) { coinT = TUNING.coinEvery; coins.push({ x: api.W + 40, y: GROUND - U.pick([70, 220, 320]), t: 0 }); }
    const hb = hero.slide > 0 ? { x: hero.x - 46, y: hero.y - 60, w: 92, h: 56 } : { x: hero.x - 30, y: hero.y - hero.h + 10, w: 60, h: hero.h - 14 };
    for (let i = obs.length - 1; i >= 0; i--) { const o = obs[i]; o.x -= speed * dt * (o.k === 'bird' ? 1.15 : 1);
      if (U.hit(hb, { x: o.x - o.w / 2 + 8, y: o.y - o.h / 2 + 8, w: o.w - 16, h: o.h - 16 })) { api.sfx('hit'); api.shake(16, 0.35); api.burst(hero.x, hero.y - 50, '#ff7a59', 24); api.gameOver(); return; }
      if (o.x < -150) obs.splice(i, 1); }
    for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.x -= speed * dt; c.t += dt;
      if (U.dist(c.x, c.y, hero.x, hero.y - 55) < 70) { coins.splice(i, 1); api.addScore(10); api.sfx('coin'); api.popText(c.x, c.y, '+10', '#ffd23f'); api.burst(c.x, c.y, '#ffd23f', 10); }
      else if (c.x < -60) coins.splice(i, 1); }
    api.score = Math.max(api.score, 0); api.distance = Math.floor(dist / 100);
  },
  hudText(api) { return api.score + ' • ' + (api.distance || 0) + 'm'; },
  draw(g, api) {
    const grd = g.createLinearGradient(0, 0, 0, api.H); grd.addColorStop(0, STYLE.sky1); grd.addColorStop(1, STYLE.sky2); g.fillStyle = grd; g.fillRect(0, 0, api.W, api.H);
    api.circle(1050, 140, 70, STYLE.sun);
    for (const [c, s, y, a] of [[STYLE.hill, 0.2, 470, 120], [STYLE.hill2, 0.45, 520, 90]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, api.H);
      for (let x = 0; x <= api.W + 20; x += 20) g.lineTo(x, y - Math.sin((x + scroll * s) / 180) * a * 0.5 - a * 0.3); g.lineTo(api.W, api.H); g.fill(); }
    g.fillStyle = STYLE.ground; g.fillRect(0, GROUND, api.W, api.H - GROUND); g.fillStyle = STYLE.grass; g.fillRect(0, GROUND, api.W, 18);
    g.fillStyle = 'rgba(0,0,0,.15)'; for (let x = -(scroll % 80); x < api.W; x += 80) g.fillRect(x, GROUND + 40, 40, 10);
    for (const c of coins) api.img(SPR.coin, c.x, c.y + Math.sin(c.t * 8) * 6, 52 * Math.abs(Math.cos(c.t * 4)) + 8, 52);
    for (const o of obs) api.img(o.k === 'bird' ? SPR.bird : SPR.box, o.x, o.y + (o.k === 'bird' ? Math.sin(api.t * 10) * 8 : 0), o.w, o.h);
    const sq = hero.slide > 0 ? 0.55 : hero.onGround ? 1 + Math.sin(api.t * 22) * 0.03 : 1.06;
    g.save(); g.globalAlpha = 0.25; api.circle(hero.x, GROUND + 6, 40, '#000'); g.restore();
    api.img(SPR.hero, hero.x, hero.y - hero.h * sq / 2, hero.w * (hero.slide > 0 ? 1.4 : 1), hero.h * sq, hero.onGround ? 0 : -0.1);
  },
});
