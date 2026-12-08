// ---------------------------------------------------------------------------
// floatText.js — متن‌های شناور کوتاه (مثل «+۲۰ سیری») بیرون React.
//
//  • صف ماژول‌سطح با ring-buffer ثابت؛ هیچ alloc ای در حلقه‌ی فریم نیست.
//  • فقط یک کامپوننت (FloatingTexts) این صف را می‌خواند و انیمیشن CSS را
//    با کلید یکتا اجرا می‌کند. هیچ re-render سراسری رخ نمی‌دهد.
// ---------------------------------------------------------------------------
const POOL = 6;

export const floatTextEvents = {
  // هر اسلات: { id, text, color, active, born }
  slots: Array.from({ length: POOL }, () => ({
    id: 0,
    text: '',
    color: '#65F5A0',
    active: false,
    born: 0,
  })),
  seq: 0,
};

let cursor = 0;

/**
 * یک متن شناور ثبت می‌کند.
 * @param {string} text
 * @param {string} [color]
 */
export function emitFloatText(text, color = '#65F5A0') {
  if (!text) return;
  const slot = floatTextEvents.slots[cursor];
  cursor = (cursor + 1) % POOL;
  floatTextEvents.seq += 1;
  slot.id = floatTextEvents.seq;
  slot.text = String(text);
  slot.color = color;
  slot.born = performance.now();
  slot.active = true;
}

/** اسلات‌های منقضی را خاموش می‌کند (کامپوننت فراخوانی می‌کند). */
export function pruneFloatTexts(now = performance.now(), life = 1600) {
  let changed = false;
  for (const slot of floatTextEvents.slots) {
    if (slot.active && now - slot.born >= life) {
      slot.active = false;
      changed = true;
    }
  }
  return changed;
}
