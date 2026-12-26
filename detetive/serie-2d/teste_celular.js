// Teste de desempenho no celular: emula um Pixel 7 (Android) com CPU 4x mais lenta e mede quadros por segundo tocando em tempo real.
const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8769/player.html?ep=episodios/ep1.json'); await p.waitForFunction('window.ready===true', null, { timeout: 60000 });
  await p.click('#play'); for (const s of [5, 25, 45]) { await p.waitForTimeout(s === 5 ? 5000 : 20000); console.log(`após ${s}s: ${(await p.evaluate('window.FPS')).toFixed(1)} fps`); }
  await p.screenshot({ path: 'celular.png' }); await b.close(); })();
