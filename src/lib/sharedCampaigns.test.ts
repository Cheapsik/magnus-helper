import { describe, expect, it } from "vitest";
import { type Material, friendlyError, isFreshShow, keepSignedUrls, nextViewing } from "./sharedCampaigns";

const material = (patch: Partial<Material>): Material => ({
  id: "m",
  campaign_id: "c",
  title: "t",
  body: "",
  image_path: null,
  shared: true,
  audience: null,
  shared_at: null,
  shown_at: null,
  created_at: "",
  updated_at: "",
  ...patch,
});

describe("isFreshShow", () => {
  const now = Date.parse("2026-10-22T12:00:00Z");
  it("opens a material the GM just showed", () => {
    expect(isFreshShow(material({ shown_at: "2026-10-22T11:59:30Z" }), now)).toBe(true);
  });
  it("ignores an old show, a hidden material and one never shown", () => {
    expect(isFreshShow(material({ shown_at: "2026-10-22T11:50:00Z" }), now)).toBe(false);
    expect(isFreshShow(material({ shared: false, shown_at: "2026-10-22T11:59:30Z" }), now)).toBe(false);
    expect(isFreshShow(material({}), now)).toBe(false);
  });
});

describe("nextViewing", () => {
  const now = Date.parse("2026-10-22T12:00:00Z");
  const shown = material({ id: "shown", shown_at: "2026-10-22T11:59:30Z" });
  const kept = material({ id: "kept" });

  it("closes a preview the GM just hid", () => {
    expect(nextViewing(shown, [kept], null, now)).toBeNull();
  });

  it("keeps a preview that is still shared and opens a fresh show", () => {
    expect(nextViewing(kept, [kept, shown], null, now)?.id).toBe("kept");
    expect(nextViewing(null, [shown], shown, now)?.id).toBe("shown");
    expect(nextViewing(null, [material({ id: "old", shown_at: "2026-10-22T11:50:00Z" })], material({ id: "old" }), now)).toBeNull();
  });
});

describe("friendlyError", () => {
  it("never shows raw database or network messages", () => {
    expect(friendlyError('column reference "campaign_id" is ambiguous')).toBe("Coś poszło nie tak. Spróbuj ponownie.");
    expect(friendlyError("invalid invite")).toMatch(/nieważny/);
    expect(friendlyError("TypeError: Failed to fetch")).toMatch(/połączenia/);
    expect(friendlyError("new row violates row-level security policy")).toMatch(/uprawnień/);
  });
});

describe("keepSignedUrls", () => {
  const signed = (path: string, exp: number, salt = "") =>
    `https://x.supabase.co/storage/v1/object/sign/campaign-files/${path}?token=h.${btoa(JSON.stringify({ exp, salt })).replace(/=+$/, "")}.s`;
  const now = 1_700_000_000_000;
  const hour = now / 1000 + 3600;

  it("keeps a still valid URL, so a refetch neither downloads nor remounts the same image", () => {
    const old = signed("a.png", hour);
    expect(keepSignedUrls({ "a.png": old }, { "a.png": signed("a.png", hour + 5, "new") }, now)).toEqual({ "a.png": old });
  });

  it("takes the new URL when the old one is about to expire or cannot be read", () => {
    const fresh = signed("a.png", hour, "new");
    expect(keepSignedUrls({ "a.png": signed("a.png", now / 1000 + 60) }, { "a.png": fresh }, now)).toEqual({ "a.png": fresh });
    expect(keepSignedUrls({ "a.png": "https://x/a.png?token=broken" }, { "a.png": fresh }, now)).toEqual({ "a.png": fresh });
  });

  it("drops a path the refetch no longer returns, such as a material just hidden", () => {
    expect(keepSignedUrls({ "a.png": signed("a.png", hour), "b.png": signed("b.png", hour) }, {}, now)).toEqual({});
  });
});
