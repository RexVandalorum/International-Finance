import { useMemo } from 'react';
import { bandsOf } from '../../sim/rail/officeBands';
import type { Network } from '../../sim/rail/network';
import type { OfficePage, OfficeView, Part, Period, SplitId, Step } from '../../sim/rail/officeBooks';
import type { RailGameState } from '../../sim/rail/railGame';
import { carriedAt } from '../../sim/rail/statistician';
import { formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Bars, Line, shortMonth, trendPoints, type Bar, type LinePoint } from './officeChart';
import { LEAST, SAY, signed } from './officeFigures';
import { FreightMap } from './officeMap';
import { carried, linesOf, type Col } from './officeTable';
import type { TableSort } from './tableSort';

// The one picture suited to a page of the Office: a line for its months, ranked
// bars for a split, and bands on the map for traffic. The page draws it large,
// and the atlas small.

/** Bars in the picture of a page. */
const BARS = 12;

export type Kind = 'map' | 'line' | 'bars' | 'trend' | 'none';
export interface Picture { kind: Kind; col: Col; bars: Bar[]; points: LinePoint[]; /** What the picture's line runs from and to. */ span: string }

/** Where a line of the page leads, if it opens. */
export function doorOf(page: OfficePage, p: Part, go: (view: OfficeView) => void): (() => void) | undefined {
  const to = (change: Partial<OfficeView>) => () => go({ ...page.view, picture: undefined, ...change });
  return p.step ? to({ path: [...page.view.path, p.step], split: undefined }) : p.period ? to({ period: p.period, split: undefined }) : p.view ? to({ split: undefined, ...p.view }) : undefined;
}
/** The page over one month of its line, or one of its years. */
export const monthOf = (page: OfficePage, end: number): OfficeView => ({ ...page.view, period: (page.yearly ? { unit: 'one', year: Math.floor(end / 12) } : { unit: 'month', end }) as Period });

/** The order a page's lines come in until another is asked for: the months and an account in their own. */
export const ownOrder = (page: OfficePage): TableSort => (page.split === 'time' || page.split === 'account' ? { key: null, desc: false } : { key: 'main', desc: true });

/** The picture a page opens with, by the way it is split: the map where traffic is all it is about, but never for its months. */
const firstPicture = (page: OfficePage, split: SplitId | undefined): 'map' | 'ranks' => (page.map === 'first' && split !== 'time' ? 'map' : 'ranks');
/** What a view has to say to have a picture: nothing, where that is the one it opens with. */
export const asking = (page: OfficePage, picture: 'map' | 'ranks', split = page.split): 'map' | 'ranks' | undefined => (picture === firstPicture(page, split) ? undefined : picture);

/** What to draw for a page, ranked by a column of its table. */
export function pictureOf(page: OfficePage, cols: Col[], by: TableSort, go: (view: OfficeView) => void, most = BARS): Picture {
  const { named, rest } = linesOf(page, cols, by);
  const col = cols.find((c) => c.id === by.key) ?? cols[0]!;
  const time = page.split === 'time';
  const span = page.trend.length ? `${page.trend[0]!.label} to ${page.trend.at(-1)!.label.replace('Today', 'today')}` : '';
  const tip = (p: Part) => bullets(p.label, ...cols.map((c) => { const v = c.id === 'carried' ? carried(p) : c.show(p); return typeof v === 'string' && v !== '—' ? `${c.label} ${v}` : undefined; }));
  const beside = (p: Part) => (col.id === 'main' && p.beside !== undefined && !page.apart ? { beside: p.beside } : {});
  const opens = (p: Part) => { const open = doorOf(page, p, go); return open ? { open } : {}; };
  const picture = (kind: Kind, bars: Bar[] = [], points: LinePoint[] = []): Picture => ({ kind, col, bars, points, span });
  if (page.map && (page.view.picture ?? firstPicture(page, page.split)) === 'map') return picture('map');
  if (time && page.parts.length > 4) return picture('line', [], page.parts.map((p) => ({ key: p.key, label: p.label, short: shortMonth(p.label), value: col.value(p) ?? 0, ...beside(p), ...opens(p) })));
  const drawn = (list: Part[]) => list.filter((p) => { const v = col.value(p); return v !== undefined && Math.abs(v) >= 2 * LEAST[col.unit]; });
  const bars = (drawn(named).length > 2 ? drawn(named) : drawn([...named, ...rest])).slice(0, most)
    .map((p) => ({ key: p.key, label: p.label, tip: tip(p), value: col.value(p)!, ...beside(p), ...(p.rest ? { rest: true } : {}), ...opens(p) }));
  return bars.length ? picture('bars', bars) : picture(page.trend.length > 1 ? 'trend' : 'none');
}

export function PagePicture({ game, network, page, picture, go, height }: { game: RailGameState; network: Network; page: OfficePage; picture: Picture; go: (view: OfficeView) => void; height?: number }) {
  const { col } = picture;
  const unit = page.unit ?? 'money';
  const tall = height ? { height } : {};
  const beside = page.besideLabel ? { besideName: page.besideLabel } : {};
  const moved = unit === 'usual' && page.split === 'moved';
  switch (picture.kind) {
    case 'map': return <TrafficMap game={game} network={network} page={page} go={go} {...tall} />;
    case 'line': return <Line points={picture.points} name={col.label} unit={col.unit} {...beside} {...tall} />;
    case 'bars': return <Bars bars={picture.bars} say={moved ? (n) => signed('usual', n) : SAY[col.unit]} from={col.unit === 'usual' && page.split !== 'moved' ? 1 : 0} signed={col.unit !== 'usual' && (col.id === 'cleared' || col.id === 'change' || !page.spending)} {...beside} />;
    case 'trend': return <Line points={trendPoints(page.trend, (end) => go(monthOf(page, end)))} name={page.measure} unit={unit} {...tall} />;
    case 'none': return <p className="quiet">The books hold nothing to draw for this period.</p>;
  }
}

/** The page's traffic along the lines of the map. A stretch of local business opens its own page. */
function TrafficMap({ game, network, page, go, height }: { game: RailGameState; network: Network; page: OfficePage; go: (view: OfficeView) => void; height?: number }) {
  const { view } = page;
  const bands = useMemo(() => bandsOf(game, network, carriedAt(game, view)), [game, network, view]);
  if (!bands) return <p className="quiet">No line on the map carries this today.</p>;
  const i = view.path.findIndex((s) => s.k === 'local');
  const local = bands.unit === 'money' && i >= 0 && view.path.length === i + 1;
  const stretch = (road: string, from: string, to: string) => {
    const path: Step[] = [...view.path, { k: 'stretch', id: `${from}>${to}` }];
    go({ ...view, picture: undefined, split: undefined, path: path.some((s) => s.k === 'road') ? path : [{ k: 'road', id: road }, ...path] });
  };
  return <FreightMap network={network} bands={bands} name={page.title} {...(height ? { height } : {})} {...(local ? { open: (b) => stretch(b.road, b.from, b.to) } : {})}
    note={bands.unit === 'money' ? undefined : { words: bands.drawn < 0.995 ? `${formatPct(bands.drawn, 0)} drawn` : 'As shippers send it today', tip: bullets('The books say what went between two towns and not which way, so it is laid along the lines shippers would choose at today’s rates', bands.drawn < 0.995 && 'Small lanes are lumped together in the books and have no place on the map') }} />;
}
