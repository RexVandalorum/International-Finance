import { AgentWordBox } from './AgentWord';
import { useState } from 'react';
import {
  BAD_TRAITS, brokerIncome, brokerWorth, BROKER_ORDER, BROKERS, commissionRate, depositProblem, effectiveRisk, feeRate, GOOD_TRAITS, hireBrokerProblem, houseOpen, RISK_LEVELS, withdrawProblem,
  type BrokerHouse, type BrokerId,
} from '../../sim/rail/broker';
import { INSTRUMENTS, KIND_LABEL, exchangeOf, type AssetKind } from '../../sim/rail/exchange';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { Help } from './Icons';

// Your broker: a house you hire to manage money for you. A lump sum to start,
// so much a month if you like, and a slider for how bold he is to be.

const MONTHLY = [0, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000];
const pctFee = (n: number) => `${(n * 100).toFixed(n < 0.01 ? 2 : 1)}%`;

function RiskSlider({ risk, setRisk }: { risk: number; setRisk: (r: number) => void }) {
  return (
    <div className="risk-slider">
      <input type="range" min={1} max={5} step={1} value={risk} aria-label="How bold he is to be" aria-valuetext={RISK_LEVELS[risk - 1]!.label} onChange={(e) => setRisk(Number(e.target.value))} />
      <div className="risk-stops" aria-hidden="true">{RISK_LEVELS.map((r, k) => <span key={r.label} className={k + 1 === risk ? 'on' : ''}>{r.label}</span>)}</div>
      <p className="small"><strong>{RISK_LEVELS[risk - 1]!.label}.</strong> {RISK_LEVELS[risk - 1]!.text}</p>
    </div>
  );
}

function Traits({ h }: { h: BrokerHouse }) {
  return (
    <ul className="plain broker-traits small">
      <li><span className="up">+ {GOOD_TRAITS[h.good].label}.</span> {GOOD_TRAITS[h.good].text}</li>
      <li><span className="down">− {BAD_TRAITS[h.bad].label}.</span> {BAD_TRAITS[h.bad].text}</li>
    </ul>
  );
}

const SHUT_KEY = 'international-finance:rail:brokerShut';

function loadShut(): boolean {
  try {
    return localStorage.getItem(SHUT_KEY) === '1';
  } catch {
    return false;
  }
}

/** One line on the account, for the folded header. */
export function brokerLine(game: RailGameState): string {
  const a = game.broker;
  if (!a) return 'No account';
  if (a.frozen) return `${BROKERS[a.house].name} failed`;
  const worth = brokerWorth(game);
  const gain = worth + a.takenOut - a.paidIn;
  const pct = a.paidIn > 0 ? ` (${gain >= 0 ? '+' : '−'}${(Math.abs(gain) / a.paidIn * 100).toFixed(1)}%)` : '';
  return `Worth ${formatDollars(worth)} · ${gain >= 0 ? 'up' : 'down'} ${formatDollars(Math.abs(gain))}${pct} · ${formatDollars(brokerIncome(game))} a year in income`;
}

export function BrokerPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [shut, setShutState] = useState(loadShut);
  const setShut = (v: boolean) => {
    setShutState(v);
    try {
      localStorage.setItem(SHUT_KEY, v ? '1' : '0');
    } catch {
      // Only a convenience.
    }
  };
  return (
    <section className={`panel broker${shut ? ' shut' : ''}`}>
      <h2 className="fold-head">
        <button type="button" className="fold-toggle" aria-expanded={!shut} data-tip={shut ? 'Show your broker' : 'Fold away your broker'} onClick={() => setShut(!shut)}>
          <span aria-hidden="true">{shut ? '▸' : '▾'}</span> Your Broker
        </button>
        <Help topic="broker" />
        {game.broker && <AgentWordBox from="broker" />}
        {shut && <span className="fold-sum quiet small">{brokerLine(game)}</span>}
      </h2>
      {!shut && (game.broker ? <Account game={game} act={act} /> : <Hire game={game} act={act} />)}
    </section>
  );
}

/** The broker's desk without its panel: the account if you have one, else the houses to hire. */
export function BrokerDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  return game.broker ? <Account game={game} act={act} /> : <Hire game={game} act={act} />;
}

function Hire({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const open = BROKER_ORDER.filter((id) => houseOpen(game, BROKERS[id]));
  const [pick, setPick] = useState<BrokerId | ''>('');
  const [amount, setAmount] = useState(25_000);
  const [monthly, setMonthly] = useState(0);
  const [risk, setRisk] = useState(3);
  const h = pick ? BROKERS[pick] : undefined;
  const problem = pick ? hireBrokerProblem(game, pick, amount) : 'Choose a house.';
  return (
    <>
      <ul className="plain broker-houses">
        {open.map((id) => {
          const b = BROKERS[id];
          return (
            <li key={id} className={pick === id ? 'picked' : ''}>
              <label className="broker-house">
                <input type="radio" name="broker-house" checked={pick === id} onChange={() => { setPick(id); setAmount((a) => Math.max(a, b.minimum)); }} />
                <span>
                  <strong data-tip={b.blurb}>{b.name}</strong> <span className="quiet small">fee {pctFee(feeRate(b))} a year, commission {pctFee(commissionRate(b))}, from {formatDollars(b.minimum)}</span>
                  <Traits h={b} />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {h && (
        <div className="broker-form">
          <label className="desk-row"><span>To start</span><span className="broker-pair"><input type="number" min={h.minimum} step={1000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /><span className="small quiet">of {formatDollars(game.cash)} in hand</span></span></label>
          <label className="desk-row"><span>Each month</span>
            <select value={monthly} onChange={(e) => setMonthly(Number(e.target.value))}>{MONTHLY.map((m) => <option key={m} value={m}>{m ? formatDollars(m) : 'Nothing more'}</option>)}</select>
          </label>
          <RiskSlider risk={risk} setRisk={setRisk} />
          <div className="broker-go">
            <button className="primary" disabled={!!problem} data-tip={problem ?? `Pay in ${formatDollars(amount)} now${monthly ? ` and ${formatDollars(monthly)} a month` : ''}`} onClick={() => act({ type: 'hireBroker', house: h.id, amount, risk, monthly })}>Open the account</button>
            {problem && <span className="small down">{problem}</span>}
          </div>
        </div>
      )}
    </>
  );
}

function Account({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const a = game.broker!;
  const h = BROKERS[a.house];
  const [sum, setSum] = useState(10_000);
  const worth = brokerWorth(game);
  const gain = worth + a.takenOut - a.paidIn;
  if (a.frozen) {
    return (
      <>
        <p className="small down"><strong>{h.name}</strong> has failed. The receiver will pay you {formatDollars(a.frozen.pays)} on your account in {a.frozen.months} month{a.frozen.months === 1 ? '' : 's'}.</p>
      </>
    );
  }
  const x = exchangeOf(game);
  const byKind = new Map<AssetKind, number>();
  for (const [id, lots] of Object.entries(a.held)) {
    const i = INSTRUMENTS.find((z) => z.id === id);
    if (i) byKind.set(i.kind, (byKind.get(i.kind) ?? 0) + lots * i.lot * (x.prices[id] ?? i.base));
  }
  const risk = effectiveRisk(a);
  return (
    <>
      <p className="small"><strong data-tip={h.blurb}>{h.name}</strong> manages your account.</p>
      <Traits h={h} />
      <dl className="desk-facts small">
        <div><dt>Worth</dt><dd><strong>{formatDollars(worth)}</strong></dd></div>
        <div><dt>Paid in</dt><dd>{formatDollars(a.paidIn)}{a.takenOut ? `, taken out ${formatDollars(a.takenOut)}` : ''}</dd></div>
        <div><dt>{gain >= 0 ? 'Gained' : 'Lost'}</dt><dd className={gain >= 0 ? 'up' : 'down'}>{formatDollars(Math.abs(gain))}</dd></div>
        <div><dt>Pays a year</dt><dd>{formatDollars(brokerIncome(game))}</dd></div>
        <div><dt>Fees so far</dt><dd>{formatDollars(a.fees)}</dd></div>
        <div><dt>In cash</dt><dd>{formatDollars(a.cash)}</dd></div>
      </dl>
      {worth > 0 && (
        <div className="mix-bar broker-mix" role="img" aria-label={[...byKind].map(([k, v]) => `${KIND_LABEL[k]} ${formatPct(v / worth, 0)}`).join(', ')}>
          {(['government', 'corporate', 'stock', 'commodity'] as AssetKind[]).map((k) => <span key={k} className={`k-${k}`} style={{ width: `${((byKind.get(k) ?? 0) / worth) * 100}%` }} title={`${KIND_LABEL[k]} ${formatPct((byKind.get(k) ?? 0) / worth, 0)}`} />)}
        </div>
      )}
      <p className="quiet small">{(['government', 'corporate', 'stock', 'commodity'] as AssetKind[]).filter((k) => byKind.get(k)).map((k) => `${KIND_LABEL[k]} ${formatPct((byKind.get(k) ?? 0) / worth, 0)}`).join(' · ') || 'All in cash for now.'}
        {worth > 0 && a.cash / worth > 0.1 ? ' Everything is dealt in whole lots, so a small account cannot hold some of everything, and what he cannot place waits in cash.' : ''}</p>
      <div className="broker-form">
        <RiskSlider risk={a.risk} setRisk={(r) => act({ type: 'brokerSet', risk: r, monthly: a.monthly })} />
        {risk !== a.risk && <p className="small down">He runs it as {RISK_LEVELS[risk - 1]!.label.toLowerCase()}, whatever you say.</p>}
        <label className="desk-row"><span>Each month</span>
          <select value={a.monthly} onChange={(e) => act({ type: 'brokerSet', risk: a.risk, monthly: Number(e.target.value) })}>
            {[...new Set([...MONTHLY, a.monthly])].sort((p, q) => p - q).map((m) => <option key={m} value={m}>{m ? formatDollars(m) : 'Nothing more'}</option>)}
          </select>
        </label>
        <label className="desk-row"><span>Sum</span><span className="broker-pair"><input type="number" min={0} step={1000} value={sum} onChange={(e) => setSum(Number(e.target.value))} /></span></label>
        <div className="broker-go">
          <button className="secondary" disabled={!!depositProblem(game, sum)} data-tip={depositProblem(game, sum) ?? `${formatDollars(sum)} from your cash, for him to invest`} onClick={() => act({ type: 'brokerDeposit', amount: sum })}>Pay in</button>
          <button className="secondary" disabled={!!withdrawProblem(game, sum)} data-tip={withdrawProblem(game, sum) ?? 'He sells a little of everything to pay you'} onClick={() => act({ type: 'brokerWithdraw', amount: sum })}>Take out</button>
          <button className="link small" onClick={() => act({ type: 'brokerClose' })}>Close the account</button>
        </div>
      </div>
    </>
  );
}
