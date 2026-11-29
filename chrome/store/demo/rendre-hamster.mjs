/* Rend hamster.html en vidéo (0-4 s normal, 4-8 s surpris, 30 i/s) : hamster.webm */
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const HERE = dirname(fileURLToPath(import.meta.url));
const PW = process.env.PW_CORE; // chemin de playwright-core/index.mjs
const pw = await import(pathToFileURL(PW).href); const chromium = pw.chromium || pw.default.chromium;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true });
const p = await b.newPage(); await p.goto(pathToFileURL(join(HERE, 'hamster.html')).href);
const TMP = join(HERE, '.frames-hamster'); rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP);
for (let i = 0; i < 240; i++) {
  const d = await p.evaluate(t => window.frame(t), i / 30);
  writeFileSync(join(TMP, String(i).padStart(4, '0') + '.png'), Buffer.from(d.split(',')[1], 'base64'));
}
writeFileSync(join(HERE, 'hamster-fin.png'), Buffer.from((await p.evaluate(() => window.portrait())).split(',')[1], 'base64'));
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(TMP, '%04d.png'), '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '24', '-g', '15', '-pix_fmt', 'yuv420p', join(HERE, 'hamster.webm')]);
rmSync(TMP, { recursive: true, force: true });
console.log('hamster.webm');
