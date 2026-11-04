import { Fragment, useState } from 'react';
import { SECTORS, currentIncome, instrumentsOf, ownership, quote } from '../sim/game';
import type { Action, GameState, InstrumentDef } from '../sim/types';
import { REGION_LABEL, SECTOR_LABEL } from './labels';
import { DetailPanel } from './DetailPanel';
import { formatPounds } from './format';
import { Sparkline } from './Sparkline';

const LOT_SIZES = [1, 10, 50, 100, 500, 1000];

/** The Exchange: every instrument on one screen, with trading in place. */
export function MarketTable({ game, act }: { game: GameState; act: (a: Action) => void }) {
  const [lot, setLot] = useState(10);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <section className="panel exchange" aria-labelledby="exchange-title">
      <div className="panel-head">
        <h2 id="exchange-title">The Exchange</h2>
        <div className="lots" role="group" aria-label="Trade size">
          <span className="label">Lot size</span>
          {LOT_SIZES.map((n) => (
            <button key={n} className={n === lot ? 'chip active' : 'chip'} onClick={() => setLot(n)}>{n.toLocaleString('en-GB')}</button>
          ))}
        </div>
      </div>
      <div className="table-scroll">
        <table className="market-table">
          <thead>
            <tr>
              <th scope="col">Instrument</th>
              <th scope="col">Country</th>
              <th scope="col" className="num">Price</th>
              <th scope="col" className="num">1 mo</th>
              <th scope="col" className="num">12 mo</th>
              <th scope="col">Last 3 years</th>
              <th scope="col" className="num">Yield</th>
              <th scope="col" className="num">Short</th>
              <th scope="col" className="num">You hold</th>
              <th scope="col" className="num">Value</th>
              <th scope="col" className="num">Gain</th>
              <th scope="col"><span className="sr-only">Trade</span></th>
            </tr>
          </thead>
          <tbody>
            {SECTORS.map((sector) => {
              const group = instrumentsOf(game).filter((i) => i.sector === sector);
              if (group.length === 0) return null;
              return [
                <tr key={sector} className="group-row">
                  <th colSpan={12} scope="rowgroup">{SECTOR_LABEL[sector]}</th>
                </tr>,
                ...group.map((inst) => (
                  <Fragment key={inst.id}>
                    <Row inst={inst} game={game} lot={lot} act={act} expanded={open.has(inst.id)} toggle={() => toggle(inst.id)} />
                    {open.has(inst.id) && (
                      <tr className="detail-row">
                        <td colSpan={12}><DetailPanel inst={inst} game={game} /></td>
                      </tr>
                    )}
                  </Fragment>
                )),
              ];
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function pct(now: number, then: number | undefined): number | null {
  if (then === undefined || then === 0) return null;
  return (now - then) / then;
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="quiet">–</span>;
  const cls = value > 0.0005 ? 'up' : value < -0.0005 ? 'down' : 'quiet';
  return <span className={cls}>{value > 0 ? '+' : ''}{(value * 100).toFixed(1)}%</span>;
}

interface RowProps {
  inst: InstrumentDef;
  game: GameState;
  lot: number;
  act: (a: Action) => void;
  expanded: boolean;
  toggle: () => void;
}

function Row({ inst, game, lot, act, expanded, toggle }: RowProps) {
  const m = game.markets[inst.id]!;
  const held = game.holdings[inst.id];
  const sellUnits = Math.min(lot, held?.units ?? 0);
  const buyCost = lot * quote(m, lot);
  const share = ownership(game, inst.id);
  const value = held ? held.units * m.price : 0;
  const gain = held ? value - held.costBasis : 0;
  const income = currentIncome(game, inst);
  const yieldPct = income > 0 ? (income / m.price) * 100 : null;

  return (
    <tr className={expanded ? 'expanded' : ''}>
      <th scope="row" className="inst">
        <button className="inst-toggle" aria-expanded={expanded} onClick={toggle} title={expanded ? 'Hide details' : 'Show accounts and details'}>
          <span className="caret" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
          <span className="inst-name">
            {inst.name}
            {m.defaulted && <span className="badge">In default</span>}
          </span>
        </button>
        <span className="inst-meta" title={inst.blurb}>{inst.unit}</span>
      </th>
      <td className="country">{REGION_LABEL[inst.region]}</td>
      <td className="num strong">{formatPounds(m.price)}</td>
      <td className="num"><Change value={pct(m.price, m.history.at(-2))} /></td>
      <td className="num"><Change value={pct(m.price, m.history.at(-13))} /></td>
      <td><Sparkline values={m.history.slice(-36)} width={96} height={30} label={`${inst.name} price, last three years`} /></td>
      <td className="num">{yieldPct === null ? <span className="quiet">–</span> : `${yieldPct.toFixed(1)}%`}</td>
      <td className="num">{m.shortInterest > 0 ? m.shortInterest.toLocaleString('en-GB') : <span className="quiet">–</span>}</td>
      <td className="num">
        {held ? (
          <>
            {held.units.toLocaleString('en-GB')}
            {share >= 0.01 && <span className="sub">{Math.round(share * 100)}% of float</span>}
          </>
        ) : <span className="quiet">–</span>}
      </td>
      <td className="num">{held ? formatPounds(value) : <span className="quiet">–</span>}</td>
      <td className="num">{held ? <span className={gain >= 0 ? 'up' : 'down'}>{gain >= 0 ? '+' : ''}{formatPounds(gain)}</span> : <span className="quiet">–</span>}</td>
      <td className="trade">
        <button
          className="buy"
          disabled={game.finished || buyCost > game.cash}
          title={`Costs about ${formatPounds(buyCost)} including market impact`}
          onClick={() => act({ type: 'buy', instrumentId: inst.id, units: lot })}
        >
          Buy
        </button>
        <button
          className="sell"
          disabled={game.finished || sellUnits === 0}
          onClick={() => act({ type: 'sell', instrumentId: inst.id, units: sellUnits })}
        >
          Sell
        </button>
      </td>
    </tr>
  );
}
