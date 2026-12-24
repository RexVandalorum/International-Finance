import { exchangeOf, instrument } from '../../sim/rail/exchange';
import type { Network } from '../../sim/rail/network';
import { saleLots, type ItemId } from '../../sim/rail/personal';
import { sellProceeds, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { saleProceeds } from '../../sim/rail/industry';
import { companyOf, yourPart } from '../../sim/rail/worksCompany';
import { closableFirmShorts, closableShorts, saleableWorks } from '../../sim/rail/shortfall';
import { firmAt, firmProceeds, firmShortEquity, listedFirms, shortOfFirm } from '../../sim/rail/firmMarket';
import { shortEquity } from '../../sim/rail/street';
import { formatDollars } from '../format';

/** Everything you own that would fetch money, each with a button sized to raise `short`: shares, lots on the Exchange, shorts to buy in, possessions. */
export function SaleLists({ network, game, short, act }: { network: Network; game: RailGameState; short: number; act: (a: RailAction) => void }) {
  const owned = saleLots(game);
  const roads = Object.entries(game.holdings).filter(([id, n]) => n > 0 && game.companies[id]).sort((a, b) => b[1] * game.companies[b[0]]!.price - a[1] * game.companies[a[0]]!.price);
  const x = exchangeOf(game);
  const firms = listedFirms(game).filter((e) => (e.f.mine ?? 0) > 0).sort((a, b) => b.f.mine! * b.f.quote!.price - a.f.mine! * a.f.quote!.price);
  const firmShorts = closableFirmShorts(game);
  const works = saleableWorks(game);
  const lots = Object.entries(x.held).filter(([id, n]) => n > 0 && instrument(id));
  const sharesFor = (id: string, held: number) => {
    // Enough to raise the sum, in hundreds, or all of them.
    const c = game.companies[id]!;
    for (let n = 100; n < held; n += 100) if (sellProceeds(c, n) >= short) return n;
    return held;
  };
  const shorts = closableShorts(game).map((id) => [id, x.short![id]!.lots, shortEquity(x, id)] as const);
  const coverFor = (lots: number, equity: number) => Math.min(lots, Math.max(1, Math.ceil(short / Math.max(1, equity / lots))));
  const lotsFor = (id: string, held: number) => {
    const i = instrument(id)!;
    const each = (x.prices[id] ?? i.base) * i.lot;
    return Math.min(held, Math.max(1, Math.ceil(short / Math.max(1, each))));
  };
  return (
    <>
        {roads.length > 0 && (
          <>
            <h3>Shares</h3>
            <ul className="plain sale-list">
              {roads.map(([id, held]) => {
                const c = game.companies[id]!;
                const n = sharesFor(id, held);
                const road = network.railroads.get(id)?.short ?? id;
                return (
                  <li key={id} className="sale-shares">
                    <span>{road} <span className="quiet small">{held.toLocaleString('en-US')} held{game.companies[id]!.controller === 'player' ? ', and you run it' : ''}</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'sell', railroad: id, shares: n })}>Sell {n.toLocaleString('en-US')} for {formatDollars(sellProceeds(c, n))}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {firms.length > 0 && (
          <>
            <h3>Shares in industry</h3>
            <ul className="plain sale-list">
              {firms.map(({ key, kind, f, yours }) => {
                let n = f.mine!;
                for (let k = 10; k < f.mine!; k += 10) if (firmProceeds(game, f, k) >= short) { n = k; break; }
                return (
                  <li key={key} className="sale-shares">
                    <span>{f.name} <span className="quiet small">{f.mine!.toLocaleString('en-US')} held{yours ? ', and you run it' : ''}</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'firmShares', firm: kind, id: f.id, deal: 'sell', shares: n })}>Sell {n.toLocaleString('en-US')} for {formatDollars(firmProceeds(game, f, n))}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {lots.length > 0 && (
          <>
            <h3>On the Exchange</h3>
            <ul className="plain sale-list">
              {lots.map(([id, held]) => {
                const i = instrument(id)!;
                const n = lotsFor(id, held);
                return (
                  <li key={id} className="sale-shares">
                    <span>{i.short} <span className="quiet small">{held} {held === 1 ? 'lot' : 'lots'}</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'tradeAsset', id, lots: -n })}>Sell {n} {n === 1 ? 'lot' : 'lots'}, about {formatDollars(n * i.lot * (x.prices[id] ?? i.base))}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {(shorts.length > 0 || firmShorts.length > 0) && (
          <>
            <h3>Sold short</h3>
            <ul className="plain sale-list">
              {firmShorts.map((key) => {
                const { kind, f } = firmAt(game, key)!;
                const [n, equity] = [shortOfFirm(game, key)!.shares, firmShortEquity(game, key)];
                return (
                  <li key={key} className="sale-shares">
                    <span>{f.name} <span className="quiet small">short {n.toLocaleString('en-US')} shares, your broker holds the margin</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'firmCover', firm: kind, id: f.id, shares: n })}>Buy in {n.toLocaleString('en-US')}, frees about {formatDollars(equity)}</button>
                    </span>
                  </li>
                );
              })}
              {shorts.map(([id, lots, equity]) => {
                const i = instrument(id)!;
                const n = coverFor(lots, equity);
                return (
                  <li key={id} className="sale-shares">
                    <span>{i.short} <span className="quiet small">short {lots} {lots === 1 ? 'lot' : 'lots'}, your broker holds the margin</span></span>
                    <span className="sale-lot">
                      <button className="secondary small" onClick={() => act({ type: 'coverShort', id, lots: n })}>Buy in {n} {n === 1 ? 'lot' : 'lots'}, frees about {formatDollars((equity * n) / lots)}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {works.length > 0 && (
          <>
            <h3>Works</h3>
            <ul className="plain sale-list">
              {works.map((w) => (
                <li key={w.id} className="sale-shares">
                  <span>{w.name} <span className="quiet small">sold with its company, less its bonds</span></span>
                  <span className="sale-lot"><button className="secondary small" onClick={() => act({ type: 'sellWorks', id: w.id })}>Sell for {formatDollars(saleProceeds(game, w) * yourPart(companyOf(game, w)!))}</button></span>
                </li>
              ))}
            </ul>
          </>
        )}
        {owned.length > 0 && (
          <>
            <h3>Possessions</h3>
            <ul className="plain sale-list">
              {owned.map(({ key: id, label, value, upkeep }) => (
                <li key={id} className="sale-shares">
                  <span>{label} <span className="quiet small">{upkeep ? `saves ${formatDollars(upkeep)} a month, ` : ''}costs standing</span></span>
                  <span className="sale-lot"><button className="secondary small" onClick={() => act({ type: 'sellItem', item: id as ItemId })}>Sell for {formatDollars(value)}</button></span>
                </li>
              ))}
            </ul>
          </>
        )}
    </>
  );
}
