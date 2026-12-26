# Estúdio "O Maestro dos Golpes" — arquitetura de produção 3D

Tudo é animação procedural em código (three.js 0.170, gratuito). Nenhuma geração de vídeo por IA. As vozes vêm do Fish Audio (modelo grátis `s3-pro-free`).

## Auditoria do sistema anterior (o que deixava amador)
| Problema | Onde estava | O que mudou |
|---|---|---|
| Tudo num arquivo só (cenários, personagens, câmera, legenda) | `serie/index.html` (191 linhas) | Módulos separados e reutilizáveis em `lib/` |
| Personagens de esfera + cápsula, sem pescoço/ombro/quadril, braços rígidos | `pessoa()` | `rig.js`: esqueleto com 20+ articulações, tronco torneado, cabeça esculpida |
| Rosto: dois pontos e uma elipse que mexia | `pessoa()` | Olhos com íris, córnea e pálpebras; sobrancelhas com expressão; lábios, dentes e língua |
| Mão = esfera | `pessoa()` | Mão com palma, 4 dedos de 3 falanges e polegar de 2 |
| Movimento = só a boca | `render()` | `motion.js`: poses-chave, caminhada, respiração, peso, gestos que seguem a voz, piscar, olhar |
| Câmera com posições digitadas à mão por plano | `P[]` | Planos por alvo (personagem) com órbita, travelling e câmera na mão |
| Luz plana, sem oclusão, sem profundidade de campo | renderer simples | `engine.js`: ACES, sombras suaves, GTAO, Bokeh, Bloom, passe de cor |
| Materiais lisos, sem textura | `std()` | `textures.js`: pele, tecido (algodão, jeans, veludo), madeira, azulejo, reboco, cortiça, íris, cabelo, com mapas de normal |
| Episódio "dentro do código" | `index.html` | Episódio é um JSON (`episodios/ep1.json`) lido por um player genérico |

## Estrutura
```
studio/
  player.html          player genérico: lê o JSON do episódio e monta tudo (modo render e modo celular)
  render.js            grava o episódio quadro a quadro (Playwright + ffmpeg), em partes paralelas
  lib/engine.js        renderer + pós-processamento + presets de qualidade (render 1080x1920 / celular 540x960 sem AO e DOF)
  lib/textures.js      texturas procedurais com normal map (nenhuma imagem externa)
  lib/rig.js           personagem: esqueleto, corpo, cabeça esculpida, rosto, mãos, materiais
  lib/characters.js    fichas do elenco (Dona Cida, Lia, Benê) — aparência fixa entre episódios
  lib/motion.js        poses, caminhada, camadas procedurais, emoções, mistura entre ações
  lib/sets.js          cenários (cozinha da Dona Cida, escritório do Benê) com marcas de posição e grade de cor
  lib/overlay.js       legenda de novela, abertura, cartela final, insert da tela do celular
  episodios/ep1.json   falas (com envelope da voz), elenco por cena, ações, emoções, olhar, planos, eventos
```

## Como fazer um episódio novo
1. Gerar as vozes (Fish) e o `timeline` das falas com o envelope de cada uma.
2. Copiar `ep1.json`, trocar `falas`, `cenas` (quem está em cada cenário e onde), `acoes`, `emocoes`, `planos`.
3. Personagem novo: adicionar uma ficha em `characters.js`. Cenário novo: uma função em `sets.js`.
4. `node render.js amostras epN 2,10,20` para conferir quadros; `node render.js parte epN 0 600 p0.mp4` (e as outras partes) para o vídeo.

Planos de câmera: `{t, cena, alvo: "cida" ou [x,y,z], dy, de:[azimute°, elevação°, distância], para:[...], fov, abertura, insert, escuro}`.
Ações: `{t, pose: "celular" | "sentada" | "maosNaMesa" | "lupa" | "andar" | "aflita" | "maosNaBoca" | "apontarR" | ..., sentado, transicao, de, para, dur}`.
Emoções: `neutra, feliz, carinho, preocupada, tensa, assustada, triste, desconfiada, seria, surpresa, decidida`.

## Desempenho
- Render 1080x1920 com AO + DOF + Bloom em CPU (SwiftShader, sem placa de vídeo): cerca de 2,5 s por quadro; 38 s de vídeo levam ~25 min em 2 processos.
- Modo celular (`player.html` aberto no navegador, preset `celular`): sem AO/DOF/Bloom e sombras 512, para rodar em Android.

## Limitações honestas
- Procedural não chega ao nível de um filme da Pixar: não há escultura feita à mão, nem simulação de cabelo/tecido, nem rig facial com centenas de blendshapes.
- Sincronização labial é pela energia da voz (abre/fecha + largura), não por fonemas.
- Melhor alternativa grátis para subir de nível: modelar os personagens no Blender (grátis) ou baixar bases CC0 com rig e expressões, exportar em glTF e carregar no `rig.js` (GLTFLoader). Isso exige acesso a sites que esta sessão não alcança (blender.org, Quaternius, Poly Haven) ou um computador com o Blender.
