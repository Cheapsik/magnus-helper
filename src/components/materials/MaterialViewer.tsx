import { useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ZoomableImage } from "@/components/media/ZoomableImage";
import { MarkdownView } from "@/components/editor/MarkdownView";
import type { Material } from "@/lib/sharedCampaigns";

/**
 * A material on the full screen. The image zooms and pans; with `materials` given, arrows and the
 * side buttons step to the previous and next one.
 */
export function MaterialViewer({
  material,
  imageUrl,
  onClose,
  materials = [],
  onNavigate,
}: {
  material: Material | null;
  imageUrl?: string;
  onClose: () => void;
  materials?: Material[];
  onNavigate?: (material: Material) => void;
}) {
  const index = material ? materials.findIndex((m) => m.id === material.id) : -1;
  const prev = index > 0 ? materials[index - 1] : undefined;
  const next = index >= 0 && index < materials.length - 1 ? materials[index + 1] : undefined;
  const browsing = Boolean(onNavigate) && index >= 0 && materials.length > 1;

  useEffect(() => {
    if (!browsing || !onNavigate) return;
    const onKey = (e: KeyboardEvent) => {
      const to = e.key === "ArrowLeft" ? prev : e.key === "ArrowRight" ? next : undefined;
      if (!to || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      onNavigate(to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [browsing, prev, next, onNavigate]);

  const side = "absolute top-1/2 z-10 -translate-y-1/2 bg-black/50 text-white hover:bg-black/70 disabled:opacity-0";

  return (
    <Dialog open={Boolean(material)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-screen max-w-none flex-col gap-0 rounded-none border-0 bg-black p-0 sm:rounded-none">
        <div className="flex items-baseline gap-3 px-4 pb-2 pt-4 pr-14">
          <DialogTitle className="truncate text-lg text-white">{material?.title}</DialogTitle>
          {browsing && (
            <span className="shrink-0 text-sm tabular-nums text-white/60">
              {index + 1} / {materials.length}
            </span>
          )}
        </div>
        <DialogDescription className="sr-only">
          {imageUrl ? "Kółko myszy lub gest szczypania przybliża, przeciąganie przesuwa, klawisze + − 0. " : ""}
          {browsing ? "Strzałki w lewo i w prawo przechodzą między materiałami." : ""}
        </DialogDescription>
        <div className="relative min-h-0 flex-1">
          {imageUrl ? (
            <ZoomableImage key={imageUrl} src={imageUrl} alt={material?.title ?? ""} className="h-full w-full" />
          ) : (
            // A text-only material (a letter, a riddle) gets the whole screen, in a readable column.
            material?.body && (
              <div className="h-full overflow-y-auto px-14 py-6">
                <MarkdownView markdown={material.body} mentions="label" className="mx-auto max-w-prose !text-[length:--fs-base] text-white/90" />
              </div>
            )
          )}
          {browsing && (
            <>
              <Button size="icon" variant="ghost" className={`${side} left-2`} disabled={!prev} onClick={() => prev && onNavigate?.(prev)} aria-label="Poprzedni materiał (←)">
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button size="icon" variant="ghost" className={`${side} right-2`} disabled={!next} onClick={() => next && onNavigate?.(next)} aria-label="Następny materiał (→)">
                <ChevronRight className="h-5 w-5" />
              </Button>
            </>
          )}
        </div>
        {imageUrl && material?.body && (
          <MarkdownView markdown={material.body} mentions="label" className="max-h-[30vh] shrink-0 overflow-y-auto px-4 py-3 text-white/90" />
        )}
      </DialogContent>
    </Dialog>
  );
}
