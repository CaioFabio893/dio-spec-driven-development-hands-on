import { GAME_TOPIC } from "../../events/game-events.js";
import { COMMON_ENTITIES, type GameDefinition } from "../game-definition.js";
import { completion, oneOf, texts } from "../payload-checks.js";
import { superMarioWorldRules } from "./progression.js";

export const superMarioWorld: GameDefinition = {
  slug: "super-mario-world",
  title: "Super Mario World",
  startArea: "yoshis-island",
  telemetry: {
    [GAME_TOPIC.areaEntered]: texts("area"),
    [GAME_TOPIC.levelStarted]: texts("level"),
    [GAME_TOPIC.levelCompleted]: completion(["normal", "secret", "keyhole"]),
    [GAME_TOPIC.inventoryOpened]: oneOf("reason", ["check", "collect"]),
    [GAME_TOPIC.bossEngaged]: texts("boss", "level"),
  },
  profiling: {
    speedMedianMs: 60_000,
    completionExits: 2,
    completionCollects: 4,
    isCollect: (event) =>
      event.type === GAME_TOPIC.inventoryOpened &&
      event.data.reason === "collect",
  },
  progression: superMarioWorldRules,
  wiki: {
    entities: {
      ...COMMON_ENTITIES,
      bosses: {
        type: "boss",
        requiredFields: ["id", "name", "castle", "defeatedUnlocks"],
      },
      "switch-palaces": {
        type: "switch-palace",
        requiredFields: ["id", "name", "unlocks"],
      },
    },
  },
};
