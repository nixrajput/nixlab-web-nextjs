"use client";

import { useEffect, useRef } from "react";

/** A disc grows with the scroll position until it fills the screen. */
export function Pour({ text }: { text: string }) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const pour = section.current!;
    const pin = pour.querySelector<HTMLElement>(".pin")!;
    const layer = pour.querySelector<HTMLElement>(".lay")!;
    let frame = 0;
    const grow = () => {
      frame = 0;
      const box = pour.getBoundingClientRect();
      const height = pin.offsetHeight;
      const t = Math.min(1, Math.max(0, -box.top / (box.height - height) / 0.82));
      const start = Math.min(innerWidth, height) * 0.16;
      // From the centre of the pinned part to the far corner of the layer.
      const full = Math.hypot(innerWidth / 2, layer.offsetHeight - height / 2) + 4;
      const radius = start + (full - start) * t * t * (3 - 2 * t);
      pour.style.setProperty("--r", `${radius}px`);
    };
    const request = () => {
      frame ||= requestAnimationFrame(grow);
    };
    request();
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", request);
      removeEventListener("resize", request);
    };
  }, []);

  return (
    <section ref={section} className="pour">
      <div className="pin">
        <div className="lay">
          <p className="big">{text}</p>
        </div>
        <div className="lay in" aria-hidden="true">
          <p className="big">{text}</p>
        </div>
      </div>
    </section>
  );
}
