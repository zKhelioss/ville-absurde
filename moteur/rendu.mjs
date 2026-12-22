// Images de contrôle : node moteur/rendu.mjs images <episode>
// Morceau de vidéo   : node moteur/rendu.mjs video <episode> <numéro> <total>
// Variables : FFMPEG, CHROME, LOGICIEL=1 (rendu sans carte graphique), LIMITE=n (n images, pour un test)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import puppeteer from 'puppeteer-core';
const [mode, ep, num, total] = process.argv.slice(2), root = process.cwd(), E = process.env, dir = `travail/${ep}`; let sink;
const chrome = [E.CHROME, '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { const c = []; q.on('data', d => c.push(d)); q.on('end', async () => { await sink(Buffer.concat(c)); r.end(); }); return; }
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u === '/' ? 'moteur/index.html' : u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const gl = E.LOGICIEL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] : ['--use-angle=d3d11', '--ignore-gpu-blocklist'];
const b = await puppeteer.launch({ executablePath: chrome, headless: true, args: gl, protocolTimeout: 3600000 });
let code = 0;
try {
  const p = await b.newPage(); let err; p.on('pageerror', e => { err = e; console.log('ERREUR', e.message); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/?ep=${ep}${E.LOGICIEL ? '&eco' : ''}`); await p.waitForFunction('window.READY', { timeout: 180000 });
  if (mode === 'images') {
    const o = `${dir}/images`; fs.rmSync(o, { recursive: true, force: true }); fs.mkdirSync(o, { recursive: true });
    const ts = await p.evaluate(() => STARTS.map((s, i) => s + ((STARTS[i + 1] ?? DUR) - s) * 0.65));
    for (let i = 0; i < ts.length; i++) { sink = async d => fs.writeFileSync(`${o}/${String(i).padStart(2, '0')}.jpg`, d); await p.evaluate(t => frame(t, '/f'), ts[i]); }
    console.log(ep, ts.length, 'images');
  } else {
    const n = Math.floor(await p.evaluate(() => DUR) * 30), s = Math.round(n * num / total), e = Math.min(Math.round(n * (+num + 1) / total), s + (+E.LIMITE || 1e9));
    const x = spawn(E.FFMPEG || 'ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', `${dir}/part-${String(num).padStart(2, '0')}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    sink = d => new Promise(r => x.stdin.write(d, r)); const t0 = Date.now();
    for (let i = s; i < e; i++) { await p.evaluate(t => frame(t, '/f'), i / 30); if ((i - s) % 60 === 59) console.log(i - s + 1, '/', e - s); }
    x.stdin.end(); code = await new Promise(r => x.on('close', r)); console.log(`${e - s} images en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  if (err) code = 1;
} catch (e) { console.error(e); code = 1; } finally { await b.close().catch(() => {}); srv.close(); }
process.exit(code);
