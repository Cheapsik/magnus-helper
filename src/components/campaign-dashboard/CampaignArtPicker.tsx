import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { artUrl } from "@/lib/campaignArt";
import { cn } from "@/lib/utils";
import { BANNER_OPTIONS, PANORAMA_OPTIONS, useCampaignArtChoice } from "./campaignArtChoice";

const choiceClass = (chosen: boolean) =>
  cn(
    "rounded-[--radius] p-1 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring",
    chosen ? "shadow-[0_0_0_2px_hsl(var(--highlight))]" : "shadow-[0_0_0_1px_hsl(var(--rim))] hover:shadow-[0_0_0_1px_hsl(var(--rim-strong))]",
  );

export function CampaignArtPicker() {
  const [choice, setChoice] = useCampaignArtChoice();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="shrink-0" aria-label="Wygląd kroniki">
          <ImageIcon /> <span className="hidden sm:inline">Wygląd</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] space-y-4 p-4">
        <fieldset>
          <legend className="field-label mb-2">Rycina w nagłówku</legend>
          <div className="grid grid-cols-2 gap-2">
            {PANORAMA_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={choice.panorama === option.id}
                onClick={() => setChoice((c) => ({ ...c, panorama: option.id }))}
                className={choiceClass(choice.panorama === option.id)}
              >
                <img src={artUrl(option.id)} alt="" className="h-12 w-full rounded-[2px] object-cover sepia-[0.3]" />
                <span className="mt-1 block truncate text-[length:--fs-meta] text-secondary-foreground">{option.label}</span>
              </button>
            ))}
            <button
              type="button"
              aria-pressed={choice.panorama === null}
              onClick={() => setChoice((c) => ({ ...c, panorama: null }))}
              className={cn(choiceClass(choice.panorama === null), "flex flex-col items-center justify-center text-[length:--fs-meta] text-secondary-foreground")}
            >
              Bez ryciny
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend className="field-label mb-2">Chorągiew</legend>
          <div className="flex flex-wrap gap-2">
            {BANNER_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                title={option.label}
                aria-label={option.label}
                aria-pressed={choice.banner === option.id}
                onClick={() => setChoice((c) => ({ ...c, banner: option.id }))}
                className={choiceClass(choice.banner === option.id)}
              >
                <img src={artUrl(option.id)} alt="" className="h-14 w-6 bg-interactive/60 object-contain" />
              </button>
            ))}
            <button
              type="button"
              aria-pressed={choice.banner === null}
              onClick={() => setChoice((c) => ({ ...c, banner: null }))}
              className={cn(choiceClass(choice.banner === null), "flex h-16 items-center px-2 text-[length:--fs-meta] text-secondary-foreground")}
            >
              Bez
            </button>
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-2.5 text-[length:--fs-sm]">
          <Checkbox
            className="mt-0.5"
            checked={choice.npcEngravings}
            onCheckedChange={(checked) => setChoice((c) => ({ ...c, npcEngravings: checked === true }))}
          />
          <span>
            Ryciny z biblioteki
            <span className="block text-[length:--fs-meta] text-muted-foreground">
              Dla NPC bez portretu i dla miejsc, tylko gdy rola lub nazwa pasuje (np. kupiec, port). Bez dopasowania zostają inicjały i ikona pinezki.
            </span>
          </span>
        </label>
      </PopoverContent>
    </Popover>
  );
}
