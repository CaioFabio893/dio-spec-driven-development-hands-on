import { expect, it } from "vitest";
import { runFita } from "./helpers/run-fita.js";

it("fita de Mega Man 2 (app Nest completa)", async () => {
  expect(
    await runFita("src/game/fitas/mega-man-2/casual.json"),
  ).toMatchSnapshot();
});
