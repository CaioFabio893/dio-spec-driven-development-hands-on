# GLOSSARY · Game Copilot

Vocabulário canônico do domínio: o que é comum a todos os jogos e, no fim, os termos próprios de Sonic e de Mega Man 2. Os termos daqui ligam **identificadores em código**, nomes de eventos, páginas da wiki e documentação. A coluna *Avoid* é uma regra de naming: reviewers a aplicam também a nomes de variáveis, tipos e tópicos.

| Termo | Sentido | Uso em código | Avoid |
|---|---|---|---|
| **motor** | O que é comum a todos os jogos: barramento, estado da sessão, inferência de perfil, aplicação das regras e carga da wiki. Não cita nenhum jogo | `src/` menos as pastas dos jogos e o registro | |
| **definição de jogo** | Tudo que muda de um jogo para outro: telemetria aceita, limiares de perfil, regras de progressão e schema da wiki | `GameDefinition`, `src/domain/games/<jogo>/` | |
| **registro** | A lista dos jogos atendidos; único arquivo fora das pastas dos jogos que cita algum | `GAMES`, `findGame`, `gameOf` em `src/domain/games/registry.ts` | |
| **jogo do evento** | O slug do jogo, igual à pasta em `openwiki/`. Ausente = `super-mario-world`; desconhecido = evento recusado | campo `game` do envelope | |
| **sessão** | Uma partida. O mesmo `sessionId` em dois jogos são duas sessões | `sessionKey(game, sessionId)` | |
| **regra de progressão** | Função pura do conhecimento e do estado; vence a primeira da lista que responder | `ProgressionRule` | |
| **fita de playthrough** | Sequência de entradas com `delayMs` que simula uma sessão de jogo | `src/game/fitas/<jogo>/<perfil>.json`, `parseFita`, `runPlaythrough` | "cenario", "script de teste" |
| **telemetria de gameplay** | Eventos publicados pelo jogo (ou pela fita) com `{ type, game?, sessionId, ts, data }` | `GameEvent`, `game/telemetry/*` | "log", "clickstream" |
| **tópico** | Nome do canal MQTT; igual a `event.type` | `GameTopic`, `GAME_TOPIC` | "canal", "rota" |
| **barramento de eventos** | A seam `EventBusService` (`publish` / `subscribe` / `drain`), independente do transporte | `EventBusService`, `MqttEventBus` | "fila", "event emitter" |
| **broker MQTT** | EMQX 5 local, sem credenciais; transporte único do runtime | `compose.yaml`, `MQTT_URL`, `broker:up` | "mensageria enterprise", "Kafka", "RabbitMQ" |
| **drenagem** | Espera pelos acks de publicação e por um curto silêncio nas entregas antes de fechar | `EventBusService.drain()` | "flush manual", "sleep" |
| **perfil de jogador** | Inferência determinística a partir da telemetria: `casual`, `completionist`, `speedrunner` | `PlayerProfile`, `PlayerProfilerService` | "persona", "segmento" |
| **gating** | O que trava o progresso: no Mario, um pré-requisito (Switch Palace, saída secreta, keyhole, boss); no Sonic, a oportunidade que acaba (anéis gigantes) | regras de cada jogo, dados da wiki | "quest", "missão", "trava de progressão" |
| **saída alternativa** | Qualquer saída de fase que não é a `normal`; alimenta o perfil completionist. No Mario, saída secreta e keyhole; no Sonic, o anel gigante | `alternateExits`, `exit: "secret" \| "keyhole" \| "giant-ring"` | "hidden quest", "easter egg" |
| **Switch Palace** | Ativa blocos "!" que desbloqueiam caminhos no mundo | páginas `switch-palaces/` na wiki | "portal", "checkpoint" |
| **item_collected** | O jogador pegou um item. Só o Sonic produz; coletar não é abrir inventário | `game/telemetry/item_collected`, `{ item }` | "inventário" (no Sonic) |
| **boss_engaged** | Combate contra um chefe | `game/telemetry/boss_engaged` | "batalha" |
| **power-up** | Item que altera a capacidade do jogador (Cape Feather, Fire Flower, Yoshi) | páginas `power-ups/`, recomendações | "equipamento", "buff" |
| **recomendação (recommendation)** | Saída textual do sistema para o jogador: regra determinística ou dica do agente, sempre com `source` e `evidence` | `game/recommendations`, `RecommendationData`, `RecommendationDraft` | "dica solta", "sugestão" |
| **evidência** | Origem da recomendação: `wikiPage` obrigatório (página efetivamente lida) e `events` opcional | `evidence` no payload de `game/recommendations` | "citation", "debug info" |
| **WorldAdvisor** | Consumidor inteligente com LLM: assina só `game/profile_changed`, faz retrieval via MCP na wiki do jogo do evento e publica recomendação com evidência real — fora do caminho determinístico | `agents/world-advisor/`, `WorldAdvisor`, `game/recommendations` | "agente reativo por evento", "LLM nas regras" |
| **double** | Implementação síncrona do contrato usada só nos testes (não é transporte) | `tests/helpers/event-bus-double.ts` | "mock do broker", "fake MQTT" |

Termos de Sonic the Hedgehog:

| Termo | Sentido | Uso em código | Avoid |
|---|---|---|---|
| **zona** | Uma área do jogo | `area`, páginas `areas/` | "mundo" |
| **ato** | Uma fase dentro da zona | `level`, páginas `levels/` | "castelo" |
| **anel gigante** | Saída para a fase especial, com 50 anéis ou mais, nos atos 1 e 2 das cinco primeiras zonas | `exit: "giant-ring"` | |
| **Esmeralda do Caos** | São seis; todas juntas dão o final bom | `item: "chaos-emerald"` | |
| **chance** | Um ato com anel gigante que ainda está pela frente | regra `emeralds` | |

Termos de Mega Man 2:

| Termo | Sentido | Uso em código | Avoid |
|---|---|---|---|
| **arma** | Prêmio de uma fase vencida | `rewards` da fase, páginas `power-ups/` | |
| **fraqueza** | A arma que mais funciona contra um chefe | campo `weakness` | |
| **seleção de fases** | A tela em que o jogador escolhe a ordem | área `stage-select` | "próxima fase" |

Regras vinculantes:

- **Avoid "quest" e "batalha"** em todos os jogos: são `level` e `boss_engaged`.
- O motor não usa termos de um jogo, nem em comentário (`tests/motor-sem-jogo.test.ts`).
- O **frontmatter da wiki (com o bloco `yaml` da página) é a única camada estruturada** de conhecimento — não existe `graph.ts` paralelo.
- `PlayerProfiler` e `ProgressionAdvisor` são regras puras; LLM apenas no `WorldAdvisor`.
- `evidence.wikiPage` só aponta para página efetivamente lida; o `WorldAdvisor` descarta a recomendação se o modelo citar uma página inventada.
