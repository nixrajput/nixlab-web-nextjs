"use client";

import { useRef, type PointerEvent } from "react";
import { isCalm } from "@/lib/look";

/** The big footer word. Its letters get wider near the pointer. */
export function Word() {
  const word = useRef<HTMLDivElement>(null);
  const letters = () => [...word.current!.children] as HTMLElement[];

  const widen = (event: PointerEvent) => {
    if (isCalm()) return;
    const pull = letters().map((letter) => {
      const box = letter.getBoundingClientRect();
      const distance = (event.clientX - (box.left + box.width / 2)) / innerWidth;
      return Math.exp(-distance * distance * 40);
    });
    const mean = pull.reduce((sum, n) => sum + n, 0) / pull.length;
    letters().forEach((letter, i) => {
      const stretch = Math.max(52, Math.min(150, 88 + (pull[i] - mean) * 62));
      letter.style.setProperty("--s", `${stretch}%`);
    });
  };

  return (
    <div
      ref={word}
      className="word"
      aria-hidden="true"
      onPointerMove={widen}
      onPointerLeave={() => letters().forEach((letter) => letter.style.removeProperty("--s"))}
    >
      {[..."NixLab"].map((letter) => (
        <span key={letter}>{letter}</span>
      ))}
    </div>
  );
}
