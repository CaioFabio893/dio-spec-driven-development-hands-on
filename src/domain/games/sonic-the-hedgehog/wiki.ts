import { type KnowledgeIndex } from "../../knowledge/knowledge-index.js";
import { bossMismatches, brokenLinks } from "../wiki-integrity.js";

export function emeraldTotal(index: KnowledgeIndex): number {
  const emerald = index.extras["collectible"]?.find(
    (page) => page.id === "chaos-emerald",
  );
  return Number(emerald?.["total"] ?? 0);
}

/** Os atos que oferecem o anel gigante, na ordem do jogo. */
export function giantRingLevels(index: KnowledgeIndex): string[] {
  const ordem = new Map(index.areas.map((area) => [area.id, area.order]));
  return index.levels
    .filter((level) => level.exits.some((exit) => exit.kind === "giant-ring"))
    .sort(
      (a, b) =>
        (ordem.get(a.area) ?? 0) - (ordem.get(b.area) ?? 0) ||
        a.id.localeCompare(b.id),
    )
    .map((level) => level.id);
}

export function sonicWikiProblems(
  index: KnowledgeIndex,
  exits: readonly string[],
): string[] {
  const problemas = [
    ...brokenLinks(index, { exits, terminals: ["ending"] }),
    ...bossMismatches(index),
  ];
  const total = emeraldTotal(index);
  if (!Number.isInteger(total) || total < 1) {
    problemas.push("chaos-emerald: `total` deve ser um número inteiro positivo");
  }
  if (giantRingLevels(index).length < total) {
    problemas.push("há menos anéis gigantes do que esmeraldas");
  }
  return problemas;
}
