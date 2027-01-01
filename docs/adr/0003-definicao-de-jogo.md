# ADR-0003 · Cada jogo é uma definição; o motor não conhece nenhum

**Estado:** aceito · **Spec:** issue 1 · **Ticket:** issue 3

## Contexto

O motor nasceu para Super Mario World e carregava o jogo dentro dele: as áreas eram um tipo fixo no contrato de eventos, o slug estava escrito nas evidências, a Star Road era uma exceção e as mensagens falavam de castelos. A wiki já era organizada por jogo; o código, não.

O segundo jogo, Sonic the Hedgehog, torna isso concreto. A regra mais valiosa do Mario (a saída normal que volta para a mesma fase) não existe no Sonic, e a mais valiosa do Sonic (as chances de pegar as Esmeraldas acabam) não existe no Mario.

## Decisão

Um contrato, `GameDefinition` (`src/domain/games/game-definition.ts`), reúne o que muda de jogo para jogo:

| Campo | Papel |
|---|---|
| `slug`, `title`, `startArea` | identidade e ponto de partida |
| `telemetry` | os tópicos que o jogo produz e a checagem de cada payload |
| `profiling` | os limiares dos perfis e o que conta como coleta |
| `progression` | lista ordenada de regras (strategy); vence a primeira que responder |
| `wiki` | o schema das páginas e a integridade entre elas |

O registro (`registry.ts`) é o único arquivo fora da pasta de um jogo que cita jogos. O evento diz de qual jogo é pelo campo `game` do envelope.

## Alternativas descartadas

- **Um serviço por jogo** (`SonicAdvisorService`): duplica assinatura, estado e publicação, que são iguais. É a cópia do motor que a spec proíbe.
- **Um motor só, com regras genéricas configuradas na wiki**: as regras dos jogos não têm a mesma forma. Viraria uma linguagem de regras dentro do YAML, mais difícil de testar que uma função pura.
- **O jogo no tópico** (`game/<slug>/telemetry/...`): mudaria o contrato MQTT, a ponte e o agente em Python para ganhar um filtro que ninguém usa hoje.
- **Um processo por jogo**: o barramento é compartilhado, então cada processo ainda teria de ler o `game` para ignorar o que não é seu.

## Consequências

- Jogo novo = pasta em `domain/games/`, pasta em `openwiki/` e uma linha no registro.
- `tests/motor-sem-jogo.test.ts` monta o vocabulário de cada jogo pela wiki e falha se o motor citar algum termo, até em comentário.
- `npm run check:wiki` usa o mesmo contrato do loader. Antes, o schema estava escrito em dois lugares.
- Evento sem `game` vale como Super Mario World. Jogo desconhecido é recusado na entrada, com aviso: recomendar sobre o jogo errado é pior que não recomendar.
- O custo: quem lê uma regra precisa olhar dois arquivos, o motor e a definição.
