import type { ReactNode } from 'react';
import { roadDrag } from './Dock';
import type { Network } from '../../sim/rail/network';
import type { Selection } from './selection';

// Wherever a railroad is named in running text, the name opens that
// railroad's window. The Gazette, the tape, the reports and the alerts all
// print news as plain sentences, so the names are found in the text.

interface Finder {
  pattern: RegExp;
  ids: Map<string, string>;
  /** Short names that are also a city, a lake or a state, and so need "the" in front to mean the road. */
  shy: Set<string>;
}

const finders = new WeakMap<Network, { size: number; finder: Finder }>();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function finderFor(network: Network): Finder {
  const cached = finders.get(network);
  if (cached && cached.size === network.railroads.size) return cached.finder;
  const ids = new Map<string, string>();
  const places = new Set<string>();
  for (const c of network.cities.values()) {
    places.add(c.name);
    places.add(c.state);
  }
  const shy = new Set<string>();
  for (const rr of network.railroads.values()) {
    if (!ids.has(rr.name)) ids.set(rr.name, rr.id);
    if (!ids.has(rr.short)) ids.set(rr.short, rr.id);
    if (places.has(rr.short) || /^(Erie|Harlem|Reading|Wabash|Lake Shore|Western|Great Western|North Western|Shore Line|South Side)$/.test(rr.short)) shy.add(rr.short);
  }
  // Longest first, so a full name is taken whole and not as the short name inside it.
  const names = [...ids.keys()].filter((n) => n.length >= 3).sort((a, b) => b.length - a.length).map(escape);
  const finder = { pattern: new RegExp(`(?<![A-Za-z&])(${names.join('|')})(?![A-Za-z])`, 'g'), ids, shy };
  finders.set(network, { size: network.railroads.size, finder });
  return finder;
}

/** The railroads named in a piece of text, as [start, end, id]. */
export function roadsIn(text: string, network: Network): [number, number, string][] {
  const { pattern, ids, shy } = finderFor(network);
  const out: [number, number, string][] = [];
  if (!ids.size) return out;
  for (const m of text.matchAll(pattern)) {
    const name = m[1]!;
    const at = m.index!;
    if (shy.has(name) && !/\b[Tt]he $/.test(text.slice(Math.max(0, at - 4), at))) continue;
    // The Erie Canal is not the Erie.
    if (/^ (Canal|County|legislature)/.test(text.slice(at + name.length))) continue;
    out.push([at, at + name.length, ids.get(name)!]);
  }
  return out;
}

/** Text with every railroad's name made a link to its window. */
export function RoadText({ text, network, onSelect }: { text: string; network: Network; onSelect?: (s: Selection) => void }) {
  if (!onSelect) return <>{text}</>;
  const found = roadsIn(text, network);
  if (!found.length) return <>{text}</>;
  const parts: ReactNode[] = [];
  let from = 0;
  found.forEach(([a, b, id], i) => {
    if (a > from) parts.push(text.slice(from, a));
    parts.push(<button key={i} type="button" className="link road-link" {...roadDrag(id)} onClick={(e) => { e.stopPropagation(); onSelect({ kind: 'railroad', id }); }}>{text.slice(a, b)}</button>);
    from = b;
  });
  if (from < text.length) parts.push(text.slice(from));
  return <>{parts}</>;
}
