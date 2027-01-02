import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";

/**
 * As ligações que todo jogo com páginas completas precisa respeitar: fase em
 * área que existe, pré-requisito e destino com página, tipo de saída aceito
 * pela telemetria. `terminals` são os destinos sem página (o final do jogo).
 */
export function brokenLinks(
  index: KnowledgeIndex,
  options: { exits: readonly string[]; terminals?: readonly string[] },
): string[] {
  const areas = new Set(index.areas.map((area) => area.id));
  const levels = new Set(index.levels.map((level) => level.id));
  const destinos = new Set([
    ...levels,
    ...Object.values(index.extras)
      .flat()
      .map((page) => page.id),
    ...(options.terminals ?? []),
  ]);
  const problemas: string[] = [];
  for (const area of index.areas) {
    for (const id of area.unlocks) {
      if (!areas.has(id)) problemas.push(`área ${area.id}: libera "${id}", que não existe`);
    }
  }
  for (const level of index.levels) {
    if (!areas.has(level.area)) {
      problemas.push(`fase ${level.id}: área "${level.area}" não existe`);
    }
    for (const id of level.prerequisites) {
      if (!levels.has(id)) problemas.push(`fase ${level.id}: pré-requisito "${id}" não existe`);
    }
    for (const exit of level.exits) {
      if (!options.exits.includes(exit.kind)) {
        problemas.push(`fase ${level.id}: saída "${exit.kind}" não é aceita pelo jogo`);
      }
      if (!destinos.has(exit.goesTo)) {
        problemas.push(`fase ${level.id}: destino "${exit.goesTo}" não existe`);
      }
    }
  }
  return problemas;
}

/** Cada chefe tem uma fase marcada com `boss`, e cada fase dessas, um chefe. */
export function bossMismatches(index: KnowledgeIndex): string[] {
  const comChefe = index.levels.filter((l) => l.boss).map((l) => l.id);
  const dosChefes = index.bosses.map((b) => b["level"] as string);
  return [
    ...dosChefes
      .filter((id) => !comChefe.includes(id))
      .map((id) => `chefe na fase "${id}", que não está marcada com boss`),
    ...comChefe
      .filter((id) => !dosChefes.includes(id))
      .map((id) => `fase ${id}: marcada com boss, mas sem página de chefe`),
  ];
}
