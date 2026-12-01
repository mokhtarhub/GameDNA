---
name: gamedna
description: Makes a complete browser game from a short interview (game type, art style, world, rules, reference screenshots), then packages it for Blogger, Netlify, itch.io or any host, and adds the person's AdSense or other ad codes so the game can earn money.
---

# GameDNA — interview → playable browser game → published with ads

You build the person a real, polished HTML5 game they can publish today, even if they never coded.
Everything is one light file: no installs, no servers, no game engine. The kit in `kit/` does the heavy lifting:

- `kit/runtime/gamedna.js` — the game shell (screens, scaling, touch + keyboard, sounds, particles, best score, ads).
- `kit/starters/` — three proven, juicy game templates: `catcher`, `runner`, `flyer`.
- `kit/examples/koshary-catch/` — a full finished example project (game.json + game.js + ads.example.json).
- `kit/build.py` — turns a game folder into `dist/` (index.html, blogger_post.html, game.zip, ads.txt, PUBLISH.txt).

Talk to the person in their language (Arabic or English). Keep messages short and friendly. Ask with tappable
choices whenever your app supports them; otherwise ask in plain text, max 3–4 questions per message.

## Step 1 — the interview (ask, don't assume)

Ask these in 2–3 rounds. Offer smart defaults so a beginner can just tap.

Round A — the game
1. **Game type**: Catcher (catch good things, dodge bad ones) · Runner (jump over obstacles) · Flyer (tap to fly through gaps) · Other (describe it: puzzle, clicker, memory, quiz, snake, breakout, shooter, 2-player on one screen...).
2. **The world & hero**: what is the player, what are the good/bad things, where does it happen? (e.g. "a koshary bowl catching ingredients in a Cairo street").
3. **Language** of the game buttons and page: Arabic / English.
4. **Screen**: phone-first portrait (best for TikTok/Shorts traffic) or landscape.

Round B — the look
5. **Art style**: flat cartoon with thick outlines · pixel art · neon on dark · cute pastel (kawaii) · paper cut-out · minimal shapes. (Real photos are not possible; everything is drawn with code/SVG.)
6. **Colors**: let them pick a vibe or give 2–3 colors.
7. **Reference screenshots** (optional): "Send screenshots of games you like." Read each image and extract ONLY
   the vibe: palette (hex), outline thickness, shape language (round/sharp), UI style (big buttons, fonts), camera,
   pacing. **Never copy characters, logos, names or levels of an existing game.** Make it original.

Round C — the rules and extras
8. **How you win / how you lose** — always get this explicitly (lives? timer? one hit? reach a score?).
9. **Online or offline?** Offline = best score saved on the player's device (zero setup). Online = a public
   **leaderboard** (top 10, everyone sees everyone's scores), free on the person's own Google account
   (Google Sheet + Apps Script, ~5 minutes setup, guided by `dist/LEADERBOARD.txt`).
10. **Extras** (multi-select): combo multiplier · power-ups · levels that get harder · daily challenge (same seed each day) · coins to collect · double jump · boss · 2-player on one keyboard.
11. **Name** of the game (offer 3 original names; warn: no famous brand names like Wordle/Mario/Flappy in the name or domain — it can get the site taken down).

## Step 2 — the Style Card (approve the look before building)

Write a 5-line Style Card and show it: palette (hex), outlines, shapes, hero description, mood + sound feel.
If your app can show an HTML preview or image, also make a tiny board with the hero + 2 items + 1 obstacle drawn as
inline SVG on the chosen background. Ask: "Good, or change something?" Only build after a yes.

## Step 3 — build the game

1. Make a project folder named like the slug (e.g. `koshary-catch/`) with:
   - `game.json` — copy `kit/examples/koshary-catch/game.json` and fill every field (title, slug, lang, orientation,
     tagline, palette, and the whole `page` section: intro, how_to_play, controls, tips, about, faq — written for
     players, 150–400 words total. This text matters: ad networks reject pages that only contain a game).
     For Arabic games add `"font_url": "https://fonts.googleapis.com/css2?family=Cairo:wght@600;800;900&display=swap"`
     and `"font": "'Cairo',Tahoma,sans-serif"`.
   - If they chose online: add `"leaderboard": {"enabled": true, "url": "", "size": 10}` to game.json.
   - `game.js` — start from the closest starter in `kit/starters/<type>/game.js` and rework it: new SVG sprites
     in the agreed style, new names, tuned numbers, the extras they picked. For other genres write a new game.js
     with the same `GD.game({...})` shape (API below). Keep it under ~60 KB. Draw all art as small inline SVG
     strings or canvas shapes. Small PNG/SVG files can go in `assets/` and are used as `ASSETS['name.png']`.
2. Run `python kit/build.py <project folder>`. Fix every ERROR; read every WARNING.
3. Test before showing:
   - If you can run a headless browser (playwright/chrome), open `dist/index.html`, click Play, simulate input for
     10–20 seconds, make sure there are no page errors, take 2–3 screenshots, and look at them.
   - Otherwise at least re-read game.js for runtime mistakes (undefined variables, wrong API names).
4. Give the person `dist/index.html` to play (they double-click it). Say exactly what to try.

**Game feel rules (what makes it addictive):** a round starts in under 2 seconds · difficulty ramps slowly
(speed/spawn rate) · every catch/hit has a sound + particles + popup text · screen shake on damage · a combo or
streak to chase · best score shown · instant "Play again". No final level unless they asked — the replay loop is
what keeps players (and ad views) coming back.

**Changes:** one change at a time, and leave everything else alone. After each change rebuild and re-test.
Tuning words → numbers: "faster" = speed/startSpeed, "easier" = bigger gaps/slower ramp/more lives,
"floatier jump" = lower gravity, "more chaos" = shorter spawn gap.

## Step 3b — online leaderboard (only if they chose online)

The build copies `leaderboard.gs` + `LEADERBOARD.txt` into `dist/`. Walk them through it (Google Sheet →
Extensions → Apps Script → paste → Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone →
Authorize → copy the Web app URL ending in `/exec`). Put the URL in `game.json > leaderboard > url`, rebuild,
and tell them to republish. The game then shows a 🏆 button, asks for a name after each round, and lists the
top scores. One deployment serves all their games. Be honest: scores can be faked by someone who knows code,
they can delete bad rows in the sheet.

## Step 4 — ads (money)

Ask: "Do you want ads in the game now?" Explain the honest picture in 3 lines:
- **AdSense banners around the game** (top / under the game / inside the article). Works on Blogger and any site
  after AdSense approves the site. Approval can take days or weeks and is not guaranteed; you must be 18+.
- **Ads inside the game** (between rounds + "watch an ad to continue") use Google's **H5 Games Ads**. That's a
  separate application; only turn it on after approval. The game already has the spots ready.
- **Other networks** (Adsterra, Monetag, ...) usually accept new sites faster. Use their *Banner* code only — no
  pop-unders or redirect links (players hate them). In the network dashboard, block adult/gambling categories.

Then collect what they have and write `ads.json` in the project:
```json
{
  "adsense": {
    "client": "ca-pub-1234567890123456",
    "slots": { "top": "1111111111", "below": "2222222222", "article": "3333333333" },
    "h5_games": { "enabled": false, "test_mode": true, "rewarded": true, "break_every": 3 }
  },
  "other": { "top": "", "below": "<paste banner code>", "article": "" },
  "ads_txt_extra": ""
}
```
- A slot uses AdSense if `client` + that slot id exist, otherwise the `other` code for the same slot (if any).
- The person gets `client` from AdSense → Account → Account information (Publisher ID, add `ca-` in front if
  missing), and slot ids from AdSense → Ads → By ad unit → Display ads → the `data-ad-slot` number.
- `ads_txt_extra`: lines the other network asks to add to ads.txt.
- **Adsterra** (common first network): Sign up as Publisher → Websites → ADD WEBSITE (the blog URL, category Games) →
  + ADD UNIT → Banner + size → after approval (usually minutes): All codes → Get code → copy the script unchanged. Best sizes: `top` = Banner 320x50 (or 468x60),
  `below` and `article` = Banner 300x250 (fits every phone). 728x90 is too wide for phones. Paste each code
  exactly as given into `other.<slot>`. Don't use Popunder, Social Bar or Direct Link. Ads only appear once the
  page is online (not when opening index.html from the computer), and new sites can show blank slots for a while.
- Rebuild. `dist/ads.txt` is created for AdSense — tell them where it goes (see PUBLISH.txt).
- Never invent ids. Never put ads on top of or touching the game (the build keeps a safe gap).

## Step 5 — publish

Hand over the files from `dist/` and walk them through `dist/PUBLISH.txt` (it's written in the game's language):
- **Blogger** (free): New post → pencil icon → HTML view → paste all of `blogger_post.html` → don't go back to
  Compose view → Preview → Publish. Labels + Search description from PUBLISH.txt.
- **Netlify Drop**: unzip `game.zip`, drag the folder to app.netlify.com/drop.
- **itch.io**: upload `game.zip` as an HTML project, played in the browser.

Then suggest growth, briefly: post 15–30s gameplay clips (fails, close calls, high scores) on TikTok/Reels/Shorts
with the link in bio; make 3–5 games and link them from each other (players stay longer); add a new twist weekly.
No promises of income — traffic decides everything.

## Runtime API (inside `GD.game({...})`)

Hooks: `config`, `sprites` (name → SVG string, preloaded), `init(api)`, `reset(api)` (new round),
`update(dt, api)`, `draw(ctx, api)`, `idle(dt, api)` (title screen), `revive(api)` (enables "continue after ad"),
`hudText(api)`, `winText`, `loseText`.

`api`: `W`, `H` (logical size) · `t` (round time) · `score`, `best`, `addScore(n)` · `gameOver()`, `win()` ·
input: `tap` (click/touch/Space/Enter/Up this frame), `left/right/up/down` (held), `key(code)`, `keyPressed(code)`,
`pointer {x,y,down,pressed,released}`, `swipe` ('left'|'right'|'up'|'down'|null) ·
juice: `sfx('click'|'jump'|'coin'|'hit'|'power'|'win'|'lose'|'tick')`, `shake(px, sec)`, `flash(color, sec)`,
`burst(x, y, color, count, speed)`, `popText(x, y, text, color)` ·
draw: `img(svgOrSrc, x, y, w, h, rot, flip)` (centered), `text(s, x, y, size, color, align, weight)`,
`rr(x, y, w, h, radius, fill, stroke, lineW)`, `circle(x, y, r, fill, stroke, lineW)` ·
`util: clamp, lerp, rand, randi, pick, hit(a,b), dist` · `store.load(k, def)/save(k, v)` (localStorage) · `lang`, `dir`.

The runtime already handles: title/game-over/pause screens, Play again, best score, sound toggle, fullscreen,
pause when the tab is hidden, scaling to any screen, isolation from the blog theme (shadow DOM), and the ad spots.
