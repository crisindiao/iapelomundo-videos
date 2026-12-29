// Cenários 2D da Vila Aurora em camadas (fundo, meio, frente) com paralaxe, luz e pequenos movimentos de ambiente.
// Mundo: 2000 x 2600 unidades; chão em y = 2000. Cada cenário: { camadas: [{prof, fn}], frente: [{prof, fn}], luz(t), grade }.
import { D, forma, elipse, traco, capsula, lg, rg, dentro, escuro, claro, texto, semeado } from './draw.js';
const X = () => D.X;
const ret = (x, y, w, h, fill, linha = null, lw = 4) => forma([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, linha, lw);
const rr = (x, y, w, h, r, fill, linha = null, lw = 4) => { const c = X(); c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (linha) { c.strokeStyle = linha; c.lineWidth = lw; c.stroke(); } };
const CHAO = 2000;
function grao(c, w, h, a, seed) { const r = semeado(seed); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${r() * a})`; c.fillRect(r() * w, r() * h, 3, 3); } }
function madeiraTabuas(x, y, w, h, base, n, seed) { const c = X(), r = semeado(seed); ret(x, y, w, h, base);
  for (let i = 0; i < n; i++) { const yy = y + i * h / n; ret(x, yy, w, h / n, i % 2 ? 'rgba(255,230,200,0.05)' : 'rgba(0,0,0,0.06)'); traco([[x, yy], [x + w, yy]], 'rgba(30,15,5,0.45)', 3);
    for (let k = 0; k < 4; k++) { const ly = yy + r() * h / n; traco([[x, ly], [x + w * 0.5, ly + (r() - 0.5) * 6, x + w, ly]], 'rgba(40,20,5,0.12)', 2); } } }

// ================= COZINHA DA DONA CIDA (noite, luz quente da luminária, luar azul) =================
export function cozinha() {
  const r = semeado(7);
  return {
    nome: 'cozinha', grade: { lift: [0.02, 0, 0.05], tint: 'rgba(60,30,90,0.10)' },
    camadas: [
      { prof: 0.15, fn: t => { const c = X(); ret(-400, 0, 2800, CHAO, lg(0, 0, 0, CHAO, [[0, '#4a3858'], [1, '#6a5266']]));
        // papel de parede com ramagens discretas
        for (let y = 60; y < 1300; y += 150) for (let x = -360 + (y / 150 % 2) * 75; x < 2400; x += 150) { traco([[x, y], [x + 20, y - 30, x + 40, y]], 'rgba(255,230,255,0.05)', 5); elipse(x + 20, y - 10, 8, 14, 'rgba(255,230,255,0.05)'); }
        // janela: noite, prédios com janelas acesas, lua com halo, cortinas
        ret(1180, 300, 560, 640, lg(0, 300, 0, 940, [[0, '#0b1430'], [1, '#26386a']])); for (let i = 0; i < 50; i++) elipse(1180 + r() * 560, 300 + r() * 300, 2, 2, `rgba(255,255,230,${0.3 + r() * 0.6})`);
        elipse(1600, 420, 42, 42, '#f3efd5'); elipse(1600, 420, 110, 110, 'rgba(243,239,213,0.10)');
        for (let i = 0; i < 7; i++) { const hx = 1180 + i * 82, hh = 220 + (i * 53 % 160); ret(hx, 940 - hh, 78, hh, '#0f1a35'); for (let k = 0; k < 6; k++) if ((i * 7 + k) % 3) ret(hx + 12 + (k % 2) * 30, 940 - hh + 20 + Math.floor(k / 2) * 50, 16, 22, (i + k) % 4 ? '#ffd98a' : '#9fd0ff'); }
        rr(1160, 280, 600, 680, 8, null, '#efe6d8', 26); traco([[1460, 290], [1460, 950]], '#efe6d8', 18); traco([[1170, 620], [1750, 620]], '#efe6d8', 14); ret(1140, 950, 640, 30, '#e8ddcb', '#b8a890', 4);
        [[1090, 1], [1830, -1]].forEach(([x, l]) => { const sw = Math.sin(t * 0.6) * 6; forma([[x - 70, 250], [x + 70, 250], [x + 70 + sw, 1000], [x + 20, 980, x - 20, 1010, x - 70 + sw, 1000]], lg(x - 70, 0, x + 70, 0, [[0, '#cbb3e6'], [0.5, '#e2d3f2'], [1, '#b49ad6']]), '#8a6fb0', 4);
          for (let k = -2; k <= 2; k++) traco([[x + k * 26, 260], [x + k * 26 + sw * 0.5, 990]], 'rgba(90,60,130,0.2)', 5); });
        traco([[980, 250], [1940, 250]], '#b08d57', 14);
        // relógio de parede com ponteiros reais
        elipse(480, 380, 92, 92, '#fbf7ee', '#7b4a28', 16); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; traco([[480 + Math.sin(a) * 70, 380 - Math.cos(a) * 70], [480 + Math.sin(a) * 80, 380 - Math.cos(a) * 80]], '#333', 4); }
        c.save(); c.translate(480, 380); c.rotate(t * 0.5); traco([[0, 0], [0, -66]], '#222', 5); c.restore(); c.save(); c.translate(480, 380); c.rotate(t * 0.04 + 2.1); traco([[0, 0], [0, -46]], '#222', 8); c.restore(); elipse(480, 380, 7, 7, '#222');
        // quadro do neto na parede
        rr(150, 560, 190, 240, 6, '#5a3a22'); ret(168, 578, 154, 204, lg(0, 578, 0, 782, [[0, '#8ec5e8'], [1, '#f4d6a0']])); elipse(245, 680, 40, 46, '#7a4a2c'); elipse(245, 640, 30, 30, '#5a3420'); forma([[195, 782], [245, 715, 295, 782]], '#e74c3c');
      } },
      { prof: 0.45, fn: t => { const c = X();
        // azulejos, bancada, armários com puxadores, pia, fogão com panela fumegando, geladeira com ímãs
        for (let y = 1080; y < 1440; y += 60) for (let x = -300; x < 1100; x += 60) { rr(x + 3, y + 3, 54, 54, 4, (x / 60 + y / 60) % 2 ? '#dce7e9' : '#cfdcde'); elipse(x + 18, y + 16, 12, 6, 'rgba(255,255,255,0.35)'); }
        ret(-320, 1440, 1440, 40, '#3c3a3a', '#1e1c1c', 4); ret(-320, 1480, 1440, 520, lg(0, 1480, 0, 2000, [[0, '#ece4d6'], [1, '#cfc4b0']]), '#9e927e', 4);
        for (let i = 0; i < 6; i++) { rr(-300 + i * 235, 1510, 215, 460, 10, null, 'rgba(120,100,80,0.45)', 4); rr(-210 + i * 235, 1540, 40, 12, 6, '#b8b8b8', '#777', 2); }
        rr(10, 1446, 300, 30, 12, '#cfd5d8', '#8a9399', 3); traco([[160, 1446], [160, 1340, 230, 1340], [230, 1370]], '#c8cdd0', 16);
        rr(700, 1380, 360, 64, 8, '#f4f2ee', '#a9a39a', 4); [[770, 1405], [870, 1405], [970, 1405]].forEach(([x, y]) => elipse(x, y, 32, 10, '#2a2a2a'));
        forma([[740, 1395], [740, 1310], [860, 1310], [860, 1395]], lg(740, 0, 860, 0, [[0, '#c0442b'], [1, '#8a2a18']]), '#5a1a0c', 4); elipse(800, 1310, 62, 12, '#9a3420', '#5a1a0c', 3);
        for (let k = 0; k < 3; k++) { const ph = (t * 0.4 + k / 3) % 1; c.globalAlpha = (1 - ph) * 0.35; traco([[790 + k * 12, 1290 - ph * 200], [770 + k * 12 + Math.sin(t * 2 + k) * 20, 1240 - ph * 200, 800 + k * 12, 1200 - ph * 220]], '#fff', 12); c.globalAlpha = 1; }
        rr(-420, 700, 380, 1300, 40, lg(-420, 0, -40, 0, [[0, '#f6f1e6'], [1, '#ddd4c2']]), '#a49a86', 5); traco([[-410, 1180], [-50, 1180]], '#b5aa96', 4); rr(-90, 900, 20, 200, 10, '#c9c9c9', '#888', 2);
        ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#9b59b6'].forEach((col, i) => elipse(-330 + (i % 3) * 90, 820 + Math.floor(i / 3) * 90, 20, 20, col, escuro(col, 0.4), 3));
        rr(-310, 960, 120, 150, 4, '#fff', '#ccc', 2); texto('JUNINHO', -250, 1090, 'bold 20px Poppins', '#555');
        // planta no canto
        rr(1180, 1820, 160, 180, 20, lg(1180, 0, 1340, 0, [[0, '#c46a3c'], [1, '#8a4320']]), '#5a2a10', 4);
        for (let i = 0; i < 9; i++) { const a = -1.4 + i * 0.35 + Math.sin(t * 0.8 + i) * 0.04; c.save(); c.translate(1260, 1830); c.rotate(a); forma([[0, 0], [-40, -120, 0, -240], [40, -120, 0, 0]], i % 2 ? '#3f8a48' : '#2f6b38', '#1f4a26', 3); traco([[0, -10], [0, -220]], 'rgba(255,255,255,0.2)', 3); c.restore(); }
      } },
      { prof: 0.7, fn: t => { madeiraTabuas(-500, CHAO, 3000, 600, '#7a5236', 5, 3); ret(-500, CHAO, 3000, 600, lg(0, CHAO, 0, CHAO + 600, [[0, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0)']])); } },
    ],
    frente: [
      { prof: 1.0, fn: t => { // mesa com toalha xadrez, xícara de café e fruteira (na frente da Dona Cida)
        const c = X(), top = 1570; forma([[300, top], [1700, top], [1760, top + 240], [240, top + 240]], '#f5eee2', '#9a8a70', 5);
        dentro([[300, top], [1700, top], [1760, top + 240], [240, top + 240]], () => { for (let y = 0; y < 6; y++) for (let x = 0; x < 30; x++) if ((x + y) % 2) ret(240 + x * 52 + y * 6, top + y * 40, 52, 40, 'rgba(184,52,40,0.85)'); ret(200, top, 1600, 40, 'rgba(255,255,255,0.12)'); });
        ret(240, top + 240, 1520, 30, '#c9b89a'); for (let i = 0; i < 40; i++) traco([[250 + i * 38, top + 270], [252 + i * 38, top + 292]], '#e9dcc5', 5);
        // xícara
        forma([[1300, top - 70], [1390, top - 70], [1380, top + 10], [1310, top + 10]], lg(1300, 0, 1390, 0, [[0, '#fff'], [1, '#d9d4cc']]), '#9a9488', 4); elipse(1345, top - 70, 45, 12, '#3a1d0c', '#9a9488', 4);
        traco([[1390, top - 55], [1430, top - 50, 1428, top - 15, 1386, top - 10]], '#fff', 9); elipse(1345, top + 14, 80, 16, '#f2efe8', '#a8a294', 3);
        for (let k = 0; k < 2; k++) { const ph = (t * 0.35 + k * 0.5) % 1; c.globalAlpha = (1 - ph) * 0.4; traco([[1335 + k * 18, top - 90 - ph * 120], [1320 + k * 18 + Math.sin(t * 2 + k) * 14, top - 140 - ph * 120, 1340 + k * 18, top - 190 - ph * 120]], '#fff', 7); c.globalAlpha = 1; }
        // fruteira
        elipse(560, top - 20, 140, 36, '#c9a56a', '#7a5a2a', 4); [[500, -60, '#f2c230'], [575, -75, '#d6402e'], [640, -55, '#f28c28'], [540, -95, '#6aa84f']].forEach(([x, y, col]) => { elipse(x, top + y, 42, 40, lg(x - 40, 0, x + 40, 0, [[0, claro(col, 0.3)], [1, escuro(col, 0.2)]]), escuro(col, 0.45), 4); elipse(x - 14, top + y - 14, 10, 7, 'rgba(255,255,255,0.5)'); });
      } },
    ],
    luz: t => { const c = X(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = rg(1000, 950, 50, 1300, [[0, 'rgba(255,200,120,0.3)'], [1, 'rgba(40,10,60,0.35)']]); c.fillRect(-500, -200, 3000, 3000); c.globalCompositeOperation = 'source-over';
      // luminária pendente com cone de luz
      traco([[1000, -100], [1000, 560]], '#222', 5); forma([[900, 660], [940, 570, 1060, 570, 1100, 660]], lg(900, 0, 1100, 0, [[0, '#6e3c63'], [1, '#4a2442']]), '#2a1426', 4); elipse(1000, 660, 100, 18, '#fff1d0');
      c.globalCompositeOperation = 'screen'; c.fillStyle = lg(0, 660, 0, 1700, [[0, 'rgba(255,214,150,0.35)'], [1, 'rgba(255,214,150,0)']]); forma([[910, 660], [1090, 660], [1500, 1700], [500, 1700]], c.fillStyle); c.globalCompositeOperation = 'source-over';
      const fl = 0.04 * Math.sin(t * 17) * Math.sin(t * 3.1); if (fl > 0.03) { c.fillStyle = 'rgba(0,0,0,0.03)'; c.fillRect(-500, -200, 3000, 3000); } },
  };
}

// ================= ESCRITÓRIO DO BENÊ (manhã, sol atravessando a persiana) =================
export function escritorio() {
  return {
    nome: 'escritorio', grade: { lift: [0.01, 0.02, 0.0], tint: 'rgba(255,200,120,0.06)' },
    camadas: [
      { prof: 0.15, fn: t => { const c = X(); ret(-400, 0, 2800, CHAO, lg(0, 0, 0, CHAO, [[0, '#24433a'], [1, '#30584a']])); grao(c, 2000, 2000, 0.06, 2);
        for (let x = -400; x < 2400; x += 120) ret(x, 0, 4, CHAO, 'rgba(0,0,0,0.08)');
        ret(-400, 1300, 2800, 20, '#6b4a2c'); ret(-400, 1320, 2800, 680, 'rgba(0,0,0,0.12)');                         // lambri
        // janela com persiana: faixas de sol
        ret(1380, 260, 520, 760, '#fff3d6'); for (let i = 0; i < 22; i++) { ret(1380, 270 + i * 34, 520, 18, '#e8e0cc', '#b9ad92', 2); }
        rr(1360, 240, 560, 800, 6, null, '#5a3a22', 20);
        // quadro de cortiça com pistas e barbante
        rr(120, 250, 980, 700, 10, '#6b4a2c'); ret(150, 280, 920, 640, '#c0905a'); grao(c, 1000, 900, 0.12, 5);
        const pistas = [[260, 380, 'GOLPE', -0.06, '#f7f3e6'], [620, 360, 'PIX\nR$ 4.800', 0.05, '#f7f3e6'], [920, 420, '?', 0.08, '#fff3a8'], [330, 700, 'Nº NOVO', 0.04, '#f7f3e6'], [700, 740, 'VILA\nAURORA', -0.05, '#f7f3e6']];
        pistas.forEach(([x, y, s, a, col]) => { c.save(); c.translate(x, y); c.rotate(a); sombraR(() => ret(-90, -70, 180, 140, col)); s.split('\n').forEach((l, i, v) => texto(l, 0, (i - (v.length - 1) / 2) * 36, 'bold 30px "Courier New"', '#2a2a2a')); c.restore(); elipse(x, y - 62, 11, 11, '#d62828', '#7a1010', 3); });
        c.beginPath(); [[260, 318], [620, 298], [920, 358], [700, 678], [330, 638], [260, 318]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = '#c0392b'; c.lineWidth = 4; c.stroke();
        // estante com livros
        rr(-360, 300, 380, 1000, 6, '#4e2f1a'); const r = semeado(21); for (let s = 0; s < 4; s++) { ret(-340, 520 + s * 240, 340, 16, '#3a2212'); let x = -330; while (x < -30) { const w = 24 + r() * 26, h = 150 + r() * 60; ret(x, 520 + s * 240 - h, w, h, `hsl(${r() * 360},40%,${30 + r() * 15}%)`, 'rgba(0,0,0,0.4)', 2); ret(x, 520 + s * 240 - h + 20, w, 8, 'rgba(255,220,150,0.5)'); x += w + 3; } }
      } },
      { prof: 0.45, fn: t => { const c = X();
        // cabideiro com chapéu verde, arquivo de aço, porta de vidro fosco
        traco([[1960, 2000], [1960, 640]], '#4e2f1a', 22); forma([[1880, 650], [1890, 590, 2030, 590, 2040, 650]], '#2f4a24', '#16240f', 4); elipse(1960, 655, 120, 22, '#2f4a24', '#16240f', 4);
        rr(-380, 1350, 300, 650, 8, lg(-380, 0, -80, 0, [[0, '#9aa6a8'], [1, '#6d797b']]), '#4a5456', 4); for (let i = 0; i < 3; i++) { traco([[-370, 1550 + i * 200], [-90, 1550 + i * 200]], '#4a5456', 4); rr(-260, 1450 + i * 200, 60, 16, 6, '#d0d0d0', '#888', 2); }
      } },
      { prof: 0.7, fn: t => { madeiraTabuas(-500, CHAO, 3000, 600, '#6b4428', 6, 9); } },
    ],
    frente: [
      { prof: 1.0, fn: t => { const c = X(), top = 1560; // mesa do detetive: tampo, gavetas, luminária verde, telefone, papéis, caneca
        forma([[200, top], [1800, top], [1840, top + 50], [160, top + 50]], lg(0, top, 0, top + 50, [[0, '#6a4026'], [1, '#4a2a16']]), '#2a160a', 5);
        ret(180, top + 50, 1640, 600, lg(0, top, 0, top + 600, [[0, '#4e2f1a'], [1, '#3a2212']]), '#1e1008', 5); for (let i = 0; i < 3; i++) { rr(240, top + 90 + i * 140, 420, 110, 6, null, 'rgba(0,0,0,0.35)', 4); rr(410, top + 135 + i * 140, 80, 16, 6, '#c9a227', '#7a5a10', 2); }
        forma([[700, top - 4], [980, top - 14], [1000, top + 30], [720, top + 40]], '#f7f3e6', '#c9c2ad', 3); forma([[760, top - 16], [1020, top - 6], [1010, top + 30], [750, top + 20]], '#fbf8ee', '#c9c2ad', 3);
        for (let i = 0; i < 5; i++) traco([[780, top - 4 + i * 6], [990, top + 4 + i * 6]], 'rgba(80,80,100,0.35)', 2);
        rr(1500, top - 150, 90, 150, 16, lg(1500, 0, 1590, 0, [[0, '#fff'], [1, '#ddd']]), '#999', 3); traco([[1590, top - 120], [1630, top - 110, 1630, top - 50, 1590, top - 40]], '#eee', 12);
        forma([[260, top - 10], [500, top - 10], [520, top + 10], [240, top + 10]], '#1a1a1a'); rr(280, top - 70, 200, 60, 20, '#222', '#000', 3);
        // luminária de banqueiro (cúpula verde acesa)
        traco([[1200, top], [1200, top - 220]], '#b08d57', 12); elipse(1200, top - 4, 70, 14, '#b08d57', '#6a5020', 3);
        forma([[1060, top - 220], [1100, top - 290, 1300, top - 290, 1340, top - 220]], lg(0, top - 290, 0, top - 220, [[0, '#1d9a5a'], [1, '#0a5a32']]), '#053018', 4);
        c.globalCompositeOperation = 'screen'; c.fillStyle = rg(1200, top - 200, 10, 300, [[0, 'rgba(120,255,170,0.35)'], [1, 'rgba(120,255,170,0)']]); c.fillRect(800, top - 500, 800, 600); c.globalCompositeOperation = 'source-over';
      } },
    ],
    luz: t => { const c = X(); // faixas de sol da persiana atravessando a sala + poeira no ar
      c.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const y = 300 + i * 80; c.fillStyle = 'rgba(255,220,150,0.10)'; forma([[1380, y], [1380, y + 30], [-200, y + 700], [-200, y + 620]], c.fillStyle); }
      const r = semeado(33); for (let i = 0; i < 40; i++) { const x = 200 + r() * 1300, y = 400 + ((r() * 900 + t * (8 + r() * 10)) % 900); elipse(x + Math.sin(t + i) * 10, y, 3, 3, 'rgba(255,240,200,0.5)'); }
      c.globalCompositeOperation = 'soft-light'; c.fillStyle = rg(1500, 500, 100, 1800, [[0, 'rgba(255,220,160,0.3)'], [1, 'rgba(10,30,25,0.3)']]); c.fillRect(-500, -200, 3000, 3000); c.globalCompositeOperation = 'source-over'; },
  };
}
function sombraR(fn) { const c = X(); c.save(); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 14; c.shadowOffsetY = 6; fn(); c.restore(); }

// ================= LOJA CONECTA JÁ À NOITE (bancada de conserto, só mãos aparecem) =================
function sombraCulpado(c, t) {
  const g = Math.min(1, Math.max(0, (t - (window.TPROG || 0)) / 3)), sw = Math.sin(t * 2) * 10, cx = 1150 + sw, cy = 760 - 60 * g, K = 0.92 + 0.12 * g;  // a sombra cresce: alguém se aproxima
  const corpo = (k0, alfa, borda) => { const k = k0 * K; c.save(); c.fillStyle = `rgba(2,4,8,${alfa})`; c.beginPath();
    // cabeça com laterais raspadas (topo mais alto e lados retos)
    c.moveTo(cx - 150 * k, cy + 40 * k); c.lineTo(cx - 150 * k, cy - 70 * k); c.quadraticCurveTo(cx - 140 * k, cy - 210 * k, cx, cy - 220 * k);
    c.quadraticCurveTo(cx + 140 * k, cy - 210 * k, cx + 150 * k, cy - 70 * k); c.lineTo(cx + 150 * k, cy + 40 * k);
    c.quadraticCurveTo(cx + 120 * k, cy + 170 * k, cx + 60 * k, cy + 200 * k);           // queixo
    c.lineTo(cx + 70 * k, cy + 260 * k); c.quadraticCurveTo(cx + 420 * k, cy + 300 * k, cx + 520 * k, cy + 560 * k);   // ombro direito
    c.lineTo(cx + 560 * k, cy + 1300); c.lineTo(cx - 560 * k, cy + 1300); c.lineTo(cx - 520 * k, cy + 560 * k);
    c.quadraticCurveTo(cx - 420 * k, cy + 300 * k, cx - 70 * k, cy + 260 * k); c.lineTo(cx - 60 * k, cy + 200 * k);
    c.quadraticCurveTo(cx - 120 * k, cy + 170 * k, cx - 150 * k, cy + 40 * k); c.closePath(); c.fill(); if (borda) { c.strokeStyle = 'rgba(60,255,154,0.35)'; c.lineWidth = 6; c.stroke(); } c.restore(); };
  corpo(1.12, 0.25); corpo(1.05, 0.35); corpo(1.0, 0.85, true);   // bordas suaves (sombra difusa)
  // fone na orelha: o único brilho na sombra
  c.save(); c.fillStyle = 'rgba(60,255,154,0.55)'; c.beginPath(); c.arc(cx + 150 * K, cy - 10 * K, 14, 0, 7); c.fill(); c.restore();
}

export function loja() {
  return {
    nome: 'loja', grade: { lift: [0, 0.01, 0.04], tint: 'rgba(20,60,120,0.12)' },
    camadas: [
      { prof: 0.2, fn: t => { const c = X(); ret(-400, 0, 2800, CHAO + 600, lg(0, 0, 0, CHAO, [[0, '#0b1220'], [1, '#162235']]));
        for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { rr(100 + k * 300, 300 + i * 260, 220, 200, 8, '#0f1a2c', '#22344f', 3); rr(140 + k * 300, 330 + i * 260, 60, 120, 10, '#111', '#333', 3); }
        texto('CONECTA JÁ', 1000, 200, '120px Anton', 'rgba(60,255,170,0.18)');
        // sombra do culpado projetada na parede pela luz da tela (identidade escondida até o Ep. 7)
        sombraCulpado(c, t); } },
    ],
    frente: [
      { prof: 1.0, fn: t => { const c = X(), top = 1500; ret(-400, top, 2800, 1100, lg(0, top, 0, top + 600, [[0, '#2a2a2e'], [1, '#141416']]), '#000', 4);
        // notebook com barra de cópia, cabo, celular de capinha de flor
        forma([[300, top - 20], [1000, top - 20], [1060, top + 60], [240, top + 60]], '#2b3137', '#111', 4); forma([[330, top - 520], [970, top - 520], [990, top - 20], [310, top - 20]], '#1d2228', '#0a0c0e', 5);
        ret(360, top - 490, 600, 440, lg(0, top - 490, 0, top - 50, [[0, '#0e2a1c'], [1, '#08160f']]));
        const pr = Math.min(1, Math.max(0, (t - (window.TPROG || 0)) / 4)); texto('COPIANDO ARQUIVOS...', 660, top - 380, 'bold 34px "Courier New"', '#3cff9a'); rr(420, top - 320, 480, 40, 8, null, '#3cff9a', 3); ret(426, top - 314, 468 * pr, 28, '#3cff9a');
        ['fotos_familia/', 'contatos.vcf', 'conversas/juninho', 'apelidos.txt'].forEach((s, i) => { if (pr > i * 0.22) texto(s, 400, top - 230 + i * 44, '28px "Courier New"', 'rgba(60,255,154,0.8)', 'left'); });
        traco([[1000, top + 20], [1150, top + 80, 1300, top + 40]], '#ddd', 10);
        c.save(); c.translate(1420, top + 10); c.rotate(0.25); rr(-70, -130, 140, 260, 26, '#f3a6c4', '#a05070', 4); rr(-58, -118, 116, 236, 20, '#0b141a'); c.restore();
        // mãos misteriosas com relógio dourado (rosto nunca aparece)
        const mv = Math.sin(t * 2) * 6;
        capsula(1700, top + 400, 1500, top + 60 + mv, 70, 55, '#1d1d24', '#000', 5); elipse(1500, top + 40 + mv, 60, 52, '#c08a64', '#6a3a20', 4);
        forma([[1530, top + 80 + mv], [1600, top + 70 + mv], [1610, top + 120 + mv], [1540, top + 130 + mv]], lg(1530, 0, 1610, 0, [[0, '#ffe08a'], [0.5, '#c99a2a'], [1, '#8a6410']]), '#5a3e08', 4);
        elipse(1570, top + 100 + mv, 22, 22, '#1a1a1a', '#c99a2a', 4); const brilho = (Math.sin(t * 3) + 1) / 2; elipse(1560, top + 92 + mv, 8 * brilho, 4 * brilho, 'rgba(255,255,255,0.9)');
        capsula(-200, top + 400, 200, top + 60, 70, 55, '#1d1d24', '#000', 5); elipse(210, top + 40, 60, 52, '#c08a64', '#6a3a20', 4);
      } },
    ],
    luz: t => { const c = X(); c.globalCompositeOperation = 'screen'; c.fillStyle = rg(660, 1200, 50, 900, [[0, 'rgba(60,255,154,0.35)'], [1, 'rgba(60,255,154,0)']]); c.fillRect(-400, 0, 2800, 2600); c.globalCompositeOperation = 'source-over'; },
  };
}
