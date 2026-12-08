import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";

import { cn } from "@/lib/utils";

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      "surface-recessed peer h-[1.125rem] w-[1.125rem] shrink-0 rounded-[3px] ring-offset-background transition-colors duration-standard ease-standard hover:border-rim-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 data-[state=checked]:surface-interactive data-[state=checked]:border-primary data-[state=indeterminate]:surface-interactive data-[state=indeterminate]:border-primary",
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="selection-indicator flex items-center justify-center text-current">
      {/* Lucide's check path, drawn in on checking. */}
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M20 6 9 17l-5-5" pathLength={1} className="check-draw" />
      </svg>
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
