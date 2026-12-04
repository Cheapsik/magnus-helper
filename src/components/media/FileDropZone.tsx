import { forwardRef, useEffect, useRef, useState, type ClipboardEvent as ReactClipboardEvent, type DragEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/audioStore";
import { matchesAccept } from "@/lib/files";
import { cn } from "@/lib/utils";

type Props = {
  /** The file input's `accept`; dropped and pasted files are checked against it too. */
  accept: string;
  /** Formats named in the error for a file of another kind, e.g. "JPG, PNG, WebP". */
  formats: string;
  maxBytes?: number;
  onFile: (file: File) => void;
  /**
   * Also take a file pasted anywhere on the page (inside a dialog, say), not only while the zone
   * has focus. Text pasted into a text field still goes to the field.
   */
  pasteAnywhere?: boolean;
  disabled?: boolean;
  className?: string;
  /** The zone's content; a function gets whether a file is being dragged over it. */
  children: ReactNode | ((dragging: boolean) => ReactNode);
  "aria-label"?: string;
  title?: string;
};

const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");

const isTextField = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type !== "file"));

/** One way to give the app a file: click to pick, drop it on the zone, or paste it. */
export const FileDropZone = forwardRef<HTMLButtonElement, Props>(function FileDropZone(
  { accept, formats, maxBytes, onFile, pasteAnywhere, disabled, className, children, ...rest },
  ref,
) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const take = (file: File | null | undefined) => {
    if (!file || disabled) return;
    if (!matchesAccept(file, accept)) {
      toast.error(`Nieobsługiwany plik. Obsługiwane formaty: ${formats}.`);
      return;
    }
    if (maxBytes && file.size > maxBytes) {
      toast.error(`Plik jest za duży (maks. ${formatBytes(maxBytes)}).`);
      return;
    }
    onFile(file);
  };
  const latestTake = useRef(take);
  latestTake.current = take;

  useEffect(() => {
    if (!pasteAnywhere) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files[0];
      // Office apps put a picture of copied text on the clipboard too; text into a field wins.
      if (!file || (isTextField(e.target) && e.clipboardData?.types.includes("text/plain"))) return;
      e.preventDefault();
      latestTake.current(file);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [pasteAnywhere]);

  const onZonePaste = (e: ReactClipboardEvent) => {
    const file = e.clipboardData.files[0];
    if (!file || pasteAnywhere) return;
    e.preventDefault();
    take(file);
  };

  return (
    <>
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        data-dragging={dragging || undefined}
        className={cn(className, dragging && "ring-2 ring-ring ring-offset-1 ring-offset-background")}
        onClick={() => input.current?.click()}
        onDragEnter={(e) => hasFiles(e) && (e.preventDefault(), setDragging(true))}
        onDragOver={(e) => hasFiles(e) && e.preventDefault()}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          take(e.dataTransfer.files[0]);
        }}
        onPaste={onZonePaste}
        {...rest}
      >
        {typeof children === "function" ? children(dragging) : children}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
});
