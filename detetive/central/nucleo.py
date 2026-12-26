"""Núcleo da Central de Inteligência — O Maestro dos Golpes.

Armazenamento em JSON (grátis, versionado no GitHub), barramento de
mensagens/tarefas entre agentes e classe base dos agentes.

Tudo aqui é persistente: cada mensagem, relatório e aprendizado fica em
central/dados/ e sobrevive entre sessões.
"""
import json, os, datetime, itertools

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS = os.path.join(AQUI, "dados")
FUSO = datetime.timezone(datetime.timedelta(hours=-3))  # Brasília


def agora():
    return datetime.datetime.now(FUSO).strftime("%Y-%m-%d %H:%M")


class Store:
    """Um arquivo JSON por coleção. Leitura/escrita atômica."""

    def __init__(self, pasta=DADOS):
        self.pasta = pasta
        os.makedirs(pasta, exist_ok=True)

    def _p(self, nome):
        return os.path.join(self.pasta, nome + ".json")

    def ler(self, nome, padrao=None):
        try:
            with open(self._p(nome), encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            return [] if padrao is None else padrao

    def gravar(self, nome, valor):
        tmp = self._p(nome) + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(valor, f, ensure_ascii=False, indent=1)
        os.replace(tmp, self._p(nome))

    def anexar(self, nome, item):
        lst = self.ler(nome, [])
        lst.append(item)
        self.gravar(nome, lst)
        return item


PRIORIDADES = {"critica": 0, "alta": 1, "media": 2, "baixa": 3}
STATUS = ("aberta", "em_andamento", "concluida", "recusada", "aguarda_dados")


class Barramento:
    """Mensagens e tarefas entre agentes (dados/tarefas.json).

    Cada mensagem tem: id, de, para, tipo (tarefa|info|pedido_reavaliacao),
    episodio, problema, evidencia, tarefa, prioridade, status, resultado,
    criado, atualizado, origem (id da mensagem que a gerou).
    """

    def __init__(self, store):
        self.s = store

    def _todas(self):
        return self.s.ler("tarefas", [])

    def enviar(self, de, para, problema, evidencia, tarefa, prioridade="media",
               episodio=None, tipo="tarefa", origem=None):
        todas = self._todas()
        # não duplica a mesma tarefa aberta
        for m in todas:
            if (m["de"], m["para"], m["problema"], m.get("episodio")) == (de, para, problema, episodio) \
                    and m["status"] in ("aberta", "em_andamento", "aguarda_dados"):
                return m
        n = 1 + max([int(m["id"][1:]) for m in todas] or [0])
        m = dict(id=f"T{n:04d}", de=de, para=para, tipo=tipo, episodio=episodio,
                 problema=problema, evidencia=evidencia, tarefa=tarefa,
                 prioridade=prioridade, status="aberta", resultado=None,
                 origem=origem, criado=agora(), atualizado=agora())
        todas.append(m)
        self.s.gravar("tarefas", todas)
        return m

    def caixa(self, para, status=("aberta",)):
        lst = [m for m in self._todas() if m["para"] == para and m["status"] in status]
        return sorted(lst, key=lambda m: (PRIORIDADES.get(m["prioridade"], 9), m["id"]))

    def atualizar(self, id_, status, resultado=None):
        todas = self._todas()
        for m in todas:
            if m["id"] == id_:
                m["status"] = status
                if resultado is not None:
                    m["resultado"] = resultado
                m["atualizado"] = agora()
                self.s.gravar("tarefas", todas)
                return m
        raise KeyError(id_)

    def todas(self):
        return self._todas()


class Agente:
    """Base: cada agente lê o contexto, processa sua caixa de entrada,
    escreve um relatório e envia tarefas a outros agentes."""

    id = "base"
    nome = "Agente"
    especialidade = ""
    objetivos = []
    ferramentas = []

    def __init__(self, store, bus):
        self.s, self.bus = store, bus
        self.saida = []

    def enviar(self, para, problema, evidencia, tarefa, prioridade="media", ep=None, origem=None, tipo="tarefa"):
        m = self.bus.enviar(self.id, para, problema, evidencia, tarefa, prioridade, ep, tipo, origem)
        self.saida.append(m["id"])
        return m

    def registrar(self, ep, relatorio):
        # fecha pedidos de reavaliação: o problema voltou a aparecer nesta medição?
        enviados = {m["problema"] for m in self.bus.todas() if m["id"] in self.saida}
        reav = []
        for m in self.bus.caixa(self.id):
            if m["tipo"] != "pedido_reavaliacao":
                continue
            prob = m["problema"].replace("Reavaliar: ", "")
            if prob in enviados:
                self.bus.atualizar(m["id"], "concluida", "Reavaliado: problema AINDA PRESENTE na nova medição")
            else:
                self.bus.atualizar(m["id"], "concluida", "Reavaliado: problema RESOLVIDO na nova medição")
            reav.append(m["id"])
        relatorio["reavaliacoes"] = reav
        r = dict(agente=self.id, episodio=ep, quando=agora(), mensagens=self.saida, **relatorio)
        self.s.anexar("relatorios", r)
        self._atividade()
        return r

    def _atividade(self):
        est = self.s.ler("agentes_estado", {})
        est[self.id] = dict(ultima=agora(), status="ok")
        self.s.gravar("agentes_estado", est)

    # cada agente implementa
    def executar(self, ctx):
        raise NotImplementedError

    def responder(self, ctx):
        """Processa tarefas recebidas. Padrão: nada."""
        return []


def mmss(t):
    t = max(0, float(t))
    return f"{int(t // 60):02d}:{int(t % 60):02d}"
