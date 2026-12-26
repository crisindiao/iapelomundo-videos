// Biblioteca de movimentos: poses-chave, ciclo de caminhada, camadas procedurais (respiração, peso, gestos de fala),
// emoções do rosto e mistura suave entre ações. Compartilhada por todos os personagens.
const lerp = (a, b, k) => a + (b - a) * k;
export const suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const ruido = (t, f, s = 0) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.31 + s * 1.7) * 0.3 + Math.sin(t * f * 4.7 + s * 0.3) * 0.1;

// ---- poses-chave (rotações em radianos). s = escala do personagem
export const POSES = {
  empe: () => ({ ombroL: [0.06, 0, 0.13], ombroR: [0.06, 0, -0.13], cotoveloL: [-0.22, 0, 0], cotoveloR: [-0.22, 0, 0], pulsoL: [0, 0, 0], pulsoR: [0, 0, 0], maoL: 0.35, maoR: 0.35 }),
  sentada: (s) => ({ quadrilY: -(0.92 * s - 0.5), coxaL: [-1.45, 0, 0.06], coxaR: [-1.45, 0, -0.06], joelhoL: [1.4, 0, 0], joelhoR: [1.4, 0, 0], peL: [0.05, 0, 0], peR: [0.05, 0, 0], coluna: [0.08, 0, 0],
    ombroL: [-0.25, 0, 0.12], ombroR: [-0.25, 0, -0.12], cotoveloL: [-0.9, 0, 0], cotoveloR: [-0.9, 0, 0], maoL: 0.4, maoR: 0.4 }),
  celular: (s, sentado) => ({ ...(sentado ? POSES.sentada(s) : {}), ombroL: [-0.45, 0.1, 0.22], ombroR: [-0.5, -0.1, -0.2], cotoveloL: [-1.55, 0.3, 0], cotoveloR: [-1.5, -0.35, 0], pulsoL: [0.2, 0, -0.5], pulsoR: [0.35, 0.2, 0.45], maoL: 0.55, maoR: 0.5, cabeca: [0.12, 0, 0], pescoco: [0.08, 0, 0] }),
  maosNaMesa: (s) => ({ ...POSES.sentada(s), coluna: [0.18, 0, 0], ombroL: [-0.7, 0.2, 0.15], ombroR: [-0.7, -0.2, -0.15], cotoveloL: [-1.2, 0.5, 0], cotoveloR: [-1.2, -0.5, 0], pulsoL: [0, 0, -0.3], pulsoR: [0, 0, 0.3], maoL: 0.25, maoR: 0.25 }),
  apontarR: () => ({ ...POSES.empe(), ombroR: [-1.25, -0.25, -0.15], cotoveloR: [-0.15, 0, 0], pulsoR: [0, 0, 0.1], maoR: 0.75 }),
  maoNoPeito: () => ({ ...POSES.empe(), ombroR: [-0.55, 0.3, -0.1], cotoveloR: [-1.9, 0, 0], pulsoR: [0, 0.4, 0.3], maoR: 0.15 }),
  maosNaBoca: () => ({ ...POSES.empe(), ombroL: [-0.65, 0.35, 0.25], ombroR: [-0.65, -0.35, -0.25], cotoveloL: [-2.2, 0, 0], cotoveloR: [-2.2, 0, 0], pulsoL: [0.2, 0, -0.4], pulsoR: [0.2, 0, 0.4], maoL: 0.2, maoR: 0.2, cabeca: [0.1, 0, 0] }),
  aflita: () => ({ ...POSES.empe(), ombroL: [-0.45, 0.3, 0.3], ombroR: [-0.45, -0.3, -0.3], cotoveloL: [-1.3, 0.4, 0], cotoveloR: [-1.3, -0.4, 0], maoL: 0.1, maoR: 0.1, coluna: [0.05, 0, 0] }),
  cruzarBracos: () => ({ ...POSES.empe(), ombroL: [-0.5, 0.5, 0.2], ombroR: [-0.55, -0.5, -0.2], cotoveloL: [-1.9, 0.6, 0], cotoveloR: [-1.85, -0.6, 0], maoL: 0.5, maoR: 0.5 }),
  lupa: (s, sentado) => ({ ...(sentado ? POSES.maosNaMesa(s) : POSES.empe()), ombroR: [-0.9, -0.3, -0.25], cotoveloR: [-1.6, -0.2, 0], pulsoR: [0.2, 0, 0.6], maoR: 0.7, cabeca: [0.12, 0, 0] }),
};
// ---- ciclo de caminhada (fase 0..1 por passo duplo)
export function andar(fase, intensidade = 1) {
  const a = fase * Math.PI * 2, k = intensidade;
  return { coxaL: [Math.sin(a) * 0.45 * k, 0, 0.04], coxaR: [-Math.sin(a) * 0.45 * k, 0, -0.04], joelhoL: [Math.max(0, -Math.cos(a)) * 0.9 * k + 0.05, 0, 0], joelhoR: [Math.max(0, Math.cos(a)) * 0.9 * k + 0.05, 0, 0],
    peL: [-Math.sin(a) * 0.2 * k, 0, 0], peR: [Math.sin(a) * 0.2 * k, 0, 0], ombroL: [-Math.sin(a) * 0.35 * k, 0, 0.12], ombroR: [Math.sin(a) * 0.35 * k, 0, -0.12],
    cotoveloL: [-0.35 - Math.max(0, Math.sin(a)) * 0.3 * k, 0, 0], cotoveloR: [-0.35 - Math.max(0, -Math.sin(a)) * 0.3 * k, 0, 0], quadril: [0, Math.sin(a) * 0.08 * k, 0], peito: [0, -Math.sin(a) * 0.1 * k, 0], quadrilY: -Math.abs(Math.cos(a)) * 0.025 * k, maoL: 0.35, maoR: 0.35 };
}
function misturar(a, b, k) {
  const o = {}; const chaves = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const c of chaves) { const x = a[c], y = b[c];
    if (Array.isArray(x) || Array.isArray(y)) { const p = x || [0, 0, 0], q = y || [0, 0, 0]; o[c] = [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)]; }
    else o[c] = lerp(x ?? (c.startsWith('mao') ? 0.3 : 0), y ?? (c.startsWith('mao') ? 0.3 : 0), k); }
  return o;
}
function somar(base, add) { for (const c in add) { const v = add[c]; if (Array.isArray(v)) { const b = base[c] || [0, 0, 0]; base[c] = [b[0] + v[0], b[1] + v[1], b[2] + v[2]]; } else base[c] = (base[c] || 0) + v; } return base; }

// ---- emoções do rosto (sobrancelha, ângulo: + bravo / - preocupado, pálpebra, sorriso, aperto)
export const EMOCOES = {
  neutra: { sobr: 0, sobrAng: 0, palp: 1, sorriso: 0.05, aperto: 0 },
  feliz: { sobr: 0.25, sobrAng: -0.1, palp: 0.85, sorriso: 0.85, aperto: 0.4 },
  carinho: { sobr: 0.3, sobrAng: -0.3, palp: 0.85, sorriso: 0.55, aperto: 0.3 },
  preocupada: { sobr: 0.45, sobrAng: -0.9, palp: 1.05, sorriso: -0.45, aperto: 0 },
  tensa: { sobr: 0.2, sobrAng: -0.5, palp: 1.1, sorriso: -0.25, aperto: 0.1 },
  assustada: { sobr: 0.9, sobrAng: -0.5, palp: 1.25, sorriso: -0.3, aperto: 0 },
  triste: { sobr: 0.3, sobrAng: -1.0, palp: 0.7, sorriso: -0.6, aperto: 0 },
  desconfiada: { sobr: -0.15, sobrAng: 0.5, palp: 0.7, sorriso: -0.1, aperto: 0.5, sobrL: 0.5 },
  seria: { sobr: -0.2, sobrAng: 0.45, palp: 0.9, sorriso: -0.15, aperto: 0.2 },
  surpresa: { sobr: 1, sobrAng: 0, palp: 1.25, sorriso: 0, aperto: 0 },
  decidida: { sobr: -0.1, sobrAng: 0.6, palp: 0.85, sorriso: 0.1, aperto: 0.3 },
};

// ---- controlador de um personagem num episódio: ações e emoções no tempo + camadas procedurais
export function controlador(p, roteiro, falas) {
  const acoes = roteiro.acoes || [], emo = roteiro.emocoes || [], olhar = roteiro.olhar || [];
  const sentado = t => { let r = false; for (const a of acoes) if (t >= a.t) r = !!a.sentado; return r; };
  const poseEm = (a, t) => {
    if (a.pose === 'andar') { const prog = Math.min(1, (t - a.t) / a.dur), f = (t - a.t) * (a.ritmo || 1.8); return { ...andar(f, prog < 1 ? 1 : 0), _pos: [lerp(a.de[0], a.para[0], suave(prog)), lerp(a.de[1], a.para[1], suave(prog))], _rotY: a.rotY }; }
    return POSES[a.pose](p.s, a.sentado);
  };
  function pose(t) {
    let atual = POSES.empe(), pos = null, rotY = null;
    for (let i = 0; i < acoes.length; i++) { const a = acoes[i]; if (t < a.t) break;
      const alvo = poseEm(a, t), k = suave((t - a.t) / (a.transicao ?? 0.45)); atual = misturar(atual, alvo, k);
      if (alvo._pos) pos = alvo._pos; if (alvo._rotY !== undefined) rotY = alvo._rotY; else if (a.rotY !== undefined) rotY = a.rotY; if (a.pos) pos = a.pos; }
    // camadas procedurais: respiração, troca de peso, micro-movimento da cabeça
    const sd = p.d.semente || 1, resp = Math.sin(t * 1.6 + sd) * 0.018;
    somar(atual, { peito: [resp, 0, 0], coluna: [0, ruido(t, 0.25, sd) * 0.03, ruido(t, 0.2, sd + 3) * 0.015], cabeca: [ruido(t, 0.6, sd + 1) * 0.035, ruido(t, 0.4, sd + 2) * 0.06, ruido(t, 0.3, sd + 5) * 0.03],
      ombroL: [0, 0, resp * 0.5], ombroR: [0, 0, -resp * 0.5] });
    // gestos de fala: braços e cabeça acompanham a energia da voz
    const f = falaDe(t);
    if (f && !roteiro.semGestos) { const e = energia(f, t), e2 = energia(f, t - 0.25), bat = Math.max(0, e - e2);
      somar(atual, { cabeca: [bat * 0.35 - e * 0.04, ruido(t, 1.3, sd) * 0.12 * e, ruido(t, 0.9, sd) * 0.06], pescoco: [e * 0.04, 0, 0], peito: [-e * 0.03, ruido(t, 0.7, sd) * 0.06 * e, 0] });
      if (!sentado(t) || roteiro.gestoSentado) { const g = suave(e * 1.4); const lado = Math.sin(t * 0.9 + sd) > 0 ? 1 : 0;
        somar(atual, { [lado ? 'ombroR' : 'ombroL']: [-0.45 * g, 0, 0], [lado ? 'cotoveloR' : 'cotoveloL']: [-0.7 * g, 0, 0], [lado ? 'pulsoR' : 'pulsoL']: [0, (lado ? 1 : -1) * 0.5 * g, 0], [lado ? 'maoR' : 'maoL']: -0.2 * g }); } }
    return { pose: atual, pos, rotY };
  }
  function falaDe(t) { for (const f of falas) if (f.quem === p.id && t >= f.ini && t < f.ini + f.dur) return f; return null; }
  function energia(f, t) { const k = Math.floor((t - f.ini) * 30); return k < 0 || k >= f.env.length ? 0 : f.env[k]; }
  function rosto(t) {
    let r = { ...EMOCOES.neutra };
    for (const e of emo) { if (t < e.t) break; const k = suave((t - e.t) / 0.35); const alvo = EMOCOES[e.emocao]; for (const c in alvo) r[c] = lerp(r[c] ?? 0, alvo[c], k); }
    const f = falaDe(t); r.aberto = 0; r.largo = 0;
    if (f) { const e = energia(f, t); r.aberto = Math.min(1, e * 0.85); r.largo = ruido(t, 7, 1) * 0.3 * e; r.sobr += Math.max(0, e - energia(f, t - 0.2)) * 0.8; }
    // piscar (com intervalo variado) e microssacadas do olhar
    const sd = p.d.semente || 1, ciclo = (t + sd * 1.37) % (3.2 + (sd % 3)), pisca = ciclo < 0.14 ? Math.sin(ciclo / 0.14 * Math.PI) : 0;
    r.palp = r.palp * (1 - pisca);
    r.olharX = Math.round(ruido(t, 0.5, sd) * 3) / 3 * 0.15; r.olharY = Math.round(ruido(t, 0.4, sd + 9) * 3) / 3 * 0.08;
    for (const o of olhar) if (t >= o.t) { r.olharX = o.x + r.olharX * 0.4; r.olharY = o.y + r.olharY * 0.4; }
    return r;
  }
  return { pose, rosto };
}
