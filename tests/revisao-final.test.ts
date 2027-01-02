import { afterEach, describe, expect, it, vi } from "vitest";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { MqttEventBridge } from "../src/application/event-bus/mqtt-event-bridge.js";
import { type MqttEventBus } from "../src/application/event-bus/mqtt-event-bus.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../src/domain/events/game-events.js";
import { type GameDefinition } from "../src/domain/games/game-definition.js";
import { megaMan2 } from "../src/domain/games/mega-man-2/index.js";
import { sonicTheHedgehog as sonic } from "../src/domain/games/sonic-the-hedgehog/index.js";
import { type KnowledgeIndex } from "../src/domain/knowledge/knowledge-index.js";
import { inferProfile } from "../src/domain/profiler/infer-profile.js";
import {
  advance,
  emptyWorldState,
  recommend,
} from "../src/domain/progression/progression-engine.js";
import { loadCatalog } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

const catalogo = loadCatalog();
let ts = 0;
const ev = (type: string, data: object, game?: string): GameEvent =>
  ({ type, ...(game && { game }), sessionId: "s1", ts: ++ts, data }) as GameEvent;
const zona = (area: string) => ev(GAME_TOPIC.areaEntered, { area });
const comecou = (level: string) => ev(GAME_TOPIC.levelStarted, { level });
const fim = (level: string, exit = "normal", durationMs = 90_000) =>
  ev(GAME_TOPIC.levelCompleted, { level, exit, durationMs });
const pegou = (item: string) => ev(GAME_TOPIC.itemCollected, { item });
const chefe = (boss: string, level: string) =>
  ev(GAME_TOPIC.bossEngaged, { boss, level });

function conselho(
  game: GameDefinition,
  profile: PlayerProfile,
  eventos: GameEvent[],
  index = catalogo.get(game.slug) as KnowledgeIndex,
): string | undefined {
  const state = eventos.reduce(
    (s, e) => advance(game, s, e),
    emptyWorldState(game, profile),
  );
  return recommend(game, index, state)?.message;
}

afterEach(() => vi.restoreAllMocks());

describe("Mega Man 2: dica sem a arma da fraqueza", () => {
  const armas = { "bubble-man": "Metal Blade", "heat-man": "Bubble Lead", "wood-man": "Atomic Fire" };
  it.each(Object.entries(armas))("%s não cita %s", (boss, arma) => {
    const dica = conselho(megaMan2, "casual", [chefe(boss, `${boss}-stage`)]);
    expect(dica).toContain("ainda não tem a arma");
    expect(dica).not.toContain(arma);
  });
});

describe("fim do confronto", () => {
  const luta = chefe("egg-wrecker", "green-hill-3");
  it.each([
    ["entra em outra zona", zona("marble")],
    ["começa outra fase", comecou("marble-1")],
    ["conclui outra fase", fim("marble-1")],
  ])("a dica do chefe some quando o jogador %s", (_, evento) => {
    expect(conselho(sonic, "casual", [luta])).toMatch(/^Chefe/);
    expect(conselho(sonic, "casual", [luta, evento])).not.toMatch(/^Chefe/);
  });

  it("aviso atrasado de um chefe já vencido é ignorado", () => {
    expect(conselho(sonic, "casual", [fim("green-hill-3"), luta])).not.toMatch(
      /^Chefe/,
    );
  });
});

describe("Sonic: onde o jogador está", () => {
  it("usa o ato iniciado quando falta o aviso de entrada na zona", () => {
    expect(conselho(sonic, "casual", [comecou("labyrinth-1")])).toMatch(
      /^Cuidado em Labyrinth Zone: afogamento/,
    );
    expect(
      conselho(sonic, "completionist", [comecou("labyrinth-1")]),
    ).toContain("restam 4 chances");
  });

  it("começar no meio da zona não volta para o primeiro ato", () => {
    expect(
      conselho(sonic, "casual", [zona("marble"), comecou("marble-2")]),
    ).toBe("Próximo ato: Marble Zone Ato 2.");
  });

  it.each([
    ["pela zona", zona("green-hill")],
    ["pelo primeiro ato", comecou("green-hill-1")],
  ])("partida nova %s zera esmeraldas e chances", (_, recomeco) => {
    const antes = [
      fim("green-hill-1", "giant-ring"),
      pegou("chaos-emerald"),
      zona("marble"),
    ];
    expect(conselho(sonic, "completionist", antes)).toContain("Faltam 5");
    expect(conselho(sonic, "completionist", [...antes, recomeco])).toContain(
      "Faltam 6 esmeraldas e restam 10 chances",
    );
  });

  it("com o final bom perdido, ainda diz o próximo ato", () => {
    expect(conselho(sonic, "completionist", [fim("star-light-3")])).toBe(
      "O final bom saiu do alcance nesta partida. Faltam 6 esmeraldas e restam 0 chances. Próximo ato: Scrap Brain Zone Ato 1.",
    );
  });

  it("o total de esmeraldas vem da wiki", () => {
    const index = structuredClone(catalogo.get(sonic.slug)) as KnowledgeIndex;
    const esmeralda = index.extras["collectible"]?.[0] as unknown as {
      total: number;
    };
    esmeralda.total = 7;
    expect(
      conselho(sonic, "completionist", [zona("green-hill")], index),
    ).toContain("Faltam 7 esmeraldas");
  });
});

describe("Sonic: limiares dos perfis", () => {
  const cinco = (ms: number) =>
    Array.from({ length: 5 }, () => fim("green-hill-1", "normal", ms));
  const perfil = (eventos: GameEvent[]) =>
    inferProfile(eventos, sonic.profiling)?.profile;

  it("speedrunner só abaixo de 45 s", () => {
    expect(perfil(cinco(44_999))).toBe("speedrunner");
    expect(perfil(cinco(45_000))).toBe("casual");
  });

  it("completionist a partir de duas esmeraldas ou dois anéis gigantes", () => {
    const base = cinco(90_000);
    const anel = (n: number) => fim(`marble-${n}`, "giant-ring");
    expect(perfil([...base, pegou("chaos-emerald")])).toBe("casual");
    expect(
      perfil([...base, pegou("chaos-emerald"), pegou("chaos-emerald")]),
    ).toBe("completionist");
    expect(perfil([...base, anel(1)])).toBe("casual");
    expect(perfil([...base, anel(1), anel(2)])).toBe("completionist");
    expect(perfil([...base, pegou("shield"), pegou("shield")])).toBe("casual");
  });
});

describe("entrada e sessões", () => {
  it("mensagem entregue duas vezes pelo broker conta uma vez", () => {
    const deliver = vi.fn();
    const ponte = new MqttEventBridge({ deliver } as unknown as MqttEventBus);
    const esmeralda = ev(
      GAME_TOPIC.itemCollected,
      { item: "chaos-emerald" },
      sonic.slug,
    );
    ponte.onGameEvent(esmeralda);
    ponte.onGameEvent(structuredClone(esmeralda));
    expect(deliver).toHaveBeenCalledOnce();
    ponte.onGameEvent({ ...esmeralda, ts: esmeralda.ts + 1 });
    ponte.onGameEvent({ ...esmeralda, sessionId: "s2" });
    expect(deliver).toHaveBeenCalledTimes(3);
  });

  it("o mesmo sessionId em dois jogos não mistura perfil nem progresso", () => {
    const bus = new EventBusDouble();
    new PlayerProfilerService(bus);
    new ProgressionAdvisorService(bus, catalogo);
    const perfis: string[] = [];
    const dicas: GameEvent<typeof GAME_TOPIC.recommendations>[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (e) =>
      perfis.push(`${e.game} ${e.data.profile}`),
    );
    bus.subscribe(GAME_TOPIC.recommendations, (e) => dicas.push(e));
    for (const n of [1, 2, 3]) {
      bus.publish({ ...comecou(`marble-${n}`), game: sonic.slug });
      bus.publish({ ...comecou("metal-man-stage"), game: megaMan2.slug });
    }
    // Seis eventos na sessão "s1", mas só três em cada jogo.
    expect(perfis).toEqual([]);
    for (const n of [1, 2]) {
      bus.publish({ ...fim(`spring-yard-${n}`, "normal", 30_000), game: sonic.slug });
    }
    expect(perfis).toEqual(["sonic-the-hedgehog speedrunner"]);
    expect(new Set(dicas.map((e) => e.game))).toEqual(
      new Set([sonic.slug, megaMan2.slug]),
    );
    for (const { game, data } of dicas) {
      expect(data.evidence.wikiPage).toContain(`openwiki/${game}/`);
    }
  });
});
