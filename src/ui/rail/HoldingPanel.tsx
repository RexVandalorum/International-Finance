import { useState } from 'react';
import { BOARD, PLAYER } from '../../sim/rail/control';
import {
  bidPrice, firmOf, holdingAssets, HOLDING_MAX, holdingOf, holdingRoads, holdingsNow, holdingWorth, isPartner, lower, outbidFor, PARTNER_PREMIUM, PARTNER_SHARE,
  saleOf, SELF_SALE_NOTORIETY, sponsorOf, steerProblem, STOCK_COST, stockDeal, TENDER_PREMIUM, tenderFor, TRUST_RATE, type HoldingStatus,
} from '../../sim/rail/holding';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { Help, IconButton } from './Icons';
import { baronColor, type Selection } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  onSelect: (s: Selection) => void;
}

const STATUS: Record<HoldingStatus, string> = { buying: 'Buying roads', holding: 'Buying nothing', selling: 'Selling out', failed: 'Failed' };
const LOTS = [100, 1000, 5000];
const count = (n: number) => Math.round(n).toLocaleString('en-US');
/** A price for one share, to the eighth where it has one. */
const each = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** What you can do about a holding company: outbid it, sell to it, buy its block, deal in its stock and name its next road. */
export function HoldingTiles({ network, game, act, firm }: Omit<Props, 'onSelect'> & { firm: string }) {
  const [road, setRoad] = useState('');
  const [next, setNext] = useState('');
  const f = firmOf(game, firm);
  const co = holdingOf(game, firm);
  if (!f || !co || co.ended) return null;
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const who = lower(f.name);
  const partner = isPartner(game, firm);
  const tiles: ActionTile[] = [];

  const bid = outbidFor(game, firm);
  if (bid) {
    tiles.push({
      id: 'outbid', icon: 'double', title: 'Outbid it', sub: formatDollarsCompact(bid.cost), off: !!bid.why,
      tip: bullets(`It offers ${each(bidPrice(game.companies[bid.railroad]!, co.bid!.premium))} a share, and you ${each(bid.price)}`, `The directors have ${count(bid.shares)} shares to sell`, 'It may raise you, up to a limit it keeps to itself', 'If it will go no higher, you get the block and the chair'),
      body: (
        <div className="pool-actions">
          <IconButton icon="double" text={`Bid ${each(bid.price)}`} label={`Bid ${each(bid.price)} a share for the ${short(bid.railroad)}`} disabled={!!bid.why}
            tip={bid.why ?? `Costs ${formatDollars(bid.cost)} if it lets you have the road, and nothing if it raises you`} onClick={() => act({ type: 'holdingOutbid', firm })} />
        </div>
      ),
    });
  }

  const sale = saleOf(game, firm);
  if (sale) {
    tiles.push({
      id: 'block', icon: 'buy', title: 'Buy its block', sub: formatDollarsCompact(sale.cost), off: !!sale.why,
      tip: bullets(`${count(sale.shares)} shares at ${each(sale.price)}, against ${each(game.companies[sale.railroad]!.price)} in the market`, sale.chair && 'The chair comes with them', `Goes to someone else in ${sale.months} month${sale.months === 1 ? '' : 's'}`),
      body: (
        <div className="pool-actions">
          <IconButton icon="buy" text={`Pay ${formatDollars(sale.cost)}`} label={`Buy ${who}'s ${short(sale.railroad)} shares`} disabled={!!sale.why}
            tip={sale.why ?? (sale.chair ? 'The shares and the chair are yours at once' : 'The shares are yours at once')} onClick={() => act({ type: 'holdingBlock', firm })} />
        </div>
      ),
    });
  }

  const wanted = Object.keys(game.holdings).flatMap((id) => {
    const t = game.holdings[id]! > 0 ? tenderFor(game, firm, id) : '';
    return typeof t === 'string' ? [] : [{ id, ...t }];
  });
  const offer = wanted.find((w) => w.id === road) ?? wanted[0];
  if (offer) {
    const market = game.companies[offer.id]!.price;
    tiles.push({
      id: 'tender', icon: 'sell', title: 'Sell it your shares', sub: `${wanted.length} road${wanted.length === 1 ? '' : 's'} wanted`,
      tip: bullets('It takes a whole block at one price', 'It gives its bid for a road it is bidding for, and last month\'s price for others', `For the chair of a road you run it gives ${formatPct(partner ? PARTNER_PREMIUM : TENDER_PREMIUM, 0)} over`),
      body: (
        <div>
          {wanted.length > 1 && (
            <select value={offer.id} onChange={(e) => setRoad(e.target.value)} aria-label="Road to sell">
              {wanted.map((w) => <option key={w.id} value={w.id}>{short(w.id)}</option>)}
            </select>
          )}
          <p className="small">{count(offer.shares)} {short(offer.id)} shares at {each(offer.price)}, against {each(market)} in the market.</p>
          <div className="pool-actions">
            <IconButton icon="sell" text={`Take ${formatDollars(offer.shares * offer.price)}`} label={`Sell ${who} your ${short(offer.id)} shares`}
              tip={bullets(offer.shares < (game.holdings[offer.id] ?? 0) && 'It wants no more than this', offer.chair && 'You lose the chair', offer.chair && partner && `You are on both sides of the bargain. Notoriety +${SELF_SALE_NOTORIETY}`) || 'Paid in cash at once'}
              onClick={() => act({ type: 'holdingTender', firm, railroad: offer.id })} />
          </div>
        </div>
      ),
    });
  }

  const deal = (n: number) => {
    const d = stockDeal(game, firm, n);
    const why = typeof d === 'string' ? d : null;
    return (
      <IconButton key={n} icon={n > 0 ? 'buy' : 'sell'} text={count(Math.abs(n))} label={`${n > 0 ? 'Buy' : 'Sell'} ${count(Math.abs(n))} shares of ${who}`} disabled={!!why}
        tip={why ?? `${n > 0 ? 'Costs' : 'Brings'} ${formatDollars((d as { amount: number }).amount)}`} onClick={() => act({ type: 'holdingStock', firm, shares: n })} />
    );
  };
  tiles.push({
    id: 'stock', icon: 'stock', title: 'Its own stock', sub: `${each(Math.round(co.price * 100) / 100)} a share`, done: partner,
    tip: bullets(`You hold ${count(co.mine)} of ${count(co.shares)} shares`, `${formatPct(PARTNER_SHARE, 0)} makes you a partner. It leaves your roads alone and buys the road you name`, `${formatPct(HOLDING_MAX, 0)} is the most you can gather`, `The broker takes ${formatPct(STOCK_COST, 2)}`),
    body: (
      <div>
        {co.mine > 0 && <p className="small">{count(co.mine)} shares, {formatPct(co.mine / co.shares)} of it, worth {formatDollars(co.mine * co.price)}. They cost you {formatDollars(co.cost)}.</p>}
        <div className="pool-actions" role="group" aria-label="Buy">{LOTS.map((n) => deal(n))}</div>
        {co.mine > 0 && <div className="pool-actions" role="group" aria-label="Sell">{[...LOTS.filter((n) => n < co.mine), co.mine].map((n) => deal(-n))}</div>}
      </div>
    ),
  });

  if (partner && co.status === 'buying') {
    const open = [...network.railroads.keys()].filter((id) => game.companies[id] && steerProblem(game, firm, id) === null).sort((a, b) => short(a).localeCompare(short(b)));
    const pick = open.includes(next) ? next : open[0];
    tiles.push({
      id: 'steer', icon: 'route', title: 'Name its next road', sub: co.next ? short(co.next) : 'None named', done: !!co.next,
      tip: bullets('It goes after the road you name before any other it has in mind', 'It can bid only for a road with an independent board, and only what it can pay for', 'Buy the road\'s shares first and sell them to it at its price'),
      body: pick ? (
        <div className="pool-actions">
          <select value={pick} onChange={(e) => setNext(e.target.value)} aria-label="Road to go after">
            {open.map((id) => <option key={id} value={id}>{short(id)}</option>)}
          </select>
          <IconButton icon="route" text="Name it" label={`Send ${who} after the ${short(pick)}`} tip="It bids within a few months" onClick={() => act({ type: 'holdingSteer', firm, railroad: pick })} />
          {co.next && <IconButton icon="refuse" text="Withdraw" label="Withdraw the name" tip="Let it choose for itself" onClick={() => act({ type: 'holdingSteer', firm, railroad: null })} />}
        </div>
      ) : <p className="quiet small">It can buy no road now.</p>,
    });
  }
  return <ActionTiles tiles={tiles} label={f.name} />;
}

/** What it is after this month, in one line. */
function Doing({ network, game, firm, onSelect }: Omit<Props, 'act'> & { firm: string }) {
  const co = holdingOf(game, firm)!;
  const id = co.bid?.railroad ?? co.sale?.railroad;
  const c = id ? game.companies[id] : undefined;
  if (!id || !c) return <>{STATUS[co.status]}</>;
  const link = <button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{network.railroads.get(id)?.short ?? id}</button>;
  if (co.sale) return <>Selling the {link} at {each(bidPrice(c, -co.sale.discount))}</>;
  return co.bid!.hostile ? <><strong>Buying into your {link}</strong> at {each(bidPrice(c, co.bid!.premium))}</> : <>Bidding {each(bidPrice(c, co.bid!.premium))} for the {link}</>;
}

/** A holding company's own page, in place of a baron's. */
export function HoldingPage({ network, game, act, onSelect, firm }: Props & { firm: string }) {
  const f = firmOf(game, firm)!;
  const co = holdingOf(game, firm);
  const head = sponsorOf(game, firm);
  const roads = Object.keys(game.companies).filter((id) => (game.companies[id]!.stakes[firm] ?? 0) > 0)
    .sort((a, b) => Number(game.companies[b]!.controller === firm) - Number(game.companies[a]!.controller === firm));
  return (
    <section className="panel rail-detail" aria-label={`${f.name} details`}>
      <p className="label">Holding company{co ? ` · ${co.ended ? 'Wound up' : STATUS[co.status].toLowerCase()}` : f.arrives ? ` · formed in ${f.arrives}` : ''}</p>
      <h2><span className="swatch" style={{ background: baronColor(network, firm) }} />{f.name}<Help topic="holding" /></h2>
      <p>{f.blurb}</p>
      {co && !co.ended && (
        <>
          <p className="small"><Doing network={network} game={game} firm={firm} onSelect={onSelect} />.</p>
          <HoldingTiles network={network} game={game} act={act} firm={firm} />
          <dl className="facts">
            {([
              ['Run for', head ? <button className="link" onClick={() => onSelect({ kind: 'baron', id: head.id })}>{head.name}</button> : 'Its bankers'],
              ['Railroads Controlled', String(holdingRoads(game, firm).length)],
              ['Its Stocks at the Market', formatDollars(holdingAssets(game, firm))],
              ['Ready Money', formatDollars(game.baronCash[firm] ?? 0)],
              [`${formatPct(TRUST_RATE, 0)} Trust Bonds`, formatDollars(co.bonds)],
              ['Worth a Share', formatDollars(Math.max(0, holdingWorth(game, firm) / co.shares))],
            ] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {roads.length > 0 && (
            <ul className="plain">
              {roads.map((id) => {
                const c = game.companies[id]!;
                return <li key={id}><button className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{network.railroads.get(id)?.name ?? id}</button><span className="quiet"> · {formatPct(c.stakes[firm]! / c.shares)}{c.controller === firm ? '' : c.controller === PLAYER ? ', in your chair' : c.controller === BOARD ? ', no chair' : ''}</span></li>;
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

/** The holding companies in business, in the Politics drawer beside the pools. */
export function HoldingsPanel({ network, game, act, onSelect }: Props) {
  const list = holdingsNow(game);
  if (!list.length) return null;
  return (
    <section className="panel pools" aria-labelledby="holdings-title">
      <h2 id="holdings-title">Holding Companies<Help topic="holding" /></h2>
      {list.map(({ firm }) => (
        <div key={firm.id} className="pool-card">
          <p className="small"><button className="link" onClick={() => onSelect({ kind: 'baron', id: firm.id })}><strong>{firm.name}</strong></button> · <Doing network={network} game={game} firm={firm.id} onSelect={onSelect} /></p>
          <HoldingTiles network={network} game={game} act={act} firm={firm.id} />
        </div>
      ))}
    </section>
  );
}
