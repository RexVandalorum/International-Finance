import { CHARACTER_WORD, GRASPING_COST, HAMLET_UPKEEP, TRADE_SHORT, TRADE_WORD, type StopsSurvey, type TownCharacter } from '../../sim/rail/towns';
import { formatDollars, formatDollarsCompact } from '../format';

const OUTLOOK: Record<TownCharacter, string> = { booster: 'Boosters', growing: 'Growing', steady: 'Steady', grasping: 'Grasping', fading: 'Fading' };

/** Each village a surveyed line would stop at: who lives there, what it trades in, what it brings and what it costs to stop. */
export function TownStops({ survey }: { survey: StopsSurvey }) {
  const round = (n: number, to: number) => Math.round(n / to) * to;
  const costs = survey.stops.reduce((t, x) => t + (x.cost ?? x.site), 0);
  return (
    <div className="town-stops">
      {survey.stops.length > 0 && <table className="kv village-table">
        <thead><tr>
          <th scope="col">Village</th>
          <th scope="col" className="num">People</th>
          <th scope="col" data-tip="What the village lives by, and the station whose mines, wells or timber it works for">Industry</th>
          <th scope="col" className="num" data-tip="Local business a year when the line opens, before working costs">Revenue</th>
          <th scope="col" className="num" data-tip="The bend out of the straight line and the depot and right of way, on the contractor's terms">Stop cost</th>
          <th scope="col" data-tip="How the village is faring and how it treats a railroad">Outlook</th>
        </tr></thead>
        <tbody>
          {survey.stops.map((x) => {
            const t = x.town;
            const tone = t.character === 'grasping' || t.character === 'fading' ? 'down' : t.character === 'booster' || t.character === 'growing' ? 'up' : '';
            const word = CHARACTER_WORD[t.character];
            const outlookTip = `${word[0]!.toUpperCase()}${word.slice(1)}. ${x.growth >= 0 ? 'Grows' : 'Shrinks'} about ${Math.abs(x.growth * 100).toFixed(1)}% a year.`
              + (x.aid ? ` Promises ${formatDollars(round(x.aid, 1000))} in aid bonds when the line opens, if it keeps its word.` : '')
              + (t.character === 'grasping' ? ` Its right of way costs ${formatDollars(GRASPING_COST)} more.` : '');
            return (
              <tr key={t.name}>
                <th scope="row">{t.name}</th>
                <td className="num">{x.people.toLocaleString('en-US')}</td>
                <td data-tip={t.near ? `${TRADE_WORD[t.trade]} for ${t.near}` : 'Farms round about'}>{TRADE_SHORT[t.trade]}</td>
                <td className="num">{formatDollarsCompact(x.business)}</td>
                <td className="num" data-tip={`${Math.round(x.miles * 10) / 10} miles of bend, ${formatDollars(x.site)} depot and right of way`}>{formatDollarsCompact(x.cost ?? x.site)}</td>
                <td className={tone} data-tip={outlookTip}>{OUTLOOK[t.character]}</td>
              </tr>
            );
          })}
        </tbody>
        {survey.stops.length > 1 && <tfoot><tr>
          <th scope="row">{survey.stops.length} villages</th>
          <td className="num">{survey.stops.reduce((t, x) => t + x.people, 0).toLocaleString('en-US')}</td>
          <td />
          <td className="num">{formatDollarsCompact(survey.stops.reduce((t, x) => t + x.business, 0))}</td>
          <td className="num">{formatDollarsCompact(costs)}</td>
          <td>{survey.aidPromised ? <span className="up" data-tip={`${formatDollars(survey.aidPromised)} in aid bonds promised by the boosters, if they keep their word`}>+{formatDollarsCompact(survey.aidPromised)}</span> : null}</td>
        </tr></tfoot>}
      </table>}
      {survey.hamlets > 0 && <p className="small" data-tip={`Sidings and feeders to hamlets too small for the map. Each costs ${formatDollars(HAMLET_UPKEEP)} a year to keep and earns little until the country round them fills up. Whether it does, no surveyor can say.`}>
        Plus <strong>{survey.hamlets} hamlet{survey.hamlets === 1 ? '' : 's'}</strong>: {formatDollars(survey.hamletUpkeep)} a year to keep.
      </p>}
    </div>
  );
}
