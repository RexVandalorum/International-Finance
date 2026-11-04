import type { ReactNode } from 'react';
import { bondFigures, commodityFigures, companyFigures, priceRange } from '../sim/accounts';
import { currentIncome, rivalDef } from '../sim/game';
import type { GameState, InstrumentDef, MarketState } from '../sim/types';
import { formatCompact, formatPct, formatPounds } from './format';
import { Sparkline } from './Sparkline';

/** Everything an investor of the day could find out about one instrument. */
export function DetailPanel({ inst, game }: { inst: InstrumentDef; game: GameState }) {
  const m = game.markets[inst.id]!;
  return (
    <div className="detail">
      <MarketBlock inst={inst} game={game} m={m} />
      {inst.company && <CompanyBlocks inst={inst} m={m} />}
      {inst.bond && <BondBlock inst={inst} game={game} m={m} />}
      {inst.commodity && <CommodityBlock inst={inst} m={m} />}
      {!inst.company && !inst.bond && !inst.commodity && (
        <section className="detail-block">
          <h3>Accounts</h3>
          <p className="quiet">No accounts have been published yet.</p>
        </section>
      )}
    </div>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {rows.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

function MarketBlock({ inst, game, m }: { inst: InstrumentDef; game: GameState; m: MarketState }) {
  const y1 = priceRange(m, 12);
  const all = priceRange(m, m.history.length);
  const held = game.holdings[inst.id]?.units ?? 0;
  const rivals = game.rivals
    .filter((r) => (r.holdings[inst.id] ?? 0) > 0)
    .map((r) => [`${rivalDef(game, r.id).name} holds`, `${(r.holdings[inst.id] ?? 0).toLocaleString('en-GB')} (${formatPct((r.holdings[inst.id] ?? 0) / m.float, 0)})`] as [string, string]);
  const income = currentIncome(game, inst);
  return (
    <section className="detail-block">
      <h3>Market</h3>
      <Facts
        rows={[
          ['Price', `${formatPounds(m.price)} ${inst.unit}`],
          ['12-month range', `${formatPounds(y1.low)} to ${formatPounds(y1.high)}`],
          ['Range since 1844', `${formatPounds(all.low)} to ${formatPounds(all.high)}`],
          [inst.commodity ? 'Traded on the market' : inst.bond ? 'Bonds in public hands' : 'Shares in issue', m.float.toLocaleString('en-GB')],
          ...(m.shortInterest > 0 ? [['Sold short', m.shortInterest.toLocaleString('en-GB')] as [string, string]] : []),
          ['You hold', held > 0 ? `${held.toLocaleString('en-GB')} (${formatPct(held / m.float, 1)})` : 'None'],
          ...rivals,
          ...(inst.commodity ? [] : [[inst.bond ? 'Coupon paid' : 'Dividend', m.defaulted ? 'Suspended' : `${formatPounds(income)} a year`] as [string, string]]),
        ]}
      />
    </section>
  );
}

function CompanyBlocks({ inst, m }: { inst: InstrumentDef; m: MarketState }) {
  const c = inst.company!;
  const f = companyFigures(inst, m)!;
  const reports = m.reports.slice(-6).reverse();
  const coverWarn = f.dividendCover !== null && f.dividendCover < 1;
  return (
    <>
      <section className="detail-block">
        <h3>Capital and valuation</h3>
        <Facts
          rows={[
            ['Nominal value', `${formatPounds(c.par)} a share`],
            ['Paid-up capital', formatCompact(f.paidUpCapital)],
            ['Loans and debentures', c.debt > 0 ? `${formatCompact(c.debt)} at ${formatPct(c.debtRate)}` : 'None'],
            ['Market value', formatCompact(f.marketCap)],
            ['Earnings per share (last year)', f.trailingEps === null ? '–' : formatPounds(f.trailingEps)],
            ['Price to earnings', f.priceEarnings === null ? '–' : `${f.priceEarnings.toFixed(1)} years' purchase`],
            ['Dividend yield', formatPct(f.dividendYield)],
            ['Dividend cover', f.dividendCover === null ? '–' : <span className={coverWarn ? 'down' : ''}>{f.dividendCover.toFixed(2)}×{coverWarn ? ' paying out more than it earns' : ''}</span>],
          ]}
        />
      </section>


      <section className="detail-block">
        <h3>{c.revenueLabel}, monthly returns</h3>
        <Sparkline values={m.receipts} width={260} height={60} label={`${inst.name} monthly receipts`} />
        <Facts
          rows={[
            ['Last 12 months', f.receiptsLast12 === null ? '–' : formatCompact(f.receiptsLast12)],
            ['Against the year before', f.receiptsGrowth === null ? '–' : <span className={f.receiptsGrowth >= 0 ? 'up' : 'down'}>{f.receiptsGrowth >= 0 ? '+' : ''}{formatPct(f.receiptsGrowth)}</span>],
            ...Object.entries(c.facts),
          ]}
        />
      </section>

      <section className="detail-block full">
        <h3>Half-yearly accounts</h3>
        <div className="table-scroll">
          <table className="accounts">
            <thead>
              <tr>
                <th scope="col">Half year</th>
                <th scope="col" className="num">{c.revenueLabel}</th>
                <th scope="col" className="num">{c.expenseLabel}</th>
                <th scope="col" className="num">Interest</th>
                <th scope="col" className="num">Net earnings</th>
                <th scope="col" className="num">Per share</th>
                <th scope="col" className="num">Dividend</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={`${r.year}-${r.half}`}>
                  <th scope="row">{r.half === 1 ? 'Jan to Jun' : 'Jul to Dec'} {r.year}</th>
                  <td className="num">{formatCompact(r.revenue)}</td>
                  <td className="num">{formatCompact(r.expenses)}</td>
                  <td className="num">{r.interest > 0 ? formatCompact(r.interest) : '–'}</td>
                  <td className="num">{formatCompact(r.netEarnings)}</td>
                  <td className="num">{formatPounds(r.eps)}</td>
                  <td className={`num ${r.dividend > r.eps ? 'down' : ''}`}>{formatPounds(r.dividend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="quiet small">Working expense ratio {formatPct(c.opRatio, 0)}. A dividend shown in red is larger than that half year's earnings.</p>
      </section>
    </>
  );
}

function BondBlock({ inst, game, m }: { inst: InstrumentDef; game: GameState; m: MarketState }) {
  const b = inst.bond!;
  const f = bondFigures(game, inst, m)!;
  return (
    <section className="detail-block wide">
      <h3>The borrower</h3>
      <div className="two-col">
        <Facts
          rows={[
            ['Status', m.defaulted ? <span className="down">In default</span> : 'Paying'],
            ['Coupon', `${formatPct(f.couponRate)} on the nominal`],
            ['Current yield', f.currentYield === null ? 'Nothing is being paid' : formatPct(f.currentYield, 2)],
            ['Yield over consols', f.spreadOverConsols === null ? '–' : `${f.spreadOverConsols >= 0 ? '+' : ''}${f.spreadOverConsols.toFixed(2)} points`],
            ['Redemption', b.redemption],
          ]}
        />
        <Facts
          rows={[
            ['Nominal outstanding', formatCompact(f.nominal)],
            ['Market value of the loan', formatCompact(f.marketValue)],
            ['Yearly interest on this loan', formatCompact(f.annualInterestBill)],
            ["Government's yearly revenue", formatCompact(b.revenue)],
            ['Interest as a share of revenue', <span className={f.debtService > 0.4 ? 'down' : ''}>{formatPct(f.debtService, 0)}</span>],
            ['Payment record', b.record],
          ]}
        />
      </div>
    </section>
  );
}

function CommodityBlock({ inst, m }: { inst: InstrumentDef; m: MarketState }) {
  const c = inst.commodity!;
  const f = commodityFigures(inst, m)!;
  return (
    <section className="detail-block wide">
      <h3>Supply</h3>
      <Facts
        rows={[
          ['Stocks in warehouses (estimated)', `${f.stocks.toLocaleString('en-GB')} ${c.stockUnit}`],
          ['Usual monthly consumption', `${c.monthlyUse.toLocaleString('en-GB')} ${c.stockUnit}`],
          ['Months of supply in hand', <span className={f.monthsOfSupply < 1.5 ? 'down' : ''}>{f.monthsOfSupply.toFixed(1)}</span>],
          ['Where it comes from', c.source],
        ]}
      />
    </section>
  );
}
