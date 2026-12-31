// پریست‌های پس‌زمینه چت — فقط از این ۱۰ گرادیانت و ۱۰ الگوی SVG قابل انتخاب‌اند.

export const DEFAULT_GRADIENT_ID = 'midnight-aurora';
export const DEFAULT_PATTERN_ID = 'stars';
export const BACKGROUND_CACHE_KEY = 'bms.background.v2';

export const GRADIENT_PRESETS = [
  {
    id: 'midnight-aurora',
    name: 'شفق نیمه‌شب',
    css: `
      radial-gradient(90% 65% at 12% 0%, rgba(56, 189, 248, 0.22) 0%, transparent 58%),
      radial-gradient(85% 70% at 92% 12%, rgba(124, 58, 237, 0.26) 0%, transparent 60%),
      radial-gradient(70% 55% at 55% 106%, rgba(236, 72, 153, 0.10) 0%, transparent 65%),
      linear-gradient(155deg, #060a19 0%, #0b1230 44%, #15113a 100%)
    `,
  },
  {
    id: 'deep-ocean',
    name: 'اقیانوس عمیق',
    css: `
      radial-gradient(90% 68% at 15% 8%, rgba(34, 211, 238, 0.20) 0%, transparent 58%),
      radial-gradient(85% 70% at 88% 85%, rgba(37, 99, 235, 0.16) 0%, transparent 60%),
      radial-gradient(70% 55% at 50% 104%, rgba(20, 184, 166, 0.10) 0%, transparent 65%),
      linear-gradient(160deg, #03121c 0%, #052435 46%, #08384a 100%)
    `,
  },
  {
    id: 'violet-dusk',
    name: 'غروب بنفش',
    css: `
      radial-gradient(85% 65% at 82% 8%, rgba(217, 70, 239, 0.20) 0%, transparent 58%),
      radial-gradient(80% 70% at 12% 82%, rgba(139, 92, 246, 0.24) 0%, transparent 60%),
      radial-gradient(60% 50% at 55% 106%, rgba(251, 113, 133, 0.08) 0%, transparent 65%),
      linear-gradient(155deg, #10081d 0%, #1d0d36 48%, #2a1047 100%)
    `,
  },
  {
    id: 'forest-night',
    name: 'جنگل شب',
    css: `
      radial-gradient(90% 65% at 15% 10%, rgba(16, 185, 129, 0.20) 0%, transparent 58%),
      radial-gradient(80% 70% at 88% 82%, rgba(45, 212, 191, 0.14) 0%, transparent 60%),
      radial-gradient(65% 55% at 48% 104%, rgba(132, 204, 22, 0.07) 0%, transparent 65%),
      linear-gradient(160deg, #03130f 0%, #06251f 48%, #0a3a2e 100%)
    `,
  },
  {
    id: 'ember-glow',
    name: 'درخشش زغال',
    css: `
      radial-gradient(85% 65% at 82% 10%, rgba(251, 146, 60, 0.22) 0%, transparent 58%),
      radial-gradient(80% 70% at 12% 85%, rgba(244, 63, 94, 0.16) 0%, transparent 60%),
      radial-gradient(65% 50% at 52% 104%, rgba(251, 191, 36, 0.08) 0%, transparent 65%),
      linear-gradient(155deg, #150a08 0%, #26110d 46%, #361710 100%)
    `,
  },
  {
    id: 'rose-quartz',
    name: 'کوارتز صورتی',
    css: `
      radial-gradient(85% 65% at 18% 12%, rgba(251, 113, 133, 0.20) 0%, transparent 58%),
      radial-gradient(80% 70% at 85% 80%, rgba(192, 132, 252, 0.16) 0%, transparent 60%),
      radial-gradient(65% 55% at 50% 104%, rgba(253, 186, 116, 0.07) 0%, transparent 65%),
      linear-gradient(155deg, #150a13 0%, #241022 48%, #31142f 100%)
    `,
  },
  {
    id: 'slate-fog',
    name: 'مه سنگی',
    css: `
      radial-gradient(90% 65% at 20% 8%, rgba(125, 211, 252, 0.14) 0%, transparent 58%),
      radial-gradient(80% 70% at 82% 85%, rgba(100, 116, 139, 0.18) 0%, transparent 60%),
      radial-gradient(65% 55% at 50% 104%, rgba(99, 102, 241, 0.08) 0%, transparent 65%),
      linear-gradient(160deg, #0a0e15 0%, #111827 48%, #1a2435 100%)
    `,
  },
  {
    id: 'northern-lights',
    name: 'شفق قطبی',
    css: `
      radial-gradient(80% 65% at 12% 18%, rgba(45, 212, 191, 0.20) 0%, transparent 58%),
      radial-gradient(75% 65% at 84% 12%, rgba(139, 92, 246, 0.18) 0%, transparent 60%),
      radial-gradient(75% 60% at 55% 98%, rgba(52, 211, 153, 0.12) 0%, transparent 65%),
      linear-gradient(155deg, #03141a 0%, #06282f 48%, #0a3338 100%)
    `,
  },
  {
    id: 'warm-cocoa',
    name: 'کاکائوی گرم',
    css: `
      radial-gradient(85% 65% at 80% 12%, rgba(245, 158, 11, 0.18) 0%, transparent 58%),
      radial-gradient(80% 70% at 15% 85%, rgba(217, 119, 6, 0.14) 0%, transparent 60%),
      radial-gradient(65% 55% at 50% 104%, rgba(251, 113, 133, 0.06) 0%, transparent 65%),
      linear-gradient(155deg, #140d08 0%, #23160d 50%, #2e1e12 100%)
    `,
  },
  {
    id: 'arctic-mist',
    name: 'مه قطبی',
    css: `
      radial-gradient(90% 65% at 20% 10%, rgba(96, 165, 250, 0.18) 0%, transparent 58%),
      radial-gradient(80% 70% at 84% 82%, rgba(129, 140, 248, 0.16) 0%, transparent 60%),
      radial-gradient(65% 55% at 50% 104%, rgba(56, 189, 248, 0.10) 0%, transparent 65%),
      linear-gradient(155deg, #07111c 0%, #0b2034 50%, #12304c 100%)
    `,
  },
  {
    id: 'discord-blurple',
    name: 'دیسکورد بلورپل',
    css: `
      radial-gradient(90% 65% at 18% 0%, rgba(88, 101, 242, 0.28) 0%, transparent 58%),
      radial-gradient(80% 65% at 88% 18%, rgba(235, 69, 158, 0.14) 0%, transparent 60%),
      radial-gradient(70% 55% at 55% 106%, rgba(0, 168, 252, 0.10) 0%, transparent 65%),
      linear-gradient(158deg, #12141d 0%, #181b2a 45%, #20243c 100%)
    `,
  },
  {
    id: 'discord-nitro',
    name: 'نئون نیترو',
    css: `
      radial-gradient(85% 65% at 82% 8%, rgba(235, 69, 158, 0.22) 0%, transparent 58%),
      radial-gradient(85% 70% at 14% 82%, rgba(88, 101, 242, 0.24) 0%, transparent 60%),
      radial-gradient(60% 50% at 55% 106%, rgba(0, 168, 252, 0.08) 0%, transparent 65%),
      linear-gradient(155deg, #110d1c 0%, #1a1432 48%, #241b48 100%)
    `,
  },
  {
    id: 'discord-oled',
    name: 'تیره دیسکورد',
    css: `
      radial-gradient(85% 65% at 20% 8%, rgba(88, 101, 242, 0.18) 0%, transparent 58%),
      radial-gradient(75% 60% at 85% 88%, rgba(87, 242, 135, 0.08) 0%, transparent 62%),
      linear-gradient(160deg, #0a0b0f 0%, #101217 50%, #161a22 100%)
    `,
  },
  {
    id: 'discord-cobalt',
    name: 'کبالت دیسکورد',
    css: `
      radial-gradient(90% 65% at 15% 10%, rgba(0, 168, 252, 0.20) 0%, transparent 58%),
      radial-gradient(85% 70% at 86% 76%, rgba(88, 101, 242, 0.20) 0%, transparent 60%),
      radial-gradient(65% 50% at 50% 104%, rgba(235, 69, 158, 0.06) 0%, transparent 65%),
      linear-gradient(158deg, #07121f 0%, #0b1c30 48%, #112944 100%)
    `,
  },
  {
    id: 'discord-aurora',
    name: 'شفق دیسکورد',
    css: `
      radial-gradient(85% 65% at 14% 18%, rgba(88, 101, 242, 0.24) 0%, transparent 58%),
      radial-gradient(80% 65% at 84% 16%, rgba(87, 242, 135, 0.12) 0%, transparent 60%),
      radial-gradient(70% 55% at 50% 102%, rgba(235, 69, 158, 0.12) 0%, transparent 65%),
      linear-gradient(155deg, #0e1019 0%, #151736 48%, #1d1c4d 100%)
    `,
  },
];

const GRADIENT_THEMES = {
  'midnight-aurora': { primary: '#7b6cff', accent: '#22d3ee', surface: '#0b1230' },
  'deep-ocean': { primary: '#22d3ee', accent: '#3b82f6', surface: '#052435' },
  'violet-dusk': { primary: '#a78bfa', accent: '#f472b6', surface: '#1d0d36' },
  'forest-night': { primary: '#34d399', accent: '#2dd4bf', surface: '#06251f' },
  'ember-glow': { primary: '#fb7185', accent: '#fb923c', surface: '#26110d' },
  'rose-quartz': { primary: '#f472b6', accent: '#c084fc', surface: '#241022' },
  'slate-fog': { primary: '#a5b4fc', accent: '#7dd3fc', surface: '#111827' },
  'northern-lights': { primary: '#2dd4bf', accent: '#8b5cf6', surface: '#06282f' },
  'warm-cocoa': { primary: '#f59e0b', accent: '#f97316', surface: '#23160d' },
  'arctic-mist': { primary: '#60a5fa', accent: '#818cf8', surface: '#0b2034' },
  'discord-blurple': { primary: '#5865f2', accent: '#eb459e', surface: '#181b2a' },
  'discord-nitro': { primary: '#eb459e', accent: '#5865f2', surface: '#1a1432' },
  'discord-oled': { primary: '#5865f2', accent: '#57f287', surface: '#101217' },
  'discord-cobalt': { primary: '#00a8fc', accent: '#5865f2', surface: '#0b1c30' },
  'discord-aurora': { primary: '#8b7bff', accent: '#57f287', surface: '#151736' },
};

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  if (full.length !== 6) return { r: 99, g: 102, b: 241 };
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return { r: 99, g: 102, b: 241 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function hexToOklch(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(a * a + b2 * b2);
  let H = (Math.atan2(b2, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: H };
}

function oklchToColor(l, c, h) {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const l3 = l_ ** 3;
  const m3 = m_ ** 3;
  const s3 = s_ ** 3;
  const rl = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gl = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bl = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;
  const toSrgb = (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    return clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * clamped ** (1 / 2.4) - 0.055;
  };
  const toChannel = (v) => Math.round(toSrgb(v) * 255);
  const r = toChannel(rl);
  const g = toChannel(gl);
  const blCh = toChannel(bl);
  const hex = (v) => v.toString(16).padStart(2, '0');
  return {
    hex: `#${hex(r)}${hex(g)}${hex(blCh)}`,
    rgb: `${r} ${g} ${blCh}`,
  };
}

const ACCENT_LIGHTNESS = {
  50: 0.97, 100: 0.94, 200: 0.88, 300: 0.80, 400: 0.72,
  500: 0.64, 600: 0.54, 700: 0.46, 800: 0.39, 900: 0.32, 950: 0.24,
};
const ACCENT_CHROMA = {
  50: 0.18, 100: 0.28, 200: 0.45, 300: 0.66, 400: 0.84,
  500: 1, 600: 0.94, 700: 0.85, 800: 0.74, 900: 0.64, 950: 0.54,
};
const SURFACE_LIGHTNESS = {
  50: 0.975, 100: 0.94, 200: 0.875, 300: 0.785, 400: 0.665,
  500: 0.545, 600: 0.43, 700: 0.325, 800: 0.235, 900: 0.17, 950: 0.12,
};

function buildColorScale(baseHex, kind = 'accent') {
  const { c, h } = hexToOklch(baseHex);
  const isSurface = kind === 'surface';
  const maxChroma = isSurface
    ? Math.min(0.024, Math.max(0.012, c * 0.35))
    : Math.min(0.20, Math.max(0.07, c));
  const values = {};
  const rgb = {};
  const steps = isSurface ? SURFACE_LIGHTNESS : ACCENT_LIGHTNESS;
  for (const [step, lightness] of Object.entries(steps)) {
    const chroma = isSurface
      ? maxChroma
      : Math.min(0.20, maxChroma * ACCENT_CHROMA[step]);
    const color = oklchToColor(lightness, chroma, h);
    values[step] = color.hex;
    rgb[step] = color.rgb;
  }
  return { values, rgb };
}

export function getGradientTheme(id) {
  return GRADIENT_THEMES[id] || GRADIENT_THEMES[DEFAULT_GRADIENT_ID];
}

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
  {
    id: 'halloween',
    name: 'هالووین',
    opacity: 0.16,
    tileSize: 300,
    svg: svgWrap(`
      <g ${STROKE}>
        <g transform="translate(22 18) scale(0.95) rotate(-8)">
          <path d="M24 10C16 10 8 15 8 26C8 37 16 42 24 42C32 42 40 37 40 26C40 15 32 10 24 10Z"/>
          <path d="M15 13C11 20 11 32 15 39M33 13C37 20 37 32 33 39"/>
          <path d="M21.5 10.5C22 7 23 5 25 4L28 5C27 7 27 9 27 10.5"/>
          <path d="M14 24L18 18L21 24ZM27 24L30 18L34 24ZM24 27L22 30H26Z"/>
          <path d="M13 31L17 35L19 31L22 36L24 32L26 36L29 31L31 35L35 31"/>
        </g>
        <g transform="translate(118 16) scale(0.95)">
          <path d="M10 40V22C10 13 16 7 24 7C32 7 38 13 38 22V40L33 36L28.5 40L24 36L19.5 40L15 36Z"/>
          <path d="M10 26C6 26 4 22 5 19M38 26C42 26 44 22 43 19"/>
          <circle cx="19" cy="21" r="2.3" fill="#fff" stroke="none"/>
          <circle cx="29" cy="21" r="2.3" fill="#fff" stroke="none"/>
          <ellipse cx="24" cy="29" rx="3" ry="4"/>
        </g>
        <g transform="translate(208 18) scale(0.92) rotate(10)">
          <path d="M5 37C5 34 14 32 24 32C34 32 43 34 43 37C43 40 34 42 24 42C14 42 5 40 5 37Z"/>
          <path d="M16 33L21 15C22 11 25 9 31 9C29 12 30 15 32 18L33 33"/>
          <path d="M16.5 29C21 30.5 28 30.5 32.5 29"/>
          <rect x="22" y="26" width="5" height="5.5" rx="1"/>
        </g>
        <g transform="translate(48 108) scale(0.95) rotate(6)">
          <path d="M27 25C30 17 37 13 45 15C43 18 44 21 42 24C40 22 37 23 36 27C34 25 31 26 28 30"/>
          <g transform="translate(48 0) scale(-1 1)">
            <path d="M27 25C30 17 37 13 45 15C43 18 44 21 42 24C40 22 37 23 36 27C34 25 31 26 28 30"/>
          </g>
          <path d="M21 22C21 19 22 17 24 17C26 17 27 19 27 22C27 28 26 32 24 34C22 32 21 28 21 22Z"/>
          <path d="M21.5 18.5L21 13.5L24 16.5M26.5 18.5L27 13.5L24 16.5"/>
          <circle cx="22.8" cy="22" r=".9" fill="#fff" stroke="none"/>
          <circle cx="25.2" cy="22" r=".9" fill="#fff" stroke="none"/>
        </g>
        <g transform="translate(150 104) scale(1) rotate(-6)">
          <path d="M12 22C12 13 17 8 24 8C31 8 36 13 36 22C36 26 34 28 32 30V35C32 36 31 37 30 37H18C17 37 16 36 16 35V30C14 28 12 26 12 22Z"/>
          <circle cx="19" cy="22" r="3.2"/>
          <circle cx="29" cy="22" r="3.2"/>
          <path d="M24 27L22.5 30H25.5ZM20 37V33M24 37V33M28 37V33"/>
        </g>
        <g transform="translate(224 104) scale(0.9) rotate(10)">
          <path d="M24 1V15"/>
          <circle cx="24" cy="19" r="4"/>
          <ellipse cx="24" cy="31" rx="7" ry="9"/>
          <path d="M20 17L13 10L8 12M20 20L11 18L6 22M18 28L9 28L5 35M19 33L11 38L10 45"/>
          <g transform="translate(48 0) scale(-1 1)">
            <path d="M20 17L13 10L8 12M20 20L11 18L6 22M18 28L9 28L5 35M19 33L11 38L10 45"/>
          </g>
          <path d="M24 26L22 31L24 36L26 31Z"/>
        </g>
        <g transform="translate(28 182) scale(0.95) rotate(-12)">
          <ellipse cx="24" cy="24" rx="9" ry="7.5"/>
          <path d="M15.3 21.5L5 16V32L15.3 26.5"/>
          <path d="M32.7 21.5L43 16V32L32.7 26.5"/>
          <path d="M19.5 17.5C22 22 22 26 19.5 30.5M28.5 17.5C26 22 26 26 28.5 30.5"/>
        </g>
        <g transform="translate(100 180) scale(0.95) rotate(4)">
          <path d="M8 22C7 32 11 41 19 42H29C37 41 41 32 40 22"/>
          <ellipse cx="24" cy="22" rx="16" ry="4"/>
          <path d="M8 25C3 25 3 30 8 30M40 25C45 25 45 30 40 30M17 42L15 46M31 42L33 46"/>
          <path d="M14 32C19 34 29 34 34 32"/>
          <circle cx="18" cy="13" r="3"/>
          <circle cx="27" cy="9" r="2"/>
          <circle cx="31" cy="15" r="1.6"/>
        </g>
        <g transform="translate(196 180) scale(0.95) rotate(-10)">
          <path d="M30 8C20 8 12 16 12 25C12 34 20 42 30 41C24 37 20 32 20 25C20 18 24 12 30 8Z"/>
          <path d="M37 8V16M33 12H41M40 28V34M37 31H43"/>
        </g>
        <g transform="translate(30 244) scale(0.82) rotate(-10)">
          <path d="M24 5V43M5 24H43M10.6 10.6L37.4 37.4M37.4 10.6L10.6 37.4"/>
          <path d="M24 17L29 19L31 24L29 29L24 31L19 29L17 24L19 19Z"/>
          <path d="M24 11L33.2 14.8L37 24L33.2 33.2L24 37L14.8 33.2L11 24L14.8 14.8Z"/>
        </g>
        <g transform="translate(116 244) scale(0.9) rotate(-8)">
          <path d="M24 6C30 6 36 24 40 38C40 42 36 43 32 42H16C12 43 8 42 8 38C12 24 18 6 24 6Z"/>
          <path d="M17 22C21 24 27 24 31 22M12.5 33C19 35.5 29 35.5 35.5 33"/>
        </g>
        <g transform="translate(196 240) scale(0.86) rotate(4)">
          <path d="M12 42V19C12 11 17 7 24 7C31 7 36 11 36 19V42Z"/>
          <path d="M6 42H42M24 16V29M19 21H29M30 11L28 16L31 19"/>
          <path d="M15 42L16 38M18 42V39M34 42L33 38"/>
        </g>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(92 34)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(186 38) scale(0.85)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(272 30)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(30 124) scale(0.8)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(134 114) scale(0.9)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(206 128) "/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(282 112) scale(0.85)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(84 204) scale(0.8)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(178 198) scale(0.9)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(266 194)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(88 268) scale(0.85)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(174 260) scale(0.75)"/>
        <path d="M0 -4C.6 -1.2 1.2 -.6 4 0C1.2 .6 .6 1.2 0 4C-.6 1.2 -1.2 .6 -4 0C-1.2 -.6 -.6 -1.2 0 -4Z" fill="#fff" stroke="none" transform="translate(266 266) scale(0.9)"/>
        <circle cx="18" cy="232" r="2" fill="#fff" stroke="none" opacity=".55"/>
        <circle cx="102" cy="94" r="1.8" fill="#fff" stroke="none" opacity=".55"/>
        <circle cx="282" cy="208" r="2" fill="#fff" stroke="none" opacity=".55"/>
        <circle cx="154" cy="248" r="1.6" fill="#fff" stroke="none" opacity=".5"/>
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
  const theme = getGradientTheme(backgroundGradient);
  const root = document.documentElement;
  root.style.setProperty('--app-bg-gradient', gradient.css.trim());
  root.style.setProperty('--app-bg-pattern', pattern.dataUri);
  root.style.setProperty('--app-bg-tile-size', `${pattern.tileSize}px`);
  root.style.setProperty('--app-bg-pattern-opacity', String(pattern.opacity));

  const primaryScale = buildColorScale(theme.primary, 'accent');
  const accentScale = buildColorScale(theme.accent, 'accent');
  const surfaceScale = buildColorScale(theme.surface, 'surface');
  for (const [step, value] of Object.entries(primaryScale.values)) {
    root.style.setProperty(`--color-primary-${step}`, value);
  }
  for (const [step, value] of Object.entries(accentScale.values)) {
    root.style.setProperty(`--color-accent-${step}`, value);
  }
  for (const [step, value] of Object.entries(surfaceScale.values)) {
    root.style.setProperty(`--color-surface-${step}`, value);
  }
  root.style.setProperty('--app-primary', primaryScale.values[500]);
  root.style.setProperty('--app-primary-strong', primaryScale.values[600]);
  root.style.setProperty('--app-accent', accentScale.values[500]);
  root.style.setProperty('--app-primary-rgb', primaryScale.rgb[500]);
  root.style.setProperty('--app-primary-strong-rgb', primaryScale.rgb[600]);
  root.style.setProperty('--app-accent-rgb', accentScale.rgb[500]);
  root.style.setProperty('--app-surface-rgb', surfaceScale.rgb[950]);
  root.style.setProperty('--app-on-primary', '#ffffff');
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
