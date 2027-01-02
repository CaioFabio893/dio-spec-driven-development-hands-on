import { Inject, Injectable } from "@nestjs/common";
import {
  GAME_TOPIC,
  TELEMETRY_TOPICS,
  type GameEvent,
} from "../../domain/events/game-events.js";
import { type GameDefinition } from "../../domain/games/game-definition.js";
import { gameOf, sessionKey } from "../../domain/games/registry.js";
import {
  KNOWLEDGE_CATALOG,
  type KnowledgeCatalog,
} from "../../domain/knowledge/knowledge-index.js";
import {
  advance,
  emptyWorldState,
  recommend,
  type PlayerWorldState,
} from "../../domain/progression/progression-engine.js";
import { EventBusService } from "../event-bus/event-bus.service.js";

/**
 * Assina a telemetria e o perfil, aplica as regras do jogo do evento sobre o
 * conhecimento daquele jogo e publica `game/recommendations` — no máximo uma
 * recomendação por gatilho, sem repetir a última da sessão.
 */
@Injectable()
export class ProgressionAdvisorService {
  private readonly states = new Map<string, PlayerWorldState>();
  private readonly lastMessage = new Map<string, string>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
    @Inject(KNOWLEDGE_CATALOG) private readonly catalog: KnowledgeCatalog,
  ) {
    for (const topic of TELEMETRY_TOPICS) {
      this.bus.subscribe(topic, (e) =>
        this.update(e, (state, game) => advance(game, state, e)),
      );
    }
    this.bus.subscribe(GAME_TOPIC.profileChanged, (e) =>
      this.update(e, (state) => ({ ...state, profile: e.data.profile })),
    );
  }

  private update(
    event: GameEvent,
    change: (
      state: PlayerWorldState,
      game: GameDefinition,
    ) => PlayerWorldState,
  ): void {
    const game = gameOf(event);
    if (game === undefined) return;
    const key = sessionKey(game, event.sessionId);
    const state = change(
      this.states.get(key) ?? emptyWorldState(game),
      game,
    );
    this.states.set(key, state);
    this.publishIfNew(game, key, state, event);
  }

  private publishIfNew(
    game: GameDefinition,
    key: string,
    state: PlayerWorldState,
    { sessionId, ts }: GameEvent,
  ): void {
    const index = this.catalog.get(game.slug);
    if (index === undefined) return;
    const recommendation = recommend(game, index, state);
    if (recommendation === undefined) return;
    const message = `${recommendation.profile}:${recommendation.message}`;
    if (this.lastMessage.get(key) === message) return;
    this.lastMessage.set(key, message);
    this.bus.publish({
      type: GAME_TOPIC.recommendations,
      game: game.slug,
      sessionId,
      ts,
      data: recommendation,
    });
  }
}
