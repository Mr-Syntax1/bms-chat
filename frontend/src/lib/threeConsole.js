// ---------------------------------------------------------------------------
// فیلتر هشدارهای منسوخ‌شده‌ی three.js
// ---------------------------------------------------------------------------
// هشدار "THREE.Clock: This module has been deprecated" از خودِ
// @react-three/fiber می‌آید (`new THREE.Clock()` داخل node_modules) و در
// کد پروژه هیچ Clock ای ساخته نمی‌شود؛ پس با مهاجرت به Timer قابل رفع نیست.
// three یک قلاب رسمی دارد: setConsoleFunction(). به‌جای دست‌کاری console
// جهانی (که پیام‌های دیگر را هم قربانی می‌کند) فقط همین یک پیام را حذف
// می‌کنیم و بقیه را دست‌نخورده به console.warn می‌دهیم.
// ---------------------------------------------------------------------------

import { setConsoleFunction } from 'three';

const DEPRECATION_PATTERNS = [/Clock: This module has been deprecated/i];

let installed = false;

export function installThreeConsoleFilter() {
  if (installed || typeof setConsoleFunction !== 'function') return;
  installed = true;

  setConsoleFunction((type, message, ...rest) => {
    if (type === 'warn' && DEPRECATION_PATTERNS.some((re) => re.test(String(message)))) return;
    const fn = type === 'error' ? console.error : type === 'log' ? console.log : console.warn;
    fn.call(console, message, ...rest);
  });
}
