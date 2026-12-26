import { useState } from 'react';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import type { Selection } from './selection';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { guaranteeOpen, guaranteeProblem, pledgedToBank, PLEDGES, SIGNED_RATE } from '../../sim/rail/barings';
import { brakeCost, brakeLaw, BRAKE_MONTHS, brakeProblem, brakesOf, BRAKES_FROM, fitted, FINE_MILE } from '../../sim/rail/brakes';
import {
  caseFor, caseOdds, caseProblem, commissionOf, costsSince, counselFee, LOSE_CAP, LOSE_MONTHS, orderedThrough, proofFee, proofOdds, proofProblem, PROOF_STEP, RAISE, ratesFrozen, revisionOpen, SETTLE_CAP, SETTLE_MONTHS, sitting,
  throughFee, throughNeighbors, throughOdds, throughProblem, THROUGH_YEARS,
} from '../../sim/rail/commission';
import { PLAYER } from '../../sim/rail/control';
import { calendarNow } from '../../sim/rail/datedHistory';
import { coastOf, dockCost, dockGain, DOCK_MONTHS, dockPorts, dockProblem, docksOn, DOCK_SIZES } from '../../sim/rail/docks';
import { isInterest } from '../../sim/rail/era';
import { GREAT_WORKS, greatOpen, greatPlans, greatProblem, greatUnderWay, type GreatWorkId } from '../../sim/rail/greatWorks';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, standardRate, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { BETS, betPays, betProblem, COAST_NAME, coastSide, eastOdds, FAME_MONTHS, raceCost, raceOn, raceProblem, TERMS, type RaceMove } from '../../sim/rail/raceNorth';

// The regulated railway, on the pages where it is run: the Railway Commission
// and the rates, the block and the brake, the great works, the coal docks, the
// races to the North, and the paper the Governor of the Bank brought round in
// 1890. Railway Interest only. Each question comes in a popup, and stays on
// the company's page until it is answered.

interface Props { game: RailGameState; act: (a: RailAction) => void }
type RoadProps = Props & { railroad: string; panel?: boolean };

const when = (at: number) => `${MONTH_NAMES[at % 12]} ${Math.floor(at / 12)}`;
const million = (n: number) => `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10}M`;
const look = (panel?: boolean) => ({ row: panel ? 'found-row wraps' : 'defect-bids', button: panel ? 'secondary' : 'bevel' });
const runs = (game: RailGameState, id: string) => game.companies[id]?.controller === PLAYER;

// --- The Railway Commission ---------------------------------------------------

/** Traders complain of a rate: come to terms, or send counsel. */
export function CaseAnswers({ game, act, railroad, panel }: RoadProps) {
  const x = caseFor(game, railroad);
  if (!x) return null;
  const { row, button } = look(panel);
  const settle = caseProblem(game, x.id, 'settle');
  const fight = caseProblem(game, x.id, 'fight');
  return (
    <div className={row} role="group" aria-label="Answer the traders">
      <button className={button} disabled={!!settle} data-tip={settle ?? bullets(`Rates come down ${formatPct(1 - SETTLE_CAP, 0)} for ${SETTLE_MONTHS} months`, 'No hearing')} onClick={() => act({ type: 'rateCase', id: x.id, answer: 'settle' })}>Come to Terms</button>
      <button className={button} disabled={!!fight} data-tip={fight ?? bullets(`${formatDollars(counselFee(game))} for counsel`, `${formatPct(1 - caseOdds(game, railroad), 0)} chance that you win`, `If you lose, rates come down ${formatPct(1 - LOSE_CAP, 0)} for ${LOSE_MONTHS} months`, 'Send nobody and it is heard without you, with worse odds')} onClick={() => act({ type: 'rateCase', id: x.id, answer: 'fight' })}>Send Counsel</button>
    </div>
  );
}

/** The new maximums of 1893. */
export function RevisionAnswers({ game, act, railroad, panel }: RoadProps) {
  if (!revisionOpen(game, railroad)) return null;
  const { row, button } = look(panel);
  return (
    <div className={row} role="group" aria-label="The new rates">
      <button className={button} data-tip={bullets(`Every rate goes up ${formatPct(RAISE, 0)}, over the usual tariff if need be`, 'The traders are writing to their members')} onClick={() => act({ type: 'reviseRates', railroad, raise: true })}>Raise to the Limit</button>
      <button className={button} data-tip={bullets('Nothing changes', 'Parliament thinks better of you', 'The commissioners remember it if you ever ask for more')} onClick={() => act({ type: 'reviseRates', railroad, raise: false })}>Leave Them</button>
    </div>
  );
}

/** What the commissioners hold a company to, and what it can ask of them, on its Traffic page. */
export function CommissionSection({ game, act, railroad, network }: RoadProps & { network: Network }) {
  const [pick, setPick] = useState('');
  if (!isInterest(game.scenarioId) || !sitting(game) || !network.railroads.get(railroad)?.segments.length) return null;
  const g = commissionOf(game);
  const mine = runs(game, railroad);
  const order = g.orders?.[railroad];
  const frozen = ratesFrozen(game) ? g.frozen?.[railroad] : undefined;
  const near = mine ? throughNeighbors(game, railroad) : [];
  const other = near.includes(pick) ? pick : near[0];
  const why = other ? throughProblem(game, railroad, other) : null;
  const x = caseFor(game, railroad);
  const rise = proofProblem(game, railroad);
  const costs = costsSince(game);
  const under = Object.keys(g.through ?? {}).filter((k) => k.split('|').includes(railroad)).map((k) => k.split('|').find((id) => id !== railroad)!);
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  return (
    <>
      <h3>Railway Commission<Help topic="commission" /></h3>
      {x && <p className="small">The traders of {network.cities.get(x.town)?.name} will be heard in {when(x.until)}.</p>}
      {mine && <CaseAnswers game={game} act={act} railroad={railroad} panel />}
      {mine && <RevisionAnswers game={game} act={act} railroad={railroad} panel />}
      {order && <p className="small">Held to {formatPct(order.cap, 0)} of the usual tariff until {when(order.until)}.</p>}
      {frozen !== undefined && (
        <div className="found-row">
          <span className="small" data-tip={bullets('No rate may go over what it was on December 31, 1892', costs > 0.005 ? `Prices have risen ${formatPct(costs, 0)} since` : 'Prices have not risen since')}>Rates may not pass {formatPct(frozen / standardRate(game, railroad), 0)} of the usual tariff.</span>
          {mine && <button className="secondary small" disabled={!!rise} data-tip={rise ?? bullets(`${formatDollars(proofFee(game))} for accountants and counsel`, `${formatPct(proofOdds(game, railroad), 0)} chance of ${formatPct(PROOF_STEP, 0)} more`, 'Better when prices have gone up')} onClick={() => act({ type: 'proveRates', railroad })}>Ask to Raise</button>}
        </div>
      )}
      {under.length > 0 && <p className="small" data-tip={`Traffic passes between them as if it were one line. An order runs ${THROUGH_YEARS} years`}>Through rates by order with the {under.map(name).join(' and the ')}.</p>}
      {other && (
        <div className="found-row">
          <select aria-label="Company to ask through rates of" value={other} onChange={(e) => setPick(e.target.value)}>{near.map((id) => <option key={id} value={id}>{name(id)}{orderedThrough(game, railroad, id) ? ', by order' : ''}</option>)}</select>
          <button className="secondary" disabled={!!why} data-tip={why ?? bullets(`${formatDollars(throughFee(game))} for counsel`, `${formatPct(throughOdds(game, railroad, other), 0)} chance`, 'More traffic comes to you over its line, and to it over yours', 'It will not forget')} onClick={() => act({ type: 'throughRates', railroad, other })}>Ask for Through Rates</button>
        </div>
      )}
      {!x && !order && frozen === undefined && !other && !under.length && !(mine && revisionOpen(game, railroad)) && <p className="quiet small">Nothing before it.</p>}
    </>
  );
}

// --- The block and the brake --------------------------------------------------

export function BrakeAnswers({ game, act, railroad, panel }: RoadProps) {
  const cost = brakeCost(game, railroad);
  if (!runs(game, railroad) || !(cost > 0) || brakesOf(game)?.works?.[railroad]) return null;
  const { row, button } = look(panel);
  const cash = brakeProblem(game, railroad);
  const loan = brakeProblem(game, railroad, true);
  return (
    <div className={row} role="group" aria-label="Fit the line">
      <button className={button} disabled={!!cash} data-tip={cash ?? bullets(`${formatDollars(cost)} from the treasury over ${BRAKE_MONTHS} months`, 'Far fewer collisions, and fewer wrecks')} onClick={() => act({ type: 'fitBrakes', railroad })}>Fit It for {formatDollarsCompact(cost)}</button>
      {brakeLaw(game) !== undefined && <button className={button} disabled={!!loan} data-tip={loan ?? bullets('Debentures at 5% for what the treasury cannot find', 'The Act allows it for this and nothing else')} onClick={() => act({ type: 'fitBrakes', railroad, debentures: true })}>Borrow for It</button>}
    </div>
  );
}

function BrakesDesk({ game, act, railroad }: RoadProps) {
  if (calendarNow(game) / 12 < BRAKES_FROM) return null;
  const share = fitted(game, railroad);
  const work = brakesOf(game)?.works?.[railroad];
  const law = brakeLaw(game);
  return (
    <>
      <h3>Block, Lock and Brake<Help topic="blockBrake" /></h3>
      <p className="small" data-tip={law !== undefined && share < 0.98 ? `After ${when(law)} the Board of Trade fines a company ${formatDollars(FINE_MILE)} a mile every six months` : undefined}>
        {share >= 0.995 ? 'Fitted from end to end.' : `${formatPct(share, 0)} fitted${work ? `, and done in ${when(work.due)}` : law !== undefined ? `. The law wants all of it by ${when(law)}` : ''}.`}
      </p>
      <BrakeAnswers game={game} act={act} railroad={railroad} panel />
    </>
  );
}

// --- The great works ----------------------------------------------------------

function PlanButtons({ game, act, railroad, id, panel }: RoadProps & { id: GreatWorkId }) {
  const { row, button } = look(panel);
  return (
    <div className={row} role="group" aria-label={GREAT_WORKS[id].title}>
      {greatPlans(game, id, railroad).map((p) => {
        const why = greatProblem(game, railroad, id, p.plan);
        return (
          <button key={p.plan} className={button} disabled={!!why} data-tip={why ?? bullets(p.months > 0 && `${formatDollars(p.cost)} over ${Math.round(p.months / 12)} years, from the treasury`, !!p.gain && p.gain > 500 && `About ${formatDollarsCompact(p.gain)} a year more in traffic`, ...p.points)} onClick={() => act({ type: 'greatWork', railroad, work: id, plan: p.plan })}>
            {p.label}{p.cost > 0 && ` ${formatDollarsCompact(p.cost)}`}
          </button>
        );
      })}
    </div>
  );
}

/** The engineers' drawings, in the popup. */
export function GreatAnswers({ game, act, railroad }: RoadProps) {
  const o = game.interest?.great?.offers?.filter((x) => x.road === railroad).at(-1);
  return o && greatPlans(game, o.id, railroad).length ? <PlanButtons game={game} act={act} railroad={railroad} id={o.id} /> : null;
}

function GreatWorksDesk({ game, act, railroad }: RoadProps) {
  const open = greatOpen(game, railroad);
  const going = greatUnderWay(game, railroad);
  if (!open.length && !going.length) return null;
  return (
    <>
      <h3>Great Works<Help topic="greatWorks" /></h3>
      {going.map((w) => (
        <div key={w.id} className="found-row">
          <span className="small" data-tip={`${formatDollars(w.spent)} of ${formatDollars(w.cost)}`}>{GREAT_WORKS[w.id].title}, {formatPct(w.spent / w.cost, 0)} done, to open in {when(w.due)}.</span>
          <button className="secondary small" data-tip="What has been spent is lost" onClick={() => act({ type: 'greatWork', railroad, work: w.id, plan: 'stop' })}>Give It Up</button>
        </div>
      ))}
      {open.map((id) => (
        <div key={id}>
          <p className="small">{GREAT_WORKS[id].title}</p>
          <PlanButtons game={game} act={act} railroad={railroad} id={id} panel />
        </div>
      ))}
    </>
  );
}

// --- Docks and coal -----------------------------------------------------------

/** The coal ports a company reaches, who has the docks there, and a dock of its own. */
function CoalDocksDesk({ network, game, act, railroad, onSelect }: RoadProps & { network: Network; onSelect: (s: Selection) => void }) {
  const [port, setPort] = useState('');
  const [size, setSize] = useState<number>(DOCK_SIZES[1]!.room);
  const ports = dockPorts(game, railroad);
  if (!ports.length) return null;
  const at = ports.includes(port) ? port : ports[0]!;
  const coast = coastOf(at)!;
  const docks = docksOn(game, coast).sort((a, b) => b.tons - a.tons);
  const work = game.interest?.docks?.works?.find((w) => w.road === railroad);
  const why = dockProblem(game, railroad, at, size);
  const cost = dockCost(game, size);
  const gain = dockGain(game, railroad, at, size);
  const town = (id: string) => network.cities.get(id)?.name ?? id;
  return (
    <>
      <h3>Coal Docks<Help topic="coalDocks" /></h3>
      <table className="accounts report-table">
        <thead><tr><th>{coast.name}</th><th>Owner</th><th className="num" data-tip="Coal shipped in a year, and what the dock has room for">Tons</th><th className="num" data-tip="What the dock leaves its owner in a year">Leaves</th></tr></thead>
        <tbody>
          {docks.map((d) => (
            <tr key={d.key}>
              <td><button type="button" className="link" data-tip={town(d.port)} onClick={() => onSelect({ kind: 'city', id: d.port })}>{d.name}</button></td>
              <td>{d.road ? <button type="button" className="link" onClick={() => onSelect({ kind: 'railroad', id: d.road! })}>{d.owner}</button> : d.owner}</td>
              <td className="num">{million(d.tons)} / {million(d.room)}</td>
              <td className="num">{formatDollarsCompact(d.dues)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {work ? <p className="small">Building at {town(work.port)}, {formatPct(work.spent / work.cost, 0)} done, to open in {when(work.due)}.</p> : (
        <div className="found-row">
          <select aria-label="Port for the dock" value={at} onChange={(e) => setPort(e.target.value)}>{ports.map((p) => <option key={p} value={p}>{town(p)}</option>)}</select>
          <select aria-label="Size of the dock" value={size} onChange={(e) => setSize(Number(e.target.value))}>{DOCK_SIZES.map((s) => <option key={s.room} value={s.room}>{s.room}M tons a year</option>)}</select>
          <button className="secondary" disabled={!!why} data-tip={why ?? bullets(`${formatDollars(cost)} from the treasury over ${DOCK_MONTHS / 12} years`, `About ${formatDollarsCompact(gain)} a year in dues at today's trade`, 'It draws coal to the port, and to every line that goes there', 'The company worst hurt by it will cut its rates')} onClick={() => act({ type: 'coalDock', railroad, port: at, room: size })}>Build for {formatDollarsCompact(cost)}</button>
        </div>
      )}
    </>
  );
}

/** What a company of yours can build and fit, under its property. */
export function WorksDesks(p: RoadProps & { network: Network; onSelect: (s: Selection) => void }) {
  if (!isInterest(p.game.scenarioId) || !runs(p.game, p.railroad)) return null;
  return <><GreatWorksDesk {...p} /><CoalDocksDesk {...p} /><BrakesDesk {...p} /></>;
}

// --- The races to the North ---------------------------------------------------

const MOVES: { move: RaceMove; label: string }[] = [{ move: 'race', label: 'Race' }, { move: 'keep', label: 'Keep to Time' }, { move: 'terms', label: 'Propose Terms' }];

export function RaceAnswers({ game, act, railroad, panel }: Props & { railroad?: string; panel?: boolean }) {
  const [sum, setSum] = useState<number>(BETS[0]);
  if (!raceOn(game)) return null;
  const { row, button } = look(panel);
  if (railroad) {
    const side = coastSide(railroad);
    if (!runs(game, railroad) || !side || raceProblem(game, railroad, 'keep')) return null;
    const odds = side === 'east' ? eastOdds(game) : 1 - eastOdds(game);
    const tips: Record<RaceMove, string> = {
      race: bullets(`${formatDollars(raceCost(game))} in engines, coal and empty road`, `The ${COAST_NAME[side]} has ${formatPct(odds, 0)} now, and more with you in it`, `The winner has more passengers for ${FAME_MONTHS} months`, 'A train may come off, less often with the block and the brake'),
      keep: bullets('Costs nothing', 'Your side is likelier to lose', 'Nobody is hurt'),
      terms: bullets(`${formatPct(TERMS, 0)} chance that they agree`, 'Then nobody wins and nobody loses', 'If they do not, it goes on without your engines'),
    };
    return (
      <div className={row} role="group" aria-label="The race">
        {MOVES.map(({ move, label }) => {
          const why = raceProblem(game, railroad, move);
          return <button key={move} className={button} disabled={!!why} data-tip={why ?? tips[move]} onClick={() => act({ type: 'raceMove', railroad, move })}>{label}</button>;
        })}
      </div>
    );
  }
  const g = game.interest!.race!;
  if (g.bet) return <p className="small">You have {formatDollars(g.bet.sum)} on the {COAST_NAME[g.bet.side]}.</p>;
  const why = betProblem(game, sum);
  return (
    <div className={row} role="group" aria-label="A bet on the race">
      <select aria-label="How much" value={sum} onChange={(e) => setSum(Number(e.target.value))}>{BETS.map((b) => <option key={b} value={b}>{formatDollars(b)}</option>)}</select>
      {(['east', 'west'] as const).map((side) => (
        <button key={side} className={button} disabled={!!why} data-tip={why ?? bullets(`${formatPct(side === 'east' ? eastOdds(game) : 1 - eastOdds(game), 0)} chance, as the club sees it`, `Wins you ${formatDollars(betPays(game, side, sum))}`)} onClick={() => act({ type: 'raceBet', side, sum })}>On the {COAST_NAME[side]}</button>
      ))}
    </div>
  );
}

/** The race, on the Traffic page of a company of yours that has not had its orders. */
export function RaceSection({ game, act, railroad }: RoadProps) {
  const r = isInterest(game.scenarioId) ? raceOn(game) : undefined;
  if (!r || !runs(game, railroad) || !coastSide(railroad)) return null;
  const move = game.interest?.race?.moves?.[railroad];
  return (
    <>
      <h3>The Race to {r.to}<Help topic="raceNorth" /></h3>
      {move ? <p className="small">{move === 'race' ? 'Racing.' : 'Keeping to time.'}</p> : <RaceAnswers game={game} act={act} railroad={railroad} panel />}
    </>
  );
}

// --- Barings ------------------------------------------------------------------

export function GuaranteeAnswers({ game, act, panel }: Props & { panel?: boolean }) {
  if (!guaranteeOpen(game)) return null;
  const { row, button } = look(panel);
  return (
    <div className={row} role="group" aria-label="The guarantee">
      {PLEDGES.map((sum) => {
        const why = guaranteeProblem(game, sum);
        return <button key={sum} className={button} disabled={!!why} data-tip={why ?? bullets('You pay nothing unless Barings cannot', 'Your banker lends you that much less until it is wound up', `He asks ${formatPct(SIGNED_RATE, 0)} a year less for good`, 'The City thinks better of you')} onClick={() => act({ type: 'guarantee', sum })}>Sign for {formatDollarsCompact(sum)}</button>;
      })}
      <button className={button} data-tip="It will be remembered a little" onClick={() => act({ type: 'guarantee', sum: 0 })}>Decline</button>
    </div>
  );
}

/** Your name on the Bank's paper, beside your banker's loan. */
export function GuaranteeDesk({ game, act }: Props) {
  const sum = pledgedToBank(game);
  if (!guaranteeOpen(game) && !sum) return null;
  return (
    <>
      <h3>Barings<Help topic="barings" /></h3>
      {sum > 0 ? <p className="small" data-tip="Taken off what your banker will lend you until the house is wound up">You stand for {formatDollars(sum)}.</p> : <GuaranteeAnswers game={game} act={act} panel />}
    </>
  );
}
