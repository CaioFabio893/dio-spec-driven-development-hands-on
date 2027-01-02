import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { connectAsync } from "mqtt";

const BROKER_HOST = "127.0.0.1";
const BROKER_PORT = 1883;

export type Runtime = "podman" | "docker";

const RUNTIMES: readonly Runtime[] = ["podman", "docker"];

function temCompose(runtime: Runtime): boolean {
  const { status } = spawnSync(runtime, ["compose", "version"], {
    stdio: "ignore",
  });
  return status === 0;
}

/** Podman primeiro; Docker só quando o `podman compose` não existe. */
export function escolherRuntime(
  disponivel: (runtime: Runtime) => boolean = temCompose,
): Runtime {
  const runtime = RUNTIMES.find((candidato) => disponivel(candidato));
  if (runtime === undefined) {
    throw new Error(
      "nem `podman compose` nem `docker compose` foram encontrados. " +
        `Instale um deles ou use broker=externo com um broker em ${BROKER_HOST}:${BROKER_PORT}`,
    );
  }
  return runtime;
}

/** Sobe o EMQX do `compose.yaml` com o runtime disponível. */
export function startBroker(): void {
  const runtime = escolherRuntime();
  const result = spawnSync(runtime, ["compose", "up", "-d"], {
    stdio: "inherit",
  });
  if (result.error) {
    throw new Error(`não foi possível iniciar o broker: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `${runtime} compose up falhou com o código ${String(result.status)}`,
    );
  }
}

/**
 * Espera o broker aceitar uma conexão MQTT. A porta aberta não basta: o proxy
 * do Docker a abre antes de o EMQX estar pronto.
 */
export async function waitForBroker(timeoutMs = 60_000): Promise<void> {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    try {
      const client = await connectAsync(
        `mqtt://${BROKER_HOST}:${BROKER_PORT}`,
        { reconnectPeriod: 0, connectTimeout: 2_000 },
        false,
      );
      await client.endAsync();
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error(
    `nenhum broker MQTT respondeu em ${BROKER_HOST}:${BROKER_PORT} após ${timeoutMs}ms`,
  );
}

/**
 * Abre o MQTTX CLI como observador de `game/#` — o "barramento visível" da
 * demo. O binário vem do devDependency `mqttx-cli` via `node_modules/.bin`.
 *
 * O CLI é lento para iniciar (~7s nesta máquina), então só retornamos depois
 * que ele confirmar `Subscribed to game/#`. Sem isso a fita seria publicada
 * antes da subscrição e o observador não veria nenhum evento.
 */
export async function startMqttxObserver(
  timeoutMs = 20_000,
): Promise<ChildProcess> {
  const observer = spawn(
    "mqttx",
    ["sub", "-t", "game/#", "-h", BROKER_HOST, "-p", String(BROKER_PORT)],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  observer.stdout?.on("data", (chunk: Buffer) => {
    process.stdout.write(chunk);
  });
  observer.stderr?.on("data", (chunk: Buffer) => {
    process.stderr.write(chunk);
  });
  observer.on("error", (error) => {
    console.error(
      `[demo] MQTTX indisponível (instale mqttx-cli): ${error.message}`,
    );
  });

  return await new Promise<ChildProcess>((resolve) => {
    let texto = "";
    let pronto = false;
    const concluir = (): void => {
      if (pronto) return;
      pronto = true;
      clearTimeout(timer);
      observer.stderr?.off("data", acompanhar);
      resolve(observer);
    };
    const acompanhar = (chunk: Buffer): void => {
      texto += chunk.toString();
      if (/Subscribed to game\/#/.test(texto)) concluir();
    };
    const timer = setTimeout(() => {
      console.error("[demo] MQTTX não confirmou a subscrição a tempo");
      concluir();
    }, timeoutMs);

    observer.stderr?.on("data", acompanhar);
  });
}

/** Encerra o observador com graceful shutdown antes de fechar a app. */
export async function stopMqttxObserver(observer: ChildProcess): Promise<void> {
  if (observer.exitCode !== null || observer.signalCode !== null) return;
  observer.kill("SIGINT");
  await Promise.race([
    once(observer, "exit"),
    new Promise((resolve) => setTimeout(resolve, 1_000)),
  ]);
}
