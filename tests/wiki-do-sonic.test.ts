import { describe, expect, it } from "vitest";
import {
  emeraldTotal,
  giantRingLevels,
  sonicWikiProblems,
} from "../src/domain/games/sonic-the-hedgehog/wiki.js";
import { SONIC_EXITS } from "../src/domain/games/sonic-the-hedgehog/index.js";
import {
  areasInOrder,
  levelById,
  type KnowledgeIndex,
} from "../src/domain/knowledge/knowledge-index.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

describe("wiki de Sonic the Hedgehog (páginas reais)", () => {
  const index = loadKnowledge("sonic-the-hedgehog");

  it("traz o jogo inteiro: 7 zonas, 19 fases e 6 chefes", () => {
    expect(areasInOrder(index).map((area) => area.id)).toEqual([
      "green-hill",
      "marble",
      "spring-yard",
      "labyrinth",
      "star-light",
      "scrap-brain",
      "final",
    ]);
    expect(index.levels).toHaveLength(19);
    expect(index.bosses).toHaveLength(6);
  });

  it("dá dez chances para seis esmeraldas, nenhuma na Scrap Brain", () => {
    const chances = giantRingLevels(index);
    expect(emeraldTotal(index)).toBe(6);
    expect(chances).toHaveLength(10);
    expect(chances[0]).toBe("green-hill-1");
    expect(chances.at(-1)).toBe("star-light-2");
    expect(chances.some((id) => id.startsWith("scrap-brain"))).toBe(false);
  });

  it("vai do primeiro ato ao final do jogo pela saída normal, sem pular fase", () => {
    const caminho: string[] = [];
    let atual = "green-hill-1";
    while (atual !== "ending" && caminho.length <= index.levels.length) {
      caminho.push(atual);
      atual =
        levelById(index, atual)?.exits.find((e) => e.kind === "normal")
          ?.goesTo ?? "ending";
    }
    expect(caminho).toHaveLength(19);
    expect(caminho.at(-1)).toBe("final-zone");
  });

  it("acusa ligação quebrada e conta de esmeraldas impossível", () => {
    const quebrada: KnowledgeIndex = {
      ...index,
      levels: index.levels
        .filter((level) => level.id !== "marble-2")
        .map((level) => ({
          ...level,
          exits: level.exits.filter((exit) => exit.kind === "normal"),
        })),
    };
    const problemas = sonicWikiProblems(quebrada, SONIC_EXITS);
    expect(problemas).toContain('fase marble-1: destino "marble-2" não existe');
    expect(problemas).toContain("há menos anéis gigantes do que esmeraldas");
  });
});
