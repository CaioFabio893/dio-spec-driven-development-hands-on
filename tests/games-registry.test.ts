import { afterEach, describe, expect, it, vi } from "vitest";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { MqttEventBridge } from "../src/application/event-bus/mqtt-event-bridge.js";
import { type MqttEventBus } from "../src/application/event-bus/mqtt-event-bus.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import {
  DEFAULT_GAME,
  gameOf,
  GAMES,
  rejectionReason,
  sessionKey,
} from "../src/domain/games/registry.js";
import { loadCatalog } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

const entrou = (game?: string): GameEvent =>
  ({
    type: GAME_TOPIC.areaEntered,
    ...(game === undefined ? {} : { game }),
    sessionId: "s1",
    ts: 1,
    data: { area: DEFAULT_GAME.startArea },
  }) as GameEvent;

afterEach(() => vi.restoreAllMocks());

describe("registro de jogos", () => {
  it("trata evento sem `game` como Super Mario World", () => {
    expect(gameOf({})?.slug).toBe("super-mario-world");
    expect(rejectionReason(entrou())).toBeUndefined();
  });

  it("não tem slugs repetidos", () => {
    expect(new Set(GAMES.map((g) => g.slug)).size).toBe(GAMES.length);
  });

  it("recusa jogo desconhecido, tópico que o jogo não produz e payload errado", () => {
    expect(rejectionReason(entrou("pong"))).toContain("jogo desconhecido");
    expect(
      rejectionReason({
        type: GAME_TOPIC.itemCollected,
        sessionId: "s1",
        ts: 1,
        data: { item: "moeda" },
      }),
    ).toContain("não produz");
    expect(
      rejectionReason({
        type: GAME_TOPIC.levelCompleted,
        sessionId: "s1",
        ts: 1,
        data: { level: "yoshis-island-1", exit: "janela", durationMs: 1 },
      }),
    ).toContain("exit");
  });

  it("separa sessões com o mesmo id em jogos diferentes", () => {
    const outro = { ...DEFAULT_GAME, slug: "outro" };
    expect(sessionKey(DEFAULT_GAME, "s1")).not.toBe(sessionKey(outro, "s1"));
  });
});

describe("entrada do sistema", () => {
  it("a ponte recusa com aviso e não entrega aos assinantes", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const deliver = vi.fn();
    const ponte = new MqttEventBridge({ deliver } as unknown as MqttEventBus);

    ponte.onGameEvent(entrou("pong"));
    expect(deliver).not.toHaveBeenCalled();
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining("pong"));

    ponte.onGameEvent(entrou());
    expect(deliver).toHaveBeenCalledOnce();
  });

  it("os serviços não publicam nada para um jogo desconhecido", () => {
    const bus = new EventBusDouble();
    new PlayerProfilerService(bus);
    new ProgressionAdvisorService(bus, loadCatalog());
    const derivados: GameEvent[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (e) => derivados.push(e));
    bus.subscribe(GAME_TOPIC.recommendations, (e) => derivados.push(e));
    for (let i = 0; i < 6; i++) bus.publish(entrou("pong"));
    expect(derivados).toEqual([]);
    for (let i = 0; i < 6; i++) bus.publish(entrou());
    expect(derivados.map((e) => e.game)).toEqual([
      "super-mario-world",
      "super-mario-world",
    ]);
  });
});
