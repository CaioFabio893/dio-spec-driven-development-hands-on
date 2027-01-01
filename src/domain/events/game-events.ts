// Tipos canônicos do barramento — a linguagem do glossário vivendo no código.
// Comuns a todos os jogos: o que cada jogo aceita está em `domain/games/`.
// *Avoid* "quest" e "batalha" (são level e boss_engaged).

export const GAME_TOPIC = {
  areaEntered: "game/telemetry/area_entered",
  levelStarted: "game/telemetry/level_started",
  levelCompleted: "game/telemetry/level_completed",
  inventoryOpened: "game/telemetry/inventory_opened",
  itemCollected: "game/telemetry/item_collected",
  bossEngaged: "game/telemetry/boss_engaged",
  profileChanged: "game/profile_changed",
  recommendations: "game/recommendations",
} as const;

export type GameTopic = (typeof GAME_TOPIC)[keyof typeof GAME_TOPIC];

/** Os tópicos que o jogo publica; os outros são derivados pelo sistema. */
export const TELEMETRY_TOPICS = [
  GAME_TOPIC.areaEntered,
  GAME_TOPIC.levelStarted,
  GAME_TOPIC.levelCompleted,
  GAME_TOPIC.inventoryOpened,
  GAME_TOPIC.itemCollected,
  GAME_TOPIC.bossEngaged,
] as const;

export type TelemetryTopic = (typeof TELEMETRY_TOPICS)[number];

export type PlayerProfile = "casual" | "completionist" | "speedrunner";

export interface AreaEnteredData {
  area: string;
}

export interface LevelStartedData {
  level: string;
}

export interface LevelCompletedData {
  level: string;
  /** `normal` ou uma das saídas alternativas declaradas pelo jogo. */
  exit: string;
  durationMs: number;
}

export interface InventoryOpenedData {
  reason: "check" | "collect";
}

export interface ItemCollectedData {
  item: string;
}

export interface BossEngagedData {
  boss: string;
  level: string;
}

export interface ProfileChangedData {
  profile: PlayerProfile;
  confidence: number;
  signals: string[];
}

export interface RecommendationData {
  source: "progression-advisor" | "world-advisor";
  profile: PlayerProfile;
  message: string;
  evidence: { wikiPage: string; events?: string[] };
}

interface PayloadByTopic {
  [GAME_TOPIC.areaEntered]: AreaEnteredData;
  [GAME_TOPIC.levelStarted]: LevelStartedData;
  [GAME_TOPIC.levelCompleted]: LevelCompletedData;
  [GAME_TOPIC.inventoryOpened]: InventoryOpenedData;
  [GAME_TOPIC.itemCollected]: ItemCollectedData;
  [GAME_TOPIC.bossEngaged]: BossEngagedData;
  [GAME_TOPIC.profileChanged]: ProfileChangedData;
  [GAME_TOPIC.recommendations]: RecommendationData;
}

export type EventPayload<T extends GameTopic> = PayloadByTopic[T];

export type GameEvent<T extends GameTopic = GameTopic> = T extends GameTopic
  ? {
      type: T;
      /** O slug do jogo. Ausente nos produtores anteriores a vários jogos. */
      game?: string;
      sessionId: string;
      ts: number;
      data: EventPayload<T>;
    }
  : never;
