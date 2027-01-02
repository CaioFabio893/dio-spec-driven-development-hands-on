import {
  levelById,
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../../knowledge/knowledge-index.js";
import { bossMismatches, brokenLinks } from "../wiki-integrity.js";

export function emeraldTotal(index: KnowledgeIndex): number {
  const emerald = index.extras["collectible"]?.find(
    (page) => page.id === "chaos-emerald",
  );
  return Number(emerald?.["total"] ?? 0);
}

/** Os atos na ordem do jogo, seguindo a saída normal desde o primeiro. */
export function actsInOrder(index: KnowledgeIndex): KnowledgeLevel[] {
  const acts: KnowledgeLevel[] = [];
  let act = index.levels.find((level) => level.prerequisites.length === 0);
  while (act !== undefined && !acts.includes(act)) {
    acts.push(act);
    const next = act.exits.find((exit) => exit.kind === "normal")?.goesTo;
    act = next === undefined ? undefined : levelById(index, next);
  }
  return acts;
}

export function hasGiantRing(act: KnowledgeLevel): boolean {
  return act.exits.some((exit) => exit.kind === "giant-ring");
}

export function sonicWikiProblems(
  index: KnowledgeIndex,
  exits: readonly string[],
): string[] {
  const problemas = [
    ...brokenLinks(index, { exits, terminals: ["ending"] }),
    ...bossMismatches(index),
  ];
  if (actsInOrder(index).length !== index.levels.length) {
    problemas.push("a saída normal não passa por todos os atos");
  }
  const total = emeraldTotal(index);
  if (!Number.isInteger(total) || total < 1) {
    problemas.push("chaos-emerald: `total` deve ser um número inteiro positivo");
  }
  if (index.levels.filter(hasGiantRing).length < total) {
    problemas.push("há menos anéis gigantes do que esmeraldas");
  }
  return problemas;
}
