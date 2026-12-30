"""Gera as vozes de um episódio com o Fish Audio (modelo grátis s3-pro-free) e mede cada fala.

Uso: FISH_API_KEY=... python3 vozes.py episodios/ep2_roteiro.json
Lê:  {"ep": "ep2", "inicio": 0.15, "falas": [{"quem","txt","pausa","telefone"?, ...}]}
Grava: episodios/<ep>_vozes.wav e episodios/<ep>_falas.json (ini, dur e envelope a 30/s de cada fala).
A chave fica só na variável de ambiente; nunca em arquivo.
"""
import json, os, sys, subprocess, wave
import numpy as np
from fishaudio import FishAudio
from fishaudio.types import ReferenceAudio

KOK = "/home/claude/kok"
VOZ = {"cida": "cida", "lia": "lia", "bene": "det", "golp": "golp", "maestro": "maestro"}
REF_TXT = "Olha, eu vou te contar uma coisa que aconteceu comigo ontem à noite, e até agora eu não acredito no que eu vi."
SR = 44100

R = json.load(open(sys.argv[1], encoding="utf-8"))
ep = R["ep"]
pasta = os.path.join(KOK, ep + "f")
os.makedirs(pasta, exist_ok=True)
c = FishAudio()
refs = {}
partes, falas, t = [], [], 0.0

sil0 = os.path.join(pasta, "sil0.wav")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", str(R.get("inicio", 0.15)), sil0], check=True)
partes.append(sil0); t = R.get("inicio", 0.15)

for i, f in enumerate(R["falas"]):
    v = VOZ[f["quem"]]
    if v not in refs:
        refs[v] = [ReferenceAudio(audio=open(f"{KOK}/ref_{v}.wav", "rb").read(), text=REF_TXT)]
    mp3 = os.path.join(pasta, f"{i:02d}_{f['quem']}.mp3")
    if not os.path.exists(mp3):
        open(mp3, "wb").write(c.tts.convert(text=f["txt"], references=refs[v], model="s3-pro-free", format="mp3", language="pt"))
    wav = os.path.join(pasta, f"{i:02d}.wav")
    af = "highpass=f=300,lowpass=f=3400,acompressor" if f.get("telefone") else "anull"
    # corta silêncio do começo/fim da fala gerada, para o ritmo ficar justo
    af += ",silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-af", af, "-ar", str(SR), "-ac", "1", wav], check=True)
    with wave.open(wav) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    dur = len(x) / SR
    hop = SR // 30
    env = [float(np.sqrt(np.mean(x[k:k + hop] ** 2))) for k in range(0, len(x), hop)]
    mx = max(env) or 1
    env = [round(min(1, e / (0.6 * mx)), 2) for e in env]
    pausa = f.get("pausa", 0.35)
    padw = os.path.join(pasta, f"{i:02d}p.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", f"apad=pad_dur={pausa}", padw], check=True)
    partes.append(padw)
    item = {k: v for k, v in f.items() if k not in ("pausa", "telefone")}
    item.update(ini=round(t, 3), dur=round(dur, 3), env=env)
    falas.append(item)
    t += dur + pausa
    print(i, f["quem"], round(dur, 2), flush=True)

lista = os.path.join(pasta, "lista.txt")
open(lista, "w").write("".join(f"file '{p}'\n" for p in partes))
saida = f"episodios/{ep}_vozes.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lista, "-ar", str(SR), "-ac", "1", saida], check=True)
json.dump(dict(total=round(t, 2), falas=falas), open(f"episodios/{ep}_falas.json", "w"), ensure_ascii=False)
print("total", round(t, 2))
