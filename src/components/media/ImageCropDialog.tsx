import { useEffect, useRef, useState } from "react";
import ReactCrop, { centerCrop, makeAspectCrop, type PercentCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cropToCanvas } from "@/lib/images";

const ARIA_LABELS = {
  cropArea: "Obszar kadru: strzałki przesuwają (Shift — szybciej)",
  nwDragHandle: "Lewy górny róg kadru",
  nDragHandle: "Górna krawędź kadru",
  neDragHandle: "Prawy górny róg kadru",
  eDragHandle: "Prawa krawędź kadru",
  seDragHandle: "Prawy dolny róg kadru",
  sDragHandle: "Dolna krawędź kadru",
  swDragHandle: "Lewy dolny róg kadru",
  wDragHandle: "Lewa krawędź kadru",
};

/**
 * Lets the GM pick the part of an image to keep. Loaded on demand (default export, for React.lazy).
 * `aspect` locks the frame's proportions (1 for portraits); without it the frame is free.
 */
export default function ImageCropDialog({
  file,
  aspect,
  title,
  maxSide,
  onCancel,
  onCrop,
}: {
  file: File | null;
  aspect?: number;
  title: string;
  /** The longest side of the result, in pixels. */
  maxSide: number;
  onCancel: () => void;
  onCrop: (canvas: HTMLCanvasElement) => void;
}) {
  const [url, setUrl] = useState<string>();
  const [crop, setCrop] = useState<PercentCrop>();
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setCrop(undefined);
    if (!file) return;
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  const start = (img: HTMLImageElement) => {
    const { naturalWidth: w, naturalHeight: h } = img;
    setCrop(aspect ? centerCrop(makeAspectCrop({ unit: "%", width: 90 }, aspect, w, h), w, h) : { unit: "%", x: 0, y: 0, width: 100, height: 100 });
  };

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Przeciągnij ramkę lub jej narożniki. Z klawiatury: Tab do ramki, strzałki ją przesuwają.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center rounded-md bg-black/40 p-2 [--rc-border-color:hsl(var(--ring))] [--rc-focus-color:hsl(var(--ring))]">
          {url && (
            <ReactCrop crop={crop} aspect={aspect} keepSelection ruleOfThirds minWidth={16} ariaLabels={ARIA_LABELS} onChange={(_, percent) => setCrop(percent)}>
              <img
                ref={image}
                src={url}
                alt="Kadrowany obraz"
                className="max-h-[60vh] w-auto"
                onLoad={(e) => start(e.currentTarget)}
                onError={() => {
                  toast.error("Nie udało się wczytać obrazu");
                  onCancel();
                }}
              />
            </ReactCrop>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Anuluj
          </Button>
          <Button type="button" disabled={!crop} onClick={() => crop && image.current && onCrop(cropToCanvas(image.current, crop, maxSide))}>
            Zastosuj
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
