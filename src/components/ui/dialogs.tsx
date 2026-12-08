import { useState, useSyncExternalStore } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { focusedElement, restoreFocus } from "@/lib/modalFocus";

/**
 * In-app replacements for window.confirm/prompt, which render as a white system box and block
 * the page. Callable from any handler; <DialogHost /> (mounted once in App) shows them.
 */

type Options = { description?: string; confirmLabel?: string };
type Request =
  | ({ kind: "confirm"; id: number; title: string; destructive?: boolean; resolve: (ok: boolean) => void } & Options)
  | ({ kind: "prompt"; id: number; title: string; defaultValue?: string; resolve: (value: string | null) => void } & Options);

type DialogSnapshot = { request: Request; open: boolean; opener: HTMLElement | null };

let current: DialogSnapshot | null = null;
let nextId = 0;
const listeners = new Set<() => void>();

function publish(snapshot: DialogSnapshot | null) {
  current = snapshot;
  for (const listener of listeners) listener();
}

function resolve(request: Request, result: boolean | string | null) {
  if (request.kind === "confirm") request.resolve(result === true);
  else request.resolve(typeof result === "string" ? result : null);
}

function settle(request: Request, result: boolean | string | null): void {
  if (!current?.open || current.request !== request) return;
  publish({ ...current, open: false });
  resolve(request, result);
}

function show(request: Request): void {
  const active = focusedElement();
  const opener = current && (!active || active.closest("[data-dialog-host]")) ? current.opener : active;
  if (current?.open) resolve(current.request, null);
  publish({ request, open: true, opener });
}

/** Resolves true when the GM confirms; Escape or "Anuluj" resolve false. */
export function confirmDialog(title: string, options: Options & { destructive?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => show({ kind: "confirm", id: ++nextId, title, ...options, resolve }));
}

/** Resolves with the typed text, or null when cancelled. */
export function promptDialog(title: string, options: Options & { defaultValue?: string } = {}): Promise<string | null> {
  return new Promise((resolve) => show({ kind: "prompt", id: ++nextId, title, ...options, resolve }));
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function DialogHost() {
  const dialog = useSyncExternalStore(subscribe, () => current);
  if (!dialog) return null;
  const { request, open, opener } = dialog;

  return (
    <AlertDialog key={request.id} open={open} onOpenChange={(next) => !next && settle(request, null)}>
      <DialogBody
        request={request}
        open={open}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (current === dialog && !open) {
            restoreFocus(opener);
            publish(null);
          }
        }}
      />
    </AlertDialog>
  );
}

function DialogBody({ request, open, onCloseAutoFocus }: {
  request: Request;
  open: boolean;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const [value, setValue] = useState(request.kind === "prompt" ? request.defaultValue ?? "" : "");
  const panelProps = {
    "data-dialog-host": "",
    ref: (element: HTMLDivElement | null) => {
      if (element) element.inert = !open;
    },
    onCloseAutoFocus,
  };
  const header = (
    <AlertDialogHeader>
      <AlertDialogTitle className="text-balance">{request.title}</AlertDialogTitle>
      <AlertDialogDescription className={request.description ? undefined : "sr-only"}>
        {request.description || (request.kind === "confirm" ? "Potwierdź lub anuluj operację." : "Wpisz wartość i zapisz lub anuluj.")}
      </AlertDialogDescription>
    </AlertDialogHeader>
  );

  if (request.kind === "confirm") {
    return (
      <AlertDialogContent {...panelProps}>
        {header}
        <AlertDialogFooter>
          <AlertDialogCancel>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            className={request.destructive ? buttonVariants({ variant: "destructive" }) : undefined}
            onClick={() => settle(request, true)}
          >
            {request.confirmLabel ?? "Tak"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    );
  }

  return (
    <AlertDialogContent {...panelProps}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          settle(request, value);
        }}
      >
        {header}
        <Input value={value} onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.target.select()} aria-label={request.title} />
        <AlertDialogFooter>
          <AlertDialogCancel type="button">Anuluj</AlertDialogCancel>
          <Button type="submit">{request.confirmLabel ?? "Zapisz"}</Button>
        </AlertDialogFooter>
      </form>
    </AlertDialogContent>
  );
}
