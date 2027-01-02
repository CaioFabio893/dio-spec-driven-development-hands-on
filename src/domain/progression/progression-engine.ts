// O motor de progressão: agrega o estado da sessão e aplica, em ordem, as
// regras que o jogo declarou. Não conhece nenhum jogo.

import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../events/game-events.js";
import { type GameDefinition } from "../games/game-definition.js";
import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";

export type AdvisorSource = "progression-advisor";

/** O progresso da sessão, agregado da telemetria. */
export interface PlayerWorldState {
  profile: PlayerProfile;
  currentArea: string;
  /** A última fase iniciada desde que o jogador entrou na área. */
  currentLevel?: string;
  completedLevels: readonly string[];
  /** Fases concluídas ao menos uma vez por uma saída que não é a normal. */
  alternateExits: readonly string[];
  /** Quantas vezes cada item foi coletado. */
  items: Readonly<Record<string, number>>;
  bossEngaged?: { boss: string; level: string };
  lastEvent?: GameEvent;
}

export interface ProgressionRecommendation {
  source: AdvisorSource;
  profile: PlayerProfile;
  message: string;
  evidence: { wikiPage: string };
}

export function emptyWorldState(
  game: GameDefinition,
  profile: PlayerProfile = "casual",
): PlayerWorldState {
  return {
    profile,
    currentArea: game.startArea,
    completedLevels: [],
    alternateExits: [],
    items: {},
  };
}

function including(list: readonly string[], value: string): readonly string[] {
  return list.includes(value) ? list : [...list, value];
}

const LEAVES_BOSS: ReadonlySet<string> = new Set([
  GAME_TOPIC.areaEntered,
  GAME_TOPIC.levelStarted,
  GAME_TOPIC.levelCompleted,
]);

/** Agrega o evento. Uma partida nova zera o progresso e mantém o perfil. */
export function advance(
  game: GameDefinition,
  state: PlayerWorldState,
  event: GameEvent,
): PlayerWorldState {
  const base = game.startsNewRun?.(state, event)
    ? emptyWorldState(game, state.profile)
    : state;
  return observeWorld(base, event);
}

export function observeWorld(
  state: PlayerWorldState,
  event: GameEvent,
): PlayerWorldState {
  const next: PlayerWorldState = { ...state, lastEvent: event };
  // Trocar de área, começar ou concluir uma fase tira o jogador do confronto.
  if (LEAVES_BOSS.has(event.type)) delete next.bossEngaged;
  switch (event.type) {
    case GAME_TOPIC.areaEntered:
      next.currentArea = event.data.area;
      delete next.currentLevel;
      break;
    case GAME_TOPIC.levelStarted:
      next.currentLevel = event.data.level;
      break;
    case GAME_TOPIC.levelCompleted: {
      const { level, exit } = event.data;
      next.completedLevels = including(state.completedLevels, level);
      if (exit !== "normal") {
        next.alternateExits = including(state.alternateExits, level);
      }
      break;
    }
    case GAME_TOPIC.itemCollected: {
      const { item } = event.data;
      next.items = { ...state.items, [item]: (state.items[item] ?? 0) + 1 };
      break;
    }
    case GAME_TOPIC.bossEngaged:
      // Aviso atrasado de uma fase já vencida não reabre o confronto.
      if (!state.completedLevels.includes(event.data.level)) {
        next.bossEngaged = { boss: event.data.boss, level: event.data.level };
      }
      break;
  }
  return next;
}

/** A primeira regra do jogo que responder vira a recomendação. */
export function recommend(
  game: GameDefinition,
  index: KnowledgeIndex,
  state: PlayerWorldState,
): ProgressionRecommendation | undefined {
  for (const rule of game.progression) {
    const advice = rule.evaluate(index, state);
    if (advice === undefined) continue;
    return {
      source: "progression-advisor",
      profile: state.profile,
      message: advice.message,
      evidence: { wikiPage: `openwiki/${game.slug}/${advice.page}` },
    };
  }
  return undefined;
}
