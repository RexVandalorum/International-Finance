import { useState } from 'react';
import { isBritain, isGermany, isJapan } from '../../sim/rail/era';
import { creditFollowsEarnings, railroadHealth, tightness, tightWord } from '../../sim/rail/credit';
import { callRate, marginDown, marginMaint } from '../../sim/rail/margin';
import { formatPct } from '../format';
import { grainWord, moneyWord, strain } from '../../sim/rail/cycle';
import { agricultureNow, CROPS, cropMonth, cropOf } from '../../sim/rail/economy';
import { exchangeOf, INSTRUMENTS, listed, quote, volumeAt, type Instrument } from '../../sim/rail/exchange';
import { MONTH_NAMES, navigationOpen, PAR, type RailGameState } from '../../sim/rail/railGame';

// The markets one at a time: each box in the Conditions panel opens a window
// with what the papers would print about that trade, and a chart you can turn.

export type MarketTopic = 'business' | 'stocks' | 'money' | 'agriculture' | 'metals' | 'bonds' | 'navigation';

export const TOPIC_LABEL: Record<MarketTopic, string> = {
  business: 'Business', stocks: 'The stock market', money: 'Money', agriculture: 'Agriculture', metals: 'Metals and energy', bonds: 'The bond market', navigation: 'Navigation',
};

export function businessWord(game: RailGameState): string {
  if (game.economy > 1.04) return 'Brisk';
  if (game.economy < 0.88) return 'Depression';
  if (game.economy < 0.96) return 'Slack';
  return 'Steady';
}

export function moodWord(game: RailGameState): string {
  return game.market > 1.08 ? 'Buoyant' : game.market < 0.85 ? 'Fearful' : game.market < 0.95 ? 'Nervous' : 'Steady';
}

/** The month a number of months before the game's own. */
function monthBack(game: RailGameState, back: number): { year: number; month: number } {
  const n = game.year * 12 + (game.month - 1) - back;
  return { year: Math.floor(n / 12), month: (n % 12) + 1 };
}

const COLORS = ['#7a1f1f', '#2f5d2a', '#1f4f7a', '#a0661c', '#5b3d7a', '#2a6e6e', '#8a4a2a', '#555'];

interface Series {
  label: string;
  values: (number | null)[];
}

/** A line chart for a few series over the same months, oldest first. */
function LineChart({ series, labels, format }: { series: Series[]; labels: string[]; format: (n: number) => string }) {
  const W = 520;
  const H = 200;
  const L = 54;
  const B = 22;
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  if (!all.length || labels.length < 2) return <p className="quiet small">Nothing to draw yet.</p>;
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (hi - lo < 1e-9) { hi += Math.abs(hi) * 0.05 || 1; lo -= Math.abs(lo) * 0.05 || 1; }
  const x = (k: number) => L + ((W - L - 8) * k) / (labels.length - 1);
  const y = (v: number) => 8 + (H - B - 8) * (1 - (v - lo) / (hi - lo));
  const ticks = [0, 0.5, 1].map((t) => lo + (hi - lo) * t);
  const every = Math.max(1, Math.ceil(labels.length / 6));
  return (
    <svg className="line-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => s.label).join(', ')}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - 8} y1={y(t)} y2={y(t)} className="grid" />
          <text x={L - 6} y={y(t) + 3} textAnchor="end" className="axis">{format(t)}</text>
        </g>
      ))}
      {labels.map((l, k) => (k % every === 0 || k === labels.length - 1 ? <text key={k} x={x(k)} y={H - 6} textAnchor={k === 0 ? 'start' : k === labels.length - 1 ? 'end' : 'middle'} className="axis">{l}</text> : null))}
      {series.map((s, n) => {
        const pts = s.values.map((v, k) => (v === null ? null : `${x(k).toFixed(1)},${y(v).toFixed(1)}`)).filter((p): p is string => !!p);
        return <polyline key={s.label} points={pts.join(' ')} fill="none" stroke={COLORS[n % COLORS.length]} strokeWidth={2} />;
      })}
    </svg>
  );
}

type Metric = 'price' | 'volume' | 'exports' | 'imports';
const METRIC_LABEL: Record<Metric, string> = { price: 'Price', volume: 'Volume dealt', exports: 'Exports', imports: 'Imports' };

const big = (n: number) => (Math.abs(n) >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${Math.round(n / 1e3)}k` : n.toFixed(n < 10 ? 2 : 0));

/** Tick the instruments to draw, pick what to draw of them and how far back. */
function MarketChart({ game, items, trade = false }: { game: RailGameState; items: Instrument[]; trade?: boolean }) {
  const [chosen, setChosen] = useState<string[]>(() => items.slice(0, Math.min(3, items.length)).map((i) => i.id));
  const [metric, setMetric] = useState<Metric>('price');
  const [months, setMonths] = useState(12);
  const [asIndex, setAsIndex] = useState(true);
  const x = exchangeOf(game);
  const span = Math.min(months, Math.max(1, ...items.map((i) => (x.history[i.id]?.length ?? 1) - 1)));
  const backs = Array.from({ length: span + 1 }, (_, k) => span - k);
  const labels = backs.map((b) => { const m = monthBack(game, b); return `${MONTH_NAMES[m.month - 1]!.slice(0, 3)} ${String(m.year).slice(2)}`; });
  const metrics: Metric[] = trade ? ['price', 'volume', 'exports', 'imports'] : ['price', 'volume'];
  const raw = (i: Instrument, b: number): number | null => {
    if (metric === 'price') { const h = x.history[i.id] ?? []; return h[h.length - 1 - b] ?? null; }
    if (metric === 'volume') return volumeAt(game, i, b);
    const crop = cropOf(i.id);
    if (!crop) return null;
    const m = monthBack(game, b);
    return cropMonth(game, crop, m.year, m.month)[metric];
  };
  const picked = items.filter((i) => chosen.includes(i.id));
  // Different things in different units: drawn as an index, the first month at 100, unless only one is shown.
  const index = asIndex && picked.length > 1;
  const series: Series[] = picked.map((i) => {
    const vals = backs.map((b) => raw(i, b));
    const first = vals.find((v) => v !== null && v > 0);
    return { label: i.short, values: index && first ? vals.map((v) => (v === null ? null : (v / first) * 100)) : vals };
  });
  const one = picked.length === 1 ? picked[0]! : null;
  const format = (n: number) => (index ? n.toFixed(0) : metric === 'price' && one ? quote(one, n) : big(n));
  return (
    <div className="market-chart">
      <div className="chart-controls">
        <label className="small">Show <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>{metrics.map((m) => <option key={m} value={m}>{METRIC_LABEL[m]}</option>)}</select></label>
        <label className="small">Over <select value={months} onChange={(e) => setMonths(Number(e.target.value))}>{[6, 12, 24].map((n) => <option key={n} value={n}>{n} months</option>)}</select></label>
        <label className="check small"><input type="checkbox" checked={asIndex} onChange={(e) => setAsIndex(e.target.checked)} /> As an index, first month 100</label>
      </div>
      <LineChart series={series} labels={labels} format={format} />
      <div className="chart-picks">
        {items.map((i, n) => {
          const on = chosen.includes(i.id);
          const color = on ? COLORS[picked.findIndex((p) => p.id === i.id) % COLORS.length] : undefined;
          return (
            <label key={i.id} className="check small">
              <input type="checkbox" checked={on} onChange={() => setChosen(on ? chosen.filter((c) => c !== i.id) : [...chosen, i.id])} />
              <span className="swatch-line" style={{ background: color ?? 'transparent', borderColor: color ?? 'var(--rule)' }} data-n={n} /> {i.short}
              <span className="quiet"> {quote(i, x.prices[i.id] ?? i.base)}</span>
            </label>
          );
        })}
      </div>
      {metric !== 'price' && metric !== 'volume' && <p className="quiet small">Trade figures are for the crops the country grows or buys, and the rest draw no line.</p>}
    </div>
  );
}

const harvestWord = (h: number) => (h >= 1.12 ? 'Bumper' : h >= 1.04 ? 'Good' : h > 0.96 ? 'Fair' : h > 0.88 ? 'Short' : 'Failure');

function Agriculture({ game }: { game: RailGameState }) {
  const rows = agricultureNow(game);
  const items = INSTRUMENTS.filter((i) => i.sector === 'agriculture' && listed(game, i));
  return (
    <>
      <p className="small">The grain trade is <strong>{grainWord(game).toLowerCase()}</strong>. Figures are for the crop year from last September, the country's own trade returns.</p>
      <table className="accounts crop-table">
        <thead><tr><th>Crop</th><th>Harvest</th><th className="num">Grown</th><th className="num">Exported</th><th className="num">Imported</th><th className="num">Kept at home</th></tr></thead>
        <tbody>
          {rows.map((r, k) => {
            const c = CROPS[k]!;
            return (
              <tr key={c.id}>
                <td>{c.label} <span className="quiet small">{c.unit}</span></td>
                <td className={c.grown ? (r.harvest < 0.96 ? 'down' : r.harvest > 1.04 ? 'up' : '') : 'quiet'}>{c.grown ? harvestWord(r.harvest) : 'Bought abroad'}</td>
                <td className="num">{r.production ? big(r.production) : '—'}</td>
                <td className="num">{r.exports ? big(r.exports) : '—'}</td>
                <td className="num">{r.imports ? big(r.imports) : '—'}</td>
                <td className="num">{big(r.consumption)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <MarketChart game={game} items={items} trade />
    </>
  );
}

/** Railroad shares on average against par, month by month. */
function railIndex(game: RailGameState): number[] {
  const cos = Object.values(game.companies);
  const n = Math.max(0, ...cos.map((c) => c.priceHistory.length));
  return Array.from({ length: n }, (_, k) => {
    const at = cos.map((c) => c.priceHistory[c.priceHistory.length - n + k]).filter((v): v is number => v !== undefined);
    return at.length ? (at.reduce((s, v) => s + v, 0) / at.length / PAR) * 100 : 0;
  });
}

export function MarketDetail({ game, topic }: { game: RailGameState; topic: MarketTopic }) {
  const of = (has: (i: Instrument) => boolean) => INSTRUMENTS.filter((i) => has(i) && listed(game, i));
  if (topic === 'agriculture') return <div className="market-detail"><Agriculture game={game} /></div>;
  if (topic === 'navigation') {
    const open = navigationOpen(game);
    if (isBritain(game.scenarioId)) return (
      <div className="market-detail">
        <p><strong>Running all year.</strong> The canals seldom freeze for long, and the coasting trade never stops.</p>
        <p className="small">Coal comes to London by sea from the Tyne and the Wear, and the canals carry the heavy goods of the Midlands and the North. Both take bulk traffic at rates the railways must meet, in every month.</p>
      </div>
    );
    if (isGermany(game.scenarioId)) return (
      <div className="market-detail">
        <p><strong>{open ? 'Barges running.' : 'Closed by ice.'}</strong> The Oder, the Vistula and the upper Elbe freeze from about December to March, and the Rhine only in the hardest winters.</p>
        <p className="small">While the rivers are shut the railroads have the coal and the grain to themselves, and charge for it. When the ice goes out the barges take the bulk traffic back at a fraction of the rate, and the lines along the rivers feel it.</p>
      </div>
    );
    if (isJapan(game.scenarioId)) return (
      <div className="market-detail">
        <p><strong>Running all year.</strong> The harbors of the main island never freeze, and only a typhoon stops the coasting trade.</p>
        <p className="small">Rice, coal, sake and salt go round the coast by junk and steamer at rates no railroad can meet. The lines live on people, silk and the towns the ships cannot reach.</p>
      </div>
    );
    return (
      <div className="market-detail">
        <p><strong>{open ? 'Boats running.' : 'Closed by ice.'}</strong> The lakes, the Erie Canal and the upper Hudson freeze from about December to April.</p>
        <p className="small">While they are shut the railroads have the grain and the through freight to themselves, and charge for it. When the ice goes out the boats take the bulk traffic back at a fraction of the rate, and the roads to the lakes feel it.</p>
      </div>
    );
  }
  if (topic === 'business') {
    const idx = railIndex(game).slice(-25);
    return (
      <div className="market-detail">
        <dl className="facts">
          <div><dt>Business</dt><dd>{businessWord(game)}, {Math.round(game.economy * 100)} against a usual year of 100</dd></div>
          <div><dt>The grain trade</dt><dd>{grainWord(game)}</dd></div>
          <div><dt>Money</dt><dd>{moneyWord(game)}</dd></div>
        </dl>
        <p className="small">Railroad shares on average, against par.</p>
        <LineChart series={[{ label: 'Railroad shares', values: idx }]} labels={idx.map((_, k) => { const m = monthBack(game, idx.length - 1 - k); return `${MONTH_NAMES[m.month - 1]!.slice(0, 3)} ${String(m.year).slice(2)}`; })} format={(n) => n.toFixed(0)} />
      </div>
    );
  }
  if (topic === 'money') {
    const health = creditFollowsEarnings(game) ? railroadHealth(game) : null;
    return (
      <div className="market-detail">
        <dl className="facts">
          <div><dt>Call money</dt><dd>{Math.round(callRate(game) * 100)}% a year</dd></div>
          <div><dt>The money market</dt><dd>{moneyWord(game)}, strain {Math.round(strain(game) * 100)} of 100</dd></div>
          <div><dt>Credit</dt><dd>{game.creditCrunch > 0 ? `Shut for about ${game.creditCrunch} more months` : 'To be had'}</dd></div>
          {health && <div data-tip="Earnings before interest of all the railroads, this year against last. When they fall, lenders grow careful with every road"><dt>Railroad earnings</dt><dd>{health.growth === null ? 'Too soon to say' : `${health.growth >= 0 ? 'Up' : 'Down'} ${formatPct(Math.abs(health.growth))} on the year`}</dd></div>}
          {health && <div data-tip="How freely bankers lend to railroads. It moves every road’s borrowing rate and the price of its bonds"><dt>Lenders to railroads</dt><dd>{tightWord(tightness(game))}</dd></div>}
          {health && <div data-tip="What your broker wants down on shares bought on margin, and the equity below which he calls for more. Both rise as lenders draw in"><dt>Margin</dt><dd>{formatPct(marginDown(game))} down, called at {formatPct(marginMaint(game))}</dd></div>}
        </dl>
        <p className="small">When money tightens, gold goes out to London and the safe bonds are sold to raise cash. Watch them together.</p>
        <MarketChart game={game} items={of((i) => i.id === 'gold' || i.kind === 'government')} />
      </div>
    );
  }
  if (topic === 'stocks') {
    return (
      <div className="market-detail">
        <p className="small">The market is <strong>{moodWord(game).toLowerCase()}</strong>, {Math.round(game.market * 100)} against an ordinary year of 100. Everything on the list leans on it, some far more than others.</p>
        <MarketChart game={game} items={of((i) => i.kind === 'stock')} />
      </div>
    );
  }
  if (topic === 'bonds') {
    return (
      <div className="market-detail">
        <p className="small">{game.creditCrunch > 0 ? 'The bond market is shut to all but the strongest borrowers.' : 'The bond market is open.'} A bond that has stopped paying trades on what its holders may one day recover.</p>
        <MarketChart game={game} items={of((i) => i.kind === 'government' || i.kind === 'corporate')} />
      </div>
    );
  }
  return (
    <div className="market-detail">
      <p className="small">Iron follows the building of railroads, copper the telegraph and the ships, and oil every new field that comes in.</p>
      <MarketChart game={game} items={of((i) => i.sector === 'metals' || i.sector === 'energy')} />
    </div>
  );
}
