// Camada 2D sobre o 3D: legendas de novela (nome + fala), abertura da série, cartela final e insert da tela do celular.
const NOME = { cida: 'DONA CIDA', golp: 'NÚMERO NOVO', bene: 'BENÊ', lia: 'LIA' };
const COR = { cida: '#c9a6ff', golp: '#ff8a80', bene: '#7dffb0', lia: '#ffd54f' };
export function legenda(O, W, H, f, t, narra) {
  if (!f) return; const pal = f.txt.split(' '), pes = pal.map(p => p.length + 2), tot = pes.reduce((a, b) => a + b, 0);
  const k = (t - f.ini) / f.dur; let acc = 0, n = 0; for (let i = 0; i < pal.length; i++) { if (k >= acc / tot) n = i + 1; acc += pes[i]; }
  const bl = Math.floor((n - 1) / 7), vis = pal.slice(bl * 7, bl * 7 + 7); O.textAlign = 'center'; O.font = '600 46px Poppins';
  const lin = []; let l = ''; for (const p of vis) { if (O.measureText(l + ' ' + p).width > 880 && l) { lin.push(l); l = p; } else l = l ? l + ' ' + p : p; } lin.push(l);
  const y0 = H - 300, hh = lin.length * 60 + 78; O.fillStyle = 'rgba(0,0,0,0.5)'; O.beginPath(); O.roundRect(70, y0 - 62, W - 140, hh, 26); O.fill();
  O.fillStyle = COR[f.quem]; O.font = 'bold 28px Poppins'; O.fillText(narra ? NOME[f.quem] + ' (NARRAÇÃO)' : NOME[f.quem], W / 2, y0 - 20);
  O.font = '600 46px Poppins'; O.fillStyle = '#fff'; lin.forEach((s, i) => O.fillText(s, W / 2, y0 + 38 + i * 60));
}
export function abertura(O, W, H, t, ep) {
  if (t > 3.8) return; const a = t < 0.4 ? t / 0.4 : t > 3.1 ? 1 - (t - 3.1) / 0.7 : 1; O.globalAlpha = a; O.textAlign = 'center';
  O.shadowColor = 'rgba(0,0,0,0.6)'; O.shadowBlur = 20; O.fillStyle = '#f2d06b'; O.font = '74px Anton'; O.fillText('O MAESTRO DOS GOLPES', W / 2, 250);
  O.fillStyle = '#fff'; O.font = '600 34px Poppins'; O.fillText(ep, W / 2, 310); O.shadowBlur = 0; O.globalAlpha = 1;
}
export function cartela(O, W, H, t, t0, texto) {
  if (t < t0) return; const a = Math.min(1, (t - t0) / 0.5); O.globalAlpha = a; O.fillStyle = 'rgba(0,0,0,0.75)'; O.fillRect(0, 0, W, H); O.textAlign = 'center';
  O.fillStyle = '#f2d06b'; O.font = '64px Anton'; O.fillText('O MAESTRO DOS GOLPES', W / 2, H / 2 - 60); O.fillStyle = '#fff'; O.font = '600 38px Poppins'; O.fillText(texto, W / 2, H / 2 + 10);
  O.font = '600 26px Poppins'; O.fillStyle = '#bbb'; O.fillText('História de ficção. Conteúdo educativo.', W / 2, H / 2 + 80); O.globalAlpha = 1;
}
// tela do celular (WhatsApp genérico) desenhada no tempo do episódio
export function telaCelular(g, w, h, t, msgs, pix) {
  g.fillStyle = '#0b141a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2c33'; g.fillRect(0, 0, w, 90);
  g.fillStyle = '#5b7a6e'; g.beginPath(); g.arc(48, 50, 24, 0, 7); g.fill(); g.fillStyle = '#e9edef'; g.font = 'bold 23px Arial'; g.textAlign = 'left'; g.fillText('+55 11 9****-**21', 84, 46); g.font = '18px Arial'; g.fillStyle = '#8696a0'; g.fillText('online', 84, 72);
  let y = 125; g.font = '20px Arial';
  for (const m of msgs) { if (t < m.t) continue; const tw = Math.min(310, g.measureText(m.txt).width + 30), x = m.eu ? w - tw - 14 : 14; g.fillStyle = m.eu ? '#005c4b' : '#202c33'; g.beginPath(); g.roundRect(x, y, tw, 52, 12); g.fill(); g.fillStyle = '#e9edef';
    if (m.audio) { const pr = Math.max(0, Math.min(1, (t - m.t) / m.dur)); g.fillText('▶', x + 14, y + 34); g.fillStyle = '#8696a0'; g.fillRect(x + 44, y + 25, 200, 4); g.fillStyle = '#53bdeb'; g.fillRect(x + 44, y + 25, 200 * pr, 4); g.beginPath(); g.arc(x + 44 + 200 * pr, y + 27, 8, 0, 7); g.fill(); }
    else g.fillText(m.txt, x + 15, y + 34); y += 64; }
  if (pix && t > pix.t) { const ok = t > pix.ok; g.fillStyle = 'rgba(0,0,0,0.88)'; g.fillRect(0, 0, w, h); g.textAlign = 'center';
    if (!ok) { g.fillStyle = '#e9edef'; g.font = 'bold 30px Arial'; g.fillText(pix.valor, w / 2, 280); g.font = '22px Arial'; g.fillStyle = '#8696a0'; g.fillText(pix.para, w / 2, 320); g.fillStyle = '#00a884'; g.beginPath(); g.roundRect(50, 440, 260, 70, 35); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.fillText('CONFIRMAR PIX', w / 2, 484); }
    else { g.fillStyle = '#00a884'; g.beginPath(); g.arc(w / 2, 300, 60, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2 - 28, 300); g.lineTo(w / 2 - 6, 322); g.lineTo(w / 2 + 30, 282); g.stroke(); g.fillStyle = '#e9edef'; g.font = 'bold 28px Arial'; g.fillText('Pix enviado', w / 2, 410); }
    g.textAlign = 'left'; }
}
export function insertCelular(O, W, H, tela, t, k, escuro, toque) {
  O.fillStyle = escuro ? 'rgba(3,4,8,0.9)' : 'rgba(6,8,14,0.72)'; O.fillRect(0, 0, W, H);
  const z = 1 + 0.05 * k, pw = 500 * z, ph = 1000 * z, x = (W - pw) / 2 + 8 * Math.sin(t * 0.8), y = (H - ph) / 2 - 190 + 6 * Math.sin(t * 0.6);
  O.save(); O.translate(W / 2, H / 2); O.rotate(0.015 * Math.sin(t * 0.5)); O.translate(-W / 2, -H / 2);
  O.shadowColor = 'rgba(0,0,0,0.6)'; O.shadowBlur = 50; O.fillStyle = '#f2a0c0'; O.beginPath(); O.roundRect(x - 26, y - 26, pw + 52, ph + 52, 80); O.fill(); O.shadowBlur = 0;
  O.fillStyle = '#111'; O.beginPath(); O.roundRect(x - 12, y - 12, pw + 24, ph + 24, 66); O.fill(); O.save(); O.beginPath(); O.roundRect(x, y, pw, ph, 54); O.clip(); O.drawImage(tela, x, y, pw, ph);
  const br = O.createLinearGradient(x, y, x + pw, y + ph); br.addColorStop(0, 'rgba(255,255,255,0.08)'); br.addColorStop(0.4, 'rgba(255,255,255,0)'); O.fillStyle = br; O.fillRect(x, y, pw, ph); O.restore();
  if (toque !== null && toque >= 0 && toque < 0.7) { O.strokeStyle = `rgba(255,255,255,${1 - toque / 0.7})`; O.lineWidth = 8; O.beginPath(); O.arc(W / 2, y + ph * 0.66, toque * 260, 0, 7); O.stroke(); }
  O.restore();
}
