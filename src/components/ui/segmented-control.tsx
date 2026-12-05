import * as React from "react";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";

import { cn } from "@/lib/utils";

export type SegmentOption<T extends string> = {
  value: T;
  label: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
};

type SegmentedControlProps<T extends string> = {
  value: T;
  onValueChange: (value: NoInfer<T>) => void;
  options: readonly SegmentOption<NoInfer<T>>[];
  "aria-label": string;
  size?: "sm" | "default";
  /** Segments share the row's width equally. */
  fill?: boolean;
  disabled?: boolean;
  className?: string;
};

/**
 * One choice out of a few, side by side in a sunken well; the chosen one is pressed in (control-chosen).
 * Radix gives it radio semantics and arrow-key movement.
 */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  size = "default",
  fill,
  disabled,
  className,
  ...aria
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      value={value}
      // Clicking the chosen segment again would clear it; a segmented control always has one.
      onValueChange={(v) => v && onValueChange(v as T)}
      disabled={disabled}
      className={cn("surface-recessed inline-flex gap-[3px] rounded-[--radius] p-[3px]", fill && "flex w-full", className)}
      {...aria}
    >
      {options.map(({ value: v, label, icon: Icon }) => (
        <ToggleGroupPrimitive.Item
          key={v}
          value={v}
          className={cn(
            "control-toggle inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[calc(var(--radius)-1px)] border data-[state=off]:border-transparent font-medium data-[state=off]:text-secondary-foreground transition-colors data-[state=off]:hover:bg-secondary data-[state=off]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45",
            size === "sm" ? "h-[calc(var(--h-control-sm)-8px)] px-2.5 text-[length:--fs-meta]" : "h-[calc(var(--h-control)-8px)] px-3.5 text-[length:--fs-sm]",
            fill && "flex-1",
          )}
        >
          {Icon && <Icon className="h-4 w-4 shrink-0" />}
          {label}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}
