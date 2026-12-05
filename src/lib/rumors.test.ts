import { describe, expect, it } from "vitest";
import { composeRumor, rumorTemplateToRoll, withRumorInHistory, type RumorTemplate, type RumorsConfig } from "./rumors";

const tpl = (id: string, entries: string[][]): RumorTemplate => ({
  id,
  name: id,
  prefix: "Podobno ",
  segments: entries.map((e, i) => ({ id: `${id}${i}`, name: `s${i}`, entries: e })),
  history: [],
});

describe("rumors", () => {
  it("joins one entry of every filled segment after the prefix", () => {
    expect(composeRumor(tpl("t", [["kowal"], [], ["zniknął"]]))).toBe("Podobno kowal zniknął");
    expect(composeRumor(tpl("t", [[]]))).toBe("");
  });

  it("rolls the active template, or the first with entries when the active one is empty", () => {
    const config: RumorsConfig = { templates: [tpl("a", [[]]), tpl("b", [["x"]])], activeTemplateId: "a" };
    expect(rumorTemplateToRoll(config)?.id).toBe("b");
    expect(rumorTemplateToRoll({ ...config, activeTemplateId: "b" })?.id).toBe("b");
    expect(rumorTemplateToRoll({ templates: [tpl("a", [[]])], activeTemplateId: "a" })).toBeUndefined();
  });

  it("keeps the last ten rolls in the template's history", () => {
    let config: RumorsConfig = { templates: [tpl("a", [["x"]])], activeTemplateId: "a" };
    for (let i = 0; i < 12; i++) config = withRumorInHistory(config, "a", `r${i}`);
    expect(config.templates[0].history).toHaveLength(10);
    expect(config.templates[0].history[0]).toBe("r11");
  });
});
