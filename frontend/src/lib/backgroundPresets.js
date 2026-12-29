// پریست‌های پس‌زمینه چت — فقط از این ۱۰ گرادیانت و ۱۰ الگوی SVG قابل انتخاب‌اند.

export const DEFAULT_GRADIENT_ID = 'midnight-aurora';
export const DEFAULT_PATTERN_ID = 'stars';
export const BACKGROUND_CACHE_KEY = 'bms.background.v2';

export const GRADIENT_PRESETS = [
  {
    id: 'midnight-aurora',
    name: 'شفق نیمه‌شب',
    css: `
      radial-gradient(80% 60% at 12% 10%, rgba(56, 189, 248, 0.30) 0%, transparent 60%),
      radial-gradient(70% 60% at 88% 8%, rgba(168, 85, 247, 0.34) 0%, transparent 62%),
      radial-gradient(80% 65% at 50% 105%, rgba(236, 72, 153, 0.20) 0%, transparent 65%),
      linear-gradient(160deg, #0b1238 0%, #17124a 38%, #2a1460 68%, #3b1765 100%)
    `,
  },
  {
    id: 'deep-ocean',
    name: 'اقیانوس عمیق',
    css: `
      radial-gradient(75% 60% at 18% 15%, rgba(34, 211, 238, 0.28) 0%, transparent 60%),
      radial-gradient(70% 60% at 85% 25%, rgba(59, 130, 246, 0.26) 0%, transparent 60%),
      radial-gradient(80% 70% at 50% 100%, rgba(20, 184, 166, 0.22) 0%, transparent 65%),
      linear-gradient(155deg, #04162b 0%, #07304a 45%, #0a4a5c 100%)
    `,
  },
  {
    id: 'violet-dusk',
    name: 'غروب بنفش',
    css: `
      radial-gradient(75% 60% at 80% 12%, rgba(244, 114, 182, 0.30) 0%, transparent 60%),
      radial-gradient(70% 60% at 15% 82%, rgba(139, 92, 246, 0.30) 0%, transparent 62%),
      radial-gradient(70% 60% at 55% 100%, rgba(251, 146, 60, 0.12) 0%, transparent 65%),
      linear-gradient(150deg, #1d0b2e 0%, #34124a 48%, #4a1a54 100%)
    `,
  },
  {
    id: 'forest-night',
    name: 'جنگل شب',
    css: `
      radial-gradient(70% 55% at 18% 22%, rgba(52, 211, 153, 0.26) 0%, transparent 62%),
      radial-gradient(70% 55% at 85% 75%, rgba(45, 212, 191, 0.22) 0%, transparent 62%),
      radial-gradient(70% 60% at 50% 100%, rgba(132, 204, 22, 0.14) 0%, transparent 65%),
      linear-gradient(155deg, #051d18 0%, #0a3329 45%, #0e4434 100%)
    `,
  },
  {
    id: 'ember-glow',
    name: 'درخشش زغال',
    css: `
      radial-gradient(75% 60% at 80% 18%, rgba(251, 146, 60, 0.34) 0%, transparent 62%),
      radial-gradient(65% 55% at 15% 78%, rgba(239, 68, 68, 0.24) 0%, transparent 60%),
      radial-gradient(70% 60% at 55% 100%, rgba(245, 158, 11, 0.22) 0%, transparent 65%),
      linear-gradient(150deg, #240d0a 0%, #3d1710 45%, #51200f 100%)
    `,
  },
  {
    id: 'rose-quartz',
    name: 'کوارتز صورتی',
    css: `
      radial-gradient(75% 60% at 22% 18%, rgba(251, 113, 133, 0.30) 0%, transparent 62%),
      radial-gradient(70% 60% at 82% 72%, rgba(192, 132, 252, 0.26) 0%, transparent 60%),
      radial-gradient(70% 60% at 50% 100%, rgba(253, 186, 116, 0.12) 0%, transparent 65%),
      linear-gradient(150deg, #260f22 0%, #3e1736 48%, #4a1c42 100%)
    `,
  },
  {
    id: 'slate-fog',
    name: 'مه سنگی',
    css: `
      radial-gradient(75% 60% at 25% 12%, rgba(125, 211, 252, 0.16) 0%, transparent 62%),
      radial-gradient(70% 60% at 85% 82%, rgba(100, 116, 139, 0.30) 0%, transparent 62%),
      radial-gradient(70% 60% at 50% 100%, rgba(99, 102, 241, 0.12) 0%, transparent 65%),
      linear-gradient(155deg, #0c1018 0%, #1a2330 48%, #263345 100%)
    `,
  },
  {
    id: 'northern-lights',
    name: 'شفق قطبی',
    css: `
      radial-gradient(75% 60% at 12% 20%, rgba(45, 212, 191, 0.32) 0%, transparent 62%),
      radial-gradient(70% 60% at 82% 12%, rgba(139, 92, 246, 0.30) 0%, transparent 62%),
      radial-gradient(75% 60% at 55% 95%, rgba(52, 211, 153, 0.22) 0%, transparent 65%),
      linear-gradient(155deg, #041c22 0%, #072e36 45%, #0c3a3a 100%)
    `,
  },
  {
    id: 'warm-cocoa',
    name: 'کاکائوی گرم',
    css: `
      radial-gradient(75% 60% at 75% 18%, rgba(245, 158, 11, 0.28) 0%, transparent 62%),
      radial-gradient(65% 55% at 15% 82%, rgba(180, 83, 9, 0.26) 0%, transparent 60%),
      radial-gradient(65% 55% at 50% 100%, rgba(190, 24, 93, 0.12) 0%, transparent 65%),
      linear-gradient(150deg, #1e120c 0%, #33200f 48%, #442a14 100%)
    `,
  },
  {
    id: 'arctic-mist',
    name: 'مه قطبی',
    css: `
      radial-gradient(75% 60% at 22% 16%, rgba(125, 211, 252, 0.28) 0%, transparent 62%),
      radial-gradient(70% 60% at 82% 78%, rgba(129, 140, 248, 0.26) 0%, transparent 60%),
      radial-gradient(70% 60% at 50% 100%, rgba(56, 189, 248, 0.20) 0%, transparent 65%),
      linear-gradient(155deg, #081826 0%, #0f2d44 48%, #163d5a 100%)
    `,
  },
];

const STROKE = `fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;

function svgWrap(inner, size = 320) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`;
}

const PATTERN_DEFINITIONS = [
  {
    id: 'cats',
    name: 'گربه و پنجه',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(42 46)">
          <path d="M4 18 L2 4 L14 12 C18 10 24 10 28 12 L40 4 L38 18 C42 24 42 34 38 40 C32 48 10 48 4 40 C0 34 0 24 4 18 Z"/>
          <circle cx="14" cy="26" r="1.6"/><circle cx="28" cy="26" r="1.6"/>
          <path d="M18 32 Q21 35 24 32 M2 28 L11 29 M2 34 L11 32 M40 28 L31 29 M40 34 L31 32"/>
        </g>
        <g transform="translate(170 30) rotate(14)">
          <ellipse cx="12" cy="20" rx="8" ry="7"/>
          <circle cx="2" cy="10" r="3"/><circle cx="9" cy="5" r="3"/><circle cx="17" cy="5" r="3"/><circle cx="24" cy="10" r="3"/>
        </g>
        <g transform="translate(250 90) rotate(-8)">
          <path d="M4 18 L2 4 L14 12 C18 10 24 10 28 12 L40 4 L38 18 C42 24 42 34 38 40 C32 48 10 48 4 40 C0 34 0 24 4 18 Z"/>
          <circle cx="14" cy="26" r="1.6"/><circle cx="28" cy="26" r="1.6"/>
          <path d="M18 32 Q21 35 24 32"/>
        </g>
        <g transform="translate(90 160) rotate(-12)">
          <ellipse cx="12" cy="20" rx="8" ry="7"/>
          <circle cx="2" cy="10" r="3"/><circle cx="9" cy="5" r="3"/><circle cx="17" cy="5" r="3"/><circle cx="24" cy="10" r="3"/>
        </g>
        <g transform="translate(210 200) rotate(10)">
          <ellipse cx="12" cy="20" rx="8" ry="7"/>
          <circle cx="2" cy="10" r="3"/><circle cx="9" cy="5" r="3"/><circle cx="17" cy="5" r="3"/><circle cx="24" cy="10" r="3"/>
        </g>
        <g transform="translate(30 230) rotate(8)">
          <path d="M4 18 L2 4 L14 12 C18 10 24 10 28 12 L40 4 L38 18 C42 24 42 34 38 40 C32 48 10 48 4 40 C0 34 0 24 4 18 Z"/>
          <circle cx="14" cy="26" r="1.6"/><circle cx="28" cy="26" r="1.6"/>
          <path d="M18 32 Q21 35 24 32"/>
        </g>
        <path d="M130 250 l6 6 M148 256 l-6 6 M170 250 l6 6 M188 256 l-6 6" opacity=".7"/>
      </g>
    `),
  },
  {
    id: 'weather',
    name: 'هوا و خورشید',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(30 38)">
          <circle cx="20" cy="20" r="9"/>
          <path d="M20 2v5 M20 33v5 M2 20h5 M33 20h5 M7 7l4 4 M29 29l4 4 M33 7l-4 4 M11 29l-4 4"/>
        </g>
        <g transform="translate(150 30)">
          <path d="M8 36 C8 26 16 22 22 24 C26 14 42 14 46 25 C56 24 62 32 60 40 C58 46 52 48 46 48 L14 48 C4 48 0 42 8 36 Z"/>
        </g>
        <g transform="translate(255 40)">
          <path d="M2 26 C2 19 8 16 13 18 C16 10 28 10 31 19 C39 18 44 24 42 30 C40 35 36 36 32 36 L7 36 C1 36 -2 31 2 26 Z"/>
          <path d="M10 42 l-3 7 M20 42 l-3 7 M30 42 l-3 7"/>
        </g>
        <g transform="translate(50 150)">
          <path d="M2 26 C2 19 8 16 13 18 C16 10 28 10 31 19 C39 18 44 24 42 30 C40 35 36 36 32 36 L7 36 C1 36 -2 31 2 26 Z"/>
          <path d="M12 44 l-4 9 M22 44 l-4 9 M32 44 l-4 9"/>
        </g>
        <g transform="translate(160 140)">
          <path d="M22 4 L8 26 H18 L14 44 L32 20 H21 Z"/>
        </g>
        <g transform="translate(240 170) rotate(-10)">
          <path d="M8 36 C8 26 16 22 22 24 C26 14 42 14 46 25 C56 24 62 32 60 40 C58 46 52 48 46 48 L14 48 C4 48 0 42 8 36 Z"/>
        </g>
        <g transform="translate(20 228)">
          <circle cx="20" cy="20" r="9"/>
          <path d="M20 2v5 M20 33v5 M2 20h5 M33 20h5 M7 7l4 4 M29 29l4 4 M33 7l-4 4 M11 29l-4 4"/>
        </g>
        <g transform="translate(110 260)">
          <path d="M2 22 C2 15 8 12 13 14 C16 6 28 6 31 15 C39 14 44 20 42 26 C40 31 36 32 32 32 L7 32 C1 32 -2 27 2 22 Z"/>
        </g>
        <circle cx="230" cy="270" r="2.5" fill="#fff" stroke="none" opacity=".6"/>
        <circle cx="280" cy="250" r="1.8" fill="#fff" stroke="none" opacity=".5"/>
      </g>
    `),
  },
  {
    id: 'stars',
    name: 'ستاره و سیاره',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <path d="M40 24 L44 38 L58 42 L44 46 L40 60 L36 46 L22 42 L36 38 Z"/>
        <path d="M250 60 L253 70 L263 73 L253 76 L250 86 L247 76 L237 73 L247 70 Z"/>
        <path d="M120 130 L123 140 L133 143 L123 146 L120 156 L117 146 L107 143 L117 140 Z"/>
        <path d="M60 230 L63 240 L73 243 L63 246 L60 256 L57 246 L47 243 L57 240 Z"/>
        <path d="M260 240 L262 247 L269 249 L262 251 L260 258 L258 251 L251 249 L258 247 Z"/>
        <g transform="translate(140 40)">
          <circle cx="26" cy="26" r="16"/>
          <ellipse cx="26" cy="26" rx="30" ry="8" transform="rotate(-20 26 26)"/>
        </g>
        <g transform="translate(210 140)">
          <path d="M24 8 A18 18 0 1 0 32 38 A14 14 0 0 1 24 8 Z"/>
        </g>
        <g transform="translate(30 120)">
          <circle cx="22" cy="22" r="14"/>
          <path d="M2 22 C10 16 34 16 42 22 M4 30 C14 36 30 36 40 30"/>
        </g>
        <circle cx="180" cy="230" r="2.5" fill="#fff" stroke="none" opacity=".65"/>
        <circle cx="290" cy="160" r="1.8" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="100" cy="270" r="1.8" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="150" cy="250" r="1.2" fill="#fff" stroke="none" opacity=".6"/>
        <circle cx="300" cy="30" r="1.5" fill="#fff" stroke="none" opacity=".5"/>
      </g>
    `),
  },
  {
    id: 'leaves',
    name: 'برگ و طبیعت',
    opacity: 0.14,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(34 30) rotate(24)">
          <path d="M2 34 C10 12 30 2 52 4 C50 26 38 46 16 50 C10 46 4 42 2 34 Z"/>
          <path d="M8 44 C16 34 28 22 46 10 M18 32 C16 26 15 22 15 18 M28 24 C34 24 38 24 42 22"/>
        </g>
        <g transform="translate(180 26) rotate(-30)">
          <path d="M2 34 C10 12 30 2 52 4 C50 26 38 46 16 50 C10 46 4 42 2 34 Z"/>
          <path d="M8 44 C16 34 28 22 46 10 M18 32 C16 26 15 22 15 18"/>
        </g>
        <g transform="translate(52 150) rotate(-18)">
          <path d="M2 34 C10 12 30 2 52 4 C50 26 38 46 16 50 C10 46 4 42 2 34 Z"/>
          <path d="M8 44 C16 34 28 22 46 10 M18 32 C16 26 15 22 15 18 M28 24 C34 24 38 24 42 22"/>
        </g>
        <g transform="translate(214 150) rotate(32)">
          <path d="M2 34 C10 12 30 2 52 4 C50 26 38 46 16 50 C10 46 4 42 2 34 Z"/>
          <path d="M8 44 C16 34 28 22 46 10"/>
        </g>
        <g transform="translate(112 238) rotate(8)">
          <path d="M2 30 C10 10 26 2 44 4 C42 24 32 40 14 44 C8 40 4 36 2 30 Z"/>
          <path d="M8 38 C14 30 24 20 38 10"/>
        </g>
        <path d="M150 100 C158 88 166 78 176 70 M140 110 C134 122 130 132 128 144" opacity=".6"/>
        <circle cx="270" cy="270" r="2.2" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="30" cy="270" r="2" fill="#fff" stroke="none" opacity=".45"/>
        <circle cx="282" cy="100" r="1.8" fill="#fff" stroke="none" opacity=".45"/>
      </g>
    `),
  },
  {
    id: 'coffee',
    name: 'قهوه دنج',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(32 34)">
          <path d="M6 22 H42 V42 C42 52 34 58 24 58 C14 58 6 52 6 42 Z"/>
          <path d="M42 28 H50 C58 28 58 44 50 44 H42"/>
          <path d="M14 14 C12 8 18 6 16 2 M26 14 C24 8 30 6 28 2 M38 14 C36 8 42 6 40 2"/>
        </g>
        <g transform="translate(170 24) rotate(-18)">
          <ellipse cx="16" cy="16" rx="12" ry="8"/>
          <path d="M6 14 C10 20 22 22 28 16 M14 8 C18 12 18 20 14 24"/>
        </g>
        <g transform="translate(232 130) rotate(14)">
          <ellipse cx="16" cy="16" rx="12" ry="8"/>
          <path d="M6 14 C10 20 22 22 28 16"/>
        </g>
        <g transform="translate(52 154)">
          <path d="M6 22 H42 V42 C42 52 34 58 24 58 C14 58 6 52 6 42 Z"/>
          <path d="M42 28 H50 C58 28 58 44 50 44 H42"/>
          <path d="M14 14 C12 8 18 6 16 2 M26 14 C24 8 30 6 28 2"/>
        </g>
        <g transform="translate(168 180) rotate(8)">
          <path d="M4 34 C6 22 18 16 28 18 C36 6 56 8 60 20 C72 20 76 32 70 40 C64 48 54 48 48 48 H16 C6 48 0 42 4 34 Z"/>
          <path d="M16 20 C14 14 20 12 18 8 M28 16 C26 10 32 8 30 4"/>
        </g>
        <g transform="translate(30 252) rotate(-10)">
          <ellipse cx="16" cy="16" rx="12" ry="8"/>
          <path d="M6 14 C10 20 22 22 28 16"/>
        </g>
        <g transform="translate(250 248) rotate(24)">
          <ellipse cx="16" cy="16" rx="12" ry="8"/>
          <path d="M6 14 C10 20 22 22 28 16 M14 8 C18 12 18 20 14 24"/>
        </g>
        <path d="M128 116 h14 M135 109 v14" opacity=".7"/>
        <path d="M128 244 h14 M135 237 v14" opacity=".7"/>
      </g>
    `),
  },
  {
    id: 'gaming',
    name: 'بازی و دسته',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(34 38)">
          <path d="M16 10 H48 C62 10 70 22 74 38 C78 54 74 64 64 64 C56 64 52 56 48 48 H16 C12 56 8 64 0 64 C-10 64 -14 54 -10 38 C-6 22 2 10 16 10 Z"/>
          <path d="M14 26 v12 M8 32 h12"/>
          <circle cx="54" cy="26" r="3"/><circle cx="62" cy="34" r="3"/>
          <path d="M45 38 h8"/>
        </g>
        <g transform="translate(210 34)">
          <rect x="0" y="14" width="12" height="12" rx="2"/>
          <rect x="14" y="14" width="12" height="12" rx="2"/>
          <rect x="7" y="0" width="12" height="12" rx="2"/>
          <rect x="7" y="28" width="12" height="12" rx="2"/>
        </g>
        <g transform="translate(50 170)">
          <path d="M16 10 H48 C62 10 70 22 74 38 C78 54 74 64 64 64 C56 64 52 56 48 48 H16 C12 56 8 64 0 64 C-10 64 -14 54 -10 38 C-6 22 2 10 16 10 Z"/>
          <path d="M14 26 v12 M8 32 h12"/>
          <circle cx="54" cy="26" r="3"/><circle cx="62" cy="34" r="3"/>
        </g>
        <g transform="translate(218 160)">
          <path d="M16 10 H48 C62 10 70 22 74 38 C78 54 74 64 64 64 C56 64 52 56 48 48 H16 C12 56 8 64 0 64 C-10 64 -14 54 -10 38 C-6 22 2 10 16 10 Z"/>
          <path d="M14 26 v12 M8 32 h12"/>
          <circle cx="54" cy="26" r="3"/><circle cx="62" cy="34" r="3"/>
        </g>
        <g transform="translate(130 238)">
          <path d="M8 16 L32 8 L56 16 V40 L32 48 L8 40 Z"/>
          <path d="M8 16 L32 24 L56 16 M32 24 V48"/>
        </g>
        <path d="M258 228 h14 M265 221 v14" opacity=".7"/>
        <circle cx="20" cy="110" r="2" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="280" cy="120" r="2" fill="#fff" stroke="none" opacity=".5"/>
      </g>
    `),
  },
  {
    id: 'music',
    name: 'موسیقی و هدفون',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(36 36)">
          <path d="M6 44 V28 C6 12 18 2 32 2 C46 2 58 12 58 28 V44"/>
          <rect x="0" y="36" width="14" height="24" rx="6"/>
          <rect x="50" y="36" width="14" height="24" rx="6"/>
        </g>
        <g transform="translate(190 34)">
          <path d="M14 4 V44 M14 10 C26 6 34 14 42 10 V32 C34 36 26 28 14 32"/>
          <ellipse cx="6" cy="46" rx="8" ry="6"/>
          <ellipse cx="34" cy="34" rx="8" ry="6"/>
        </g>
        <g transform="translate(64 158)">
          <path d="M14 4 V44 M14 10 C26 6 34 14 42 10 V32 C34 36 26 28 14 32"/>
          <ellipse cx="6" cy="46" rx="8" ry="6"/>
          <ellipse cx="34" cy="34" rx="8" ry="6"/>
        </g>
        <g transform="translate(210 170)">
          <path d="M6 44 V28 C6 12 18 2 32 2 C46 2 58 12 58 28 V44"/>
          <rect x="0" y="36" width="14" height="24" rx="6"/>
          <rect x="50" y="36" width="14" height="24" rx="6"/>
        </g>
        <g transform="translate(100 242)">
          <path d="M10 4 V40 M10 10 C20 6 28 14 36 10 V28 C28 32 20 24 10 28"/>
          <ellipse cx="2" cy="42" rx="7" ry="5"/>
          <ellipse cx="28" cy="32" rx="7" ry="5"/>
        </g>
        <path d="M150 118 q8 6 0 12 q-8 6 0 12 M166 112 q12 12 0 24 q-12 12 0 24" opacity=".65"/>
        <circle cx="276" cy="126" r="2" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="24" cy="272" r="2" fill="#fff" stroke="none" opacity=".5"/>
      </g>
    `),
  },
  {
    id: 'space',
    name: 'فضا و موشک',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(54 30) rotate(35)">
          <path d="M20 0 C34 8 42 26 42 48 L30 42 V62 L20 54 L10 62 V42 L-2 48 C-2 26 6 8 20 0 Z"/>
          <circle cx="20" cy="26" r="6"/>
          <path d="M10 54 L6 70 M30 54 L34 70"/>
        </g>
        <g transform="translate(210 46)">
          <circle cx="24" cy="24" r="14"/>
          <ellipse cx="24" cy="24" rx="30" ry="7" transform="rotate(-18 24 24)"/>
        </g>
        <g transform="translate(190 156) rotate(-25)">
          <path d="M20 0 C34 8 42 26 42 48 L30 42 V62 L20 54 L10 62 V42 L-2 48 C-2 26 6 8 20 0 Z"/>
          <circle cx="20" cy="26" r="6"/>
        </g>
        <g transform="translate(42 170)">
          <circle cx="24" cy="24" r="14"/>
          <ellipse cx="24" cy="24" rx="30" ry="7" transform="rotate(20 24 24)"/>
          <circle cx="18" cy="20" r="3" opacity=".7"/>
        </g>
        <g transform="translate(90 246) rotate(18)">
          <path d="M8 14 C16 6 30 4 42 8 L38 18 C30 14 20 16 14 22 Z"/>
        </g>
        <path d="M150 120 L154 132 L166 136 L154 140 L150 152 L146 140 L134 136 L146 132 Z"/>
        <path d="M264 200 L267 209 L276 212 L267 215 L264 224 L261 215 L252 212 L261 209 Z"/>
        <circle cx="100" cy="90" r="2" fill="#fff" stroke="none" opacity=".6"/>
        <circle cx="270" cy="130" r="1.8" fill="#fff" stroke="none" opacity=".55"/>
        <circle cx="150" cy="280" r="1.8" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="26" cy="110" r="1.5" fill="#fff" stroke="none" opacity=".5"/>
      </g>
    `),
  },
  {
    id: 'geometry',
    name: 'اشکال هندسی',
    opacity: 0.14,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <path d="M46 30 L68 68 H24 Z"/>
        <rect x="170" y="28" width="40" height="40" rx="6" transform="rotate(14 190 48)"/>
        <circle cx="268" cy="56" r="18"/>
        <path d="M132 96 h24 M144 84 v24"/>
        <path d="M30 144 L56 128 L82 144 L82 172 L56 188 L30 172 Z"/>
        <circle cx="166" cy="158" r="22"/>
        <circle cx="166" cy="158" r="8"/>
        <path d="M226 138 l20 34 h-40 Z"/>
        <path d="M20 232 q14 -14 28 0 q14 14 28 0 q14 -14 28 0" />
        <rect x="146" y="210" width="36" height="36" rx="6" transform="rotate(-18 164 228)"/>
        <path d="M238 208 L260 246 H216 Z"/>
        <circle cx="284" cy="270" r="5"/>
        <circle cx="124" cy="286" r="4"/>
        <path d="M160 72 l8 8 M168 72 l-8 8" opacity=".7"/>
        <path d="M262 176 l10 0 M267 171 l0 10" opacity=".7"/>
      </g>
    `),
  },
  {
    id: 'everyday',
    name: 'اشیا و نمادهای روزمره',
    opacity: 0.15,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(34 34)">
          <circle cx="26" cy="26" r="22"/>
          <circle cx="18" cy="22" r="1.8"/><circle cx="34" cy="22" r="1.8"/>
          <path d="M16 32 Q26 42 36 32"/>
        </g>
        <g transform="translate(196 30)">
          <path d="M24 42 C24 42 2 30 2 16 C2 6 12 2 18 6 C21 8 23 12 24 14 C25 12 27 8 30 6 C36 2 46 6 46 16 C46 30 24 42 24 42 Z"/>
        </g>
        <g transform="translate(48 150)">
          <path d="M24 42 C24 42 2 30 2 16 C2 6 12 2 18 6 C21 8 23 12 24 14 C25 12 27 8 30 6 C36 2 46 6 46 16 C46 30 24 42 24 42 Z"/>
        </g>
        <g transform="translate(196 148)">
          <rect x="6" y="10" width="42" height="48" rx="6"/>
          <path d="M16 10 V4 H38 V10 M14 24 H40 M14 34 H40 M14 44 H32"/>
        </g>
        <g transform="translate(112 236)">
          <rect x="4" y="16" width="46" height="36" rx="8"/>
          <path d="M14 16 V10 C14 4 40 4 40 10 V16"/>
          <circle cx="27" cy="34" r="7"/>
          <path d="M27 34 V28 M27 34 L32 38"/>
        </g>
        <g transform="translate(30 240)">
          <circle cx="20" cy="20" r="16"/>
          <path d="M20 10 V20 L27 24"/>
        </g>
        <g transform="translate(246 232)">
          <path d="M4 8 H42 V36 H14 L4 44 Z"/>
          <path d="M12 18 H34 M12 26 H28"/>
        </g>
        <path d="M134 120 L138 132 L150 136 L138 140 L134 152 L130 140 L118 136 L130 132 Z"/>
        <circle cx="282" cy="120" r="2" fill="#fff" stroke="none" opacity=".5"/>
        <circle cx="150" cy="30" r="1.8" fill="#fff" stroke="none" opacity=".5"/>
      </g>
    `),
  },
];

function toDataUri(svg) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const PATTERN_PRESETS = PATTERN_DEFINITIONS.map((p) => ({
  ...p,
  dataUri: toDataUri(p.svg),
}));

export function getGradientPreset(id) {
  return GRADIENT_PRESETS.find((g) => g.id === id) || GRADIENT_PRESETS[0];
}

export function getPatternPreset(id) {
  return PATTERN_PRESETS.find((p) => p.id === id) || PATTERN_PRESETS[0];
}

export function normalizeAppearance(settings) {
  const gradient = GRADIENT_PRESETS.some((g) => g.id === settings?.backgroundGradient)
    ? settings.backgroundGradient
    : DEFAULT_GRADIENT_ID;
  const pattern = PATTERN_PRESETS.some((p) => p.id === settings?.backgroundPattern)
    ? settings.backgroundPattern
    : DEFAULT_PATTERN_ID;
  return { backgroundGradient: gradient, backgroundPattern: pattern };
}

export function applyBackgroundTheme(settings) {
  if (typeof document === 'undefined') return;
  const { backgroundGradient, backgroundPattern } = normalizeAppearance(settings);
  const gradient = getGradientPreset(backgroundGradient);
  const pattern = getPatternPreset(backgroundPattern);
  const root = document.documentElement;
  root.style.setProperty('--app-bg-gradient', gradient.css.trim());
  root.style.setProperty('--app-bg-pattern', pattern.dataUri);
  root.style.setProperty('--app-bg-tile-size', `${pattern.tileSize}px`);
  root.style.setProperty('--app-bg-pattern-opacity', String(pattern.opacity));
  root.dataset.bgGradient = backgroundGradient;
  root.dataset.bgPattern = backgroundPattern;
}

export function patternPreviewStyle(pattern) {
  return {
    backgroundImage: pattern.dataUri,
    backgroundSize: `${Math.round(pattern.tileSize * 0.45)}px ${Math.round(pattern.tileSize * 0.45)}px`,
    backgroundRepeat: 'repeat',
  };
}

/**
 * آخرین پس‌زمینه‌ی انتخاب‌شده را روی همین دستگاه ذخیره می‌کند تا صفحات
 * ورود/ثبت‌نام هم بدون درخواست اضافه و بدون پرش، همان پس‌زمینه را نشان دهند.
 */
export function saveCachedAppearance(settings) {
  if (typeof localStorage === 'undefined' || typeof document === 'undefined') return;
  try {
    const normalized = normalizeAppearance(settings);
    const gradient = getGradientPreset(normalized.backgroundGradient);
    const pattern = getPatternPreset(normalized.backgroundPattern);
    localStorage.setItem(BACKGROUND_CACHE_KEY, JSON.stringify({
      backgroundGradient: normalized.backgroundGradient,
      backgroundPattern: normalized.backgroundPattern,
      gradientCss: gradient.css.trim(),
      patternDataUri: pattern.dataUri,
      tileSize: `${pattern.tileSize}px`,
      opacity: pattern.opacity,
    }));
  } catch {
    /* ذخیره‌سازی محلی در دسترس نیست */
  }
}

export function loadCachedAppearance() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BACKGROUND_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return normalizeAppearance(parsed);
  } catch {
    return null;
  }
}

export function applyInitialCachedAppearance() {
  if (typeof document === 'undefined') return;
  const cached = loadCachedAppearance();
  applyBackgroundTheme(cached);
}
