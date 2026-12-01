// GameDNA starter: CATCHER — move left/right, catch the good things, dodge the bad ones.
// Change STYLE / ITEMS / TUNING to make it your own game. Art = small inline SVGs (no files needed).
const STYLE = {
  sky1: '#ffcf70', sky2: '#ff7a59', ground: '#7a3e1d', stripe: 'rgba(255,255,255,.07)',
  heart: '#e23b2e', text: '#ffffff',
};
const SPR = {
  bowl: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 110"><path d="M8 18h184c0 50-40 86-92 86S8 68 8 18z" fill="#f3ebdd" stroke="#1b1a18" stroke-width="8"/><path d="M22 30h156" stroke="#2f7dd1" stroke-width="10"/><ellipse cx="100" cy="18" rx="92" ry="12" fill="#c9792b" stroke="#1b1a18" stroke-width="8"/><circle cx="70" cy="66" r="7" fill="#1b1a18"/><circle cx="130" cy="66" r="7" fill="#1b1a18"/><path d="M84 80q16 14 32 0" stroke="#1b1a18" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`,
  rice: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><ellipse cx="50" cy="55" rx="40" ry="32" fill="#fffaf0" stroke="#1b1a18" stroke-width="6"/><g stroke="#d9cfbd" stroke-width="5" stroke-linecap="round"><path d="M30 50l8-4M50 44l8 3M62 60l9-2M36 66l7 3"/></g></svg>`,
  lentil: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="52" r="38" fill="#a0522d" stroke="#1b1a18" stroke-width="6"/><g fill="#c97a4a"><circle cx="38" cy="42" r="8"/><circle cx="60" cy="50" r="8"/><circle cx="46" cy="66" r="8"/></g></svg>`,
  pasta: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M18 30q32-22 64 0v40q-32 22-64 0z" fill="#ffd23f" stroke="#1b1a18" stroke-width="6"/><path d="M30 34v36M50 30v42M70 34v36" stroke="#e0a800" stroke-width="5"/></svg>`,
  onion: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 12c22 18 38 34 38 54a38 30 0 0 1-76 0c0-20 16-36 38-54z" fill="#c76b2f" stroke="#1b1a18" stroke-width="6"/><path d="M50 22v64M34 40q-6 22 4 44M66 40q6 22-4 44" stroke="#8b3f12" stroke-width="4" fill="none"/></svg>`,
  star: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 6l13 28 30 4-22 21 6 30-27-15-27 15 6-30L7 38l30-4z" fill="#ffd23f" stroke="#1b1a18" stroke-width="6" stroke-linejoin="round"/></svg>`,
  chili: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M60 18c-6 30-20 52-44 66 30 6 60-14 66-56z" fill="#e23b2e" stroke="#1b1a18" stroke-width="6" stroke-linejoin="round"/><path d="M60 18q4-10 14-10" stroke="#2fbf71" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M40 52l8 8M52 40l8 8" stroke="#1b1a18" stroke-width="5"/></svg>`,
  stone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M14 60l10-30 30-14 28 16 6 34-24 18H32z" fill="#7d7d85" stroke="#1b1a18" stroke-width="6" stroke-linejoin="round"/><path d="M36 40l10 6M58 58l10-4" stroke="#55555d" stroke-width="5"/></svg>`,
};
const ITEMS = [ // kind: good / bad / bonus ; w = spawn weight
  { s: 'rice', kind: 'good', pts: 10, w: 5 }, { s: 'lentil', kind: 'good', pts: 10, w: 5 },
  { s: 'pasta', kind: 'good', pts: 10, w: 5 }, { s: 'onion', kind: 'good', pts: 15, w: 3 },
  { s: 'star', kind: 'bonus', pts: 50, w: 0.8 },
  { s: 'chili', kind: 'bad', w: 2.2 }, { s: 'stone', kind: 'bad', w: 1.6 },
];
const TUNING = { lives: 3, startSpeed: 330, speedPerSec: 6, maxSpeed: 900, startGap: 0.85, minGap: 0.32, playerSpeed: 1100, size: 96 };

let P, items, spawnT, lives, combo, speed, gap, wobble;
const pickItem = () => { let s = 0; ITEMS.forEach((i) => (s += i.w)); let r = Math.random() * s; for (const i of ITEMS) { if ((r -= i.w) < 0) return i; } return ITEMS[0]; };

GD.game({
  config: { title: 'Catcher', slug: 'catcher', lang: 'en' },
  sprites: SPR,
  winText: '', loseText: '',
  reset(api) {
    P = { x: api.W / 2, y: api.H - 210, w: 200, h: 110, tx: api.W / 2 };
    items = []; spawnT = 0.6; lives = TUNING.lives; combo = 0; speed = TUNING.startSpeed; gap = TUNING.startGap; wobble = 0;
  },
  revive(api) { lives = 1; items = items.filter((i) => i.def.kind !== 'bad'); },
  hudText(api) { return api.score + (combo >= 5 ? '  ×' + (1 + Math.floor(combo / 5)) : ''); },
  idle(dt, api) { wobble += dt; },
  update(dt, api) {
    const U = api.util; wobble += dt;
    speed = Math.min(TUNING.maxSpeed, speed + TUNING.speedPerSec * dt);
    gap = Math.max(TUNING.minGap, gap - dt * 0.012);
    // controls: drag / touch follows finger, keys move
    if (api.pointer.down) P.tx = api.pointer.x;
    if (api.left) P.tx = P.x - TUNING.playerSpeed * dt * 1.2;
    if (api.right) P.tx = P.x + TUNING.playerSpeed * dt * 1.2;
    P.tx = U.clamp(P.tx, P.w / 2, api.W - P.w / 2);
    P.x += U.clamp(P.tx - P.x, -TUNING.playerSpeed * dt, TUNING.playerSpeed * dt);
    // spawn
    if ((spawnT -= dt) <= 0) { spawnT = gap * U.rand(0.7, 1.3); const d = pickItem();
      items.push({ def: d, x: U.rand(70, api.W - 70), y: -80, r: U.rand(-0.4, 0.4), vr: U.rand(-2, 2), v: speed * U.rand(0.85, 1.15) }); }
    // move + catch
    const catchBox = { x: P.x - P.w / 2 + 10, y: P.y - 30, w: P.w - 20, h: 50 };
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.y += it.v * dt; it.r += it.vr * dt;
      const box = { x: it.x - 34, y: it.y - 34, w: 68, h: 68 };
      if (U.hit(box, catchBox)) {
        items.splice(i, 1);
        if (it.def.kind === 'bad') { lives--; combo = 0; api.sfx('hit'); api.shake(14, 0.3); api.flash('#e23b2e', 0.2); api.burst(it.x, it.y, '#e23b2e', 18);
          if (lives <= 0) api.gameOver(); }
        else { combo++; const mult = 1 + Math.floor(combo / 5); const pts = it.def.pts * mult; api.addScore(pts);
          api.sfx(it.def.kind === 'bonus' ? 'power' : 'coin'); api.burst(it.x, it.y, it.def.kind === 'bonus' ? '#ffd23f' : '#ffffff', 12);
          api.popText(it.x, it.y - 40, '+' + pts, it.def.kind === 'bonus' ? '#ffd23f' : '#fff'); }
      } else if (it.y > api.H + 80) { items.splice(i, 1); if (it.def.kind !== 'bad') combo = 0; }
    }
  },
  draw(g, api) {
    const grd = g.createLinearGradient(0, 0, 0, api.H); grd.addColorStop(0, STYLE.sky1); grd.addColorStop(1, STYLE.sky2);
    g.fillStyle = grd; g.fillRect(0, 0, api.W, api.H);
    g.fillStyle = STYLE.stripe; for (let i = -2; i < 12; i++) { g.save(); g.translate(i * 120 + (wobble * 20) % 120, 0); g.rotate(0.25); g.fillRect(0, -200, 50, api.H + 400); g.restore(); }
    g.fillStyle = STYLE.ground; g.fillRect(0, api.H - 120, api.W, 120);
    for (const it of items) api.img(SPR[it.def.s], it.x, it.y, TUNING.size, TUNING.size, it.r);
    const bob = Math.sin(wobble * 6) * 4;
    api.img(SPR.bowl, P.x, P.y + bob, P.w, P.h);
    for (let i = 0; i < TUNING.lives; i++) api.circle(api.W - 44 - i * 44, 132, 15, i < lives ? STYLE.heart : 'rgba(0,0,0,.25)', '#1b1a18', 4);
  },
});
