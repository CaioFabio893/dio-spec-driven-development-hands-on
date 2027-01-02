import { GAME_TOPIC } from "../../events/game-events.js";
import { COMMON_ENTITIES, type GameDefinition } from "../game-definition.js";
import { completion, texts } from "../payload-checks.js";
import { sonicRules } from "./progression.js";
import { sonicWikiProblems } from "./wiki.js";

/** As saídas de um ato. O anel gigante leva à fase especial. */
export const SONIC_EXITS = ["normal", "giant-ring"] as const;

const START_AREA = "green-hill";
const FIRST_ACT = "green-hill-1";

/** Sonic the Hedgehog (1991), versão de Mega Drive. */
export const sonicTheHedgehog: GameDefinition = {
  slug: "sonic-the-hedgehog",
  title: "Sonic the Hedgehog",
  startArea: START_AREA,
  // Sem `inventory_opened`: o Sonic não tem inventário.
  telemetry: {
    [GAME_TOPIC.areaEntered]: texts("area"),
    [GAME_TOPIC.levelStarted]: texts("level"),
    [GAME_TOPIC.levelCompleted]: completion(SONIC_EXITS),
    [GAME_TOPIC.itemCollected]: texts("item"),
    [GAME_TOPIC.bossEngaged]: texts("boss", "level"),
  },
  profiling: {
    // Decisões da spec (issue 1, perguntas 8 e 9).
    speedMedianMs: 45_000,
    completionExits: 2,
    completionCollects: 2,
    isCollect: (event) =>
      event.type === GAME_TOPIC.itemCollected &&
      event.data.item === "chaos-emerald",
  },
  // O jogo não volta: reaparecer na primeira zona, ou recomeçar o primeiro ato
  // já vencido, é outra partida.
  startsNewRun: (state, event) =>
    (event.type === GAME_TOPIC.areaEntered &&
      event.data.area === START_AREA &&
      state.currentArea !== START_AREA) ||
    (event.type === GAME_TOPIC.levelStarted &&
      event.data.level === FIRST_ACT &&
      state.completedLevels.includes(FIRST_ACT)),
  progression: sonicRules,
  wiki: {
    entities: {
      ...COMMON_ENTITIES,
      bosses: {
        type: "boss",
        requiredFields: ["id", "name", "level", "strategy", "defeatedUnlocks"],
      },
      collectibles: {
        type: "collectible",
        requiredFields: ["id", "name", "total", "foundIn"],
      },
      "special-stages": {
        type: "special-stage",
        requiredFields: ["id", "name", "total", "requirement"],
      },
    },
    integrity: (index) => sonicWikiProblems(index, SONIC_EXITS),
  },
};
