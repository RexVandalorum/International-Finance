import { useMemo, type ReactNode } from 'react';
import { improveProblem, type Works } from '../../sim/rail/industry';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { choicesFor, managerPick, yearsWord, type ImprovementChoice } from '../../sim/rail/worksAdvice';
import { behindTrade, effectWords, improvementOf, improvementsFor, isOut } from '../../sim/rail/worksPlant';
import { formatDollars, formatDollarsCompact } from '../format';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { Tile } from './FinanceTab';
import { companyOf } from '../../sim/rail/worksCompany';
import { PutUp } from './CompanyPage';

const never = (years: number | null): years is null => years === null || years > 40;
const paysIn = (years: number | null) => (never(years) ? 'never' : years < 1.5 ? '1 yr' : `${Math.round(years)} yrs`);
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

/** A works' plant: what is fitted, what could be, what each would cost and bring in, and which the general manager would buy first. */
export function WorksPlant({ network, game, act, works: w }: { network: Network; game: RailGameState; act: (a: RailAction) => void; works: Works }) {
  const choices = useMemo(() => choicesFor(game, w), [game, w]);
  const pick = managerPick(w, choices);
  const all = improvementsFor(w.kind, game.scenarioId);
  const out = all.filter((i) => isOut(i, game.year, game.month));
  const fitted = out.filter((i) => w.plant?.includes(i.id));
  const behind = behindTrade(w.kind, game.scenarioId, w.plant, game.year, game.month);
  const fitting = w.fitting ? improvementOf(w.kind, w.fitting.item, game.scenarioId) : undefined;

  const tiles: ActionTile[] = [
    ...(fitting ? [{ id: fitting.id, icon: 'shovel' as const, title: fitting.label, sub: `Ready in ${months(w.fitting!.months)}`, tip: bullets(fitting.blurb, ...effectWords(fitting)), body: null, done: true }] : []),
    ...choices.map((c): ActionTile => {
      const problem = improveProblem(game, w.id, c.item.id, network);
      return {
        id: c.item.id, icon: 'works', title: c.item.label, sub: <>{formatDollarsCompact(c.cost)} · {paysIn(c.years)}</>,
        tip: bullets(c.item.blurb, ...effectWords(c.item), never(c.years) ? 'It would not pay for itself here.' : `Pays for itself in ${yearsWord(c.years)}.`),
        off: !!problem, flag: pick?.item.id === c.item.id ? `${w.officers!.manager!.name}, your general manager, would buy this first.` : null,
        body: <Offer choice={c} problem={problem} buy={() => act({ type: 'improveWorks', id: w.id, item: c.item.id })} short={w.fitting || w.expanding ? null : <PutUp game={game} act={act} co={companyOf(game, w)} need={c.cost} />} />,
      };
    }),
    ...fitted.map((i): ActionTile => ({ id: i.id, icon: 'works', title: i.label, sub: 'Fitted', tip: bullets(i.blurb, ...effectWords(i)), body: null, done: true })),
  ];
  return (
    <>
      <dl className="fin-tiles">
        <Tile label="Fitted" value={out.length ? `${fitted.length} of ${out.length}` : 'None yet'} tip="Improvements in the plant, of those to be had now" />
        <Tile label="Lost to newer plant" value={behind >= 0.0005 ? `${(behind * 100).toFixed(1)}%` : 'None'} tone={behind >= 0.02 ? 'down' : undefined}
          tip="What its goods fetch below the trade's, because rivals have plant it has not. It grows as each improvement spreads." />
      </dl>
      {tiles.length ? <ActionTiles tiles={tiles} label="Improvements" className="works-plant" key={`${w.id}|${w.fitting?.item ?? ''}`} /> : <p className="quiet">Nobody sells better plant for this trade yet.</p>}
    </>
  );
}

function Offer({ choice: c, problem, buy, short }: { choice: ImprovementChoice; problem: string | null; buy: () => void; short: ReactNode }) {
  return (
    <>
      <table className="kv report-sheet">
        <tbody>
          <tr><th scope="row">Price</th><td className="num">{formatDollars(c.cost)}</td></tr>
          <tr><th scope="row" data-tip="At the usual prices, on the works as you run it now, with the upkeep of the new plant taken off">Adds a year</th><td className={`num${c.gain < 0 ? ' down' : ''}`}>{formatDollars(c.gain)}</td></tr>
          <tr><th scope="row">Takes</th><td className="num">{months(c.item.months)}</td></tr>
        </tbody>
      </table>
      <button type="button" className="secondary" disabled={!!problem} data-tip={problem ?? 'It keeps working while the new plant goes in.'} onClick={buy}>Fit it for {formatDollars(c.cost)}</button> {short}
    </>
  );
}
