import React from 'react';

/**
 * Multi-layered 3D paper-cut organic wave & dark forest botanical illustration.
 * Pure vector SVG with physical drop-shadow filters for crisp retina rendering.
 */
export default function BotanicalPaperCut({ className = '' }) {
  return (
    <svg
      viewBox="0 0 920 620"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMaxYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Deep cavity forest gradient */}
        <radialGradient id="cavityGrad" cx="72%" cy="46%" r="55%">
          <stop offset="0%" stopColor="#122119" />
          <stop offset="55%" stopColor="#1B3025" />
          <stop offset="100%" stopColor="#264033" />
        </radialGradient>

        {/* Subtle matte paper shading gradients */}
        <linearGradient id="paperMid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D7DCD9" />
          <stop offset="100%" stopColor="#BAC3BE" />
        </linearGradient>

        <linearGradient id="paperLight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F2F4F3" />
          <stop offset="100%" stopColor="#E1E6E3" />
        </linearGradient>

        <linearGradient id="paperSage" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5D7366" />
          <stop offset="100%" stopColor="#3B5144" />
        </linearGradient>

        <linearGradient id="leafDark" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#294336" />
          <stop offset="100%" stopColor="#182B21" />
        </linearGradient>

        <linearGradient id="leafMid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B5949" />
          <stop offset="100%" stopColor="#233A2E" />
        </linearGradient>

        <linearGradient id="leafBright" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4A6B59" />
          <stop offset="100%" stopColor="#2E4A3B" />
        </linearGradient>

        {/* Physical 3D paper-cut drop shadows */}
        <filter id="paperShadowHeavy" x="-15%" y="-15%" width="140%" height="140%">
          <feDropShadow dx="8" dy="10" stdDeviation="11" floodColor="#0B1912" floodOpacity="0.48" />
        </filter>
        <filter id="paperShadowMed" x="-15%" y="-15%" width="140%" height="140%">
          <feDropShadow dx="6" dy="8" stdDeviation="8" floodColor="#0F2018" floodOpacity="0.34" />
        </filter>
        <filter id="paperShadowSoft" x="-15%" y="-15%" width="140%" height="140%">
          <feDropShadow dx="4" dy="6" stdDeviation="6" floodColor="#13261D" floodOpacity="0.22" />
        </filter>
        <filter id="leafShadow" x="-20%" y="-20%" width="150%" height="150%">
          <feDropShadow dx="-4" dy="8" stdDeviation="7" floodColor="#08130D" floodOpacity="0.52" />
        </filter>
        <filter id="bottomWaveShadow" x="-15%" y="-15%" width="140%" height="140%">
          <feDropShadow dx="-6" dy="-6" stdDeviation="10" floodColor="#0B1912" floodOpacity="0.28" />
        </filter>
      </defs>

      {/* Base deep recessed cavity on the right */}
      <rect x="340" y="0" width="580" height="620" fill="url(#cavityGrad)" />

      {/* === BACKGROUND LAYERED BOTANICAL LEAVES INSIDE CAVITY === */}
      {/* Back large monstera / tropical leaf top-right */}
      <g filter="url(#leafShadow)">
        <path
          d="M720 -20 C670 35, 650 110, 685 185 C725 260, 825 280, 920 250 L920 -20 Z"
          fill="url(#leafDark)"
        />
        {/* Monstera cutouts */}
        <path d="M745 55 C775 68, 800 88, 825 112 C795 102, 765 90, 740 72 Z" fill="#13231B" />
        <path d="M715 118 C752 128, 785 148, 818 174 C780 165, 745 152, 712 135 Z" fill="#13231B" />
        <path d="M775 185 C815 194, 855 210, 892 232 C850 226, 812 214, 772 200 Z" fill="#13231B" />
      </g>

      {/* Mid-layer tropical broad leaf center-right */}
      <g filter="url(#leafShadow)">
        <path
          d="M930 140 C830 155, 735 190, 655 245 C595 286, 562 340, 560 390 C635 372, 725 352, 815 335 C860 326, 900 320, 930 315 Z"
          fill="url(#leafMid)"
        />
        <path d="M625 275 Q740 245 890 212" stroke="#182B21" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
      </g>

      {/* Lush palm frond sweeping from top-right to center */}
      <g filter="url(#leafShadow)">
        <path
          d="M840 -10 C755 72, 668 158, 565 255 C615 225, 675 188, 728 158 C695 195, 655 232, 608 268 C675 242, 738 205, 795 170 C755 215, 708 258, 658 295 C738 265, 818 220, 915 162 L915 -10 Z"
          fill="url(#leafBright)"
        />
      </g>

      {/* Deep layered palm blades emerging behind the middle wave */}
      <g filter="url(#leafShadow)">
        <path
          d="M520 215 C595 182, 682 162, 775 168 C695 196, 615 228, 535 268 Z"
          fill="#22382C"
        />
        <path
          d="M505 268 C588 242, 682 232, 780 250 C692 272, 602 296, 515 322 Z"
          fill="#2C4738"
        />
        <path
          d="M518 328 C610 308, 712 308, 822 332 C725 352, 625 366, 528 378 Z"
          fill="#1E3328"
        />
      </g>

      {/* === 4 STACKED 3D PAPER-CUT WAVE LAYERS (LEFT TO RIGHT) === */}
      {/* Layer 4 (Deepest sage-slate paper cut) */}
      <path
        filter="url(#paperShadowHeavy)"
        d="M0 0 L618 0 C610 56, 560 95, 576 154 C592 212, 518 238, 492 278 C466 318, 535 356, 518 408 C502 458, 442 478, 468 534 C492 584, 435 612, 382 620 L0 620 Z"
        fill="url(#paperSage)"
      />

      {/* Layer 3 (Cool mid-gray paper cut) */}
      <path
        filter="url(#paperShadowHeavy)"
        d="M0 0 L592 0 C584 52, 536 92, 552 148 C568 206, 495 232, 470 272 C444 312, 514 352, 496 402 C480 450, 420 472, 446 528 C468 578, 412 608, 360 620 L0 620 Z"
        fill="url(#paperMid)"
      />

      {/* Layer 2 (Soft off-white paper cut) */}
      <path
        filter="url(#paperShadowMed)"
        d="M0 0 L566 0 C558 50, 512 88, 528 144 C544 200, 472 228, 448 268 C422 308, 492 346, 474 396 C458 444, 400 468, 424 522 C446 572, 392 604, 340 620 L0 620 Z"
        fill="url(#paperLight)"
      />

      {/* Layer 1 (Pure crisp white top paper sheet — left form side) */}
      <path
        filter="url(#paperShadowSoft)"
        d="M0 0 L542 0 C534 48, 488 86, 504 142 C520 198, 448 226, 424 266 C398 306, 468 344, 450 394 C434 442, 378 466, 402 520 C424 570, 372 602, 320 620 L0 620 Z"
        fill="#FFFFFF"
      />

      {/* === BOTTOM-RIGHT SWOOPING WHITE PAPER WAVE LAYERS === */}
      {/* Secondary soft-gray swoop edge */}
      <path
        filter="url(#bottomWaveShadow)"
        d="M920 356 C856 342, 782 355, 738 396 C695 436, 706 498, 650 532 C598 564, 535 568, 486 620 L920 620 Z"
        fill="url(#paperLight)"
      />

      {/* Pure white bottom-right swoop */}
      <path
        filter="url(#bottomWaveShadow)"
        d="M920 378 C862 365, 795 376, 754 416 C714 454, 725 512, 672 544 C622 574, 560 578, 514 620 L920 620 Z"
        fill="#FFFFFF"
      />

      {/* === FOREGROUND DELICATE FERN FRONDS OVERLAPPING THE WHITE CURVE === */}
      {/* Fern Frond 1 — arching up-right across the bottom-center cavity */}
      <g filter="url(#leafShadow)">
        <path
          d="M525 568 C578 505, 650 432, 742 368"
          stroke="#233A2E"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {[
          { x: 545, y: 546, a: -48, s: 1.05 },
          { x: 566, y: 522, a: -46, s: 1.15 },
          { x: 588, y: 498, a: -44, s: 1.2 },
          { x: 612, y: 474, a: -42, s: 1.18 },
          { x: 636, y: 452, a: -40, s: 1.1 },
          { x: 660, y: 432, a: -38, s: 0.98 },
          { x: 684, y: 412, a: -36, s: 0.86 },
          { x: 706, y: 394, a: -34, s: 0.72 },
        ].map((f, idx) => (
          <g key={`f1-${idx}`} transform={`translate(${f.x}, ${f.y}) rotate(${f.a}) scale(${f.s})`}>
            <path d="M0 0 C-10 -22, -4 -44, 5 -54 C10 -38, 8 -16, 0 0 Z" fill="#2A4638" />
            <path d="M0 0 C18 -14, 38 -12, 50 -4 C36 6, 16 8, 0 0 Z" fill="#1F352A" />
          </g>
        ))}
      </g>

      {/* Fern Frond 2 — delicate dark frond curving downward over the bottom-left white curve */}
      <g filter="url(#leafShadow)">
        <path
          d="M510 385 C478 446, 466 508, 492 574"
          stroke="#1E3328"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {[
          { x: 496, y: 412, a: 112, s: 0.95 },
          { x: 486, y: 438, a: 105, s: 1.08 },
          { x: 479, y: 465, a: 98, s: 1.12 },
          { x: 477, y: 492, a: 88, s: 1.05 },
          { x: 480, y: 518, a: 78, s: 0.94 },
          { x: 485, y: 542, a: 70, s: 0.8 },
          { x: 491, y: 562, a: 62, s: 0.62 },
        ].map((f, idx) => (
          <g key={`f2-${idx}`} transform={`translate(${f.x}, ${f.y}) rotate(${f.a}) scale(${f.s})`}>
            <path d="M0 0 C-9 -18, -3 -36, 4 -44 C9 -30, 7 -12, 0 0 Z" fill="#2B4638" />
            <path d="M0 0 C14 -12, 32 -10, 42 -3 C30 5, 13 6, 0 0 Z" fill="#1E3328" />
          </g>
        ))}
      </g>

      {/* Fine palm wisps extending gently onto the bottom-right white swoop */}
      <g opacity="0.88" filter="url(#paperShadowSoft)">
        <path
          d="M665 446 C710 475, 765 508, 828 538 C760 518, 704 490, 655 462 Z"
          fill="#263F32"
        />
        <path
          d="M622 486 C666 516, 718 548, 772 576 C712 558, 660 530, 612 500 Z"
          fill="#2F4C3D"
        />
      </g>
    </svg>
  );
}
