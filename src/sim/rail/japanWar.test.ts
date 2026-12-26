import { describe, expect, it } from 'vitest';
import { abroadWorth } from './abroad';
import { answerRaids, RAID_ASKED, raidCost, raidHarm, raidOpen, raidProblem, RAIDS, raidsMonth, SPREAD_SAVES } from './airRaids';
import { PLAYER } from './control';
import { foundCompanies, monthAt, openLines } from './datedHistory';
import { electricOf } from './electricRoads';
import { capitalLevy, endsMonth, GREAT_HOUSES, greatHouseLine, lastDays, warExploits, warGoals } from './japanEnds';
import { CONGRESS } from './politics';
import { newRailGame, parOf, railNetWorth, railStep, routeProblem, worldOf, type RailGameState, type RailNews } from './railGame';
import { rebuildPace, ruinOf } from './reconstruction';
import { makeSave, readSave } from './saveGame';
import { WAR_MERGERS, WAR_PURCHASES } from './scenarios/japaneseWar';
import { BY_ORDER, joinRatio, letterOdds, letterOf, LETTERS_FROM, ordersMonth, partnerFor, takingEach, takingOdds, takingOf } from './warOrders';
import {
  controlBook, controlsMonth, dividendLid, DRIVES, fareWorth, freeze, frozenWorth, FROZEN_RATE, fuel, INCIDENT, inControl, lidded, noSteel, riders, STEEL_GONE, warSite, warTrade,
} from './warControls';

const saved = (g: RailGameState) => readSave(JSON.parse(JSON.stringify(makeSave(g))));

/** The railroads as the calendar has them in the summer of 1938, with a year of ordinary earnings behind each and none of the wars. */
const summer = (() => {
  let made: RailGameState | undefined;
  return (): RailGameState => {
    if (made) return structuredClone(made);
    const g = newRailGame('japan-1881', 5, { name: 'Oda Nobuo' });
    g.year = 1938;
    g.month = 7;
    g.cash = 1_000_000;
    g.legislatures![CONGRESS] ??= structuredClone(g.legislatures!['the Cabinet']!);
    foundCompanies(g, []);
    openLines(g, []);
    const { network } = worldOf(g);
    const last = g.companies['jp-state']!.results.at(-1)!;
    for (const [id, c] of Object.entries(g.companies)) {
      const gross = 5_000 * (network.railroads.get(id)?.segments.reduce((n, x) => n + x.miles, 0) ?? 0);
      Object.assign(c, { treasury: 2_000_000, price: 100, condition: 0.75, results: Array.from({ length: 12 }, () => ({ ...structuredClone(last), gross, runningCost: gross / 2, revenue: { ...last.revenue, local: gross } })) });
    }
    made = g;
    return structuredClone(made);
  };
})();
function at(year: number, mon: number): RailGameState {
  const g = summer();
  g.year = year;
  g.month = mon;
  return g;
}
/** The same, with a road of yours in it. */
function mine(id: string, year: number, mon: number): RailGameState {
  const g = at(year, mon);
  const c = g.companies[id]!;
  c.controller = PLAYER;
  g.holdings[id] = Math.round(c.shares * 0.6);
  return g;
}
const month = (g: RailGameState, n: number, by: (s: RailGameState, news: RailNews[]) => void, news: RailNews[] = []) => {
  for (let i = 0; i < n; i++) {
    g.month += 1;
    if (g.month > 12) { g.month = 1; g.year += 1; }
    by(g, news);
  }
  return news;
};

describe('the controls', () => {
  it('fill the trains, stop the fares and dry up the gasoline, and none of it before the war', () => {
    const before = at(1937, 6);
    expect([inControl(before), riders(before), fareWorth(before), fuel(before), warTrade(before)]).toEqual([false, 1, 1, 1, null]);
    expect(INCIDENT).toBe(monthAt(1937, 7));
    const late = at(1944, 6);
    expect(riders(late)).toBeGreaterThan(1.5);
    expect(fareWorth(late)).toBeLessThan(0.8);
    expect(fuel(late)).toBeLessThan(0.1);
    // Full trains are worth more than the stopped fares take away, until the raids.
    expect(warTrade(late)!.local!).toBeGreaterThan(1);
    expect(warTrade(at(1945, 8))!.local!).toBeLessThan(0.7);
    expect(warSite(late, { kind: 'resort' })).toBeLessThan(0.2);
    expect(warSite(late, { kind: 'houses' })).toBe(1);
    // Another country has none of it.
    expect(inControl(newRailGame('trunk-lines-1865', 1))).toBe(false);
  });

  it('put a lid on dividends in 1939 and a lower one in 1940', () => {
    const id = 'jp-keisei';
    const pays = (g: RailGameState) => lidded(g, id, parOf(g.companies[id]!) * 0.2);
    expect(dividendLid(at(1939, 3))).toBeNull();
    expect(pays(at(1939, 3))).toBe(20);
    expect([dividendLid(at(1939, 4)), pays(at(1939, 4))]).toEqual([0.1, 5]);
    expect([dividendLid(at(1940, 10)), pays(at(1940, 10))]).toEqual([0.08, 4]);
    expect(lidded(at(1941, 1), id, 1)).toBe(1);
  });

  it('leave nobody any steel from August 1941', () => {
    const g = mine('jp-keisei', 1941, 7);
    const said = (s: RailGameState) => routeProblem(s, 'jp-keisei', ['jp-chiba', 'jp-mito']);
    expect(noSteel(g)).toBeNull();
    expect(said(g) ?? '').not.toMatch(/steel/);
    g.month = 8;
    expect(STEEL_GONE).toBe(monthAt(1941, 8));
    expect(said(g)).toMatch(/navy/);
    expect(rebuildPace(g, 'board')).toBeLessThan(rebuildPace(at(1941, 7), 'board') / 4);
  });

  it('take savings each December, owe them to you, and pay the interest on them', () => {
    const g = at(1941, 11);
    const worth = railNetWorth(g);
    const news = month(g, 1, controlsMonth);
    const sum = Math.round(1_000_000 * DRIVES[1941]!);
    expect(frozenWorth(g)).toBe(sum);
    expect(g.cash).toBe(1_000_000 - sum);
    expect(railNetWorth(g)).toBe(worth);
    expect(news.some((n) => n.kind === 'personal' && /savings association/.test(n.text))).toBe(true);
    month(g, 6, controlsMonth);
    expect(g.cash).toBe(1_000_000 - sum + Math.round((sum * FROZEN_RATE) / 2));
    expect(saved(g)!.japan!.control!.frozen).toBe(sum);
    // A man with nothing much is let alone.
    const poor = at(1941, 11);
    poor.cash = 5_000;
    month(poor, 1, controlsMonth);
    expect(frozenWorth(poor)).toBe(0);
  });

  it('take the power houses and the subway, and pay the road for them', () => {
    const id = 'jp-keisei';
    const g = mine(id, 1941, 6);
    (g.japan!.electric ??= {})[id] = { sites: [
      { kind: 'subway', city: 'jp-tokyo', cost: 1_000_000 }, { kind: 'power', city: 'jp-tokyo', cost: 400_000 }, { kind: 'houses', city: 'jp-tokyo', cost: 100_000 },
    ] } as never;
    const had = g.companies[id]!.treasury;
    const news = month(g, 1, controlsMonth);
    expect(electricOf(g, id)!.sites!.map((s) => s.kind)).toEqual(['power', 'houses']);
    expect(g.companies[id]!.treasury).toBe(had + 950_000);
    month(g, 9, controlsMonth, news);
    expect(electricOf(g, id)!.sites!.map((s) => s.kind)).toEqual(['houses']);
    expect(g.companies[id]!.treasury).toBe(had + 950_000 + 380_000);
    expect(news.some((n) => /Teito/.test(n.text)) && news.some((n) => /electric light/.test(n.text))).toBe(true);
    for (const n of news) expect(n.text).not.toMatch(/[:;—]/);
  });

  it('wear every railroad down, and do it once', () => {
    const g = at(1943, 1);
    month(g, 24, controlsMonth);
    for (const [id, c] of Object.entries(g.companies)) expect(c.condition, id).toBeLessThan(0.65);
    expect(g.japan!.done.filter((x) => x === 'power')).toHaveLength(1);
  });
});

describe('the letters from the Railway Ministry', () => {
  /** The month in which the road is written to, with the letter on the desk. */
  const written = (id: string, year: number, mon: number) => {
    const g = mine(id, year, mon);
    const news = month(g, 1, ordersMonth);
    expect(letterOf(g)?.road).toBe(id);
    return { g, news };
  };

  it('name the company that history joined to yours, or else the nearest neighbor', () => {
    const g = mine('jp-keio', 1944, 4);
    expect(partnerFor(g, 'jp-keio')).toEqual({ with: 'jp-meguro', at: monthAt(1944, 5) });
    const { network } = worldOf(g);
    const near = partnerFor(mine('jp-keisei', 1942, 8), 'jp-keisei')!;
    const towns = new Set(network.railroads.get('jp-keisei')!.segments.flatMap((s) => [s.from, s.to]));
    expect(network.railroads.get(near.with)!.segments.some((s) => towns.has(s.from) || towns.has(s.to))).toBe(true);
    expect(near.at).toBeGreaterThan(LETTERS_FROM);
  });

  it('come with a pop-up, wait to the end of the next month, and are saved', () => {
    const { g, news } = written('jp-odakyu', 1942, 4);
    expect(news.find((n) => n.pop === 'mergerOrder')!.text).toMatch(/Odakyu/);
    expect(joinRatio(g)).toBeGreaterThan(0);
    expect(saved(g)!.japan!.control!.letter).toEqual(letterOf(g));
    // Silence is a no.
    month(g, 2, ordersMonth);
    const b = controlBook(g);
    expect(b.letter).toBeUndefined();
    expect(!!b.spared?.includes('jp-odakyu') || b.held!['jp-odakyu']!.n === 1).toBe(true);
  });

  it('put the road into the other company if you sign, and pay you in its shares', () => {
    const { g } = written('jp-odakyu', 1942, 4);
    const worth = railNetWorth(g);
    const ratio = joinRatio(g);
    const held = g.holdings['jp-odakyu']!;
    const t = railStep(g, { type: 'warLetter', answer: 'join' });
    expect(t.companies['jp-odakyu']).toBeUndefined();
    expect(t.holdings['jp-meguro']!).toBeCloseTo(held * ratio, -1);
    expect(Math.abs(railNetWorth(t) / worth - 1)).toBeLessThan(0.05);
    expect(letterOf(t)).toBeUndefined();
    expect(railStep(t, { type: 'warLetter', answer: 'join' })).toBe(t);
  });

  it('let a large road swallow a small one sooner than the other way round', () => {
    const big = written('jp-keisei', 1942, 8).g;
    const other = letterOf(big)!.with;
    const even = letterOdds(big, 'lead');
    for (const r of big.companies['jp-keisei']!.results) r.gross *= 20;
    expect(letterOdds(big, 'lead')).toBeGreaterThan(even);
    big.legislatures![CONGRESS]!.mood = 1;
    // Some seed says yes.
    let led: RailGameState | undefined;
    for (let seed = 1; seed < 60 && !led; seed++) {
      const t = railStep({ ...structuredClone(big), seed }, { type: 'warLetter', answer: 'lead' });
      if (!t.companies[other]) led = t;
    }
    expect(led!.companies['jp-keisei']!.controller).toBe(PLAYER);
  });

  it('come back in a year when you say no, cost the road its copper, and end with an order in 1944', () => {
    const { g } = written('jp-keisei', 1942, 8);
    const other = letterOf(g)!.with;
    let no: RailGameState | undefined;
    for (let seed = 1; seed < 60 && !no; seed++) {
      const t = railStep({ ...structuredClone(g), seed }, { type: 'warLetter', answer: 'hold' });
      if (controlBook(t).held) no = t;
    }
    expect(no!.companies['jp-keisei']!.condition).toBeLessThan(g.companies['jp-keisei']!.condition);
    month(no!, 11, ordersMonth);
    expect(letterOf(no!)).toBeUndefined();
    month(no!, 1, ordersMonth);
    expect(letterOf(no!)?.road).toBe('jp-keisei');
    expect(letterOdds(no!, 'hold')).toBeGreaterThan(letterOdds(g, 'hold'));
    controlBook(no!).letter!.final = true;
    let made: RailGameState | undefined;
    let ratio = 0;
    for (let seed = 1; seed < 60 && !made; seed++) {
      const s = { ...structuredClone(no!), seed };
      ratio = joinRatio(s);
      const t = railStep(s, { type: 'warLetter', answer: 'hold' });
      if (!t.companies['jp-keisei']) made = t;
    }
    expect((made!.holdings[other] ?? 0) / no!.holdings['jp-keisei']!).toBeCloseTo(ratio * BY_ORDER, 2);
  });
});

describe('the lines taken for the war', () => {
  const asked = () => {
    const g = mine('jp-miyagi', 1944, 4);
    const news = month(g, 1, ordersMonth);
    expect(takingOf(g)?.road).toBe('jp-miyagi');
    expect(news.find((n) => n.pop === 'lineTaken')!.text).toMatch(/Miyagi/);
    return g;
  };

  it('pay in bonds that may not be sold', () => {
    const g = asked();
    const each = takingEach(g, 'jp-miyagi');
    expect(each).toBeCloseTo(parOf(g.companies['jp-miyagi']!) * WAR_PURCHASES.find((p) => p.id === 'jp-miyagi')!.pct, 2);
    const held = g.holdings['jp-miyagi']!;
    const t = railStep(g, { type: 'warTaking', answer: 'sign' });
    expect(t.companies['jp-miyagi']!.crown).toBe('Japan');
    expect(t.holdings['jp-miyagi']).toBeUndefined();
    expect(frozenWorth(t)).toBeCloseTo(held * each, -1);
    expect(t.cash).toBe(g.cash);
    expect(controlBook(t).taken).toEqual([expect.objectContaining({ each, promise: false })]);
    expect(saved(t)!.japan!.control!.taken).toEqual(controlBook(t).taken);
  });

  it('may be got in writing, or bought off with rails', () => {
    const g = asked();
    // A road on the state's own list is hard to keep out of its hands.
    expect(takingOdds(g, 'rails')).toBeLessThan(takingOdds(g, 'promise'));
    const some = (answer: 'promise' | 'rails', ok: (t: RailGameState) => boolean) => {
      for (let seed = 1; seed < 80; seed++) {
        const t = railStep({ ...structuredClone(g), seed }, { type: 'warTaking', answer });
        if (ok(t)) return t;
      }
      return undefined;
    };
    expect(some('promise', (t) => controlBook(t).taken![0]!.promise)).toBeDefined();
    const kept = some('rails', (t) => !t.companies['jp-miyagi']!.crown)!;
    expect(kept.companies['jp-miyagi']!.condition).toBeLessThan(g.companies['jp-miyagi']!.condition);
    month(kept, 3, ordersMonth);
    expect(takingOf(kept)).toBeUndefined();
  });

  it('are taken at the end of the month after if you say nothing', () => {
    const g = asked();
    month(g, 2, ordersMonth);
    expect(g.companies['jp-miyagi']!.crown).toBe('Japan');
  });
});

describe('the raids', () => {
  it('are on towns that are on the map', () => {
    const { network } = worldOf(at(1945, 3));
    for (const burned of Object.values(RAIDS)) for (const [city, part] of Object.entries(burned)) {
      expect(network.cities.has(city), city).toBe(true);
      expect(part).toBeGreaterThan(0);
      expect(part).toBeLessThan(1);
    }
    expect(Object.values(RAIDS).some((r) => 'jp-kyoto' in r)).toBe(false);
  });

  const warned = () => {
    const g = mine('jp-hanshin', 1944, 6);
    const news = month(g, 1, raidsMonth);
    expect(RAID_ASKED).toBe(monthAt(1944, 7));
    expect(news.map((n) => n.pop)).toEqual(['raidWarning']);
    return g;
  };

  it('are asked about once, and answered in one of three ways', () => {
    const g = warned();
    const spread = railStep(g, { type: 'raidAnswer', answer: 'spread' });
    expect(g.companies['jp-hanshin']!.treasury - spread.companies['jp-hanshin']!.treasury).toBe(raidCost(g, 'spread'));
    const people = railStep(g, { type: 'raidAnswer', answer: 'people' });
    expect(g.cash - people.cash).toBe(raidCost(g, 'people'));
    expect(warGoals(people).find((x) => /people/.test(x.label))!.value).toMatch(/^Yes/);
    const run = railStep(g, { type: 'raidAnswer', answer: 'run' });
    expect(run.cash).toBe(g.cash);
    expect(warGoals(run).find((x) => /people/.test(x.label))!.value).toMatch(/^No/);
    expect(raidOpen(run)).toBe(false);
    expect(raidProblem(run, 'people')).not.toBeNull();
    expect(saved(people)!.japan!.control!.ready).toBe('people');
    // Nothing said is the timetable.
    month(g, 2, raidsMonth);
    expect(controlBook(g).ready).toBe('run');
  });

  it('take line and people from the towns they burn, and less of the line if the cars were spread about', () => {
    const go = (answer: 'spread' | 'run') => {
      const g = warned();
      answerRaids(g, answer, []);
      g.year = 1945;
      g.month = 2;
      return { g, news: month(g, 1, raidsMonth) };
    };
    const a = go('run');
    const b = go('spread');
    const harm = raidHarm(worldOf(a.g).network, 'jp-hanshin', RAIDS[3]!);
    expect(harm).toBeGreaterThan(0.1);
    expect(ruinOf(a.g, 'jp-hanshin')).toBeCloseTo(harm, 2);
    expect(ruinOf(b.g, 'jp-hanshin')).toBeCloseTo(harm * (1 - SPREAD_SAVES), 2);
    expect(a.g.cityGrowth!.index['jp-tokyo']!).toBeLessThan(at(1945, 2).cityGrowth!.index['jp-tokyo'] ?? 1);
    expect(a.news[0]!.pop).toBe('raid');
    expect(a.news[0]!.text).toMatch(/hundred thousand people died/);
    month(a.g, 5, raidsMonth, a.news);
    expect(a.news).toHaveLength(6);
    expect(a.news[5]!.text).toMatch(/Hiroshima/);
    for (const n of a.news) expect(n.text).not.toMatch(/[:;—]/);
    expect(ruinOf(a.g, 'jp-state')).toBeGreaterThan(0.05);
  });
});

describe('the end', () => {
  it('takes what was across the sea, and says where you stand among the great houses', () => {
    const g = mine('jp-keisei', 1945, 7);
    g.japan!.abroad = { held: { mangyo: { face: 10_000, cost: 10_000, paid: 0 } }, won: {} } as never;
    const lost = Math.round(abroadWorth(g));
    expect(lost).toBeGreaterThan(0);
    freeze(g, 50_000);
    expect(warExploits(g)).toEqual([]);
    const news = month(g, 1, endsMonth);
    expect(news.map((n) => n.pop)).toEqual(['surrender']);
    expect(news[0]!.text).not.toMatch(/[:;—]/);
    expect(abroadWorth(g)).toBe(0);
    g.news = news;
    expect(lastDays(g)).toEqual([]);
    expect(lastDays({ ...g, finished: true })).toEqual([news[0]!.text]);
    const value = (label: RegExp) => warExploits(g).find((x) => label.test(x.label))?.value;
    expect(value(/across the sea/)).toBeDefined();
    expect(value(/frozen/)).toMatch(/50,000/);
    g.cash = 0;
    expect(greatHouseLine({ ...g, holdings: {} })).toBe('Not among them');
    g.cash = 200_000_000;
    expect(greatHouseLine(g)).toMatch(/^Fourth, after the Sumitomo and before the Yasuda/);
    g.cash = 900_000_000;
    expect(greatHouseLine(g)).toMatch(/^First, before the Mitsui/);
    expect([...GREAT_HOUSES].sort((a, b) => b[1] - a[1])).toEqual(GREAT_HOUSES);
    expect(warGoals(g).find((x) => /to the end/.test(x.label))!.value).toMatch(/^Yes, the Keisei/);
    expect(month(g, 1, endsMonth)).toEqual([]);
  });

  it('is followed by a levy that takes nothing from the small and nine tenths from the great', () => {
    expect(capitalLevy(90_000)).toBe(0);
    expect(capitalLevy(110_000)).toBe(2_500);
    let before = 0;
    for (const worth of [200_000, 1_000_000, 5_000_000, 20_000_000, 100_000_000]) {
      const part = capitalLevy(worth) / worth;
      expect(part).toBeGreaterThan(before);
      expect(part).toBeLessThan(0.9);
      before = part;
    }
    expect(before).toBeGreaterThan(0.85);
  });

  it('has a buyer and a target for every merger of the war', () => {
    const g = at(1938, 7);
    for (const m of WAR_MERGERS) for (const id of [m.buyer, m.target]) expect(g.companies[id], id).toBeDefined();
    for (const p of WAR_PURCHASES) expect(g.companies[p.id], p.id).toBeDefined();
  });
});
