const INV_VARS = [
  "--inv-base",
  "--inv-base-2",
  "--inv-surface",
  "--inv-ink",
  "--inv-muted",
  "--inv-primary",
  "--inv-primary-deep",
  "--inv-on-primary",
  "--inv-accent",
  "--inv-accent-soft",
  "--inv-on-accent",
  "--inv-line",
  "--inv-envelope",
  "--inv-envelope-deep",
  "--inv-seal",
  "--inv-on-seal",
] as const;

/**
 * Overlays are portalled to `<body>`, outside the themed page root. This
 * copies the invitation theme tokens that `source` inherited onto `target`,
 * so a dialog or toast opened from a themed page keeps the page's theme.
 */
export function copyInvTheme(source: Element, target: HTMLElement): void {
  const computed = getComputedStyle(source);
  for (const name of INV_VARS) {
    const value = computed.getPropertyValue(name);
    if (value) target.style.setProperty(name, value);
  }
}
