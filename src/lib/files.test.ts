import { describe, expect, it } from "vitest";
import { matchesAccept } from "@/lib/files";

describe("matchesAccept", () => {
  it("matches wildcard types, exact types and extensions", () => {
    expect(matchesAccept({ name: "a.PNG", type: "image/png" }, "image/*")).toBe(true);
    expect(matchesAccept({ name: "a.png", type: "image/png" }, "image/jpeg, image/png")).toBe(true);
    expect(matchesAccept({ name: "Song.MP3", type: "" }, ".mp3,.ogg")).toBe(true);
  });

  it("rejects other kinds", () => {
    expect(matchesAccept({ name: "a.gif", type: "image/gif" }, "image/jpeg,image/png,image/webp")).toBe(false);
    expect(matchesAccept({ name: "a.txt", type: "text/plain" }, "image/*,.png")).toBe(false);
    expect(matchesAccept({ name: "a", type: "" }, "")).toBe(false);
  });
});
