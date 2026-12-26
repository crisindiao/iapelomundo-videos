// Rig 2D compartilhado: esqueleto (quadril, tronco, pescoço, cabeça, ombros, cotovelos, punhos, coxas, joelhos),
// rosto articulado (olhos, pálpebras, sobrancelhas, bocas por sílaba) e mãos com gestos. A aparência vem da ficha do personagem.
import { D, forma, elipse, traco, capsula, lg, rg, dentro, cor, escuro, claro, cl, lerp } from './draw.js';

const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
// ---------- partes do rosto
export function olho(x, y, r, st, lado, f) {
  const X = D.X; X.save(); X.translate(x, y); X.scale(f.esc || 1, 1);
  const w = r * 1.12, h = r * (f.altOlho || 0.95), ab = cl(st.palp, 0, 1.25);
  const amend = [[-w, 0], [-w * 0.6, -h * 1.05, w * 0.6, -h * 1.05, w, 0], [w * 0.6, h * 0.92, -w * 0.6, h * 0.92, -w, 0]];
  forma(amend, '#fbf6ee');
  dentro(amend, () => {
    const ix = st.olhX * r * 0.5, iy = st.olhY * r * 0.35 + 2;
    elipse(ix, iy, r * 0.6, r * 0.64, f.olho); elipse(ix, iy, r * 0.6, r * 0.64, rg(ix, iy - r * 0.15, r * 0.1, r * 0.66, [[0, 'rgba(255,255,255,0.12)'], [0.75, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']]));
    elipse(ix, iy, r * 0.29 * (1 + 0.15 * (st.medo || 0)), r * 0.31 * (1 + 0.15 * (st.medo || 0)), '#120a06');
    elipse(ix - r * 0.22, iy - r * 0.24, r * 0.17, r * 0.17, 'rgba(255,255,255,0.95)'); elipse(ix + r * 0.2, iy + r * 0.2, r * 0.07, r * 0.07, 'rgba(255,255,255,0.7)');
    elipse(0, -h * 0.9, w * 1.1, h * 0.5, 'rgba(90,40,30,0.18)');                       // sombra da pálpebra sobre o olho
    const topo = -h * 1.1 + (1 - Math.min(1, ab)) * h * 2.1, inc = lado * st.ang * h * 0.3;   // pálpebra superior (emoção + piscar)
    forma([[-w - 6, -h * 2], [w + 6, -h * 2], [w + 6, topo + inc], [w * 0.4, topo - h * 0.12, -w * 0.4, topo - h * 0.12, -w - 6, topo - inc]], st.pele);
    const base = h * 0.95 - st.aperto * h * 0.55;
    forma([[-w - 6, h * 2], [w + 6, h * 2], [w + 6, base], [w * 0.3, base - h * 0.15, -w * 0.3, base - h * 0.15, -w - 6, base]], st.pele);
  });
  const yt = Math.max(-h * 1.05, -h * 1.1 + (1 - Math.min(1, ab)) * h * 2.1) * 0.95;
  traco([[-w * 1.05, 2], [0, yt * 1.18, w * 1.05, 2 + lado * st.ang * 3]], f.cilio || '#2a1810', r * 0.17);
  if (f.cilios) for (let i = 0; i < 3; i++) { const u = 0.55 + i * 0.2; traco([[lado * w * u, yt * (1 - u * 0.5)], [lado * w * (u + 0.18), yt * (1 - u * 0.5) - r * 0.25]], '#2a1810', r * 0.08); }
  X.restore();
}
export function sobrancelha(x, y, w, st, lado, f) {
  const X = D.X; X.save(); X.translate(x, y - st.sobr * w * 0.5 - (lado < 0 ? (st.sobrL || 0) * w * 0.4 : 0)); X.rotate(-lado * st.ang * 0.3);
  forma([[-w * lado * 1.0, 8], [-w * 0.2 * lado, -f.gross * 0.9, w * 0.6 * lado, -f.gross * 0.8, w * lado, 2], [w * 0.5 * lado, f.gross * 0.2, -w * 0.3 * lado, f.gross * 0.1, -w * lado * 1.0, 8]], f.corSobr);
  X.restore();
}
// formas de boca: M (fechada), A (aberta), E (larga), O (redonda), U (bico), descanso (sorriso conforme emoção)
const BOCAS = { M: [0.0, 1.0], A: [1.0, 1.0], E: [0.45, 1.25], O: [0.75, 0.62], U: [0.4, 0.5], '-': [0, 1] };
export function boca(x, y, w, st, f) {
  const X = D.X; const [abB, lgB] = BOCAS[st.forma || '-'], ab = abB * st.aberto, ww = w * lerp(1, lgB, cl(st.aberto * 1.5)) * (1 + 0.1 * st.sorriso), cy = -st.sorriso * w * 0.28, ah = ab * w * 0.95;
  X.save(); X.translate(x, y);
  if (ah > 4) {
    const fora = [[-ww, cy], [-ww * 0.5, -w * 0.12, ww * 0.5, -w * 0.12, ww, cy], [ww * 0.62, ah + cy * 0.2, -ww * 0.62, ah + cy * 0.2, -ww, cy]];
    forma(fora, '#4a1414');
    dentro(fora, () => { elipse(0, -w * 0.06, ww * 0.72, w * 0.2, '#fbf6ec'); elipse(0, ah + w * 0.1, ww * 0.55, w * 0.32, '#c4505c'); });
    forma(fora, null, f.labio, w * 0.13);
  } else {
    traco([[-ww, cy], [-ww * 0.4, w * 0.05 - st.sorriso * w * 0.1, ww * 0.4, w * 0.05 - st.sorriso * w * 0.1, ww, cy]], f.labio, w * 0.14);
    if (st.sorriso > 0.3) { traco([[-ww - 6, cy - 4], [-ww - 14, cy + 6]], escuro(f.pele, 0.35), 5); traco([[ww + 6, cy - 4], [ww + 14, cy + 6]], escuro(f.pele, 0.35), 5); }
  }
  traco([[-ww * 0.35, ah + w * 0.3], [0, ah + w * 0.42, ww * 0.35, ah + w * 0.3]], 'rgba(120,50,40,0.28)', w * 0.12);   // lábio inferior (luz)
  X.restore();
}
// ---------- mãos com gestos (desenhadas no punho, apontando na direção do antebraço)
export function mao(gesto, cor_, linha, esc = 1) {
  const X = D.X; X.save(); X.scale(esc, esc);
  const dedo = (x0, y0, ang, L, r = 11) => { const [dx, dy] = rot(0, L, ang); capsula(x0, y0, x0 + dx, y0 + dy, r, r * 0.85, cor_, linha, 4); };
  if (gesto === 'punho' || gesto === 'segura') { elipse(0, 30, 40, 38, cor_, linha, 4); for (let i = 0; i < 4; i++) traco([[-26 + i * 17, 54], [-24 + i * 17, 44]], escuro(cor_, 0.3), 4); if (gesto === 'segura') elipse(-30, 20, 14, 22, cor_, linha, 4); }
  else if (gesto === 'aponta') { elipse(0, 28, 36, 34, cor_, linha, 4); dedo(-4, 50, 0, 70, 11); dedo(30, 20, -0.9, 34, 11); }
  else if (gesto === 'aberta' || gesto === 'acena') { const ab = gesto === 'acena' ? 0.28 : 0.16; [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => dedo(k * 14, 52, k * ab, [52, 62, 60, 50][i], 11)); elipse(0, 28, 40, 38, cor_, linha, 4); dedo(-36, 22, 0.9, 40, 12); }
  else { elipse(0, 30, 38, 40, cor_, linha, 4); [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => dedo(k * 13, 58, k * 0.06, [36, 42, 40, 32][i], 10)); dedo(-34, 24, 0.5, 34, 11); }  // relaxada
  X.restore();
}
// ---------- personagem completo
export function desenharPersonagem(f, p, st, t) {
  const X = D.X, s = p.escala || 1; X.save(); X.translate(p.x, p.y); X.scale(s * (p.espelho ? -1 : 1), s);
  const L = escuro(f.pele, 0.45), lw = 6;
  // sombra no chão
  if (!p.semSombra) elipse(0, 4, 230 * (f.largura || 1), 34, 'rgba(0,0,0,0.25)');
  const sentado = p.sentado, qY = -(f.perna * 2) + (p.quadrilY || 0) + (sentado ? f.perna * 0.95 : 0);
  // pernas
  if (!p.semPernas) [[-1, 'L'], [1, 'R']].forEach(([lado, n]) => {
    const hx = lado * 70 * (f.largura || 1), lev = p['levanta' + n] || 0, a1 = (p['abre' + n] || 0.03) * -lado, a2 = a1 * 0.5;
    const kl = sentado ? f.perna * 0.3 : f.perna * (1 - 0.45 * lev); const [kx, ky] = rot(0, kl, a1), [fx, fy] = rot(0, f.perna, a2);
    const k = [hx + kx, qY + ky], pe = [k[0] + fx, k[1] + fy];
    capsula(hx, qY, k[0], k[1], 62, 50, f.corPerna, escuro(f.corPerna, 0.4), lw); capsula(k[0], k[1], pe[0], pe[1], 50, 40, f.corCanela || f.corPerna, escuro(f.corCanela || f.corPerna, 0.4), lw);
    forma([[pe[0] - 48, pe[1] - 20], [pe[0] - 50, pe[1] + 18, pe[0] + 40 * lado * 0 + 70, pe[1] + 22, pe[0] + 62, pe[1] + 2], [pe[0] + 40, pe[1] - 30, pe[0] - 30, pe[1] - 36, pe[0] - 48, pe[1] - 20]], f.corSapato, escuro(f.corSapato, 0.5), lw);
  });
  // tronco (inclinação a partir do quadril)
  X.save(); X.translate(0, qY); X.rotate(p.tronco || 0);
  const T = f.tronco, ombroY = -T, oX = f.ombros;
  const ombro = { L: [-oX, ombroY + 30], R: [oX, ombroY + 30] };
  const braco = n => { const lado = n === 'L' ? -1 : 1, [ox, oy] = ombro[n], a1 = (p['ombro' + n] ?? 0.12) * -lado, a2 = a1 + (p['cotovelo' + n] ?? 0.2) * lado;
    const [ex, ey] = rot(0, f.braco, a1), [wx, wy] = rot(0, f.antebraco, a2); const c = [ox + ex, oy + ey], w = [c[0] + wx, c[1] + wy];
    capsula(ox, oy, c[0], c[1], 46, 40, f.corManga, escuro(f.corManga, 0.4), lw); capsula(c[0], c[1], w[0], w[1], 40, 32, f.corAntebraco || f.corManga, escuro(f.corAntebraco || f.corManga, 0.4), lw);
    if (f.punho) { const [px, py] = rot(0, f.antebraco * 0.8, a2); capsula(c[0] + px, c[1] + py, w[0], w[1], 31, 29, f.pele, L, lw); }
    X.save(); X.translate(w[0], w[1]); X.rotate(a2); X.scale(lado < 0 ? 1 : -1, 1); mao(p['mao' + n] || 'relaxada', f.pele, L, 0.95);
    if (p['objeto' + n]) p['objeto' + n](X); X.restore(); return w; };
  // braço de trás (quando gesticula para dentro fica atrás) — simples: desenha ambos após o tronco, exceto se "bracoAtras"
  f.desenharTronco(X, st, p, { T, oX });
  // pescoço e cabeça
  X.save(); X.translate(0, ombroY); X.rotate(p.pescoco || 0);
  forma([[-f.pescoco, 30], [-f.pescoco * 0.9, -70], [f.pescoco * 0.9, -70], [f.pescoco, 30]], escuro(f.pele, 0.18), L, lw);
  X.translate(0, -70); X.rotate(p.cabeca || 0); X.translate(0, -f.cabeca.h * 0.92);
  desenharCabeca(f, st, p, t);
  X.restore();
  const wL = braco('L'), wR = braco('R');
  if (f.desenharFrente) f.desenharFrente(X, st, p, { T, oX });
  X.restore(); X.restore();
  return { wL, wR };
}
export function desenharCabeca(f, st, p, t) {
  const X = D.X, C = f.cabeca, vira = p.vira || 0, L = escuro(f.pele, 0.45); st.pele = f.pele;
  if (f.cabeloTras) f.cabeloTras(X, st, vira);
  // orelhas
  elipse(-C.w * 0.98 + vira * 18, C.orelhaY || 10, 30, 46, escuro(f.pele, 0.12), L, 5); elipse(C.w * 0.98 + vira * 18, C.orelhaY || 10, 30, 46, escuro(f.pele, 0.12), L, 5);
  // forma do rosto (parâmetros: largura, altura, mandíbula, queixo, bochechas)
  const w = C.w, h = C.h, mj = C.mandibula, qx = C.queixo;
  const rosto = [[-w, -h * 0.25], [-w * 1.02, h * 0.45, -w * mj, h * 0.95, 0, h * qx], [w * mj, h * 0.95, w * 1.02, h * 0.45, w, -h * 0.25], [w * 0.95, -h * 1.02, -w * 0.95, -h * 1.02, -w, -h * 0.25]];
  forma(rosto, lg(-w, -h, w, h, [[0, claro(f.pele, 0.12)], [1, escuro(f.pele, 0.08)]]), L, 6);
  dentro(rosto, () => {
    elipse(w * 0.9 - vira * 60, h * 0.1, w * 0.55, h * 1.1, 'rgba(110,50,30,0.16)');           // sombra lateral (luz vem da esquerda)
    elipse(-w * 0.55, -h * 0.55, w * 0.5, h * 0.3, 'rgba(255,240,220,0.18)');                   // brilho da testa
    if (C.blush) { elipse(-w * 0.56 + vira * 30, h * 0.38, w * 0.26, h * 0.15, 'rgba(240,100,110,0.28)'); elipse(w * 0.56 + vira * 30, h * 0.38, w * 0.26, h * 0.15, 'rgba(240,100,110,0.28)'); }
    if (f.barba) f.barba(X, st, vira);
  });
  if (f.cabeloMeio) f.cabeloMeio(X, st, vira);
  // olhos, sobrancelhas, nariz, boca (deslocam com o giro da cabeça)
  const ox = C.olhoX, oy = C.olhoY, dv = vira * w * 0.22;
  sobrancelha(-ox + dv, oy - C.olhoR * 2.1, C.olhoR * 1.45, st, -1, f); sobrancelha(ox + dv, oy - C.olhoR * 2.1, C.olhoR * 1.45, st, 1, f);
  const ef = { ...f, esc: 1 - Math.max(0, vira) * 0.25 }, ed = { ...f, esc: 1 + Math.min(0, vira) * 0.25 };
  olho(-ox + dv, oy, C.olhoR, st, -1, ef); olho(ox + dv, oy, C.olhoR, st, 1, ed);
  f.nariz(X, dv * 1.3, C, L);
  boca(dv * 1.1, C.bocaY, C.bocaW, st, f);
  if (f.cabeloFrente) f.cabeloFrente(X, st, vira);
  if (f.acessorios) f.acessorios(X, st, vira, dv);
}
