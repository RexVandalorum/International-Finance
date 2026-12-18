import { cur } from '../../sim/rail/money';
import { useMemo, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { pairKey, spinOffProblem, spinOffTerms } from '../../sim/rail/spinoff';
import { formatDollars, formatPct } from '../format';
import { project } from './RailMap';
import { playerColor } from './selection';

/** The road's own line on a small map: click a stretch to send it to the new company. */
function SpinMap({ network, railroad, picked, toggle }: { network: Network; railroad: string; picked: Set<string>; toggle: (k: string) => void }) {
  const rr = network.railroads.get(railroad)!;
  const lines = useMemo(() => rr.segments.map((s) => {
    const a = network.cities.get(s.from)!;
    const b = network.cities.get(s.to)!;
    const pts = [project(a.lon, a.lat), ...(s.via ?? []).map(([lon, lat]) => project(lon, lat)), project(b.lon, b.lat)];
    return { key: pairKey(s), pts, s, a, b };
  }), [rr, network]);
  const towns = useMemo(() => {
    const ids = [...new Set(rr.segments.flatMap((s) => [s.from, s.to]))];
    return ids.map((id) => network.cities.get(id)!).map((c) => ({ c, p: project(c.lon, c.lat) }));
  }, [rr, network]);
  const xs = towns.map((t) => t.p[0]);
  const ys = towns.map((t) => t.p[1]);
  // Fit the line with a margin, in a box no taller than it is wide, so a long straight road still reads.
  const pad = 30;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const h = Math.max(80, Math.max(...ys) - Math.min(...ys) + 2 * pad);
  const w = Math.max(h * 1.6, Math.max(...xs) - Math.min(...xs) + 2 * pad);
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const scale = h / 260;
  return (
    <svg className="spin-map" viewBox={`${x0} ${y0} ${w} ${h}`} role="group" aria-label={`The ${rr.short}'s line. Click a stretch to spin it off`}>
      <rect x={x0} y={y0} width={w} height={h} className="spin-map-ground" />
      {lines.map((l) => {
        const on = picked.has(l.key);
        const d = l.pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
        return (
          <g key={l.key} className={`spin-seg${on ? ' on' : ''}`} onClick={() => toggle(l.key)} role="checkbox" aria-checked={on} aria-label={`${l.a.name} to ${l.b.name}, ${Math.round(l.s.miles)} miles`} tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(l.key); } }}>
            <path d={d} className="spin-hit" strokeWidth={14 * scale} />
            <path d={d} className="spin-line" strokeWidth={(on ? 5 : 3.5) * scale} style={on ? { stroke: playerColor() } : undefined} />
          </g>
        );
      })}
      {towns.map(({ c, p }) => (
        <g key={c.id} pointerEvents="none">
          <circle cx={p[0]} cy={p[1]} r={3.2 * scale} strokeWidth={scale} className="spin-town" />
          <text x={p[0] + 5 * scale} y={p[1] - 4 * scale} fontSize={11 * scale} strokeWidth={2.5 * scale} className="spin-label">{c.name}</text>
        </g>
      ))}
    </svg>
  );
}

/** At the annual meeting of a road you run: spin part of its line off as a company of its own. */
export function SpinOff({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [shares, setShares] = useState('');
  const [name, setName] = useState('');
  const pairs = [...picked];
  const terms = pairs.length ? spinOffTerms(game, railroad, pairs, Math.max(1, Number(shares) || 1)) : null;
  const suggested = terms ? Math.max(1000, Math.round((c.shares * terms.share) / 100) * 100) : 0;
  const n = shares.trim() ? Math.round(Number(shares)) : suggested;
  const real = pairs.length ? spinOffTerms(game, railroad, pairs, n) : null;
  const why = spinOffProblem(game, railroad, pairs, n, name);
  const toggle = (k: string) => setPicked((s) => {
    const next = new Set(s);
    if (next.has(k)) next.delete(k); else next.add(k);
    return next;
  });
  if (rr.segments.length < 2) return null;
  return (
    <details className="spin-off">
      <summary><strong>Spin off part of the line</strong></summary>
      <p className="quiet small">Pick the stretches that go to the new company on the map. They must join up, and the {rr.short} keeps the rest. Every holder of the {rr.short} gets the same share of the new company's stock, and its debts stay with the {rr.short}.</p>
      <SpinMap network={network} railroad={railroad} picked={picked} toggle={toggle} />
      <label className="desk-row"><span>Name</span><input type="text" value={name} placeholder="The new company's name" onChange={(e) => setName(e.target.value)} /></label>
      <label className="desk-row"><span>Shares</span><input type="number" min={1000} step={100} value={shares} placeholder={suggested ? String(suggested) : 'Pick track first'} onChange={(e) => setShares(e.target.value)} /></label>
      {real && (
        <p className="small">
          {Math.round(real.miles)} miles, {formatPct(real.share, 0)} of the {rr.short}'s line. {n.toLocaleString('en-US')} shares open at about {cur()}{real.price.toFixed(2)}, {formatDollars(real.price * n)} in all, and {real.yours.toLocaleString('en-US')} of them are yours.
          {c.treasury > 0 ? ` It takes ${formatDollars(c.treasury * real.share)} of the treasury.` : ''}
        </p>
      )}
      <button className="secondary" disabled={!!why} data-tip={why ?? undefined} onClick={() => { act({ type: 'spinOff', railroad, pairs, shares: n, name }); setPicked(new Set()); setName(''); setShares(''); }}>Spin it off</button>
      {why && pairs.length > 0 && <p className="quiet small">{why}</p>}
    </details>
  );
}
