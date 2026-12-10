/* Vidéo de démo SpeedAllVideo : la VRAIE extension (Chrome) tourne sur demo.html.
   Sorties : speedallvideo-demo.mp4 (1280×800, 30 i/s, avec son), speedallvideo-demo.gif (README),
   capture-speed.png et capture-fin.png (captures 1280×800 des fiches).
   Ordre : node rendre-hamster.mjs (hamster.webm, hamster-fin.png) puis node enregistrer.mjs.
   Variables : PW_CORE (playwright-core/index.mjs), CHROMIUM (exécutable Chromium). */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const HERE = dirname(fileURLToPath(import.meta.url)); const EXT = join(HERE, '../..');
const pw = await import(pathToFileURL(process.env.PW_CORE).href); const chromium = pw.chromium || pw.default.chromium;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// mini serveur http (les scripts de contenu ne tournent pas sur file://) : racine = dossier de l'extension
const MIME = { '.html': 'text/html', '.png': 'image/png', '.webm': 'video/webm', '.js': 'text/javascript' };
const srv = createServer((q, s) => { const f = join(EXT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(EXT) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  const buf = readFileSync(f), type = MIME[extname(f)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (!m) { s.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': buf.length }); return s.end(buf); }
  const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : buf.length - 1; // requêtes partielles : nécessaires pour sauter dans la vidéo
  s.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': 'bytes ' + a + '-' + b + '/' + buf.length, 'content-length': b - a + 1 });
  s.end(buf.subarray(a, b + 1)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;

const ctx = await chromium.launchPersistentContext('', { executablePath: process.env.CHROMIUM, headless: false,
  args: ['--headless=new', '--disable-extensions-except=' + EXT, '--load-extension=' + EXT, '--lang=en-US', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'],
  locale: 'en-US', env: { ...process.env, LANGUAGE: 'en_US', LANG: 'en_US.UTF-8' }, viewport: { width: 1280, height: 800 } });
let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
const id = new URL(sw.url()).host;

// 1) le vrai popup, état 1x puis rendu 2x (DOM seulement : aucune vitesse envoyée)
const pctx = ctx; const pop = await ctx.newPage(); await pop.setViewportSize({ width: 340, height: 568 });
await pop.goto('chrome-extension://' + id + '/popup.html'); await sleep(800);
const cdpPop = await ctx.newCDPSession(pop);
await cdpPop.send('Emulation.setDeviceMetricsOverride', { width: 340, height: 568, deviceScaleFactor: 2, mobile: false });
await sleep(300);
await pop.screenshot({ path: join(HERE, '.popup-1x.png') });
await pop.evaluate(() => { document.getElementById('speed').textContent = '3.00x'; document.getElementById('slider').value = 3;
  document.querySelectorAll('.preset').forEach(b => b.classList.toggle('active', b.dataset.speed === '3.0')); });
await pop.screenshot({ path: join(HERE, '.popup-2x.png') });
await cdpPop.send('Emulation.clearDeviceMetricsOverride'); await pop.reload(); await sleep(500);
// badge permanent masqué au départ (réglage de l'extension) : il ne flotte pas au-dessus du zoom ; réactivé après le changement de vitesse
await pop.evaluate(() => chrome.storage.sync.set({ hideBadge: true })); await sleep(300);

// 2) la page de démo, filmée image par image (screencast CDP)
const page = await ctx.newPage();
await page.goto(BASE + '/store/demo/demo.html'); await page.bringToFront();
await page.waitForFunction(() => { const v = document.getElementById('v'); return v && v.readyState >= 3 && !v.paused; });
await sleep(800);
// 10/12/2026 : repartir de 0 au début du film. Le clic « 3x » arrive ~7,9 s plus tard, quand l'aller-retour
// du hamster calme (8 s) revient sur la 1re image de la partie rapide : raccord sans saut.
await page.evaluate(() => { document.getElementById('v').currentTime = 0; });
const cdp = await ctx.newCDPSession(page);
const FR = join(HERE, '.frames'); rmSync(FR, { recursive: true, force: true }); mkdirSync(FR);
const frames = []; const marks = {};
cdp.on('Page.screencastFrame', async f => { const n = frames.length; const file = join(FR, String(n).padStart(5, '0') + '.jpg');
  writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push({ file, ts: f.metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 });
const now = () => Date.now() / 1000;
const D = (fn, ...a) => page.evaluate(([fn, a]) => window.demo[fn](...a), [fn, a]);

await sleep(2500);                                   // le hamster court à vitesse normale
await D('moveTo', '#ext', 0, 0, 900); await sleep(950);
await D('zoom', 1.6, '#ext'); await sleep(1000);      // zoom sur l'icône
marks.click1 = now(); await D('click'); await D('popup', true); await sleep(750);
await D('moveTo', '#popup', -170 + 281, -284 + 257, 700); await sleep(850); // bouton 2.0 du popup
marks.click2 = now(); await D('click'); await D('popup2x'); await sleep(700);
await D('popup', false); await D('zoom', 1); await D('moveTo', [1120, 720], 0, 0, 900); await sleep(950);
marks.flash = now(); await pop.click('.preset[data-speed="3.0"]'); await D('icon', '3x'); await D('surprise');
setTimeout(() => page.screenshot({ path: join(HERE, 'capture-speed.png') }).catch(() => {}), 300);
setTimeout(() => pop.evaluate(() => chrome.storage.sync.set({ hideBadge: false })).catch(() => {}), 650);   // VRAI changement de vitesse
await sleep(4200);                                   // le hamster court 2× plus vite
marks.end = now(); await D('end'); await sleep(3300); await page.screenshot({ path: join(HERE, 'capture-fin.png') }); await sleep(500);
marks.stop = now(); await cdp.send('Page.stopScreencast'); await sleep(300);
await ctx.close(); srv.close();

// 3) montage : durées réelles entre images, petite pause sur le grand « Speed 2x »
const t0 = frames[0].ts; let list = '';
const HOLD = Number(process.env.HOLD || 0.8), holdAt = marks.flash + 0.28;
let held = false;
for (let i = 0; i < frames.length; i++) {
  let d = i + 1 < frames.length ? frames[i + 1].ts - frames[i].ts : Math.max(0.5, marks.stop - frames[i].ts);
  if (!held && frames[i].ts >= holdAt) { d += HOLD; held = true; }
  list += "file '" + frames[i].file + "'\nduration " + d.toFixed(4) + "\n";
}
list += "file '" + frames[frames.length - 1].file + "'\n";
writeFileSync(join(FR, 'list.txt'), list);
// son : clics de souris + « blip » de l'extension (même synthèse que sound.js : carré, 1x → 2x)
const SR = 44100, dur = (marks.stop - t0) + HOLD + 0.5, pcm = new Float32Array(Math.ceil(dur * SR));
const outT = ts => (ts - t0) + (ts >= holdAt ? HOLD : 0);
function click(at) { const s0 = Math.round(outT(at) * SR); let seed = 7;
  for (let i = 0; i < SR * 0.03; i++) { seed = (seed * 16807) % 2147483647; const n = seed / 1073741823 - 1, e = Math.exp(-i / (SR * 0.004));
    pcm[s0 + i] += 0.45 * e * n * (i < SR * 0.012 ? 1 : 0.3) + 0.35 * e * Math.sin(2 * Math.PI * 180 * i / SR); } }
function blipAt(at, from, to) { const s0 = Math.round(outT(at) * SR); let ph = 0;
  for (let i = 0; i < SR * 0.2; i++) { const t = i / SR, f = 440 * from * Math.pow(to / from, Math.min(1, t / 0.09)); ph += f / SR;
    const g = t < 0.01 ? 0.18 * t / 0.01 : 0.18 * Math.exp(-(t - 0.01) * 28); pcm[s0 + i] += (ph % 1 < 0.5 ? 1 : -1) * g; } }
function ding(at) { const s0 = Math.round(outT(at) * SR);
  for (const [f, d] of [[1046.5, 0], [1568, 0.09]]) { const o = s0 + Math.round(d * SR);
    for (let i = 0; i < SR * 0.5; i++) { const t = i / SR; pcm[o + i] += 0.16 * Math.exp(-t * 7) * Math.sin(2 * Math.PI * f * t) * Math.min(1, t / 0.004); } } }
click(marks.click1); click(marks.click2); ding(marks.end + 0.85); blipAt(marks.click2 + 0.02, 1, 3);
const wav = Buffer.alloc(44 + pcm.length * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcm.length * 2, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length * 2, 40);
pcm.forEach((v, i) => wav.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
writeFileSync(join(FR, 'son.wav'), wav);
const MP4 = join(HERE, 'speedallvideo-demo.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(FR, 'list.txt'), '-i', join(FR, 'son.wav'), '-vf', 'fps=30,format=yuv420p',
  '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', MP4]);
// GIF : la carte de fin reste 10 s, puis la boucle repart
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', MP4, '-vf', 'fps=10,scale=640:-1:flags=lanczos,tpad=stop_mode=clone:stop_duration=10,split[a][b];[a]palettegen=max_colors=32:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle',
  join(HERE, 'speedallvideo-demo.gif')]);
console.log(JSON.stringify({ frames: frames.length, duree: (frames.at(-1).ts - t0).toFixed(1), flash: (marks.flash - t0).toFixed(2), fin: (marks.end - t0).toFixed(2) }));
