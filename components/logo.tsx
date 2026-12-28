import { useId } from "react";

/** The word as outlines, with even gaps. The disc edge is in the middle of the gap between "Nix" and "Lab". */
const WORD =
  "M12.56 45.62H18.78V30.74H18.85L27 45.62H36.82V26.38H30.59L30.56 40.89H30.52L22.54 26.38H12.56ZM39.82 45.62H46.02V28.79H39.82ZM39.82 23.41V27.29H46.02V23.41ZM48.22 45.62H55.25L59.13 39.74L63.18 45.62H70.3L63.55 37.21L70.19 28.79H63.16L59.47 34.66L55.59 28.79H48.47L55.07 37.21ZM73.7 45.62H89.53V41.5H79.95V26.38H73.7ZM99.33 45.83Q100.57 45.83 101.68 45.64Q102.8 45.45 103.71 45.12Q104.62 44.8 105.27 44.38Q105.92 43.97 106.24 43.51L106.74 45.62H112.02V35.41Q112.02 33.04 110.83 31.55Q109.64 30.05 107.34 29.34Q105.04 28.62 101.68 28.62Q100.03 28.62 98.41 28.85Q96.79 29.09 95.4 29.55Q94 30.02 92.98 30.76Q91.95 31.5 91.51 32.52L97.43 34.64Q97.74 33.91 98.39 33.47Q99.04 33.02 99.91 32.82Q100.78 32.61 101.71 32.61Q102.99 32.61 103.91 32.86Q104.83 33.1 105.33 33.61Q105.82 34.13 105.82 34.97V35.36H99.54Q97.5 35.36 95.95 35.66Q94.39 35.95 93.34 36.57Q92.29 37.19 91.76 38.16Q91.23 39.13 91.23 40.5Q91.23 41.93 91.77 42.95Q92.31 43.97 93.36 44.61Q94.41 45.24 95.91 45.53Q97.4 45.83 99.33 45.83ZM100.57 42.06Q99.87 42.06 99.29 41.97Q98.72 41.88 98.3 41.69Q97.88 41.49 97.67 41.16Q97.45 40.82 97.45 40.3Q97.45 39.77 97.66 39.43Q97.86 39.08 98.26 38.9Q98.65 38.72 99.24 38.64Q99.83 38.56 100.58 38.56H105.7V40.27Q105.32 40.76 104.53 41.17Q103.74 41.59 102.71 41.83Q101.68 42.06 100.57 42.06ZM114.82 45.62H120.59L121 43.15V23.25H114.82ZM127.49 45.73Q131.45 45.73 133.58 43.47Q135.71 41.21 135.71 37.16Q135.71 33.11 133.58 30.88Q131.45 28.65 127.49 28.65Q123.76 28.65 121.04 30.2Q118.32 31.75 118.32 33.27L120.98 35.89Q120.98 34.64 122.34 33.71Q123.7 32.78 125.44 32.78Q127.35 32.78 128.4 33.74Q129.44 34.7 129.44 37.2Q129.44 39.71 128.4 40.67Q127.35 41.62 125.44 41.62Q123.7 41.62 122.34 40.69Q120.98 39.75 120.98 38.47L118.32 41.13Q118.32 42.65 121.04 44.19Q123.76 45.73 127.49 45.73Z";

const N = "M10 0H22.5V2.63L49.5 45.8V0H62V72H49.5V69.37L22.5 26.2V72H10Z";

export function Logo() {
  const clip = useId();
  const word = useId();
  return (
    <svg className="mark" viewBox="0 0 144 72" aria-hidden="true">
      <clipPath id={clip}>
        <circle className="lens" cx="36" cy="36" r="36" />
      </clipPath>
      <path id={word} d={WORD} />
      <circle className="lens" cx="36" cy="36" r="36" fill="var(--a9)" />
      <use href={`#${word}`} className="over" clipPath={`url(#${clip})`} />
    </svg>
  );
}

/** The icon: a disc in the text colour, cut by an N with the weight of the word's N. The same N is in app/icon.svg,
 *  app/apple-icon.png, app/favicon.ico and app/privacy/opengraph-image.png. */
export function Disc({ className }: { className?: string }) {
  const mask = useId();
  return (
    <svg className={className} viewBox="0 0 72 72" aria-hidden="true">
      <mask id={mask}>
        <circle cx="36" cy="36" r="36" fill="#fff" />
        <path d={N} fill="#000" />
      </mask>
      <rect width="72" height="72" fill="currentColor" mask={`url(#${mask})`} />
    </svg>
  );
}
