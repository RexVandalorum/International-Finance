import { Tile } from './FinanceTab';
import { Help } from './Icons';
import { formatDollars, formatPct } from '../format';
import { coalRamp, coalRateProblem, haulsAtPfennig, COAL_CUT, COAL_MONTHS, COAL_TONNAGE } from '../../sim/rail/coalRate';
import { CROWN, PLAYER } from '../../sim/rail/control';
import {
  crownAskProblem, crownBacks, crownPrice, crownSelling, crownShares, GUARANTEE_RATE, guaranteeShares, PATIENCE_YEARS, returnPrice, type CrownAsk,
} from '../../sim/rail/crownStock';
import { isGermany, isJapan } from '../../sim/rail/era';
import { GRADE_WORDS, gradeOf, TRACK_SUBSIDY, WARS, warOf, warOrder, warOrderProblem, warScore, warSegments, type WarOrder } from '../../sim/rail/germanWars';
import { aidOnOffer, aidProblem, DIVIDEND_AID, MILE_AID } from '../../sim/rail/japan';
import { PAR, type RailAction, type RailGameState } from '../../sim/rail/railGame';

// What the King of Prussia has to do with a railroad: his shares, his promise
// of three and a half per cent, his officials in the president's office, and
// his General Staff with a watch in its hand. Shown only where it applies.

interface Props { game: RailGameState; railroad: string; act: (a: RailAction) => void }

export function CrownStake({ game, railroad, act }: Props) {
  const c = game.companies[railroad];
  if (!isGermany(game.scenarioId) || !c || c.crown) return null;
  const mine = c.controller === PLAYER;
  const held = crownShares(game, railroad);
  const g = game.germany?.guarantees[railroad];
  if (!held && !g && !c.managed && !mine) return null;
  const tax = game.germany?.taxed[railroad];
  const ask = (what: CrownAsk, label: string, tip: string) => {
    const why = crownAskProblem(game, railroad, what);
    return <button key={what} className="secondary" disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'askCrown', railroad, ask: what })}>{label}</button>;
  };
  const newShares = guaranteeShares(game, railroad);
  const buttons = [
    mine && !c.guaranteed && ask('guarantee', 'Ask for a guarantee', newShares > 0
      ? `The Crown takes ${newShares.toLocaleString('en-US')} new shares at par, ${formatDollars((newShares * PAR) / (c.split ?? 1))} for the treasury, and makes a poor dividend up to ${formatPct(GUARANTEE_RATE, 1)}. Its shares vote.`
      : `The Crown makes a poor dividend up to ${formatPct(GUARANTEE_RATE, 1)}.`),
    held > 0 && !c.managed && ask('shares', `Buy the Crown out for ${formatDollars(held * crownPrice(game, railroad))}`, `${held.toLocaleString('en-US')} shares at ${formatDollars(crownPrice(game, railroad))}. ${crownSelling(game) ? 'The King needs money just now, and asks little over the market.' : 'The King is in no hurry to sell, and asks a good price.'} The guarantee ends with it.`),
    c.managed && (game.holdings[railroad] ?? 0) > 0 && ask('management', 'Ask for the management back', `You pay back the ${formatDollars(returnPrice(game, railroad))} the Crown has laid out, and take the chair`),
  ].filter(Boolean);
  return (
    <>
      <h3>The Crown<Help topic="crown" /></h3>
      <dl className="fin-tiles">
        <Tile label="Crown's shares" value={held > 0 ? formatPct(held / c.shares, 1) : 'None'} tip={held > 0 && mine ? (crownBacks(game) ? 'It votes with you while Berlin likes you' : 'It votes against you. Berlin does not like you.') : undefined} tone={held > 0 && mine && !crownBacks(game) ? 'down' : undefined} />
        {c.guaranteed && <Tile label="Guaranteed" value={formatPct(c.guaranteed, 1)} sub={g && g.calls > 0 ? `called ${g.calls} year${g.calls > 1 ? 's' : ''} running` : undefined} tone={g && g.calls >= PATIENCE_YEARS - 1 && !c.managed ? 'down' : undefined} tip={`A year on par. After ${PATIENCE_YEARS} years running the ministry may put its own men in.`} />}
        {g && g.advanced > 0 && <Tile label="Paid out on it" value={formatDollars(g.advanced)} tip="What the Crown has laid out on the guarantee and not had back" />}
        {tax ? <Tile label="Railroad tax" value={formatDollars(tax)} tip="On last year's profit, paid in January" /> : null}
      </dl>
      {c.managed && <p className="small" data-tip="The shares trade and pay as before. They carry no vote.">Run by a royal directorate.</p>}
      {buttons.length > 0 && <div className="control-actions">{buttons}</div>}
    </>
  );
}

/** What the government in Tokyo has promised a road, and the button to ask for it. */
export function TreasuryAid({ game, railroad, act }: Props) {
  const c = game.companies[railroad];
  if (!isJapan(game.scenarioId) || !c || c.crown) return null;
  const mine = c.controller === PLAYER;
  const aid = game.japan?.aid[railroad];
  if (!aid && !mine) return null;
  const kind = aidOnOffer(game);
  const why = aidProblem(game, railroad);
  return (
    <>
      <h3>The government's help<Help topic="crown" /></h3>
      {aid && (
        <dl className="fin-tiles">
          {aid.rate !== undefined && <Tile label="Dividend promised" value={formatPct(aid.rate, 1)} sub={aid.until !== undefined ? `to ${Math.floor((aid.until - 1) / 12)}` : undefined} tip="A year on par, made up from the treasury when the road earns less" />}
          {aid.perMile !== undefined && <Tile label="For each new mile" value={formatDollars(aid.perMile)} tip="Paid as each mile opens" />}
          <Tile label="Paid so far" value={formatDollars(aid.paid)} />
        </dl>
      )}
      {mine && !aid && (
        <div className="control-actions">
          <button className="secondary" disabled={!!why} data-tip={why ?? (kind === 'dividend' ? `Every share is promised ${formatPct(DIVIDEND_AID, 0)} a year for ten years, whatever the trains earn` : `${formatDollars(MILE_AID)} for every mile you open from now on`)} onClick={() => act({ type: 'askAid', railroad })}>
            {kind === 'dividend' ? 'Ask for a promised dividend' : 'Ask for money by the mile'}
          </button>
        </div>
      )}
    </>
  );
}

/** The General Staff's grade for a road on its timetables, and whose trains go first. */
export function ArmyLines({ game, railroad, act }: Props) {
  const w = warOf(game);
  const c = game.companies[railroad];
  if (!w || !c) return null;
  const score = w.began !== undefined ? w.grades[railroad] ?? null : warScore(game, railroad);
  if (score === null) return null;
  const mine = c.controller === PLAYER;
  const segs = warSegments(game, railroad);
  const miles = segs.reduce((n, s) => n + s.miles, 0);
  const single = segs.filter((s) => !s.double).reduce((n, s) => n + s.miles, 0);
  const grade = gradeOf(score);
  const why = warOrderProblem(game, railroad);
  const order = warOrder(w, railroad);
  const pick = (o: WarOrder, label: string, tip: string) => (
    <label data-tip={why ?? tip}><input type="radio" name={`war-${railroad}`} checked={order === o} disabled={!!why} onChange={() => act({ type: 'warOrder', railroad, order: o })} /> {label}</label>
  );
  return (
    <>
      <h3>The General Staff<Help topic="staff" /></h3>
      <dl className="fin-tiles">
        <Tile label="Its grade" value={`${grade}, ${GRADE_WORDS[grade].toLowerCase()}`} tone={grade === 'D' ? 'down' : grade === 'A' ? 'up' : undefined} sub={w.began !== undefined ? `at war with ${WARS[w.id].foe}` : `against ${WARS[w.id].foe}`} tip="From second track, the state of the line, and rivers crossed by ferry" />
        <Tile label="On its timetable" value={`${Math.round(miles)} miles`} sub={single > 0 ? `${Math.round(single)} on one track` : 'all double track'} />
        {!c.crown && single > 0 && w.began === undefined && <Tile label="Second track" value={`${Math.round(TRACK_SUBSIDY * 100)}% paid`} tip="The state pays this part of its cost on the miles the Staff needs, when it opens" />}
        {w.paid[railroad] ? <Tile label="Paid by the state" value={formatDollars(w.paid[railroad]!)} /> : null}
      </dl>
      {mine && (
        <p className="small control-actions">
          {pick('army', 'Troop trains first', 'The corps arrive sooner. Your own traffic all but stops, and the track wears faster.')}{' '}
          {pick('trade', 'Keep trade moving', 'More of your own trains run, and the line is more likely to jam.')}
        </p>
      )}
    </>
  );
}

/** The pfennig rate on coal, for a road of yours. */
export function CoalRate({ game, railroad, act }: Props) {
  const c = game.companies[railroad];
  if (!isGermany(game.scenarioId) || !c || c.stakes[CROWN] === c.shares) return null;
  const on = haulsAtPfennig(game, railroad);
  const mine = c.controller === PLAYER;
  if (!mine && !on) return null;
  const why = coalRateProblem(game, railroad);
  const full = Math.round((COAL_CUT * COAL_TONNAGE - 1) * 100);
  const tip = `Coal receipts fall ${Math.round((1 - COAL_CUT) * 100)}% at once, and over ${COAL_MONTHS / 12} years the new tonnage takes them ${full}% above where they were. Coal towns on the line grow faster.`;
  return (
    <p className="small">
      {mine
        ? <label data-tip={why ?? tip}><input type="checkbox" checked={on} disabled={!!why} onChange={(e) => act({ type: 'coalRate', railroad, on: e.target.checked })} /> Haul coal at one pfennig</label>
        : <span data-tip={tip}>Hauls coal at one pfennig.</span>}
      {on && coalRamp(game, railroad) < 1 && <span className="quiet"> · {Math.round(coalRamp(game, railroad) * 100)}% of the new traffic has come</span>}
    </p>
  );
}
