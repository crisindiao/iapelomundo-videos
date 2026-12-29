#!/usr/bin/env python3
"""Central de Inteligência — O Maestro dos Golpes.

Uso:
  python3 central.py importar <arquivo.csv>          métricas (Metricool ou manual)
  python3 central.py analisar <ep> <video.mp4> [ep.json] [--publicado "AAAA-MM-DD HH:MM"]
  python3 central.py tarefas [agente]                caixa de tarefas
  python3 central.py concluir <id> "resultado"       executor marca tarefa feita
  python3 central.py reavaliar <ep> <video.mp4> [ep.json]   mede de novo e compara
  python3 central.py painel                          gera painel/index.html com os dados
"""
import csv, json, os, sys, datetime, statistics
from nucleo import Store, Barramento, agora, AQUI
import analise_video
from agentes import ORDEM, EXECUTORES, DiretorStorytelling, DiretorAnimacao

S = Store()
BUS = Barramento(S)
NUM = {"duracao", "views", "likes", "comentarios", "compart", "alcance", "conclusao",
       "tempo_medio", "foryou", "perfil", "busca", "salvos", "seguidores_novos",
       "inscritos", "ganhos", "perdidos", "views_dia"}


def _num(k, v):
    if k in NUM:
        if v in ("", None):
            return None  # vazio = sem dado (não é zero)
        return float(v) if "." in v else int(v)
    return v


TEMAS = [("golpe", "golpes"), ("cartão", "cartão/dívidas"), ("atrasada", "cartão/dívidas"),
         ("salário", "renda/benefícios"), ("bolsa", "renda/benefícios"), ("13º", "renda/benefícios"),
         ("bet", "apostas"), ("mei", "trabalho/MEI"), ("cnpj", "trabalho/MEI"), ("gasolina", "preços"),
         ("natal", "consumo"), ("esquecido", "renda/benefícios")]


def _tema(t):
    t = t.lower()
    return next((v for k, v in TEMAS if k in t), "outros")


def importar(arq):
    rows = [{k: _num(k, v) for k, v in r.items()} for r in csv.DictReader(open(arq, encoding="utf-8"))]
    if rows and "inscritos" in rows[0]:
        S.gravar("youtube_evolucao", rows)
        print(f"{len(rows)} dias de evolução do YouTube importados"); return
    met = S.ler("metricas", [])
    chave = {(m["plataforma"], m["data_hora"]) for m in met}
    novos = 0
    for r in rows:
        r["importado"] = agora(); r["fonte"] = os.path.basename(arq)
        if not r.get("tema"):
            r["tema"] = _tema(r.get("titulo", ""))
        k = (r["plataforma"], r["data_hora"])
        if k in chave:
            met = [r if (m["plataforma"], m["data_hora"]) == k else m for m in met]
        else:
            met.append(r); novos += 1
    S.gravar("metricas", met)
    print(f"{len(rows)} linhas ({novos} novas) em dados/metricas.json")


def retencao_real():
    tk = [m for m in S.ler("metricas", []) if m["plataforma"] == "tiktok" and (m.get("alcance") or m.get("views") or 0) > 0
          and m.get("tempo_medio") is not None]
    if not tk:
        return {}
    return dict(tiktok_tempo_medio=round(statistics.mean(m["tempo_medio"] for m in tk), 1),
                tiktok_duracao_media=statistics.mean(m["duracao"] for m in tk), n=len(tk),
                fonte="Metricool (TikTok > Average time watched)")


def desempenho_tema():
    d = {}
    for m in S.ler("metricas", []):
        if m.get("tema") and (m.get("alcance") or 0) > 0:
            d.setdefault(m["tema"], []).append(m["views"])
    return {k: dict(media_views=statistics.mean(v), n=len(v)) for k, v in d.items()}


def analisar(ep, video, ep_json=None, publicado=None):
    pasta = os.path.join(AQUI, "analises", ep)
    os.makedirs(pasta, exist_ok=True)
    fatos = analise_video.analisar(video, ep_json, pasta)
    json.dump(fatos, open(os.path.join(pasta, "fatos.json"), "w"), ensure_ascii=False, indent=1)
    epj = json.load(open(ep_json, encoding="utf-8")) if ep_json else {}
    ctx = dict(ep=ep, fatos=fatos, ep_json=epj, hoje=datetime.date.today().isoformat(),
               retencao_real=retencao_real(), desempenho_tema=desempenho_tema(), relatorios=[])
    def rodar(cls):
        a = cls(S, BUS)
        r = a.executar(ctx)
        ctx["relatorios"].append(r)
        print(f"  [{a.nome}] {r['resumo']}  → {len(r['mensagens'])} mensagens")
    for cls in ORDEM[:-1]:
        rodar(cls)
    # rodada de respostas: agentes processam o que receberam, antes da decisão final
    for cls in (DiretorStorytelling, DiretorAnimacao):
        a = cls(S, BUS)
        feitos = a.responder(ctx)
        if feitos:
            print(f"  [{a.nome}] respondeu {len(feitos)} tarefas: {', '.join(feitos)}")
            a._atividade()
    rodar(ORDEM[-1])  # Diretor de Estratégia decide por último
    _historico(ep, fatos, epj, ctx, publicado)
    est = ctx["relatorios"][-1]
    print(f"\nNOTA GERAL {est['geral']}  {'APROVADO' if est['aprovado'] else 'REPROVADO'}")
    return ctx


def _historico(ep, fatos, epj, ctx, publicado):
    h = S.ler("episodios", [])
    est = ctx["relatorios"][-1]
    item = dict(ep=ep, titulo=fatos.get("titulo"), duracao=round(fatos["duracao"], 1),
                personagens=sorted({x["quem"] for x in fatos["falas"]}),
                gancho=fatos["falas"][0]["txt"] if fatos["falas"] else None,
                roteiro=[f"{x['quem']}: {x['txt']}" for x in fatos["falas"]],
                tema=epj.get("tema", "golpe do falso parente") if epj else None,
                estilo_edicao=f"{len(fatos.get('planos', []))} planos, {fatos.get('lufs')} LUFS",
                publicado=publicado, plataformas=["tiktok", "youtube"], nota=est["geral"],
                notas=est["notas"], analisado=agora(), versao=len([x for x in h if x["ep"] == ep]) + 1)
    h.append(item)
    S.gravar("episodios", h)


def reavaliar(ep, video, ep_json=None):
    antes = [x for x in S.ler("episodios", []) if x["ep"] == ep]
    ctx = analisar(ep, video, ep_json)
    if antes:
        a, d = antes[-1]["notas"], ctx["relatorios"][-1]["notas"]
        mud = {k: (a[k], d[k]) for k in d if a.get(k) != d[k]}
        S.anexar("mudancas", dict(ep=ep, quando=agora(), antes=antes[-1]["nota"], depois=ctx["relatorios"][-1]["geral"],
                                  criterios=mud, tarefas_concluidas=[m["id"] for m in BUS.todas()
                                                                    if m.get("episodio") == ep and m["status"] == "concluida"]))
        print("Mudanças:", mud or "nenhuma")


def concluir(id_, resultado):
    m = BUS.atualizar(id_, "concluida", resultado)
    # fecha a cadeia: a tarefa de origem também é concluída e pede reavaliação
    if m.get("origem"):
        o = BUS.atualizar(m["origem"], "concluida", f"Executado via {id_}: {resultado}")
        BUS.enviar("estrategia", o["de"], f"Reavaliar: {o['problema']}", f"{id_} concluída: {resultado}",
                   "Medir de novo na próxima versão (central.py reavaliar).", "media", m.get("episodio"), "pedido_reavaliacao", id_)
    print(f"{id_} concluída")


def tarefas(agente=None):
    for m in BUS.todas():
        if agente and m["para"] != agente:
            continue
        print(f"{m['id']} [{m['status']:<12}] {m['prioridade']:<7} {m['de']:>12} → {m['para']:<16} {m['problema']}")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        print(__doc__); sys.exit()
    cmd = a[0]
    if cmd == "importar":
        importar(a[1])
    elif cmd == "analisar":
        pub = a[a.index("--publicado") + 1] if "--publicado" in a else None
        pos = [x for x in a[1:] if not x.startswith("--") and x != pub]
        analisar(pos[0], pos[1], pos[2] if len(pos) > 2 else None, pub)
    elif cmd == "reavaliar":
        reavaliar(a[1], a[2], a[3] if len(a) > 3 else None)
    elif cmd == "concluir":
        concluir(a[1], a[2])
    elif cmd == "tarefas":
        tarefas(a[1] if len(a) > 1 else None)
    elif cmd == "painel":
        import painel; painel.gerar(S)
    else:
        print(__doc__)
