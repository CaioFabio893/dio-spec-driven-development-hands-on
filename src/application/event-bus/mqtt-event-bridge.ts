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
 */
@Controller()
export class MqttEventBridge {
  constructor(@Inject(MqttEventBus) private readonly bus: MqttEventBus) {}

  @EventPattern("game/#", { qos: 1 })
  onGameEvent(@Payload() event: GameEvent): void {
    if (event && typeof event === "object" && typeof event.type === "string") {
      const motivo = rejectionReason(event);
      if (motivo !== undefined) {
        console.warn(`[mqtt-event-bridge] evento recusado: ${motivo}`);
        return;
      }
      this.bus.deliver(event);
    }
  }
}
