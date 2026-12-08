import { useEffect, useRef, useState } from 'react';
import { floatTextEvents, pruneFloatTexts } from '../floatText';

/**
 * متن‌های شناور «+۲۰ سیری» و مشابه. فقط وقتی اسلات فعال تغییر کند دوباره
 * رندر می‌شود (polling سبک ۱۵۰ms) و با انیمیشن CSS بالا می‌رود.
 */
export default function FloatingTexts() {
  const [, force] = useState(0);
  const shownSeq = useRef(0);

  useEffect(() => {
    const tick = () => {
      const latest = floatTextEvents.slots.reduce((m, s) => Math.max(m, s.id), 0);
      const pruned = pruneFloatTexts();
      if (latest !== shownSeq.current || pruned) {
        shownSeq.current = latest;
        force((n) => n + 1);
      }
    };
    const id = setInterval(tick, 150);
    return () => clearInterval(id);
  }, []);

  const active = floatTextEvents.slots.filter((s) => s.active);

  if (active.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[12.5rem] z-40 flex flex-col items-center gap-1">
      {active.map((slot) => (
        <div
          key={slot.id}
          className="float-text-rise select-none text-[15px] font-extrabold drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
          style={{ color: slot.color }}
        >
          {slot.text}
        </div>
      ))}
    </div>
  );
}
