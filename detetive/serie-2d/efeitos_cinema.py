#!/usr/bin/env python3
"""Efeitos de cinema da série "O Maestro dos Golpes" (aprovados por Crystian em 28/12/2026).

Só o que ele aprovou:
  - TRANSIÇÕES: em cada corte de cena, borrão de zoom rápido + "whoosh".
  - VIRADAS: zoom de impacto (até 10%, para não cortar a legenda) + batida grave
    nos momentos de "sons.impacto" do <ep>.json (as revelações do episódio).
  - LOOK DE CINEMA: cor de cinema (sombras esverdeadas, luzes quentes), brilho nas
    luzes (bloom + halation), bordas mais escuras, lente leve e grão de filme.
NÃO usar: glitch, chuva/chiado, alerta vermelho, câmera tremendo (reprovados ou não pedidos).
O diretor (agente de Edição) decide as viradas: no máximo 2 por episódio; se não houver
revelação forte, rode com --sem-viradas.

Uso: python3 efeitos_cinema.py entrada.mp4 episodios/epN.json saida.mp4 [--sem-viradas]
     [--aproximar t1,t2] [--silencio t1,t2]
Testes escolhidos pelo Diretor de Edição (plano_efeitos):
  --aproximar: aproximação lenta (push-in de até 4%) do momento até o próximo corte.
  --silencio:  silêncio dramático, a mistura cai quase a zero por 0,4 s antes da revelação.
Grátis: só numpy + opencv + ffmpeg. Saída com áudio em -14 LUFS.
"""
import sys, json, wave, subprocess, numpy as np, cv2

src, epjson, dst = sys.argv[1:4]
SEM_VIRADAS = "--sem-viradas" in sys.argv
def _lista(flag):
    if flag in sys.argv:
        return sorted(float(x) for x in sys.argv[sys.argv.index(flag) + 1].split(",") if x)
    return []
APROX = _lista("--aproximar")
SILENCIO = _lista("--silencio")
rng = np.random.default_rng(28)

def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height,r_frame_rate", "-of", "csv=p=0", path],
                         capture_output=True, text=True).stdout.strip().split(",")
    n, d = out[2].split("/")
    return int(out[0]), int(out[1]), float(n) / float(d)
W, H, FPS = probe(src)

ep = json.load(open(epjson))
PUNCH = [] if SEM_VIRADAS else sorted(ep.get("sons", {}).get("impacto", []))[:2]

# ---------- 1ª passada: achar os cortes de cena ----------
def detect_cuts(path):
    cap = cv2.VideoCapture(path); prev = None; i = 0; cuts = []
    while True:
        ok, f = cap.read()
        if not ok: break
        s = cv2.resize(f, (135, 240)).astype(np.float32) / 255
        if prev is not None and np.abs(s - prev).mean() > 0.15 and i / FPS > 0.6:
            if not cuts or i / FPS - cuts[-1] > 0.5: cuts.append(i / FPS)
        prev = s; i += 1
    return cuts, i / FPS
CUTS, DUR = detect_cuts(src)
END_SAFE = DUR - 3.5          # cartela final fica limpa
CUTS = [c for c in CUTS if c < END_SAFE]
PUNCH = [p for p in PUNCH if 0.6 < p < END_SAFE]
APROX = [p for p in APROX if p < END_SAFE]
SILENCIO = [p for p in SILENCIO if 0.3 < p < END_SAFE]
print(f"cortes: {[round(c,2) for c in CUTS]}  viradas: {PUNCH}  aproximar: {APROX}  silencio: {SILENCIO}")

def aprox_scale(T):
    for p in APROX:
        nxt = min([c for c in CUTS if c > p + 0.3] + [END_SAFE])
        if p <= T < nxt and nxt - p >= 2.0:
            return 0.04 * (T - p) / (nxt - p)
    return 0.0

def ease(x): return 1 - (1 - x) ** 3
def punch_scale(T):
    s = 0.0
    for p in PUNCH:
        nxt = min([c for c in CUTS if c > p + 0.05] + [DUR])
        if p <= T < nxt:
            d = T - p
            s = max(s, 0.055 * ease(d / 0.12) if d < 0.12 else 0.055 * (1 - 0.35 * min(1, (d - 0.12) / 1.2)))
    return s

# ---------- vídeo ----------
rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
wr = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                       "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
                       "-pix_fmt", "yuv420p", dst + ".v.mp4"], stdin=subprocess.PIPE)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r2 = ((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.7)) ** 2
vig = np.clip(1 - 0.42 * r2, 0, 1)[..., None]
CA_R = cv2.getRotationMatrix2D((W / 2, H / 2), 0, 1.003)
CA_B = cv2.getRotationMatrix2D((W / 2, H / 2), 0, 0.997)

def zoomblur(img, strength, n=9):
    acc = np.zeros_like(img)
    for i in range(n):
        M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, 1 + strength * i / n)
        acc += cv2.warpAffine(img, M, (W, H), borderMode=cv2.BORDER_REFLECT)
    return acc / n

t = 0
while True:
    b = rd.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    T = t / FPS
    f = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
    # viradas: zoom de impacto (centro um pouco acima do meio, legenda continua inteira)
    ps = punch_scale(T) + aprox_scale(T)
    if ps > 0:
        M = cv2.getRotationMatrix2D((W / 2, H * 0.42), 0, 1 + ps)
        f = cv2.warpAffine(f, M, (W, H), borderMode=cv2.BORDER_REFLECT)
    # transições: borrão de zoom nos cortes e no início de cada virada
    for c in CUTS + PUNCH:
        d = T - c
        if 0 <= d < 0.13: f = zoomblur(f, 0.09 * (1 - d / 0.13))
    if T < END_SAFE + 0.5:
        lum = f.max(axis=2); wht = f.min(axis=2)
        # brilho nas luzes (bloom) + halation avermelhada
        m = np.clip((0.5 * lum + 0.5 * wht - 0.80) / 0.2, 0, 1)[..., None]
        q = cv2.resize(f * m, (W // 4, H // 4))
        bl = cv2.resize(cv2.GaussianBlur(q, (0, 0), 8) + cv2.GaussianBlur(q, (0, 0), 22), (W, H))
        f = f + 0.30 * bl + 0.18 * bl * np.array([0.15, 0.35, 1.0], np.float32)
        # cor de cinema
        f = np.clip(f, 0, 1.4); f = f / (1 + 0.18 * f)
        l = (0.114 * f[..., 0] + 0.587 * f[..., 1] + 0.299 * f[..., 2])[..., None]
        f = f + (1 - l) ** 2 * np.array([0.055, 0.03, -0.03], np.float32) + l * l * np.array([-0.05, 0.01, 0.06], np.float32)
        f = np.clip(f, 0, 1); f = f * f * (3 - 2 * f) * 0.35 + f * 0.65
        f = f * (0.55 + 0.45 * vig)
        # lente leve
        f[..., 2] = cv2.warpAffine(f[..., 2], CA_R, (W, H), borderMode=cv2.BORDER_REFLECT)
        f[..., 0] = cv2.warpAffine(f[..., 0], CA_B, (W, H), borderMode=cv2.BORDER_REFLECT)
        # grão de filme
        g = rng.normal(0, 0.03, (H // 2, W // 2)).astype(np.float32)
        f = f + cv2.resize(g, (W, H))[..., None] * (0.6 + 0.4 * (1 - l))
    wr.stdin.write((np.clip(f, 0, 1) * 255).astype(np.uint8).tobytes()); t += 1
wr.stdin.close(); wr.wait()

# ---------- som: whoosh nos cortes + batida grave nas viradas ----------
SR = 48000; n = int(DUR * SR); out = np.zeros(n)
def add(x, at, gain):
    i = int(at * SR); j = min(n, i + len(x))
    if i < n: out[i:j] += gain * x[:j - i]
tt = lambda d: np.arange(int(d * SR)) / SR
def bandnoise(d, f0, f1):
    x = rng.normal(0, 1, int(d * SR)); X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    X[(fr < f0) | (fr > f1)] = 0; return np.fft.irfft(X, len(x))
def whoosh(d=0.45):
    a = tt(d); x = np.zeros(len(a)); seg = len(a) // 12
    for k in range(12):
        fc = 300 + 2600 * np.sin(np.pi * k / 11); y = bandnoise(seg / SR, fc * 0.6, fc * 1.4)
        x[k * seg:k * seg + len(y)] = y
    return x * np.sin(np.pi * a / d) ** 2 / np.abs(x).max()
def boom():
    a = tt(1.2); fq = 60 * np.exp(-a * 2.2) + 38; ph = 2 * np.pi * np.cumsum(fq) / SR
    x = np.tanh(2.2 * np.sin(ph)) * np.exp(-a * 3.2); x[:240] += np.linspace(1, 0, 240) * rng.normal(0, 1, 240)
    return x / np.abs(x).max()
for c in CUTS: add(whoosh(), max(0, c - 0.22), 0.22)
for p in PUNCH: add(boom(), p, 0.55)
with wave.open(dst + ".sfx.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
# silêncio dramático: rampa de 0,08 s até 12% do volume por 0,4 s, e volta
SIL = ""
for p in SILENCIO:
    a0, a1, b1, b0 = p, p + 0.08, p + 0.32, p + 0.4
    SIL += (f",volume='if(between(t,{a0},{b0}),if(lt(t,{a1}),1-0.88*(t-{a0})/0.08,"
            f"if(gt(t,{b1}),0.12+0.88*(t-{b1})/0.08,0.12)),1)':eval=frame")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst + ".v.mp4", "-i", src, "-i", dst + ".sfx.wav",
                "-filter_complex",
                "[1:a]aresample=48000,aformat=channel_layouts=stereo" + SIL + "[d];[2:a]aformat=channel_layouts=stereo[s];"
                "[d][s]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]",
                "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart", "-shortest", dst], check=True)
import os
for ext in (".v.mp4", ".sfx.wav"): os.remove(dst + ext)
print("ok:", dst)
