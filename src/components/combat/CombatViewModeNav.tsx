import { cn } from "@/lib/utils";
import { tabClass } from "@/components/ui/tabs";

export type CombatViewMode = "walka" | "karty" | "presety";

const MODES: { id: CombatViewMode; label: string }[] = [
  { id: "walka", label: "Walka" },
  { id: "karty", label: "Karty" },
  { id: "presety", label: "Presety" },
];

interface CombatViewModeNavProps {
  value: CombatViewMode;
  onChange: (mode: CombatViewMode) => void;
}

export function CombatViewModeNav({ value, onChange }: CombatViewModeNavProps) {
  return (
    <nav
      className="flex gap-1 overflow-x-auto border-b border-border scrollbar-none"
      aria-label="Tryb trackera"
    >
      {MODES.map((mode) => {
        const active = value === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onChange(mode.id)}
            aria-pressed={active}
            className={cn(tabClass(active), "shrink-0")}
          >
            {mode.label}
          </button>
        );
      })}
    </nav>
  );
}
