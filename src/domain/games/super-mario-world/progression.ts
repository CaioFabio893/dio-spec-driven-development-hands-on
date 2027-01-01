import {
  areasInOrder,
  levelById,
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../../knowledge/knowledge-index.js";
import { type PlayerWorldState } from "../../progression/progression-engine.js";
import { type ProgressionRule } from "../game-definition.js";

/** O primeiro castelo, na ordem das áreas, que ainda não foi concluído. */
function nextCastle(
  index: KnowledgeIndex,
  state: PlayerWorldState,
): KnowledgeLevel | undefined {
  return areasInOrder(index)
    .map((area) =>
      index.levels.find(
        (level) =>
          level.area === area.id && level.boss && level.kind === "main",
      ),
    )
    .find(
      (castle) =>
        castle !== undefined && !state.completedLevels.includes(castle.id),
    );
}

/**
 * O gating: fase cuja saída normal aponta para si mesma (o loop da Forest of
 * Illusion). O progresso exige a saída secreta; quem já a usou saiu do loop.
 */
const loop: ProgressionRule = {
  id: "loop",
  evaluate(index, state) {
    for (const id of state.completedLevels) {
      if (state.alternateExits.includes(id)) continue;
      const exits = levelById(index, id)?.exits ?? [];
      const normal = exits.find((exit) => exit.kind === "normal");
      const secret = exits.find((exit) => exit.kind === "secret");
      if (normal?.goesTo !== id || secret === undefined) continue;
      return {
        message: `A saída normal de ${id} não progride — o caminho é a saída secreta, que leva a ${secret.goesTo}.`,
        page: `levels/${id}.md`,
      };
    }
    return undefined;
  },
};

/** O power-up recomendado para castelos, ao encarar o boss de um deles. */
const powerUp: ProgressionRule = {
  id: "power-up",
  evaluate(index, state) {
    if (state.bossEngaged === undefined) return undefined;
    const castle = levelById(index, state.bossEngaged.level);
    const item = index.powerUps.find((p) =>
      p.recommendedFor.includes("castelos"),
    );
    if (castle === undefined || item === undefined) return undefined;
    return {
      message: `Boss em ${castle.name}: leve o ${item.name} — ${item.effect}.`,
      page: `power-ups/${item.id}.md`,
    };
  },
};

const objective: ProgressionRule = {
  id: "objective",
  evaluate(index, state) {
    const castle = nextCastle(index, state);
    if (castle === undefined) return undefined;
    return {
      message: `Próximo objetivo: progredir na área ${castle.area} até o castelo ${castle.name}.`,
      page: `areas/${castle.area}.md`,
    };
  },
};

export const superMarioWorldRules: readonly ProgressionRule[] = [
  loop,
  powerUp,
  objective,
];
