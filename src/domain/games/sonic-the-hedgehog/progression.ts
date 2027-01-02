import { levelById } from "../../knowledge/knowledge-index.js";
import { type ProgressionRule } from "../game-definition.js";

/** O próximo ato: a saída normal do último concluído, ou o começo do jogo. */
const nextAct: ProgressionRule = {
  id: "next-act",
  evaluate(index, state) {
    const last = state.completedLevels.at(-1);
    const nextId =
      last === undefined
        ? index.levels.find((level) => level.prerequisites.length === 0)?.id
        : levelById(index, last)?.exits.find((exit) => exit.kind === "normal")
            ?.goesTo;
    const next = nextId === undefined ? undefined : levelById(index, nextId);
    if (next === undefined) return undefined;
    return {
      message: `Próximo objetivo: ${next.name}.`,
      page: `levels/${next.id}.md`,
    };
  },
};

export const sonicRules: readonly ProgressionRule[] = [nextAct];
