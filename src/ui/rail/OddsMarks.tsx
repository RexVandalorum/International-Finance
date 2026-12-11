// Chances as marks rather than numbers: two red crosses, one, an even dash,
// one green plus, or two. Used for bills and for special projects.

const BANDS: [number, string, number, string][] = [
  [0.65, '+', 2, 'likely'], [0.55, '+', 1, 'leaning yes'], [0.45, '−', 1, 'a toss-up'], [0.35, '✕', 1, 'leaning no'], [-1, '✕', 2, 'unlikely'],
];

/** The mark, how many, and a word for it. */
export function oddsBand(odds: number): { mark: string; n: number; word: string; tone: 'up' | 'down' | 'even' } {
  const [, mark, n, word] = BANDS.find(([min]) => odds >= min)!;
  return { mark, n, word, tone: mark === '+' ? 'up' : mark === '✕' ? 'down' : 'even' };
}

export function OddsMarks({ odds }: { odds: number }) {
  const b = oddsBand(odds);
  return <span className={`odds-marks ${b.tone}`} role="img" aria-label={b.word}>{b.mark.repeat(b.n)}</span>;
}

/** A tooltip mark for the odds, drawn by the tooltip as OddsMarks. */
export const tipOdds = (odds: number) => `{odds:${odds.toFixed(3)}}`;
