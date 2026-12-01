#!/usr/bin/env python3
"""GameDNA build — turns a game folder into ready-to-publish files.

usage:  python build.py <game_folder>

<game_folder>/
  game.json   title, slug, lang, size, palette, page text (see SKILL.md)
  game.js     GD.game({...})
  assets/     optional small images (png/jpg/svg/webp) -> inlined, use ASSETS['file.png']
  ads.json    optional ad codes (see SKILL.md)

writes <game_folder>/dist/:
  index.html          standalone page (open it to play / upload anywhere)
  blogger_post.html   paste into a Blogger post in HTML view
  game.zip            index.html (+ ads.txt) for Netlify Drop, itch.io, GitHub Pages, Cloudflare Pages
  ads.txt             only if an AdSense publisher id is given
  PUBLISH.txt         step-by-step publishing guide in the game's language
"""
import base64, html, json, mimetypes, os, re, shutil, subprocess, sys, zipfile

KIT = os.path.dirname(os.path.abspath(__file__))
RUNTIME = os.path.join(KIT, 'runtime', 'gamedna.js')
BLOGGER_SAFE_KB = 300      # whole post; Blogger pages are limited to ~1 MB incl. theme
ASSET_WARN_KB = 120

T = {
    'ar': dict(how='طريقة اللعب', controls='التحكم', tips='نصايح عشان تكسب', about='عن اللعبة', faq='أسئلة بتتسأل كتير',
               ad='إعلان', play_note='اللعبة شغالة على الموبايل والكمبيوتر، ومن غير تحميل.'),
    'en': dict(how='How to play', controls='Controls', tips='Tips to win', about='About the game', faq='FAQ',
               ad='Advertisement', play_note='Works on phone and computer, no download needed.'),
}

def die(msg):
    print('ERROR: ' + msg); sys.exit(1)

def load(folder):
    gj = os.path.join(folder, 'game.json'); js = os.path.join(folder, 'game.js')
    if not os.path.isfile(gj): die('game.json not found in ' + folder)
    if not os.path.isfile(js): die('game.js not found in ' + folder)
    meta = json.load(open(gj, encoding='utf-8'))
    for k in ('title', 'slug'):
        if not meta.get(k): die(f'game.json needs "{k}"')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,40}', meta['slug']):
        die('slug must be lowercase latin letters, numbers and dashes, e.g. "star-catcher"')
    meta.setdefault('lang', 'en')
    if meta['lang'] not in T: meta['lang'] = 'en'
    o = meta.get('orientation', 'portrait')
    meta.setdefault('width', 720 if o == 'portrait' else 1280)
    meta.setdefault('height', 1280 if o == 'portrait' else 720)
    ads = {}
    aj = os.path.join(folder, 'ads.json')
    if os.path.isfile(aj): ads = json.load(open(aj, encoding='utf-8'))
    return meta, open(js, encoding='utf-8').read(), ads

def check_js(path):
    node = shutil.which('node')
    if not node: return 'skipped (node not installed)'
    r = subprocess.run([node, '--check', path], capture_output=True, text=True)
    if r.returncode: die('game.js has a syntax error:\n' + (r.stderr or r.stdout)[-1500:])
    return 'ok'

def assets_js(folder):
    d = os.path.join(folder, 'assets'); out = {}; warn = []
    if os.path.isdir(d):
        for f in sorted(os.listdir(d)):
            p = os.path.join(d, f)
            if not os.path.isfile(p): continue
            mt = mimetypes.guess_type(f)[0] or 'application/octet-stream'
            raw = open(p, 'rb').read()
            if len(raw) > ASSET_WARN_KB * 1024: warn.append(f'{f} is {len(raw)//1024} KB — shrink it (Blogger pages must stay small)')
            out[f] = f'data:{mt};base64,' + base64.b64encode(raw).decode()
    return ('window.ASSETS=Object.assign(window.ASSETS||{},' + json.dumps(out) + ');\n') if out else '', warn

# ---------------- ads ----------------
PUB_RE = re.compile(r'ca-pub-\d{10,20}')

def ad_setup(ads):
    """returns (config_for_runtime, loader_html, slot_html_by_name, ads_txt, warnings)"""
    warn = []; a = ads.get('adsense') or {}; client = (a.get('client') or '').strip()
    if client.startswith('pub-'): client = 'ca-' + client
    if client and not PUB_RE.fullmatch(client): warn.append('adsense.client should look like ca-pub-1234567890123456'); client = ''
    slots = {}
    for name in ('top', 'below', 'article'):
        sid = str((a.get('slots') or {}).get(name) or '').strip()
        other = ((ads.get('other') or {}).get(name) or '').strip()
        other = re.sub(r'(src=["\'])//', r'\1https://', other)  # Adsterra & co. use protocol-relative urls
        if client and sid:
            slots[name] = ('<ins class="adsbygoogle" style="display:block" data-ad-client="%s" data-ad-slot="%s" '
                           'data-ad-format="auto" data-full-width-responsive="true"></ins>\n'
                           '<script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>') % (client, html.escape(sid))
        elif other:
            slots[name] = other
            if re.search(r'pop.?under|onclick|window\.open', other, re.I):
                warn.append(f'the "{name}" ad code looks like a pop-under/redirect ad — these annoy players and can break AdSense rules')
    rt = {}
    h5 = a.get('h5_games') or {}
    if client and h5.get('enabled'):
        rt = {'h5': {'client': client, 'test': bool(h5.get('test_mode', True)), 'rewarded': bool(h5.get('rewarded', True)),
                     'break_every': int(h5.get('break_every', 3)), 'frequency': h5.get('frequency', '')}}
        if h5.get('test_mode', True): warn.append('H5 Games Ads are in TEST mode (data-adbreak-test=on). Set "test_mode": false only after Google approves your game.')
    loader = ''
    if client and (slots or rt):
        loader = ('<script>(function(){if(!document.querySelector(\'script[src*="adsbygoogle.js"]\')){var s=document.createElement("script");'
                  's.async=true;s.crossOrigin="anonymous";s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=%s";'
                  'document.head.appendChild(s);}})();</script>') % client
    ads_txt = ('google.com, %s, DIRECT, f08c47fec0942fa0\n' % client.replace('ca-', '')) if client else ''
    extra = (ads.get('ads_txt_extra') or '').strip()
    if extra: ads_txt += extra + '\n'
    return rt, loader, slots, ads_txt, warn

def slot(name, slots, label):
    if name not in slots: return ''
    return f'<div class="gdna-ad gdna-ad-{name}"><div class="gdna-adl">{label}</div>\n{slots[name]}\n</div>\n'

# ---------------- page text (SEO + "valuable content" for ad networks) ----------------
def article(meta):
    p = meta.get('page') or {}; t = T[meta['lang']]; e = html.escape; parts = []
    if p.get('intro'): parts.append(f'<p class="gdna-intro">{e(p["intro"])}</p>')
    def lst(title, items, tag='ul'):
        if items: parts.append(f'<h2>{title}</h2><{tag}>' + ''.join(f'<li>{e(i)}</li>' for i in items) + f'</{tag}>')
    lst(t['how'], p.get('how_to_play'), 'ol'); lst(t['controls'], p.get('controls')); lst(t['tips'], p.get('tips'))
    if p.get('about'): parts.append(f'<h2>{t["about"]}</h2><p>{e(p["about"])}</p>')
    if p.get('faq'):
        parts.append(f'<h2>{t["faq"]}</h2>' + ''.join(f'<h3>{e(f.get("q",""))}</h3><p>{e(f.get("a",""))}</p>' for f in p['faq']))
    parts.append(f'<p class="gdna-note">{t["play_note"]}</p>')
    return '\n'.join(parts)

def post_css(meta, scope):
    pal = meta.get('palette') or {}; acc = pal.get('accent', '#ffd23f')
    return (f'<style>{scope}{{max-width:760px;margin:0 auto;line-height:1.8}}'
            f'{scope} .gdna-stage{{margin:18px auto 30px}}'
            f'{scope} .gdna-ad{{margin:30px auto;text-align:center;min-height:50px;max-width:100%;overflow-x:auto}}'
            f'{scope} .gdna-adl{{font-size:11px;opacity:.55;letter-spacing:.05em;margin-bottom:4px}}'
            f'{scope} h2{{margin:1.4em 0 .5em;border-inline-start:6px solid {acc};padding-inline-start:10px}}'
            f'{scope} .gdna-note{{opacity:.7;font-size:.92em}}</style>')

def bundle(meta, game_js, assets, rt_ads):
    cfg = {k: meta[k] for k in ('title', 'slug', 'lang', 'width', 'height') if k in meta}
    for k in ('tagline', 'palette', 'font'):
        if meta.get(k): cfg[k] = meta[k]
    if rt_ads: cfg['ads'] = rt_ads
    lb = meta.get('leaderboard') or {}
    if lb.get('enabled') and lb.get('url'): cfg['leaderboard'] = {'url': lb['url'].strip(), 'size': int(lb.get('size', 10))}
    runtime = open(RUNTIME, encoding='utf-8').read()
    inject = 'window.GD.__cfg=' + json.dumps(cfg, ensure_ascii=False) + ';\n'
    # the runtime merges GD.__cfg into game.config
    return assets + runtime + '\n' + inject + game_js + '\n'

def main():
    if len(sys.argv) < 2: die(__doc__)
    folder = os.path.abspath(sys.argv[1]); dist = os.path.join(folder, 'dist')
    meta, game_js, ads = load(folder)
    print('syntax check:', check_js(os.path.join(folder, 'game.js')))
    assets, warns = assets_js(folder)
    rt_ads, loader, slots, ads_txt, w2 = ad_setup(ads); warns += w2
    lb = meta.get('leaderboard') or {}
    if lb.get('enabled'):
        u = (lb.get('url') or '').strip()
        if not u: warns.append('online leaderboard is ON but has no url yet: follow dist/LEADERBOARD.txt, then put the Web app URL in game.json > leaderboard > url and build again')
        elif not re.fullmatch(r'https://script\.google\.com/macros/s/[\w-]+/exec', u):
            warns.append('leaderboard url should look like https://script.google.com/macros/s/XXXX/exec (the Web app URL, not the editor URL)')
    js = bundle(meta, game_js, assets, rt_ads)
    lang = meta['lang']; t = T[lang]; dir_ = 'rtl' if lang == 'ar' else 'ltr'; e = html.escape
    host = f'<div class="gdna-stage"><div id="gamedna-{meta["slug"]}"></div></div>'
    font = f'<link rel="stylesheet" href="{e(meta["font_url"])}">' if meta.get('font_url') else ''
    body_core = (slot('top', slots, t['ad']) + host + '\n' + slot('below', slots, t['ad']) +
                 article(meta) + '\n' + slot('article', slots, t['ad']))
    desc = (meta.get('page') or {}).get('intro') or meta.get('tagline') or meta['title']
    os.makedirs(dist, exist_ok=True)

    # 1) standalone page
    page = f'''<!doctype html>
<html lang="{lang}" dir="{dir_}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(meta["title"])}</title><meta name="description" content="{e(desc[:300])}">
<meta property="og:title" content="{e(meta["title"])}"><meta property="og:description" content="{e(desc[:300])}">
<meta name="generator" content="GameDNA">{font}
<style>html,body{{margin:0;background:{(meta.get("palette") or {}).get("page", "#f4f1ea")};color:#1b1a18;font-family:system-ui,'Segoe UI',Tahoma,sans-serif}}
main{{padding:16px}} h1{{text-align:center;margin:.4em 0 0}}</style>
{post_css(meta, 'main')}{loader}</head><body><main>
<h1>{e(meta["title"])}</h1>
{body_core}</main>
<script>
{js}</script>
</body></html>
'''
    open(os.path.join(dist, 'index.html'), 'w', encoding='utf-8').write(page)

    # 2) Blogger post: everything scoped, game code base64-wrapped so the editor can't mangle it
    b64 = base64.b64encode(js.encode('utf-8')).decode()
    boot = ('<script>(function(){var b="%s";var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);'
            'var c=document.createElement("script");c.text=new TextDecoder().decode(u);document.body.appendChild(c);})();</script>') % b64
    scope = f'.gdna-post-{meta["slug"]}'
    post = (f'<!-- GameDNA: paste this whole file in Blogger HTML view. Do not switch back to Compose view. -->\n'
            f'{font}{post_css(meta, scope)}{loader}\n<div class="gdna-post-{meta["slug"]}" dir="{dir_}">\n{body_core}</div>\n{boot}\n')
    open(os.path.join(dist, 'blogger_post.html'), 'w', encoding='utf-8').write(post)
    kb = len(post.encode()) // 1024
    if kb > BLOGGER_SAFE_KB: warns.append(f'blogger_post.html is {kb} KB — keep it under {BLOGGER_SAFE_KB} KB (smaller images / less code)')

    # 3) ads.txt + zip
    if ads_txt: open(os.path.join(dist, 'ads.txt'), 'w').write(ads_txt)
    with zipfile.ZipFile(os.path.join(dist, 'game.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
        z.write(os.path.join(dist, 'index.html'), 'index.html')
        if ads_txt: z.write(os.path.join(dist, 'ads.txt'), 'ads.txt')

    # 3b) online leaderboard files
    if lb.get('enabled'):
        shutil.copy(os.path.join(KIT, 'online', 'leaderboard.gs'), os.path.join(dist, 'leaderboard.gs'))
        shutil.copy(os.path.join(KIT, 'online', f'LEADERBOARD_{lang}.txt'), os.path.join(dist, 'LEADERBOARD.txt'))

    # 4) publishing guide
    guide = open(os.path.join(KIT, f'PUBLISH_{lang}.txt'), encoding='utf-8').read()
    guide = guide.replace('{TITLE}', meta['title']).replace('{SLUG}', meta['slug']).replace('{DESC}', desc[:150])
    guide = guide.replace('{ADS_TXT}', ads_txt.strip() or '-')
    open(os.path.join(dist, 'PUBLISH.txt'), 'w', encoding='utf-8').write(guide)

    print(f'built  -> {dist}')
    print(f'  index.html        {os.path.getsize(os.path.join(dist,"index.html"))//1024} KB')
    print(f'  blogger_post.html {kb} KB')
    print(f'  leaderboard: {"online " + ("connected" if (lb.get("url") or "").strip() else "(waiting for url)") if lb.get("enabled") else "off (best score saved on the device)"}')
    print(f'  ads: {"banner slots " + ",".join(k for k in slots) if slots else "none"}{" + H5 in-game ads" if rt_ads else ""}')
    for w in warns: print('WARNING:', w)

if __name__ == '__main__':
    main()
