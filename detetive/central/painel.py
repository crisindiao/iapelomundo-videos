"""Gera painel/index.html com os dados da central embutidos (página única)."""
import json, os
from nucleo import AQUI, agora
from agentes import ORDEM, EXECUTORES


def _ultimo(rel, agente, ep=None):
    xs = [r for r in rel if r["agente"] == agente and (ep is None or r["episodio"] == ep)]
    return xs[-1] if xs else None


def relatorio_final(S, ep):
    """Relatório final do vídeo (Parte 11), montado dos relatórios dos agentes."""
    rel = S.ler("relatorios", [])
    g = lambda a: _ultimo(rel, a, ep) or {}
    est, ret, psi, ani, edi, vir, hor, sto = (g(a) for a in
        ("estrategia", "retencao", "psicologo", "animacao", "edicao", "viralizacao", "horarios", "storytelling"))
    tarefas = [m for m in S.ler("tarefas", []) if m.get("episodio") == ep]
    if not est:
        return None
    notas = est["notas"]
    fortes = [k for k, v in notas.items() if v >= 8]
    fracos = [k for k, v in notas.items() if v < 6.5]
    cal = S.ler("calendario", {})
    return [
        ["Diagnóstico", f"Funcionou: {', '.join(fortes)}. Não funcionou: {', '.join(fracos) or 'nada abaixo de 6,5'}. {est['resumo']}."],
        ["Análise de retenção", "; ".join(f"{i['de']}–{i['ate']}: {', '.join(i['alerta'])}" for i in ret.get("intervalos", []) if i["alerta"])
         + f". Real: {ret.get('retencao_real')}."],
        ["Análise emocional", f"Picos em {', '.join(psi.get('picos', []))}. {psi.get('empatia', '')}"],
        ["Análise visual", f"{ani.get('resumo', '')}. Planos parados: {', '.join(ani.get('planos_estaticos') or []) or 'nenhum'}."],
        ["Análise de edição", f"{edi.get('resumo', '')}. " + " | ".join(edi.get("recomendacoes", [])[:6])],
        ["Potencial de viralização", f"{vir.get('resumo', '')}. {vir.get('limites', '')}"],
        ["Melhorias obrigatórias", " · ".join(f"{m['id']} ({m['para']}): {m['tarefa']}" for m in est.get("melhorias_obrigatorias", []))],
        ["Melhor horário", f"TikTok e YouTube (provisório, confiança {hor.get('plataformas', {}).get('tiktok', {}).get('confianca', '?')}): "
         + ", ".join(f"{d} {h}" for d, h in cal.get("tiktok", {}).items()) + ". Instagram: inativo."],
        ["Tarefas dos agentes", f"{sum(m['status'] in ('aberta', 'em_andamento') for m in tarefas)} abertas: "
         + "; ".join(f"{m['para']}: {m['problema']}" for m in tarefas if m["status"] == "aberta")],
        ["Resultado da revisão", "; ".join(f"{m['id']}: {m['resultado']}" for m in tarefas if m["status"] == "concluida" and m["tipo"] != "info")
         or "Nenhuma correção executada ainda nesta versão."],
    ]


def gerar(S):
    rel = S.ler("relatorios", [])
    eps = S.ler("episodios", [])
    ep = eps[-1]["ep"] if eps else None
    tarefas = S.ler("tarefas", [])
    estado = S.ler("agentes_estado", {})
    agentes = []
    for cls in ORDEM:
        r = _ultimo(rel, cls.id)
        agentes.append(dict(id=cls.id, nome=cls.nome, esp=cls.especialidade,
                            ultima=estado.get(cls.id, {}).get("ultima"),
                            pend=sum(1 for m in tarefas if m["para"] == cls.id and m["status"] in ("aberta", "em_andamento")),
                            resumo=r["resumo"] if r else "ainda não executado"))
    for k, nome in EXECUTORES.items():
        agentes.append(dict(id=k, nome=nome, esp="Executor: recebe tarefas e marca concluídas", ultima=None,
                            pend=sum(1 for m in tarefas if m["para"] == k and m["status"] in ("aberta", "em_andamento")),
                            resumo="executa quando uma sessão de produção roda"))
    g = lambda a: _ultimo(rel, a, ep)
    fatos = {}
    if ep:
        p = os.path.join(AQUI, "analises", ep, "fatos.json")
        if os.path.exists(p):
            f = json.load(open(p))
            fatos = {k: f.get(k) for k in ("arquivo", "duracao", "largura", "altura", "lufs", "planos", "titulo", "falas")}
    D = dict(
        gerado=agora(), ep=ep, episodios=eps, agentes=agentes, tarefas=tarefas, fatos=fatos,
        estrategia=g("estrategia"), retencao=g("retencao"), psicologo=g("psicologo"), edicao=g("edicao"),
        viralizacao=g("viralizacao"), storytelling=g("storytelling"), animacao=g("animacao"),
        metricas=_ultimo(rel, "metricas"), horarios=_ultimo(rel, "horarios"),
        tendencias=_ultimo(rel, "tendencias"), concorrencia=_ultimo(rel, "concorrencia"),
        metricas_raw=S.ler("metricas", []), yt=S.ler("youtube_evolucao", []),
        aprendizados=S.ler("aprendizados", []), mudancas=S.ler("mudancas", []),
        refs=S.ler("horarios_referencia", {}), calendario=S.ler("calendario", {}),
        experimento=S.ler("experimento_horarios", {}), final=relatorio_final(S, ep) if ep else None)
    tpl = open(os.path.join(AQUI, "painel", "modelo.html"), encoding="utf-8").read()
    dados = json.dumps(D, ensure_ascii=False).replace("</", "<\\/")
    out = os.path.join(AQUI, "painel", "index.html")
    open(out, "w", encoding="utf-8").write(tpl.replace("/*DADOS*/null", dados))
    print("painel gerado:", out, f"({len(dados) // 1024} KB de dados)")
    return out
