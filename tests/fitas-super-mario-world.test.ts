import { describe, expect, it } from "vitest";
import { runFita } from "./helpers/run-fita.js";

describe("fitas de Super Mario World (app Nest completa)", () => {
  it.each(["casual", "completionist", "speedrunner"])("%s", async (perfil) => {
    expect(
      await runFita(`src/game/fitas/super-mario-world/${perfil}.json`),
    ).toMatchSnapshot();
  });
});
