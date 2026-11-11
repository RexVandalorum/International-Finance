import { describe, expect, it } from 'vitest';
import { networkFor } from '../../sim/rail/railGame';
import { trunkLines1865 } from '../../sim/rail/scenarios/trunkLines1865';
import { roadsIn } from './RoadText';

const { network } = networkFor(trunkLines1865.id);
const named = (text: string) => roadsIn(text, network).map(([a, b, id]) => `${text.slice(a, b)}=${id}`);

describe('railroad names in running text', () => {
  it('finds full names and short names, taking the longer whole', () => {
    expect(named('Your slate wins the annual meeting of the Virginia Central Railroad, 10,250 votes to 7,750.')).toEqual(['Virginia Central Railroad=virginia-central']);
    expect(named('The Central Ohio cuts its rates 18% to take traffic from the B&O.')).toEqual(['Central Ohio=central-ohio', 'B&O=baltimore-ohio']);
    expect(named('NY Central 97¼ +⅛   ·   Hudson River 109 unch.')).toEqual(['NY Central=ny-central', 'Hudson River=hudson-river']);
  });

  it('does not take a city or a lake for the road of the same name', () => {
    expect(named('A head-on collision between Erie and Cleveland on the single track.')).toEqual([]);
    expect(named('Navigation opens on Lake Erie and the canal.')).toEqual([]);
    expect(named('Daniel Drew prints new shares of the Erie.')).toEqual(['Erie=erie']);
    expect(named('Navigation opens on the lakes, the Erie Canal and the Hudson.')).toEqual([]);
    expect(named('The Pennsylvania legislature is in session.').length + named('A bill passes in Pennsylvania.').length).toBeLessThanOrEqual(1);
    expect(named('Dividends on the Pennsylvania are raised.')).toEqual(['Pennsylvania=pennsylvania']);
  });

  it('finds nothing where no road is named', () => {
    expect(named('Sat for your portrait. The painter has made you look honest.')).toEqual([]);
  });
});
