import React, { useId } from 'react';

/**
 * Detects normalized garment category from English or Somali garment name.
 */
export function detectGarmentKind(garmentOrName) {
  const raw =
    typeof garmentOrName === 'string'
      ? garmentOrName
      : `${garmentOrName?.name_en || ''} ${garmentOrName?.name_so || ''}`;
  const text = raw.toLowerCase();

  if (/khamiis|qamiis|thobe|thawb|jalabiya|jallabiya|kandura|dishdasha/.test(text)) {
    return 'khamiis';
  }
  if (/suit|suud|jacket|blazer|koodh|tuxedo/.test(text)) {
    return 'suit';
  }
  if (/trouser|surwaal|pant|jeans|chino|slacks/.test(text)) {
    return 'trousers';
  }
  if (/shirt|shaati|blouse|polo|t-shirt|tshirt/.test(text)) {
    return 'shirt';
  }
  return 'default';
}

function FabricPatternDef({ id, fabricImage }) {
  if (!fabricImage) return null;
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width="120" height="120">
      <image
        href={fabricImage}
        x="0"
        y="0"
        width="120"
        height="120"
        preserveAspectRatio="xMidYMid slice"
      />
    </pattern>
  );
}

function ShirtIllustration({ uid, fabricImage }) {
  const patId = `${uid}-fabric`;
  const bodyGradId = `${uid}-shirtBody`;
  const sleeveLId = `${uid}-shirtSleeveL`;
  const sleeveRId = `${uid}-shirtSleeveR`;
  const collarId = `${uid}-shirtCollar`;
  const sheenId = `${uid}-shirtSheen`;

  const bodyFill = fabricImage ? `url(#${patId})` : `url(#${bodyGradId})`;
  const sleeveLFill = fabricImage ? `url(#${patId})` : `url(#${sleeveLId})`;
  const sleeveRFill = fabricImage ? `url(#${patId})` : `url(#${sleeveRId})`;
  const collarFill = fabricImage ? `url(#${patId})` : `url(#${collarId})`;
  const outline = fabricImage ? 'rgba(15, 23, 42, 0.35)' : '#182463';

  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <FabricPatternDef id={patId} fabricImage={fabricImage} />
        <linearGradient id={bodyGradId} x1="25" y1="18" x2="95" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B4FB8" />
          <stop offset="48%" stopColor="#26378E" />
          <stop offset="100%" stopColor="#182463" />
        </linearGradient>
        <linearGradient id={sleeveLId} x1="12" y1="26" x2="36" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3246A8" />
          <stop offset="100%" stopColor="#192566" />
        </linearGradient>
        <linearGradient id={sleeveRId} x1="84" y1="26" x2="108" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2B3D9B" />
          <stop offset="100%" stopColor="#141F57" />
        </linearGradient>
        <linearGradient id={collarId} x1="45" y1="10" x2="75" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#465BC7" />
          <stop offset="100%" stopColor="#25368C" />
        </linearGradient>
        <linearGradient id={sheenId} x1="36" y1="22" x2="84" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="111" rx="28" ry="4" fill="#0F172A" opacity="0.12" />

      {/* Inner collar back */}
      <path d="M46 16 C51 11, 69 11, 74 16 L71 24 L49 24 Z" fill={bodyFill} stroke={outline} strokeWidth="0.6" />
      <path d="M46 16 C51 11, 69 11, 74 16 L71 24 L49 24 Z" fill="#000000" opacity="0.28" />

      {/* Left Sleeve */}
      <path
        d="M36 27 C27 30, 23 36, 20 50 L14 86 C14 89, 17 91, 22 91 C26 91, 29 89, 30 85 L37 56 Z"
        fill={sleeveLFill}
        stroke={outline}
        strokeWidth="0.7"
      />
      <path
        d="M36 27 C27 30, 23 36, 20 50 L14 86 C14 89, 17 91, 22 91 C26 91, 29 89, 30 85 L37 56 Z"
        fill="#000000"
        opacity={fabricImage ? '0.1' : '0'}
      />
      {/* Left Cuff */}
      <path d="M14.5 82 L29.5 84 L28.5 91 C24 92.5, 18 92, 14 89.5 Z" fill={sleeveLFill} stroke={outline} strokeWidth="0.7" />
      <path d="M14.5 82 L29.5 84 L28.5 91 C24 92.5, 18 92, 14 89.5 Z" fill="#000000" opacity="0.18" />

      {/* Right Sleeve */}
      <path
        d="M84 27 C93 30, 97 36, 100 50 L106 86 C106 89, 103 91, 98 91 C94 91, 91 89, 90 85 L83 56 Z"
        fill={sleeveRFill}
        stroke={outline}
        strokeWidth="0.7"
      />
      <path
        d="M84 27 C93 30, 97 36, 100 50 L106 86 C106 89, 103 91, 98 91 C94 91, 91 89, 90 85 L83 56 Z"
        fill="#000000"
        opacity={fabricImage ? '0.14' : '0'}
      />
      {/* Right Cuff */}
      <path d="M105.5 82 L90.5 84 L91.5 91 C96 92.5, 102 92, 106 89.5 Z" fill={sleeveRFill} stroke={outline} strokeWidth="0.7" />
      <path d="M105.5 82 L90.5 84 L91.5 91 C96 92.5, 102 92, 106 89.5 Z" fill="#000000" opacity="0.22" />

      {/* Main Tailored Torso */}
      <path
        d="M46 19 L36 27 L34 55 L36 102 C44 107, 54 109, 60 109 C66 109, 76 107, 84 102 L86 55 L84 27 L74 19 Z"
        fill={bodyFill}
        stroke={outline}
        strokeWidth="0.7"
      />
      {/* Subtle 3D fabric sheen */}
      <path
        d="M46 19 L36 27 L34 55 L36 102 C44 107, 54 109, 60 109 C66 109, 76 107, 84 102 L86 55 L84 27 L74 19 Z"
        fill={`url(#${sheenId})`}
      />

      {/* Center Placket */}
      <rect x="57.5" y="24" width="5" height="84" fill="#000000" opacity="0.12" />
      <line x1="57.5" y1="24" x2="57.5" y2="108" stroke="#FFFFFF" strokeWidth="0.5" opacity="0.45" />
      <line x1="62.5" y1="24" x2="62.5" y2="108" stroke="#000000" strokeWidth="0.5" opacity="0.35" />

      {/* Spread Collar Flaps */}
      <path d="M46 16 L60 25 L49 30 L42 22 Z" fill={collarFill} stroke={outline} strokeWidth="0.7" />
      <path d="M74 16 L60 25 L71 30 L78 22 Z" fill={collarFill} stroke={outline} strokeWidth="0.7" />

      {/* Crisp Pearl Buttons */}
      {[26, 39, 52, 65, 78, 91].map((cy) => (
        <g key={cy}>
          <circle cx="60" cy={cy} r="2.1" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.5" />
          <circle cx="59.4" cy={cy - 0.5} r="0.6" fill="#FFFFFF" />
        </g>
      ))}
    </svg>
  );
}

function TrousersIllustration({ uid, fabricImage }) {
  const patId = `${uid}-fabric`;
  const legLId = `${uid}-trouserL`;
  const legRId = `${uid}-trouserR`;
  const waistId = `${uid}-waistBand`;
  const sheenId = `${uid}-trouserSheen`;

  const fillL = fabricImage ? `url(#${patId})` : `url(#${legLId})`;
  const fillR = fabricImage ? `url(#${patId})` : `url(#${legRId})`;
  const waistFill = fabricImage ? `url(#${patId})` : `url(#${waistId})`;
  const outline = fabricImage ? 'rgba(15, 23, 42, 0.35)' : '#1E293B';

  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <FabricPatternDef id={patId} fabricImage={fabricImage} />
        <linearGradient id={legLId} x1="28" y1="16" x2="58" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={legRId} x1="62" y1="16" x2="92" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3F4E63" />
          <stop offset="50%" stopColor="#2B3749" />
          <stop offset="100%" stopColor="#172030" />
        </linearGradient>
        <linearGradient id={waistId} x1="32" y1="14" x2="88" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={sheenId} x1="32" y1="20" x2="88" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="112" rx="28" ry="3.8" fill="#0F172A" opacity="0.12" />

      {/* Left Leg */}
      <path
        d="M34 22 L60 22 L59 46 L52 107 C47 108.5, 40 108.5, 35 107 L32 45 Z"
        fill={fillL}
        stroke={outline}
        strokeWidth="0.7"
      />
      {/* Right Leg */}
      <path
        d="M60 22 L86 22 L88 45 L85 107 C80 108.5, 73 108.5, 68 107 L61 46 Z"
        fill={fillR}
        stroke={outline}
        strokeWidth="0.7"
      />
      {fabricImage && (
        <path
          d="M34 22 L86 22 L88 45 L85 107 C80 108.5, 73 108.5, 68 107 L61 46 L59 46 L52 107 C47 108.5, 40 108.5, 35 107 L32 45 Z"
          fill={`url(#${sheenId})`}
        />
      )}

      {/* Waistband */}
      <rect x="33" y="14" width="54" height="8.5" rx="2" fill={waistFill} stroke={outline} strokeWidth="0.7" />
      {fabricImage && <rect x="33" y="14" width="54" height="8.5" rx="2" fill="#000000" opacity="0.18" />}

      {/* Belt Loops */}
      {[38, 50, 70, 80].map((x) => (
        <rect key={x} x={x} y="14" width="2.4" height="8.5" rx="0.6" fill="#0F172A" opacity="0.35" />
      ))}

      {/* Waist Button & Fly Stitch */}
      <circle cx="60" cy="18.2" r="1.8" fill="#E2E8F0" stroke="#475569" strokeWidth="0.4" />
      <path d="M60 22.5 L60 39 C60 41.5, 58 43, 56 43" stroke="#0F172A" strokeWidth="1" strokeLinecap="round" opacity="0.45" />

      {/* Side Slant Pockets */}
      <path d="M35 25 C39 30, 40 36, 39 42" stroke="#0F172A" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
      <path d="M85 25 C81 30, 80 36, 81 42" stroke="#0F172A" strokeWidth="1" strokeLinecap="round" opacity="0.4" />

      {/* Crisp Tailored Front Crease Lines */}
      <line x1="45" y1="32" x2="43.5" y2="105" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.35" />
      <line x1="75" y1="32" x2="76.5" y2="105" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.3" />
    </svg>
  );
}

function SuitIllustration({ uid, fabricImage }) {
  const patId = `${uid}-fabric`;
  const jacketId = `${uid}-suitJacket`;
  const lapelId = `${uid}-suitLapel`;
  const tieId = `${uid}-suitTie`;

  const jacketFill = fabricImage ? `url(#${patId})` : `url(#${jacketId})`;
  const lapelFill = fabricImage ? `url(#${patId})` : `url(#${lapelId})`;
  const outline = fabricImage ? 'rgba(15, 23, 42, 0.42)' : '#1E293B';

  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <FabricPatternDef id={patId} fabricImage={fabricImage} />
        <linearGradient id={jacketId} x1="26" y1="18" x2="94" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#090E1A" />
        </linearGradient>
        <linearGradient id={lapelId} x1="44" y1="16" x2="76" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={tieId} x1="58" y1="24" x2="62" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="112" rx="30" ry="4" fill="#0F172A" opacity="0.14" />

      {/* Suit Trousers Lower Peek */}
      <path d="M40 88 L59 88 L56 109 L42 109 Z" fill={jacketFill} stroke={outline} strokeWidth="0.6" />
      <path d="M61 88 L80 88 L78 109 L64 109 Z" fill={jacketFill} stroke={outline} strokeWidth="0.6" />
      <path d="M40 88 L80 88 L78 109 L42 109 Z" fill="#000000" opacity="0.16" />

      {/* Left & Right Sleeves */}
      <path d="M35 26 C26 29, 22 36, 19 52 L16 86 C16 89, 20 91, 25 90 L35 60 Z" fill={jacketFill} stroke={outline} strokeWidth="0.7" />
      <path d="M85 26 C94 29, 98 36, 101 52 L104 86 C104 89, 100 91, 95 90 L85 60 Z" fill={jacketFill} stroke={outline} strokeWidth="0.7" />

      {/* Crisp White Dress Shirt V-neck */}
      <path d="M48 16 L60 54 L72 16 Z" fill="#F8FAFC" />

      {/* Silk Necktie */}
      <path d="M57.5 20 L62.5 20 L61.5 26 L58.5 26 Z" fill="#B45309" />
      <path d="M58.5 26 L61.5 26 L63 48 L60 54 L57 48 Z" fill={`url(#${tieId})`} />

      {/* Main Blazer Body */}
      <path
        d="M47 17 L35 26 L33 56 L36 93 C44 96, 54 96, 59 93 L60 55 L61 93 C66 96, 76 96, 84 93 L87 56 L85 26 L73 17 L60 55 Z"
        fill={jacketFill}
        stroke={outline}
        strokeWidth="0.7"
      />

      {/* Notched Lapels */}
      <path d="M47 17 L41 33 L46 36 L43 40 L60 57 L50 22 Z" fill={lapelFill} stroke={outline} strokeWidth="0.7" />
      <path d="M73 17 L79 33 L74 36 L77 40 L60 57 L70 22 Z" fill={lapelFill} stroke={outline} strokeWidth="0.7" />
      {fabricImage && (
        <>
          <path d="M47 17 L41 33 L46 36 L43 40 L60 57 L50 22 Z" fill="#000000" opacity="0.14" />
          <path d="M73 17 L79 33 L74 36 L77 40 L60 57 L70 22 Z" fill="#000000" opacity="0.14" />
        </>
      )}

      {/* Pocket Square */}
      <path d="M70 40 L79 40 L78 36.5 L72 37.5 Z" fill="#F8FAFC" />
      <line x1="69.5" y1="40.5" x2="79.5" y2="40.5" stroke="#475569" strokeWidth="1.2" />

      {/* Flap Side Pockets */}
      <line x1="39" y1="73" x2="50" y2="74" stroke={outline} strokeWidth="1.4" strokeLinecap="round" />
      <line x1="70" y1="74" x2="81" y2="73" stroke={outline} strokeWidth="1.4" strokeLinecap="round" />

      {/* Suit Buttons */}
      <circle cx="60" cy="63" r="2.1" fill="#334155" stroke="#CBD5E1" strokeWidth="0.5" />
      <circle cx="60" cy="74" r="2.1" fill="#334155" stroke="#CBD5E1" strokeWidth="0.5" />
    </svg>
  );
}

function KhamiisIllustration({ uid, fabricImage }) {
  const patId = `${uid}-fabric`;
  const bodyId = `${uid}-thobeBody`;
  const sleeveId = `${uid}-thobeSleeve`;

  const bodyFill = fabricImage ? `url(#${patId})` : `url(#${bodyId})`;
  const sleeveFill = fabricImage ? `url(#${patId})` : `url(#${sleeveId})`;
  const outline = fabricImage ? 'rgba(15, 23, 42, 0.35)' : '#CBC5B4';

  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <FabricPatternDef id={patId} fabricImage={fabricImage} />
        <linearGradient id={bodyId} x1="30" y1="16" x2="90" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAF8F2" />
          <stop offset="55%" stopColor="#EFECE2" />
          <stop offset="100%" stopColor="#DDD8C8" />
        </linearGradient>
        <linearGradient id={sleeveId} x1="16" y1="26" x2="36" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4F1E8" />
          <stop offset="100%" stopColor="#D6D1C0" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="113" rx="30" ry="3.8" fill="#0F172A" opacity="0.12" />

      {/* Left & Right Long Sleeves */}
      <path
        d="M37 25 C28 28, 23 34, 20 48 L15 83 C15 86, 18 88, 23 87 L36 55 Z"
        fill={sleeveFill}
        stroke={outline}
        strokeWidth="0.8"
      />
      <path
        d="M83 25 C92 28, 97 34, 100 48 L105 83 C105 86, 102 88, 97 87 L84 55 Z"
        fill={sleeveFill}
        stroke={outline}
        strokeWidth="0.8"
      />

      {/* Full-length Flowing Khamiis Body */}
      <path
        d="M48 16 L37 25 L36 56 L32 108 C42 111, 78 111, 88 108 L84 56 L83 25 L72 16 Z"
        fill={bodyFill}
        stroke={outline}
        strokeWidth="0.9"
      />

      {/* Soft Vertical Drape Shadows */}
      <path d="M45 55 L42 107" stroke="#000000" strokeWidth="1" opacity="0.12" />
      <path d="M75 55 L78 107" stroke="#000000" strokeWidth="1" opacity="0.12" />

      {/* Mandarin / Band Collar with Subtle Gold Trim */}
      <path
        d="M48 15 C53 11.5, 67 11.5, 72 15 L71 22 C66 24, 54 24, 49 22 Z"
        fill={bodyFill}
        stroke="#C5A35A"
        strokeWidth="1"
      />

      {/* Center Placket */}
      <rect x="57" y="22" width="6" height="31" rx="2.5" fill={bodyFill} stroke="#C5A35A" strokeWidth="0.9" />
      {[28, 36, 44].map((cy) => (
        <circle key={cy} cx="60" cy={cy} r="1.4" fill="#B59142" />
      ))}

      {/* Chest Pocket */}
      <path
        d="M68 38 L78 38 L78 47 C78 48.5, 75.5 50, 73 50 C70.5 50, 68 48.5, 68 47 Z"
        fill={bodyFill}
        stroke={outline}
        strokeWidth="0.9"
      />
      <line x1="68" y1="39.5" x2="78" y2="39.5" stroke="#C5A35A" strokeWidth="0.9" />
    </svg>
  );
}

function DefaultGarmentIllustration({ uid, fabricImage }) {
  const patId = `${uid}-fabric`;
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <FabricPatternDef id={patId} fabricImage={fabricImage} />
      </defs>
      <path d="M60 22 C60 17, 65 14, 68 18 C70 20.5, 66 24, 60 27" stroke="#0F7F78" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 27 L24 46 C20 48, 21 53, 26 53 L94 53 C99 53, 100 48, 96 46 Z" fill="#E6F4F1" stroke="#0F7F78" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M36 53 L34 98 C45 102, 75 102, 86 98 L84 53 Z" fill={fabricImage ? `url(#${patId})` : '#0F7F78'} opacity="0.92" />
    </svg>
  );
}

export function getGarmentStudioPhoto(garmentOrName) {
  const kind = detectGarmentKind(garmentOrName);
  const map = {
    shirt: '/images/tailor/garment-shirt.jpg',
    trousers: '/images/tailor/garment-trousers.jpg',
    suit: '/images/tailor/garment-suit.jpg',
    khamiis: '/images/tailor/garment-khamiis.jpg',
    default: '/images/tailor/fabrics-swatches.jpg',
  };
  return map[kind] || map.default;
}

const SIZE_CLASSES = {
  xs: 'w-8 h-8 rounded-lg',
  sm: 'w-11 h-11 rounded-xl',
  md: 'w-16 h-16 rounded-2xl',
  lg: 'w-[78px] h-[78px] rounded-2xl',
  xl: 'w-24 h-24 rounded-2xl',
};

const BG_STYLES = {
  shirt: 'bg-gradient-to-br from-blue-50 via-indigo-50/70 to-slate-100 border-blue-200/70',
  trousers: 'bg-gradient-to-br from-slate-100 via-slate-50 to-zinc-100 border-slate-200/90',
  suit: 'bg-gradient-to-br from-slate-100 via-amber-50/40 to-slate-200/70 border-slate-300/80',
  khamiis: 'bg-gradient-to-br from-amber-50/70 via-stone-50 to-emerald-50/50 border-amber-200/70',
  default: 'bg-gradient-to-br from-teal-50 to-slate-100 border-teal-200/70',
};

export function GarmentMockupStage({ category, name, fabricImage, raw = false, className = '' }) {
  const uid = useId();
  const kind = detectGarmentKind(category || name);
  const studioPhoto = getGarmentStudioPhoto(category || name);

  // If no custom fabric uploaded yet, show the crisp real studio garment photo
  if (!fabricImage) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={studioPhoto}
          alt={name || 'Garment'}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  // If raw mode requested OR the image is already one of our curated real studio photos, show it directly
  const isStudioAsset =
    typeof fabricImage === 'string' && fabricImage.startsWith('/images/tailor/');
  if (raw || isStudioAsset) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={fabricImage}
          alt={name || 'Fabric'}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  // For uploaded fabric photos (Camera / Gallery): cut & tailor the uploaded fabric
  // directly into the exact Shirt / Trousers / Suit / Khamiis silhouette!
  let GarmentShape = ShirtIllustration;
  if (kind === 'trousers') GarmentShape = TrousersIllustration;
  else if (kind === 'suit') GarmentShape = SuitIllustration;
  else if (kind === 'khamiis') GarmentShape = KhamiisIllustration;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-b from-slate-50 via-white to-slate-100 flex items-center justify-center p-2 ${className}`}
    >
      <div className="w-full h-full max-w-[92%] max-h-[92%] drop-shadow-md transition-transform duration-500 group-hover:scale-105">
        <GarmentShape uid={uid} fabricImage={fabricImage} />
      </div>
    </div>
  );
}

export default function GarmentAvatar({ garment, name, fabricImage, size = 'md', className = '' }) {
  const kind = detectGarmentKind(garment || name);
  const label = typeof garment === 'string' ? garment : garment?.name_en || name || 'Garment';

  return (
    <div
      className={`shrink-0 border shadow-xs flex items-center justify-center overflow-hidden ${
        SIZE_CLASSES[size] || SIZE_CLASSES.md
      } ${BG_STYLES[kind]} ${className}`}
    >
      <GarmentMockupStage category={kind} name={label} fabricImage={fabricImage} />
    </div>
  );
}
