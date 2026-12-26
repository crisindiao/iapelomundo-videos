// Texturas procedurais (desenhadas em canvas, sem imagem externa). Cada uma devolve {map, normalMap?, roughnessMap?}.
import * as THREE from 'three';

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const setSeed = s => { seed = s; };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, srgb = true, rep = [1, 1]) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
}
// mapa de normais a partir de um mapa de altura (canvas em tons de cinza)
function normalFrom(hc, forca = 2, rep = [1, 1]) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, g] = canvas(w, h); const out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * forca, dy = (H(x, y + 1) - H(x, y - 1)) * forca;
    const n = new THREE.Vector3(-dx, -dy, 1).normalize(); const i = (y * w + x) * 4;
    out.data[i] = (n.x * 0.5 + 0.5) * 255; out.data[i + 1] = (n.y * 0.5 + 0.5) * 255; out.data[i + 2] = (n.z * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0); return toTex(c, false, rep);
}
function ruido(g, w, h, n, a, cor = '0,0,0', tam = 2) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${cor},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, tam, tam); } }

const cache = {};
const memo = (k, f) => cache[k] || (cache[k] = f());

// pele: leve variação de tom, poros finos
export const pele = (cor) => memo('pele' + cor, () => {
  const [c, g] = canvas(256, 256); g.fillStyle = cor; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { const x = rnd() * 256, y = rnd() * 256, r = 10 + rnd() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rnd() > 0.5 ? '180,60,60' : '90,60,40'},0.05)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const [hc, hg] = canvas(256, 256); hg.fillStyle = '#808080'; hg.fillRect(0, 0, 256, 256); ruido(hg, 256, 256, 9000, 0.25, '0,0,0', 1); ruido(hg, 256, 256, 4000, 0.2, '255,255,255', 1);
  return { map: toTex(c, true, [2, 2]), normalMap: normalFrom(hc, 1.2, [4, 4]) };
});
// tecido com trama (algodão, jeans, veludo) + costura
export const tecido = (cor, tipo = 'algodao', rep = 3) => memo(`tec${cor}${tipo}${rep}`, () => {
  const S = 256, [c, g] = canvas(S, S); g.fillStyle = cor; g.fillRect(0, 0, S, S);
  const [hc, hg] = canvas(S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  const passo = tipo === 'jeans' ? 3 : tipo === 'veludo' ? 2 : 4;
  for (let y = 0; y < S; y += passo) for (let x = 0; x < S; x += passo) {
    const v = ((x / passo + y / passo) % 2) ? 0.06 : -0.06; hg.fillStyle = `rgba(${v > 0 ? '255,255,255' : '0,0,0'},${Math.abs(v) * 3})`; hg.fillRect(x, y, passo, passo);
    if (tipo === 'jeans' && (x + y) % 9 === 0) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, y, passo, 1); }
  }
  ruido(g, S, S, 3000, tipo === 'veludo' ? 0.12 : 0.06, '0,0,0', 1);
  return { map: toTex(c, true, [rep, rep]), normalMap: normalFrom(hc, tipo === 'veludo' ? 0.8 : 1.6, [rep, rep]) };
});
// estampa florida (vestido da Dona Cida)
export const floral = (fundo = '#2f5fa8') => memo('floral' + fundo, () => {
  const S = 512, [c, g] = canvas(S, S); g.fillStyle = fundo; g.fillRect(0, 0, S, S); setSeed(3);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, r = 7 + rnd() * 5, cor = ['#f2d6e6', '#ffffff', '#f7c948', '#e8a0bf'][i % 4];
    g.fillStyle = 'rgba(30,70,40,0.8)'; g.beginPath(); g.ellipse(x + r * 1.6, y + r, r * 1.2, r * 0.5, 0.6, 0, 7); g.fill();
    g.fillStyle = cor; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + r * Math.cos(k * 1.257), y + r * Math.sin(k * 1.257), r * 0.75, 0, 7); g.fill(); }
    g.fillStyle = '#c98b1a'; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill();
  }
  const t = tecido('#808080', 'algodao', 6); return { map: toTex(c, true, [2.5, 2.5]), normalMap: t.normalMap };
});
// madeira (piso em tábuas ou móvel)
export const madeira = (base = '#7a4f2f', tabuas = true, rep = [2, 2]) => memo(`mad${base}${tabuas}${rep}`, () => {
  const S = 512, [c, g] = canvas(S, S); g.fillStyle = base; g.fillRect(0, 0, S, S);
  const [hc, hg] = canvas(S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); setSeed(11);
  const n = tabuas ? 6 : 1;
  for (let k = 0; k < n; k++) {
    const y0 = k * S / n, hh = S / n, tom = (rnd() - 0.5) * 30;
    g.fillStyle = `rgba(${tom > 0 ? '255,230,200' : '40,20,5'},${Math.abs(tom) / 120})`; g.fillRect(0, y0, S, hh);
    for (let l = 0; l < 40; l++) { const yy = y0 + rnd() * hh; g.strokeStyle = `rgba(40,20,8,${0.05 + rnd() * 0.12})`; g.lineWidth = 0.5 + rnd() * 1.5; g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= S; x += 32) g.lineTo(x, yy + Math.sin(x * 0.02 + l) * 2 + (rnd() - 0.5) * 1.5); g.stroke(); }
    if (tabuas) { g.fillStyle = 'rgba(20,10,3,0.55)'; g.fillRect(0, y0, S, 2); hg.fillStyle = '#303030'; hg.fillRect(0, y0, S, 3); const xc = rnd() * S; g.fillRect(xc, y0, 2, hh); hg.fillRect(xc, y0, 3, hh); }
  }
  return { map: toTex(c, true, rep), normalMap: normalFrom(hc, 3, rep) };
});
// azulejo com rejunte (normal map dá relevo)
export const azulejo = (cor = '#dfe9ea', rejunte = '#b9c6c8', n = 8, rep = [3, 2]) => memo(`az${cor}${n}${rep}`, () => {
  const S = 512, [c, g] = canvas(S, S); g.fillStyle = rejunte; g.fillRect(0, 0, S, S);
  const [hc, hg] = canvas(S, S); hg.fillStyle = '#202020'; hg.fillRect(0, 0, S, S); const p = S / n; setSeed(5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    g.fillStyle = cor; g.fillRect(x * p + 3, y * p + 3, p - 6, p - 6); g.fillStyle = `rgba(255,255,255,${rnd() * 0.12})`; g.fillRect(x * p + 3, y * p + 3, p - 6, p - 6);
    const gr = hg.createLinearGradient(x * p, y * p, x * p + p, y * p + p); gr.addColorStop(0, '#c0c0c0'); gr.addColorStop(1, '#a8a8a8'); hg.fillStyle = gr; hg.fillRect(x * p + 4, y * p + 4, p - 8, p - 8);
  }
  return { map: toTex(c, true, rep), normalMap: normalFrom(hc, 4, rep) };
});
// reboco pintado (parede)
export const reboco = (cor, rep = [2, 2]) => memo(`reb${cor}${rep}`, () => {
  const S = 256, [c, g] = canvas(S, S); g.fillStyle = cor; g.fillRect(0, 0, S, S); ruido(g, S, S, 5000, 0.05, '0,0,0', 2); ruido(g, S, S, 3000, 0.05, '255,255,255', 2);
  const [hc, hg] = canvas(S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); ruido(hg, S, S, 12000, 0.35, '0,0,0', 2); ruido(hg, S, S, 8000, 0.3, '255,255,255', 2);
  return { map: toTex(c, true, rep), normalMap: normalFrom(hc, 1.5, rep) };
});
// cortiça
export const cortica = () => memo('cort', () => {
  const S = 256, [c, g] = canvas(S, S); g.fillStyle = '#b58652'; g.fillRect(0, 0, S, S); ruido(g, S, S, 7000, 0.35, '70,40,15', 2); ruido(g, S, S, 3000, 0.25, '230,200,150', 1);
  const [hc, hg] = canvas(S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); ruido(hg, S, S, 9000, 0.6, '0,0,0', 2);
  return { map: toTex(c, true, [2, 2]), normalMap: normalFrom(hc, 2.5, [2, 2]) };
});
// íris com fibras, anel escuro e brilho
export const iris = (cor) => memo('iris' + cor, () => {
  const W = 512, H = 256, [c, g] = canvas(W, H); g.fillStyle = '#f4efe8'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 25; i++) { g.strokeStyle = 'rgba(200,60,60,0.12)'; g.lineWidth = 1; g.beginPath(); const y = rnd() * H; g.moveTo(0, y); g.bezierCurveTo(W * 0.1, y + 20, W * 0.15, y - 10, W * 0.2, H / 2); g.stroke(); }
  const cx = W * 0.25, cy = H / 2, R = 52;
  g.save(); g.translate(cx, cy); g.scale(0.5, 1); // UV da esfera estica no eixo u
  const gr = g.createRadialGradient(0, 0, 8, 0, 0, R * 2); gr.addColorStop(0, '#000'); gr.addColorStop(0.18, '#000'); gr.addColorStop(0.2, cor); gr.addColorStop(0.85, cor); gr.addColorStop(1, '#1a1008'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 2, 0, 7); g.fill();
  for (let a = 0; a < 140; a++) { const an = a / 140 * Math.PI * 2; g.strokeStyle = `rgba(${rnd() > 0.5 ? '255,240,200' : '0,0,0'},0.18)`; g.beginPath(); g.moveTo(Math.cos(an) * R * 0.45, Math.sin(an) * R * 0.45); g.lineTo(Math.cos(an) * R * 1.9, Math.sin(an) * R * 1.9); g.stroke(); }
  g.restore(); return { map: toTex(c, true) };
});
// "brilho" do cabelo: fios finos em faixa
export const cabelo = (cor) => memo('cab' + cor, () => {
  const S = 256, [c, g] = canvas(S, S); g.fillStyle = cor; g.fillRect(0, 0, S, S);
  const [hc, hg] = canvas(S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const x = rnd() * S; const a = rnd() * 0.25; g.strokeStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${a * 0.6})`; hg.strokeStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${a * 2})`; g.lineWidth = hg.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - 0.5) * 10, S); g.stroke(); hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x + (rnd() - 0.5) * 10, S); hg.stroke(); }
  return { map: toTex(c, true, [3, 1]), normalMap: normalFrom(hc, 2, [3, 1]) };
});
// imagem/texto qualquer numa textura (placas, papéis do quadro, telas)
export function desenho(w, h, f, srgb = true) { const [c, g] = canvas(w, h); f(g, w, h); const t = toTex(c, srgb); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
