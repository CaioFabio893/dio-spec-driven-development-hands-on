import { describe, expect, it } from "vitest";
import { runFita } from "./helpers/run-fita.js";

describe("fitas de Sonic the Hedgehog (app Nest completa)", () => {
  it.each(["casual", "completionist", "speedrunner"])("%s", async (perfil) => {
    expect(
      await runFita(`src/game/fitas/sonic-the-hedgehog/${perfil}.json`),
    ).toMatchSnapshot();
  });
});
