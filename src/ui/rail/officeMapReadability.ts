// Screen-space layout for the Office's small Minard-style plates.
export type OfficePoint = [number, number];
export type OfficeRect = [number, number, number, number];
export interface OfficeTown { id: string; name: string; at: OfficePoint; size: number; population: number; priority?: boolean }
export interface OfficeName extends OfficeTown { dx: number; dy: number; anchor: 'start' | 'end' | 'middle'; box: OfficeRect }
export const OFFICE_ZOOM_MAX = 4;
export const OFFICE_LABEL_FONT = '11.5px Georgia, serif';

export function officeBandWidth(size: number, most: number, width: number, height: number): number {
  // One linear scale for all bands (and the legend); a small floor keeps
  // existing lightly used routes visible. The previous 24px cap obscured
  // nearby markers on the small plates, especially in dense networks.
  const cap = Math.max(6, Math.min(13, width / 42, height / 25));
  return size > 0 ? Math.max(1.2, Math.min(cap, size / Math.max(1, most) * cap)) : 0;
}

export function officeCenter(center: OfficePoint, zoom: number): OfficePoint {
  const edge = 0.5 / zoom;
  return center.map(n => Math.max(edge, Math.min(1 - edge, n))) as OfficePoint;
}

function overlaps(a: OfficeRect, b: OfficeRect): boolean {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

/** Rank by trip endpoints on hover, traffic, then population and stable ID.
 * Place at most one label per town without covering another label or marker.
 * The budget grows when zooming, but all visible candidates may compete. */
export function officeNames(towns: OfficeTown[], width: number, height: number, zoom: number,
  measure: (label: string) => number = label => label.length * 8): OfficeName[] {
  const budget = Math.min(14 + Math.round((zoom - 1) * 5),
    Math.max(5, Math.floor(width * height / 11500) + Math.round((zoom - 1) * 6)));
  const taken: OfficeRect[] = [];
  const out: OfficeName[] = [];
  const inside = (r: OfficeRect) => r[0] >= 3 && r[1] >= 3 && r[2] <= width - 3 && r[3] <= height - 3;
  const clear = (r: OfficeRect) => inside(r) && taken.every(t => !overlaps(r, t));
  const ranked = [...towns].sort((a,b) => Number(!!b.priority) - Number(!!a.priority) || b.size - a.size ||
    b.population - a.population || a.id.localeCompare(b.id));
  for (const town of ranked) {
    if (out.length >= budget) break;
    const [x,y] = town.at;
    const marker: OfficeRect = [x - 5, y - 5, x + 5, y + 5];
    if (!clear(marker)) continue;
    const long = Math.ceil(measure(town.name));
    const options: [OfficeName['anchor'], number, number][] = [
      ['start', 10, 4], ['end', -10, 4], ['middle', 0, -13], ['middle', 0, 20],
      ['start', 10, -10], ['end', -10, -10], ['start', 10, 18], ['end', -10, 18],
    ];
    for (const [anchor, dx, dy] of options) {
      const left = x + dx - (anchor === 'end' ? long : anchor === 'middle' ? long / 2 : 0);
      // Include the text halo, baseline descenders and breathing room.
      const box: OfficeRect = [left - 3, y + dy - 13, left + long + 3, y + dy + 6];
      if (!clear(box) || overlaps(box, marker)) continue;
      out.push({ ...town, dx, dy, anchor, box });
      taken.push(marker, box);
      break;
    }
  }
  return out;
}
