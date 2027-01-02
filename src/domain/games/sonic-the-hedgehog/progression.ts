import { GAME_TOPIC } from "../../events/game-events.js";
import {
  areasInOrder,
  levelById,
  type KnowledgeEntity,
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../../knowledge/knowledge-index.js";
import { type PlayerWorldState } from "../../progression/progression-engine.js";
import { type ProgressionRule } from "../game-definition.js";
import { actsInOrder, emeraldTotal, hasGiantRing } from "./wiki.js";

const EMERALD = "chaos-emerald";

function counted(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/**
 * Os atos que ainda estão pela frente. O jogo não volta: o que ficou antes do
 * ponto mais avançado (ato concluído, zona atual ou ato iniciado) não conta mais.
 */
function actsAhead(
  index: KnowledgeIndex,
  state: PlayerWorldState,
): KnowledgeLevel[] {
  const acts = actsInOrder(index);
  const lastDone = acts.findLastIndex((act) =>
    state.completedLevels.includes(act.id),
  );
  const zoneStart = acts.findIndex((act) => act.area === state.currentArea);
  const started = acts.findIndex((act) => act.id === state.currentLevel);
  return acts.slice(Math.max(lastDone + 1, zoneStart, started, 0));
}

/** No confronto, a estratégia daquele chefe — igual para os três perfis. */
const boss: ProgressionRule = {
  id: "boss",
  evaluate(index, { bossEngaged }) {
    const page = index.bosses.find((b) => b.id === bossEngaged?.boss);
    if (page === undefined) return undefined;
    return {
      message: `Chefe ${page.name}: ${String(page["strategy"])}.`,
      page: `bosses/${page.id}.md`,
    };
  },
};

/**
 * O gating do Sonic não é caminho, é oportunidade: os anéis gigantes acabam.
 * Diz ao completionist quantas esmeraldas faltam e quantas chances restam,
 * inclusive quando a conta não fecha mais.
 */
const emeralds: ProgressionRule = {
  id: "emeralds",
  evaluate(index, state) {
    if (state.profile !== "completionist") return undefined;
    const missing = emeraldTotal(index) - (state.items[EMERALD] ?? 0);
    if (missing <= 0) return undefined;

    const last = state.lastEvent;
    const completed =
      last?.type === GAME_TOPIC.levelCompleted ? last.data : undefined;
    // Sonic acabou de entrar na fase especial: o resultado ainda não chegou.
    if (completed?.exit === "giant-ring") return undefined;

    const ahead = actsAhead(index, state);
    if (ahead[0] === undefined) return undefined;
    const chances = ahead.filter(hasGiantRing);
    const faltam = `${missing === 1 ? "Falta" : "Faltam"} ${counted(missing, "esmeralda", "esmeraldas")}`;
    const restam = `${chances.length === 1 ? "resta" : "restam"} ${counted(chances.length, "chance", "chances")}`;
    const next = chances[0];
    if (next === undefined || missing > chances.length) {
      return {
        message: `O final bom saiu do alcance nesta partida. ${faltam} e ${restam}. Próximo ato: ${ahead[0].name}.`,
        page: `collectibles/${EMERALD}.md`,
      };
    }
    const passed = levelById(index, completed?.level ?? "");
    const perdeu =
      passed !== undefined && hasGiantRing(passed)
        ? `${passed.name} ficou sem o anel gigante. `
        : "";
    const aperto =
      missing === chances.length ? " Nenhuma chance pode falhar." : "";
    return {
      message: `${perdeu}${faltam} e ${restam}. Termine ${next.name} com 50 anéis ou mais e entre no anel gigante.${aperto}`,
      page: `levels/${next.id}.md`,
    };
  },
};

/**
 * O perigo da zona ao entrar, ou o do ato quando ele tem um próprio. Um ato
 * iniciado sem aviso de entrada na zona também mostra o perigo dela.
 */
const hazard: ProgressionRule = {
  id: "hazard",
  evaluate(index, { profile, currentArea, lastEvent }) {
    if (profile !== "casual") return undefined;
    let place: KnowledgeEntity | undefined;
    let dir = "";
    if (lastEvent?.type === GAME_TOPIC.areaEntered) {
      const { area } = lastEvent.data;
      place = areasInOrder(index).find((a) => a.id === area);
      dir = "areas";
    } else if (lastEvent?.type === GAME_TOPIC.levelStarted) {
      const act = levelById(index, lastEvent.data.level);
      const mudou = act !== undefined && act.area !== currentArea;
      const proprio = act?.["hazard"] !== undefined;
      place =
        proprio || !mudou ? act : index.areas.find((a) => a.id === act.area);
      dir = proprio || !mudou ? "levels" : "areas";
    }
    if (place?.["hazard"] === undefined) return undefined;
    return {
      message: `Cuidado em ${place.name}: ${String(place["hazard"])}. Dica: ${String(place["hazardTip"])}.`,
      page: `${dir}/${place.id}.md`,
    };
  },
};

/** O próximo ato. Ao speedrunner, lembra que o anel gigante é desvio. */
const nextAct: ProgressionRule = {
  id: "next-act",
  evaluate(index, state) {
    const next = actsAhead(index, state)[0];
    if (next === undefined) return undefined;
    if (state.profile === "speedrunner" && hasGiantRing(next)) {
      return {
        message: `Próximo ato: ${next.name}. Passe direto pelo anel gigante no fim: a fase especial é opcional.`,
        page: "world-map.md",
      };
    }
    return {
      message: `Próximo ato: ${next.name}.`,
      page: `levels/${next.id}.md`,
    };
  },
};

export const sonicRules: readonly ProgressionRule[] = [
  boss,
  emeralds,
  hazard,
  nextAct,
];
