import { useId, type CSSProperties } from "react";
import { liquid } from "./liquid";

/** The highest surface, just below the rim of the glass. A full dish keeps a surface that can move. */
const BRIM = 25;

/** A round dish that is `level` percent full. */
export function StepArt({ level, strength }: { level: number; strength: number }) {
  const clip = useId();
  const top = Math.max(BRIM, 208 - level * 2);
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      data-moves=""
      className="w-[min(100%,230px)] overflow-visible"
    >
      <clipPath id={clip}>
        <circle cx="100" cy="100" r="90" />
      </clipPath>
      <circle cx="100" cy="100" r="90" fill="var(--a3)" />
      <g clipPath={`url(#${clip})`}>
        {/* The dish fills by this group, and its waves calm down by the next one. */}
        <g className="fills" style={{ "--deep": `${200 - top + 14}px` } as CSSProperties}>
          <g className="calms" style={{ transformOrigin: `0 ${top}px` }}>
            <path
              className="wave back"
              d={liquid(-60, top - 2, 260, 260, 130, 4)}
              fill="var(--a9)"
              opacity={strength * 0.45}
            />
            <path
              className="wave"
              d={liquid(0, top, 200, 260, 100, 5)}
              fill="var(--a9)"
              opacity={strength}
            />
          </g>
        </g>
      </g>
      <circle cx="100" cy="100" r="94" fill="none" stroke="var(--ink)" strokeWidth="5" />
    </svg>
  );
}
