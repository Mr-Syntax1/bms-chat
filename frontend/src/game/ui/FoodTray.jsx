import { usePlayerStore } from '../stores/usePlayerStore';
import { GameIcon } from './icons';

/**
 * سینی غذای آماده — همیشه پایین-راست دیده می‌شود تا بازیکن بداند غذای پخته
 * شده و دقیقاً چطور بخورد. کلیک روی هر غذا آن را می‌خورد (E سریع هم کار می‌کند).
 */
export default function FoodTray() {
  const foods = usePlayerStore((s) => s.foods);
  const eatFood = usePlayerStore((s) => s.eatFood);

  // فقط چیزهای خوردنی در سینی می‌آیند (آیتم غیرغذایی نباید حتی دیده شود)
  const edible = foods.filter((f) => f?.type === 'food' || f?.edible === true);
  if (edible.length === 0) return null;

  // آخرین ۵ غذا برای اینکه سینی کوچک بماند
  const recent = edible.slice(-5).reverse();

  return (
    <div className="pointer-events-auto absolute right-3 bottom-[15.5rem] z-30 w-[168px] rounded-2xl border border-[#ffc66d]/30 bg-[#171426]/80 p-2 backdrop-blur-md">
      <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#ffc66d]/85">
        <GameIcon name="plate" className="h-3 w-3" strokeWidth={2} />
        غذای آماده
        <kbd className="ml-auto rounded border border-white/20 bg-white/10 px-1 font-mono text-[9px] text-[#ffc66d]">
          E
        </kbd>
      </div>
      <div className="flex flex-col gap-1">
        {recent.map((dish) => (
          <button
            key={dish.uid}
            type="button"
            onClick={() => eatFood(dish.uid)}
            title={`${dish.name} (${dish.qualityLabel}) — برای خوردن کلیک کن`}
            className={`flex w-full cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-left transition-colors hover:brightness-110 ${
              dish.quality === 'perfect'
                ? 'border-[#ffc66d]/50 bg-[#ffc66d]/12'
                : dish.quality === 'burnt'
                  ? 'border-[#ef4444]/40 bg-[#ef4444]/10'
                  : 'border-[#5d9b78]/35 bg-[#5d9b78]/8'
            }`}
          >
            <span className="text-[#f5ebdd]" aria-hidden="true">
              <GameIcon name={dish.icon} className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <span className="min-w-0 flex-1 truncate text-[10px] text-[#f5ebdd]/85">{dish.name}</span>
            <span className="flex items-center gap-0.5 font-mono text-[9px] text-[#65F5A0]">
              +{dish.hunger}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
