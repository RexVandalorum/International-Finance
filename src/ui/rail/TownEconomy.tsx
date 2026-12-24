import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { DEPOSIT_LABEL, findAt, surveyCost, surveyProblem, type Deposit } from '../../sim/rail/resources';
import { formatDollars, formatDollarsCompact } from '../format';
import { Help } from './Icons';

// What lies under a town, in its side panel's Land sheet.

interface Props {
  network: Network;
  game: RailGameState;
  city: string;
  act: (a: RailAction) => void;
}

/** What lies under a town: a strike, your own secret one, or a party to send and look. */
export function TownGround({ network, game, city, act }: Props) {
  const c = network.cities.get(city);
  if (!c) return null;
  const find = findAt(game, city);
  const problem = surveyProblem(game, city);
  if (find && !(find.industry in DEPOSIT_LABEL)) return null;
  const found = find ? DEPOSIT_LABEL[find.industry as Deposit] : '';
  const looked = game.surveyed?.includes(city);
  if (c.industry && !find) return null;
  return (
    <>
      <h3>What Lies Under It<Help topic="prospecting" /></h3>
      {find ? (
        <p className="small">
          {find.secretUntil !== undefined
            ? <>Your prospectors found {found} here. Nobody else knows yet, so found works or buy lots before word gets out.</>
            : <>{found[0]!.toUpperCase() + found.slice(1)}, struck in {find.year}.</>}
        </p>
      ) : looked ? (
        <p className="quiet small">Your prospectors went over the country here and found nothing worth the working.</p>
      ) : (
        <p className="small">
          Nobody has found anything here yet.{' '}
          <button type="button" className="link" disabled={!!problem} data-tip={problem ?? `A party of prospectors with drills and a geologist, for ${formatDollars(surveyCost(game))}. If they find coal, ore, oil, brine or good timber, it stays your secret for some months.`}
            onClick={() => act({ type: 'survey', city })}>
            Send prospectors, {formatDollarsCompact(surveyCost(game))}
          </button>
        </p>
      )}
    </>
  );
}
