import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

/** `shown` is fully visible; `incoming` loads on top of it and fades in once it has loaded. */
type Layers = { shown: string | null; incoming: string | null; loaded: boolean };

const presentMs = () => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dur-present")) || 700;

/**
 * An image that changes without a blank frame: the previous picture stays until the next one has loaded, then the
 * next fades in over it. Never more than two images; a change mid-way drops the one that was still loading, and a
 * failed or removed image clears at once rather than leaving an older picture up. `className` sizes each image as a
 * plain `<img>` would be sized.
 */
export function CrossfadeImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const reduce = useReducedMotion();
  const [layers, setLayers] = useState<Layers>(() => ({ shown: null, incoming: src || null, loaded: false }));
  const settle = useRef<number>();
  const current = useRef(layers);
  current.current = layers;

  useEffect(() => () => window.clearTimeout(settle.current), []);

  useEffect(() => {
    window.clearTimeout(settle.current);
    setLayers((prev) => {
      if (!src) return { shown: null, incoming: null, loaded: false };
      // A picture that already finished loading counts as shown, so A → B → C keeps at most two.
      const shown = prev.incoming && prev.loaded ? prev.incoming : prev.shown;
      if (src === shown) return { shown, incoming: null, loaded: false };
      if (src === prev.incoming) return prev;
      return { shown, incoming: src, loaded: false };
    });
  }, [src]);

  const loaded = useCallback((url: string) => {
    if (current.current.incoming !== url || current.current.loaded) return;
    setLayers((prev) => (prev.incoming === url && !prev.loaded ? { ...prev, loaded: true } : prev));
    window.clearTimeout(settle.current);
    const promote = () => setLayers((prev) => (prev.incoming === url ? { shown: url, incoming: null, loaded: false } : prev));
    if (reduce) promote();
    else settle.current = window.setTimeout(promote, presentMs());
  }, [reduce]);

  const failed = useCallback((url: string) => {
    setLayers((prev) => (prev.incoming === url || prev.shown === url ? { shown: null, incoming: null, loaded: false } : prev));
  }, []);

  const { shown, incoming } = layers;
  const target = incoming ?? shown;
  if (!target) return null;
  return (
    <div className="grid place-items-center">
      {[shown, incoming].map((url) =>
        url ? (
          <img
            key={url}
            src={url}
            alt={url === target ? alt : ""}
            aria-hidden={url === target ? undefined : true}
            data-layer={url === incoming ? "incoming" : "shown"}
            onLoad={url === incoming ? () => loaded(url) : undefined}
            // A → B → A while B fades: A is the same, already loaded element, and the browser will not fire load again.
            ref={url === incoming ? (img) => img?.complete && img.naturalWidth > 0 && loaded(url) : undefined}
            onError={() => failed(url)}
            className={cn(
              "[grid-area:1/1]",
              className,
              url === incoming && (layers.loaded ? "opacity-100 transition-opacity duration-present ease-enter" : "opacity-0"),
            )}
          />
        ) : null,
      )}
    </div>
  );
}
