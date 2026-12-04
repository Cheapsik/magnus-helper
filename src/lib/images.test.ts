import { describe, expect, it } from "vitest";
import { cropRect } from "@/lib/images";

describe("cropRect", () => {
  it("turns a percent crop into source pixels and scales it down to the limit", () => {
    expect(cropRect({ x: 25, y: 0, width: 50, height: 100 }, 1000, 500, 256)).toEqual({ sx: 250, sy: 0, sw: 500, sh: 500, width: 256, height: 256 });
  });

  it("never scales up and stays inside the image", () => {
    expect(cropRect({ x: 0, y: 0, width: 100, height: 100 }, 300, 200, 2048)).toEqual({ sx: 0, sy: 0, sw: 300, sh: 200, width: 300, height: 200 });
    expect(cropRect({ x: 99.9, y: 99.9, width: 5, height: 5 }, 100, 100, 50)).toMatchObject({ sx: 99, sy: 99, sw: 1, sh: 1 });
  });
});
