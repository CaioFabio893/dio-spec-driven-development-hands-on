import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const README = readFileSync("README.md", "utf8");

/** Com barra no meio ou no fim, ou com extensão de arquivo do projeto. */
const PARECE_CAMINHO =
  /^(?:[\w.<>-]+\/)+[\w.<>-]*$|^[\w.-]+\.(?:ts|md|json|ya?ml|py|toml|snap)$/;
/** Têm barra, mas são tópicos do barramento. */
const TOPICO = /^game\//;

/** Os caminhos do repositório que o texto cita, em links e entre crases. */
function caminhosCitados(markdown: string): string[] {
  const prosa = markdown.replace(/^```[\s\S]*?^```/gm, "");
  const links = [...prosa.matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, alvo]) => alvo ?? "")
    .filter((alvo) => !/^(?:[a-z]+:|#)/.test(alvo))
    .map((alvo) => alvo.replace(/#.*$/, ""));
  const crases = [...prosa.matchAll(/`([^`\n]+)`/g)]
    .map(([, texto]) => texto ?? "")
    .filter((texto) => PARECE_CAMINHO.test(texto) && !TOPICO.test(texto));
  return [...new Set([...links, ...crases])];
}

/** Um trecho `<...>` é um modelo: vale qualquer nome que exista ali. */
function resolver(caminho: string): string[] {
  const partes = caminho.split("/").filter((p) => p !== "" && p !== ".");
  return partes.reduce<string[]>(
    (bases, parte) => {
      if (!parte.includes("<")) {
        return bases.map((base) => join(base, parte)).filter(existsSync);
      }
      const nome = new RegExp(
        `^${parte
          .split(/<[^>]*>/)
          .map((fixo) => fixo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("[^/]+")}$`,
      );
      return bases
        .filter((base) => statSync(base).isDirectory())
        .flatMap((base) =>
          readdirSync(base)
            .filter((item) => nome.test(item))
            .map((item) => join(base, item)),
        );
    },
    ["."],
  );
}

function temConteudo(caminho: string): boolean {
  return statSync(caminho).isDirectory()
    ? readdirSync(caminho).length > 0
    : readFileSync(caminho, "utf8").trim() !== "";
}

describe("README", () => {
  const citados = caminhosCitados(README);

  it("reconhece links, crases e modelos, e ignora tópicos e URLs", () => {
    expect(
      caminhosCitados(
        "[a](./x/a.md#parte) `src/b.ts` `src/<jogo>/` `c.json` `game/#` " +
          "`game/recommendations` `npm test` [u](https://e.com/a.md) [s](#aqui)",
      ),
    ).toEqual(["./x/a.md", "src/b.ts", "src/<jogo>/", "c.json"]);
    expect(citados.length).toBeGreaterThan(0);
  });

  it.each(citados)("%s existe e tem conteúdo", (caminho) => {
    const achados = resolver(caminho);
    expect(achados, `${caminho} não existe`).not.toEqual([]);
    expect(achados.filter((achado) => !temConteudo(achado))).toEqual([]);
  });
});
