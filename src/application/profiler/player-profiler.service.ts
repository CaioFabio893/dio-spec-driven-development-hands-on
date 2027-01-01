import { Inject, Injectable } from "@nestjs/common";
import {
  GAME_TOPIC,
  TELEMETRY_TOPICS,
  type GameEvent,
  type PlayerProfile,
} from "../../domain/events/game-events.js";
import { gameOf, sessionKey } from "../../domain/games/registry.js";
import { EventBusService } from "../event-bus/event-bus.service.js";
import {
  inferProfile,
  observe,
  type ProfileResult,
} from "../../domain/profiler/infer-profile.js";

interface ProfileSnapshot {
  profile: PlayerProfile;
  confidence: number;
  signals: string[];
}

/**
 * Assina a telemetria no construtor, agrega os sinais da sessão e publica
 * `game/profile_changed` — na primeira inferência (após o bootstrap) e em
 * mudanças. As regras de inferência são puras (`domain/profiler`) e os
 * limiares vêm do jogo do evento.
 */
@Injectable()
export class PlayerProfilerService {
  private readonly sessions = new Map<string, GameEvent[]>();
  private readonly inferred = new Map<string, ProfileSnapshot>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
  ) {
    for (const topic of TELEMETRY_TOPICS) {
      this.bus.subscribe(topic, (e) => this.onTelemetry(e));
    }
  }

  private onTelemetry(event: GameEvent): void {
    const game = gameOf(event);
    if (game === undefined) return;
    const key = sessionKey(game, event.sessionId);
    const next = observe(this.sessions.get(key) ?? [], event);
    this.sessions.set(key, next);

    const result: ProfileResult | undefined = inferProfile(
      next,
      game.profiling,
    );
    if (!result) return;

    const previous = this.inferred.get(key);
    if (previous?.profile === result.profile) return;

    const snapshot: ProfileSnapshot = {
      profile: result.profile,
      confidence: result.confidence,
      signals: result.signals,
    };
    this.inferred.set(key, snapshot);
    this.bus.publish({
      type: GAME_TOPIC.profileChanged,
      game: game.slug,
      sessionId: event.sessionId,
      ts: event.ts,
      data: snapshot,
    });
  }
}
