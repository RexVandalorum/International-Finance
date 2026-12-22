import { useState } from 'react';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { handsOf, PEOPLE_PER_HAND, SIZES, worksLabel, worksOf } from '../../sim/rail/industry';
import { buyOutPrice, buyOutProblem, rivalWorksOf } from '../../sim/rail/capitalists';
import { DEPOSIT_LABEL, findAt, surveyCost, surveyProblem, type Deposit } from '../../sim/rail/resources';
import { buyLotsProblem, landIndex, lotRoom, lotsOf, lotValue, LOT_FEE } from '../../sim/rail/townLots';
import { formatDollars, formatDollarsCompact } from '../format';
import { Help } from './Icons';

// The economy of one town, in its side panel: the works there and who owns
// them, what lies under it, and its lots.

interface Props {
  network: Network;
  game: RailGameState;
  city: string;
  act: (a: RailAction) => void;
}

/** The works in a town, yours and other men's, with their hands. */
export function TownWorks({ network, game, city, act }: Props) {
  const mine = worksOf(game).filter((w) => w.city === city);
  const theirs = rivalWorksOf(game).filter((w) => w.city === city);
  if (!mine.length && !theirs.length) return null;
  const people = (n: number) => (n > 0 ? `${(n * PEOPLE_PER_HAND).toLocaleString('en-US')} people with their families` : 'not yet open');
  const town = network.cities.get(city)?.name ?? city;
  return (
    <>
      <h3>Works at {town}<Help topic="townWorks" /></h3>
      <ul className="plain">
        {mine.map((w) => (
          <li key={`m${w.id}`}>{w.name}<span className="quiet"> · yours, {SIZES[w.size]!.label.toLowerCase()}, {handsOf(w) > 0 ? `${handsOf(w).toLocaleString('en-US')} hands, ${people(handsOf(w))}` : 'building'}</span></li>
        ))}
        {theirs.map((r) => {
          const hands = handsOf({ kind: r.kind, size: r.size, output: 'full', building: r.building });
          const problem = buyOutProblem(game, r.id);
          const price = buyOutPrice(r);
          return (
            <li key={`r${r.id}`}>
              {r.name}<span className="quiet"> · {r.owner}, {SIZES[r.size]!.label.toLowerCase()} {worksLabel(r.kind, game.year, game.scenarioId).toLowerCase()}, {r.building > 0 ? `opens in ${r.building} month${r.building === 1 ? '' : 's'}` : `${hands.toLocaleString('en-US')} hands, clearing about ${formatDollarsCompact(r.earn * 12)} a year`}</span>
              {r.building <= 0 && (
                <>
                  {' '}
                  <button type="button" className="link small" disabled={!!problem} data-tip={problem ?? `The owners would sell it to you for ${formatDollars(price)}, its plant and a few years of what it earns, and a fifth over for their trouble.`}
                    onClick={() => act({ type: 'buyRivalWorks', id: r.id })}>
                    Buy it for {formatDollarsCompact(price)}
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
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

/** Your lots in a town, and more to buy. */
export function TownLots({ network, game, city, act }: Props) {
  const [amount, setAmount] = useState(0);
  const c = network.cities.get(city);
  if (!c) return null;
  const held = lotsOf(game).find((h) => h.city === city);
  const room = lotRoom(game, city);
  const steps = [5_000, 25_000, 100_000].map((n) => Math.round((n * game.costLevel) / 1000) * 1000).filter((n) => n <= room);
  if (room >= 1000 && !steps.includes(Math.floor(room / 1000) * 1000) && room < 200_000 * game.costLevel) steps.push(Math.floor(room / 1000) * 1000);
  const pick = steps.includes(amount) ? amount : steps[0] ?? 0;
  const problem = pick ? buyLotsProblem(game, city, pick) : 'No more of its lots are to be had.';
  const land = landIndex(game, city);
  return (
    <>
      <h3>Town Lots<Help topic="townLots" /></h3>
      {held ? (
        <p className="small">
          You hold lots worth {formatDollars(lotValue(game, held))}<span className="quiet">, after the agent's commission. You paid {formatDollars(held.paid)} and have had {formatDollars(held.rent)} in ground rent.</span>{' '}
          <button type="button" className="link small" disabled={game.finished} onClick={() => act({ type: 'sellLots', city })}>Sell them</button>
        </p>
      ) : (
        <p className="quiet small">Land here is worth {land >= 1 ? `${Math.round((land - 1) * 100)}% more` : `${Math.round((1 - land) * 100)}% less`} than when the game opened. It rises as the town grows, when a railroad comes, and after a strike.</p>
      )}
      {steps.length > 0 && (
        <div className="lot-buy">
          <div className="segmented" role="radiogroup" aria-label="How much to buy">
            {steps.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={n === pick} className={n === pick ? 'active' : ''} onClick={() => setAmount(n)}>{formatDollarsCompact(n)}</button>
            ))}
          </div>
          <button type="button" className="secondary" disabled={!!problem} data-tip={problem ?? `Buy ${formatDollars(pick)} of lots, less ${Math.round(LOT_FEE * 100)}% to the land agent.`} onClick={() => act({ type: 'buyLots', city, amount: pick })}>Buy lots</button>
        </div>
      )}
    </>
  );
}
