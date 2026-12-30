// Camada de interface: legenda de novela (nome + fala palavra a palavra), abertura, cartela final, insert da tela do celular.
import { cl, sm, lerp, forma, elipse, lg, rg, texto, escuro } from './draw.js';
export const NOME = { cida: ['DONA CIDA', '#c9a6ff'], golp: ['NÚMERO NOVO', '#ff8a80'], bene: ['BENÊ', '#7dffb0'], lia: ['LIA', '#ffd54f'], maestro: ['O MAESTRO', '#ff5252'] };
export function legenda(X, W, H, f, t, narra) {
  if (!f) return; const pal = f.txt.split(' '), tot = pal.reduce((a, p) => a + p.length + 2, 0), k = (t - f.ini) / f.dur; let acc = 0, n = 0;
  pal.forEach((p, i) => { if (k >= acc / tot) n = i + 1; acc += p.length + 2; });
  const bl = Math.floor((n - 1) / 7), vis = pal.slice(bl * 7, bl * 7 + 7), atual = (n - 1) % 7; X.font = '600 48px Poppins'; X.textAlign = 'center';
  const lin = []; let l = []; vis.forEach(p => { if (X.measureText([...l, p].join(' ')).width > 860 && l.length) { lin.push(l); l = [p]; } else l.push(p); }); lin.push(l);
  const y0 = H - 330, hh = lin.length * 64 + 40; X.fillStyle = 'rgba(10,8,14,0.62)'; X.beginPath(); X.roundRect(80, y0 - 20, W - 160, hh, 28); X.fill();
  const [nome, cor] = NOME[f.quem]; X.font = 'bold 28px Poppins'; const nw = X.measureText(narra ? nome + ' · NARRAÇÃO' : nome).width + 44;
  X.fillStyle = cor; X.beginPath(); X.roundRect(W / 2 - nw / 2, y0 - 44, nw, 46, 23); X.fill(); texto(narra ? nome + ' · NARRAÇÃO' : nome, W / 2, y0 - 21, 'bold 28px Poppins', '#14101a');
  let idx = 0; lin.forEach((ws, li) => { const y = y0 + 44 + li * 64; X.font = '600 48px Poppins'; let x = W / 2 - X.measureText(ws.join(' ')).width / 2;
    ws.forEach(w => { const wd = X.measureText(w + ' ').width; X.fillStyle = idx === atual ? '#ffe27a' : idx < atual ? '#ffffff' : 'rgba(255,255,255,0.55)'; X.textAlign = 'left'; X.fillText(w, x, y); x += wd; idx++; }); });
  X.textAlign = 'center';
}
export function abertura(X, W, H, t, titulo, temporada = 'Temporada 1 · O Maestro dos Golpes', serie = 'DETETIVE DA GRANA') {
  if (t > 3.9) return; const a = t < 0.4 ? t / 0.4 : t > 3.2 ? 1 - (t - 3.2) / 0.7 : 1, s = 0.92 + 0.08 * sm(t / 0.8);
  X.save(); X.globalAlpha = a; X.fillStyle = lg(0, 0, 0, 520, [[0, 'rgba(6,4,10,0.75)'], [0.7, 'rgba(6,4,10,0.45)'], [1, 'rgba(6,4,10,0)']]); X.fillRect(0, 0, W, 520); X.restore();
  X.save(); X.globalAlpha = a; X.translate(W / 2, 230); X.scale(s, s); X.shadowColor = 'rgba(0,0,0,0.7)'; X.shadowBlur = 24;
  texto('DETETIVE', 0, -46, '100px Anton', '#f2d06b'); texto('DA GRANA', 0, 50, '100px Anton', '#f2d06b'); X.shadowBlur = 0;
  X.fillStyle = '#f2d06b'; X.fillRect(-230, 112, 460, 4);
  texto(temporada, 0, 150, '600 32px Poppins', '#ffffff'); texto(titulo, 0, 196, '600 28px Poppins', 'rgba(255,255,255,0.85)'); X.restore();
}
export function cartela(X, W, H, t, c, temporada = 'Temporada 1 · O Maestro dos Golpes') {
  if (t < c.t) return; const a = cl((t - c.t) / 0.6); X.fillStyle = `rgba(6,4,10,${0.82 * a})`; X.fillRect(0, 0, W, H); X.globalAlpha = a;
  texto('DETETIVE', W / 2, H / 2 - 230, '96px Anton', '#f2d06b'); texto('DA GRANA', W / 2, H / 2 - 135, '96px Anton', '#f2d06b');
  texto(temporada, W / 2, H / 2 - 50, '600 32px Poppins', '#ffffff');
  texto(c.texto, W / 2, H / 2 + 40, '600 40px Poppins', '#fff'); texto(c.pergunta || '', W / 2, H / 2 + 125, '600 34px Poppins', '#ffe27a'); texto('História de ficção. Conteúdo educativo.', W / 2, H / 2 + 210, '600 26px Poppins', '#aaa'); X.globalAlpha = 1;
}
// tela do WhatsApp genérico + celular grande com a mão segurando
export function insertCelular(X, W, H, t, k, cel, escuro) {
  X.fillStyle = escuro ? 'rgba(3,3,8,0.88)' : 'rgba(8,6,14,0.6)'; X.fillRect(0, 0, W, H);
  const z = 1 + 0.05 * k; X.save(); X.translate(W / 2 + 6 * Math.sin(t * 0.7), 860 + 5 * Math.sin(t * 0.5)); X.scale(z, z); X.rotate(0.015 * Math.sin(t * 0.6));
  X.save(); X.shadowColor = 'rgba(0,0,0,0.6)'; X.shadowBlur = 60; X.shadowOffsetY = 20; X.beginPath(); X.roundRect(-290, -560, 580, 1120, 84); X.fillStyle = cel.capa || '#f3a6c4'; X.fill(); X.restore();
  X.beginPath(); X.roundRect(-290, -560, 580, 1120, 84); X.strokeStyle = cel.borda || '#b8607f'; X.lineWidth = 6; X.stroke();
  X.beginPath(); X.roundRect(-264, -534, 528, 1068, 64); X.fillStyle = '#0b141a'; X.fill(); X.save(); X.clip();
  if (cel.chamada && !(cel.chamada.ate && t > cel.chamada.ate)) { chamada(X, t, cel.chamada); X.restore(); X.restore(); maos(X, W, cel.pele); return; }
  X.fillStyle = '#1f2c33'; X.fillRect(-264, -534, 528, 130); elipse(-196, -466, 36, 36, '#5b7a6e'); texto(cel.contato || '+55 11 9****-**21', -144, -480, 'bold 32px Poppins', '#e9edef', 'left'); texto(cel.status || 'online', -144, -440, '24px Poppins', '#8696a0', 'left');
  let y = -370; for (const m of cel.msgs) { if (t < m.t) continue; X.font = '28px Poppins'; const tw = m.audio ? 420 : Math.min(470, X.measureText(m.txt).width + 44), x = m.eu ? 244 - tw : -244;
    const ap = cl((t - m.t) / 0.25); X.globalAlpha = ap; X.beginPath(); X.roundRect(x, y + (1 - ap) * 20, tw, 76, 20); X.fillStyle = m.eu ? '#005c4b' : '#202c33'; X.fill();
    if (m.audio) { const pr = cl((t - m.t) / m.dur); texto('▶', x + 30, y + 38, '34px Poppins', '#e9edef'); X.fillStyle = '#8696a0'; X.fillRect(x + 70, y + 36, 300, 6); X.fillStyle = '#53bdeb'; X.fillRect(x + 70, y + 36, 300 * pr, 6); elipse(x + 70 + 300 * pr, y + 39, 13, 13, '#53bdeb'); }
    else texto(m.txt, x + 22, y + 39, '28px Poppins', '#e9edef', 'left'); X.globalAlpha = 1; y += 92; }
  const p = cel.pix; if (p && t > p.t && !(p.ate && t > p.ate)) { X.fillStyle = 'rgba(0,0,0,0.9)'; X.fillRect(-264, -534, 528, 1068);
    if (t < p.ok) { texto(p.valor, 0, -140, 'bold 44px Poppins', '#e9edef'); texto(p.para, 0, -80, '30px Poppins', '#8696a0'); X.beginPath(); X.roundRect(-190, 80, 380, 100, 50); X.fillStyle = '#00a884'; X.fill(); texto(p.botao || 'CONFIRMAR PIX', 0, 130, 'bold 36px Poppins', '#fff');
      const d = cl((t - p.t - 1.2) / (p.ok - p.t - 1.2)); elipse(60 + (1 - d) * 120, 150 + (1 - d) * 300, 46, 60, 'rgba(217,160,122,0.95)'); }
    else { const s = sm((t - p.ok) / 0.3); elipse(0, -120, 90 * s, 90 * s, '#00a884'); X.beginPath(); X.moveTo(-40, -120); X.lineTo(-10, -88); X.lineTo(44, -150); X.strokeStyle = '#fff'; X.lineWidth = 16; X.lineCap = 'round'; X.stroke(); texto('Pix enviado', 0, 30, 'bold 44px Poppins', '#e9edef');
      const r = (t - p.ok) * 700; if (r < 700) { X.strokeStyle = `rgba(255,255,255,${1 - r / 700})`; X.lineWidth = 8; X.beginPath(); X.arc(0, 130, r, 0, 7); X.stroke(); } } }
  X.restore();
  X.restore();
  maos(X, W, cel.pele);
}
// mãos de quem segura o celular (cor da pele do personagem; padrão: Dona Cida)
function maos(X, W, pele = '#d9a07a') {
  const L = escuro(pele, 0.35);
  elipse(W / 2 + 300, 1460, 130, 160, pele, L, 5); elipse(W / 2 - 300, 1460, 130, 160, pele, L, 5); elipse(W / 2 - 236, 1250, 44, 74, pele, L, 5);
}
// tela de ligação recebida/em andamento, com SMS de código opcional
function chamada(X, t, c) {
  X.fillStyle = lg(0, -534, 0, 534, [[0, '#14213d'], [1, '#05070d']]); X.fillRect(-264, -534, 528, 1068);
  const atendida = t >= (c.atende ?? 0), pulso = 1 + 0.08 * Math.sin(t * 6);
  for (let r = 0; r < 3 && !atendida; r++) { const k = ((t * 0.9 + r / 3) % 1); X.strokeStyle = `rgba(120,170,255,${0.5 * (1 - k)})`; X.lineWidth = 4; X.beginPath(); X.arc(0, -250, 90 + k * 120, 0, 7); X.stroke(); }
  elipse(0, -250, 90 * (atendida ? 1 : pulso), 90 * (atendida ? 1 : pulso), '#2b4a8a'); texto(c.inicial || 'B', 0, -246, 'bold 80px Poppins', '#e9edef');
  texto(c.nome, 0, -100, 'bold 46px Poppins', '#e9edef'); texto(c.numero || '', 0, -48, '30px Poppins', '#9fb3d1');
  texto(atendida ? `${String(Math.floor((t - c.atende) / 60)).padStart(2, '0')}:${String(Math.floor((t - c.atende) % 60)).padStart(2, '0')}` : 'chamando…', 0, 6, '30px Poppins', '#9fb3d1');
  if (c.verificado) { X.beginPath(); X.roundRect(-150, 40, 300, 50, 25); X.fillStyle = 'rgba(46,160,90,0.25)'; X.fill(); texto('✓ ' + c.verificado, 0, 66, 'bold 24px Poppins', '#7fe0a4'); }
  const bt = (x, cor, s) => { elipse(x, 380, 64, 64, cor); texto(s, x, 382, 'bold 44px Poppins', '#fff'); };
  if (atendida) { bt(-150, 'rgba(255,255,255,0.15)', '♪'); bt(150, '#e5484d', '✕'); }
  else { bt(-150, '#e5484d', '✕'); bt(150, '#30a46c', '✆'); }
  if (c.desliga && t >= c.desliga) { X.fillStyle = 'rgba(0,0,0,0.8)'; X.fillRect(-264, -534, 528, 1068); texto('Chamada encerrada', 0, -20, 'bold 40px Poppins', '#e5484d'); }
  if (c.sms && t >= c.sms.t && !(c.desliga && t >= c.desliga)) { const a = sm(cl((t - c.sms.t) / 0.35)); X.save(); X.translate(0, -560 + 120 * a);
    X.beginPath(); X.roundRect(-244, 0, 488, 150, 26); X.fillStyle = 'rgba(245,245,250,0.97)'; X.fill();
    texto('SMS · ' + c.sms.de, -220, 38, 'bold 24px Poppins', '#111', 'left'); texto(c.sms.l1, -220, 80, '26px Poppins', '#111', 'left'); texto(c.sms.l2, -220, 118, 'bold 26px Poppins', '#c0262d', 'left'); X.restore(); }
}
