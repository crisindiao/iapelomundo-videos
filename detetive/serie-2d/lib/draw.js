// Primitivas de desenho 2D (canvas): caminhos com contorno, gradientes, sombras suaves, cápsulas de membros.
export const D = {};
let X = null; export const usar = ctx => { X = ctx; D.X = ctx; };
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const rn = (t, f, s = 0) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.3 + Math.sin(t * f * 5.1 + s) * 0.1;
// cor: mistura/escurece (hex -> rgb)
export function cor(h, k = 0, alvo = '#000000') {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const a = p(h), b = p(alvo);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
}
export const escuro = (h, k = 0.25) => cor(h, k, '#1a0e14'); export const claro = (h, k = 0.25) => cor(h, k, '#fff6e8');
// caminho: pontos [x,y] / [cx,cy,x,y] (quadrática) / [c1x,c1y,c2x,c2y,x,y] (bézier)
export function caminho(pts, fechar = true) { X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 6) X.bezierCurveTo(...p); else if (p.length === 4) X.quadraticCurveTo(...p); else X.lineTo(p[0], p[1]); } if (fechar) X.closePath(); }
export function forma(pts, fill, linha = null, lw = 6) { caminho(pts); if (fill) { X.fillStyle = fill; X.fill(); } if (linha) { X.strokeStyle = linha; X.lineWidth = lw; X.lineJoin = 'round'; X.stroke(); } }
export function elipse(x, y, rx, ry, fill, linha = null, lw = 6, rot = 0) { X.beginPath(); X.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); if (fill) { X.fillStyle = fill; X.fill(); } if (linha) { X.strokeStyle = linha; X.lineWidth = lw; X.stroke(); } }
export function traco(pts, cor_, lw, cap = 'round') { caminho(pts, false); X.strokeStyle = cor_; X.lineWidth = lw; X.lineCap = cap; X.lineJoin = 'round'; X.stroke(); }
export const lg = (x0, y0, x1, y1, st) => { const g = X.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
export const rg = (x, y, r0, r, st) => { const g = X.createRadialGradient(x, y, r0, x, y, r); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
export function sombra(fn, c = 'rgba(0,0,0,0.35)', blur = 30, ox = 0, oy = 12) { X.save(); X.shadowColor = c; X.shadowBlur = blur; X.shadowOffsetX = ox; X.shadowOffsetY = oy; fn(); X.restore(); }
// sombreamento dentro de uma forma já traçada: clip + desenho
export function dentro(pts, fn) { X.save(); caminho(pts); X.clip(); fn(); X.restore(); }
// membro como cápsula afinada (ombro->cotovelo etc.) com contorno
export function capsula(x0, y0, x1, y1, r0, r1, fill, linha, lw = 6) {
  const a = Math.atan2(y1 - y0, x1 - x0), n = a + Math.PI / 2, c = Math.cos(n), s = Math.sin(n);
  X.beginPath(); X.moveTo(x0 + c * r0, y0 + s * r0); X.lineTo(x1 + c * r1, y1 + s * r1); X.arc(x1, y1, r1, n, n + Math.PI); X.lineTo(x0 - c * r0, y0 - s * r0); X.arc(x0, y0, r0, n + Math.PI, n + Math.PI * 2); X.closePath();
  X.fillStyle = fill; X.fill(); if (linha) { X.strokeStyle = linha; X.lineWidth = lw; X.lineJoin = 'round'; X.stroke(); }
}
export function texto(s, x, y, font, fill, al = 'center') { X.font = font; X.fillStyle = fill; X.textAlign = al; X.textBaseline = 'middle'; X.fillText(s, x, y); }
// semente fixa para detalhes "aleatórios" que precisam ser iguais em todo quadro
export function semeado(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
