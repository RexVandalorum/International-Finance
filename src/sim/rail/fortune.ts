// What a fortune was in a given year. A man worth $1,500,000 in 1865 would
// have been worth a fraction of that in 1840, when the whole country's
// capital was smaller, a railroad cost a third as much and a million dollars
// made a man one of the richest in a state. Fortunes at the start of a game
// are scaled by this, so that an heir or a speculator in 1840 has the money of
// an heir or a speculator of 1840.

/** Fortunes by year, as a share of what they were in 1865. */
const INDEX: [number, number][] = [
  [1820, 0.15], [1830, 0.18], [1840, 0.22], [1845, 0.27], [1850, 0.35], [1855, 0.48], [1860, 0.62], [1865, 1],
  [1870, 1.15], [1880, 1.5], [1890, 2], [1900, 2.6], [1915, 3.5], [1930, 5],
  [1933, 3.8], [1940, 4.5], [1945, 6], [1950, 7.5],
];

/** A fortune of this year, as a share of one of 1865. */
export function wealthIndex(year: number): number {
  if (year <= INDEX[0]![0]) return INDEX[0]![1];
  for (let k = 1; k < INDEX.length; k++) {
    const [y1, v1] = INDEX[k]!;
    if (year <= y1) {
      const [y0, v0] = INDEX[k - 1]!;
      return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
    }
  }
  return INDEX[INDEX.length - 1]![1];
}

/** How much larger a fortune of one year is in another. */
export function fortuneScale(from: number, to: number): number {
  return from === to ? 1 : wealthIndex(to) / wealthIndex(from);
}

/** A sum in round figures, as a man would name his fortune: two significant figures. */
export function roundFortune(x: number): number {
  if (x <= 0) return 0;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1);
  return Math.round(x / step) * step;
}
