import type { ConnectivityMapConfig } from '@/types';

export interface ConnectivityArtworkLayerProps {
  readonly mapConfig: ConnectivityMapConfig;
  readonly width: number;
  readonly height: number;
}

/**
 * Renders uploaded PNG/JPG/SVG artwork when present, or the refined ivory / slate-blue /
 * forest-green / copper demo schematic SVG map with clear road, junction, and water hierarchy.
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
      <rect width={width} height={height} fill="#F5F1E8" />
      <rect width={width} height={height} fill="url(#re-carto-grid)" />

      {/* Subtle forest-sage reserve masses */}
      <path
        d="M -20 420 Q 110 350, 210 410 T 390 540 L 390 620 L -20 620 Z"
        fill="#DFEAE2"
        fillOpacity="0.82"
      />
      <path
        d="M 620 -20 Q 745 78, 860 55 T 990 155 L 990 -20 Z"
        fill="#DCE7DF"
        fillOpacity="0.82"
      />
      <ellipse cx="485" cy="185" rx="95" ry="44" fill="#E4EFE7" fillOpacity="0.72" />
      <ellipse cx="805" cy="465" rx="115" ry="52" fill="#E1ECE4" fillOpacity="0.68" />

      {/* Slate-blue water retention corridor */}
      <path
        d="M 40 590 C 120 510, 170 465, 215 405 C 265 340, 290 250, 260 150 C 242 90, 220 40, 185 -10"
        fill="none"
        stroke="#C5D5E0"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M 40 590 C 120 510, 170 465, 215 405 C 265 340, 290 250, 260 150 C 242 90, 220 40, 185 -10"
        fill="none"
        stroke="#DCE6ED"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Outer ring corridor */}
      <path
        d="M 95 215 C 195 95, 580 55, 835 165 C 910 255, 895 450, 765 535"
        fill="none"
        stroke="#C9C1B0"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M 95 215 C 195 95, 580 55, 835 165 C 910 255, 895 450, 765 535"
        fill="none"
        stroke="#FAF8F4"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M 95 215 C 195 95, 580 55, 835 165 C 910 255, 895 450, 765 535"
        fill="none"
        stroke="#7D919F"
        strokeWidth="1.2"
        strokeDasharray="6 6"
      />

      {/* Secondary arterial network */}
      <path
        d="M 210 155 C 325 220, 410 278, 442 312 C 495 368, 575 415, 685 480"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path
        d="M 355 45 C 385 160, 415 245, 442 312 C 465 368, 495 442, 520 565"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M 442 312 C 510 296, 585 262, 695 200 C 750 168, 795 142, 855 112"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M 308 450 C 350 422, 398 378, 442 312"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Primary east–west expressway casing */}
      <path
        d="M -20 262 C 145 268, 285 292, 442 312 C 590 330, 745 316, 980 342"
        fill="none"
        stroke="#B8C3CA"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d="M -20 262 C 145 268, 285 292, 442 312 C 590 330, 745 316, 980 342"
        fill="none"
        stroke="#FAF8F4"
        strokeWidth="11.5"
        strokeLinecap="round"
      />
      <path
        d="M -20 262 C 145 268, 285 292, 442 312 C 590 330, 745 316, 980 342"
        fill="none"
        stroke="#5E7382"
        strokeWidth="1.2"
        strokeDasharray="10 8"
      />

      {/* Subtle junction roundabouts */}
      <circle cx="442" cy="312" r="14" fill="#FAF8F4" stroke="#B8C3CA" strokeWidth="2.5" />
      <circle cx="557" cy="306" r="7" fill="#FAF8F4" stroke="#B8C3CA" strokeWidth="2" />
      <circle cx="691" cy="204" r="7" fill="#FAF8F4" stroke="#B8C3CA" strokeWidth="2" />

      {/* Slate-blue rail corridor */}
      <path
        d="M 600 590 C 645 450, 680 310, 708 188 C 722 125, 738 65, 755 -10"
        fill="none"
        stroke="#5E7382"
        strokeWidth="2.4"
        strokeOpacity="0.65"
      />
      <path
        d="M 600 590 C 645 450, 680 310, 708 188 C 722 125, 738 65, 755 -10"
        fill="none"
        stroke="#5E7382"
        strokeWidth="6"
        strokeDasharray="1.5 11"
        strokeOpacity="0.55"
      />

      {/* Restrained corridor labels */}
      <text
        x="708"
        y="301"
        fill="#3C505D"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing="0.13em"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
      >
        {mapConfig.primaryCorridorLabel.toUpperCase()}
      </text>
      <text
        x="520"
        y="94"
        fill="#4B5D68"
        fontSize="9"
        letterSpacing="0.12em"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
      >
        {mapConfig.ringRoadLabel.toUpperCase()}
      </text>
      <text
        x="96"
        y="251"
        fill="#4B5D68"
        fontSize="9"
        letterSpacing="0.12em"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
      >
        {mapConfig.secondaryCorridorLabel.toUpperCase()}
      </text>
    </g>
  );
}
