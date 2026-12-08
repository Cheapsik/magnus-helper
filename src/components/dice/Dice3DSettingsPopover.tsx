import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_DICE_3D_VISUAL,
  DICE_3D_UWU_TEXTURE_KEY,
  type Dice3DVisualConfig,
  DICE_3D_MATERIAL_OPTIONS,
  DICE_3D_TEXTURE_OPTIONS,
} from "@/lib/dice3dVisualSettings";
import { cn } from "@/lib/utils";

export interface Dice3DSettingsPopoverProps {
  value: Dice3DVisualConfig;
  onChange: (next: Dice3DVisualConfig) => void;
  disabled?: boolean;

  triggerClassName?: string;
}

export function Dice3DSettingsPopover({ value, onChange, disabled, triggerClassName }: Dice3DSettingsPopoverProps) {
  const patch = (partial: Partial<Dice3DVisualConfig>) => {
    onChange({ ...value, ...partial });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={triggerClassName ?? "h-10 w-10 shrink-0 md:h-[--h-control] md:w-[--h-control]"}
          disabled={disabled}
          aria-label="Ustawienia widoku 3D"
        >
          <Settings className="h-4 w-4 md:h-5 md:w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[min(calc(100vw-2rem),20rem)] space-y-4 sm:w-80"
        align="end"
        side="top"
        sideOffset={8}
        collisionPadding={12}
      >
        <div>
          <h3 className="font-semibold text-sm leading-none">Widok 3D</h3>
          <p className="text-xs text-muted-foreground mt-1.5">
            Zmiana opcji natychmiast przeładowuje widok 3D (nowa scena po zapisaniu wyboru).
          </p>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Tekstura kości</Label>
          <Select
            value={value.themeTexture === "" ? "__none__" : value.themeTexture}
            onValueChange={(v) => patch({ themeTexture: (v === "__none__" ? "" : v) as Dice3DVisualConfig["themeTexture"] })}
            disabled={disabled}
          >
            <SelectTrigger
              className={cn(
                "h-9 text-xs",
                value.themeTexture === DICE_3D_UWU_TEXTURE_KEY &&
                  "border-pink-300/70 bg-pink-100/55 hover:bg-pink-50/90 dark:border-pink-500/40 dark:bg-pink-950/35 dark:hover:bg-pink-900/55",
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              {DICE_3D_TEXTURE_OPTIONS.map((o) => {
                const isUwU = o.value === DICE_3D_UWU_TEXTURE_KEY;
                return (
                  <SelectItem
                    key={o.value || "__none__"}
                    value={o.value === "" ? "__none__" : o.value}
                    className={cn(
                      "text-xs",
                      isUwU &&
                        "bg-pink-100/90 text-pink-950 focus:bg-pink-50 focus:text-pink-950 data-[highlighted]:bg-pink-50 data-[highlighted]:text-pink-950 dark:bg-pink-950/45 dark:text-pink-100 dark:focus:bg-pink-900/65 dark:focus:text-pink-50 dark:data-[highlighted]:bg-pink-900/65 dark:data-[highlighted]:text-pink-50",
                    )}
                  >
                    {o.label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Materiał kości</Label>
          <Select
            value={value.themeMaterial}
            onValueChange={(v) => patch({ themeMaterial: v as Dice3DVisualConfig["themeMaterial"] })}
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DICE_3D_MATERIAL_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value} className="text-xs">
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="dice-3d-sounds" className="text-xs cursor-pointer">
            Dźwięki rzutu
          </Label>
          <Switch
            id="dice-3d-sounds"
            checked={value.sounds}
            onCheckedChange={(sounds) => patch({ sounds })}
            disabled={disabled}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="dice-3d-shadows" className="text-xs cursor-pointer">
            Cienie
          </Label>
          <Switch
            id="dice-3d-shadows"
            checked={value.shadows}
            onCheckedChange={(shadows) => patch({ shadows })}
            disabled={disabled}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="dice-3d-global" className="text-xs cursor-pointer">Kości 3D w innych narzędziach</Label>
          <Switch id="dice-3d-global" checked={value.presentOutsideDicePage === true}
            onCheckedChange={(presentOutsideDicePage) => patch({ presentOutsideDicePage })} disabled={disabled} />
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="w-full"
          disabled={disabled}
          onClick={() => onChange({ ...DEFAULT_DICE_3D_VISUAL })}
        >
          Przywróć domyślne
        </Button>
      </PopoverContent>
    </Popover>
  );
}
