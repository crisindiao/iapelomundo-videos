const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 1500 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8769/ficha.html'); await p.waitForFunction('window.ready===true', null, { timeout: 60000 });
  await (await p.$('canvas')).screenshot({ path: 'folha_modelo.png' }); await b.close(); console.log('ok'); })();
