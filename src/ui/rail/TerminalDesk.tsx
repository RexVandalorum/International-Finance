import { terminalCost } from '../../sim/rail/building';
import type { Network } from '../../sim/rail/network';
import { buildPrice } from '../../sim/rail/prices';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { hostWithRoom, ownTerminalCost, ownTerminalProblem, shareProblem, TERMINAL_RENT } from '../../sim/rail/terminals';
import { formatDollars } from '../format';

/** How a new line gets into a great city: its own entrance, or a place rented in another road's terminal. For the Build track form. */
export function TerminalPicker({ network, game, railroad, city, own, share, setShare }: { network: Network; game: RailGameState; railroad: string; city: string; own: number; share: boolean; setShare: (on: boolean) => void }) {
  const c = network.cities.get(city);
  if (!c) return null;
  const why = shareProblem(game, network, railroad, city);
  const host = hostWithRoom(game, network, city, railroad);
  const rent = Math.round((TERMINAL_RENT * terminalCost(c, game.year - network.scenario.startYear) * buildPrice(game)) / 100) * 100;
  return (
    <fieldset className="crossing-pick terminal-pick">
      <legend data-tip={`Every road into ${c.name} needs lots, a depot and a bridge over the river. It can buy its own, or rent a place in a terminal another road has built, which takes at most two tenants.`}>Into {c.name}</legend>
      <label className="small">
        <input type="radio" checked={!share} onChange={() => setShare(false)} /> Our own terminal <span className="quiet">({formatDollars(own)} in the bid)</span>
      </label>
      <label className="small" data-tip={why ?? `The ${network.railroads.get(host!)?.short} takes the rental each month for as long as the road stays. You can buy your own way in later.`}>
        <input type="radio" checked={share} disabled={!!why} onChange={() => setShare(true)} /> Rent a place{host ? ` in the ${network.railroads.get(host)?.short}'s` : ''} <span className="quiet">({why ?? `${formatDollars(rent)} a year`})</span>
      </label>
    </fieldset>
  );
}

/** The road's rented places in great-city terminals, with the way to buy its own. For the Property tab. */
export function Tenancies({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const mine = (game.terminals ?? []).filter((t) => t.road === railroad);
  const guests = (game.terminals ?? []).filter((t) => t.host === railroad);
  if (!mine.length && !guests.length) return null;
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  return (
    <div className="tenancies">
      <h3 data-tip="Roads that run into a great city over another road's tracks pay it a rental every month.">Terminals</h3>
      <ul className="plain small">
        {mine.map((t) => {
          const why = ownTerminalProblem(game, railroad, t.city);
          return (
            <li key={`in-${t.city}`}>
              Into {city(t.city)} over the {short(t.host)}&apos;s tracks, {formatDollars(t.rent)} a year.{' '}
              <button className="link small" disabled={!!why} data-tip={why ?? `Buy lots and build our own depot for ${formatDollars(ownTerminalCost(game, t.city))}, and pay no more rental`} onClick={() => act({ type: 'ownTerminal', road: railroad, city: t.city })}>Build our own</button>
            </li>
          );
        })}
        {guests.map((t) => <li key={`host-${t.road}`}>The {short(t.road)} rents a place in our {city(t.city)} terminal, {formatDollars(t.rent)} a year.</li>)}
      </ul>
    </div>
  );
}
