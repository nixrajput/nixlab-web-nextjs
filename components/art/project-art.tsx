import { useId, type CSSProperties } from "react";

function Shop() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label="Illustration: an online shop with products and a cart"
    >
      <rect width="800" height="500" fill="var(--a5)" />
      <circle cx="700" cy="70" r="230" fill="var(--a6)" />
      <rect x="70" y="64" width="660" height="480" rx="20" fill="var(--n1)" />
      <text
        x="100"
        y="112"
        fontFamily="var(--disp)"
        fontWeight="800"
        fontSize="24"
        fill="var(--ink)"
      >
        NixLab Shop
      </text>
      <path
        className="rows"
        d="M335.5 101.5h49M415.5 101.5h33"
        stroke="var(--n6)"
        strokeWidth="11"
      />
      <g>
        <rect x="100" y="138" width="180" height="200" rx="16" fill="var(--a3)" />
        <path d="M150 210h80l-10 70h-60Z" fill="var(--a9)" />
        <path d="M160 210h70l-4 28h-68Z" fill="var(--a10)" />
        <path
          d="M158 280l-8 34M222 280l8 34"
          stroke="var(--ink)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M150 210q-4-44 10-44h60q14 0 10 44" fill="var(--a8)" />
        <rect x="298" y="138" width="180" height="200" rx="16" fill="var(--n3)" />
        <path d="M388 176v110" stroke="var(--ink)" strokeWidth="6" />
        <path d="M344 222q6-52 44-52t44 52Z" fill="var(--ink)" />
        <path d="M356 222h64l22 70H334Z" fill="var(--a5)" />
        <rect x="358" y="284" width="60" height="10" rx="5" fill="var(--ink)" />
        <rect x="100" y="410" width="180" height="140" rx="16" fill="var(--n3)" />
        <rect x="298" y="410" width="180" height="140" rx="16" fill="var(--a3)" />
      </g>
      <g fontFamily="var(--text)" fontSize="17" fontWeight="600" fill="var(--ink)">
        <text x="100" y="366">
          Reading chair
        </text>
        <text x="298" y="366">
          Desk lamp
        </text>
      </g>
      <g fontFamily="var(--text)" fontSize="16" fill="var(--mut)">
        <text x="100" y="389">
          ₹8,499
        </text>
        <text x="298" y="389">
          ₹1,799
        </text>
      </g>
      <rect x="502" y="138" width="228" height="406" fill="var(--n2)" />
      <g fontFamily="var(--text)" fill="var(--ink)">
        <text x="526" y="176" fontSize="20" fontWeight="700">
          Your cart
        </text>
        <text x="586" y="226" fontSize="15" fontWeight="600">
          Reading chair
        </text>
        <text x="586" y="248" fontSize="15">
          ₹8,499
        </text>
        <text x="586" y="296" fontSize="15" fontWeight="600">
          Desk lamp
        </text>
        <text x="586" y="318" fontSize="15">
          ₹1,799
        </text>
        <text x="526" y="380" fontSize="17" fontWeight="700">
          Total
        </text>
        <text x="706" y="380" textAnchor="end" fontSize="17" fontWeight="700">
          ₹10,298
        </text>
      </g>
      <rect x="526" y="206" width="46" height="46" rx="10" fill="var(--a9)" />
      <rect x="526" y="276" width="46" height="46" rx="10" fill="var(--ink)" />
      <rect x="526" y="402" width="180" height="46" rx="23" fill="var(--a9)" />
      <text
        x="616"
        y="431"
        textAnchor="middle"
        fontFamily="var(--text)"
        fontWeight="700"
        fontSize="16"
        fill="var(--on)"
      >
        Check out
      </text>
    </svg>
  );
}

function VideoCall() {
  const clip = useId();
  return (
    <svg viewBox="0 0 800 500" role="img" aria-label="Illustration: a phone in a video call">
      <rect width="800" height="500" fill="var(--a9)" />
      <path d="M0 500V360Q200 250 420 340T800 210V500Z" fill="var(--a10)" />
      <g transform="rotate(7 400 300)">
        <rect x="262" y="34" width="276" height="560" rx="42" fill="#17191a" />
        <clipPath id={clip}>
          <rect x="274" y="46" width="252" height="536" rx="32" />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <rect x="274" y="46" width="252" height="536" fill="var(--al5)" />
          <circle cx="470" cy="130" r="90" fill="#fff6" />
          <path d="M296 582q-4-190 104-190t104 190Z" fill="#17191a" />
          <path d="M372 340h56v70q-28 26-56 0Z" fill="#8a573a" />
          <circle cx="400" cy="290" r="66" fill="#a06a47" />
          <path
            d="M330 300q-12-92 70-92t70 92q-14-10-20-44-44 14-92-6-6 34-28 50Z"
            fill="#1c1412"
          />
          <path
            d="M380 316q20 16 40 0"
            fill="none"
            stroke="#1c1412"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="378" cy="290" r="4.5" fill="#1c1412" />
          <circle cx="422" cy="290" r="4.5" fill="#1c1412" />
          <rect x="426" y="72" width="82" height="112" rx="16" fill="#17191a" />
          <path d="M438 184q0-46 29-46t29 46Z" fill="var(--a8)" />
          <circle cx="467" cy="120" r="19" fill="#c78e66" />
        </g>
        <g>
          <circle cx="332" cy="470" r="27" fill="#ffffffe6" />
          <circle cx="400" cy="470" r="31" fill="#d13a22" />
          <circle cx="468" cy="470" r="27" fill="#ffffffe6" />
        </g>
        <path
          d="M384 474q16-12 32 0"
          stroke="#fff"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        <rect x="326" y="456" width="12" height="20" rx="6" fill="#17191a" />
        <path d="M320 470q12 18 24 0" fill="none" stroke="#17191a" strokeWidth="3" />
        <rect x="455" y="461" width="18" height="17" rx="4" fill="#17191a" />
        <path d="M475 466l8-4v15l-8-4Z" fill="#17191a" />
      </g>
      <circle cx="130" cy="130" r="54" fill="var(--a10)" />
      <circle cx="700" cy="410" r="26" fill="var(--al5)" />
    </svg>
  );
}

function StudyApp() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label="Illustration: a book page with a highlight that becomes a flashcard"
    >
      <rect width="800" height="500" fill="var(--deep)" />
      <circle cx="120" cy="470" r="240" fill="var(--a11)" opacity=".5" />
      <g transform="rotate(-3 300 280)">
        <rect x="110" y="60" width="380" height="520" rx="14" fill="#fbfcfb" />
        <rect x="150" y="104" width="210" height="22" rx="8" fill="#17191a" />
        <path
          className="rows"
          d="M155.5 161.5h289M155.5 187.5h269M155.5 305.5h289M155.5 331.5h251M155.5 357.5h279"
          stroke="#c5c9c6"
          strokeWidth="11"
        />
        <rect x="142" y="204" width="316" height="32" rx="6" fill="var(--al5)" />
        <rect x="142" y="238" width="214" height="32" rx="6" fill="var(--al5)" />
        <path
          className="rows"
          d="M155.5 219.5h289M155.5 253.5h185"
          stroke="#17191a"
          strokeWidth="11"
        />
      </g>
      <path
        d="M470 232C560 214 520 150 584 150"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeDasharray="1 13"
        strokeLinecap="round"
      />
      <g transform="rotate(6 620 260)">
        <rect x="520" y="176" width="236" height="176" rx="20" fill="var(--a7)" />
        <rect x="508" y="160" width="236" height="176" rx="20" fill="#fbfcfb" />
        <text x="532" y="200" fontFamily="var(--text)" fontSize="15" fill="#5e6561">
          Flashcard
        </text>
        <path
          className="rows"
          d="M538.5 226.5h163M538.5 250.5h107"
          stroke="#17191a"
          strokeWidth="13"
        />
        <rect x="532" y="284" width="92" height="32" rx="16" fill="var(--a9)" />
        <rect x="634" y="284" width="86" height="32" rx="16" fill="#e3e7e4" />
      </g>
    </svg>
  );
}

function PortfolioPlatform() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label="Illustration: an editing panel next to the page it changes"
    >
      <rect width="800" height="500" fill="var(--n4)" />
      <path d="M400 0H800V500H400Z" fill="var(--a9)" />
      <rect x="60" y="80" width="330" height="460" rx="18" fill="var(--n1)" />
      <rect x="60" y="80" width="84" height="460" rx="18" fill="#17191a" />
      <path
        className="rows"
        d="M83 117h38M83 177h30M83 207h34"
        stroke="#ffffff55"
        strokeWidth="10"
      />
      <rect x="78" y="142" width="48" height="10" rx="5" fill="#fff" />
      <g fontFamily="var(--text)" fontSize="15" fill="var(--mut)">
        <text x="168" y="124">
          Title
        </text>
        <text x="168" y="204">
          Colour
        </text>
      </g>
      <rect
        x="168"
        y="134"
        width="198"
        height="42"
        rx="10"
        fill="none"
        stroke="var(--n9)"
        strokeWidth="2"
      />
      <text
        x="182"
        y="161"
        fontFamily="var(--text)"
        fontSize="17"
        fontWeight="600"
        fill="var(--ink)"
      >
        Hello, world
      </text>
      <circle cx="186" cy="234" r="17" fill="var(--a9)" />
      <circle cx="186" cy="234" r="23" fill="none" stroke="var(--ink)" strokeWidth="3" />
      <circle cx="234" cy="234" r="17" fill="var(--n7)" />
      <circle cx="278" cy="234" r="17" fill="var(--ink)" />
      <rect x="168" y="284" width="108" height="42" rx="21" fill="var(--ink)" />
      <text
        x="222"
        y="311"
        textAnchor="middle"
        fontFamily="var(--text)"
        fontWeight="700"
        fontSize="15"
        fill="var(--bg)"
      >
        Publish
      </text>
      <rect x="430" y="120" width="330" height="420" rx="18" fill="var(--n1)" />
      <text
        x="462"
        y="208"
        fontFamily="var(--disp)"
        fontWeight="800"
        fontSize="37"
        fill="var(--ink)"
      >
        Hello, world
      </text>
      <path
        className="rows"
        d="M467.5 239.5h229M467.5 263.5h179"
        stroke="var(--n6)"
        strokeWidth="11"
      />
      <rect x="462" y="296" width="120" height="150" rx="14" fill="var(--a9)" />
      <rect x="598" y="296" width="130" height="150" rx="14" fill="var(--a5)" />
      <path
        d="M276 306C360 306 340 200 424 200"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="5"
        strokeDasharray="1 13"
        strokeLinecap="round"
      />
    </svg>
  );
}

const GROCERIES = [
  { name: "Apples", line: 62 },
  { name: "Bread", line: 54 },
  { name: "Milk", line: 38 },
  { name: "Rice", line: 38 },
  { name: "Tea", line: 34 },
];

function Groceries() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label="Illustration: a phone with a grocery list whose items get ticked"
      data-moves=""
    >
      <rect width="800" height="500" fill="var(--a6)" />
      <path d="M0 390Q210 330 420 390T800 370V500H0Z" fill="var(--a7)" />
      <g>
        <circle cx="122" cy="352" r="62" fill="var(--a9)" />
        <circle cx="192" cy="362" r="54" fill="var(--a10)" />
        <path
          d="M124 294q2-26 22-36"
          fill="none"
          stroke="#17191a"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path d="M130 282q34-34 58-6-32 20-58 6Z" fill="var(--deep)" />
        <path
          d="M90 332q6-24 28-28"
          fill="none"
          stroke="#fff9"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </g>
      <g>
        <path d="M606 226l26-46h76l26 46Z" fill="var(--a9)" />
        <rect x="606" y="226" width="128" height="190" rx="8" fill="#fbfcfb" />
        <rect x="626" y="162" width="88" height="22" rx="6" fill="var(--a10)" />
        <path d="M606 300q32-20 64 0t64 0v70q-32 20-64 0t-64 0Z" fill="var(--a8)" />
      </g>
      <g transform="rotate(-4 400 290)">
        <rect x="256" y="34" width="288" height="560" rx="44" fill="#17191a" />
        <rect x="268" y="46" width="264" height="536" rx="34" fill="var(--n1)" />
        <text
          x="292"
          y="112"
          fontFamily="var(--disp)"
          fontWeight="800"
          fontSize="29"
          fill="var(--ink)"
        >
          Groceries
        </text>
        {GROCERIES.map(({ name, line }, i) => (
          <g key={name} transform={`translate(284 ${138 + i * 66})`}>
            <rect width="232" height="54" rx="16" fill="var(--n3)" />
            <circle cx="30" cy="27" r="12" fill="none" stroke="var(--n9)" strokeWidth="3" />
            <text
              x="58"
              y="34"
              fontFamily="var(--text)"
              fontSize="20"
              fontWeight="600"
              fill="var(--ink)"
            >
              {name}
            </text>
            <rect
              className="struck"
              x="56"
              y="26"
              width={line}
              height="3"
              rx="1.5"
              fill="var(--ink)"
              style={{ "--at": i } as CSSProperties}
            />
            <g className="ticked" style={{ "--at": i } as CSSProperties}>
              <circle cx="30" cy="27" r="14" fill="var(--a9)" />
              <path
                d="M24 27l5 5 8-9"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}

const WEEKS = 20;
/** A made-up year: quiet and busy weeks, with less on the weekend. The same picture every time. */
const shade = (week: number, day: number) => {
  const busy = Math.sin(week * 0.55) + Math.sin(week * 1.7 + day * 2.3) + 2;
  return Math.max(0, Math.min(4, Math.round(day % 6 ? busy : busy - 1.6)));
};
/** The days of a week, as one path for each shade. */
const daysOf = (week: number) => {
  const paths: Record<number, string> = {};
  for (let day = 0; day < 7; day++) {
    const place = `M${106 + week * 30} ${272 + day * 30}h13v13h-13z`;
    paths[shade(week, day)] = (paths[shade(week, day)] ?? "") + place;
  }
  return Object.entries(paths);
};

function Dashboard() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label="Illustration: a dashboard with three numbers and a grid of contributions"
      data-moves=""
    >
      <rect width="800" height="500" fill="var(--deep)" />
      <circle cx="690" cy="70" r="210" fill="var(--a11)" opacity=".5" />
      <rect x="70" y="52" width="660" height="480" rx="20" fill="var(--n1)" />
      <circle cx="124" cy="104" r="24" fill="var(--a9)" />
      <circle cx="124" cy="97" r="8.5" fill="#fff" />
      <path d="M108 117q16-18 32 0" fill="#fff" />
      <rect x="164" y="88" width="150" height="13" rx="6.5" fill="var(--ink)" />
      <rect x="164" y="110" width="92" height="10" rx="5" fill="var(--n7)" />
      {[
        "M0 34l24-10 24 8 24-20 24 6 24-18",
        "M0 30l24 4 24-18 24 4 24-14 24 2",
        "M0 22l24 10 24-6 24 2 24-18 24-8",
      ].map((line, i) => (
        <g key={line} transform={`translate(${100 + i * 206} 148)`}>
          <rect width="188" height="92" rx="16" fill="var(--a3)" />
          <rect x="18" y="18" width={[52, 40, 60][i]} height="14" rx="7" fill="var(--a11)" />
          <path
            d={line}
            transform="translate(34 40)"
            fill="none"
            stroke="var(--a9)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      {Array.from({ length: WEEKS }, (_, week) => (
        <g key={week} className="week" style={{ "--at": week } as CSSProperties}>
          {daysOf(week).map(([shade, path]) => (
            <path key={shade} className={`d${shade}`} d={path} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export const projectArt = {
  shop: Shop,
  video: VideoCall,
  study: StudyApp,
  portfolio: PortfolioPlatform,
  grocery: Groceries,
  analytics: Dashboard,
};
