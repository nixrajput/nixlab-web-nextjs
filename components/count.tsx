"use client";

import { useEffect, useRef } from "react";
import { isCalm, onLook } from "@/lib/look";

const text = (value: number) => value.toLocaleString("en");
/** From 0.9 s for a small number to 2 s for a big one. */
const timeFor = (value: number) =>
  Math.min(2000, Math.max(900, 500 + 330 * Math.log10(Math.max(1, value))));

type Props = {
  value: number;
  /** Shows "160 / 160". Both sides count. */
  pair?: boolean;
};

/**
 * The final number is always in the page, for search engines and screen readers, and it reserves the width.
 * While it waits and counts it is transparent, and a copy for the eyes only runs on top of it.
 * A number that is on the screen before this script runs is already there to read, so it does not count.
 * In a list, the bar of the same row grows with it (`--grown`).
 */
export function Count({ value, pair }: Props) {
  const root = useRef<HTMLSpanElement>(null);
  const copy = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const number = root.current!;
    const shown = copy.current!;
    const row = number.closest("li");
    let frame = 0;
    const paint = (part: number) => {
      for (const side of shown.children) side.textContent = text(Math.round(value * part));
      row?.style.setProperty("--grown", `${part}`);
    };
    const finish = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const side of shown.children) side.textContent = "";
      row?.style.setProperty("--grown", "1");
      number.dataset.count = "done";
    };
    const run = () => {
      const start = performance.now();
      number.dataset.count = "runs";
      const tick = (now: number) => {
        const t = Math.max(0, (now - start) / timeFor(value));
        if (t >= 1) return finish();
        paint(1 - (1 - t) ** 4);
        frame = requestAnimationFrame(tick);
      };
      paint(0);
      frame = requestAnimationFrame(tick);
    };
    let atStart = true;
    const observer = new IntersectionObserver((entries) => {
      // WebKit and Firefox can still call this after disconnect().
      if (number.dataset.count === "done") return;
      // The first report has the start position. Read the window from it too: on a phone, innerHeight forces a layout.
      if (atStart) {
        atStart = false;
        // rootBounds is null only in a frame of another site, and the CSP allows no frame.
        const { boundingClientRect: box, rootBounds } = entries[0];
        if (box.bottom > 0 && box.top < rootBounds!.height) return finish();
        number.dataset.count = "waits";
      }
      // On a busy page, the browser reports several changes in one call. The last one counts.
      if (!entries.at(-1)!.isIntersecting) return;
      observer.disconnect();
      run();
    });
    const look = () => {
      if (isCalm()) finish();
    };
    if (isCalm()) finish();
    else observer.observe(number);
    const forget = onLook(look);
    return () => {
      forget();
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [value]);

  return (
    <span ref={root} className="count" data-count="">
      <span>{pair ? `${text(value)} / ${text(value)}` : text(value)}</span>
      <span ref={copy} aria-hidden="true" className={pair ? "pair" : undefined}>
        <span />
        {pair && <span />}
      </span>
    </span>
  );
}
