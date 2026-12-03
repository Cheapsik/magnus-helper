import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[--radius] text-[length:--fs-sm] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 disabled:saturate-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
  {
    variants: {
      variant: {
        // The look of each control comes from the theme (src/styles); these names say what it is for.
        default: "control-primary font-serif text-[calc(var(--fs-sm)*1.12)]",
        primary: "control-primary font-serif text-[calc(var(--fs-sm)*1.12)]",
        destructive: "control-destructive",
        chosen: "control-primary control-chosen",
        outline: "control-outline [&_svg]:text-primary",
        secondary: "control-secondary [&_svg]:text-primary",
        ghost: "control-ghost",
        link: "text-primary underline decoration-primary/40 underline-offset-4 hover:text-highlight hover:decoration-highlight",
      },
      size: {
        default: "h-[--h-control] px-3.5",
        sm: "h-[--h-control-sm] px-3",
        lg: "h-[--h-control-lg] px-7 font-display text-[1.375rem] font-semibold tracking-[0.01em] [&_svg]:size-5",
        icon: "h-[--h-control] w-[--h-control]",
        "icon-sm": "h-[--h-control-sm] w-[--h-control-sm]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
