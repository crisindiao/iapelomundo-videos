# Estúdio 2D — O Maestro dos Golpes

Série em animação 2D ilustrada, desenhada inteira em código (HTML5 Canvas + JavaScript). Sem bibliotecas pagas, sem IA de imagem ou vídeo. Vozes: Fish Audio (modelo grátis).

## Por que Canvas puro (e não PixiJS/GSAP)
- Canvas 2D já dá curvas de Bézier, gradientes, recortes, padrões de tecido e modos de mistura de luz, que é o que o estilo pede.
- PixiJS ajudaria com milhares de sprites; aqui são poucos personagens desenhados por vetor, então não compensa a dependência.
- GSAP serve para animar elementos da página; nossa animação é uma função do tempo (`render(t)`), o que permite gravar quadro a quadro com áudio exato. Usamos curvas de suavização próprias.

## Estrutura
```
player.html            player genérico: lê o episódio, monta cenas, câmera, legendas; modo render (1080x1920) e modo celular (540x960 tocando com áudio)
rec.js                 grava quadro a quadro (Playwright + ffmpeg), em partes paralelas
mix.py                 mixagem: vozes + trilha gerada por cena + efeitos nos eventos + ducking
teste_celular.js       teste de desempenho emulando Android (Pixel 7, CPU 4x mais lenta)
lib/draw.js            primitivas: caminhos com contorno, gradientes, sombras, cápsulas de membros, cores
lib/rig2d.js           rig compartilhado: esqueleto 2D, cabeça com giro, olhos com pálpebras, sobrancelhas, 6 bocas, mãos com 6 gestos
lib/characters2d.js    fichas do elenco (Dona Cida, Lia, Benê): medidas, cores, roupas com padrão de tecido, cabelos, acessórios
lib/motion2d.js        poses, caminhada, respiração, gestos na fala, reação de quem escuta, 12 emoções, piscadas, lip sync por sílaba
lib/sets2d.js          cenários em camadas com paralaxe, luz e ambiente animado: cozinha (noite), escritório (manhã), loja (noite)
lib/overlay2d.js       legenda de novela com destaque da palavra, abertura, cartela final, tela do celular
episodios/ep1.json     roteiro do episódio 1: falas (com envelope da voz), elenco por cena, ações, emoções, olhar, planos de câmera
```

## Como fazer um episódio novo
1. Gerar as vozes no Fish e o arquivo de falas (texto, quem fala, início, duração, envelope).
2. Copiar `ep1.json`; mudar `falas`, `cenas` (quem está em cada cenário, posição), `acoes`, `emocoes`, `olhar`, `planos`.
3. Personagem novo = uma ficha em `characters2d.js`. Cenário novo = uma função em `sets2d.js`. O rig e os movimentos são os mesmos.
4. Conferir quadros: `node rec.js amostras "player.html?ep=episodios/epN.json" 2,10,20`.
5. Vídeo: `node rec.js parte "player.html?ep=..." 0 1000 p0.mp4` (e as outras partes), `python3 mix.py ...`, juntar com ffmpeg.

Referência rápida — planos: `{t, cena, alvo: "bene" | [x,y], dy, zoom: [de, para], tremor, transicao: "fade" | "flash", insert, escuro, narracao}`.
Poses: `empe, celular, maosNaMesa, aflita, maosNaBoca, apontarR, queixo, caneta, lupa, maoNoPeito, andar`.
Emoções: `neutra, alegria, carinho, tristeza, medo, surpresa, desconfianca, raiva, preocupacao, tensa, seria, decidida`.

## Refinamento v2 (aplicado a todos os personagens)
- Membros orgânicos: lados em curva de músculo, sombra do lado oposto à luz, brilho de recorte e dobras de tecido no cotovelo.
- Mãos: palma em curva, dedos em duas falanges com nó, polegar; gestos relaxada, punho, segura, aponta, aberta, explica, conta.
- Olhos: íris em camadas com fibras, pupila que dilata no medo, dois brilhos, pálpebra com espessura que acompanha o olhar, dobra da pálpebra, olheira, pés de galinha nos mais velhos.
- Sobrancelhas com fios e parte interna independente (tristeza/medo). Marcas de expressão: rugas da testa, nariz franzido, bochecha que sobe no sorriso, sulco nasolabial, canto da boca assimétrico.
- Boca: 9 formas (A, E, I, O, U, M, F, L, descanso), lábio superior com arco do cupido, inferior com brilho, dentes, língua. Lip sync com antecipação de 60 ms e energia suavizada.
- Cabelo: massas orgânicas com contorno irregular, textura de cachos em traços e brilho (sem bolinhas repetidas). Narizes com ponte iluminada, asas e narinas.
- Gestos escolhidos pela fala: pergunta → explica (palmas), "eu/minha" → mão no peito, contagem → conta nos dedos, exclamação → punho. Transições com leve passagem do ponto. Quem escuta acena.
- Câmera: desfoque do fundo nos closes (fundo desenhado em resolução menor e ampliado, rápido no celular), inclinação de câmera nos momentos de tensão, grão de filme sutil.

## Atuação e consistência (v3)
- Cada fala no JSON pode ter `intencao` (pergunta, explica, alerta, revela, pede, consola, acusa, desabafa, narra), `emocao`, `alvo` (personagem ou "camera"), `enfase` (palavras-chave) e `reacoes` ({personagem: emoção}).
- O motor transforma isso em atuação: respira antes de falar; olhos vão para o alvo antes da cabeça; gesto com fases (preparo → golpe na palavra de ênfase → pausa → retorno); aceno e sobrancelha na ênfase; inclina a cabeça na pergunta; "não" balança a cabeça; olha para cima "pensando" antes de revelar. Quem escuta olha para quem fala, pisca no início da fala do outro e reage com a emoção indicada, com atraso natural.
- Sem anotação, o motor escolhe sozinho (pontuação, palavras fortes, números).
- Ficha `atuacao` por personagem (mesma em todos os episódios): energia dos gestos, gestos preferidos por intenção, ritmo de piscar, inclinação habitual, inquietude e tique nas pausas (Benê ajeita os óculos, Dona Cida leva a mão ao peito, Lia é mais inquieta e expansiva).
- Naturalidade: boca emenda uma forma na outra (coarticulação), queixo desce quando a boca abre, antebraço e mão chegam depois do braço, cabelo balança com atraso quando a cabeça mexe, microssacadas do olhar.
- Consistência: giro de cabeça limitado (o rosto não deforma), proporções e cores fixas na ficha, e `ficha.html` gera a folha de modelo (pose neutra com régua, 8 expressões, 9 bocas) direto do código dos episódios.

## Desempenho (medido)
- Render 1080x1920: cerca de 60–110 ms por quadro; episódio de 65 s fica pronto em ~3 min.
- Celular (emulação Pixel 7, CPU 4x mais lenta, sem placa de vídeo): ~10 quadros por segundo no modo leve (v2; era ~15 na v1). Num celular real o canvas usa a placa de vídeo, então deve ser mais rápido, mas isso não foi medido num aparelho de verdade.

## Limitações
- Os personagens ficam sempre de frente (giro leve de cabeça); não há vista de perfil nem caminhada de lado.
- Lip sync por letra estimada no tempo da fala, não por análise fonética do áudio.
- O acabamento depende de desenho em código: para um salto maior de qualidade, um ilustrador pode desenhar as peças (cabeça, olhos, bocas, mãos) em SVG e o rig passa a montar essas peças.

## Efeitos de cinema (aprovado por Crystian em 28/12/2026) — passo obrigatório a partir do Ep. 5
Depois do `mix.py` + loudnorm, rodar:
`python3 detetive/serie-2d/efeitos_cinema.py <video_mixado.mp4> episodios/epN.json <video_final.mp4>`
- Transições: borrão de zoom + whoosh em cada corte.
- Viradas: zoom de impacto + batida grave nos `sons.impacto` (máx. 2; `--sem-viradas` se não houver revelação forte).
- Look de cinema: cor, bloom/halation, vinheta, lente leve, grão.
- NÃO usar: glitch, chuva/chiado, alerta vermelho, câmera tremendo.
Conferir folha de quadros (legenda inteira, nada estourado) e -14 LUFS. O vídeo final é o que vai para a central, o GitHub e o Metricool.
**Seguir o `plano_efeitos` do Diretor de Edição (pedido de Crystian em 29/12/2026, vale do Ep. 5 em diante):**
1. Antes dos efeitos, rodar `python3 detetive/central/central.py analisar epN <video_mixado.mp4> detetive/serie-2d/episodios/epN.json` e ler o `plano_efeitos` no relatório.
2. `sempre` = aplicar. `viradas` = só as listadas (máx. 2); lista vazia → `--sem-viradas`. `nunca` = não usar.
3. `testes` (até 2): se `implementado=false`, implementar em `efeitos_cinema.py` (grátis), testar num trecho, aplicar só nos `momentos` do plano e marcar `implementado=true` em `central/dados/efeitos.json`.
4. Rodar `efeitos_cinema.py`, conferir folha de quadros e -14 LUFS, depois `central.py reavaliar epN <video_final.mp4> ...`. Na mensagem ao Crystian, dizer em 1 linha quais efeitos o Diretor escolheu.
