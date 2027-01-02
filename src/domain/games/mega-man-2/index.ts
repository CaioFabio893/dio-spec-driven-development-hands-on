import { GAME_TOPIC } from "../../events/game-events.js";
import { type KnowledgeIndex } from "../../knowledge/knowledge-index.js";
import { COMMON_ENTITIES, type GameDefinition } from "../game-definition.js";
import { completion, texts } from "../payload-checks.js";
import { bossMismatches, brokenLinks } from "../wiki-integrity.js";
import { megaMan2Rules, weaknessOf } from "./progression.js";

const EXITS = ["normal"] as const;

/** Arma citada como prêmio ou fraqueza precisa ter página. */
function unknownWeapons(index: KnowledgeIndex): string[] {
  const weapons = new Set(index.powerUps.map((weapon) => weapon.id));
  const cited = [
    ...index.levels.flatMap((level) => level.rewards),
    ...index.bosses.flatMap(weaknessOf),
  ];
  return cited
    .filter((id) => !weapons.has(id))
    .map((id) => `arma "${id}" não tem página`);
}

/** Chefe com fraqueza no recorte precisa dizer como usar a arma. */
function missingTips(index: KnowledgeIndex): string[] {
  return index.bosses
    .filter((b) => weaknessOf(b).length > 0 && !b["weaknessTip"])
    .map((b) => `chefe ${b.id}: falta weakness-tip`);
}

/** Um recorte de Mega Man 2 (1988, NES): quatro das oito fases iniciais. */
export const megaMan2: GameDefinition = {
  slug: "mega-man-2",
  title: "Mega Man 2",
  startArea: "stage-select",
  telemetry: {
    [GAME_TOPIC.areaEntered]: texts("area"),
    [GAME_TOPIC.levelStarted]: texts("level"),
    [GAME_TOPIC.levelCompleted]: completion(EXITS),
    [GAME_TOPIC.bossEngaged]: texts("boss", "level"),
  },
  profiling: {
    speedMedianMs: 120_000,
    // O recorte não tem saída secreta nem coletável: ninguém é completionist.
    completionExits: Number.POSITIVE_INFINITY,
    completionCollects: Number.POSITIVE_INFINITY,
    isCollect: () => false,
  },
  progression: megaMan2Rules,
  wiki: {
    entities: {
      ...COMMON_ENTITIES,
      bosses: {
        type: "boss",
        requiredFields: ["id", "name", "level", "weakness", "strategy"],
      },
    },
    integrity: (index) => [
      ...brokenLinks(index, { exits: EXITS, terminals: ["stage-select"] }),
      ...bossMismatches(index),
      ...unknownWeapons(index),
      ...missingTips(index),
    ],
  },
};
