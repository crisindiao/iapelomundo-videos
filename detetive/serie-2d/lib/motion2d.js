// Atuação 2D (v3) — compartilhada por todo o elenco.
// Cada fala pode ter: intencao (pergunta, explica, alerta, revela, pede, consola, acusa, narra, desabafa), emocao, alvo (com quem fala),
// enfase (palavras-chave) e reacoes {personagem: emoção}. O motor transforma isso em atuação:
//  • antes de falar: respira, o olhar vai para o alvo (olhos primeiro, cabeça depois);
//  • durante: gesto com fases (preparo → golpe na palavra de ênfase → pausa → retorno), aceno de cabeça e sobrancelha na ênfase,
//    inclinação na pergunta, "não" balança a cabeça;
//  • quem escuta olha para quem fala e reage com atraso natural;
//  • cada personagem tem um jeito próprio (ficha "atuacao": energia, gestos preferidos, tiques, ritmo de piscar).
import { cl, sm, lerp, rn } from './draw.js';

export const POSES = {
  empe: { ombroL: 0.1, ombroR: 0.1, cotoveloL: 0.25, cotoveloR: 0.25, maoL: 'relaxada', maoR: 'relaxada' },
  celular: { ombroL: 0.28, ombroR: 0.28, cotoveloL: 2.35, cotoveloR: 2.35, maoL: 'segura', maoR: 'segura', cabeca: 0.07, pescoco: 0.04 },
  maosNaMesa: { ombroL: 0.4, ombroR: 0.4, cotoveloL: 1.75, cotoveloR: 1.75, maoL: 'relaxada', maoR: 'relaxada' },
  aflita: { ombroL: 0.45, ombroR: 0.45, cotoveloL: 2.45, cotoveloR: 2.45, maoL: 'aberta', maoR: 'aberta' },
  maosNaBoca: { ombroL: 0.22, ombroR: 0.22, cotoveloL: 2.95, cotoveloR: 2.95, maoL: 'aberta', maoR: 'aberta', cabeca: -0.04 },
  apontarR: { ombroL: 0.1, cotoveloL: 0.25, ombroR: 1.45, cotoveloR: 0.12, maoL: 'relaxada', maoR: 'aponta' },
  queixo: { ombroL: 0.35, cotoveloL: 2.0, maoL: 'punho', ombroR: 0.3, cotoveloR: 2.75, maoR: 'punho', cabeca: 0.05 },
  caneta: { ombroL: 0.4, cotoveloL: 1.75, maoL: 'relaxada', ombroR: 0.55, cotoveloR: 2.1, maoR: 'segura' },
  lupa: { ombroL: 0.4, cotoveloL: 1.75, maoL: 'relaxada', ombroR: 0.7, cotoveloR: 2.35, maoR: 'segura', cabeca: 0.05 },
  maoNoPeito: { ombroL: 0.1, cotoveloL: 0.25, ombroR: 0.3, cotoveloR: 2.6, maoL: 'relaxada', maoR: 'aberta', cabeca: 0.05 },
};
// gestos (valores somados à pose neutra no pico do "golpe")
const GESTOS = {
  explica: { ombroL: 0.32, cotoveloL: 1.05, ombroR: 0.32, cotoveloR: 1.05, maoL: 'explica', maoR: 'explica' },
  palmasCima: { ombroL: 0.45, cotoveloL: 0.9, ombroR: 0.45, cotoveloR: 0.9, maoL: 'explica', maoR: 'explica', cabeca: -0.03 },
  enfatiza: { ombroR: 0.55, cotoveloR: 1.55, maoR: 'punho' },
  aponta: { ombroR: 0.95, cotoveloR: 0.85, maoR: 'aponta' },
  conta: { ombroR: 0.45, cotoveloR: 1.6, maoR: 'conta', ombroL: 0.28, cotoveloL: 1.35, maoL: 'aberta' },
  peito: { ombroR: 0.22, cotoveloR: 2.25, maoR: 'aberta', cabeca: 0.04 },
  pede: { ombroL: 0.38, cotoveloL: 1.5, ombroR: 0.38, cotoveloR: 1.5, maoL: 'aberta', maoR: 'aberta', cabeca: 0.05 },
  alerta: { ombroR: 0.75, cotoveloR: 1.25, maoR: 'aberta' },
  maoMeia: { ombroR: 0.38, cotoveloR: 1.0, maoR: 'explica' },
  oculos: { ombroR: 0.32, cotoveloR: 2.95, maoR: 'aponta', cabeca: 0.03 },
};
// gesto padrão por intenção (a ficha do personagem pode trocar)
const GESTO_INTENCAO = { pergunta: 'palmasCima', explica: 'conta', alerta: 'alerta', revela: 'aponta', pede: 'pede', consola: 'peito', acusa: 'aponta', desabafa: 'peito', narra: null, fala: 'maoMeia' };
const EMOCAO_INTENCAO = { pergunta: 'surpresa', explica: 'decidida', alerta: 'seria', revela: 'desconfianca', pede: 'preocupacao', consola: 'carinho', acusa: 'raiva', desabafa: 'tristeza' };

export function andar(fase, k = 1) { const a = fase * Math.PI * 2;
  return { levantaL: Math.max(0, Math.sin(a)) * k, levantaR: Math.max(0, -Math.sin(a)) * k, ombroL: 0.12 + Math.sin(a) * 0.14 * k, ombroR: 0.12 - Math.sin(a) * 0.14 * k, cotoveloL: 0.35 + Math.max(0, Math.sin(a)) * 0.2 * k, cotoveloR: 0.35 + Math.max(0, -Math.sin(a)) * 0.2 * k, tronco: Math.sin(a) * 0.03 * k, cabeca: -Math.sin(a) * 0.02 * k, quadrilY: -Math.abs(Math.cos(a)) * 16 * k, maoL: 'relaxada', maoR: 'relaxada' }; }
const volta = x => { x = cl(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
function misturar(a, b, k) { const o = { ...a }; for (const c in b) { const x = a[c], y = b[c]; if (typeof y === 'number') o[c] = lerp(typeof x === 'number' ? x : 0, y, k); else o[c] = k > 0.5 ? y : (x ?? y); } return o; }

export const EMOCOES = {
  neutra: { sobr: 0, ang: 0, sobrIn: 0, palp: 1, sorriso: 0.08, aperto: 0.1, bochecha: 0, testa: 0, franze: 0, assim: 0, inclina: 0, medo: 0 },
  alegria: { sobr: 0.3, ang: -0.1, palp: 0.8, sorriso: 0.95, aperto: 0.5, bochecha: 1, inclina: 0.05 },
  carinho: { sobr: 0.3, ang: -0.3, sobrIn: 0.3, palp: 0.86, sorriso: 0.55, aperto: 0.35, bochecha: 0.6, inclina: 0.07 },
  tristeza: { sobr: 0.3, ang: -1.0, sobrIn: 0.8, palp: 0.72, sorriso: -0.6, aperto: 0, testa: 0.5, inclina: -0.05 },
  medo: { sobr: 0.95, ang: -0.6, sobrIn: 0.6, palp: 1.22, sorriso: -0.35, aperto: 0, medo: -1, testa: 1, inclina: -0.03 },
  surpresa: { sobr: 1.0, ang: 0, palp: 1.22, sorriso: 0, aperto: 0, testa: 1, inclina: -0.04 },
  desconfianca: { sobr: -0.1, ang: 0.45, palp: 0.66, sorriso: -0.1, aperto: 0.5, sobrL: 0.6, assim: 0.6, inclina: 0.08 },
  raiva: { sobr: -0.35, ang: 1.0, palp: 0.82, sorriso: -0.5, aperto: 0.4, franze: 1, inclina: 0.03 },
  preocupacao: { sobr: 0.5, ang: -0.85, sobrIn: 0.7, palp: 1.02, sorriso: -0.35, aperto: 0.05, testa: 0.7, inclina: -0.04 },
  tensa: { sobr: 0.3, ang: -0.5, sobrIn: 0.4, palp: 1.08, sorriso: -0.2, aperto: 0.1, testa: 0.3 },
  seria: { sobr: -0.12, ang: 0.45, palp: 0.88, sorriso: -0.05, aperto: 0.25, franze: 0.2 },
  decidida: { sobr: -0.05, ang: 0.55, palp: 0.85, sorriso: 0.2, aperto: 0.3, assim: 0.3, inclina: 0.03 },
};
const EMO = n => ({ ...EMOCOES.neutra, ...EMOCOES[n] });

// ---------- tempo de cada palavra (mesma regra da legenda) e lip sync com coarticulação
const NFD = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function palavras(f) { const pal = f.txt.split(' '), tot = pal.reduce((a, p) => a + p.length + 2, 0); let acc = 0; return pal.map(p => { const ini = f.ini + f.dur * acc / tot; acc += p.length + 2; return { p, limpa: NFD(p).replace(/[^a-z0-9]/g, ''), ini, fim: f.ini + f.dur * acc / tot }; }); }
function letra(f, t) { const txt = NFD(f.txt), k = cl((t - f.ini) / f.dur) * txt.length; return txt[Math.floor(k)] || ' '; }
function viseme(c) { if (c === 'a') return 'A'; if (c === 'e') return 'E'; if (c === 'i' || c === 'y') return 'I'; if (c === 'o') return 'O'; if (c === 'u') return 'U';
  if ('mbp'.includes(c)) return 'M'; if ('fv'.includes(c)) return 'F'; if ('lntdrsz'.includes(c)) return 'L'; if (' .,!?…:'.includes(c)) return '-'; return 'E'; }
// palavras de ênfase: as do roteiro ou, se não houver, escolhidas (números, palavras longas, antes de pontuação)
function enfases(f) {
  const ps = palavras(f); if (f.enfase) return ps.filter(w => f.enfase.some(e => w.limpa === NFD(e).replace(/[^a-z0-9]/g, '')));
  const out = []; let ult = -9; ps.forEach((w, i) => { const forte = /\d/.test(w.p) || w.limpa.length >= 7 || /[!?.]$/.test(w.p) || ['nao', 'nunca', 'antes', 'so', 'urgente', 'golpe'].includes(w.limpa);
    if (forte && w.ini - ult > 1.3) { out.push(w); ult = w.ini; } }); return out;
}

export function controlador(id, roteiro, falas, semente = 1, perfil = {}, posDe = () => null) {
  const acoes = roteiro.acoes || [], emo = roteiro.emocoes || [], olhar = roteiro.olhar || [];
  const P = { energia: 0.8, gestos: {}, piscar: 3.2, inclinaHabito: 0, ...perfil };
  const minhas = falas.filter(f => f.quem === id).map(f => ({ ...f, enf: enfases(f), intencao: f.intencao || (f.txt.includes('?') ? 'pergunta' : 'fala') }));
  const falaDe = t => falas.find(f => t >= f.ini && t < f.ini + f.dur) || null;
  const energia = (f, t) => { if (!f) return 0; const k = Math.floor((t - f.ini) * 30); return k < 0 || k >= f.env.length ? 0 : f.env[k]; };
  const energiaSuave = (f, t) => (energia(f, t - 0.033) + 2 * energia(f, t) + energia(f, t + 0.033)) / 4;
  const minhaEm = t => minhas.find(f => t >= f.ini - 0.4 && t < f.ini + f.dur + 0.6) || null;     // inclui respiração antes e "assentar" depois
  const meuX = t => (posDe(id, t) || [0])[0];
  // gesto com fases: preparo (0.35 s antes), golpe na palavra, pausa, retorno
  function fasesGesto(f, t) { let g = 0; for (const w of f.enf) { const d = t - w.ini; const v = d < -0.38 ? 0 : d < -0.05 ? sm((d + 0.38) / 0.33) : d < 0.4 ? 1 : d < 0.85 ? 1 - sm((d - 0.4) / 0.45) : 0; g = Math.max(g, v); } return g; }
  function batida(f, t) { let b = 0; for (const w of f.enf) { const d = t - w.ini; if (d > -0.05 && d < 0.35) b = Math.max(b, Math.sin(cl((d + 0.05) / 0.4) * Math.PI)); } return b; }
  function cru(t) {
    let p = { ...POSES.empe }, pos = null, escala = null;
    for (const a of acoes) { if (t < a.t) break; let alvo;
      if (a.pose === 'andar') { const pr = cl((t - a.t) / a.dur); alvo = andar((t - a.t) * (a.ritmo || 1.8), pr < 1 ? 1 : 0); pos = [lerp(a.de[0], a.para[0], sm(pr)), lerp(a.de[1], a.para[1], sm(pr))]; if (a.escala) escala = lerp(a.escala[0], a.escala[1], sm(pr)); }
      else { alvo = POSES[a.pose]; if (a.pos) pos = a.pos; }
      p = misturar(p, { ...alvo, sentado: a.sentado ? 1 : 0 }, volta((t - a.t) / (a.transicao ?? 0.45))); }
    p.sentado = p.sentado > 0.5; const atual = acoes.filter(a => a.t <= t).pop(), semGesto = (atual && atual.gestos === false) || roteiro.maosOcupadas;
    const resp = Math.sin(t * 1.5 + semente);
    p.tronco = (p.tronco || 0) + rn(t, 0.2, semente) * 0.014 * (P.inquieto || 1); p.cabeca = (p.cabeca || 0) + rn(t, 0.45, semente + 1) * 0.025 + (P.inclinaHabito || 0);
    p.quadrilY = (p.quadrilY || 0) + resp * 3.5; p.ombroL += resp * 0.014; p.ombroR += resp * 0.014;
    // olhar/cabeça: para o alvo da minha fala, ou para quem está falando; senão, o que o roteiro mandar
    let vira = rn(t, 0.28, semente + 4) * 0.05, alvoX = null;
    const f = falaDe(t), mf = minhaEm(t);
    if (mf && mf.alvo) alvoX = (posDe(mf.alvo, t) || [null])[0]; else if (f && f.quem !== id) alvoX = (posDe(f.quem, t) || [null])[0];
    for (const o of olhar) if (t >= o.t && o.vira !== undefined) vira = o.vira + rn(t, 0.28, semente + 4) * 0.04;
    if (alvoX !== null && alvoX !== undefined) vira = cl((alvoX - meuX(t)) / 900, -0.42, 0.42) + rn(t, 0.28, semente + 4) * 0.03;
    if (mf && mf.alvo === 'camera') vira = rn(t, 0.28, semente + 4) * 0.03;
    p.vira = vira;
    if (mf) {
      const pre = cl((t - (mf.ini - 0.4)) / 0.4) * (1 - cl((t - mf.ini) / 0.3)); p.ombroL += pre * 0.05; p.ombroR += pre * 0.05; p.cabeca -= pre * 0.03;   // inspira antes de falar
      const e = t < mf.ini + mf.dur ? energiaSuave(mf, t) : 0, b = batida(mf, t);
      p.cabeca += b * 0.09 * P.energia - e * 0.015; p.tronco += rn(t, 0.7, semente) * 0.018 * e * P.energia;
      if (mf.intencao === 'pergunta') p.cabeca -= 0.04 * cl((t - mf.ini) / 0.5);
      const naoW = mf.enf.concat(palavras(mf)).find(w => w.limpa === 'nao' && t > w.ini - 0.1 && t < w.ini + 0.5); if (naoW) p.vira += Math.sin((t - naoW.ini) * 18) * 0.12 * (1 - (t - naoW.ini) / 0.6);
      const nome = P.gestos[mf.intencao] ?? GESTO_INTENCAO[mf.intencao];
      if (!semGesto && nome && GESTOS[nome]) { const g = fasesGesto(mf, t) * Math.min(1, 0.55 + 0.45 * P.energia), G = GESTOS[nome];
        for (const c in G) if (typeof G[c] === 'number') p[c] = lerp(p[c] || 0, (POSES.empe[c] || 0) + G[c] * (0.75 + 0.25 * P.energia), g); else if (g > 0.4) p[c] = G[c]; }
    } else if (f && f.quem !== id) { p.cabeca += Math.max(0, Math.sin((t - f.ini) * 2.2 + semente)) * 0.04 * cl((t - f.ini - 0.5) / 0.6); }
    // tique do personagem nas pausas (ex.: ajeitar os óculos, mão no peito)
    if (P.tique && !mf && !semGesto) { const per = P.tique.cada, c = (t + semente * 2.1) % per; if (c < 1.2) { const g = Math.sin(c / 1.2 * Math.PI); const T = GESTOS[P.tique.gesto] || P.tique.pose; for (const k in T) if (typeof T[k] === 'number') p[k] = lerp(p[k] || 0, (POSES.empe[k] || 0) + T[k], g * 0.9); else if (g > 0.4) p[k] = T[k]; } }
    return { p, pos, escala };
  }
  function pose(t) {
    const a = cru(t), atraso = cru(t - 0.08);   // antebraço e mão chegam um pouco depois (sobreposição de movimento)
    for (const n of ['L', 'R']) a.p['cotovelo' + n] = lerp(a.p['cotovelo' + n], atraso.p['cotovelo' + n], 0.45);
    a.p.lagCabelo = (a.p.cabeca + (a.p.tronco || 0) - atraso.p.cabeca - (atraso.p.tronco || 0)) * 2.2 + (a.p.quadrilY - atraso.p.quadrilY) * 0.004;
    return { pose: a.p, pos: a.pos, escala: a.escala };
  }
  function rosto(t) {
    // 1) emoção base do roteiro; 2) emoção da minha fala (com antecipação); 3) reação ao que o outro diz (com atraso)
    let r = EMO('neutra');
    for (const e of emo) { if (t < e.t) break; const k = sm((t - e.t) / 0.4); const E = EMO(e.emocao); for (const c in E) r[c] = lerp(r[c] ?? 0, E[c], k); }
    const mf = minhaEm(t), f = falaDe(t);
    if (mf) { const nome = mf.emocao || EMOCAO_INTENCAO[mf.intencao]; if (nome) { const k = sm((t - (mf.ini - 0.4)) / 0.4) * (1 - sm((t - (mf.ini + mf.dur + 0.2)) / 0.6)); const E = EMO(nome); for (const c in E) r[c] = lerp(r[c], E[c], k * 0.85); } }
    const reacao = falas.filter(x => x.quem !== id && x.reacoes && x.reacoes[id] && t > x.ini + 0.45).pop();
    if (reacao && !mf) { const k = sm((t - reacao.ini - 0.45) / 0.5); const E = EMO(reacao.reacoes[id]); for (const c in E) r[c] = lerp(r[c], E[c], k); }
    r.aberto = 0; r.forma = '-'; r.formaB = '-'; r.mixB = 0;
    if (f && f.quem === id) { const e = energiaSuave(f, t); r.aberto = cl(e * 1.1);
      const v1 = e < 0.07 ? 'M' : viseme(letra(f, t + 0.06)), v2 = e < 0.07 ? 'M' : viseme(letra(f, t + 0.02)); r.forma = v2; r.formaB = v1; r.mixB = 0.5;   // emenda entre sílabas
      const mfx = minhas.find(x => x.ini === f.ini); if (mfx) { const b = batida(mfx, t); r.sobr += b * 0.35 * P.energia; if (mfx.intencao === 'pergunta') r.sobr += 0.25 * cl((t - f.ini) / 0.4); } }
    // piscar: ritmo do personagem, piscada dupla às vezes, e piscada quando o olhar muda muito
    const per = P.piscar + (semente % 1.7), c = (t + semente * 1.37) % per, dupla = Math.floor((t + semente * 1.37) / per) % 3 === 0;
    let pis = c < 0.14 ? Math.sin(c / 0.14 * Math.PI) : (dupla && c > 0.28 && c < 0.42 ? Math.sin((c - 0.28) / 0.14 * Math.PI) : 0);
    if (f) { const d = t - f.ini; if (d > 0 && d < 0.14 && f.quem !== id) pis = Math.max(pis, Math.sin(d / 0.14 * Math.PI)); }
    r.palp *= 1 - pis;
    // olhar: microssacadas rápidas (seguram e pulam), olhos para o alvo antes da cabeça
    const sac = Math.floor(t * 1.7 + semente), alvo = (k => [Math.sin(k * 12.9898) * 0.5, Math.sin(k * 78.233) * 0.5])(sac);
    r.olhX = alvo[0] * 0.25; r.olhY = alvo[1] * 0.12;
    let ax = null; if (mf && mf.alvo && mf.alvo !== 'camera') ax = (posDe(mf.alvo, t) || [null])[0]; else if (f && f.quem !== id) ax = (posDe(f.quem, t) || [null])[0];
    if (ax !== null && ax !== undefined) r.olhX = cl((ax - meuX(t)) / 500, -0.75, 0.75) + alvo[0] * 0.08;
    if (mf && mf.alvo === 'camera') r.olhX = alvo[0] * 0.06, r.olhY = alvo[1] * 0.04;
    if (mf && (mf.intencao === 'revela' || mf.intencao === 'pergunta') && t > mf.ini - 0.4 && t < mf.ini + 0.15) { r.olhY = -0.6; r.olhX *= 0.3; }   // pensa antes de falar
    for (const o of olhar) if (t >= o.t && ax === null) { if (o.x !== undefined) r.olhX = o.x + r.olhX * 0.3; if (o.y !== undefined) r.olhY = o.y + r.olhY * 0.3; }
    return r;
  }
  return { pose, rosto };
}
