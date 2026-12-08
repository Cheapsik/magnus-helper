import { expect, it } from "vitest";
import { markKey } from "./Mark";

it("reads a stored key, the old stock emoji with or without the variation selector, and leaves a GM's own emoji alone", () => {
  expect(markKey("trees")).toBe("trees");
  expect(markKey("🗡️")).toBe("sword");
  expect(markKey("🗡")).toBe("sword");
  expect(markKey("🔊")).toBe("volume");
  expect(markKey("😙")).toBeUndefined();
  expect(markKey(undefined)).toBeUndefined();
});
