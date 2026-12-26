// Grava um episódio quadro a quadro. Uso: node render.js amostras ep1 t1,t2  |  node render.js parte ep1 N0 N1 saida.mp4
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
(async () => {
  const [modo, ep] = process.argv.slice(2, 4); const EP = JSON.parse(fs.readFileSync(`${__dirname}/episodios/${ep}.json`)); const FPS = 30;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 540, height: 960 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('page:', m.text().slice(0, 300)); });
  await p.addInitScript(q => { window.RENDER = true; if (q) window.QUAL = q; }, process.env.QUAL || '');
  await p.goto(`http://127.0.0.1:8767/player.html?ep=episodios/${ep}.json`); await p.waitForFunction('window.ready===true', null, { timeout: 600000 });
  if (modo === 'amostras') {
    for (const t of process.argv[4].split(',').map(Number)) { const t0 = Date.now(); const d = await p.evaluate(t => window.render(t), t); fs.writeFileSync(`${__dirname}/am_${t}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(t, Date.now() - t0, 'ms'); }
  } else {
    const N0 = +process.argv[4], N1 = Math.min(+process.argv[5], Math.ceil(EP.total * FPS)), OUT = process.argv[6];
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', OUT]);
    for (let n = N0; n < N1; n++) { const d = await p.evaluate(t => window.render(t), n / FPS); if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if (n % 60 === 0) console.log(n); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close(); console.log('ok');
})();
