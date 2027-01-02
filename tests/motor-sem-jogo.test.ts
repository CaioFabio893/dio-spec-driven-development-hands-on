import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GAMES } from "../src/domain/games/registry.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

const SRC = "src";

/** O motor é tudo em `src/` menos as definições e as fitas dos jogos. */
function arquivosDoMotor(): string[] {
  const pastasDeJogo = GAMES.map((game) => join("domain", "games", game.slug));
  return (readdirSync(SRC, { recursive: true }) as string[])
    .filter((file) => file.endsWith(".ts"))
    .filter((file) => file !== join("domain", "games", "registry.ts"))
    .filter((file) => !pastasDeJogo.some((pasta) => file.startsWith(pasta)));
}

/** Tudo que só existe por causa de um jogo: nomes, ids e tipos próprios. */
function vocabulario(slug: string, title: string): string[] {
  const index = loadKnowledge(slug);
  const paginas = [
    ...index.areas,
    ...index.levels,
    ...index.bosses,
    ...index.powerUps,
    ...Object.values(index.extras).flat(),
  ];
  return [
    slug,
    title,
    ...Object.keys(index.extras),
    ...index.levels
      .flatMap((level) => level.exits.map((exit) => exit.kind))
      .filter((kind) => kind !== "normal"),
    ...paginas.flatMap((pagina) => [pagina.id, pagina.name]),
  ];
}

describe("o motor não conhece nenhum jogo", () => {
  const motor = arquivosDoMotor().map((file) => ({
    file,
    texto: readFileSync(join(SRC, file), "utf8").toLowerCase(),
  }));

  it("olha para os arquivos certos", () => {
    const nomes = motor.map(({ file }) => file);
    expect(nomes).toContain(join("domain", "progression", "progression-engine.ts"));
    expect(nomes).toContain(join("domain", "profiler", "infer-profile.ts"));
    expect(nomes.some((nome) => nome.includes("super-mario"))).toBe(false);
  });

  it.each(GAMES.map(({ slug, title }) => [title, slug] as const))(
    "nenhum arquivo cita %s",
    (title, slug) => {
      const termos = vocabulario(slug, title).map((termo) => {
        const literal = termo
          .toLowerCase()
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return { termo, regex: new RegExp(`(?<![\\w-])${literal}(?![\\w-])`) };
      });
      const citacoes = motor.flatMap(({ file, texto }) =>
        termos
          .filter(({ regex }) => regex.test(texto))
          .map(({ termo }) => `${file}: ${termo}`),
      );
      expect(citacoes).toEqual([]);
    },
  );
});
