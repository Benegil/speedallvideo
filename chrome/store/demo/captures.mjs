/* Captures des fiches (Firefox AMO + Chrome Web Store), style HamsterTube : la VRAIE
   extension Chrome tourne sur demo.html. 1280×800, fr + en, écrites dans
   amo/screenshots/ et chrome/store/screenshots/ (mêmes fichiers pour les deux boutiques).
   Prérequis : node rendre-hamster.mjs (hamster.webm, hamster-fin.png).
   Variables : PW_CORE (playwright-core/index.mjs), CHROMIUM (exécutable Chromium). */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)); const EXT = join(HERE, '../..'); const ROOT = join(EXT, '..');
const OUTS = [join(ROOT, 'amo', 'screenshots'), join(EXT, 'store', 'screenshots')];
const pw = await import(pathToFileURL(process.env.PW_CORE).href); const chromium = pw.chromium || pw.default.chromium;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const MIME = { '.html': 'text/html', '.png': 'image/png', '.webm': 'video/webm', '.js': 'text/javascript' };
const srv = createServer((q, s) => { const f = join(EXT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(EXT) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  const buf = readFileSync(f), type = MIME[extname(f)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (!m) { s.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': buf.length }); return s.end(buf); }
  const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : buf.length - 1;
  s.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': 'bytes ' + a + '-' + b + '/' + buf.length, 'content-length': b - a + 1 });
  s.end(buf.subarray(a, b + 1)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;

// textes de la page factice
const TXT = {
  en: { tab: "Hammy's morning workout", search: 'Search', meta: '12,480 views · 2 days ago', opt: 'SpeedAllVideo — Settings' },
  fr: { tab: "L'entraînement matinal de Hammy", search: 'Rechercher', meta: '12 480 vues · il y a 2 jours', opt: 'SpeedAllVideo — Réglages' },
};
const LOC = { en: ['en-US', 'en_US'], fr: ['fr-FR', 'fr_FR'] };
const written = [];
const save = async (page, name) => { const p0 = join(OUTS[0], name); await page.screenshot({ path: p0 });
  for (const o of OUTS.slice(1)) copyFileSync(p0, join(o, name)); written.push(name); };
OUTS.forEach(o => mkdirSync(o, { recursive: true }));

for (const lang of ['fr', 'en']) {
  const [loc, lc] = LOC[lang], T = TXT[lang];
  const ctx = await chromium.launchPersistentContext('', { executablePath: process.env.CHROMIUM, headless: false,
    args: ['--headless=new', '--disable-extensions-except=' + EXT, '--load-extension=' + EXT, '--lang=' + loc, '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'],
    locale: loc, env: { ...process.env, LANGUAGE: lc, LANG: lc + '.UTF-8' }, viewport: { width: 1280, height: 800 } });
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const id = new URL(sw.url()).host;

  // popup réel (2x sélectionné) et page d'options réelle, en images
  const pop = await ctx.newPage(); await pop.setViewportSize({ width: 340, height: 568 });
  await pop.goto('chrome-extension://' + id + '/popup.html'); await sleep(800);
  const popH = await pop.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height));

  const page = await ctx.newPage();
  await page.goto(BASE + '/store/demo/demo.html'); await page.bringToFront();
  await page.waitForFunction(() => { const v = document.getElementById('v'); return v && v.readyState >= 3 && !v.paused; });
  await page.evaluate(T => { document.documentElement.lang = T.lang;
    Object.assign(document.querySelector('.tab').style, { width: '310px', whiteSpace: 'nowrap' });
    document.querySelector('.tab').firstChild.nextSibling.textContent = T.tab; document.querySelector('.title').textContent = T.tab;
    document.querySelector('.search').textContent = T.search; document.querySelector('.meta').textContent = T.meta;
    document.getElementById('cursor').style.display = 'none'; }, { ...T, lang });
  await sleep(1200);

  // 1. grand « Speed 3x » au changement de vitesse
  await pop.click('.preset[data-speed="3.0"]'); await page.evaluate(() => { window.demo.icon('3x'); window.demo.surprise(); });
  await sleep(320); await save(page, '1-video-' + lang + '.png');

  // 2. même vitesse (3x) : badge discret sur la vidéo + popup ouvert
  await sleep(2600);
  const opt = await ctx.newPage(); await opt.setViewportSize({ width: 400, height: 800 });
  await opt.goto('chrome-extension://' + id + '/options.html'); await sleep(800);
  // colonnes coupées entre deux cartes, chacune au plus 650 px de haut
  const blocks = await opt.evaluate(() => [...document.querySelectorAll('.card')]
    .map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; }));
  const cols = []; for (const [t, b] of blocks) { const c = cols.at(-1); if (c && b - c[0] <= 650) c[1] = b; else cols.push([c ? t - 12 : 0, b]); }
  cols.forEach(c => c[1] += 14);
  const optImg = (await opt.screenshot({ fullPage: true })).toString('base64');
  await opt.close();

  const popImg = (await pop.screenshot({ clip: { x: 0, y: 0, width: 340, height: Math.min(568, popH) } })).toString('base64');
  const btn = await pop.evaluate(() => { const r = document.querySelector('.preset[data-speed="3.0"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.evaluate(([img, h, btn]) => { const P = document.getElementById('popup'); P.style.height = h + 'px'; P.style.right = '16px';
    const I = document.getElementById('pimg'); I.style.height = h + 'px'; I.src = 'data:image/png;base64,' + img;
    window.demo.icon('3x'); window.demo.popup(true);
    const c = document.getElementById('cursor'); c.style.transition = 'none'; c.style.display = '';
    c.style.left = (1280 - 16 - 340 + btn[0] - 2) + 'px'; c.style.top = (80 + btn[1] - 2) + 'px'; }, [popImg, Math.min(568, popH), btn]);
  await sleep(600); await save(page, '2-popup-' + lang + '.png');

  // 3. réglages : page d'options dans un onglet, en deux colonnes (haut / bas)
  await page.evaluate(([img, cols, T]) => { window.demo.popup(false); document.getElementById('cursor').style.display = 'none';
    const v = document.getElementById('v'); v && v.pause();
    document.querySelector('.tab').firstChild.nextSibling.textContent = T.opt;
    document.querySelector('.tab .fav').outerHTML = '<img class="fav" src="/icon32.png" style="width:16px;height:16px;box-shadow:none;background:none;border-radius:3px">';
    document.querySelector('.url').innerHTML = '<span class="lock">🧩</span>SpeedAllVideo&nbsp;<span style="color:#80868b">· options.html</span>';
    window.demo.icon('3x'); document.getElementById('ext').classList.remove('on');
    const s = document.querySelector('.site'); s.innerHTML = ''; s.style.background = '#eef0f3';
    s.style.display = 'flex'; s.style.gap = (cols.length > 2 ? 24 : 40) + 'px'; s.style.alignItems = 'flex-start'; s.style.paddingTop = '34px'; s.style.justifyContent = 'center';
    const col = (y0, y1) => { const d = document.createElement('div'); const h = y1 - y0;
      d.style.cssText = 'width:400px;height:' + h + 'px;overflow:hidden;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.16);background:#fff;position:relative';
      d.innerHTML = '<img src="data:image/png;base64,' + img + '" style="position:absolute;left:0;top:' + (-y0) + 'px;width:400px">'; s.appendChild(d); };
    cols.forEach(([a, b]) => col(a, b)); }, [optImg, cols, T]);
  await sleep(500); await save(page, '3-options-' + lang + '.png');
  await ctx.close();
}
srv.close();
console.log(JSON.stringify(written));
