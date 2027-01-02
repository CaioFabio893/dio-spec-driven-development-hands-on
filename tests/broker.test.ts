import { describe, expect, it } from "vitest";
import {
  escolherRuntime,
  type Runtime,
} from "../src/infrastructure/mqtt/broker.js";

const com =
  (...instalados: Runtime[]) =>
  (runtime: Runtime): boolean =>
    instalados.includes(runtime);

describe("runtime do broker", () => {
  it("prefere o Podman quando há os dois", () => {
    expect(escolherRuntime(com("docker", "podman"))).toBe("podman");
  });

  it("usa o Docker na falta do Podman", () => {
    expect(escolherRuntime(com("docker"))).toBe("docker");
  });

  it("sem nenhum, diz o que instalar e a saída sem container", () => {
    expect(() => escolherRuntime(com())).toThrow(
      /podman compose.*docker compose.*broker=externo/,
    );
  });
});
