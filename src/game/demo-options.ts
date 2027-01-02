import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { type GameDefinition } from "../domain/games/game-definition.js";
import { DEFAULT_GAME, GAMES } from "../domain/games/registry.js";

const FITAS_DIR = fileURLToPath(new URL("./fitas", import.meta.url));

export interface DemoOptions {
  game: GameDefinition;
  fita: string;
  fitaPath: string;
  speed: number;
  /** `broker=externo`: usa o broker que já está no ar, sem subir container. */
  brokerExterno: boolean;
}

/** As fitas gravadas de um jogo, pelo nome do arquivo. */
export function fitasDe(slug: string): string[] {
  const dir = join(FITAS_DIR, slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .sort();
}

/**
 * Lê `jogo=`, `fita=`, `speed=` e `broker=` (com ou sem `--`). O jogo aceita o slug ou o
 * começo dele, se só um jogo combinar. Opção errada lista as que existem.
 */
export function parseDemoOptions(args: readonly string[]): DemoOptions {
  const values = new Map<string, string>();
  for (const arg of args) {
    const [, key, value] = /^(?:--)?([a-z]+)=(.*)$/.exec(arg) ?? [];
    if (key === undefined || !["jogo", "fita", "speed", "broker"].includes(key)) {
      throw new Error(
        `opção "${arg}" desconhecida. Use jogo=, fita=, speed= e broker=`,
      );
    }
    values.set(key, value ?? "");
  }

  const jogo = values.get("jogo") ?? DEFAULT_GAME.slug;
  const exact = GAMES.find((game) => game.slug === jogo);
  const matches = jogo === "" ? [] : GAMES.filter((g) => g.slug.startsWith(jogo));
  const game = exact ?? (matches.length === 1 ? matches[0] : undefined);
  if (game === undefined) {
    throw new Error(
      `jogo "${jogo}" não encontrado. Opções: ${GAMES.map((g) => g.slug).join(", ")}`,
    );
  }

  const fitas = fitasDe(game.slug);
  const fita =
    values.get("fita") ?? (fitas.includes("casual") ? "casual" : fitas[0]);
  if (fita === undefined || !fitas.includes(fita)) {
    throw new Error(
      `fita "${fita ?? ""}" não existe para ${game.title}. Opções: ${fitas.join(", ")}`,
    );
  }

  const speed = Number(values.get("speed") ?? "1");
  if (!Number.isFinite(speed) || speed < 0 || values.get("speed") === "") {
    throw new Error(`speed "${values.get("speed")}" deve ser um número, a partir de 0`);
  }

  const broker = values.get("broker");
  if (broker !== undefined && broker !== "externo") {
    throw new Error(`broker "${broker}" não existe. A única opção é externo`);
  }
  return {
    game,
    fita,
    fitaPath: join(FITAS_DIR, game.slug, `${fita}.json`),
    speed,
    brokerExterno: broker === "externo",
  };
}
