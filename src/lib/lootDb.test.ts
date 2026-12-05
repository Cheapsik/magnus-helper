import { describe, expect, it } from "vitest";
import { rollLoot, type LootConfig, type LootDbItem } from "./lootDb";

const item = (id: string, rankName: string): LootDbItem =>
  ({ id, name: id, rankName, type: "", price: 0, description: "", traits: [] }) as unknown as LootDbItem;

describe("rollLoot", () => {
  const config: LootConfig = {
    ranks: [{ id: "a", name: "Pospolity", chance: 1 }],
    coinRanges: { gold: { min: 2, max: 2 } },
    itemCount: { min: 3, max: 3 },
  };

  it("draws the configured number of items from the ranks that have items", () => {
    const loot = rollLoot([item("miecz", "Pospolity"), item("korona", "Rzadki")], config, []);
    expect(loot.items.map((i) => i.id)).toEqual(["miecz", "miecz", "miecz"]);
  });

  it("adds coins in the smallest denomination", () => {
    const loot = rollLoot([], config, [{ id: "gold", name: "Złoto", short: "zł", rate: 100 }] as never);
    expect(loot.coins).toBe(200);
  });

  it("yields nothing when no rank has a chance", () => {
    expect(rollLoot([item("miecz", "Pospolity")], { ...config, ranks: [] }, []).items).toEqual([]);
  });
});
