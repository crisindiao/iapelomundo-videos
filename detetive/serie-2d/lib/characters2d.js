// Elenco 2D da série — aparência fixa entre episódios. Cada ficha define medidas, cores e funções de desenho
// (tronco/roupa, cabelo, nariz, barba, acessórios). O rig (rig2d.js) é o mesmo para todos.
import { D, forma, elipse, traco, capsula, lg, rg, dentro, escuro, claro, semeado } from './draw.js';

// padrões de tecido (gerados uma vez)
const padroes = {};
function padrao(nome, fn, tam = 160) { if (padroes[nome]) return padroes[nome]; const c = document.createElement('canvas'); c.width = c.height = tam; fn(c.getContext('2d'), tam); return (padroes[nome] = D.X.createPattern(c, 'repeat')); }
const floral = () => padrao('floral', (g, s) => { g.fillStyle = '#2f62b0'; g.fillRect(0, 0, s, s); const r = semeado(4);
  for (let i = 0; i < 7; i++) { const x = r() * s, y = r() * s, R = 9 + r() * 4, cor = ['#f6d7e6', '#ffffff', '#f8cd52', '#e9a3c4'][i % 4];
    g.fillStyle = '#2b6a45'; g.beginPath(); g.ellipse(x + R * 1.5, y + R * 0.6, R * 1.1, R * 0.45, 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - R * 1.2, y + R * 0.9, R * 0.9, R * 0.4, -0.7, 0, 7); g.fill();
    for (let k = 0; k < 5; k++) { g.fillStyle = cor; g.beginPath(); g.ellipse(x + R * 0.8 * Math.cos(k * 1.257), y + R * 0.8 * Math.sin(k * 1.257), R * 0.62, R * 0.5, k * 1.257, 0, 7); g.fill(); }
    g.fillStyle = '#d39a28'; g.beginPath(); g.arc(x, y, R * 0.35, 0, 7); g.fill(); } });
const trama = (base, nome, densidade = 0.06) => padrao(nome, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); const r = semeado(9);
  for (let y = 0; y < s; y += 3) for (let x = 0; x < s; x += 3) { const v = ((x + y) / 3) % 2 ? 1 : -1; g.fillStyle = v > 0 ? `rgba(255,255,255,${densidade})` : `rgba(0,0,0,${densidade})`; g.fillRect(x, y, 3, 1.5); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(r() * s, r() * s, 2, 2); } }, 96);
const veludo = (base) => padrao('veludo' + base, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 6) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 3, s); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + 3, 0, 1, s); } }, 48);
// dobras de tecido: traços suaves
const dobra = (pts, c = 'rgba(0,0,0,0.18)', lw = 5) => traco(pts, c, lw);
const costura = (pts, c) => { D.X.setLineDash([10, 8]); traco(pts, c, 3); D.X.setLineDash([]); };

// cachos (cabelo crespo/cacheado) desenhados como pequenos caracóis com luz
function cachos(pontos, base, r0, seed) { const r = semeado(seed);
  pontos.forEach(([x, y, R]) => { const rr = R * (0.85 + r() * 0.3); elipse(x, y, rr, rr * 0.92, escuro(base, 0.12), escuro(base, 0.45), 5);
    D.X.beginPath(); D.X.arc(x + rr * 0.05, y + rr * 0.05, rr * 0.55, 0.4 + r(), 3.4 + r()); D.X.strokeStyle = escuro(base, 0.3); D.X.lineWidth = 4; D.X.stroke();
    elipse(x - rr * 0.3, y - rr * 0.35, rr * 0.38, rr * 0.22, claro(base, 0.45), null, 0, -0.5); }); }

export const ELENCO = {
  // ---------------- DONA CIDA, 67
  cida: {
    nome: 'Dona Cida', pele: '#d9a07a', olho: '#6b4426', labio: '#a4524a', corSobr: '#9a948c', gross: 13, largura: 1.15,
    cabeca: { w: 188, h: 196, mandibula: 0.62, queixo: 1.02, olhoX: 74, olhoY: 6, olhoR: 30, bocaY: 128, bocaW: 46, blush: true },
    tronco: 400, ombros: 175, braco: 220, antebraco: 205, perna: 250, pescoco: 52, punho: true,
    corManga: '#2f62b0', corPerna: '#c98d68', corCanela: '#b9805e', corSapato: '#4a2c1c',
    desenharTronco(X, st, p, { T, oX }) {
      const corpo = [[-oX * 0.95, -T + 20], [-oX * 1.25, -T * 0.55, -oX * 1.2, -T * 0.1, -oX * 1.12, 20], [-oX * 1.5, 120, -oX * 1.6, 260, -oX * 1.55, 330], [0, 350, oX * 1.55, 330], [oX * 1.6, 260, oX * 1.5, 120, oX * 1.12, 20], [oX * 1.2, -T * 0.1, oX * 1.25, -T * 0.55, oX * 0.95, -T + 20], [oX * 0.4, -T - 10, -oX * 0.4, -T - 10, -oX * 0.95, -T + 20]];
      forma(corpo, floral(), escuro('#2f62b0', 0.5), 6);
      dentro(corpo, () => { X.fillStyle = lg(-oX * 1.6, 0, oX * 1.6, 0, [[0, 'rgba(255,240,220,0.12)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,40,0.35)']]); X.fillRect(-400, -T - 50, 800, 500);
        dobra([[-oX * 0.6, 40], [-oX * 0.7, 180, -oX * 0.8, 320]]); dobra([[oX * 0.3, 60], [oX * 0.4, 200, oX * 0.5, 330]]); dobra([[-oX * 0.1, 80], [-oX * 0.05, 220, 0, 340]], 'rgba(0,0,0,0.12)');
        elipse(0, 10, oX * 1.3, 18, 'rgba(0,0,0,0.15)'); });
      traco([[-oX * 1.1, 12], [0, 30, oX * 1.1, 12]], escuro('#2f62b0', 0.45), 5);          // cintura franzida
      // xale lilás sobre os ombros, com franja
      const xale = [[-oX * 1.18, -T + 60], [-oX * 0.9, -T - 26, oX * 0.9, -T - 26, oX * 1.18, -T + 60], [oX * 1.0, -T * 0.55, oX * 0.5, -T * 0.42, oX * 0.15, -T * 0.32], [0, -T * 0.45, -oX * 0.15, -T * 0.32], [-oX * 0.5, -T * 0.42, -oX * 1.0, -T * 0.55, -oX * 1.18, -T + 60]];
      forma(xale, trama('#a67fd0', 'xale', 0.08), escuro('#a67fd0', 0.5), 6);
      dentro(xale, () => { dobra([[-oX * 0.7, -T + 20], [-oX * 0.5, -T * 0.65, -oX * 0.3, -T * 0.42]], 'rgba(60,20,90,0.25)', 6); dobra([[oX * 0.7, -T + 20], [oX * 0.5, -T * 0.65, oX * 0.3, -T * 0.42]], 'rgba(60,20,90,0.25)', 6); elipse(-oX * 0.6, -T + 30, oX * 0.5, 30, 'rgba(255,255,255,0.15)'); });
      for (let i = -4; i <= 4; i++) traco([[i * 9, -T * 0.34 + Math.abs(i) * 4], [i * 10, -T * 0.34 + 30 + Math.abs(i) * 4]], escuro('#a67fd0', 0.25), 4);
      // broche dourado
      elipse(0, -T * 0.34, 16, 16, lg(-16, -16, 16, 16, [[0, '#ffe08a'], [1, '#b8860b']]), '#7a5a10', 3);
    },
    nariz(X, dx, C, L) { forma([[dx - 14, 28], [dx - 26, 68, dx - 32, 92, dx - 10, 98], [dx + 6, 104, dx + 30, 98, dx + 22, 84]], 'rgba(160,90,60,0.35)'); elipse(dx, 86, 26, 19, '#e3a983', L, 4); elipse(dx - 7, 80, 8, 5, 'rgba(255,255,255,0.55)'); },
    cabeloTras(X, st, v) { const pts = []; for (let i = 0; i < 15; i++) { const a = Math.PI * (1.02 + i / 14 * 0.96); pts.push([Math.cos(a) * 205 + v * 10, -30 + Math.sin(a) * 200, 58]); } pts.push([-205, 40, 46], [205, 40, 46]); cachos(pts, '#c4beb6', 0, 2); },
    cabeloFrente(X, st, v) { cachos([[-160, -140, 52], [-100, -186, 56], [-30, -205, 58], [40, -202, 57], [108, -184, 55], [160, -138, 50], [-188, -80, 42], [190, -78, 42], [-64, -158, 40], [6, -170, 42], [76, -156, 40], [-130, -112, 34], [138, -110, 34]].map(([x, y, r]) => [x + v * 14, y, r]), '#cfc9c1', 0, 5); },
    acessorios(X, st, v, dv) { [-74, 74].forEach((x, i) => { const cx = x + dv; elipse(cx, 6, 56, 54, 'rgba(255,255,255,0.06)', '#b9924a', 7); X.beginPath(); X.arc(cx, 6, 56, 3.7, 4.5); X.strokeStyle = 'rgba(255,240,200,0.8)'; X.lineWidth = 3; X.stroke(); });
      traco([[-18 + dv, -6], [dv, -18, 18 + dv, -6]], '#b9924a', 6); traco([[-130 + dv, 0], [-188 + v * 18, -10]], '#b9924a', 5); traco([[130 + dv, 0], [188 + v * 18, -10]], '#b9924a', 5);
      elipse(-186 + v * 18, 58, 7, 9, lg(0, 50, 0, 66, [[0, '#ffe9a8'], [1, '#c59a2e']])); elipse(186 + v * 18, 58, 7, 9, lg(0, 50, 0, 66, [[0, '#ffe9a8'], [1, '#c59a2e']])); },  // brincos
  },
  // ---------------- LIA, 19
  lia: {
    nome: 'Lia', pele: '#8a5533', olho: '#3a2414', labio: '#6b3a30', corSobr: '#1d120b', gross: 14, largura: 0.95, cilios: true,
    cabeca: { w: 172, h: 188, mandibula: 0.5, queixo: 1.04, olhoX: 70, olhoY: 4, olhoR: 31, bocaY: 122, bocaW: 40 },
    tronco: 390, ombros: 158, braco: 225, antebraco: 210, perna: 285, pescoco: 44, punho: true,
    corManga: '#4a6fa5', corPerna: '#2d3e5c', corSapato: '#f2f2f2',
    desenharTronco(X, st, p, { T, oX }) {
      const camisa = [[-oX * 0.85, -T + 10], [-oX * 1.0, -T * 0.5, -oX * 0.95, -T * 0.1, -oX * 0.9, 20], [0, 34, oX * 0.9, 20], [oX * 0.95, -T * 0.1, oX * 1.0, -T * 0.5, oX * 0.85, -T + 10], [0, -T - 10, -oX * 0.85, -T + 10]];
      forma(camisa, trama('#f2c230', 'camiseta', 0.05), escuro('#f2c230', 0.5), 6);
      dentro(camisa, () => { traco([[-60, -T + 4], [0, -T + 50, 60, -T + 4]], escuro('#f2c230', 0.35), 6); dobra([[-30, -T * 0.4], [-10, -T * 0.25, -30, -40]], 'rgba(120,70,0,0.2)'); });
      // jaqueta jeans aberta: duas metades, costuras laranja, bolsos
      [[-1], [1]].forEach(([l]) => { const j = [[l * oX * 0.25, -T + 6], [l * oX * 0.95, -T - 6], [l * oX * 1.15, -T * 0.5, l * oX * 1.1, -T * 0.1, l * oX * 1.05, 40], [l * oX * 0.45, 46], [l * oX * 0.4, -T * 0.4, l * oX * 0.5, -T * 0.6, l * oX * 0.25, -T + 6]];
        forma(j, trama('#4a6fa5', 'jeans', 0.08), escuro('#4a6fa5', 0.5), 6);
        dentro(j, () => { costura([[l * oX * 0.45, 40], [l * oX * 0.48, -T * 0.4, l * oX * 0.4, -T * 0.7]], '#e8a046'); costura([[l * oX * 1.0, -T * 0.62], [l * oX * 0.55, -T * 0.58]], '#e8a046');
          forma([[l * oX * 0.58, -T * 0.6], [l * oX * 0.92, -T * 0.62], [l * oX * 0.9, -T * 0.42], [l * oX * 0.62, -T * 0.4]], 'rgba(0,0,0,0.08)', '#e8a046', 3); X.fillStyle = lg(0, -T, 0, 0, [[0, 'rgba(255,255,255,0.1)'], [1, 'rgba(0,0,0,0.2)']]); X.fillRect(-300, -T - 20, 600, T + 80); });
        forma([[l * oX * 0.3, -T + 6], [l * oX * 0.62, -T - 18], [l * oX * 0.7, -T + 40], [l * oX * 0.42, -T * 0.68]], trama('#5a80b8', 'gola', 0.08), escuro('#4a6fa5', 0.5), 5); });
      // crachá da loja e fone no pescoço
      forma([[30, -T * 0.62], [92, -T * 0.62], [92, -T * 0.42], [30, -T * 0.42]], '#fff', '#888', 3); forma([[30, -T * 0.62], [92, -T * 0.62], [92, -T * 0.56], [30, -T * 0.56]], '#0f7a4d');
      traco([[61, -T * 0.62], [40, -T + 20]], '#0f7a4d', 4);
      traco([[-80, -T + 14], [0, -T + 70, 80, -T + 14]], '#151515', 16); elipse(-84, -T + 18, 26, 30, '#222', '#000', 4); elipse(84, -T + 18, 26, 30, '#222', '#000', 4);
    },
    nariz(X, dx, C, L) { forma([[dx - 10, 30], [dx - 22, 70, dx - 30, 88, dx - 10, 94], [dx + 10, 100, dx + 30, 94, dx + 24, 80]], 'rgba(70,35,15,0.35)'); elipse(dx, 84, 28, 17, '#96603d', L, 4); elipse(dx - 7, 78, 7, 4, 'rgba(255,255,255,0.4)'); },
    cabeloTras(X, st, v) { cachos([[0 + v * 8, -230, 70], [-60 + v * 8, -260, 55], [60 + v * 8, -262, 56], [-30, -300, 50], [35, -300, 50], [0, -320, 44], [-90, -228, 46], [92, -226, 46]], '#24170e', 0, 11); },
    cabeloMeio(X, st, v) { forma([[-175, -40], [-190, -190, -60, -215, 0, -212], [60, -215, 190, -190, 175, -40], [150, -120, 80, -160, 0, -150], [-80, -160, -150, -120, -175, -40]], '#24170e', '#0c0704', 5);
      for (let i = -5; i <= 5; i++) traco([[i * 28 + v * 10, -200], [i * 30 + v * 10, -150]], 'rgba(255,255,255,0.08)', 4); traco([[-150, -125], [-60, -160, 0, -150]], 'rgba(255,255,255,0.12)', 5); },
    acessorios(X, st, v) { elipse(-176 + v * 18, 52, 9, 9, '#f2c230', '#a07a10', 3); elipse(176 + v * 18, 52, 9, 9, '#f2c230', '#a07a10', 3); },
  },
  // ---------------- BENÊ ROCHA, 45 (detetive)
  bene: {
    nome: 'Benê', pele: '#b98460', olho: '#4a2f18', labio: '#7a4636', corSobr: '#241f1b', gross: 18, largura: 1.08,
    cabeca: { w: 176, h: 214, mandibula: 0.85, queixo: 1.0, olhoX: 74, olhoY: 0, olhoR: 27, bocaY: 150, bocaW: 44, orelhaY: 0 },
    tronco: 430, ombros: 190, braco: 240, antebraco: 220, perna: 290, pescoco: 54, punho: true,
    corManga: '#4a6838', corPerna: '#2b2b30', corSapato: '#4a2a16',
    desenharTronco(X, st, p, { T, oX }) {
      const cam = [[-oX * 0.5, -T], [oX * 0.5, -T], [oX * 0.55, 40], [-oX * 0.55, 40]]; forma(cam, trama('#f3f1ea', 'camisa', 0.04), '#9a958a', 5);
      [-T * 0.75, -T * 0.5, -T * 0.25, 0].forEach(y => elipse(-6, y, 6, 6, '#e6e1d4', '#a09a8c', 2));
      // gravata dourada com nó e brilho
      forma([[-18, -T + 26], [18, -T + 26], [30, -T * 0.25], [0, -T * 0.16], [-30, -T * 0.25]], lg(-30, 0, 30, 0, [[0, '#b8860b'], [0.4, '#f0c040'], [1, '#a77a0c']]), '#6a4c08', 4);
      forma([[-22, -T + 6], [22, -T + 6], [16, -T + 34], [-16, -T + 34]], '#d9a524', '#6a4c08', 4); for (let i = 0; i < 4; i++) traco([[-14, -T * (0.8 - i * 0.14)], [22, -T * (0.74 - i * 0.14)]], 'rgba(120,80,0,0.35)', 4);
      // jaqueta de veludo verde-musgo aberta com lapelas e caderninho no bolso
      [[-1], [1]].forEach(([l]) => { const j = [[l * oX * 0.3, -T - 4], [l * oX * 0.8, -T - 24, l * oX * 1.18, -T + 4, l * oX * 1.2, -T + 70], [l * oX * 1.18, -T * 0.5, l * oX * 1.14, -T * 0.1, l * oX * 1.08, 50], [l * oX * 0.42, 60], [l * oX * 0.4, -T * 0.4, l * oX * 0.42, -T * 0.55, l * oX * 0.3, -T - 4]];
        forma(j, veludo('#4a6838'), escuro('#4a6838', 0.55), 6);
        dentro(j, () => { X.fillStyle = lg(l * oX * 1.2, 0, 0, 0, [[0, 'rgba(0,0,0,0.3)'], [1, 'rgba(255,255,255,0.06)']]); X.fillRect(-400, -T - 30, 800, T + 120); dobra([[l * oX * 0.8, -T * 0.3], [l * oX * 0.7, -T * 0.1, l * oX * 0.75, 30]], 'rgba(0,0,0,0.25)', 6); });
        forma([[l * oX * 0.32, -T - 4], [l * oX * 0.72, -T - 6], [l * oX * 0.62, -T * 0.72], [l * oX * 0.44, -T * 0.52]], veludo('#577a42'), escuro('#4a6838', 0.55), 5); });
      forma([[-oX * 0.95, -T * 0.62], [-oX * 0.62, -T * 0.62], [-oX * 0.62, -T * 0.38], [-oX * 0.95, -T * 0.38]], '#1a1a1a', '#000', 3); traco([[-oX * 0.7, -T * 0.68], [-oX * 0.7, -T * 0.4]], '#d4a72c', 7);
    },
    nariz(X, dx, C, L) { forma([[dx - 10, 18], [dx - 26, 84, dx - 36, 108, dx - 10, 114], [dx + 10, 122, dx + 34, 112, dx + 26, 96]], 'rgba(90,45,20,0.4)'); elipse(dx, 104, 30, 20, '#c08a64', L, 4); elipse(dx - 8, 98, 8, 5, 'rgba(255,255,255,0.45)'); },
    barba(X, st, v) { const b = [[-180, 50], [-160, 220, -70, 262, 0, 264], [70, 262, 160, 220, 180, 50], [150, 130, 112, 176, 62, 168], [22, 150, -22, 150, -62, 168], [-112, 176, -150, 130, -180, 50]];
      forma(b, 'rgba(48,40,34,0.88)'); const r = semeado(3); for (let i = 0; i < 90; i++) { const x = -160 + r() * 320, y = 80 + r() * 170; traco([[x, y], [x + 2, y + 8]], 'rgba(120,110,100,0.25)', 2); }
      forma([[-62, 126], [-30, 112, 30, 112, 62, 126], [36, 128, -36, 128, -62, 126]], '#2e2620'); },
    cabeloMeio(X, st, v) { forma([[-180, -40], [-200, -262, 200, -262, 180, -40], [168, -120, 110, -150, 20, -138], [-60, -146, -150, -118, -180, -40]], '#2b2622', '#100c0a', 5);
      forma([[-178, -60], [-184, -120], [-150, -112], [-160, -30]], '#9f9a93'); forma([[178, -60], [184, -120], [150, -112], [160, -30]], '#9f9a93');
      for (let i = -4; i <= 4; i++) traco([[i * 34, -232], [i * 30, -160]], 'rgba(255,255,255,0.08)', 5); traco([[-120, -150], [-40, -200, 60, -190]], 'rgba(255,255,255,0.12)', 6); },
    acessorios(X, st, v, dv) { [-74, 74].forEach(x => { const cx = x + dv; X.beginPath(); X.roundRect(cx - 62, -40, 124, 84, 18); X.fillStyle = 'rgba(220,240,255,0.06)'; X.fill(); X.strokeStyle = '#121212'; X.lineWidth = 14; X.stroke(); traco([[cx - 48, -28], [cx - 18, -28]], 'rgba(255,255,255,0.4)', 4); });
      traco([[-12 + dv, -12], [12 + dv, -12]], '#121212', 12); traco([[-136 + dv, -10], [-180 + v * 18, -18]], '#121212', 9); traco([[136 + dv, -10], [180 + v * 18, -18]], '#121212', 9); },
  },
};
