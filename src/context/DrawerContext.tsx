import { focusedElement } from "@/lib/modalFocus";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type DrawerEntityType = "npc" | "monster" | "item" | "quest" | "hero" | "rumorTemplate" | "shopSnapshot";

export interface DrawerStackItem {
  type: DrawerEntityType;
  id: string;
  name?: string;
  data?: unknown;
}

interface DrawerContextValue {
  isOpen: boolean;
  stack: DrawerStackItem[];
  opener: HTMLElement | null;
  openDrawer: (type: DrawerEntityType, id: string, name?: string, data?: unknown) => void;
  closeDrawer: () => void;
  finishClose: () => void;
  goBack: () => void;
  canGoBack: boolean;
  activeItem: DrawerStackItem | null;
}

const MAX_STACK_SIZE = 3;
const DrawerContext = createContext<DrawerContextValue | null>(null);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [{ stack, isOpen, opener }, setDrawer] = useState<{
    stack: DrawerStackItem[];
    isOpen: boolean;
    opener: HTMLElement | null;
  }>({ stack: [], isOpen: false, opener: null });

  const openDrawer = useCallback((type: DrawerEntityType, id: string, name?: string, data?: unknown) => {
    const trigger = focusedElement();
    setDrawer((prev) => ({
      isOpen: true,
      stack: [...(prev.isOpen ? prev.stack : []), { type, id, name, data }].slice(-MAX_STACK_SIZE),
      opener: prev.isOpen ? prev.opener : trigger,
    }));
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawer((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const finishClose = useCallback(() => {
    setDrawer((prev) => prev.isOpen || prev.stack.length === 0
      ? prev
      : { ...prev, stack: [], opener: null });
  }, []);

  const goBack = useCallback(() => {
    setDrawer((prev) => prev.stack.length > 1
      ? { ...prev, stack: prev.stack.slice(0, -1) }
      : { ...prev, isOpen: false });
  }, []);

  const value = useMemo<DrawerContextValue>(
    () => ({
      isOpen,
      stack,
      opener,
      openDrawer,
      closeDrawer,
      finishClose,
      goBack,
      canGoBack: stack.length > 1,
      activeItem: stack.at(-1) ?? null,
    }),
    [closeDrawer, finishClose, goBack, isOpen, openDrawer, opener, stack],
  );

  return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>;
}

export function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error("useDrawer must be used within DrawerProvider");
  }
  return context;
}
