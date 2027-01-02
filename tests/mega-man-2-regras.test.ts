import { describe, expect, it } from "vitest";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import { megaMan2 } from "../src/domain/games/mega-man-2/index.js";
import {
  emptyWorldState,
  observeWorld,
  recommend,
} from "../src/domain/progression/progression-engine.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

const index = loadKnowledge("mega-man-2");
const ev = (type: string, data: object): GameEvent =>
  ({ type, game: megaMan2.slug, sessionId: "s1", ts: 1, data }) as GameEvent;
const venceu = (chefe: string) =>
  ev(GAME_TOPIC.levelCompleted, {
    level: `${chefe}-stage`,
    exit: "normal",
    durationMs: 200_000,
  });
const enfrenta = (chefe: string) =>
  ev(GAME_TOPIC.bossEngaged, { boss: chefe, level: `${chefe}-stage` });
const conselho = (...eventos: GameEvent[]) =>
  recommend(
    megaMan2,
    index,
    eventos.reduce(observeWorld, emptyWorldState(megaMan2)),
  )?.message;

describe("Mega Man 2: a ordem é do jogador", () => {
  it("segue a arma que o jogador tem, não uma ordem fixa", () => {
    expect(conselho(venceu("heat-man"))).toBe(
      "Escolha Wood Man: você tem Atomic Fire, a fraqueza dele.",
    );
    expect(conselho(venceu("bubble-man"))).toBe(
      "Escolha Heat Man: você tem Bubble Lead, a fraqueza dele.",
    );
  });

  it("no chefe, só manda usar a arma que o jogador já ganhou", () => {
    expect(conselho(enfrenta("wood-man"))).toContain("ainda não tem a arma");
    expect(conselho(venceu("heat-man"), enfrenta("wood-man"))).toContain(
      "use Atomic Fire",
    );
  });

  it("não promete vantagem quando não sobra chefe para a arma", () => {
    const resto = ["bubble-man", "heat-man", "wood-man"].map(venceu);
    expect(conselho(...resto)).toMatch(/^Escolha Metal Man: nenhuma arma/);
    expect(conselho(...resto, venceu("metal-man"))).toBeUndefined();
  });
});
