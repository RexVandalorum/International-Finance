import type { RailMapProps } from './RailMap';

/** Only compare view inputs that the main map actually draws. Simulation
 * snapshots may clone these containers even on days with no visual changes. */
function sameRecord<T>(a: Record<string, T> | undefined, b: Record<string, T> | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && Object.is(a[k], b[k]));
}
function samePrices(a: RailMapProps['prices'], b: RailMapProps['prices']): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k]!.label === b[k]?.label && a[k]!.tone === b[k]?.tone && a[k]!.tip === b[k]?.tip);
}
function sameArray<T>(a: readonly T[] | undefined, b: readonly T[] | undefined): boolean {
  return a === b || (!!a && !!b && a.length === b.length && a.every((v,i) => Object.is(v,b[i])));
}
function sameProjects(a: RailMapProps['projects'], b: RailMapProps['projects']): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((x,i) => {
    const y = b[i]!;
    // TrackWorks and project lines use paid progress, endpoints and junction
    // coordinates, not the project's nonvisual finance/survey metadata.
    return x.id === y.id && x.owner === y.owner && x.from === y.from && x.to === y.to && x.stage === y.stage &&
      Object.is(x.spent,y.spent) && Object.is(x.cost,y.cost) && Object.is(x.miles,y.miles) && x.railroad === y.railroad && x.upgrade === y.upgrade &&
      sameArray(x.junction?.at,y.junction?.at);
  });
}
function samePick(a: RailMapProps['pick'], b: RailMapProps['pick']): boolean {
  return a === b || (!!a && !!b && a.road === b.road && a.from === b.from && a.to === b.to && a.spur === b.spur && sameArray(a.via,b.via));
}

/** The desk map uses a stable committed selection callback and a world
 * snapshot. Its own pan/zoom, map-style and palette subscriptions still
 * render normally. Never ignore a changed handler or network identity. */
export function sameMapPresentation(a: RailMapProps, b: RailMapProps): boolean {
  return a.network === b.network && a.onSelect === b.onSelect && a.selection === b.selection && a.route === b.route &&
    a.mode === b.mode && a.roads === b.roads && a.resources === b.resources && a.terrainColor === b.terrainColor &&
    a.names === b.names && a.centerOn === b.centerOn && a.fill === b.fill && a.midMonth === b.midMonth && a.year === b.year &&
    samePick(a.pick,b.pick) && sameRecord(a.controllers,b.controllers) && sameRecord(a.grown,b.grown) &&
    (a.mode !== 'traffic' || sameRecord(a.density,b.density)) && sameProjects(a.projects,b.projects) &&
    samePrices(a.prices, b.prices) &&
    (a.bubbles === b.bubbles || (!!a.bubbles && !!b.bubbles && a.bubbles.color === b.bubbles.color && sameRecord(a.bubbles.values,b.bubbles.values)));
}
