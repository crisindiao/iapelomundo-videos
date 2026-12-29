"""Os 11 agentes especializados + Diretor de Estratégia.

Cada agente: lê o contexto (fatos medidos do vídeo, métricas reais,
pesquisas registradas), produz um relatório com evidências e envia
tarefas a outros agentes pelo barramento.

Executores (recebem tarefas, não são automáticos):
  roteirista        -> quem escreve os roteiros (sessão do Claude)
  estudio_animacao  -> quem mexe no código do estúdio 2D (sessão do Claude)
  pesquisador       -> quem faz pesquisa na web e registra fontes (sessão do Claude)
Essas tarefas ficam abertas até alguém executar e marcar com
`central.py concluir <id> "resultado"`. Depois, a reavaliação mede de novo.
"""
import re, statistics, datetime
from nucleo import Agente, mmss, agora

PALAVRAS_CONFLITO = r"pix|golpe|urgente|dinheiro|reais|r\$|mil|transfer|senha|código|caiu|perdeu|pague|pagar|boleto|vence|deposit"
PALAVRAS_LICAO = r"antes de|nunca|liga|ligue|combina|desconfie|confira|bloqueie|não passe"
JARGAO = r"\b(med|cnpj|cdi|selic|rotativo|ted|doc)\b"
VALENCIA = {  # (valência -1..1, intensidade 0..1)
    "carinho": (0.6, 0.3), "preocupacao": (-0.4, 0.5), "medo": (-0.8, 0.9),
    "tristeza": (-0.6, 0.5), "seria": (0, 0.4), "decidida": (0.3, 0.6),
    "surpresa": (0.1, 0.9), "desconfianca": (-0.3, 0.7), "alegria": (0.8, 0.6),
    "raiva": (-0.7, 0.9), None: (0, 0.35),
}


def palavras(txt):
    return len(re.findall(r"\w+", txt))


def nota(x):
    return round(max(0, min(10, x)), 1)


# ---------------------------------------------------------------- 1
class DetetiveTendencias(Agente):
    id, nome = "tendencias", "Detetive de Tendências"
    especialidade = "Assuntos em alta, golpes comentados, dúvidas do público"
    ferramentas = ["WebSearch/WebFetch (na sessão)", "dados/tendencias.json", "métricas próprias por tema"]

    def executar(self, ctx):
        ep = ctx.get("ep")
        tend = self.s.ler("tendencias", [])
        hoje = datetime.date.fromisoformat(ctx["hoje"])
        validas, velhas, sem_fonte = [], [], []
        for t in tend:
            if not t.get("fontes"):
                sem_fonte.append(t["assunto"]); continue
            idade = (hoje - datetime.date.fromisoformat(t["data_pesquisa"])).days
            (velhas if idade > 14 else validas).append(dict(t, idade_dias=idade))
        # cruza com o desempenho real por tema
        desemp = ctx.get("desempenho_tema", {})
        for t in validas:
            bonus = desemp.get(t.get("tema"), {}).get("media_views")
            t["evidencia_propria"] = f"média de {bonus:.0f} views nos nossos vídeos do tema" if bonus else "sem vídeo nosso do tema ainda"
        ranking = sorted(validas, key=lambda t: -t.get("potencial", 0))
        if sem_fonte:
            self.enviar("pesquisador", "Tendência sem fonte registrada", ", ".join(sem_fonte),
                        "Adicionar fontes verificáveis ou remover o item. Não usamos tendência sem evidência.", "alta", ep)
        if velhas or not validas:
            self.enviar("pesquisador", "Pesquisa de tendências desatualizada",
                        f"{len(velhas)} itens com mais de 14 dias; {len(validas)} válidos",
                        "Refazer a pesquisa de golpes/assuntos em alta e registrar em dados/tendencias.json com fontes e data.",
                        "media", ep)
        for t in ranking[:2]:
            self.enviar("storytelling", f"Pauta sugerida: {t['assunto']}",
                        f"{t['por_que']} | fontes: {', '.join(t['fontes'][:2])} | {t['evidencia_propria']}",
                        f"Avaliar para episódio futuro. Abordagem original: {t['abordagem']}", "media", ep, tipo="info")
        return self.registrar(ep, dict(
            resumo=f"{len(validas)} tendências válidas, {len(velhas)} desatualizadas, {len(sem_fonte)} sem fonte",
            ranking=[{k: t.get(k) for k in ("assunto", "por_que", "publico", "concorrencia", "potencial", "abordagem", "fontes", "evidencia_propria")} for t in ranking]))


# ---------------------------------------------------------------- 2
class EspecialistaViralizacao(Agente):
    id, nome = "viralizacao", "Especialista em Viralização"
    especialidade = "Força da ideia, curiosidade, compartilhamento, conversão em seguidores"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        falas = f["falas"]
        txt = " ".join(x["txt"] for x in falas).lower()
        primeira = falas[0] if falas else None
        gancho_pergunta = bool(primeira and "?" in primeira["txt"])
        conflito_t = next((x["ini"] for x in falas if re.search(PALAVRAS_CONFLITO, x["txt"].lower())), None)
        tem_numero = bool(re.search(r"\d|mil|reais", txt))
        familia = bool(re.search(r"mãe|vó|filho|tio|família|neto", txt))
        cliff = bool(falas and "?" in " ".join(x["txt"] for x in falas[-3:]) or "próximo episódio" in txt)
        pergunta_final = bool(ctx["ep_json"].get("cartela", {}).get("pergunta"))
        s = dict(
            ideia=nota(6 + 2 * familia + 1 * tem_numero),
            curiosidade=nota(5 + 2 * gancho_pergunta + 2 * cliff),
            compartilhamento=nota(5 + 2.5 * familia + 1.5 * bool(re.search(PALAVRAS_LICAO, txt))),
            comentarios=nota(5 + 3 * pergunta_final + 1 * familia),
            seguidores=nota(5 + 3 * cliff + 1 * ("episódio" in txt)),
        )
        porque = dict(
            assistir="Situação reconhecível (mensagem de 'número novo' de um filho)" if familia else "Tema financeiro direto",
            continuar=f"O pedido de dinheiro aparece em {mmss(conflito_t)}" if conflito_t is not None else "Sem conflito claro no texto",
            compartilhar="A dica (ligar no número antigo / palavra-senha) é útil para mandar à família" if familia else "Dica prática",
            seguir="Cliffhanger + 'próximo episódio' criam motivo para seguir" if cliff else "Sem gancho para o próximo",
        )
        if conflito_t is None or conflito_t > 4:
            self.enviar("storytelling", "Conflito demora a aparecer",
                        f"primeira menção a dinheiro/golpe em {mmss(conflito_t or f['duracao'])}",
                        "Trazer o pedido de dinheiro (ou o valor) para os 3 primeiros segundos.", "alta", ep)
        self.enviar("edicao", "Reforçar o valor em destaque",
                    "valores e a palavra 'Pix' são os gatilhos mais concretos do roteiro",
                    "Destacar na legenda as palavras PIX, valor em R$ e GOLPE quando aparecem.", "media", ep)
        return self.registrar(ep, dict(resumo="Potencial bom em compartilhamento (tema família) — limitado pelo início",
                                       notas=s, porque=porque,
                                       limites="Avaliação editorial; não prevê viralização."))


# ---------------------------------------------------------------- 3
class AuditorRetencao(Agente):
    id, nome = "retencao", "Auditor de Retenção"
    especialidade = "Ritmo segundo a segundo, pontos de abandono"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        dur, mov, falas = f["duracao"], f["movimento_s"], f["falas"]
        planos = sorted(set(f.get("planos") or f["cortes_detectados"])) + [dur]
        fim_util = f.get("cartela_t") or dur
        # cobertura de fala por segundo
        fala_s = [0.0] * int(dur + 1)
        for x in falas:
            for s in range(int(x["ini"]), int(min(x["fim"], dur)) + 1):
                fala_s[s] = 1.0
        intervalos, problemas = [], []
        for a, b in zip(planos[:-1], planos[1:]):
            if b - a < 0.3:
                continue
            m = statistics.mean(mov[int(a):max(int(a) + 1, int(b))])
            cob = statistics.mean(fala_s[int(a):max(int(a) + 1, int(b))])
            quem = {x["quem"] for x in falas if x["ini"] < b and x["fim"] > a}
            rot = []
            if b - a > 6:
                rot.append(f"plano longo ({b - a:.1f}s)")
            if m < 1.5 and cob < 0.5:
                rot.append("parado e sem fala")
            if cob == 0 and a < fim_util:
                rot.append("sem fala")
            intervalos.append(dict(de=mmss(a), ate=mmss(b), seg=round(b - a, 1), movimento=round(m, 1),
                                   fala=round(cob, 2), quem=sorted(quem), alerta=rot or None))
            if rot:
                problemas.append((a, b, rot))
        primeira_fala = falas[0]["ini"] if falas else None
        longas = [x for x in falas if x["fim"] - x["ini"] > 6]
        # retenção real das plataformas
        real = ctx.get("retencao_real", {})
        media_vista = real.get("tiktok_tempo_medio")
        # curva potencial (modelo heurístico, NÃO é métrica real)
        curva, r = [], 100.0
        for s in range(int(dur)):
            queda = 1.2 if s < 3 else 0.9
            if fala_s[s] == 0: queda += 0.8
            if mov[s] < 1.0: queda += 0.5
            if s in [int(p) for p in planos]: queda -= 0.4
            r = max(0, r - queda)
            curva.append(round(r, 1))
        if primeira_fala is not None and primeira_fala > 0.8:
            self.enviar("edicao", "Primeira fala começa tarde",
                        f"primeira fala em {primeira_fala:.1f}s; o público decide em ~1-2s",
                        "Começar a voz no primeiro quadro (cortar o respiro inicial).", "alta", ep)
        for x in longas:
            self.enviar("storytelling", "Fala longa sem respiro",
                        f"{x['quem']} fala {x['fim'] - x['ini']:.1f}s seguidos em {mmss(x['ini'])}: \"{x['txt'][:60]}…\"",
                        "Quebrar em duas falas com reação/corte no meio ou enxugar para <6s.", "alta", ep)
        for a, b, rot in problemas:
            if "parado e sem fala" in rot:
                self.enviar("animacao", "Trecho parado sem fala", f"{mmss(a)}–{mmss(b)}: movimento {statistics.mean(mov[int(a):int(b) + 1]):.1f}",
                            "Dar ação ou reação visível ao personagem nesse trecho.", "media", ep)
        if media_vista:
            self.enviar("estrategia", "Abandono real nos primeiros segundos",
                        f"tempo médio assistido no TikTok: {media_vista:.1f}s em vídeos de ~{real.get('tiktok_duracao_media', 0):.0f}s ({real.get('n', 0)} vídeos)",
                        "Priorizar o gancho dos 3 primeiros segundos acima de qualquer outra melhoria.", "critica", ep)
            if dur > 45:
                self.enviar("storytelling", "Episódio longo para a retenção atual",
                            f"Ep. dura {dur:.0f}s; nosso público assiste em média {media_vista:.1f}s",
                            "Testar versão de 40–45s mantendo conflito, lição e cliffhanger.", "alta", ep)
        return self.registrar(ep, dict(
            resumo=f"{len(intervalos)} intervalos, {len(problemas)} com alerta; primeira fala em {primeira_fala}s",
            intervalos=intervalos, curva_potencial=curva,
            curva_aviso="Curva potencial = modelo heurístico do roteiro/ritmo, não é retenção real.",
            retencao_real=real or "sem métrica de retenção deste vídeo ainda"))


# ---------------------------------------------------------------- 4
class PsicologoPublico(Agente):
    id, nome = "psicologo", "Psicólogo do Público"
    especialidade = "Emoção, empatia, compreensão"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        falas = f["falas"]
        curva = []
        for x in falas:
            v, i = VALENCIA.get(x.get("emocao"), VALENCIA[None])
            curva.append(dict(t=mmss(x["ini"]), quem=x["quem"], emocao=x.get("emocao") or "neutra",
                              valencia=v, intensidade=i))
        picos = [c for c in curva if c["intensidade"] >= 0.85]
        planos_seq = []
        for a, b in zip(curva, curva[1:]):
            planos_seq.append(abs(a["intensidade"] - b["intensidade"]))
        variedade = len({c["emocao"] for c in curva})
        wps = [palavras(x["txt"]) / max(0.5, x["fim"] - x["ini"]) for x in falas]
        rapidas = [(x, w) for x, w in zip(falas, wps) if w > 3.3]
        jarg = sorted({m for x in falas for m in re.findall(JARGAO, x["txt"].lower())})
        vitima_t = sum(x["fim"] - x["ini"] for x in falas if x["quem"] in ("cida", "lia"))
        neutras = [c for c in curva if c["emocao"] == "neutra"]
        if len(neutras) >= 2:
            self.enviar("storytelling", "Falas sem emoção definida",
                        f"{len(neutras)} falas neutras: " + ", ".join(c['t'] + ' ' + c['quem'] for c in neutras),
                        "Definir intenção/emoção (o golpista precisa soar convincente e com pressa).", "media", ep)
        for x, w in rapidas:
            self.enviar("edicao", "Fala rápida demais para compreender",
                        f"{x['quem']} em {mmss(x['ini'])}: {w:.1f} palavras/s",
                        "Dar mais tempo na tela ou destacar a frase na legenda.", "baixa", ep)
        return self.registrar(ep, dict(
            resumo=f"{len(picos)} picos emocionais, {variedade} emoções diferentes, tempo de fala das vítimas {vitima_t:.0f}s",
            curva_emocional=curva, picos=[p["t"] + " " + p["emocao"] for p in picos],
            compreensao=dict(palavras_por_segundo=round(statistics.mean(wps), 2) if wps else None,
                             jargao=jarg or "nenhum"),
            empatia=f"Vítimas (Cida e Lia) falam {vitima_t:.0f}s; o espectador vê o golpe acontecer antes da explicação."))


# ---------------------------------------------------------------- 5
class DiretorStorytelling(Agente):
    id, nome = "storytelling", "Diretor de Storytelling"
    especialidade = "Estrutura, conflito, suspense, diálogo, desfecho"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        falas = f["falas"]
        txt = [x["txt"].lower() for x in falas]
        conflito = next((x for x in falas if re.search(PALAVRAS_CONFLITO, x["txt"].lower())), None)
        licao = next((x for x in falas if re.search(PALAVRAS_LICAO, x["txt"].lower())), None)
        detetive = next((x for x in falas if x["quem"] == "bene"), None)
        revelacao = next((x for x in falas if x.get("intencao") == "revela"), None)
        ultima = [x for x in falas if (f.get("cartela_t") or 1e9) > x["ini"]][-2:]
        estrutura = dict(
            introducao=f"{mmss(falas[0]['ini'])} {falas[0]['quem']}: {falas[0]['txt']}" if falas else None,
            conflito=f"{mmss(conflito['ini'])}" if conflito else "não encontrado",
            entrada_detetive=mmss(detetive["ini"]) if detetive else "ausente",
            licao=f"{mmss(licao['ini'])}: {licao['txt']}" if licao else "ausente",
            revelacao=f"{mmss(revelacao['ini'])}: {revelacao['txt']}" if revelacao else "ausente",
            desfecho=" / ".join(x["txt"] for x in ultima))
        compridas = [x for x in falas if palavras(x["txt"]) > 18]
        for x in compridas:
            self.enviar("roteirista", "Fala com mais de 18 palavras",
                        f"{mmss(x['ini'])} {x['quem']}: {palavras(x['txt'])} palavras",
                        "Dividir em duas falas ou cortar o que o espectador já viu na tela.", "media", ep)
        if not licao:
            self.enviar("roteirista", "Lição prática ausente", "nenhuma fala com instrução de proteção",
                        "Incluir uma ação concreta e verificável (fonte oficial).", "critica", ep)
        return self.registrar(ep, dict(resumo="Estrutura completa: conflito → detetive → lição → revelação → gancho",
                                       estrutura=estrutura, falas_longas=len(compridas)))

    def responder(self, ctx):
        """Converte problemas de outros agentes em instruções objetivas de reescrita."""
        feitos = []
        for m in self.bus.caixa(self.id):
            if m["tipo"] == "info":
                self.bus.atualizar(m["id"], "concluida", "Pauta registrada para a próxima temporada/episódio.")
                feitos.append(m["id"]); continue
            instr = {
                "Fala longa sem respiro": "Reescrever: dividir a fala no ponto de virada, inserir 1 reação da vítima entre as partes. Manter o sentido.",
                "Conflito demora a aparecer": "Reescrever a abertura: a 1ª fala já contém o pedido ou o valor ('Mãe, faz um Pix de 4.800 pra mim?').",
                "Episódio longo para a retenção atual": "Fazer corte de 45s: manter golpe (0–15s), detetive + lição (15–35s), revelação + gancho (35–45s). Cortar repetições.",
                "Falas sem emoção definida": "Anotar emoção/intencao em todas as falas (golpista: urgência; narração: suspense).",
            }.get(m["problema"], "Reescrever o trecho conforme a evidência.")
            nova = self.enviar("roteirista", m["problema"], m["evidencia"], instr, m["prioridade"], m["episodio"], origem=m["id"])
            self.bus.atualizar(m["id"], "em_andamento", f"Encaminhado ao roteirista como {nova['id']}")
            feitos.append(m["id"])
        return feitos


# ---------------------------------------------------------------- 6
class DiretorAnimacao(Agente):
    id, nome = "animacao", "Diretor de Animação"
    especialidade = "Consistência, expressão, lip-sync, gestos, enquadramento"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        mov, falas = f["movimento_s"], f["falas"]
        planos = sorted(set(f.get("planos") or [])) + [f["duracao"]]
        estaticos = []
        for a, b in zip(planos[:-1], planos[1:]):
            s0, s1 = int(a) + 1, int(b)  # ignora o segundo do corte
            if s1 - s0 < 2:
                continue
            m = statistics.mean(mov[s0:s1])
            fala = any(x["ini"] < b and x["fim"] > a for x in falas)
            if m < 1.3 and fala and a not in f.get("insercoes", []):
                estaticos.append((a, b, m))
        repet = []
        alvos = [p.get("alvo") for p in ctx["ep_json"].get("planos", []) if "cena" in p]
        for i in range(2, len(alvos)):
            if alvos[i] == alvos[i - 1] == alvos[i - 2] and isinstance(alvos[i], str):
                repet.append(alvos[i])
        conhecidos = [p for p in self.s.ler("problemas_conhecidos", []) if p.get("episodio") in (ep, None) and p["status"] == "aberto"]
        for a, b, m in estaticos:
            self.enviar("estudio_animacao", "Personagem parece parado enquanto fala",
                        f"{mmss(a)}–{mmss(b)}: movimento médio {m:.2f} (limite 1.3)",
                        "Aumentar gesto de ênfase/respiração no controlador (motion2d) ou mudar o zoom do plano.", "media", ep)
        for p in conhecidos:
            self.enviar("estudio_animacao", p["problema"], p["evidencia"], p["correcao"], p.get("prioridade", "media"), ep)
        return self.registrar(ep, dict(
            resumo=f"{len(estaticos)} planos com pouca ação durante fala; {len(conhecidos)} problemas conhecidos abertos",
            planos_estaticos=[f"{mmss(a)}–{mmss(b)} ({m:.2f})" for a, b, m in estaticos],
            repeticao_enquadramento=repet or "nenhuma",
            identidade="Preservar a direção visual v2 aprovada (folha_modelo.png)."))

    def responder(self, ctx):
        feitos = []
        for m in self.bus.caixa(self.id):
            nova = self.enviar("estudio_animacao", m["problema"], m["evidencia"],
                               m["tarefa"] + " (Preservar estilo oficial.)", m["prioridade"], m["episodio"], origem=m["id"])
            self.bus.atualizar(m["id"], "em_andamento", f"Encaminhado ao estúdio como {nova['id']}")
            feitos.append(m["id"])
        return feitos


# ---------------------------------------------------------------- 7
class DiretorEdicao(Agente):
    id, nome = "edicao", "Diretor de Edição"
    especialidade = "Cortes, ritmo, áudio, legendas, zooms"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        dur = f["duracao"]
        cortes = f["cortes_detectados"]
        planos = sorted(set(f.get("planos") or cortes)) + [dur]
        dur_planos = [b - a for a, b in zip(planos[:-1], planos[1:]) if b - a > 0.3]
        rec = []
        for a, b in zip(planos[:-1], planos[1:]):
            if b - a > 5.5:
                rec.append(f"{mmss(a + (b - a) / 2)} — Inserir reação ou aproximação (plano de {b - a:.1f}s)")
        for x in f["falas"]:
            for w in re.findall(r"pix|golpe|\b\d[\d.]*\b|mil|senha", x["txt"].lower()):
                rec.append(f"{mmss(x['ini'])} — Destacar \"{w.upper()}\" na legenda")
                break
        quedas = [i for i, v in enumerate(f["volume_s"]) if v < -24 and 1 < i < (f.get('cartela_t') or dur) - 1]
        for s in quedas:
            rec.append(f"{mmss(s)} — Queda de volume ({f['volume_s'][s]} LUFS): confirmar se a pausa é intencional")
        lufs = f.get("lufs")
        if lufs is not None and abs(lufs - (-14)) > 1:
            self.enviar("estudio_animacao", "Volume fora do alvo",
                        f"loudness integrado {lufs} LUFS (alvo -14)",
                        "Ajustar loudnorm no mix final para -14 LUFS.", "media", ep)
        for m in self.bus.caixa(self.id):
            nova = self.enviar("estudio_animacao", m["problema"], m["evidencia"], m["tarefa"], m["prioridade"], m["episodio"], origem=m["id"])
            self.bus.atualizar(m["id"], "em_andamento", f"Incluído nas recomendações e encaminhado ao estúdio como {nova['id']}")
            rec.insert(0, f"[{m['de']}] {m['tarefa']} ({m['evidencia']})")
        plano = self.plano_efeitos(ctx, planos)
        return self.registrar(ep, dict(
            resumo=f"{len(dur_planos)} planos, média {statistics.mean(dur_planos):.1f}s, mais longo {max(dur_planos):.1f}s; {lufs} LUFS",
            cortes_por_10s=round(10 * len(dur_planos) / dur, 1), recomendacoes=rec, plano_efeitos=plano))

    # ---- direção de efeitos (catálogo em dados/efeitos.json; decisão de Crystian em 29/12/2026:
    #      "deixe esses efeitos registrados e os agentes decidem qual é melhor")
    def plano_efeitos(self, ctx, planos):
        cat = self.s.ler("efeitos", {}).get("efeitos", [])
        if not cat:
            return "catálogo de efeitos vazio"
        E = {x["id"]: x for x in cat}
        ep, epj = ctx["ep"], ctx.get("ep_json", {})
        falas = epj.get("falas", [])
        fim = (ctx["fatos"].get("cartela_t") or ctx["fatos"]["duracao"]) - 0.5
        sempre = [x["id"] for x in cat if x["status"] == "aprovado"]
        viradas = [t for t in sorted(epj.get("sons", {}).get("impacto", [])) if 0.6 < t < fim][:2]
        cand = {}
        def quer(id_, t, motivo, peso=1):
            x = E.get(id_)
            if not x or x["status"] != "testavel" or t is None or t >= fim:
                return
            if id_ == "glitch" and t < 1.5:   # Crystian: glitch na abertura ficou estranho
                return
            c = cand.setdefault(id_, dict(id=id_, nome=x["nome"], pontos=0, momentos=[], motivo=motivo))
            c["pontos"] += peso; c["momentos"].append(round(t, 2))
        for f in falas:
            t, txt, q = f.get("ini"), f.get("txt", "").lower(), f.get("quem")
            if re.search(r"r\$|\breais\b|\bmil\b|\d", txt):
                quer("numero_subindo", t, "fala com valor em dinheiro", 2)
            if f.get("telefone"):
                quer("tela_dividida", t, "ligação do golpista com a vítima", 2)
            if f.get("emocao") == "medo":
                quer("coracao", t, "vítima com medo")
            if f.get("intencao") == "revela":
                quer("silencio_dramatico", t - 0.4, "revelação logo depois", 2)
                quer("carimbo", t, "revelação do golpe")
            if q == "bene" and re.search(PALAVRAS_LICAO, txt):
                quer("checklist", t, "ação de proteção do Benê", 2)
            if q == "golp" and re.search(r"agora|só hoje|últimas|rápido", txt):
                quer("contador_tempo", t, "pressa do golpista")
            if re.search(r"pix", txt) and q in ("cida", "lia", "golp"):
                quer("plim_pix", t, "pagamento por Pix na cena")
        for a, b in zip(planos[:-1], planos[1:]):
            if b - a > 5.5:
                quer("aproximacao_lenta", a, f"plano parado de {b - a:.1f}s", 2)
        esc = [p.get("t") for p in epj.get("planos", []) if p.get("cena") == "escritorio"]
        if esc:  # uma vez por episódio (o cenário já tem listras de persiana)
            quer("luz_volumetrica", esc[0], "cena no escritório do Benê (testado em 28/12)")
            quer("particulas_poeira", esc[0], "cena no escritório do Benê (testado em 28/12)")
        usados = [u for x in self.s.ler("efeitos_uso", []) for u in x.get("testes", [])]
        ja = {u["id"] for u in usados}
        # prioriza o que a cena mais pede; entre empates, o que nunca foi testado
        ordem = sorted(cand.values(), key=lambda c: (-c["pontos"], c["id"] in ja))
        testes = []
        for c in ordem[:2]:
            c["implementado"] = E[c["id"]]["implementado"]
            testes.append(c)
            if not c["implementado"]:
                self.enviar("estudio_animacao", f"Efeito novo escolhido: {c['nome']}",
                            f"{ep}: {c['motivo']} em {', '.join(mmss(m) for m in c['momentos'][:3])}",
                            f"Implementar '{c['id']}' em detetive/serie-2d/efeitos_cinema.py (grátis, numpy/opencv/ffmpeg), "
                            "testar num trecho, aplicar só nesses momentos e marcar implementado=true em dados/efeitos.json.",
                            "baixa", ep)
        plano = dict(sempre=sempre, viradas=viradas, testes=testes,
                     nunca=[x["id"] for x in cat if x["status"] == "reprovado"],
                     candidatos=[f"{c['id']} ({c['pontos']})" for c in ordem])
        self.s.anexar("efeitos_uso", dict(ep=ep, quando=agora(), sempre=sempre, viradas=viradas,
                                          testes=[dict(id=c["id"], momentos=c["momentos"], motivo=c["motivo"]) for c in testes]))
        return plano


# ---------------------------------------------------------------- 8
class AnalistaMetricas(Agente):
    id, nome = "metricas", "Analista de Métricas"
    especialidade = "Resultados reais por plataforma"

    def executar(self, ctx):
        ep = ctx.get("ep")
        met = self.s.ler("metricas", [])
        rel = {}
        for plat in ("tiktok", "youtube", "instagram"):
            v = [m for m in met if m["plataforma"] == plat and m.get("views") is not None]
            if not v:
                rel[plat] = "sem dados de vídeos" + (" (canal não publica no Instagram)" if plat == "instagram" else "")
                continue
            completos = [m for m in v if (m.get("alcance") or m.get("views") or 0) > 0]
            incompletos = [m["titulo"] for m in v if not (m.get("alcance") or m.get("views") or 0)]
            base = completos or v
            ord_ = sorted(base, key=lambda m: -m["views"])
            tm = [m["tempo_medio"] / m["duracao"] for m in base if m.get("tempo_medio") and m.get("duracao")]
            rel[plat] = dict(
                videos=len(v), com_dados_completos=len(completos), aguardando_atualizacao=incompletos,
                media_views=round(statistics.mean(m["views"] for m in base), 1),
                mediana_views=statistics.median(m["views"] for m in base),
                tempo_medio_assistido=round(statistics.mean(m["tempo_medio"] for m in base if m.get("tempo_medio") is not None), 1),
                fracao_assistida=round(statistics.mean(tm), 3) if tm else None,
                compartilhamentos=sum(m.get("compart") or 0 for m in base),
                comentarios=sum(m.get("comentarios") or 0 for m in base),
                origem_foryou=(round(statistics.mean(m["foryou"] for m in base if m.get("foryou") is not None), 2)
                               if any(m.get("foryou") is not None for m in base) else None),
                com_tempo_medio=sum(1 for m in base if m.get("tempo_medio") is not None),
                melhores=[(m["titulo"], m["views"]) for m in ord_[:3]],
                piores=[(m["titulo"], m["views"]) for m in ord_[-3:]],
            )
        yt = self.s.ler("youtube_evolucao", [])
        if yt:
            rel["youtube_canal"] = dict(inscritos=yt[-1]["inscritos"], ganhos=sum(x["ganhos"] for x in yt),
                                        views_periodo=sum(x["views_dia"] for x in yt),
                                        obs="Metricool não trouxe métricas por Short; só a evolução do canal.")
        fatos, correl, hip = [], [], []
        tk = rel.get("tiktok")
        if isinstance(tk, dict):
            durs = [m["duracao"] for m in met if m["plataforma"] == "tiktok" and m.get("duracao")]
            fatos.append(f"TikTok: tempo médio assistido {tk['tempo_medio_assistido']}s, ou {100 * tk['fracao_assistida']:.0f}% do vídeo (fato, medido em {tk['com_tempo_medio']} de {tk['videos']} vídeo(s); os demais sem tempo assistido disponível).")
            fatos.append(f"Média de {tk['media_views']:.0f} views por episódio em {tk['videos']} episódio(s) (fato).")
            if tk["origem_foryou"] is not None:
                fatos.append(f"{tk['origem_foryou'] * 100:.0f}% das views vêm do Para Você onde medido (fato).")
            fatos.append(f"Total de {tk['compartilhamentos']} compartilhamentos e {tk['comentarios']} comentários no período (fato).")
            correl.append("Vídeos com gancho de data/valor imediato (gasolina, salário mínimo) tiveram mais views (correlação, amostra pequena).")
            hip.append("Abrir com o conflito no 1º segundo deve subir o tempo médio (hipótese a testar no Ep. 2).")
            self.enviar("horarios", "Dados reais de horário disponíveis",
                        f"{tk['videos']} vídeos TikTok com data/hora e views", "Cruzar horário de publicação × desempenho.", "media", ep, tipo="info")
            self.enviar("estrategia", "Retenção real muito baixa",
                        f"tempo médio {tk['tempo_medio_assistido']}s; fração assistida {tk['fracao_assistida']}",
                        "Tratar gancho e duração como prioridade da temporada.", "critica", ep)
        return self.registrar(ep, dict(resumo="Métricas reais consolidadas (Metricool)" if met else "Sem métricas da série ainda: aguardando dados do Ep. 1", plataformas=rel,
                                       fatos=fatos, correlacoes=correl, hipoteses=hip))


# ---------------------------------------------------------------- 9
class EspecialistaHorarios(Agente):
    id, nome = "horarios", "Especialista em Horários e Distribuição"
    especialidade = "Melhores dias/horários por plataforma, experimentos"
    DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]

    def executar(self, ctx):
        ep = ctx.get("ep")
        ref = self.s.ler("horarios_referencia", {})
        met = [m for m in self.s.ler("metricas", []) if m.get("data_hora")]
        proprio = {}
        for plat in ("tiktok", "youtube"):
            v = [m for m in met if m["plataforma"] == plat and (m.get("alcance") or m.get("views") or 0) > 0]
            por_faixa = {}
            for m in v:
                h = int(m["data_hora"][11:13])
                faixa = "manhã (6–11h)" if h < 12 else "tarde (12–17h)" if h < 18 else "noite (18–23h)"
                por_faixa.setdefault(faixa, []).append(m["views"])
            proprio[plat] = {k: dict(n=len(x), media_views=round(statistics.mean(x), 1)) for k, x in por_faixa.items()}
        # confiança: precisa de >= 5 vídeos por faixa e qualidade comparável
        def conf(d):
            n = min((x["n"] for x in d.values()), default=0)
            return "baixa" if n < 5 else "média" if n < 12 else "alta"
        cal = self.s.ler("calendario", {})
        experimento = self.s.ler("experimento_horarios", {})
        for m in self.bus.caixa(self.id):
            self.bus.atualizar(m["id"], "concluida", "Dados cruzados no relatório de horários")
        relatorio = {}
        for plat in ("tiktok", "youtube"):
            r = ref.get(plat, {})
            relatorio[plat] = dict(
                referencia_externa=r, nossos_dados=proprio.get(plat) or "sem dados por vídeo",
                confianca=conf(proprio.get(plat) or {}),
                leitura=("Nossos dados por faixa ainda não têm amostra suficiente; usar o experimento." if conf(proprio.get(plat) or {}) == "baixa"
                         else "Usar a melhor faixa própria e manter teste em 1 dia/semana."))
        relatorio["instagram"] = "Não publicamos no Instagram (regra do canal). Calendário inativo."
        return self.registrar(ep, dict(
            resumo="Recomendação PROVISÓRIA: estudos externos + experimento de 2 semanas; amostra própria pequena",
            plataformas=relatorio, calendario=cal, experimento=experimento,
            honestidade="Horário ativo ≠ alcance garantido. Resultado de um vídeo não se explica só pelo horário."))


# ---------------------------------------------------------------- 10
class InteligenciaCompetitiva(Agente):
    id, nome = "concorrencia", "Inteligência Competitiva"
    especialidade = "Criadores do nicho, formatos, oportunidades de diferenciação"

    def executar(self, ctx):
        ep = ctx.get("ep")
        conc = self.s.ler("concorrencia", [])
        if not conc:
            self.enviar("pesquisador", "Mapa de concorrência vazio", "dados/concorrencia.json sem itens",
                        "Pesquisar 5–10 perfis públicos de golpes/educação financeira (formato, duração, ganchos, frequência) com links.", "media", ep)
        formatos = {}
        for c in conc:
            formatos[c.get("formato", "?")] = formatos.get(c.get("formato", "?"), 0) + 1
        dif = [c.get("oportunidade") for c in conc if c.get("oportunidade")]
        return self.registrar(ep, dict(resumo=f"{len(conc)} perfis mapeados", formatos=formatos,
                                       oportunidades=dif, perfis=conc,
                                       regra="Aprender com o mercado, nunca copiar personagens, roteiros ou identidade."))


# ---------------------------------------------------------------- 11
CRITERIOS = ["gancho", "retencao", "storytelling", "emocao", "clareza", "originalidade",
             "animacao", "visual", "edicao", "compartilhamento", "comentarios", "seguidores"]
MINIMOS = {"gancho": 6, "clareza": 6, "storytelling": 6, "edicao": 5}


class DiretorEstrategia(Agente):
    id, nome = "estrategia", "Diretor de Estratégia"
    especialidade = "Coordena, compara evidências, decide, registra aprendizados"

    def executar(self, ctx):
        ep, f = ctx["ep"], ctx["fatos"]
        R = {r["agente"]: r for r in ctx["relatorios"]}
        v = R["viralizacao"]["notas"]
        ret, psi, ani, edi = R["retencao"], R["psicologo"], R["animacao"], R["edicao"]
        primeira = f["falas"][0]["ini"] if f["falas"] else 9
        conflito_txt = R["storytelling"]["estrutura"]["conflito"]
        conflito_s = int(conflito_txt[:2]) * 60 + int(conflito_txt[3:5]) if ":" in conflito_txt else 99
        alertas = sum(1 for i in ret["intervalos"] if i["alerta"])
        real = ctx.get("retencao_real", {})
        n = {}
        n["gancho"] = nota(10 - 2 * max(0, primeira - 0.3) - 1.0 * max(0, conflito_s - 1.5))
        n["retencao"] = nota(8 - 0.5 * alertas - (1.5 if f["duracao"] > 45 and real.get("tiktok_tempo_medio", 99) < 10 else 0))
        n["storytelling"] = nota(8.5 - 0.5 * R["storytelling"]["falas_longas"])
        n["emocao"] = nota(5 + len(psi["picos"]) * 0.8 + 0.2 * len({c["emocao"] for c in psi["curva_emocional"]}))
        wps = psi["compreensao"]["palavras_por_segundo"] or 3
        n["clareza"] = nota(9 - max(0, wps - 2.8) * 2 - (0 if psi["compreensao"]["jargao"] == "nenhum" else 1))
        n["originalidade"] = 8.0  # personagens e mundo próprios; ajuste manual permitido
        n["animacao"] = nota(8 - 0.7 * len(ani["planos_estaticos"]) - 0.5 * (ani["resumo"].count("problemas conhecidos") and len([x for x in self.s.ler("problemas_conhecidos", []) if x["status"] == "aberto"])))
        n["visual"] = 8.0
        lufs = f.get("lufs") or -14
        n["edicao"] = nota(8.5 - 0.5 * abs(lufs + 14) - 0.3 * max(0, 3 - edi["cortes_por_10s"]))
        # ajuste por evidência real: potencial editorial é limitado pelo histórico do canal
        tk = (R.get("metricas", {}).get("plataformas", {}) or {}).get("tiktok")
        aj_share = aj_com = 0
        if isinstance(tk, dict) and tk["media_views"]:
            tot = tk["media_views"] * tk["com_dados_completos"]
            aj_share = 1.5 if tk["compartilhamentos"] / tot < 0.005 else 0
            aj_com = 1.5 if tk["comentarios"] / tot < 0.005 else 0
        n["compartilhamento"] = nota(v["compartilhamento"] - aj_share)
        n["comentarios"] = nota(v["comentarios"] - aj_com)
        n["seguidores"] = nota(v["seguidores"] - (1.5 if real.get("tiktok_tempo_medio", 99) < 5 else 0))
        geral = round(statistics.mean(n.values()), 1)
        reprov = [k for k, m in MINIMOS.items() if n[k] < m]
        aprovado = geral >= 7 and not reprov
        motivos = {
            "gancho": f"primeira fala em {primeira:.1f}s; conflito em {conflito_txt}",
            "retencao": f"{alertas} intervalos com alerta; duração {f['duracao']:.0f}s vs tempo médio real {real.get('tiktok_tempo_medio', '?')}s",
            "storytelling": f"estrutura completa; {R['storytelling']['falas_longas']} falas >18 palavras",
            "emocao": f"picos: {', '.join(psi['picos']) or 'nenhum'}",
            "clareza": f"{wps} palavras/s; jargão: {psi['compreensao']['jargao']}",
            "originalidade": "personagens e universo próprios (avaliação editorial)",
            "animacao": f"planos parados: {len(ani['planos_estaticos'])}",
            "visual": "direção visual oficial v2 preservada (avaliação editorial)",
            "edicao": f"{lufs} LUFS; {edi['cortes_por_10s']} cortes/10s",
            "compartilhamento": R["viralizacao"]["porque"]["compartilhar"] + (" — descontado: histórico real de compartilhamentos quase zero" if aj_share else ""),
            "comentarios": ("pergunta final na cartela" if ctx["ep_json"].get("cartela", {}).get("pergunta") else "sem pergunta") + (" — descontado: histórico real de comentários quase zero" if aj_com else ""),
            "seguidores": R["viralizacao"]["porque"]["seguir"] + (" — descontado: público sai antes do gancho final" if real.get("tiktok_tempo_medio", 99) < 5 else ""),
        }
        # divergências: retenção quer encurtar, storytelling quer estrutura completa
        divergencias = []
        if f["duracao"] > 45 and real.get("tiktok_tempo_medio"):
            divergencias.append(dict(
                tema="Duração do episódio",
                posicoes={"retencao": "encurtar para 40–45s", "storytelling": "manter todas as etapas da história"},
                evidencia=f"tempo médio real {real['tiktok_tempo_medio']}s em vídeos de ~{real.get('tiktok_duracao_media', 0):.0f}s; o abandono acontece no início, não no fim",
                decisao="Prioridade 1 é o gancho (onde o público sai). Ep. 2 testa 45–50s com conflito no 1º segundo; comparar tempo médio com o Ep. 1."))
        # prioriza tarefas abertas do episódio
        abertas = [m for m in self.bus.todas() if m.get("episodio") == ep and m["status"] in ("aberta", "em_andamento")
                   and m["para"] in ("roteirista", "estudio_animacao")]
        abertas.sort(key=lambda m: ({"critica": 0, "alta": 1, "media": 2, "baixa": 3}[m["prioridade"]],
                                    0 if re.search("gancho|conflito|primeira fala", m["problema"].lower()) else 1, m["id"]))
        top3 = [dict(id=m["id"], para=m["para"], problema=m["problema"], tarefa=m["tarefa"]) for m in abertas[:3]]
        for m in self.bus.caixa(self.id):
            self.bus.atualizar(m["id"], "concluida", "Considerado na priorização e nas notas")
        # aprendizados (fato/correlação/hipótese) vindos das métricas
        M = R.get("metricas", {})
        for tipo, lst in (("fato", M.get("fatos", [])), ("correlação", M.get("correlacoes", [])), ("hipótese", M.get("hipoteses", []))):
            for t in lst:
                self._aprender(tipo, t, ep)
        return self.registrar(ep, dict(resumo=f"Nota geral {geral} — {'APROVADO' if aprovado else 'REPROVADO'}"
                                       + (f" (abaixo do mínimo: {', '.join(reprov)})" if reprov else ""),
                                       notas=n, motivos=motivos, geral=geral, aprovado=aprovado,
                                       minimos=MINIMOS, reprovado_por=reprov, divergencias=divergencias,
                                       melhorias_obrigatorias=top3,
                                       aviso="Nota = avaliação editorial, não previsão de viralização."))

    def _aprender(self, tipo, texto, ep):
        ap = self.s.ler("aprendizados", [])
        if any(a["texto"] == texto for a in ap):
            return
        ap.append(dict(tipo=tipo, texto=texto, episodio=ep, quando=agora()))
        self.s.gravar("aprendizados", ap)


ORDEM = [DetetiveTendencias, InteligenciaCompetitiva, AnalistaMetricas, EspecialistaHorarios,
         AuditorRetencao, PsicologoPublico, EspecialistaViralizacao, DiretorStorytelling,
         DiretorAnimacao, DiretorEdicao, DiretorEstrategia]
EXECUTORES = {"roteirista": "Roteirista (sessão do Claude)",
              "estudio_animacao": "Estúdio de animação 2D (código)",
              "pesquisador": "Pesquisador (sessão do Claude com busca na web)"}
