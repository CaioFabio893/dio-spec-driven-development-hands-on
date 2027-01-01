// Valida a base de conhecimento com o mesmo contrato que o motor usa: o de
// cada `GameDefinition`. Página fora do schema, jogo sem definição e página
// sem fonte derrubam o CI.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GAMES } from "../src/domain/games/registry.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

const ROOT = "openwiki";
const problemas: string[] = [];

const registrados = new Set(GAMES.map((game) => game.slug));
for (const entry of readdirSync(ROOT, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
  if (!registrados.has(entry.name)) {
    problemas.push(`${ROOT}/${entry.name}: jogo sem GameDefinition no registro`);
  }
}

for (const game of GAMES) {
  const gameDir = join(ROOT, game.slug);
  for (const meta of ["schema.md", "world-map.md"]) {
    if (!existsSync(join(gameDir, meta))) {
      problemas.push(`${join(gameDir, meta)}: página ausente`);
    }
  }
  let paginas = 0;
  for (const dir of Object.keys(game.wiki.entities)) {
    const dirPath = join(gameDir, dir);
    if (!existsSync(dirPath)) {
      problemas.push(`${dirPath}: pasta do schema ausente`);
      continue;
    }
    for (const file of readdirSync(dirPath)) {
      if (!file.endsWith(".md") || file === "index.md") continue;
      paginas += 1;
      const texto = readFileSync(join(dirPath, file), "utf8");
      if (!/^sources:\n\s+- /m.test(texto)) {
        problemas.push(`${join(dirPath, file)}: página sem \`sources\``);
      }
    }
  }
  try {
    const index = loadKnowledge(game.slug, ROOT, game.wiki);
    problemas.push(
      ...(game.wiki.integrity?.(index) ?? []).map(
        (problema) => `${gameDir}: ${problema}`,
      ),
    );
    if (paginas === 0) problemas.push(`${gameDir}: nenhuma página de entidade`);
    console.log(`${game.title}: ${paginas} páginas de entidade`);
  } catch (error) {
    problemas.push((error as Error).message);
  }
}

if (problemas.length > 0) {
  console.error(
    `check:wiki — ${problemas.length} problema(s):\n${problemas.join("\n")}`,
  );
  process.exit(1);
}
console.log("check:wiki — schema, fontes e ligações conferidos ✓");
