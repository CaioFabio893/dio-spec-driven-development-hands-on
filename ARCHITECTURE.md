# ARCHITECTURE · Game Copilot

> Arquitetura e componentes do sistema. Escopo e decisões em [SCOPE.md](./SCOPE.md).
> Stack: TypeScript strict · Vitest · OpenWiki (OKF v0.2) · OpenCode + Skills do Matt Pocock como processo de desenvolvimento.

## 1. Visão geral

```mermaid
flowchart TD
    subgraph Sim ["Playthrough (simulação do jogo)"]
        PR["playthrough-runner<br/>lê uma fita de eventos e publica"]
    end

    subgraph Broker ["EMQX 5 — podman compose (sem credenciais)"]
        B["MQTT broker<br/>tópicos game/# · QoS 1"]
    end

    EB["MqttEventBus = contrato EventBusService<br/>publish → ClientProxy.emit · subscribe ← @EventPattern('game/#')"]

    subgraph Consumers ["Consumidores"]
        PP["PlayerProfiler<br/>regras · determinístico"]
        PA["ProgressionAdvisor<br/>regras · determinístico"]
        WA["WorldAdvisor<br/>Python · LLM · processo separado"]
    end

    subgraph KB ["Base de conhecimento — camada única"]
        W["openwiki/ (OKF v0.2)<br/>frontmatter = dado · prosa = texto"]
        L["knowledge-loader<br/>frontmatter → um índice por jogo"]
    end

    subgraph Jogos ["domain/games/ — uma GameDefinition por jogo"]
        G["registro<br/>super-mario-world · sonic-the-hedgehog · mega-man-2"]
    end

    subgraph Out ["Saída"]
        UI["console-ui<br/>assina game/recommendations"]
    end

    PR --> EB
    EB -->|publish| B
    B -->|@EventPattern 'game/#'| EB
    EB -->|telemetria| PP
    EB -->|telemetria| PA
    EB -->|profile_changed| WA
    W --> L
    L -->|KnowledgeIndex do jogo| PA
    G -->|schema da wiki| L
    G -->|limiares| PP
    G -->|regras| PA
    G -->|recusa na entrada| EB
    W -->|openwiki_search / openwiki_read| WA
    PP -->|"publica game/profile_changed"| EB
    PA -->|"publica game/recommendations"| EB
    WA -->|"publica game/recommendations"| EB
    EB --> UI
```

Princípios:

- **Um só contrato de evento** governa os consumidores — a spec define o evento; o transporte é substituível sem tocar nas regras.
- **Determinismo onde importa**: profiler e progression advisor são agregação/regras (testáveis, instantâneos).
- **A wiki é a única fonte de conhecimento**: o frontmatter OKF alimenta o motor; a prosa alimenta a leitura rica. Não existe `graph.ts` paralelo (impossível haver drift entre as camadas).
- **O motor não conhece jogo nenhum**: o que muda de um jogo para outro está em uma `GameDefinition` (§2.0). O evento diz de qual jogo ele é no campo `game`.

## 2. Componentes do sistema

### 2.0 `domain/games` (a definição de cada jogo)

- **`GameDefinition`** (`src/domain/games/game-definition.ts`) reúne o que muda de jogo para jogo: `slug`, `title`, `startArea`, `telemetry` (tópicos aceitos e checagem do payload), `profiling` (limiares), `progression` (regras em ordem) e `wiki` (schema das páginas e, se o jogo declarar, integridade entre elas).
- **Registro** (`src/domain/games/registry.ts`): a lista `GAMES`. É o único arquivo fora das pastas dos jogos que cita algum. `gameOf` acha o jogo do evento (sem `game`, vale `super-mario-world`), `sessionKey` monta a chave `(game, sessionId)` e `rejectionReason` diz por que um evento é recusado.
- **Entrada do sistema**: a ponte MQTT e a leitura da fita usam `rejectionReason`. São recusados: jogo desconhecido, tópico que o jogo não produz e payload fora do formato. Na ponte, a recusa vira aviso no log; na fita, erro. A checagem não compara os ids com a wiki; para as fitas gravadas, `tests/fitas.test.ts` faz isso.
- **Entrega repetida**: o QoS 1 pode entregar a mesma mensagem duas vezes. A ponte descarta a repetição idêntica da última mensagem do tópico, na mesma sessão.
- `tests/motor-sem-jogo.test.ts` falha se um arquivo do motor citar um termo de qualquer jogo.
- A decisão e as alternativas descartadas estão na [ADR-0003](./docs/adr/0003-definicao-de-jogo.md).

### 2.1 `playthrough-runner` (a "fita" do jogo)

- Lê uma fita JSON (`src/game/fitas/<jogo>/<perfil>.json`) com `game`, `sessionId` e as entradas (`delayMs`, `topic` e `data`), e publica cada entrada no `EventBus` com o `ts` acumulado da sessão, respeitando `delayMs ÷ speed`. Cada publicação é drenada antes da próxima para preservar a ordem observável.
- Representa o "jogo rodando" — no mundo real, seria o componente que captura a telemetria da tela de jogo (fora de escopo).
- Fitas gravadas: `casual.json`, `completionist.json` e `speedrunner.json` para Super Mario World e para Sonic; só `casual.json` para Mega Man 2 (§6).

### 2.2 `event-bus` (a seam do sistema)

- **Contrato abstrato `EventBusService`**: `publish(event)` (o tópico é `event.type`), `subscribe(topic, handler)` e `drain(): Promise<void>`, tipados por evento. É o que os consumidores injetam.
- **`MqttEventBus`**: única implementação de runtime, resolvida por `EventBusModule` via `useClass`. `publish` usa `ClientProxy.emit` com `MqttRecordBuilder.setQoS(1)`; `deliver` entrega as mensagens recebidas pela ponte `@EventPattern("game/#", { qos: 1 })`; `drain` espera os acks e um curto silêncio (timeout 2s) antes do `app.close()`.
- **Double de teste**: `tests/helpers/event-bus-double.ts` implementa o mesmo contrato de forma síncrona. Não existe transporte in-memory no runtime — a CI roda sem broker.
- Detalhes e alternativas em [ADR-0001](./docs/adr/0001-mqtt-emqx.md).

### 2.3 `player-profiler` (determinístico)

- Assina a telemetria, guarda os eventos de cada `(game, sessionId)` e **publica `game/profile_changed`** na primeira inferência e quando o perfil muda. A primeira inferência sai no quinto evento.
- A ordem é do motor (`speedrunner`, `completionist`, `casual`; vale o primeiro que se confirmar). Os limiares são de cada jogo:

| Jogo | `speedrunner`: mediana de `durationMs` abaixo de | `completionist`: saídas alternativas **ou** coletas | O que é coleta |
|---|---|---|---|
| Super Mario World | 60 s | 2 ou 4 | `inventory_opened` com `reason: "collect"` |
| Sonic the Hedgehog | 45 s | 2 ou 2 | `item_collected` com `item: "chaos-emerald"` |
| Mega Man 2 | 120 s | nunca: o recorte não tem nenhuma das duas | |

- `speedrunner` também exige nenhuma saída alternativa. `casual` é o padrão, quando nenhum dos outros se confirma.

- A inferência é **agregação com regras declaradas** — o perfil não é decidido por LLM.

### 2.4 `progression-advisor` (determinístico)

- Assina telemetria + `game/profile_changed`, consulta o `KnowledgeIndex` do jogo do evento e publica em `game/recommendations`.
- O motor (`src/domain/progression/progression-engine.ts`) agrega o estado da sessão (área, fases concluídas, saídas alternativas, itens, chefe em confronto) e aplica as regras do jogo em ordem. Vale a primeira que responder. A mesma recomendação não é publicada duas vezes seguidas na sessão.
- O confronto com o chefe termina quando o jogador troca de área ou começa ou conclui uma fase. Um `boss_engaged` de fase já vencida é ignorado.
- Um jogo sem volta pode declarar `startsNewRun`, que diz quando o evento só pode ser de uma partida nova na mesma sessão. O Sonic usa isso para zerar as esmeraldas e as chances.
- As regras de cada jogo, na ordem de prioridade:

| Jogo | Regra | Quando responde |
|---|---|---|
| Super Mario World | `loop` | A saída normal de uma fase concluída volta para ela mesma: aponta a saída secreta (o *momento da demo*: Forest of Illusion, §6) |
| | `power-up` | No `boss_engaged`: sugere o power-up recomendado para castelos |
| | `objective` | O próximo castelo ainda não concluído |
| Sonic the Hedgehog | `boss` | No `boss_engaged`: a estratégia daquele chefe, para qualquer perfil |
| | `emeralds` | `completionist`: quantas esmeraldas faltam, quantas chances restam e qual a próxima; avisa quando a conta não fecha mais |
| | `hazard` | `casual`: o perigo da zona ao entrar, ou o do ato, quando ele tem um próprio |
| | `next-act` | O próximo ato; ao `speedrunner`, lembra que o anel gigante é desvio |
| Mega Man 2 | `boss` | No `boss_engaged`: a arma da fraqueza, se o jogador já a ganhou, e como lutar |
| | `stage-select` | Um chefe que perde para uma arma que o jogador já tem; sem nenhuma, um cuja arma da fraqueza não está ao alcance |

- No Sonic, depois de um `level_completed` com `exit: "giant-ring"`, a regra `emeralds` espera o próximo evento: o resultado da fase especial ainda não chegou.

### 2.5 `world-advisor` (agente Python, fora do caminho determinístico)

- Processo separado em `agents/world-advisor/`, conectado ao mesmo EMQX. Assina **somente** `game/profile_changed` — telemetria não dispara o agente.
- Retrieval da prosa da wiki via MCP stdio (`openwiki mcp --host opencode`): `openwiki_search` na wiki inteira, filtrada pelas páginas da pasta do jogo do evento, e `openwiki_read` de até `WORLD_ADVISOR_MAX_PAGES` páginas/seções.
- `AdviceModel` usa LangChain/`ChatOpenAI` sobre OpenRouter (`google/gemma-4-31b-it` por default) com structured output Pydantic (`message` + `wikiPage`) e prompt em pt-BR que cita o jogo. Precisa de `OPENROUTER_API_KEY`; as mudanças deste fork não foram testadas com um modelo real.
- Publica `game/recommendations` com `source: "world-advisor"`, `evidence.wikiPage` **exatamente igual** a uma página lida no retrieval e `events: ["game/profile_changed"]`. Página inventada, retrieval/LLM falhando ou perfil repetido na sessão (dedupe em memória por `(game, sessionId, profile)`) → **não publica** (falha fechada, no máximo um retry).
- As regras de `PlayerProfiler` e `ProgressionAdvisor` não conhecem LLM, MCP nem o agente: o contrato de eventos é a única interface entre eles.

### 2.6 `knowledge-loader` + `openwiki/` (a camada de conhecimento)

- **`openwiki/`**: a base de conhecimento dos **jogos**, no formato **OKF v0.2** (markdown com frontmatter estruturado + evidências), commitada no repo e **organizada por título do jogo** (`openwiki/<game-slug>/` — ex.: `super-mario-world/`). Hoje há `super-mario-world/`, `sonic-the-hedgehog/` e `mega-man-2/`. Jogo novo = pasta nova com o schema do jogo e uma `GameDefinition` (§2.0). Gerada/curada a partir de detonados (autoria com OpenCode + OpenWiki — offline, pré-gravação). **A wiki contém apenas conhecimento de jogo** — a documentação do projeto vive nos docs da raiz (`SCOPE.md`, `ARCHITECTURE.md`, `AGENTS.md`).
- Exemplo de página de nível:

```markdown
---
type: level
id: forest-of-illusion-4
name: Forest of Illusion 4
area: forest-of-illusion
kind: main
exits:
  - kind: normal
    goes-to: forest-of-illusion-3
  - kind: secret
    goes-to: forest-secret-area
    requirement: keyhole
prerequisites: [forest-of-illusion-2]
rewards: [dragon-coin]
boss: false
---
Atrás do bloco "!" há uma keyhole escondida...
```

- **`knowledge-loader`**: para cada jogo do registro, lê as páginas (frontmatter e bloco `yaml`), confere os campos pelo contrato `wiki` da definição e monta um **`KnowledgeIndex`** em memória (áreas, fases, power-ups, chefes e, em `extras`, os tipos que só aquele jogo tem). `npm run check:wiki` usa o mesmo contrato. É o que o `ProgressionAdvisor` consulta — determinístico e testável.
- **`INSTRUCTIONS.md`/schema da wiki** (regras do OpenWiki) é a **spec da base**: define os tipos de página (comuns: `area`, `level`, `power-up`, `boss`; do Mario: `switch-palace`; do Sonic: `collectible`, `special-stage`) e os campos obrigatórios. Cada jogo tem o seu `schema.md`. O corpo em prosa é a leitura rica do conteúdo.
- **`openwiki visualize`** gera o grafo interativo do mundo — material do slide.

### 2.7 `console-ui`

- Assina `game/recommendations` e imprime cada recomendação neste formato:

```text
[<ts>ms] [<source>] (perfil: <profile>)
  <message>
  evidência: <wikiPage>
```

### 2.8 Infra (MQTT)

- **`compose.yaml`**: `emqx/emqx:5`, somente a porta `1883:1883`, healthcheck via `emqx_ctl status`. Sem usuário, senha ou dashboard exposto; conexões anônimas.
- **`npm run broker:up` / `broker:down`**: sobem e derrubam o broker à parte. `npm run demo` sobe o broker sozinha, com Podman ou, se ele não existir, com Docker. Com `broker=externo`, usa um broker que já esteja em `127.0.0.1:1883`.
- **CI**: o job `demo` toca todas as fitas contra o EMQX real, com Podman e com Docker, e `scripts/conferir-demo.ts` compara o console com os snapshots das fitas.
- **`src/infrastructure/mqtt/mqtt-config.ts`**: `MQTT_URL` (padrão `mqtt://127.0.0.1:1883`, sobreponível por env), opções do microserviço (`subscribeOptions.qos = 1`, graceful shutdown).
- **`src/infrastructure/mqtt/broker.ts`**: espera o broker aceitar uma conexão MQTT, inicia o observador `mqttx sub -t 'game/#'` (devDependency `mqttx-cli`) e **só libera a publicação depois do `Subscribed to game/#`**; o CLI é lento para iniciar e sem essa sincronização a fita passaria antes da subscrição.
- **`npm start`**: microserviço MQTT puro (`NestFactory.createMicroservice`), sem adapter HTTP; exige broker já rodando.
- **Payload no broker**: envelope Nest `{ pattern, data: { type, game, sessionId, ts, data } }` — o consumidor vê apenas o envelope interno.

## 3. Estrutura de pastas (NestJS com camadas DDD)

```text
dio-spec-driven-development-hands-on/
├── package.json / tsconfig.json / vitest.config.ts / compose.yaml
├── AGENTS.md / CODING_STANDARDS.md / GLOSSARY.md / docs/adr/ / docs/agents/
├── docs/openwiki-setup.md           # guia de setup da base de conhecimento
├── knowledge/sources/               # digests das fontes (detonado, SM Wiki)
├── openwiki/                        # base de conhecimento dos jogos (OKF v0.2)
│   ├── INSTRUCTIONS.md              # brief: apenas conhecimento de jogo, multi-jogo
│   ├── quickstart.md                # índice dos jogos + retrieval
│   ├── sonic-the-hedgehog/          # mesma organização, com collectibles/ e special-stages/
│   ├── mega-man-2/                  # recorte de quatro fases
│   └── super-mario-world/           # um jogo por pasta (slug do título)
│       ├── schema.md                # tipos de página e campos do jogo
│       ├── world-map.md             # esqueleto curado + gating
│       ├── areas/ · levels/ · power-ups/ · bosses/ · switch-palaces/
│       └── index.md
├── .github/workflows/ci.yml         # CI: typecheck + test + check:wiki, agente Python e demo de cada jogo
└── src/
    ├── domain/                      # PURO, sem Nest — entidades e regras
    │   ├── events/                  # os 8 tópicos canônicos + envelope
    │   ├── games/                   # GameDefinition, registro e uma pasta por jogo
    │   ├── knowledge/               # KnowledgeIndex
    │   ├── profiler/                # regras de inferência de perfil (funções puras)
    │   └── progression/             # motor de progressão: estado da sessão + regras do jogo
    ├── application/                 # Nest services (orquestração)
    │   ├── event-bus/               # contrato abstrato + MqttEventBus + ponte @EventPattern
    │   ├── profiler/                # PlayerProfiler service
    │   └── advisor/                 # ProgressionAdvisor service
    ├── infrastructure/              # adapters
    │   ├── knowledge/               # loader OKF → KnowledgeIndex
    │   └── mqtt/                    # config do microserviço + lifecycle do broker/MQTTX
    ├── game/                        # playthrough-runner, opções da demo e fitas/<jogo>/
    └── presentation/                # console-ui
├── scripts/check-wiki.ts            # validador do schema da wiki (CI)
└── tests/                           # suíte (vitest) + helpers/ (double do EventBus)
```

## 4. Contratos

### 4.1 Eventos de telemetria (publicados em `game/telemetry/<tipo>`)

| Tipo | Payload (`data`) | Notas |
|---|---|---|
| `area_entered` | `{ area: string }` | o `id` de uma página em `openwiki/<jogo>/areas/` |
| `level_started` | `{ level: string }` | |
| `level_completed` | `{ level: string, exit: string, durationMs: number }` | saídas aceitas: Mario `normal`, `secret`, `keyhole`; Sonic `normal`, `giant-ring`; Mega Man 2 `normal`. `durationMs` alimenta o sinal de speedrunner |
| `inventory_opened` | `{ reason: "check" \| "collect" }` | só Mario |
| `item_collected` | `{ item: string }` | só Sonic; `chaos-emerald` conta como coleta |
| `boss_engaged` | `{ boss: string, level: string }` | |

Um tópico que o jogo não produz é recusado na entrada.

Envelope comum de todo evento: `{ type, game, sessionId, ts, data }`. `game` é opcional: sem ele, vale `super-mario-world`. Os eventos derivados levam o `game` do evento que os causou. No fio MQTT, `@nestjs/microservices` o transporta como `{ pattern: event.type, data: event }` (`ClientProxy.emit`); o adaptador Python do `WorldAdvisor` desembrulha esse envelope ao receber e o reconstrói ao publicar — é o que faz a ponte `@EventPattern("game/#")` entregar a recomendação ao console.

### 4.2 Eventos derivados

| Tópico | Publicado por | Payload |
|---|---|---|
| `game/profile_changed` | PlayerProfiler | `{ profile: "casual" \| "completionist" \| "speedrunner", confidence: number, signals: string[] }` |
| `game/recommendations` | ProgressionAdvisor | `{ source: "progression-advisor", profile, message: string, evidence: { wikiPage: string, events?: string[] } }` |
| `game/recommendations` | WorldAdvisor | `{ source: "world-advisor", profile, message: string (pt-BR), evidence: { wikiPage: string, events?: string[] } }` — `wikiPage` é a página lida via MCP |

### 4.3 Glossário (semilla para o `GLOSSARY.md` das skills)

- **Fita de playthrough**: sequência de eventos que simula uma sessão de jogo.
- **Telemetria de gameplay**: os eventos publicados pelo jogo no broker.
- **Gating**: o que trava o progresso. No Mario, um pré-requisito (Switch Palace, keyhole, boss derrotado); no Sonic, a oportunidade que acaba.
- **Secret exit / keyhole**: saída alternativa de uma fase (alimenta completionist e Star Road).
- **Switch Palace**: ativa blocos "!" que desbloqueiam caminhos.
- *Avoid*: "quest" (são fases e objetivos), "batalha" (boss_engaged), "grafo tipado" (a wiki é a única camada).

## 5. Mundo de Super Mario World (esqueleto curado)

> **Fontes**: detonado **PC do Paulo** (PT-BR, ingestão primária) + **Super Mario Wiki** (validação canônica do gating — página *Secret exit*). Escolha registrada no Ticket #2 da etapa 01.
>
> | Fonte | Uso | Link |
> |---|---|---|
> | PC do Paulo — Detonado Super Mario World (2024, PT-BR) | **Ingestão primária** (texto completo, secret exits e Star World) | <https://www.pcdopaulo.com/2024/09/detonado-super-nintendo-super-mario.html> |
> | Super Mario Wiki — *Secret exit* | **Validação canônica do gating** (as 24 saídas secretas) | <https://www.mariowiki.com/Secret_exit> |
> | Super Mario Wiki — *Super Mario World* | Validação por nível/área | <https://www.mariowiki.com/Super_Mario_World> |
> | YouTube — Todas as Saídas Secretas | Referência visual das rotas | <https://www.youtube.com/watch?v=KjhSUdv5Lwo> |

Estrutura real simplificada para a demo (~5 áreas principais + camada secreta). As evidências exatas de cada página vêm do detonado na autoria da wiki.

| Área | Conteúdo | Papel no gating |
|---|---|---|
| **Yoshi's Island** (hub) | Fases 1–4, Yoshi's House, **Iggy's Castle** | Tutorial; boss libera Donut Plains |
| **Donut Plains** | Fases 1–4, **Green Switch Palace**, Donut Secret 1 (keyhole → **Star Road**), **Ludwig's Castle** | Switch Palace desbloqueia blocos "!" nos mundos seguintes; boss libera Forest of Illusion |
| **Forest of Illusion** | Fases com **múltiplas saídas** (labirinto: sem a saída secreta certa, repete-se a área), **Blue Switch Palace**, **Roy's Castle** | O **momento da demo**: casual entra em loop na floresta |
| **Chocolate Island** | Fases, Chocolate Secret, **Wendy's Castle** | Boss libera o acesso ao Valley of Bowser |
| **Valley of Bowser** | Fases 1–4, **Larry's Castle** (final) | Fim do caminho principal |
| **Star Road → Special Zone** | Acesso só por **secret exits/keyholes**; 8 níveis especiais | Conteúdo do completionist; expansão do conhecimento |

Power-ups como "equipamento": **Cape Feather** (voo — ideal para castelos), **Fire Flower**, **Yoshi** — o ProgressionAdvisor sugere qual levar ao `boss_engaged`.

## 6. Sequências de demo (as fitas)

Super Mario World:

| Fita | Roteiro de eventos | Saída esperada no console |
|---|---|---|
| **casual.json** | Duas fases da Yoshi's Island e a Forest of Illusion 4 pela saída normal | Perfil `casual`; ao concluir a Forest of Illusion 4 pela saída normal, **loop**: ProgressionAdvisor detecta o gating e aponta a saída secreta |
| **completionist.json** | Três saídas alternativas e três coletas, até a Forest of Illusion 2 | Perfil `completionist`; próximo castelo |
| **speedrunner.json** | Três fases rápidas pela saída normal e o chefe do Ludwig's Castle | Perfil `speedrunner`; ProgressionAdvisor dá o próximo objetivo e o power-up do castelo |

Sonic the Hedgehog e Mega Man 2:

| Fita | Saída esperada no console |
|---|---|
| Sonic, **casual.json** | Perfil `casual`; próximo ato, estratégia do chefe e o perigo das zonas (lava, afogamento) |
| Sonic, **completionist.json** | Perfil `completionist`; a conta das esmeraldas e das chances, até o aviso de que o final bom saiu do alcance |
| Sonic, **speedrunner.json** | Perfil `speedrunner`; próximo ato, sem desvio pelo anel gigante |
| Mega Man 2, **casual.json** | Perfil `casual`; o próximo chefe, pela arma que o jogador já tem |

A saída completa de cada fita está registrada em `tests/__snapshots__/`.

`npm run demo -- jogo=sonic fita=completionist speed=5` sobe o EMQX, espera o MQTTX confirmar a subscrição, publica a fita no broker e imprime as recomendações no console enquanto os eventos aparecem no MQTTX. O jogo padrão é `super-mario-world` e a fita padrão é `casual`; `speed=<n>` acelera os delays. `jogo=` aceita o começo do slug, se só um jogo combinar; opção errada lista as que existem. Para ver as duas origens na mesma fita, inicie o `world-advisor` antes da demo (instruções em [`agents/world-advisor/README.md`](./agents/world-advisor/README.md)): o observador `mqttx sub -t 'game/#'` mostra `progression-advisor` e `world-advisor` publicando em `game/recommendations`.

## 7. Testes

- **Unitários por componente** com o double síncrono do contrato (`tests/helpers/event-bus-double.ts`) e fitas mínimas: profiler (sinais → perfil), progression (gating → recomendação), loader (frontmatter → índice; campo faltante = erro de schema da wiki), console (formatação com origem/evidência).
- **`MqttEventBus`**: ClientProxy falso verifica tópico, envelope, QoS 1, entrega local isolada e drenagem com ack.
- **Contrato de eventos**: schema/tipo compartilhado — quebrar o payload quebra o build. `npm test`, `npm run typecheck` e `npm run check:wiki` rodam sem broker.
- **Fitas**: cada fita roda na app Nest completa, com o double no lugar do broker, e a saída é comparada com o snapshot.
- **Motor sem jogo**: `tests/motor-sem-jogo.test.ts` (§2.0).
- **README**: `tests/docs.test.ts` confere que todo caminho citado existe e tem conteúdo.
- **Demo**: um job da CI roda a demo de cada jogo com EMQX real e falha se a recomendação esperada não aparecer.
- **`world-advisor`**: suíte Python (`uv run pytest`) com fakes de MCP, LLM e barramento — sem broker, chave de API ou servidor MCP; job separado na CI.
