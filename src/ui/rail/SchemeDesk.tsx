import { useState } from 'react';
import { CORNER_NEED, cornerChance, cornerProblem, floatShare, MIN_STAKE, poolPush, SCHEMES, schemeMonthly, schemeProblem, shortInterest, targetOf, type Scheme, type SchemeKind, type SchemeMarket } from '../../sim/rail/schemes';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Help, Icon } from './Icons';

const STAKES = [10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const stakeLabel = (n: number) => (n >= 1e6 ? `$${n / 1e6}M` : `$${n / 1e3}k`);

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
              {STAKES.map((n) => <button key={n} type="button" className={`chip${stake === n ? ' active' : ''}`} aria-pressed={stake === n} disabled={n > game.cash} onClick={() => setStake(n)}>{stakeLabel(n)}</button>)}
            </span>
          </li>
          {row('pool', `${formatDollars(stake)} of yours and as much from the boys, for ${SCHEMES.pool.months} months: about ${pct(poolPush(Math.max(stake, MIN_STAKE), t))} a month up.`)}
          {row('wash', `${formatDollars(schemeMonthly('wash', t))} a month for ${SCHEMES.wash.months} months: about 2½% a month up.`)}
          {row('raid', `${formatDollars(schemeMonthly('raid', t))} a month for ${SCHEMES.raid.months} months: about 4% a month down. You must be short of it.`)}
        </ul>
      )}
      <div className="scheme-row corner-row">
        <button type="button" className="secondary small" disabled={!!corner} data-tip={corner ?? `The shorts must buy about ${shortInterest(game, market, asset).toLocaleString('en-US')} ${t.unit} from you, if it holds`}
          onClick={() => act({ type: 'callCorner', market, asset })}>Call a corner</button>
        <span className="quiet small">You hold {pct(share)} of the floating supply and need {pct(CORNER_NEED)}.{!corner ? ` About ${pct(cornerChance(game, market, asset))} it holds.` : ''}</span>
      </div>
    </div>
  );
}

function SchemeLine({ game, act, s }: { game: RailGameState; act: (a: RailAction) => void; s: Scheme }) {
  const t = targetOf(game, s.market, s.asset);
  const moved = t ? t.price / s.started - 1 : 0;
  return (
    <p className="small scheme-going">
      <strong>{SCHEMES[s.kind].label}</strong>: {s.left} {s.left === 1 ? 'month' : 'months'} to go, the price {moved >= 0 ? 'up' : 'down'} {pct(Math.abs(moved))} since it began.
      {s.kind === 'pool' ? ` Your stake ${formatDollars(s.stake ?? 0)}.` : ` ${formatDollars(s.monthly)} a month.`}{' '}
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
        {list.map((s) => <li key={s.id}><span className="small strong">{targetOf(game, s.market, s.asset)?.name}</span> <SchemeLine game={game} act={act} s={s} /></li>)}
      </ul>
    </section>
  );
}
