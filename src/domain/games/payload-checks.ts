import { type PayloadCheck } from "./game-definition.js";

/** Exige que cada campo seja um texto não vazio. */
export function texts(...fields: string[]): PayloadCheck {
  return (data) => {
    const falta = fields.find(
      (field) => typeof data[field] !== "string" || data[field] === "",
    );
    return falta === undefined ? undefined : `campo "${falta}" ausente`;
  };
}

/** Exige que o campo seja um dos valores aceitos pelo jogo. */
export function oneOf(field: string, accepted: readonly string[]): PayloadCheck {
  return (data) =>
    accepted.includes(data[field] as string)
      ? undefined
      : `campo "${field}" deve ser um de: ${accepted.join(", ")}`;
}

/** A conclusão de fase, com as saídas que existem naquele jogo. */
export function completion(exits: readonly string[]): PayloadCheck {
  return all(texts("level"), oneOf("exit", exits), (data) =>
    typeof data["durationMs"] === "number" && data["durationMs"] >= 0
      ? undefined
      : 'campo "durationMs" deve ser um número de milissegundos',
  );
}

/** Aplica as checagens em ordem e devolve o primeiro problema. */
export function all(...checks: PayloadCheck[]): PayloadCheck {
  return (data) => {
    for (const check of checks) {
      const problema = check(data);
      if (problema !== undefined) return problema;
    }
    return undefined;
  };
}
