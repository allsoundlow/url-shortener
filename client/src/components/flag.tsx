import { type Color, FLAGS } from '@/lib/signal-flags';

const FILL: Record<Color, string> = {
  blue: 'fill-(--flag-blue)',
  red: 'fill-(--flag-red)',
  yellow: 'fill-(--flag-yellow)',
  white: 'fill-(--flag-white)',
  black: 'fill-(--flag-black)',
};

/** The flag for one character, 1em high. */
export function Flag({ char }: { char: string }) {
  const name = char.toUpperCase();
  const flag = FLAGS[name];

  if (!flag) {
    // "-" and "_" have no flag. Ships leave a gap with bare line, called a tackline.
    return (
      <svg viewBox="0 0 30 60" className="block h-[1em] w-auto">
        <path d="M0 30h30" className="stroke-white stroke-2" />
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${flag.width} 60`} className="block h-[1em] w-auto">
      <clipPath id={`flag-${name}`}>
        <path d={flag.outline} />
      </clipPath>
      <g clipPath={`url(#flag-${name})`}>
        {flag.layers.map(([color, d], index) => (
          <path key={index} d={d} className={FILL[color]} />
        ))}
        <path d={flag.outline} className="fill-none stroke-white stroke-2" />
      </g>
    </svg>
  );
}
