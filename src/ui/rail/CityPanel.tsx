import { useMemo, useState, type ReactNode } from 'react';
import { LondonDesk } from './LondonPanel';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { neighbours, railroadsAt, roadIn, type Network } from '../../sim/rail/network';
import { isBeyond } from '../../sim/rail/edgeTowns';
import type { City, Freight } from '../../sim/rail/types';
import { placeKindNow } from '../../sim/rail/promotion';
import { OfficeDoor } from './officeDoor';
import { growthMode, growthParts, populationNow, tradeMix, trafficGrowth, worksShare } from '../../sim/rail/growth';
import { inNation } from '../../sim/rail/era';
import { censusRecord, governmentOf, occupationsOf, originsOf, wealthOf, type Share } from '../../sim/rail/cityPeople';
import { foundingCostAt, foundProblem, handsOf, kindsOnMap, SIZES, siteProblemFor, worksLabel, worksOf, type WorksKind } from '../../sim/rail/industry';
import { buyOutPrice, buyOutProblem, rivalWorksOf } from '../../sim/rail/capitalists';
import { blockPrice as firmBlockPrice, firmMoveProblem } from '../../sim/rail/firmControl';
import { firmAt, firmKey } from '../../sim/rail/firmMarket';
import { blockMen } from '../../sim/rail/worksCompany';
import { buyLocalProblem, localWorksAt } from '../../sim/rail/localWorks';
import {
  blockPrice, buildHousesProblem, buyLotsProblem, heldBlocks, houseRent, housesPrice, landIndex, lotBlocks, lotsOf, lotRoom, lotValue, oneBlockValue, openBlocks,
} from '../../sim/rail/townLots';
import { priceTip } from './whyView';
import { GOODS, GOOD_LABEL, marketsNow, ordinaryPrice, regionOf } from '../../sim/rail/regionMarkets';
import { FREIGHT_LABEL, VOLUME_SCALE } from '../../sim/rail/traffic';
import { cottonTown } from '../../sim/rail/cotton';
import { coin } from '../../sim/rail/money';
import { formatDollars, formatDollarsCompact } from '../format';
import { baronColor, INDEPENDENT_COLOR, playerColor, type Selection } from './selection';
import { CityMap, type MapPick, type MapRoad, type MapWorks } from './CityMap';
import { TownGround } from './TownEconomy';
import { Help } from './Icons';
import { Sparkline } from '../Sparkline';

// The side panel for a city: its name and its people, a plan of the town with
// its works and lots, and tiles that open on its railroads, its industries,
// its trade and its land.

interface Props {
  network: Network;
  game: RailGameState;
  city: City;
  act: (a: RailAction) => void;
  onSelect: (s: Selection) => void;
  /** Open a listed company's shares in Markets. */
  onShares?: (key: string) => void;
}

/** Ink for works that other men from the cities own. */
const CAPITALISTS_COLOR = '#56677a';

type Sheet = 'railroads' | 'industry' | 'trade' | 'land';

interface WorksRow {
  key: string;
  kind: WorksKind;
  name: string;
  owner: string;
  ownerColor: string;
  size: number;
  hands: number;
  /** A year's earnings, or null while it builds. */
  year: number | null;
  building?: number;
  /** Improvements fitted. */
  plant?: string[];
  price?: number;
  problem?: string | null;
  buy?: RailAction;
  /** What buying it means, where it is not the usual sale. */
  tip?: string;
  /** The company it belongs to, where its shares are dealt in on the Exchange. */
  shares?: { key: string; price: number };
}

const pctText = (x: number) => `${Math.round(x * 100)}%`;
const share = (x: number) => (x >= 0.995 ? '100%' : x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`);

/** Every works in a town, yours, other men's and its own men's. */
function worksRows(game: RailGameState, city: string): WorksRow[] {
  const mine: WorksRow[] = worksOf(game).filter((w) => w.city === city).map((w) => ({
    key: `m${w.id}`, kind: w.kind, name: w.name, owner: 'You', ownerColor: playerColor(), size: w.size, plant: w.plant, hands: handsOf(w),
    year: w.building > 0 ? null : w.books.slice(-12).reduce((s, b) => s + b.net, 0), ...(w.building > 0 ? { building: w.building } : {}),
  }));
  const theirs: WorksRow[] = rivalWorksOf(game).filter((r) => r.city === city).map((r) => {
    const problem = buyOutProblem(game, r.id);
    const co = r.co === undefined ? undefined : firmAt(game, firmKey('company', r.co));
    if (co) return {
      key: `r${r.id}`, kind: r.kind, name: r.name, owner: co.f.baron ? `${co.f.name}, run by ${co.f.owner}` : co.f.name, ownerColor: co.f.baron ? baronColor(worldOf(game).network, co.f.baron) : CAPITALISTS_COLOR, size: r.size,
      plant: r.plant, hands: handsOf({ kind: r.kind, size: r.size, output: 'full', building: r.building, plant: r.plant }), year: r.building > 0 ? null : r.earn * 12,
      ...(r.building > 0 ? { building: r.building } : {}), ...(co.f.quote ? { shares: { key: co.key, price: co.f.quote.price } } : co.f.block ? {
        price: firmBlockPrice(game, co).total, problem: firmMoveProblem(game, co.key, 'block'), buy: { type: 'firmMove', firm: 'company', id: co.f.id, move: 'block' } as RailAction,
        tip: `Buys the shares of ${blockMen(co.f)} in ${co.f.name}, and you run it from then on`,
      } : {}),
    };
    return {
      key: `r${r.id}`, kind: r.kind, name: r.name, owner: cap(r.owner), ownerColor: CAPITALISTS_COLOR, size: r.size,
      plant: r.plant, hands: handsOf({ kind: r.kind, size: r.size, output: 'full', building: r.building, plant: r.plant }), year: r.building > 0 ? null : r.earn * 12,
      ...(r.building > 0 ? { building: r.building } : {}), price: buyOutPrice(r), problem, buy: { type: 'buyRivalWorks', id: r.id } as RailAction,
      ...(r.sale ? { tip: 'For sale, for less than it is worth' } : {}),
    };
  });
  const local: WorksRow[] = localWorksAt(game, city).map((w) => ({
    key: `l${w.kind}`, kind: w.kind, name: w.name, owner: w.owner, ownerColor: INDEPENDENT_COLOR, size: w.size, plant: w.plant, hands: w.hands, year: w.earn,
    price: w.price, problem: buyLocalProblem(game, city, w.kind), buy: { type: 'buyLocalWorks', city, kind: w.kind } as RailAction,
  }));
  return [...mine, ...theirs, ...local];
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function CityPanel({ network, game, city, act, onSelect, onShares }: Props) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [pick, setPick] = useState<MapPick>(null);
  const people = populationNow(game, city);
  const lines = railroadsAt(network, city.id);
  const works = useMemo(() => worksRows(game, city.id), [game, city.id]);
  const held = lotsOf(game).find((h) => h.city === city.id);
  const blocks = lotBlocks(game, city.id);
  const mineBlocks = heldBlocks(game, held);
  const open = Math.min(openBlocks(game, city.id), Math.max(0, blocks - 2 - mineBlocks));
  const gov = governmentOf(city, people);
  const roads = useMemo<MapRoad[]>(() => {
    const byRoad = new Map<string, MapRoad>();
    for (const e of network.edges.get(city.id) ?? []) {
      const to = network.cities.get(e.to);
      if (!to || e.over) continue;
      const via = e.segment.via;
      const toward: [number, number] = via?.length ? (e.segment.from === city.id ? via[0]! : via[via.length - 1]!) : [to.lon, to.lat];
      const id = e.railroad.id;
      const road = byRoad.get(id) ?? { id, name: e.railroad.name, color: isBeyond(id) ? INDEPENDENT_COLOR : baronColor(network, game.companies[id]?.controller), toward: [] };
      road.toward.push(toward);
      byRoad.set(id, road);
    }
    return [...byRoad.values()];
  }, [network, game.companies, city.id]);
  const mapWorks = useMemo<MapWorks[]>(() => works.map((w) => ({ key: w.key, kind: w.kind, name: `${w.name}, ${w.owner === 'You' ? 'yours' : w.owner.toLowerCase()}`, color: w.ownerColor, ...(w.building ? { building: true } : {}) })), [works]);
  const kindWord = placeKindNow(game, city) === 'city' ? 'City' : worksShare(game, city) >= 0.15 ? 'Works town' : 'Town';
  const port = city.port ? { sea: 'Seaport', lake: 'Lake port', river: 'River port' }[city.port] : null;
  const boats = city.water ? { lakes: 'Lake steamers', canal: 'Canal boats', river: 'River boats', ohio: 'Steamboats' }[city.water] : null;
  const toggle = (s: Sheet) => setSheet((now) => (now === s ? null : s));
  const sends = city.ships ? (Object.entries(city.ships) as [Freight, number][]).map(([f, v]) => [f, Math.round(v * VOLUME_SCALE[f] * shipsNow(game, city.id, f))] as [Freight, number]) : [];
  const freightTons = sends.filter(([f]) => f !== 'passengers').reduce((s, [, v]) => s + v, 0);
  const land = landIndex(game, city.id);
  const owners = [...new Map(works.map((w) => [w.owner, w.ownerColor])).entries()];

  return (
    <section className="panel rail-detail city-panel" aria-label={`${city.name} details`}>
      <h2 data-tip={city.note}>{city.name}<span className="city-state">, {city.state}</span></h2>
      <p className="city-kind quiet small">{[kindWord, port, boats].filter(Boolean).join(' · ')}</p>
      <Population game={game} city={city} people={people} />
      <figure className="city-map-frame">
        <CityMap city={city} people={people} blocks={blocks} held={mineBlocks} spots={held?.spots} houses={held?.houses ?? 0} open={open} roads={roads} works={mapWorks}
          playerColor={playerColor()} gov={gov} picked={pick} onPick={setPick} />
        {owners.length > 0 && (
          <figcaption className="city-map-key">
            {owners.map(([o, c]) => <span key={o}><i style={{ background: c }} />{o}</span>)}
            {(open > 0 || mineBlocks > 0) && <span><i className="lot-key" />Open lots</span>}
          </figcaption>
        )}
      </figure>
      {pick && <PickSheet network={network} game={game} city={city} pick={pick} works={works} act={act} onShares={onShares} close={() => setPick(null)} />}
      <div className="city-tiles" role="group" aria-label={`${city.name} at a glance`}>
        <CityTile id="railroads" open={sheet} toggle={toggle} label="Railroads" value={lines.length || 'None'} sub={lines.length ? lines.map((r) => r.short).slice(0, 3).join(', ') : 'none reach it'} />
        <CityTile id="industry" open={sheet} toggle={toggle} label="Industry" value={works.length || 'None'} sub={works.length ? `${works.reduce((s, w) => s + w.hands, 0).toLocaleString('en-US')} hands` : 'no works'} />
        <CityTile id="trade" open={sheet} toggle={toggle} label="Trade" value={freightTons ? `${freightTons.toLocaleString('en-US')}k` : '—'} sub="tons sent a year" />
        <CityTile id="land" open={sheet} toggle={toggle} label="Land" value={`${land >= 1 ? '+' : '−'}${Math.round(Math.abs(land - 1) * 100)}%`} sub={held ? `yours ${formatDollarsCompact(lotValue(game, held))}` : 'since the opening'} tone={land >= 1 ? 'up' : 'down'} />
      </div>
      {sheet === 'railroads' && <RailroadsSheet network={network} game={game} city={city} onSelect={onSelect} />}
      {city.id === 'london' && game.interest?.london && <LondonDesk network={network} game={game} act={act} onSelect={onSelect} />}
      {sheet === 'industry' && <IndustrySheet game={game} works={works} act={act} onShares={onShares} />}
      {sheet === 'trade' && <TradeSheet network={network} game={game} city={city} sends={sends} lines={lines.length} />}
      {sheet === 'land' && (
        <div className="city-sheet">
          <LandSheet game={game} city={city} act={act} />
          <TownGround network={network} game={game} city={city.id} act={act} />
        </div>
      )}
    </section>
  );
}

function CityTile({ id, open, toggle, label, value, sub, tone }: { id: Sheet; open: Sheet | null; toggle: (s: Sheet) => void; label: string; value: ReactNode; sub?: ReactNode; tone?: 'up' | 'down' }) {
  return (
    <button type="button" className={`city-tile${open === id ? ' open' : ''}`} aria-expanded={open === id} onClick={() => toggle(id)}>
      <span className="city-tile-label">{label}</span>
      <strong className={tone ?? ''}>{value}</strong>
      {sub && <span className="quiet">{sub}</span>}
    </button>
  );
}

/** What a city sends of a freight now against its figures at the opening, by its own growth and trade. */
function shipsNow(game: RailGameState, city: string, f: Freight): number {
  return (trafficGrowth(game)?.[city] ?? 1) * (tradeMix(game)?.[city]?.[f] ?? 1);
}

/** The population line, which opens on where the people come from, who they are and what they do. */
function Population({ game, city, people }: { game: RailGameState; city: City; people: number }) {
  const rate = game.cityGrowth ? growthParts(game, city.id).total : null;
  const record = censusRecord(game, city.id);
  const series = [...record.map(([, n]) => n), people];
  return (
    <details className="city-pop">
      <summary>
        <span className="label">Population</span> <strong><OfficeDoor to={{ path: [{ k: 'towns' }, { k: 'town', id: city.id }] }}>{people.toLocaleString('en-US')}</OfficeDoor></strong>
        {rate !== null && <span className={`quiet small ${rate >= 0 ? 'up' : 'down'}`}> {rate >= 0 ? '+' : '−'}{(Math.abs(rate) * 100).toFixed(1)}% a year</span>}
      </summary>
      <div className="city-pop-body">
        <CityGrowth game={game} city={city.id} />
        <h3 data-tip="The census counts for the town up to now, and the reckoning for this year">By the Census</h3>
        <table className="kv report-sheet city-census">
          <tbody>
            {record.map(([y, n]) => <tr key={y}><th scope="row">{y}</th><td className="num">{n.toLocaleString('en-US')}</td></tr>)}
            {!record.length && <tr><th scope="row">At the opening</th><td className="num">{city.population.toLocaleString('en-US')}</td></tr>}
            <tr><th scope="row">{game.year}, about</th><td className="num">{people.toLocaleString('en-US')}</td></tr>
          </tbody>
        </table>
        {series.length > 2 && <Sparkline values={series} width={160} height={28} label="Population by census" />}
        <ShareBars title="Where They Were Born" tip="Reckoned from the census of the state, scaled for the size of the town and the newcomers since" rows={originsOf(game, city)} />
        <ShareBars title="How They Earn a Living" tip="Working people by their trade, reckoned from the kind of town and its works" rows={occupationsOf(game, city)} />
        <ShareBars title="How Well Off" tip="Families by their means. Hard times and a town full of works hands mean more poor" rows={wealthOf(game, city)} />
      </div>
    </details>
  );
}

export function ShareBars({ title, tip, rows }: { title: string; tip: string; rows: Share[] }) {
  return (
    <>
      <h3 data-tip={tip}>{title}</h3>
      <ul className="share-bars">
        {rows.map((r) => (
          <li key={r.label}>
            <span className="share-label">{r.label}</span>
            <span className="share-bar"><i style={{ width: `${Math.max(1, r.share * 100)}%` }} /></span>
            <span className="share-num">{share(r.share)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Where a city's new people are coming from this year. */
function CityGrowth({ game, city }: { game: RailGameState; city: string }) {
  if (!game.cityGrowth) return null;
  const p = growthParts(game, city);
  const reach = p.access === undefined ? null : p.access >= 1 ? `Reach to markets ${Math.round((p.access - 1) * 100)}% better than when the railroad came` : `Reach to markets ${Math.round((1 - p.access) * 100)}% worse than when the railroad came`;
  const pct = (r: number) => `${r >= 0 ? '' : '\u2212'}${(Math.round(Math.abs(r) * 1000) / 10).toFixed(1)}%`;
  const words = inNation(game.scenarioId, ['Immigrants', 'Settlers from the East and the farms'], ['Irish and other newcomers', 'Country people coming to town'], ['Newcomers from abroad', 'Country people coming to town'], ['Settlers from other provinces', 'Country people coming to town']);
  const rows: [string, number][] = [
    ['Births over deaths', p.natural],
    [p.immigrants < 0 ? 'Emigrants to America' : words[0]!, p.immigrants],
    [p.settlers < 0 ? 'People moving away' : words[1]!, p.settlers],
    [p.railroads >= 0 ? 'Drawn by its railroads and their reach to markets' : 'Lost for want of railroads, or by costly ones', p.railroads],
    [p.pay >= 0 ? 'Drawn by good wages in this part of the country' : 'Lost to better wages elsewhere', p.pay],
    [p.works >= 0 ? 'Hands coming to its works, with their families' : 'Hands leaving works that have closed', p.works],
    ['Fortune seekers after the strike', p.rush],
  ];
  return (
    <>
      <h3>Growth This Year<Help topic="cityGrowth" /></h3>
      <table className="kv report-sheet">
        <tbody>
          {rows.filter(([, r]) => Math.abs(r) >= 0.0005).map(([what, r]) => (
            <tr key={what}><th scope="row">{what}</th><td className="num">{pct(r)}</td></tr>
          ))}
          <tr className="total"><th scope="row">In all{growthMode(game) === 'random' ? ', by its own fortunes' : ''}</th><td className="num">{pct(p.total)}</td></tr>
        </tbody>
      </table>
      {reach && <p className="quiet small">{reach}.</p>}
    </>
  );
}

/** What was clicked on the plan: a lot to buy or build on, or a works to buy. */
function PickSheet({ network, game, city, pick, works, act, close, onShares }: {
  network: Network; game: RailGameState; city: City; pick: NonNullable<MapPick>; works: WorksRow[]; act: (a: RailAction) => void; close: () => void; onShares?: (key: string) => void;
}) {
  if (pick.kind === 'works') {
    const w = works.find((x) => x.key === pick.key);
    if (!w) return null;
    return (
      <div className="city-pick" role="dialog" aria-label={w.name}>
        <header><strong>{w.name}</strong><button type="button" className="link small" onClick={close} aria-label="Close">×</button></header>
        <p className="small"><i className="owner-dot" style={{ background: w.ownerColor }} />{w.owner} · {SIZES[w.size]!.label} · {w.building ? `opens in ${w.building} month${w.building === 1 ? '' : 's'}` : `${w.hands.toLocaleString('en-US')} hands`}
          {w.year !== null && <> · <span className={w.year < 0 ? 'down' : ''}>{formatDollarsCompact(w.year)}</span> a year</>}</p>
        {w.buy && w.price !== undefined && !w.building && (
          <button type="button" className="secondary" disabled={!!w.problem} data-tip={w.problem ?? w.tip ?? 'Its plant and a few years of what it earns, and a fifth over for the owners'} onClick={() => { act(w.buy!); close(); }}>
            Buy it, {formatDollars(w.price)}
          </button>
        )}
        {w.shares && <SharesButton w={w} onShares={onShares} />}
      </div>
    );
  }
  return <LotPick network={network} game={game} city={city} use={pick.use} spot={pick.spot} act={act} close={close} />;
}

function LotPick({ network, game, city, use, spot, act, close }: { network: Network; game: RailGameState; city: City; use: string; spot: number; act: (a: RailAction) => void; close: () => void }) {
  const kinds = useMemo(() => kindsOnMap(game, network).filter((k) => !siteProblemFor(game, network, k, city.id)), [game, network, city.id]);
  const [kind, setKind] = useState<WorksKind | ''>('');
  const price = Math.min(blockPrice(game, city.id), lotRoom(game, city.id));
  const buyProblem = price >= 100 ? buyLotsProblem(game, city.id, price) : 'No more of its lots are to be had.';
  const housesProblem = buildHousesProblem(game, city.id);
  const held = lotsOf(game).find((h) => h.city === city.id);
  const chosen = kind && kinds.includes(kind) ? kind : '';
  const found = chosen ? foundProblem(game, network, chosen, city.id) : null;
  const title = use === 'open' ? 'Open Lot' : use === 'houses' ? 'Your Houses' : 'Your Lot';
  return (
    <div className="city-pick" role="dialog" aria-label={title}>
      <header><strong>{title}</strong><button type="button" className="link small" onClick={close} aria-label="Close">×</button></header>
      {use === 'open' && (
        <button type="button" className="secondary" disabled={!!buyProblem} data-tip={buyProblem ?? `One block of the town's lots, with 4% to the land agent. It pays a small ground rent and rises as the town grows`}
          onClick={() => { act({ type: 'buyLot', city: city.id, spot }); close(); }}>
          Buy this lot, {formatDollars(price)}
        </button>
      )}
      {use === 'yours' && (
        <button type="button" className="secondary" disabled={!!housesProblem} data-tip={housesProblem ?? `Houses to let on the lot. They fill as the town grows and pay about 8% a year on what they cost`}
          onClick={() => { act({ type: 'buildHouses', city: city.id, spot }); close(); }}>
          Build houses, {formatDollars(housesPrice(game, city.id))}
        </button>
      )}
      {use === 'houses' && held && <p className="small">All your houses here let for about {formatDollars(houseRent(game, held) * 12)} a year.</p>}
      {(use === 'yours' || use === 'houses') && held && (
        <button type="button" className="secondary" disabled={game.finished} data-tip={use === 'houses' ? 'The lot and the houses on it, less 4% to the land agent' : 'Less 4% to the land agent'}
          onClick={() => { act({ type: 'sellLot', city: city.id, spot }); close(); }}>
          Sell this lot, {formatDollars(oneBlockValue(game, city.id, spot))}
        </button>
      )}
      {use !== 'houses' && (
        <div className="found-row">
          <select aria-label="Kind of works" value={chosen} onChange={(e) => setKind(e.target.value as WorksKind)}>
            <option value="">Found a works here…</option>
            {kinds.map((k) => <option key={k} value={k}>{worksLabel(k, game.year, game.scenarioId)}, {formatDollarsCompact(foundingCostAt(game, network, k, city.id))}</option>)}
          </select>
          {chosen && (
            <button type="button" className="secondary" disabled={!!found} data-tip={found ?? 'Opens in the Industry drawer once founded, where you set how it runs'} onClick={() => { act({ type: 'foundWorks', kind: chosen, city: city.id }); close(); }}>
              Found it
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function RailroadsSheet({ network, game, city, onSelect }: { network: Network; game: RailGameState; city: City; onSelect: (s: Selection) => void }) {
  const lines = railroadsAt(network, city.id);
  const link = (s: Selection, text: string) => <button type="button" className="link" onClick={() => onSelect(s)}>{text}</button>;
  if (!lines.length) return <div className="city-sheet"><p className="quiet small" data-tip="Charter a line to it from the build panel of a railroad you run, or from a company of your own.">No railroad reaches {city.name} yet.</p></div>;
  return (
    <div className="city-sheet">
      <table className="accounts report-table">
        <thead><tr><th>Railroad</th><th>Run by</th></tr></thead>
        <tbody>
          {lines.map((r) => {
            const ctl = game.companies[r.id]?.controller;
            const who = ctl === 'player' ? 'You' : network.scenario.barons.find((b) => b.id === ctl)?.name ?? 'Its board';
            return <tr key={r.id}><td><i className="owner-dot" style={{ background: baronColor(network, ctl) }} />{link({ kind: 'railroad', id: r.id }, r.name)}</td><td>{who}</td></tr>;
          })}
        </tbody>
      </table>
      <table className="accounts report-table">
        <thead><tr><th>Next station</th><th className="num">Miles</th><th>By</th></tr></thead>
        <tbody>
          {neighbours(network, city.id).map((n) => (
            <tr key={n.city}>
              <td>{link({ kind: 'city', id: n.city }, network.cities.get(n.city)!.name)}</td>
              <td className="num">{n.miles}</td>
              <td>{n.railroads.map((id, i) => <span key={id}>{i > 0 && ', '}{isBeyond(id) ? roadIn(network, id)?.short ?? id : link({ kind: 'railroad', id }, network.railroads.get(id)!.short)}</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** To a company's shares on the Exchange, by its price. */
function SharesButton({ w, onShares, small }: { w: WorksRow; onShares?: (key: string) => void; small?: boolean }) {
  return (
    <button type="button" className={`secondary${small ? ' small' : ''}`} disabled={!onShares} data-tip={`${w.owner} is on the Exchange. See its shares, and who runs it.`} onClick={() => onShares?.(w.shares!.key)}>
      {coin(w.shares!.price, 2)}{small ? '' : ' a share'}
    </button>
  );
}

function IndustrySheet({ game, works, act, onShares }: { game: RailGameState; works: WorksRow[]; act: (a: RailAction) => void; onShares?: (key: string) => void }) {
  if (!works.length) return <div className="city-sheet"><p className="quiet small">No works here yet. Click an open lot on the plan to found one.</p></div>;
  return (
    <div className="city-sheet">
      <h3>Works<Help topic="townWorks" /></h3>
      <table className="accounts report-table city-works">
        <thead><tr><th>Works</th><th className="num">Hands</th><th className="num" data-tip="What it clears in a year">A year</th><th className="num" data-tip="What the owners ask, or what a share of the company fetches on the Exchange">Buy</th></tr></thead>
        <tbody>
          {works.map((w) => (
            <tr key={w.key}>
              <td data-tip={`${w.owner === 'You' ? 'Yours' : w.owner}, ${SIZES[w.size]!.label.toLowerCase()} ${worksLabel(w.kind, game.year, game.scenarioId, w.plant).toLowerCase()}`}><i className="owner-dot" style={{ background: w.ownerColor }} />{w.name}</td>
              <td className="num">{w.building ? <span className="quiet" data-tip="Months until it opens">{w.building} mo</span> : w.hands.toLocaleString('en-US')}</td>
              <td className={`num${w.year !== null && w.year < 0 ? ' down' : ''}`}>{w.year === null ? '—' : formatDollarsCompact(w.year)}</td>
              <td className="num">{w.buy && w.price !== undefined && !w.building && (
                <button type="button" className="secondary small" disabled={!!w.problem} data-tip={w.problem ?? w.tip ?? 'Buy it for its plant and a few years of what it earns, and a fifth over for the owners'} onClick={() => act(w.buy!)}>
                  {formatDollarsCompact(w.price)}
                </button>
              )}{w.shares && <SharesButton w={w} onShares={onShares} small />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TradeSheet({ network, game, city, sends, lines }: { network: Network; game: RailGameState; city: City; sends: [Freight, number][]; lines: number }) {
  const region = regionOf(game, city.id);
  const book = region ? marketsNow(game) : undefined;
  const center = region ? network.cities.get(region)?.name ?? region : '';
  return (
    <div className="city-sheet">
      {sends.length > 0 && (
        <>
          <h3 data-tip="Besides what its works ship. The figures grow with the town and its trade, and a town full of works sends more merchandise.">{lines ? 'Sends by Rail a Year' : 'Would Send by Rail a Year'}{game.cotton && cottonTown(city) && <Help topic="cotton" />}</h3>
          <table className="kv report-sheet">
            <tbody>
              {sends.map(([f, v]) => <tr key={f}><th scope="row">{FREIGHT_LABEL[f]}</th><td className="num">{v.toLocaleString('en-US')}k {f === 'passengers' ? 'trips' : 'tons'}</td></tr>)}
            </tbody>
          </table>
        </>
      )}
      {book && region && (
        <>
          <h3 data-tip={`The town buys and sells at the ${center} market. Prices rise where stores run short and fall where they pile up`}>Supply and Demand at {center}</h3>
          <table className="accounts report-table">
            <thead><tr><th>Good</th><th className="num">Price</th><th className="num" data-tip="Against the ordinary price">Usual</th><th className="num" data-tip="Thousands of tons made and used this month">Made</th><th className="num">Used</th><th className="num" data-tip="Wanted at the price and not to be had">Short</th></tr></thead>
            <tbody>
              {GOODS.map((g) => {
                const row = book.goods[g].rows[region];
                if (!row) return null;
                const vs = row.price / ordinaryPrice(game, g);
                return (
                  <tr key={g}>
                    <td>{GOOD_LABEL[g]}</td>
                    <td className="num" data-tip={priceTip(game, g, region)}>{coin(row.price, 2)}</td>
                    <td className={`num${vs > 1.1 ? ' down' : vs < 0.9 ? ' up' : ''}`}>{pctText(vs)}</td>
                    <td className="num">{Math.round(row.made).toLocaleString('en-US')}</td>
                    <td className="num">{Math.round(row.used).toLocaleString('en-US')}</td>
                    <td className="num">{row.short >= 0.5 ? Math.round(row.short).toLocaleString('en-US') : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      {!sends.length && !book && <p className="quiet small">Little trade of note.</p>}
    </div>
  );
}

function LandSheet({ game, city, act }: { game: RailGameState; city: City; act: (a: RailAction) => void }) {
  const held = lotsOf(game).find((h) => h.city === city.id);
  const land = landIndex(game, city.id);
  const open = openBlocks(game, city.id);
  return (
    <>
      <h3>Town Lots<Help topic="townLots" /></h3>
      <table className="kv report-sheet">
        <tbody>
          <tr><th scope="row" data-tip="It rises as the town grows, when a railroad comes, and after a strike">Land against the opening</th><td className="num">{land >= 1 ? '+' : '−'}{Math.round(Math.abs(land - 1) * 100)}%</td></tr>
          <tr><th scope="row">A block costs</th><td className="num">{formatDollars(blockPrice(game, city.id))}</td></tr>
          <tr><th scope="row" data-tip="No one may hold more than a quarter of a town">Open blocks to buy</th><td className="num">{open}</td></tr>
          {held && (
            <>
              <tr><th scope="row">Your blocks</th><td className="num">{heldBlocks(game, held)}{held.houses ? `, ${held.houses} with houses` : ''}</td></tr>
              <tr><th scope="row" data-tip="After the agent's commission">Worth now</th><td className="num">{formatDollars(lotValue(game, held))}</td></tr>
              <tr><th scope="row">You paid</th><td className="num">{formatDollars(held.paid + (held.housesCost ?? 0) * game.costLevel)}</td></tr>
              <tr><th scope="row">Rents received</th><td className="num">{formatDollars(held.rent)}</td></tr>
            </>
          )}
        </tbody>
      </table>
      {held ? (
        <div className="chips">
          {heldBlocks(game, held) > 1 && <button type="button" className="secondary" disabled={game.finished} data-tip="The last bare lot, or click a lot on the plan to pick one" onClick={() => act({ type: 'sellLot', city: city.id })}>Sell one lot, {formatDollarsCompact(oneBlockValue(game, city.id))}</button>}
          <button type="button" className="secondary" disabled={game.finished} onClick={() => act({ type: 'sellLots', city: city.id })}>Sell all your lots here, {formatDollarsCompact(lotValue(game, held))}</button>
        </div>
      ) : (
        <p className="quiet small">Click an open lot on the plan to buy it.</p>
      )}
    </>
  );
}
