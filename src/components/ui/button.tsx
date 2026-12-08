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
        default: "control-primary font-semibold",
        primary: "control-primary font-semibold",
        destructive: "control-destructive",
        chosen: "control-chosen",
        outline: "control-outline [&_svg]:text-primary",
        secondary: "control-secondary [&_svg]:text-primary",
        ghost: "control-ghost",
        link: "text-primary underline decoration-primary/40 underline-offset-4 hover:text-highlight hover:decoration-highlight",
      },
      size: {
        default: "h-[--h-control] px-3.5",
        sm: "h-[--h-control-sm] px-3",
        lg: "h-[--h-control-lg] px-7 text-[length:--fs-base] font-semibold [&_svg]:size-5",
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
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size, className }), loading && "button-loading");
    if (asChild) {
      return (
        <Slot
          {...{ ...props, disabled }}
          className={classes}
          ref={ref}
          {...(loading && {
            "aria-busy": true,
            "aria-disabled": true,
            tabIndex: -1,
            onClickCapture: (event: React.MouseEvent) => {
              event.preventDefault();
              event.stopPropagation();
            },
            onKeyDownCapture: (event: React.KeyboardEvent) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              event.stopPropagation();
            },
          })}
        />
      );
    }
    return (
      <button
        {...props}
        className={classes}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || props["aria-busy"]}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
