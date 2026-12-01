# GameDNA 🎮🧬

**Answer a few questions → get a real browser game → publish it on Blogger for free → put ads on it.**

🇪🇬 **الشرح بالعربي:** [README_AR.md](README_AR.md)

GameDNA is an AI skill. It asks what game you want (type, art style, hero, how you win and lose, and screenshots of games you like), builds a complete game that works on phone and computer, packages it for publishing, and plugs in your ad codes.

- ✅ One light HTML5 file: no installs, no server
- ✅ A ready **Blogger** post (free), or upload to Netlify / itch.io
- ✅ Ad spots ready for **Adsterra**, **AdSense** or any other network
- ✅ Optional **online leaderboard**: everyone sees the top scores, free on Google Sheets
- ✅ The game page includes how-to-play, tips and FAQ, because ad networks reject pages that are only a game

---

## Contents
1. [What you need](#1-what-you-need)
2. [Download GameDNA from GitHub](#2-download-gamedna-from-github)
3. [Install the skill in the Claude app](#3-install-the-skill-in-the-claude-app)
4. [The free option: OpenCode](#4-the-free-option-opencode)
5. [Make your game](#5-make-your-game)
6. [Publish on Blogger](#6-publish-on-blogger)
7. [Add Adsterra ads](#7-add-adsterra-ads)
8. [Online leaderboard (optional)](#8-online-leaderboard-optional)
9. [AdSense](#9-adsense)
10. [Common problems](#10-common-problems)

---

## 1) What you need
- **A Google account** (for Blogger and Google Sheets).
- **An AI agent to run the skill**, pick one:
  - **Claude app** (claude.ai or desktop app): easiest; needs a paid plan for skills and code execution.
  - **OpenCode**: free with free models, but you need Python on your computer. ([Step 4](#4-the-free-option-opencode))

## 2) Download GameDNA from GitHub
1. At the top of this page, click the green **`<> Code`** button.
2. Choose **Download ZIP**.
3. You get `GameDNA-main.zip`. Right-click it → **Extract All**.
4. Inside the folder:
   - `gamedna.zip` → upload this to the Claude app
   - `gamedna/` → the same skill unzipped (for OpenCode)

✅ You're good if you see both.

## 3) Install the skill in the Claude app
1. Open the Claude app → in the left sidebar (top) click **Plugins**.
2. Top right: **Add** → **Upload plugin**.
3. Choose `gamedna.zip` (**don't unzip it**) → **Upload**.
4. You'll see "**Gamedna is added and ready to use**".
5. Start a chat **inside a folder** (pick or create a folder for your games when you open a new chat), so the game files are saved on your computer.

✅ You're good if Gamedna shows up in your plugins.
> If Claude says it can't create files: Settings → Capabilities → turn on **Code execution and file creation**.

## 4) The free option: OpenCode
1. Install **Python** from [python.org/downloads](https://www.python.org/downloads/) and **tick "Add Python to PATH"** during setup.
2. Install **OpenCode** from [opencode.ai](https://opencode.ai) and pick one of the free models.
3. Copy the `gamedna` folder into your skills folder:
   - Windows: `C:\Users\<you>\.config\opencode\skills\gamedna`
   - Mac/Linux: `~/.config/opencode/skills/gamedna`
4. Make an empty folder for your game (e.g. `D:\MyGame`), open OpenCode in it, and continue with step 5.

> Free models can be slower or weaker than Claude. If something breaks, tell it exactly what happened and it will fix it.

## 5) Make your game
1. Open a new chat (inside your games folder) and type `/gamedna` then describe your idea, e.g.:
   > **/gamedna create a simple running game like subway for me to play in my browser**
2. The skill asks in rounds (tap an option or answer in your own words):
   - **Game type:** catch falling things / run and jump / tap to fly / something else (puzzle, memory, quiz...)
   - **Hero and world:** e.g. "a pizza box catching toppings on a rooftop"
   - **Language and screen:** English or Arabic, portrait for phones or landscape
   - **Art style and colors:** cartoon, pixel, neon, cute... and send **screenshots** of games you like (it takes the vibe only, never copies)
   - **How you win and lose:** lives? timer? one hit?
   - **Online or offline:** want a public leaderboard?
   - **Extras:** combos, power-ups, rising difficulty, daily challenge...
3. It shows you a **Style Card** (colors and look). Approve it or ask for changes.
4. It builds the game and gives you a **dist** folder. Double-click `index.html` and play.
5. Want a change? **One change at a time**, e.g.:
   > Make it a bit faster and leave everything else the same

📁 Inside **dist**:
| File | What it's for |
|---|---|
| `index.html` | play on your computer, or upload anywhere |
| `blogger_post.html` | paste into Blogger |
| `game.zip` | Netlify or itch.io |
| `PUBLISH.txt` | detailed publishing steps |
| `leaderboard.gs` + `LEADERBOARD.txt` | if you chose the leaderboard |
| `ads.txt` | if you added AdSense |

## 6) Publish on Blogger
1. Go to [blogger.com](https://www.blogger.com) with your Google account → **Create your blog** → pick a name and address (`yourname.blogspot.com`).
2. Click **+ New Post**.
3. Type the post title (your game's name).
4. In the toolbar, far left, there's a **pencil icon ✏** → click it → **HTML view**.
5. Open `blogger_post.html` in **Notepad** → `Ctrl+A` → `Ctrl+C` → back in Blogger paste with `Ctrl+V`.
   > ⚠️ **Don't switch back to Compose view after pasting**, the visual editor can break the code.
6. On the right, in **Post settings**: add **Labels** (games, online games).
7. Click **Preview** and play → if it works, click **Publish**.
8. Open the post on your phone and computer and test it.

✅ You're good if the game shows up and works with touch and mouse.
> 💡 The blog's home page only shows a summary, so the game appears when you open the post itself.

## 7) Add Adsterra ads
Adsterra approves new sites fast (often within minutes) and doesn't require lots of traffic to start.
1. Sign up as a **Publisher** with this link: **[Join Adsterra](https://beta.publishers.adsterra.com/referral/kEkTm4k8T8)** → confirm your email.
   > This is a referral link: if you sign up with it, we may earn a small commission from Adsterra at no cost to you. You can also sign up directly at adsterra.com.
2. **Websites** → **ADD WEBSITE** → paste your blog link → pick a category → keep **Adult ads OFF**.
3. **+ ADD UNIT** → choose **Banner** and a size. Phone-friendly sizes:
   - above the game: **320x50** (or 468x60)
   - below the game and in the article: **300x250**
   > ❌ Avoid 728x90 (wider than phones) and avoid **Popunder**, **Social Bar** and **Direct Link**, players hate them.
4. After approval: **All codes** → **Get code** → copy the code **exactly as it is**.
5. Back in the chat, tell the skill:
   > Add Adsterra ads: this code above the game, and this one below it
   
   and paste the codes. It rebuilds the post.
6. Open the post in Blogger → **HTML view** → delete all the old code (`Ctrl+A` → `Delete`) → paste the new `blogger_post.html` → **Update**.
7. In the Adsterra dashboard, block unsuitable ad categories (adult, gambling...).

✅ Ads only show once the page is online, not when you open `index.html` from your computer. At first some spots can stay empty until ads start serving.
> Adsterra payouts start at $5 via Paxum or WebMoney, higher for PayPal. **No income is guaranteed**, it all depends on your traffic.

## 8) Online leaderboard (optional)
If you chose "online", you'll find `leaderboard.gs` and `LEADERBOARD.txt` in dist. Set it up once and it serves all your games:
1. Open [sheets.new](https://sheets.new) → name it `Game Scores`.
2. **Extensions** → **Apps Script**.
3. Delete the existing code → paste everything from `leaderboard.gs` → save 💾.
4. **Deploy** → **New deployment** → gear ⚙ → **Web app**.
5. **Execute as: Me** and **Who has access: Anyone** → **Deploy**.
6. **Authorize access** → pick your account. If you see "Google hasn't verified this app": **Advanced** → **Go to ... (unsafe)** → **Allow** (normal, it's your own script).
7. Copy the **Web app URL** (ends with `/exec`) and give it to the skill:
   > Here's the leaderboard link
8. Update the Blogger post with the new code (like step 7.6).

✅ Test: play a round → type your name → **Submit score**. Your name shows on the board and a new row appears in the sheet.
> Someone who knows code can send a fake score. If that happens, delete the row in the sheet.

## 9) AdSense
- In Blogger → **Earnings** → **Sign up for AdSense** (you must be 18+).
- Google reviews the blog; it can take days or weeks and approval isn't guaranteed. Publish several games and posts before applying.
- After approval: give the skill your **Publisher ID** (`ca-pub-...`) and **ad unit** numbers.
- Ads **inside** the game (between rounds and "watch an ad to continue") need a separate approval called **H5 Games Ads**. The game already has the spots ready.

## 10) Common problems
| Problem | Fix |
|---|---|
| Game doesn't show on Blogger | You pasted in Compose view. Delete and paste again in **HTML view** |
| Claude doesn't create files | Turn on **Code execution** in Settings → Capabilities |
| Ad spot is empty | Normal at first, or you opened the file from your computer instead of online |
| Leaderboard doesn't work | Check **Who has access = Anyone** and the link ends with `/exec` |
| `python is not recognized` (OpenCode) | Reinstall Python with **Add to PATH** ticked and open a new terminal |

> ⚠️ Never use the name or characters of a famous game (Wordle, Mario...) in your game's name or domain. It can get your site taken down.

---
**License:** personal use. The games you make are yours and you can earn from them, but you can't sell or redistribute GameDNA itself. Details in [LICENSE](LICENSE).
