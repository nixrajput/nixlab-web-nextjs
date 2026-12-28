import { useId, type CSSProperties } from "react";
import { liquid } from "./liquid";

/** The bubbles in the tube: radius and opacity. They have the same distance from each other. */
const BUBBLES = [4, 2.5, 3.5, 2, 4, 3, 2.5, 3.5, 2];

function Siphon() {
  const id = useId();
  return (
    <svg
      viewBox="0 0 560 320"
      role="img"
      aria-label="Illustration: a glass tube copies the dye of one flask into another, up to the same level"
      data-moves=""
    >
      <clipPath id={`${id}prod`}>
        <path d="M69 70V206a15 15 0 0 0 15 15H198a15 15 0 0 0 15-15V70Z" />
      </clipPath>
      <clipPath id={`${id}staging`}>
        <path d="M351 116V244a15 15 0 0 0 15 15H480a15 15 0 0 0 15-15V116Z" />
      </clipPath>
      <rect width="560" height="320" rx="28" fill="var(--a5)" />
      <path d="M0 262H560V292a28 28 0 0 1-28 28H28a28 28 0 0 1-28-28Z" fill="var(--a7)" />

      <g clipPath={`url(#${id}prod)`}>
        <path className="wave" d={liquid(66, 146, 150, 224, 100, 3)} fill="var(--a9)" />
      </g>
      <path
        d="M66 82V206a18 18 0 0 0 18 18H198a18 18 0 0 0 18-18V82"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <rect x="62" y="224" width="158" height="40" rx="4" fill="var(--ink)" />

      {/* What pours out of the tube. The rising dye covers it, because both have the same colour. */}
      <rect x="406" y="190" width="12" height="62" fill="var(--a9)" />
      <g clipPath={`url(#${id}staging)`}>
        <g className="rises">
          <path className="wave" d={liquid(348, 184, 150, 320, 100, 3)} fill="var(--a9)" />
        </g>
      </g>
      <path
        d="M348 128V244a18 18 0 0 0 18 18H480a18 18 0 0 0 18-18V128"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M160 196V74a40 40 0 0 1 40-40H372a40 40 0 0 1 40 40V196"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="22"
      />
      <path
        d="M160 200V74a40 40 0 0 1 40-40H372a40 40 0 0 1 40 40V200"
        fill="none"
        stroke="var(--a9)"
        strokeWidth="12"
      />
      {BUBBLES.map((radius, i) => (
        <circle
          key={i}
          className="bubble"
          r={radius}
          fill="var(--al5)"
          style={{ "--at": i / BUBBLES.length } as CSSProperties}
        />
      ))}
      <g className="t-flask" fontFamily="var(--text)" fontWeight="700" fontSize="17">
        <text x="141" y="250" textAnchor="middle" fill="var(--bg)">
          prod
        </text>
        <text x="423" y="291" textAnchor="middle" fill="var(--ink)">
          staging
        </text>
      </g>
    </svg>
  );
}

/** Two layers of stars. A layer repeats after its width, so its loop has no seam. */
const STARS = [
  { width: 280, className: "near", size: 5, stars: [40, 58, 150, 26, 214, 118, 96, 176] },
  { width: 140, className: "far", size: 2.9, stars: [22, 96, 78, 40, 118, 206] },
];
/** All stars of a layer as one path: each one is a line without length and with a round end. */
const sky = (width: number, stars: number[]) => {
  let path = "";
  for (let shift = 0; shift <= 560; shift += width)
    for (let i = 0; i < stars.length; i += 2) path += `M${stars[i] + shift} ${stars[i + 1]}h0`;
  return path;
};

/** What the timer shows, one after the other. The ring needs the same time for each. */
const LEFT = ["2h", "90m", "1h", "30m"];

function Keepwake() {
  const id = useId();
  return (
    <svg
      viewBox="0 0 560 320"
      role="img"
      aria-label="Illustration: a laptop stays awake at night while its timer runs down from two hours"
      data-moves=""
    >
      <clipPath id={`${id}card`}>
        <rect width="560" height="320" rx="28" />
      </clipPath>
      <clipPath id={`${id}right`}>
        <rect x="279.5" y="80" width="80" height="144" />
      </clipPath>
      <clipPath id={`${id}left`}>
        <rect x="200.5" y="80" width="80" height="144" />
      </clipPath>
      <rect width="560" height="320" rx="28" fill="var(--night)" />
      <g stroke="#fff" strokeLinecap="round" clipPath={`url(#${id}card)`}>
        {STARS.map(({ width, className, size, stars }) => (
          <path
            key={className}
            className={`stars ${className}`}
            d={sky(width, stars)}
            strokeWidth={size}
          />
        ))}
      </g>
      <path d="M0 262H560V292a28 28 0 0 1-28 28H28a28 28 0 0 1-28-28Z" fill="var(--a11)" />
      <ellipse cx="280" cy="272" rx="190" ry="12" fill="var(--night)" opacity=".45" />
      <rect className="glow" x="136" y="46" width="288" height="206" rx="30" fill="var(--al5)" />
      <rect x="150" y="60" width="260" height="184" rx="16" fill="#0f1111" />
      <rect x="160" y="70" width="240" height="164" rx="8" fill="var(--al5)" />
      <path d="M118 244H442l14 20a8 8 0 0 1-7 12H111a8 8 0 0 1-7-12Z" fill="#dfe4e1" />
      <rect x="240" y="244" width="80" height="8" rx="4" fill="#aab1ad" />
      <circle cx="280" cy="152" r="54" fill="none" stroke="#fff" strokeWidth="13" />
      {/* Each half of the ring turns out of its own window. So the ring gets shorter with a transform only. */}
      <g fill="none" stroke="var(--a9)" strokeWidth="13">
        <g clipPath={`url(#${id}right)`}>
          <path className="arc second" d="M279.06 98.01A54 54 0 1 1 279.06 205.99" />
        </g>
        <g clipPath={`url(#${id}left)`}>
          <path className="arc first" d="M280.94 205.99A54 54 0 1 1 280.94 98.01" />
        </g>
      </g>
      <circle cx="280" cy="98" r="6.5" fill="var(--a9)" />
      <circle className="arc head" cx="280" cy="98" r="6.5" fill="var(--a9)" />
      <g textAnchor="middle" fontFamily="var(--disp)" fontWeight="800" fontSize="32" fill="#17191a">
        {LEFT.map((time, i) => (
          <text
            key={time}
            className="left-over"
            x="280"
            y="163"
            style={{ "--at": i } as CSSProperties}
          >
            {time}
          </text>
        ))}
      </g>
    </svg>
  );
}

const PICTURES = [
  { sky: "var(--a7)", hill: "var(--a9)" },
  { sky: "var(--a9)", hill: "var(--deep)" },
  { sky: "var(--deep)", hill: "var(--a8)" },
  { sky: "var(--a8)", hill: "var(--a10)" },
];

function Carousel() {
  return (
    <svg
      viewBox="0 0 560 320"
      role="img"
      aria-label="Illustration: picture cards that slide past each other, with a row of dots below"
      data-moves=""
    >
      <clipPath id="carousel-card">
        <rect width="560" height="320" rx="28" />
      </clipPath>
      <rect width="560" height="320" rx="28" fill="var(--a5)" />
      <g clipPath="url(#carousel-card)">
        <circle cx="280" cy="140" r="190" fill="var(--a4)" />
        {PICTURES.map(({ sky, hill }, i) => (
          <g key={sky} className="card-slide" style={{ "--at": i } as CSSProperties}>
            <rect x="-92" y="-92" width="184" height="184" rx="22" fill="var(--n1)" />
            <rect x="-80" y="-80" width="160" height="112" rx="13" fill={sky} />
            <circle cx="38" cy="-44" r="15" fill="var(--al5)" />
            <path
              d="M-80 6Q-44-46-8-8T80-22V19a13 13 0 0 1-13 13H-67a13 13 0 0 1-13-13Z"
              fill={hill}
            />
            <rect x="-80" y="48" width="96" height="11" rx="5.5" fill="var(--ink)" />
            <rect x="-80" y="68" width="60" height="9" rx="4.5" fill="var(--n7)" />
          </g>
        ))}
      </g>
      {PICTURES.map(({ sky }, i) => (
        <g key={sky} transform={`translate(${238 + i * 28} 286)`}>
          <circle r="5" fill="var(--a8)" />
          <circle
            className="dot-on"
            r="8"
            fill="var(--a9)"
            style={{ "--at": i } as CSSProperties}
          />
        </g>
      ))}
    </svg>
  );
}

/** An answer and the next question, at the end of one branch. */
function Branch({ x, className }: { x: number; className: string }) {
  return (
    <g className={`branch ${className}`}>
      <path
        d={
          x < 280
            ? "M280 74V90a18 18 0 0 1-18 18H168a18 18 0 0 0-18 18V140"
            : "M280 74V90a18 18 0 0 0 18 18H392a18 18 0 0 1 18 18V140"
        }
        fill="none"
        stroke="var(--a8)"
        strokeWidth="5"
      />
      <rect x={x - 96} y="132" width="192" height="96" rx="22" fill="#fbfcfb" />
      {[150, 128, 84].map((width, i) => (
        <rect
          key={width}
          className="streams"
          x={x - 74}
          y={154 + i * 20}
          width={width}
          height="10"
          rx="5"
          fill={i ? "#c5c9c6" : "#17191a"}
          style={{ "--at": i } as CSSProperties}
        />
      ))}
      <rect x={x - 12} y="242" width="108" height="42" rx="21" fill="var(--a9)" />
      <rect x={x + 8} y="258" width="66" height="10" rx="5" fill="#fff" />
    </g>
  );
}

function Threads() {
  return (
    <svg
      viewBox="0 0 560 320"
      role="img"
      aria-label="Illustration: a chat message with two answers, each on its own branch"
      data-moves=""
    >
      <rect width="560" height="320" rx="28" fill="var(--night)" />
      <Branch x={150} className="one" />
      <Branch x={410} className="two" />
      <rect x="196" y="26" width="168" height="48" rx="24" fill="var(--a9)" />
      <rect x="222" y="45" width="116" height="10" rx="5" fill="#fff" />
    </svg>
  );
}

function Checks() {
  return (
    <svg
      viewBox="0 0 560 320"
      role="img"
      aria-label="Illustration: a plug tries three sockets, and each one gets a check mark"
      data-moves=""
    >
      <clipPath id="checks-card">
        <rect width="560" height="320" rx="28" />
      </clipPath>
      <rect width="560" height="320" rx="28" fill="var(--a6)" />
      <g clipPath="url(#checks-card)">
        <circle cx="70" cy="320" r="190" fill="var(--a5)" />
        <rect x="296" y="34" width="222" height="252" rx="26" fill="#17191a" />
        {[88, 160, 232].map((y, i) => (
          <g key={y}>
            <rect x="314" y={y - 28} width="186" height="56" rx="16" fill="#ffffff1f" />
            <rect x="328" y={y - 13} width="26" height="8" rx="4" fill="#000" />
            <rect x="328" y={y + 5} width="26" height="8" rx="4" fill="#000" />
            <rect x="374" y={y - 5} width={[70, 52, 62][i]} height="10" rx="5" fill="#ffffff8c" />
            <circle cx="474" cy={y} r="13" fill="none" stroke="#ffffff66" strokeWidth="3" />
            <g className={`checked c${i + 1}`}>
              <circle cx="474" cy={y} r="15" fill="var(--a9)" />
              <path
                d={`M467 ${y}l5 5 9-10`}
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        ))}
        <g className="plug">
          <path d="M-120 0H176" stroke="var(--ink)" strokeWidth="9" />
          <rect x="236" y="-13" width="42" height="8" rx="3" fill="var(--n9)" />
          <rect x="236" y="5" width="42" height="8" rx="3" fill="var(--n9)" />
          <rect x="166" y="-24" width="78" height="48" rx="14" fill="var(--a9)" />
          <path d="M190-9v18M204-9v18" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

export const productArt = {
  siphon: Siphon,
  keepwake: Keepwake,
  flutter_carousel_widget: Carousel,
  "ai-sdk-threads": Threads,
  "mcp-vitest": Checks,
};
