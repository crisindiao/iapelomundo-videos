// Animação 2D compartilhada: poses-chave, caminhada, camadas procedurais (respiração, peso, cabeça),
// gestos que seguem a voz, reações de quem escuta, emoções, piscadas naturais e bocas por sílaba (lip sync).
import { cl, sm, lerp, rn } from './draw.js';

export const POSES = {
  empe: { ombroL: 0.1, ombroR: 0.1, cotoveloL: 0.25, cotoveloR: 0.25, maoL: 'relaxada', maoR: 'relaxada' },
  celular: { ombroL: 0.28, ombroR: 0.28, cotoveloL: 2.35, cotoveloR: 2.35, maoL: 'segura', maoR: 'segura', cabeca: 0.07, pescoco: 0.04 },
  maosNaMesa: { ombroL: 0.4, ombroR: 0.4, cotoveloL: 1.75, cotoveloR: 1.75, maoL: 'relaxada', maoR: 'relaxada', tronco: 0 },
  aflita: { ombroL: 0.45, ombroR: 0.45, cotoveloL: 2.45, cotoveloR: 2.45, maoL: 'aberta', maoR: 'aberta' },
  maosNaBoca: { ombroL: 0.22, ombroR: 0.22, cotoveloL: 2.95, cotoveloR: 2.95, maoL: 'aberta', maoR: 'aberta', cabeca: -0.04 },
  apontarR: { ombroL: 0.1, cotoveloL: 0.25, ombroR: 1.45, cotoveloR: 0.12, maoL: 'relaxada', maoR: 'aponta' },
  queixo: { ombroL: 0.35, cotoveloL: 2.0, maoL: 'punho', ombroR: 0.3, cotoveloR: 2.75, maoR: 'punho', cabeca: 0.05 },
  caneta: { ombroL: 0.4, cotoveloL: 1.75, maoL: 'relaxada', ombroR: 0.55, cotoveloR: 2.1, maoR: 'segura' },
  lupa: { ombroL: 0.4, cotoveloL: 1.75, maoL: 'relaxada', ombroR: 0.7, cotoveloR: 2.35, maoR: 'segura', cabeca: 0.05 },
  maoNoPeito: { ombroL: 0.1, cotoveloL: 0.25, ombroR: 0.3, cotoveloR: 2.6, maoL: 'relaxada', maoR: 'aberta', cabeca: 0.05 },
};
export function andar(fase, k = 1) { const a = fase * Math.PI * 2;
  return { levantaL: Math.max(0, Math.sin(a)) * k, levantaR: Math.max(0, -Math.sin(a)) * k, ombroL: 0.12 + Math.sin(a) * 0.12 * k, ombroR: 0.12 - Math.sin(a) * 0.12 * k, cotoveloL: 0.35, cotoveloR: 0.35, tronco: Math.sin(a) * 0.025 * k, quadrilY: -Math.abs(Math.cos(a)) * 14 * k, maoL: 'relaxada', maoR: 'relaxada' }; }
function misturar(a, b, k) { const o = { ...a }; for (const c in b) { const x = a[c], y = b[c]; if (typeof y === 'number') o[c] = lerp(typeof x === 'number' ? x : 0, y, k); else o[c] = k > 0.5 ? y : (x ?? y); } return o; }
function somar(a, b) { for (const c in b) a[c] = (a[c] || 0) + b[c]; return a; }

// emoções: sobrancelha (altura), ângulo (+ bravo / - preocupado), pálpebra, sorriso, aperto, medo (pupila)
export const EMOCOES = {
  neutra: { sobr: 0, ang: 0, palp: 1, sorriso: 0.08, aperto: 0.1 },
  alegria: { sobr: 0.3, ang: -0.1, palp: 0.82, sorriso: 0.9, aperto: 0.55 },
  carinho: { sobr: 0.3, ang: -0.3, palp: 0.88, sorriso: 0.55, aperto: 0.35 },
  tristeza: { sobr: 0.35, ang: -1.0, palp: 0.7, sorriso: -0.6, aperto: 0 },
  medo: { sobr: 0.9, ang: -0.6, palp: 1.22, sorriso: -0.35, aperto: 0, medo: -1 },
  surpresa: { sobr: 1.0, ang: 0, palp: 1.22, sorriso: 0, aperto: 0 },
  desconfianca: { sobr: -0.1, ang: 0.45, palp: 0.68, sorriso: -0.1, aperto: 0.45, sobrL: 0.6 },
  raiva: { sobr: -0.35, ang: 1.0, palp: 0.85, sorriso: -0.5, aperto: 0.35 },
  preocupacao: { sobr: 0.5, ang: -0.85, palp: 1.02, sorriso: -0.35, aperto: 0.05 },
  tensa: { sobr: 0.3, ang: -0.5, palp: 1.08, sorriso: -0.2, aperto: 0.1 },
  seria: { sobr: -0.12, ang: 0.45, palp: 0.88, sorriso: -0.05, aperto: 0.25 },
  decidida: { sobr: -0.05, ang: 0.55, palp: 0.85, sorriso: 0.15, aperto: 0.3 },
};
// boca por sílaba: letra atual da fala (estimada pelo tempo) -> forma
function silaba(f, t) {
  const txt = f.txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), k = cl((t - f.ini) / f.dur) * txt.length, c = txt[Math.floor(k)] || ' ';
  if ('a'.includes(c)) return 'A'; if ('ei'.includes(c)) return 'E'; if ('o'.includes(c)) return 'O'; if ('u'.includes(c)) return 'U'; if ('mbp'.includes(c)) return 'M'; if (' .,!?'.includes(c)) return '-'; return 'E';
}
export function controlador(id, roteiro, falas, semente = 1) {
  const acoes = roteiro.acoes || [], emo = roteiro.emocoes || [], olhar = roteiro.olhar || [];
  const falaDe = t => falas.find(f => t >= f.ini && t < f.ini + f.dur) || null;
  const energia = (f, t) => { if (!f) return 0; const k = Math.floor((t - f.ini) * 30); return k < 0 || k >= f.env.length ? 0 : f.env[k]; };
  function pose(t) {
    let p = { ...POSES.empe }, pos = null, escala = null;
    for (const a of acoes) { if (t < a.t) break; let alvo;
      if (a.pose === 'andar') { const pr = cl((t - a.t) / a.dur); alvo = andar((t - a.t) * (a.ritmo || 1.8), pr < 1 ? 1 : 0); pos = [lerp(a.de[0], a.para[0], sm(pr)), lerp(a.de[1], a.para[1], sm(pr))]; if (a.escala) escala = lerp(a.escala[0], a.escala[1], sm(pr)); }
      else { alvo = POSES[a.pose]; if (a.pos) pos = a.pos; if (a.esc) escala = a.esc; }
      p = misturar(p, { ...alvo, sentado: a.sentado ? 1 : 0 }, sm((t - a.t) / (a.transicao ?? 0.4))); }
    p.sentado = p.sentado > 0.5;
    // respiração, troca de peso e cabeça viva
    somar(p, { tronco: rn(t, 0.22, semente) * 0.012, cabeca: rn(t, 0.5, semente + 1) * 0.03, quadrilY: Math.sin(t * 1.6 + semente) * 3, ombroL: Math.sin(t * 1.6 + semente) * 0.012, ombroR: Math.sin(t * 1.6 + semente) * 0.012 });
    p.vira = (p.vira || 0) + rn(t, 0.3, semente + 4) * 0.08;
    const f = falaDe(t);
    if (f && f.quem === id && !roteiro.semGestos) { // gestos de fala: braço que sobe com a energia da voz, aceno de cabeça nos acentos
      const e = energia(f, t), bat = Math.max(0, e - energia(f, t - 0.22)), g = sm(cl(e * 1.3)), lado = rn(t, 0.35, semente) > 0 ? 'R' : 'L';
      p.cabeca += bat * 0.22 - e * 0.02; p.tronco += rn(t, 0.8, semente) * 0.02 * e; p.vira += rn(t, 0.9, semente + 2) * 0.12 * e;
      if (!roteiro.maosOcupadas) { p['ombro' + lado] += 0.45 * g; p['cotovelo' + lado] += 0.9 * g; if (g > 0.35) p['mao' + lado] = 'aberta'; }
    } else if (f && f.quem !== id) { p.cabeca += Math.max(0, Math.sin(t * 2.6 + semente)) * 0.04; }  // quem escuta acena levemente
    for (const o of olhar) if (t >= o.t && o.vira !== undefined) p.vira = o.vira + rn(t, 0.3, semente + 4) * 0.05;
    return { pose: p, pos, escala };
  }
  function rosto(t) {
    let r = { ...EMOCOES.neutra };
    for (const e of emo) { if (t < e.t) break; const k = sm((t - e.t) / 0.35); for (const c in EMOCOES[e.emocao]) r[c] = lerp(r[c] ?? 0, EMOCOES[e.emocao][c], k); }
    const f = falaDe(t); r.aberto = 0; r.forma = '-';
    if (f && f.quem === id) { const e = energia(f, t); r.aberto = cl(e * 1.05); r.forma = e < 0.08 ? 'M' : silaba(f, t); r.sobr += Math.max(0, e - energia(f, t - 0.2)) * 0.9; }
    // piscar com intervalos irregulares (2–5 s) e às vezes piscada dupla
    const per = 2.6 + (semente % 2.4), c = (t + semente * 1.37) % per, pis = c < 0.13 ? Math.sin(c / 0.13 * Math.PI) : (c > 0.3 && c < 0.42 && (Math.floor((t + semente) / per) % 3 === 0) ? Math.sin((c - 0.3) / 0.12 * Math.PI) : 0);
    r.palp *= 1 - pis;
    r.olhX = Math.round(rn(t, 0.45, semente) * 3) / 3 * 0.25; r.olhY = Math.round(rn(t, 0.35, semente + 9) * 3) / 3 * 0.12;
    for (const o of olhar) if (t >= o.t) { if (o.x !== undefined) r.olhX = o.x + r.olhX * 0.3; if (o.y !== undefined) r.olhY = o.y + r.olhY * 0.3; }
    return r;
  }
  return { pose, rosto };
}
