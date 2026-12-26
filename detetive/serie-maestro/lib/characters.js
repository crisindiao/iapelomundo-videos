// Elenco fixo da série. Cada ficha descreve aparência; o rig (rig.js) monta igual em todos os episódios.
import * as THREE from 'three';
import * as TX from './textures.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const metal = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: 1, clearcoat: 0.5 });

function oculos(cab, R, mesh, arco, V, tipo) {
  const g = new THREE.Group(); cab.add(g); const m = tipo === 'redondo' ? metal(0xc8a96a) : new THREE.MeshPhysicalMaterial({ color: 0x0d0d0d, roughness: 0.25, clearcoat: 1 });
  const ex = R.l * 0.36, ey = R.a * 0.12, ez = R.p * 0.95, w = R.l * 0.24, h = tipo === 'redondo' ? w : w * 0.72, esp = tipo === 'redondo' ? 0.0035 : 0.0075;
  [-1, 1].forEach(s => {
    const forma = new THREE.Shape(); if (tipo === 'redondo') forma.absarc(0, 0, w, 0, Math.PI * 2); else { forma.moveTo(-w, -h); forma.lineTo(w, -h); forma.quadraticCurveTo(w * 1.1, 0, w, h); forma.lineTo(-w, h); forma.quadraticCurveTo(-w * 1.1, 0, -w, -h); }
    const furo = new THREE.Path(); if (tipo === 'redondo') furo.absarc(0, 0, w - esp * 1.6, 0, Math.PI * 2, true); else { const k = esp * 1.3; furo.moveTo(-w + k, -h + k); furo.lineTo(w - k, -h + k); furo.lineTo(w - k, h - k); furo.lineTo(-w + k, h - k); }
    forma.holes.push(furo);
    const aro = mesh(new THREE.ExtrudeGeometry(forma, { depth: esp, bevelEnabled: true, bevelSize: esp * 0.3, bevelThickness: esp * 0.3, bevelSegments: 2 }), m); aro.position.set(s * ex, ey, ez); aro.rotation.y = s * 0.12; g.add(aro);
    const lente = new THREE.Mesh(new THREE.CircleGeometry(w, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0, clearcoat: 1 })); lente.position.set(s * ex, ey, ez + 0.002); lente.scale.y = h / w; g.add(lente);
    g.add(mesh(arco([[s * (ex + w), ey + h * 0.5, ez], [s * R.l * 0.98, ey + h * 0.4, R.p * 0.3], [s * R.l * 0.95, ey - R.a * 0.05, -R.p * 0.25]], esp * 0.6), m));
  });
  g.add(mesh(arco([[-ex + w, ey + h * 0.3, ez + 0.004], [0, ey + h * 0.45, ez + 0.012], [ex - w, ey + h * 0.3, ez + 0.004]], esp * 0.6), m));
  return g;
}
const botao = (mesh, x, y, z, r = 0.006, cor = 0xf1ece0) => { const b = mesh(new THREE.CylinderGeometry(r, r, 0.004, 16), std(cor, 0.3)); b.rotation.x = Math.PI / 2; b.position.set(x, y, z); return b; };

export const ELENCO = {
  // DONA CIDA, 67 — doce, orgulhosa. Cabelo grisalho cacheado curto, óculos redondos dourados, vestido florido azul, xale lilás.
  cida: {
    nome: 'Dona Cida', altura: 1.52, largura: 1.12, cabecaEsc: 1.32, pele: '#c98f6a', olho: '#5a3a22', labio: 0x9c5b56, corCabelo: '#c9c6c2', corSobr: '#a8a39c', bochechaRosa: true,
    rosto: { mandibula: 0.18, queixo: 0.15, bochecha: 0.22, testa: 0.05, queixoLongo: 0.02 }, nariz: { l: 1.15, a: 1.0, p: 1.05 }, punhoPele: true,
    perfilQuadril: [[0.19, -0.04], [0.2, 0.05], [0.18, 0.15], [0.155, 0.26]],
    roupa: mt => { const v = TX.floral(); const vest = new THREE.MeshPhysicalMaterial({ map: v.map, normalMap: v.normalMap, roughness: 0.8, sheen: 0.3 });
      return { mats: { tronco: vest, manga: vest, perna: mt('#c98f6a', 'algodao', 1), canela: mt('#b98262', 'algodao', 1), sapato: new THREE.MeshPhysicalMaterial({ color: 0x3a2418, roughness: 0.35, clearcoat: 0.6 }) },
        extra: ({ J, s, L, mesh, torso }) => {
          const saia = mesh(torso([[0.2 * L, 0.02 * s], [0.24 * L, -0.2 * s], [0.27 * L, -0.42 * s], [0.265 * L, -0.48 * s]], 0.78), vest); J.quadril.add(saia);
          const xale = mesh(torso([[0.06, 0.29 * s], [0.13 * L, 0.27 * s], [0.2 * L, 0.2 * s], [0.215 * L, 0.1 * s], [0.2 * L, 0.02 * s]], 0.8, 0.9), mt('#a67fd0', 'algodao', 4)); xale.position.y = -0.04 * s; J.peito.add(xale);
        } }; },
    cabelo: ({ cab, R, cabGeo, casca, ruido3, mesh, matCabelo }) => {
      const g = casca(cabGeo, 0.008, v => 0.009 * Math.abs(ruido3(v, 110)) + 0.004 * Math.abs(ruido3(v, 210)), v => v.y > R.a * 0.4 || (v.z < R.p * 0.15 && v.y > -R.a * 0.3));
      cab.add(mesh(g, matCabelo('#a9a6a2')));
    },
    acessorioCabeca: ({ cab, R, mesh, arco, V }) => oculos(cab, R, mesh, arco, V, 'redondo'),
  },
  // LIA, 19 — rápida, curiosa. Coque crespo alto, jaqueta jeans, camiseta amarela, crachá, fone no pescoço.
  lia: {
    nome: 'Lia', altura: 1.6, largura: 0.92, cabecaEsc: 1.28, pele: '#7a4a2c', olho: '#2a1a0e', labio: 0x6e3a32, corCabelo: '#1a0f08',
    rosto: { mandibula: 0.3, queixo: 0.2, bochecha: 0.08, testa: 0.04, queixoLongo: 0.05 }, nariz: { l: 1.2, a: 0.9, p: 0.95 }, punhoPele: true,
    roupa: mt => ({ mats: { tronco: mt('#f2c230', 'algodao', 4), manga: mt('#4a6fa5', 'jeans', 3), perna: mt('#2d3e5c', 'jeans', 3), sapato: std(0xf4f4f4, 0.5) },
      extra: ({ J, s, L, mesh, torso }) => {
        const jaq = mtJeans(mt); const jt = mesh(torso([[0.15 * L, -0.02 * s], [0.175 * L, 0.08 * s], [0.195 * L, 0.16 * s], [0.18 * L, 0.22 * s], [0.12 * L, 0.26 * s]], 0.76, 0.7), jaq); jt.position.y = -0.04 * s; J.peito.add(jt);
        const jb = mesh(torso([[0.165 * L, 0.06 * s], [0.16 * L, 0.15 * s], [0.15 * L, 0.26 * s]], 0.74, 0.7), jaq); J.quadril.add(jb);
        const cr = mesh(new RoundedBoxGeometry(0.05 * s, 0.07 * s, 0.004, 2, 0.004), new THREE.MeshStandardMaterial({ map: TX.desenho(64, 90, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f7a4d'; g.fillRect(0, 0, w, 24); g.fillStyle = '#fff'; g.font = 'bold 12px Arial'; g.fillText('CONECTA', 6, 16); g.fillStyle = '#333'; g.fillText('LIA', 20, 60); }) }));
        cr.position.set(0.07 * s, 0.1 * s, 0.13 * s); J.peito.add(cr);
        const fone = mesh(new THREE.TorusGeometry(0.075 * s, 0.014 * s, 10, 28, Math.PI * 1.2), std(0x111111, 0.35)); fone.position.set(0, 0.25 * s, 0.02); fone.rotation.set(Math.PI / 2 + 0.5, 0, -Math.PI * 0.1); J.peito.add(fone);
        [-1, 1].forEach(l => { const c = mesh(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.025 * s, 20), std(0x111111, 0.35)); c.rotation.z = Math.PI / 2; c.position.set(l * 0.07 * s, 0.24 * s, 0.07 * s); J.peito.add(c); });
      } }),
    cabelo: ({ cab, R, cabGeo, casca, ruido3, mesh, matCabelo }) => {
      const mat = matCabelo('#1a0f08');
      cab.add(mesh(casca(cabGeo, 0.01, v => 0.008 * Math.abs(ruido3(v, 120)), v => v.y > R.a * 0.36 || (v.z < R.p * 0.2 && v.y > -R.a * 0.2)), mat));
      const coque = new THREE.SphereGeometry(R.l * 0.62, 48, 36); const p = coque.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.09 * Math.abs(ruido3(v, 120)) + 0.05 * Math.abs(ruido3(v, 260)); p.setXYZ(i, v.x * k, v.y * k * 0.88, v.z * k); }
      coque.computeVertexNormals(); const c = mesh(coque, mat); c.position.set(0, R.a * 1.05, -R.p * 0.15); cab.add(c);
    },
  },
  // BENÊ ROCHA, 45 — detetive, ex-bancário. Pardo, grisalho nas têmporas, barba curta, óculos de aro grosso, jaqueta de veludo verde-musgo, gravata dourada.
  bene: {
    nome: 'Benê', altura: 1.74, largura: 1.06, cabecaEsc: 1.27, pele: '#a8754f', olho: '#3b2614', labio: 0x7e4a3c, corCabelo: '#2b2622', corSobr: '#241f1b', sobrGrossa: 1.3,
    rosto: { mandibula: 0.12, queixo: 0.28, bochecha: 0.05, testa: 0.1, queixoLongo: 0.1, nuca: 0.92 }, nariz: { l: 1.05, a: 1.3, p: 1.2 },
    roupa: mt => ({ mats: { tronco: mt('#f2f1ec', 'algodao', 5), manga: mt('#3f5a2f', 'veludo', 3), perna: mt('#2b2b30', 'algodao', 4), sapato: new THREE.MeshPhysicalMaterial({ color: 0x4a2a16, roughness: 0.3, clearcoat: 0.8 }) },
      extra: ({ J, s, L, mesh, torso, arco }) => {
        const vel = mt('#3f5a2f', 'veludo', 3);
        const jt = mesh(torso([[0.152 * L, -0.02 * s], [0.178 * L, 0.08 * s], [0.198 * L, 0.16 * s], [0.183 * L, 0.22 * s], [0.12 * L, 0.26 * s], [0.07, 0.29 * s]], 0.76, 0.55), vel); jt.position.y = -0.04 * s; J.peito.add(jt);
        const jb = mesh(torso([[0.172 * L, -0.06 * s], [0.172 * L, 0.06 * s], [0.162 * L, 0.15 * s], [0.152 * L, 0.26 * s]], 0.74, 0.55), vel); J.quadril.add(jb);
        const gr = new THREE.Shape(); gr.moveTo(-0.012 * s, 0); gr.lineTo(0.012 * s, 0); gr.lineTo(0.026 * s, -0.28 * s); gr.lineTo(0, -0.32 * s); gr.lineTo(-0.026 * s, -0.28 * s); gr.closePath();
        const gm = mesh(new THREE.ExtrudeGeometry(gr, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002 }), new THREE.MeshPhysicalMaterial({ color: 0xc9961c, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color(0xffe08a) })); gm.position.set(0.004, 0.22 * s, 0.124 * s); gm.rotation.set(-0.12, 0, 0.06); J.peito.add(gm);
        const no = mesh(new THREE.SphereGeometry(0.016 * s, 16, 12), gm.material); no.position.set(0.004, 0.225 * s, 0.128 * s); no.scale.set(1.2, 0.9, 0.7); J.peito.add(no);
        [-1, 1].forEach(l => { const g = mesh(arco([[l * 0.012 * s, 0.245 * s, 0.11 * s], [l * 0.05 * s, 0.24 * s, 0.11 * s], [l * 0.06 * s, 0.2 * s, 0.12 * s]], 0.008 * s), mt('#f2f1ec', 'algodao', 5)); J.peito.add(g); });
        const cad = mesh(new RoundedBoxGeometry(0.06 * s, 0.085 * s, 0.012, 2, 0.004), std(0x111111, 0.6)); cad.position.set(-0.1 * s, 0.12 * s, 0.135 * s); J.peito.add(cad);
        const can = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1 * s, 12), metal(0xd4a72c)); can.position.set(-0.082 * s, 0.13 * s, 0.142 * s); J.peito.add(can);
      } }),
    cabelo: ({ cab, R, cabGeo, casca, ruido3, mesh, matCabelo, arco }) => {
      cab.add(mesh(casca(cabGeo, 0.006, v => 0.004 * Math.abs(ruido3(v, 200)), v => (v.y > R.a * 0.56 || (v.z < -R.p * 0.15 && v.y > -R.a * 0.3)) && !(Math.abs(v.x) > R.l * 0.8 && v.y < R.a * 0.45 && v.z > -R.p * 0.4)), matCabelo('#2b2622')));
      cab.add(mesh(casca(cabGeo, 0.005, v => 0.003 * Math.abs(ruido3(v, 200)), v => Math.abs(v.x) > R.l * 0.8 && v.y < R.a * 0.45 && v.y > -R.a * 0.1 && v.z > -R.p * 0.4 && v.z < R.p * 0.15), matCabelo('#9a958e')));
      cab.add(mesh(casca(cabGeo, 0.004, v => 0.002 * Math.abs(ruido3(v, 300)), v => v.y < -R.a * 0.32 && v.z > -R.p * 0.1 && Math.abs(v.x) < R.l * 0.85 && !(Math.abs(v.x) < R.l * 0.34 && v.y > -R.a * 0.6 && v.z > R.p * 0.6)), new THREE.MeshStandardMaterial({ color: 0x2e2824, roughness: 0.95 })));
      cab.add(mesh(arco([[-R.l * 0.27, -R.a * 0.33, R.p * 0.92], [0, -R.a * 0.27, R.p * 1.0], [R.l * 0.27, -R.a * 0.33, R.p * 0.92]], R.l * 0.026), new THREE.MeshStandardMaterial({ color: 0x2e2824, roughness: 0.95 })));
    },
    acessorioCabeca: ({ cab, R, mesh, arco, V }) => oculos(cab, R, mesh, arco, V, 'grosso'),
  },
};
function mtJeans(mt) { return mt('#4a6fa5', 'jeans', 3); }
