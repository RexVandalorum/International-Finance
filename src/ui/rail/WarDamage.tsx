import { Tile } from './FinanceTab';
import { isJapan } from '../../sim/rail/era';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import {
  ARMY_LOTS, ARMY_PLANT, armyLotProblem, armyOwed, armySaleOpen, lotPrice, LOT_STEP, rebuildLeft, rebuildPace, ruinOf, rushProblem,
} from '../../sim/rail/reconstruction';
import { formatDollars } from '../format';
import { Help } from './Icons';

// A Southern road's war: the share of its line still wrecked, what it costs to
// put back, and the War Department's engines and cars on credit while the
// sale is on. Shown only while there is something to show.

export function WarDamage({ game, railroad, mine, act }: { game: RailGameState; railroad: string; mine: boolean; act: (a: RailAction) => void }) {
  const ruin = ruinOf(game, railroad);
  const c = game.companies[railroad];
  const owed = c ? armyOwed(c) : 0;
  const sale = armySaleOpen(game);
  if (!c || (ruin <= 0 && !owed && !(sale && mine))) return null;
  const rushing = game.rushing?.includes(railroad) ?? false;
  const pace = rebuildPace(game, mine ? (rushing ? 'rush' : 'slow') : 'board');
  const quake = isJapan(game.scenarioId);
  const [fast, slow] = [Math.ceil(ruin / rebuildPace(game, 'rush')), Math.ceil(ruin / rebuildPace(game, 'slow'))];
  const span = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;
  const months = ruin > 0 ? Math.ceil(ruin / pace) : 0;
  const lotWhy = mine ? armyLotProblem(game, railroad) : null;
  const price = lotPrice(game, railroad);
  return (
    <>
      <h3>{quake ? 'The earthquake\'s damage' : 'The war\'s damage'}{quake && <Help topic="earthquake" />}</h3>
      <dl className="fin-tiles">
        {ruin > 0 && <Tile label="Out of service" value={`${Math.round(ruin * 100)}%`} tone="down" sub={`about ${span(months)} to put back`} tip={quake ? 'Fallen piers, slides and burned stations, so the road carries only on what is left. Repairs come out of the treasury' : 'Burned bridges and torn-up track, so the road carries only on what is left. Repairs come out of the treasury.'} />}
        {ruin > 0 && <Tile label="To rebuild" value={formatDollars(rebuildLeft(game, railroad))} />}
        {owed > 0 && <Tile label="Owed the army" value={formatDollars(owed)} sub={`${formatDollars(c.armyNotes!.reduce((t, n) => t + n.monthly, 0))} a month`} tip="Two-year notes to the War Department for its engines and cars, at seven-thirty" />}
      </dl>
      {mine && ruin > 0 && (
        <p className="small">
          <label data-tip={rushProblem(game, railroad) ?? `Every gang you can hire, for about ${span(fast)} instead of ${slow}, at the same cost in all but paid faster`}>
            <input type="checkbox" checked={rushing} onChange={(e) => act({ type: 'rushRebuild', road: railroad, on: e.target.checked })} /> Rebuild with every gang
          </label>
        </p>
      )}
      {mine && sale && (
        <p className="small">
          <button className="link" disabled={!!lotWhy} data-tip={lotWhy ?? `Engines and cars up by ${LOT_STEP} toward ${ARMY_PLANT.toFixed(1)}, on a two-year note`} onClick={() => act({ type: 'armyLot', road: railroad })}>
            Take a lot of the army's engines and cars for {formatDollars(price)}
          </button>
          <span className="quiet"> · {game.armyLots ?? ARMY_LOTS} lots left</span>
        </p>
      )}
    </>
  );
}
