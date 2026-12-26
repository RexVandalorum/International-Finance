import { useState } from 'react';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { lineBill, lineOffers, linesInHand, LINES_TO, purse, RETAINED, PATIENCE, takeLineProblem } from '../../sim/rail/contractLines';
import { PLAYER } from '../../sim/rail/control';
import { calendarNow } from '../../sim/rail/datedHistory';
import { isInterest } from '../../sim/rail/era';
import {
  ADVANCE_PART, ADVANCE_RATE, ADVANCE_STEP, advanceOut, advanceProblem, advanceRoom, advanceSecurity, FUNDED, FUNDED_RATE, fundLloydsProblem, housesOpen, LLOYDS_FROM, LLOYDS_RATE, LLOYDS_STEP, lloydsOut, lloydsPrice, lloydsProblem, lloydsRoom, redeemLloydsProblem,
} from '../../sim/rail/financeHouses';
import { MONTH_NAMES, PAR, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';

// What the contractors and the finance companies did between them, on the
// desks where it is done: lines your construction company builds for other
// companies, Lloyd's bonds, and advances on shares. Railway Interest only.

interface Props { game: RailGameState; act: (a: RailAction) => void }

const when = (at: number) => `${MONTH_NAMES[at % 12]} ${Math.floor(at / 12)}`;
const steps = (room: number, least: number) => [...new Set([least, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000].filter((n) => n >= least && n < room).concat(room))].filter((n) => n >= least);

/** Lines your construction company is building for shares, and the boards that would like it to build more. */
export function LinesDesk({ game, act }: Props) {
  const { network } = worldOf(game);
  const road = (id: string) => network.railroads.get(id)?.short ?? id;
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const mine = linesInHand(game);
  const offers = lineOffers(game);
  const now = calendarNow(game);
  const bills = mine.reduce((t, l) => t + lineBill(game, l), 0);
  return (
    <div className="shell-block lines-desk">
      <h3>Lines in Hand<Help topic="contractLines" /></h3>
      {mine.length === 0 ? <p className="quiet small">None.</p> : (
        <>
          <table className="accounts">
            <thead><tr><th>Line</th><th className="num" data-tip="Paid to the gangs, of what the whole line will cost">Built</th><th className="num" data-tip="Wages and iron this month">A month</th><th className="num" data-tip={bullets('Shares you have had, of all you will have', `${formatPct(RETAINED, 0)} are kept back until the trains run`)}>Shares</th><th className="num">Opens</th></tr></thead>
            <tbody>
              {mine.map((l) => (
                <tr key={l.key}>
                  <td data-tip={`${formatDollars(l.spent)} of ${formatDollars(l.cost)}`}>{road(l.railroad)}, {city(l.from)} to {city(l.to)}{l.missed > 0 && <span className="down" data-tip={`The men go home after ${PATIENCE} months without pay`}> · {l.missed} {l.missed === 1 ? 'month' : 'months'} unpaid</span>}</td>
                  <td className="num">{formatPct(l.spent / l.cost, 0)}</td>
                  <td className="num">{formatDollarsCompact(lineBill(game, l))}</td>
                  <td className="num">{l.paid.toLocaleString('en-US')} / {l.shares.toLocaleString('en-US')}</td>
                  <td className="num">{when(l.due)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={`small ${bills * PATIENCE > purse(game) ? 'down' : 'quiet'}`} data-tip={bullets('The company\'s treasury pays first, then your own cash', `After ${PATIENCE} months without pay the men go home and the line is lost`)}>{formatDollars(bills)} a month, from {formatDollars(purse(game))} between the company and you.</p>
        </>
      )}
      <h3 data-tip="Boards with an Act and no money. They pay in new shares at their face, and you find the cash">Boards Looking for a Contractor</h3>
      {offers.length === 0 ? <p className="quiet small">{now >= LINES_TO ? 'Nobody builds for shares now.' : 'None this month.'}</p> : (
        <table className="accounts">
          <thead><tr><th>Line</th><th className="num" data-tip="What you would pay the men, all told">Cost</th><th className="num" data-tip="What the shares would fetch at today's price. A big sale brings less">Worth</th><th className="num">Opens</th><th /></tr></thead>
          <tbody>
            {offers.map((o) => {
              const why = takeLineProblem(game, o.key);
              return (
                <tr key={o.key}>
                  <td data-tip={bullets(`${o.miles} miles`, `${o.shares.toLocaleString('en-US')} new shares of £${PAR}`, `The company has ${game.companies[o.railroad]!.shares.toLocaleString('en-US')} now`)}>{road(o.railroad)}, {city(o.from)} to {city(o.to)}</td>
                  <td className="num" data-tip={`About ${formatDollars(o.cost / o.months)} a month`}>{formatDollarsCompact(o.cost)}</td>
                  <td className="num">{formatDollarsCompact(o.worth)}</td>
                  <td className="num" data-tip={when(now + o.months)}>{o.months} mo</td>
                  <td className="num"><button className="secondary small" disabled={!!why || game.finished} data-tip={why ?? bullets('The gangs are paid every month', 'The shares go to your construction company')} onClick={() => act({ type: 'takeLine', key: o.key })}>Take</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** After the crash the holders want their money: give them debentures, or pay. */
export function LloydsAnswers({ game, act, railroad, panel }: Props & { railroad: string; panel?: boolean }) {
  const out = lloydsOut(game, railroad);
  if (out <= 0) return null;
  const fund = fundLloydsProblem(game, railroad);
  const pay = redeemLloydsProblem(game, railroad);
  const button = panel ? 'secondary' : 'bevel';
  return (
    <div className={panel ? 'control-actions' : 'defect-bids'} role="group" aria-label="Lloyd's bonds">
      <button className={button} disabled={!!fund} data-tip={fund ?? bullets(`${formatDollars(out * FUNDED)} in debentures at ${formatPct(FUNDED_RATE)}`, 'Nothing more to find this year')} onClick={() => act({ type: 'lloyds', railroad, move: 'fund' })}>Give them debentures</button>
      <button className={button} disabled={!!pay} data-tip={pay ?? 'Out of the treasury, and an end of it'} onClick={() => act({ type: 'lloyds', railroad, move: 'redeem' })}>Pay {formatDollars(out)}</button>
    </div>
  );
}

/** Lloyd's bonds, on the finances of a company you run. */
export function LloydsDesk({ game, act, railroad }: Props & { railroad: string }) {
  const [pick, setPick] = useState(0);
  const now = calendarNow(game);
  const c = game.companies[railroad];
  const out = lloydsOut(game, railroad);
  if (!isInterest(game.scenarioId) || c?.controller !== PLAYER || (now < LLOYDS_FROM && !out)) return null;
  const room = lloydsRoom(game, railroad);
  const why0 = lloydsProblem(game, railroad, LLOYDS_STEP);
  if (why0 && !out) return null;
  const sizes = steps(room, LLOYDS_STEP);
  const amount = sizes.includes(pick) ? pick : sizes.at(-1) ?? 0;
  return (
    <>
      <h3 data-tip={bullets('The company admits it owes money for work done, and sells the admission', 'Outside the limit on its debentures', 'The holders want it all back at once if money fails')}>Lloyd's Bonds<Help topic="lloyds" /></h3>
      {out > 0 && <p className="small">{formatDollars(out)} out, at {formatPct(LLOYDS_RATE, 0)}.</p>}
      {!why0 && (
        <div className="found-row">
          <select value={amount} aria-label="Lloyd's bonds to sell" onChange={(e) => setPick(Number(e.target.value))}>{sizes.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}</select>
          <button className="secondary" data-tip={bullets(`${formatDollars(amount * lloydsPrice(game))} to the treasury now`, `${formatDollars((amount * LLOYDS_RATE) / 12)} a month in interest`)} onClick={() => act({ type: 'lloyds', railroad, move: 'sell', amount })}>Sell at {Math.round(lloydsPrice(game) * 100)}</button>
        </div>
      )}
      {out > 0 && <LloydsAnswers game={game} act={act} railroad={railroad} panel />}
    </>
  );
}

/** Pay the liquidator, in the popup and on your banker's page. */
function Repay({ game, act, button }: Props & { button: string }) {
  const owed = advanceOut(game);
  const most = Math.min(owed, Math.floor(game.cash));
  return <button className={button} disabled={most <= 0} data-tip={most <= 0 ? 'You have no cash.' : most < owed ? `All the cash you have, of the ${formatDollars(owed)} you owe` : 'The whole of it'} onClick={() => act({ type: 'advance', move: 'repay', amount: most })}>Pay back {formatDollars(Math.max(0, most))}</button>;
}

export function AdvanceAnswer({ game, act }: Props) {
  if (advanceOut(game) <= 0) return null;
  return <div className="defect-bids" role="group" aria-label="The advance"><Repay game={game} act={act} button="bevel" /></div>;
}

/** An advance on your shares, beside your banker's loan. */
export function AdvanceDesk({ game, act }: Props) {
  const [pick, setPick] = useState(0);
  const owed = advanceOut(game);
  if (!isInterest(game.scenarioId) || (!housesOpen(game) && owed <= 0)) return null;
  const room = advanceRoom(game);
  const sizes = steps(room, ADVANCE_STEP);
  const amount = sizes.includes(pick) ? pick : sizes.at(-1) ?? 0;
  const why = advanceProblem(game, amount);
  const due = game.interest?.advanceDue;
  return (
    <section className="panel loan-desk">
      <h2>A Finance Company<Help topic="financeCompanies" /></h2>
      <dl className="facts">
        <div data-tip={bullets('Your shares, less your broker\'s loan', 'The shares your construction company was paid in, which no banker will look at')}><dt>Shares it will count</dt><dd>{formatDollars(advanceSecurity(game))}</dd></div>
        <div><dt>You owe it</dt><dd className={due !== undefined ? 'down' : ''}>{formatDollars(owed)}{owed > 0 ? `, costing ${formatDollars((owed * ADVANCE_RATE) / 12)} a month` : ''}</dd></div>
        {due !== undefined && <div><dt>To be paid by</dt><dd className="down">{when(due)}</dd></div>}
      </dl>
      <div className="pool-actions">
        {housesOpen(game) && sizes.length > 0 && <select value={amount} aria-label="How much to borrow" onChange={(e) => setPick(Number(e.target.value))}>{sizes.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}</select>}
        {housesOpen(game) && <button className="secondary" disabled={!!why} data-tip={why ?? bullets(`Up to ${formatPct(ADVANCE_PART, 0)} of what the shares are worth, counting what your banker has lent`, 'It can want the whole of it back at once')} onClick={() => act({ type: 'advance', move: 'take', amount })}>Borrow at {formatPct(ADVANCE_RATE, 0)}</button>}
        {owed > 0 && <Repay game={game} act={act} button="secondary" />}
      </div>
    </section>
  );
}
