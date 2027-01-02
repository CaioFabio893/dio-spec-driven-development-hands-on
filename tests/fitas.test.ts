import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAMES } from "../src/domain/games/registry.js";
import { fitasDe, parseDemoOptions } from "../src/game/demo-options.js";
import { parseFita } from "../src/game/playthrough-runner.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

const todas = GAMES.flatMap((game) =>
  fitasDe(game.slug).map((fita) => ({ game, fita })),
);

describe("fitas gravadas", () => {
  it.each(todas.map(({ game, fita }) => [game.slug, fita] as const))(
    "%s/%s só cita o que a wiki conhece",
    (slug, nome) => {
      const fita = parseFita(
        readFileSync(`src/game/fitas/${slug}/${nome}.json`, "utf8"),
      );
      expect(fita.game.slug).toBe(slug);
      const index = loadKnowledge(slug);
      const ids = (paginas: ReadonlyArray<{ id: string }>) =>
        new Set(paginas.map((pagina) => pagina.id));
      const conhecidos: Record<string, Set<string>> = {
        area: ids(index.areas),
        level: ids(index.levels),
        boss: ids(index.bosses),
        item: ids([...index.powerUps, ...Object.values(index.extras).flat()]),
      };
      const estranhos = fita.timed.flatMap(({ event }) =>
        Object.entries(event.data)
          .filter(
            ([campo, valor]) =>
              campo in conhecidos && !conhecidos[campo]?.has(String(valor)),
          )
          .map(([campo, valor]) => `${campo}=${String(valor)}`),
      );
      expect(estranhos).toEqual([]);
    },
  );
});

describe("opções da demo", () => {
  it("sem opções, roda o jogo padrão com a fita casual", () => {
    const { game, fita, speed } = parseDemoOptions([]);
    expect([game.slug, fita, speed]).toEqual(["super-mario-world", "casual", 1]);
  });

  it("aceita o começo do nome do jogo, com ou sem --", () => {
    const { game, fita, speed } = parseDemoOptions([
      "jogo=sonic",
      "--fita=speedrunner",
      "speed=5",
    ]);
    expect([game.slug, fita, speed]).toEqual([
      "sonic-the-hedgehog",
      "speedrunner",
      5,
    ]);
  });

  it("só dispensa o container com broker=externo", () => {
    expect(parseDemoOptions([]).brokerExterno).toBe(false);
    expect(parseDemoOptions(["broker=externo"]).brokerExterno).toBe(true);
  });

  it.each([
    [["jogo=pong"], "sonic-the-hedgehog"],
    [["jogo=s"], "super-mario-world"],
    [["jogo=sonic", "fita=nada"], "casual, completionist, speedrunner"],
    [["speed=rápido"], "speed"],
    [["broker=docker"], "externo"],
    [["jogos=sonic"], "jogo="],
  ])("%j falha dizendo o que é aceito", (args, trecho) => {
    expect(() => parseDemoOptions(args)).toThrow(trecho);
  });
});
