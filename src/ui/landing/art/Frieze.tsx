/**
 * The 12 km road from Malti to the Bazar Samiti, Samastipur, as a Mithila (Madhubani) frieze: the
 * approved reference art (design/landing2/barah-kilometre.html), ported unchanged to JSX. Ids carry
 * an `lp-` prefix so they never meet the farmer art's `fa-` patterns on the same page.
 * Groups marked `draw` are painted by the road's timeline (stroke-dashoffset, then fill-opacity);
 * `data-x` is where each group sits in frieze units, `data-t` forces its time. Without JavaScript
 * the frieze is simply drawn, in a side-scrolling strip.
 */
const INK = {
  stroke: "#1B1712",
  strokeWidth: 3,
  fill: "none",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function Frieze() {
  return (
    <svg id="lp-frieze" className="lp-frieze" viewBox="0 0 5600 400" {...INK} aria-hidden="true" focusable="false">
      <defs>
      <pattern id="lp-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#1B1712" strokeWidth="1.6"/></pattern>
      <pattern id="lp-scales" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 0a8 8 0 0 0 16 0M-8 6a8 8 0 0 0 16 0M8 6a8 8 0 0 0 16 0" fill="none" stroke="#1B1712" strokeWidth="1.4"/></pattern>
      <g id="lp-plant"><path d="M0 0C-4 -40 4 -70 0 -110"/><path d="M0 -18C-30 -22 -40 -44 -36 -58C-18 -54 -4 -40 0 -18Z" fill="#2F7A3E"/><path d="M0 -40C30 -44 40 -66 36 -80C18 -76 4 -62 0 -40Z" fill="#2F7A3E"/><path d="M0 -66C-24 -70 -31 -88 -28 -99C-14 -96 -3 -84 0 -66Z" fill="#2F7A3E"/><circle cx="0" cy="-118" r="9" fill="#E5A823"/><circle cx="0" cy="-118" r="3" fill="#1B1712"/></g>
      <g id="lp-leaf"><path d="M0 -196C-12 -184 -12 -170 0 -160C12 -170 12 -184 0 -196Z" fill="#F3EEDD"/></g>
      <g id="lp-bird"><path d="M-22 0C-20 -19 10 -21 22 -7L36 -11L27 0C19 15 -9 15 -22 0Z" fill="#24356F"/><circle cx="16" cy="-6" r="2.4" fill="#F3EEDD"/><path d="M-22 0L-44 -9M-22 2L-46 4M-22 4L-42 15"/></g>
      <g id="lp-tree"><path d="M-11 0C-8 -44 -8 -70 -12 -104M11 0C8 -44 8 -70 12 -104"/><path d="M-4 -8V-96M4 -8V-96" strokeWidth="1.6"/><circle cx="0" cy="-160" r="64" fill="#2F7A3E"/><circle cx="0" cy="-160" r="54"/><use href="#lp-leaf"/><use href="#lp-leaf" transform="rotate(60 0 -160)"/><use href="#lp-leaf" transform="rotate(120 0 -160)"/><use href="#lp-leaf" transform="rotate(180 0 -160)"/><use href="#lp-leaf" transform="rotate(240 0 -160)"/><use href="#lp-leaf" transform="rotate(300 0 -160)"/><circle cx="0" cy="-160" r="10" fill="#E5A823"/></g>
      <g id="lp-fish"><path d="M-18 8L4 28L-18 48L-10 28Z" fill="#C8321B"/><path d="M4 28C24 2 78 2 100 28C78 54 24 54 4 28Z" fill="#E5A823"/><path d="M14 28C32 11 66 11 78 28C66 45 32 45 14 28Z" fill="url(#lp-scales)"/><path d="M78 13C83 22 83 34 78 43"/><circle cx="88" cy="25" r="4" fill="#1B1712"/></g>
      <g id="lp-ray"><path d="M-9 -47L0 -70L9 -47Z" fill="#C8321B"/></g>
      <g id="lp-sun"><use href="#lp-ray"/><use href="#lp-ray" transform="rotate(30)"/><use href="#lp-ray" transform="rotate(60)"/><use href="#lp-ray" transform="rotate(90)"/><use href="#lp-ray" transform="rotate(120)"/><use href="#lp-ray" transform="rotate(150)"/><use href="#lp-ray" transform="rotate(180)"/><use href="#lp-ray" transform="rotate(210)"/><use href="#lp-ray" transform="rotate(240)"/><use href="#lp-ray" transform="rotate(270)"/><use href="#lp-ray" transform="rotate(300)"/><use href="#lp-ray" transform="rotate(330)"/><circle r="44" fill="#E5A823"/><circle r="36"/><path d="M-24 -8C-18 -16 -8 -16 -3 -8C-8 -2 -18 -2 -24 -8ZM3 -8C8 -16 18 -16 24 -8C18 -2 8 -2 3 -8Z" fill="#F3EEDD"/><circle cx="-13" cy="-8" r="2.6" fill="#1B1712"/><circle cx="13" cy="-8" r="2.6" fill="#1B1712"/><path d="M0 -4V10M-12 18C-4 26 4 26 12 18"/></g>
      <g id="lp-lotus"><path d="M0 0V-22"/><g transform="translate(0 -22)"><path id="lp-pet" d="M0 0C-10 -12 -7 -28 0 -36C7 -28 10 -12 0 0Z" fill="#C8321B"/><use href="#lp-pet" transform="rotate(-48)"/><use href="#lp-pet" transform="rotate(48)"/></g></g>
      <g id="lp-ms"><path d="M-26 0V-48a26 26 0 0 1 52 0V0Z" fill="#F3EEDD"/><path d="M-26 -42v-6a26 26 0 0 1 52 0v6Z" fill="#E5A823"/></g>
      <g id="lp-parwal"><path d="M0 0V10"/><path d="M0 10C11 20 11 44 0 56C-11 44 -11 20 0 10Z" fill="#2F7A3E"/><path d="M0 16V50" stroke="#F3EEDD" strokeWidth="2"/></g>
      </defs>

      {/* the road itself is always there */}
      <rect x="0" y="296" width="5600" height="76" fill="#C9B07A" stroke="none"/>
      <path d="M0 296H5600M0 303H5600M0 365H5600M0 372H5600"/>
      <path d="M0 334H5600" stroke="#F3EEDD" strokeWidth="4" strokeDasharray="26 22" strokeLinecap="butt"/>
      <rect x="0" y="372" width="5600" height="28" fill="url(#lp-hatch)" stroke="none"/>
      <g fontSize="22" textAnchor="middle" fill="#1B1712">
      <use href="#lp-ms" x="700" y="296"/><text x="700" y="285">0</text>
      <use href="#lp-ms" x="1400" y="296"/><text x="1400" y="285">3</text>
      <use href="#lp-ms" x="2100" y="296"/><text x="2100" y="285">6</text>
      <use href="#lp-ms" x="2800" y="296"/><text x="2800" y="285">9</text>
      <use href="#lp-ms" x="3760" y="296"/><text x="3760" y="285">12</text>
      </g>

      {/* Malti: hut, sun, parwal trellis */}
      <g className="draw" data-x="140" transform="translate(140 296)">
      <path d="M0 0V-92H170V0Z" fill="#F3EEDD"/><path d="M8 -8V-84H162V-8"/>
      <path d="M64 0V-62H106V0Z" fill="#24356F"/>
      <circle cx="30" cy="-50" r="7" fill="#C8321B"/><circle cx="140" cy="-50" r="7" fill="#C8321B"/>
      <path d="M-22 -92L85 -176L192 -92Z" fill="#E5A823"/><path d="M-4 -98L85 -166L174 -98Z" fill="url(#lp-hatch)"/>
      </g>
      <g className="draw" data-x="470"><use href="#lp-sun" x="470" y="92"/></g>
      <g className="draw" data-x="750" transform="translate(750 296)">
      <path d="M0 0V-156M6 0V-156M180 0V-156M186 0V-156M-10 -156H196M-10 -149H196"/>
      <path d="M3 -150C34 -118 62 -172 93 -140S152 -118 183 -150"/>
      <use href="#lp-parwal" x="34" y="-136"/><use href="#lp-parwal" x="74" y="-150"/><use href="#lp-parwal" x="116" y="-134"/><use href="#lp-parwal" x="154" y="-128"/>
      <path d="M52 -146C44 -132 52 -122 62 -124C64 -134 60 -142 52 -146ZM134 -132C126 -118 134 -108 144 -110C146 -120 142 -128 134 -132Z" fill="#2F7A3E"/>
      </g>
      <g className="draw" data-x="990"><use href="#lp-plant" x="990" y="296"/></g>

      {/* km 3 to 6: pond, the first question */}
      <g className="draw qm" data-x="1540" fill="#C8321B" fontSize="92"><text x="1560" y="150">?</text></g>
      <g className="draw" data-x="1450" transform="translate(1450 296) scale(.8)">
      <ellipse cx="170" cy="-46" rx="172" ry="42" fill="#24356F"/><ellipse cx="170" cy="-46" rx="160" ry="33"/>
      <use href="#lp-fish" transform="translate(60 -76) scale(.72)"/><use href="#lp-fish" transform="translate(300 -22) scale(-.62 .62)"/>
      <use href="#lp-lotus" x="20" y="-70"/><use href="#lp-lotus" x="326" y="-74"/>
      </g>

      {/* km 6 to 9: more that he does not know */}
      <g className="draw" data-x="2200"><use href="#lp-tree" x="2200" y="296"/><use href="#lp-bird" x="2206" y="48"/></g>
      <g className="draw qm" data-x="2300" fill="#C8321B"><text x="2296" y="126" fontSize="80">?</text><text x="2376" y="150" fontSize="56">?</text></g>
      <g className="draw" data-x="2320"><use href="#lp-plant" x="2320" y="296"/><use href="#lp-plant" x="2390" y="296"/></g>

      {/* km 9 to 12 */}
      <g className="draw qm" data-x="2850" fill="#C8321B"><text x="2846" y="136" fontSize="96">?</text><text x="2940" y="92" fontSize="60">?</text><text x="3010" y="146" fontSize="76">?</text></g>
      <g className="draw" data-x="2880"><use href="#lp-plant" x="2880" y="296"/><use href="#lp-plant" x="2950" y="296"/><use href="#lp-plant" x="3020" y="296"/></g>

      {/* Bazar Samiti gate */}
      <g className="draw" data-x="3120" transform="translate(3120 296)">
      <path d="M0 0V-218H46V0ZM520 0V-218H566V0Z" fill="#F3EEDD"/><path d="M9 -8V-210H37V-8ZM529 -8V-210H557V-8Z" fill="url(#lp-hatch)"/>
      <path d="M-20 -218V-262H586V-218Z" fill="#E5A823"/><path d="M-11 -226V-254H577V-226Z"/>
      <path d="M170 -262L283 -290L396 -262Z" fill="#C8321B"/>
      <text x="283" y="-230" fontSize="27" textAnchor="middle" fill="#1B1712">बाज़ार समिति</text>
      <path d="M430 -218V-190M384 -190H476M384 -190L370 -150M384 -190L398 -150M476 -190L462 -150M476 -190L490 -150"/>
      <path d="M362 -150H406C402 -136 366 -136 362 -150ZM454 -150H498C494 -136 458 -136 454 -150Z" fill="#C8321B"/>
      </g>

      {/* after the sale: another market, a better price */}
      <g className="draw" data-x="4220" data-t="4.5" transform="translate(4220 296)">
      <path d="M0 0V-150H34V0ZM220 0V-150H254V0Z" fill="#F3EEDD"/><path d="M-14 -150V-190H268V-150Z" fill="#24356F"/>
      <text x="127" y="-161" fontSize="23" textAnchor="middle" fill="#F3EEDD">दूसरी मंडी</text>
      <path d="M20 -214H216L240 -238L216 -262H20Z" fill="#C8321B"/><path d="M127 -214V-190"/>
      <text x="122" y="-229" fontSize="25" textAnchor="middle" fill="#F3EEDD">बेहतर भाव</text>
      </g>
      <g className="draw" data-x="4640"><use href="#lp-plant" x="4640" y="296"/><use href="#lp-plant" x="4700" y="296"/><use href="#lp-tree" x="4860" y="296"/></g>
      <g className="draw" data-x="5020" transform="translate(5040 296)">
      <ellipse cx="170" cy="-46" rx="172" ry="42" fill="#24356F"/><ellipse cx="170" cy="-46" rx="160" ry="33"/>
      <use href="#lp-fish" transform="translate(110 -70) scale(.9 .72)"/><use href="#lp-lotus" x="20" y="-70"/>
      <use href="#lp-plant" x="420" y="0"/><use href="#lp-plant" x="480" y="0"/>
      </g>

    </svg>
  );
}

/** The farmer pushing his cart of parwal; the wheels turn about `data-o`. */
export function Cart() {
  return (
    <svg className="lp-cart" viewBox="0 0 300 200" {...INK} aria-hidden="true" focusable="false">
      <path d="M46 160L40 190H28M80 158L88 190H100"/>
      <path d="M40 120H84L94 160L64 150L32 162Z" fill="#F3EEDD"/>
      <path d="M46 58H76L84 120H40Z" fill="#E5A823"/><path d="M46 58H76L84 120H40Z" fill="url(#lp-hatch)"/>
      <path d="M74 68L114 98M72 78L112 106"/>
      <circle cx="60" cy="40" r="17" fill="#F3EEDD"/>
      <path d="M43 37C44 14 77 14 79 34C67 27 54 28 43 37Z" fill="#C8321B"/>
      <path d="M58 42C62 36 71 36 75 42C71 47 62 47 58 42Z" fill="#F3EEDD"/><circle cx="67" cy="42" r="2.6" fill="#1B1712"/>
      <path d="M110 96L132 112"/>
      <path d="M136 108C142 56 276 56 282 108Z" fill="#2F7A3E"/><path d="M136 108C142 56 276 56 282 108Z" fill="url(#lp-scales)"/>
      <path d="M124 108H292L283 126H132Z" fill="#C8321B"/>
      <g className="wheel" data-o="160 160"><circle cx="160" cy="160" r="30" fill="#F3EEDD"/><circle cx="160" cy="160" r="22"/><path d="M160 138V182M138 160H182M144.5 144.5L175.5 175.5M175.5 144.5L144.5 175.5" strokeWidth="2"/><circle cx="160" cy="160" r="6" fill="#1B1712"/></g>
      <g className="wheel" data-o="254 160"><circle cx="254" cy="160" r="30" fill="#F3EEDD"/><circle cx="254" cy="160" r="22"/><path d="M254 138V182M232 160H276M238.5 144.5L269.5 175.5M269.5 144.5L238.5 175.5" strokeWidth="2"/><circle cx="254" cy="160" r="6" fill="#1B1712"/></g>

    </svg>
  );
}
