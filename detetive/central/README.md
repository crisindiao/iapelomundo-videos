# Central de inteligência — O Maestro dos Golpes

Uma equipe de 11 agentes que analisa cada episódio, cruza com métricas reais e
envia tarefas uns aos outros. Orçamento zero: Python + ffmpeg + numpy, dados em
JSON versionados no GitHub e um painel HTML.

## Como funciona

```
vídeo + roteiro ──► analise_video.py (vídeo inteiro: movimento, cortes, volume, falas, folhas de contato)
                         │
métricas (Metricool/CSV) ┤
pesquisas com fonte ─────┤
                         ▼
   Tendências → Concorrência → Métricas → Horários → Retenção → Psicólogo
   → Viralização → Storytelling → Animação → Edição
                         │   (cada um grava relatório e envia mensagens no barramento)
                         ▼
   rodada de respostas: Storytelling e Animação convertem problemas em
   instruções para os executores (roteirista, estudio_animacao)
                         ▼
   Diretor de Estratégia: 12 notas, mínimos de aprovação, divergências,
   3 melhorias obrigatórias, aprendizados (fato / correlação / hipótese)
                         ▼
   executor faz a correção → `concluir` → pedido de reavaliação
   → `reavaliar` mede de novo e registra antes/depois em dados/mudancas.json
```

## Arquivos

| Arquivo | O que é |
|---|---|
| `nucleo.py` | armazenamento JSON, barramento de tarefas, classe base dos agentes |
| `analise_video.py` | medições do vídeo inteiro com ffmpeg/numpy |
| `agentes.py` | os 11 agentes e as regras de cada um |
| `central.py` | linha de comando |
| `painel.py` + `painel/modelo.html` | gera `painel/index.html` |
| `dados/tarefas.json` | todas as mensagens entre agentes (de, para, problema, evidência, tarefa, prioridade, status, resultado) |
| `dados/relatorios.json` | histórico de relatórios de cada agente |
| `dados/episodios.json` | histórico por episódio (roteiro, tema, personagens, duração, gancho, notas, publicação) |
| `dados/metricas.json`, `youtube_evolucao.json` | métricas reais importadas |
| `dados/tendencias.json`, `concorrencia.json` | pesquisas com fonte e data |
| `dados/horarios_referencia.json`, `calendario.json`, `experimento_horarios.json` | horários |
| `dados/aprendizados.json`, `mudancas.json` | aprendizado contínuo |
| `dados/efeitos.json` | catálogo de 61 efeitos (aprovado / testável / reprovado). O Diretor de Edição escolhe por episódio: aprovados sempre, viradas nos `sons.impacto` (máx. 2), até 2 testáveis que a cena pede; nunca os reprovados. Decisão gravada em `efeitos_uso.json` e no relatório (`plano_efeitos`). |
| `analises/<ep>/` | fatos medidos e folhas de contato do vídeo |

## Comandos

```bash
python3 central.py importar importar/arquivo.csv
python3 central.py analisar ep2 video.mp4 ../studio/episodios/ep2.json --publicado "2026-12-27 19:00"
python3 central.py tarefas [agente]
python3 central.py concluir T0022 "abertura reescrita: Pix no 1º segundo"
python3 central.py reavaliar ep2 video_v2.mp4 ../studio/episodios/ep2.json
python3 central.py painel
```

## O que é automático e o que não é

- **Automático (código):** medições do vídeo, regras dos agentes, notas, mensagens, priorização, histórico, painel.
- **Feito numa sessão do Claude e registrado aqui:** pesquisa na web (tendências, concorrência, estudos de horário), reescrita de roteiro, correções no estúdio, importação das métricas do Metricool.
- **Não existe:** agente com IA própria rodando sozinho (exigiria API paga). Os julgamentos criativos são feitos nas sessões e entram como dados com fonte.

## Integrações (limites reais)

- **Metricool (conectado):** TikTok por vídeo (views, curtidas, comentários, compartilhamentos, alcance, tempo médio, origem do tráfego, salvamentos) e evolução do canal no YouTube. Não trouxe métricas por Short.
- **YouTube Analytics API / TikTok API:** exigem app próprio com OAuth do dono do canal; não configurado. Alternativa: exportar CSV dos Studios e usar `importar` ou a aba "Inserir métricas" do painel.
- **Instagram:** o canal não publica no Instagram (regra). Agentes ficam prontos para dados, calendário inativo.

## Regras de honestidade embutidas

- Curva de retenção potencial é rotulada como modelo, separada da retenção real.
- Horários: estudos externos são só referência; confiança calculada pelo tamanho da amostra própria.
- Aprendizados classificados em fato, correlação ou hipótese.
- Nota é avaliação editorial; mínimos (gancho, clareza, storytelling, edição) reprovam mesmo com média alta.

## Regra das métricas (Crystian, 29/12/2026)
1. Fontes grátis primeiro: Metricool (conectado), Windsor.ai (se o TikTok do Detetive estiver conectado lá), YouTube Studio / TikTok Studio (prints ou CSV pela aba "Inserir métricas").
2. Só se nenhuma delas funcionar: vidIQ, apenas para LER os números do canal, sem gastar créditos pagos.
3. Registrar em `importar/` de onde veio cada número.
