// A fronteira entre o motor e os jogos. O motor só conhece este contrato;
// cada jogo é uma `GameDefinition` em `domain/games/<slug>/`.

import { type GameEvent, type TelemetryTopic } from "../events/game-events.js";
import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";
import { type PlayerWorldState } from "../progression/progression-engine.js";

/** Devolve o problema do payload, ou `undefined` quando ele é válido. */
export type PayloadCheck = (
  data: Record<string, unknown>,
) => string | undefined;

/** Os limiares que mudam de jogo para jogo; a ordem de inferência é do motor. */
export interface ProfilingPolicy {
  /** Mediana de duração por fase abaixo da qual a sessão é rápida. */
  speedMedianMs: number;
  /** Saídas alternativas que já indicam um completionist. */
  completionExits: number;
  /** Coletas que já indicam um completionist. */
  completionCollects: number;
  /** O que este jogo considera uma coleta. */
  isCollect(event: GameEvent): boolean;
}

export interface EntityContract {
  type: string;
  /** Em camelCase, como ficam depois do loader. */
  requiredFields: readonly string[];
}

export interface WikiContract {
  /** Pasta dentro de `openwiki/<slug>/` → contrato das páginas dela. */
  entities: Readonly<Record<string, EntityContract>>;
  /** Checagem entre páginas: cada item devolvido é um problema. */
  integrity?(index: KnowledgeIndex): string[];
}

export interface Advice {
  message: string;
  /** A página que fundamenta a dica, relativa à pasta do jogo. */
  page: string;
}

/**
 * Uma strategy de progressão: função pura do conhecimento e do estado.
 * `undefined` passa a vez para a próxima regra da lista.
 */
export interface ProgressionRule {
  id: string;
  evaluate(index: KnowledgeIndex, state: PlayerWorldState): Advice | undefined;
}

export interface GameDefinition {
  /** Igual à pasta em `openwiki/` e ao campo `game` do evento. */
  slug: string;
  title: string;
  startArea: string;
  /** Só os tópicos que o jogo produz; os demais são recusados. */
  telemetry: Readonly<Partial<Record<TelemetryTopic, PayloadCheck>>>;
  profiling: ProfilingPolicy;
  /**
   * Em jogos sem volta, diz quando o evento só pode ser de uma partida nova
   * na mesma sessão. Sem esta função, o progresso nunca é zerado.
   */
  startsNewRun?(state: PlayerWorldState, event: GameEvent): boolean;
  /** A ordem é a prioridade: vence a primeira que responder. */
  progression: readonly ProgressionRule[];
  wiki: WikiContract;
}

/** O schema mínimo que o motor consulta; cada jogo estende o seu. */
export const COMMON_ENTITIES: WikiContract["entities"] = {
  areas: {
    type: "area",
    requiredFields: ["id", "name", "order", "unlocks"],
  },
  levels: {
    type: "level",
    requiredFields: [
      "id",
      "name",
      "area",
      "kind",
      "exits",
      "prerequisites",
      "rewards",
      "boss",
    ],
  },
  "power-ups": {
    type: "power-up",
    requiredFields: ["id", "name", "effect", "recommendedFor"],
  },
  bosses: { type: "boss", requiredFields: ["id", "name"] },
};
