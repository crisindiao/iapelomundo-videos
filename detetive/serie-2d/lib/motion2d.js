// Animação 2D compartilhada (v2): poses-chave com leve "overshoot", caminhada, respiração e peso,
// gestos escolhidos pela fala (pergunta, ênfase, contagem, "eu"), reações de quem escuta, emoções com marcas de expressão,
// piscadas naturais e lip sync com antecipação (forma da boca pela letra + abertura pela energia suavizada da voz).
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
// gestos de fala (somados à pose): cada um com braço(s), mão e cabeça
const GESTOS = {
  explica: { ombroL: 0.35, cotoveloL: 1.1, ombroR: 0.35, cotoveloR: 1.1, maoL: 'explica', maoR: 'explica', cabeca: -0.03 },
  enfatiza: { ombroR: 0.55, cotoveloR: 1.5, maoR: 'punho', cabeca: 0.05 },
  aponta: { ombroR: 0.9, cotoveloR: 0.9, maoR: 'aponta' },
  conta: { ombroR: 0.45, cotoveloR: 1.6, maoR: 'conta', ombroL: 0.3, cotoveloL: 1.4, maoL: 'aberta' },
  eu: { ombroR: 0.25, cotoveloR: 2.2, maoR: 'aberta', cabeca: 0.04 },
  mao: { ombroR: 0.4, cotoveloR: 1.0, maoR: 'explica' },
};
export function andar(fase, k = 1) { const a = fase * Math.PI * 2;
  return { levantaL: Math.max(0, Math.sin(a)) * k, levantaR: Math.max(0, -Math.sin(a)) * k, ombroL: 0.12 + Math.sin(a) * 0.14 * k, ombroR: 0.12 - Math.sin(a) * 0.14 * k, cotoveloL: 0.35 + Math.max(0, Math.sin(a)) * 0.2 * k, cotoveloR: 0.35 + Math.max(0, -Math.sin(a)) * 0.2 * k, tronco: Math.sin(a) * 0.03 * k, cabeca: -Math.sin(a) * 0.02 * k, quadrilY: -Math.abs(Math.cos(a)) * 16 * k, maoL: 'relaxada', maoR: 'relaxada' }; }
const volta = x => { x = cl(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };   // suavização com leve passagem do ponto
function misturar(a, b, k) { const o = { ...a }; for (const c in b) { const x = a[c], y = b[c]; if (typeof y === 'number') o[c] = lerp(typeof x === 'number' ? x : 0, y, k); else o[c] = k > 0.5 ? y : (x ?? y); } return o; }
function somar(a, b, k = 1) { for (const c in b) { if (typeof b[c] === 'number') a[c] = (a[c] || 0) + b[c] * k; else if (k > 0.45) a[c] = b[c]; } return a; }

// emoções: sobr (altura), ang (+bravo/-preocupado), sobrIn (interna sobe), palp, sorriso, aperto, bochecha, testa (rugas), franze (nariz), assim (canto da boca), inclina (cabeça), medo (pupila)
export const EMOCOES = {
  neutra: { sobr: 0, ang: 0, sobrIn: 0, palp: 1, sorriso: 0.08, aperto: 0.1, bochecha: 0, testa: 0, franze: 0, assim: 0, inclina: 0 },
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
// lip sync: letra estimada no tempo (com antecipação) -> forma de boca
const NFD = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function silaba(f, t) {
  const txt = NFD(f.txt), k = cl((t + 0.06 - f.ini) / f.dur) * txt.length, c = txt[Math.floor(k)] || ' ';
  if (c === 'a') return 'A'; if (c === 'e') return 'E'; if (c === 'i' || c === 'y') return 'I'; if (c === 'o') return 'O'; if (c === 'u') return 'U';
  if ('mbp'.includes(c)) return 'M'; if ('fv'.includes(c)) return 'F'; if ('lntdrsz'.includes(c)) return 'L'; if (' .,!?…'.includes(c)) return '-'; return 'E';
}
// gesto da frase atual (pela pontuação e palavras)
function gestoDaFala(f, t) {
  const txt = f.txt, k = cl((t - f.ini) / f.dur) * txt.length; const ini = Math.max(txt.lastIndexOf('.', k - 1), txt.lastIndexOf('?', k - 1), txt.lastIndexOf('!', k - 1), txt.lastIndexOf(':', k - 1)) + 1;
  let fim = txt.length; for (const p of '.?!:') { const i = txt.indexOf(p, k); if (i >= 0 && i < fim) fim = i + 1; }
  const frase = NFD(txt.slice(ini, fim)), n = Math.floor(f.ini * 10 + ini);
  if (frase.includes('?')) return 'explica'; if (/\b(eu|minha|meu|me)\b/.test(frase)) return 'eu'; if (/\b(antes|primeiro|combina|um|dois|tres)\b/.test(frase)) return 'conta';
  if (frase.includes('!')) return 'enfatiza'; return ['mao', 'explica', 'aponta', 'mao'][n % 4];
}
export function controlador(id, roteiro, falas, semente = 1) {
  const acoes = roteiro.acoes || [], emo = roteiro.emocoes || [], olhar = roteiro.olhar || [];
  const falaDe = t => falas.find(f => t >= f.ini && t < f.ini + f.dur) || null;
  const energia = (f, t) => { if (!f) return 0; const k = Math.floor((t - f.ini) * 30); return k < 0 || k >= f.env.length ? 0 : f.env[k]; };
  const energiaSuave = (f, t) => (energia(f, t - 0.033) + 2 * energia(f, t) + energia(f, t + 0.033)) / 4;
  // envelope de "estar falando" (sobe rápido, desce devagar) para os gestos não piscarem
  const falando = t => { let m = 0; for (const f of falas) if (f.quem === id) { const a = cl((t - f.ini + 0.25) / 0.3), b = cl((f.ini + f.dur + 0.5 - t) / 0.5); m = Math.max(m, Math.min(a, b)); } return sm(m); };
  function pose(t) {
    let p = { ...POSES.empe }, pos = null, escala = null;
    for (const a of acoes) { if (t < a.t) break; let alvo;
      if (a.pose === 'andar') { const pr = cl((t - a.t) / a.dur); alvo = andar((t - a.t) * (a.ritmo || 1.8), pr < 1 ? 1 : 0); pos = [lerp(a.de[0], a.para[0], sm(pr)), lerp(a.de[1], a.para[1], sm(pr))]; if (a.escala) escala = lerp(a.escala[0], a.escala[1], sm(pr)); }
      else { alvo = POSES[a.pose]; if (a.pos) pos = a.pos; if (a.esc) escala = a.esc; }
      const k = volta((t - a.t) / (a.transicao ?? 0.45)); p = misturar(p, { ...alvo, sentado: a.sentado ? 1 : 0 }, k); }
    p.sentado = p.sentado > 0.5; const atual = acoes.filter(a => a.t <= t).pop(); const semGesto = atual && atual.gestos === false;
    // vida: respiração (peito e ombros), troca de peso, micro-movimento de cabeça
    const resp = Math.sin(t * 1.5 + semente);
    somar(p, { tronco: rn(t, 0.2, semente) * 0.014, cabeca: rn(t, 0.45, semente + 1) * 0.03, quadrilY: resp * 3.5, ombroL: resp * 0.014, ombroR: resp * 0.014 });
    p.vira = (p.vira || 0) + rn(t, 0.28, semente + 4) * 0.07;
    for (const o of olhar) if (t >= o.t && o.vira !== undefined) p.vira = o.vira + rn(t, 0.28, semente + 4) * 0.05;
    const f = falaDe(t), fal = falando(t);
    if (fal > 0 && !roteiro.semGestos) { const ff = f && f.quem === id ? f : falas.filter(x => x.quem === id && x.ini <= t).pop();
      const e = ff ? energiaSuave(ff, t) : 0, bat = ff ? Math.max(0, energia(ff, t) - energia(ff, t - 0.2)) : 0;
      p.cabeca += bat * 0.2 - e * 0.02; p.tronco += rn(t, 0.7, semente) * 0.02 * e; p.vira += rn(t, 0.8, semente + 2) * 0.1 * e;
      if (!roteiro.maosOcupadas && !semGesto && ff) { const g = GESTOS[gestoDaFala(ff, t)], forca = fal * (0.7 + 0.3 * e);
        for (const c in g) if (typeof g[c] === 'number') p[c] = lerp(p[c] || 0, (POSES.empe[c] || 0) + g[c] + rn(t, 1.1, semente + c.length) * 0.08 * e, forca); else if (forca > 0.45) p[c] = g[c]; } }
    else if (f && f.quem !== id) { p.cabeca += Math.max(0, Math.sin((t - f.ini) * 2.4 + semente)) * 0.045 * cl((t - f.ini) / 0.8); }   // quem escuta acena
    return { pose: p, pos, escala };
  }
  function rosto(t) {
    let r = { ...EMOCOES.neutra };
    for (const e of emo) { if (t < e.t) break; const k = sm((t - e.t) / 0.4); const E = { ...EMOCOES.neutra, ...EMOCOES[e.emocao] }; for (const c in E) r[c] = lerp(r[c] ?? 0, E[c], k); }
    const f = falaDe(t); r.aberto = 0; r.forma = '-';
    if (f && f.quem === id) { const e = energiaSuave(f, t); r.aberto = cl(e * 1.1); r.forma = e < 0.07 ? 'M' : silaba(f, t); r.sobr += Math.max(0, energia(f, t) - energia(f, t - 0.2)) * 0.9; r.inclina += rn(t, 0.6, semente) * 0.03; }
    const per = 2.4 + (semente % 2.6), c = (t + semente * 1.37) % per, dupla = Math.floor((t + semente * 1.37) / per) % 3 === 0;
    const pis = c < 0.14 ? Math.sin(c / 0.14 * Math.PI) : (dupla && c > 0.28 && c < 0.42 ? Math.sin((c - 0.28) / 0.14 * Math.PI) : 0);
    r.palp *= 1 - pis;
    r.olhX = Math.round(rn(t, 0.45, semente) * 3) / 3 * 0.22; r.olhY = Math.round(rn(t, 0.35, semente + 9) * 3) / 3 * 0.1;
    for (const o of olhar) if (t >= o.t) { if (o.x !== undefined) r.olhX = o.x + r.olhX * 0.3; if (o.y !== undefined) r.olhY = o.y + r.olhY * 0.3; }
    return r;
  }
  return { pose, rosto };
}
