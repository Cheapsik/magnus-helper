import { useState } from "react";
import {
  Anchor, Archive, Axe, Beer, Bell, Bird, BookOpen, Bone, Castle, Church, CircleHelp, CloudRain, Coins, Compass, Crown,
  Drum, Eye, Feather, Flame, FolderOpen, Footprints, Gem, Ghost, Hammer, Hourglass, Key, Map as MapIcon, Moon, Mountain, Music, Pin,
  ScrollText, Shield, Ship, Skull, Snowflake, Sparkles, Sun, Sword, Swords, Tent, Trees, Users, VenetianMask, Volume2,
  Waves, Wind, Zap, type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * The mark of a category, type or sound: a line icon drawn in the text's ink. Stored by its key in the field that used
 * to hold an emoji (keys stay within the 8 characters those fields keep), so older data with emoji still shows.
 */
export const MARKS: Record<string, { icon: LucideIcon; label: string }> = {
  sword: { icon: Sword, label: "Miecz" },
  swords: { icon: Swords, label: "Skrzyżowane miecze" },
  axe: { icon: Axe, label: "Topór" },
  shield: { icon: Shield, label: "Tarcza" },
  skull: { icon: Skull, label: "Czaszka" },
  bone: { icon: Bone, label: "Kość" },
  ghost: { icon: Ghost, label: "Duch" },
  mask: { icon: VenetianMask, label: "Maska" },
  eye: { icon: Eye, label: "Oko" },
  key: { icon: Key, label: "Klucz" },
  question: { icon: CircleHelp, label: "Zagadka" },
  scroll: { icon: ScrollText, label: "Zwój" },
  book: { icon: BookOpen, label: "Księga" },
  feather: { icon: Feather, label: "Pióro" },
  crown: { icon: Crown, label: "Korona" },
  coins: { icon: Coins, label: "Monety" },
  gem: { icon: Gem, label: "Klejnot" },
  hammer: { icon: Hammer, label: "Młot" },
  users: { icon: Users, label: "Ludzie" },
  beer: { icon: Beer, label: "Karczma" },
  castle: { icon: Castle, label: "Zamek" },
  church: { icon: Church, label: "Świątynia" },
  tent: { icon: Tent, label: "Obóz" },
  ship: { icon: Ship, label: "Statek" },
  anchor: { icon: Anchor, label: "Kotwica" },
  compass: { icon: Compass, label: "Kompas" },
  map: { icon: MapIcon, label: "Mapa" },
  footpr: { icon: Footprints, label: "Ślady" },
  mountain: { icon: Mountain, label: "Góry" },
  trees: { icon: Trees, label: "Las" },
  bird: { icon: Bird, label: "Ptak" },
  waves: { icon: Waves, label: "Woda" },
  wind: { icon: Wind, label: "Wiatr" },
  rain: { icon: CloudRain, label: "Deszcz" },
  snow: { icon: Snowflake, label: "Mróz" },
  bolt: { icon: Zap, label: "Grom" },
  sun: { icon: Sun, label: "Słońce" },
  moon: { icon: Moon, label: "Księżyc" },
  flame: { icon: Flame, label: "Płomień" },
  sparkles: { icon: Sparkles, label: "Magia" },
  hourglas: { icon: Hourglass, label: "Klepsydra" },
  music: { icon: Music, label: "Muzyka" },
  drum: { icon: Drum, label: "Bęben" },
  bell: { icon: Bell, label: "Dzwon" },
  volume: { icon: Volume2, label: "Dźwięk" },
  archive: { icon: Archive, label: "Archiwum" },
  folder: { icon: FolderOpen, label: "Teczka" },
  pin: { icon: Pin, label: "Pinezka" },
};

/** The emoji the app used to ship as defaults, drawn as their icon. */
const STOCK_EMOJI: Record<string, string> = {
  "🗡": "sword", "🕵": "mask", "🌍": "compass", "👥": "users", "💀": "skull", "💰": "coins", "❓": "question",
  "❔": "question", "📜": "scroll", "⚡": "flame", "🔥": "flame", "💤": "moon", "📁": "archive", "📌": "pin",
  "🎵": "music", "✨": "sparkles", "📂": "folder", "🔊": "volume",
};

export function markKey(value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (MARKS[value]) return value;
  return STOCK_EMOJI[value.replace(/️/g, "").trim()];
}

/** Draws a mark; an emoji the GM picked before marks existed is shown as it is. */
export function Mark({ value, className }: { value: string | undefined; className?: string }) {
  const key = markKey(value);
  if (key) {
    const Icon = MARKS[key].icon;
    return <Icon className={cn("h-[1.1em] w-[1.1em] shrink-0", className)} strokeWidth={1.75} aria-hidden />;
  }
  if (!value) return null;
  return <span className={cn("leading-none", className)} aria-hidden>{value}</span>;
}

export function MarkPicker({ value, onPick, label, className }: { value: string; onPick: (key: string) => void; label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const current = markKey(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${current ? MARKS[current].label : "własny znak"}`}
          className={cn("control-outline inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-[--radius] px-2 text-lg text-highlight", className)}
        >
          <Mark value={value} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <div className="grid grid-cols-8 gap-1" role="group" aria-label={label}>
          {Object.entries(MARKS).map(([key, { icon: Icon, label: name }]) => (
            <button
              key={key}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={key === current}
              onClick={() => {
                onPick(key);
                setOpen(false);
              }}
              className={cn(
                "flex size-9 items-center justify-center rounded-[--radius]",
                key === current ? "control-chosen" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
