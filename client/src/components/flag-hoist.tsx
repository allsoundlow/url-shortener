import { Flag } from '@/components/flag';

type Props = {
  code: string;
  /** Delay between flags going up. Without it, they do not move. */
  staggerMs?: number;
};

/** Spells a code in ship signal flags. Decorative: flags do not show letter case. */
export function FlagHoist({ code, staggerMs }: Props) {
  return (
    <div aria-hidden className="@container">
      <div
        className="flex flex-wrap gap-[0.14em]"
        // 1em is the flag height: fits the code on one line, then wraps at the minimum size.
        style={{ fontSize: `clamp(2.5rem, calc(100cqw / ${code.length * 1.4}), 7rem)` }}
      >
        {[...code].map((char, index) => (
          <div
            key={`${index}${char}`}
            className={staggerMs === undefined ? undefined : 'motion-safe:animate-hoist'}
            style={{ animationDelay: `${index * (staggerMs ?? 0)}ms` }}
          >
            <Flag char={char} />
          </div>
        ))}
      </div>
    </div>
  );
}
