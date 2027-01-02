import { describe, expect, it } from "vitest";
import {
  comparar,
  esperadasDe,
  impressasEm,
  type Recomendacao,
} from "../scripts/conferir-demo.js";
import { type PlayerProfile } from "../src/domain/events/game-events.js";
import { GAMES } from "../src/domain/games/registry.js";
import { fitasDe } from "../src/game/demo-options.js";
import { formatRecommendation } from "../src/presentation/console/console-ui.js";

const noConsole = (r: Recomendacao): string =>
  formatRecommendation({
    type: "game/recommendations",
    game: "sonic-the-hedgehog",
    sessionId: "s",
    ts: Number(r.ts),
    data: {
      source: "progression-advisor",
      profile: r.perfil as PlayerProfile,
      message: r.mensagem,
      evidence: { wikiPage: r.pagina },
    },
  });

describe("conferência da demo", () => {
  const esperadas = esperadasDe("sonic-the-hedgehog", "completionist");

  it.each(
    GAMES.flatMap((game) => fitasDe(game.slug).map((fita) => [game.slug, fita])),
  )("%s/%s tem recomendações no snapshot", (jogo = "", fita = "") => {
    expect(esperadasDe(jogo, fita)).not.toEqual([]);
  });

  it("aceita a saída completa, mesmo com o MQTTX no meio", () => {
    const saida = esperadas.map(noConsole).join("\nℹ  Topic: game/x\n");
    expect(comparar(esperadas, impressasEm(saida))).toEqual({
      faltando: [],
      sobrando: [],
      mesmaOrdem: true,
    });
  });

  it("acusa a recomendação ausente e a saída vazia", () => {
    const saida = esperadas.slice(1).map(noConsole).join("\n");
    expect(comparar(esperadas, impressasEm(saida)).faltando).toHaveLength(1);
    expect(comparar(esperadas, impressasEm("")).faltando).toHaveLength(
      esperadas.length,
    );
  });

  it("não conta a mensagem que só o MQTTX mostrou", () => {
    const json = JSON.stringify(esperadas);
    expect(impressasEm(json)).toEqual([]);
  });
});
