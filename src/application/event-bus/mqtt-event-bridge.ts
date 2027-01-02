import { Controller, Inject } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { type GameEvent } from "../../domain/events/game-events.js";
import { rejectionReason } from "../../domain/games/registry.js";
import { MqttEventBus } from "./mqtt-event-bus.js";

/**
 * Única ponte entre o transporter MQTT do Nest e os assinantes do contrato.
 * O filtro `game/#` cobre telemetria, perfil e recomendações; nenhum
 * consumidor sabe que a mensagem veio do broker. É também a entrada do
 * sistema: evento de jogo desconhecido ou fora do contrato do jogo para aqui.
 *
 * O QoS 1 pode entregar a mesma mensagem duas vezes. A repetição idêntica da
 * última mensagem do tópico, na mesma sessão, é descartada.
 */
@Controller()
export class MqttEventBridge {
  private readonly ultimas = new Map<string, string>();

  constructor(@Inject(MqttEventBus) private readonly bus: MqttEventBus) {}

  @EventPattern("game/#", { qos: 1 })
  onGameEvent(@Payload() event: GameEvent): void {
    if (event && typeof event === "object" && typeof event.type === "string") {
      const motivo = rejectionReason(event);
      if (motivo !== undefined) {
        console.warn(`[mqtt-event-bridge] evento recusado: ${motivo}`);
        return;
      }
      if (this.repetida(event)) return;
      this.bus.deliver(event);
    }
  }

  private repetida(event: GameEvent): boolean {
    const chave = JSON.stringify([event.game, event.sessionId, event.type]);
    const conteudo = JSON.stringify([event.ts, event.data]);
    if (this.ultimas.get(chave) === conteudo) return true;
    this.ultimas.set(chave, conteudo);
    return false;
  }
}
