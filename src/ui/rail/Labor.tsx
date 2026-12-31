import { MenSection } from './LastYearsPanel';
import { inNation, nationOf } from '../../sim/rail/era';
import {
  benefitAvailable, benefitFrom, benefitLabel, benefitText, BENEFITS, BROWN_FROM, brotherhoods, canRecognize, DIFFERENTIALS, DISCIPLINE_LABEL, groupLabels, groupMorale, groupPay,
  GROUPS, HOURS_LABEL, organizedShare, scheduleBroken, totalPayroll, turnover, UNION_LABEL, USUAL_TURNOVER, workforce, benefitsCost,
  type CraftGroup, type Discipline, type Hours, type LaborPolicy, type UnionPolicy,
} from '../../sim/rail/labor';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { regionalPay } from '../../sim/rail/labor';
import { coin, coinRate, cur } from '../../sim/rail/money';
import { usualDay } from '../../sim/rail/regionWages';
import { roadWage } from '../../sim/rail/wageBook';
import { formatDollars } from '../format';
import { Help } from './Icons';
import { MenAndScale, moraleWord } from './Officers';

// The Labor Relations tab of a road you run: the men's temper and any strike,
// the general wage scale and conditions (the superintendent's levers), the
// men by trade and what each is paid, and the terms they work on: the
// differentials between the trades, the working day, discipline, benefits
// and the road's dealings with the brotherhoods, which are the owner's.

type Act = (a: RailAction) => void;

const signed = (x: number) => (Math.abs(x) < 0.001 ? 'the scale' : `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}%`);
const dayPay = (x: number) => (cur() === '£' ? `${Math.round(x * 20 * coinRate())}s` : `${coin(x, 2)}`);

/** What the going wage along the line is, where the map keeps one. */
function GoingWage({ game, railroad }: { game: RailGameState; railroad: string }) {
  if (!game.wages) return null;
  const wage = roadWage(game, railroad);
  const off = Math.round((wage - 1) * 100);
  return (
    <p className="small" data-tip={`A laborer's day in the country the line runs through. The road pays its men by it, so its running costs are ${off ? `about ${Math.abs(Math.round((regionalPay(wage) - 1) * 1000) / 10)}% ${off > 0 ? 'higher' : 'lower'} than` : 'near'} the usual for it`}>
      <span className="label">Going wage along the line</span> <strong>{dayPay(usualDay(game) * wage)}</strong> a day{off ? <span className={off > 0 ? 'down' : 'up'}> {signed(wage - 1)} on the country's usual</span> : null}
    </p>
  );
}

export function LaborRelations({ game, railroad, act }: { game: RailGameState; railroad: string; act: Act }) {
  const c = game.companies[railroad]!;
  const label = groupLabels(game.scenarioId);
  const set = (policy: LaborPolicy) => act({ type: 'setLabor', railroad, policy });
  const lines = workforce(game, railroad);
  const men = lines.reduce((s, l) => s + l.headcount, 0);
  const payroll = totalPayroll(game, railroad);
  const benefits = benefitsCost(game, railroad);
  const org = organizedShare(game);
  const unions = brotherhoods(game);
  const leaving = turnover(c);
  const policy = c.unions ?? 'tolerate';
  return (
    <section className="labor">
      <h3 data-tip="The men by trade, what each is paid, and the terms they work on. The general wage scale and conditions are the superintendent's, and the rest are yours.">Labor Relations<Help topic="labor" /></h3>
      {lines.length > 0 && men > 0 && (
        <p className="small">
          {men.toLocaleString('en-US')} men on the payroll, paid {formatDollars(payroll)} last month.
          {' '}<span className={leaving > USUAL_TURNOVER + 0.08 ? 'down' : 'quiet'}>About {Math.round(leaving * 100)}% of them leave in a year{leaving > USUAL_TURNOVER + 0.08 ? ', and green hands are slow and wreck trains' : ''}.</span>
        </p>
      )}
      <GoingWage game={game} railroad={railroad} />
      <MenAndScale game={game} railroad={railroad} act={act} />
      <h4>The men by trade</h4>
      {lines.length && men > 0 ? (
        <>
          <table className="accounts labor-table">
            <thead><tr><th>Trade</th><th>Men</th><th>A day</th><th>Last month</th></tr></thead>
            <tbody>
              {GROUPS.map((g) => {
                const rows = lines.filter((l) => l.group === g);
                if (!rows.length) return null;
                const m = groupMorale(c, g);
                return [
                  <tr key={g} className="labor-group"><th colSpan={4}>{label[g]} <span className={`small ${m < 0.45 ? 'down' : 'quiet'}`}>{moraleWord(m).toLowerCase()}, paid {signed(groupPay(c, g))}</span></th></tr>,
                  ...rows.map((l) => (
                    <tr key={l.id}><td>{l.label}</td><td>{l.headcount.toLocaleString('en-US')}</td><td>{dayPay(l.dailyPay)}</td><td>{formatDollars(l.monthlyPayroll)}</td></tr>
                  )),
                ];
              })}
            </tbody>
          </table>
        </>
      ) : <p className="quiet small">The payroll is counted after the road's first month of working.</p>}

      <h4 data-tip={`Each trade's pay against the general scale the superintendent sets${c.wageLevel ? `, now ${signed(c.wageLevel).replace('the scale', 'the going rate')}` : ''}. Paying one trade above the rest keeps its men, while paying one below the rest invites a walkout that the others join.`}>Pay scales</h4>
      {GROUPS.map((g) => (
        <label key={g} className="desk-row">
          <span>{label[g]}</span>
          <select value={c.payScale?.[g] ?? 0} onChange={(e) => set({ kind: 'payScale', group: g as CraftGroup, value: Number(e.target.value) })}>
            {DIFFERENTIALS.map((d) => <option key={d} value={d}>{signed(d)}</option>)}
          </select>
        </label>
      ))}

      <h4>Working conditions</h4>
      <label className="desk-row">
        <span data-tip="No law limited a railroad man's hours until 1907. Long days need fewer crews, but tired men miss signals.">The working day</span>
        <select value={c.hours ?? 1} onChange={(e) => set({ kind: 'hours', value: Number(e.target.value) as Hours })}>
          {([0, 1, 2] as Hours[]).map((h) => <option key={h} value={h}>{HOURS_LABEL[h]}</option>)}
        </select>
      </label>
      <label className="desk-row">
        <span data-tip="Fines and dismissal keep the men in fear and drive the good ones off. Brown's system keeps a record of demerits instead, and dismisses only those who earn too many.">Discipline</span>
        <select value={c.discipline ?? 'suspension'} onChange={(e) => set({ kind: 'discipline', value: e.target.value as Discipline })}>
          {(Object.keys(DISCIPLINE_LABEL) as Discipline[]).map((d) => (
            <option key={d} value={d} disabled={d === 'brown' && nationOf(game.scenarioId) === 'us' && game.year < BROWN_FROM}>{DISCIPLINE_LABEL[d]}{d === 'brown' && nationOf(game.scenarioId) === 'us' && game.year < BROWN_FROM ? ` (from ${BROWN_FROM})` : ''}</option>
          ))}
        </select>
      </label>

      <h4>Benefits</h4>
      <p className="quiet small">{benefits > 0 ? `About ${formatDollars(benefits)} a month, from the treasury.` : 'The road gives its men nothing beyond their pay.'}</p>
      <ul className="plain labor-benefits">
        {BENEFITS.map((b) => {
          const ok = benefitAvailable(game, b.id);
          const on = !!c.benefits?.includes(b.id);
          return (
            <li key={b.id}>
              <label className="small" data-tip={benefitText(b, game.scenarioId)}>
                <input type="checkbox" checked={on} disabled={!ok && !on} onChange={(e) => set({ kind: 'benefit', benefit: b.id, on: e.target.checked })} />
                {' '}{benefitLabel(b, game.scenarioId)}
                <span className="quiet">{ok ? `, about ${formatDollars(payroll * b.cost)} a month` : `, from ${benefitFrom(b, game.scenarioId)}`}</span>
              </label>
            </li>
          );
        })}
      </ul>

      <h4>{inNation(game.scenarioId, 'The brotherhoods', 'The brotherhoods', 'The men\'s union', 'The men\'s union')}</h4>
      <p className="quiet small">
        {unions.length
          ? `${unions.length === 1 ? cap(unions[0]!) : `${cap(unions.slice(0, -1).join(', '))} and ${unions.at(-1)}`} ${unions.length === 1 ? 'has' : 'have'} signed up about ${Math.round(org * 100)}% of the men.`
          : 'There are no railroad men\'s unions yet, but the men can still walk out.'}
      </p>
      <label className="desk-row">
        <span data-tip="Spotters and the blacklist keep the men quiet for a while, and make every strike long and bitter. Recognized brotherhoods settle grievances at the table, so long as the road keeps to the schedules it signs.">Policy</span>
        <select value={policy} onChange={(e) => set({ kind: 'unions', value: e.target.value as UnionPolicy })}>
          {(Object.keys(UNION_LABEL) as UnionPolicy[]).map((u) => <option key={u} value={u} disabled={u === 'recognize' && !canRecognize(game)}>{UNION_LABEL[u]}</option>)}
        </select>
      </label>
      <MenSection game={game} railroad={railroad} act={act} />
      {scheduleBroken(c) && <p className="small down">The road is paying its enginemen or trainmen under the schedule it signed. The brotherhoods will not stand for it long.</p>}
    </section>
  );
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
