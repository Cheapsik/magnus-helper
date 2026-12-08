import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;

/**
 * The active tab's underline is one bar that slides between tabs. Until the bar
 * has measured itself, each active tab keeps its own border. Tabs that do not fit wrap to
 * another row instead of pushing the page sideways on a phone.
 */
const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, ref) => {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [bar, setBar] = React.useState<{ left: number; top: number; width: number } | null>(null);

  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const active = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
      if (!active) return setBar(null);
      const a = active.getBoundingClientRect();
      const l = list.getBoundingClientRect();
      // Over the tab's own 2px bottom border, so wrapped rows get their own underline.
      setBar({
        left: a.left - l.left - list.clientLeft + list.scrollLeft,
        top: a.bottom - l.top - list.clientTop - 2,
        width: a.width,
      });
    };
    measure();
    const mutations = new MutationObserver(measure);
    mutations.observe(list, { subtree: true, childList: true, attributeFilter: ["data-state"] });
    const resizes = new ResizeObserver(measure);
    resizes.observe(list);
    // Tabs change width on their own when the web font arrives.
    list.querySelectorAll('[role="tab"]').forEach((tab) => resizes.observe(tab));
    return () => {
      mutations.disconnect();
      resizes.disconnect();
    };
  }, []);

  return (
    <TabsPrimitive.List
      ref={(node) => {
        listRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      data-tab-indicator={bar ? "" : undefined}
      className={cn(
        "relative inline-flex max-w-full flex-wrap items-end justify-start gap-1 border-b border-border text-secondary-foreground [&[data-tab-indicator]>[data-state=active]]:border-b-transparent",
        className,
      )}
      {...props}
    >
      {children}
      {bar && (
        <span
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 h-0.5 bg-interactive-hover transition-[translate,width] duration-medium ease-standard"
          style={{ translate: `${bar.left}px ${bar.top}px`, width: bar.width }}
        />
      )}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

/** One tab's look, shared by Radix tabs and the link or button rows that act as tabs. */
export const tabClass = (active: boolean) =>
  cn(
    "relative -mb-px inline-flex h-[--h-control] items-center justify-center gap-2 whitespace-nowrap border-b-2 px-3.5 text-[length:--fs-sm] font-medium transition-colors duration-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:text-primary",
    active ? "border-interactive-hover text-foreground" : "border-transparent text-secondary-foreground hover:text-foreground",
  );

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "tab-trigger relative -mb-px inline-flex max-w-full h-[--h-control] items-center justify-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3.5 text-[length:--fs-sm] font-medium transition-colors duration-standard hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 data-[state=active]:border-interactive-hover data-[state=active]:text-foreground [&_svg]:size-4 [&_svg]:text-primary",
      className,
    )}
    {...props}
  >
    {typeof children === "string" ? <span className="truncate">{children}</span> : children}
  </TabsPrimitive.Trigger>
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "motion-reveal mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
