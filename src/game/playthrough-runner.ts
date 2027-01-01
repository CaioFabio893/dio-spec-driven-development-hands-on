import { type EventBusService } from "../application/event-bus/event-bus.service.js";
import { type GameEvent } from "../domain/events/game-events.js";
import { type GameDefinition } from "../domain/games/game-definition.js";
import {
  gameOf,
  isTelemetryTopic,
  rejectionReason,
} from "../domain/games/registry.js";

export interface TimedEvent {
  event: GameEvent;
  delayMs: number;
}

export interface Fita {
  game: GameDefinition;
  sessionId: string;
  timed: TimedEvent[];
}

/**
 * Valida a fita JSON e monta os eventos tipados — a fronteira entre o dado
 * (a fita gravada da sessão) e o sistema.
 */
export function parseFita(json: string): Fita {
  const raw = JSON.parse(json) as {
    game?: string;
    sessionId?: unknown;
    entries?: unknown;
  };
  if (typeof raw.sessionId !== "string" || raw.sessionId.length === 0) {
    throw new Error("fita: sessionId ausente");
  }
  if (!Array.isArray(raw.entries)) {
    throw new Error("fita: entries deve ser uma lista");
  }
  const game = gameOf(raw);
  if (game === undefined) {
    throw new Error(`fita: jogo desconhecido "${String(raw.game)}"`);
  }
  const timed: TimedEvent[] = raw.entries.map((entry, i) => {
    const record = entry as { topic?: unknown; data?: unknown };
    if (!isTelemetryTopic(record.topic)) {
      throw new Error(`fita: tópico desconhecido na entrada ${i}`);
    }
    const event = {
      type: record.topic,
      game: game.slug,
      sessionId: raw.sessionId as string,
      ts: 0,
      data: record.data ?? {},
    } as GameEvent;
    const motivo = rejectionReason(event);
    if (motivo !== undefined) {
      throw new Error(`fita: entrada ${i} (${record.topic}): ${motivo}`);
    }
    const { delayMs } = entry as { delayMs?: unknown };
    return { event, delayMs: typeof delayMs === "number" ? delayMs : 0 };
  });
  return { game, sessionId: raw.sessionId, timed };
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Publica os eventos da fita no barramento, respeitando o pacing
 * (`delayMs` ÷ speed entre eventos). O `ts` de cada evento é o tempo
 * acumulado da sessão — determinístico nos testes com `--speed 0`.
 * Cada publicação é drenada antes da próxima: o ack MQTT e a entrega aos
 * consumidores preservam a ordem observável da fita.
 */
export async function runPlaythrough(
  fita: Fita,
  bus: EventBusService,
  options: { speed?: number } = {},
): Promise<GameEvent[]> {
  const speed = options.speed ?? 1;
  const published: GameEvent[] = [];
  let elapsed = 0;
  for (const { event, delayMs } of fita.timed) {
    elapsed += delayMs;
    const wait = speed > 0 ? delayMs / speed : 0;
    if (wait > 0) await sleep(wait);
    const atual = { ...event, ts: elapsed };
    bus.publish(atual);
    await bus.drain();
    published.push(atual);
  }
  return published;
}
