import { inNation } from '../../sim/rail/era';
import { priced } from '../../sim/rail/prices';
import { useState } from 'react';
import { baronPress, CORNER_NEED, cornerChance, cornerProblem, floatShare, isGold, lockupProblem, lockupPush, MIN_LOCKUP, MIN_STAKE, poolPush, SCHEMES, schemeMonthly, schemeProblem, shortInterest, targetOf, TREASURY_MAN, treasuryManProblem, type Scheme, type SchemeKind, type SchemeMarket } from '../../sim/rail/schemes';
import { barredReason } from '../../sim/rail/street';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact } from '../format';
import { Help, Icon } from './Icons';

const STAKES = [10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Your schemes on one name: a pool, painted tape, a raid, or calling a corner. */
export function SchemeDesk({ game, act, market, asset }: { game: RailGameState; act: (a: RailAction) => void; market: SchemeMarket; asset: string }) {
  const [stake, setStake] = useState(100_000);
  const t = targetOf(game, market, asset);
  if (!t) return null;
  const going = (game.schemes ?? []).find((s) => s.market === market && s.asset === asset);
  const share = floatShare(game, market, asset);
  const corner = cornerProblem(game, market, asset);
  const go = (kind: SchemeKind) => act({ type: 'startScheme', kind, market, asset, ...(kind === 'pool' ? { stake } : {}) });
  const row = (kind: SchemeKind, detail: string) => {
    const why = schemeProblem(game, kind, market, asset, stake);
    return (
      <li className="scheme-row">
        <button type="button" className="secondary small" disabled={!!why} data-tip={why ?? SCHEMES[kind].blurb} onClick={() => go(kind)}>{SCHEMES[kind].label}</button>
        <span className="quiet small">{detail}</span>
      </li>
    );
  };
  return (
    <div className="scheme-desk">
      <div className="small"><strong><Icon name="mask" size={14} /> Schemes in {t.name}</strong><Help topic="schemes" /></div>
      {going ? <SchemeLine game={game} act={act} s={going} /> : (
        <ul className="plain scheme-list">
          <li className="scheme-row">
            <span className="label">Pool stake</span>
            <span className="chips" role="group" aria-label="Your stake in a pool">
              {STAKES.map((n) => <button key={n} type="button" className={`chip${stake === n ? ' active' : ''}`} aria-pressed={stake === n} disabled={n > game.cash} onClick={() => setStake(n)}>{formatDollarsCompact(n)}</button>)}
            </span>
          </li>
          {row('pool', `${formatDollars(stake)} of yours and as much from the boys, for ${SCHEMES.pool.months} months, about ${pct(poolPush(Math.max(stake, MIN_STAKE), t))} a month up.`)}
          {row('wash', `${formatDollars(schemeMonthly('wash', t))} a month for ${SCHEMES.wash.months} months, about 2½% a month up. Against the Exchange's rules.`)}
          {row('raid', `${formatDollars(schemeMonthly('raid', t))} a month for ${SCHEMES.raid.months} months, about 4% a month down. You must be short of it.`)}
        </ul>
      )}
      <div className="scheme-row corner-row">
        <button type="button" className="secondary small" disabled={!!corner} data-tip={corner ?? `The shorts must buy about ${shortInterest(game, market, asset).toLocaleString('en-US')} ${t.unit} from you, if it holds`}
          onClick={() => act({ type: 'callCorner', market, asset })}>Call a corner</button>
        <span className="quiet small">You hold {pct(share)} of the floating supply and need {pct(CORNER_NEED)}.{!corner ? ` About ${pct(cornerChance(game, market, asset))} it holds.` : ''}</span>
        {baronPress(game, market, asset) && <span className="small down" data-tip="He will print shares into your corner if it fails"> {baronPress(game, market, asset)!.name} has a printing press.</span>}
        {isGold(market, asset) && (game.treasuryMan ?? 0) > 0 && <span className="small up" data-tip="He holds the Treasury back from selling gold"> Your man at the Treasury for {game.treasuryMan} months.</span>}
      </div>
    </div>
  );
}

function SchemeLine({ game, act, s }: { game: RailGameState; act: (a: RailAction) => void; s: Scheme }) {
  const t = targetOf(game, s.market, s.asset);
  const moved = t ? t.price / s.started - 1 : 0;
  if (s.kind === 'lockup') return (
    <p className="small scheme-going">
      <strong>{lockupName(game)}</strong>: {formatDollars(s.stake ?? 0)}, {s.left} {s.left === 1 ? 'month' : 'months'} to go, {formatDollars(s.monthly)} a month.{' '}
      <button type="button" className="link small" onClick={() => act({ type: 'endScheme', id: s.id })}>Let it go</button>
    </p>
  );
  return (
    <p className="small scheme-going">
      <strong>{SCHEMES[s.kind].label}</strong>: {s.left} {s.left === 1 ? 'month' : 'months'} to go, the price {moved >= 0 ? 'up' : 'down'} {pct(Math.abs(moved))} since it began.
      {s.kind === 'pool' ? ` Your stake ${formatDollars(s.stake ?? 0)}.` : ` ${formatDollars(s.monthly)} a month${s.railroad ? ' from the road' : ''}.`}{' '}
      <button type="button" className="link small" onClick={() => act({ type: 'endScheme', id: s.id })}>{s.kind === 'pool' ? 'Sell out now' : 'Call it off'}</button>
    </p>
  );
}

/** Every scheme you have going, for the Portfolio. */
export function SchemesList({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const list = game.schemes ?? [];
  if (!list.length) return null;
  return (
    <section className="panel schemes">
      <h2><Icon name="mask" /> Your Schemes<Help topic="schemes" /></h2>
      <ul className="plain">
        {list.map((s) => <li key={s.id}><span className="small strong">{targetOf(game, s.market, s.asset)?.name ?? 'Money'}</span> <SchemeLine game={game} act={act} s={s} /></li>)}
      </ul>
    </section>
  );
}

const LOCKUPS = [250_000, 500_000, 1_000_000, 2_500_000, 5_000_000];

const lockupName = (game: RailGameState) => inNation(game.scenarioId, SCHEMES.lockup.label, 'Lock up notes', 'Lock up notes', 'Lock up notes');

/** Your own moves on the whole Street: locking up greenbacks, and a man at the Treasury. */
export function StreetMoves({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [stake, setStake] = useState(MIN_LOCKUP);
  const barred = barredReason(game);
  const locked = (game.schemes ?? []).find((s) => s.kind === 'lockup');
  const lockWhy = lockupProblem(game, stake);
  const manWhy = treasuryManProblem(game);
  const gold = manWhy !== 'There is no gold dealt in here.';
  const tiles: ActionTile[] = [{
    id: 'lockup', icon: 'lock', title: lockupName(game), done: !!locked, off: !locked && !!lockWhy,
    sub: locked ? formatDollars(locked.stake ?? 0) : `from ${formatDollarsCompact(MIN_LOCKUP)}`,
    tip: bullets('Sell short first', `Draw ${inNation(game.scenarioId, 'greenbacks', 'notes', 'notes', 'notes')} out of the banks and sit on them`, `Every stock falls each month, for ${SCHEMES.lockup.months} months`, 'You pay 1% a month interest, and the money comes back', `${inNation(game.scenarioId, 'The Treasury', 'The Bank of England', 'The Bank of Prussia', 'The Bank of Japan')} may ease money and name you`, lockWhy !== `It wants at least ${formatDollars(MIN_LOCKUP)}.` && !locked && lockWhy),
    body: locked ? <SchemeLine game={game} act={act} s={locked} /> : (
      <div className="scheme-row">
        <span className="chips" role="group" aria-label="How much to lock up">
          {LOCKUPS.map((n) => <button key={n} type="button" className={`chip${stake === n ? ' active' : ''}`} aria-pressed={stake === n} disabled={n > game.cash} onClick={() => setStake(n)}>{formatDollarsCompact(n)}</button>)}
        </span>
        <button type="button" className="secondary danger small" disabled={!!lockWhy} data-tip={lockWhy ?? `About ${pct(lockupPush(game, stake))} off every stock a month`} onClick={() => act({ type: 'lockUp', stake })}>Lock it up</button>
      </div>
    ),
  }];
  if (gold) tiles.push({
    id: 'treasury', icon: 'bank', title: 'A man at the Treasury', done: (game.treasuryMan ?? 0) > 0, off: !!manWhy && !(game.treasuryMan ?? 0),
    sub: (game.treasuryMan ?? 0) > 0 ? `${game.treasuryMan} months` : formatDollars(priced(game, TREASURY_MAN.cash)),
    tip: bullets(`${TREASURY_MAN.months} months of warning before the Government sells gold`, 'Your gold corner is likelier to hold', 'If it comes out, Congress asks questions', `Notoriety +${TREASURY_MAN.notoriety} if found out`),
    body: <button type="button" className="secondary danger" disabled={!!manWhy} data-tip={manWhy ?? undefined} onClick={() => act({ type: 'treasuryMan' })}>Open a gold account in his name ({formatDollars(priced(game, TREASURY_MAN.cash))})</button>,
  });
  return (
    <section className="panel street-moves">
      <h2><Icon name="mask" /> Your Moves<Help topic="schemes" /></h2>
      {barred && <p className="small down">{barred}</p>}
      <ActionTiles label="Your moves on the Street" tiles={tiles} />
    </section>
  );
}
