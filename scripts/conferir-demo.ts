// Confere a saída gravada da demo com o snapshot da fita:
//   tsx scripts/conferir-demo.ts <jogo> <fita> <arquivo com a saída>
// Recomendação ausente no console derruba o CI. Ordem diferente só avisa: no
// broker real as entregas são assíncronas.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

export interface Recomendacao {
  ts: string;
  perfil: string;
  mensagem: string;
  pagina: string;
}

/** As recomendações do snapshot de uma fita, na ordem gravada. */
export function esperadasDe(jogo: string, fita: string): Recomendacao[] {
  const arquivo = `tests/__snapshots__/fitas-${jogo}.test.ts.snap`;
  const snapshots: Record<string, string> = {};
  runInNewContext(readFileSync(arquivo, "utf8"), { exports: snapshots });
  const nomes = Object.keys(snapshots);
  // Jogo de uma fita só não tem o nome dela no título do teste.
  const nome =
    nomes.find((n) => n.endsWith(` > ${fita} 1`)) ??
    (nomes.length === 1 && !nomes[0]?.includes(" > ") ? nomes[0] : undefined);
  const linhas = nome === undefined ? "" : (snapshots[nome] ?? "");
  const esperadas = [
    ...linhas.matchAll(/^ {2}"(\d+) (\w+): (.*) <(.+)>",$/gm),
  ].map(([, ts = "", perfil = "", mensagem = "", pagina = ""]) => ({
    ts,
    perfil,
    mensagem,
    pagina,
  }));
  if (esperadas.length === 0) {
    throw new Error(`${arquivo}: nenhuma recomendação para a fita "${fita}"`);
  }
  return esperadas;
}

/**
 * As recomendações impressas pelo console. O formato inteiro é exigido porque
 * o observador MQTTX imprime as mesmas mensagens, em JSON.
 */
export function impressasEm(saida: string): Recomendacao[] {
  return [
    ...saida.matchAll(
      /\[(\d+)ms\] \[[\w-]+\] \(perfil: (\w+)\)\n {2}(.*)\n {2}evidência: (\S+)/g,
    ),
  ].map(([, ts = "", perfil = "", mensagem = "", pagina = ""]) => ({
    ts,
    perfil,
    mensagem,
    pagina,
  }));
}

const linha = (r: Recomendacao): string =>
  `${r.ts} ${r.perfil}: ${r.mensagem} <${r.pagina}>`;

export function comparar(
  esperadas: readonly Recomendacao[],
  impressas: readonly Recomendacao[],
): { faltando: string[]; sobrando: string[]; mesmaOrdem: boolean } {
  const sobrando = impressas.map(linha);
  const faltando = esperadas.map(linha).filter((esperada) => {
    const i = sobrando.indexOf(esperada);
    if (i >= 0) sobrando.splice(i, 1);
    return i < 0;
  });
  const mesmaOrdem =
    esperadas.map(linha).join("\n") === impressas.map(linha).join("\n");
  return { faltando, sobrando, mesmaOrdem };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [jogo = "", fita = "", arquivo = ""] = process.argv.slice(2);
  const esperadas = esperadasDe(jogo, fita);
  const impressas = impressasEm(readFileSync(arquivo, "utf8"));
  const { faltando, sobrando, mesmaOrdem } = comparar(esperadas, impressas);
  for (const r of faltando) console.error(`::error::${jogo}/${fita} faltou: ${r}`);
  for (const r of sobrando) console.log(`::warning::${jogo}/${fita} a mais: ${r}`);
  if (faltando.length > 0) {
    process.exitCode = 1;
  } else {
    if (!mesmaOrdem) {
      console.log(`::warning::${jogo}/${fita}: sequência diferente do snapshot`);
      for (const r of impressas) console.log(`  ${linha(r)}`);
    }
    console.log(`✓ ${jogo}/${fita}: ${esperadas.length} recomendações conferidas`);
  }
}
