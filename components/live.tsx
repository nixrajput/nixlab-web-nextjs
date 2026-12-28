"use client";

import { useEffect } from "react";

/** Marks each drawing with `data-moves` while it is on the screen. The CSS runs its loops only then. */
export function Live() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter(({ isIntersecting }) => isIntersecting)
          .forEach(({ target }, i) => {
            const { style } = target as HTMLElement;
            if (!style.getPropertyValue("--wait")) style.setProperty("--wait", `${i * 0.45}s`);
          });
        for (const { target, isIntersecting } of entries)
          target.toggleAttribute("data-live", isIntersecting);
      },
      { rootMargin: "-6% 0px" },
    );
    document.querySelectorAll("[data-moves]").forEach((drawing) => observer.observe(drawing));
    return () => observer.disconnect();
  }, []);
  return null;
}
