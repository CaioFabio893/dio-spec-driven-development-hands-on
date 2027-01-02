import { describe, expect, it } from "vitest";
import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../src/domain/events/game-events.js";
import { sonicTheHedgehog as sonic } from "../src/domain/games/sonic-the-hedgehog/index.js";
import {
  emptyWorldState,
  observeWorld,
  recommend,
} from "../src/domain/progression/progression-engine.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

const index = loadKnowledge("sonic-the-hedgehog");
const ev = (type: string, data: object): GameEvent =>
  ({ type, game: sonic.slug, sessionId: "s1", ts: 1, data }) as GameEvent;
const zona = (area: string) => ev(GAME_TOPIC.areaEntered, { area });
const comecou = (level: string) => ev(GAME_TOPIC.levelStarted, { level });
const fim = (level: string, exit = "normal") =>
  ev(GAME_TOPIC.levelCompleted, { level, exit, durationMs: 90_000 });
const esmeralda = ev(GAME_TOPIC.itemCollected, { item: "chaos-emerald" });
const chefe = (boss: string, level: string) =>
  ev(GAME_TOPIC.bossEngaged, { boss, level });

const conselho = (profile: PlayerProfile, ...eventos: GameEvent[]) =>
  recommend(
    sonic,
    index,
    eventos.reduce(observeWorld, emptyWorldState(sonic, profile)),
  );

describe("completionist: a conta das esmeraldas", () => {
  it("começa com seis esmeraldas e dez chances", () => {
    expect(conselho("completionist", zona("green-hill"))?.message).toContain(
      "Faltam 6 esmeraldas e restam 10 chances",
    );
  });

  it("espera o resultado da fase especial antes de contar", () => {
    const entrou = [zona("green-hill"), fim("green-hill-1", "giant-ring")];
    expect(conselho("completionist", ...entrou)?.message).toBe(
      "Próximo ato: Green Hill Zone Ato 2.",
    );
    expect(conselho("completionist", ...entrou, esmeralda)?.message).toContain(
      "Faltam 5 esmeraldas e restam 9 chances",
    );
    // Falhou: o próximo evento chega sem esmeralda, e a chance foi gasta.
    expect(
      conselho("completionist", ...entrou, comecou("green-hill-2"))?.message,
    ).toContain("Faltam 6 esmeraldas e restam 9 chances");
  });

  it("avisa quando nenhuma chance pode falhar e quando a conta não fecha", () => {
    const ateSpringYard = [fim("marble-3"), zona("spring-yard")];
    expect(conselho("completionist", ...ateSpringYard)?.message).toContain(
      "Nenhuma chance pode falhar",
    );
    const perdeu = conselho("completionist", ...ateSpringYard, fim("spring-yard-1"));
    expect(perdeu?.message).toContain("saiu do alcance");
    expect(perdeu?.evidence.wikiPage).toBe(
      "openwiki/sonic-the-hedgehog/collectibles/chaos-emerald.md",
    );
  });

  it("para de falar de esmeraldas quando tem as seis", () => {
    const seis = Array.from({ length: 6 }, () => esmeralda);
    expect(conselho("completionist", zona("marble"), ...seis)?.message).toBe(
      "Próximo ato: Marble Zone Ato 1.",
    );
  });
});

describe("casual e speedrunner", () => {
  it("casual recebe o perigo ao entrar na zona", () => {
    expect(conselho("casual", zona("labyrinth"))?.message).toMatch(
      /^Cuidado em Labyrinth Zone: afogamento/,
    );
  });

  it("a mesma situação gera um conselho diferente para cada perfil", () => {
    const mensagens = (["casual", "completionist", "speedrunner"] as const).map(
      (perfil) => conselho(perfil, zona("marble"))?.message,
    );
    expect(new Set(mensagens).size).toBe(3);
  });

  it("speedrunner é avisado de que o anel gigante é desvio", () => {
    expect(conselho("speedrunner", fim("green-hill-3"))?.message).toContain(
      "fase especial é opcional",
    );
  });
});

describe("para qualquer perfil", () => {
  it.each(["casual", "completionist", "speedrunner"] as const)(
    "%s recebe a estratégia no chefe, e ela some depois da vitória",
    (perfil) => {
      const luta = [zona("star-light"), chefe("egg-spiker", "star-light-3")];
      expect(conselho(perfil, ...luta)?.message).toMatch(/^Chefe Egg Spiker/);
      expect(
        conselho(perfil, ...luta, fim("star-light-3"))?.message,
      ).not.toMatch(/Egg Spiker/);
    },
  );

  it("não recomenda nada depois do fim do jogo", () => {
    expect(conselho("casual", zona("final"), fim("final-zone"))).toBeUndefined();
  });
});
