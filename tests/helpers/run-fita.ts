import "reflect-metadata";
import { readFileSync } from "node:fs";
import { Test } from "@nestjs/testing";
import { AppModule } from "../../src/app.module.js";
import { EventBusService } from "../../src/application/event-bus/event-bus.service.js";
import { MqttEventBridge } from "../../src/application/event-bus/mqtt-event-bridge.js";
import { MqttEventBus } from "../../src/application/event-bus/mqtt-event-bus.js";
import {
  parseFita,
  runPlaythrough,
} from "../../src/game/playthrough-runner.js";
import { EventBusDouble } from "./event-bus-double.js";

/**
 * Roda uma fita na aplicação Nest inteira, com o ciclo de vida real
 * (`init` dispara os hooks), trocando só o transporte pelo double. Devolve
 * uma linha por perfil inferido e por recomendação, na ordem.
 */
export async function runFita(caminho: string): Promise<string[]> {
  const bus = new EventBusDouble();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EventBusService)
    .useValue(bus)
    .overrideProvider(MqttEventBus)
    .useValue({ deliver: () => undefined })
    .overrideProvider(MqttEventBridge)
    .useValue({})
    .compile();
  await moduleRef.init();

  const linhas: string[] = [];
  bus.subscribe("game/profile_changed", (e) =>
    linhas.push(`${e.ts} perfil ${e.data.profile}`),
  );
  bus.subscribe("game/recommendations", (e) =>
    linhas.push(
      `${e.ts} ${e.data.profile}: ${e.data.message} <${e.data.evidence.wikiPage}>`,
    ),
  );
  await runPlaythrough(parseFita(readFileSync(caminho, "utf8")), bus, {
    speed: 0,
  });
  await moduleRef.close();
  return linhas;
}
