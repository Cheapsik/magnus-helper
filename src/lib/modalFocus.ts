export function hasOpenModal() {
  return document.querySelector([
    'dialog[open]',
    '[aria-modal="true"]:not([data-state="closed"])',
    '[role="dialog"][data-state="open"]:not([aria-modal="false"])',
    '[role="alertdialog"][data-state="open"]',
  ].join(", ")) !== null;
}

export function focusedElement() {
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body ? active : null;
}

export function restoreFocus(target: HTMLElement | null) {
  target?.focus({ preventScroll: true });
  if (!focusedElement()) document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus({ preventScroll: true });
}
