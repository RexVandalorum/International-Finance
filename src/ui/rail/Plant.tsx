import { Help } from './Icons';
import { Tile } from './FinanceTab';
import { bestRails, plantOf, type RailGameState } from '../../sim/rail/railGame';
import { STEEL_YEAR } from '../../sim/rail/building';
import { isMania } from '../../sim/rail/era';

/** When the mills first roll steel rails in this game, or null where they never do. */
const steelYearOf = (game: RailGameState) => (isMania(game.scenarioId) ? null : STEEL_YEAR);
import { SINGLE_CAPACITY } from '../../sim/rail/operations';
import {
  appealFactor, effectiveEngines, typicalCapacity, frontier, generationAt, PART_LABEL, plantGap, RAIL_HEADROOM, RAIL_RATING, TECH_PARTS, type TechPart,
} from '../../sim/rail/technology';

// The road's engines, cars, shops and rails against the best of the year, and
// what they let it carry and how far. Shown for every road, so you can see
// which rival is running old engines.

const rating = (x: number) => x.toFixed(1);

/** A rating as a word, by how far it is behind the best to be had. */
export function behindWord(gap: number): string {
  if (gap < 0.15) return 'the best there is';
  if (gap < 0.5) return 'nearly current';
  if (gap < 1) return 'behind the times';
  if (gap < 1.6) return 'old';
  return 'antique';
}

const railWord = (r: number) => (r >= RAIL_RATING.steel - 0.05 ? 'Steel throughout' : r <= RAIL_RATING.iron + 0.05 ? 'Iron throughout' : 'Iron and steel');

export function PlantSection({ game, railroad, mine }: { game: RailGameState; railroad: string; mine: boolean }) {
  const p = plantOf(game, railroad);
  const year = game.year;
  const best = (part: TechPart) => frontier(part, year);
  const heavy = p.tech.engines > p.rails + RAIL_HEADROOM + 0.05;
  const gap = plantGap(p.tech, year);
  const appeal = appealFactor(p.tech, p.rails, year);
  const typical = typicalCapacity(year, steelYearOf(game));
  const carries = typical > 0 ? p.capacity / typical : 1;
  return (
    <>
      <h3>Engines and Plant<Help topic="plant" /></h3>
      <dl className="fin-tiles">
        <Tile label="Carries" value={`${Math.round(carries * 100)}%`} tone={carries < 0.9 ? 'down' : undefined}
          tip={`Of what a typical road's track carries in ${year}, about ${Math.round((SINGLE_CAPACITY * p.capacity) / 1000).toLocaleString('en-US')}k tons and passengers a month on single track, where a typical road carries ${Math.round((SINGLE_CAPACITY * typical) / 1000).toLocaleString('en-US')}k`} />
        <Tile label="Engine runs" value={`${p.range} mi`} tip="Before the engine is changed, coaled and watered" />
        <Tile label="Shippers' view" value={appeal > 1.005 ? `${Math.round((appeal - 1) * 100)}% worse` : 'As good as any'} tone={appeal > 1.03 ? 'down' : undefined}
          tip={appeal > 1.005 ? 'Shippers count old engines and cars as a costlier rate' : 'Engines and cars of the day'} />
      </dl>
      <table className="accounts plant">
        <thead><tr><th>Plant</th><th className="num" data-tip="Rated 1 for the plant of 1830, 5 for that of the 1880s and 6 for the 1930s">Rating</th><th>What the road runs</th><th className="num" data-tip="The best to be had this year">Best</th></tr></thead>
        <tbody>
          {TECH_PARTS.map((part) => {
            const g = generationAt(part, p.tech[part], year);
            const b = best(part);
            const off = b - p.tech[part];
            return (
              <tr key={part}>
                <th scope="row">{PART_LABEL[part]}</th>
                <td className={`num${off >= 1 ? ' down' : ''}`}>{rating(p.tech[part])}</td>
                <td className="plant-what" data-tip={g.blurb}>{g.name} <span className="quiet">· {behindWord(off)}</span></td>
                <td className="num" data-tip={generationAt(part, b, year).name}>{rating(b)}</td>
              </tr>
            );
          })}
          <tr>
            <th scope="row">{PART_LABEL.rails}</th>
            <td className="num">{rating(p.rails)}</td>
            <td className="plant-what">{railWord(p.rails)} <span className="quiet">· {bestRails(game) - p.rails < 0.05 ? 'the best there is' : 'steel is to be had'}</span></td>
            <td className="num">{rating(bestRails(game))}</td>
          </tr>
        </tbody>
      </table>
      {mine && gap > 0.5 && <p className={`small${gap > 1 ? ' down' : ''}`}>The men grumble at the old engines and couplers that maim them, and it tells on their temper.</p>}
      {heavy && <p className="small down">The engines are too heavy for the iron rails and must run light and slow, working as if rated {rating(effectiveEngines(p.tech, p.rails))}. Relaying with steel lets them pull full trains.</p>}
    </>
  );
}
