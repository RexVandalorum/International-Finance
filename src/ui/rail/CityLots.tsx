import { useState } from 'react';
import { FoldHead, useFold } from './Controls';
import { Help } from './Icons';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { heldBlocks, lotRent, lotsOf, lotsWorth, lotValue, oneBlockValue } from '../../sim/rail/townLots';
import { formatDollars } from '../format';

// The Portfolio's list of the town lots you hold: a row for each town, with
// what the lots cost, what they would fetch and what they bring in, and
// buttons to sell one lot, a town's lots, or every lot you hold.

export function CityLots({ game, act, onCity }: { game: RailGameState; act: (a: RailAction) => void; onCity: (id: string) => void }) {
  const [shut, setShut] = useFold('city-lots', false);
  const [sure, setSure] = useState(false);
  const holdings = lotsOf(game);
  if (!holdings.length) return null;
  const { network } = worldOf(game);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const rows = holdings
    .map((h) => ({ h, blocks: heldBlocks(game, h), paid: h.paid + (h.housesCost ?? 0) * game.costLevel, worth: lotValue(game, h), year: lotRent(game, h) * 12 }))
    .sort((a, b) => b.worth - a.worth);
  const worth = lotsWorth(game);
  const blocks = rows.reduce((s, r) => s + r.blocks, 0);
  const total = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0);
  return (
    <section className="panel city-lots">
      <FoldHead shut={shut} setShut={setShut} title="City Lots" help={<Help topic="townLots" />}
        sum={`${blocks} ${blocks === 1 ? 'lot' : 'lots'} in ${rows.length} ${rows.length === 1 ? 'town' : 'towns'}, ${formatDollars(worth)}, ${formatDollars(total((r) => r.year))} a year`} />
      {!shut && (
        <>
          <table className="accounts">
            <thead>
              <tr>
                <th scope="col">Town</th>
                <th scope="col" className="num" data-tip="Blocks held, and how many have houses to let">Lots</th>
                <th scope="col" className="num" data-tip="The land and what the houses cost, at today's prices">Paid</th>
                <th scope="col" className="num" data-tip="What they would fetch now, after 4% to the land agent">Worth</th>
                <th scope="col" className="num" data-tip="Ground rent and house rents a year, as things stand">Rent</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ h, blocks: n, paid, worth: w, year }) => (
                <tr key={h.city} data-tip={`Rents received so far ${formatDollars(h.rent)}`}>
                  <th scope="row">
                    <button type="button" className="link" data-tip="Open the town" onClick={() => onCity(h.city)}>{name(h.city)}</button>
                    <div className="city-lots-sell">
                      {n > 1 && <button type="button" className="chip" disabled={game.finished} data-tip={`The last bare lot, for ${formatDollars(oneBlockValue(game, h.city))}. Open the town to pick a lot on its plan`} onClick={() => act({ type: 'sellLot', city: h.city })}>Sell 1</button>}
                      <button type="button" className="chip" disabled={game.finished} data-tip={`Every lot here, for ${formatDollars(w)}`} onClick={() => act({ type: 'sellLots', city: h.city })}>Sell all</button>
                    </div>
                  </th>
                  <td className="num" data-tip={h.houses ? `${h.houses} with houses to let` : undefined}>{n}{h.houses ? <span className="quiet small"> ({h.houses}⌂)</span> : null}</td>
                  <td className="num">{formatDollars(paid)}</td>
                  <td className={`num${w < paid ? ' down' : ''}`}>{formatDollars(w)}</td>
                  <td className="num">{formatDollars(year)}</td>
                </tr>
              ))}
              <tr className="total">
                <th scope="row">In all</th>
                <td className="num">{blocks}</td>
                <td className="num">{formatDollars(total((r) => r.paid))}</td>
                <td className="num">{formatDollars(worth)}</td>
                <td className="num">{formatDollars(total((r) => r.year))}</td>
              </tr>
            </tbody>
          </table>
          {rows.length > 1 && (
            <div className="chips">
              {sure ? (
                <>
                  <button type="button" className="secondary" disabled={game.finished} onClick={() => { act({ type: 'sellAllLots' }); setSure(false); }}>Yes, sell every lot for {formatDollars(worth)}</button>
                  <button type="button" className="link small" onClick={() => setSure(false)}>Keep them</button>
                </>
              ) : (
                <button type="button" className="secondary" disabled={game.finished} onClick={() => setSure(true)}>Sell all your lots everywhere</button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
