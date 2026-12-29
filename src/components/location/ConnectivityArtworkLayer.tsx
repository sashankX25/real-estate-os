import type { ConnectivityMapConfig } from '@/types';

export interface ConnectivityArtworkLayerProps {
  readonly mapConfig: ConnectivityMapConfig;
  readonly width: number;
  readonly height: number;
}

/**
 * Renders client-uploaded PNG/JPG/SVG artwork when present, or a richly detailed,
 * illustrative architectural regional map in ivory, stone, slate-blue, forest-green,
 * and muted copper/gold tones. Clearly non-to-scale fictional demo geography.
 */
export function ConnectivityArtworkLayer({
  mapConfig,
  width,
  height,
}: ConnectivityArtworkLayerProps) {
  if (mapConfig.artworkUrl) {
    return (
      <image
        href={mapConfig.artworkUrl}
        x={0}
        y={0}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid meet"
      />
    );
  }

  return (
    <g aria-hidden="true">
      {/* Warm ivory architectural parchment base */}
      <rect width={width} height={height} fill="#F4EFE4" />
      <rect width={width} height={height} fill="url(#re-carto-grid)" />

      {/* Delicate topographic contour lines for architectural depth */}
      <g fill="none" stroke="#E0D7C5" strokeWidth="1" strokeOpacity="0.55">
        <path d="M -20 520 Q 140 465, 240 505 T 490 570 T 760 510 T 980 540" />
        <path d="M -20 120 Q 125 65, 285 95 T 560 48 T 840 92 T 980 65" />
        <path d="M 620 40 C 725 32, 835 88, 935 165" strokeDasharray="3 5" />
        <path d="M 30 390 C 95 340, 165 365, 235 335" strokeDasharray="3 5" />
      </g>

      {/* Soft built-up district & urban fabric blocks (illustrative) */}
      <g fill="#E9E2D4" fillOpacity="0.88" stroke="#DDD4C2" strokeWidth="0.6">
        {/* West Technology Business Zone blocks */}
        <rect x="92" y="218" width="44" height="24" rx="2" />
        <rect x="142" y="214" width="38" height="28" rx="2" />
        <rect x="96" y="294" width="52" height="22" rx="2" />
        <rect x="156" y="296" width="48" height="26" rx="2" />
        <rect x="108" y="250" width="30" height="20" rx="2" />

        {/* East Industrial & Logistics Park blocks */}
        <rect x="730" y="266" width="64" height="28" rx="2" />
        <rect x="802" y="266" width="48" height="28" rx="2" />
        <rect x="736" y="346" width="58" height="32" rx="2" />
        <rect x="802" y="348" width="52" height="26" rx="2" />
        <rect x="862" y="346" width="36" height="30" rx="2" />

        {/* Central Retail & Neighbourhood blocks */}
        <rect x="462" y="366" width="34" height="20" rx="2" />
        <rect x="506" y="368" width="42" height="18" rx="2" />
        <rect x="458" y="428" width="44" height="22" rx="2" />
        <rect x="510" y="426" width="36" height="24" rx="2" />

        {/* South-East University Campus quad */}
        <rect x="598" y="418" width="32" height="22" rx="2" />
        <rect x="646" y="416" width="38" height="18" rx="2" />
        <rect x="604" y="468" width="52" height="22" rx="2" />
        <rect x="664" y="464" width="28" height="26" rx="2" />

        {/* South-West Residential & School zone */}
        <rect x="278" y="408" width="34" height="22" rx="2" />
        <rect x="336" y="454" width="40" height="20" rx="2" />
        <rect x="284" y="454" width="42" height="18" rx="2" />

        {/* Rail Precinct blocks */}
        <rect x="652" y="162" width="28" height="20" rx="2" />
        <rect x="708" y="218" width="36" height="22" rx="2" />

        {/* Hospital Campus */}
        <rect x="180" y="124" width="30" height="22" rx="2" />
        <rect x="242" y="138" width="32" height="24" rx="2" />
      </g>

      {/* Lush forest-sage green reserves & campus lawns */}
      <g>
        {/* North-East Botanical Reserve & Greenbelt */}
        <path
          d="M 695 -10 Q 765 55, 855 48 T 985 110 L 985 205 Q 905 182, 835 198 T 745 142 Q 705 88, 695 -10 Z"
          fill="#D4E3D7"
          fillOpacity="0.92"
        />
        <path
          d="M 748 74 C 788 58, 845 70, 868 112 C 884 142, 862 178, 822 182 C 778 186, 738 158, 734 122 C 730 96, 736 80, 748 74 Z"
          fill="#C5D9C9"
          fillOpacity="0.7"
        />

        {/* South-West Forest Pocket */}
        <path
          d="M -15 415 Q 72 365, 165 408 T 278 510 L 298 615 L -15 615 Z"
          fill="#D6E4D9"
          fillOpacity="0.88"
        />

        {/* Central Parkland / Meadow near Origin */}
        <path
          d="M 380 218 C 425 184, 512 186, 545 224 C 562 246, 544 274, 495 276 C 435 278, 362 248, 380 218 Z"
          fill="#DAE8DC"
          fillOpacity="0.82"
        />

        {/* University & School Lawn Accents */}
        <ellipse cx="642" cy="450" rx="54" ry="26" fill="#DCE9DE" fillOpacity="0.65" />
        <ellipse cx="326" cy="436" rx="44" ry="24" fill="#DCE9DE" fillOpacity="0.65" />
        <ellipse cx="832" cy="482" rx="92" ry="42" fill="#D8E6DB" fillOpacity="0.76" />
        <ellipse cx="145" cy="148" rx="56" ry="30" fill="#DDE9DF" fillOpacity="0.6" />
      </g>

      {/* Delicate architectural tree canopy clusters */}
      <g fill="#6B9177" fillOpacity="0.28">
        <circle cx="775" cy="96" r="8" />
        <circle cx="790" cy="90" r="6" />
        <circle cx="842" cy="108" r="9" />
        <circle cx="855" cy="122" r="6.5" />
        <circle cx="826" cy="166" r="7.5" />
        <circle cx="118" cy="458" r="10" />
        <circle cx="136" cy="470" r="7.5" />
        <circle cx="102" cy="474" r="7" />
        <circle cx="206" cy="492" r="8.5" />
        <circle cx="472" cy="228" r="7" />
        <circle cx="488" cy="222" r="5.5" />
        <circle cx="508" cy="236" r="6.5" />
        <circle cx="808" cy="474" r="9" />
        <circle cx="826" cy="468" r="6.5" />
        <circle cx="854" cy="488" r="8" />
      </g>

      {/* Slate-blue river corridor & Botanical Lake */}
      <g>
        <path
          d="M 48 615 C 118 525, 162 478, 198 412 C 238 340, 266 264, 248 168 C 234 94, 206 42, 168 -15"
          fill="none"
          stroke="#B5CAD9"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M 48 615 C 118 525, 162 478, 198 412 C 238 340, 266 264, 248 168 C 234 94, 206 42, 168 -15"
          fill="none"
          stroke="#D7E5EE"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 54 600 C 122 518, 166 472, 200 408 C 238 338, 265 262, 247 166"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeOpacity="0.65"
          strokeDasharray="12 18"
        />

        {/* Botanical Lake Basin */}
        <path
          d="M 792 106 C 818 96, 846 112, 846 134 C 846 154, 822 164, 796 156 C 774 148, 766 118, 792 106 Z"
          fill="#BDCDD9"
          stroke="#9BB5C6"
          strokeWidth="1.2"
        />
        <path
          d="M 796 122 Q 814 116, 828 124"
          fill="none"
          stroke="#ECF3F7"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M 794 138 Q 812 144, 830 137"
          fill="none"
          stroke="#ECF3F7"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>

      {/* Tier 4: Subtle local neighbourhood collector streets */}
      <g fill="none" stroke="#FAF8F4" strokeWidth="3.2" strokeOpacity="0.88" strokeLinecap="round">
        <path d="M 102 246 L 245 246" />
        <path d="M 148 212 L 148 330" />
        <path d="M 726 296 L 870 296" />
        <path d="M 794 252 L 794 388" />
        <path d="M 272 446 L 386 446" />
        <path d="M 452 394 L 560 394" />
        <path d="M 594 446 L 700 446" />
        <path d="M 642 398 L 642 505" />
      </g>

      {/* Tier 2: Outer Ring Corridor (with crisp stone casing + dashed lane line) */}
      <g fill="none" strokeLinecap="round">
        <path
          d="M 88 215 C 145 148, 222 106, 365 84 C 522 60, 695 82, 835 162 C 908 242, 898 446, 765 540"
          stroke="#C2B9A7"
          strokeWidth="11.5"
        />
        <path
          d="M 88 215 C 145 148, 222 106, 365 84 C 522 60, 695 82, 835 162 C 908 242, 898 446, 765 540"
          stroke="#FAF8F4"
          strokeWidth="7.5"
        />
        <path
          d="M 88 215 C 145 148, 222 106, 365 84 C 522 60, 695 82, 835 162 C 908 242, 898 446, 765 540"
          stroke="#7C8E9B"
          strokeWidth="1.2"
          strokeDasharray="6 6"
        />
      </g>

      {/* Tier 3: Secondary Arterial Roads (cased for clean hierarchy) */}
      <g fill="none" strokeLinecap="round">
        {/* Shadow / casing pass */}
        <g stroke="#CBC3B3" strokeWidth="9.2">
          {/* North-South Airport -> Origin -> Retail -> South */}
          <path d="M 358 28 C 368 118, 405 225, 442 312 C 464 366, 488 416, 514 575" />
          {/* North-East Collector: Origin -> Rail -> Botanical Reserve */}
          <path d="M 442 312 C 518 282, 608 242, 691 204 C 742 180, 774 156, 802 132" />
          {/* North-West Hospital Connector */}
          <path d="M 164 114 C 218 164, 338 238, 442 312" />
          {/* South-West School Avenue */}
          <path d="M 278 486 C 324 446, 382 390, 442 312" />
          {/* South-East University Boulevard */}
          <path d="M 442 312 C 510 374, 578 418, 692 492" />
        </g>
        {/* Ivory carriageway pass */}
        <g stroke="#FFFFFF" strokeWidth="6.2">
          <path d="M 358 28 C 368 118, 405 225, 442 312 C 464 366, 488 416, 514 575" />
          <path d="M 442 312 C 518 282, 608 242, 691 204 C 742 180, 774 156, 802 132" />
          <path d="M 164 114 C 218 164, 338 238, 442 312" />
          <path d="M 278 486 C 324 446, 382 390, 442 312" />
          <path d="M 442 312 C 510 374, 578 418, 692 492" />
        </g>
        {/* Subtle centerline dashes */}
        <g stroke="#9DA9B2" strokeWidth="0.9" strokeDasharray="5 7" strokeOpacity="0.65">
          <path d="M 358 28 C 368 118, 405 225, 442 312 C 464 366, 488 416, 514 575" />
          <path d="M 442 312 C 518 282, 608 242, 691 204 C 742 180, 774 156, 802 132" />
        </g>
      </g>

      {/* Tier 1: Primary East–West Expressway */}
      <g fill="none" strokeLinecap="round">
        {/* Soft elevation drop shadow */}
        <path
          d="M -20 250 C 120 264, 285 294, 442 312 C 585 326, 735 316, 985 344"
          stroke="#1D2B24"
          strokeOpacity="0.08"
          strokeWidth="22"
          transform="translate(0, 2)"
        />
        {/* Slate casing */}
        <path
          d="M -20 250 C 120 264, 285 294, 442 312 C 585 326, 735 316, 985 344"
          stroke="#8FA1AE"
          strokeWidth="18.5"
        />
        {/* Express dual carriageway */}
        <path
          d="M -20 250 C 120 264, 285 294, 442 312 C 585 326, 735 316, 985 344"
          stroke="#FCFBF7"
          strokeWidth="12.5"
        />
        {/* Median divider */}
        <path
          d="M -20 250 C 120 264, 285 294, 442 312 C 585 326, 735 316, 985 344"
          stroke="#466070"
          strokeWidth="1.4"
          strokeDasharray="11 7"
        />
      </g>

      {/* River bridge abutments on primary expressway & hospital connector */}
      <g fill="none" stroke="#6E818E" strokeWidth="2.2" strokeLinecap="round">
        <line x1="237" y1="274" x2="262" y2="278" />
        <line x1="233" y1="296" x2="258" y2="300" />
      </g>

      {/* Twin-track slate-blue Railway Corridor passing through Rail Station (691, 204) */}
      <g fill="none">
        <path
          d="M 592 612 C 638 468, 668 332, 691 204 C 708 118, 728 48, 748 -15"
          stroke="#F4EFE4"
          strokeWidth="8.5"
          strokeOpacity="0.82"
        />
        <path
          d="M 592 612 C 638 468, 668 332, 691 204 C 708 118, 728 48, 748 -15"
          stroke="#3E5869"
          strokeWidth="2.2"
          strokeOpacity="0.82"
        />
        <path
          d="M 592 612 C 638 468, 668 332, 691 204 C 708 118, 728 48, 748 -15"
          stroke="#3E5869"
          strokeWidth="7.5"
          strokeDasharray="1.4 9.5"
          strokeOpacity="0.65"
        />
        {/* Station platform bar */}
        <rect
          x="686"
          y="188"
          width="10"
          height="32"
          rx="2"
          transform="rotate(10 691 204)"
          fill="#2E4C61"
          fillOpacity="0.28"
          stroke="#2E4C61"
          strokeWidth="1"
        />
      </g>

      {/* Landscaped Junction Roundabouts */}
      <g>
        {/* Central Project Junction */}
        <circle cx="442" cy="312" r="18" fill="#FCFBF7" stroke="#8FA1AE" strokeWidth="2.6" />
        <circle cx="442" cy="312" r="9" fill="#D5E4D7" stroke="#6E9177" strokeWidth="0.9" />
        {/* Expressway Interchange */}
        <circle cx="557" cy="306" r="11" fill="#FCFBF7" stroke="#8FA1AE" strokeWidth="2.2" />
        <circle cx="557" cy="306" r="4.5" fill="#D5E4D7" />
        {/* Suburban Rail Crossing */}
        <circle cx="691" cy="204" r="9" fill="#FCFBF7" stroke="#9EAAB2" strokeWidth="1.8" />
        {/* Hospital Circle */}
        <circle cx="221" cy="162" r="8" fill="#FCFBF7" stroke="#B5C0C7" strokeWidth="1.6" />
        {/* Retail Square */}
        <circle cx="492" cy="408" r="8" fill="#FCFBF7" stroke="#B5C0C7" strokeWidth="1.6" />
      </g>

      {/* Restrained road & geography labels with crisp ivory halos (kept clear of pins & toolbar) */}
      <g
        fontFamily="JetBrains Mono, ui-monospace, monospace"
        fontWeight="600"
        letterSpacing="0.11em"
        paintOrder="stroke"
        stroke="#F4EFE4"
        strokeWidth="4"
        strokeLinejoin="round"
      >
        <text x="692" y="346" fill="#2E4C61" fontSize="9">
          {mapConfig.primaryCorridorLabel.toUpperCase()}
        </text>
        <text x="498" y="64" fill="#465A68" fontSize="8.2">
          {mapConfig.ringRoadLabel.toUpperCase()}
        </text>
        <text x="378" y="142" fill="#4E6270" fontSize="7.6" transform="rotate(72 378 142)">
          AIRPORT ARTERIAL
        </text>
        <text x="628" y="538" fill="#3E5869" fontSize="7.6" transform="rotate(-74 628 538)">
          RAIL CORRIDOR
        </text>
        <text x="68" y="242" fill="#465A68" fontSize="8">
          {mapConfig.secondaryCorridorLabel.toUpperCase()}
        </text>
        <text x="766" y="191" fill="#395B46" fontSize="7.2" fontStyle="italic">
          GREEN RESERVE
        </text>
        <text
          x="198"
          y="330"
          fill="#4E728A"
          fontSize="7.4"
          fontStyle="italic"
          transform="rotate(-72 198 330)"
        >
          CANAL
        </text>
      </g>

      {/* Small illustrative corridor badge bottom-left inside SVG (clear of pins) */}
      <g transform="translate(18, 566)">
        <rect
          width="196"
          height="20"
          rx="2"
          fill="#FAF8F4"
          fillOpacity="0.88"
          stroke="#C8BFAC"
          strokeWidth="0.9"
        />
        <line x1="10" y1="10" x2="40" y2="10" stroke="#7C8E9B" strokeWidth="1.5" strokeDasharray="3 3" />
        <text
          x="48"
          y="13.2"
          fill="#46545B"
          fontSize="7.6"
          fontWeight="600"
          letterSpacing="0.1em"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
        >
          ILLUSTRATIVE · NOT TO SCALE
        </text>
      </g>
    </g>
  );
}
