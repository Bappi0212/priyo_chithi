"use client";

import { useEffect } from "react";

/**
 * Tints the browser chrome (Android address bar, iOS status bar) with the
 * invitation theme while the letter is on screen, then restores the previous
 * colour. `generateViewport()` cannot do this: reading `params` there would
 * block the whole route from prerendering, so the colour is applied on the
 * client over the static brand default from the root layout.
 */
export function ThemeColor({ color }: { color: string }) {
  useEffect(() => {
    const existing = Array.from(
      document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'),
    );
    if (existing.length > 0) {
      const previous = existing.map((meta) => meta.content);
      existing.forEach((meta) => {
        meta.content = color;
      });
      return () => {
        existing.forEach((meta, index) => {
          meta.content = previous[index];
        });
      };
    }

    const created = document.createElement("meta");
    created.name = "theme-color";
    created.content = color;
    document.head.append(created);
    return () => created.remove();
  }, [color]);

  return null;
}
