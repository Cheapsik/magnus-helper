/**
 * Whether a file fits an `accept` attribute value ("image/*", "image/png", ".mp3", …). The browser's
 * picker filters by it, but a dropped or pasted file skips the picker, so it is checked again here.
 */
export function matchesAccept(file: { name: string; type: string }, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .some((rule) =>
      rule.startsWith(".") ? name.endsWith(rule) : rule.endsWith("/*") ? type.startsWith(rule.slice(0, -1)) : rule !== "" && type === rule,
    );
}
