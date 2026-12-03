import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ART, type ArtId } from "@/lib/campaignArt";

export type CampaignArtChoice = {
  /** null: no engraving in the header. */
  panorama: ArtId | null;
  /** null hangs no banner. */
  banner: ArtId | null;
  /**
   * Library engravings for NPCs and places that have none of their own, picked only when the role or name
   * fits one; off shows monograms and pin icons. (Stored under its first name, when it covered NPCs alone.)
   */
  npcEngravings: boolean;
};

export const DEFAULT_CAMPAIGN_ART: CampaignArtChoice = {
  panorama: "panorama.river-city",
  banner: "banner.griffin",
  npcEngravings: true,
};

export const PANORAMA_OPTIONS: { id: ArtId; label: string }[] = [
  { id: "panorama.river-city", label: "Miasto nad rzeką" },
  { id: "panorama.harbour", label: "Port kupiecki" },
  { id: "panorama.mountain-fortress", label: "Górska twierdza" },
  { id: "panorama.forest", label: "Pradawny las" },
  { id: "panorama.ruins", label: "Ruiny opactwa" },
];

export const BANNER_OPTIONS: { id: ArtId; label: string }[] = [
  { id: "banner.griffin", label: "Gryf, złoty haft" },
  { id: "banner.griffin-red", label: "Gryf na czerwieni" },
  { id: "banner.wolf-black", label: "Wilk na czerni" },
  { id: "banner.tree-green", label: "Drzewo na zieleni" },
  { id: "banner.serpent-purple", label: "Wąż na purpurze" },
  { id: "banner.skull-black", label: "Czaszka na czerni" },
  { id: "banner.cross-ivory", label: "Krzyż na kości słoniowej" },
];

/** Only the griffin banner has a hollow field that needs cloth behind it. */
export const CLOTH_BANNERS = new Set<ArtId>(["banner.griffin"]);

const isArt = (value: unknown, category: string): value is ArtId =>
  typeof value === "string" && value in ART && ART[value as ArtId].category === category;

export function reviveCampaignArt(parsed: unknown): CampaignArtChoice {
  const raw = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  return {
    panorama: raw.panorama === null ? null : isArt(raw.panorama, "panorama") ? raw.panorama : DEFAULT_CAMPAIGN_ART.panorama,
    banner: raw.banner === null ? null : isArt(raw.banner, "banner") ? raw.banner : DEFAULT_CAMPAIGN_ART.banner,
    npcEngravings: typeof raw.npcEngravings === "boolean" ? raw.npcEngravings : DEFAULT_CAMPAIGN_ART.npcEngravings,
  };
}

/** The campaign's own look for its Start page; stored with the campaign, so every device sees the same. */
export function useCampaignArtChoice() {
  return useLocalStorage<CampaignArtChoice>("rpg_campaign_art", DEFAULT_CAMPAIGN_ART, { revive: reviveCampaignArt });
}
