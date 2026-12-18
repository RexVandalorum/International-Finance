import { control, PARTIES, ranked, type House } from '../../sim/rail/parties';

/**
 * A house's seats as one strip, a band of colour for each party, widest
 * first. Hover a band for the party's seats and its stand on the railroads.
 */
export function PartyStrip({ house }: { house: House }) {
  const r = ranked(house.seats);
  const of = r.reduce((a, [, n]) => a + n, 0) || 1;
  const c = control(house);
  const lead = PARTIES[c.party];
  return (
    <span className="party-row">
      <span className="party-strip" role="img" aria-label={r.map(([k, n]) => `${n} ${PARTIES[k]?.name ?? k}`).join(', ')}>
        {r.map(([k, n], i) => {
          const p = PARTIES[k];
          const black = i === 0 || k === 'R' ? house.black ?? 0 : 0;
          const ownBlack = black && (k === 'R' || (!r.some(([x]) => x === 'R') && i === 0)) ? Math.min(black, n) : 0;
          return (
            <span key={k} className="party-band" style={{ width: `${(n / of) * 100}%`, background: p?.color ?? '#9a9a9a' }}
              data-tip={`${n} ${p?.name ?? k}${ownBlack ? `, ${ownBlack} of them Black` : ''}. ${p?.tip ?? ''}`}>
              {ownBlack > 0 && <i className="party-black" style={{ width: `${(ownBlack / n) * 100}%` }} />}
            </span>
          );
        })}
        <i className="party-half" aria-hidden="true" />
      </span>{' '}
      <span className="small" data-tip={c.plurality ? 'No party has half the seats, so the smaller parties decide' : `Since ${c.since}`}>
        {c.plurality ? 'No majority' : lead?.name ?? c.party}
      </span>
    </span>
  );
}
