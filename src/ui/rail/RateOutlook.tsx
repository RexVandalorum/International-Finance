import { useMemo, useState } from 'react';
import { rateCap } from '../../sim/rail/politics';
import type { RailGameState } from '../../sim/rail/railGame';
import { rateOutlook } from '../../sim/rail/rateOutlook';
import { relativeRate, standardRate } from '../../sim/rail/rivals';
import { nameWord } from '../../sim/rail/shipperRules';
import { shippersOf } from '../../sim/rail/shippers';
import { formatDollarsCompact } from '../format';

// What shippers think of the road, under its rates, and on asking, what other
// rates would bring in a first year and once trade has settled to them.

const LOW = 0.6;
const HIGH = 1.5;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const signed = (x: number) => (Math.abs(x) < 500 ? 'Even' : `${x > 0 ? '+' : ''}${formatDollarsCompact(x)}`);
const tone = (x: number) => `num${Math.abs(x) < 500 ? '' : x > 0 ? ' up' : ' down'}`;

export const NAME_TIP = 'What shippers think of the road, by the rates it has charged them. A bad name lasts for years after rates come down. It costs little where the freight has no other way to go. Where another road or a boat can take it, they go to the one that is cheaper and better liked.';

export function RateOutlook({ game, railroad, onPick }: { game: RailGameState; railroad: string; onPick: (share: number) => void }) {
  const [open, setOpen] = useState(false);
  const c = game.companies[railroad]!;
  return (
    <div className="rate-outlook">
      <span data-tip={NAME_TIP}>Among its shippers, <strong className={shippersOf(game, railroad).name < -0.3 ? 'down' : undefined}>{nameWord(shippersOf(game, railroad).name).toLowerCase()}</strong></span>
      {c.results.length >= 3 && <> · <button className="link small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Put the figures away' : 'Weigh other rates'}</button></>}
      {open && <Weighed game={game} railroad={railroad} onPick={onPick} />}
    </div>
  );
}

function Weighed({ game, railroad, onPick }: { game: RailGameState; railroad: string; onPick: (share: number) => void }) {
  const c = game.companies[railroad]!;
  const now = relativeRate(game, railroad);
  // Running the road's traffic again at each rate takes a moment, so it is done once a month and when the rates change.
  const rows = useMemo(() => {
    const standard = standardRate(game, railroad);
    const outlook = rateOutlook(game, railroad);
    const cap = Math.min(HIGH, rateCap(game, railroad) / standard) + 0.001;
    const shares = Array.from({ length: 10 }, (_, i) => Math.round((LOW + i * 0.1) * 10) / 10).filter((s) => s <= cap);
    return shares.map((share) => ({ share, ...outlook(share * standard) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.year, game.month, railroad, c.rateIndex]);
  const best = rows.reduce((a, b) => (b.settled > a.settled ? b : a));
  return (
    <table className="kv rate-table">
      <thead>
        <tr>
          <th scope="col">Rates</th>
          <th scope="col" className="num" data-tip="Against keeping today's rates, before interest, if the other roads hold theirs">First year</th>
          <th scope="col" className="num" data-tip="Each year after, once trade has settled to the new rates, and the road's name with it">Later years</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const here = Math.abs(r.share - now) < 0.026;
          return (
            <tr key={r.share} className={here ? 'here' : undefined}>
              <th scope="row">{here ? <strong>{pct(r.share)} now</strong> : <button className="link" onClick={() => onPick(r.share)}>{pct(r.share)}</button>}{r === best && best.settled > 500 && <span className="quiet"> best in time</span>}</th>
              <td className={tone(r.first)}>{signed(r.first)}</td>
              <td className={tone(r.settled)}>{signed(r.settled)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
