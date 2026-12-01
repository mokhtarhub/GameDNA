// GameDNA starter: FLYER — tap to flap, fly through the gaps, every gap = 1 point.
// Original one-button "flappy-style" game: change the hero, the gates and the world in SPR / STYLE.
const STYLE = { sky1: '#2b2d6e', sky2: '#6b4fd8', star: 'rgba(255,255,255,.8)', gate: '#2fbf71', gateEdge: '#1b1a18', ground: '#1e1b3a' };
const SPR = {
  hero: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><ellipse cx="58" cy="54" rx="42" ry="36" fill="#ffd23f" stroke="#1b1a18" stroke-width="6"/><path d="M30 50q-26-6-24 18q16 2 28-6" fill="#fff" stroke="#1b1a18" stroke-width="5"/><circle cx="74" cy="42" r="11" fill="#fff" stroke="#1b1a18" stroke-width="4"/><circle cx="77" cy="42" r="5" fill="#1b1a18"/><path d="M92 56l22 6-22 8z" fill="#ff7a59" stroke="#1b1a18" stroke-width="4"/></svg>`,
};
const TUNING = { gravity: 2300, flap: 760, speed: 300, speedPerPoint: 4, gap: 330, minGap: 250, every: 1.55 };
let bird, gates, t0, stars, speed;

GD.game({
  config: { title: 'Flyer', slug: 'flyer', lang: 'en', width: 720, height: 1280 },
  sprites: SPR,
  init(api) { stars = Array.from({ length: 70 }, () => ({ x: Math.random() * api.W, y: Math.random() * api.H * 0.8, r: Math.random() * 2.5 + 0.5 })); },
  reset(api) { bird = { x: 220, y: api.H * 0.42, vy: 0, a: 0 }; gates = []; t0 = 0.8; speed = TUNING.speed; },
  revive(api) { gates = gates.filter((g) => g.x > bird.x + 300); bird.y = api.H * 0.42; bird.vy = 0; },
  idle(dt, api) { if (bird) { bird.y = api.H * 0.42 + Math.sin(performance.now() / 300) * 20; } },
  update(dt, api) {
    const U = api.util;
    if (api.tap) { bird.vy = -TUNING.flap; api.sfx('jump'); api.burst(bird.x - 30, bird.y + 10, '#fff', 5, 150); }
    bird.vy += TUNING.gravity * dt; bird.y += bird.vy * dt; bird.a = U.clamp(bird.vy / 900, -0.5, 1.1);
    if ((t0 -= dt) <= 0) { t0 = TUNING.every * (TUNING.speed / speed);
      const gap = Math.max(TUNING.minGap, TUNING.gap - api.score * 3); const mid = U.rand(260 + gap / 2, api.H - 220 - gap / 2);
      gates.push({ x: api.W + 80, top: mid - gap / 2, bot: mid + gap / 2, w: 130, passed: false }); }
    const hb = { x: bird.x - 36, y: bird.y - 30, w: 72, h: 60 };
    for (let i = gates.length - 1; i >= 0; i--) { const g = gates[i]; g.x -= speed * dt;
      if (U.hit(hb, { x: g.x - g.w / 2, y: -100, w: g.w, h: g.top + 100 }) || U.hit(hb, { x: g.x - g.w / 2, y: g.bot, w: g.w, h: api.H })) return crash(api);
      if (!g.passed && g.x < bird.x) { g.passed = true; api.addScore(1); speed += TUNING.speedPerPoint; api.sfx('coin'); api.popText(bird.x, bird.y - 60, '+1', '#ffd23f'); }
      if (g.x < -150) gates.splice(i, 1); }
    if (bird.y < 50) { bird.y = 50; bird.vy = Math.max(0, bird.vy); }
    if (bird.y > api.H - 120) crash(api);
  },
  draw(g, api) {
    const grd = g.createLinearGradient(0, 0, 0, api.H); grd.addColorStop(0, STYLE.sky1); grd.addColorStop(1, STYLE.sky2); g.fillStyle = grd; g.fillRect(0, 0, api.W, api.H);
    g.fillStyle = STYLE.star; for (const s of stars) { g.globalAlpha = 0.5 + 0.5 * Math.sin(api.t * 3 + s.x); g.fillRect(s.x, s.y, s.r, s.r); } g.globalAlpha = 1;
    for (const gt of gates) { api.rr(gt.x - gt.w / 2, -20, gt.w, gt.top + 20, 18, STYLE.gate, STYLE.gateEdge, 7); api.rr(gt.x - gt.w / 2 - 12, gt.top - 44, gt.w + 24, 44, 14, STYLE.gate, STYLE.gateEdge, 7);
      api.rr(gt.x - gt.w / 2, gt.bot, gt.w, api.H, 18, STYLE.gate, STYLE.gateEdge, 7); api.rr(gt.x - gt.w / 2 - 12, gt.bot, gt.w + 24, 44, 14, STYLE.gate, STYLE.gateEdge, 7); }
    g.fillStyle = STYLE.ground; g.fillRect(0, api.H - 120, api.W, 120);
    api.img(SPR.hero, bird.x, bird.y, 110, 92, bird.a);
    if (api.state === 'play' && api.t < 2.5) api.text(api.lang === 'ar' ? 'دوس عشان تطير' : 'Tap to flap', api.W / 2, api.H * 0.68, 40, '#fff');
  },
});
function crash(api) { api.sfx('hit'); api.shake(14, 0.3); api.flash('#fff', 0.15); api.burst(bird.x, bird.y, '#ffd23f', 22); api.gameOver(); }
