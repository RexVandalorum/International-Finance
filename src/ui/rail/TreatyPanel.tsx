import { useState } from 'react';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import type { Selection } from './selection';
import { formatDollars, formatPct } from '../format';
import { PLAYER } from '../../sim/rail/control';
import { calendarNow } from '../../sim/rail/datedHistory';
import { isInterest } from '../../sim/rail/era';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import {
  askAnswerProblem, billFee, billOdds, BILL_MONTHS, clearingFee, clearingProblem, endPowerProblem, inClearing, POWER_YEARS, powerOwners, powerProblem, powersOf, powerTerms, powerWays, TOLL_ACT, type Power,
} from '../../sim/rail/runningPowers';
import {
  ARBITER_MONTHS, arbiterFee, awardOn, BREAK_NOTORIETY, NOTICE_MONTHS, OVER_PAID, shutChoices, SHUT_NOTORIETY, SLIGHT_MONTHS, treatiesOf, treatiesWith, treatyMoveProblem, treatyOffer, treatyPartners, treatyProblem, TREATY_YEARS, type Treaty, type TreatyMove,
} from '../../sim/rail/treaties';

// What a company has agreed with its neighbors: the treaties that divide the
// traffic, the running powers it has over other lines and they over its own,
// and the Clearing House. Shown only in the Railway Interest.

interface Props { network: Network; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void }

const title = (t: string) => t.replace(/^t/, 'T');
const when = (at: number) => `${MONTH_NAMES[at % 12]} ${Math.floor(at / 12)}`;

/** One treaty: each member's part, what it carried, and how the month was settled. */
function TreatyCard({ network, game, act, onSelect, treaty, only }: Props & { treaty: Treaty; only?: string }) {
  const [sure, setSure] = useState('');
  const yours = (id: string) => game.companies[id]?.controller === PLAYER;
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const all = Object.values(treaty.last).reduce((s, l) => s + l.carried, 0);
  const asked = Object.keys(treaty.asked ?? {}).filter((id) => yours(id) && (!only || only === id));
  const mine = treaty.members.filter((id) => yours(id) && (!only || only === id));
  const inIt = treaty.members.some(yours);
  const fair = awardOn(treaty);
  const move = (id: string, what: TreatyMove, label: string, tip: string, cls = 'secondary') => {
    const why = treatyMoveProblem(game, id, treaty.id, what);
    const ask = what === 'break' && sure !== id;
    return <button className={cls} disabled={!!why || game.finished} data-tip={why ?? tip} onClick={() => (ask ? setSure(id) : act({ type: 'treaty', railroad: id, treaty: treaty.id, move: what }))}>{what === 'break' && !ask ? 'Break it now' : label}</button>;
  };
  return (
    <div className="pool-card">
      <p className="small" data-tip={bullets(`Signed in ${when(treaty.since)}`, `A member that carries over its part pays in ${formatPct(OVER_PAID, 0)} of the excess`, 'Members do not cut rates against one another', treaty.award !== undefined && `The arbitrator reports in ${when(treaty.award)}`)}>
        <strong>{title(treaty.name)}</strong>, to {when(treaty.until)}
        {treaty.shut && inIt ? <span className="quiet" data-tip={bullets(`No member hands traffic to the ${name(treaty.shut)} or takes any from it`, 'If it gets into the papers the clause is dropped', `Notoriety +${SHUT_NOTORIETY}`)}>, against the {name(treaty.shut)}</span> : null}
      </p>
      <table className="pool-books small">
        <thead><tr>
          <th scope="col">Company</th>
          <th scope="col" className="num" data-tip="Its part of the traffic the members compete for">Part</th>
          <th scope="col" className="num" data-tip="Its part of that traffic last month">Carried</th>
          <th scope="col" className="num" data-tip="Last month's settlement. A minus sign is money paid in">Settled</th>
        </tr></thead>
        <tbody>
          {[...treaty.members].sort((a, b) => Number(yours(b)) - Number(yours(a)) || (treaty.parts[b] ?? 0) - (treaty.parts[a] ?? 0)).map((id) => {
            const l = treaty.last[id];
            return (
              <tr key={id} className={yours(id) ? 'you' : ''}>
                <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{name(id)}</button></td>
                <td className="num">{formatPct(treaty.parts[id] ?? 0)}</td>
                <td className="num">{l && all > 0 ? formatPct(l.carried / all) : '–'}</td>
                <td className="num">{l ? formatDollars(l.paid) : '–'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {asked.map((id) => (
        <div key={id} className="pool-actions">
          {move(id, 'join', `Sign for the ${name(id)}`, bullets('Its part is what it carries now', 'Its rates go back to the tariff, and the members stop cutting against it'))}
          {move(id, 'refuse', 'Refuse', 'Stay free to cut rates, and be cut against')}
        </div>
      ))}
      {mine.map((id) => (
        <div key={id} className="pool-actions">
          {move(id, 'arbitrate', 'Arbitrate', bullets(`${formatDollars(arbiterFee(game))} for the arbitrator, who takes ${ARBITER_MONTHS} months`, 'He goes by what each has carried', `On the traffic so far your part would be about ${formatPct(fair[id] ?? 0, 0)}`))}
          {treaty.leaving?.[id] !== undefined
            ? <span className="small quiet">Leaves in {when(treaty.leaving[id]!)}</span>
            : move(id, 'notice', 'Give notice', `Leave in ${NOTICE_MONTHS} months, with no hard feelings`)}
          {move(id, 'break', 'Break it', bullets('Free at once', 'The others cut their rates against you', `They sign nothing with you for ${SLIGHT_MONTHS / 12} years`, `Notoriety +${BREAK_NOTORIETY}`), 'secondary danger')}
        </div>
      ))}
    </div>
  );
}

/** Sign with a company that competes for the same traffic. */
function NewTreaty({ network, game, act, railroad }: Props & { railroad: string }) {
  const partners = treatyPartners(game, railroad).filter((id) => !treatiesWith(game, railroad).some((t) => t.members.includes(id)));
  const [pick, setPick] = useState('');
  const [years, setYears] = useState<number>(TREATY_YEARS[0]);
  const [shutPick, setShut] = useState('');
  const [want, setWant] = useState<number | null>(null);
  if (!partners.length) return null;
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const other = partners.includes(pick) ? pick : partners[0]!;
  const choices = shutChoices(game, railroad, other);
  const shut = choices.includes(shutPick) ? shutPick : undefined;
  const offer = treatyOffer(game, railroad, other, shut);
  const most = Math.round(offer.most * 100);
  const share = Math.min(want ?? most, most);
  const why = treatyProblem(game, railroad, other, share / 100, years, shut);
  return (
    <details className="idle-acts">
      <summary data-tip="An agreement to divide the traffic both lines could carry">Propose a treaty</summary>
      <label className="desk-row"><span>With</span>
        <select value={other} onChange={(e) => { setPick(e.target.value); setWant(null); }}>{partners.map((id) => <option key={id} value={id}>{name(id)}</option>)}</select>
      </label>
      <label className="desk-row"><span data-tip={bullets(`You carry ${formatPct(offer.yours, 0)} of it now`, `They will let you have ${most}% at the most`)}>Your part</span>
        <span className="treaty-part"><input type="range" min={5} max={Math.max(5, most)} value={share} aria-label="Your part of the traffic" onChange={(e) => setWant(Number(e.target.value))} /> {share}%</span>
      </label>
      <label className="desk-row"><span>For</span>
        <select value={years} onChange={(e) => setYears(Number(e.target.value))}>{TREATY_YEARS.map((y) => <option key={y} value={y}>{y} years</option>)}</select>
      </label>
      {choices.length > 0 && (
        <label className="desk-row"><span data-tip={bullets('Neither of you hands traffic to it or takes any from it', 'They want a little more of the traffic for it', 'A scandal if it gets out')}>Shut out</span>
          <select value={shut ?? ''} onChange={(e) => { setShut(e.target.value); setWant(null); }}><option value="">Nobody</option>{choices.map((id) => <option key={id} value={id}>{name(id)}</option>)}</select>
        </label>
      )}
      <div className="pool-actions">
        <button className="secondary" disabled={!!why} data-tip={why ?? bullets('Both charge the full tariff and stop cutting', `Whoever carries over its part pays in ${formatPct(OVER_PAID, 0)} of the excess`)} onClick={() => act({ type: 'signTreaty', railroad, other, share: share / 100, years, ...(shut ? { shut } : {}) })}>Sign</button>
      </div>
    </details>
  );
}

/** Ask to run trains over another company's line. */
function NewPowers({ network, game, act, railroad }: Props & { railroad: string }) {
  const owners = powerOwners(game, railroad).filter((id) => powerWays(game, railroad, id).length);
  const [pick, setPick] = useState('');
  const [toPick, setTo] = useState('');
  if (!owners.length) return null;
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const over = owners.includes(pick) ? pick : owners[0]!;
  const ways = powerWays(game, railroad, over);
  const way = ways.find((w) => w.to === toPick) ?? ways[0]!;
  const terms = powerTerms(game, railroad, over, way.from, way.to);
  if (!terms) return null;
  const agree = powerProblem(game, railroad, over, way.from, way.to, 'agree');
  const bill = powerProblem(game, railroad, over, way.from, way.to, 'act');
  const go = (how: 'agree' | 'act') => act({ type: 'seekPower', railroad, over, from: way.from, to: way.to, how });
  return (
    <details className="idle-acts">
      <summary data-tip="Reach a town over another company's rails, for a part of what your trains earn there">Seek running powers</summary>
      <label className="desk-row"><span>Over the</span>
        <select value={over} onChange={(e) => { setPick(e.target.value); setTo(''); }}>{owners.map((id) => <option key={id} value={id}>{name(id)}</option>)}</select>
      </label>
      <label className="desk-row"><span>To reach</span>
        <select value={way.to} onChange={(e) => setTo(e.target.value)}>{ways.map((w) => <option key={w.to} value={w.to}>{city(w.to)}, {Math.round(w.miles)} miles from {city(w.from)}</option>)}</select>
      </label>
      <div className="pool-actions">
        <button className="secondary" disabled={!!agree} data-tip={agree ?? bullets(`${formatPct(terms.toll, 0)} of what your trains earn on the way`, terms.least > 0 && `${formatDollars(terms.least)} a year at the least`, `For ${POWER_YEARS} years, and more to pay each time it is renewed`)} onClick={() => go('agree')}>Agree at {formatPct(terms.toll, 0)}</button>
        <button className="secondary" disabled={!!bill} data-tip={bill ?? bullets(`${formatDollars(billFee(game))} in fees, and ${BILL_MONTHS} months`, `${formatPct(billOdds(game, railroad), 0)} chance`, `${formatPct(TOLL_ACT, 0)} of what your trains earn on the way, for good`, 'The owner cuts its rates and holds it against you')} onClick={() => go('act')}>Go to Parliament, {formatPct(billOdds(game, railroad), 0)}</button>
      </div>
    </details>
  );
}

/** Another company asks to run over a line of yours. Shown in the popup and on the line's page until it is answered. */
export function PowerAnswers({ game, act, railroad, panel }: { game: RailGameState; act: (a: RailAction) => void; railroad: string; panel?: boolean }) {
  const a = game.interest?.asks?.find((x) => x.over === railroad);
  if (!a || askAnswerProblem(game, a.id)) return null;
  const button = panel ? 'secondary' : 'bevel';
  return (
    <div className={panel ? 'control-actions' : 'defect-bids'} role="group" aria-label="Answer the company">
      <button className={button} data-tip={bullets(`You take ${formatPct(a.toll, 0)} of what its trains earn on your line`, `For ${POWER_YEARS} years`, 'It competes with you there')} onClick={() => act({ type: 'answerPower', id: a.id, yes: true })}>Let them in</button>
      <button className={button} data-tip="It may go to Parliament for the powers all the same" onClick={() => act({ type: 'answerPower', id: a.id, yes: false })}>Refuse</button>
    </div>
  );
}

/** A company's treaties, running powers and place in the Clearing House, on its Traffic page. */
export function NeighborsSection(p: Props & { railroad: string }) {
  const { network, game, act, onSelect, railroad } = p;
  if (!isInterest(game.scenarioId) || !network.railroads.get(railroad)?.segments.length) return null;
  const mine = game.companies[railroad]?.controller === PLAYER;
  const name = (id: string) => <button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{network.railroads.get(id)?.short ?? id}</button>;
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const treaties = treatiesOf(game).filter((t) => t.members.includes(railroad) || t.asked?.[railroad] !== undefined);
  const powers = powersOf(game).filter((x) => x.road === railroad || x.over === railroad);
  const bills = (game.interest?.bills ?? []).filter((b) => b.road === railroad || b.over === railroad);
  const ask = game.interest?.asks?.find((a) => a.over === railroad);
  const member = inClearing(game, railroad);
  const join = clearingProblem(game, railroad);
  const row = (x: Power) => {
    const why = endPowerProblem(game, x.id);
    const paid = (x.paid ?? []).reduce((s, n) => s + n, 0);
    return (
      <li key={x.id} data-tip={bullets(`${formatPct(x.toll, 0)} of what the trains earn on the way goes to the owner`, !!x.least && `${formatDollars(x.least)} a year at the least`, x.act ? 'By Act of Parliament' : x.until !== undefined && `Until ${when(x.until)}`, paid > 0 && `${formatDollars(paid)} paid in the last ${x.paid!.length} months`)}>
        {x.road === railroad ? <>Runs to {city(x.to)} over the {name(x.over)}</> : <>The {name(x.road)} runs to {city(x.to)} over this line</>}<span className="quiet">, from {city(x.from)}, {formatPct(x.toll, 0)}</span>{' '}
        {mine && (x.road === railroad || !x.act) && <button className="link small" disabled={!!why} data-tip={why ?? (x.road === railroad ? 'Your trains stop at your own line again' : 'It cuts its rates, and may go to Parliament')} onClick={() => act({ type: 'endPower', id: x.id })}>{x.road === railroad ? 'Give up' : 'Turn off'}</button>}
      </li>
    );
  };
  const seeks = mine ? <NewPowers {...p} /> : null;
  return (
    <>
      <h3>Treaties<Help topic="treaties" /></h3>
      {treaties.map((t) => <TreatyCard key={t.id} {...p} treaty={t} only={railroad} />)}
      {!treaties.length && <p className="quiet small">None.</p>}
      {mine && <NewTreaty {...p} />}
      <h3>Running Powers<Help topic="runningPowers" /></h3>
      {ask && mine && (
        <>
          <p className="small">The {name(ask.road)} asks to run from {city(ask.from)} to {city(ask.to)}, for {formatPct(ask.toll, 0)}.</p>
          <PowerAnswers game={game} act={act} railroad={railroad} panel />
        </>
      )}
      {powers.length || bills.length ? (
        <ul className="plain small">
          {powers.map(row)}
          {bills.map((b) => <li key={b.id}>Bill for powers to {city(b.to)} over the {name(b.over)}<span className="quiet">, vote in {when(b.until)}</span></li>)}
        </ul>
      ) : <p className="quiet small">None.</p>}
      {seeks}
      <p className="small clearing-line" data-tip={bullets('Members send wagons and passengers through over one another\'s lines without a change', 'More through traffic comes to them', `Joining costs ${formatDollars(clearingFee(game))}`)}>
        {member ? 'In the Railway Clearing House.' : 'Not in the Railway Clearing House.'}{' '}
        {!member && mine && <button className="link small" disabled={!!join} data-tip={join ?? undefined} onClick={() => act({ type: 'clearing', railroad })}>Join for {formatDollars(clearingFee(game))}</button>}
      </p>
    </>
  );
}

/** Every treaty in force, in the Politics drawer, yours first. */
export function TreatiesPanel(p: Props) {
  const { game } = p;
  const list = treatiesOf(game);
  if (!list.length) return null;
  const yours = (id: string) => game.companies[id]?.controller === PLAYER;
  const mine = (t: Treaty) => t.members.some(yours) || Object.keys(t.asked ?? {}).some(yours);
  const now = calendarNow(game);
  return (
    <section className="panel pools" aria-labelledby="treaties-title">
      <h2 id="treaties-title">Treaties<Help topic="treaties" /></h2>
      {[...list].sort((a, b) => Number(mine(b)) - Number(mine(a)) || a.until - b.until).filter((t) => t.until > now).map((t) => <TreatyCard key={t.id} {...p} treaty={t} />)}
    </section>
  );
}
