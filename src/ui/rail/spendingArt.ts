// Pixel pictures for the Spending tiles and the gallery, drawn by
// scripts/spending-art.py. Inlined so the single-file build carries them.

const files = import.meta.glob<string>('../../assets/spending/*.png', { eager: true, query: '?inline', import: 'default' });

const ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -4), src]),
);

/** Which picture of a kind each choice shows, by its place in the series. */
const SERIES: Record<string, string[]> = {
  yacht: ['launch', 'coastal', 'ocean'],
  railcar: ['business', 'palace', 'hotel'],
  trotters: ['saddle', 'pair', 'stable'],
  church: ['parsonage', 'chapel', 'brownstone', 'cathedral'],
  university: ['womens', 'institute', 'university', 'ivy'],
  charity: ['alms', 'hospital', 'asylum'],
  trip: ['saratoga', 'europe', 'nile', 'alaska'],
};

/** The tile picture for a kind, and the choice made in it. */
export function tileArt(kind: string, choice?: string): string | undefined {
  const series = SERIES[kind];
  if (series) {
    let i = choice ? series.indexOf(choice) : -1;
    // British choices without an American twin take the nearest picture.
    if (i < 0) i = kind === 'university' && choice === 'institute' ? 1 : Math.min(series.length - 1, 1);
    return ART[`${kind}-${i}`];
  }
  return ART[kind];
}

/** A painting's pixel rendering in its frame. */
export function paintingArt(id: string): string | undefined {
  return ART[`painting-${id}`];
}
