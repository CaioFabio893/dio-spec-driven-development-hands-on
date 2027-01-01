import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { beforeEach, describe, expect, it } from "vitest";
import { EventBusService } from "../src/application/event-bus/event-bus.service.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import {
  emptyWorldState,
  observeWorld,
  recommend,
  type PlayerWorldState,
} from "../src/domain/progression/progression-engine.js";
import { superMarioWorld } from "../src/domain/games/super-mario-world/index.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

describe("perfil: cada evento conta uma vez (ciclo de vida real do Nest)", () => {
  it("não infere com 4 eventos, mesmo depois do init do módulo", async () => {
    const bus = new EventBusDouble();
    const moduleRef = await Test.createTestingModule({
      providers: [
        PlayerProfilerService,
        { provide: EventBusService, useValue: bus },
      ],
    }).compile();
    await moduleRef.init();
    const perfis: GameEvent[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (e) => perfis.push(e));

    const entrar = (ts: number): void =>
      bus.publish({
        type: GAME_TOPIC.areaEntered,
        sessionId: "s1",
        ts,
        data: { area: "yoshis-island" },
      });
    for (let ts = 0; ts < 4; ts++) entrar(ts);
    expect(perfis).toHaveLength(0);
    entrar(4);
    expect(perfis).toHaveLength(1);
    await moduleRef.close();
  });
});

describe("progressão: a dica acompanha o que o jogador já fez", () => {
  const index = loadKnowledge("super-mario-world");
  let state: PlayerWorldState;

  const concluir = (level: string, exit: string): void => {
    state = observeWorld(state, {
      type: GAME_TOPIC.levelCompleted,
      sessionId: "s1",
      ts: 1,
      data: { level, exit, durationMs: 90_000 },
    });
  };
  const dica = (): string =>
    recommend(superMarioWorld, index, state)?.message ?? "";

  beforeEach(() => {
    state = emptyWorldState(superMarioWorld);
  });

  it("avança o objetivo quando o castelo é concluído", () => {
    expect(dica()).toContain("Iggy's Castle");
    concluir("iggys-castle", "normal");
    expect(dica()).toContain("Ludwig's Castle");
  });

  it("para de avisar do loop depois que a saída secreta foi usada", () => {
    concluir("forest-of-illusion-4", "normal");
    expect(dica()).toContain("não progride");
    concluir("forest-of-illusion-4", "secret");
    expect(dica()).not.toContain("não progride");
  });

  it("para de dar a dica do chefe depois que o castelo foi concluído", () => {
    state = observeWorld(state, {
      type: GAME_TOPIC.bossEngaged,
      sessionId: "s1",
      ts: 1,
      data: { boss: "iggy", level: "iggys-castle" },
    });
    expect(dica()).toContain("Cape Feather");
    concluir("iggys-castle", "normal");
    expect(dica()).not.toContain("Cape Feather");
  });
});
