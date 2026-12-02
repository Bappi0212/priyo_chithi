import type { KeyboardEvent } from "react";

/**
 * Arrow-key navigation for a row of `role="radio"` / `role="tab"` items with a
 * roving tabindex. Moves focus and activates the target (selection follows
 * focus, as the WAI-ARIA patterns recommend for short lists).
 */
export function handleRovingKeyDown(
  event: KeyboardEvent<HTMLElement>,
  itemSelector: string,
  orientation: "horizontal" | "vertical" = "horizontal",
): void {
  const keys =
    orientation === "horizontal"
      ? { prev: "ArrowLeft", next: "ArrowRight", altPrev: "ArrowUp", altNext: "ArrowDown" }
      : { prev: "ArrowUp", next: "ArrowDown", altPrev: "ArrowLeft", altNext: "ArrowRight" };
  const { key } = event;
  if (
    key !== keys.prev &&
    key !== keys.next &&
    key !== keys.altPrev &&
    key !== keys.altNext &&
    key !== "Home" &&
    key !== "End"
  ) {
    return;
  }

  const items = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(itemSelector),
  ).filter((item) => !item.hasAttribute("disabled"));
  if (items.length === 0) return;

  const current = items.indexOf(document.activeElement as HTMLElement);
  let next = current;
  if (key === "Home") next = 0;
  else if (key === "End") next = items.length - 1;
  else if (key === keys.prev || key === keys.altPrev)
    next = current <= 0 ? items.length - 1 : current - 1;
  else next = current === items.length - 1 ? 0 : current + 1;

  event.preventDefault();
  items[next]?.focus();
  items[next]?.click();
}
