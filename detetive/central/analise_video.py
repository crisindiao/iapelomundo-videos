"""Análise completa de um vídeo, segundo a segundo (ffmpeg + numpy, grátis).

Examina o vídeo INTEIRO, não amostras:
- duração/formato (ffprobe)
- movimento por segundo (diferença média entre quadros a 6 fps em 90x160)
- cortes de cena (picos de diferença)
- volume por segundo (ebur128 momentâneo) e silêncios
- falas com tempos (arquivo de falas do estúdio, ou transcrição informada)
- folhas de contato: 1 quadro a cada 2 s, para revisão visual humana/IA
"""
import json, os, re, subprocess
import numpy as np

W, H, FPS = 90, 160, 6


def _run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(video):
    r = _run(["ffprobe", "-v", "error", "-show_entries",
              "format=duration:stream=codec_type,width,height,r_frame_rate",
              "-of", "json", video])
    d = json.loads(r.stdout)
    v = [s for s in d["streams"] if s["codec_type"] == "video"][0]
    a = any(s["codec_type"] == "audio" for s in d["streams"])
    num, den = v["r_frame_rate"].split("/")
    return dict(duracao=float(d["format"]["duration"]), largura=v["width"],
                altura=v["height"], fps=round(float(num) / float(den), 2), tem_audio=a,
                vertical=v["height"] > v["width"])


def movimento(video, dur):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", video, "-vf",
                          f"fps={FPS},scale={W}:{H},format=gray", "-f", "rawvideo", "-"],
                         stdout=subprocess.PIPE)
    raw = p.stdout.read()
    p.wait()
    q = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
    dif = np.abs(np.diff(q, axis=0)).mean(axis=(1, 2))  # 0..255
    brilho = q.mean(axis=(1, 2))
    n = int(np.ceil(dur))
    por_s, luz = [], []
    for s in range(n):
        seg = dif[s * FPS:(s + 1) * FPS]
        por_s.append(round(float(seg.mean()) if len(seg) else 0.0, 2))
        b = brilho[s * FPS:(s + 1) * FPS]
        luz.append(round(float(b.mean()) if len(b) else 0.0, 1))
    # cortes: pico isolado muito acima da mediana local
    med = np.median(dif) + 1e-3
    cortes = []
    for i, v in enumerate(dif):
        if v > max(18.0, 6 * med) and (not cortes or (i + 1) / FPS - cortes[-1] > 0.5):
            cortes.append(round((i + 1) / FPS, 2))
    return por_s, cortes, luz


def volume(video, dur):
    r = _run(["ffmpeg", "-nostats", "-i", video, "-filter_complex", "ebur128=peak=none",
              "-f", "null", "-"])
    pts = re.findall(r"t:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf).*?I:\s*(-?[\d.]+)", r.stderr)
    n = int(np.ceil(dur))
    por_s = [-70.0] * n
    for t, m, _ in pts:
        s = int(float(t))
        if s < n and m != "-inf":
            por_s[s] = max(por_s[s], float(m))
    integ = re.findall(r"I:\s*(-?[\d.]+) LUFS", r.stderr)
    lufs = float(integ[-1]) if integ else None
    r2 = _run(["ffmpeg", "-nostats", "-i", video, "-af", "silencedetect=n=-40dB:d=0.6",
               "-f", "null", "-"])
    ini = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r2.stderr)]
    fim = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r2.stderr)]
    silencios = [[round(a, 2), round(b, 2)] for a, b in zip(ini, fim + [dur])]
    return [round(v, 1) for v in por_s], lufs, silencios


def folhas_contato(video, dur, pasta, passo=2):
    os.makedirs(pasta, exist_ok=True)
    out = os.path.join(pasta, "contato_%02d.jpg")
    _run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf",
          f"fps=1/{passo},scale=180:-1,drawtext=text='%{{pts\\:hms}}':x=4:y=4:fontsize=14:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x2",
          out])
    return sorted(os.path.join(pasta, f) for f in os.listdir(pasta) if f.startswith("contato_"))


def falas_do_episodio(ep_json):
    d = json.load(open(ep_json, encoding="utf-8"))
    falas = [dict(quem=f["quem"], txt=f["txt"], ini=round(f["ini"], 2),
                  fim=round(f["ini"] + f["dur"], 2), emocao=f.get("emocao"),
                  intencao=f.get("intencao")) for f in d["falas"]]
    planos = [p["t"] for p in d.get("planos", []) if "t" in p and "cena" in p]
    return d, falas, planos


def analisar(video, ep_json=None, pasta_saida=None):
    info = probe(video)
    dur = info["duracao"]
    mov, cortes, luz = movimento(video, dur)
    vol, lufs, sil = volume(video, dur) if info["tem_audio"] else ([], None, [])
    fatos = dict(arquivo=os.path.basename(video), **info, movimento_s=mov,
                 cortes_detectados=cortes, brilho_s=luz, volume_s=vol, lufs=lufs,
                 silencios=sil, examinado="vídeo inteiro, %d quadros/s" % FPS)
    if ep_json:
        d, falas, planos = falas_do_episodio(ep_json)
        fatos.update(titulo=d.get("titulo"), falas=falas, planos=planos,
                     cartela_t=d.get("cartela", {}).get("t"),
                     insercoes=[p["t"] for p in d.get("planos", []) if p.get("insert")])
    else:
        fatos.update(falas=[], planos=cortes)
    if pasta_saida:
        fatos["folhas"] = [os.path.relpath(f, pasta_saida) for f in
                           folhas_contato(video, dur, os.path.join(pasta_saida, "quadros"))]
    return fatos
