import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { DiceOverlay, type OverlayRequest } from "@/components/dice/DiceOverlay";
import { presentationNotation, type DicePresentation } from "@/lib/dicePresentation";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { DEFAULT_DICE_3D_VISUAL, DICE_3D_VISUAL_STORAGE_KEY, normalizeDice3DVisual } from "@/lib/dice3dVisualSettings";

const PresentationContext = createContext<((roll: DicePresentation) => void) | null>(null);
const options = { global: true, revive: normalizeDice3DVisual };

export function DicePresentationProvider({ children }: { children: ReactNode }) {
  const { key, pathname } = useLocation();
  const [config] = useLocalStorage(DICE_3D_VISUAL_STORAGE_KEY, DEFAULT_DICE_3D_VISUAL, options);
  const reduce = useReducedMotion();
  const [request, setRequest] = useState<(OverlayRequest & { route: string }) | null>(null);
  const runningId = useRef<string | null>(null);
  const present = useCallback((roll: DicePresentation) => {
    if (!config.presentOutsideDicePage || pathname === "/dice") return;
    const notation = presentationNotation(roll.dice);
    if (!notation) {
      runningId.current = null;
      setRequest(null);
      return;
    }
    const animate = !reduce && runningId.current === null;
    runningId.current = animate ? roll.id : null;
    setRequest({ roll, notation: animate ? notation : null, route: key });
  }, [config.presentOutsideDicePage, key, pathname, reduce]);

  useLayoutEffect(() => {
    runningId.current = null;
    setRequest(null);
  }, [key, config.presentOutsideDicePage]);

  const settled = useCallback((id: string) => {
    if (runningId.current === id) runningId.current = null;
  }, []);
  const dismiss = useCallback((id: string) => {
    settled(id);
    setRequest((current) => current?.roll.id === id ? null : current);
  }, [settled]);

  return (
    <PresentationContext.Provider value={config.presentOutsideDicePage ? present : null}>
      {children}
      {request?.route === key && pathname !== "/dice" && config.presentOutsideDicePage && (
        <DiceOverlay key={request.roll.id} request={request} config={config} reduce={reduce} onSettled={settled} onDismiss={dismiss} />
      )}
    </PresentationContext.Provider>
  );
}

export function useDicePresentation() {
  return useContext(PresentationContext);
}
