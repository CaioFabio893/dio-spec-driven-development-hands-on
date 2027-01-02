import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { MQTT_SERVER_OPTIONS } from "../infrastructure/mqtt/mqtt-config.js";
import { AppModule } from "../app.module.js";
import { EventBusService } from "../application/event-bus/event-bus.service.js";
import {
  startBroker,
  startMqttxObserver,
  stopMqttxObserver,
  waitForBroker,
} from "../infrastructure/mqtt/broker.js";
import { attachConsole } from "../presentation/console/console-ui.js";
import { readFileSync } from "node:fs";
import { type ChildProcess } from "node:child_process";
import { parseDemoOptions } from "./demo-options.js";
import { parseFita, runPlaythrough } from "./playthrough-runner.js";

async function demo(): Promise<void> {
  const { game, fita: nome, fitaPath, speed, brokerExterno } =
    parseDemoOptions(process.argv.slice(2));
  const fita = parseFita(readFileSync(fitaPath, "utf8"));

  if (brokerExterno) {
    await waitForBroker(5_000);
  } else {
    startBroker();
    await waitForBroker();
  }

  const app = await NestFactory.createMicroservice(AppModule, {
    ...MQTT_SERVER_OPTIONS,
    logger: false,
  });
  await app.listen();

  const bus = app.get(EventBusService);
  attachConsole(bus, (line) => console.log(line));

  console.log(`▶ Game Copilot — ${game.title}, fita "${nome}" (speed ${speed}x)\n`);
  const observer: ChildProcess = await startMqttxObserver();
  try {
    await runPlaythrough(fita, bus, { speed });
    await bus.drain();
  } finally {
    await stopMqttxObserver(observer);
    await app.close();
  }
}

demo().catch((error: unknown) => {
  console.error(`[demo] ${(error as Error).message}`);
  process.exitCode = 1;
});
