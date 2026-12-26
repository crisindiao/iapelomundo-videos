"""Mixagem do episódio: vozes + trilha gerada por cena (grátis, sem direitos de terceiros) + efeitos nos eventos do roteiro.
Uso: python3 mix.py episodios/ep1.json episodios/ep1_vozes.wav saida.wav"""
import json, sys, wave, numpy as np
ep = json.load(open(sys.argv[1])); SR = 44100
with wave.open(sys.argv[2]) as w: v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
n = len(v); t = np.arange(n) / SR; m = np.zeros(n)
def env(a, b, ataque=0.8, queda=0.8):
    e = np.clip((t - a) / ataque, 0, 1) * np.clip((b - t) / queda, 0, 1); return e
# trilha por cena: acordes graves + pulso; clima muda com a cena
cenas = []; pl = ep['planos']
for i, p in enumerate(pl):
    fim = pl[i + 1]['t'] if i + 1 < len(pl) else ep['total']
    if cenas and cenas[-1][0] == p['cena']: cenas[-1][2] = fim
    else: cenas.append([p['cena'], p['t'], fim])
CLIMA = {'cozinha': ([110, 130.8, 164.8], 0.75, 0.05), 'escritorio': ([98, 116.5, 146.8], 0.55, 0.045), 'loja': ([92.5, 110, 138.6], 0.4, 0.06)}
for nome, a, b in cenas:
    notas, bpm, vol = CLIMA.get(nome, CLIMA['escritorio']); e = env(a, b, 1.2, 0.6)
    pad = sum(np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + k)) for k, f in enumerate(notas)) / len(notas)
    pulso = np.sin(2 * np.pi * 55 * t) * np.exp(-((t % bpm) / 0.1)) * 0.6
    sub = np.sin(2 * np.pi * notas[0] / 2 * t) * 0.4
    m += (pad * 0.9 + pulso * 0.5 + sub) * e * vol * (1.6 if nome == 'loja' else 1)
def som(pos, *sigs):
    for sig in sigs:
        s = int(pos * SR); e = min(n, s + len(sig)); m[s:e] += sig[:e - s]
def tom(f, d, dec, amp): k = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * k) * np.exp(-k / dec) * amp
def ruido(d, amp, f=None):
    k = np.random.default_rng(1).normal(0, 1, int(d * SR)); e = np.linspace(0, 1, len(k)) ** 0.5 * np.linspace(1, 0, len(k)) ** 2
    if f: k = np.convolve(k, np.ones(f) / f, 'same')
    return k * e * amp
ev = ep.get('sons', {})
if not ev:  # episódio 1 (eventos fixos, mantidos como foram aprovados)
    # tensão crescendo durante o golpe
    tens = np.clip((t - 13) / 10, 0, 1) * (t < 23.3)
    m += np.sin(2 * np.pi * 220 * t + 3 * np.sin(2 * np.pi * 5 * t)) * tens * 0.025
    for b in np.arange(19.6, 23.1, 0.72): som(b, tom(52, 0.18, 0.05, 0.55)); som(b + 0.17, tom(48, 0.18, 0.05, 0.4))   # coração
    som(23.2, tom(1318, 0.7, 0.18, 0.2), tom(1975, 0.7, 0.15, 0.15))                                                    # plim do Pix
    for p in pl:                                                                                                          # whoosh nos cortes de cena
        if p.get('transicao') == 'fade': som(max(0, p['t'] - 0.35), ruido(0.7, 0.12, 30))
    som(24.05, tom(1568, 1.0, 0.3, 0.06), tom(2093, 1.0, 0.3, 0.06))                                                         # sininho da porta
    for tt in (46.9, 49.9): som(tt, tom(73, 1.4, 0.6, 0.5), ruido(0.4, 0.15, 60))                                         # impacto de revelação
    for k in range(10): som(58.8 + k * 0.32, tom(1800 + (k % 3) * 200, 0.05, 0.02, 0.06))                                  # bips da cópia de arquivos
    som(61.8, tom(65, 2.5, 1.0, 0.45), tom(98, 2.5, 0.8, 0.2))                                                            # acorde final
else:  # episódios novos: efeitos vindos do roteiro (ep['sons'])
    if ep.get('tensao'): a0, b0 = ep['tensao']; m += np.sin(2 * np.pi * 220 * t + 3 * np.sin(2 * np.pi * 5 * t)) * np.clip((t - a0) / max(0.1, b0 - a0), 0, 1) * (t < b0) * 0.025
    for x in ev.get('toque', []):                                                  # toque de celular (2 trinados)
        for k in range(2): som(x + k * 0.5, *[tom(f, 0.35, 0.2, 0.07) for f in (1320, 1660)])
    for x in ev.get('sms', []): som(x, tom(1760, 0.25, 0.08, 0.12), tom(2350, 0.3, 0.1, 0.08))          # notificação
    for x in ev.get('desliga', []):                                                 # tu-tu-tu de chamada encerrada
        for k in range(3): som(x + k * 0.32, tom(425, 0.18, 0.5, 0.08))
    for x in ev.get('impacto', []): som(x, tom(73, 1.4, 0.6, 0.5), ruido(0.4, 0.15, 60))
    for x in ev.get('plim', []): som(x, tom(1318, 0.7, 0.18, 0.2), tom(1975, 0.7, 0.15, 0.15))
    for a0, b0 in ev.get('coracao', []):
        for b in np.arange(a0, b0, 0.72): som(b, tom(52, 0.18, 0.05, 0.55)); som(b + 0.17, tom(48, 0.18, 0.05, 0.4))
    for x in ev.get('bips', []):
        for k in range(10): som(x + k * 0.32, tom(1800 + (k % 3) * 200, 0.05, 0.02, 0.06))
    for p in pl:
        if p.get('transicao') == 'fade': som(max(0, p['t'] - 0.35), ruido(0.7, 0.12, 30))
    if ep.get('cartela'): som(ep['cartela']['t'] - 0.4, tom(65, 2.5, 1.0, 0.45), tom(98, 2.5, 0.8, 0.2))   # acorde final
# abaixa a trilha quando há voz (ducking) e mistura
vz = np.convolve(np.abs(v), np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same'); m *= 1 - 0.5 * np.clip(vz / 0.04, 0, 1)
out = v + m; out /= max(1, np.abs(out).max() / 0.95)
with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('ok', round(n / SR, 2))
