# CODING_STANDARDS

Regras aplicadas na **revisão** (não na implementação). Cada regra aqui é um julgamento que nenhum guardrail automático substitui — o resto é mecanismo e mora no CI (`.github/workflows/ci.yml`) e no `npm run check:wiki`.

## Conhecimento do jogo (wiki OpenWiki)

1. **Provenance obrigatória**: toda afirmação material de uma página da wiki leva Claim com evidência (`repo://...` ou `sources` do detonado/fonte). Dica ou fato sem fonte não entra.
2. **Fatos validados contra a fonte canônica**: no Mario, o gating e a progressão citam a Super Mario Wiki (página *Secret exit* e páginas por nível) — o detonado PC do Paulo é a fonte de ingestão, a SM Wiki é a régua. Nos outros jogos, a fonte e a validação estão no topo de cada digest em `knowledge/sources/`. Divergência = conferir antes de publicar.
3. **Vocabulário**: o domínio é o do jogo — *Avoid* "quest" e "batalha" (são `level`, `boss_engaged`), "grafo tipado" (a wiki é a única camada). Os nomes de perfis (`casual`, `completionist`, `speedrunner`) e eventos (`area_entered`, `level_started`, `level_completed`, `inventory_opened`, `item_collected`, `boss_engaged`) são canônicos e valem para todos os jogos; os termos de cada jogo estão no `GLOSSARY.md`.
4. **A wiki contém apenas conhecimento de jogo** — arquitetura, processo e decisões vivem em `SCOPE.md`, `ARCHITECTURE.md` e `AGENTS.md`.

## Esquema da wiki

5. **Todo nível de gating declara `exits` e `prerequisites` completos no frontmatter/bloco de dados** — o ProgressionAdvisor não "adivinha" caminho; o que não está declarado não é recomendado.
6. **Estado do jogo em páginas novas**: fases com saída alternativa entram com o dado estruturado (bloco `yaml`/frontmatter completo) e prosa — nunca só prosa.

## Código (a partir da etapa 02)

7. **Funções puras nos consumidores determinísticos** (`PlayerProfiler`, `ProgressionAdvisor`): sem estado global, sem I/O — a entrada sai do `EventBus`, o resultado volta como evento.
8. **Vocabulário do glossário vincula identificadores**: o `GLOSSARY.md` (criado pelo `/domain-modeling`) é o padrão de nomenclatura para código, teste e revisão.
9. **O motor não cita jogo**: nome, id ou exceção de um jogo ficam em `src/domain/games/<jogo>/`; fora dali, só o registro. `tests/motor-sem-jogo.test.ts` pega os termos que têm página na wiki; a revisão olha o resto, como uma regra que só faz sentido para um jogo.
10. **Regra de progressão é função pura**: recebe o índice e o estado, devolve a dica com a página que a fundamenta ou `undefined`. Números do jogo (totais, chances) vêm da wiki, não do código.
11. **`@Inject` explícito nos construtores Nest**: o vitest/esbuild não emite metadados de decorator — o DI por tipo falha silenciosamente nos testes; declare o token sempre que a dependência vier de outro módulo.
