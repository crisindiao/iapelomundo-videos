// Cenários reutilizáveis da Vila Aurora. Cada um devolve { grupo, luzes, marcas } — "marcas" são posições nomeadas
// (cadeira, porta, mesa...) que os episódios usam para posicionar personagens e câmeras.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from './textures.js';

const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const M = (g, mat) => sh(new THREE.Mesh(g, mat));
const rb = (w, h, d, mat, r = 0.01) => M(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2.1)), mat);
const pbr = (t, o = {}) => new THREE.MeshPhysicalMaterial({ map: t.map, normalMap: t.normalMap, roughness: 0.7, ...o });
const cor = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, ...o });
const lathe = (pts, mat, seg = 32) => M(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

function sala(g, w, d, h, matParede, matPiso, matTeto) {
  const piso = M(new THREE.PlaneGeometry(w, d), matPiso); piso.rotation.x = -Math.PI / 2; g.add(piso);
  const fundo = M(new THREE.PlaneGeometry(w, h), matParede); at(fundo, 0, h / 2, -d / 2); g.add(fundo);
  const esq = M(new THREE.PlaneGeometry(d, h), matParede); at(esq, -w / 2, h / 2, 0, Math.PI / 2); g.add(esq);
  const dir = M(new THREE.PlaneGeometry(d, h), matParede); at(dir, w / 2, h / 2, 0, -Math.PI / 2); g.add(dir);
  const teto = M(new THREE.PlaneGeometry(w, d), matTeto || cor(0xf2ede4, 0.9)); teto.rotation.x = Math.PI / 2; teto.position.y = h; g.add(teto);
  const rodape = cor(0xf4efe6, 0.5); [[0, -d / 2 + 0.01, 0, w], [-w / 2 + 0.01, 0, Math.PI / 2, d], [w / 2 - 0.01, 0, Math.PI / 2, d]].forEach(([x, z, r, L]) => { const b = rb(L, 0.1, 0.02, rodape, 0.005); at(b, x, 0.05, z, r); g.add(b); });
}
function cadeira(matMadeira, estofado) {
  const c = new THREE.Group(); const ass = rb(0.44, 0.05, 0.42, matMadeira, 0.01); ass.position.y = 0.46; c.add(ass);
  if (estofado) { const e = rb(0.4, 0.04, 0.38, estofado, 0.018); e.position.y = 0.5; c.add(e); }
  [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([x, z]) => { const p = lathe([[0.018, 0], [0.022, 0.15], [0.016, 0.3], [0.02, 0.44]], matMadeira, 12); p.position.set(x, 0, z); c.add(p); });
  [-0.19, 0.19].forEach(x => { const p = rb(0.035, 0.5, 0.035, matMadeira, 0.008); p.position.set(x, 0.72, -0.19); c.add(p); });
  for (let i = 0; i < 3; i++) { const t = rb(0.4, 0.05, 0.02, matMadeira, 0.008); t.position.set(0, 0.62 + i * 0.13, -0.19); c.add(t); }
  return c;
}
function planta(vaso = 0xb8643c) {
  const p = new THREE.Group(); p.add(lathe([[0, 0], [0.09, 0], [0.12, 0.2], [0.13, 0.22], [0.12, 0.23]], cor(vaso, 0.7)));
  const folha = cor(0x2f6b34, 0.6, 0, { side: THREE.DoubleSide }); TX.setSeed(9);
  for (let i = 0; i < 14; i++) { const f = M(new THREE.SphereGeometry(0.06, 12, 8), folha); f.scale.set(0.5, 0.12, 1.6); const a = i / 14 * Math.PI * 2; f.position.set(Math.cos(a) * 0.08, 0.3 + TX.rnd() * 0.15, Math.sin(a) * 0.08); f.rotation.set(0.6 + TX.rnd() * 0.4, -a + Math.PI / 2, 0); p.add(f); }
  return p;
}
function quadro(w, h, desenha, moldura = 0x5a3a22) {
  const q = new THREE.Group(); q.add(rb(w + 0.05, h + 0.05, 0.03, cor(moldura, 0.5)));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: TX.desenho(256, Math.round(256 * h / w), desenha), roughness: 0.6 })); p.position.z = 0.017; q.add(p); return q;
}

// ============ COZINHA DA DONA CIDA (noite) ============
export function cozinha() {
  const g = new THREE.Group();
  sala(g, 4.6, 4.2, 2.7, pbr(TX.reboco('#e6d6bd', [3, 2]), { roughness: 0.9 }), pbr(TX.azulejo('#b9a58a', '#8f7d66', 6, [5, 5]), { roughness: 0.35, clearcoat: 0.3 }));
  const az = M(new THREE.PlaneGeometry(3.4, 0.7), pbr(TX.azulejo('#e3eef0', '#bccacc', 10, [5, 1]), { roughness: 0.2, clearcoat: 0.6 })); az.position.set(-0.4, 1.25, -2.09); g.add(az);
  // bancada com armários, pia e fogão
  const madB = pbr(TX.madeira('#e9e1d2', false, [1, 1]), { roughness: 0.5 }), puxador = cor(0xc0c0c0, 0.25, 1);
  const banc = rb(3.0, 0.88, 0.6, madB, 0.01); at(banc, -0.6, 0.44, -1.8); g.add(banc);
  const tampo = rb(3.06, 0.04, 0.64, cor(0x3a3a3a, 0.25, 0, { clearcoat: 0.8 }), 0.008); at(tampo, -0.6, 0.9, -1.78); g.add(tampo);
  for (let i = 0; i < 5; i++) { const x = -2.0 + i * 0.6; const lin = rb(0.006, 0.8, 0.005, cor(0x9a8f80), 0.002); at(lin, x + 0.3, 0.44, -1.495); g.add(lin); const p = rb(0.12, 0.015, 0.02, puxador, 0.005); at(p, x + 0.18, 0.74, -1.49); g.add(p); }
  const pia = rb(0.5, 0.05, 0.4, cor(0xd8d8d8, 0.15, 1), 0.02); at(pia, -1.4, 0.905, -1.78); g.add(pia);
  const tor = new THREE.Group(); const tc = M(new THREE.TorusGeometry(0.12, 0.012, 10, 24, Math.PI), cor(0xdddddd, 0.15, 1)); tc.position.y = 0.25; tor.add(tc); const tb = M(new THREE.CylinderGeometry(0.014, 0.014, 0.25, 12), tc.material); tb.position.set(-0.12, 0.125, 0); tor.add(tb); at(tor, -1.28, 0.92, -1.98, Math.PI / 2); g.add(tor);
  const fog = new THREE.Group(); fog.add(rb(0.6, 0.86, 0.6, cor(0xf4f4f2, 0.3, 0.1), 0.02)); fog.children[0].position.y = 0.43;
  const vidro = rb(0.46, 0.3, 0.01, cor(0x111111, 0.1, 0, { clearcoat: 1 }), 0.01); vidro.position.set(0, 0.42, 0.302); fog.add(vidro);
  [[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]].forEach(([x, z]) => { const b = M(new THREE.TorusGeometry(0.07, 0.01, 8, 24), cor(0x222222, 0.4, 0.5)); b.rotation.x = Math.PI / 2; b.position.set(x, 0.87, z); fog.add(b); });
  const pan = lathe([[0, 0], [0.12, 0], [0.13, 0.16], [0.135, 0.17]], cor(0xb5432b, 0.35, 0.3)); pan.position.set(-0.13, 0.88, 0.12); fog.add(pan);
  at(fog, 1.25, 0, -1.8); g.add(fog);
  // armário alto e geladeira antiga com ímãs
  const arm = rb(1.6, 0.6, 0.35, madB, 0.01); at(arm, -0.9, 2.05, -1.92); g.add(arm);
  const gel = new THREE.Group(); gel.add(rb(0.75, 1.75, 0.68, cor(0xf3efe6, 0.25, 0.05, { clearcoat: 0.6 }), 0.07)); gel.children[0].position.y = 0.875;
  const fr = rb(0.03, 0.4, 0.03, puxador, 0.01); fr.position.set(0.3, 1.2, 0.35); gel.add(fr); const linha = rb(0.73, 0.008, 0.005, cor(0xbbb2a2), 0.002); linha.position.set(0, 1.25, 0.342); gel.add(linha);
  ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'].forEach((c, i) => { const im = M(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 16), cor(c, 0.4)); im.rotation.x = Math.PI / 2; im.position.set(-0.2 + (i % 2) * 0.18, 1.45 - Math.floor(i / 2) * 0.16, 0.345); gel.add(im); });
  const foto = quadro(0.14, 0.18, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8ec5e8'); gr.addColorStop(1, '#f4d6a0'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.fillStyle = '#5a3a22'; q.beginPath(); q.arc(w * 0.35, h * 0.5, 30, 0, 7); q.arc(w * 0.65, h * 0.45, 34, 0, 7); q.fill(); q.fillStyle = '#fff'; q.font = 'bold 22px Arial'; q.fillText('JUNINHO', 50, h - 20); }, 0xffffff);
  foto.position.set(-0.05, 1.05, 0.35); foto.scale.setScalar(0.9); gel.add(foto);
  at(gel, -1.9, 0, -1.65, 0.35); g.add(gel);
  // janela com cortina e noite lá fora
  const jan = new THREE.Group(); const ceu = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.9), new THREE.MeshBasicMaterial({ map: TX.desenho(256, 230, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1430'); gr.addColorStop(1, '#1d2f5a'); q.fillStyle = gr; q.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(255,255,230,${Math.random()})`; q.fillRect(Math.random() * w, Math.random() * h * 0.6, 1.5, 1.5); } q.fillStyle = '#f3efd5'; q.beginPath(); q.arc(w * 0.72, h * 0.25, 16, 0, 7); q.fill(); q.fillStyle = '#0b1226'; for (let i = 0; i < 6; i++) q.fillRect(i * 45, h * (0.62 + Math.random() * 0.2), 40, h); q.fillStyle = '#ffd98a'; for (let i = 0; i < 18; i++) q.fillRect(Math.random() * w, h * 0.75 + Math.random() * h * 0.25, 4, 5); }) }));
  jan.add(ceu); const mold = cor(0xf6f2ea, 0.4); [[0, 0.47, 1.1, 0.06], [0, -0.47, 1.1, 0.08], [-0.53, 0, 0.06, 1.0], [0.53, 0, 0.06, 1.0], [0, 0, 0.03, 0.9]].forEach(([x, y, w, h]) => { const b = rb(w, h, 0.06, mold, 0.01); b.position.set(x, y, 0.02); jan.add(b); });
  const cort = new THREE.PlaneGeometry(0.42, 1.15, 24, 1); const p = cort.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.02); cort.computeVertexNormals();
  const cm = new THREE.MeshPhysicalMaterial({ map: TX.tecido('#d9c5e8', 'algodao', 4).map, roughness: 0.9, side: THREE.DoubleSide, sheen: 0.5 });
  [-0.62, 0.62].forEach(x => { const c = M(cort, cm); c.position.set(x, -0.02, 0.07); jan.add(c); });
  const varao = M(new THREE.CylinderGeometry(0.012, 0.012, 1.7, 12), cor(0xb08d57, 0.3, 0.8)); varao.rotation.z = Math.PI / 2; varao.position.set(0, 0.58, 0.08); jan.add(varao);
  at(jan, 1.15, 1.75, -2.08); g.add(jan);
  // mesa com toalha xadrez, cadeiras, xícara, fruteira
  const madM = pbr(TX.madeira('#7b4a28', false, [1, 1]), { roughness: 0.45, clearcoat: 0.3 });
  const mesa = new THREE.Group(); mesa.add(rb(1.3, 0.05, 0.85, madM, 0.012)); mesa.children[0].position.y = 0.76;
  [[-0.58, -0.36], [0.58, -0.36], [-0.58, 0.36], [0.58, 0.36]].forEach(([x, z]) => { const pe = lathe([[0.025, 0], [0.032, 0.1], [0.02, 0.35], [0.035, 0.5], [0.03, 0.74]], madM, 14); pe.position.set(x, 0, z); mesa.add(pe); });
  const xad = TX.desenho(256, 256, (q, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { q.fillStyle = (x + y) % 2 ? '#b83a2e' : '#f3ece0'; q.fillRect(x * 32, y * 32, 32, 32); } q.fillStyle = 'rgba(184,58,46,0.35)'; for (let i = 0; i < 8; i++) { q.fillRect(i * 32 + 12, 0, 8, h); q.fillRect(0, i * 32 + 12, w, 8); } });
  const toa = new THREE.PlaneGeometry(1.0, 0.7, 30, 20); const tp = toa.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i); tp.setZ(i, 0.003 * Math.sin(x * 25) * Math.sin(y * 31)); } toa.computeVertexNormals();
  const tm = M(toa, new THREE.MeshPhysicalMaterial({ map: xad, roughness: 0.85, sheen: 0.4 })); tm.rotation.x = -Math.PI / 2; tm.position.y = 0.787; mesa.add(tm);
  const xic = new THREE.Group(); xic.add(lathe([[0, 0], [0.03, 0], [0.042, 0.06], [0.044, 0.07], [0.038, 0.07], [0.032, 0.01]], cor(0xffffff, 0.2, 0, { clearcoat: 1 }), 24)); const al = M(new THREE.TorusGeometry(0.02, 0.006, 8, 16), xic.children[0].material); al.position.set(0.045, 0.035, 0); al.rotation.y = 0; xic.add(al);
  const cafe = new THREE.Mesh(new THREE.CircleGeometry(0.037, 24), cor(0x3a1d0c, 0.1)); cafe.rotation.x = -Math.PI / 2; cafe.position.y = 0.06; xic.add(cafe); const pires = lathe([[0, 0], [0.07, 0.004], [0.08, 0.012]], xic.children[0].material, 24); xic.add(pires);
  at(xic, 0.33, 0.79, 0.05); mesa.add(xic);
  const frut = new THREE.Group(); frut.add(lathe([[0, 0], [0.06, 0], [0.13, 0.06], [0.14, 0.07]], cor(0xc9a56a, 0.5), 24)); [[0xf2c230, 0.04, 0.06], [0xd6402e, -0.04, 0.07], [0xf28c28, 0, 0.1], [0x6aa84f, 0.06, 0.09]].forEach(([c, x, y]) => { const f = M(new THREE.SphereGeometry(0.045, 16, 12), cor(c, 0.4, 0, { clearcoat: 0.4 })); f.position.set(x, y, (Math.random() - 0.5) * 0.06); frut.add(f); }); at(frut, -0.35, 0.79, -0.18); mesa.add(frut);
  at(mesa, 0, 0, 0.3); g.add(mesa);
  const cad1 = cadeira(madM, cor(0x8e6bb8, 0.85)); at(cad1, 0, 0, -0.32, 0); g.add(cad1);
  const cad2 = cadeira(madM, cor(0x8e6bb8, 0.85)); at(cad2, 0.95, 0, 0.35, -Math.PI / 2); g.add(cad2);
  const pl = planta(); at(pl, 2.0, 0, -1.7); g.add(pl);
  const rel = new THREE.Group(); const rc = lathe([[0, 0], [0.19, 0], [0.2, 0.03], [0.19, 0.045]], cor(0x7b4a28, 0.4), 32); rc.rotation.x = Math.PI / 2; rel.add(rc);
  const mostr = new THREE.Mesh(new THREE.CircleGeometry(0.18, 48), new THREE.MeshStandardMaterial({ map: TX.desenho(256, 256, (q, w, h) => { q.fillStyle = '#fbf7ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#222'; q.font = 'bold 26px Georgia'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; q.fillText(i, 128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); } }) })); mostr.position.z = 0.046; rel.add(mostr);
  const ph = rb(0.012, 0.09, 0.004, cor(0x111111), 0.002); ph.geometry.translate(0, 0.045, 0); ph.position.z = 0.05; const pm = rb(0.008, 0.14, 0.004, cor(0x111111), 0.002); pm.geometry.translate(0, 0.07, 0); pm.position.z = 0.052; rel.add(ph, pm);
  at(rel, 0.05, 2.25, -2.08); g.add(rel);
  // luminária pendente (luz prática quente) + luz lilás de recorte + luar azul pela janela
  const lum = new THREE.Group(); const cupula = lathe([[0.04, 0.25], [0.08, 0.2], [0.22, 0.02], [0.23, 0]], cor(0x6e3c63, 0.5, 0, { side: THREE.DoubleSide })); lum.add(cupula);
  const fio = M(new THREE.CylinderGeometry(0.004, 0.004, 0.7, 6), cor(0x111111)); fio.position.y = 0.6; lum.add(fio);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1d0 })); lamp.position.y = 0.06; lum.add(lamp); at(lum, 0, 1.95, 0.3); g.add(lum);
  const L1 = new THREE.SpotLight(0xffc98a, 18, 6, 1.1, 0.6, 1.6); L1.position.set(0, 1.98, 0.3); L1.target.position.set(0, 0, 0.3); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -0.0005; L1.shadow.radius = 4; g.add(L1, L1.target);
  const L2 = new THREE.PointLight(0xb37cff, 2.2, 6, 1.6); L2.position.set(-1.7, 1.5, 1.4); g.add(L2);
  const L3 = new THREE.DirectionalLight(0x6f8cff, 0.9); L3.position.set(1.2, 2.4, -3.5); L3.target.position.set(0, 1, 0.3); g.add(L3, L3.target);
  const L4 = new THREE.HemisphereLight(0x9aa6c8, 0x3a2a20, 0.25); g.add(L4);
  return { grupo: g, luzes: { L1, L2, L3, L4 }, marcas: { cadeira: [0, -0.32], mesa: [0, 0.3], celular: [0, 1.0, 0.1] }, relogio: [ph, pm], fundo: 0x0b1226, grade: { lift: [0.02, 0.0, 0.04], gain: [1.05, 0.98, 1.08] } };
}

// ============ ESCRITÓRIO DO BENÊ (manhã, em cima da padaria) ============
export function escritorio() {
  const g = new THREE.Group();
  sala(g, 4.6, 4.4, 2.8, pbr(TX.reboco('#2f4f44', [3, 2]), { roughness: 0.95 }), pbr(TX.madeira('#6b4428', true, [3, 4]), { roughness: 0.55, clearcoat: 0.25 }));
  const madE = pbr(TX.madeira('#4e2f1a', false, [1, 1]), { roughness: 0.45, clearcoat: 0.35 });
  // mesa do detetive com gavetas, luminária verde de banqueiro, caderninho, telefone
  const mesa = new THREE.Group(); const tampo = rb(1.7, 0.06, 0.85, madE, 0.015); tampo.position.y = 0.77; mesa.add(tampo);
  [-0.62, 0.62].forEach(x => { const gv = rb(0.42, 0.72, 0.78, madE, 0.012); gv.position.set(x, 0.37, 0); mesa.add(gv); for (let i = 0; i < 3; i++) { const fr = rb(0.38, 0.2, 0.01, madE, 0.008); fr.position.set(x, 0.14 + i * 0.23, 0.395); mesa.add(fr); const pu = rb(0.08, 0.015, 0.02, cor(0xb08d57, 0.3, 0.9), 0.006); pu.position.set(x, 0.17 + i * 0.23, 0.405); mesa.add(pu); } });
  const lumB = new THREE.Group(); lumB.add(lathe([[0, 0], [0.08, 0], [0.08, 0.02], [0.02, 0.03]], cor(0xb08d57, 0.25, 1))); const haste = M(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 10), cor(0xb08d57, 0.25, 1)); haste.position.y = 0.17; lumB.add(haste);
  const cup = M(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 24, 1, true, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0x0f6b3e, roughness: 0.1, transmission: 0, clearcoat: 1, side: THREE.DoubleSide, emissive: 0x0a3a20, emissiveIntensity: 0.6 })); cup.rotation.z = Math.PI / 2; cup.rotation.x = Math.PI; cup.position.y = 0.34; lumB.add(cup);
  at(lumB, 0.55, 0.8, -0.18); mesa.add(lumB);
  const tel = new THREE.Group(); tel.add(rb(0.2, 0.06, 0.16, cor(0x1a1a1a, 0.3, 0, { clearcoat: 0.8 }), 0.02)); const fone = rb(0.22, 0.035, 0.05, tel.children[0].material, 0.016); fone.position.y = 0.05; tel.add(fone); at(tel, -0.55, 0.83, -0.15, 0.3); mesa.add(tel);
  const papeis = TX.desenho(128, 170, (q, w, h) => { q.fillStyle = '#f7f3e6'; q.fillRect(0, 0, w, h); q.fillStyle = '#556'; for (let i = 0; i < 14; i++) q.fillRect(12, 18 + i * 10, w - 24 - (i % 3) * 18, 3); });
  for (let i = 0; i < 4; i++) { const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), new THREE.MeshStandardMaterial({ map: papeis, roughness: 0.9 })); pp.rotation.set(-Math.PI / 2, 0, (Math.random() - 0.5) * 0.5); pp.position.set(-0.1 + i * 0.05, 0.801 + i * 0.001, 0.12); mesa.add(pp); }
  const xic = lathe([[0, 0], [0.035, 0], [0.042, 0.09], [0.038, 0.09], [0.031, 0.01]], cor(0xf4f1ea, 0.3, 0, { clearcoat: 1 }), 20); xic.position.set(0.25, 0.8, 0.2); mesa.add(xic);
  at(mesa, 0, 0, -0.2); g.add(mesa);
  // cadeira do detetive (couro)
  const couro = cor(0x5a2e1a, 0.4, 0, { clearcoat: 0.5, sheen: 0.4 }); const cad = new THREE.Group(); const ass = rb(0.5, 0.1, 0.48, couro, 0.04); ass.position.y = 0.48; cad.add(ass); const enc = rb(0.5, 0.65, 0.1, couro, 0.05); enc.position.set(0, 0.85, -0.22); cad.add(enc);
  const pe = M(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 12), cor(0x222222, 0.3, 0.8)); pe.position.y = 0.22; cad.add(pe); for (let i = 0; i < 5; i++) { const b = rb(0.3, 0.03, 0.04, pe.material, 0.01); b.rotation.y = i / 5 * Math.PI * 2; b.position.y = 0.04; b.geometry.translate(0.15, 0, 0); cad.add(b); }
  at(cad, 0, 0, -0.92); g.add(cad);
  // quadro de cortiça com pistas e barbante vermelho
  const qd = new THREE.Group(); qd.add(rb(1.8, 1.2, 0.04, cor(0x5a3a22, 0.5), 0.01)); const ct = M(new THREE.PlaneGeometry(1.7, 1.1), pbr(TX.cortica(), { roughness: 0.95 })); ct.position.z = 0.021; qd.add(ct);
  const pistas = [[-0.6, 0.3, 'GOLPE', 0.05], [0.1, 0.35, 'PIX R$ 4.800', -0.06], [0.6, 0.25, '?', 0.08], [-0.45, -0.25, 'Nº NOVO', -0.04], [0.15, -0.2, 'VILA AURORA', 0.03], [0.62, -0.3, 'JUNINHO\nPÉ DE PANO', -0.07]];
  const pontos = [];
  pistas.forEach(([x, y, txt, r]) => { const papel = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshStandardMaterial({ map: TX.desenho(160, 115, (q, w, h) => { q.fillStyle = txt === '?' ? '#fff3a8' : '#f7f3e6'; q.fillRect(0, 0, w, h); q.fillStyle = '#222'; q.font = 'bold 20px "Courier New"'; q.textAlign = 'center'; txt.split('\n').forEach((l, i, a) => q.fillText(l, w / 2, h / 2 + 7 + (i - (a.length - 1) / 2) * 24)); }), roughness: 0.9 }));
    papel.position.set(x, y, 0.03); papel.rotation.z = r; qd.add(papel); const pin = M(new THREE.SphereGeometry(0.014, 12, 8), cor(0xd62828, 0.3, 0, { clearcoat: 1 })); pin.position.set(x, y + 0.08, 0.045); qd.add(pin); pontos.push(new THREE.Vector3(x, y + 0.08, 0.05)); });
  const fio = (a, b) => { const c = new THREE.LineCurve3(pontos[a], pontos[b]); const m = M(new THREE.TubeGeometry(c, 4, 0.0035, 6), cor(0xc0392b, 0.6)); qd.add(m); };
  fio(0, 1); fio(1, 2); fio(0, 3); fio(3, 4); fio(4, 5); fio(1, 4); fio(2, 5);
  at(qd, -0.3, 1.75, -2.17); g.add(qd);
  // estante com livros, arquivo de aço, cabideiro com chapéu
  const est = new THREE.Group(); [0, 0.4, 0.8, 1.2, 1.6].forEach(y => { const pr = rb(0.9, 0.03, 0.3, madE, 0.006); pr.position.y = y + 0.2; est.add(pr); }); [-0.45, 0.45].forEach(x => { const l = rb(0.03, 1.65, 0.3, madE, 0.006); l.position.set(x, 1.0, 0); est.add(l); });
  TX.setSeed(21); [0.2, 0.6, 1.0, 1.4].forEach(y => { let x = -0.42; while (x < 0.38) { const w = 0.03 + TX.rnd() * 0.04, h = 0.24 + TX.rnd() * 0.1; const lv = rb(w, h, 0.22, cor(new THREE.Color().setHSL(TX.rnd(), 0.4, 0.3 + TX.rnd() * 0.2), 0.7), 0.004); lv.position.set(x + w / 2, y + 0.215 + h / 2, 0); lv.rotation.z = TX.rnd() < 0.1 ? 0.2 : 0; est.add(lv); x += w + 0.004; } });
  at(est, 1.8, 0, -1.95, -0.25); g.add(est);
  const arq = new THREE.Group(); arq.add(rb(0.45, 1.3, 0.6, cor(0x7d8a8c, 0.35, 0.7), 0.01)); arq.children[0].position.y = 0.65; for (let i = 0; i < 4; i++) { const pu = rb(0.12, 0.02, 0.03, cor(0xcfcfcf, 0.2, 1), 0.006); pu.position.set(0, 0.25 + i * 0.3, 0.31); arq.add(pu); } at(arq, -1.85, 0, -1.8, 0.3); g.add(arq);
  const cab = new THREE.Group(); cab.add(lathe([[0, 0], [0.18, 0], [0.18, 0.03], [0.02, 0.05], [0.02, 1.75], [0.03, 1.78]], madE, 20));
  const chap = new THREE.Group(); chap.add(lathe([[0, 0.16], [0.08, 0.15], [0.1, 0.06], [0.11, 0.02], [0.2, 0.01], [0.21, 0]], cor(0x2f4a24, 0.8, 0, { sheen: 0.6 }), 32)); const fx = M(new THREE.CylinderGeometry(0.106, 0.11, 0.03, 32), cor(0x1a1a1a, 0.6)); fx.position.y = 0.04; chap.add(fx); chap.position.set(0.06, 1.7, 0); chap.rotation.z = -0.3; cab.add(chap);
  at(cab, -1.9, 0, 0.8); g.add(cab);
  // janela com persiana (luz da manhã recortada em faixas) e porta de vidro fosco
  const jan = new THREE.Group(); const ext = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshBasicMaterial({ color: 0xfff1cf })); jan.add(ext);
  for (let i = 0; i < 18; i++) { const r = rb(1.22, 0.045, 0.01, cor(0xe8e2d4, 0.5), 0.004); r.position.set(0, -0.68 + i * 0.078, 0.06); r.rotation.x = -0.7; jan.add(r); }
  at(jan, 2.29, 1.6, -0.3, -Math.PI / 2); g.add(jan);
  const porta = new THREE.Group(); const folha = new THREE.Group(); folha.add(rb(0.9, 2.05, 0.05, madE, 0.01)); folha.children[0].position.set(0.45, 1.025, 0);
  const vid = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshPhysicalMaterial({ map: TX.desenho(256, 300, (q, w, h) => { q.fillStyle = '#d9dfd6'; q.fillRect(0, 0, w, h); q.fillStyle = '#1c3d2c'; q.font = 'bold 30px Georgia'; q.textAlign = 'center'; q.fillText('BENÊ ROCHA', w / 2, 120); q.font = '20px Georgia'; q.fillText('DETETIVE', w / 2, 160); q.fillText('DA GRANA', w / 2, 190); }), roughness: 0.4, transmission: 0, emissive: 0xffffff, emissiveIntensity: 0.12 })); vid.position.set(0.45, 1.45, 0.03); folha.add(vid);
  const mac = M(new THREE.SphereGeometry(0.035, 16, 12), cor(0xc9a227, 0.25, 1)); mac.position.set(0.8, 1.0, 0.05); folha.add(mac); porta.add(folha); at(porta, 1.2, 0, 2.18, Math.PI); g.add(porta);
  // luz do sol pela persiana (com sombra), luz verde da luminária, preenchimento e recorte
  const sol = new THREE.SpotLight(0xffe2a8, 90, 12, 0.6, 0.35, 1.2); sol.position.set(4.5, 2.4, -0.3); sol.target.position.set(0.2, 1.0, -0.4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; g.add(sol, sol.target);
  const verde = new THREE.PointLight(0x5dffa0, 0.6, 2, 1.8); verde.position.set(0.55, 1.1, -0.38); g.add(verde);
  const pre = new THREE.HemisphereLight(0xfff0dc, 0x4a3220, 0.9); g.add(pre);
  const rec = new THREE.DirectionalLight(0xffe7c4, 1.2); rec.castShadow = false; rec.position.set(-2, 2.5, -3); g.add(rec);
  return { grupo: g, luzes: { sol, verde, pre, rec }, marcas: { cadeira: [0, -0.92], porta: [1.65, 2.0] }, porta: folha, fundo: 0x14261f, grade: { lift: [0.01, 0.01, 0.0], gain: [1.08, 1.02, 0.94] } };
}
