let region: HTMLElement | null = null;

/**
 * Reads `text` to screen reader users without moving focus (a polite live region).
 * shortcut: the region sits in <body>, so a Radix modal that hides its siblings also hides it;
 * mount a region inside the dialog if announcements are ever needed there.
 */
export function announce(text: string): void {
  if (typeof document === "undefined") return;
  if (!region?.isConnected) {
    region = document.createElement("div");
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.className = "sr-only";
    document.body.appendChild(region);
  }
  const target = region;
  // Emptied first and filled a moment later, so the same text twice is read twice.
  target.textContent = "";
  window.setTimeout(() => { target.textContent = text; }, 50);
}
