import { useEffect, useState, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** False during a component's first render and true after it: what was on screen at load stays still. */
export function useBooted(): boolean {
  const [booted, setBooted] = useState(false);
  useEffect(() => setBooted(true), []);
  return booted;
}

type Tag = "div" | "section" | "aside" | "h1" | "h3" | "p" | "span";

/**
 * Plays `motion` if it mounts while `enabled` (pass `useBooted()`), so content arriving later enters and content
 * already there on load does not. Decided once at mount: re-renders and sync updates never replay it, and a `key`
 * change (another scene, another handout) is what makes it enter again. Leaving is always immediate.
 */
export function Entrance({
  as: Element = "div",
  enabled,
  motion = "motion-reveal",
  className,
  ...rest
}: { as?: Tag; enabled: boolean; motion?: string } & HTMLAttributes<HTMLElement>) {
  const [enter] = useState(enabled);
  return <Element className={cn(className, enter && motion) || undefined} {...rest} />;
}
