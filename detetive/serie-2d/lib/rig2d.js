// Rig 2D compartilhado (v2): esqueleto, membros orgânicos com dobras, mãos com nós dos dedos, cabeça com giro,
// olhos em camadas, sobrancelhas com fios, 9 bocas, marcas de expressão e luz de recorte. A aparência vem da ficha.
import { D, caminho, forma, elipse, traco, capsula, lg, rg, dentro, cor, escuro, claro, cl, lerp, semeado } from './draw.js';

const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const LUZ = [0.6, -0.8]; // direção da luz principal (vem de cima, levemente da direita da tela)

// ---------- membro orgânico: lados em curva (músculo), afinando até a articulação, com dobras de tecido
export function membro(x0, y0, x1, y1, r0, r1, fill, linha, { bojo = 0.12, dobras = 0, brilho = true } = {}) {
  const X = D.X, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const m = 0.38, rm = lerp(r0, r1, m) * (1 + bojo), P = (t, s, r) => [x0 + dx * t + nx * s * r, y0 + dy * t + ny * s * r];
  const [a1x, a1y] = P(0, 1, r0), [b1x, b1y] = P(m, 1, rm), [c1x, c1y] = P(1, 1, r1), [a2x, a2y] = P(0, -1, r0), [b2x, b2y] = P(m, -1, rm * 0.94), [c2x, c2y] = P(1, -1, r1);
  X.beginPath(); X.moveTo(a1x, a1y); X.quadraticCurveTo(b1x, b1y, c1x, c1y); X.arc(x1, y1, r1, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true); X.quadraticCurveTo(b2x, b2y, a2x, a2y); X.arc(x0, y0, r0, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true); X.closePath();
  X.fillStyle = fill; X.fill();
  X.save(); X.clip();
  const lado = Math.sign(nx * LUZ[0] + ny * LUZ[1]) || 1;      // lado que recebe luz
  X.fillStyle = 'rgba(30,10,30,0.22)'; X.beginPath(); X.moveTo(...P(0, -lado, r0 * 1.2)); X.quadraticCurveTo(...P(m, -lado * 0.35, rm), ...P(1, -lado, r1 * 1.2)); X.lineTo(...P(1, -lado * 2, r1)); X.lineTo(...P(0, -lado * 2, r0)); X.fill();
  if (brilho) { X.strokeStyle = 'rgba(255,245,225,0.28)'; X.lineWidth = Math.max(3, r1 * 0.18); X.beginPath(); X.moveTo(...P(0.05, lado * 0.62, r0)); X.quadraticCurveTo(...P(m, lado * 0.62, rm), ...P(0.95, lado * 0.62, r1)); X.stroke(); }
  for (let i = 0; i < dobras; i++) { const t = 0.72 + i * 0.09; X.strokeStyle = 'rgba(0,0,0,0.2)'; X.lineWidth = 4; X.beginPath(); X.moveTo(...P(t, -0.7, lerp(r0, r1, t))); X.quadraticCurveTo(...P(t + 0.05, 0, lerp(r0, r1, t)), ...P(t - 0.02, 0.6, lerp(r0, r1, t))); X.stroke(); }
  X.restore();
  if (linha) { X.strokeStyle = linha; X.lineWidth = 5; X.lineJoin = 'round'; X.beginPath(); X.moveTo(a1x, a1y); X.quadraticCurveTo(b1x, b1y, c1x, c1y); X.moveTo(a2x, a2y); X.quadraticCurveTo(b2x, b2y, c2x, c2y); X.stroke(); }
}
// ---------- mão orgânica: palma em curva, dedos afinando com nó, polegar; gestos
export function mao(gesto, pele, linha, esc = 1) {
  const X = D.X; X.save(); X.scale(esc, esc); const sombra = escuro(pele, 0.22);
  const dedo = (x0, y0, ang, L, r = 10.5, curva = 0) => { const [ax, ay] = rot(0, L * 0.55, ang), [bx, by] = rot(0, L * 0.45, ang + curva);
    membro(x0, y0, x0 + ax, y0 + ay, r, r * 0.92, pele, linha, { bojo: 0.05, brilho: false }); membro(x0 + ax, y0 + ay, x0 + ax + bx, y0 + ay + by, r * 0.92, r * 0.78, pele, linha, { bojo: 0.02, brilho: false });
    traco([[x0 + ax - 4, y0 + ay], [x0 + ax + 4, y0 + ay + 1]], sombra, 3); };
  const palma = (abre = 0) => { forma([[-34, 6], [-40, 30, -38, 52, -26, 62], [0, 70, 26, 66], [40, 54, 42, 28, 34, 4], [10, -6, -14, -6, -34, 6]], pele, linha, 5); dentro([[-34, 6], [-40, 30, -38, 52, -26, 62], [0, 70, 26, 66], [40, 54, 42, 28, 34, 4], [10, -6, -14, -6, -34, 6]], () => { elipse(18, 40, 24, 30, 'rgba(60,20,10,0.12)'); traco([[-20, 46], [0, 38, 20, 46]], 'rgba(80,30,20,0.18)', 3); }); };
  if (gesto === 'punho' || gesto === 'segura') { palma(); [-22, -7, 8, 23].forEach((x, i) => { elipse(x, 64, 11, 12, pele, linha, 4); traco([[x - 6, 60], [x + 6, 60]], sombra, 3); }); forma([[-36, 18], [-56, 34, -46, 58, -22, 56], [-30, 40, -30, 28, -36, 18]], pele, linha, 4); }
  else if (gesto === 'aponta') { palma(); dedo(-8, 64, 0.02, 74, 11); [6, 20].forEach((x, i) => elipse(x, 64, 11, 12, pele, linha, 4)); elipse(32, 58, 10, 11, pele, linha, 4); dedo(-34, 22, 0.8, 38, 11.5, 0.3); }
  else if (gesto === 'aberta' || gesto === 'explica') { const ab = gesto === 'explica' ? 0.22 : 0.14; palma(); [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => dedo(k * 15, 62, k * ab, [48, 58, 56, 44][i], 10.5, -0.12)); dedo(-36, 20, 1.0 + ab, 42, 11.5, 0.25); }
  else if (gesto === 'conta') { palma(); dedo(-22, 62, -0.08, 52, 10.5); dedo(-7, 62, 0.02, 60, 10.5); [8, 23].forEach(x => elipse(x, 64, 11, 12, pele, linha, 4)); dedo(-36, 22, 0.6, 36, 11.5, 0.3); }
  else { palma(); [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => dedo(k * 14, 62, k * 0.05, [34, 40, 38, 30][i], 10, 0.45)); dedo(-35, 22, 0.55, 34, 11, 0.4); }   // relaxada
  X.restore();
}
// ---------- olho: branco com sombra da pálpebra, íris em camadas, brilhos, pálpebras com espessura, dobra e olheira
export function olho(x, y, r, st, lado, f) {
  const X = D.X; X.save(); X.translate(x, y); X.scale(f.esc || 1, 1);
  const w = r * 1.12, h = r * (f.altOlho || 0.95), ab = cl(st.palp, 0, 1.25), bc = st.bochecha || 0;
  const amend = [[-w, 2], [-w * 0.55, -h * 1.08, w * 0.62, -h * 1.02, w, 0], [w * 0.6, h * 0.9, -w * 0.58, h * 0.95, -w, 2]];
  forma(amend, '#fbf5ec');
  const ix = st.olhX * r * 0.5, iy = st.olhY * r * 0.35 + 2, ir = r * 0.6, pup = r * 0.28 * (1 + 0.18 * (st.medo || 0));
  dentro(amend, () => {
    elipse(ix, iy, ir, ir * 1.04, rg(ix, iy, ir * 0.2, ir, [[0, claro(f.olho, 0.35)], [0.55, f.olho], [0.92, escuro(f.olho, 0.35)], [1, escuro(f.olho, 0.6)]]));
    X.strokeStyle = 'rgba(255,240,210,0.18)'; X.lineWidth = 2; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; X.beginPath(); X.moveTo(ix + Math.cos(a) * pup * 1.2, iy + Math.sin(a) * pup * 1.2); X.lineTo(ix + Math.cos(a) * ir * 0.85, iy + Math.sin(a) * ir * 0.85); X.stroke(); }
    elipse(ix, iy, pup, pup * 1.05, '#0d0705');
    elipse(ix - r * 0.24, iy - r * 0.26, r * 0.18, r * 0.15, 'rgba(255,255,255,0.96)', null, 0, -0.4); elipse(ix + r * 0.22, iy + r * 0.2, r * 0.07, r * 0.07, 'rgba(255,255,255,0.75)');
    elipse(0, -h * 0.95, w * 1.15, h * 0.55, 'rgba(70,30,20,0.22)');
    const topo = -h * 1.12 + (1 - Math.min(1, ab)) * h * 2.15 + st.olhY * h * 0.25, inc = lado * st.ang * h * 0.3;
    forma([[-w - 8, -h * 2.2], [w + 8, -h * 2.2], [w + 8, topo + inc], [w * 0.4, topo - h * 0.14, -w * 0.4, topo - h * 0.14, -w - 8, topo - inc]], st.pele);
    const base = h * 0.98 - (st.aperto + bc * 0.6) * h * 0.6;
    forma([[-w - 8, h * 2.2], [w + 8, h * 2.2], [w + 8, base], [w * 0.3, base - h * 0.18, -w * 0.3, base - h * 0.18, -w - 8, base]], st.pele);
  });
  const topo = Math.max(-h * 1.08, -h * 1.12 + (1 - Math.min(1, ab)) * h * 2.15 + st.olhY * h * 0.25);
  traco([[-w * 1.08, 3], [-w * 0.4, topo * 1.12, w * 0.45, topo * 1.12 + lado * st.ang * 2, w * 1.08, 1 + lado * st.ang * 4]], f.cilio || '#24140c', r * 0.18);   // linha dos cílios
  traco([[-w * 0.8, topo - r * 0.42 - (1 - Math.min(1, ab)) * r * 0.1], [0, topo - r * 0.62, w * 0.85, topo - r * 0.4]], 'rgba(90,40,25,0.32)', r * 0.08);          // dobra da pálpebra
  traco([[-w * 0.6, h * 1.08 + bc * 4], [0, h * 1.28 + bc * 6, w * 0.6, h * 1.06 + bc * 4]], 'rgba(90,40,25,0.22)', r * 0.07);                                    // olheira / bochecha
  if (f.cilios) for (let i = 0; i < 3; i++) { const u = 0.5 + i * 0.22; traco([[lado * w * u, topo * (1 - u * 0.45)], [lado * w * (u + 0.2), topo * (1 - u * 0.45) - r * 0.28]], '#24140c', r * 0.08); }
  if (f.rugasOlho) traco([[lado * w * 1.15, -2], [lado * w * 1.4, -8]], 'rgba(90,40,25,0.25)', 3), traco([[lado * w * 1.15, 8], [lado * w * 1.4, 12]], 'rgba(90,40,25,0.22)', 3);
  X.restore();
}
// ---------- sobrancelha com fios (cabeça grossa, cauda fina), parte interna independente
export function sobrancelha(x, y, w, st, lado, f) {
  const X = D.X, ini = (st.sobrIn || 0) * w * 0.35, sobe = st.sobr * w * 0.5 + (lado < 0 ? (st.sobrL || 0) * w * 0.4 : 0);
  X.save(); X.translate(x, y - sobe); X.rotate(-lado * st.ang * 0.3);
  const g = f.gross, base = [[-w * lado, 10 - ini], [-w * 0.3 * lado, -g * 0.9 - ini * 0.5, w * 0.55 * lado, -g * 0.85, w * 1.02 * lado, 4], [w * 0.5 * lado, g * 0.05, -w * 0.4 * lado, g * 0.2 - ini * 0.3, -w * lado, 10 - ini]];
  forma(base, f.corSobr); dentro(base, () => { const r = semeado(3); for (let i = 0; i < 16; i++) { const u = i / 16; traco([[(-w + u * 2 * w) * lado, 8 - u * 6], [(-w + u * 2 * w + 10) * lado, -g * 0.6]], 'rgba(255,255,255,0.1)', 2); } });
  X.restore();
}
// ---------- bocas (lip sync): A, E, I, O, U, M (b/m/p), F (f/v), L (l/n/t/d), descanso
const BOCAS = { A: [1.0, 1.0], E: [0.5, 1.22], I: [0.32, 1.3], O: [0.78, 0.62], U: [0.45, 0.5], M: [0, 0.95], F: [0.2, 1.05], L: [0.42, 1.0], '-': [0, 1] };
export function boca(x, y, w, st, f) {
  const X = D.X, b1 = BOCAS[st.forma || '-'], b2 = BOCAS[st.formaB || st.forma || '-'], mx = st.mixB || 0, abB = lerp(b1[0], b2[0], mx), lgB = lerp(b1[1], b2[1], mx), ab = abB * st.aberto, k = cl(st.aberto * 1.5);
  const ww = w * lerp(1, lgB, k) * (1 + 0.12 * Math.max(0, st.sorriso)), sor = st.sorriso, as = st.assim || 0;
  const cyL = -sor * w * 0.3 + as * w * 0.15, cyR = -sor * w * 0.3 - as * w * 0.2, ah = ab * w * 0.95;
  X.save(); X.translate(x, y);
  // sulco nasolabial e covinhas acompanham o sorriso
  if (sor > 0.25) { traco([[-ww - 18, cyL - 30], [-ww - 30, cyL - 6, -ww - 12, cyL + 10]], escuro(f.pele, 0.3), 4); traco([[ww + 18, cyR - 30], [ww + 30, cyR - 6, ww + 12, cyR + 10]], escuro(f.pele, 0.3), 4); }
  if (sor < -0.3) { traco([[-ww - 4, cyL + 4], [-ww - 12, cyL + 18]], escuro(f.pele, 0.28), 4); traco([[ww + 4, cyR + 4], [ww + 12, cyR + 18]], escuro(f.pele, 0.28), 4); }
  const labioS = escuro(f.labio, 0.1), labioI = claro(f.labio, 0.08);
  if (ah > 4) {
    const fora = [[-ww, cyL], [-ww * 0.45, -w * 0.14, -ww * 0.12, -w * 0.08, 0, -w * 0.06], [ww * 0.12, -w * 0.08, ww * 0.45, -w * 0.14, ww, cyR], [ww * 0.6, ah + (cyR) * 0.2, -ww * 0.6, ah + cyL * 0.2, -ww, cyL]];
    forma(fora, '#3e1010');
    dentro(fora, () => { elipse(0, -w * 0.08, ww * 0.74, w * 0.2, '#fbf6ec'); traco([[-ww * 0.5, w * 0.1], [ww * 0.5, w * 0.1]], 'rgba(0,0,0,0.12)', 3);
      if (st.forma === 'F') elipse(0, w * 0.18, ww * 0.6, w * 0.12, labioI);
      elipse(0, ah + w * (st.forma === 'L' ? -0.05 : 0.12), ww * 0.52, w * 0.3, '#c24e5a'); elipse(0, ah + w * 0.3, ww * 0.6, w * 0.16, 'rgba(255,255,255,0.15)'); });
    // lábio superior com arco do cupido e inferior mais cheio
    forma([[-ww, cyL], [-ww * 0.45, -w * 0.2, -ww * 0.1, -w * 0.22, 0, -w * 0.12], [ww * 0.1, -w * 0.22, ww * 0.45, -w * 0.2, ww, cyR], [ww * 0.45, -w * 0.12, -ww * 0.45, -w * 0.12, -ww, cyL]], labioS);
    forma([[-ww * 0.9, cyL + 4], [-ww * 0.5, ah + w * 0.28, ww * 0.5, ah + w * 0.28, ww * 0.9, cyR + 4], [ww * 0.5, ah + w * 0.06, -ww * 0.5, ah + w * 0.06, -ww * 0.9, cyL + 4]], labioI);
    traco([[-ww, cyL], [-ww * 0.5, -w * 0.12, ww * 0.5, -w * 0.12, ww, cyR]], escuro(f.labio, 0.45), 3);
  } else {
    const fechar = st.forma === 'M' ? 1.08 : 1;
    forma([[-ww, cyL], [-ww * 0.45, -w * 0.16, -ww * 0.1, -w * 0.2, 0, -w * 0.1], [ww * 0.1, -w * 0.2, ww * 0.45, -w * 0.16, ww, cyR], [ww * 0.4, w * 0.04 - sor * w * 0.12, -ww * 0.4, w * 0.04 - sor * w * 0.12, -ww, cyL]], labioS);
    forma([[-ww * 0.92, cyL + 2], [-ww * 0.4, w * 0.04 - sor * w * 0.12, ww * 0.4, w * 0.04 - sor * w * 0.12, ww * 0.92, cyR + 2], [ww * 0.5, w * 0.24 * fechar - sor * w * 0.08, -ww * 0.5, w * 0.24 * fechar - sor * w * 0.08, -ww * 0.92, cyL + 2]], labioI);
    traco([[-ww, cyL], [-ww * 0.4, w * 0.04 - sor * w * 0.12, ww * 0.4, w * 0.04 - sor * w * 0.12, ww, cyR]], escuro(f.labio, 0.5), 4);
  }
  elipse(-ww * 0.2, w * 0.2 + ah, ww * 0.25, w * 0.05, 'rgba(255,255,255,0.22)');   // brilho do lábio inferior
  traco([[-ww * 0.3, ah + w * 0.42], [0, ah + w * 0.5, ww * 0.3, ah + w * 0.42]], 'rgba(90,40,30,0.2)', w * 0.09);   // sombra do queixo
  X.restore();
}
// ---------- personagem completo
export function desenharPersonagem(f, p, st, t) {
  const X = D.X, s = p.escala || 1; X.save(); X.translate(p.x, p.y); X.scale(s * (p.espelho ? -1 : 1), s);
  const L = escuro(f.pele, 0.45), lw = 5;
  if (!p.semSombra) { elipse(0, 4, 240 * (f.largura || 1), 36, 'rgba(10,5,15,0.28)'); elipse(0, 4, 150 * (f.largura || 1), 20, 'rgba(10,5,15,0.25)'); }
  const sentado = p.sentado, qY = -(f.perna * 2) + (p.quadrilY || 0) + (sentado ? f.perna * 0.95 : 0);
  if (!p.semPernas) [[-1, 'L'], [1, 'R']].forEach(([lado, n]) => {
    const hx = lado * 70 * (f.largura || 1), lev = p['levanta' + n] || 0, a1 = (p['abre' + n] || 0.03) * -lado, a2 = a1 * 0.5;
    const kl = sentado ? f.perna * 0.3 : f.perna * (1 - 0.45 * lev); const [kx, ky] = rot(0, kl, a1), [fx, fy] = rot(0, f.perna, a2);
    const k = [hx + kx, qY + ky], pe = [k[0] + fx, k[1] + fy];
    membro(hx, qY, k[0], k[1], 64, 50, f.corPerna, escuro(f.corPerna, 0.45), { bojo: 0.08, dobras: f.pernaDobras ? 2 : 0 });
    membro(k[0], k[1], pe[0], pe[1], 50, 38, f.corCanela || f.corPerna, escuro(f.corCanela || f.corPerna, 0.45), { bojo: 0.1 });
    const sp = [[pe[0] - 46, pe[1] - 22], [pe[0] - 54, pe[1] + 18, pe[0] + 40, pe[1] + 26, pe[0] + 66, pe[1] + 4], [pe[0] + 52, pe[1] - 26, pe[0] - 20, pe[1] - 38, pe[0] - 46, pe[1] - 22]];
    forma(sp, lg(0, pe[1] - 38, 0, pe[1] + 26, [[0, claro(f.corSapato, 0.12)], [1, escuro(f.corSapato, 0.25)]]), escuro(f.corSapato, 0.55), lw); elipse(pe[0] + 18, pe[1] - 18, 22, 7, 'rgba(255,255,255,0.3)');
  });
  X.save(); X.translate(0, qY); X.rotate(p.tronco || 0);
  const T = f.tronco, ombroY = -T, oX = f.ombros, ombro = { L: [-oX, ombroY + 34], R: [oX, ombroY + 34] };
  const braco = n => { const lado = n === 'L' ? -1 : 1, [ox, oy] = ombro[n], a1 = (p['ombro' + n] ?? 0.12) * -lado, a2 = a1 + (p['cotovelo' + n] ?? 0.2) * lado;
    const [ex, ey] = rot(0, f.braco, a1), [wx, wy] = rot(0, f.antebraco, a2), c = [ox + ex, oy + ey], w = [c[0] + wx, c[1] + wy];
    membro(ox, oy, c[0], c[1], 48, 40, f.corManga, escuro(f.corManga, 0.45), { bojo: 0.14, dobras: 0 });
    membro(c[0], c[1], w[0], w[1], 41, 31, f.corAntebraco || f.corManga, escuro(f.corAntebraco || f.corManga, 0.45), { bojo: 0.16, dobras: Math.abs(p['cotovelo' + n] || 0) > 1 ? 2 : 1 });
    if (f.punho) { const [px, py] = rot(0, f.antebraco * 0.8, a2); membro(c[0] + px, c[1] + py, w[0], w[1], 30, 28, f.pele, L, { bojo: 0.02, brilho: false }); }
    X.save(); X.translate(w[0], w[1]); X.rotate(a2); X.scale(lado < 0 ? 1 : -1, 1); mao(p['mao' + n] || 'relaxada', f.pele, L, 0.95); if (p['objeto' + n]) p['objeto' + n](X); X.restore(); return w; };
  f.desenharTronco(X, st, p, { T, oX });
  // pescoço com sombra do queixo e tendões
  X.save(); X.translate(0, ombroY); X.rotate(p.pescoco || 0);
  const pw = f.pescoco, pesc = [[-pw, 34], [-pw * 0.92, -40, -pw * 0.86, -80], [pw * 0.86, -80], [pw * 0.92, -40, pw, 34]];
  forma(pesc, escuro(f.pele, 0.12), L, lw); dentro(pesc, () => { elipse(0, -78, pw * 1.3, 46, 'rgba(60,20,10,0.35)'); traco([[-pw * 0.5, -40], [-pw * 0.25, 20]], 'rgba(60,20,10,0.15)', 5); traco([[pw * 0.5, -40], [pw * 0.25, 20]], 'rgba(60,20,10,0.15)', 5); });
  X.translate(0, -70); X.rotate((p.cabeca || 0) + (st.inclina || 0)); X.translate(0, -f.cabeca.h * 0.92);
  desenharCabeca(f, st, p, t);
  X.restore();
  braco('L'); braco('R');
  if (f.desenharFrente) f.desenharFrente(X, st, p, { T, oX });
  X.restore(); X.restore();
}
export function desenharCabeca(f, st, p, t) {
  const X = D.X, C = f.cabeca, vira = cl(p.vira || 0, -0.42, 0.42), L = escuro(f.pele, 0.45); st.pele = f.pele;
  const lag = cl(p.lagCabelo || 0, -0.08, 0.08), comAtraso = (fn, k = 1) => { X.save(); X.translate(0, -C.h * 0.6); X.rotate(-lag * k); X.translate(0, C.h * 0.6); fn(); X.restore(); };
  if (f.cabeloTras) comAtraso(() => f.cabeloTras(X, st, vira), 1.4);
  [-1, 1].forEach(l => { const ex = l * C.w * 0.98 + vira * 18, ey = C.orelhaY || 10; forma([[ex, ey - 46], [ex + l * 38, ey - 40, ex + l * 40, ey + 30, ex + l * 6, ey + 46], [ex - l * 14, ey + 20, ex - l * 10, ey - 30, ex, ey - 46]], escuro(f.pele, 0.08), L, 5);
    traco([[ex + l * 6, ey - 26], [ex + l * 24, ey - 10, ex + l * 12, ey + 22]], escuro(f.pele, 0.3), 5); });
  const w = C.w, h = C.h, mj = C.mandibula, qx = C.queixo + (st.aberto || 0) * 0.07, bo = C.bochecha || 1;
  const rosto = [[-w, -h * 0.25], [-w * 1.03 * bo, h * 0.42, -w * mj, h * 0.96, 0, h * qx], [w * mj, h * 0.96, w * 1.03 * bo, h * 0.42, w, -h * 0.25], [w * 0.98, -h * 1.04, -w * 0.98, -h * 1.04, -w, -h * 0.25]];
  forma(rosto, lg(-w, -h, w * 0.8, h, [[0, claro(f.pele, 0.14)], [0.6, f.pele], [1, escuro(f.pele, 0.1)]]));
  dentro(rosto, () => {
    elipse(w * 0.95 - vira * 60, h * 0.15, w * 0.55, h * 1.15, 'rgba(100,40,25,0.17)');          // lado na sombra
    elipse(-w * 0.5, -h * 0.55, w * 0.5, h * 0.3, 'rgba(255,240,220,0.2)');                      // brilho da testa
    elipse(vira * 30, h * 1.0, w * 0.7, h * 0.25, 'rgba(100,40,25,0.16)');                       // sombra sob o queixo
    const bc = st.bochecha || 0; [-1, 1].forEach(l => elipse(l * w * 0.55 + vira * 30, h * (0.4 - bc * 0.06), w * 0.26, h * 0.13, `rgba(${C.blush ? '240,100,110' : '200,90,70'},${C.blush ? 0.3 : 0.12 + bc * 0.1})`));
    if ((st.testa || 0) > 0.05) for (let i = 0; i < 3; i++) traco([[-w * 0.45, -h * (0.55 + i * 0.1)], [0, -h * (0.6 + i * 0.1) - st.testa * 6, w * 0.45, -h * (0.55 + i * 0.1)]], `rgba(90,40,25,${0.22 * st.testa})`, 4);
    if ((st.franze || 0) > 0.05) { traco([[-w * 0.12, -h * 0.05], [-w * 0.04, h * 0.05]], `rgba(90,40,25,${0.4 * st.franze})`, 4); traco([[w * 0.12, -h * 0.05], [w * 0.04, h * 0.05]], `rgba(90,40,25,${0.4 * st.franze})`, 4); }
    if (f.rugas) f.rugas(X, st, vira);
    if (f.barba) f.barba(X, st, vira);
  });
  forma(rosto, null, L, 6);
  // luz de recorte na borda do lado iluminado
  X.save(); caminho(rosto); X.clip(); X.strokeStyle = 'rgba(255,236,200,0.35)'; X.lineWidth = 14; X.beginPath(); X.moveTo(w * 0.4, -h * 0.98); X.bezierCurveTo(w * 0.95, -h * 0.85, w * 1.05, h * 0.1, w * 0.7, h * 0.75); X.stroke(); X.restore();
  if (f.cabeloMeio) comAtraso(() => f.cabeloMeio(X, st, vira), 0.5);
  const ox = C.olhoX, oy = C.olhoY, dv = vira * w * 0.22;
  sobrancelha(-ox + dv, oy - C.olhoR * 2.1, C.olhoR * 1.45, st, -1, f); sobrancelha(ox + dv, oy - C.olhoR * 2.1, C.olhoR * 1.45, st, 1, f);
  olho(-ox + dv, oy, C.olhoR, st, -1, { ...f, esc: 1 - Math.max(0, vira) * 0.25 }); olho(ox + dv, oy, C.olhoR, st, 1, { ...f, esc: 1 + Math.min(0, vira) * 0.25 });
  f.nariz(X, dv * 1.3, C, L, st);
  boca(dv * 1.1, C.bocaY + (st.aberto || 0) * 6, C.bocaW, st, f);
  if (f.cabeloFrente) comAtraso(() => f.cabeloFrente(X, st, vira), 1.0);
  if (f.acessorios) f.acessorios(X, st, vira, dv);
}
