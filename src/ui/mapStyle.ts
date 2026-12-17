import { useEffect, useState } from 'react';

/**
 * How the map is painted, chosen under Options. Only the look of the land and
 * water changes; the roads, towns and names are drawn the same on every one.
 */
export type MapStyle = 'simple' | 'watercolor' | 'relief';

export const MAP_STYLES: { id: MapStyle; name: string; blurb: string }[] = [
  { id: 'simple', name: 'Simplified', blurb: 'Plain paper, hatched water and light washes of terrain. The clearest to read.' },
  { id: 'watercolor', name: 'Watercolor', blurb: 'Hand-tinted states and soft washes of wood, prairie and hill, as a naturalist painted it.' },
  { id: 'relief', name: 'Painted Relief', blurb: 'Green forest, light brown prairie, dark brown hills and snow on the high peaks.' },
];

const KEY = 'international-finance:map-style';

export function loadMapStyle(): MapStyle {
  try {
    const s = localStorage.getItem(KEY);
    if (MAP_STYLES.some((x) => x.id === s)) return s as MapStyle;
  } catch {
    // Storage can be unavailable; the default map stands.
  }
  return 'watercolor';
}

const listeners = new Set<(s: MapStyle) => void>();

export function setMapStyle(id: MapStyle) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // The choice holds for this session only.
  }
  listeners.forEach((f) => f(id));
}

/** The map style in force, kept in step on every map on the screen. */
export function useMapStyle(): [MapStyle, (s: MapStyle) => void] {
  const [style, set] = useState(loadMapStyle);
  useEffect(() => {
    listeners.add(set);
    return () => { listeners.delete(set); };
  }, []);
  return [style, setMapStyle];
}
