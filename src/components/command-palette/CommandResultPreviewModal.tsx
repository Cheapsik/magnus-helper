import type { Ref } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { renderEntityPreview, type EntityPreviewType } from "@/components/global-drawer/DrawerContent";

interface CommandResultPreviewModalProps {
  type: EntityPreviewType;
  id: string;
  title: string;
  closeButtonRef: Ref<HTMLButtonElement>;
  onClose: () => void;
  onOpenFullPage: () => void;
}

export function CommandResultPreviewModal({ type, id, title, closeButtonRef, onClose, onOpenFullPage }: CommandResultPreviewModalProps) {
  return (
    <div className="motion-reveal flex min-h-0 flex-1 flex-col">
      <div className="border-b px-4 py-3">
        <DialogPrimitive.Title className="truncate text-sm font-semibold">{title || "Podglad elementu"}</DialogPrimitive.Title>
        <DialogPrimitive.Description className="text-xs text-muted-foreground">
          Podglad wyniku wyszukiwania
        </DialogPrimitive.Description>
      </div>
      <div className="flex-1 overflow-y-auto p-4">{renderEntityPreview(type, id)}</div>
      <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
        <Button ref={closeButtonRef} type="button" variant="outline" onClick={onClose}>
          Zamknij
        </Button>
        <Button type="button" onClick={onOpenFullPage}>
          Przejdz do podstrony
        </Button>
      </div>
    </div>
  );
}
