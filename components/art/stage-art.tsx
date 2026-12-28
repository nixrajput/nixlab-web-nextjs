import { useId } from "react";

export function StageArt() {
  const clip = useId();
  return (
    <>
      <svg className="sk" viewBox="0 0 760 760" aria-hidden="true">
        <path className="ln wire" d="M560 604V664H410M190 664H120V478" />
        <rect className="box" pathLength="1" x="60" y="120" width="560" height="358" rx="16" />
        <path
          className="ln"
          pathLength="1"
          d="M60 156H620M160 156V478M82 138h1M100 138h1M118 138h1M82 190h54M82 220h40M82 250h48M186 196h130M186 222h70"
        />
        <path
          className="ln"
          pathLength="1"
          d="M186 380V250H420V380ZM206 366v-40h24v40M250 366v-64h24v64M294 366v-52h24v52M338 366v-80h24v80M382 366v-96h24v96"
        />
        <path className="ln" pathLength="1" d="M186 408H590M186 438H590M186 408V478M590 408V478" />
        <path
          className="ln"
          pathLength="1"
          d="M440 250H590V380H440ZM440 250L590 380M590 250L440 380"
        />
        <rect className="box" pathLength="1" x="452" y="214" width="220" height="430" rx="32" />
        <path
          className="ln"
          pathLength="1"
          d="M534 232h56M474 262H650V424H474ZM474 262L650 424M650 262L474 424M474 452h130M474 478h80"
        />
        <rect className="ln" pathLength="1" x="474" y="572" width="176" height="46" rx="23" />
        <path className="ln" pathLength="1" d="M534 595h56M474 510h176M474 532h120" />
        <rect className="box" pathLength="1" x="190" y="544" width="220" height="150" rx="16" />
        <path className="ln" pathLength="1" d="M212 576h70M212 602h96M212 628h60M212 654h84" />
        <ellipse className="ln" pathLength="1" cx="358" cy="590" rx="30" ry="10" />
        <path
          className="ln"
          pathLength="1"
          d="M328 590v64a30 10 0 0 0 60 0v-64M328 612a30 10 0 0 0 60 0M328 634a30 10 0 0 0 60 0"
        />
        <g className="hd">
          <rect x="55" y="115" width="10" height="10" />
          <rect x="615" y="115" width="10" height="10" />
          <rect x="55" y="473" width="10" height="10" />
          <rect x="667" y="209" width="10" height="10" />
          <rect x="447" y="639" width="10" height="10" />
          <rect x="667" y="639" width="10" height="10" />
          <rect x="185" y="539" width="10" height="10" />
          <rect x="185" y="689" width="10" height="10" />
          <rect x="405" y="689" width="10" height="10" />
        </g>
      </svg>
      <svg className="rim-back" viewBox="0 0 760 760" aria-hidden="true">
        <circle r="380" />
      </svg>
      <svg
        className="real"
        viewBox="0 0 760 760"
        role="img"
        aria-label="Illustration: an order placed in a mobile app goes through the backend and appears in the web app"
      >
        {/* Wider than the drawing, because the lens can reach past its edge. */}
        <rect x="-40" y="-40" width="840" height="840" fill="var(--a9)" />
        <path d="M-40 574L800 286V800H-40Z" fill="var(--a10)" />
        <path
          d="M560 604V664H410M190 664H120V478"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinejoin="round"
          opacity=".55"
        />
        <g>
          <rect x="60" y="120" width="560" height="358" rx="16" fill="#fafcfa" />
          <path d="M60 136a16 16 0 0 1 16-16H604a16 16 0 0 1 16 16v20H60Z" fill="#17191a" />
          <g fill="#fa75ad">
            <circle cx="82" cy="138" r="5" />
            <circle cx="100" cy="138" r="5" />
            <circle cx="118" cy="138" r="5" />
          </g>
          <path d="M60 156H160V478H76a16 16 0 0 1-16-16Z" fill="#ffe6ee" />
          <g className="t-small" fontSize="14" fill="#5e6561">
            <text x="80" y="224">
              Products
            </text>
            <text x="80" y="252">
              Clients
            </text>
          </g>
          <rect x="70" y="176" width="80" height="26" rx="13" fill="#c10570" />
          <text className="t-small" x="80" y="194" fontSize="14" fontWeight="700" fill="#fff">
            Orders
          </text>
          <text className="t-head" x="186" y="204" fontSize="24" fontWeight="750" fill="#232825">
            Orders today
          </text>
          <g fontSize="24" fontWeight="750" fill="#c10570" textAnchor="end">
            <text className="n1" x="430" y="204">
              41
            </text>
            <text className="n2" x="430" y="204">
              42
            </text>
          </g>
          <text className="t-small" x="186" y="228" fontSize="14" fill="#5e6561">
            Live from the shop and the app
          </text>
          <rect x="186" y="246" width="234" height="136" rx="12" fill="#f4f6f5" />
          <g fill="#ffa4c6">
            <rect x="206" y="326" width="24" height="42" rx="5" />
            <rect x="250" y="302" width="24" height="66" rx="5" />
            <rect x="294" y="314" width="24" height="54" rx="5" />
            <rect x="338" y="286" width="24" height="82" rx="5" />
          </g>
          <rect className="tr bar" x="382" y="266" width="24" height="102" rx="5" fill="#c10570" />
          <clipPath id={clip}>
            <rect x="180" y="392" width="420" height="86" />
          </clipPath>
          <g clipPath={`url(#${clip})`} fontSize="14" fill="#232825">
            <g className="tr new">
              <rect x="186" y="396" width="266" height="38" rx="10" fill="#ffe6ee" />
              <circle cx="204" cy="415" r="6" fill="#c10570" />
              <text className="t-new" x="220" y="420" fontWeight="700">
                New: reading chair
              </text>
              <text className="t-small" x="442" y="420" textAnchor="end" fontWeight="700">
                ₹8,499
              </text>
            </g>
            <g className="tr old">
              <g className="t-small">
                <circle cx="204" cy="459" r="6" fill="#aab1ad" />
                <text x="220" y="464">
                  Desk lamp
                </text>
                <text x="442" y="464" textAnchor="end">
                  ₹1,799
                </text>
              </g>
            </g>
          </g>
        </g>
        <g>
          <rect x="190" y="544" width="220" height="150" rx="16" fill="#17191a" />
          <g fontFamily="ui-monospace,Menlo,monospace">
            <text className="t-api" x="210" y="580" fontSize="14" fontWeight="700" fill="#fff">
              API
            </text>
          </g>
          <g className="t-small" fontSize="13.5" fill="#cfd4d1">
            <text x="210" y="610">
              Sign-in
            </text>
            <text x="210" y="636">
              Payments
            </text>
            <text x="210" y="662">
              Orders
            </text>
          </g>
          <g className="t-small" fill="#5fd39c">
            <circle cx="292" cy="605" r="4.5" />
            <circle cx="292" cy="631" r="4.5" />
            <circle cx="292" cy="657" r="4.5" />
          </g>
          <g className="tr db">
            <path d="M326 590v70a32 11 0 0 0 64 0v-70Z" fill="#fa75ad" />
            <path
              d="M326 612a32 11 0 0 0 64 0M326 636a32 11 0 0 0 64 0"
              fill="none"
              stroke="#17191a"
              strokeWidth="4"
            />
            <ellipse cx="358" cy="590" rx="32" ry="11" fill="#ffcfdf" />
          </g>
        </g>
        <g>
          <rect x="452" y="214" width="220" height="430" rx="32" fill="#17191a" />
          <rect x="460" y="222" width="204" height="414" rx="25" fill="#fafcfa" />
          <rect x="538" y="231" width="48" height="9" rx="4.5" fill="#17191a" />
          <rect x="474" y="256" width="176" height="168" rx="18" fill="#ffcfdf" />
          <path d="M526 344h72l-7 46h-58Z" fill="#c10570" />
          <path d="M522 344q-6-60 14-60h52q20 0 14 60" fill="#fa75ad" />
          <path
            d="M534 390l-6 22M590 390l6 22"
            stroke="#17191a"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <text className="t-item" x="474" y="458" fontSize="19" fontWeight="750" fill="#232825">
            Reading chair
          </text>
          <text className="t-price" x="474" y="484" fontSize="16" fontWeight="600" fill="#af1567">
            ₹8,499
          </text>
          <g fill="#cfd4d1">
            <rect x="474" y="502" width="170" height="8" rx="4" />
            <rect x="474" y="520" width="120" height="8" rx="4" />
          </g>
          <g className="tr buy">
            <rect x="474" y="572" width="176" height="46" rx="23" fill="#c10570" />
            <text
              className="t-buy"
              x="562"
              y="601"
              textAnchor="middle"
              fontSize="16"
              fontWeight="700"
              fill="#fff"
            >
              Place order
            </text>
          </g>
          <circle className="tr tap" cx="562" cy="595" r="30" fill="#fff" />
          <g className="tr done">
            <rect x="474" y="572" width="176" height="46" rx="23" fill="#10754d" />
            <path
              className="t-tick"
              d="M494 595l7 7 12-14"
              fill="none"
              stroke="#fff"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text className="t-done" x="524" y="601" fontSize="16" fontWeight="700" fill="#fff">
              Order placed
            </text>
          </g>
        </g>
        <circle className="rim" r="380" />
      </svg>
      <svg className="orders" viewBox="0 0 760 760" aria-hidden="true">
        <circle className="pk1" r="11" />
        <circle className="pk2" r="11" />
      </svg>
    </>
  );
}
