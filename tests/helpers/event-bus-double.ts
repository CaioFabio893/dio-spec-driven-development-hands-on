import { EventBusService } from "../../src/application/event-bus/event-bus.service.js";
import {
  type GameEvent,
  type GameTopic,
} from "../../src/domain/events/game-events.js";

/**
 * Double síncrono do contrato `EventBusService`, usado apenas nos testes
 * unitários. Não é transporte de produção: o runtime usa somente o MQTT.
 *
 * Como no broker, um evento publicado por um handler só é entregue depois que
 * todos os assinantes trataram o evento atual.
 */
export class EventBusDouble extends EventBusService {
  private readonly handlers = new Map<string, Array<(event: GameEvent) => void>>();
  private readonly fila: GameEvent[] = [];
  private entregando = false;

  publish<T extends GameTopic>(event: GameEvent<T>): void;
  publish(event: GameEvent): void;
  publish(event: GameEvent): void {
    this.fila.push(event);
    if (this.entregando) return;
    this.entregando = true;
    for (let atual = this.fila.shift(); atual; atual = this.fila.shift()) {
      this.entregar(atual);
    }
    this.entregando = false;
  }

  private entregar(event: GameEvent): void {
    for (const handler of this.handlers.get(event.type) ?? []) {
      try {
        handler(event);
      } catch (error) {
        console.error(
          `[event-bus] handler falhou no tópico "${event.type}":`,
          error,
        );
      }
    }
  }

  subscribe<T extends GameTopic>(
    topic: T,
    handler: (event: GameEvent<T>) => void,
  ): void;
  subscribe(topic: string, handler: (event: GameEvent) => void): void;
  subscribe(topic: string, handler: (event: GameEvent) => void): void {
    const handlers = this.handlers.get(topic) ?? [];
    handlers.push(handler);
    this.handlers.set(topic, handlers);
  }

  async drain(): Promise<void> {
    await Promise.resolve();
  }
}
