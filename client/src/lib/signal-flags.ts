export type Color = 'blue' | 'red' | 'yellow' | 'white' | 'black';

/** Layers are SVG paths, painted in order. */
type Flag = { width: number; outline: string; layers: [Color, string][] };

const ALL = 'M0 0h90v60H0z';
const TOP = 'M0 0h90v30H0z';
const SALTIRE = 'M0 0h9L30 21 51 0h9v9L39 30 60 51v9h-9L30 39 9 60H0v-9L21 30 0 9z';
const PENNANT_CROSS = 'M0 22h90v16H0zM20 0h14v60H20z';

// International Code of Signals. Letters are squares, digits are pennants. The mast is on the left.
export const FLAGS: Record<string, Flag> = {
  A: swallowtail(['white', ALL], ['blue', 'M30 0h30v60H30z']),
  B: swallowtail(['red', ALL]),
  C: square(['blue', ALL], ['white', 'M0 12h60v36H0z'], ['red', 'M0 24h60v12H0z']),
  D: square(['yellow', ALL], ['blue', 'M0 12h60v36H0z']),
  E: square(['red', ALL], ['blue', TOP]),
  F: square(['white', ALL], ['red', 'M30 0l30 30-30 30L0 30z']),
  G: square(['yellow', ALL], ['blue', 'M10 0h10v60H10zM30 0h10v60H30zM50 0h10v60H50z']),
  H: square(['white', ALL], ['red', 'M30 0h30v60H30z']),
  I: square(['yellow', ALL], ['black', disc(30, 14)]),
  J: square(['blue', ALL], ['white', 'M0 20h60v20H0z']),
  K: square(['yellow', ALL], ['blue', 'M30 0h30v60H30z']),
  L: square(['yellow', ALL], ['black', 'M30 0h30v30H30zM0 30h30v30H0z']),
  M: square(['blue', ALL], ['white', SALTIRE]),
  N: square(
    ['white', ALL],
    [
      'blue',
      'M0 0h15v15H0zM30 0h15v15H30zM15 15h15v15H15zM45 15h15v15H45zM0 30h15v15H0zM30 30h15v15H30zM15 45h15v15H15zM45 45h15v15H45z',
    ],
  ),
  O: square(['yellow', ALL], ['red', 'M0 0h60v60z']),
  P: square(['blue', ALL], ['white', 'M20 20h20v20H20z']),
  Q: square(['yellow', ALL]),
  R: square(['red', ALL], ['yellow', 'M24 0h12v60H24zM0 24h60v12H0z']),
  S: square(['white', ALL], ['blue', 'M20 20h20v20H20z']),
  T: square(['white', ALL], ['red', 'M0 0h20v60H0z'], ['blue', 'M40 0h20v60H40z']),
  U: square(['white', ALL], ['red', 'M0 0h30v30H0zM30 30h30v30H30z']),
  V: square(['white', ALL], ['red', SALTIRE]),
  W: square(['blue', ALL], ['white', 'M12 12h36v36H12z'], ['red', 'M23 23h14v14H23z']),
  X: square(['white', ALL], ['blue', 'M24 0h12v60H24zM0 24h60v12H0z']),
  Y: square(
    ['yellow', ALL],
    ['red', 'M12 0h12L0 24V12zM36 0h12L0 48V36zM60 0v12L12 60H0zM60 24v12L36 60H24zM60 48v12H48z'],
  ),
  Z: square(
    ['yellow', ALL],
    ['blue', 'M60 0v60L30 30z'],
    ['red', 'M0 60h60L30 30z'],
    ['black', 'M0 0v60l30-30z'],
  ),
  0: pennant(['yellow', ALL], ['red', 'M30 0h30v60H30z']),
  1: pennant(['white', ALL], ['red', disc(25, 13)]),
  2: pennant(['blue', ALL], ['white', disc(25, 13)]),
  3: pennant(['white', ALL], ['red', 'M0 0h30v60H0z'], ['blue', 'M60 0h30v60H60z']),
  4: pennant(['red', ALL], ['white', PENNANT_CROSS]),
  5: pennant(['yellow', ALL], ['blue', 'M45 0h45v60H45z']),
  6: pennant(['white', ALL], ['black', TOP]),
  7: pennant(['red', ALL], ['yellow', TOP]),
  8: pennant(['white', ALL], ['red', PENNANT_CROSS]),
  9: pennant(
    ['white', ALL],
    ['black', 'M45 0h45v30H45z'],
    ['red', 'M0 30h45v30H0z'],
    ['yellow', 'M45 30h45v30H45z'],
  ),
};

function square(...layers: Flag['layers']): Flag {
  return { width: 60, outline: 'M0 0h60v60H0z', layers };
}

function swallowtail(...layers: Flag['layers']): Flag {
  return { width: 60, outline: 'M0 0h60L45 30l15 30H0z', layers };
}

function pennant(...layers: Flag['layers']): Flag {
  return { width: 90, outline: 'M0 0l90 15v30L0 60z', layers };
}

function disc(cx: number, r: number): string {
  return `M${cx - r} 30a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}
