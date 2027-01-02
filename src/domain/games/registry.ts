import {
  TELEMETRY_TOPICS,
  type GameEvent,
  type TelemetryTopic,
} from "../events/game-events.js";
import { type GameDefinition } from "./game-definition.js";
import { megaMan2 } from "./mega-man-2/index.js";
import { sonicTheHedgehog } from "./sonic-the-hedgehog/index.js";
import { superMarioWorld } from "./super-mario-world/index.js";

/** Os jogos que o copiloto atende. Jogo novo = uma linha aqui. */
export const GAMES: readonly GameDefinition[] = [
  superMarioWorld,
  sonicTheHedgehog,
  megaMan2,
];

/** O jogo dos eventos sem o campo `game`, anteriores ao suporte a vários. */
export const DEFAULT_GAME: GameDefinition = superMarioWorld;

export function findGame(slug: string): GameDefinition | undefined {
  return GAMES.find((game) => game.slug === slug);
}

export function gameOf(event: { game?: string }): GameDefinition | undefined {
  return event.game === undefined ? DEFAULT_GAME : findGame(event.game);
}

/** Sessões de jogos diferentes não se misturam, mesmo com o mesmo id. */
export function sessionKey(game: GameDefinition, sessionId: string): string {
  return JSON.stringify([game.slug, sessionId]);
}

/**
 * A checagem na entrada do sistema (ponte MQTT e fita): devolve o motivo da
 * recusa, ou `undefined` quando o evento pode seguir. Eventos derivados, que
 * o próprio sistema publica, só precisam ser de um jogo conhecido.
 */
export function rejectionReason(event: GameEvent): string | undefined {
  const game = gameOf(event);
  if (game === undefined) return `jogo desconhecido "${event.game}"`;
  if (!isTelemetryTopic(event.type)) return undefined;
  const check = game.telemetry[event.type];
  if (check === undefined) return `${game.title} não produz "${event.type}"`;
  const data: unknown = event.data;
  if (data === null || typeof data !== "object") return "payload ausente";
  return check(data as Record<string, unknown>);
}

export function isTelemetryTopic(topic: unknown): topic is TelemetryTopic {
  return (TELEMETRY_TOPICS as readonly unknown[]).includes(topic);
}
