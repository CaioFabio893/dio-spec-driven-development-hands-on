import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import {
  COMMON_ENTITIES,
  type GameDefinition,
  type WikiContract,
} from "../../domain/games/game-definition.js";
import { findGame, GAMES } from "../../domain/games/registry.js";
import {
  type KnowledgeArea,
  type KnowledgeCatalog,
  type KnowledgeEntity,
  type KnowledgeIndex,
  type KnowledgeLevel,
  type KnowledgePowerUp,
} from "../../domain/knowledge/knowledge-index.js";

export class KnowledgeLoaderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KnowledgeLoaderError";
  }
}

function toCamel(key: string): string {
  return key.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      out[toCamel(key)] = normalizeValue(item);
    }
    return out;
  }
  return value;
}

function normalizeObject(value: Record<string, unknown>): Record<string, unknown> {
  return normalizeValue(value) as Record<string, unknown>;
}

function schemaData(text: string, file: string): Record<string, unknown> {
  const fenced = text.match(/```yaml\n([\s\S]*?)\n```/);
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fenced && !frontmatter?.[1]) {
    throw new KnowledgeLoaderError(
      `${file}: bloco de dados (\`\`\`yaml) ausente`,
    );
  }
  try {
    const dados = (fenced?.[1] !== undefined ? parseYaml(fenced[1]) : {}) as Record<string, unknown>;
    const meta = (frontmatter?.[1] !== undefined ? parseYaml(frontmatter[1]) : {}) as Record<string, unknown>;
    if (dados === null || typeof dados !== "object" || Array.isArray(dados)) {
      throw new Error("o bloco de dados deve ser um mapa");
    }
    if (meta === null || typeof meta !== "object" || Array.isArray(meta)) {
      throw new Error("o frontmatter deve ser um mapa");
    }
    return { ...normalizeObject(meta), ...normalizeObject(dados) };
  } catch (error) {
    throw new KnowledgeLoaderError(
      `${file}: YAML inválido (${(error as Error).message})`,
    );
  }
}

function requireFields(
  data: Record<string, unknown>,
  required: readonly string[],
  file: string,
): void {
  for (const field of required) {
    const value = data[field];
    if (value === undefined || value === null || value === "") {
      throw new KnowledgeLoaderError(`${file}: campo obrigatório "${field}" ausente`);
    }
  }
}

/** Os tipos que o motor lê em campos próprios; os demais vão para `extras`. */
const CORE_TYPES: ReadonlySet<string> = new Set(
  Object.values(COMMON_ENTITIES).map((entity) => entity.type),
);

/**
 * Lê a wiki de um jogo pelo contrato dele. Falha no primeiro arquivo fora do
 * schema, com o caminho e o campo.
 */
export function loadKnowledge(
  gameSlug: string,
  root = "openwiki",
  contract: WikiContract = findGame(gameSlug)?.wiki ?? {
    entities: COMMON_ENTITIES,
  },
): KnowledgeIndex {
  const gameDir = join(root, gameSlug);
  if (!existsSync(gameDir)) {
    throw new KnowledgeLoaderError(`${gameDir}: base de conhecimento do jogo ausente`);
  }

  const byType: Record<string, KnowledgeEntity[]> = {};
  for (const [dir, { type: expectedType, requiredFields }] of Object.entries(
    contract.entities,
  )) {
    const entities: KnowledgeEntity[] = (byType[expectedType] = []);
    const dirPath = join(gameDir, dir);
    if (!existsSync(dirPath)) continue;
    const files = readdirSync(dirPath).filter(
      (f) => f.endsWith(".md") && f !== "index.md",
    );
    for (const file of files) {
      const path = join(dirPath, file);
      const data = schemaData(readFileSync(path, "utf8"), path);
      if (data["type"] !== expectedType) {
        throw new KnowledgeLoaderError(
          `${path}: "type" esperado "${expectedType}", recebido ${JSON.stringify(data["type"])}`,
        );
      }
      requireFields(data, requiredFields, path);
      entities.push(data as KnowledgeEntity);
    }
  }

  return {
    game: gameSlug,
    areas: (byType["area"] ?? []) as KnowledgeArea[],
    levels: (byType["level"] ?? []) as KnowledgeLevel[],
    powerUps: (byType["power-up"] ?? []) as KnowledgePowerUp[],
    bosses: byType["boss"] ?? [],
    extras: Object.fromEntries(
      Object.entries(byType).filter(([type]) => !CORE_TYPES.has(type)),
    ),
  };
}

/** A wiki de todos os jogos registrados, pelo slug. */
export function loadCatalog(
  games: readonly GameDefinition[] = GAMES,
  root = "openwiki",
): KnowledgeCatalog {
  return new Map(
    games.map((game) => [game.slug, loadKnowledge(game.slug, root, game.wiki)]),
  );
}
