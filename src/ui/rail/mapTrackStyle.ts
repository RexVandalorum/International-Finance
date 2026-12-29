/**
 * Cartographic stroke sizing in SVG map units. One map unit may become several
 * screen pixels at high zoom; stop increasing the width at 1.25 screen px/unit.
 * Overview maps retain their original sizes. Geometry and simulation are untouched.
 */
export const MAX_TRACK_SCREEN_SCALE = 1.25;

export function trackInk(viewWidth: number, screenWidth: number, mapScale = 1): number {
  if (!Number.isFinite(viewWidth) || !Number.isFinite(screenWidth) || viewWidth <= 0 || screenWidth <= 0) return mapScale;
  // A map drawn larger (MAP_SCALE) thickens its track as far, so that zoomed out it looks as any other map does.
  return Math.min(mapScale, MAX_TRACK_SCREEN_SCALE * viewWidth / screenWidth);
}

/** A line's unscaled traffic width: 100,000 tons is about 9 map units. */
export function trafficWidth(tons: number): number {
  return 1 + Math.sqrt(Math.max(tons, 0) / 1000) * 0.8;
}

/** Dashes stay proportionate to their stroke as zoom increases. */
export function trackDash(ink: number, on: number, off: number): string {
  return `${on * ink} ${off * ink}`;
}

export function trackPaint({ ink, selected, double, broad, beyond, trafficTons }: {
  ink: number; selected: boolean; double: boolean; broad: boolean; beyond: boolean; trafficTons?: number;
}) {
  const traffic = trafficTons !== undefined;
  const divided = !traffic && broad && !beyond;
  const dashed = !traffic && beyond;
  const width = ink * (traffic ? trafficWidth(trafficTons) + (selected ? 2 : 0)
    : divided ? (selected ? 7.5 : 6) : (selected ? 5 : double ? 4 : 3));
  return {
    width,
    gaugeGap: divided ? ink * (selected ? 2.5 : 2) : undefined,
    cap: dashed ? 'butt' as const : 'round' as const,
    dash: dashed ? trackDash(ink, 7, 5) : undefined,
    routeWidth: 9 * ink,
    // Preserve forgiving picking at overview, but do not let an invisible
    // hit stroke grow across adjacent corridors when zoomed in.
    hitWidth: Math.max(width, 14 * ink),
  };
}
