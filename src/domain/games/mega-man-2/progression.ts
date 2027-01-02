import {
  type KnowledgeEntity,
  type KnowledgeIndex,
} from "../../knowledge/knowledge-index.js";
import { type PlayerWorldState } from "../../progression/progression-engine.js";
import { type ProgressionRule } from "../game-definition.js";

export function weaknessOf(boss: KnowledgeEntity): string[] {
  return boss["weakness"] as string[];
}

/** Não há inventário: as armas são os prêmios das fases já vencidas. */
function weaponsOwned(
  index: KnowledgeIndex,
  { completedLevels }: PlayerWorldState,
): Set<string> {
  return new Set(
    index.levels
      .filter((level) => completedLevels.includes(level.id))
      .flatMap((level) => level.rewards),
  );
}

function weaponName(index: KnowledgeIndex, id: string): string {
  return index.powerUps.find((weapon) => weapon.id === id)?.name ?? id;
}

/** No chefe: a fraqueza, se o jogador tem a arma; senão, como lutar sem ela. */
const boss: ProgressionRule = {
  id: "boss",
  evaluate(index, state) {
    const page = index.bosses.find((b) => b.id === state.bossEngaged?.boss);
    if (page === undefined) return undefined;
    const owned = weaponsOwned(index, state);
    const weapon = weaknessOf(page).find((id) => owned.has(id));
    const abertura =
      weapon === undefined
        ? "você ainda não tem a arma da fraqueza dele"
        : `use ${weaponName(index, weapon)}, a fraqueza dele`;
    return {
      message: `Chefe ${page.name}: ${abertura}. Dica: ${String(page[weapon === undefined ? "strategy" : "weaknessTip"])}.`,
      page: `bosses/${page.id}.md`,
    };
  },
};

/**
 * Na tela de seleção, a ordem é livre: sugere um chefe que já tem contra si
 * uma arma do jogador. Sem nenhuma, um cuja fraqueza não está ao alcance —
 * esperar por ela não adianta.
 */
const stageSelect: ProgressionRule = {
  id: "stage-select",
  evaluate(index, state) {
    const pending = index.bosses.filter(
      (b) => !state.completedLevels.includes(String(b["level"])),
    );
    const owned = weaponsOwned(index, state);
    for (const candidate of pending) {
      const weapon = weaknessOf(candidate).find((id) => owned.has(id));
      if (weapon !== undefined) {
        return {
          message: `Escolha ${candidate.name}: você tem ${weaponName(index, weapon)}, a fraqueza dele.`,
          page: `bosses/${candidate.id}.md`,
        };
      }
    }
    const reachable = new Set(
      index.levels
        .filter((level) => !state.completedLevels.includes(level.id))
        .flatMap((level) => level.rewards),
    );
    const opening = pending.find(
      (b) => !weaknessOf(b).some((id) => reachable.has(id)),
    );
    if (opening === undefined) return undefined;
    const reward = index.levels.find((level) => level.id === opening["level"])
      ?.rewards[0];
    const target = pending.find((b) => weaknessOf(b).includes(reward ?? ""));
    const motivo =
      target === undefined
        ? "nenhuma arma do caminho é a fraqueza dele, então não adianta esperar"
        : `a arma que ele dá, ${weaponName(index, reward ?? "")}, é a fraqueza de ${target.name}`;
    return {
      message: `Escolha ${opening.name}: ${motivo}.`,
      page: `bosses/${opening.id}.md`,
    };
  },
};

export const megaMan2Rules: readonly ProgressionRule[] = [boss, stageSelect];
