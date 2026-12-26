const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
(async () => { const [modo, pag, a, b, out] = process.argv.slice(2); const FPS = 30;
  const br = await chromium.launch();  const p = await br.newPage({ viewport: { width: 540, height: 960 } }); await p.addInitScript(sb => { window.RENDER = true; window.SEMBLUR = sb; }, !!process.env.SEMBLUR); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:8769/${pag}`); await p.waitForFunction('window.ready===true', null, { timeout: 120000 });
  if (modo === 'amostras') { for (const t of a.split(',').map(Number)) { const t0 = Date.now(); const d = await p.evaluate(t => window.render(t), t); fs.writeFileSync(`am_${t}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(t, Date.now() - t0, 'ms'); } }
  else { const TL = await p.evaluate('window.TL.total'); const N0 = +a, N1 = Math.min(+b, Math.ceil(TL * FPS));
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out]);
    for (let n = N0; n < N1; n++) { const d = await p.evaluate(t => window.render(t), n / FPS); if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await br.close(); console.log('ok'); })();
