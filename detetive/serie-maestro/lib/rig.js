// Sistema de personagens: esqueleto (articulações), corpo esculpido, rosto expressivo, mãos com dedos articulados.
// Cada personagem é só uma ficha de dados (characters.js); este arquivo é compartilhado por todos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sombra = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const mesh = (g, mat) => sombra(new THREE.Mesh(g, mat));
export const matPele = cor => { const t = TX.pele(cor); return new THREE.MeshPhysicalMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.55, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xff9a8a), clearcoat: 0.05 }); };
export const matTecido = (cor, tipo = 'algodao', rep = 3) => { const t = TX.tecido(cor, tipo, rep); return new THREE.MeshPhysicalMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: tipo === 'veludo' ? 0.95 : 0.85, sheen: tipo === 'veludo' ? 1 : 0.3, sheenColor: new THREE.Color(cor).offsetHSL(0, 0, 0.25), sheenRoughness: 0.5 }); };
export const matCabelo = cor => { const t = TX.cabelo(cor); return new THREE.MeshPhysicalMaterial({ map: t.map, normalMap: t.normalMap, roughness: 0.5, sheen: 0.8, sheenColor: new THREE.Color(cor).offsetHSL(0, 0, 0.3), sheenRoughness: 0.35 }); };

// ---------- geometrias esculpidas
// cabeça: esfera deformada (queixo, mandíbula, bochechas, testa, órbitas) — parâmetros por personagem
function esculpirCabeca(p) {
  const g = new THREE.SphereGeometry(1, 72, 56), pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); let { x, y, z } = v;
    const baixo = Math.max(0, -y), frente = Math.max(0, z);
    x *= 1 - p.mandibula * baixo * baixo;                              // afina a mandíbula
    z += p.queixo * Math.pow(baixo, 3) * frente * 1.2;                  // queixo para frente
    y -= p.queixoLongo * Math.pow(baixo, 2);                            // rosto mais longo
    const bo = Math.exp(-(((Math.abs(x) - 0.52) ** 2) / 0.05 + ((y + 0.12) ** 2) / 0.04)) * frente; // bochechas
    x += Math.sign(x) * p.bochecha * bo * 0.6; z += p.bochecha * bo * 0.5;
    const testa = Math.exp(-((y - 0.32) ** 2) / 0.02) * Math.pow(frente, 3); z += p.testa * testa;  // arco da sobrancelha
    const orb = Math.exp(-(((Math.abs(x) - 0.36) ** 2) + (y - 0.12) ** 2) / 0.018) * frente; z -= 0.09 * orb; // órbitas
    if (z < 0) z *= p.nuca;                                             // achata a nuca
    pos.setXYZ(i, x * p.l, y * p.a, z * p.p);
  }
  g.computeVertexNormals(); return g;
}
// tronco por perfil (torneado) com seção elíptica
function torso(perfil, prof = 0.72, abertura = 0) {
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 48, abertura / 2, Math.PI * 2 - abertura);
  g.scale(1, 1, prof); g.computeVertexNormals(); return g;
}
function membro(r0, r1, len, seg = 20) { const g = new THREE.CylinderGeometry(r0, r1, len, seg, 6); g.translate(0, -len / 2, 0); return g; }
function arco(pts, r, seg = 24) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 8, false); }
// cabelo volumoso: casca da cabeça deslocada por ruído (cachos/fios) com recorte por função
function cascaCabelo(geo, escala, deslocar, recorte) {
  const g = geo.clone(), pos = g.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3(); g.computeVertexNormals(); const nor = g.attributes.normal;
  const idx = [], manter = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i); const d = escala + deslocar(v); manter[i] = recorte(v) ? 1 : 0; pos.setXYZ(i, v.x + n.x * d, v.y + n.y * d, v.z + n.z * d); }
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) if (manter[ix[i]] && manter[ix[i + 1]] && manter[ix[i + 2]]) idx.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ruido3 = (v, f) => Math.sin(v.x * f + 1.3) * Math.sin(v.y * f * 1.1 + 0.7) * Math.sin(v.z * f * 0.9 + 2.1);

// ---------- mão com dedos articulados (3 falanges por dedo, polegar com 2)
function criarMao(pele, lado) {
  const mao = new THREE.Group(), palma = mesh(new RoundedBoxGeometry(0.032, 0.085, 0.075, 3, 0.014), pele); palma.position.y = -0.045; mao.add(palma);
  const dedos = [];
  [[-0.026, 0.040], [-0.009, 0.046], [0.009, 0.043], [0.025, 0.034]].forEach(([z, L]) => {
    let pai = new THREE.Group(); pai.position.set(0, -0.088, z); mao.add(pai); const cad = [];
    [L * 0.45, L * 0.32, L * 0.25].forEach((l, k) => { const j = new THREE.Group(); if (k) j.position.y = -[L * 0.45, L * 0.32][k - 1]; pai.add(j);
      const f = mesh(new THREE.CapsuleGeometry(0.0085 - k * 0.0008, l, 4, 10), pele); f.position.y = -l / 2; j.add(f); cad.push(j); pai = j; });
    dedos.push(cad);
  });
  const pol = new THREE.Group(); pol.position.set(0.0, -0.03, 0.04); pol.rotation.set(0.7, 0, 0); mao.add(pol);
  const p1 = mesh(new THREE.CapsuleGeometry(0.0095, 0.022, 4, 10), pele); p1.position.y = -0.016; pol.add(p1);
  const pj = new THREE.Group(); pj.position.y = -0.03; pol.add(pj); const p2 = mesh(new THREE.CapsuleGeometry(0.0088, 0.018, 4, 10), pele); p2.position.y = -0.012; pj.add(p2);
  mao.userData = { dedos, polegar: [pol, pj], lado }; return mao;
}
function fecharMao(mao, curl, abre = 0) {
  const s = -mao.userData.lado;
  mao.userData.dedos.forEach((cad, i) => cad.forEach((j, k) => { j.rotation.x = 0; j.rotation.z = s * curl * [1.0, 1.2, 0.9][k] * (1 + i * 0.06); if (k === 0) j.rotation.x = (i - 1.5) * 0.08 * abre; }));
  mao.userData.polegar[0].rotation.z = s * curl * 0.5; mao.userData.polegar[1].rotation.z = s * curl * 0.7;
}

// ---------- rosto: olhos com íris, córnea, pálpebras; sobrancelhas; boca com lábios, dentes e língua
function criarRosto(cab, d, pele) {
  const R = d.cabeca, F = {};
  const corneaMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.02, clearcoat: 1, ior: 1.38 });
  F.olhos = [-1, 1].map(s => {
    const base = new THREE.Group(); base.position.set(s * R.l * 0.36, R.a * 0.12, R.p * 0.80); cab.add(base);
    const er = R.l * 0.17;
    const globo = new THREE.Group(); base.add(globo);
    const esf = new THREE.Mesh(new THREE.SphereGeometry(er, 32, 24), new THREE.MeshPhysicalMaterial({ map: TX.iris(d.olho).map, roughness: 0.25, clearcoat: 0.6 })); esf.rotation.y = 0; globo.add(esf);
    globo.add(new THREE.Mesh(new THREE.SphereGeometry(er * 1.03, 32, 24), corneaMat));
    const lidMat = pele;
    const sup = new THREE.Group(); base.add(sup); sup.add(sombra(new THREE.Mesh(new THREE.SphereGeometry(er * 1.09, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat)));
    const inf = new THREE.Group(); base.add(inf); inf.add(sombra(new THREE.Mesh(new THREE.SphereGeometry(er * 1.08, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat)));
    const cil = mesh(arco([[-er, er * 0.15, er * 0.9], [0, er * 0.5, er * 1.12], [er, er * 0.15, er * 0.9]], er * 0.06), new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.8 })); sup.add(cil);
    return { base, globo, sup, inf, er, s };
  });
  F.sobr = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * R.l * 0.36, R.a * 0.36, R.p * 0.86); cab.add(g);
    const w = R.l * 0.28; const m = mesh(arco([[-w * s, -0.004, -0.01], [-w * 0.3 * s, 0.01, 0.006], [w * 0.5 * s, 0.006, 0.0], [w * s, -0.012, -0.018]], R.l * 0.032 * (d.sobrGrossa || 1)), matCabelo(d.corSobr || d.corCabelo)); g.add(m); return g; });
  // nariz
  const nz = d.nariz || {}; const nar = mesh(new THREE.SphereGeometry(R.l * 0.14, 24, 18), pele); nar.scale.set(nz.l || 1, nz.a || 1.15, nz.p || 1.1); nar.position.set(0, -R.a * 0.05, R.p * 0.98); cab.add(nar);
  const ponte = mesh(new THREE.CapsuleGeometry(R.l * 0.06, R.a * 0.22, 6, 12), pele); ponte.position.set(0, R.a * 0.1, R.p * 0.93); ponte.rotation.x = -0.25; cab.add(ponte);
  [-1, 1].forEach(s => { const an = mesh(new THREE.SphereGeometry(R.l * 0.06, 16, 12), pele); an.position.set(s * R.l * 0.1, -R.a * 0.1, R.p * 0.95); cab.add(an); });
  // orelhas
  [-1, 1].forEach(s => { const o = mesh(new THREE.SphereGeometry(R.l * 0.16, 20, 16), pele); o.scale.set(0.35, 1, 0.7); o.position.set(s * R.l * 1.0, R.a * 0.02, -R.p * 0.05); o.rotation.y = s * 0.3; cab.add(o); });
  // boca
  const boca = new THREE.Group(); boca.position.set(0, -R.a * 0.4, R.p * 0.9); cab.add(boca);
  const cav = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x2a0d0d })); cav.position.z = 0.004; boca.add(cav);
  const dentes = mesh(new RoundedBoxGeometry(R.l * 0.42, R.a * 0.08, 0.02, 2, 0.008), new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.3 })); dentes.position.set(0, R.a * 0.035, 0.0); boca.add(dentes);
  const lingua = mesh(new THREE.SphereGeometry(R.l * 0.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0xa8424a, roughness: 0.5 })); lingua.scale.set(1.3, 0.4, 0.8); lingua.position.set(0, -R.a * 0.06, -0.01); boca.add(lingua);
  const labioMat = new THREE.MeshPhysicalMaterial({ color: d.labio || 0x9e5a50, roughness: 0.45, clearcoat: 0.3 });
  F.boca = { g: boca, cav, dentes, lingua, labioMat, sup: null, inf: null, w: R.l * 0.26, R, ultimo: '' };
  if (d.bochechaRosa) [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.CircleGeometry(R.l * 0.14, 24), new THREE.MeshBasicMaterial({ color: 0xff7a8a, transparent: true, opacity: 0.18, depthWrite: false })); b.position.set(s * R.l * 0.52, -R.a * 0.18, R.p * 0.86); b.rotation.y = s * 0.55; cab.add(b); });
  return F;
}
function atualizarBoca(B, aberto, sorriso, largo) {
  const k = `${aberto.toFixed(2)}${sorriso.toFixed(2)}${largo.toFixed(2)}`; if (k === B.ultimo) return; B.ultimo = k;
  const w = B.w * (1 + 0.25 * largo - 0.15 * aberto), cy = sorriso * 0.018, ab = aberto * B.R.a * 0.32;
  const curva = (y0, f, z0) => { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1; p.push(V(u * w, y0 + f(u), z0 - u * u * 0.02)); } return p; };
  const sup = curva(0.004, u => cy * u * u - 0.004 * (1 - Math.abs(u)) + (Math.abs(u) < 0.25 ? -0.002 : 0), 0.012);
  const inf = curva(-ab - 0.006, u => cy * u * u + ab * (1 - u * u) * 0.25 - (1 - u * u) * 0.004, 0.012);
  [['sup', sup, 0.0065], ['inf', inf, 0.0075]].forEach(([n, pts, r]) => { if (B[n]) { B.g.remove(B[n]); B[n].geometry.dispose(); } B[n] = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false), B.labioMat); B.g.add(B[n]); });
  B.cav.scale.set(w * 0.95, Math.max(0.002, ab * 0.55 + 0.002), 1); B.cav.position.y = -ab / 2;
  B.dentes.visible = aberto > 0.08; B.dentes.scale.x = w / B.w; B.lingua.position.y = -ab * 0.75; B.lingua.visible = aberto > 0.15;
}

// ---------- montagem do personagem
export function criarPersonagem(d) {
  const s = d.altura / 1.7, L = d.largura || 1, pele = matPele(d.pele);
  const raiz = new THREE.Group(), J = {};
  const junta = (nome, pai, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); pai.add(j); J[nome] = j; return j; };
  junta('quadril', raiz, 0, 0.92 * s, 0); junta('coluna', J.quadril, 0, 0.12 * s, 0); junta('peito', J.coluna, 0, 0.2 * s, 0);
  junta('pescoco', J.peito, 0, 0.24 * s, 0); junta('cabeca', J.pescoco, 0, 0.09 * s, 0);
  // roupa do tronco
  const roupa = d.roupa(matTecido), M = roupa.mats;
  const perfilBaixo = (d.perfilQuadril || [[0.16, -0.04], [0.17, 0.05], [0.155, 0.15], [0.14, 0.26]]).map(([r, y]) => [r * L, y * s]);
  const perfilAlto = [[0.14, -0.02], [0.165, 0.08], [0.185, 0.16], [0.17, 0.22], [0.11, 0.26], [0.055, 0.28]].map(([r, y]) => [r * L, y * s]);
  J.quadril.add(mesh(torso(perfilBaixo, 0.7), M.tronco)); { const m = mesh(torso(perfilAlto, 0.7), M.tronco); m.position.y = -0.04 * s; J.peito.add(m); }
  if (roupa.extra) roupa.extra({ J, s, L, mesh, torso, arco, matTecido });
  { const m = mesh(membro(0.05 * s, 0.058 * s, 0.12 * s), pele); m.position.y = 0.09 * s; J.pescoco.add(m); }
  // cabeça
  const R = d.cabeca = { l: 0.115 * s * (d.cabecaEsc || 1.3), a: 0.13 * s * (d.cabecaEsc || 1.3), p: 0.12 * s * (d.cabecaEsc || 1.3) };
  const cabGeo = esculpirCabeca({ mandibula: 0.25, queixo: 0.25, queixoLongo: 0.08, bochecha: 0.1, testa: 0.06, nuca: 0.9, ...(d.rosto || {}), l: R.l, a: R.a, p: R.p });
  const cab = new THREE.Group(); cab.position.y = R.a * 0.78; J.cabeca.add(cab); cab.add(mesh(cabGeo, pele));
  const F = criarRosto(cab, d, pele);
  if (d.cabelo) d.cabelo({ cab, R, cabGeo, casca: cascaCabelo, ruido3, mesh, matCabelo, arco, V });
  if (d.acessorioCabeca) d.acessorioCabeca({ cab, R, mesh, arco, V });
  // braços e mãos
  const maos = {};
  [['L', 1], ['R', -1]].forEach(([n, lado]) => {
    const om = junta('ombro' + n, J.peito, lado * 0.185 * s * L, 0.17 * s, 0);
    om.add(mesh(new THREE.SphereGeometry(0.06 * s * L, 20, 16), M.manga));
    om.add(mesh(membro(0.057 * s * L, 0.047 * s * L, 0.29 * s), M.manga));
    const co = junta('cotovelo' + n, om, 0, -0.29 * s, 0); co.add(mesh(new THREE.SphereGeometry(0.047 * s * L, 16, 12), M.antebraco || M.manga));
    co.add(mesh(membro(0.046 * s * L, 0.036 * s, 0.26 * s), M.antebraco || M.manga));
    if (d.punhoPele) { const m = mesh(membro(0.034 * s, 0.032 * s, 0.06 * s), pele); m.position.y = -0.21 * s; co.add(m); }
    const pu = junta('pulso' + n, co, 0, -0.26 * s, 0); const mao = criarMao(pele, lado); mao.scale.setScalar(s * 1.05); pu.add(mao); maos[n] = mao;
  });
  // pernas
  [['L', 1], ['R', -1]].forEach(([n, lado]) => {
    const cx = junta('coxa' + n, J.quadril, lado * 0.09 * s * L, -0.02 * s, 0); cx.add(mesh(membro(0.075 * s * L, 0.058 * s, 0.44 * s), M.perna));
    const jo = junta('joelho' + n, cx, 0, -0.44 * s, 0); jo.add(mesh(new THREE.SphereGeometry(0.058 * s, 16, 12), M.perna)); jo.add(mesh(membro(0.056 * s, 0.042 * s, 0.42 * s), M.canela || M.perna));
    const pe = junta('pe' + n, jo, 0, -0.43 * s, 0); const sap = mesh(new RoundedBoxGeometry(0.095 * s, 0.07 * s, 0.24 * s, 3, 0.03 * s), M.sapato); sap.position.set(0, -0.025 * s, 0.05 * s); pe.add(sap);
  });
  // estado do rosto e pose
  const P = { rosto: { sobr: 0, sobrAng: 0, palp: 1, sorriso: 0, aberto: 0, largo: 0, olharX: 0, olharY: 0, aperto: 0 }, maos: { L: 0.25, R: 0.25 } };
  function aplicarRosto(r, t) {
    F.olhos.forEach(o => { o.globo.rotation.set(-r.olharY * 0.35, r.olharX * 0.45, 0);
      const ab = Math.max(0, Math.min(1.25, r.palp)); o.sup.rotation.x = 0.35 - 1.25 * ab - 0.2 * r.olharY; o.inf.rotation.x = 1.0 - 0.15 * (1 - ab) - 0.35 * r.aperto + 0.1 * r.sorriso; });
    F.sobr.forEach((g, i) => { const lado = i ? 1 : -1; g.position.y = R.a * 0.36 + r.sobr * R.a * 0.09 + (r.sobrL !== undefined && !i ? r.sobrL * R.a * 0.09 : 0); g.rotation.z = lado * r.sobrAng * 0.35; });
    atualizarBoca(F.boca, r.aberto, r.sorriso, r.largo);
  }
  const prop = {}; // objetos presos nas mãos
  return {
    raiz, J, F, maos, cab, d, P, prop, s,
    segurar(obj, n = 'R') { prop[n] && maos[n].remove(prop[n]); prop[n] = obj; if (obj) { maos[n].add(obj); } },
    aplicar(pose, rosto, t) {
      for (const k in J) { const r = pose[k]; if (r) J[k].rotation.set(r[0], r[1], r[2]); else J[k].rotation.set(0, 0, 0); }
      if (pose.raiz) { raiz.position.y = pose.raiz[1] || 0; }
      J.quadril.position.y = 0.92 * s + (pose.quadrilY || 0);
      fecharMao(maos.L, pose.maoL ?? 0.3, 0.5); fecharMao(maos.R, pose.maoR ?? 0.3, 0.5);
      aplicarRosto(rosto, t);
    },
  };
}
