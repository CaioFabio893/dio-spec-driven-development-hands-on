// O token de DI do catálogo: o índice de cada jogo, pelo slug.
export const KNOWLEDGE_CATALOG = Symbol("KnowledgeCatalog");
export type KnowledgeCatalog = ReadonlyMap<string, KnowledgeIndex>;

// O índice em memória do mundo — o que o motor de regras consulta.
// Imutável e consultado sem I/O: as regras de progressão são puras sobre ele.

/** Toda página tem id e nome; o resto é do schema de cada jogo. */
export interface KnowledgeEntity {
  id: string;
  name: string;
  [field: string]: unknown;
}

export interface KnowledgeArea extends KnowledgeEntity {
  order: number;
  unlocks: string[];
}

export interface KnowledgeExit {
  kind: string;
  goesTo: string;
  requirement?: string;
}

export interface KnowledgeLevel extends KnowledgeEntity {
  area: string;
  kind: "main" | "side";
  exits: KnowledgeExit[];
  prerequisites: string[];
  rewards: string[];
  boss: boolean;
}

export interface KnowledgePowerUp extends KnowledgeEntity {
  effect: string;
  recommendedFor: string[];
}

export interface KnowledgeIndex {
  game: string;
  areas: KnowledgeArea[];
  levels: KnowledgeLevel[];
  powerUps: KnowledgePowerUp[];
  bosses: KnowledgeEntity[];
  /** Os tipos de página que só existem neste jogo, pelo `type`. */
  extras: Record<string, KnowledgeEntity[]>;
}

export function levelsByArea(
  index: KnowledgeIndex,
  area: string,
): KnowledgeLevel[] {
  return index.levels.filter((level) => level.area === area);
}

export function levelById(
  index: KnowledgeIndex,
  id: string,
): KnowledgeLevel | undefined {
  return index.levels.find((level) => level.id === id);
}

export function areasInOrder(index: KnowledgeIndex): KnowledgeArea[] {
  return [...index.areas].sort((a, b) => a.order - b.order);
}
