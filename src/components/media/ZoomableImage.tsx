import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fitView, zoomAt, type MapView } from "@/lib/maps";
import { cn } from "@/lib/utils";

/** The whole image in view, never blown up past its own size. */
function fitted(vw: number, vh: number, w: number, h: number): MapView {
  const v = fitView(vw, vh, w, h);
  return v.scale <= 1 ? v : { scale: 1, x: (vw - w) / 2, y: (vh - h) / 2 };
}

const isTextField = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement);

/**
 * An image to look at closely: wheel or pinch to zoom, drag to pan, double click to switch between
 * the whole image and its actual size; keys + − 0 and the buttons do the same. Zoom math is the map's.
 * Give it a `key` per image: a new image starts from a fresh fit.
 */
export function ZoomableImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState<MapView | null>(null);
  // While true the image follows the box size; any zoom or pan by the user turns it off.
  const [fit, setFit] = useState(true);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (fit && natural && size.w && size.h) setView(fitted(size.w, size.h, natural.w, natural.h));
  }, [fit, natural, size]);

  const zoom = useCallback((factor: number, px?: number, py?: number) => {
    setFit(false);
    setView((v) => (v ? zoomAt(v, factor, px ?? size.w / 2, py ?? size.h / 2) : v));
  }, [size]);

  const toggleActualSize = (px: number, py: number) => {
    if (!view || !natural) return;
    if (!fit) return setFit(true);
    // Already at actual size (a small image): go to double instead.
    zoom(view.scale >= 1 ? 2 : 1 / view.scale, px, py);
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTextField(e.target)) return;
      if (e.key === "+" || e.key === "=") zoom(1.25);
      else if (e.key === "-") zoom(0.8);
      else if (e.key === "0") setFit(true);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !view) return;
    // A mouse moving with no button down missed its pointerup; stop dragging instead of panning.
    if (e.pointerType === "mouse" && e.buttons === 0) return void pointers.current.delete(e.pointerId);
    const next = local(e);
    const others = [...pointers.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    pointers.current.set(e.pointerId, next);
    setFit(false);
    if (others.length === 1) {
      // Pinch: scale by the change in finger distance, around the midpoint, and follow the midpoint.
      const o = others[0];
      const before = Math.hypot(prev.x - o.x, prev.y - o.y) || 1;
      const after = Math.hypot(next.x - o.x, next.y - o.y);
      const mid = { x: (next.x + o.x) / 2, y: (next.y + o.y) / 2 };
      setView((v) => (v ? zoomAt({ ...v, x: v.x + (next.x - prev.x) / 2, y: v.y + (next.y - prev.y) / 2 }, after / before, mid.x, mid.y) : v));
    } else if (others.length === 0) {
      setView((v) => (v ? { ...v, x: v.x + next.x - prev.x, y: v.y + next.y - prev.y } : v));
    }
  };

  const endPointer = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);
  const percent = view ? Math.round(view.scale * 100) : 100;

  return (
    <div
      ref={box}
      className={cn("relative touch-none select-none overflow-hidden", fit ? "cursor-zoom-in" : "cursor-grab active:cursor-grabbing", className)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, local(e));
      }}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onLostPointerCapture={endPointer}
      onDoubleClick={(e) => {
        const p = local(e);
        toggleActualSize(p.x, p.y);
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
        className={cn("absolute left-0 top-0 max-w-none origin-top-left", !view && "invisible")}
        style={view ? { transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` } : undefined}
      />
      <div className="absolute bottom-3 right-3 flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
        <span className="min-w-[3.5rem] rounded-[--radius] bg-black/60 px-2 py-1 text-center text-xs tabular-nums text-white/80" aria-live="polite">
          {percent}%
        </span>
        <Button size="icon-sm" variant="secondary" onClick={() => zoom(0.8)} aria-label="Oddal (−)">
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button size="icon-sm" variant="secondary" onClick={() => zoom(1.25)} aria-label="Przybliż (+)">
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button size="icon-sm" variant="secondary" onClick={() => setFit(true)} disabled={fit} aria-label="Pokaż cały obraz (0)">
          <Maximize className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
