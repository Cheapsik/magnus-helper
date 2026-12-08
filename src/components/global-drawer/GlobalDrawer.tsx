import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ExternalLink, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { DialogOverlay } from "@/components/ui/dialog";
import { focusedElement, hasOpenModal, restoreFocus as returnFocus } from "@/lib/modalFocus";
import { useDrawer, type DrawerEntityType } from "@/context/DrawerContext";
import { CARD_KIND_ROUTES } from "@/lib/cardSchema";
import { cn } from "@/lib/utils";
import { DrawerContent as DrawerContentRenderer } from "@/components/global-drawer/DrawerContent";

type DrawerMode = "desktopPush" | "tabletOverlay" | "mobileSheet";

const DESKTOP_BREAKPOINT = 1200;
const MOBILE_BREAKPOINT = 768;

function resolveDrawerMode(width: number): DrawerMode {
  if (width < MOBILE_BREAKPOINT) {
    return "mobileSheet";
  }
  if (width < DESKTOP_BREAKPOINT) {
    return "tabletOverlay";
  }
  return "desktopPush";
}

function useDrawerMode(): DrawerMode {
  const [mode, setMode] = useState<DrawerMode>(() => {
    if (typeof window === "undefined") {
      return "desktopPush";
    }
    return resolveDrawerMode(window.innerWidth);
  });

  useEffect(() => {
    const onResize = () => setMode(resolveDrawerMode(window.innerWidth));
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return mode;
}

const TYPE_LABELS: Record<DrawerEntityType, string> = {
  hero: "Bohater",
  npc: "NPC",
  monster: "Potwór",
  item: "Przedmiot",
  quest: "Wątek",
  rumorTemplate: "Szablon plotki",
  shopSnapshot: "Zapisany sklep",
};

function fullViewRoute(type: DrawerEntityType, id: string): string {
  switch (type) {
    case "hero":
    case "npc":
    case "monster":
      return `${CARD_KIND_ROUTES[type]}?id=${encodeURIComponent(id)}`;
    case "item":
      return "/inventory";
    case "quest":
      return "/quests";
    case "rumorTemplate":
      return "/rumors";
    case "shopSnapshot":
      return "/shop";
  }
}

function DrawerHeaderBar() {
  const { activeItem, closeDrawer, canGoBack, goBack } = useDrawer();
  const navigate = useNavigate();
  const focusClass = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const label = activeItem?.name ?? "Podgląd";
  const type = activeItem ? TYPE_LABELS[activeItem.type] : "";

  return (
    <header className="sticky top-0 z-10 border-b bg-card/95 px-4 py-3 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        {canGoBack ? (
          <button
            type="button"
            onClick={goBack}
            className={cn("inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-standard hover:bg-accent hover:text-foreground", focusClass)}
            aria-label="Wróć do poprzedniego panelu"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{label}</p>
          {type ? <p className="truncate text-xs text-muted-foreground">{type}</p> : null}
        </div>
        {activeItem ? (
          <button
            type="button"
            onClick={() => {
              navigate(fullViewRoute(activeItem.type, activeItem.id));
              closeDrawer();
            }}
            className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors duration-standard hover:bg-accent hover:text-foreground", focusClass)}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Pełny widok
          </button>
        ) : null}
        <button
          type="button"
          onClick={closeDrawer}
          className={cn("inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-standard hover:bg-accent hover:text-foreground", focusClass)}
          aria-label="Zamknij panel"
          data-drawer-close
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

function DrawerCard({
  index,
  depth,
  isDesktopPush,
  content,
  inactive,
}: {
  /** Position in the stack, oldest first. */
  index: number;
  /** How many panels lie on top of this one; the top panel is 0 and sits flush. */
  depth: number;
  isDesktopPush: boolean;
  content: ReactNode;
  inactive: boolean;
}) {
  const layer = Math.min(depth, 2);
  const offsetPx = layer * 20;
  const scale = 1 - layer * 0.02;

  return (
    <section
      ref={(element) => { if (element) element.inert = inactive; }}
      aria-hidden={inactive || undefined}
      className={cn(
        "absolute inset-0 overflow-hidden rounded-none border-l bg-background shadow-2xl transition-transform duration-medium ease-standard md:rounded-none",
        !isDesktopPush && "border",
      )}
      style={{
        transform: `translateX(${offsetPx}px) scale(${scale})`,
        zIndex: 30 + index,
      }}
    >
      <DrawerHeaderBar />
      <div className="h-[calc(100%-57px)] overflow-y-auto p-4">
        {content}
      </div>
    </section>
  );
}

export function GlobalDrawer() {
  const { isOpen, closeDrawer, finishClose, stack, opener, activeItem } = useDrawer();
  const mode = useDrawerMode();
  const desktop = mode === "desktopPush";
  const panel = useRef<HTMLElement | null>(null);
  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  const wasDesktopOpen = useRef(false);

  const focusTop = useCallback(() => {
    panel.current?.querySelector<HTMLElement>("section:not([aria-hidden]) [data-drawer-close]")?.focus({ preventScroll: true });
  }, []);

  const onOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    focusTop();
  };

  useLayoutEffect(() => {
    if (isOpen) {
      focusTop();
    } else if (wasDesktopOpen.current) {
      const active = focusedElement();
      if (!active || panel.current?.contains(active)) returnFocus(opener);
    }
    wasDesktopOpen.current = desktop && isOpen;
  }, [activeItem, desktop, focusTop, isOpen, mode, opener]);

  useLayoutEffect(() => {
    if (!desktop || isOpen || stack.length === 0) return;
    let cancelled = false;
    const animations = panel.current?.getAnimations?.() ?? [];
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!cancelled) finishClose();
    });
    return () => { cancelled = true; };
  }, [desktop, finishClose, isOpen, stack.length]);

  useEffect(() => {
    if (!desktop || !isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || hasOpenModal()) return;
      event.preventDefault();
      closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeDrawer, desktop, isOpen]);

  const restoreFocus = (event: Event) => {
    event.preventDefault();
    if (!openRef.current) {
      returnFocus(opener);
      finishClose();
    }
  };

  const label = activeItem?.name ?? "Podgląd";
  const layers = (
    <div className="relative h-full overflow-hidden">
      {stack.map((item, index) => (
        <DrawerCard
          key={`${index}-${item.type}-${item.id}`}
          index={index}
          depth={stack.length - 1 - index}
          isDesktopPush={desktop}
          inactive={!isOpen || index !== stack.length - 1}
          content={<DrawerContentRenderer item={item} />}
        />
      ))}
    </div>
  );

  if (desktop) {
    return (
      <aside
        ref={(element) => {
          panel.current = element;
          if (element) element.inert = !isOpen;
        }}
        aria-label={label}
        aria-hidden={!isOpen || undefined}
        data-state={isOpen ? "open" : "closed"}
        className="drawer-push relative h-screen shrink-0 overflow-hidden"
      >
        <div className="absolute inset-y-0 left-0 w-[420px] overflow-hidden border-l bg-background shadow-2xl">
          {layers}
        </div>
      </aside>
    );
  }

  if (mode === "mobileSheet") {
    return (
      <Drawer open={isOpen} onOpenChange={(next) => !next && closeDrawer()} autoFocus>
        <DrawerContent
          ref={(element) => { panel.current = element; }}
          aria-modal="true"
          aria-describedby={undefined}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={restoreFocus}
          overlayClassName="motion-drawer-sheet bg-black/60"
          className="motion-drawer-sheet h-[85dvh] rounded-t-2xl border-0 bg-background p-0"
        >
          <DrawerTitle className="sr-only">{label}</DrawerTitle>
          {layers}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(next) => !next && closeDrawer()}>
      <DialogPrimitive.Portal>
        <DialogOverlay className="z-[109] bg-black/60" />
        <DialogPrimitive.Content
          ref={(element) => { panel.current = element; }}
          aria-modal="true"
          aria-describedby={undefined}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={restoreFocus}
          className="motion-drawer-side fixed right-0 top-0 z-[110] h-screen w-1/2 min-w-[360px] max-w-[520px] overflow-hidden border-l bg-background shadow-2xl outline-none"
        >
          <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>
          {layers}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
