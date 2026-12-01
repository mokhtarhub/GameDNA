/**
 * GameDNA online leaderboard — free, runs on your own Google account (Google Sheets + Apps Script).
 * One deployment can serve ALL your games (each game is stored with its own id).
 * Setup: see LEADERBOARD.txt. After any edit here: Deploy > Manage deployments > Edit > Version: New > Deploy.
 */
const SHEET_NAME = 'Scores';
const MAX_SCORE = 10000000;     // scores above this are rejected
const MAX_NAME = 16;
const COOLDOWN_SEC = 5;         // one submit per name per game every few seconds

function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    const game = String(p.game || '').toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(game)) throw new Error('bad game id');
    const n = Math.max(1, Math.min(50, parseInt(p.n, 10) || 10));
    if (p.action === 'submit') out = submit_(game, p.name, p.score, n);
    else out = { ok: true, top: top_(game, n) };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { sh = ss.insertSheet(SHEET_NAME); sh.appendRow(['time', 'game', 'name', 'score']); sh.setFrozenRows(1); }
  return sh;
}

function cleanName_(name) {
  let s = String(name || '').replace(/[<>"'`\\\/\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) s = 'Player';
  return s.slice(0, MAX_NAME);
}

function submit_(game, name, score, n) {
  const sc = parseInt(score, 10);
  if (!isFinite(sc) || sc < 0 || sc > MAX_SCORE) throw new Error('bad score');
  const nm = cleanName_(name);
  const cache = CacheService.getScriptCache(), key = 'cd:' + game + ':' + nm;
  if (cache.get(key)) throw new Error('too fast');
  cache.put(key, '1', COOLDOWN_SEC);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { sheet_().appendRow([new Date(), game, nm, sc]); } finally { lock.releaseLock(); }
  const all = best_(game);
  const rank = all.findIndex(r => r.name === nm) + 1;
  return { ok: true, rank: rank, top: all.slice(0, n) };
}

function best_(game) {
  const rows = sheet_().getDataRange().getValues().slice(1);
  const best = {};
  rows.forEach(r => { if (r[1] === game) { const nm = String(r[2]), sc = Number(r[3]) || 0; if (!(nm in best) || sc > best[nm]) best[nm] = sc; } });
  return Object.keys(best).map(k => ({ name: k, score: best[k] })).sort((a, b) => b.score - a.score);
}

function top_(game, n) { return best_(game).slice(0, n); }
