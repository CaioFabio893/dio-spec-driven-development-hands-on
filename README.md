# Game Copilot: Super Mario World, Sonic e Mega Man 2

O Game Copilot é um assistente para quem está jogando. Ele recebe os eventos da partida, descobre o perfil do jogador e recomenda o próximo passo. Cada recomendação mostra a página da wiki em que se baseia.

Este repositório é um fork do [projeto de Thiago Poiani](https://github.com/thpoiani/dio-spec-driven-development-hands-on) para o curso [Spec-Driven Development da DIO](https://github.com/thpoiani/dio-spec-driven-development). O original só conhecia Super Mario World. Este fork acrescenta:

- **Sonic the Hedgehog** (1991, Mega Drive), o jogo escolhido para o desafio;
- **Mega Man 2**, só quatro fases, para testar se um terceiro jogo entra sem mudar o motor.

O jogo não roda aqui. Os eventos vêm de uma **fita de playthrough**: um arquivo JSON que simula uma partida.

## Por que Sonic

O projeto original descartou o Sonic porque ele tem "pré-requisito fraco" ([`SCOPE.md`](./SCOPE.md), decisão 3). É verdade: no Sonic, quase nada bloqueia o caminho. Por isso ele é um bom teste. A regra do Mario não serve para ele, e copiar o motor não resolveria.

No Sonic, o que se perde é a oportunidade:

- o final bom pede 6 Esmeraldas do Caos;
- cada esmeralda fica em uma fase especial, e a entrada é um anel gigante;
- o anel gigante só aparece com 50 anéis ou mais, no fim dos atos 1 e 2 das cinco primeiras zonas. São 10 chances.

O jogador pode perder o final bom sem perceber. O copiloto conta quantas esmeraldas faltam e quantas chances restam. Quando a conta não fecha mais, ele avisa.

## Como rodar

Você precisa de Node 22 ou mais novo, npm e Podman ou Docker, com o comando `compose`. O contêiner roda o EMQX, o **broker**: o programa que recebe e distribui os eventos pelo protocolo MQTT.

```bash
npm ci
npm run demo -- jogo=sonic fita=completionist speed=5
```

A demo sobe o broker, publica a fita e imprime as recomendações. Ela também abre o MQTTX, um observador que mostra as mensagens que passam pelo broker. Por isso as duas saídas aparecem misturadas.

| Opção | O que faz | Sem a opção |
|---|---|---|
| `jogo=` | `super-mario-world`, `sonic-the-hedgehog` ou `mega-man-2`. Aceita o começo do nome, se só um jogo combinar | `super-mario-world` |
| `fita=` | A partida simulada: `casual`, `completionist` ou `speedrunner`. Mega Man 2 só tem `casual` | `casual` |
| `speed=` | Divide as pausas da fita. `speed=5` roda cinco vezes mais rápido | `1` |
| `broker=externo` | Usa um broker que já esteja em `127.0.0.1:1883`, sem subir outro | A demo usa o Podman ou, se ele não existir, o Docker |

Um jogo ou uma fita que não existe gera um erro com a lista de opções.

### Saída no console

Demo do Sonic com a fita `completionist`:

```text
▶ Game Copilot — Sonic the Hedgehog, fita "completionist" (speed 5x)

[0ms] [progression-advisor] (perfil: casual)
  Próximo ato: Green Hill Zone Ato 1.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-1.md
[300ms] [progression-advisor] (perfil: casual)
  Próximo ato: Green Hill Zone Ato 2.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-2.md
[750ms] [progression-advisor] (perfil: casual)
  Próximo ato: Green Hill Zone Ato 3.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-3.md
[750ms] [progression-advisor] (perfil: completionist)
  Próximo ato: Green Hill Zone Ato 3.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-3.md
[900ms] [progression-advisor] (perfil: completionist)
  Faltam 4 esmeraldas e restam 8 chances. Termine Marble Zone Ato 1 com 50 anéis ou mais e entre no anel gigante.
  evidência: openwiki/sonic-the-hedgehog/levels/marble-1.md
[1450ms] [progression-advisor] (perfil: completionist)
  Marble Zone Ato 1 ficou sem o anel gigante. Faltam 4 esmeraldas e restam 7 chances. Termine Marble Zone Ato 2 com 50 anéis ou mais e entre no anel gigante.
  evidência: openwiki/sonic-the-hedgehog/levels/marble-2.md
[1650ms] [progression-advisor] (perfil: completionist)
  Próximo ato: Marble Zone Ato 3.
  evidência: openwiki/sonic-the-hedgehog/levels/marble-3.md
[1850ms] [progression-advisor] (perfil: completionist)
  Faltam 4 esmeraldas e restam 6 chances. Termine Spring Yard Zone Ato 1 com 50 anéis ou mais e entre no anel gigante.
  evidência: openwiki/sonic-the-hedgehog/levels/spring-yard-1.md
[2200ms] [progression-advisor] (perfil: completionist)
  Spring Yard Zone Ato 1 ficou sem o anel gigante. Faltam 4 esmeraldas e restam 5 chances. Termine Spring Yard Zone Ato 2 com 50 anéis ou mais e entre no anel gigante.
  evidência: openwiki/sonic-the-hedgehog/levels/spring-yard-2.md
[2400ms] [progression-advisor] (perfil: completionist)
  Spring Yard Zone Ato 2 ficou sem o anel gigante. Faltam 4 esmeraldas e restam 4 chances. Termine Labyrinth Zone Ato 1 com 50 anéis ou mais e entre no anel gigante. Nenhuma chance pode falhar.
  evidência: openwiki/sonic-the-hedgehog/levels/labyrinth-1.md
[2600ms] [progression-advisor] (perfil: completionist)
  Faltam 4 esmeraldas e restam 4 chances. Termine Labyrinth Zone Ato 1 com 50 anéis ou mais e entre no anel gigante. Nenhuma chance pode falhar.
  evidência: openwiki/sonic-the-hedgehog/levels/labyrinth-1.md
[2950ms] [progression-advisor] (perfil: completionist)
  O final bom saiu do alcance nesta partida. Faltam 4 esmeraldas e restam 3 chances. Próximo ato: Labyrinth Zone Ato 2.
  evidência: openwiki/sonic-the-hedgehog/collectibles/chaos-emerald.md
```

Esta saída é da [execução no GitHub Actions](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/actions/runs/53221814421/job/164814017436), com o EMQX real. Só as linhas do observador MQTTX foram retiradas. O número entre colchetes é o tempo da fita.

Nessa fita, o jogador pega duas esmeraldas e depois deixa passar várias chances. As recomendações que os testes esperam de cada fita do Sonic estão em [`tests/__snapshots__/fitas-sonic-the-hedgehog.test.ts.snap`](./tests/__snapshots__/fitas-sonic-the-hedgehog.test.ts.snap).

### Testes

```bash
npm test             # testes do motor, dos jogos, das fitas e deste README
npm run typecheck    # tipos do TypeScript
npm run check:wiki   # campos, fontes e ligações das páginas da wiki
```

Esses três comandos não precisam de broker. O CI também roda a demo de cada jogo com o EMQX real.

## As decisões da spec

A spec foi escrita antes do código e está na [issue 1](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/1), com 14 perguntas e respostas. Estas são as que mais mudaram o projeto:

| Pergunta | Decisão | Motivo |
|---|---|---|
| Como o evento diz de qual jogo ele é? | Campo `game`. Sem ele, vale `super-mario-world` | Quem já publicava eventos do Mario continua funcionando |
| E se o jogo for desconhecido? | O evento é recusado, com um aviso | Não recomendar é melhor que recomendar sobre o jogo errado |
| E se dois jogos usarem o mesmo `sessionId`? | São sessões separadas: a chave é (`game`, `sessionId`) | Um jogo não pode alterar o estado do outro |
| Como registrar uma esmeralda? | Evento novo, `item_collected` | O Sonic não tem inventário |
| Como registrar o anel gigante? | Fase concluída com a saída `giant-ring` | É uma saída alternativa, como a *keyhole* do Mario |
| O que dizer a quem quer completar tudo? | Quantas esmeraldas faltam e quantas chances restam, mesmo quando não dá mais | Esconder a má notícia seria pior |

Os perfis são os três do projeto original. No Sonic, eles saem destas regras, nesta ordem:

| Perfil | Regra |
|---|---|
| `speedrunner` | Mediana do tempo por ato (o valor do meio) abaixo de 45 segundos e nenhum anel gigante usado |
| `completionist` | 2 anéis gigantes usados ou 2 esmeraldas coletadas |
| `casual` | Nenhum dos anteriores |

O perfil só é definido a partir do quinto evento. Até lá, as recomendações usam `casual`.

## O que é comum e o que é de cada jogo

O **motor** é a parte comum. Ele não cita nenhum jogo: recebe uma **definição de jogo** e a aplica.

| Motor | Definição de jogo |
|---|---|
| Recebe e publica os eventos | Diz quais eventos o jogo produz e confere os dados de cada um |
| Guarda o estado de cada sessão | Diz em que área a partida começa |
| Testa os perfis em uma ordem fixa | Define os limites de cada perfil e o que conta como coleta |
| Aplica as regras em ordem; vale a primeira que responder | Traz as regras e o texto das recomendações |
| Carrega e valida a wiki | Diz quais campos cada página precisa ter |

- O contrato está em [`src/domain/games/game-definition.ts`](./src/domain/games/game-definition.ts).
- As definições ficam em `src/domain/games/<jogo>/`.
- O registro, [`src/domain/games/registry.ts`](./src/domain/games/registry.ts), lista os jogos. É o único arquivo fora das pastas dos jogos que cita algum deles.
- As alternativas que foram descartadas estão na [ADR-0003](./docs/adr/0003-definicao-de-jogo.md).

O teste [`tests/motor-sem-jogo.test.ts`](./tests/motor-sem-jogo.test.ts) procura no código do motor os nomes de fases, chefes e itens de cada wiki. Se achar um, falha.

As regras mostram por que a separação é necessária:

| Jogo | Regra que só ele tem |
|---|---|
| Super Mario World | A saída normal da fase volta para a mesma fase: indica a saída secreta |
| Sonic the Hedgehog | Conta as esmeraldas que faltam e as chances que restam |
| Mega Man 2 | A ordem das fases é livre: indica o chefe que perde para uma arma que o jogador já tem |

## Como acrescentar um jogo

1. **Fontes.** Resuma os fatos do jogo, com os links de onde saíram, em `knowledge/sources/<fonte>.md`.
2. **Wiki.** Crie `openwiki/<jogo>/schema.md`, `openwiki/<jogo>/world-map.md` e, ao lado, as pastas `areas`, `levels`, `power-ups` e `bosses`. Cada página precisa indicar a fonte no campo `sources`. As páginas de Sonic e de Mega Man 2 foram geradas com o [OpenWiki](https://github.com/langchain-ai/openwiki).
3. **Definição.** Crie `src/domain/games/<jogo>/index.ts` com a definição de jogo e, ao lado, as regras.
4. **Registro.** Acrescente o jogo à lista `GAMES`, em `src/domain/games/registry.ts`.
5. **Fitas.** Grave pelo menos uma partida em `src/game/fitas/<jogo>/<perfil>.json`.
6. **Testes.** Registre a saída esperada da fita, como em `tests/fitas-mega-man-2.test.ts`. Rode os três comandos da seção [Testes](#testes).

O motor só muda se o jogo produzir um tipo de evento que ainda não existe. Foi o caso do `item_collected`, criado para o Sonic. Mega Man 2 não precisou de nenhum.

## Dica com modelo de linguagem (opcional)

As recomendações da demo vêm de regras fixas, sem inteligência artificial. O `WorldAdvisor` é um programa separado, em Python, que pede uma dica a um modelo de linguagem. Ele reage só à mudança de perfil, lê apenas as páginas da wiki daquele jogo e publica no máximo uma dica por jogo, sessão e perfil.

Ele precisa de uma chave do OpenRouter, um serviço que dá acesso a vários modelos. O modelo padrão é pago. **Neste fork, essa parte não foi testada com um modelo real.** Os testes dela usam substitutos no lugar do modelo, da wiki e do broker. Veja [como rodar](./agents/world-advisor/README.md).

## O que ficou de fora

- Outras versões do Sonic: 8-bit, Sonic 2 em diante e relançamentos.
- Contagem de anéis em tempo real. O evento diz que o anel gigante foi usado, não quantos anéis o jogador tinha.
- Rotas dentro do ato, glitches e estratégias de recorde.
- As outras fases de Mega Man 2. Como o recorte não tem saída secreta nem item para coletar, ele nunca dá o perfil `completionist`.
- Conferir, na entrada, se a fase ou o item do evento existe na wiki. Só o formato do evento é conferido, porque a wiki do Mario não cobre todas as fases.
- Leitura da tela do jogo, interface gráfica e gravação em disco. O estado das sessões some quando o programa fecha.

## Issues e pull requests

Cada ticket é uma issue e tem seu próprio pull request (PR). O código foi escrito com um agente de código, a partir da spec.

| Issue | O que entrega | PR |
|---|---|---|
| [1](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/1) | Spec | |
| [2](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/2) | Correção de três bugs do motor | [10](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/10) |
| [3](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/3) | Definição de jogo e registro | [11](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/11) |
| [4](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/4) | Wiki do Sonic | [12](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/12) |
| [5](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/5) | Regras e fitas do Sonic | [13](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/13) |
| [6](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/6) | Recorte de Mega Man 2 | [14](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/14) |
| [7](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/7) | `WorldAdvisor` com a wiki do jogo certo | [15](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/15) |
| [8](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/8) | Demo de cada jogo no CI, com EMQX real | [16](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/16) |
| [9](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/9) | Esta documentação | [19](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/19) |
| [17](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/issues/17) | Correções da revisão final | [18](https://github.com/CaioFabio893/dio-spec-driven-development-hands-on/pull/18) |

O PR 10 veio antes dos jogos novos para eles não herdarem os bugs. Um deles contava cada evento duas vezes ao definir o perfil. O PR 18 corrige o que uma revisão do código pronto encontrou.

## Outros documentos

| Documento | Conteúdo |
|---|---|
| [`SCOPE.md`](./SCOPE.md) | Escopo e decisões, do projeto original e do fork |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Componentes, eventos e testes |
| [`GLOSSARY.md`](./GLOSSARY.md) | Os termos usados no código e nos documentos |
| [`docs/adr/`](./docs/adr/) | Decisões de arquitetura e alternativas descartadas |
| [`AGENTS.md`](./AGENTS.md) | Instruções para agentes de código |

## Crédito e licença

O projeto original é de Thiago Poiani: [thpoiani/dio-spec-driven-development-hands-on](https://github.com/thpoiani/dio-spec-driven-development-hands-on). São dele a arquitetura de eventos, o motor e as regras de Super Mario World, o transporte MQTT, a wiki de Super Mario World, a primeira versão do `WorldAdvisor` e os slides em [`slides/`](./slides/).

O repositório original não tem arquivo de licença. Este fork mantém essa situação e não acrescenta uma licença própria.
