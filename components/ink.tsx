"use client";

import { useEffect } from "react";

/** Tells each `.btn` where the pointer came in, so the CSS ink grows from that point. */
export function Ink() {
  useEffect(() => {
    const enter = (event: PointerEvent) => {
      const button = (event.target as Element).closest<HTMLElement>(".btn");
      if (!button || button.contains(event.relatedTarget as Node | null)) return;
      const box = button.getBoundingClientRect();
      button.style.setProperty("--mx", `${event.clientX - box.left}px`);
      button.style.setProperty("--my", `${event.clientY - box.top}px`);
    };
    document.addEventListener("pointerover", enter);
    return () => document.removeEventListener("pointerover", enter);
  }, []);
  return null;
}
