import { useMemo, useState } from 'react';
import { termsFactor, type ContractTerms, type Upgrade } from '../../sim/rail/building';
import { BRIDGE_TYPES } from '../../sim/rail/bridges';
import { gaugeDayWord } from '../../sim/rail/gaugeDay';
import { BROAD_COSTS, BROAD_COSTS_FROM, MIXED_UPKEEP, GAUGE_NAME, gaugesFor, regaugeProblem, regaugeQuote, regaugeTerms } from '../../sim/rail/gauge';
import { isInterest } from '../../sim/rail/era';
import { citiesServed, gaugesMeet, routeMiles, type Network } from '../../sim/rail/network';
import { delayAt, segmentLoad, STEEL_UPKEEP, UPKEEP_DOUBLE, UPKEEP_PER_MILE } from '../../sim/rail/operations';
import { plantOf, stopOptions, stopProblem, trailing, upgradeProblem, upgradeQuote, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { CHARACTER_WORD, TRADE_WORD } from '../../sim/rail/towns';
import type { Gauge, Segment } from '../../sim/rail/types';
import { steelTrainGain } from '../../sim/rail/steelGain';
import { SHELL_MARKUPS } from '../../sim/rail/building';
import { WORK_KINDS, WORKS, workCost, worksGain, workProblem, type WorkKind } from '../../sim/rail/works';
import { worksBudget, worksBudgetLevel, worksOfficer, WORKS_BUDGET_LABEL, WORKS_BUDGET_SHARE } from '../../sim/rail/worksOfficer';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { mixProblem, termsAction } from './ContractTerms';
import { OptionTiles } from './FinanceDesk';
import { Help, IconButton } from './Icons';
import { loadWord } from './RailDetail';
import { GAUGE_LABEL } from './selection';

// The desks of the construction drawer that read as reports and sheets: what a
// road has under way, its engineers' advice on works and on the line, and the
// gauge it runs on.

const pctOf = (spent: number, cost: number) => Math.round((spent / Math.max(1, cost)) * 100);
const round = (n: number) => Math.round(n / 1000) * 1000;

function Bar({ spent, cost }: { spent: number; cost: number }) {
  return (
    <>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pctOf(spent, cost)}><span style={{ width: `${pctOf(spent, cost)}%` }} /></div>
      <span className="small quiet">{pctOf(spent, cost)}%</span>
    </>
  );
}

/** Every job a road has under way: new lines, second tracks and steel, works, bridges and a change of gauge. */
export function RoadUnderWay({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const lines = game.projects.filter((p) => p.railroad === railroad && (p.owner ?? 'player') === 'player');
  const works = (game.works ?? []).filter((w) => w.railroad === railroad || w.partners?.includes(railroad));
  const gauges = (game.regauges ?? []).filter((r) => r.railroad === railroad);
  const bridges = (game.bridgeWorks ?? []).filter((b) => !b.owner && b.railroad === railroad);
  if (lines.length + works.length + gauges.length + bridges.length === 0) return <p className="quiet small under-way-none">Nothing under way on this road.</p>;
  return (
    <div className="road-under-way">
      <h3>Under Way</h3>
      <table className="accounts project-table">
        <thead><tr><th>Work</th><th className="num">Cost</th><th className="progress-col">Progress</th></tr></thead>
        <tbody>
          {lines.map((p) => (
            <tr key={p.id}>
              <td>{p.upgrade === 'double' ? 'Second track' : p.upgrade === 'steel' ? 'Steel rail' : p.upgrade === 'stop' ? `Depot at ${p.stop}` : 'New line'}, {city(p.from)} to {city(p.to)}<span className="quiet">, {p.miles} mi</span></td>
              <td className="num">{formatDollarsCompact(p.cost)}</td>
              <td className={`progress-col${p.stalled ? ' down' : ''}`}>
                {p.stage === 'charter' ? <span className="small quiet">vote in {p.monthsLeft} mo{p.held ? ', then held' : ''}</span>
                  : p.held ? <button className="secondary small" onClick={() => act({ type: 'startProject', project: p.id })}>Begin construction</button>
                  : p.stalled ? <span className="small">stopped for want of money</span> : <Bar spent={p.spent} cost={p.cost} />}
              </td>
            </tr>
          ))}
          {works.map((w) => (
            <tr key={w.id}>
              <td>
                {WORKS[w.kind].label} at {city(w.city)}{w.auto && <span className="quiet small"> · the engineers' order</span>}
                {w.railroad !== railroad && <span className="quiet small"> · with the {network.railroads.get(w.railroad)?.short}</span>}
                {w.railroad === railroad && w.partners?.length ? <span className="quiet small"> · with the {w.partners.map((p) => network.railroads.get(p)?.short ?? p).join(' and the ')}</span> : null}
                {w.railroad === railroad && <>{' '}<button className="link small" data-tip="Halt work, and what is spent is lost" onClick={() => act({ type: 'cancelWork', id: w.id })}>halt</button></>}
              </td>
              <td className="num">{formatDollarsCompact(w.cost)}</td>
              <td className={`progress-col${w.stalled ? ' down' : ''}`}>{w.stalled ? <span className="small">stopped for want of money</span> : <Bar spent={w.spent} cost={w.cost} />}</td>
            </tr>
          ))}
          {bridges.map((b) => (
            <tr key={b.id}>
              <td>{b.repair ? `Repairing the ${b.river} crossing` : `${BRIDGE_TYPES[b.type].label} over the ${b.river}`}, {city(b.from)} to {city(b.to)}</td>
              <td className="num">{formatDollarsCompact(b.cost)}</td>
              <td className={`progress-col${b.stalled ? ' down' : ''}`}>{b.stalled ? <span className="small">stopped for want of money</span> : <Bar spent={b.spent} cost={b.cost} />}</td>
            </tr>
          ))}
          {gauges.map((r) => (
            <tr key={r.id}>
              <td>Changing to {GAUGE_NAME[r.gauge]}</td>
              <td className="num">{formatDollarsCompact(r.cost)}</td>
              <td className={`progress-col${r.stalled ? ' down' : ''}`}>{r.stalled ? <span className="small">stopped for want of money</span> : r.ready ? <span className="small">ready for the day</span> : <Bar spent={r.spent} cost={r.cost} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Who writes the report: the chief engineer by name, or the road's engineers. */
function reporter(game: RailGameState, railroad: string): string {
  const e = worksOfficer(game.companies[railroad]!);
  return e ? e.name : 'The road\'s engineers';
}

/** The works the engineers would build first: the best return on the money, not the biggest bill. */
export function bestWorks(game: RailGameState, network: Network, railroad: string, factor = 1, n = 6): { city: string; kind: WorkKind; cost: number; gain: number; ret: number }[] {
  const rr = network.railroads.get(railroad);
  if (!rr) return [];
  const out: { city: string; kind: WorkKind; cost: number; gain: number; ret: number }[] = [];
  for (const city of citiesServed(rr)) {
    for (const kind of WORK_KINDS) {
      if (workProblem(game, railroad, city, kind)) continue;
      const gain = worksGain(game, railroad, city, kind);
      const cost = round(workCost(game, railroad, city, kind) * factor);
      if (gain <= 0 || cost <= 0) continue;
      out.push({ city, kind, cost, gain, ret: gain / cost });
    }
  }
  return out.sort((a, b) => b.ret - a.ret).slice(0, n);
}

/** The engineers' report on works: the year's budget as a sheet, and the works that would pay best. */
export function WorksReport({ network, game, railroad, act, markup }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; markup: string }) {
  const c = game.companies[railroad]!;
  const factor = markup ? SHELL_MARKUPS[markup]! : 1;
  const level = worksBudgetLevel(c);
  const gross = trailing(c.results, 12).gross;
  const { budget, spent, room } = worksBudget(game, railroad);
  const young = c.results.length < 6;
  const best = young ? [] : bestWorks(game, network, railroad, factor);
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  return (
    <div className="engineers-report">
      <h3>The Engineer's Report<Help topic="works" /></h3>
      <table className="kv report-sheet">
        <tbody>
          <tr><th scope="row">Budget set</th><td>{WORKS_BUDGET_LABEL[level]}</td></tr>
          <tr><th scope="row">Gross, last 12 months</th><td className="num">{formatDollars(gross)}</td></tr>
          <tr><th scope="row">Budget for the year</th><td className="num">{level === 0 ? 'none, as he asks first' : `${formatDollars(budget)} (${Math.round(WORKS_BUDGET_SHARE[level]! * 100)}%)`}</td></tr>
          <tr><th scope="row">Let in the last 12 months</th><td className="num">{formatDollars(spent)}</td></tr>
          <tr><th scope="row">Left to let</th><td className={`num${room <= 0 && level > 0 ? ' down' : ''}`}>{level === 0 ? '—' : formatDollars(room)}</td></tr>
        </tbody>
      </table>
      <p className="quiet small">Set the budget under the chief engineer on the road's Management tab.</p>
      <h4 className="label">Recommended works, best return first</h4>
      {young ? <p className="quiet small">{reporter(game, railroad)} will judge what works would pay once the road has six months of business to go by.</p>
        : best.length === 0 ? <p className="quiet small">{reporter(game, railroad)} can find no work that would earn its keep.</p> : (
        <table className="accounts report-table">
          <thead><tr><th>Work</th><th className="num">Cost</th><th className="num">A year</th><th className="num" data-tip="What it brings in or saves a year, against what it costs">Return</th><th /></tr></thead>
          <tbody>
            {best.map((w) => (
              <tr key={`${w.city}:${w.kind}`}>
                <td>{WORKS[w.kind].label}<span className="quiet">, {city(w.city)}</span></td>
                <td className="num">{formatDollarsCompact(w.cost)}</td>
                <td className="num">{formatDollarsCompact(w.gain)}</td>
                <td className={`num${w.ret >= 0.2 ? ' up' : ''}`}>{Math.round(w.ret * 100)}%</td>
                <td className="trade">
                  <IconButton icon="shovel" label={`Build the ${WORKS[w.kind].label.toLowerCase()} at ${city(w.city)}`} tip={`Build it for ${formatDollars(w.cost)}, ${WORKS[w.kind].months} months, paid from the treasury`}
                    onClick={() => act({ type: 'orderWork', railroad, city: w.city, kind: w.kind, ...(markup ? { markup } : {}) })} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

type SortKey = 'division' | 'miles' | 'stops' | 'track' | 'rail' | 'load';

/** A year's saving in track upkeep from relaying a division with steel. */
function steelSaving(game: RailGameState, s: Segment): number {
  return s.miles * (UPKEEP_PER_MILE + (s.double ? UPKEEP_DOUBLE : 0)) * (1 - STEEL_UPKEEP) * game.costLevel;
}

/** Second tracks and steel: the engineers' advice first, then every division in a sheet that sorts by any column. */
export function UpgradesDesk({ network, game, railroad, act, terms }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; terms: ContractTerms }) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'load', desc: true });
  const rr = network.railroads.get(railroad)!;
  const plant = plantOf(game, railroad).capacity;
  const factor = termsFactor(terms);
  const how = termsAction(terms);
  const off = mixProblem(terms);
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const load = (s: Segment) => segmentLoad(game.density, railroad, s, plant);
  const quote = (s: Segment, k: Upgrade) => round(upgradeQuote(game, railroad, s.from, s.to, k) * factor);
  // Heavy engines held back by iron: what steel lets them earn, worked out once a month.
  const trainGain = useMemo(() => steelTrainGain(game, railroad), [game, game.year, game.month, railroad]);
  if (rr.segments.length === 0) return <p className="quiet small">No track to improve yet.</p>;

  // The advice: full single track first, the fuller the sooner; then steel where it pays back fastest.
  const doubles = rr.segments.filter((s) => !s.double && load(s) >= 0.85 && !upgradeProblem(game, railroad, s.from, s.to, 'double'))
    .sort((a, b) => load(b) - load(a))
    .map((s) => {
      const now = load(s);
      const after = now / 3;
      const late = delayAt(now);
      return { s, kind: 'double' as Upgrade, cost: quote(s, 'double'), why: `Load ${Math.round(now * 100)}% falls to ${Math.round(after * 100)}%${late > 0 ? `, and trains now ${Math.round(late * 100)}% late run on time` : ', before trains start to wait'}. No more meets on the sidings.` };
    });
  const steels = rr.segments.filter((s) => s.rail !== 'steel' && !upgradeProblem(game, railroad, s.from, s.to, 'steel'))
    .map((s) => ({ s, kind: 'steel' as Upgrade, cost: quote(s, 'steel'), saving: steelSaving(game, s), trains: trainGain(s.miles) }))
    .filter((x) => x.saving + x.trains > 0)
    .sort((a, b) => (b.saving + b.trains) / b.cost - (a.saving + a.trains) / a.cost)
    .map((x) => ({ ...x, why: `${x.trains > 0 ? `Saves about ${formatDollars(round(x.saving))} a year in upkeep and earns about ${formatDollars(round(x.trains))} more from heavier, faster trains` : `Saves about ${formatDollars(round(x.saving))} a year in upkeep`}, paying for itself in about ${Math.round(x.cost / (x.saving + x.trains))} years.` }));
  const advice = [...doubles, ...steels].slice(0, 3);

  const value: Record<SortKey, (s: Segment) => number | string> = {
    division: (s) => `${city(s.from)} ${city(s.to)}`,
    miles: (s) => s.miles,
    stops: (s) => s.stops?.length ?? 0,
    track: (s) => (s.double ? 1 : 0),
    rail: (s) => (s.rail === 'steel' ? 1 : 0),
    load,
  };
  const rows = [...rr.segments].sort((a, b) => {
    const x = value[sort.key](a);
    const y = value[sort.key](b);
    const d = typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number);
    return sort.desc ? -d : d;
  });
  const head = (key: SortKey, label: string, num = false) => (
    <th className={num ? 'num' : undefined} aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
      <button type="button" className="sort-head" onClick={() => setSort({ key, desc: sort.key === key ? !sort.desc : key !== 'division' })}>
        {label}{sort.key === key ? (sort.desc ? ' ▾' : ' ▴') : ''}
      </button>
    </th>
  );
  return (
    <div className="upgrades-desk">
      <h3>The Engineer's Report<Help topic="improve" /></h3>
      {advice.length === 0 ? (
        <p className="quiet small">{reporter(game, railroad)} {worksOfficer(game.companies[railroad]!) ? 'sees' : 'see'} nothing pressing, as every division has room{game.year < 1867 ? ', and steel rails are not yet made' : ''}.</p>
      ) : (
        <ol className="report-advice">
          {advice.map((a) => (
            <li key={`${a.kind}:${a.s.from}:${a.s.to}`}>
              <div className="advice-head">
                <strong>{a.kind === 'double' ? 'Second track' : 'Steel rails'}, {city(a.s.from)} to {city(a.s.to)}</strong>
                <IconButton icon={a.kind === 'double' ? 'double' : 'steel'} disabled={!!off} tip={off ?? undefined} label={`${a.kind === 'double' ? 'Lay a second track' : 'Relay with steel'}, ${formatDollars(a.cost)}`} text={formatDollarsCompact(a.cost)}
                  onClick={() => act({ type: 'upgrade', railroad, from: a.s.from, to: a.s.to, kind: a.kind, ...how })} />
              </div>
              <p className="quiet small">{a.why}</p>
            </li>
          ))}
        </ol>
      )}
      <h4 className="label" data-tip="A second track triples what a division carries, and past 85% load trains start to wait on the sidings. Steel lasts three times as long as iron, cuts upkeep by 40%, and lets heavy engines haul full trains at speed.">Divisions</h4>
      <table className="accounts division-sheet">
        <thead>
          <tr>{head('division', 'Division')}{head('miles', 'Miles', true)}{head('stops', 'Stops', true)}{head('track', 'Track')}{head('rail', 'Rails')}{head('load', 'Load', true)}<th /></tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const l = load(s);
            return (
              <tr key={`${s.from}-${s.to}`}>
                <td>{city(s.from)} – {city(s.to)}</td>
                <td className="num">{s.miles}</td>
                <td className="num" data-tip={s.stops?.length ? s.stops.join(', ') : 'No village stops'}>{s.stops?.length ?? 0}</td>
                <td>{s.double ? 'Double' : 'Single'}</td>
                <td>{s.rail === 'steel' ? 'Steel' : 'Iron'}</td>
                <td className={`num${l >= 1 ? ' down' : ''}`} data-tip={loadWord(l)}>{Math.round(l * 100)}%</td>
                <td className="trade">
                  {(['double', 'steel'] as Upgrade[]).map((k) => {
                    if ((k === 'double' && s.double) || (k === 'steel' && s.rail === 'steel')) return null;
                    const problem = off ?? upgradeProblem(game, railroad, s.from, s.to, k);
                    const cost = formatDollars(quote(s, k));
                    const what = k === 'double' ? 'Lay a second track' : 'Relay with steel rails';
                    return <IconButton key={k} icon={k} disabled={!!problem} className={problem?.includes('under way') ? 'under-way' : ''} label={`${what}, ${cost}`} tip={problem ?? `${what}, ${cost}`}
                      onClick={() => act({ type: 'upgrade', railroad, from: s.from, to: s.to, kind: k, ...how })} />;
                  })}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <VillageStops network={network} game={game} railroad={railroad} act={act} terms={terms} />
    </div>
  );
}

const LIVING: Record<string, string> = { farming: 'Farms', mining: 'Mines', oil: 'Oil', lumber: 'Timber' };
const MOOD_CLASS: Record<string, string> = { grasping: 'down', fading: 'down', booster: 'up', growing: 'up' };

/** Villages the road's lines pass without stopping, each with a depot and feeder to bring it onto the line. */
function VillageStops({ network, game, railroad, act, terms }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; terms: ContractTerms }) {
  const [all, setAll] = useState(false);
  const rr = network.railroads.get(railroad)!;
  const factor = termsFactor(terms);
  const how = termsAction(terms);
  const off = mixProblem(terms);
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const seen = new Set<string>();
  const options = rr.segments.flatMap((s) => stopOptions(game, railroad, s.from, s.to).map((o) => ({ ...o, s, cost: round(o.cost * factor) })))
    // A village near two divisions is offered on the one it lies closest to.
    .sort((a, b) => a.off - b.off)
    .filter((o) => !seen.has(o.town.name) && !!seen.add(o.town.name))
    .sort((a, b) => b.business / b.cost - a.business / a.cost);
  if (options.length === 0) return null;
  const shown = all ? options : options.slice(0, 8);
  return (
    <>
      <h4 className="label" data-tip="Villages the line passes without stopping. A depot and a short feeder bring each onto the line. Its people and trade become local business, and a booster village may vote aid bonds.">Village stops</h4>
      <table className="accounts division-sheet village-stops">
        <thead>
          <tr><th>Village</th><th className="num">People</th><th>Living</th><th className="num" data-tip="Local business a year, to start">A year</th><th /></tr>
        </thead>
        <tbody>
          {shown.map((o) => {
            const problem = off ?? stopProblem(game, railroad, o.s.from, o.s.to, o.town.name);
            const what = `Build a depot at ${o.town.name}`;
            const tip = problem ?? `${what}, ${formatDollars(o.cost)}, ${o.feeder} mile${o.feeder === 1 ? '' : 's'} of feeder, about ${o.months} months${o.aid ? `. Promises ${formatDollars(o.aid)} in aid bonds` : ''}${o.town.character === 'grasping' ? '. Holds out for a high price on its right of way' : ''}`;
            return (
              <tr key={o.town.name}>
                <td data-tip={`On the ${city(o.s.from)} – ${city(o.s.to)} division, ${Math.round(o.off)} miles off the line`}>{o.town.name}</td>
                <td className="num">{o.people.toLocaleString('en-US')}</td>
                <td className={MOOD_CLASS[o.town.character] ?? ''} data-tip={`${TRADE_WORD[o.town.trade]}, ${CHARACTER_WORD[o.town.character]}${o.aid ? `, promises ${formatDollars(o.aid)} in aid` : ''}`}>{LIVING[o.town.trade]}</td>
                <td className="num">{formatDollarsCompact(o.business)}</td>
                <td className="trade">
                  <IconButton icon="depot" disabled={!!problem} className={problem?.includes('being built') ? 'under-way' : ''} label={`${what}, ${formatDollars(o.cost)}`} tip={tip} text={formatDollarsCompact(o.cost)}
                    onClick={() => act({ type: 'addStop', railroad, from: o.s.from, to: o.s.to, village: o.town.name, ...how })} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {options.length > 8 && <button type="button" className="link small" onClick={() => setAll(!all)}>{all ? 'Fewer' : `All ${options.length} villages`}</button>}
    </>
  );
}

/** The gauges as tiles, the one the road runs on marked, each other with the cost of changing to it. */
export function GaugeTiles({ network, game, railroad, terms, gauge, setGauge }: { network: Network; game: RailGameState; railroad: string; terms: ContractTerms; gauge: Gauge | ''; setGauge: (g: Gauge) => void }) {
  const rr = network.railroads.get(railroad)!;
  const cost = (g: Gauge) => round(regaugeQuote(game, railroad, g) * termsFactor(terms));
  const neighbours = (g: Gauge) => [...network.railroads.values()].filter((o) => o.id !== railroad && gaugesMeet(o.gauge, g) && o.segments.some((s) => rr.segments.some((t) => t.from === s.from || t.from === s.to || t.to === s.from || t.to === s.to))).map((o) => o.short);
  const gauges = gaugesFor(game.scenarioId);
  const word = gaugeDayWord(game, railroad);
  return (
    <OptionTiles label="Gauge" value={gauge || rr.gauge} set={(g) => g !== rr.gauge && setGauge(g)} options={gauges.map((g) => {
      const joins = neighbours(g);
      return {
        id: g, icon: 'gauge', label: GAUGE_LABEL[g]!.split(',')[0]!, current: g === rr.gauge,
        cost: g === rr.gauge ? 'now' : formatDollarsCompact(cost(g)),
        tip: `${GAUGE_LABEL[g]}. ${g === rr.gauge ? 'The road runs on it now.' : `${formatDollars(cost(g))} to ${g === 'mixed' ? 'lay a third rail on' : 'change'} ${routeMiles(rr).toLocaleString('en-US')} miles.`} ${joins.length ? `Cars run straight through to the ${joins.join(', ')}.` : 'No road it meets runs on it.'}${g === 'standard' && word ? ` ${word}` : ''}${g !== 'standard' && isInterest(game.scenarioId) ? ` ${g === 'mixed' ? `Three rails add ${formatPct(MIXED_UPKEEP - 1, 0)} to the upkeep.` : `From ${BROAD_COSTS_FROM} the broad gauge adds ${formatPct(BROAD_COSTS, 0)} to the upkeep every year.`}` : ''}`,
      };
    })} />
  );
}

/** The change of gauge itself: under way, or the button to let the contract. */
export function GaugeOrder({ network, game, railroad, act, terms, gauge }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; terms: ContractTerms; gauge: Gauge | '' }) {
  const rr = network.railroads.get(railroad)!;
  const going = game.regauges?.find((r) => r.railroad === railroad);
  if (going) return <p className="small">Changing to {GAUGE_NAME[going.gauge]}{regaugeTerms(going).contractor === 'shell' ? ', by your own company' : ''}: see Under Way above.</p>;
  const target = gauge && gauge !== rr.gauge ? gauge : '';
  const cost = round(regaugeQuote(game, railroad, target || undefined) * termsFactor(terms));
  const problem = target ? mixProblem(terms) ?? regaugeProblem(game, railroad, target, terms.contractor === 'shell' ? terms.markup : undefined) : 'Pick a gauge to change to.';
  return (
    <>
      <button className="secondary" disabled={!!problem} data-tip={problem ?? 'Freight changing to a road of another gauge has to be unloaded and reloaded, so through shippers avoid it. The change is prepared for months, then every mile of rail is moved in a single day.'} onClick={() => target && act({ type: 'regauge', railroad, gauge: target, ...termsAction(terms) })}>
        {target ? `Change to ${GAUGE_NAME[target]}, ${formatDollars(cost)}` : 'Change the gauge'}
      </button>
    </>
  );
}
