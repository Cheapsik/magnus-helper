import { describe, expect, it } from "vitest";
import { markdownToPlainText } from "./markdownText";

describe("markdownToPlainText", () => {
  it("leaves an old plain-text note as it was", () => {
    const old = "Spotkali karczmarza.\nZapłacili 3 srebrniki.\n\nNastępnego dnia ruszyli dalej.";
    expect(markdownToPlainText(old)).toBe(old);
  });

  it("drops formatting marks", () => {
    expect(markdownToPlainText("## Plan\n**Ważne**: _cicho_ i ~~głośno~~ [mapa](https://example.com)")).toBe("Plan\n\nWażne: cicho i głośno mapa");
  });

  it("keeps list and checklist items on their own lines", () => {
    expect(markdownToPlainText("- jeden\n- dwa\n\n- [ ] zadanie\n- [x] zrobione")).toBe("jeden\ndwa\nzadanie\nzrobione");
  });

  it("keeps quotes and mention tokens", () => {
    expect(markdownToPlainText("> Uwaga na @[NPC:n1:Jan Kowalski] przy bramie")).toBe("Uwaga na @[NPC:n1:Jan Kowalski] przy bramie");
  });

  it("does not show escaped entities or tags", () => {
    expect(markdownToPlainText("a & b < c, <b>pogrubione</b>")).toBe("a & b < c, pogrubione");
  });

  it("handles empty input", () => {
    expect(markdownToPlainText("")).toBe("");
  });
});
